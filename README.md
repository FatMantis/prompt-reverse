# 反向提示词 · Prompt Reverse

上传图片或视频，使用视觉大模型反向生成能复现它的提示词（prompt）。

- 支持四家主流视觉模型：**OpenAI GPT-4o / Anthropic Claude 3.5 / Google Gemini 1.5 / 阿里通义 VL**
- 支持四种提示词风格：自然语言 / Stable Diffusion / Midjourney / Flux
- 视频：浏览器端用纯 Canvas 均匀抽取关键帧后送模型分析
- API Key 仅保存在浏览器 `localStorage`，不经过本站服务端存储
- 深色 UI，Tailwind + lucide-react，移动端友好

## 技术栈

| 层 | 技术 |
| --- | --- |
| Framework | Next.js 14 (App Router) + React 18 + TypeScript |
| Styling | Tailwind CSS |
| 视频抽帧 | 浏览器原生 `<video>` + Canvas（无 ffmpeg 依赖） |
| 模型调用 | 原生 `fetch`（不依赖任何 SDK） |

## 快速开始

```bash
# 1. 克隆
git clone https://github.com/FatMantis/prompt-reverse.git
cd prompt-reverse

# 2. 安装依赖
npm install

# 3. 启动开发服务器
npm run dev
# 打开 http://localhost:3000
```

## UI 预览（不调模型）

不想跑真实项目的话，可以直接在浏览器里打开仓库里的 `demo.html` —— 纯静态页面，能预览整套 UI 的交互效果（上传、切模型、切风格、loading 动画等，结果用预置数据模拟）。

在线预览：<https://raw.githack.com/FatMantis/prompt-reverse/main/demo.html>

## API Key 配置

两种方式任选（前端优先）：

### 方式 A：前端页面填写（推荐）

打开页面 → 左侧 `API Keys` 面板 → 填入对应 provider 的 Key，即存在本地浏览器。

### 方式 B：服务端环境变量

复制 `.env.example` 为 `.env.local`，按需填写：

```env
OPENAI_API_KEY=
OPENAI_BASE_URL=https://api.openai.com/v1

ANTHROPIC_API_KEY=
ANTHROPIC_BASE_URL=https://api.anthropic.com

GEMINI_API_KEY=
GEMINI_BASE_URL=https://generativelanguage.googleapis.com

QWEN_API_KEY=
QWEN_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
```

若前端未配 Key，后端会自动回落到这里的环境变量。

## 项目结构

```
prompt-reverse/
├── app/
│   ├── api/analyze/route.ts      # 后端统一入口（校验 → 路由到 provider）
│   ├── layout.tsx / page.tsx     # 主页面
│   └── globals.css               # Tailwind + 组件类
├── components/
│   ├── MediaUploader.tsx         # 拖拽上传 + 预览
│   ├── ApiKeyPanel.tsx           # Key 折叠面板（localStorage）
│   ├── ModelPicker.tsx           # 模型下拉（按 provider 分组）
│   ├── OptionsPanel.tsx          # 语言 / 风格 / 视频帧数
│   ├── ResultPanel.tsx           # 结果 + 复制 + 重新生成
│   └── Spinner.tsx
├── hooks/
│   └── useApiKeys.ts             # localStorage hook
└── lib/
    ├── types.ts                  # 前后端共享类型契约
    ├── models.ts                 # 模型清单 + provider 映射
    ├── prompts.ts                # system prompt 构造
    ├── image-utils.ts            # 浏览器端图片压缩
    ├── video-frames.ts           # 浏览器端视频抽帧
    ├── utils.ts                  # cn / parseDataUrl
    └── providers/
        ├── types.ts              # Provider 接口 + fetchJson + ProviderHttpError
        ├── openai.ts             # Chat Completions（GPT-4o 系列）
        ├── anthropic.ts          # Messages API（Claude 3.5 系列）
        ├── gemini.ts             # generateContent（Gemini 1.5 系列）
        ├── qwen.ts               # DashScope 兼容模式（Qwen-VL）
        └── index.ts              # getProviderCall / providerEnvVar
```

## 添加自定义模型

编辑 `lib/models.ts`，在 `MODELS` 数组追加一项：

```ts
{
  id: "your-model-id",       // 调用时透传给 provider
  name: "展示名",
  provider: "openai",        // openai | anthropic | gemini | qwen
  supportsVideo: false,
  description: "简介",
}
```

若要新增 provider，实现 `lib/providers/your-provider.ts`（符合 `ProviderCall` 接口），在 `index.ts` 的 `getProviderCall` 中注册即可。

## 部署

**Vercel** 一键部署即可（Serverless 函数已配 `runtime="nodejs"`、`maxDuration=60`）。

若视频较大、耗时超过 60s，考虑：
- 减少帧数（4 帧）
- 图片压缩（`lib/image-utils.ts` 中 `maxSize` 默认 1280）
- 升级到 Vercel Pro 提高 maxDuration

## 安全

- API Key 只保存在浏览器 `localStorage`
- 请求只在**你的 Next.js 服务端**中转，不经任何第三方
- 服务端错误日志会脱敏 `sk-*` / `Bearer xxx` 等 Key 形态
- 建议生产环境部署在 HTTPS 下

## License

MIT
