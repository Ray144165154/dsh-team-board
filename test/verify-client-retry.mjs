/** Execute the real Client handlers with a minimal hook runtime, without a browser. */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'

const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
const storage = new Map()
const sessionStorage = {
  getItem: key => storage.get(key),
  setItem: (key, value) => storage.set(key, value),
  removeItem: key => storage.delete(key),
}
const board = {
  projects: [{ id: 'P-1', name: 'Test', status: 'active', goal: '' }], decisions: [],
  tasks: [{ id: 'T-1', projectId: 'P-1', title: 'Task', status: 'todo', checks: [] }],
}
let serial = 0
function page(call, rpcCall, initialBoard = board) {
  const hooks = []
  let cursor = 0
  const React = {
    createElement(type, props, ...children) { return { type, props: props ?? {}, children } },
    useState(initial) {
      const index = cursor++
      if (!(index in hooks)) hooks[index] = index === 0 ? { phase: 'ready', board: initialBoard, error: null } : initial
      return [hooks[index], value => { hooks[index] = typeof value === 'function' ? value(hooks[index]) : value }]
    },
    useRef(initial) {
      const index = cursor++
      return hooks[index] ??= { current: initial }
    },
    useCallback(fn) { return fn },
    useEffect() {},
  }
  let plugin, Component, injectedCall
  vm.runInNewContext(source, {
    window: { __ModuleLoader__: { load: config => { plugin = config.factory(() => React) } }, sessionStorage, crypto: { randomUUID: () => `client-${++serial}` } },
    document: {},
  })
  plugin.apply({
    locale: { bind: () => key => key },
    connection: { rpc: { call: rpcCall } },
    effect(fn, label) { if (label === 'team-board: main page') fn() },
    slots: { inject(_name, fn) { return fn() }, register(options, component) { Component = component; injectedCall = options.inject?.().call } },
  })
  function find(node, name) {
    if (!node || typeof node !== 'object') return undefined
    if (typeof name === 'function' ? name(node) : node.type?.name === name || node.props?.className === name) return node
    for (const child of (node.children ?? []).flat(Infinity)) {
      const result = find(child, name)
      if (result) return result
    }
  }
  const render = (name, ...inside) => {
    cursor = 0
    let node = find(Component({ call: call ?? injectedCall, t: key => key }), name)
    for (const selector of inside) node = node && find(node.type(node.props), selector)
    return node?.props
  }
  render.snapshot = () => hooks[0]
  return render
}
const flush = () => new Promise(resolve => setImmediate(resolve))
for (const method of ['sendMessage', 'dispatchTask']) {
  storage.clear()
  const requests = []
  let outcome = 'lost'
  const call = async (name, payload) => {
    if (name === 'listSessions') return { sessions: [{ id: 'live', title: 'Live' }] }
    assert.equal(name, method)
    requests.push(payload.requestId)
    if (outcome === 'lost') throw new Error('response lost')
    return { board, delivery: { status: 'sent' }, ...(outcome === 'warning' ? { warning: 'Check session' } : {}) }
  }
  let render = page(call)
  async function send() {
    if (method === 'sendMessage') {
      render('ComposePanel').onReload()
      await flush()
      render('ComposePanel').onChangeTarget('live')
      render('ComposePanel').onChangeText('hello')
      render('ComposePanel').onSend()
    } else {
      render('TaskCard').onOpenDispatch(board.tasks[0])
      await flush()
      render('TaskCard').onDispatchTarget('live')
      render('TaskCard').onDispatchSubmit()
    }
    await flush()
  }
  await send()
  await send()
  assert.equal(requests[0], requests[1], `${method}: retry reuses ID after a lost response`)
  render = page(call)
  outcome = 'warning'
  await send()
  assert.equal(requests[0], requests[2], `${method}: reload retains pending ID`)
  await send()
  assert.equal(requests[0], requests[3], `${method}: warning retains pending ID`)
  outcome = 'success'
  await send()
  await send()
  assert.notEqual(requests[4], requests[5], `${method}: confirmed success permits a new intentional send`)
  console.log(`  ok   ${method}: retry, reload, warning, and next intentional send`)
}
// Resolve real page-handler RPC promises in reverse order.
const pending = []
const render = page((method, payload) => {
  if (method === 'listSessions') return Promise.resolve({ sessions: [] })
  return new Promise(resolve => pending.push({ method, payload, resolve }))
})
const snapshot = (revision, status) => ({ board: { ...board, revision, updatedAt: '2026-11-11T00:00:00.000Z', tasks: [{ ...board.tasks[0], status }] } })
render('tb-refresh').onClick()
render('TaskCard').onCycle(board.tasks[0])
assert.equal(pending[0].method, 'state')
assert.equal(pending[1].method, 'setTaskStatus')
pending[1].resolve(snapshot(12, 'doing'))
await flush()
pending[0].resolve(snapshot(11, 'todo'))
await flush()
assert.equal(render('TaskCard').task.status, 'doing', 'old poll cannot undo a completed mutation')
assert.equal(render.snapshot().board.revision, 12, 'poll cannot lower snapshot revision')
console.log('  ok   delayed polling response cannot overwrite newer mutation')

