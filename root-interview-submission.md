# ROOT AI Native 全栈工程师笔试挑战 - ezzno

> 本项目是 ROOT「AI Native 全栈工程师」笔试的 Atoms Demo 提交材料。全部说明、链接、设计与验证记录都集中在本文件。

## 0. 提交信息

| 项目 | 内容 |
| --- | --- |
| 候选人 | ezzno |
| 在线体验 | https://ezz-no.github.io/atoms-lab/ |
| 源代码 | https://github.com/ezz-no/atoms-lab |
| 笔试文档 | 本文件 `root-interview-submission.md`（自包含） |
| 说明文档 | 本文件 +（拆分版备份）[README](README.md)、[最小多轮 Agent 设计](docs/agent.md) |
| AI coding 工具账单 | 待补充 |

### 体验方式

1. 打开 https://ezz-no.github.io/atoms-lab/ ；
2. 默认即为**服务端模式**：直接描述想要的应用或点选模板，**无需任何 API Key**，请求发往 Atoms 匿名接口 `https://api.roroll.fun/api/atoms`；
3. 观看智能体执行过程：服务端模式下轮询阶段 / 轮次 / 工具调用进度；如切到 BYOK，则能看到浏览器内每轮模型调用、工具调用（写文件 / 校验）与修复；
4. 在右侧**独立执行沙箱**里直接操作生成出来的应用（每应用独立后端容器 + opaque origin），在对话里继续追问修改，切换历史版本，或生成分享链接；
5. 需要自带模型时，在「设置 → 生成方式」切到 BYOK，选择 **OpenCode**（或任意 OpenAI 兼容接口）并填入自己的 Key；Key 只保存在当前浏览器 `localStorage`。

---

## 1. 挑战内容与完成情况

### 1.1 项目定位

**Atoms Lab**：一个静态托管的 AI 应用构建器。用一句自然语言描述想法，由**真实大模型 / 服务端智能体**通过最小多轮工具调用 Agent 生成可运行的多文件应用（`index.html` / `styles.css` / `app.js`）或自包含 `preview_html`，实时预览、持续迭代、版本回退、一键分享。

- **技术形态**：前端为静态站点（HTML / CSS / 原生 ES Modules），**无构建步骤、无需注册**；每个服务端生成的应用拥有独立后端容器执行沙箱。
- **默认生成方式**：Atoms 服务端匿名接口（`https://api.roroll.fun/api/atoms`），**无需 API Key**；服务端智能体负责生成、校验并返回 `files` + `preview_html` + `validation` + `meta`。
- **BYOK 兜底**：设置里可切换为自带模型 Key，在浏览器内运行同一套最小工具调用 Agent；BYOK 默认供应商为 OpenCode（`https://api.roroll.fun/opencode`，薄代理转发到 OpenCode Go 官方端点），也支持 OpenAI / DeepSeek / OpenRouter / 任意 OpenAI 兼容接口。
- **重要说明**：项目里**没有任何本地模板拼装 / 确定性假生成 / 离线回退**。所有应用代码都来自模型 / 服务端响应；服务不可用时只报错，不伪造产物。

![首页](docs/home.png)

### 1.2 基本要求对照

| 要求 | 实现 |
| --- | --- |
| 可运行网页应用 | https://ezz-no.github.io/atoms-lab/ ，GitHub Pages 托管 |
| 智能体驱动代码生成 | 最小多轮工具调用 Agent：`write_file` / `delete_file` / `validate_app` 三个工具循环 |
| 可视化网页展示 | 右侧 iframe 加载每应用独立后端沙箱 URL（opaque origin，无 `allow-same-origin`）；多文件代码视图；版本历史 |
| 真实交互 | 描述需求 → Agent 生成/修改 → 验证 → 预览 → 追问迭代，全程可操作 |
| 数据持久化 | 项目、版本、对话、Agent 历史、设置全部存 `localStorage`；生成应用自身数据经沙箱 `localStorage` 垫片持久化到对应容器的 `/data/kv.json`（BYOK 降级预览为本机 `localStorage`） |
| 基本使用流程 | 默认服务端模式免 Key：描述/模板 → 提交任务并轮询进度 → 预览 `preview_html` → 迭代 → 版本回退；可切 BYOK |
| 至少一个延展能力 | 分享链接（gzip + base64url 编码进 URL hash）、Remix、版本历史、单文件 HTML 导出、JSON 备份、双语 / 亮暗主题 / 移动端 |
| 可测试在线链接 | https://ezz-no.github.io/atoms-lab/ （无需注册） |

### 1.3 功能一览

