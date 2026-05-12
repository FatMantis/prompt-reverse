// 浏览器端：从视频文件中抽取关键帧，输出 data URL 列表（jpeg）

const MAX_W = 1280;
const MAX_H = 720;

/**
 * 从视频文件中均匀抽取 count 帧，返回 data URL 数组。
 * 纯 Canvas 实现，不依赖 ffmpeg.wasm。
 */
export async function extractFrames(
  file: File,
  count: number
): Promise<string[]> {
  if (count <= 0) return [];

  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.src = url;
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.crossOrigin = "anonymous";
  // 避免被插入 DOM，但部分浏览器需要 document 附加才会解码帧
  video.style.position = "fixed";
  video.style.left = "-99999px";
  video.style.top = "-99999px";
  video.style.width = "1px";
  video.style.height = "1px";
  video.style.opacity = "0";
  document.body.appendChild(video);

  const cleanup = () => {
    try {
      video.pause();
    } catch {
      // ignore
    }
    video.removeAttribute("src");
    video.load();
    if (video.parentNode) video.parentNode.removeChild(video);
    URL.revokeObjectURL(url);
  };

  try {
    await waitForEvent(video, "loadedmetadata");

    // Safari 等浏览器需要先尝试播放/加载一小段才有数据
    if (!isFinite(video.duration) || video.duration <= 0) {
      throw new Error("无法读取视频时长");
    }

    const { videoWidth, videoHeight, duration } = video;
    const { targetW, targetH } = fit(videoWidth || MAX_W, videoHeight || MAX_H);

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("无法创建 canvas 2d 上下文");

    const frames: string[] = [];
    for (let i = 0; i < count; i++) {
      const t = (duration * (i + 1)) / (count + 1);
      await seekTo(video, t);
      ctx.drawImage(video, 0, 0, targetW, targetH);
      frames.push(canvas.toDataURL("image/jpeg", 0.85));
    }

    return frames;
  } finally {
    cleanup();
  }
}

function fit(
  w: number,
  h: number
): { targetW: number; targetH: number } {
  const scale = Math.min(MAX_W / w, MAX_H / h, 1);
  return {
    targetW: Math.max(1, Math.round(w * scale)),
    targetH: Math.max(1, Math.round(h * scale)),
  };
}

function waitForEvent(el: HTMLVideoElement, name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const onEvent = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error(`视频加载失败 (${name})`));
    };
    const cleanup = () => {
      el.removeEventListener(name, onEvent);
      el.removeEventListener("error", onError);
    };
    el.addEventListener(name, onEvent, { once: true });
    el.addEventListener("error", onError, { once: true });
  });
}

function seekTo(video: HTMLVideoElement, time: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const onSeeked = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error("视频 seek 失败"));
    };
    const cleanup = () => {
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("error", onError);
    };
    video.addEventListener("seeked", onSeeked, { once: true });
    video.addEventListener("error", onError, { once: true });
    try {
      // clamp
      const d = video.duration;
      const target = Math.max(0, Math.min(time, Math.max(0, d - 0.05)));
      video.currentTime = target;
    } catch (e) {
      cleanup();
      reject(e instanceof Error ? e : new Error("seek 失败"));
    }
  });
}
