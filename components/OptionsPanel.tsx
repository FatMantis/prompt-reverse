"use client";

import type { OutputLanguage, PromptStyle } from "@/lib/types";
import { cn } from "@/lib/utils";

interface OptionsPanelProps {
  language: OutputLanguage;
  setLanguage: (v: OutputLanguage) => void;
  style: PromptStyle;
  setStyle: (v: PromptStyle) => void;
  frameCount: number;
  setFrameCount: (v: number) => void;
  showFrameCount: boolean;
}

const LANGUAGES: { value: OutputLanguage; label: string }[] = [
  { value: "zh", label: "中文" },
  { value: "en", label: "English" },
];

const STYLES: { value: PromptStyle; label: string }[] = [
  { value: "natural", label: "自然语言" },
  { value: "sd", label: "Stable Diffusion" },
  { value: "midjourney", label: "Midjourney" },
  { value: "flux", label: "Flux" },
];

const FRAME_COUNTS = [4, 6, 8];

export function OptionsPanel({
  language,
  setLanguage,
  style,
  setStyle,
  frameCount,
  setFrameCount,
  showFrameCount,
}: OptionsPanelProps) {
  return (
    <div className="space-y-5">
      {/* 语言 */}
      <div>
        <label className="label-base">输出语言</label>
        <div className="tab-group">
          {LANGUAGES.map((l) => (
            <button
              key={l.value}
              type="button"
              onClick={() => setLanguage(l.value)}
              className={cn(
                "tab-item",
                language === l.value && "tab-item-active"
              )}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {/* 风格 */}
      <div>
        <label className="label-base">提示词风格</label>
        <div className="tab-group flex-wrap">
          {STYLES.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => setStyle(s.value)}
              className={cn("tab-item", style === s.value && "tab-item-active")}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* 视频帧数 */}
      {showFrameCount && (
        <div>
          <label className="label-base">视频帧数</label>
          <div className="tab-group">
            {FRAME_COUNTS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setFrameCount(n)}
                className={cn(
                  "tab-item min-w-12",
                  frameCount === n && "tab-item-active"
                )}
              >
                {n}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">
            均匀抽取 {frameCount} 帧进行分析
          </p>
        </div>
      )}
    </div>
  );
}

export default OptionsPanel;
