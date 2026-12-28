window.__ModuleLoader__.load({
  id: '@local/dsh-team-board',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const LOCALE_NS = 'dsh-team-board'
    const PANEL_ID = 'dsh-team-board'
    const ENDPOINT = 'dsh-team-board'
    const POLL_MS = 6000
    const STATUS_TEXT = { todo: 'TODO', doing: 'DOING', done: 'DONE' }
    const NEXT_STATUS = { todo: 'doing', doing: 'review', review: 'done', done: 'todo' }

    /* ---------------------------------------------------------------- */
    /* Locale                                                           */
    /* ---------------------------------------------------------------- */

    const zh = {
      $locale: 'zh',
      'event.invalid': '复核证据异常',
      'verify.retry': '重新检查',
      'verify.expected': '应为',
      'verify.review': '复核员',
      'verify.result': '执行员',
      'verify.manual': '没有可自动核对的记录，请人工确认。',
      'verify.count': '已核对等式 / 测试记录',
      'verify.skip': '未识别的等式需人工检查',
      'verify.limits': '仅核对所列数据，未运行代码。',
      'verify.alert': '发现证据冲突，请修正后重新检查。',
      'verify.report': '复核证据',
      'verify.change': '复核要求修改，尚不能验收。',
      'home.simple': '简洁模式',
      'home.pro': '专业模式',
      'home.hero': '今天，想让 AI 帮你做什么？',
      'home.hint': '描述想要的结果，选择 AI 对话后开始。对话会收到本项目的共享记忆。',
      'home.placeholder': '例如，帮我把读书笔记整理成一份五分钟的演讲稿',
      'home.start': '开始工作',
      'home.who': '交给哪个 AI？',
      'home.choose': '选择对话',
      'home.none': '先在左侧新建会话，发一条消息，再回到这里刷新。',
      'home.decide': '需要你决定',
      'home.review': '等你检查',
      'home.waiting': '等待接单',
      'home.progress': '工作进度',
      'home.empty': '还没有工作记录，写下第一件想做的事吧。',
      'home.new': '给这项工作起个名字',
      'home.create': '新建工作',
      'home.saved': '已发送，请在下方查看进度。',
      'home.results': '查看成果',
      'home.detail': '管理任务',
      'home.done': '确认完成',
      'home.issues': '请先在专业模式中补齐验收记录或处理待决事项。',
      'home.pick': '当前项目',
      'home.first': '先给这项工作起个名字',
      'home.overview': '工作台',
      'results.done': '已完成',
      'results.open': '待处理',
      'results.decision': '待拍板',
      'results.export': '导出成果报告',
      'results.noAudit': '未记录独立复核',
      'results.todo': '待办',
      'results.doing': '进行中',
      'results.title': '项目成果',
      'results.empty': '暂无成果。任务提交验收后，结果会显示在这里。',
      'results.choose': '选择任务成果',
      'results.missing': '未记录结果正文',
      'results.evidence': '验收清单与复核意见',
      'results.legacy': '已完成 · 无验收快照',
      'v8.goals': '目标',
      'v8.constraints': '约束',
      'v8.decisions': '已定事项',
      'v8.risks': '风险',
      'v8.tools': '项目管理与用量',
      'v8.saveUsage': '保存用量',
      'v8.usage': '手动登记任务累计用量（Token / 人民币分）',
      'v8.archive': '归档并备份',
      'v8.unarchive': '解除归档',
      'v8.backup': '立即备份',
      'v8.list': '查看备份',
      'v8.restore': '恢复为新项目',
      'v8.empty': '暂无备份',
      'v8.columns': '看板视图',
      'v8.rows': '列表视图',
      'v8.version': '界面 0.9.2 与后台版本不匹配，请完全退出并重启 DSH。',
      'v8.cost': '费用（分）',
      'v7.team': 'Agent 管理',
      'v7.graph': '任务依赖图',
      'v7.use': '设为本次收件人',
      'v7.assigned': '执行中',
      'v7.queued': '待派发',
      'v7.reviews': '复核中',
      'v7.offline': '当前未加载',
      'v7.rework': '自动返工上限',
      'v7.files': '计划修改的文件',
      'v7.conflicts': '文件冲突',
      'v7.limit': '已达返工上限',
      'v7.decision': '等待决策',
      'v7.dependency': '前置任务未完成',
      'v7.conflict': '文件被占用',
      'v7.links': '前置任务，可多选',
      'v7.pathHint': '每行一个项目相对路径，例如 src/App.tsx。仅比对本项目已声明的文件。',
      'v7.waiting': '未完成',
      'v7.selected': '已选',
      'v7.action': '调整分工或等对方完成后点 GO',
      'event.rework': '自动返工',
      'event.paused': '暂停返工',
      'event.conflict': '文件冲突，自动派发已取消',

      'event.history': '活动时间线',
      'event.run': '执行编号',
      'event.reopen': '重新打开',
      'event.missing': '请在编辑任务中填写验证备注，并添加至少一个验收项。',
      'event.snapshot': '验收快照',
      'event.created': '创建任务',
      'event.sent': '派发任务',
      'event.failed': '投递失败',
      'event.ack': '确认接单',
      'event.progress': '更新进度',
      'event.edited': '编辑任务',
      'event.doing': '开始执行',
      'event.review': '提交验收',
      'event.approved': '验收通过',
      'event.reopened': '重新打开',
      'event.todo': '退回待办',
      'event.checked': '验收项通过',
      'event.unchecked': '取消勾选',
      'event.audit': '发起复核',
      'event.pass': '复核通过',
      'event.changes': '要求修改',
      'event.question': '提出问题',
      'event.answered': '完成决策',
      'event.message': '传话',

      'flow.autoTarget': '前置验收通过后自动派发（一次）',
      'flow.reviewTarget': '独立复核会话',
      'flow.off': '关闭',
      'flow.request': '请求复核',
      'flow.pending': '投递结果未知，请先核对会话',
      'flow.sent': '已发送',
      'flow.failed': '投递失败',
      'flow.pass': '复核通过',
      'flow.changes': '需要修改',
      'flow.memory': '项目共享记忆',
      'flow.hint': '保存后随任务和复核请求发送。可导入续文摘要，最多 12000 字。',
      'flow.export': '导出项目记录给续文',
      'flow.save': '保存记忆',
      'flow.reload': '重新载入',
      'flow.saved': '已保存',
      'flow.large': '文件过大，请先压缩',

      'nav.label': '协作台',
      'page.title': '协作台',
      'summary.projects': '项目',
      'summary.active': '进行中',
      'summary.decisions': '待拍板',
      'section.goal': '目标',
      'section.currentTask': '当前任务',
      'section.decisions': '待拍板',
      'section.tasks': '任务',
      'decision.pending': '待定',
      'decision.answered': '已定',
      'decision.placeholder': '你的拍板...',
      'decision.submit': '提交拍板',
      'decision.submitting': '提交中…',
      'decision.answer': '拍板结果',
      'decision.empty': '暂时没有待拍板事项。agent 需要你决策时会发到这里。',
      'task.empty': '还没有任务。在上方写一句话即可创建并派发。',
      'quick.title': '交代一件事',
      'quick.placeholder': '一句话描述要做的事，例如：检查登录失败的原因并修复',
      'quick.submit': '创建并派发',
      'quick.hint': '记住本项目上次派发的会话；进度和验收项由 agent 更新。',
      'quick.error': '创建或派发失败（如已建卡会保留，重试沿用原任务）：',
      'task.emptyChecks': '暂无验收项',
      'task.toggle': '切换状态',
      'task.edit': '编辑任务',
      'task.note': '备注',
      'task.depends': '前置任务 ID',
      'task.sent': '已投递 · 等待接单',
      'task.review': '待验收',
      'task.approve': '验收通过',
      'task.back': '退回待办',
      'task.stale': '未更新',
      'task.waiting': '等待前置任务',
      'task.min': '分钟',
      'task.report': '最近回报',
      'task.ready': '前置已完成 · 可派发',

      'task.checks': '验收清单',
      'task.progress': '进度',
      'task.addCheck': '添加验收项',
      'task.removeCheck': '移除',
      'roles.commander': '指挥',
      'roles.executor': '执行',
      'roles.reviewer': '验收',
      'action.refresh': '刷新',
      'action.refreshing': '刷新中…',
      'state.loading': '正在读取协作台…',
      'state.updated': '更新于',
      'error.load': '读取失败：',
      'error.submit': '提交失败：',
      'error.status': '状态更新失败：',
      'error.project': '新建项目失败：',
      'error.task': '新建任务失败：',
      'error.edit': '保存任务失败：',
      'error.check': '验收更新失败：',
      'project.switch': '项目',
      'project.create': '新建项目',
      'project.createPlaceholder': '项目名称',
      'task.create': '新建任务',
      'task.createPlaceholder': '任务标题',
      'action.create': '创建',
      'action.cancel': '取消',
      'action.save': '保存',
      'action.saving': '保存中…',
      'action.submitting': '创建中…',
      'empty.board': '协作台还没有内容。',
      'task.go': 'GO',
      'task.goTitle': '把这条任务派发到某个会话',
      'dispatch.title': '派发',
      'dispatch.loading': '正在读取会话…',
      'dispatch.empty': '没有可派发的会话。先在侧边栏打开目标会话，再回来派发。',
      'dispatch.choose': '选择会话',
      'dispatch.target': '目标会话',
      'dispatch.note': '补充说明（可选）',
      'dispatch.submit': '派发',
      'dispatch.submitting': '派发中…',
      'dispatch.recorded': '已派发',
      'delivery.sent': '已传达',
      'delivery.failed': '未传达：',
      'delivery.missing': '还没有投递',
      'delivery.retry': '重发',
      'delivery.sending': '重发中…',
      'delivery.note': '拍板结果会自动发回提问的会话；agent 会在下一轮读到它。',
      'compose.title': '传话',
      'compose.description': '把一句话直接发进已打开的 agent 会话；对方会在下一轮读到。',
      'compose.choose': '选择会话',
      'compose.target': '会话',
      'compose.placeholder': '把一句话发进这个会话…',
      'compose.send': '发送',
      'compose.sending': '发送中…',
      'compose.sent': '已投递',
      'compose.empty': '没有已打开的会话。打开一个会话后就能传话。',
      'compose.reload': '刷新会话',
      'session.untitled': '未命名会话',
      'session.running': '运行中',
      'session.idle': '空闲',
      'session.teammate': '队友',
      'session.unavailable': '当前 DSH profile 没有提供会话服务，派发 / 传话不可用。',
      'session.targetLost': '原会话已不在列表中，请重新选择目标会话。',
      'error.dispatch': '派发失败：',
      'error.sessions': '读取会话失败：',
      'error.compose': '传话失败：',
      'error.delivery': '重发失败：',
      'summary.blocked': '阻塞',
      'task.blocked': '等待拍板',
      'task.blockedTitle': '这条任务有一张未回复的待拍板卡',
      'filter.search': '搜索任务',
      'filter.placeholder': '搜索标题、ID 或验收项',
      'filter.status': '状态筛选',
      'filter.all': '全部状态',
      'filter.todo': 'TODO',
      'filter.doing': 'DOING',
      'filter.done': 'DONE',
      'filter.blocked': '阻塞',
      'filter.clear': '清除筛选',
      'task.filterEmpty': '没有符合当前筛选的任务。',
    }

    const en = {
      $locale: 'en',
      'event.invalid': 'Review evidence conflict',
      'verify.retry': 'Recheck',
      'verify.expected': 'Expected',
      'verify.review': 'Reviewer',
      'verify.result': 'Worker',
      'verify.manual': 'No automatic checks available. Check manually.',
      'verify.count': 'Equations / test records checked',
      'verify.skip': 'Some expressions need manual review',
      'verify.limits': 'Only supplied data checked. No code executed.',
      'verify.alert': 'Resolve conflicts before approval.',
      'verify.report': 'Review evidence',
      'verify.change': 'Changes requested before approval.',
      'home.simple': 'Simple',
      'home.pro': 'Pro',
      'home.hero': 'What would you like AI to do today?',
      'home.hint': 'Describe the result and choose a chat. It will receive this project’s shared memory.',
      'home.placeholder': 'For example, turn my reading notes into a five-minute talk',
      'home.start': 'Start work',
      'home.who': 'AI chat',
      'home.choose': 'Choose a chat',
      'home.none': 'Start a chat in the sidebar, send a message, then refresh here.',
      'home.decide': 'Your decisions',
      'home.review': 'Ready to check',
      'home.waiting': 'Awaiting pickup',
      'home.progress': 'Progress',
      'home.empty': 'Describe your first task above to get started.',
      'home.new': 'Name this project',
      'home.create': 'New project',
      'home.saved': 'Sent. Follow progress below.',
      'home.results': 'View results',
      'home.detail': 'Manage tasks',
      'home.done': 'Confirm completion',
      'home.issues': 'Finish the review or resolve open issues in Pro mode.',
      'home.pick': 'Current project',
      'home.first': 'Name your first project',
      'home.overview': 'Workspace',
      'results.done': 'Completed',
      'results.open': 'Open items',
      'results.decision': 'Open decisions',
      'results.export': 'Export results',
      'results.noAudit': 'No independent review recorded',
      'results.todo': 'To do',
      'results.doing': 'In progress',
      'results.title': 'Project results',
      'results.empty': 'Results appear here when a task is submitted for review.',
      'results.choose': 'Choose a task result',
      'results.missing': 'No result text recorded',
      'results.evidence': 'Checklist and review evidence',
      'results.legacy': 'Done · No approval snapshot',
      'v8.goals': 'Goals',
      'v8.constraints': 'Constraints',
      'v8.decisions': 'Decisions',
      'v8.risks': 'Risks',
      'v8.tools': 'Project and usage',
      'v8.saveUsage': 'Save usage',
      'v8.usage': 'Enter task totals (tokens / CNY cents)',
      'v8.archive': 'Archive and back up',
      'v8.unarchive': 'Unarchive',
      'v8.backup': 'Back up now',
      'v8.list': 'Browse backups',
      'v8.restore': 'Restore as new project',
      'v8.empty': 'No backups',
      'v8.columns': 'Kanban',
      'v8.rows': 'List',
      'v8.version': 'UI 0.9.2 and host versions differ. Quit and restart DSH.',
      'v8.cost': 'Cost (CNY cents)',
      'v7.team': 'Agents',
      'v7.graph': 'Task dependencies',
      'v7.use': 'Use for next task',
      'v7.assigned': 'Executing',
      'v7.queued': 'Scheduled',
      'v7.reviews': 'Reviewing',
      'v7.offline': 'Not loaded',
      'v7.rework': 'Automatic rework limit',
      'v7.files': 'Planned files',
      'v7.conflicts': 'File conflicts',
      'v7.limit': 'Retry limit reached',
      'v7.decision': 'Open decision',
      'v7.dependency': 'Prerequisites not ready',
      'v7.conflict': 'Files in use',
      'v7.links': 'Prerequisites (select multiple)',
      'v7.pathHint': 'One project-relative path per line, e.g. src/App.tsx. Only declared paths in this project are compared.',
      'v7.waiting': 'Pending',
      'v7.selected': 'Selected',
      'v7.action': 'Reassign files or use GO once clear',
      'event.rework': 'Automatic rework',
      'event.paused': 'Rework paused',
      'event.conflict': 'Conflict cancelled automatic dispatch',

      'event.history': 'Activity',
      'event.run': 'Run ID',
      'event.reopen': 'Reopen',
      'event.missing': 'Add verification notes and at least one check in Edit task.',
      'event.snapshot': 'Approval snapshot',
      'event.created': 'Created',
      'event.sent': 'Dispatched',
      'event.failed': 'Delivery failed',
      'event.ack': 'Acknowledged',
      'event.progress': 'Progress',
      'event.edited': 'Edited',
      'event.doing': 'Started',
      'event.review': 'Submitted',
      'event.approved': 'Approved',
      'event.reopened': 'Reopened',
      'event.todo': 'Returned',
      'event.checked': 'Checked',
      'event.unchecked': 'Unchecked',
      'event.audit': 'Review requested',
      'event.pass': 'Review passed',
      'event.changes': 'Changes requested',
      'event.question': 'Question',
      'event.answered': 'Answered',
      'event.message': 'Message',

      'flow.autoTarget': 'Auto-dispatch once after approval',
      'flow.reviewTarget': 'Independent reviewer',
      'flow.off': 'Off',
      'flow.request': 'Request review',
      'flow.pending': 'Delivery uncertain. Check session first.',
      'flow.sent': 'Sent',
      'flow.failed': 'Delivery failed',
      'flow.pass': 'Passed',
      'flow.changes': 'Changes requested',
      'flow.memory': 'Shared project memory',
      'flow.hint': 'Included in dispatches and reviews. Import a Xuwen summary up to 12,000 characters.',
      'flow.export': 'Export project for Xuwen',
      'flow.save': 'Save memory',
      'flow.reload': 'Reload',
      'flow.saved': 'Saved',
      'flow.large': 'File too large. Compress it first.',

      'nav.label': 'Collab Board',
      'page.title': 'Collab Board',
      'summary.projects': 'projects',
      'summary.active': 'active',
      'summary.decisions': 'awaiting decision',
      'section.goal': 'Goal',
      'section.currentTask': 'Current task',
      'section.decisions': 'Awaiting your decision',
      'section.tasks': 'Tasks',
      'decision.pending': 'Pending',
      'decision.answered': 'Decided',
      'decision.placeholder': 'Your decision…',
      'decision.submit': 'Submit decision',
      'decision.submitting': 'Submitting…',
      'decision.answer': 'Decision',
      'decision.empty': 'No open decisions. Agents post here when they need you.',
      'task.empty': 'No tasks yet. Describe one above to create and dispatch it.',
      'quick.title': 'Give an agent a task',
      'quick.placeholder': 'Describe the task, e.g. investigate and fix login failures',
      'quick.submit': 'Create and dispatch',
      'quick.hint': 'Reuses this project’s last recipient. The agent updates progress and acceptance checks.',
      'quick.error': 'Could not create or dispatch (any saved task is kept and reused on retry): ',
      'task.emptyChecks': 'No acceptance checks',
      'task.toggle': 'Change status',
      'task.edit': 'Edit task',
      'task.note': 'Note',
      'task.depends': 'Prerequisite ID',
      'task.sent': 'Delivered · awaiting reply',
      'task.review': 'Review',
      'task.approve': 'Approve',
      'task.back': 'Return to backlog',
      'task.stale': 'No update',
      'task.waiting': 'Waiting for prerequisite',
      'task.min': 'min',
      'task.report': 'Last report',
      'task.ready': 'Ready to dispatch',

      'task.checks': 'Acceptance checks',
      'task.progress': 'Progress',
      'task.addCheck': 'Add acceptance check',
      'task.removeCheck': 'Remove',
      'roles.commander': 'Lead',
      'roles.executor': 'Executor',
      'roles.reviewer': 'Review',
      'action.refresh': 'Refresh',
      'action.refreshing': 'Refreshing…',
      'state.loading': 'Reading the board…',
      'state.updated': 'Updated',
      'error.load': 'Could not load the board: ',
      'error.submit': 'Could not save the decision: ',
      'error.status': 'Could not change the status: ',
      'error.project': 'Could not create the project: ',
      'error.task': 'Could not create the task: ',
      'error.edit': 'Could not save the task: ',
      'error.check': 'Could not update the check: ',
      'project.switch': 'Project',
      'project.create': 'New project',
      'project.createPlaceholder': 'Project name',
      'task.create': 'New task',
      'task.createPlaceholder': 'Task title',
      'action.create': 'Create',
      'action.cancel': 'Cancel',
      'action.save': 'Save',
      'action.saving': 'Saving…',
      'action.submitting': 'Creating…',
      'empty.board': 'The board is empty.',
      'task.go': 'GO',
      'task.goTitle': 'Dispatch this task to a session',
      'dispatch.title': 'Dispatch',
      'dispatch.loading': 'Reading sessions…',
      'dispatch.empty': 'No session to dispatch to. Open the target session in the sidebar first.',
      'dispatch.choose': 'Choose a session',
      'dispatch.target': 'Target session',
      'dispatch.note': 'Extra instruction (optional)',
      'dispatch.submit': 'Dispatch',
      'dispatch.submitting': 'Dispatching…',
      'dispatch.recorded': 'Dispatched',
      'delivery.sent': 'Delivered',
      'delivery.failed': 'Not delivered: ',
      'delivery.missing': 'not sent yet',
      'delivery.retry': 'Resend',
      'delivery.sending': 'Resending…',
      'delivery.note': 'Answers are sent back to the asking session automatically; the agent reads them on its next turn.',
      'compose.title': 'Message',
      'compose.description': 'Send one message straight into an open agent session; it reads it on the next turn.',
      'compose.choose': 'Choose a session',
      'compose.target': 'Session',
      'compose.placeholder': 'Send one message into this session…',
      'compose.send': 'Send',
      'compose.sending': 'Sending…',
      'compose.sent': 'Delivered',
      'compose.empty': 'No open session. Open one to send a message.',
      'compose.reload': 'Reload sessions',
      'session.untitled': 'Untitled session',
      'session.running': 'running',
      'session.idle': 'idle',
      'session.teammate': 'teammate',
      'session.unavailable': 'This DSH profile provides no session service, so dispatch and messaging are unavailable.',
      'session.targetLost': 'The original session is no longer available. Choose a session again.',
      'error.dispatch': 'Could not dispatch: ',
      'error.sessions': 'Could not read sessions: ',
      'error.compose': 'Could not send the message: ',
      'error.delivery': 'Could not resend the decision: ',
      'summary.blocked': 'blocked',
      'task.blocked': 'Awaiting decision',
      'task.blockedTitle': 'An open decision card blocks this task',
      'filter.search': 'Search tasks',
      'filter.placeholder': 'Search title, ID or acceptance checks',
      'filter.status': 'Filter by status',
      'filter.all': 'All statuses',
      'filter.todo': 'TODO',
      'filter.doing': 'DOING',
      'filter.done': 'DONE',
      'filter.blocked': 'Blocked',
      'filter.clear': 'Clear filters',
      'task.filterEmpty': 'No task matches the current filters.',
    }

    /* ---------------------------------------------------------------- */
    /* Styles                                                           */
    /* ---------------------------------------------------------------- */

    const CSS = String.raw`
.tb-page { height: 100%; min-height: 0; overflow: auto; box-sizing: border-box; padding: 26px clamp(16px, 4vw, 48px) 48px; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base); font: inherit; }
.tb-mode { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; margin-bottom:22px; }
.tb-modeGroup { display:inline-flex; border-radius:10px; background:var(--dsw-alias-bg-layer-2); padding:3px; }
.tb-modeGroup button { border:0; background:transparent; }
.tb-modeGroup [aria-pressed=true] { background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-brand-primary); font-weight:600; }
.tb-home { max-width:820px; margin:auto; overflow-wrap:anywhere; }
.tb-home h1 { font-size:clamp(22px,3.5vw,32px); margin:0 0 10px; line-height:1.35; }
.tb-home .tb-quick { padding:clamp(14px,3vw,26px); border-radius:18px; background:linear-gradient(135deg,color-mix(in srgb,var(--dsw-alias-brand-primary) 7%,var(--dsw-alias-bg-layer-1)),var(--dsw-alias-bg-layer-1)); }
.tb-home .tb-quick textarea { margin-top:16px; min-height:104px; padding:14px; font-size:16px; line-height:1.6; }
.tb-home .tb-quick .tb-field { flex:1 1 200px; }
.tb-home .tb-select { min-width:0; max-width:100%; }
.tb-home .tb-projectPick { display:flex; gap:10px; align-items:center; flex-wrap:wrap; margin-bottom:14px; }
.tb-projectPick .tb-select { flex:1 1 140px; }
.tb-home .tb-sectionTitle { margin:22px 0 12px; }
.tb-home progress { width:100%; accent-color:var(--dsw-alias-brand-primary); height:9px; display:block; margin:12px 0; }
.tb-home .tb-line { display:flex; gap:12px; align-items:baseline; justify-content:space-between; padding:10px 0; border-top:1px solid var(--dsw-alias-border-l1); }
.tb-home .tb-line span:last-child { flex-shrink:0; font-size:13px; color:var(--dsw-alias-brand-primary); }
.tb-home summary { cursor:pointer; }
.tb-inner { max-width: 940px; margin: 0 auto; }
.tb-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 18px; }
.tb-title { margin: 0; font-size: 22px; line-height: 30px; font-weight: 600; letter-spacing: .2px; }
.tb-sub { margin: 4px 0 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
.tb-refresh { display: inline-flex; align-items: center; gap: 6px; flex: none; min-height: 32px; padding: 5px 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-1); font: inherit; font-size: 13px; cursor: pointer; }
.tb-refresh:hover:not(:disabled) { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
.tb-refresh:disabled { opacity: .6; cursor: default; }
.tb-refresh:focus-visible, .tb-primary:focus-visible, .tb-status:focus-visible, .tb-input:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.tb-secondary:focus-visible, .tb-select:focus-visible, .tb-check:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }

.tb-headMain { flex: 1 1 auto; min-width: 0; }
.tb-projectBar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 12px; }
.tb-field { display: inline-flex; align-items: center; gap: 8px; }
.tb-select { min-height: 32px; padding: 5px 30px 5px 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-1); font: inherit; font-size: 13px; line-height: 20px; cursor: pointer; }
.tb-select:hover { background: var(--dsw-alias-bg-layer-2); }
.tb-secondary { display: inline-flex; align-items: center; justify-content: center; gap: 6px; flex: none; min-height: 32px; padding: 5px 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-1); font: inherit; font-size: 13px; line-height: 20px; cursor: pointer; }
.tb-secondary:hover:not(:disabled) { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
.tb-secondary:disabled { opacity: .6; cursor: default; }
.tb-inlineForm { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.tb-taskForm { margin: 10px 0; }
.tb-spacer { flex: 1 1 auto; }
.tb-loading { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }

.tb-goal { padding: 16px 18px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.tb-goalRow { display: flex; gap: 12px; align-items: baseline; }
.tb-goalRow + .tb-goalRow { margin-top: 8px; }
.tb-label { flex: none; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
.tb-goalText { margin: 0; font-size: 13px; line-height: 21px; }
.tb-goalText strong { font-weight: 600; }
.tb-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12.5px; }

.tb-sectionHead { display: flex; align-items: baseline; gap: 8px; margin: 26px 0 10px; }
.tb-sectionTitle { margin: 0; font-size: 14px; line-height: 22px; font-weight: 600; }
.tb-sectionCount { color: var(--dsw-alias-label-secondary); font-size: 12px; }
.tb-filters { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0 0 10px; }
.tb-filters .tb-input { flex: 1 1 240px; min-height: 32px; padding: 5px 10px; }
.tb-filters .tb-select { flex: none; }
.tb-task[data-blocked="true"] { border-color: var(--dsw-alias-state-warn-primary); }
.tb-blocked { flex: none; padding: 1px 8px; border: 1px solid var(--dsw-alias-state-warn-primary); border-radius: 999px; color: var(--dsw-alias-state-warn-primary); font-size: 11px; line-height: 18px; }

.tb-card { margin-bottom: 10px; padding: 14px 16px 16px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.tb-cardHead { display: flex; align-items: center; gap: 8px; }
.tb-cardIndex { flex: none; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 20px; font-variant-numeric: tabular-nums; }
.tb-cardTitle { margin: 0; font-size: 14px; line-height: 22px; font-weight: 600; }
.tb-tag { flex: none; margin-left: 2px; padding: 1px 8px; border: 1px solid var(--dsw-alias-state-warn-primary); border-radius: 999px; color: var(--dsw-alias-state-warn-primary); font-size: 11px; line-height: 18px; }
.tb-tag[data-status="answered"] { border-color: var(--dsw-alias-state-success-primary); color: var(--dsw-alias-state-success-primary); }
.tb-cardDetail { margin: 8px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 20px; }
.tb-cardDetail strong { color: var(--dsw-alias-label-primary); font-weight: 600; }
.tb-form { display: flex; gap: 8px; align-items: flex-end; margin-top: 10px; }
.tb-input { flex: 1 1 auto; min-width: 0; box-sizing: border-box; padding: 8px 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base); font: inherit; font-size: 13px; line-height: 20px; resize: vertical; min-height: 38px; }
.tb-input::placeholder { color: var(--dsw-alias-label-secondary); }
.tb-primary { flex: none; min-height: 38px; padding: 7px 14px; border: 0; border-radius: 8px; color: #fff; background: var(--dsw-alias-brand-primary); font: inherit; font-size: 13px; line-height: 20px; cursor: pointer; }
.tb-primary:disabled { opacity: .45; cursor: default; }
.tb-answer { margin-top: 10px; padding: 10px 12px; border-left: 2px solid var(--dsw-alias-state-success-primary); border-radius: 0 8px 8px 0; background: var(--dsw-alias-bg-layer-2); }
.tb-answer p { margin: 4px 0 0; font-size: 13px; line-height: 21px; }

.tb-columns { display:grid; grid-template-columns:repeat(4,minmax(285px,1fr)); gap:12px; overflow-x:auto; padding-bottom:10px; }
.tb-columns section { min-width:0; overflow-wrap:anywhere; }
.tb-tools { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin:10px 0; }
.tb-tools input { max-width:135px; }
.tb-results { overflow-wrap:anywhere; min-width:0; }
.tb-results select { max-width:100%; margin:8px 0; }
.tb-resultText { white-space:pre-wrap; font-size:16px; line-height:1.65; max-height:45vh; overflow:auto; margin:10px 0; user-select:text; }
.tb-results summary { cursor:pointer; }
.tb-task { margin-bottom: 10px; padding: 14px 16px 16px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.tb-taskHead { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.tb-taskId { flex: none; color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
.tb-taskTitle { margin: 0; flex: 1 1 120px; min-width: 0; font-size: 14px; line-height: 22px; font-weight: 600; overflow-wrap: anywhere; }
.tb-status { flex: none; padding: 1px 8px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px; color: var(--dsw-alias-label-secondary); background: transparent; font: inherit; font-size: 11px; line-height: 18px; letter-spacing: .3px; cursor: pointer; }
.tb-team summary { cursor: pointer; font-weight: 600; }
.tb-teamRow { display: flex; flex-wrap: wrap; gap: 6px 12px; align-items: center; padding: 9px 0; overflow-wrap: anywhere; }
.tb-teamRow > strong { flex: 1 1 200px; }
.tb-teamRow small { flex-basis: 100%; }
.tb-links { max-height: 160px; overflow: auto; padding: 6px; }
.tb-links label { display: block; overflow-wrap: anywhere; padding: 4px; }
.tb-team .tb-secondary { white-space: normal; overflow-wrap: anywhere; }
.tb-history { font-size: 13px; overflow-wrap: anywhere; margin-top: 8px; }
.tb-history summary { cursor: pointer; }
.tb-history ol { padding-left: 20px; max-height: 320px; overflow: auto; }
.tb-history li { margin-bottom: 10px; white-space: pre-wrap; }
.tb-history time { opacity: .75; }
.tb-status[data-status="doing"] { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
.tb-status[data-status="done"] { border-color: var(--dsw-alias-state-success-primary); color: var(--dsw-alias-state-success-primary); }
.tb-meta { display: flex; flex-wrap: wrap; gap: 4px 18px; margin-top: 8px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.tb-checks { list-style: none; margin: 10px 0 0; padding: 0; }
.tb-checks li { margin-top: 4px; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 20px; }
.tb-checks li[data-ok="true"] { color: var(--dsw-alias-label-primary); }
.tb-check { display: flex; gap: 8px; align-items: baseline; width: 100%; padding: 3px 4px; box-sizing: border-box; border: 0; border-radius: 6px; background: transparent; color: inherit; font: inherit; font-size: 12.5px; line-height: 20px; text-align: left; cursor: pointer; }
.tb-check:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
.tb-check:disabled { opacity: .55; cursor: default; }
.tb-checkMark { flex: none; width: 12px; color: var(--dsw-alias-state-idle-primary); font-size: 11px; }
.tb-checkLabel { flex: 1 1 auto; min-width: 0; }
.tb-checks li[data-ok="true"] .tb-checkMark { color: var(--dsw-alias-state-success-primary); }
.tb-note { margin: 8px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 19px; white-space: pre-wrap; }

.tb-go { flex: none; min-height: 26px; padding: 2px 10px; border: 1px solid var(--dsw-alias-brand-primary); border-radius: 999px; color: var(--dsw-alias-brand-primary); background: transparent; font: inherit; font-size: 11px; line-height: 18px; font-weight: 600; letter-spacing: .5px; cursor: pointer; }
.tb-go:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
.tb-go:disabled { opacity: .45; cursor: default; }
.tb-go:focus-visible, .tb-subpanel .tb-primary:focus-visible, .tb-subpanel .tb-secondary:focus-visible, .tb-subpanel .tb-select:focus-visible, .tb-composeForm .tb-input:focus-visible, .tb-composeForm .tb-primary:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }

.tb-subpanel { margin-top: 10px; padding: 10px 12px 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-base); }
.tb-subpanelHead { margin: 0 0 8px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.tb-panelRow { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.tb-panelRow .tb-field { min-width: 0; max-width: 100%; }
.tb-panelRow .tb-select, .tb-composeForm .tb-select { max-width: min(100%, 320px); }
.tb-quick .tb-field { flex: 1 1 260px; }
.tb-quick .tb-select { flex: 1 1 auto; min-width: 0; }
.tb-panelRow .tb-input { flex: 1 1 240px; min-height: 32px; padding: 5px 10px; }
.tb-edit { display: grid; gap: 10px; }
.tb-editRoles { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 140px), 1fr)); gap: 8px; }
.tb-editField { display: grid; gap: 4px; }
.tb-editChecks { min-width: 0; margin: 0; padding: 0; border: 0; display: grid; gap: 8px; }
.tb-editCheck { display: flex; gap: 8px; align-items: flex-start; }
.tb-hint { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 20px; }
.tb-delivery { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 8px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.tb-delivery[data-status="sent"] { color: var(--dsw-alias-state-success-primary); }
.tb-delivery[data-status="failed"] { color: var(--dsw-alias-state-error-primary); }
.tb-delivery .tb-secondary { min-height: 26px; padding: 2px 10px; font-size: 11.5px; }
.tb-deliveryText { min-width: 0; }
.tb-compose { margin-top: 26px; padding: 14px 16px 16px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.tb-composeHead { display: flex; align-items: center; gap: 8px; margin: 0 0 4px; }
.tb-composeForm { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 8px; margin-top: 10px; }
.tb-composeForm .tb-input { flex: 1 1 280px; min-height: 38px; }
.tb-composeStatus { margin: 8px 0 0; color: var(--dsw-alias-state-success-primary); font-size: 12px; line-height: 18px; }
.tb-composeStatus[data-tone="error"] { color: var(--dsw-alias-state-error-primary); }

.tb-empty { padding: 18px; border: 1px dashed var(--dsw-alias-border-l2); border-radius: 12px; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
.tb-error { margin: 0 0 12px; padding: 9px 12px; border: 1px solid var(--dsw-alias-state-error-primary); border-radius: 8px; color: var(--dsw-alias-state-error-primary); font-size: 12.5px; line-height: 19px; }
.tb-foot { margin-top: 22px; color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
@media (pointer: coarse) { .tb-primary, .tb-refresh, .tb-secondary, .tb-select, .tb-check { min-height: 44px; } .tb-go { min-height: 34px; } }
`

    /* ---------------------------------------------------------------- */
    /* Presentational helpers                                           */
    /* ---------------------------------------------------------------- */

    function rich(value) {
      if (typeof value !== 'string' || value === '') return null
      const parts = value.split(/\*\*(.+?)\*\*/g)
      return parts.map((part, index) => (index % 2 === 1 ? h('strong', { key: `s${index}` }, part) : part))
    }

    function emptyState(message) {
      return h('p', { className: 'tb-empty' }, message)
    }

    function clockOf(value) {
      if (typeof value !== 'string' || value === '') return ''
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return ''
      return date.toLocaleTimeString()
    }

    function sessionLabel(session, t) {
      const title = typeof session?.title === 'string' ? session.title.trim() : ''
      return title !== '' ? title : t('session.untitled')
    }

    function sessionOptionLabel(session, t) {
      const status = session?.status === 'running' ? t('session.running') : t('session.idle')
      const shortId = typeof session?.id === 'string' && session.id !== '' ? ` · ${session.id.slice(-6)}` : ''
      const kind = session?.kind === 'teammate' ? ` · ${t('session.teammate')}` : ''
      return `${sessionLabel(session, t)}${shortId}${kind} · ${status}`
    }

    function QuickTaskForm({ simple, draft, sessions, busy, onTitle, onTarget, onSubmit, onReload, t }) {
      const items = sessions.items
      const ready = sessions.phase === 'ready' && !sessions.unavailable
      return h('form', { className: 'tb-task tb-quick', onSubmit: (event) => { event.preventDefault(); onSubmit() } },
        simple ? h('h1', null, t('home.hero')) : h('h2', { className: 'tb-sectionTitle' }, t('quick.title')),
        h('p', { className: 'tb-hint' }, simple ? t('home.hint') : t('quick.hint')),
        h(simple ? 'textarea' : 'input', {
          className: 'tb-input', type: simple ? undefined : 'text', required: true, maxLength: 200,
          style: { width: '100%', marginBottom: 8 },
          value: draft.title, disabled: busy,
          placeholder: simple ? t('home.placeholder') : t('quick.placeholder'), 'aria-label': simple ? t('home.placeholder') : t('quick.placeholder'),
          onChange: (event) => onTitle(event.target.value),
        }),
        h('div', { className: 'tb-panelRow' },
          h('label', { className: 'tb-field' },
            h('span', { className: 'tb-label' }, simple ? t('home.who') : t('dispatch.target')),
            h('select', {
              className: 'tb-select', value: draft.target, disabled: busy || !ready || items.length === 0,
              onChange: (event) => onTarget(event.target.value),
            },
            h('option', { value: '' }, simple ? t('home.choose') : t('dispatch.choose')),
            items.map((session) => h('option', { key: session.id, value: session.id }, simple && items.filter(item => sessionLabel(item, t) === sessionLabel(session, t)).length === 1
              ? sessionLabel(session, t) : sessionOptionLabel(session, t))))),
          h('button', { type: 'submit', className: 'tb-primary',
            disabled: busy || !ready || draft.title.trim() === '' || !items.some((entry) => entry.id === draft.target),
          }, busy ? t('dispatch.submitting') : simple ? t('home.start') : t('quick.submit')),
          h('button', { type: 'button', className: 'tb-secondary', disabled: busy || sessions.refreshing, onClick: onReload }, simple ? t('action.refresh') : t('compose.reload'))),
        draft.targetLost ? h('p', { className: 'tb-hint', role: 'status' }, t('session.targetLost')) : null,
        sessions.phase === 'loading' ? h('p', { className: 'tb-hint' }, t('dispatch.loading')) : null,
        ready && items.length === 0 ? h('p', { className: 'tb-hint' }, simple ? t('home.none') : t('dispatch.empty')) : null,
        sessions.unavailable ? h('p', { className: 'tb-hint' }, t('session.unavailable')) : null,
        sessions.error ? h('p', { className: 'tb-error', role: 'alert' }, `${t('error.sessions')}${sessions.error}`) : null)
    }

    function DispatchPanel({ task, sessions, target, targetLost, note, busy, error, onChangeTarget, onChangeNote, onSubmit, onCancel, t }) {
      const items = Array.isArray(sessions?.items) ? sessions.items : []
      const ready = sessions?.unavailable !== true && items.length > 0
      return h('div', { className: 'tb-subpanel', 'data-dispatch': task.id },
        h('p', { className: 'tb-subpanelHead' }, `${t('dispatch.title')} · ${task.id}`),
        sessions?.phase === 'loading' && items.length === 0 ? h('p', { className: 'tb-hint' }, t('dispatch.loading')) : null,
        sessions?.error !== null && sessions?.error !== undefined ? h('p', { className: 'tb-error', role: 'alert' }, `${t('error.sessions')}${sessions.error}`) : null,
        sessions?.phase === 'ready' && sessions?.unavailable === true ? h('p', { className: 'tb-hint' }, t('session.unavailable')) : null,
        sessions?.phase === 'ready' && sessions?.unavailable !== true && items.length === 0 ? h('p', { className: 'tb-hint' }, t('dispatch.empty')) : null,
        targetLost ? h('p', { className: 'tb-hint', role: 'status' }, t('session.targetLost')) : null,
        ready || (note ?? '') !== ''
          ? h('div', { className: 'tb-panelRow' },
            h('label', { className: 'tb-field' },
              h('span', { className: 'tb-label' }, t('dispatch.target')),
              h('select', {
                className: 'tb-select',
                value: target ?? '',
                disabled: busy || !ready,
                onChange: (event) => onChangeTarget(event.target.value),
              },
              (target ?? '') === '' ? h('option', { value: '' }, t('dispatch.choose')) : null,
              items.map((session) => h('option', { key: session.id, value: session.id }, sessionOptionLabel(session, t))))),
            h('input', {
              type: 'text',
              className: 'tb-input',
              value: note ?? '',
              placeholder: t('dispatch.note'),
              'aria-label': t('dispatch.note'),
              disabled: busy,
              onChange: (event) => onChangeNote(event.target.value),
            }),
            h('button', {
              type: 'button',
              className: 'tb-primary',
              disabled: busy || !ready || (target ?? '') === '',
              onClick: onSubmit,
            }, busy ? t('dispatch.submitting') : t('dispatch.submit')),
            h('button', {
              type: 'button',
              className: 'tb-secondary',
              disabled: busy,
              onClick: onCancel,
            }, t('action.cancel')))
          : h('div', { className: 'tb-panelRow' },
            h('button', {
              type: 'button',
              className: 'tb-secondary',
              disabled: busy,
              onClick: onCancel,
            }, t('action.cancel'))),
        error === null || error === undefined
          ? null
          : h('p', { className: 'tb-error', role: 'alert' }, `${t('error.dispatch')}${error}`))
    }

    function ComposePanel({ sessions, target, targetLost, text, busy, status, onChangeTarget, onChangeText, onSend, onReload, t }) {
      const items = Array.isArray(sessions?.items) ? sessions.items : []
      const ready = sessions?.unavailable !== true && items.length > 0
      return h('section', { className: 'tb-compose' },
        h('div', { className: 'tb-composeHead' },
          h('h2', { className: 'tb-sectionTitle' }, t('compose.title')),
          h('span', { className: 'tb-spacer' }),
          h('button', {
            type: 'button',
            className: 'tb-secondary',
            onClick: onReload,
          }, t('compose.reload'))),
        h('p', { className: 'tb-hint' }, t('compose.description')),
        sessions?.phase === 'loading' && items.length === 0 ? h('p', { className: 'tb-hint' }, t('dispatch.loading')) : null,
        sessions?.error !== null && sessions?.error !== undefined ? h('p', { className: 'tb-error', role: 'alert' }, `${t('error.sessions')}${sessions.error}`) : null,
        sessions?.phase === 'ready' && sessions?.unavailable === true ? h('p', { className: 'tb-hint' }, t('session.unavailable')) : null,
        sessions?.phase === 'ready' && sessions?.unavailable !== true && items.length === 0 ? h('p', { className: 'tb-hint' }, t('compose.empty')) : null,
        targetLost ? h('p', { className: 'tb-hint', role: 'status' }, t('session.targetLost')) : null,
        ready || (text ?? '') !== ''
          ? h('div', { className: 'tb-composeForm' },
            h('select', {
              className: 'tb-select',
              value: target ?? '',
              'aria-label': t('compose.target'),
              disabled: busy || !ready,
              onChange: (event) => onChangeTarget(event.target.value),
            },
            (target ?? '') === '' ? h('option', { value: '' }, t('compose.choose')) : null,
            items.map((session) => h('option', { key: session.id, value: session.id }, sessionOptionLabel(session, t)))),
            h('textarea', {
              className: 'tb-input',
              rows: 2,
              value: text ?? '',
              placeholder: t('compose.placeholder'),
              'aria-label': t('compose.placeholder'),
              disabled: busy,
              onChange: (event) => onChangeText(event.target.value),
            }),
            h('button', {
              type: 'button',
              className: 'tb-primary',
              disabled: busy || !ready || (target ?? '') === '' || (text ?? '').trim() === '',
              onClick: onSend,
            }, busy ? t('compose.sending') : t('compose.send')))
          : null,
        status === null || status === undefined
          ? null
          : h('p', { className: 'tb-composeStatus', 'data-tone': status.tone, role: 'status' }, status.message))
    }

    function BoardGlyph({ size, active }) {
      const px = typeof size === 'number' && size > 0 ? size : 20
      const stroke = active ? 'var(--dsw-alias-brand-primary)' : 'currentColor'
      return h('svg', {
        width: px, height: px, viewBox: '0 0 24 24', fill: 'none',
        'aria-hidden': true, style: { display: 'block' },
      },
      h('rect', { x: 3, y: 4, width: 18, height: 16, rx: 3, stroke, strokeWidth: 1.5 }),
      h('rect', { x: 6, y: 7.5, width: 4, height: 3.4, rx: 1, fill: stroke, opacity: 0.85 }),
      h('rect', { x: 6, y: 12.6, width: 4, height: 3.4, rx: 1, fill: stroke, opacity: 0.45 }),
      h('rect', { x: 11.6, y: 8.2, width: 6.4, height: 1.5, rx: 0.75, fill: stroke, opacity: 0.85 }),
      h('rect', { x: 11.6, y: 13.3, width: 4.4, height: 1.5, rx: 0.75, fill: stroke, opacity: 0.45 }))
    }

    function DecisionCard({ decision, index, draft, submitting, onDraft, onSubmit, retryBusy, onRetry, t }) {
      const answered = decision.status === 'answered'
      const delivery = decision.delivery ?? null
      const hasSource = typeof decision.sourceSessionId === 'string' && decision.sourceSessionId !== ''
      const delivered = delivery?.status === 'sent'
      const deliveryLabel = delivered
        ? `${t('delivery.sent')} · ${delivery.sessionTitle || decision.sourceSessionTitle || t('session.untitled')}${clockOf(delivery.at) === '' ? '' : ` · ${clockOf(delivery.at)}`}`
        : `${t('delivery.failed')}${delivery?.error ?? t('delivery.missing')}`
      return h('article', { className: 'tb-card', 'data-decision': decision.id },
        h('div', { className: 'tb-cardHead' },
          h('span', { className: 'tb-cardIndex' }, String(index + 1)),
          h('h3', { className: 'tb-cardTitle' }, decision.title),
          h('span', { className: 'tb-tag', 'data-status': answered ? 'answered' : 'open' },
            answered ? t('decision.answered') : t('decision.pending'))),
        decision.detail === '' ? null : h('p', { className: 'tb-cardDetail' }, rich(decision.detail)),
        answered
          ? h('div', { className: 'tb-answer' },
            h('span', { className: 'tb-label' }, t('decision.answer')),
            h('p', null, decision.answer),
            hasSource
              ? h('div', { className: 'tb-delivery', 'data-status': delivered ? 'sent' : 'failed' },
                h('span', { className: 'tb-deliveryText' }, deliveryLabel),
                delivered
                  ? null
                  : h('button', {
                    type: 'button',
                    className: 'tb-secondary',
                    disabled: retryBusy,
                    onClick: () => onRetry(decision.id),
                  }, retryBusy ? t('delivery.sending') : t('delivery.retry')))
              : null)
          : h('div', { className: 'tb-form' },
            h('textarea', {
              className: 'tb-input',
              rows: 2,
              value: draft ?? '',
              placeholder: t('decision.placeholder'),
              'aria-label': `${decision.title} · ${t('decision.placeholder')}`,
              onChange: (event) => onDraft(decision.id, event.target.value),
            }),
            h('button', {
              type: 'button',
              className: 'tb-primary',
              disabled: submitting || (draft ?? '').trim() === '',
              onClick: () => onSubmit(decision.id),
            }, submitting ? t('decision.submitting') : t('decision.submit'))))
    }

    function taskLayout(tasks, render, columns, t) {
      if (!columns) return tasks.map(render)
      return h('div', { className: 'tb-columns' }, ['todo','doing','review','done'].map(status => {
        const items = tasks.filter(task => task.status === status)
        return h('section', { key: status },
          h('h3', null, ({ todo: t('filter.todo'), doing: t('filter.doing'), review: t('task.review'), done: t('filter.done') })[status] + ' · ' + items.length), items.map(render))
      }))
    }

    function downloadMarkdown(filename, lines) {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([lines.filter(Boolean).join('\n\n')], { type: 'text/markdown' }))
      link.download = filename
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    }

    function verificationLines(audit, t) {
      if (!audit?.evidence) return []
      const v = audit.verification
      if (!v || !(v.equations + v.tests)) return [t('verify.manual')]
      const lines = [t('verify.count') + ' · ' + v.equations + ' / ' + v.tests, t('verify.limits')]
      if (v.skipped) lines.push(t('verify.skip'))
      for (const issue of v.issues) {
        const who = issue.source === 'review' ? t('verify.review') : t('verify.result')
        lines.push(who + ' · ' + issue.expression + '  →  ' + t('verify.expected') + ' ' + issue.expected)
      }
      return lines
    }

    function canRequest(task) {
      return task.status === 'review' && task.reviewTarget && !['pending', 'sent'].includes(task.audit?.status)
    }

    function ProjectResults({ project, tasks, decisions, t, simple, approve, onAudit }) {
      const [selected, setSelected] = React.useState('')
      const results = tasks.filter(task => ['review', 'done'].includes(task.status)).map(task => {
        const approved = task.status === 'done'
          ? (task.history ?? []).findLast(event => event.type === 'approved') : null
        const source = approved?.snapshot ?? task
        const status = task.status === 'review' ? t('task.review')
          : approved?.snapshot ? t('event.approved') : t('results.legacy')
        const audit = source.audit?.status ? flowStatus(source.audit.status, t) : t('results.noAudit')
        return { id: task.id, source, status, audit, at: approved?.at ?? task.updatedAt ?? '' }
      }).sort((a, b) => b.at.localeCompare(a.at))
      const current = results.find(item => item.id === selected) ?? results[0]
      const title = simple ? t('home.results') : t('results.title')
      const summary = t('results.done') + ' ' + tasks.filter(task => task.status === 'done').length + '/' + tasks.length
      const open = [
        ...tasks.filter(task => task.status !== 'done').map(task => {
          const status = task.status === 'review' ? t('task.review')
            : task.status === 'doing' ? t('results.doing') : t('results.todo')
          return status + ' · ' + task.id + ' · ' + task.title
        }),
        ...decisions.filter(item => item.status === 'open').map(item =>
          t('results.decision') + ' · ' + item.id + ' · ' + item.title),
      ]
      const download = () => {
        const lines = ['# ' + project.name + ' · ' + title, summary]
        if (open.length) lines.push('## ' + t('results.open'), open.map(line => '- ' + line).join('\n'))
        for (const item of results) {
          const { source, status, id, audit, at } = item
          lines.push('## ' + id + ' · ' + source.title, [status, at].filter(Boolean).join(' · '),
            source.note?.trim() || t('results.missing'), '### ' + t('results.evidence'),
            (source.checks ?? []).map(c => (c.ok ? '- [x] ' : '- [ ] ') + c.label).join('\n'),
            audit, source.audit?.evidence, ...verificationLines(source.audit, t))
        }
        downloadMarkdown(project.id + '-results.md', lines)
      }
      const header = h('div', { className: 'tb-tools' },
        h('strong', null, title + ' · ' + summary),
        h('button', { type: 'button', className: 'tb-secondary', onClick: download }, t('results.export')))
      const pending = simple || !open.length ? null : h('details', null,
        h('summary', null, t('results.open') + ' · ' + open.length),
        h('ul', null, open.map((line, i) => h('li', { key: i }, line))))
      const panel = { className: 'tb-task tb-results', 'aria-label': title }
      if (!current) return h('section', panel, header, pending, h('p', { className: 'tb-hint' }, t('results.empty')))
      const { source, status, id, audit, at } = current
      const checks = source.checks ?? []
      const evidence = source.audit?.evidence
      return h('section', panel, header, pending,
        results.length > 1 ? h('div', null,
          h('select', { className: 'tb-select', 'aria-label': t('results.choose'), value: id,
            onChange: event => setSelected(event.target.value) },
          results.map(item => h('option', { key: item.id, value: item.id },
            item.status + ' · ' + (simple ? '' : item.id + ' · ') + item.source.title)))) : null,
        h('div', { className: 'tb-label' }, status + ' · ' + (simple ? '' : id + ' · ') + source.title),
        h('p', { className: 'tb-hint' }, [audit, at && new Date(at).toLocaleString()].filter(Boolean).join(' · ')),
        h('div', { className: 'tb-resultText' }, source.note?.trim() ? rich(source.note) : t('results.missing')),
        source.audit?.verification?.issues.length ? h('p', { role: 'alert', className: 'tb-error' }, t('verify.alert')) : null,
        source.audit?.status === 'changes' ? h('p', { role: 'alert' }, t('verify.change')) : null,
        source.audit?.error ? h('p', { role: 'alert' }, source.audit.error) : null,
        evidence ? h('div', { className: 'tb-task' },
          h('strong', null, t('verify.report')),
          h('p', { className: 'tb-resultText' }, rich(evidence)),
          verificationLines(source.audit, t).map((line, i) => h('p', { key: i, className: 'tb-hint' }, line))) : null,
        canRequest(source) ? h('button', { type: 'button', className: 'tb-secondary', onClick: () => onAudit(source) },
          source.audit ? t('verify.retry') : t('flow.request')) : null,
        !checks.length ? null : h('details', { key: id },
          h('summary', null, t('results.evidence') + (checks.length
            ? ' · ' + checks.filter(check => check.ok).length + '/' + checks.length : '')),
          checks.map(check => h('div', { key: check.id }, (check.ok ? '✓ ' : '○ ') + check.label))),
        simple && tasks.some(task => task.id === id && task.status === 'review') && (checks.length && checks.every(c => c.ok) && source.note?.trim()
          && !(source.progress?.passed < source.progress?.total)
          && (!source.reviewTarget || source.audit?.status === 'pass')
          && !decisions.some(d => d.status === 'open' && d.taskId === id)
          ? h('button', { className: 'tb-primary', onClick: () => approve(source) }, t('home.done'))
          : source.audit && source.audit.status !== 'pass' ? null : h('p', { className: 'tb-hint' }, t('home.issues'))))
    }

    function ProjectTools({ project, board, tasks, call, acceptBoard, select, t }) {
      const [busy, setBusy] = React.useState(false)
      const [message, setMessage] = React.useState('')
      const [copies, setCopies] = React.useState([])
      const [id, setId] = React.useState('')
      const task = tasks.find(item => item.id === id) ?? tasks[0]
      const run = async (action, extra = {}) => {
        setBusy(true)
        setMessage('')
        try {
          const result = await call('projectAction', { projectId: project.id, revision: board.revision, action, ...extra })
          if (result.board) {
            acceptBoard(result.board)
            select(action === 'archive' ? '' : result.selected)
          }
          if (result.copies) setCopies(result.copies)
          if (result.name) setCopies([result.name, ...copies])
          setMessage(result.copies ? (result.copies.length ? '' : t('v8.empty')) : t('flow.saved'))
        } catch (error) { setMessage(error.message) }
        finally { setBusy(false) }
      }
      const button = (action, extra) => h('button', { type: 'button', className: 'tb-secondary',
        disabled: busy, onClick: () => run(action, extra) }, ({archive: t('v8.archive'), unarchive: t('v8.unarchive'), backup: t('v8.backup'), list: t('v8.list'), restore: t('v8.restore')})[action])
      const sum = field => tasks.reduce((n, item) => n + (item.usage?.[field] ?? 0), 0)
      return h('details', { className: 'tb-task' },
        h('summary', null, project.archivedAt ? project.name + ' · ' + t('v8.unarchive') :
          t('v8.tools') + ' · ' + sum('tokens') + ' tokens · ¥' + (sum('cents') / 100).toFixed(2)),
        h('div', { className: 'tb-tools' }, button(project.archivedAt ? 'unarchive' : 'archive'), button('backup'), button('list')),
        h('span', { role: 'status' }, message),
        copies.map(name => h('div', { key: name, className: 'tb-tools' },
          new Date(Number(name.slice(0, 13))).toLocaleString(), button('restore', { name }))),
        !task || project.archivedAt ? null : h('form', { className: 'tb-tools', key: task.id + JSON.stringify(task.usage),
          onSubmit: event => {
            event.preventDefault()
            const fields = event.currentTarget.elements
            run('usage', { taskId: task.id, tokens: fields.tokens.valueAsNumber, cents: fields.cents.valueAsNumber })
          } },
          h('span', null, t('v8.usage')),
          h('select', { className: 'tb-select', value: task.id, onChange: e => setId(e.target.value) },
            tasks.map(item => h('option', { key: item.id, value: item.id }, item.id + ' ' + item.title))),
          ['tokens','cents'].map(field => h('label', { key: field }, field === 'tokens' ? 'Tokens' : t('v8.cost'),
            h('input', { className: 'tb-input', name: field, type: 'number', required: true, min: 0, step: 1,
              defaultValue: task.usage?.[field] ?? 0 }))),
          h('button', { className: 'tb-secondary', disabled: busy }, t('v8.saveUsage'))))
    }

    function MemoryPanel({ project, tasks, decisions, call, acceptBoard, t }) {
      const [draft, setDraft] = React.useState(null)
      const [message, setMessage] = React.useState('')
      const [busy, setBusy] = React.useState(false)
      const labels = { goals: t('v8.goals'), constraints: t('v8.constraints'), decisions: t('v8.decisions'), risks: t('v8.risks') }
      const fields = Object.keys(labels)
      const sections = draft?.sections ?? project.sections ?? {}
      const edit = (value, next = sections) => {
        setDraft({ value, expected: draft?.expected ?? project.memory ?? '', sections: next,
          previousSections: draft?.previousSections ?? project.sections ?? {} })
        setMessage('')
      }
      const save = async () => {
        setBusy(true)
        try {
          const result = await call('saveMemory', { projectId: project.id, memory: draft.value, expected: draft.expected, sections: draft.sections, previousSections: draft.previousSections })
          acceptBoard(result.board)
          setDraft(null)
          setMessage(t('flow.saved'))
        } catch (error) { setMessage(error.message) }
        finally { setBusy(false) }
      }
      const download = () => {
        const lines = ['# ' + project.name, project.goal, project.memory,
          ...fields.map(k => project.sections?.[k] && '## ' + labels[k] + '\n' + project.sections[k]),
          ...decisions.map(d => '## ' + d.title + '\n' + (d.answer || d.detail || d.status)),
          ...tasks.map(task => ['## ' + task.id + ' ' + task.title, task.status, task.note,
            ...(task.checks ?? []).map(c => (c.ok ? '- [x] ' : '- [ ] ') + c.label),
            task.audit?.evidence].filter(Boolean).join('\n'))]
        downloadMarkdown(project.id + '.md', lines)
      }
      return h('details', { className: 'tb-task' },
        h('summary', null, t('flow.memory')),
        h('p', { className: 'tb-hint' }, t('flow.hint')),
        fields.map(k => h('label', { key: k }, labels[k],
          h('textarea', { className: 'tb-input', rows: 2, maxLength: 2000, disabled: busy,
            value: sections[k] ?? '', onChange: e => edit(draft?.value ?? project.memory ?? '', { ...sections, [k]: e.target.value }) }))),
        h('textarea', { className: 'tb-input', rows: 6, maxLength: 12000, disabled: busy,
          'aria-label': t('flow.memory'), value: draft?.value ?? project.memory ?? '', onChange: e => edit(e.target.value) }),
        h('input', { type: 'file', accept: '.txt,.md', disabled: busy, onChange: async e => {
          const file = e.target.files[0]
          if (!file) return
          e.target.value = ''
          setBusy(true)
          try {
            const value = file.size <= 48000 ? await file.text() : null
            if (!value || value.length > 12000) setMessage(t('flow.large'))
            else edit(value)
          } catch (error) { setMessage(error.message) }
          finally { setBusy(false) }
        } }),
        h('button', { className: 'tb-primary', disabled: busy || !draft, onClick: save }, t('flow.save')),
        h('button', { className: 'tb-secondary', disabled: busy, onClick: () => { setDraft(null); setMessage('') } }, t('flow.reload')),
        h('button', { className: 'tb-secondary', onClick: download }, t('flow.export')),
        h('p', { role: 'status' }, message))
    }

    function links(value) {
      return (value ?? '').split(/[,，\s]+/).filter(Boolean)
    }

    function projectFlow(tasks) {
      const byId = new Map(tasks.map(task => [task.id, task]))
      const owners = new Map()
      const pending = new Map()
      const conflicts = new Map()
      for (const task of tasks) {
        if (task.status !== 'doing') continue
        for (const file of task.files?.split('\n') ?? []) if (file) owners.set(file, task.id)
      }
      for (const task of tasks) {
        const queue = links(task.dependsOn)
        const seen = new Set()
        const missing = []
        while (queue.length) {
          const id = queue.pop()
          if (seen.has(id)) continue
          seen.add(id)
          const parent = byId.get(id)
          if (parent?.status !== 'done') missing.push(id)
          queue.push(...links(parent?.dependsOn))
        }
        pending.set(task.id, missing)
        const clashes = (task.files || '').split('\n').filter(f => owners.has(f) && owners.get(f) !== task.id)
        if (clashes.length && task.status !== 'done') conflicts.set(task.id, clashes.map(f => owners.get(f) + ' · ' + f).join(', '))
      }
      return { pending, conflicts, byId }
    }

    function TeamPanel({ tasks, sessions, flow, onChoose, onFind, onReload, target, t }) {
      const live = new Map(sessions.items.map(item => [item.id, item]))
      const rows = new Map(sessions.items.map(item => [item.id, []]))
      const add = (id, role, task) => {
        if (!id) return
        if (!rows.has(id)) rows.set(id, [])
        rows.get(id).push([role, task])
      }
      for (const task of tasks) {
        if (task.status === 'doing') add(task.run?.sessionId || task.dispatches?.at(-1)?.sessionId, t('v7.assigned'), task)
        if (task.status === 'todo') add(task.autoTarget, t('v7.queued'), task)
        if (task.status === 'review' && task.audit?.status === 'sent') add(task.audit.target, t('v7.reviews'), task)
      }
      const linked = tasks.filter(task => task.dependsOn)
      const chip = id => h('button', { type: 'button', className: 'tb-secondary', key: id,
        title: flow.byId.get(id)?.title, onClick: () => onFind(id) }, id + (flow.byId.get(id)?.status === 'done' ? ' ✓' : ''))
      return h('details', { className: 'tb-task tb-team' },
        h('summary', null, t('v7.team') + ' · ' + live.size + '   /   ' + t('v7.graph') + ' · ' + linked.length),
        h('button', { type: 'button', className: 'tb-secondary', disabled: sessions.refreshing, onClick: onReload }, t('compose.reload')),
        [...rows].map(([id, work]) => {
          const item = live.get(id)
          return h('div', { key: id, className: 'tb-teamRow' },
            h('strong', null, item ? sessionOptionLabel(item, t) : id.slice(-6) + ' · ' + t('v7.offline')),
            h('button', { type: 'button', className: 'tb-secondary', disabled: !item || id === target,
              onClick: () => onChoose(id) }, id === target ? t('v7.selected') : t('v7.use')),
            item?.cwd ? h('small', { className: 'tb-hint' }, item.cwd) : null,
            work.map(([role, task]) => h('button', { key: task.id, type: 'button', className: 'tb-secondary',
              title: task.title, onClick: () => onFind(task.id) }, role + ' · ' + task.id)))
        }),
        linked.length ? h('h3', { className: 'tb-sectionTitle' }, t('v7.graph')) : null,
        linked.map(task => h('div', { className: 'tb-teamRow', key: task.id },
          links(task.dependsOn).map(chip), '→', chip(task.id), h('strong', null, task.title),
          flow.pending.get(task.id).length ? h('small', null, t('v7.waiting') + ' · ' + flow.pending.get(task.id).join(', ')) : null)))
    }

    function TaskEditForm({ task, projectTasks, sessions, edit, onChange, onSave, onCancel, t }) {
      const { draft, busy, error } = edit
      const changeCheck = (index, label) => onChange('checks', draft.checks.map((check, i) => i === index ? { ...check, label } : check))
      const field = (key, label, maxLength, multiline = false) => h('label', { className: 'tb-editField', key },
        h('span', { className: 'tb-label' }, t(label)),
        h(multiline ? 'textarea' : 'input', {
          className: 'tb-input',
          value: draft[key],
          maxLength,
          rows: multiline ? 3 : undefined,
          required: key === 'title',
          disabled: busy,
          onChange: (event) => onChange(key, event.target.value),
        }))

      return h('form', {
        className: 'tb-subpanel tb-edit',
        'aria-label': `${t('task.edit')} · ${task.id}`,
        onSubmit: (event) => { event.preventDefault(); onSave() },
      },
      field('title', 'task.createPlaceholder', 200),
      h('div', { className: 'tb-editRoles' },
        field('commander', 'roles.commander', 64),
        field('executor', 'roles.executor', 64),
        field('reviewer', 'roles.reviewer', 64)),
      h('fieldset', { className: 'tb-links', disabled: busy },
        h('legend', null, t('v7.links')),
        projectTasks.filter(other => other.id !== task.id).map(other => h('label', { key: other.id },
          h('input', { type: 'checkbox', checked: links(draft.dependsOn).includes(other.id), onChange: event => {
            const ids = new Set(links(draft.dependsOn))
            if (event.target.checked) ids.add(other.id)
            else ids.delete(other.id)
            onChange('dependsOn', [...ids].join(', '))
          } }), ' ' + other.id + ' · ' + other.title))),
      field('files', 'v7.files', 4000, true),
      h('p', { className: 'tb-hint' }, t('v7.pathHint')),
      ['autoTarget', 'reviewTarget'].map(key => h('label', { className: 'tb-editField', key },
        h('span', { className: 'tb-label' }, key === 'autoTarget' ? t('flow.autoTarget') : t('flow.reviewTarget')),
        h('select', { className: 'tb-input', name: key, value: draft[key], disabled: busy, onChange: e => onChange(key, e.target.value) },
          h('option', { value: '' }, t('flow.off')),
          draft[key] && !sessions.items.some(item => item.id === draft[key]) ? h('option', { value: draft[key] }, draft[key]) : null,
          sessions.items.map(item => h('option', { key: item.id, value: item.id }, sessionOptionLabel(item, t)))))),
      h('label', { className: 'tb-editField' }, t('v7.rework'),
        h('select', { name: 'reworkLimit', className: 'tb-input', disabled: busy, value: draft.reworkLimit,
          onChange: e => onChange('reworkLimit', e.target.value) },
          h('option', { value: '' }, t('flow.off')), h('option', { value: '1' }, '1'), h('option', { value: '2' }, '2'))),
      field('note', 'task.note', 4000, true),
      h('fieldset', { className: 'tb-editChecks', disabled: busy },
        h('legend', { className: 'tb-label' }, t('task.checks')),
        draft.checks.map((check, index) => h('div', { className: 'tb-editCheck', key: check.id ?? index },
          h('textarea', {
            className: 'tb-input',
            rows: 1,
            required: true,
            maxLength: 500,
            value: check.label,
            'aria-label': `${t('task.checks')} ${index + 1}`,
            onChange: (event) => changeCheck(index, event.target.value),
          }),
          h('button', {
            type: 'button',
            className: 'tb-secondary',
            'aria-label': `${t('task.removeCheck')} ${index + 1}`,
            onClick: () => onChange('checks', draft.checks.filter((_, i) => i !== index)),
          }, t('task.removeCheck')))),
        h('div', null, h('button', {
          type: 'button',
          className: 'tb-secondary',
          onClick: () => onChange('checks', [...draft.checks, { id: null, label: '' }]),
        }, t('task.addCheck')))),
      error === null ? null : h('p', { className: 'tb-error', role: 'alert' }, `${t('error.edit')}${error}`),
      h('div', { className: 'tb-panelRow' },
        h('button', {
          type: 'submit',
          className: 'tb-primary',
          disabled: busy || draft.title.trim() === '' || draft.checks.some((check) => check.label.trim() === ''),
        }, busy ? t('action.saving') : t('action.save')),
        h('button', { type: 'button', className: 'tb-secondary', disabled: busy, onClick: onCancel }, t('action.cancel'))))
    }

    function flowStatus(status, t) {
      return { pending: t('flow.pending'), failed: t('flow.failed'), sent: t('flow.sent'),
        invalid: t('event.invalid'), pass: t('flow.pass'), changes: t('flow.changes') }[status] ?? status
    }

    function activity(task) {
      const since = task.agentAt || (task.awaitingAck && task.dispatches?.at(-1)?.at)
      const minutes = since ? Math.floor((Date.now() - Date.parse(since)) / 60000) : 0
      return { minutes, stale: task.status === 'doing' && minutes >= 15 }
    }

    function TaskHistory({ task, t }) {
      const events = task.history ?? []
      if (!events.length) return null
      return h('details', { className: 'tb-history' },
        h('summary', null, t('event.history') + ' · ' + events.length),
        h('ol', null, events.slice().reverse().map((event, i) => {
          const snapshot = event.snapshot
          return h('li', { key: events.length - i },
            h('time', { dateTime: event.at }, new Date(event.at).toLocaleString()),
            h('strong', null, ' · ' + t(`event.${event.type}`)),
            event.runId ? h('code', { title: event.runId }, ' · ' + event.runId.slice(0, 8)) : null,
            event.detail ? h('div', null, event.detail) : null,
            snapshot ? h('details', null,
              h('summary', null, t('event.snapshot') + ' · ' + snapshot.title),
              h('div', null, snapshot.note),
              snapshot.checks.map(c => h('div', { key: c.id }, '✓ ' + c.label)),
              snapshot.audit ? h('div', null, snapshot.audit.target + ' · ' + snapshot.audit.evidence) : null,
              snapshot.run ? h('code', null, snapshot.run.sessionId + ' · ' + snapshot.run.id) : null) : null)
        })))
    }

    function TaskCard({ task, projectTasks, clash, missingParents, onAudit, waiting, blocked, edit, onOpenEdit, onEditChange, onEditSave, onEditCancel, dispatch, sessions, onCycle, onToggleCheck, busyCheck, onOpenDispatch, onDispatchClose, onDispatchTarget, onDispatchNote, onDispatchSubmit, t }) {
      const checks = Array.isArray(task.checks) ? task.checks : []
      const progress = task.progress ?? { passed: 0, total: 0 }
      const locked = task.status === 'done'
      const missing = !checks.length || !task.note?.trim()
      const { minutes, stale } = activity(task)
      const label = locked ? 'DONE · ' + t('event.reopen') : task.status === 'review' ? t('task.review') : task.awaitingAck && task.status === 'doing' ? t('task.sent') : STATUS_TEXT[task.status]
      const meta = [
        [t('event.run'), task.run?.id?.slice(0, 8)],
        [t('flow.autoTarget'), task.autoTarget],
        [t('flow.reviewTarget'), task.reviewTarget],
        [t('task.depends'), task.dependsOn],
        [t('v7.files'), task.files],
        [t('event.rework'), task.reworkLimit ? (task.reworkCount || 0) + '/' + task.reworkLimit : ''],
        [t('task.report'), task.agentAt ? new Date(task.agentAt).toLocaleString() : ''],
        [t('roles.commander'), task.commander],
        [t('roles.executor'), task.executor],
        [t('roles.reviewer'), task.reviewer],
        [t('task.progress'), `${progress.passed ?? 0}/${progress.total ?? 0}`],
      ].filter(([, value]) => typeof value === 'string' && value !== '')
      const dispatches = Array.isArray(task.dispatches) ? task.dispatches : []
      const lastDispatch = dispatches.length === 0 ? null : dispatches[dispatches.length - 1]
      const dispatchLabel = lastDispatch === null
        ? ''
        : `${t('dispatch.recorded')} · ${lastDispatch.sessionTitle || t('session.untitled')}${clockOf(lastDispatch.at) === '' ? '' : ` · ${clockOf(lastDispatch.at)}`}`
      return h('article', { className: 'tb-task', 'data-task': task.id, 'data-blocked': blocked ? 'true' : 'false' },
        h('div', { className: 'tb-taskHead' },
          h('span', { className: 'tb-taskId' }, task.id),
          h('h3', { className: 'tb-taskTitle' }, task.title),
          h('button', {
            type: 'button',
            className: 'tb-status',
            'data-status': task.status,
            title: t('task.toggle'),
            disabled: task.status === 'review' || (task.status === 'todo' && !!clash) || (!locked && waiting) || task.awaitingAck === true,
            'aria-label': `${t('task.toggle')} · ${label ?? 'TODO'}`,
            onClick: () => onCycle(task),
          }, label ?? 'TODO'),
          task.status === 'review' ? h('button', { type: 'button', className: 'tb-primary', disabled: waiting || blocked || missing || checks.some(c => !c.ok) || progress.passed < progress.total || Boolean(task.reviewTarget && task.audit?.status !== 'pass'), onClick: () => onCycle(task) }, t('task.approve')) : null,
          task.status === 'review' || task.status === 'doing' ? h('button', { type: 'button', className: 'tb-secondary', onClick: () => onCycle(task, 'todo') }, t('task.back')) : null,
          stale ? h('span', { className: 'tb-blocked' }, t('task.stale') + ' · ' + minutes + ' ' + t('task.min')) : null,
          waiting ? h('span', { className: 'tb-blocked' }, t('task.waiting') + ' · ' + missingParents.join(', ')) : !clash && task.dependsOn && task.status === 'todo' ? h('span', { className: 'tb-label' }, t('task.ready')) : null,
          blocked ? h('span', { className: 'tb-blocked', title: t('task.blockedTitle') }, t('task.blocked')) : null,
          locked || edit ? null : h('button', {
            type: 'button',
            className: 'tb-secondary',
            'aria-label': `${t('task.edit')} · ${task.id}`,
            onClick: () => onOpenEdit(task),
          }, t('task.edit')),
          h('button', {
            type: 'button',
            className: 'tb-go',
            title: t('task.goTitle'),
            'aria-label': `${t('task.goTitle')} · ${task.id}`,
            disabled: locked || !!clash || task.status === 'review' || waiting || dispatch !== null && dispatch !== undefined && dispatch.busy === true,
            onClick: () => onOpenDispatch(task),
          }, t('task.go'))),
        meta.length === 0 ? null : h('div', { className: 'tb-meta' },
          meta.map(([label, value]) => h('span', { key: label }, `${label} · ${value}`))),
        lastDispatch === null
          ? null
          : h('p', { className: 'tb-delivery', 'data-status': lastDispatch.status === 'sent' ? 'sent' : 'failed' },
            h('span', { className: 'tb-deliveryText' }, dispatchLabel)),
        checks.length === 0
          ? h('p', { className: 'tb-meta' }, t('task.emptyChecks'))
          : h('ul', { className: 'tb-checks' }, checks.map((check, index) => {
            const busyKey = `${task.id}:${check.id}`
            return h('li', {
              key: check.id ?? index,
              'data-ok': check.ok === true ? 'true' : 'false',
            },
            h('button', {
              type: 'button',
              className: 'tb-check',
              'aria-pressed': check.ok === true ? 'true' : 'false',
              'aria-busy': busyCheck === busyKey ? 'true' : 'false',
              disabled: locked || busyCheck === busyKey || typeof check.id !== 'string',
              onClick: () => onToggleCheck(task.id, check.id, check.ok !== true),
            },
            h('span', { className: 'tb-checkMark', 'aria-hidden': true }, check.ok === true ? '●' : '○'),
            h('span', { className: 'tb-checkLabel' }, check.label)))
          })),
        typeof task.note === 'string' && task.note !== '' ? h('p', { className: 'tb-note' }, task.note) : null,
        task.status === 'review' && missing ? h('p', { className: 'tb-hint' }, t('event.missing')) : null,
        clash ? h('p', { role: 'alert', className: 'tb-note' }, t('v7.conflicts') + ' · ' + clash + ' · ' + t('v7.action')) : null,
        task.reworkPause ? h('p', { role: 'status' }, t('event.paused') + ' · ' + t(`v7.${task.reworkPause}`)) : null,
        h(TaskHistory, { task, t }),
        task.automation && task.automation.status !== 'sent' ? h('p', { role: 'alert' }, t('flow.autoTarget') + ' · ' + flowStatus(task.automation.status, t) + ' ' + (task.automation.error ?? '')) : null,
        task.audit ? h('p', { className: 'tb-note' }, t('flow.reviewTarget') + ' · ' + flowStatus(task.audit.status, t) + ' ' + (task.audit.evidence || task.audit.error || '')) : null,
        canRequest(task)
          ? h('button', { className: 'tb-secondary', onClick: () => onAudit(task) }, task.audit ? t('verify.retry') : t('flow.request')) : null,
        edit ? h(TaskEditForm, {
          projectTasks,
          sessions,
          task,
          edit,
          onChange: (key, value) => onEditChange(task.id, key, value),
          onSave: () => onEditSave(task),
          onCancel: () => onEditCancel(task.id),
          t,
        }) : null,
        dispatch === null || dispatch === undefined
          ? null
          : h(DispatchPanel, {
            task,
            sessions,
            target: dispatch.target,
            targetLost: dispatch.targetLost,
            note: dispatch.note,
            busy: dispatch.busy,
            error: dispatch.error,
            onChangeTarget: onDispatchTarget,
            onChangeNote: onDispatchNote,
            onSubmit: onDispatchSubmit,
            onCancel: onDispatchClose,
            t,
          }))
    }

    const modeKey = 'dsh-team-board:mode'
    function preferredMode() {
      try { return window.localStorage.getItem(modeKey) === 'pro' ? 'pro' : 'simple' }
      catch { return 'simple' }
    }

    function TeamBoardPage(props) {
      const call = props.call
      const t = typeof props.t === 'function' ? props.t : (key) => key
      const [snapshot, setSnapshot] = React.useState({ phase: 'loading', board: null, error: null })
      const [drafts, setDrafts] = React.useState({})
      const [submitting, setSubmitting] = React.useState('')
      const [notice, setNotice] = React.useState(null)
      const [refreshing, setRefreshing] = React.useState(false)
      const [selectedProjectId, setSelectedProjectId] = React.useState(null)
      const [checkBusy, setCheckBusy] = React.useState('')
      const [projectFormOpen, setProjectFormOpen] = React.useState(false)
      const [projectName, setProjectName] = React.useState('')
      const [projectBusy, setProjectBusy] = React.useState(false)
      const [taskFormOpen, setTaskFormOpen] = React.useState(false)
      const [taskTitle, setTaskTitle] = React.useState('')
      const [taskBusy, setTaskBusy] = React.useState(false)
      const [taskEdits, setTaskEdits] = React.useState({})
      const [sessionsState, setSessionsState] = React.useState({ phase: 'idle', items: [], error: null, refreshing: false, unavailable: false })
      const [dispatch, setDispatch] = React.useState(null)
      const [compose, setCompose] = React.useState({ target: '', text: '', busy: false, status: null })
      const [retry, setRetry] = React.useState({ id: '', busy: false })
      const [quickDrafts, setQuickDrafts] = React.useState({})
      const [quickBusy, setQuickBusy] = React.useState(false)
      const [columns, setColumns] = React.useState(false)
      const [mismatch, setMismatch] = React.useState(false)
      const [taskFilter, setTaskFilter] = React.useState({ query: '', status: 'all' })
      const [mode, setMode] = React.useState(preferredMode)
      const [sentProject, setSentProject] = React.useState('')
      const simple = mode === 'simple'
      const changeMode = next => {
        setMode(next)
        try { window.localStorage.setItem(modeKey, next) } catch {}
      }
      const quickSending = React.useRef(false)
      const live = React.useRef(true)
      const busy = React.useRef(false)
      const sessionLoadSeq = React.useRef(0)
      const deliveryIds = React.useRef(new Map())
      const deliveryId = (method, payload) => {
        const key = JSON.stringify([method, payload])
        if (!deliveryIds.current.has(key)) {
          let saved
          try { saved = window.sessionStorage.getItem(`team-board:${key}`) } catch {}
          const id = saved || window.crypto.randomUUID()
          deliveryIds.current.set(key, id)
          try { window.sessionStorage.setItem(`team-board:${key}`, id) } catch {}
        }
        return { key, requestId: deliveryIds.current.get(key) }
      }
      const finishDelivery = (attempt) => {
        deliveryIds.current.delete(attempt.key)
        try { window.sessionStorage.removeItem(`team-board:${attempt.key}`) } catch {}
      }

      const acceptBoard = React.useCallback((board) => {
        if (board === null) return
        setSnapshot((previous) => {
          // A delayed poll or mutation response must not roll the board back.
          if ((previous.board?.revision ?? 0) > (board.revision ?? 0)) return previous
          return { phase: 'ready', board, error: null }
        })
      }, [])

      const load = React.useCallback(async (signal) => {
        if (busy.current) return
        busy.current = true
        setSnapshot((previous) => (previous.board === null ? { ...previous, phase: 'loading' } : previous))
        try {
          const value = await call('state', {}, signal)
          if (!live.current) return
          setMismatch(value?.hostVersion !== '0.9.2')
          acceptBoard(value?.board ?? null)
        } catch (error) {
          if (!live.current) return
          setSnapshot((previous) => ({
            phase: previous.board === null ? 'error' : 'ready',
            board: previous.board,
            error: error?.message ?? String(error),
          }))
        } finally {
          busy.current = false
        }
      }, [call, acceptBoard])

      const loadSessions = React.useCallback(async () => {
        const seq = sessionLoadSeq.current + 1
        sessionLoadSeq.current = seq
        setSessionsState((previous) => ({
          ...previous,
          // Keep the cached list usable while a refresh is in flight; only a
          // truly empty list shows the spinner state.
          phase: previous.items.length > 0 ? 'ready' : 'loading',
          refreshing: true,
          error: null,
        }))
        try {
          const value = await call('listSessions', {})
          if (!live.current || seq !== sessionLoadSeq.current) return
          const unavailable = value?.unavailable === true
          const items = !unavailable && Array.isArray(value?.sessions) ? value.sessions : []
          setSessionsState({
            phase: 'ready',
            items,
            error: null,
            refreshing: false,
            unavailable,
          })
          const ids = new Set(items.map((session) => session.id))
          const reconcileTarget = (previous) => {
            if (previous === null) return previous
            if (previous.target !== '') {
              return ids.has(previous.target) ? previous : { ...previous, target: '', targetLost: true }
            }
            const hasDraft = (previous.note ?? previous.text ?? previous.title ?? '').trim() !== ''
            if (items.length === 1 && !previous.targetLost && !hasDraft) return { ...previous, target: items[0].id }
            return previous
          }
          setCompose(reconcileTarget)
          setDispatch(reconcileTarget)
          setQuickDrafts((previous) => Object.fromEntries(Object.entries(previous).map(([id, draft]) => [id, reconcileTarget(draft)])))
        } catch (error) {
          if (!live.current || seq !== sessionLoadSeq.current) return
          setSessionsState((previous) => ({
            phase: previous.items.length > 0 ? 'ready' : 'error',
            items: previous.items,
            error: error?.message ?? String(error),
            refreshing: false,
            unavailable: previous.unavailable === true,
          }))
        }
      }, [call])

      React.useEffect(() => {
        live.current = true
        load()
        void loadSessions()
        let polls = 0
        const timer = window.setInterval(() => {
          void load()
          if (++polls % 5 === 0) void loadSessions()
        }, POLL_MS)
        const onFocus = () => { void load(); void loadSessions() }
        window.addEventListener('focus', onFocus)
        return () => {
          live.current = false
          window.clearInterval(timer)
          window.removeEventListener('focus', onFocus)
        }
      }, [load, loadSessions])

      React.useEffect(() => {
        if (selectedProjectId !== null) return
        const list = Array.isArray(snapshot.board?.projects) ? snapshot.board.projects : []
        const seed = list.find((entry) => entry.status === 'active') ?? list[0]
        if (seed !== undefined) setSelectedProjectId(seed.id)
      }, [selectedProjectId, snapshot.board])

      const refresh = async () => {
        setRefreshing(true)
        await Promise.all([load(), loadSessions()])
        if (live.current) setRefreshing(false)
      }

      const onDraft = (id, value) => {
        setDrafts((previous) => ({ ...previous, [id]: value }))
      }

      const submit = async (id) => {
        const answer = (drafts[id] ?? '').trim()
        if (answer === '' || submitting !== '') return
        setSubmitting(id)
        setNotice(null)
        try {
          const value = await call('answerDecision', { id, answer })
          if (!live.current) return
          setDrafts((previous) => {
            const next = { ...previous }
            delete next[id]
            return next
          })
          acceptBoard(value?.board ?? null)
          if (value?.warning) setNotice({ tone: 'error', message: value.warning })
        } catch (error) {
          if (live.current) setNotice({ tone: 'error', message: `${t('error.submit')}${error?.message ?? error}` })
        } finally {
          if (live.current) setSubmitting('')
        }
      }

      const cycleStatus = async (task, status = NEXT_STATUS[task.status] ?? 'todo') => {
        setNotice(null)
        try {
          const value = await call('setTaskStatus', { id: task.id, status, expectedAt: task.updatedAt })
          if (!live.current) return
          acceptBoard(value?.board ?? null)
        } catch (error) {
          if (live.current) setNotice({ tone: 'error', message: `${t('error.status')}${error?.message ?? error}` })
        }
      }

      const toggleCheck = async (taskId, checkId, ok) => {
        if (checkBusy !== '' || typeof checkId !== 'string') return
        const key = `${taskId}:${checkId}`
        setCheckBusy(key)
        setNotice(null)
        try {
          const value = await call('toggleCheck', { taskId, checkId, ok })
          if (!live.current) return
          acceptBoard(value?.board ?? null)
        } catch (error) {
          if (live.current) setNotice({ tone: 'error', message: `${t('error.check')}${error?.message ?? error}` })
          await load()
        } finally {
          if (live.current) setCheckBusy('')
        }
      }

      const submitProject = async () => {
        const name = projectName.trim()
        if (name === '' || projectBusy) return
        setProjectBusy(true)
        setNotice(null)
        try {
          const value = await call('createProject', { name })
          if (!live.current) return
          acceptBoard(value?.board ?? null)
          const created = value?.project
          if (created !== null && typeof created === 'object' && typeof created.id === 'string') {
            setSelectedProjectId(created.id)
          }
          setProjectName('')
          setProjectFormOpen(false)
        } catch (error) {
          if (live.current) setNotice({ tone: 'error', message: `${t('error.project')}${error?.message ?? error}` })
        } finally {
          if (live.current) setProjectBusy(false)
        }
      }

      const submitTask = async (projectId) => {
        const title = taskTitle.trim()
        if (title === '' || taskBusy || projectId === null || projectId === undefined) return
        setTaskBusy(true)
        setNotice(null)
        try {
          const value = await call('upsertTask', { projectId, title })
          if (!live.current) return
          acceptBoard(value?.board ?? null)
          setTaskTitle('')
          setTaskFormOpen(false)
        } catch (error) {
          if (live.current) setNotice({ tone: 'error', message: `${t('error.task')}${error?.message ?? error}` })
        } finally {
          if (live.current) setTaskBusy(false)
        }
      }

      const projectRecipient = (projectId) => {
        let latest
        for (const task of snapshot.board?.tasks ?? []) {
          if (task.projectId !== projectId) continue
          for (const delivery of task.dispatches ?? []) {
            if (delivery.status === 'sent' && (!latest || delivery.at >= latest.at)) latest = delivery
          }
        }
        return latest?.sessionId ?? ''
      }

      const initialTarget = (preferred) => {
        if (preferred !== '') {
          const lost = sessionsState.phase === 'ready' && !sessionsState.items.some((entry) => entry.id === preferred)
          return { target: lost ? '' : preferred, targetLost: lost }
        }
        return { target: sessionsState.items.length === 1 ? sessionsState.items[0].id : '', targetLost: false }
      }

      const submitQuickTask = async (projectId, draft) => {
        const title = draft.title.trim()
        if (quickSending.current || title === '' || !sessionsState.items.some((entry) => entry.id === draft.target)) return
        setSentProject('')
        quickSending.current = true
        setQuickBusy(true)
        // Pin this draft's recipient, including across refreshes and failures.
        setQuickDrafts((previous) => ({ ...previous, [projectId]: draft }))
        setNotice(null)
        try {
          const payload = { projectId, title, sessionId: draft.target }
          const attempt = deliveryId('createAndDispatch', payload)
          const value = await call('createAndDispatch', { ...payload, requestId: attempt.requestId })
          if (!value?.warning) finishDelivery(attempt)
          if (!live.current) return
          acceptBoard(value?.board ?? null)
          if (value?.warning) setNotice({ tone: 'error', message: value.warning })
          else {
            setSentProject(projectId)
            setQuickDrafts((previous) => ({ ...previous, [projectId]: { ...previous[projectId], title: '' } }))
          }
        } catch (error) {
          if (live.current) {
            setNotice({ tone: 'error', message: `${t('quick.error')}${error?.message ?? error}` })
            void load()
          }
        } finally {
          quickSending.current = false
          if (live.current) setQuickBusy(false)
        }
      }

      const openTaskEdit = (task) => {
        const original = {
          title: task.title,
          commander: task.commander ?? '',
          executor: task.executor ?? '',
          reviewer: task.reviewer ?? '',
          autoTarget: task.autoTarget ?? '',
          reviewTarget: task.reviewTarget ?? '',
          dependsOn: task.dependsOn ?? '',
          files: task.files ?? '',
          reworkLimit: task.reworkLimit ?? '',
          note: task.note ?? '',
          checks: (task.checks ?? []).map(({ id, label }) => ({ id, label })),
        }
        setTaskEdits((previous) => ({
          ...previous,
          [task.id]: { original, draft: original, busy: false, error: null },
        }))
      }

      const closeTaskEdit = (taskId) => {
        setTaskEdits((previous) => {
          const next = { ...previous }
          delete next[taskId]
          return next
        })
      }

      const changeTaskEdit = (taskId, key, value) => {
        setTaskEdits((previous) => {
          const edit = previous[taskId]
          return { ...previous, [taskId]: { ...edit, draft: { ...edit.draft, [key]: value }, error: null } }
        })
      }

      const saveTaskEdit = async (task) => {
        const edit = taskEdits[task.id]
        if (!edit || edit.busy || edit.draft.title.trim() === '') return
        const expected = {}
        const changes = {}
        for (const [key, value] of Object.entries(edit.draft)) {
          const original = edit.original[key]
          if (value === original) continue
          let trimmed
          if (key === 'checks') {
            const previousLabels = new Map(original.map(({ id, label }) => [id, label]))
            trimmed = value.map((check) => {
              const label = check.label.trim()
              return { id: previousLabels.get(check.id) === label ? check.id : null, label }
            })
            if (trimmed.some((check) => check.label === '')) return
            if (JSON.stringify(trimmed) === JSON.stringify(original)) continue
          } else {
            trimmed = value.trim()
            if (trimmed === original) continue
          }
          expected[key] = original
          changes[key] = trimmed
        }
        if (Object.keys(changes).length === 0) {
          closeTaskEdit(task.id)
          return
        }
        setTaskEdits((previous) => ({ ...previous, [task.id]: { ...edit, busy: true, error: null } }))
        try {
          const value = await call('upsertTask', { taskId: task.id, projectId: task.projectId, ...changes, expected })
          if (!live.current) return
          acceptBoard(value?.board ?? null)
          closeTaskEdit(task.id)
        } catch (error) {
          if (live.current) {
            setTaskEdits((previous) => ({
              ...previous,
              [task.id]: { ...edit, busy: false, error: error?.message ?? String(error) },
            }))
            void load()
          }
        }
      }

      const openDispatch = (task) => {
        const previous = Array.isArray(task.dispatches) && task.dispatches.length > 0
          ? task.dispatches[task.dispatches.length - 1].sessionId
          : ''
        setDispatch({ taskId: task.id, ...initialTarget(previous || projectRecipient(task.projectId)), note: '', busy: false, error: null })
        setNotice(null)
        void loadSessions()
      }

      const closeDispatch = () => setDispatch(null)

      const changeDispatchTarget = (value) => {
        setDispatch((previous) => (previous === null ? previous : { ...previous, target: value, targetLost: false }))
      }

      const changeDispatchNote = (value) => {
        setDispatch((previous) => (previous === null ? previous : { ...previous, note: value }))
      }

      const submitDispatch = async () => {
        if (dispatch === null || dispatch.busy) return
        const taskId = dispatch.taskId
        const sessionId = dispatch.target.trim()
        if (!sessionsState.items.some((session) => session.id === sessionId)) return
        setDispatch((previous) => (previous === null ? previous : { ...previous, busy: true, error: null }))
        setNotice(null)
        try {
          const payload = { taskId, sessionId, note: dispatch.note.trim() }
          const attempt = deliveryId('dispatchTask', payload)
          const value = await call('dispatchTask', { ...payload, requestId: attempt.requestId })
          if (!value?.warning) finishDelivery(attempt)
          if (!live.current) return
          acceptBoard(value?.board ?? null)
          if (value?.warning) setNotice({ tone: 'error', message: value.warning })
          // Another task's GO panel may have opened while this request was in
          // flight; only this task's panel may close.
          setDispatch((previous) => (previous !== null && previous.taskId === taskId ? null : previous))
        } catch (error) {
          if (live.current) {
            setDispatch((previous) => (previous !== null && previous.taskId === taskId
              ? { ...previous, busy: false, error: error?.message ?? String(error) }
              : previous))
          }
        }
      }

      const retryDecision = async (id) => {
        if (retry.busy) return
        setRetry({ id, busy: true })
        setNotice(null)
        try {
          const value = await call('deliverDecision', { id })
          if (!live.current) return
          acceptBoard(value?.board ?? null)
          if (value?.warning) setNotice({ tone: 'error', message: value.warning })
          const delivery = value?.delivery
          if (delivery?.status !== 'sent') {
            setNotice({
              tone: 'error',
              message: `${t('error.delivery')}${delivery?.error ?? t('delivery.missing')}`,
            })
          }
        } catch (error) {
          if (live.current) setNotice({ tone: 'error', message: `${t('error.delivery')}${error?.message ?? error}` })
        } finally {
          if (live.current) setRetry({ id: '', busy: false })
        }
      }

      const sendCompose = async () => {
        const sessionId = compose.target.trim()
        const body = compose.text.trim()
        if (body === '' || compose.busy || !sessionsState.items.some((session) => session.id === sessionId)) return
        setCompose((previous) => ({ ...previous, busy: true, status: null }))
        setNotice(null)
        try {
          const payload = { sessionId, text: body }
          const attempt = deliveryId('sendMessage', payload)
          const value = await call('sendMessage', { ...payload, requestId: attempt.requestId })
          if (!value?.warning) finishDelivery(attempt)
          if (!live.current) return
          acceptBoard(value?.board ?? null)
          if (value?.warning) setNotice({ tone: 'error', message: value.warning })
          const delivery = value?.delivery
          const label = delivery?.sessionTitle || t('session.untitled')
          const time = clockOf(delivery?.at)
          setCompose((previous) => ({
            ...previous,
            text: '',
            busy: false,
            status: {
              tone: 'sent',
              message: `${t('compose.sent')} · ${label}${time === '' ? '' : ` · ${time}`}`,
            },
          }))
        } catch (error) {
          if (live.current) {
            setCompose((previous) => ({
              ...previous,
              busy: false,
              status: { tone: 'error', message: `${t('error.compose')}${error?.message ?? error}` },
            }))
          }
        }
      }

      const dispatchForTask = (task) => (dispatch !== null && dispatch.taskId === task.id ? dispatch : null)

      const board = snapshot.board
      const allProjects = Array.isArray(board?.projects) ? board.projects : []
      const projects = allProjects.filter(p => !p.archivedAt)
      const decisions = Array.isArray(board?.decisions) ? board.decisions : []
      const tasks = Array.isArray(board?.tasks) ? board.tasks : []
      const project = projects.find((entry) => entry.id === selectedProjectId)
        ?? projects.find((entry) => entry.status === 'active')
        ?? projects[0]
        ?? null
      const projectDecisions = decisions.filter((entry) => project !== null && entry.projectId === project.id)
      const orderedDecisions = projectDecisions
        .map((entry, index) => ({ entry, index }))
        .sort((left, right) => {
          const leftOpen = left.entry.status === 'open' ? 0 : 1
          const rightOpen = right.entry.status === 'open' ? 0 : 1
          return leftOpen - rightOpen || left.index - right.index
        })
      const projectTasks = tasks.filter((entry) => project !== null && entry.projectId === project.id)
      const quickDraft = quickDrafts[project?.id] ?? { title: '', ...initialTarget(projectRecipient(project?.id)) }
      const openDecisions = projectDecisions.filter((entry) => entry.status === 'open')
      const activeProjects = projects.filter((entry) => entry.status === 'active')
      // A task is blocked while one of its open decisions still waits for a human.
      const blockedTaskIds = new Set(openDecisions
        .filter((entry) => typeof entry.taskId === 'string')
        .map((entry) => entry.taskId))
      const blockedCount = projectTasks.filter((entry) => blockedTaskIds.has(entry.id)).length
      const query = taskFilter.query.trim().toLowerCase()
      const filterActive = query !== '' || taskFilter.status !== 'all'
      const flow = projectFlow(projectTasks)
      const waiting = task => flow.pending.get(task.id).length > 0
      const priority = task => {
        if (blockedTaskIds.has(task.id)) return 0
        if (flow.conflicts.has(task.id) || activity(task).stale || ['pending', 'failed'].includes(task.automation?.status)) return 1
        if (task.status === 'review') return 2
        if (task.status === 'done') return 5
        return waiting(task) ? 4 : 3
      }
      const matchesFilter = (task) => {
        const state = task.awaitingAck && task.status === 'doing' ? 'sent' : task.status
        const matchesStatus = taskFilter.status === 'all' || taskFilter.status === state
          || (taskFilter.status === 'conflicts' && flow.conflicts.has(task.id))
          || (taskFilter.status === 'stale' && activity(task).stale)
          || (taskFilter.status === 'blocked' && blockedTaskIds.has(task.id))
        if (!matchesStatus) return false
        if (query === '') return true
        const labels = Array.isArray(task.checks) ? task.checks.map((check) => check.label) : []
        return [task.id, task.title, task.note, task.files, ...labels]
          .filter((value) => typeof value === 'string')
          .join('\n').toLowerCase().includes(query)
      }
      const visibleTasks = projectTasks.filter(matchesFilter).sort((a, b) => priority(a) - priority(b))
      const summary = [
        t('v7.conflicts') + ' ' + flow.conflicts.size,
        t('task.review') + ' ' + projectTasks.filter(task => task.status === 'review').length,
        t('task.stale') + ' ' + projectTasks.filter(task => activity(task).stale).length,
        `${t('summary.projects')} ${projects.length}`,
        `${t('summary.active')} ${activeProjects.length}`,
        `${t('summary.decisions')} ${openDecisions.length}`,
        `${t('summary.blocked')} ${blockedCount}`,
      ].join(' · ')
      const errorMessage = notice !== null
        ? notice.message
        : snapshot.error !== null
          ? `${t('error.load')}${snapshot.error}`
          : null
      const updatedAt = typeof board?.updatedAt === 'string' ? new Date(board.updatedAt) : null

      if (snapshot.phase === 'loading' && board === null) {
        return h('div', { className: 'tb-page' },
          h('div', { className: 'tb-inner' },
            h('p', { className: 'tb-loading' }, t('state.loading'))))
      }

      if (snapshot.phase === 'error' && board === null) {
        return h('div', { className: 'tb-page' },
          h('div', { className: 'tb-inner' },
            h('p', { className: 'tb-error', role: 'alert' }, errorMessage),
            h('button', {
              type: 'button',
              className: 'tb-refresh',
              onClick: () => { void refresh() },
              disabled: refreshing,
            }, refreshing ? t('action.refreshing') : t('action.refresh'))))
      }

      const onAudit = async entry => {
        setNotice(null)
        try {
          const result = await call('requestAudit', { taskId: entry.id, expectedAt: entry.updatedAt })
          if (live.current) acceptBoard(result.board)
        } catch (error) {
          if (live.current) setNotice({ tone: 'error', message: error.message })
        }
      }
      const quickEntry = project === null ? null : h(QuickTaskForm, {
        simple, draft: quickDraft, sessions: sessionsState, busy: quickBusy,
        onTitle: (title) => { setSentProject(''); setQuickDrafts((previous) => ({ ...previous, [project.id]: { ...quickDraft, title } })) },
        onTarget: (target) => setQuickDrafts((previous) => ({ ...previous, [project.id]: { ...quickDraft, target, targetLost: false } })),
        onSubmit: () => { void submitQuickTask(project.id, quickDraft) },
        onReload: () => { void loadSessions() }, t,
      })
      const decisionCard = (entry, index) => h(DecisionCard, {
        key: entry.id,
        decision: entry,
        index,
        draft: drafts[entry.id],
        submitting: submitting === entry.id,
        onDraft,
        onSubmit: (id) => { void submit(id) },
        retryBusy: retry.busy && retry.id === entry.id,
        onRetry: (id) => { void retryDecision(id) },
        t,
      })
      const modeBar = h('div', { className: 'tb-mode' },
        h('strong', null, t('home.overview')),
        h('div', { className: 'tb-modeGroup' }, ['simple', 'pro'].map(value =>
          h('button', { key: value, type: 'button', className: 'tb-secondary',
            'aria-pressed': mode === value, onClick: () => changeMode(value) },
          value === 'simple' ? t('home.simple') : t('home.pro')))))
      if (simple) {
        const completed = projectTasks.filter(task => task.status === 'done').length
        const pending = projectTasks.filter(task => task.status !== 'done')
        const hasResults = completed > 0 || pending.some(task => task.status === 'review')
        return h('div', { className: 'tb-page' },
          h('main', { className: 'tb-home' }, modeBar,
            mismatch ? h('p', { role: 'alert' }, t('v8.version')) : null,
            errorMessage ? h('p', { className: 'tb-error', role: 'alert' }, errorMessage) : null,
            project && h('div', { className: 'tb-projectPick' },
              h('span', { className: 'tb-label' }, t('home.pick')),
              h('select', { className: 'tb-select', 'aria-label': t('home.pick'), value: project.id,
                disabled: projectBusy || quickBusy, onChange: e => { setSelectedProjectId(e.target.value); setNotice(null) } },
              projects.map(p => h('option', { key: p.id, value: p.id }, p.name))),
              h('button', { className: 'tb-secondary', disabled: projectBusy || quickBusy,
                onClick: () => setProjectFormOpen(true) }, t('home.create'))),
            !project || projectFormOpen ? h('form', { className: 'tb-task',
              onSubmit: e => { e.preventDefault(); void submitProject() } },
              !project && h('h1', null, t('home.first')),
              h('div', { className: 'tb-panelRow' },
                h('input', { className: 'tb-input', value: projectName, maxLength: 120,
                  'aria-label': t('home.new'), placeholder: t('home.new'), disabled: projectBusy,
                  onChange: e => setProjectName(e.target.value) }),
                h('button', { type: 'submit', className: 'tb-primary', disabled: projectBusy || !projectName.trim() }, t('home.create')),
                project && h('button', { type: 'button', className: 'tb-secondary', disabled: projectBusy,
                  onClick: () => { setProjectFormOpen(false); setProjectName('') } }, t('action.cancel')))) : quickEntry,
            project && sentProject === project.id && h('p', { role: 'status' }, t('home.saved')),
            openDecisions.length > 0 && h('section', null,
              h('h2', { className: 'tb-sectionTitle' }, t('home.decide') + ' · ' + openDecisions.length),
              openDecisions.map(decisionCard)),
            project && h('section', { className: 'tb-task' },
              h('div', { className: 'tb-mode' },
                h('strong', null, t('home.progress') + ' · ' + completed + '/' + projectTasks.length),
                h('button', { className: 'tb-secondary', onClick: () => changeMode('pro') }, t('home.detail'))),
              projectTasks.length ? h('progress', { max: projectTasks.length, value: completed, 'aria-label': t('home.progress') })
                : h('p', { className: 'tb-hint' }, t('home.empty')),
              pending.map(task => h('div', { className: 'tb-line', key: task.id },
                h('span', null, task.title), h('span', null,
                  blockedTaskIds.has(task.id) ? t('home.decide') : task.awaitingAck ? t('home.waiting')
                    : task.status === 'review' ? t('home.review') : task.status === 'doing' ? t('results.doing') : t('results.todo'))))),
            hasResults && h(ProjectResults, { onAudit, key: project.id, simple, project, tasks: projectTasks,
              decisions: projectDecisions, t, approve: task => cycleStatus(task, 'done') })))
      }

      return h('div', { className: 'tb-page' },
        h('div', { className: 'tb-inner' },
          modeBar,
          h('header', { className: 'tb-head' },
            h('div', { className: 'tb-headMain' },
              h('h1', { className: 'tb-title' }, project?.name ?? t('page.title')),
              h('p', { className: 'tb-sub' }, summary),
              h('div', { className: 'tb-projectBar' },
                projects.length > 1
                  ? h('label', { className: 'tb-field' },
                    h('span', { className: 'tb-label' }, t('project.switch')),
                    h('select', {
                      className: 'tb-select',
                      value: project?.id ?? '',
                      onChange: (event) => setSelectedProjectId(event.target.value),
                    }, projects.map((entry) => h('option', { key: entry.id, value: entry.id }, entry.name))))
                  : null,
                projectFormOpen
                  ? h('div', { className: 'tb-inlineForm' },
                    h('input', {
                      type: 'text',
                      className: 'tb-input',
                      value: projectName,
                      placeholder: t('project.createPlaceholder'),
                      'aria-label': t('project.createPlaceholder'),
                      onChange: (event) => setProjectName(event.target.value),
                      onKeyDown: (event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          if (projectName.trim() !== '' && !projectBusy) void submitProject()
                        }
                      },
                    }),
                    h('button', {
                      type: 'button',
                      className: 'tb-primary',
                      disabled: projectBusy || projectName.trim() === '',
                      onClick: () => { void submitProject() },
                    }, projectBusy ? t('action.submitting') : t('action.create')),
                    h('button', {
                      type: 'button',
                      className: 'tb-secondary',
                      disabled: projectBusy,
                      onClick: () => { setProjectFormOpen(false); setProjectName('') },
                    }, t('action.cancel')))
                  : h('button', {
                    type: 'button',
                    className: 'tb-secondary',
                    onClick: () => setProjectFormOpen(true),
                  }, t('project.create')))),
            h('button', {
              type: 'button',
              className: 'tb-refresh',
              onClick: () => { void refresh() },
              disabled: refreshing,
            }, refreshing ? t('action.refreshing') : t('action.refresh'))),
          errorMessage === null ? null : h('p', { className: 'tb-error', role: 'alert' }, errorMessage),
          project === null ? null : h(ProjectResults, { onAudit, key: 'results-' + project.id, project, tasks: projectTasks, decisions: projectDecisions, t }),
          project === null ? null : h('section', { className: 'tb-goal' },
            h('div', { className: 'tb-goalRow' },
              h('span', { className: 'tb-label' }, t('section.goal')),
              h('p', { className: 'tb-goalText' }, rich(project.goal))),
            typeof project.currentTask === 'string' && project.currentTask !== ''
              ? h('div', { className: 'tb-goalRow' },
                h('span', { className: 'tb-label' }, t('section.currentTask')),
                h('span', { className: 'tb-mono' }, project.currentTask))
              : null),
          project === null ? null : h(TeamPanel, {
            tasks: projectTasks, sessions: sessionsState, flow, t, target: quickDraft.target,
            onReload: () => { void loadSessions() },
            onChoose: target => setQuickDrafts(previous => ({ ...previous, [project.id]: { ...quickDraft, target, targetLost: false } })),
            onFind: id => setTaskFilter({ query: id, status: 'all' }),
          }),
          mismatch ? h('p', { role: 'alert' }, t('v8.version')) : null,
          [project, ...allProjects.filter(p => p.archivedAt)].filter(Boolean).map(p =>
            h(ProjectTools, { key: p.id, project: p, board, tasks: p.archivedAt ? [] : projectTasks,
              call, acceptBoard, select: setSelectedProjectId, t })),
          project === null ? null : h(MemoryPanel, { key: project.id, project, tasks: projectTasks, decisions: projectDecisions, call, acceptBoard, t }),
          quickEntry,
          h('div', { className: 'tb-sectionHead' },
            h('h2', { className: 'tb-sectionTitle' }, t('section.decisions')),
            h('span', { className: 'tb-sectionCount' }, String(openDecisions.length))),
          orderedDecisions.length === 0
            ? emptyState(t('decision.empty'))
            : [
              h('p', { key: 'decision-hint', className: 'tb-hint' }, t('delivery.note')),
              ...orderedDecisions.map(({ entry }, index) => decisionCard(entry, index)),
            ],
          h('div', { className: 'tb-sectionHead' },
            h('h2', { className: 'tb-sectionTitle' }, t('section.tasks')),
            h('span', { className: 'tb-sectionCount' }, filterActive ? `${visibleTasks.length}/${projectTasks.length}` : String(projectTasks.length)),
            h('span', { className: 'tb-spacer' }),
            h('button', { className: 'tb-secondary', onClick: () => setColumns(!columns) }, columns ? t('v8.rows') : t('v8.columns')),
            project === null || taskFormOpen ? null : h('button', {
              type: 'button',
              className: 'tb-secondary',
              onClick: () => setTaskFormOpen(true),
            }, t('task.create'))),
          projectTasks.length === 0
            ? null
            : h('div', { className: 'tb-filters' },
              h('input', {
                type: 'search',
                className: 'tb-input',
                value: taskFilter.query,
                placeholder: t('filter.placeholder'),
                'aria-label': t('filter.search'),
                onChange: (event) => setTaskFilter((previous) => ({ ...previous, query: event.target.value })),
              }),
              h('select', {
                className: 'tb-select',
                value: taskFilter.status,
                'aria-label': t('filter.status'),
                onChange: (event) => setTaskFilter((previous) => ({ ...previous, status: event.target.value })),
              }, [
                ['all', t('filter.all')],
                ['blocked', t('filter.blocked')],
                ['todo', t('filter.todo')],
                ['sent', t('task.sent')],
                ['doing', t('filter.doing')],
                ['review', t('task.review')],
                ['stale', t('task.stale')],
                ['conflicts', t('v7.conflicts')],
                ['done', t('filter.done')],
              ].map(([value, label]) => h('option', { key: value, value }, label))),
              filterActive ? h('button', {
                type: 'button',
                className: 'tb-secondary',
                onClick: () => setTaskFilter({ query: '', status: 'all' }),
              }, t('filter.clear')) : null),
          taskFormOpen
            ? h('div', { className: 'tb-inlineForm tb-taskForm' },
              h('input', {
                type: 'text',
                className: 'tb-input',
                value: taskTitle,
                placeholder: t('task.createPlaceholder'),
                'aria-label': t('task.createPlaceholder'),
                onChange: (event) => setTaskTitle(event.target.value),
                onKeyDown: (event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    if (taskTitle.trim() !== '' && !taskBusy) void submitTask(project?.id)
                  }
                },
              }),
              h('button', {
                type: 'button',
                className: 'tb-primary',
                disabled: taskBusy || taskTitle.trim() === '',
                onClick: () => { void submitTask(project?.id) },
              }, taskBusy ? t('action.submitting') : t('action.create')),
              h('button', {
                type: 'button',
                className: 'tb-secondary',
                disabled: taskBusy,
                onClick: () => { setTaskFormOpen(false); setTaskTitle('') },
              }, t('action.cancel')))
            : null,
          projectTasks.length === 0
            ? emptyState(t('task.empty'))
            : visibleTasks.length === 0
              ? emptyState(t('task.filterEmpty'))
              : taskLayout(visibleTasks, (task) => h(TaskCard, {
                key: task.id,
                task,
                onAudit,
                projectTasks, clash: flow.conflicts.get(task.id), missingParents: flow.pending.get(task.id),
                waiting: waiting(task),
                blocked: blockedTaskIds.has(task.id),
                edit: taskEdits[task.id],
                onOpenEdit: openTaskEdit,
                onEditChange: changeTaskEdit,
                onEditSave: (entry) => { void saveTaskEdit(entry) },
                onEditCancel: closeTaskEdit,
                dispatch: dispatchForTask(task),
                sessions: sessionsState,
                onCycle: (entry, status) => { void cycleStatus(entry, status) },
                onToggleCheck: (taskId, checkId, ok) => { void toggleCheck(taskId, checkId, ok) },
                busyCheck: checkBusy,
                onOpenDispatch: openDispatch,
                onDispatchClose: closeDispatch,
                onDispatchTarget: changeDispatchTarget,
                onDispatchNote: changeDispatchNote,
                onDispatchSubmit: () => { void submitDispatch() },
                t,
              }), columns, t),
          h(ComposePanel, {
            sessions: sessionsState,
            target: compose.target,
            targetLost: compose.targetLost,
            text: compose.text,
            busy: compose.busy,
            status: compose.status,
            onChangeTarget: (value) => setCompose((previous) => ({ ...previous, target: value, targetLost: false })),
            onChangeText: (value) => setCompose((previous) => ({ ...previous, text: value })),
            onSend: () => { void sendCompose() },
            onReload: () => { void loadSessions() },
            t,
          }),
          h('footer', { className: 'tb-foot' },
            updatedAt === null ? '' : `${t('state.updated')} ${updatedAt.toLocaleTimeString()}`)))
    }

    /* ---------------------------------------------------------------- */
    /* Plugin                                                           */
    /* ---------------------------------------------------------------- */

    return {
      inject: ['slots', 'connection', 'locale'],
      apply(ctx) {
        const translate = ctx.locale.bind(LOCALE_NS)
        const call = async (method, payload, signal) => {
          const result = await ctx.connection.rpc.call(
            '/api', ENDPOINT, { method, payload: payload ?? {} }, signal,
          )
          if (result?.ok !== true) throw new Error(result?.error?.message ?? 'Invalid team board response')
          return result.value
        }

        ctx.effect(() => ctx.locale.register(LOCALE_NS, { zh, en }), 'team-board: locale')
        ctx.effect(() => {
          const element = document.createElement('style')
          element.id = 'dsh-team-board-styles'
          element.textContent = CSS
          document.head.appendChild(element)
          return () => { element.remove() }
        }, 'team-board: styles')

        ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 20,
          label: () => translate('nav.label'),
          locale: LOCALE_NS,
        }, BoardGlyph)), 'team-board: sidebar entry')

        ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: LOCALE_NS,
          inject: () => ({ call, t: translate }),
        }, TeamBoardPage)), 'team-board: main page')
      },
    }
  },
})
