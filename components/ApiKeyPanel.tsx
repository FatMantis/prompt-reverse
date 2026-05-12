"use client";

import { useState } from "react";
import { ChevronDown, Eye, EyeOff, KeyRound } from "lucide-react";
import { PROVIDER_LABEL } from "@/lib/models";
import type { ProviderId } from "@/lib/types";
import type { UseApiKeysReturn } from "@/hooks/useApiKeys";
import { cn } from "@/lib/utils";

interface ApiKeyPanelProps {
  api: UseApiKeysReturn;
}

const PROVIDERS = Object.keys(PROVIDER_LABEL) as ProviderId[];

export function ApiKeyPanel({ api }: ApiKeyPanelProps) {
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState<Partial<Record<ProviderId, boolean>>>(
    {}
  );

  const filledCount = PROVIDERS.filter((p) => !!api.getKey(p)).length;

  return (
    <div className="card overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 px-5 py-4 text-left transition hover:bg-white/5"
      >
        <KeyRound size={16} className="text-brand-500" />
        <div className="flex-1">
          <div className="text-sm font-semibold text-slate-200">API Keys</div>
          <div className="text-xs text-slate-500">
            {filledCount > 0
              ? `已配置 ${filledCount} 个 provider`
              : "尚未配置任何 Key"}
          </div>
        </div>
        <ChevronDown
          size={16}
          className={cn(
            "text-slate-400 transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div className="space-y-4 border-t border-white/10 px-5 py-5">
          {PROVIDERS.map((p) => {
            const show = visible[p] ?? false;
            return (
              <div key={p} className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-300">
                    {PROVIDER_LABEL[p]}
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setVisible((v) => ({ ...v, [p]: !v[p] }))
                    }
                    className="text-slate-500 transition hover:text-slate-200"
                    aria-label={show ? "隐藏" : "显示"}
                  >
                    {show ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
                <input
                  type={show ? "text" : "password"}
                  placeholder="API Key"
                  value={api.getKey(p) ?? ""}
                  onChange={(e) => api.setKey(p, e.target.value)}
                  autoComplete="off"
                  className="input-base font-mono"
                />
                <input
                  type="text"
                  placeholder="自定义 Base URL（可选）"
                  value={api.getBaseUrl(p) ?? ""}
                  onChange={(e) => api.setBaseUrl(p, e.target.value)}
                  autoComplete="off"
                  className="input-base font-mono text-xs"
                />
              </div>
            );
          })}
          <p className="pt-1 text-[11px] leading-relaxed text-slate-500">
            Key 仅保存在本地 localStorage，不上传服务器。
          </p>
        </div>
      )}
    </div>
  );
}

export default ApiKeyPanel;