| 能力 | 说明 |
| --- | --- |
| 真实模型驱动 | 描述与迭代请求交给真实模型 / 服务端智能体；零硬编码生成逻辑 |
| 服务端模式（默认） | 无需 API Key：`POST /api/atoms/generate` → 轮询 `/tasks/:id`（`stage` / `round` / `tool_calls`）→ 消费 `files` + 自包含 `preview_html` + `validation` + `meta`；支持带当前文件与历史迭代 |
| BYOK 兜底 | 设置里切到自带 Key，在浏览器内运行最小多轮工具调用 Agent；OpenCode 为 BYOK 默认供应商，也可用任意 OpenAI 兼容接口 |
| 多轮工具调用 Agent | BYOK 模式下模型通过 `write_file` / `delete_file` / `validate_app` 在浏览器工作区里读写文件、校验并自行修复；按项目保留文字对话历史 |
| 服务端 BYOK 供应商 | OpenCode 预置 Go 官方 chat-completions 地址与模型列表（`deepseek-v4.1-flash` / `glm-5.3` / `kimi-k3` / `minimax-m3.1-flash` 等） |
| 每应用独立执行沙箱 | 服务端按 `app_id` 拉起一次性容器（`--network=none` / 只读根文件系统 / 192MB / 0.25 CPU / pids 64 / UID 65534），经 Unix socket 反代；应用状态由沙箱 KV 按应用隔离持久化 |
| 智能体执行轨迹 | 实时展示每轮模型调用（每秒刷新耗时）、每次工具调用与最终校验；可折叠 trace |
| 代码校验 | HTML 结构、CSS 花括号配对、JavaScript 语法（`new Function`）、外部网络依赖 |
| 多文件代码视图 | 文件 tab + 语法高亮 + 行号 + 一键复制 |
| 版本历史 | 每次成功生成/修改保存为不可变版本，可随时切回旧版本；生成应用的数据 key 稳定，跨版本保留 |
| 分享链接 | `CompressionStream('gzip')` + base64url 编码进 URL hash，纯静态也能分享；优先携带 `preview_html`，超过 8000 字符时自动降级为三文件并提示接收方；可预览并 Remix |
| 配额与存储降级 | 服务端 `rate_limited` / `daily_limit` / `busy` / `disabled` 等错误映射为中文提示；`localStorage` 写满时逐级剥离旧 `preview_html` / 裁剪旧版本并提示 |
| 导出与备份 | 导出独立单文件 HTML；导出 / 导入整个工作区 JSON 备份 |
| 多供应商 | OpenCode（默认）、OpenAI、DeepSeek、OpenRouter、自定义 OpenAI 兼容端点 |
| 响应式 & 双语 | 桌面三栏工作台、移动端抽屉 + Tab 切换；界面中 / 英切换；生成应用语言由模型按 prompt 决定 |
| 主题 | 工作台支持亮 / 暗主题；生成应用的明暗切换由模型自行实现 |

![工作台](docs/workspace.png)

---

## 2. 实现思路与关键取舍

### 2.1 架构

```mermaid
flowchart LR
  subgraph Browser["浏览器（GitHub Pages 静态托管）"]
    UI["UI 工作台<br/>项目 / 对话 / 预览 / 代码 / 版本"]
    LLM["BYOK 模型调用<br/>OpenCode / OpenAI 兼容 /chat/completions"]
    AGENT["最小 Agent 循环（BYOK）<br/>tool_calls ⇄ 工作区（index.html / styles.css / app.js）<br/>write_file · delete_file · validate_app"]
    PIPE["产物管线<br/>文件白名单 · 校验 · preview_html / 内联预览"]
    STORE["localStorage<br/>项目、版本、消息、history、设置"]
    RUNTIME["每应用独立执行沙箱<br/>Docker 容器 · --network=none · /__atoms/kv"]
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

### 2.2 关键取舍

| 决策 | 原因 | 代价 |
| --- | --- | --- |
| **只接真实模型，删除确定性生成器** | 「AI 生成应用」应来自模型推理；硬编码模板会让 Demo 变成静态假演示 | 服务 / 模型不可用时只报错，不生成代码；默认服务端模式依赖远端配额 |
| **默认 Atoms 服务端匿名接口** | 评估者无需 API Key，打开即用；服务端智能体完成生成与校验，返回自包含 `preview_html`，任何浏览器可直接预览 | 依赖 `api.roroll.fun` 在线与匿名配额；限流 / 每日上限映射为中文错误并建议稍后重试或改用 BYOK |
| **BYOK 兜底 + 最小工具调用 Agent** | 自带 Key 时在浏览器内复用同一套工具循环；服务端不可用或额度用尽仍可继续使用 | 需要支持 OpenAI `tools` / `tool_calls` 的模型；非流式请求期间只有耗时提示；最多 8 轮、单次 180s 超时 |
| **`preview_html` 贯通** | 服务端返回的自包含预览同时用于预览、导出与分享，避免前端重建差异；缺失时才回退三文件内联 | 前端跳过服务端产物的 `new Function` 语法复检；`preview_html` 占用 `localStorage` 与分享长度，需降级策略 |
| **BYOK 默认 OpenCode（远程 CORS 薄代理）** | OpenCode 官方端点不返回 `Access-Control-Allow-Origin`，Go 端点还要求 `x-opencode-session`（触发预检），纯静态页面无法直连；`api.roroll.fun/opencode` 仅转发 `POST` / `OPTIONS` 并补 CORS 头，不保存、不记录 Key | 依赖该代理在线；未做速率限制 |
| **每应用独立后端容器沙箱** | 生成应用的代码与状态不在工作台页面源下执行；每应用一容器、无外网出口、资源限额、按 app_id 隔离 KV；iframe 使用 opaque origin | 依赖北京机 Docker daemon + `atoms-sandboxd` / `atoms-runtime-api` 两个 systemd 服务；空闲 30 分钟回收容器（保留数据卷） |
| **API Key 仅存 localStorage（仅 BYOK）** | 服务端模式不需要 Key；BYOK 的 Key 只发往用户自己填的端点 | 浏览器直连适合个人 Demo；公开给陌生人使用应加服务端代理 / 配额 |
| **生成物约束为三个文件** | 预览、导出、分享、校验共用同一条管线；纯原生无构建 | 不支持 npm 依赖与前端框架；换来完全可控、可离线打开的产物 |
| **`srcdoc` 降级路径** | 仅当服务端沙箱不可用时回退到自包含 HTML 预览，且明确无服务端隔离 | 降级路径仍需 `allow-same-origin` 才能保留浏览器本地状态；不作为默认运行方式 |
| **分享编码进 URL fragment** | 静态站点无服务器，fragment 不发送到服务器，天然私有且可离线解析 | 链接数 KB 级长度，个别聊天工具可能折叠但不影响打开 |
| **版本不可变 + 稳定数据 key** | 回退只是切换快照；生成应用的数据 key 基于项目 id，模型改写后用户数据仍在 | 版本占 localStorage（约 5MB 上限），提供导出备份与清空入口 |
| **不引入 UI 框架/构建工具** | 原生 ES Modules，零依赖、零编译；上传即运行 | 组件复用靠模块与函数而非框架；代码量小、逻辑清晰 |

### 2.3 服务端匿名生成（默认）

- **Base URL**：`https://api.roroll.fun/api/atoms`（可在设置中修改）
- **提交任务**：`POST /generate`，请求体 `{ prompt, lang?, files?, history? }` → `202 { task_id, status }`
- **轮询任务**：`GET /tasks/:task_id` → `{ status, stage, progress: { round, max_rounds, tool_calls }, result }`
- **结果字段**：`result.files`、`result.preview_html`、`result.validation`（`verdict` / `issues` / `duration_ms`）、`result.meta`（模型、轮次、工具调用数、耗时）
- **前端处理**：整体超时 300s、轮询间隔 2.5s、瞬时 `429 rate_limited` 指数退避重试、可取消；进度映射为 trace 步骤；`preview_html` 优先作为预览 / 导出 / 分享产物；错误码（`rate_limited` / `daily_limit` / `busy` / `disabled` / `expired` / `payload_too_large` 等）映射为中文提示，失败不创建版本
- **配额与降级**：`localStorage` 写满时逐级剥离旧版本 `preview_html` 再裁剪旧版本并提示；分享链接超过 8000 字符且含 `preview_html` 时降级为只带三文件，接收方看到提示