render('TaskCard').onCycle({ ...board.tasks[0], status: 'todo' })
render('TaskCard').onCycle({ ...board.tasks[0], status: 'doing' })
pending[3].resolve(snapshot(14, 'done'))
await flush()
pending[2].resolve(snapshot(13, 'doing'))
await flush()
assert.equal(render('TaskCard').task.status, 'done', 'old mutation response cannot undo a newer mutation')
assert.equal(render.snapshot().board.revision, 14, 'same-timestamp updates are ordered by revision')
console.log('  ok   reversed mutation responses keep newest revision even with equal timestamps')

render('tb-refresh').onClick()
pending[4].resolve(snapshot(15, 'todo'))
await flush()
assert.equal(render('TaskCard').task.status, 'todo', 'newer poll still updates the board')
assert.equal(render.snapshot().board.revision, 15)
console.log('  ok   a newer poll still updates the board')
// Exercise the actual plugin boundary, not the page's already-unwrapped mock.
let rpcResult = { ok: true, value: snapshot(20, 'done') }
const boundary = page(undefined, async (path, endpoint, call) => {
  assert.equal(path, '/api')
  assert.equal(endpoint, 'dsh-team-board')
  return call.method === 'listSessions' ? { ok: true, value: { sessions: [] } } : rpcResult
})
boundary('tb-refresh').onClick()
await flush()
assert.equal(boundary('TaskCard').task.status, 'done', 'RPC success envelope is unwrapped before updating the page')
assert.equal(boundary.snapshot().board.revision, 20)
rpcResult = { ok: false, error: { message: 'host rejected request' } }
boundary('tb-refresh').onClick()
await flush()
assert.equal(boundary.snapshot().error, 'host rejected request', 'RPC errors reach the page')
rpcResult = {}
boundary('tb-refresh').onClick()
await flush()
assert.equal(boundary.snapshot().error, 'Invalid team board response', 'malformed RPC envelope is rejected')
console.log('  ok   real Client RPC boundary unwraps success and rejects Host / malformed errors')

// Exercise the actual click handlers, including refresh with only one different session left.
for (const method of ['sendMessage', 'dispatchTask']) {
  let sessions = [{ id: 'original' }, { id: 'other' }]
  const sent = []
  const draft = 'For the original session'
  const sender = page(async (name, payload) => {
    if (name === 'listSessions') return { sessions }
    assert.equal(name, method)
    sent.push(payload)
    return { board, delivery: { status: 'sent' } }
  })
  const messaging = method === 'sendMessage'
  const refreshSessions = async () => {
    sender('ComposePanel').onReload()
    await flush()
  }
  const panel = () => messaging ? sender('ComposePanel') : sender('TaskCard', 'DispatchPanel')
  await refreshSessions()
  if (!messaging) {
    sender('TaskCard').onOpenDispatch(board.tasks[0])
    await flush()
  }
  panel().onChangeTarget('original')
  if (messaging) panel().onChangeText(draft)
  else panel().onChangeNote(draft)
  await refreshSessions()
  assert.equal(panel().target, 'original', 'refresh keeps an available recipient')
  sessions = []
  await refreshSessions()
  assert.equal(panel().targetLost, true)
  assert.equal(panel()[messaging ? 'text' : 'note'], draft, 'draft survives removal of every session')
  const selector = node => node.type === 'select'
  const select = messaging ? sender('ComposePanel', selector) : sender('TaskCard', 'DispatchPanel', selector)
  assert.equal(select.disabled, true, 'draft remains visible while selection is unavailable')
  sessions = [{ id: 'other' }]
  await refreshSessions()
  await refreshSessions()
  assert.equal(panel().target, '', 'a sole replacement session is never selected for this draft')
  const submit = () => messaging ? panel().onSend() : panel().onSubmit()
  submit()
  assert.equal(sent.length, 0)
  panel().onChangeTarget('other')
  assert.equal(panel().targetLost, false)
  submit()
  await flush()
  assert.equal(sent[0].sessionId, 'other')
  assert.equal(sent[0][messaging ? 'text' : 'note'], draft)
  console.log(`  ok   ${method}: session removal preserves the draft and requires a new selection`)
}

