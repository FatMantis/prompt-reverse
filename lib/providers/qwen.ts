// ===== 通义千问（DashScope OpenAI 兼容模式）调用 =====
import { callOpenAICompatible } from "./openai";
import type { ProviderCall } from "./types";

const DEFAULT_BASE_URL = "https://dashscope.aliyuncs.com/compatible-mode/v1";

/**
 * DashScope 的 OpenAI 兼容接口，与 OpenAI 的消息结构一致（user.content 是数组，
 * 包含 text 与 image_url），仅 baseUrl 不同。直接复用 openai 的实现。
 */
export const callQwen: ProviderCall = (opts) => callOpenAICompatible(opts, DEFAULT_BASE_URL);