### 2.4 BYOK：OpenCode 接入与 CORS

仅当设置切到 BYOK 时使用：

- **Base URL**：`https://api.roroll.fun/opencode`（`POST ${baseUrl}/chat/completions` → 上游 `https://opencode.ai/inference/go/openai/v1/chat/completions`）
- **请求头**：`Authorization: Bearer <API Key>`，Go 端点另带 `x-opencode-session`
- **默认模型**：`deepseek-v4.1-flash`
- **可选模型**：`deepseek-v4.1-flash-fast`、`deepseek-v4-pro`、`glm-5.3`、`glm-5.3-flash`、`glm-5.4`、`kimi-k3`、`kimi-k3.1-pro`、`mimo-v2.6-flash`、`minimax-m3.1-flash`、`minimax-m4`、`hy4-flash` 等
- **安全**：仓库与公开页面**不包含任何 API Key**；Key 只保存在单个浏览器 `localStorage`，直接发往用户所填端点。

### 2.5 每应用独立执行沙箱（默认运行态）

生成应用不在浏览器工作台同源 iframe 中执行，而是由后端为**每个 `app_id`**拉起独立容器；前端 iframe 通过 `src` 加载隔离运行态 URL，且不带 `allow-same-origin`（opaque origin）。

```mermaid
flowchart LR
  UI["工作台 iframe<br/>src=/api/atoms/runtime/<id>/<br/>opaque origin"] --> API["atoms-runtime-api<br/>:8098"]
  API -->|"POST /apps {id, html}"| D["atoms-sandboxd<br/>Unix socket root-only"]
  D -->|"Docker CLI"| C["每应用独立容器<br/>atoms-sandbox:latest"]
  API -->|"反代 /<id>/app.sock"| C
  C -->|"/__atoms/kv → /data/kv.json"| KV["按 app_id 隔离的持久化"]
```

| 组件 | 职责 |
| --- | --- |
| `deploy/atoms-sandbox/` | scratch 镜像、UID 65534、仅监听 `/data/app.sock`；注入 `localStorage` 垫片（同步读内存、写 `/__atoms/kv`）；支持 `?v=<version>` 读取不可变版本快照 |
| `deploy/atoms-sandboxd/` | 按 `app_id` 拉起/重建/停止容器，30 分钟空闲回收（保留卷）、最多 64 个活跃容器；写入版本快照 `v_<version>.html`；提供 `/apps/:id/start` 重新拉起已停容器；root-only Unix socket，无新密钥 |
| `deploy/atoms-runtime-api/` | `POST /api/atoms/runtime`（可带 `id` / `version`）注册并返回 `runtime_url`；`GET/POST /api/atoms/runtime/:id/...` 反代容器 socket，容器空闲被回收时自动拉起；nginx 前缀路由 |
| `atoms-lab/js/runtime.js` + `js/app.js` | 工作区按项目稳定 id（`proj_<projectId>`）+ 版本快照 `?v=<taskId>` 共享同一 KV；作品广场用 `pub_<appId>` 稳定容器；有 `runtimeUrl` 时 iframe 改 `src` 并移除 `allow-same-origin`，降级 `srcdoc` 时注入按项目/作品/分享隔离的 localStorage 命名空间垫片（兼容迁移旧裸 key） |

**容器硬约束**：`--network=none`、`--read-only`、`--cap-drop=ALL`、`--security-opt=no-new-privileges`、`--memory=192m --memory-swap=192m --cpus=0.25 --pids-limit=64`、`--user=65534:65534`；仅 bind-mount 每应用 `/data` 目录与 Unix socket，无宿主端口映射。`app_id` 仅允许 `[A-Za-z0-9_-]{1,64}`；opaque origin 的 `Origin: null` 请求通过 CORS `*` 放行 KV（无凭据）。