const taskWithChecks = {
  ...board.tasks[0], title: 'Old', commander: 'Lead', reviewer: 'Reviewer', note: 'Keep this',
  checks: [{ id: 'a', label: 'Same', ok: false }, { id: 'b', label: 'Same', ok: true }],
}
const editBoard = { ...board, tasks: [taskWithChecks] }
const edits = []
let editFails = true
const editor = page(async (method, payload) => {
  if (method === 'state') return { board: editBoard }
  edits.push({ method, payload: JSON.parse(JSON.stringify(payload)) })
  if (method === 'upsertTask' && editFails) throw new Error('Concurrent edit')
  return { board: { ...editBoard, tasks: [{ ...taskWithChecks, title: payload.title ?? taskWithChecks.title }] } }
}, undefined, editBoard)
const checkButtons = []
editor('TaskCard', node => {
  if (node.props?.className === 'tb-check') checkButtons.push(node.props)
  return false
})
checkButtons[0].onClick()
await flush()
assert.deepEqual(edits.shift(), { method: 'toggleCheck', payload: { taskId: 'T-1', checkId: 'a', ok: true } })
checkButtons[1].onClick()
await flush()
assert.deepEqual(edits.shift(), { method: 'toggleCheck', payload: { taskId: 'T-1', checkId: 'b', ok: false } })

