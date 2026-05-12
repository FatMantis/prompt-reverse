import type { OutputLanguage, PromptStyle } from "./types";

/** 构造反向提示词的 system prompt */
export function buildSystemPrompt(opts: {
  language: OutputLanguage;
  style: PromptStyle;
  mode: "image" | "video";
}): string {
  const { language, style, mode } = opts;

  const langLine =
    language === "zh"
      ? "请使用简体中文输出，但保留英文领域术语（如 bokeh、cinematic、f/1.8 等）。"
      : "Output in English.";

  const styleLine = (() => {
    switch (style) {
      case "sd":
        return "风格：Stable Diffusion / NovelAI 风格的 tag 提示词，使用英文逗号分隔的短 tag，包含质量词（masterpiece, best quality, 8k, highly detailed 等）、主体、服饰、表情、姿态、场景、光照、镜头、画风等。不要使用完整句子。";
      case "midjourney":
        return "风格：Midjourney 自然语言提示词，英文，包含主体描述、氛围、艺术风格、媒介、光照、构图、镜头，最后加上参数（如 --ar 16:9 --style raw --v 6）。";
      case "flux":
        return "风格：Flux 风格提示词，英文，使用自然流畅的描述性句子，强调摄影感、细节、光影、材质。";
      case "natural":
      default:
        return "风格：自然语言描述，清晰分段，涵盖主体、场景、氛围、光照、构图、风格。";
    }
  })();

  const modeLine =
    mode === "video"
      ? "输入：多张按时间顺序抽取的关键帧，请综合分析整段视频的内容、运镜、动作变化，输出能复现该视频的提示词。如果可能，补充运镜关键词（如 dolly in, pan left, tracking shot）和时长建议。"
      : "输入：一张图片，请输出能让 AI 生图模型尽可能复现它的提示词。";

  return [
    "你是一个资深的 AI 生图/生视频提示词工程师（prompt engineer）。",
    "你的任务是看图反推：根据用户上传的图像或视频关键帧，写出能让 AI 模型复现它的提示词。",
    modeLine,
    styleLine,
    langLine,
    "注意：",
    "1. 输出要点要准确捕捉：主体、细节、材质、光照（方向/硬软/色温）、镜头（焦段/景深/角度）、画风、氛围。",
    "2. 不要解释、不要寒暄、不要包裹 markdown 代码块，直接输出可复制的提示词本体。",
    "3. 如果原图是特定艺术家/IP 风格，尝试识别并点名（但不要编造不存在的名字）。",
  ].join("\n");
}

export const USER_INSTRUCTION = "请根据图像内容，严格按上述要求输出反向提示词。";