**与生成期验证的区别**：`ezzno/logic/atomsLogic/verify.go` 的 `RunVerify` 是一次性共享 headless Chrome 验证（捕获 `console.error` / `exception` / 子资源错误）；运行态则是每应用独立容器，二者不共用进程。

---

## 3. 最小多轮 Agent 设计

以下为 **BYOK 模式**在浏览器内运行的最小 Agent；默认服务端模式由服务端智能体执行，前端消费任务进度与结果（见 2.3）。实现集中在 [js/agent.js](js/agent.js)、[js/llm.js](js/llm.js) 与 [js/app.js](js/app.js) 的接入段，目标是**朴素、可讲清、可验收**，不是通用 Agent 框架。

- **运行环境**：纯静态页面（GitHub Pages），无后端、无构建步骤。
- **模型协议**：只依赖 OpenAI 兼容 `POST {baseUrl}/chat/completions` 与 `tools` / `tool_calls`。
- **工作区**：固定三个文件 `index.html`、`styles.css`、`app.js`，状态就是这三个文件的内容。
- **多轮定义**：同一项目内，每轮把最近对话与当前工作区带回模型；不是跨会话长期记忆，也不是多 Agent 协作。

### 3.1 一轮如何跑

```mermaid
sequenceDiagram
  participant U as 用户
  participant UI as app.js
  participant A as agent.js
  participant M as 模型
  U->>UI: 输入需求 / 迭代修改
  UI->>A: runAgent(prompt, files, history, tools)
  loop 最多 MAX_ROUNDS=8 轮
    A->>M: messages + tools(write_file, delete_file, validate_app)
    M-->>A: assistant message（tool_calls 或最终文字）
    alt 有 tool_calls
      A->>A: executeTool（改工作区 / 跑 validateFiles）
      A->>M: role=tool 的工具结果
    else 无 tool_calls
      A-->>UI: 结束，返回 files + summary + 新 history
    end
  end
  UI->>UI: 本地再跑一次 validateFiles，创建不可变版本
```

### 3.2 工具面

| 工具 | 参数 | 行为 | 失败时 |
| --- | --- | --- | --- |
| `write_file` | `path`, `content` | 覆盖写工作区中的白名单文件 | 路径不在白名单 / `content` 非字符串 / 参数不是合法 JSON → `{ok:false, error}` |
| `delete_file` | `path` | 删除 `styles.css` 或 `app.js` | 同上；`index.html` 禁止删除 |
| `validate_app` | 无 | 跑 `validateFiles`（HTML 结构 / CSS 花括号 / JS 语法 / 外部依赖） | 校验失败返回 `{ok:false, passed, total, failed:[...]}`，模型据此继续修正 |

工具结果统一以 `role: "tool"` 的 JSON 字符串回喂模型；未知工具、坏参数、非法路径都是**工具错误结果**，不抛异常打断循环。

### 3.3 多轮上下文怎么拼

每轮 `messages` 按固定顺序重建：

1. **system**：角色与规则 + 当前工作区三个文件的完整内容（空工作区则提示从零创建）。
2. **历史**：`project.history` 中最近 `12` 条文字消息（user / assistant 成对，只存需求与最终总结，不存工具调用轨迹）。
3. **当前 user**：本轮需求。
4. **本轮循环内**：assistant 的 `tool_calls` 消息与 `role: "tool"` 结果，直到模型给出最终文字回复。

一轮成功后，把「本轮 user + 最终 assistant 总结」追加到 `project.history`（最多 60 条）；失败 / 取消的轮次不写入。旧项目没有 `history` 字段时，首次运行从已有 `messages` 回填。

### 3.4 护栏与停止条件

- **工具循环上限**：`MAX_ROUNDS = 8`；到上限仍无最终文字回复 → 报错，不创建版本。
- **单次请求超时**：`chatCompletion` 默认 180s（`REQUEST_TIMEOUT_MS`），超时明确报错。
- **手动取消**：运行中的 trace 右上角「取消」按钮触发 `AbortController`，取消不创建版本。
- **产物底线**：结束时工作区必须包含 `index.html`；随后 `app.js` 再跑一次 `validateFiles` 作为最终门禁。
- **无假生成**：模型报错 / 超时 / 取消 / 超轮次都只展示错误，不落版本、不回退到模板或本地生成器。

### 3.5 UI 轨迹

Agent 事件（`model-start / model-end / tool-start / tool-end`）直接投影为对话里的 trace 步骤：每轮模型调用一行（等待时每秒刷新耗时）、每次工具调用一行（写入路径 / 行数 / KB、校验通过项 / 失败项、错误原因）。实际步骤跑完后随消息一起存入 `meta.steps`，可折叠回看。

### 3.6 做了哪些

- 真正的**多轮工具调用循环**：模型决定写哪些文件、何时校验、失败后改哪里，直到自己停止调用工具。
- **工作区状态**：三个白名单文件为唯一产物状态；工具只能读写它们。
- **对话历史**：按项目持久化在 `localStorage`，带窗口裁剪（最近 12 条进上下文、最多存 60 条）。
- **校验回喂**：`validate_app` 失败结果作为工具消息回给模型，由模型在循环内修复；最终版本仍由本地 `validateFiles` 复检。
- **运行护栏**：最大轮数、请求超时、取消按钮、必须产出 `index.html`、错误不产版本。
- **可观测**：每轮模型调用与每次工具调用都有实时步骤和耗时；完整步骤随版本消息持久化。
- **可测试**：`runAgent` 的 `chat` 可注入，单测用假模型序列覆盖成功 / 校验失败修复 / 超轮次 / 缺 index；E2E 用本地 mock 端点按 `tool_calls` 协议验证完整循环。

