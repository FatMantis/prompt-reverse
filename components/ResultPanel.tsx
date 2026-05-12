"use client";

import { useEffect, useState } from "react";
import { Check, Copy, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

interface ResultPanelProps {
  prompt: string;
  model: string;
  elapsedMs: number;
  onRegenerate: () => void;
  disabled?: boolean;
}

export function ResultPanel({
  prompt,
  model,
  elapsedMs,
  onRegenerate,
  disabled,
}: ResultPanelProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const onCopy = async () => {
    if (!prompt) return;
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
    } catch {
      // ignored
    }
  };

  return (
    <div className="card p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-200">反向提示词</h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCopy}
            disabled={!prompt}
            className={cn("btn-ghost", copied && "!text-emerald-400")}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? "已复制" : "复制"}
          </button>
          <button
            type="button"
            onClick={onRegenerate}
            disabled={disabled}
            className="btn-ghost"
          >
            <RefreshCw size={14} />
            重新生成
          </button>
        </div>
      </div>

      <textarea
        readOnly
        rows={12}
        value={prompt}
        placeholder="生成的提示词将显示在这里..."
        className="input-base resize-y font-mono text-sm leading-relaxed"
      />

      {(model || elapsedMs > 0) && (
        <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
          <span>
            {model && <>模型：<span className="text-slate-400">{model}</span></>}
          </span>
          <span>
            {elapsedMs > 0 && <>耗时：{(elapsedMs / 1000).toFixed(2)}s</>}
          </span>
        </div>
      )}
    </div>
  );
}

export default ResultPanel;
