import type { ModelConfig, ProviderId } from "./types";

export const MODELS: ModelConfig[] = [
  {
    id: "gpt-4o",
    name: "GPT-4o",
    provider: "openai",
    supportsVideo: false,
    description: "OpenAI 旗舰视觉模型，综合效果最佳",
  },
  {
    id: "gpt-4o-mini",
    name: "GPT-4o mini",
    provider: "openai",
    supportsVideo: false,
    description: "OpenAI 轻量视觉模型，性价比高",
  },
  {
    id: "claude-3-5-sonnet-latest",
    name: "Claude 3.5 Sonnet",
    provider: "anthropic",
    supportsVideo: false,
    description: "Anthropic 视觉旗舰，细节描述强",
  },
  {
    id: "claude-3-5-haiku-latest",
    name: "Claude 3.5 Haiku",
    provider: "anthropic",
    supportsVideo: false,
    description: "Anthropic 轻量视觉模型",
  },
  {
    id: "gemini-1.5-pro",
    name: "Gemini 1.5 Pro",
    provider: "gemini",
    supportsVideo: true,
    description: "Google 旗舰，原生支持整段视频",
  },
  {
    id: "gemini-1.5-flash",
    name: "Gemini 1.5 Flash",
    provider: "gemini",
    supportsVideo: true,
    description: "Google 轻量，原生支持视频",
  },
  {
    id: "qwen-vl-max",
    name: "通义千问 VL-Max",
    provider: "qwen",
    supportsVideo: false,
    description: "阿里多模态旗舰，中文友好",
  },
  {
    id: "qwen-vl-plus",
    name: "通义千问 VL-Plus",
    provider: "qwen",
    supportsVideo: false,
    description: "阿里多模态轻量版",
  },
];

export function getModel(id: string): ModelConfig | undefined {
  return MODELS.find((m) => m.id === id);
}

export const PROVIDER_LABEL: Record<ProviderId, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  gemini: "Google Gemini",
  qwen: "阿里通义",
};