const openEditor = () => editor('TaskCard', node => node.props?.['aria-label'] === 'task.edit · T-1').onClick()
const editForm = (selector) => editor('TaskCard', 'TaskEditForm', selector)
const submitEdit = () => editForm(node => node.type === 'form').onSubmit({ preventDefault() {} })
openEditor()
assert.equal(editor('TaskCard').edit.draft.note, 'Keep this')
submitEdit()
assert.equal(edits.length, 0, 'saving unchanged fields does not write')
openEditor()
editForm(node => node.type === 'input' && node.props?.required).onChange({ target: { value: ' Updated ' } })
editForm(node => node.props?.['aria-label'] === 'task.removeCheck 1').onClick()
assert.equal(editor('TaskCard').edit.draft.checks[0].id, 'b', 'the correct duplicate item remains')
submitEdit()
await flush()
assert.equal(editor('TaskCard').edit.error, 'Concurrent edit')
assert.equal(editor('TaskCard').edit.draft.title, ' Updated ', 'a rejected save retains the draft')
assert.deepEqual(edits[0], {
  method: 'upsertTask',
  payload: {
    taskId: 'T-1', projectId: 'P-1', title: 'Updated', checks: [{ id: 'b', label: 'Same' }],
    expected: { title: 'Old', checks: [{ id: 'a', label: 'Same' }, { id: 'b', label: 'Same' }] },
  },
})
editFails = false
submitEdit()
await flush()
assert.equal(editor('TaskCard').task.title, 'Updated')
assert.equal(editor('TaskCard').edit, undefined)
openEditor()
editForm(node => node.type === 'button' && node.children.includes('action.cancel')).onClick()
assert.equal(editor('TaskCard').edit, undefined)
assert.equal(edits.length, 2, 'cancel leaves the task untouched')
console.log('  ok   checklist clicks send a stable ID and explicit state')
console.log('  ok   task editor keeps check identity, sends only changed fields, and handles rejection, save and cancel')
// Run the real quick-entry handlers: retry, saved recipients, and project isolation.
storage.clear()
let quickBoard = {
  ...board, revision: 1,
  projects: [...board.projects, { id: 'P-2', name: 'Second', status: 'active' }],
  tasks: [{ ...board.tasks[0], dispatches: [{ status: 'sent', sessionId: 'original', at: '2026-12-01T00:00:00.000Z' }] }],
}
let quickSessions = [{ id: 'original' }, { id: 'second' }]
let quickOutcome = 'lost'
const quickRequests = []
const quickCall = async (method, payload) => {
  if (method === 'listSessions') return { sessions: quickSessions }
  if (method === 'state') return { board: quickBoard }
  assert.equal(method, 'createAndDispatch')
  quickRequests.push(JSON.parse(JSON.stringify(payload)))
  if (quickOutcome === 'lost') throw new Error('response lost')
  quickBoard = {
    ...quickBoard, revision: quickBoard.revision + 1,
    tasks: [...quickBoard.tasks, {
      id: `T-quick-${quickRequests.length}`, projectId: payload.projectId, title: payload.title,
      status: 'doing', checks: [],
      dispatches: [{ status: 'sent', sessionId: payload.sessionId, at: new Date().toISOString() }],
    }],
  }
  return { board: quickBoard, delivery: { status: 'sent' }, ...(quickOutcome === 'warning' ? { warning: 'Check session' } : {}) }
}
let quickPage = page(quickCall, undefined, quickBoard)
const quickPanel = () => quickPage('QuickTaskForm')
quickPanel().onReload()
await flush()
assert.equal(quickPanel().draft.target, 'original', 'restores the selected project’s last successful recipient')
quickPanel().onTitle(' fix login ')
quickPanel().onTarget('second')
quickPanel().onSubmit()
quickPanel().onSubmit()
await flush()
assert.equal(quickRequests.length, 1, 'double click creates only one request')
assert.equal(quickPanel().draft.title, ' fix login ', 'failure retains the task description')
assert.equal(quickPanel().draft.target, 'second')
quickPanel().onSubmit()
await flush()
assert.equal(quickRequests[0].requestId, quickRequests[1].requestId, 'lost response retry reuses the create+dispatch request ID')
assert.equal(quickRequests[0].title, 'fix login')
assert.equal(quickRequests[0].projectId, 'P-1')
quickPage = page(quickCall, undefined, quickBoard)
quickPanel().onReload()
await flush()
quickPanel().onTitle(' fix login ')
quickPanel().onTarget('second')
quickOutcome = 'warning'
quickPanel().onSubmit()
await flush()
assert.equal(quickPanel().draft.title, ' fix login ', 'uncertain delivery keeps the draft for review')
assert.equal(quickRequests[0].requestId, quickRequests[2].requestId, 're-entering the same pending request after reload retains its ID')
quickOutcome = 'success'
quickPanel().onSubmit()
await flush()
assert.equal(quickPanel().draft.title, '', 'confirmed delivery clears only the submitted description')
assert.equal(quickPanel().draft.target, 'second', 'next task reuses the same recipient')
quickPage = page(quickCall, undefined, quickBoard)
quickPanel().onReload()
await flush()
assert.equal(quickPanel().draft.target, 'second', 'recipient also survives a page reload through dispatch history')
assert.equal(quickPage('TaskCard').dispatch, null)
quickPage('TaskCard').onOpenDispatch({ ...board.tasks[0], dispatches: [] })
await flush()
assert.equal(quickPage('TaskCard').dispatch.target, 'second', 'GO for an undispatched card reuses the project recipient')

