# 最小多轮 Agent 设计

Atoms Lab 的生成链路从「一次 chat/completions 返回整份 JSON」改成了**浏览器内的最小工具调用 Agent**：模型通过工具读写工作区文件、跑静态校验、根据失败结果自行修正，回合之间保留文字对话历史。实现只有 [agent.js](../js/agent.js)、[llm.js](../js/llm.js) 和 [app.js](../js/app.js) 里的接入段，目标是**朴素、可讲清、可验收**，而不是做成通用 Agent 框架。

## 目标与边界

- 运行环境：纯静态页面（GitHub Pages），无后端、无构建步骤。
- 模型协议：只依赖 OpenAI 兼容的 `POST {baseUrl}/chat/completions` 与 `tools` / `tool_calls` 字段。
- 工作区：固定三个文件 `index.html`、`styles.css`、`app.js`，状态就是这三个文件的内容。
- 多轮定义：**同一项目内**，每轮把最近对话与当前工作区带回模型；不是跨会话长期记忆，也不是多 Agent 协作。

## 一轮如何跑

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

## 工具面

| 工具 | 参数 | 行为 | 失败时 |
| --- | --- | --- | --- |
| `write_file` | `path`, `content` | 覆盖写工作区中的白名单文件 | 路径不在白名单 / `content` 非字符串 / 参数不是合法 JSON → 返回 `{ok:false, error}` |
| `delete_file` | `path` | 删除 `styles.css` 或 `app.js` | 同上；`index.html` 禁止删除 |
| `validate_app` | 无 | 对当前工作区跑 `validateFiles`（HTML 结构 / CSS 花括号 / JS 语法 / 外部依赖） | 校验失败返回 `{ok:false, passed, total, failed:[...]}`，由模型继续修正 |

工具结果统一以 `role: "tool"` 的 JSON 字符串回喂模型；未知工具、坏参数、非法路径都是**工具错误结果**，不抛异常打断循环。

## 多轮上下文怎么拼

每轮的 `messages` 按固定顺序重建：

1. **system**：角色与规则 + 当前工作区三个文件的完整内容（空工作区则提示从零创建）。
2. **历史**：`project.history` 中最近 `12` 条文字消息（user / assistant 成对，只存需求与最终总结，不存工具调用轨迹）。
3. **当前 user**：本轮需求。
4. **本轮循环内**：assistant 的 `tool_calls` 消息与 `role: "tool"` 结果，直到模型给出最终文字回复。

一轮成功后，把「本轮 user + 最终 assistant 总结」追加到 `project.history`（本地最多保留 60 条）；失败 / 取消的轮次不写入历史。旧项目没有 `history` 字段时，首次运行从已有 `messages` 回填。

## 护栏与停止条件

- **工具循环上限**：`MAX_ROUNDS = 8`；到上限仍没有最终文字回复 → 报错，不创建版本。
- **单次请求超时**：`chatCompletion` 默认 180s（`REQUEST_TIMEOUT_MS`），超时明确报 `Model request timed out after ...`。
- **手动取消**：运行中的 trace 右上角有「取消」按钮，触发 `AbortController`；取消不创建版本。
- **产物底线**：结束时工作区必须包含 `index.html`；随后 `app.js` 再跑一次 `validateFiles` 作为最终门禁，失败项作为告警附在回复里。
- **无假生成**：模型报错 / 超时 / 取消 / 超轮次都只展示错误，不落版本、不回退到模板或本地生成器。

## UI 轨迹

Agent 事件 (`model-start / model-end / tool-start / tool-end`) 直接投影为对话里的 trace 步骤：每轮模型调用一行（等待时每秒刷新耗时）、每次工具调用一行（写入路径 / 行数 / KB、校验通过项 / 失败项、错误原因）。实际步骤在跑完后随消息一起存入 `meta.steps`，可折叠回看。

## 做了哪些

- 真正的**多轮工具调用循环**：模型决定写哪些文件、何时校验、失败后改哪里，直到自己停止调用工具。
- **工作区状态**：三个白名单文件为唯一产物状态；工具只能读写它们。
- **对话历史**：按项目持久化在 `localStorage`，带窗口裁剪（最近 12 条进上下文、最多存 60 条）。
- **校验回喂**：`validate_app` 的失败结果作为工具消息回给模型，由模型在循环内修复；最终版本仍由本地 `validateFiles` 复检。
- **运行护栏**：最大轮数、请求超时、取消按钮、必须产出 `index.html`、错误不产版本。
- **可观测**：每轮模型调用与每次工具调用都有实时步骤和耗时；完整步骤随版本消息持久化。
- **可测试**：`runAgent` 的 `chat` 可注入，单测用假模型序列覆盖成功 / 校验失败修复 / 超轮次 / 缺 index；E2E 用本地 mock 端点验证完整工具循环。

## 没做哪些

- **流式输出**：仍是非流式请求，第一轮模型返回前只能看到耗时计数，没有 token 增量；流式工具调用参数拼接需要额外状态机。
- **工具调用轨迹进历史**：跨轮只保留文字需求与总结，不回放上一轮的 `tool_calls` / 工具结果；模型依赖 system 里的当前文件重建认知。
- **上下文预算与压缩**：没有 token 计数、自动裁剪文件内容或摘要压缩；文件过大时只能靠模型窗口兜底。
- **增量编辑**：每次 `write_file` 都要求整文件重写，没有 diff/patch 工具。
- **并行工具执行**：同一轮多个 `tool_calls` 串行执行，没有并发与依赖调度。
- **网络重试**：单次请求失败（超时 / 5xx / 限流）直接失败，不自动重试或退避。
- **非 tool-calling 模型降级**：不支持 `tools` 的模型会直接错或返回非预期文本，没有旧 JSON 协议的兼容分支。
- **BYOK 本地运行态隔离**：BYOK 模式产物在本地以同源 `srcdoc` 预览；默认服务端模式的每应用独立容器执行沙箱见 [root-interview-submission.md](../root-interview-submission.md) §2.5。
- **持久化与协作**：工作区只存 `localStorage`（约 5MB），没有 IndexedDB、云端同步、多人会话或跨会话长期记忆。
- **计划 / 子 Agent / 检索**：没有独立 plan 工具、子任务拆分、长期记忆或 RAG。
- **提示注入防护**：system 里直接塞入已有文件内容，未做不可信内容的清洗或隔离。

## 验收方式

```bash
cd atoms-lab
npm test
```

单测覆盖：`buildInitialMessages` 历史裁剪与工作区注入、`executeTool` 白名单与错误返回、`runAgent` 正常工具循环、校验失败→修复→通过、超轮次与缺 `index.html`、`chatCompletion` 请求体与错误透传。

E2E（本地 mock 模型按 `tool_calls` 协议驱动完整循环）：

```bash
python3 -m http.server 8787 --directory ..
ATOMS_E2E_URL=http://127.0.0.1:8787/atoms-lab/ node tests/cdp.mjs
```
