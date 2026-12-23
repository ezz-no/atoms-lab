# Atoms Lab

> 一个完全运行在浏览器里的 AI 应用构建器：用一句自然语言描述想法，智能体规划并生成可运行的多文件网页应用，实时预览、持续迭代、版本回退、一键分享。

- **在线体验**：https://ezz-no.github.io/atoms-lab/
- **源码**：https://github.com/ezz-no/atoms-lab
- **技术形态**：纯静态站点（HTML / CSS / 原生 ES Modules），**无后端、无构建步骤、无需登录**
- **数据位置**：全部保存在浏览器 `localStorage`，不上传任何数据

![首页](docs/home.png)

## 目录

- [这是什么](#这是什么)
- [功能一览](#功能一览)
- [实现思路与关键取舍](#实现思路与关键取舍)
- [生成引擎（离线模式）](#生成引擎离线模式)
- [可选模型（BYOK）](#可选模型byok)
- [数据模型与持久化](#数据模型与持久化)
- [当前完成程度](#当前完成程度)
- [如果继续投入时间](#如果继续投入时间)
- [本地运行与测试](#本地运行与测试)
- [部署到 GitHub Pages](#部署到-github-pages)
- [目录结构](#目录结构)

## 这是什么

Atoms 的核心体验是「描述 → 智能体生成 → 可视化预览 → 持续迭代」。这个 Demo 把这条主链路完整搬进了浏览器：

1. 在首页描述想要的应用，或点选一个模板；
2. 观看智能体的执行轨迹（理解需求 → 编写 `index.html` / `styles.css` / `app.js` → 校验 → 构建预览）；
3. 在右侧沙盒 iframe 里直接操作生成出来的应用（它有自己的 `localStorage` 持久化）；
4. 在对话里继续追问修改（如「加上搜索」「换成暗色主题」「试试杂志风」），每次都会生成一个新版本；
5. 随时切回历史版本、查看源码、导出单文件 HTML，或生成一个**不依赖服务器**的分享链接（应用被压缩后编码在 URL fragment 里，对方打开即可预览并一键 Remix）。

不需要注册、不需要 API Key，打开就能用；如果配置一个 OpenAI 兼容的模型端点，还能处理更开放的修改请求。

## 功能一览

| 能力 | 说明 |
| --- | --- |
| 一句话生成应用 | 自然语言 → 8 种应用类型（任务清单、笔记、习惯打卡、番茄钟、看板、记账、闪卡、落地页） |
| 真实可交互 | 生成的应用不是静态页：增删改查、筛选、拖拽、计时、翻转卡片、表单校验、预算图表等都可真实操作 |
| 数据持久化 | 应用自身数据写入 `localStorage`（按项目隔离 key）；工作台的项目、对话、版本、设置同样持久化；支持 JSON 备份导入导出 |
| 智能体轨迹 | 实时展示每一步（分析 / 写文件 / 校验）与耗时；最终回复附带可折叠的 trace、模型标签与版本号 |
| 代码校验 | 生成后检查文档结构、CSS 花括号配对、JavaScript 语法（`new Function` 编译检查）、是否依赖外部网络，并展示通过项 |
| 多文件代码视图 | 文件 tab + 语法高亮 + 行号 + 一键复制 |
| 版本历史 | 每次迭代/修改都保存为不可变版本，可随时切换回旧版本；生成应用的数据 key 稳定，跨版本保留 |
| 分享链接 | 使用浏览器原生 `CompressionStream('gzip')` 压缩 + base64url 编码进 URL hash，纯静态也能分享；接收方可直接预览和 Remix |
| 导出 | 导出可双击打开的独立单文件 HTML；导出/导入工作区 JSON 备份 |
| 可选 BYOK 模型 | 支持 OpenAI / DeepSeek / OpenRouter / 自定义 OpenAI 兼容端点；调用失败自动回退离线引擎并在轨迹中标记错误 |
| 响应式 & 双语 | 桌面三栏工作台、移动端抽屉 + Tab 切换；界面支持中 / 英切换，生成应用语言跟随 prompt 自动识别 |
| 主题 | 工作台支持亮 / 暗主题；生成应用内置亮 / 暗主题切换 |

![工作台](docs/workspace.png)

![移动端预览](docs/mobile-preview.png)

## 实现思路与关键取舍

### 架构

```mermaid
flowchart LR
  subgraph Browser["浏览器（GitHub Pages 静态托管）"]
    UI["UI 工作台<br/>项目 / 对话 / 预览 / 代码 / 版本"]
    FORGE["离线生成引擎<br/>意图解析 + 模块化模板拼装"]
    LLM["LLM 适配层<br/>OpenAI 兼容 /chat/completions"]
    STORE["localStorage<br/>项目、版本、消息、设置"]
    PREVIEW["沙盒 iframe<br/>生成应用 + 自有 localStorage"]
    SHARE["分享编码<br/>gzip + base64url → URL hash"]
  end
  UI --> FORGE
  UI --> LLM
  UI --> STORE
  UI --> PREVIEW
  UI --> SHARE
```

### 关键取舍

| 决策 | 原因 | 代价 |
| --- | --- | --- |
| **纯静态、无后端** | GitHub Pages 直接托管；无需续费服务器、没有冷启动；隐私数据不出浏览器 | 没有跨设备云同步；分享依赖 URL 长度（现代浏览器可承载数万字符） |
| **内置确定性离线引擎** | 不配任何 Key 也能完整演示「理解 → 生成 → 校验 → 预览 → 迭代」闭环，保证评审时零配置可用 | 只能识别预置的 8 类应用与一组结构化意图；更自由的请求需要接模型 |
| **可选 BYOK 模型** | 把「开放修改」能力留给评审按需验证；同时保留离线回退，模型网络/配额异常也不会让 Demo 崩 | API Key 存在浏览器本地并直连服务商，公开部署时建议换成服务端代理 |
| **生成物固定为 `index.html` / `styles.css` / `app.js`** | 约束模型输出与离线拼装产物，预览、导出、分享、校验共用同一条管线；纯原生无构建 | 不支持 npm 依赖与框架；换来的是极致可控、可离线运行 |
| **预览用 `srcdoc` + `allow-same-origin`** | 生成应用可使用 `localStorage` 持久化；同源也方便父页面读取预览状态做校验 | 只运行自己生成/模型输出受约束的代码；对外部不可信代码应使用更严格的沙盒 |
| **分享编码进 URL fragment** | 静态站点无服务器，fragment 不发送到服务器，天然私有且可离线解析 | 链接较长（数十 KB 级别），即时通讯工具可能有折叠但不影响打开 |
| **不引入 UI 框架/构建工具** | 单页原生 ES Modules，零依赖、零编译；GitHub Pages 上传即可运行 | 组件复用靠模块与函数而非框架；但代码量小、每块逻辑清晰可读 |
| **版本不可变 + 稳定数据 key** | 回退版本只是换快照；生成应用的数据 key 基于项目 id，迭代后用户数据不丢 | 版本多了会占 localStorage；提供导出备份与清空入口 |

### 生成质量是怎么保证的

1. **意图解析**：类型 / 功能开关 / 风格 / 主色 / 语言 / 标题都由纯函数解析，结果写入 `spec`；`spec` 是版本的元数据，也是后续迭代的基线。
2. **模块化蓝图**：每种应用由 HTML 结构、样式与交互脚本三部分组成，共用一套设计 token（亮暗主题、强调色对比自动选字色、6 套风格皮肤），避免「模板感」。
3. **真实校验**：`validateFiles` 做结构、CSS 配对、JS 语法、外链四类检查，结果进入 agent trace。
4. **浏览器端 E2E**：测试脚本驱动无头 Chrome 完成全部主流程与 8 类生成应用的交互验证。

## 生成引擎（离线模式）

### 应用类型

| 类型 | 关键词示例 | 核心交互 |
| --- | --- | --- |
| 任务清单 `todo` | 任务 / 待办 / todo / checklist | 增删改、完成切换、优先级、标签、截止日期、搜索、筛选、进度统计 |
| 灵感笔记 `notes` | 笔记 / 日记 / note | 新建、编辑自动保存、标签筛选、搜索、Markdown 预览、字数统计 |
| 习惯打卡 `habit` | 习惯 / 打卡 / habit | 7 天打卡网格、连续天数 / 最佳连续、今日完成、增删习惯 |
| 番茄专注 `pomodoro` | 番茄 / 计时 / pomodoro / timer | 环形倒计时、开始/暂停/重置/跳过、时长设置、今日统计、提示音 |
| 项目看板 `kanban` | 看板 / kanban / board | 三列卡片、拖拽与箭头移动、标签、搜索、增删卡片 |
| 个人记账 `expense` | 记账 / 预算 / expense / budget | 收支录入、分类、预算进度条、分类占比图、搜索筛选 |
| 闪卡测验 `quiz` | 闪卡 / 测验 / flashcard / quiz | 3D 翻转卡片、掌握/复习标记、进度统计、打乱、增删卡片 |
| 产品官网 `landing` | 官网 / 落地页 / landing / portfolio | 锚点导航、月付/年付定价切换、FAQ 折叠、表单校验、本地收件箱 |

### 修饰词（生成与迭代都能识别）

- **风格**：`极简 / 杂志 / 活泼 / 玻璃拟态 / 赛博 / 暗色`（英文对应 `minimal / editorial / playful / glass / cyber / dark`）
- **主色**：紫 / 蓝 / 绿 / 橙 / 红 / 粉 / 青 / 黄 / 棕 / 黑，或直接写 `#RRGGBB`
- **语言**：含中文则生成中文界面，否则英文；也可显式说「英文 / 中文」
- **标题**：`标题改为 My Tasks`、`叫「今日行动」`、`called Focus Board`
- **功能开关**：加上/去掉 `搜索`、`优先级`、`标签`、`截止日期`、`统计`、`示例数据`；也可用「空白数据 / empty data」关掉示例数据
- **类型切换**：`改成看板`、`switch to a landing page`

> 离线引擎对修改请求做「诚实匹配」：识别不到时不会假装修改，而是返回一条说明并提示可用指令；配置模型后可处理任意修改。

### 迭代示例

```text
做一个简洁的任务管理应用，支持优先级、标签和搜索
→ 生成 v1（任务清单 / 极简 / 中文）
换成暗色主题
→ v2（同一应用，preferDark=true，任务数据保留）
加上统计面板
→ v3（新增进度统计卡片）
```

## 可选模型（BYOK）

在「设置 → 生成引擎」中填写：

- Provider：OpenAI / DeepSeek / OpenRouter / 自定义（OpenAI 兼容）
- Base URL：例如 `https://api.openai.com/v1`
- Model：例如 `gpt-4o-mini`
- API Key：仅保存在当前浏览器 `localStorage`，直接以 `Authorization: Bearer` 发往所填端点

模型被要求返回严格的 JSON（`name / summary / plan / files`），前端对输出做 JSON 抽取、文件白名单过滤（仅允许 `index.html`、`styles.css`、`app.js`）与校验；调用失败（网络、CORS、非 2xx、格式错误）时自动回退到离线引擎，并在 agent trace 中把失败步骤标红、在回复里说明原因。

> 公开部署提示：浏览器直连模型接口把 Key 暴露在本地，仅适合个人 Demo。生产化建议加一层服务端代理/配额。

## 数据模型与持久化

| localStorage key | 内容 |
| --- | --- |
| `atomslab.db.v1` | `{ projects: [{ id, title, idea, lang, activeVersionId, versions[], messages[], createdAt, updatedAt }] }` |
| `atomslab.settings.v1` | `{ theme, uiLang, llm: { baseUrl, model, apiKey } }` |
| `atomslab:app:<projectId>` | **生成应用自己的数据**（任务、笔记、习惯记录等），跨版本稳定 |
| `atomslab:app:<projectId>:theme` | 生成应用自身的明暗主题 |

- **版本**：`{ id, idx, prompt, summary, plan, files[], spec, source, model, createdAt }`，不可变；迭代/回退只切换 `activeVersionId`。
- **消息**：`{ id, role, content, meta: { versionId, idx, steps, plan, source, model } }`，记录对话与可折叠的 agent trace。
- **备份**：设置面板可导出 / 导入整个工作区 JSON；存储写满时会提示导出备份并清理旧项目。

## 当前完成程度

### 已完成

- 主流程：首次描述 / 模板 → 生成 → 预览 → 迭代 → 版本回退 → 分享 / Remix → 导出
- 8 类生成应用，均具备真实交互与本地持久化；桌面与手机宽度均无横向溢出
- 离线意图解析（创建 + 迭代）、6 套风格皮肤、强调色自动对比、双语界面
- 智能体执行轨迹、代码校验（4 项）、模型调用失败回退
- 多文件代码视图（语法高亮 / 行号 / 复制）、版本历史
- 纯前端分享链接（gzip + base64url）、Remix、单文件 HTML 导出、JSON 备份导入导出
- 响应式：桌面三栏 / 移动抽屉 + Chat·Preview 切换；亮暗主题
- 自动化：10 组 Node 单测 + 无头 Chrome E2E（覆盖全部主流程、8 类应用交互、分享/恢复、移动端、模拟模型与失败回退）

### 已知边界（未做 / 取舍）

- 离线引擎只覆盖 8 类应用 + 结构化修改指令，不处理完全开放的架构级需求（这是 BYOK 模型的职责）
- 没有账号与云端同步：数据在当前浏览器；跨设备通过分享链接或 JSON 备份迁移
- 生成代码没有沙盒执行后端：校验是静态的（结构/语法/外链），不是完整测试
- 分享链接长度：gzip 后仍需数 KB 级 URL；极长内容可能超过个别聊天工具的长度限制
- 模型调用为浏览器直连，受服务商 CORS 策略影响；不支持流式输出
- 版本存储占用 localStorage（约 5MB 上限），未做自动清理/压缩
- 未实现多人协作、图片/素材上传、导出 zip（导出为单文件 HTML）

## 如果继续投入时间

| 优先级 | 方向 | 判断依据 |
| --- | --- | --- |
| P0 | 用 IndexedDB 替换 localStorage 存项目/版本 | 解除 5MB 上限，支持更多版本与后续附件 |
| P0 | 服务端代理模型 + 流式输出（SSE），Key 留在服务端 | 让公开部署可安全开放给非技术评审；提升生成等待体验 |
| P1 | 更强的「产物校验」：用 Worker/沙盒跑冒烟脚本，捕获运行时错误并自动回修一轮 | 补上静态校验抓不到的问题，接近真实 Atoms 的「验证闭环」 |
| P1 | 增量编辑：离线引擎按 diff 修改而非整文件重生成；收集更多应用蓝图（倒计时、日历、数据看板等） | 扩大离线覆盖率、减小版本体积 |
| P1 | 生成应用侧的数据迁移：spec 变更时保留用户数据并迁移字段 | 对「把任务清单改成看板」这类跨类型切换更友好 |
| P2 | 分享页展示元信息（生成时间 / 版本 / 来源模型）与二维码；支持自定义短链 | 提升传播体验 |
| P2 | 多模型对比 / 提示词模板市场 / 协作房间 | 平台化延展，当前 Demo 阶段收益有限 |
| P2 | 生成应用的「导出可部署项目」：下载 zip（index.html + css + js + README） | 方便把生成结果直接搬到自己的仓库 |

## 本地运行与测试

无需任何依赖，但 ES Modules 需要 HTTP 服务（不能直接双击 `index.html`）：

```bash
cd atoms-lab
python3 -m http.server 8787
# 打开 http://127.0.0.1:8787/
```

或 `npm run serve`。

```bash
npm test          # Node 单元测试（意图解析、8 类生成、校验、建议指令闭环）
# 浏览器 E2E（需要本机 Chrome + 本地 HTTP 服务）
# 若从上一级目录起服务（/atoms-lab/ 子路径，模拟 GitHub Pages project site）：
#   python3 -m http.server 8787 --directory ..
#   ATOMS_E2E_URL=http://127.0.0.1:8787/atoms-lab/ node tests/cdp.mjs
# 若在项目根目录起服务：
#   python3 -m http.server 8787
#   node tests/cdp.mjs
```

E2E 会真实启动无头 Chrome，逐项验证：首页渲染、模板生成、预览交互与 localStorage、迭代与版本回退、代码与历史面板、分享链接/打开/Remix、刷新恢复、设置/语言/主题、8 类应用交互 + 手机宽度、移动端布局，以及用本地 mock 端点验证模型成功与失败回退两条路径。

## 部署到 GitHub Pages

1. 新建一个 GitHub 仓库（例如 `atoms-lab`），把本目录内容 push 到 `main` 分支；
2. 仓库 **Settings → Pages → Build and deployment** 选择 **GitHub Actions**（推荐，已附带 workflow：`.github/workflows/pages.yml`）；
   - 或选择 **Deploy from a branch** → `main` / `/(root)`；
3. 等待 Actions 完成，访问 `https://<你的用户名>.github.io/atoms-lab/`（本项目已部署在 https://ezz-no.github.io/atoms-lab/）。

所有资源都使用相对路径、路由使用 hash，因此放在 `/<repo>/` 子路径下也能正常工作。无需环境变量、无需服务端。

## 目录结构

```text
atoms-lab/
├── index.html                 # 单页应用壳
├── styles.css                 # 工作台样式（亮/暗主题、响应式）
├── favicon.svg
├── js/
│   ├── app.js                 # 状态管理、渲染、事件、运行编排、弹窗
│   ├── store.js               # localStorage 持久化、版本、分享编解码
│   ├── forge.js               # 意图解析、项目生成、校验、建议指令
│   ├── llm.js                 # OpenAI 兼容模型调用与输出解析
│   ├── theme.js               # 生成应用的主题 token 与 6 套风格
│   ├── util.js                # 通用工具（压缩、复制、下载等）
│   └── kinds/                 # 8 类应用的生成蓝图
│       ├── common.js          # 生成应用外壳、共享脚本前奏
│       ├── todo.js / notes.js / habit.js / pomodoro.js
│       └── kanban.js / expense.js / quiz.js / landing.js
├── tests/
│   ├── forge.test.mjs         # Node 单元测试
│   └── cdp.mjs                # 无头 Chrome E2E（CDP）
├── docs/                      # README 截图
├── .github/workflows/pages.yml
└── package.json
```

### 关于 AI 工具

本项目在设计、实现与测试过程中借助了 AI coding agent（规划 → 生成代码 → 编写自动化测试 → 浏览器实测回归）。所有生成逻辑与测试脚本都在仓库中可复查。
