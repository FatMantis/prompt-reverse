// ===== Provider 路由与环境变量映射 =====
import type { ProviderId } from "../types";
import { callAnthropic } from "./anthropic";
import { callGemini } from "./gemini";
import { callOpenAI } from "./openai";
import { callQwen } from "./qwen";
import type { ProviderCall } from "./types";

export { ProviderHttpError, fetchJson } from "./types";
export type { ProviderCall, ProviderCallOptions, ProviderCallResult } from "./types";

/** 根据 providerId 拿到对应的调用函数 */
export function getProviderCall(provider: ProviderId): ProviderCall {
  switch (provider) {
    case "openai":
      return callOpenAI;
    case "anthropic":
      return callAnthropic;
    case "gemini":
      return callGemini;
    case "qwen":
      return callQwen;
    default: {
      // 穷尽检查：若将来加了新 ProviderId，这里会编译失败
      const _exhaustive: never = provider;
      throw new Error(`未知 provider: ${String(_exhaustive)}`);
    }
  }
}

/** 返回该 provider 对应的 API Key 环境变量名 */
export function providerEnvVar(provider: ProviderId): string {
  switch (provider) {
    case "openai":
      return "OPENAI_API_KEY";
    case "anthropic":
      return "ANTHROPIC_API_KEY";
    case "gemini":
      return "GEMINI_API_KEY";
    case "qwen":
      return "QWEN_API_KEY";
    default: {
      const _exhaustive: never = provider;
      throw new Error(`未知 provider: ${String(_exhaustive)}`);
    }
  }
}

/** 返回该 provider 对应的 Base URL 环境变量名 */
export function providerBaseUrlEnvVar(provider: ProviderId): string {
  switch (provider) {
    case "openai":
      return "OPENAI_BASE_URL";
    case "anthropic":
      return "ANTHROPIC_BASE_URL";
    case "gemini":
      return "GEMINI_BASE_URL";
    case "qwen":
      return "QWEN_BASE_URL";
    default: {
      const _exhaustive: never = provider;
      throw new Error(`未知 provider: ${String(_exhaustive)}`);
    }
  }
}
