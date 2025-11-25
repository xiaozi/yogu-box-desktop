# 🎨 Yogu Box

**Yogu Box** 是一款基于 AI 的智能数字资产管理桌面应用，使用 **Electron**、**Vue 3** 和 **Qwen AI** 构建。它能够自动为您的资产生成描述，支持语义搜索，并通过智能分类和标签系统帮助您高效管理各类数字资产（图像、视频、文档等）。

## 📸 应用截图

<div align="center">
  <img src="docs/screenshot1.png" alt="Yogu Box 主界面" width="800"/>
  <p><em>主界面 - 智能资产管理</em></p>
  
  <img src="docs/screenshot2.png" alt="Yogu Box 功能展示" width="800"/>
  <p><em>功能展示 - AI 驱动的语义搜索</em></p>
</div>

## ✨ 核心特性

### 🤖 AI 驱动的智能功能
- **自动资产描述**：使用 Qwen 3 VL-Plus 模型为导入的图像自动生成详细的中文描述
- **语义搜索**：基于 Text-Embedding-V4 模型的向量搜索，理解搜索意图而非仅匹配关键词
- **智能分类**：AI 辅助的资产内容理解和分类

### 📦 资产管理
- **多格式支持**：支持图像、文章、视频、文档等多种数字资产类型
- **集合管理**：支持创建多级集合（子集合）组织资产
- **标签系统**：灵活的标签管理，支持批量添加和筛选
- **回收站**：安全删除机制，已删除的资产可以恢复
- **快速搜索**：实时搜索和过滤功能
- **文章编辑**：内置 Tiptap 富文本编辑器，支持 Markdown 格式

### 🎨 现代化界面
- **响应式布局**：自适应的瀑布流图像展示
- **主题支持**：内置 Light、Dark、Auto 三种主题模式
- **Lucide 图标**：使用现代化的 Lucide 图标库
- **扁平化设计**：现代简洁的无阴影扁平化界面风格

### 🔧 技术特性
- **向量存储**：使用 Faiss 进行高性能向量搜索，SQLite 存储元数据
- **高性能**：基于 better-sqlite3 的本地数据库，无需网络连接
- **类型安全**：全链路 TypeScript 支持
- **热更新**：开发模式下的即时代码更新

## 🚀 快速开始

### 前置要求
- Node.js 18+
- npm

### 1️⃣ 获取应用
从应用发布渠道获取安装包并安装到您的设备。

### 2️⃣ 安装依赖
```bash
npm install
```

### 3️⃣ 启动开发服务器
```bash
npm start
```

### 4️⃣ 配置 API Key
首次启动应用后，进入 **设置页面** 配置您的 DashScope API Key：
- 点击左下角的设置图标
- 在 "AI 配置" 部分输入您的 API Key
- 点击保存

> 💡 获取 API 密钥：访问 [阿里云 DashScope](https://dashscope.console.aliyun.com/apiKey) 注册并获取 API 密钥

### 5️⃣ 打包应用
```bash
npm run package  # 打包当前平台
npm run make     # 创建安装包
```

## 📁 项目结构

```
yogu-box-desktop/
├── src/
│   ├── main/              # Electron 主进程
│   │   ├── index.ts       # 主进程入口
│   │   ├── database.ts    # SQLite 数据库配置
│   │   └── services/      # 业务服务层
│   │       ├── ai.service.ts           # AI 服务（图像描述、文本嵌入）
│   │       ├── asset.service.ts        # 资产管理服务
│   │       ├── collection.service.ts   # 集合管理服务
│   │       ├── tag.service.ts          # 标签管理服务
│   │       ├── article.service.ts      # 文章管理服务
│   │       ├── file-import.service.ts  # 文件导入服务
│   │       └── embedding-storage.service.ts  # 向量存储服务
│   ├── preload/           # 预加载脚本
│   │   └── preload.ts     # contextBridge API
│   ├── app/               # Vue 应用（渲染进程）
│   │   ├── components/    # Vue 组件
│   │   ├── views/         # 页面视图
│   │   │   ├── HomeView.vue      # 主页面（图像展示）
│   │   │   ├── TagsView.vue      # 标签管理
│   │   │   ├── ArticleView.vue   # 文章编辑器
│   │   │   └── SettingsView.vue  # 设置页面
│   │   ├── stores/        # Pinia 状态管理
│   │   └── router/        # Vue Router 配置
│   └── types/             # TypeScript 类型定义
├── database.sql           # 数据库 schema
├── forge.config.ts        # Electron Forge 配置
└── package.json
```

## 🛠️ 技术栈

### 前端
- **Vue 3** - 渐进式 JavaScript 框架
- **Vue Router** - 官方路由管理
- **Pinia** - 状态管理
- **TailwindCSS** - 实用优先的 CSS 框架
- **Lucide Icons** - 精美的图标库
- **Tiptap** - 无头富文本编辑器

### 后端（主进程）
- **Electron** - 跨平台桌面应用框架
- **TypeScript** - JavaScript 的类型超集
- **Better-SQLite3** - 快速的同步 SQLite3 驱动
- **faiss-node** - Meta Faiss 的 Node.js 绑定，用于高效向量搜索
- **OpenAI SDK** - 用于调用 Qwen AI 服务
- **Sharp** - 高性能图像处理

### 构建工具
- **Vite** - 下一代前端构建工具
- **Electron Forge** - Electron 应用打包和分发工具

## 🎯 功能详解

### AI 资产描述
当您导入资产时，应用会自动：
1. 对于图像资产，使用 Sharp 生成缩略图
2. 调用 Qwen 3 VL-Plus 模型生成资产描述（支持图像分析）
3. 使用 Text-Embedding-V4 将描述转换为向量
4. 将向量存储到 SQLite 数据库中

### 语义搜索
搜索功能不仅匹配文件名，还能：
1. 将搜索词转换为嵌入向量
2. 在向量空间中查找相似的资产
3. 返回语义上相关的结果
4. 支持按集合和标签过滤

### 集合组织
- 创建多级集合结构
- 拖拽资产到集合
- 支持子集合嵌套
- 批量操作资产

### 标签管理
- 创建和管理标签
- 批量为资产添加标签
- 按标签筛选和搜索
- 标签使用统计

### 📝 文章编辑
- 内置功能强大的富文本编辑器
- 支持创建、编辑和保存文章
- 文章内容自动生成向量索引，支持语义搜索
- 支持中英文界面切换

## ⚙️ 配置说明

### API 配置
- **DashScope API Key**：在应用的设置页面配置，用于 AI 功能（图像描述生成和语义搜索）
- 获取 API Key：访问 [阿里云 DashScope 控制台](https://dashscope.console.aliyun.com/apiKey)

### 数据存储
- **数据库位置**：应用会在用户数据目录创建 `yogu-box.db`
- **资产存储**：原始文件和缩略图存储在应用数据目录
- **向量维度**：1536（与 Text-Embedding-V4 匹配）

## 🙏 致谢

- [Qwen](https://www.alibabacloud.com/help/en/dashscope/) - 提供强大的 AI 能力
- [Faiss](https://github.com/facebookresearch/faiss) - Meta 开源的高效向量搜索库
- [Electron](https://www.electronjs.org/) - 跨平台桌面应用框架
- [Vue.js](https://vuejs.org/) - 渐进式 JavaScript 框架
