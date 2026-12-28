# 开发与接口参考

返回[项目介绍](../README.md)。本文面向需要接入 agent 工具、调用页面 RPC 或维护插件的开发者。

此文档对应仓库当前 main 源码；尚未单独发版的变化见 [CHANGELOG](../CHANGELOG.md)。插件依赖 DSH 注入的服务，不能将 `index.js` 或 `client.js` 单独启动为应用。

## 0.9.2 复核接口

`requestAudit` 传入 taskId 和 expectedAt。待验收任务可在 failed、changes、pass、invalid 或尚无复核时发起检查。每次分配新的 reviewId，pending 与 sent 期间禁止重复提交。原执行编号不变。

`audit.verdict` 保存复核员报告的结论，`audit.status` 表示实际状态。发现冲突时，pass 会转为 invalid 并记录时间线事件。verification 包含 equations、tests、skipped 和 issues，最多显示八条异常。最终验收再次检查独立复核证据。历史快照可能不含这些字段。

## 0.8 页面接口

`state` 增加 `hostVersion`。调用 `saveMemory` 更新结构化字段时同时传入 `sections` 和读取时的 `previousSections`，字段为 goals、constraints、decisions、risks，每项最多 2000 字符。

`projectAction` 接收 `projectId`、`action` 和当前看板 `revision`。list 返回 copies 文件名数组，backup 返回 name。restore 传 name，usage 传 taskId、tokens 和 cents（非负整数）。restore、usage、archive、unarchive 返回 board 和 selected。

## 架构

```mermaid
flowchart LR
    A[agent 会话] -- 工具调用 --> H[Host：index.js]
    P[协作台页面] -- "POST /api/dsh-team-board" --> H
    H -- "followup / steer（派发、传话、拍板结果）" --> A
    H -- 读 / 写 --> F[(board.json)]
```

- **Host 半边**（`index.js`）：唯一的数据规则实现方。持久化、三个工具、RPC 路由，以及把人的动作投递进 live 会话的「最后一公里」。
- **Client 半边**（`client.js`）：往 `sidebar.panellist` 注册图标、往 `main` 注册页面，用宿主主题变量画 UI。
- 页面和工具走的是**同一批 Host 函数**，所以页面提交的拍板、agent 写的任务不会各算各的。
- 投递走 DSH 的 `agents` 服务：`agents.get(sessionId)` 拿到 live agent，再用 `agent.followup(message)` 把消息放进它的收件箱（运行中的 agent 可选 `steer`）。投递成功只代表消息被收件箱接收，不代表 agent 已经处理。

## agent 工具参考

三个工具都返回纯 JSON，可以直接被下一步的模型读。

### `collab_board_read`

读整块板；给 `projectId` 就只读一个项目。

```json
{}
```

```json
{ "projectId": "P-1", "includeDone": true, "full": false }
```

返回 `{ projects, decisions, tasks, counts }`（单项目时返回 `{ project, decisions, tasks, counts }`）。`counts` 给出返回范围内的任务总数、各状态数量、阻塞数与未答决策数。

默认只返回未完成（非 `done`）任务，并省略 `dispatches` / `messages` / `createdAt`；`includeDone: true` 把已完成任务带回来，`full: true` 再恢复完整任务记录（含派发与传话历史）。每个任务带 `blocked`：当有未答复的待拍板卡关联到该任务时为 `true`。已拍板的卡带 `status: "answered"` 和 `answer`。

### `collab_task_upsert`

建任务或更新任务。**不给 `taskId` 就是新建**（自动分配 `T-080` 这样的 id）。

```json
{
  "title": "工作台分析区显示细菌计数图",
  "checks": ["图能渲染", "空数据显示占位"],
  "progressTotal": 2,
  "commander": "claude",
  "executor": "deepseek"
}
```

下面的任务 ID 请替换为创建接口实际返回的值。