### 3.7 没做哪些

- **流式输出**：仍是非流式请求，第一轮模型返回前只能看到耗时计数，没有 token 增量。
- **工具调用轨迹进历史**：跨轮只保留文字需求与总结，不回放上一轮 `tool_calls` / 工具结果；模型依赖 system 里的当前文件重建认知。
- **上下文预算与压缩**：没有 token 计数、自动裁剪文件内容或摘要压缩。
- **增量编辑**：每次 `write_file` 都要求整文件重写，没有 diff/patch 工具。
- **并行工具执行**：同一轮多个 `tool_calls` 串行执行，没有并发与依赖调度。
- **网络重试**：单次请求失败（超时 / 5xx / 限流）直接失败，不自动重试或退避。
- **非 tool-calling 模型降级**：不支持 `tools` 的模型会直接报错，没有旧 JSON 协议兼容分支。
- **BYOK 本地运行态隔离**：BYOK 模式产物在浏览器本地以 `srcdoc` 降级预览（同源但按项目命名空间隔离 localStorage）；独立后端容器沙箱仅覆盖默认服务端模式与作品广场 Gallery。
- **持久化与协作**：工作区只存 `localStorage`（约 5MB），没有 IndexedDB、云端同步、多人会话或跨会话长期记忆。
- **计划 / 子 Agent / 检索**：没有独立 plan 工具、子任务拆分、长期记忆或 RAG。
- **提示注入防护**：system 里直接塞入已有文件内容，未做不可信内容清洗或隔离。

---

## 4. 数据模型与持久化

| localStorage key | 内容 |
| --- | --- |
| `atomslab.db.v1` | `{ projects: [{ id, title, lang, activeVersionId, versions[], messages[], history[], createdAt, updatedAt }] }` |
| `atomslab.settings.v1` | `{ theme, uiLang, llm: { provider, baseUrl, model, apiKey }, server: { enabled, baseUrl } }` |
| 生成应用自己的 key | 由模型生成的页面自行写入（预览同源 iframe，按项目隔离） |

- **版本**：`{ id, idx, prompt, summary, plan, files[], previewHtml, validation, meta, spec, source, model, createdAt }`，不可变；迭代 / 回退只切换 `activeVersionId`；`plan` 记录本轮 trace 步骤标签。
- **消息**：`{ id, role, content, meta: { versionId, idx, steps, plan, source, model, error } }`，记录对话与可折叠的 agent trace。
- **历史**：`history[]` 存 `{ role: 'user' | 'assistant', content }`，只含需求与最终总结（不含工具调用轨迹），供下一轮拼上下文；旧项目首次运行自动从 `messages` 回填。
- **备份**：设置面板可导出 / 导入整个工作区 JSON；存储写满时按「剥离旧版本 `preview_html` → 裁剪旧版本 → 剥离当前 `preview_html`」逐级降级并提示。
- **分享**：`gzip + base64url` 编码进 URL hash，优先携带 `previewHtml`；超过 8000 字符时降级为三文件并提示接收方；打开即预览并可 Remix。

---

## 5. 当前完成程度

### 5.1 已完成

- 默认 Atoms 服务端匿名生成（无需 API Key）：提交任务、轮询阶段 / 轮次 / 工具调用进度、消费 `preview_html` / `validation` / `meta`，错误码映射中文提示
- BYOK 兜底 + 最小多轮 Agent：工具调用循环（`write_file` / `delete_file` / `validate_app`）、校验失败回喂修复、按项目持久化对话历史、8 轮上限 / 180s 超时 / 取消按钮
- BYOK 供应商：OpenCode（默认）+ OpenAI / DeepSeek / OpenRouter / 自定义兼容端点；模型 datalist 选择
- 智能体执行轨迹（服务端模式映射进度；BYOK 每轮模型调用 + 每次工具调用 + 耗时）、4 项代码校验（服务端产物跳过前端语法复检）、失败显式报错（无假生成 / 无回退）
- 多文件代码视图（语法高亮 / 行号 / 复制）、版本历史
- 纯前端分享链接（gzip + base64url，超长自动降级并提示）、Remix、单文件 HTML 导出（优先 `preview_html`）、JSON 备份导入导出
- 配额与存储降级：`localStorage` 写满逐级剥离 / 裁剪并提示；服务端配额 / 限流错误给出可读原因
- 响应式：桌面三栏 / 移动抽屉 + Chat·Preview 切换；亮暗主题；中英双语界面
- 每应用独立执行沙箱：容器 + `atoms-sandboxd` + `atoms-runtime-api` + 前端 opaque origin iframe，按 app 隔离 KV 持久化；同项目跨版本共享同一 KV，不同项目/作品互相隔离
- 版本快照：每轮生成写入 `v_<taskId>.html`，切回历史版本 iframe 仍加载对应快照；`srcdoc` 降级路径按项目命名空间隔离，避免同源 localStorage 串数据
- 自动化：38 组 `atoms-lab` Node 单测 + `deploy/atoms-sandbox` / `deploy/atoms-runtime-api` Go 单测 + 无头 Chrome E2E（含 10h 隔离运行态场景）

### 5.2 已知边界（未做 / 取舍）

