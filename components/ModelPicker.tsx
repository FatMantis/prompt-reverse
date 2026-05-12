"use client";

import { ChevronDown, Sparkles } from "lucide-react";
import { MODELS, PROVIDER_LABEL, getModel } from "@/lib/models";
import type { ProviderId } from "@/lib/types";

interface ModelPickerProps {
  value: string;
  onChange: (id: string) => void;
}

const PROVIDERS = Object.keys(PROVIDER_LABEL) as ProviderId[];

export function ModelPicker({ value, onChange }: ModelPickerProps) {
  const current = getModel(value);

  return (
    <div className="space-y-2">
      <label className="label-base">视觉模型</label>

      <div className="relative">
        <Sparkles
          size={14}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-brand-500"
        />
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="input-base cursor-pointer appearance-none pl-8 pr-9"
        >
          {PROVIDERS.map((p) => {
            const models = MODELS.filter((m) => m.provider === p);
            if (models.length === 0) return null;
            return (
              <optgroup key={p} label={PROVIDER_LABEL[p]}>
                {models.map((m) => (
                  <option key={m.id} value={m.id} title={m.description}>
                    {m.name}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>
        <ChevronDown
          size={14}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
      </div>

      {current?.description && (
        <p className="text-xs text-slate-500">{current.description}</p>
      )}
    </div>
  );
}

export default ModelPicker;
