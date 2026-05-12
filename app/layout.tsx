import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "反向提示词 / Prompt Reverse",
  description:
    "上传图片或视频，使用视觉大模型反向生成提示词 (prompt)，支持 OpenAI / Anthropic / Gemini / 通义千问。",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" className="dark">
      <body className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-950 to-slate-950 text-slate-100">
        {children}
      </body>
    </html>
  );
}