- 默认服务端模式依赖 `api.roroll.fun/api/atoms` 在线与配额（匿名限流 / 每日上限），不可用时只报错不伪造；BYOK 模式必须有支持 OpenAI `tools` / `tool_calls` 的模型与有效订阅
- **不支持流式输出**，任务执行期间只有阶段 / 轮次 / 耗时进度；服务端模式下校验由服务端完成，前端只做结构等兜底检查
- 工具调用轨迹不跨轮重放，历史只保留最近 12 条文字消息；无 token 预算统计 / 上下文压缩；单轮工具串行执行，写文件只能整文件覆盖
- 服务端生成期验证只覆盖静态/加载期报错（`RunVerify` + 最终复检）；运行态容器不捕获交互期业务异常并回喂模型
- BYOK 本地模式仍以同源 `srcdoc` 预览（localStorage 按项目命名空间隔离），不享有独立后端容器沙箱
- 独立沙箱无按用户配额与完整控制面（reset/stop 仅在管理器内部），仅按 IP 限流与全局 64 容器上限；空闲容器自动回收后按需拉起
- 没有账号与云端同步：数据在当前浏览器；跨设备通过分享链接或 JSON 备份迁移
- 分享链接 gzip 后仍需数 KB 级 URL；版本存储占 localStorage（约 5MB 上限），未做自动压缩 / 清理
- 未实现多人协作、素材上传、zip 导出

---

## 6. 真实场景验证

### 6.1 戒烟应用（真实模型 + 真实代理）

- **验证时间**：2026-12-24
- **模型**：`deepseek-v4.1-flash`，经 `https://api.roroll.fun/opencode`
- **Prompt**：`做一个戒烟应用：记录每天抽了多少支烟、连续戒烟天数、省钱统计，支持打卡和重置`
- **结果**：成功生成并完成静态校验（4/4 通过）
  - 耗时：约 **152.6s**
  - Agent 循环：**6 轮**模型调用，**6 次**工具调用（`write_file` × 4、`validate_app` × 2）
  - 产物：`index.html`（4,200 字符）、`styles.css`（10,300 字符）、`app.js`（15,057 字符）
  - 生成能力：今日打卡 / +1 支 / 撤销、连续无烟天数、省钱与少抽支数统计、14 天柱状图、8 个健康里程碑、设置与重置、亮暗主题、`localStorage` 持久化
- **实际执行轨迹**：

```text
round 1  model -> write_file index.html (114 lines / 4,742 B)
                   write_file styles.css (621 lines / 10,340 B)
round 2  model -> write_file app.js (490 lines / 16,397 B)
round 3  model -> validate_app -> ok (4/4)
round 4  model -> write_file app.js (500 lines / 16,401 B)   // 自行优化
round 5  model -> validate_app -> ok (4/4)
round 6  model -> final summary (finish)
```

- **生成应用预览截图**：

![戒烟应用生成结果](docs/quit-smoking.png)

- **浏览器端验证**：见下方 6.3（真实浏览器通过页面 UI 走完整链路）。

### 6.2 自动化测试

```bash
cd atoms-lab
npm test
```

- **26 组 Node 单测**：模板目录、无确定性生成器、OpenCode 预设、`llmConfigured`、`buildInitialMessages` 历史裁剪与工作区注入、`executeTool` 白名单与错误返回、`runAgent` 正常工具循环、校验失败→修复→通过、超轮次与缺 `index.html`、`chatCompletion` 请求体与错误透传、`validateFiles`、`combineFiles`、编辑建议、语言检测；以及服务端 `submitAtomsTask` / `pollAtomsTask` / `runAtomsTask`、错误码映射、`runServerAgent` 进度与结果归一化、`previewHtml` 优先级、服务端校验跳过语法复检、设置默认服务端 / 兼容旧 BYOK 数据、版本元数据 / 分享降级 / 存储配额降级。
- **无头 Chrome E2E**（mock 模型按 `tool_calls` 驱动，mock 服务端按任务协议驱动）：首页、BYOK 配置模型 → 生成 → 预览交互与持久化、携带当前文件迭代、代码/历史面板、分享链接/打开/Remix、刷新恢复、OpenCode 预设、语言/主题、移动端布局、模型失败不产版本、无 Key 拦截；服务端模式（设置切换、`preview_html` 预览与持久化、导出/分享、错误码、超长分享降级）、无控制台错误。

### 6.3 浏览器端真实验证（BYOK 页面 UI 全链路）

通过本地静态服务 + 无头 Chrome，在真实页面里填入 OpenCode Key 并提交「做一个戒烟应用」：

- **结果**：首页 → 生成中 trace → 自动切到预览，**成功生成 v1**
- **耗时**：约 **136s**（4 轮模型调用；tool calls：`write_file` × 3 + `validate_app` × 1）
- **最终校验**：4/4 通过；`history` 记录 2 条（user + assistant 总结）
- **预览应用**：标题「戒烟打卡 · 记录无烟每一天」，`h1` 为「戒烟打卡」，页面含 9 个可交互按钮
- **trace 实际步骤**（10 步）：

```text
准备请求 | new app · Chinese
调用模型 · 第 1 轮 | deepseek-v4.1-flash · 返回 2 个工具调用
写入 index.html | 135 行 · 5.4 KB
写入 styles.css | 664 行 · 11.9 KB
调用模型 · 第 2 轮 | deepseek-v4.1-flash · 返回 1 个工具调用
写入 app.js | 544 行 · 16.8 KB
调用模型 · 第 3 轮 | deepseek-v4.1-flash · 返回 1 个工具调用
运行校验 validate_app | 通过 4/4 项检查
调用模型 · 第 4 轮 | deepseek-v4.1-flash · 最终回复
校验代码并构建预览 | 通过 4/4 项检查
```

