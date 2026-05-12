"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Sparkles, Wand2 } from "lucide-react";
import type {
  AnalyzeRequest,
  AnalyzeResponse,
  OutputLanguage,
  PromptStyle,
} from "@/lib/types";
import { MODELS, getModel } from "@/lib/models";
import { fileToDataUrl, resizeImage } from "@/lib/image-utils";
import { extractFrames } from "@/lib/video-frames";
import { cn } from "@/lib/utils";

import { useApiKeys } from "@/hooks/useApiKeys";
import { MediaUploader, type MediaKind } from "@/components/MediaUploader";
import { ApiKeyPanel } from "@/components/ApiKeyPanel";
import { ModelPicker } from "@/components/ModelPicker";
import { OptionsPanel } from "@/components/OptionsPanel";
import { ResultPanel } from "@/components/ResultPanel";
import { Spinner } from "@/components/Spinner";

type Stage = "idle" | "preparing" | "extracting" | "calling";

export default function HomePage() {
  const api = useApiKeys();

  const [file, setFile] = useState<File | null>(null);
  const [kind, setKind] = useState<MediaKind | null>(null);

  const [modelId, setModelId] = useState<string>(MODELS[0]?.id ?? "");
  const [language, setLanguage] = useState<OutputLanguage>("zh");
  const [style, setStyle] = useState<PromptStyle>("natural");
  const [frameCount, setFrameCount] = useState<number>(6);

  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState<string | null>(null);

  const [result, setResult] = useState<AnalyzeResponse | null>(null);

  const selectedModel = getModel(modelId);
  const loading = stage !== "idle";

  const needsVideoFrameWarning = useMemo(
    () =>
      kind === "video" && selectedModel && !selectedModel.supportsVideo,
    [kind, selectedModel]
  );

  const keyFilled = selectedModel
    ? !!(api.getKey(selectedModel.provider) ?? "").trim()
    : false;

  const canSubmit = !!file && !loading && !!selectedModel && keyFilled;

  const stageText: Record<Stage, string> = {
    idle: "",
    preparing: "准备图像...",
    extracting: `抽取视频关键帧 (${frameCount})...`,
    calling: `调用 ${selectedModel?.name ?? ""} 模型...`,
  };

  const onMediaChange = (f: File | null, k: MediaKind | null) => {
    setFile(f);
    setKind(k);
    setError(null);
  };

  async function handleSubmit() {
    if (!file || !selectedModel) return;
    setError(null);
    setResult(null);

    try {
      // 1. 准备 images
      let images: string[] = [];
      let mode: "image" | "video";

      if (kind === "video") {
        setStage("extracting");
        images = await extractFrames(file, frameCount);
        mode = "video";
      } else {
        setStage("preparing");
        const dataUrl = await fileToDataUrl(file);
        const resized = await resizeImage(dataUrl, 1280);
        images = [resized];
        mode = "image";
      }

      // 2. 调用后端
      setStage("calling");
      const apiKey = api.getKey(selectedModel.provider);
      const baseUrl = api.getBaseUrl(selectedModel.provider);

      const body: AnalyzeRequest = {
        modelId: selectedModel.id,
        apiKey: apiKey || undefined,
        baseUrl: baseUrl || undefined,
        images,
        mode,
        language,
        style,
      };

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });

      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          (data && typeof data === "object" && "error" in data
            ? String((data as { error?: unknown }).error ?? "")
            : "") || `请求失败 (${res.status})`;
        throw new Error(msg);
      }

      setResult(data as AnalyzeResponse);
    } catch (e) {
      setError(e instanceof Error ? e.message : "未知错误");
    } finally {
      setStage("idle");
    }
  }

  const disabledReason = (() => {
    if (!file) return "请先上传图片或视频";
    if (!keyFilled && selectedModel)
      return `请先在 API Keys 面板配置 ${selectedModel.provider} 的 Key`;
    return "";
  })();

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-4 py-10 md:px-8 lg:py-14">
      {/* Header */}
      <header className="mb-10 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
          <Sparkles size={12} className="text-brand-500" />
          Vision → Prompt
        </div>
        <h1 className="bg-gradient-to-r from-white via-purple-200 to-brand-500 bg-clip-text text-4xl font-bold tracking-tight text-transparent md:text-5xl">
          反向提示词 Prompt Reverse
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-400 md:text-base">
          上传图片或视频，使用多家视觉大模型反向生成高质量提示词，支持多种提示词风格与输出语言。
        </p>
      </header>

      {/* Main grid */}
      <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
        {/* LEFT */}
        <div className="space-y-6">
          <MediaUploader file={file} onChange={onMediaChange} />
          <ApiKeyPanel api={api} />
        </div>

        {/* RIGHT */}
        <div className="space-y-6">
          <div className="card space-y-5 p-5">
            <ModelPicker value={modelId} onChange={setModelId} />

            {needsVideoFrameWarning && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                <span>
                  该模型不支持原生视频，将抽取关键帧（{frameCount} 帧）进行分析。
                </span>
              </div>
            )}

            <OptionsPanel
              language={language}
              setLanguage={setLanguage}
              style={style}
              setStyle={setStyle}
              frameCount={frameCount}
              setFrameCount={setFrameCount}
              showFrameCount={kind === "video"}
            />

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!canSubmit}
                className="btn-primary w-full py-3.5 text-base"
                title={!canSubmit ? disabledReason : undefined}
              >
                {loading ? (
                  <>
                    <Spinner size={16} />
                    <span>{stageText[stage]}</span>
                  </>
                ) : (
                  <>
                    <Wand2 size={16} />
                    <span>生成提示词</span>
                  </>
                )}
              </button>
              {!canSubmit && !loading && disabledReason && (
                <p className="text-center text-xs text-slate-500">
                  {disabledReason}
                </p>
              )}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className={cn(
                "rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300"
              )}
            >
              <div className="mb-1 flex items-center gap-2 font-semibold">
                <AlertTriangle size={14} /> 生成失败
              </div>
              <div className="text-xs text-red-200/80">{error}</div>
            </div>
          )}

          <ResultPanel
            prompt={result?.prompt ?? ""}
            model={result?.model ?? ""}
            elapsedMs={result?.elapsedMs ?? 0}
            onRegenerate={handleSubmit}
            disabled={!canSubmit}
          />
        </div>
      </div>

      <footer className="mt-12 text-center text-xs text-slate-600">
        Key 仅存在浏览器本地 · 不会上传到 Prompt Reverse 服务端
      </footer>
    </main>
  );
}
