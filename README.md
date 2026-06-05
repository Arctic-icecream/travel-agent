# Travel Agent

一个面向真实旅行攻略工作流的轻量决策助手。

第一版聚焦两个入口：

- **单个项目深挖**：用户丢进一个餐厅、展览、景点、活动、链接或笔记片段，应用给出“推荐 / 可选 / 不推荐”和一句话理由。
- **目的地候选池**：用户围绕一个目的地收集候选项目，用极少的标签和判断帮助筛选。

当前版本是 React + TypeScript + Vite 的移动端优先前端骨架，后续可以接入搜索、社媒采集、地图、价格和预约数据源。

## 运行

```bash
npm install
npm run dev
```

如果在 Windows PowerShell 里遇到 `npm.ps1` 执行策略问题，可以使用：

```bash
npm.cmd install
npm.cmd run dev
```

开发服务器会同时启动：

- 前端：`http://127.0.0.1:5173`
- 后端：`http://127.0.0.1:8787`

## 后端能力

当前后端提供 `POST /api/research-item`。

- 如果配置了 `OPENAI_API_KEY`，会调用 OpenAI 做 AI 总结。
- 如果配置了 `BRAVE_SEARCH_API_KEY`，会优先走 Brave Search API。
- 如果没有搜索 key，会尝试使用 DuckDuckGo HTML 搜索作为开发期 fallback。
- 如果没有 `OPENAI_API_KEY`，会用检索结果 + 本地规则给出保守判断。

可选环境变量：

```bash
OPENAI_API_KEY=...
OPENAI_MODEL=gpt-4.1-mini
BRAVE_SEARCH_API_KEY=...
```

可以复制 `.env.example` 为 `.env` 后填写。`.env` 不会被提交到 git。

## 项目结构

- `src/App.tsx`：应用状态和页面切换。
- `src/views/`：两个主要页面，项目深挖和目的地候选池。
- `src/components/`：可复用界面组件。
- `src/lib/research.ts`：当前的本地判断逻辑，未来会替换为真实后端检索接口。
- `src/types.ts`：核心数据类型。