```json
{
  "taskId": "<创建接口返回的任务 ID>",
  "runId": "<派发消息中的编号或创建时返回的 task.run.id>",
  "status": "doing",
  "doneChecks": ["图能渲染"],
  "progressPassed": 1,
  "note": "等前端联调"
}
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `taskId` | string | 已有任务 id；省略则新建 |
| `projectId` | string | 新建时省略用第一个项目；更新时必须与已有任务所属项目一致 |
| `title` | string | 标题（新建时必填；提供时不能是空白） |
| `status` | `todo` / `doing` / `review` / `done` | 工具提交 done 自动转为 review，等待人工验收 |
| `dependsOn` | string | 创建时传同项目的前置 ID，用逗号分隔。保存时去重，后续由页面编辑 |
| `files` | string | 创建时逐行指定项目相对路径。已有任务由页面编辑 |
| `commander` / `executor` / `reviewer` | string | 三个角色 |
| `progressPassed` / `progressTotal` | integer | 非负安全整数，手动进度须满足通过数 ≤ 总数；有验收清单时以清单计算结果为准 |
| `checks` | string[] | 验收项全量替换；**同名的完成态会保留** |
| `runId` | string | 更新时须匹配当前执行编号和会话。独立复核使用 reviewId |
| `doneChecks` | string[] | 按唯一名称勾选，重名或不存在会拒绝 |
| `doneCheckIds` | string[] | 按验收项 ID 勾选，可区分同名项 |
| `note` | string | 卡上的备注 |

### `collab_decision_ask`

发一张待拍板卡。**一个问题一张卡**，标题短一点。关联任务的问题必须携带执行编号 `runId`，包括自动匹配的任务。请同时携带 `taskId`，决策卡会记录任务关联，并从任务确定项目；同时提供 `projectId` 时两者必须一致。

```json
{ "taskId": "T-078", "runId": "<当前执行编号>", "projectId": "P-1", "title": "什么时候数", "detail": "**AI 分析完成后自动数**，跟在分析任务里，不加按钮" }
```

`taskId` 和 `projectId` 都省略时，如果提问会话仅有一条仍在进行的派发任务，会自动关联该任务；单项目、无派发上下文时仍默认用唯一项目。会话对应多条进行中任务，或多项目下无法确定归属时，会要求显式提供 `taskId` 或 `projectId`，不会悄悄归入第一个项目。派发提示中已给出准确参数。

`detail` 支持 `**加粗**`。工具会记下调用它的会话；人提交拍板后，Host 把答案作为一条 user 消息**自动投回那个会话**（`decision.sourceSessionId` / `decision.delivery` 可在板上看到）。Team 队友会直接唤醒；普通 subagent 结束回合后会被回收，所以它提的问题会转投到顶层父会话。agent 仍然可以用 `collab_board_read` 回读，但不需要靠轮询才能知道答案。

## 页面 RPC

页面的每个动作都对应 Host 上一个方法，和 agent 工具共享同一批底层函数。RPC 走浏览器已认证的 `POST /api/dsh-team-board`，统一返回 `{ ok: true, value }` 或 `{ ok: false, error }` 信封。

| 方法 | 载荷 | 返回 | 谁用 |
| --- | --- | --- | --- |
| `state` | `{}` | `{ board }`（不含内部 `deliveryRequests`） | 页面轮询 |
| `listSessions` | `{}` | `{ sessions: [{ id, title, cwd, status, kind, createdAt, events }] }` | 页面：派发 / 传话的会话下拉 |
| `answerDecision` | `{ id, answer }` | `{ board, delivery? }` | 页面（**只有人**）；有提问会话时自动投递答案 |
| `deliverDecision` | `{ id, force? }` | `{ board, delivery }` | 页面：未送达时重发；已送达的默认拒绝，`force: true` 才重复发送 |
| `setTaskStatus` | `{ id, status }` | `{ board }` | 页面 |
| `toggleCheck` | `{ taskId, checkId, ok }` | `{ board }` | 页面按验收项 ID 设置勾选状态，并重算 `progress` |
| `createProject` | `{ name, goal? }` | `{ board, project }` | 页面 / 新建项目 |
| `upsertTask` | 同 `collab_task_upsert`，另支持 `expected?` | `{ board, task }` | 页面新建和编辑任务 |
| `createAndDispatch` | `{ projectId, title, sessionId, requestId }` | `{ board, task, delivery, warning? }` | 顶部一句话创建并派发；标题最多 200 字符，固定 queue 模式 |
| `dispatchTask` | `{ taskId, sessionId, requestId, note?, mode? }` | `{ board, task, delivery }` | 页面 `GO`：把任务 prompt 投进会话，任务转 `doing`，`awaitingAck: true` 表示尚未收到回报，工具更新会清除此标记并记录 `agentAt` |
| `sendMessage` | `{ sessionId, text, requestId, taskId?, mode? }` | `{ board, task?, delivery }` | 页面「传话」：把人的一句话投进会话 |

0.7 的页面 `upsertTask` 支持 `dependsOn`、`files` 和 `reworkLimit`。例如 `{"dependsOn":"T-081, T-082","files":"src/App.tsx","reviewTarget":"reviewer","reworkLimit":"2"}`。返工上限使用字符串，空字符串关闭，允许值为 `"1"` 或 `"2"`。自动返工沿用原执行会话并轮换 runId。每次发送尝试写入 reworkCount，暂停原因记录在 reworkPause。待决策、依赖或冲突解除后仍需人工接手。

页面更新已有任务时不允许通过 `upsertTask` 改状态。用 `setTaskStatus` 依次从 todo 到 doing、review、done，建议传 expectedAt 防止误操作。完成后只有重新打开到 todo 才允许修改。自动派发、手动 GO 和快捷派发共享执行编号机制。执行者更新使用当前会话和 runId 双重匹配。任务的 history 内保存事件及 approved 事件的 snapshot，精简读取不包含时间线。此机制防止误操作，不提供多用户访问隔离。

页面可用 `saveMemory({projectId, memory, expected})` 保存共享记忆，expected 为原文（空值用空字符串）。页面调用 `upsertTask` 可设置 `autoTarget` 和 `reviewTarget` 会话 ID，空字符串表示关闭。前者在前置任务从 review 转为 done 时一次性消费，复用 pending 与回执持久化机制。

任务进入 review 时若配置了复核会话，会收到带唯一 reviewId 的请求。也可通过页面 `requestAudit({taskId, expectedAt})` 补发尚未请求或投递失败的复核。指定会话调用 `collab_task_upsert({taskId, reviewId, verdict, evidence})`，verdict 取 pass 或 changes。服务端核验会话和请求 ID，结果保存在 task.audit。人修改复核目标、结果或验收清单后需要重新复核。

旧版 `toggleCheck` 仍可传 `{ taskId, index, ok? }`。省略 `ok` 时按索引翻转，建议调用方改用 `checkId` 和明确的布尔值，避免清单重排时更新错项。

页面编辑任务时只提交改动字段，并用 `expected` 携带这些字段打开编辑器时的值。Host 确认字段值依然匹配才保存。清单的 `expected.checks` 比较验收项的 `id`、`label` 和顺序，忽略勾选状态。更新清单时，可用 `{ id, label }` 保留指定条目，用 `{ id: null, label }` 新建条目。Agent 工具的字符串数组仍按标签保留既有验收进度。

`createAndDispatch` / `dispatchTask` / `sendMessage` 必须携带非空的 `requestId`（建议 UUID，最长 200 字符）。同一次操作重试必须沿用它；明确发起另一条消息时才换新 ID。相同 ID、相同参数的已成功请求返回原投递结果，不重复发送；相同 ID 改参数会报错。页面会自动管理 ID，并在响应丢失或出现投递警告时保留到当前 tab 的 `sessionStorage`，刷新页面后也能沿用。升级这项 RPC 契约后，请重启 DSH 并刷新页面，让 Host / Client 同时更新。

`createAndDispatch` 将新任务、`deliveryRequests[].taskId` 和 pending 投递意图一起保存；失败或成功重试都复用同一张任务卡，pending 状态仍拒绝自动重发。它与其他投递操作使用相同的日志保留期限和数量上限，超出保留窗口后不再提供同请求去重。页面从各项目已保存的成功派发记录中选取最近的收件会话作为默认值，刷新后仍可恢复；目标失效时清空选择并保留草稿，要求人重新选择。普通 GO 优先使用该任务之前的收件会话，没有派发历史时沿用项目默认值。

页面 RPC 返回的 `board` 都经过投影，不包含 Host 内部的 `deliveryRequests`；该日志只在磁盘上维护。

发送前先持久化 `deliveryRequests` 意图记录，发送后再保存回执。拍板的答案和 pending 意图在同一次写入中落盘，所以拍板回投是「答案 + 意图一次、回执一次」；派发和传话则先单独保存意图。如果回执保存失败，返回成功结果及 `warning`，页面提示先核对目标会话；磁盘上的 `pending` 记录阻止同一请求再次发送，重启后仍有效。`pending` 表示投递结果不确定，可能是发送前进程退出，也可能是已发送但回执未保存；不会自动重发。核对会话后，可用新 ID 明确发起一次新发送；拍板可在核对后显式用 `force: true` 重发。此机制不保证宿主收件箱与看板之间的事务性「恰好一次」投递。

`mode` 默认 `queue`（agent 下一轮处理）；传 `steer` 时，若 agent 正在运行，会在最近的步骤边界插入。`delivery` 形如 `{ status: "sent" | "failed", sessionId, sessionTitle, mode, at, error? }`。

## 数据

一块板就是一个 JSON 文件，默认在 `~/.dsh/team-board/board.json`（`$DSH_HOME` 存在时优先用它；Windows 上是 `%USERPROFILE%\.dsh\team-board\board.json`）：

```jsonc
{
  "version": 1,
  "revision": 12,
  "updatedAt": "2026-11-04T08:08:10.518Z",
  "projects": [{ "id": "P-1", "name": "示例项目", "goal": "…", "currentTask": "T-078" }],
  "decisions": [{
    "id": "D-1", "projectId": "P-1", "title": "先做哪一部分", "status": "answered", "answer": "先完成主流程",
    "sourceSessionId": "session-…", "sourceSessionTitle": "执行会话",
    "delivery": { "status": "sent", "sessionId": "session-…", "sessionTitle": "执行会话", "mode": "queue", "at": "2026-11-04T08:20:00.000Z" }
  }],
  "tasks": [{
    "id": "T-078", "projectId": "P-1", "title": "示例任务：…", "status": "doing",
    "commander": "claude", "executor": "deepseek", "reviewer": "human",
    "progress": { "passed": 0, "total": 3 },
    "checks": [{ "id": "43ac89c9-843a-43ba-bc11-594fb55d1ed2", "label": "需求已复述并确认", "ok": false }],
    "dispatches": [{ "status": "sent", "sessionId": "session-…", "sessionTitle": "执行会话", "mode": "queue", "at": "…", "note": "先跑测试" }],
    "messages": [{ "text": "先别动前端", "at": "…", "sessionId": "session-…", "sessionTitle": "执行会话" }]
  }]
}
```

`dispatches` 只保留最近 10 条，`messages` 也只保留最近 10 条，避免单卡无限增长。`deliveryRequests` 另有保留策略（见下文）。旧版 `board.json` 没有这些字段也能直接读，页面按「无派发 / 无投递」渲染。

写入走 `临时文件 + rename`，并且所有变更串行化。修改使用独立副本，保存成功后才更新缓存；失败时缓存与已保存数据保持一致。Windows 上如果目标文件被杀毒 / 索引器短暂占用，会先重试，仍失败就报错并保留原文件。JSON 无法解析时会复制备份成 `board.json.corrupt-<时间戳>.json` 再重建，备份失败则保留原文件。JSON 可以解析但结构异常，或数据版本不受支持时，会保留原文件并拒绝保存，页面显示出错路径和恢复提示。

旧文件的验收项没有 `id` 时，读取会补齐稳定 ID，下次保存时写入磁盘。

`revision` 每次成功保存后递增，并随文件持久化；旧文件没有该字段时从 0 开始。页面对轮询和各项操作的返回值统一比较版本，忽略迟到的旧快照，避免新状态被旧响应覆盖。它用于一个 Host 内的响应排序，不提供多进程同时写同一文件的协调；手动恢复更旧的数据后需刷新页面。

`deliveryRequests` 是投递防重复日志，旧文件没有该字段也可正常读取。它独立于每张卡最近 10 条的显示记录，保留请求 ID、参数摘要及投递状态。加载和保存时会裁剪：`pending` 永久保留；终态（`sent` / `failed`）记录只保留最近 7 天内的最近 200 条，超出窗口的旧请求再重试会被当作新请求。该日志只在磁盘上，页面 RPC 的 `board` 响应不包含它。

## 目录结构

```
.
├── index.js                 # Host：存储 + 三个工具 + 11 个 RPC 方法 + 会话投递
├── client.js                # Client：侧边栏图标 + 协作台页面（GO 派发 / 传话 / 投递状态）
├── package.json             # bundle 清单（dsh.bundle / dsh.client）
├── cordis.patch.yml         # 把插件插入 profile 的 patch
├── locale/{zh,en}.json      # 插件页显示的名称与描述
├── icon.svg                 # 插件图标
├── test/verify-host.mjs     # Host 行为回归（94 项）
├── test/check-client.mjs    # Client 静态契约检查
├── test/verify-reliability.mjs # 存储与投递异常回归
├── test/verify-client-retry.mjs # Client 重试、页面重载与响应乱序回归
├── test/verify-board-rules.mjs # 多项目、任务校验与版本持久化回归
├── .github/workflows/ci.yml # CI：push / PR 在 Linux / macOS / Windows 跑全部检查
├── CHANGELOG.md
├── LICENSE                  # MIT
└── README.md
```

