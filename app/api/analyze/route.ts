// ===== /api/analyze 路由：反向提示词生成 =====
import { getModel } from "@/lib/models";
import { buildSystemPrompt, USER_INSTRUCTION } from "@/lib/prompts";
import type {
  AnalyzeErrorResponse,
  AnalyzeRequest,
  AnalyzeResponse,
  OutputLanguage,
  PromptStyle,
} from "@/lib/types";
import {
  getProviderCall,
  ProviderHttpError,
  providerBaseUrlEnvVar,
  providerEnvVar,
} from "@/lib/providers";

export const runtime = "nodejs";
export const maxDuration = 60;

// ---------- 工具：JSON 响应 ----------
function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function errorResponse(error: string, status: number, code?: string): Response {
  const payload: AnalyzeErrorResponse = code ? { error, code } : { error };
  return jsonResponse(payload, status);
}

// ---------- 工具：安全读取 body ----------
async function readBody(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

// ---------- 类型守卫 ----------
function isAnalyzeRequest(x: unknown): x is AnalyzeRequest {
  if (typeof x !== "object" || x === null) return false;
  const o = x as Record<string, unknown>;
  if (typeof o.modelId !== "string") return false;
  if (!Array.isArray(o.images)) return false;
  if (o.mode !== "image" && o.mode !== "video") return false;
  return true;
}

const ALLOWED_LANGS: OutputLanguage[] = ["zh", "en"];
const ALLOWED_STYLES: PromptStyle[] = ["natural", "sd", "midjourney", "flux"];

// ---------- 错误信息脱敏：移除任何形似 key 的片段 ----------
function sanitize(message: string): string {
  // sk- 开头的 openai key、长串 base64 等粗略遮蔽
  return message
    .replace(/sk-[A-Za-z0-9_\-]{10,}/g, "sk-***")
    .replace(/Bearer\s+[A-Za-z0-9_\-.]+/gi, "Bearer ***")
    .replace(/"api[_-]?key"\s*:\s*"[^"]*"/gi, '"api_key":"***"');
}

// ---------- 从 provider body 中尝试提取可读错误文案 ----------
function extractUpstreamMessage(body: unknown): string | undefined {
  if (typeof body === "string") return body;
  if (typeof body !== "object" || body === null) return undefined;
  const o = body as Record<string, unknown>;
  // OpenAI / Qwen: { error: { message } } 或 { error: "..." }
  if (o.error) {
    if (typeof o.error === "string") return o.error;
    if (typeof o.error === "object" && o.error !== null) {
      const em = (o.error as Record<string, unknown>).message;
      if (typeof em === "string") return em;
    }
  }
  // Anthropic: { error: { type, message } } 或 { message }
  if (typeof o.message === "string") return o.message;
  // Gemini: 通常 { error: { code, message, status } } 已被上面覆盖
  return undefined;
}

// ---------- status 映射到友好中文 ----------
function mapUpstreamError(err: ProviderHttpError): {
  status: number;
  error: string;
  code: string;
} {
  const upstreamMsg = extractUpstreamMessage(err.body);
  const safeMsg = upstreamMsg ? sanitize(upstreamMsg) : undefined;

  switch (err.status) {
    case 400:
      return {
        status: 400,
        error: safeMsg ? `请求参数有误：${safeMsg}` : "请求参数有误，请检查模型和图片。",
        code: "upstream_bad_request",
      };
    case 401:
      return {
        status: 401,
        error: "API Key 无效或未授权，请检查 Key 是否正确。",
        code: "upstream_unauthorized",
      };
    case 403:
      return {
        status: 403,
        error: "当前 API Key 无权访问该模型或服务。",
        code: "upstream_forbidden",
      };
    case 404:
      return {
        status: 400,
        error: safeMsg
          ? `模型或接口不存在：${safeMsg}`
          : "模型或接口不存在，请确认模型 ID 与 Base URL 是否正确。",
        code: "upstream_not_found",
      };
    case 408:
    case 504:
      return {
        status: 504,
        error: "上游模型响应超时，请稍后再试。",
        code: "upstream_timeout",
      };
    case 413:
      return {
        status: 413,
        error: "图片/视频数据过大，上游拒绝处理，请压缩后再试。",
        code: "upstream_payload_too_large",
      };
    case 429:
      return {
        status: 429,
        error: "请求过于频繁或配额已用完，请稍后再试。",
        code: "upstream_rate_limited",
      };
    case 500:
    case 502:
    case 503:
      return {
        status: 502,
        error: safeMsg
          ? `上游服务异常：${safeMsg}`
          : "上游模型服务暂时不可用，请稍后再试。",
        code: "upstream_unavailable",
      };
    default:
      return {
        status: err.status >= 400 && err.status < 600 ? err.status : 502,
        error: safeMsg ? `上游返回异常：${safeMsg}` : "上游模型返回异常。",
        code: "upstream_error",
      };
  }
}

// ---------- 主处理 ----------
export async function POST(req: Request): Promise<Response> {
  const raw = await readBody(req);
  if (!isAnalyzeRequest(raw)) {
    return errorResponse("请求体格式错误：需要 modelId、images、mode 字段。", 400, "bad_request");
  }
  const body: AnalyzeRequest = raw;

  // ---- 1. 校验 modelId ----
  const model = getModel(body.modelId);
  if (!model) {
    return errorResponse(
      `未知模型：${body.modelId}，请从模型列表中选择一个有效的模型。`,
      400,
      "invalid_model"
    );
  }

  // ---- 2. 校验 images ----
  if (!Array.isArray(body.images) || body.images.length === 0) {
    return errorResponse("请至少上传一张图片或一段视频。", 400, "no_images");
  }
  for (const img of body.images) {
    if (typeof img !== "string" || !img.startsWith("data:")) {
      return errorResponse("图片格式错误：需要 data URL（data:image/...;base64,...）。", 400, "invalid_image");
    }
  }

  // ---- 3. 校验 mode ----
  if (body.mode !== "image" && body.mode !== "video") {
    return errorResponse("mode 仅支持 'image' 或 'video'。", 400, "invalid_mode");
  }
  if (body.mode === "video" && !model.supportsVideo) {
    // 非 Gemini 等视频模型，走抽帧路线也允许通过（前端已抽好帧）；
    // 但如果 images 只有 1 张且是 video 模式，给个温和提示
    if (body.images.length < 2) {
      return errorResponse(
        "视频模式下需要提供多帧画面，请先抽帧再上传。",
        400,
        "video_needs_frames"
      );
    }
  }

  // ---- 4. 校验 language / style ----
  const language: OutputLanguage = ALLOWED_LANGS.includes(body.language as OutputLanguage)
    ? (body.language as OutputLanguage)
    : "zh";
  const style: PromptStyle = ALLOWED_STYLES.includes(body.style as PromptStyle)
    ? (body.style as PromptStyle)
    : "natural";

  // ---- 5. 取 API Key：body > env ----
  const envKeyName = providerEnvVar(model.provider);
  const apiKey =
    (typeof body.apiKey === "string" && body.apiKey.trim().length > 0
      ? body.apiKey.trim()
      : process.env[envKeyName]?.trim()) ?? "";
  if (apiKey.length === 0) {
    return errorResponse(
      `尚未配置 ${model.provider} 的 API Key：请在页面填写，或在服务端设置环境变量 ${envKeyName}。`,
      400,
      "missing_api_key"
    );
  }

  // ---- 6. 取 baseUrl：body > env > provider 默认 ----
  const envBaseName = providerBaseUrlEnvVar(model.provider);
  const baseUrlFromBody =
    typeof body.baseUrl === "string" && body.baseUrl.trim().length > 0
      ? body.baseUrl.trim()
      : undefined;
  const baseUrlFromEnv = process.env[envBaseName]?.trim();
  const baseUrl = baseUrlFromBody ?? (baseUrlFromEnv && baseUrlFromEnv.length > 0 ? baseUrlFromEnv : undefined);

  // ---- 7. 组装 system prompt ----
  const systemPrompt = buildSystemPrompt({ language, style, mode: body.mode });

  // ---- 8. 调用 Provider ----
  const call = getProviderCall(model.provider);
  const started = Date.now();

  try {
    const { text, tokensUsed } = await call({
      model: model.id,
      apiKey,
      baseUrl,
      systemPrompt,
      userInstruction: USER_INSTRUCTION,
      images: body.images,
    });

    const elapsedMs = Date.now() - started;
    const resp: AnalyzeResponse = {
      prompt: text.trim(),
      model: model.id,
      elapsedMs,
      ...(typeof tokensUsed === "number" ? { tokensUsed } : {}),
    };
    return jsonResponse(resp, 200);
  } catch (err: unknown) {
    if (err instanceof ProviderHttpError) {
      const mapped = mapUpstreamError(err);
      // 日志里保留状态码与原始 body，但输出前做脱敏
      const bodyStr = (() => {
        try {
          return sanitize(
            typeof err.body === "string" ? err.body : JSON.stringify(err.body)
          );
        } catch {
          return "[unserializable body]";
        }
      })();
      console.error(
        `[analyze] provider=${model.provider} model=${model.id} upstream_status=${err.status} body=${bodyStr}`
      );
      return errorResponse(mapped.error, mapped.status, mapped.code);
    }

    // 其他错误（超时、网络、解析失败等）
    const msg = err instanceof Error ? err.message : String(err);
    console.error(
      `[analyze] provider=${model.provider} model=${model.id} error=${sanitize(msg)}`
    );

    // 超时给更明确提示
    if (msg.includes("请求超时") || msg.includes("超时")) {
      return errorResponse("请求超时：模型响应时间过长，请重试或换模型。", 504, "timeout");
    }
    if (msg.includes("网络请求失败")) {
      return errorResponse(
        "网络请求失败：无法连接上游模型服务，请检查 Base URL 或网络。",
        502,
        "network_error"
      );
    }
    return errorResponse("内部错误", 500, "internal_error");
  }
}
