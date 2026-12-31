# Atoms Lab

> 一个完全运行在浏览器里的 AI 应用构建器：用一句自然语言描述想法，由**真实大模型**生成可运行的多文件网页应用，实时预览、持续迭代、版本回退、一键分享。

- **在线体验**：https://ezz-no.github.io/atoms-lab/
- **源码**：https://github.com/ezz-no/atoms-lab
- **技术形态**：纯静态站点（HTML / CSS / 原生 ES Modules），**无构建步骤、无需注册**
- **默认生成方式**：Atoms 服务端匿名接口（`https://api.roroll.fun/api/atoms`），评估者**无需提供 API Key**；设置里可切换为 BYOK，用浏览器直连 OpenCode（`https://api.roroll.fun/opencode`）或其他 OpenAI 兼容接口
- **重要说明**：项目里**没有任何本地模板拼装 / 确定性假生成 / 离线回退**。所有应用代码都来自模型 / 服务端智能体响应；服务不可用时只报错，不伪造产物。

![首页](docs/home.png)

## 目录

- [这是什么](#这是什么)
- [功能一览](#功能一览)
- [实现思路与关键取舍](#实现思路与关键取舍)
- [服务端匿名生成（默认）](#服务端匿名生成默认)
- [OpenCode 供应商与模型配置（BYOK）](#opencode-供应商与模型配置byok)
- [生成与校验管线](#生成与校验管线)
- [最小多轮 Agent 设计](docs/agent.md)
- [数据模型与持久化](#数据模型与持久化)
- [当前完成程度](#当前完成程度)
- [如果继续投入时间](#如果继续投入时间)
- [本地运行与测试](#本地运行与测试)
- [部署到 GitHub Pages](#部署到-github-pages)
- [目录结构](#目录结构)

## 这是什么

Atoms 的核心体验是「描述 → 智能体生成 → 可视化预览 → 持续迭代」。这个 Demo 把这条主链路完整搬进了浏览器：

1. 打开首页即可直接生成：默认走 Atoms 服务端匿名接口，不需要 API Key；需要自带模型时在「设置 → 生成方式」切换到 BYOK 并配置 OpenCode 或其他 OpenAI 兼容模型；
2. 在首页描述想要的应用，或点选一个起始 prompt 模板；
3. 观看智能体执行过程：服务端模式提交任务并轮询阶段 / 轮次 / 工具调用进度；BYOK 模式在浏览器内跑模型调用与工具调用循环（写文件 / 校验 / 修复）→ 构建预览；
4. 在右侧沙盒 iframe 里直接操作生成出来的应用（`localStorage` 由沙箱垫片代理到本应用的服务端 `/data/kv.json`）；
5. 在对话里继续追问修改：每轮把最近对话与**当前工作区文件**一起发回模型，由智能体在现有应用上修改并生成新版本；
6. 随时切回历史版本、查看源码、导出单文件 HTML，或生成一个**不依赖服务器**的分享链接（应用被 gzip 压缩后编码在 URL fragment 里，对方打开即可预览并一键 Remix）。

![工作台](docs/workspace.png)

## 功能一览

| 能力 | 说明 |
| --- | --- |
| 真实模型驱动 | 描述与迭代请求交给真实模型 / 服务端智能体，由其输出完整应用文件；零硬编码生成逻辑 |
| 服务端模式（默认） | 无需 API Key：提交匿名生成任务 → 轮询进度（stage / round / tool_calls）→ 接收 `files` + 自包含 `preview_html` + `validation` + `meta`；支持迭代时携带当前文件与对话历史 |
| BYOK 兜底 | 设置里切换为自带 Key，在浏览器内运行最小多轮 Agent；OpenCode 为默认供应商，也支持 OpenAI / DeepSeek / OpenRouter / 自定义端点 |
| 多轮工具调用 Agent | BYOK 模式下模型通过 `write_file` / `delete_file` / `validate_app` 三个工具在浏览器工作区里读写文件、校验并自行修复；按项目保留文字对话历史 |
| 每应用独立执行沙箱 | 每应用独立后端容器（`--network=none` / 只读根文件系统 / 192MB / 0.25 CPU / UID 65534），iframe opaque origin（无 `allow-same-origin`），状态经 `/__atoms/kv` 按 app 隔离持久化 |
| 真实可交互预览 | 沙箱应用可直接操作，刷新后状态保留；沙箱不可用时降级为 `srcdoc` 预览 |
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
    LLM["BYOK 模型调用<br/>OpenCode / OpenAI 兼容 /chat/completions"]
    AGENT["最小 Agent 循环（BYOK）<br/>tool_calls ⇄ 工作区（index.html / styles.css / app.js）"]
    PIPE["产物管线<br/>文件白名单 · 校验 · preview_html / 内联预览"]
    STORE["localStorage<br/>项目、版本、消息、history、设置"]
    RUNTIME["每应用独立执行沙箱<br/>Docker 容器 + /__atoms/kv"]
    SHARE["分享编码<br/>gzip + base64url → URL hash（超长降级）"]
  end
  SERVER["Atoms 服务端匿名接口<br/>/api/atoms/generate + /tasks/:id"]
  UI --> SERVER
  SERVER --> PIPE
  SERVER --> RUNTIME
  UI --> RUNTIME
  UI --> AGENT
  AGENT <--> LLM
  AGENT --> PIPE --> PREVIEW
  UI --> STORE
  UI --> SHARE
```

### 关键取舍

| 决策 | 原因 | 代价 |
| --- | --- | --- |
| **只接真实模型，删除确定性生成器** | "AI 生成应用"应来自模型推理；硬编码模板会让 Demo 变成静态假演示 | 服务 / 模型不可用时只报错，不生成任何代码；默认服务端模式依赖远端配额 |
| **默认 Atoms 服务端匿名接口** | 评估者无需提供 API Key，打开即用；服务端智能体完成生成、校验并返回自包含 `preview_html`，任何浏览器都能直接预览 | 依赖 `api.roroll.fun` 在线与配额；匿名接口有频率 / 每日上限，超限映射为中文错误并建议改用 BYOK |
| **BYOK 作为兜底** | 自带 Key 时可在浏览器内复用同一套最小工具调用 Agent；OpenCode 代理 `https://api.roroll.fun/opencode` 补 CORS 头，模型池覆盖 DeepSeek / GLM / Kimi / MiniMax 等 | 浏览器直连受服务商 CORS 与速率限制影响；需要支持 `tools` / `tool_calls` 的模型；最多 8 轮、单次 180s 超时 |
| **`preview_html` 贯通** | 服务端返回的自包含 HTML 直接作为预览、导出与分享的唯一产物；没有 `preview_html` 时才回退到三文件内联 | 服务端校验由服务端完成，前端跳过 `new Function` 语法检查；`preview_html` 可能较大并占用 localStorage / 分享长度 |
| **每应用独立后端容器沙箱** | 应用代码与状态不在工作台源下执行；每应用一容器、无外网出口、资源限额、按 app_id 隔离 KV；同项目跨版本共享同一 KV（版本快照 `?v=`） | 依赖北京机 Docker daemon 与 `atoms-sandboxd` / `atoms-runtime-api`；空闲 30 分钟回收容器（保留卷，再次访问自动拉起） |
| **API Key 仅存 localStorage（仅 BYOK）** | 服务端模式不需要 Key；BYOK 的 Key 只发往用户自己填的端点 | 浏览器直连适合个人 Demo；公开给陌生人使用时，应加一层服务端代理 / 配额 |
| **生成物约束为 `index.html` / `styles.css` / `app.js`** | 预览、导出、分享、校验共用同一条管线；纯原生无构建 | 不支持 npm 依赖与前端框架；换来完全可控、可离线打开的产物 |
| **opaque origin 沙箱 iframe + `srcdoc` 降级** | 服务端生成物运行在独立容器 URL 下（无 `allow-same-origin`），`localStorage` 垫片把状态落到服务端 KV；沙箱不可用时才降级到同源 `srcdoc` | 降级预览的数据只保存在当前浏览器，不与容器共享 |
| **分享编码进 URL fragment** | 静态站点无服务器，fragment 不发送到服务器，天然私有且可离线解析 | 链接有数 KB 级长度，个别聊天工具可能折叠但不影响打开 |
| **版本不可变 + 稳定数据 key** | 回退只是切换快照；生成应用的数据 key 基于项目 id，模型改写后用户数据仍在 | 版本占 localStorage（约 5MB 上限），提供导出备份与清空入口 |
| **不引入 UI 框架/构建工具** | 原生 ES Modules，零依赖、零编译；上传即运行 | 组件复用靠模块与函数而非框架；代码量小、逻辑清晰 |

## 服务端匿名生成（默认）

默认设置（`settings.server.enabled = true`）下，页面不发送任何 API Key，直接调用部署在 `api.roroll.fun` 的 Atoms 匿名生成接口（地址可在「设置 → 服务端地址」修改）：

- **提交任务**：`POST https://api.roroll.fun/api/atoms/generate`，请求体包含 `prompt`、`lang`、可选的 `files`（当前工作区文件）与 `history`（最近对话文字）；返回 `202 { task_id, status }`
- **轮询进度**：`GET https://api.roroll.fun/api/atoms/tasks/:task_id`，返回 `status`（`queued` / `running` / `succeeded` / `failed` / `expired`）、`stage`、`progress`（`round` / `max_rounds` / `tool_calls`）；前端把进度映射为实时 trace 步骤
- **结果结构**：`result.files`、自包含 `result.preview_html`、`result.validation`（`verdict` / `issues` / `duration_ms`）、`result.meta`（模型、轮次、工具调用数、耗时）
- **超时与取消**：整体超时 300s、轮询间隔 2.5s，遇到瞬时 `429 rate_limited` 时指数退避重试（最多 5 次，提交任务最多重试 2 次），trace 提供取消按钮；网络 / 超时 / 轮次失败不创建版本
- **配额与错误**：`rate_limited` / `daily_limit` / `busy` / `disabled` / `expired` / `payload_too_large` 等错误码映射为中文提示，并建议稍后重试或改用 BYOK
- **大预览落盘**：`localStorage` 写满时先剥离旧版本的 `preview_html`，仍不够再裁剪旧版本，并在界面提示；分享链接超过 8000 字符时降级为只携带三文件，接收方看到「使用内联运行时」提示

## OpenCode 供应商与模型配置（BYOK）

以下配置仅在「设置 → 生成方式」切换到 **BYOK** 时使用。默认配置指向部署在 `api.roroll.fun` 上的 OpenCode Go 代理（同一套 nginx 配置见 `deploy/opencode-proxy.conf` 与 `deploy/opencode-proxy-map.conf`），代理转发到 OpenCode Go 官方 OpenAI 兼容接入（模型清单见 `https://opencode.ai/inference/go/v1/models`）：

- **Base URL**：`https://api.roroll.fun/opencode`（`POST ${baseUrl}/chat/completions` → 上游 `https://opencode.ai/inference/go/openai/v1/chat/completions`）
- **请求地址**：`${baseUrl}/chat/completions`（`POST`，`Authorization: Bearer <API Key>`，Go 端点另带 `x-opencode-session`）
- **默认模型**：`deepseek-v4.1-flash`
- **可选模型**：`deepseek-v4.1-flash-fast`、`deepseek-v4-pro`、`glm-5.3`、`glm-5.3-flash`、`glm-5.4`、`kimi-k3`、`kimi-k3.1-pro`、`mimo-v2.6-flash`、`minimax-m3.1-flash`、`minimax-m4`、`hy4-flash` 等（设置面板提供 datalist 选择，也可手填）

使用步骤：

1. 打开工作台左下角「设置」，把生成方式切到 **自带模型 Key（BYOK）**；
2. 服务商选 **OpenCode**（会自动填入 Base URL 和默认模型）；
3. 粘贴你的 API Key，点「保存」；
4. 确认你的 OpenCode 订阅处于有效状态；若接口返回鉴权 / 订阅错误，会原样显示在对话和 trace 里。

> **为什么走代理**：OpenCode 官方端点不返回 `Access-Control-Allow-Origin`，Go 端点还要求 `x-opencode-session`（会触发预检），纯静态页面无法直连。`api.roroll.fun/opencode` 只做同源转发与 CORS 响应头、仅允许 `POST`/`OPTIONS`，不保存、不记录 Key；浏览器仍把 Key 放在本机 `localStorage`。

> **安全**：仓库与公开页面**不包含任何 API Key**。密钥只保存在单个浏览器的 `localStorage`，并直接发往所填端点。不要把个人 Key 提交进仓库。

## Agent 生成与校验管线

默认服务端模式下，由服务端智能体完成工具调用循环与校验，前端负责提交任务、轮询进度、归一化产物（`files` / `preview_html` / `validation` / `meta`）并落成不可变版本。BYOK 模式下，生成不再是「一次请求返回整份 JSON」，而是浏览器内的一个最小工具调用 Agent（完整设计、做了/没做清单见 [最小多轮 Agent 设计](docs/agent.md)）：

```mermaid
flowchart TD
  U["用户需求 / 迭代修改"] --> S["组装 messages<br/>system（规则 + 当前工作区文件）<br/>+ 最近 12 条历史文字 + 本轮需求"]
  S --> M["调用模型（带 tools）"]
  M --> D{"返回 tool_calls?"}
  D -- "是" --> T["执行工具<br/>write_file / delete_file / validate_app"]
  T --> M
  D -- "否" --> F["最终文字总结"]
  F --> V["本地 validateFiles 复检<br/>创建不可变版本"]
```

**工具面**

| 工具 | 行为 | 失败处理 |
| --- | --- | --- |
| `write_file(path, content)` | 覆盖写 `index.html` / `styles.css` / `app.js` 之一（只允许白名单） | 返回 `{ok:false, error}` 给模型，不中断循环 |
| `delete_file(path)` | 删除 `styles.css` / `app.js`；禁止删除 `index.html` | 同上 |
| `validate_app()` | 对当前工作区跑静态校验（HTML 结构 / CSS 花括号 / JS 语法 / 外部依赖） | 返回失败项列表，模型据此继续修复 |

**关键规则**

1. **多轮上下文**：每轮重建 `system`（规则 + 当前三个文件完整内容）+ 最近 12 条历史文字（需求与最终总结）+ 本轮需求；工具调用轨迹只在当轮循环内回喂，不跨轮重放。`project.history` 最多存 60 条，失败/取消的轮次不写入。
2. **护栏**：最多 8 轮（`MAX_ROUNDS`）；单次请求 180s 超时；trace 提供取消按钮；结束时必须存在 `index.html`；随后本地再跑一次 `validateFiles` 作为最终门禁。
3. **内联预览**：优先使用服务端返回的 `preview_html`；缺失时才把 `styles.css` 与 `app.js` 注入 `index.html` 生成 `srcdoc`；导出与分享复用同一份产物。
4. **失败处理**：网络 / CORS / 非 2xx / 超时 / 超轮次 / 取消 / 服务端错误码时标记失败步骤、展示可读错误信息，**不创建版本、不回退到任何本地假生成**。
5. **无确定性生成器**：没有任何模板拼装或硬编码回退，所有代码都来自模型工具调用或服务端智能体返回的内容。

## 数据模型与持久化

| localStorage key | 内容 |
| --- | --- |
| `atomslab.db.v1` | `{ projects: [{ id, title, lang, activeVersionId, versions[], messages[], history[], createdAt, updatedAt }] }` |
| `atomslab.settings.v1` | `{ theme, uiLang, llm: { provider, baseUrl, model, apiKey }, server: { enabled, baseUrl } }` |
| 生成应用自己的 key | 由模型生成的页面自行写入（预览同源 iframe，按项目隔离） |

- **版本**：`{ id, idx, prompt, summary, plan, files[], previewHtml, validation, meta, spec, source, model, createdAt }`，不可变；迭代/回退只切换 `activeVersionId`；`plan` 记录本轮 trace 步骤标签。
- **历史**：`history[]` 存 `{ role: 'user' | 'assistant', content }`，只含需求与最终总结（不含工具调用轨迹），供下一轮拼上下文；旧项目首次运行自动从 `messages` 回填。
- **消息**：`{ id, role, content, meta: { versionId, idx, steps, plan, source, model, error } }`，记录对话与可折叠的 agent trace。
- **备份**：设置面板可导出 / 导入整个工作区 JSON；存储写满时按「剥离旧版本 `preview_html` → 裁剪旧版本 → 剥离当前 `preview_html`」逐级降级，并在界面提示。
- **分享降级**：编码后的链接超过 8000 字符且含 `preview_html` 时丢弃它，仅携带三文件；接收方看到内联运行时提示，Remix 后仍会得到完整文件。

## 当前完成程度

### 已完成

- 默认 Atoms 服务端匿名生成（无需 API Key）：提交任务、轮询阶段 / 轮次 / 工具调用进度、消费 `preview_html` / `validation` / `meta`，错误码映射为中文提示
- BYOK 兜底 + 最小多轮 Agent：工具调用循环（`write_file` / `delete_file` / `validate_app`）、校验失败回喂修复、按项目持久化对话历史、8 轮上限 / 180s 超时 / 取消按钮
- 供应商：OpenCode（BYOK 默认，远程 CORS 代理）+ OpenAI / DeepSeek / OpenRouter / 自定义兼容端点；模型 datalist 选择
- 智能体执行轨迹（服务端模式映射进度；BYOK 每轮模型调用 + 每次工具调用 + 耗时）、4 项代码校验（服务端产物跳过前端语法复检）、失败显式报错（无假生成 / 无回退）
- 多文件代码视图（语法高亮 / 行号 / 复制）、版本历史
- 纯前端分享链接（gzip + base64url，超长自动降级并提示）、Remix、单文件 HTML 导出（优先 `preview_html`）、JSON 备份导入导出
- 配额与存储降级：`localStorage` 写满逐级剥离 / 裁剪并提示；服务端配额 / 限流错误给出可读原因
- 响应式：桌面三栏 / 移动抽屉 + Chat·Preview 切换；亮暗主题；中英双语界面
- 每应用独立执行沙箱（容器 + sandboxd + runtime-api + opaque origin iframe + KV 持久化）
- 自动化：35 组 Node 单测 + 沙箱/runtime-api Go 单测（含服务端提交 / 轮询 / 错误映射 / 进度映射 / `preview_html` / 分享与存储降级）+ 无头 Chrome E2E（mock 模型与服务端，验证 BYOK 与服务端双路径、生成/迭代/分享/降级/持久化/移动端/错误不产版本）

### 已知边界（未做 / 取舍）

- 默认服务端模式依赖 `api.roroll.fun/api/atoms` 在线与配额（匿名限流 / 每日上限），不可用时只报错，不本地伪造；BYOK 模式下必须有支持 OpenAI `tools` / `tool_calls` 的模型与有效订阅
- **不支持流式输出**，任务执行期间只有阶段 / 轮次 / 耗时进度；服务端模式由服务端校验，前端仅做结构等兜底检查
- 工具调用轨迹不跨轮重放，历史只保留最近 12 条文字消息；无 token 预算统计 / 上下文压缩；单轮工具串行执行，写文件只能整文件覆盖
- 服务端生成期验证只覆盖静态 / 加载期报错（`RunVerify` + 最终复检），运行态容器不捕获交互期异常回喂模型
- BYOK 本地模式仍用同源 `srcdoc` 预览，不享有独立后端容器沙箱
- 独立沙箱尚未提供按用户配额与完整控制面（start/stop/reset/logs），仅按 IP 限流与全局 24 容器上限
- 没有账号与云端同步：数据在当前浏览器；跨设备通过分享链接或 JSON 备份迁移
- 分享链接 gzip 后仍需数 KB 级 URL；版本存储占 localStorage（约 5MB 上限），未做自动压缩/清理
- 未实现多人协作、素材上传、zip 导出

## 如果继续投入时间

| 优先级 | 方向 | 判断依据 |
| --- | --- | --- |
| P0 | 流式输出（SSE）与工具调用增量拼接 | 消除「首轮返回前像卡住」的体验；当前只有耗时计数 |
| P0 | 用 IndexedDB 替换 localStorage 存项目/版本 | 解除 5MB 上限，支撑更多版本与产物 |
| P1 | 产物运行时冒烟验证：在 Worker/沙盒里执行生成应用并捕获运行时错误，作为工具结果回喂模型修复 | 现有校验闭环只覆盖静态检查，补上运行时问题 |
| P1 | 上下文管理：大文件迭代时做差异摘要/裁剪，避免超出模型上下文 | 支持多轮迭代与更大的应用 |
| P2 | 分享页元信息（模型 / 时间 / 版本）与二维码；可配置短链 | 提升传播体验 |
| P2 | 提示词模板市场、多模型对比、导出可部署项目 zip | 平台化延展，当前 Demo 阶段收益有限 |

## 本地运行与测试

无需安装依赖，但 ES Modules 需要 HTTP 服务（不能直接双击 `index.html`）：

```bash
cd atoms-lab
python3 -m http.server 8787
# 打开 http://127.0.0.1:8787/
```

或 `npm run serve`。默认服务端模式下打开即可生成（无需 API Key）；需要自带模型时在设置里切换 BYOK 并填入 OpenCode API Key。

```bash
npm test   # Node 单元测试（目录、供应商预设、Agent 工具循环、请求构造、产物校验/内联、无确定性生成器）
```

非公开沙箱测试入口（未在导航展示）：`https://ezz-no.github.io/atoms-lab/sandbox-test.html`；深链预览：`https://ezz-no.github.io/atoms-lab/#app=<serverAppId>`。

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

E2E 会真实启动无头 Chrome，逐项验证：首页、BYOK 配置模型 → 生成 → 预览交互与持久化、携带当前文件迭代、代码/历史面板、分享链接/打开/Remix、刷新恢复、OpenCode 预设、语言/主题、移动端布局、模型失败不产版本、无 Key 拦截；以及服务端模式（设置切换、`preview_html` 预览与持久化、导出/分享、错误码、超长分享降级）与无控制台错误。

## 部署到 GitHub Pages

仓库已附带 workflow `.github/workflows/pages.yml`：

1. 将本目录内容 push 到 `main` 分支；
2. 仓库 **Settings → Pages → Build and deployment** 选择 **GitHub Actions**（或 Deploy from a branch: `main` / `/(root)`）；
3. 访问 `https://ezz-no.github.io/atoms-lab/`。

所有资源使用相对路径、路由使用 hash，因此放在 `/<repo>/` 子路径下也能正常工作。无需环境变量；默认走 `https://api.roroll.fun/api/atoms` 匿名生成，BYOK 时 Key 由每位访客保存在自己的浏览器里。

## 目录结构

```text
atoms-lab/
├── index.html                 # 单页应用壳
├── styles.css                 # 工作台样式（亮/暗主题、响应式）
├── favicon.svg
├── js/
│   ├── app.js                 # 状态管理、渲染、事件、运行编排、弹窗
│   ├── agent.js               # 最小多轮 Agent：工具定义、循环、校验回喂
│   ├── llm.js                 # 服务端 atoms 任务提交/轮询 + BYOK OpenCode / OpenAI 兼容调用（tools / 超时 / 取消）
│   ├── catalog.js             # 起始模板、通用编辑建议、产物校验与内联
│   ├── store.js               # localStorage 持久化、版本、分享编解码
│   └── util.js                # 通用工具（压缩、复制、下载等）
├── tests/
│   ├── core.test.mjs          # Node 单元测试
│   └── cdp.mjs                # 无头 Chrome E2E（CDP + mock 模型端点）
├── docs/                      # README 截图 + agent.md（最小多轮 Agent 设计与做了/没做清单）
├── .github/workflows/pages.yml
└── package.json
```

### 关于 AI 工具

本项目在设计、实现与测试过程中借助了 AI coding agent（规划 → 生成代码 → 编写自动化测试 → 浏览器实测回归）。所有逻辑与测试脚本都在仓库中可复查。