quickPanel().onTitle('P1 draft')
const switchProject = id => quickPage(node => node.type === 'select').onChange({ target: { value: id } })
switchProject('P-2')
assert.equal(quickPanel().draft.title, '', 'another project does not inherit a draft')
assert.equal(quickPanel().draft.target, '', 'another project does not inherit a recipient')
quickPanel().onTitle('P2 draft')
quickPanel().onTarget('original')
switchProject('P-1')
assert.equal(quickPanel().draft.title, 'P1 draft')
assert.equal(quickPanel().draft.target, 'second')
quickSessions = []
quickPanel().onReload()
await flush()
assert.equal(quickPanel().draft.target, '')
assert.equal(quickPanel().draft.targetLost, true)
assert.equal(quickPanel().draft.title, 'P1 draft')
quickSessions = [{ id: 'replacement' }]
quickPanel().onReload()
await flush()
quickPanel().onReload()
await flush()
assert.equal(quickPanel().draft.target, '', 'a sole replacement is not selected for a retained quick-task draft')
const quickSent = quickRequests.length
quickPanel().onSubmit()
await flush()
assert.equal(quickRequests.length, quickSent, 'lost recipient blocks quick dispatch until explicit selection')
quickPanel().onTarget('replacement')
quickPanel().onSubmit()
await flush()
assert.equal(quickRequests.at(-1).sessionId, 'replacement')
assert.equal(quickRequests.at(-1).title, 'P1 draft')
assert.notEqual(quickRequests.at(-1).requestId, quickRequests[0].requestId, 'next intentional task receives a new ID')
switchProject('P-2')
assert.equal(quickPanel().draft.title, 'P2 draft', 'other project draft survives completion')
assert.equal(quickPanel().draft.targetLost, true, 'unavailable recipient is cleared in the other project too')
console.log('  ok   quick entry: combined submission, double click, retry ID, warning and successful reset')
console.log('  ok   project recipients: reload, GO defaults, isolated drafts and explicit reselection after session removal')
const approvedTask = { ...board.tasks[0], status: 'done', checks: [{ id: 'c', label: 'A', ok: true }],
  history: [{ type: 'approved', at: new Date().toISOString(), snapshot: { title: 'Task', note: 'snapshot result', checks: [] } }] }
const lockedPage = page(() => { throw new Error('unexpected RPC') }, undefined, { ...board, tasks: [approvedTask] })
assert.equal(lockedPage('TaskCard', 'tb-check').disabled, true)
assert.equal(lockedPage('TaskCard', 'tb-go').disabled, true)
assert.equal(lockedPage('TaskCard', node => node.props?.['aria-label'] === 'task.edit · T-1'), undefined)
assert.ok(lockedPage('TaskCard', 'TaskHistory', node => node.children?.includes('snapshot result')))
assert.equal(lockedPage('TaskCard', 'tb-status').disabled, false)
console.log('  ok   locked card disables changes, renders approval snapshot and permits reopening')

const workflowCalls = []
const workflow = page(async (method, payload) => {
  workflowCalls.push({ method, payload })
  return { board }
})
const panelField = selector => workflow('MemoryPanel', selector)
const upload = panelField(node => node.props?.type === 'file')
await upload.onChange({ target: { files: [{ size: 30, text: async () => '# Xuwen summary' }] } })
panelField('tb-primary').onClick()
await flush()
assert.equal(workflowCalls[0].method, 'saveMemory')
assert.equal(workflowCalls[0].payload.memory, '# Xuwen summary')
assert.equal(workflowCalls[0].payload.projectId, 'P-1')
workflow('TaskCard').onOpenEdit(board.tasks[0])
for (const [key, value] of [['autoTarget', 'worker'], ['reviewTarget', 'reviewer']]) {
  workflow('TaskCard', 'TaskEditForm', node => node.props?.name === key).onChange({ target: { value } })
}
workflow('TaskCard').onEditChange('T-1', 'dependsOn', 'T-2')
workflow('TaskCard').onEditSave(board.tasks[0])
await flush()
assert.equal(workflowCalls[1].payload.autoTarget, 'worker')
assert.equal(workflowCalls[1].payload.reviewTarget, 'reviewer')
assert.equal(workflowCalls[1].payload.dependsOn, 'T-2')
await workflow('TaskCard').onAudit({ id: 'T-1', updatedAt: 'stamp' })
assert.equal(workflowCalls[2].method, 'requestAudit')
assert.equal(workflowCalls[2].payload.expectedAt, 'stamp')
console.log('  ok   project memory import, scheduling, reviewer selection and review request')

