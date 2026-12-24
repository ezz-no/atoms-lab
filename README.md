# Atoms Lab

> 一个完全运行在浏览器里的 AI 应用构建器：用一句自然语言描述想法，由**真实大模型**生成可运行的多文件网页应用，实时预览、持续迭代、版本回退、一键分享。

- **在线体验**：https://ezz-no.github.io/atoms-lab/
- **源码**：https://github.com/ezz-no/atoms-lab
- **技术形态**：纯静态站点（HTML / CSS / 原生 ES Modules），无构建步骤、无需注册；附一个零依赖本地中继用于转发 OpenCode Go
- **默认模型供应商**：OpenCode Go（`https://opencode.ai/inference/go/openai/v1`），也支持任意 OpenAI 兼容接口
- **重要说明**：项目里**没有任何本地模板拼装 / 确定性假生成 / 离线回退**。所有应用代码都来自模型响应；模型不可用时只报错，不伪造产物。

![首页](docs/home.png)

## 目录

- [这是什么](#这是什么)
- [功能一览](#功能一览)
- [实现思路与关键取舍](#实现思路与关键取舍)
- [OpenCode 供应商与模型配置](#opencode-供应商与模型配置)
- [本地运行与测试](#本地运行与测试)
- [生成与校验管线](#生成与校验管线)
- [数据模型与持久化](#数据模型与持久化)
- [当前完成程度](#当前完成程度)
- [如果继续投入时间](#如果继续投入时间)
- [本地运行与测试](#本地运行与测试)
- [部署到 GitHub Pages](#部署到-github-pages)
- [目录结构](#目录结构)

## 这是什么

Atoms 的核心体验是「描述 → 智能体生成 → 可视化预览 → 持续迭代」。这个 Demo 把这条主链路完整搬进了浏览器：

1. 在「设置 → 生成引擎」里配置 OpenCode 或其他 OpenAI 兼容模型的 API Key；
2. 在首页描述想要的应用，或点选一个起始 prompt 模板；
3. 观看真实请求过程：准备请求 → 调用模型 → 写入模型返回的文件 → 代码校验 → 构建预览；
4. 在右侧沙盒 iframe 里直接操作生成出来的应用（它有自己的 `localStorage` 持久化）；
5. 在对话里继续追问修改：每次都会把**当前全部文件**连同新要求发回模型，生成新版本；
6. 随时切回历史版本、查看源码、导出单文件 HTML，或生成一个**不依赖服务器**的分享链接（应用被 gzip 压缩后编码在 URL fragment 里，对方打开即可预览并一键 Remix）。

![工作台](docs/workspace.png)

## 功能一览

| 能力 | 说明 |
| --- | --- |
| 真实模型驱动 | 描述与迭代请求直接发送给配置的大模型，由其输出完整应用文件；零硬编码生成逻辑 |
| OpenCode 默认接入 | 预置 Go 官方 chat-completions 地址与模型列表（deepseek-v4.1-flash / glm-5.3 / kimi-k3 / minimax-m3.1-flash 等） |
| 真实可交互预览 | 模型产出的应用在沙盒 iframe 中运行，支持自己的状态与 `localStorage` 持久化 |
| 智能体执行轨迹 | 实时展示每一步（准备请求 / 调用模型 / 写入各文件 / 校验），最终回复附带可折叠 trace、模型名与版本号 |
| 代码校验 | 检查文档结构、CSS 花括号配对、JavaScript 语法（`new Function` 编译检查）、是否依赖外部网络，并展示通过项与告警 |
| 多文件代码视图 | 文件 tab + 语法高亮 + 行号 + 一键复制 |
| 版本历史 | 每次生成/修改都保存为不可变版本，可随时切回旧版本；生成应用的数据 key 稳定，跨版本保留 |
| 分享链接 | 浏览器原生 `CompressionStream('gzip')` + base64url 编码进 URL hash，纯静态也能分享；接收方可直接预览并 Remix |
| 导出与备份 | 导出可独立打开的单文件 HTML；导出 / 导入整个工作区 JSON 备份 |
| 多供应商 | OpenCode（默认）、OpenAI、DeepSeek、OpenRouter、自定义 OpenAI 兼容端点 |
| 响应式 & 双语 | 桌面三栏工作台、移动端抽屉 + Tab 切换；界面支持中 / 英切换，生成应用语言由模型按 prompt 决定 |
| 主题 | 工作台支持亮 / 暗主题；明暗切换由模型生成的页面自行实现 |

## 实现思路与关键取舍

### 架构

```mermaid
flowchart LR
  subgraph Browser["浏览器（GitHub Pages 静态托管）"]
    UI["UI 工作台<br/>项目 / 对话 / 预览 / 代码 / 版本"]
    LLM["真实模型调用<br/>OpenCode / OpenAI 兼容 /chat/completions"]
    PIPE["产物管线<br/>JSON 解析 · 文件白名单 · 校验 · 内联预览"]
    STORE["localStorage<br/>项目、版本、消息、设置"]
    PREVIEW["沙盒 iframe<br/>生成应用 + 自有 localStorage"]
    SHARE["分享编码<br/>gzip + base64url → URL hash"]
  end
  UI --> LLM --> PIPE --> PREVIEW
  UI --> STORE
  UI --> SHARE
```

### 关键取舍

| 决策 | 原因 | 代价 |
| --- | --- | --- |
| **只接真实模型，删除确定性生成器** | "AI 生成应用"应来自模型推理；硬编码模板会让 Demo 变成静态假演示 | 首次使用必须配置一个可用的模型 API Key 与有效订阅；无 Key 时明确提示配置，不生成任何代码 |
| **默认 OpenCode Go + 可选本地中继** | 预置官方端点与模型池；中继在同域转发请求、补 CORS 响应头与 `x-opencode-session`，不落盘、不记录 Key | OpenCode 官方端点不允许浏览器直连，因此静态托管页必须改填支持 CORS 的网关，或用 `relay.mjs` 启动本地中继 |
| **页面纯静态、中继可选** | GitHub Pages 直接托管页面；需要 OpenCode Go 时本地跑 `node relay.mjs` 即可，项目/对话数据仍不出浏览器 | 没有跨设备云同步；分享依赖 URL 长度；API Key 只能放浏览器本地 |
| **API Key 仅存 localStorage** | 免去账号体系和后端密钥存储，Key 只发往用户自己填的端点 | 浏览器直连适合个人 Demo；公开给陌生人使用时，应加一层服务端代理/配额 |
| **生成物约束为 `index.html` / `styles.css` / `app.js`** | 预览、导出、分享、校验共用同一条管线；纯原生无构建 | 不支持 npm 依赖与前端框架；换来完全可控、可离线打开的产物 |
| **预览 `srcdoc` + `allow-same-origin`** | 生成应用可使用 `localStorage`，迭代后数据不丢；父页可读取预览文档做验证 | 只运行受约束的模型产物；对外部不可信代码需更严格的沙盒 |
| **分享编码进 URL fragment** | 静态站点无服务器，fragment 不发送到服务器，天然私有且可离线解析 | 链接有数 KB 级长度，个别聊天工具可能折叠但不影响打开 |
| **版本不可变 + 稳定数据 key** | 回退只是切换快照；生成应用的数据 key 基于项目 id，模型改写后用户数据仍在 | 版本占 localStorage（约 5MB 上限），提供导出备份与清空入口 |
| **不引入 UI 框架/构建工具** | 原生 ES Modules，零依赖、零编译；上传即运行 | 组件复用靠模块与函数而非框架；代码量小、逻辑清晰 |

## OpenCode 供应商与模型配置

默认配置来源于 OpenCode Go 的官方 OpenAI 兼容接入（模型清单见 `https://opencode.ai/inference/go/v1/models`）：

- **Base URL**：`https://opencode.ai/inference/go/openai/v1`（旧别名 `https://opencode.ai/zen/go/v1` 同路由）
- **请求地址**：`${baseUrl}/chat/completions`（`POST`，`Authorization: Bearer <API Key>`，Go 端点另带 `x-opencode-session`）
- **默认模型**：`deepseek-v4.1-flash`
- **可选模型**：`deepseek-v4.1-flash-fast`、`deepseek-v4-pro`、`glm-5.3`、`glm-5.3-flash`、`glm-5.4`、`kimi-k3`、`kimi-k3.1-pro`、`mimo-v2.6-flash`、`minimax-m3.1-flash`、`minimax-m4`、`hy4-flash` 等（设置面板提供 datalist 选择，也可手填）

使用步骤：

1. 打开工作台左下角「设置」（或首次生成时自动弹出）；
2. 服务商选 **OpenCode**（会自动填入 Base URL 和默认模型）；
3. 粘贴你的 API Key，点「保存」；
4. 确认你的 OpenCode 订阅处于有效状态；若接口返回鉴权 / 订阅错误，会原样显示在对话和 trace 里。

> **浏览器跨域**：OpenCode 官方端点不返回 `Access-Control-Allow-Origin`，Go 端点还要求 `x-opencode-session` 头会触发预检，因此 GitHub Pages 上的纯静态页面**无法直连 OpenCode**，会看到 `Network error or CORS blocked`。两种可用方式：
>
> 1. 本机运行 `node relay.mjs`（见[本地运行与测试](#本地运行与测试)）：页面自动把 Base URL 设为同源 `/inference/go/openai/v1`，由中继转发到 OpenCode Go 并补齐 CORS / 会话头；
> 2. 在设置里改填一个允许浏览器跨域的 OpenAI 兼容网关地址（Key 仍只存本地）。
>
> **Key 类型**：OpenCode Go 使用 Console API Key（`oc_sk_...`），火山引擎 Agent Plan 的 `ark-...` Key 只能用于 `https://ark.cn-beijing.volces.com/api/plan/v3`，不能混用。

> **安全**：仓库与公开页面**不包含任何 API Key**。密钥只保存在单个浏览器的 `localStorage`，并直接发往所填端点。不要把个人 Key 提交进仓库。

## 生成与校验管线

模型被要求仅返回严格 JSON：

```json
{
  "name": "应用名称",
  "summary": "本次生成/修改说明",
  "plan": ["步骤 1", "步骤 2"],
  "files": [
    { "path": "index.html", "content": "..." },
    { "path": "styles.css", "content": "..." },
    { "path": "app.js", "content": "..." }
  ]
}
```

前端处理：

1. **解析**：支持纯 JSON、`` ```json `` 代码围栏以及从中提取首个 `{...}` 块；
2. **白名单**：只允许 `index.html`、`styles.css`、`app.js`，并要求必须包含 `index.html`；
3. **校验**：文档结构 / CSS 花括号配对 / JS `new Function` 语法检查 / 外部网络依赖（结果写入 trace，告警追加到回复）；
4. **内联预览**：把 `styles.css` 与 `app.js` 注入 `index.html` 生成 `srcdoc`；导出与分享复用同一份文件集；
5. **失败处理**：网络/CORS/非 2xx/JSON 错误时标记失败步骤、展示模型返回的原始错误信息，**不创建版本、不回退到任何本地假生成**。

迭代时，请求会带上当前版本的完整文件内容，让模型做完整改写并返回新版本；历史版本保持不可变。

## 数据模型与持久化

| localStorage key | 内容 |
| --- | --- |
| `atomslab.db.v1` | `{ projects: [{ id, title, lang, activeVersionId, versions[], messages[], createdAt, updatedAt }] }` |
| `atomslab.settings.v1` | `{ theme, uiLang, llm: { provider, baseUrl, model, apiKey } }` |
| 生成应用自己的 key | 由模型生成的页面自行写入（预览同源 iframe，按项目隔离） |

- **版本**：`{ id, idx, prompt, summary, plan, files[], spec, source, model, createdAt }`，不可变；迭代/回退只切换 `activeVersionId`。
- **消息**：`{ id, role, content, meta: { versionId, idx, steps, plan, source, model, error } }`，记录对话与可折叠的 agent trace。
- **备份**：设置面板可导出 / 导入整个工作区 JSON；存储写满时提示导出备份并清理旧项目。

## 当前完成程度

### 已完成

- 真实模型驱动的完整主链路：配置模型 → 描述/模板 → 生成 → 预览 → 迭代 → 版本回退 → 分享 / Remix → 导出
- OpenCode 默认供应商 + OpenAI / DeepSeek / OpenRouter / 自定义兼容端点；模型 datalist 选择
- 智能体执行轨迹、4 项代码校验、模型调用失败显式报错（无假生成 / 无回退）
- 多文件代码视图（语法高亮 / 行号 / 复制）、版本历史
- 纯前端分享链接（gzip + base64url）、Remix、单文件 HTML 导出、JSON 备份导入导出
- 响应式：桌面三栏 / 移动抽屉 + Chat·Preview 切换；亮暗主题；中英双语界面
- 自动化：9 组 Node 单测 + 无头 Chrome E2E（使用本地 mock 模型端点验证请求/生成/迭代/分享/持久化/移动端/无 Key 拦截/失败不产版本）

### 已知边界（未做 / 取舍）

- 必须有可用模型与有效订阅才能生成；离线状态下不会产出任何应用
- 浏览器直连模型，受服务商 CORS 与速率限制影响；不支持流式输出
- 没有账号与云端同步：数据在当前浏览器；跨设备通过分享链接或 JSON 备份迁移
- 生成代码只做静态校验，没有后端执行沙盒或自动修复循环
- 分享链接 gzip 后仍需数 KB 级 URL；版本存储占 localStorage（约 5MB 上限），未做自动压缩/清理
- 未实现多人协作、素材上传、zip 导出

## 如果继续投入时间

| 优先级 | 方向 | 判断依据 |
| --- | --- | --- |
| P0 | 服务端代理模型 + 流式输出（SSE），Key 留在服务端 | 让公开部署可安全开放给非技术评审，消除 CORS 与 Key 暴露；提升等待体验 |
| P0 | 用 IndexedDB 替换 localStorage 存项目/版本 | 解除 5MB 上限，支撑更多版本与产物 |
| P1 | 产物冒烟验证 + 自动回修一轮：在 Worker/沙盒里执行生成应用并捕获运行时错误，回传模型修复 | 补上静态校验抓不到的问题，形成真正的「验证闭环」 |
| P1 | 上下文管理：大文件迭代时做差异摘要/裁剪，避免超出模型上下文 | 支持多轮迭代与更大的应用 |
| P2 | 分享页元信息（模型 / 时间 / 版本）与二维码；可配置短链 | 提升传播体验 |
| P2 | 提示词模板市场、多模型对比、导出可部署项目 zip | 平台化延展，当前 Demo 阶段收益有限 |

## 本地运行与测试

无需安装依赖，但 ES Modules 需要 HTTP 服务（不能直接双击 `index.html`）：

默认方式（带 OpenCode Go 跨域中继，零依赖）：

```bash
cd atoms-lab
node relay.mjs
# 打开 http://127.0.0.1:8787/，设置里填 OpenCode Console API Key（oc_sk_...）
```

`relay.mjs` 只监听 `127.0.0.1`，静态文件与 `/inference/go/openai/v1/chat/completions` 同源提供；请求体原样转发到 `https://opencode.ai/inference/go/openai/v1/chat/completions`，不存 Key、不记日志。页面检测到中继时自动使用同源 Base URL。

仅需预览静态页（不调用 OpenCode）时，也可 `python3 -m http.server 8787` 或 `npm run serve`。

```bash
npm test   # Node 单元测试（目录、供应商预设、请求构造、产物校验/内联、无确定性生成器）
```

浏览器 E2E（需要本机 Chrome，使用本地 mock 模型端点，不消耗真实额度）：

```bash
# 若从上一级目录起服务（/atoms-lab/ 子路径，模拟 GitHub Pages project site）
python3 -m http.server 8787 --directory ..
ATOMS_E2E_URL=http://127.0.0.1:8787/atoms-lab/ node tests/cdp.mjs

# 若在项目根目录起服务
python3 -m http.server 8787
node tests/cdp.mjs

# 需要刷新 README 截图时
ATOMS_SHOTS_DIR=docs node tests/cdp.mjs
```

E2E 会真实启动无头 Chrome，逐项验证：首页、配置模型 → 生成 → 预览交互与持久化、携带当前文件迭代、代码/历史面板、分享链接/打开/Remix、刷新恢复、OpenCode 预设、语言/主题、移动端布局、模型失败不产版本、以及无 Key 时拦截并打开设置。

## 部署到 GitHub Pages

仓库已附带 workflow `.github/workflows/pages.yml`：

1. 将本目录内容 push 到 `main` 分支；
2. 仓库 **Settings → Pages → Build and deployment** 选择 **GitHub Actions**（或 Deploy from a branch: `main` / `/(root)`）；
3. 访问 `https://ezz-no.github.io/atoms-lab/`。

所有资源使用相对路径、路由使用 hash，因此放在 `/<repo>/` 子路径下也能正常工作。无需环境变量、无需服务端；API Key 由每位访客在自己的浏览器里填写。

## 目录结构

```text
atoms-lab/
├── index.html                 # 单页应用壳
├── styles.css                 # 工作台样式（亮/暗主题、响应式）
├── favicon.svg
├── js/
│   ├── app.js                 # 状态管理、渲染、事件、运行编排、弹窗
│   ├── llm.js                 # OpenCode / OpenAI 兼容调用与 JSON 解析 + 供应商预设
│   ├── catalog.js             # 起始模板、通用编辑建议、产物校验与内联
│   ├── store.js               # localStorage 持久化、版本、分享编解码
│   └── util.js                # 通用工具（压缩、复制、下载等）
├── tests/
│   ├── core.test.mjs          # Node 单元测试
│   └── cdp.mjs                # 无头 Chrome E2E（CDP + mock 模型端点）
├── docs/                      # README 截图
├── .github/workflows/pages.yml
└── package.json
```

### 关于 AI 工具

本项目在设计、实现与测试过程中借助了 AI coding agent（规划 → 生成代码 → 编写自动化测试 → 浏览器实测回归）。所有逻辑与测试脚本都在仓库中可复查。