- **浏览器工作台截图**：

![浏览器真实生成工作台](docs/quit-smoking-workspace.png)

### 6.4 新版沙箱运行记录

记录时间：2026-12-31 18:19–18:33 CST（`atoms-sandbox:latest` 镜像 `ce93f312d624`；`atoms-sandboxd` / `atoms-runtime-api` 已重启为新版；`ezzno` 已重建为含新提示词版本）。

| 检查项 | 操作 | 结果 |
| --- | --- | --- |
| 作品广场连续加载 | 无头 Chrome 依次点开 5 个作品 | 5/5 成功；iframe `src` 均为 `.../api/atoms/runtime/pub_<appId>/`，无 `allow-same-origin`，`srcdoc` 为空 |
| 容器复用 | 再次打开同一作品 | `src` 仍为 `pub_02434f7a-bb7e-4de3-a4b1-f3ca88ceb3be`，不新建容器 |
| 版本快照共享 KV | 同 id 注册 `snapA` / `snapB` | `?v=snapA` 返回 `SNAP_A`，`?v=snapB` 返回 `SNAP_B`；两版本读写同一 KV `{"k":"v"}` |
| 空闲回收后自动拉起 | `docker rm -f atoms-sb-proj_trial_v1` 后再 GET | `200` 返回 `SNAP_A`，KV 仍为 `{"k":"v"}`，容器自动重建 |
| 旧运行态地址恢复 | 回收后访问 `app_64340699427b8b3a` | 由 `503` 恢复为 `200`（46906B） |
| 非公开测试入口 | 打开 `sandbox-test.html`，进应用点 `+1` 两次并刷新 | 检查项 4/4 通过；计数 `0 → 2 →` 刷新后仍为 `2`；服务端 KV 快照 `{"trial_counter_v1":"2"}` |
| 容器隔离参数 | `docker inspect` | `net=none ro=true user=65534:65534 cap=[ALL] mem=201326592 cpus=250000000 pids=64 ports={}` |
| 真实生成链路（线上 UI） | 打开线上站点点选模板生成一个应用 | 完成后 iframe `src` 为 `.../api/atoms/runtime/proj_p_0139f44ugxcm/?v=dc264ed1-cd68-44aa-a301-32423498dfb1`；`POST /runtime` 200，`GET` 快照 200 |

### 6.5 非公开测试入口与预览链接

- **非公开测试入口**（未在导航中展示，不在作品广场列表）：`https://ezz-no.github.io/atoms-lab/sandbox-test.html`
  - 页面自动注册 `trial_sandbox_counter` 容器、加载 opaque origin iframe，并实时展示检查项、服务端 KV 快照与运行记录。
- **深链预览**：`https://ezz-no.github.io/atoms-lab/#app=<serverAppId>`，直接打开指定作品详情与隔离运行态。
  - 示例（2048）：`https://ezz-no.github.io/atoms-lab/#app=02434f7a-bb7e-4de3-a4b1-f3ca88ceb3be`
- **运行态预览链接**（容器空闲 30 分钟后自动回收，再次访问自动拉起并保留 `/data/kv.json`）：
  - 测试计数器：`https://api.roroll.fun/api/atoms/runtime/trial_sandbox_counter/`
  - 作品广场 2048：`https://api.roroll.fun/api/atoms/runtime/pub_02434f7a-bb7e-4de3-a4b1-f3ca88ceb3be/`
  - 作品广场习惯追踪：`https://api.roroll.fun/api/atoms/runtime/pub_48ddd02c-b015-4a46-88a8-798b0264a658/`

---

## 7. 如果继续投入时间

| 优先级 | 方向 | 判断依据 |
| --- | --- | --- |
| P0 | SSE 流式输出 + 工具调用增量拼接 | 消除首轮返回前的等待空窗（实测首次完整生成约 2–3 分钟） |
| P0 | IndexedDB 替换 localStorage | 解除 5MB 上限，支撑更多版本与产物 |
| P1 | 产物运行时冒烟验证：在 Worker/沙盒里执行生成应用并捕获运行时错误，作为工具结果回喂模型修复 | 现有校验闭环只覆盖静态检查，补上运行时问题 |
| P1 | 上下文预算与压缩：大文件迭代时差异摘要 / 裁剪，避免超出模型上下文 | 支撑更大应用与更长迭代 |
| P2 | diff / patch 工具与并行工具执行 | 降低 token 消耗与延迟 |
| P2 | 分享页元信息（模型 / 时间 / 版本）与二维码；可配置短链 | 提升传播体验 |
| P2 | 提示词模板市场、多模型对比、导出可部署项目 zip | 平台化延展，Demo 阶段收益有限 |

---

## 8. 本地运行与部署

无需安装依赖，但 ES Modules 需要 HTTP 服务（不能直接双击 `index.html`）：

```bash
cd atoms-lab
python3 -m http.server 8787
# 打开 http://127.0.0.1:8787/
```

或 `npm run serve`。默认服务端模式下打开即可生成（无需 API Key）；需要自带模型时在设置里切换 BYOK 并填入 OpenCode API Key。

```bash
npm test   # Node 单元测试
```

浏览器 E2E（需要本机 Chrome，使用本地 mock 模型端点，不消耗真实额度）：