// Blocked derivation and task filtering
const filterBoard = {
  projects: [{ id: 'P-1', name: 'Test', status: 'active', goal: '' }],
  decisions: [{ id: 'D-1', projectId: 'P-1', taskId: 'T-1', title: 'Q', status: 'open' }],
  tasks: [
    { id: 'T-1', projectId: 'P-1', title: 'Blocked task', status: 'todo', checks: [] },
    { id: 'T-2', projectId: 'P-1', title: 'Free task', status: 'todo', dependsOn: 'T-1', checks: [] },
    { id: 'T-3', projectId: 'P-1', title: 'Review', status: 'review' },
    { id: 'T-4', projectId: 'P-1', title: 'Sent', status: 'doing', awaitingAck: true, dispatches: [{ at: new Date().toISOString() }] },
    { id: 'T-5', projectId: 'P-1', title: 'Late', status: 'doing', agentAt: new Date(Date.now() - 16 * 60000).toISOString() },
  ],
  revision: 1,
}
const filterPage = page(() => { throw new Error('unexpected RPC') }, undefined, filterBoard)
assert.equal(filterPage('TaskCard').blocked, true, 'a task with an open decision is marked blocked')
assert.equal(filterPage('TaskCard').task.id, 'T-1', 'blocked tasks are listed first')
const searchInput = () => filterPage(node => node.type === 'input' && node.props?.['aria-label'] === 'filter.search')
searchInput().onChange({ target: { value: 'free' } })
assert.equal(filterPage('TaskCard').task.id, 'T-2', 'search narrows the task list')
assert.equal(filterPage('TaskCard').waiting, true)
searchInput().onChange({ target: { value: 'nothing' } })
assert.equal(filterPage('TaskCard'), undefined, 'search with no match hides every card')
searchInput().onChange({ target: { value: '' } })
const statusSelect = () => filterPage(node => node.type === 'select' && node.props?.['aria-label'] === 'filter.status')
for (const [value, id] of Object.entries({ review: 'T-3', sent: 'T-4', stale: 'T-5', doing: 'T-5' })) {
  statusSelect().onChange({ target: { value } })
  assert.equal(filterPage('TaskCard').task.id, id)
}
statusSelect().onChange({ target: { value: 'blocked' } })
assert.equal(filterPage('TaskCard').task.id, 'T-1', 'status filter keeps only blocked tasks')
statusSelect().onChange({ target: { value: 'done' } })
assert.equal(filterPage('TaskCard'), undefined, 'status filter with no match hides every card')
console.log('  ok   blocked tasks are flagged, sorted first, and reachable through search and status filters')


const plan = {
  ...board, tasks: [
    { ...board.tasks[0], id: 'T-A', status: 'doing', files: 'src/main.js', run: { sessionId: 'executor' } },
    { ...board.tasks[0], id: 'T-B', status: 'done' },
    { ...board.tasks[0], id: 'T-C', dependsOn: 'T-A, T-B', files: 'src/main.js' },
  ],
}
const overview = page(() => { throw new Error('unexpected RPC') }, undefined, plan)
const team = overview('TeamPanel')
assert.deepEqual([...team.flow.pending.get('T-C')], ['T-A'])
assert.match(team.flow.conflicts.get('T-C'), /T-A/)
assert.ok(overview('TeamPanel', node => node.children?.includes('T-B ✓')))
overview('TeamPanel', node => node.children?.includes('T-C')).onClick()
assert.equal(overview('TaskCard').task.id, 'T-C')
assert.equal(overview('TaskCard', 'tb-go').disabled, true)
overview('TaskCard').onOpenEdit(plan.tasks[2])
overview('TaskCard', 'TaskEditForm', node => node.props?.type === 'checkbox').onChange({ target: { checked: false } })
assert.equal(overview('TaskCard').edit.draft.dependsOn, 'T-B')
overview('TaskCard', 'TaskEditForm', node => node.props?.name === 'reworkLimit').onChange({ target: { value: '2' } })
assert.equal(overview('TaskCard').edit.draft.reworkLimit, '2')
console.log('  ok   dependency navigation, multi-select, conflicting GO and rework controls')
console.log('\nCLIENT RETRY / SNAPSHOT / RPC / EDITING / QUICK ENTRY CHECKS PASSED')
