"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FileVideo, Image as ImageIcon, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type MediaKind = "image" | "video";

interface MediaUploaderProps {
  file: File | null;
  onChange: (file: File | null, kind: MediaKind | null) => void;
}

function detectKind(file: File): MediaKind | null {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  return null;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function MediaUploader({ file, onChange }: MediaUploaderProps) {
  const [dragOver, setDragOver] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const kind: MediaKind | null = file ? detectKind(file) : null;

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  const handleFile = useCallback(
    (f: File | null) => {
      if (!f) {
        onChange(null, null);
        return;
      }
      const k = detectKind(f);
      if (!k) {
        onChange(null, null);
        return;
      }
      onChange(f, k);
    },
    [onChange]
  );

  const onDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDragOver(false);
      const f = e.dataTransfer.files?.[0];
      if (f) handleFile(f);
    },
    [handleFile]
  );

  const onRemove = useCallback(() => {
    handleFile(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [handleFile]);

  return (
    <div className="card p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-200">上传媒体</h2>
        {file && (
          <button
            type="button"
            onClick={onRemove}
            className="btn-ghost !py-1 !text-xs"
          >
            <X size={14} /> 移除
          </button>
        )}
      </div>

      {!file && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 text-center transition",
            dragOver
              ? "border-brand-500 bg-brand-500/10"
              : "border-white/10 bg-slate-900/40 hover:border-white/25 hover:bg-slate-900/60"
          )}
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-600/20 text-brand-500">
            <Upload size={22} />
          </div>
          <div className="text-sm font-medium text-slate-200">
            点击或拖拽上传图片 / 视频
          </div>
          <div className="mt-1 text-xs text-slate-500">
            支持 JPG / PNG / WebP / MP4 / WebM 等
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
          />
        </div>
      )}

      {file && previewUrl && (
        <div className="space-y-3">
          <div className="overflow-hidden rounded-xl border border-white/10 bg-black/40">
            {kind === "image" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt={file.name}
                className="max-h-80 w-full object-contain"
              />
            ) : (
              <video
                src={previewUrl}
                controls
                playsInline
                className="max-h-80 w-full"
              />
            )}
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            {kind === "video" ? (
              <FileVideo size={14} className="text-brand-500" />
            ) : (
              <ImageIcon size={14} className="text-brand-500" />
            )}
            <span className="truncate font-medium text-slate-300">
              {file.name}
            </span>
            <span className="ml-auto shrink-0">{formatSize(file.size)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default MediaUploader;