```bash
# 若从上一级目录起服务（/atoms-lab/ 子路径，模拟 GitHub Pages project site）
python3 -m http.server 8787 --directory ..
ATOMS_E2E_URL=http://127.0.0.1:8787/atoms-lab/ node tests/cdp.mjs
```

部署：仓库已附带 `.github/workflows/pages.yml`，将本目录 push 到 `main` 分支，GitHub Pages 自动发布到 https://ezz-no.github.io/atoms-lab/ 。所有资源使用相对路径、路由使用 hash，子路径下可正常工作；无需环境变量，默认走 `https://api.roroll.fun/api/atoms` 匿名生成，BYOK 时 Key 保存在访客浏览器。

### 目录结构

```text
atoms-lab/
├── index.html                 # 单页应用壳
├── styles.css                 # 工作台样式（亮/暗主题、响应式）
├── favicon.svg
├── root-interview-submission.md  # 本提交文档
├── js/
│   ├── app.js                 # 状态管理、渲染、事件、运行编排、弹窗
│   ├── agent.js               # 浏览器内最小多轮 Agent + 服务端任务结果归一化
│   ├── llm.js                 # 服务端 atoms 任务 API + BYOK OpenCode / OpenAI 兼容调用（tools / 超时 / 取消）
│   ├── catalog.js             # 起始模板、通用编辑建议、产物校验与内联
│   ├── store.js               # localStorage 持久化、版本、分享编解码
│   └── util.js                # 通用工具（压缩、复制、下载等）
├── tests/
│   ├── core.test.mjs          # Node 单元测试
│   └── cdp.mjs                # 无头 Chrome E2E（CDP + mock 模型端点）
├── docs/                      # 截图 + agent.md + quit-smoking.png 等
├── deploy/                    # 自建 OpenCode CORS 薄代理 nginx 配置
├── .github/workflows/pages.yml
└── package.json
```

### 关于 AI 工具

本项目在设计、实现与测试过程中借助了 AI coding agent（规划 → 生成代码 → 编写自动化测试 → 浏览器实测回归）。所有逻辑与测试脚本都在仓库中可复查。

---

## 附录：原始挑战内容（副本）

> 亲爱的候选人，感谢你申请 ROOT/ AI Native 全栈工程师岗位！
>
> 氛围编程时代，更加极致的开发方式正在成为大量优秀团队的共识。ROOT 是一支 AI Native 精英团队，在这里工程师不仅仅是写代码的人，由团队端到端发现问题、解决问题、完成需求、发起评审，避免冗长的需求传递。是真正能和 AI 并肩作战、创造未来生产力工具的 Builder。
>
> 为了更好地了解你的工程思维与创造力，我们诚挚邀请你完成一次特别的笔试挑战！

### 1. 挑战内容：完成一个可运行的 Atoms-Demo

Atoms（https://atoms.dev/）是我们打造的下一代 AI Agent 平台。这次笔试，我们邀请你在 6-8 小时内，完成一个属于你的 “Atoms Demo”

- 基本要求
  - 完成一个 Atoms Demo：实现一个可运行的网页应用，具备类似 Atoms 的能力与 UI 交互体验，即通过智能体驱动的方式完成代码（应用）生成，并将生成的应用以可视化网页形式进行展示。
  - Highlight：本次挑战不考察是否“用 Atoms 做 Atoms”，而是关注你如何借助 AI 工具，将想法快速转化为一个可运行、可体验、可扩展的产品原型。
  - 在收到任务的 48 小时内提交成果，建议选择一段完整的 6-8h 进行专注开发
- 工具与方式（不作强制要求）
  - 自由选择任意符合 vibe coding 风格的 AI 工具链完成 Demo
  - 例如：Cursor、Claude Code、Codex、Copilot、Chat-based coding workflows 等
  - Atoms 平台可作为参考与辅助工具（https://atoms.dev/），我们将为你提供 70 美元额度
- 完成要求
  - 在动手前，建议先阅读文档站，再结合你的实际体验设计并实现应用
  - Demo 需满足：
    - 具备真实交互（而非纯静态展示）
    - 具备数据持久化（不限技术方案）
    - 在时间与资源允许的情况下，尽量覆盖：
      - 基本使用流程（如初始化 / 核心主流程）
      - 至少一个延展或衍生能力
  - Demo 需提供：
    - 可测试的在线访问链接
    - 实际可用的功能，而不仅是概念验证（PoC），无需注册功能

### 2. 提交方式

- 将最终 Demo 的可访问链接和 Github 源代码链接粘贴至本文档末尾 4.【笔试结果回收】处，并将访问权限为 public
- 强烈建议附带一份简要说明文档，内容可包括：
  - 实现思路与关键取舍
  - 当前完成程度（哪些做了，哪些没做）
  - 如果继续投入时间，你会如何扩展，以及优先级判断
- 检查无误后，将本文档链接发送给对接的招聘 HR

### 3. 评估维度

- 完成度：功能完整性、稳定性与基本工程质量
- 工程思维：任务拆解、技术选型、复杂度控制与取舍能力
- 用户体验：交互是否清晰、流程是否顺畅、是否“可用”
- 创新性：是否有亮点设计、独特视角或可扩展潜力
- 可交付性：文档清晰度、可运行程度、整体完成质量

### 4. 笔试结果回收通道

- （必含）你的笔试文档：本文件
- （必含）已部署的可测试链接（自行部署）：https://ezz-no.github.io/atoms-lab/
- （必含）代码链接（github）：https://github.com/ezz-no/atoms-lab
- （可选）AI coding 工具使用 / 充值账单：待补充
