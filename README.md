# 协作台 · Collab Board

[![CI](https://github.com/Ray144165154/dsh-team-board/actions/workflows/ci.yml/badge.svg)](https://github.com/Ray144165154/dsh-team-board/actions/workflows/ci.yml)

**在 DeepSeek Harness 里，用一块看板管理多个 AI 会话的任务、进度和待决策事项。**

当你同时让几个 agent 做事时，任务往往散在不同对话里：谁在做、做到哪一步、哪个问题等你决定，都要翻聊天记录才能找到。协作台把这些信息集中起来，让你在 DSH 侧边栏就能派发任务、查看验收进度，并把决定发回对应会话。

它适合「一个人 + 几个 AI agent」的本地协作。安装后，DSH 侧边栏会新增一个 **协作台** 入口。

[安装使用](#安装使用) · [工具与接口](docs/reference.md) · [真机验证](docs/verification-2026-11-11.md) · [更新日志](CHANGELOG.md)

## 0.6 升级说明

更新后重启 DSH 并刷新页面。旧看板保留，历史事件从本版开始记录，不补造旧记录。升级前已派发的任务没有执行编号，请先确认原会话已停止，再重新派发。退回待办只撤销看板写入资格，不会终止会话中的实际工作。

每次成功派发生成一个新的执行编号。更新任务或提问时，执行会话须使用派发消息中的 `runId`。退回后旧编号失效。已接单的任务可以退回待办，重新派发会替换执行资格。

验收至少需要一项通过的检查和非空验证备注，所有检查都要通过。备注由人或 Agent 提供，仍需核对证据。点击「活动时间线」可查看派发、接单、进度、决策、复核和验收快照。已完成卡片锁定，点击「DONE · 重新打开」会保留快照、清除勾选并退回待办。时间线和历史备注保存在本地看板文件中。

## 你可以用它做什么

| 你想做的事 | 协作台怎么帮忙 |
| --- | --- |
| 把任务交给某个 agent | 在顶部写一句话，点 **创建并派发**；同一项目会沿用上次成功派发的会话 |
| 看清任务进度 | 卡片显示 待办、已投递、执行中、待验收和完成状态、验收清单和通过数；人可以勾选，agent 也能通过工具更新 |
| 任务多了怎么找 | 按状态筛选、搜索标题 / ID / 验收项；等待拍板而阻塞的任务会标出来，并排在最前 |
| 修正任务信息 | 点击「编辑任务」修改标题、分工、备注和验收清单 |
| 处理 agent 的疑问 | agent 发出一张「待拍板」卡，你在页面回答，答案自动发回提问会话并留档 |
| 临时补充一句要求 | 用「传话」向指定会话发送消息，例如“先完成后端，前端暂缓” |
| 同时管理几件事 | 新建、切换项目，按项目查看目标、任务和决策；任务相关问题可以关联任务 ID |
| 让新会话接手 | agent 先读取看板，了解任务分工、验收项和已记录的决定 |

任务数据包含「指挥、执行、验收」三个角色字段，用来记录分工；它们不会自动创建 agent 或限制工具权限。自动派发和独立复核需要在「编辑任务」中另选会话。

## 一次协作怎么进行

以“给学习网站增加深色模式”为例：

1. **一句话交代。** 在 DSH 打开执行会话，在协作台顶部输入“给学习网站增加深色模式”。首次选择目标会话，点「创建并派发」，同时完成建卡和投递。以后同一项目沿用上次成功派发的会话。
2. **由 agent 维护进度。** 派发指令要求 agent 补充验收项、更新阶段结果和阻塞原因，验证完成后提交待验收；你无需先填写分工和清单。仅需登记待办时，仍可用下方的「新建任务」，之后再点 GO 派发。
3. **等待拍板。** 执行 agent 遇到“默认跟随系统，还是让用户手动切换”的问题，用工具发出决策卡。
4. **给出答案。** 你在协作台填写决定，答案会自动投回提问会话，agent 据此继续。
5. **确认结果。** agent 报告通过的验收项，你查看结果，点击「验收通过」或「退回待办」。未通过的清单项和待拍板问题会阻止验收。

```mermaid
sequenceDiagram
    participant H as 你
    participant B as 协作台
    participant A as 执行 agent
    H->>B: 写一句话，创建并派发
    B->>A: 投递任务说明
    A->>B: 更新验收进度，提出待决策问题
    H->>B: 填写拍板答案
    B->>A: 自动回投答案
    A->>B: 继续执行，更新任务结果
```

**“已投递”表示消息进入了目标会话的收件箱。** 是否处理完成，要看 agent 的回复、任务状态和验收结果。

进度更新依赖 agent 按派发指令调用工具；插件不会从聊天内容自动推断完成情况。目标会话失效后会保留任务描述并要求重新选择，不会换到其他会话。创建并派发失败时可直接重试：同一请求沿用原任务；投递结果不确定时会提示先核对会话。

### 跟进与交接

派发后显示「已投递 · 等待接单」，Agent 通过工具回报后显示 DOING。距派发或最近一次 Agent 回报超过 15 分钟的进行中任务会提示「未更新」。这只是提醒，长任务可能仍在运行。手动编辑不重置计时。退回待办不会停止原会话。

在「编辑任务」填写同项目的一个前置任务 ID（如 T-081），留空解除依赖。前置任务完成后，后续卡片提示可派发。手动点 GO 时会把前置任务标题和备注一起发给所选会话，派发前请检查备注内容。

### 自动派发与独立复核

1. 先创建前置任务 A 和待办 B。在 B 的「编辑任务」中填入 A 的 ID，选择「前置验收通过后自动派发」的目标会话，保存。默认关闭。
2. 在 A 的待验收卡片点「验收通过」。系统会向指定会话派发 B 一次。B 有待拍板问题时会跳过，问题解决后请手动 GO。已验收的前置任务不会补触发派发。
3. 如需交叉检查，在 B 上选择另一个「独立复核会话」。B 进入待验收时，复核会话收到任务结果和检查清单，使用工具回报结论和依据。复核意见来自模型，插件本身不会运行测试。复核通过后仍需你点「验收通过」。
4. 需要修改时退回待办，改好后重新派发。修改待验收结果或验收项会使旧报告失效，可点「请求复核」。投递失败可手动重试，结果未知时请先查目标会话，避免重复执行。

### 与续文交换项目记忆

展开「项目共享记忆」，导出当前项目的 Markdown 记录，在续文中导入并压缩。将续文输出的 Markdown 或纯文本导回面板，核对后保存（最多 12000 字）。也可以直接编辑。导出不包含完整聊天历史。

协作台不会自动调用续文 API。使用续文压缩时，续文会把输入发送给配置的模型服务。保存的共享记忆会附到本项目后续的派发及复核消息中，请先去除密钥和不宜分享的内容。

## 安装使用

需要先安装 **DeepSeek Harness（DSH）Desktop**。本版本在 **DSH 0.3.0-rc.1**（macOS）上验证，清单以 `engines.dsh: "^0.3.0-rc.1"` 声明兼容范围；0.2.2 系列的验证属于旧版本记录，不在本版本的支持范围内。

本次在 **0.3.0-rc.1 Desktop** 上验证了插件行加载、看板页面和工具读取，见[本次验证记录](docs/verification-2026-12-14.md)。旧版本的一句话创建、派发、刷新恢复和进度展示另在 **0.2.2-rc.5 Web** 临时实例中验证通过，见[历史验证记录](docs/verification-2026-12-01.md)。

### 1. 下载项目

```bash
git clone https://github.com/Ray144165154/dsh-team-board.git
cd dsh-team-board
```

插件本身没有额外的运行时依赖，也没有构建步骤；React、会话和工具服务由 DSH 提供。

### 2. 安装到 DSH

在 DSH 中让 agent 执行下面的要求，把路径换成你自己的绝对路径：

> 把 `/绝对路径/dsh-team-board` 作为 bundle 安装到当前 profile。

Windows 路径示例为 `C:\Users\你的用户名\Projects\dsh-team-board`。安装由宿主的 `plugin_manager install_bundle` 完成；协作台的三个工具随后会注册到该 profile。

安装是链接到本地目录的方式，请保留这个目录。更新代码后，**重启 DSH，再刷新页面**，确保 Host 和 Client 同时加载新版。

### 3. 打开协作台

在 DSH 侧边栏点击 **协作台**。首次读取会生成示例项目、任务和问题，供你了解界面；示例不会自行开始执行。可以点击「新建项目」开始自己的工作。

派发前先打开目标会话。如果下拉框里没有它，点击「刷新会话」。列表包含已加载的普通会话和可用的 Agent Teams 队友，不包含临时 subagent。

刷新后如果原会话已不在列表中，派发说明和传话草稿会保留。选好目标会话后再发送。

## 平台支持与验证

| 平台 | 当前证据 | 尚未覆盖 |
| --- | --- | --- |
| macOS | 自动化检查通过；DSH 0.3.0-rc.1 真机验证插件行、看板页面和模型工具读取 | 其他 DSH 版本；完整多会话真机流程 |
| Windows | 三平台 CI 中的 Windows 检查通过；实现未使用 macOS 专属接口 | DSH 真机界面和完整投递流程 |
| Linux | 三平台 CI 中的 Linux 检查通过；实现未使用 macOS 专属接口 | DSH 真机界面和完整投递流程 |

Windows / Linux 在实现上具备跨平台基础，但模拟测试通过不能代替宿主真机验证。macOS 0.3.0-rc.1 的检查过程见[本次验证记录](docs/verification-2026-12-14.md)，旧版的完整流程记录见[0.2.2 真机验证记录](docs/verification-2026-11-11.md)。

## 给 agent 的三个工具

| 工具 | 用途 |
| --- | --- |
| `collab_board_read` | 读取全板或指定项目：项目、任务、决策和计数；默认不含已完成任务与派发/传话历史，需要时传 `includeDone` / `full` |
| `collab_task_upsert` | 新建或更新任务、角色、验收项与备注 |
| `collab_decision_ask` | 提出需要人回答的问题，并记录来源会话 |

你可以对 agent 这样说：

> 先用 collab_board_read 读取看板。在我指定的项目中登记任务，写清验收项；需要我决定时，用 collab_decision_ask 发卡并携带 taskId。每完成一项验收，就用 collab_task_upsert 更新 doneChecks。

多项目协作时，建议始终携带明确的项目或任务 ID。上下文不唯一时，工具会要求补充归属，避免问题落进错误项目。拍板没有对应的 agent 回答工具，按设计由人在页面完成；本插件尚未提供独立的权限隔离模型。

完整参数、JSON 示例、RPC 契约及数据格式见[开发与接口参考](docs/reference.md)。

## 数据保存与异常处理

看板保存在本机的一个 JSON 文件中：

| 环境 | 默认位置 |
| --- | --- |
| macOS / Linux | `~/.dsh/team-board/board.json` |
| Windows | `%USERPROFILE%\.dsh\team-board\board.json` |
| 自定义 DSH_HOME | `DSH_HOME` 对应目录下的 `team-board/board.json` |

这些数据不依附于某一个聊天记录，恢复或分支一个会话不会同时恢复看板。消息投递后会进入 DSH 会话；会话中的内容如何交给模型处理，仍由宿主管理。

当前源码包含以下保护：

- **保存成功才更新缓存。** 写入失败时不把未保存的状态展示成已完成的修改。
- **保护异常文件。** JSON 无法解析时先备份再重建。数据结构异常或版本不受支持时保留原文件，并在页面显示恢复提示。
- **按请求 ID 防重复投递。** 页面会为失败重试沿用请求 ID；已经确认成功的同一请求不会重复发送。
- **不确定时提示核对会话。** 发送与回执保存之间发生中断时，不会盲目自动重发；核对目标会话后再决定是否重新发送。
- **忽略迟到的旧快照。** 页面按已保存的版本号更新，避免旧轮询响应把新状态覆盖回去。

具体的请求 ID、重试和强制重发规则见[接口参考](docs/reference.md#页面-rpc)。这些机制不提供看板文件与宿主收件箱之间的事务性“恰好一次”投递保证。

## 当前边界

- 面向本地单人使用，没有多人权限管理、完整修改审计或撤销。
- 页面支持新建项目、编辑任务、改任务状态和勾验收项。项目和任务的删除与归档尚未实现。
- GO 只能派发到已打开的会话，不会替你新建会话、选择模型或切换工作目录。
- 页面约每 6 秒刷新一次，切回窗口也会刷新；尚未使用实时推送。
- 顶部计数是全局统计，任务和决策内容按所选项目显示。
- 共用同一 DSH_HOME 的 profile 共享看板；不支持多个 Host 进程同时写同一份文件。
- 每条任务的派发和传话历史各保留最近 10 条；投递防重日志只保留 7 天内最近 200 条终态记录（`pending` 永久保留），且不会随页面轮询下发。
- `collab_board_read` 默认隐藏已完成任务和派发/传话历史，避免看板变大后每次读取都占用大量上下文；需要审计时传 `includeDone` / `full`。
- RPC 走 DSH 本机的 `/api/dsh-team-board`，没有额外鉴权：能访问该端口的本地进程就能读写看板、向会话投递消息；请把它当作本机单人工具，不要当作跨用户隔离的存储。

## 开发与检查

Host 位于 `index.js`，负责存储、工具、RPC 和会话投递；Client 位于 `client.js`，负责侧边栏入口和页面。两者共享同一套 Host 数据规则。

```bash
npm test  # 依次运行下面五组脚本

node test/verify-host.mjs
node test/check-client.mjs
node test/verify-reliability.mjs
node test/verify-client-retry.mjs
node test/verify-board-rules.mjs
```

`npm test` 会依次运行这五组检查；它们覆盖 Host 行为、Client 契约、存储和投递故障、页面交互和看板规则。测试使用临时数据或模拟上下文，不需要安装依赖。CI 在 macOS、Windows 和 Linux 上运行同一套脚本。

架构、目录结构和完整接口见[开发文档](docs/reference.md)，历史变更见 [CHANGELOG](CHANGELOG.md)。

<details>
<summary>English overview</summary>

Collab Board is a DeepSeek Harness plugin for one person coordinating several AI agents. It brings tasks, acceptance checks and human decisions into a shared sidebar panel. Dispatch a task to an open session with GO, answer a decision card, or send a message directly to a chosen session.

Three agent tools read the board, update tasks and ask for human decisions. State is stored in a local JSON file. The plugin adds no runtime dependencies or build step and relies on DSH services. Version 0.6.0 targets DSH `^0.3.0-rc.1` and was checked on DSH 0.3.0-rc.1 on macOS; Windows and Linux have automated CI coverage but no complete live-host validation yet.

</details>

## 许可证

[MIT](LICENSE) © 2026 Ray144165154
