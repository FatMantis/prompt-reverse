// ===== Provider 统一接口 =====

/** 调用 Provider 时的输入 */
export interface ProviderCallOptions {
  /** 模型 id，直接透传给上游 */
  model: string;
  /** API Key（明文） */
  apiKey: string;
  /** 自定义 baseUrl，未提供则各 Provider 使用默认值 */
  baseUrl?: string;
  /** 已构造好的 system prompt */
  systemPrompt: string;
  /** 发给 Provider 的用户指令文本 */
  userInstruction: string;
  /** 图像数据（data URL 数组），可能是单张图或视频抽帧 */
  images: string[];
}

/** Provider 调用结果 */
export interface ProviderCallResult {
  text: string;
  tokensUsed?: number;
}

/** Provider 统一调用签名 */
export type ProviderCall = (opts: ProviderCallOptions) => Promise<ProviderCallResult>;

/** 上游 HTTP 调用失败时抛出，包含 status 与原始 body，供 route 层映射 */
export class ProviderHttpError extends Error {
  status: number;
  body: unknown;
  constructor(status: number, body: unknown, message?: string) {
    super(message ?? `Provider HTTP ${status}`);
    this.name = "ProviderHttpError";
    this.status = status;
    this.body = body;
  }
}

/**
 * 带超时的 fetch + JSON 解析。
 * - 非 2xx：抛 ProviderHttpError（含 status 和 body，尽力解析为 JSON，否则文本）
 * - 2xx：返回 parsed JSON
 * - 超时：抛普通 Error("请求超时")
 */
export async function fetchJson(
  url: string,
  init: RequestInit,
  timeoutMs = 50000
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  try {
    res = await fetch(url, { ...init, signal: controller.signal });
  } catch (err: unknown) {
    clearTimeout(timer);
    // AbortError -> 超时
    const isAbort =
      (typeof err === "object" &&
        err !== null &&
        "name" in err &&
        (err as { name: unknown }).name === "AbortError") ||
      controller.signal.aborted;
    if (isAbort) {
      throw new Error(`请求超时：上游模型 API 响应超过 ${Math.round(timeoutMs / 1000)} 秒`);
    }
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`网络请求失败：${msg}`);
  }
  // 成功路径：关掉定时器
  clearTimeout(timer);

  // 读取响应体：先尝试 text，再 JSON.parse，以便 2xx/非 2xx 都能拿到 body
  const rawText = await res.text();
  let parsed: unknown = undefined;
  if (rawText.length > 0) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = rawText;
    }
  }

  if (!res.ok) {
    throw new ProviderHttpError(res.status, parsed, `Provider HTTP ${res.status}`);
  }

  return parsed;
}
