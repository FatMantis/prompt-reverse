// ===== Google Gemini generateContent 调用 =====
import { parseDataUrl } from "../utils";
import {
  fetchJson,
  ProviderHttpError,
  type ProviderCall,
  type ProviderCallOptions,
  type ProviderCallResult,
} from "./types";

const DEFAULT_BASE_URL = "https://generativelanguage.googleapis.com";

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: unknown }> };
  }>;
  usageMetadata?: { totalTokenCount?: number };
}

function isGeminiResponse(x: unknown): x is GeminiResponse {
  return typeof x === "object" && x !== null;
}

export const callGemini: ProviderCall = async (
  opts: ProviderCallOptions
): Promise<ProviderCallResult> => {
  const { model, apiKey, baseUrl, systemPrompt, userInstruction, images } = opts;
  const base = (baseUrl && baseUrl.trim().length > 0 ? baseUrl : DEFAULT_BASE_URL).replace(
    /\/+$/,
    ""
  );
  // key 作为 query 参数
  const url = `${base}/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const parts: Array<Record<string, unknown>> = [
    { text: userInstruction },
    ...images.map((dataUrl) => {
      const { mediaType, base64 } = parseDataUrl(dataUrl);
      return {
        inlineData: {
          mimeType: mediaType,
          data: base64,
        },
      };
    }),
  ];

  const body = {
    systemInstruction: {
      parts: [{ text: systemPrompt }],
    },
    contents: [
      {
        role: "user",
        parts,
      },
    ],
    generationConfig: {
      maxOutputTokens: 2048,
      temperature: 0.7,
    },
  };

  const data = await fetchJson(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!isGeminiResponse(data)) {
    throw new ProviderHttpError(502, data, "Gemini 响应格式异常");
  }

  // 拼接所有 text parts，容错多 part 场景
  const responseParts = data.candidates?.[0]?.content?.parts;
  let text = "";
  if (Array.isArray(responseParts)) {
    for (const p of responseParts) {
      if (p && typeof p === "object" && typeof p.text === "string") {
        text += p.text;
      }
    }
  }
  if (text.trim().length === 0) {
    throw new ProviderHttpError(502, data, "Gemini 返回为空");
  }

  const tokensUsed =
    typeof data.usageMetadata?.totalTokenCount === "number"
      ? data.usageMetadata.totalTokenCount
      : undefined;

  return { text, tokensUsed };
};
