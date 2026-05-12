// ===== Anthropic Messages 调用 =====
import { parseDataUrl } from "../utils";
import {
  fetchJson,
  ProviderHttpError,
  type ProviderCall,
  type ProviderCallOptions,
  type ProviderCallResult,
} from "./types";

const DEFAULT_BASE_URL = "https://api.anthropic.com";

interface AnthropicResponse {
  content?: Array<{ type?: string; text?: unknown }>;
  usage?: { input_tokens?: number; output_tokens?: number };
}

function isAnthropicResponse(x: unknown): x is AnthropicResponse {
  return typeof x === "object" && x !== null;
}

export const callAnthropic: ProviderCall = async (
  opts: ProviderCallOptions
): Promise<ProviderCallResult> => {
  const { model, apiKey, baseUrl, systemPrompt, userInstruction, images } = opts;
  const base = (baseUrl && baseUrl.trim().length > 0 ? baseUrl : DEFAULT_BASE_URL).replace(
    /\/+$/,
    ""
  );
  const url = `${base}/v1/messages`;

  // user content：文本在前，图片在后；data URL 拆成 media_type + base64
  const userContent: Array<Record<string, unknown>> = [
    { type: "text", text: userInstruction },
    ...images.map((dataUrl) => {
      const { mediaType, base64 } = parseDataUrl(dataUrl);
      return {
        type: "image",
        source: {
          type: "base64",
          media_type: mediaType,
          data: base64,
        },
      };
    }),
  ];

  const body = {
    model,
    max_tokens: 2048,
    system: systemPrompt,
    messages: [{ role: "user", content: userContent }],
  };

  const data = await fetchJson(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify(body),
  });

  if (!isAnthropicResponse(data)) {
    throw new ProviderHttpError(502, data, "Anthropic 响应格式异常");
  }

  // 取第一个 text 块
  const first = Array.isArray(data.content)
    ? data.content.find((c) => c?.type === "text")
    : undefined;
  const text = typeof first?.text === "string" ? first.text : "";
  if (text.trim().length === 0) {
    throw new ProviderHttpError(502, data, "Anthropic 返回为空");
  }

  const input = data.usage?.input_tokens;
  const output = data.usage?.output_tokens;
  const tokensUsed =
    typeof input === "number" && typeof output === "number" ? input + output : undefined;

  return { text, tokensUsed };
};
