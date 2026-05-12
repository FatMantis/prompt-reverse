// ===== OpenAI Chat Completions 调用 =====
import {
  fetchJson,
  ProviderHttpError,
  type ProviderCall,
  type ProviderCallOptions,
  type ProviderCallResult,
} from "./types";

const DEFAULT_BASE_URL = "https://api.openai.com/v1";

/** 最小化的 OpenAI 响应形状，便于类型缩窄 */
interface OpenAIChatResponse {
  choices?: Array<{
    message?: { content?: unknown };
  }>;
  usage?: { total_tokens?: number };
}

function isOpenAIChatResponse(x: unknown): x is OpenAIChatResponse {
  return typeof x === "object" && x !== null;
}

/**
 * 直接调用 OpenAI 兼容的 Chat Completions 接口。
 * 此函数被 openai 与 qwen（DashScope 兼容模式）共享。
 */
export async function callOpenAICompatible(
  opts: ProviderCallOptions,
  defaultBaseUrl: string
): Promise<ProviderCallResult> {
  const { model, apiKey, baseUrl, systemPrompt, userInstruction, images } = opts;
  const base = (baseUrl && baseUrl.trim().length > 0 ? baseUrl : defaultBaseUrl).replace(
    /\/+$/,
    ""
  );
  const url = `${base}/chat/completions`;

  // user 消息：文本 + 若干图片
  const userContent: Array<Record<string, unknown>> = [
    { type: "text", text: userInstruction },
    ...images.map((dataUrl) => ({
      type: "image_url",
      image_url: { url: dataUrl },
    })),
  ];

  const body = {
    model,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userContent },
    ],
    max_tokens: 2048,
    temperature: 0.7,
  };

  const data = await fetchJson(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!isOpenAIChatResponse(data)) {
    throw new ProviderHttpError(502, data, "OpenAI 响应格式异常");
  }

  const rawContent = data.choices?.[0]?.message?.content;
  const text = typeof rawContent === "string" ? rawContent : extractTextFromParts(rawContent);
  if (!text || text.trim().length === 0) {
    throw new ProviderHttpError(502, data, "OpenAI 返回为空");
  }

  const tokensUsed =
    typeof data.usage?.total_tokens === "number" ? data.usage.total_tokens : undefined;

  return { text, tokensUsed };
}

/** 兼容部分网关把 content 返回成 parts 数组的情况 */
function extractTextFromParts(content: unknown): string {
  if (!Array.isArray(content)) return "";
  const parts: string[] = [];
  for (const p of content) {
    if (typeof p === "object" && p !== null && "text" in p) {
      const t = (p as { text: unknown }).text;
      if (typeof t === "string") parts.push(t);
    }
  }
  return parts.join("");
}

export const callOpenAI: ProviderCall = (opts) => callOpenAICompatible(opts, DEFAULT_BASE_URL);
