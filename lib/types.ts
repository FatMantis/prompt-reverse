// ===== 共享类型：前后端共用 =====

export type ProviderId = "openai" | "anthropic" | "gemini" | "qwen";

export type PromptStyle = "natural" | "sd" | "midjourney" | "flux";

export type OutputLanguage = "zh" | "en";

export interface ModelConfig {
  /** 模型 id，同时作为调用时传给 provider 的 model 名 */
  id: string;
  /** 展示名 */
  name: string;
  /** 所属 provider */
  provider: ProviderId;
  /** 是否原生支持整段视频（目前仅 Gemini 系列） */
  supportsVideo: boolean;
  /** 简短描述，用于 UI tooltip */
  description?: string;
}

/** /api/analyze 请求体 */
export interface AnalyzeRequest {
  /** 选择的模型 id（对应 ModelConfig.id） */
  modelId: string;
  /** 用户自带的 API Key，可选；不填则 fallback 到服务端环境变量 */
  apiKey?: string;
  /** 用户自定义 base url，可选 */
  baseUrl?: string;
  /**
   * 图像数据，data URL 形式（data:image/jpeg;base64,...）
   * - image 模式：长度 = 1
   * - video 模式：长度 = 抽取的帧数（通常 4-6）
   */
  images: string[];
  mode: "image" | "video";
  language?: OutputLanguage;
  style?: PromptStyle;
}

/** /api/analyze 成功响应 */
export interface AnalyzeResponse {
  prompt: string;
  model: string;
  elapsedMs: number;
  tokensUsed?: number;
}

/** /api/analyze 失败响应 */
export interface AnalyzeErrorResponse {
  error: string;
  code?: string;
}
