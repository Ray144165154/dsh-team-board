# DSH 0.3.0-rc.1 适配验证 · 2026-12-14

本次检查针对正在运行的 DeepSeek Harness Desktop **0.3.0-rc.1**（macOS），验证本插件在宿主升级后的加载和工具调用。

## 自动化检查

`npm test` 的五组脚本全部通过：

- `verify-host.mjs`：100 项通过。
- `check-client.mjs`：14 项通过。
- `verify-reliability.mjs`：73 项通过。
- `verify-client-retry.mjs`：通过。
- `verify-board-rules.mjs`：82 项通过。

DSH 0.3 会把工具返回值快照为无损 JSON；对象中只要有一个值为 `undefined` 的属性，就会拒绝整个结果。`verify-host.mjs` 和 `verify-board-rules.mjs` 新增了相同的严格检查，覆盖 `collab_board_read` 的精简/完整读取、`collab_task_upsert` 的创建/更新/复核和 `collab_decision_ask` 的返回值。修复前复现了以下失败：

```
tool "collab_board_read" returned invalid output: value is not lossless JSON
value.task.history.0.runId is undefined
value.tasks.0.dependsOn is undefined
value.board.tasks.0.history.2.snapshot.audit is undefined
```

修复后，精简读取只输出实际存在的可选字段；新写入的事件记录不再用 `undefined` 占位，验收快照也省略不存在的可选内容。

## DSH Desktop 实机检查

- `plugin_manager list_plugins` / `list_bundles` 显示 bundle 为启用、安装状态，`include:dsh-team-board` 行为 `active`。清单已声明 `engines.dsh: "^0.3.0-rc.1"`。
- `cordis_inspect` 的 Client Slots 显示 `main` 中有活动的 `dsh-team-board` 面板，`sidebar.panellist` 中有活动的同名入口（order 20）。
- 通过辅助功能树打开侧边栏「协作台」，页面显示项目选择、项目目标、待拍板卡、任务搜索与状态筛选、任务列表和「交代一件事」入口。
- 修复前调用 `collab_board_read` 返回 `tool "collab_board_read" returned invalid output: value is not lossless JSON`。修复代码后通过 `plugin_manager set_plugin` 临时停用再启用该行（两次返回 `application: "applied"`），随后实际调用 `collab_board_read` 成功，返回 3 个项目、4 个未完成任务和 `counts`（总任务 5、todo 2、doing 2、done 1）。
- 实机读取只使用只读工具，没有改动现有任务、项目或决策；Windows / Linux 真机以及完整的多会话派发/复核流程未在 0.3.0-rc.1 上重跑。
