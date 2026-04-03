# 🍌 Prompt Vault

一个精致的全栈 Next.js 应用，用于提取 Nano Banana 风格的 AI 图像提示词和核心色板。

## ✨ 功能特性

- 🖼️ **拖拽上传** - 简洁的拖放区域支持批量图片上传
- 🤖 **AI 分析** - 调用 Kimi API 视觉接口智能分析图片
- 🎨 **色板提取** - 自动提取图片中的 5 个核心色值
- 📋 **一键复制** - 快速复制提示词，2 秒反馈提示
- 📁 **自定义分类** - 创建文件夹归档管理提示词卡片
- 💾 **本地存储** - LocalStorage 持久化，刷新不丢失
- 🪟 **磨砂玻璃** - 精致的 Glassmorphism 视觉设计

## 🚀 快速开始

### 1. 安装依赖

```bash
cd prompt-vault
npm install
```

### 2. 配置环境变量

复制 `.env.local` 文件并填入你的 Kimi API Key：

```bash
cp .env.local .env.local
```

编辑 `.env.local`：
```
KIMI_API_KEY=your_kimi_api_key_here
```

> 获取 API Key: https://platform.moonshot.cn/

### 3. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000

## 🎨 Nano Banana 风格

这是一种独特的视觉风格，特点包括：
- 超高饱和度的霓虹色彩
- 梦幻赛博朋克氛围与柔和渐变
- 糖果般的光泽质感
- 可爱元素与未来感结合
- 全息彩虹效果

## 🛠️ 技术栈

- **框架**: Next.js 16 + React 19 + TypeScript
- **样式**: Tailwind CSS 4
- **图标**: Lucide React
- **AI**: Kimi Vision API (Moonshot)
- **存储**: LocalStorage

## 📁 项目结构

```
prompt-vault/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── analyze/
│   │   │       └── route.ts      # Kimi API 路由
│   │   ├── globals.css            # 全局样式 + 磨砂玻璃效果
│   │   ├── layout.tsx             # 根布局
│   │   └── page.tsx               # 主页面组件
│   └── types/
│       └── index.ts               # TypeScript 类型定义
├── .env.local                     # 环境变量
└── README.md
```

## 🔒 环境变量

| 变量名 | 说明 | 必填 |
|--------|------|------|
| `KIMI_API_KEY` | Moonshot Kimi API 密钥 | ✅ |

## 💡 使用技巧

1. **批量上传**: 支持同时拖拽多张图片
2. **色值复制**: 点击色块即可复制 Hex 值
3. **快速归档**: 悬停卡片右上角选择文件夹归档
4. **分类管理**: 左侧边栏创建自定义文件夹

## 📄 License

MIT License
