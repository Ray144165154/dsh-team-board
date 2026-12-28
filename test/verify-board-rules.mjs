/** Multi-project routing, task validation and durable board revision checks. */
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import { verifyEvidence } from '../verification.js'
import path from 'node:path'

const home = await fs.mkdtemp(path.join(os.tmpdir(), 'team-board-rules-'))
process.env.DSH_HOME = home
const file = path.join(home, 'team-board', 'board.json')
let sequence = 0
const inbox = []
const agent = { session: { header: { id: 'worker', origin: 'user' } }, status: 'idle', followup: message => inbox.push(message) }
let checks = 0
function check(label, condition) {
  assert.ok(condition, label)
  checks++
  console.log(`  ok   ${label}`)
}
check('decimal equality is exact', verifyEvidence('', '0.1+0.2=0.3').equations === 1 && !verifyEvidence('', '0.1+0.2=0.3').issues.length)
check('chained equality and formatting', verifyEvidence('', '1) **163×27 = 16,300+9,780+489 = 4401**').issues.length === 2)
check('wrong worker arithmetic', verifyEvidence('2+2=5', 'ok').issues[0].source === 'result')
check('unsupported expression not verified', verifyEvidence('', '1/0=2').skipped === 1)
check('failed test and exit code', verifyEvidence('', '# fail 1\nexit code: 1').issues.length === 2)
check('inconsistent TAP totals', verifyEvidence('', '# tests 10\n# pass 8\n# fail 0').issues.length === 1)
check('passing TAP summary', !verifyEvidence('', '# tests 2\n# pass 2\n# fail 0\nexit code: 0').issues.length)
/** DSH 0.3 rejects a tool result that contains undefined (not lossless JSON). */
function losslessFailure(value, at = 'value', seen = new Set()) {
  if (value === undefined) return `${at} is undefined`
  if (typeof value === 'number') return Number.isFinite(value) && !Object.is(value, -0) ? null : `${at} is not a lossless number`
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return null
  if (typeof value !== 'object') return `${at} is ${typeof value}`
  if (seen.has(value)) return `${at} is circular`
  if (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype) return `${at} is not a plain object`
  seen.add(value)
  for (const key of Object.keys(value)) {
    const failure = losslessFailure(value[key], `${at}.${key}`, seen)
    if (failure !== null) return failure
  }
  seen.delete(value)
  return null
}
const strictTools = source => new Map([...source].map(([name, tool]) => [name, {
  ...tool,
  async execute(...args) {
    const value = await tool.execute(...args)
    const failure = losslessFailure(value)
    assert.equal(failure, null, `${name} returned lossless JSON: ${failure}`)
    return value
  },
}]))
async function host() {
  let route
  const tools = new Map()
  const { apply } = await import(`../index.js?rules=${++sequence}`)
  apply({
    effect(fn) { fn(); return () => {} },
    tools: { register(tool) { tools.set(tool.name, tool); return () => {} } },
    get: name => name === 'agents' ? { get: id => id === 'closed' ? undefined : agent } : undefined,
    connection: { fetch: { register(value) { route = value; return () => {} } } },
  })
  return {
    tools: strictTools(tools),
    async rpc(method, payload = {}) {
      const response = await route.fetch(new Request('http://localhost/api/dsh-team-board', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ type: 'client-request', rpcId: 'test', method: 'dsh-team-board', payload: { method, payload } }),
      }))
      return (await response.json()).result
    },
  }
}
try {
  let h = await host()
  const initial = (await h.rpc('state')).value.board
  check('new board has a revision', Number.isSafeInteger(initial.revision) && initial.revision > 0)
  const ask = args => h.tools.get('collab_decision_ask').execute(args, { agent })
  const legacy = await ask({ title: 'single project' })
  check('single-project default stays compatible', legacy.decision.projectId === 'P-1')
  const project = (await h.rpc('createProject', { name: 'Second' })).value.project
  const task = (await h.rpc('upsertTask', { projectId: project.id, title: 'Work' })).value.task
  await assert.rejects(() => ask({ title: 'ambiguous' }), /multiple projects/)
  check('unbound multi-project question is rejected', true)
  await h.rpc('dispatchTask', { taskId: task.id, sessionId: 'worker', requestId: 'dispatch-second' })
  const prompt = inbox.at(-1).content[0].text
  check('dispatch prompt includes exact task and project arguments', prompt.includes(JSON.stringify({ taskId: task.id, projectId: project.id })) && prompt.includes('collab_decision_ask'))
  const initialRun = (await h.rpc('state')).value.board.tasks.find(t => t.id === task.id).run.id
  const inferred = await ask({ runId: initialRun, title: 'question from executor' })
  check('omitted project is inferred from the session dispatch', inferred.decision.projectId === project.id && inferred.decision.taskId === task.id)
  const explicit = await ask({ runId: initialRun, title: 'linked question', taskId: task.id })
  check('taskId determines decision project', explicit.decision.taskId === task.id && explicit.decision.projectId === project.id)
  await assert.rejects(() => ask({ title: 'wrong project', taskId: task.id, projectId: 'P-1' }), /does not belong/)
  check('decision rejects mismatched task and project', true)
  await assert.rejects(() => ask({ title: 'missing task', taskId: 'missing' }), /unknown task/)
  check('decision rejects unknown task', true)
  await h.rpc('dispatchTask', { taskId: 'T-079', sessionId: 'worker', requestId: 'dispatch-other' })
  await assert.rejects(() => ask({ title: 'two possible tasks' }), /multiple active tasks/)
  check('multiple active dispatches require explicit context', true)
  const chosen = await ask({ title: 'explicit project', projectId: project.id })
  check('explicit project resolves ambiguous session without inventing a task', chosen.decision.projectId === project.id && chosen.decision.taskId === undefined)
  await h.rpc('setTaskStatus', { id: 'T-079', status: 'todo' })
  check('returned dispatch no longer makes routing ambiguous', (await ask({ runId: initialRun, title: 'remaining active task' })).decision.taskId === task.id)
  const updated = await h.rpc('upsertTask', { taskId: task.id, note: 'update without project' })
  check('task update keeps its existing project', updated.ok && updated.value.task.projectId === project.id)
  check('task update rejects another project', !(await h.rpc('upsertTask', { taskId: task.id, projectId: 'P-1', note: 'wrong' })).ok)

  const invalid = [
    { title: '   ' }, { taskId: task.id, title: '\n ' },
    { title: 'Count', progressPassed: 100, progressTotal: 1 },
    { title: 'Count', progressPassed: -1 }, { title: 'Count', progressTotal: 1.5 },
    { title: 'Count', progressTotal: '2' }, { title: 'Count', progressPassed: true },
    { title: 'Count', progressTotal: null }, { title: 'Count', progressTotal: Number.MAX_SAFE_INTEGER + 1 },
    { title: 'Checks', checks: 'oops' }, { title: 'Checks', doneChecks: {} },
  ]
  const before = (await h.rpc('state')).value.board
  for (const payload of invalid) {
    check(`invalid task rejected: ${JSON.stringify(payload)}`, !(await h.rpc('upsertTask', payload)).ok)
  }
  assert.deepEqual((await h.rpc('state')).value.board, before)
  check('invalid requests leave data and revision unchanged', true)
  const counted = (await h.rpc('upsertTask', { title: 'Manual progress', progressPassed: 1, progressTotal: 3 })).value.task
  check('valid manual progress remains supported', counted.progress.passed === 1 && counted.progress.total === 3)
  check('partial progress cannot lower total below passed', !(await h.rpc('upsertTask', { taskId: counted.id, progressTotal: 0 })).ok)
  const checklist = (await h.rpc('upsertTask', { title: 'Checklist', checks: ['A', 'B'], doneChecks: ['A'] })).value.task
  const override = (await h.rpc('upsertTask', { taskId: checklist.id, progressPassed: 100, progressTotal: 1 })).value.task
  check('existing checklist overrides manual progress', override.progress.passed === 1 && override.progress.total === 2)

  const concurrent = (await h.tools.get('collab_task_upsert').execute({ title: 'Concurrent checklist', checks: ['A', 'B', 'A'] }, { agent })).task
  const [firstA, itemB, secondA] = concurrent.checks.map((entry) => entry.id)
  check('duplicate labels receive distinct acceptance IDs', [firstA, itemB, secondA].every(Boolean)
    && new Set([firstA, itemB, secondA]).size === 3)
  const reordered = await h.tools.get('collab_task_upsert').execute({
    taskId: concurrent.id, runId: concurrent.run.id, checks: ['B', 'A', 'A'], doneChecks: ['B'],
  }, { agent })
  check('agent reordering retains acceptance IDs by label occurrence', reordered.task.checks
    .every((entry, index) => entry.id === [itemB, firstA, secondA][index]))
  const humanEdit = { taskId: concurrent.id, checkId: firstA, ok: true }
  const humanResults = await Promise.all([h.rpc('toggleCheck', humanEdit), h.rpc('toggleCheck', humanEdit)])
  for (const result of humanResults) {
    const changed = result.value.board.tasks.find((entry) => entry.id === concurrent.id)
    assert.deepEqual(changed.checks.map((entry) => entry.ok), [true, true, false])
    assert.deepEqual(changed.progress, { passed: 2, total: 3 })
  }
  check('repeated clicks after reordering update the intended item once', true)
  check('ID-based updates require a desired state', !(await h.rpc('toggleCheck', {
    taskId: concurrent.id, checkId: firstA,
  })).ok)
  const mixed = (await h.rpc('upsertTask', {
    taskId: concurrent.id, checks: ['A', { id: firstA, label: 'A' }, { id: itemB, label: 'B' }],
  })).value.task
  check('explicit IDs are reserved before matching implicit labels',
    mixed.checks[0].id === secondA && mixed.checks[1].id === firstA)
  const edited = (await h.rpc('upsertTask', {
    taskId: concurrent.id, checks: [{ id: null, label: 'A' }, { id: secondA, label: 'A' }, { id: itemB, label: 'B' }],
  })).value.task
  check('editor removes the specific duplicate and preserves the retained duplicate state',
    edited.checks[0].id !== firstA && edited.checks[0].ok === false
    && edited.checks[1].id === secondA && edited.checks[1].ok === false)
  const invalidIdEdit = await h.rpc('upsertTask', {
    taskId: concurrent.id, checks: [{ id: itemB, label: 'B' }, { id: itemB, label: 'B' }],
  })
  check('editor rejects repeated explicit IDs', !invalidIdEdit.ok && /repeated/.test(invalidIdEdit.error.message))
  const removedByEditor = await h.rpc('toggleCheck', humanEdit)
  check('editor replacement invalidates removed IDs', !removedByEditor.ok && /no longer exists/.test(removedByEditor.error.message))
  const shortened = await h.rpc('upsertTask', { taskId: concurrent.id, checks: ['B'] })
  const stale = await h.rpc('toggleCheck', { ...humanEdit, checkId: secondA })
  check('removed IDs fail without changing the updated checklist', !stale.ok
    && /no longer exists/.test(stale.error.message))
  assert.deepEqual((await h.rpc('state')).value.board, shortened.value.board)

  const working = await h.tools.get('collab_task_upsert').execute({
    title: 'Editable', checks: ['Keep', 'Remove'], note: 'Before edit',
  }, { agent })
  const [keep, remove] = working.task.checks
  const originalChecks = [keep, remove].map(({ id, label }) => ({ id, label }))
  await h.tools.get('collab_task_upsert').execute({ taskId: working.task.id, runId: working.task.run.id, doneChecks: ['Keep'], note: 'Agent note' }, { agent })
  const pageEdit = await h.rpc('upsertTask', {
    taskId: working.task.id, title: 'Edited', reviewer: 'Tester',
    checks: [{ id: keep.id, label: 'Keep' }, { id: null, label: 'New' }],
    expected: { title: 'Editable', reviewer: 'human', checks: originalChecks },
  })
  check('editing task details keeps an agent’s unrelated note and accepted checks', pageEdit.ok
    && pageEdit.value.task.title === 'Edited' && pageEdit.value.task.reviewer === 'Tester'
    && pageEdit.value.task.note === 'Agent note' && pageEdit.value.task.checks[0].ok === true
    && pageEdit.value.task.checks[1].label === 'New' && pageEdit.value.task.progress.passed === 1)
  const staleEdit = await h.rpc('upsertTask', {
    taskId: working.task.id, note: 'Stale note', expected: { note: 'Before edit' },
  })
  check('a conflicting edit of the same field leaves the newer value intact',
    !staleEdit.ok && /changed while/.test(staleEdit.error.message))
  const staleChecks = await h.rpc('upsertTask', {
    taskId: working.task.id, checks: [], expected: { checks: originalChecks },
  })
  check('editing stale checklist structure cannot remove the replacement items',
    !staleChecks.ok && /changed while/.test(staleChecks.error.message))
  assert.deepEqual((await h.rpc('state')).value.board, pageEdit.value.board)

  const saved = (await h.rpc('state')).value.board
  const disk = JSON.parse(await fs.readFile(file, 'utf8'))
  check('response revision matches persisted revision', saved.revision === disk.revision && saved.revision > initial.revision)
  h = await host()
  check('revision survives restart', (await h.rpc('state')).value.board.revision === saved.revision)
  const next = await h.rpc('setTaskStatus', { id: task.id, status: 'todo' })
  check('revision increments after restart', next.value.board.revision === saved.revision + 1)
  const writeFile = fs.writeFile
  fs.writeFile = async () => { throw new Error('disk full') }
  try { check('failed save reports error', !(await h.rpc('setTaskStatus', { id: task.id, status: 'doing' })).ok) }
  finally { fs.writeFile = writeFile }
  check('failed save does not advance cached revision', (await h.rpc('state')).value.board.revision === next.value.board.revision)
  const old = JSON.parse(await fs.readFile(file, 'utf8'))
  delete old.revision
  delete old.tasks.find(entry => entry.id === counted.id).progress
  const legacyTask = old.tasks.find((entry) => entry.id === concurrent.id)
  delete legacyTask.checks[0].id
  await fs.writeFile(file, JSON.stringify(old))
  h = await host()
  const legacyBoard = (await h.rpc('state')).value.board
  check('old board without revision loads as revision zero', legacyBoard.revision === 0)
  const legacyCheckId = legacyBoard.tasks.find((entry) => entry.id === concurrent.id).checks[0].id
  h = await host()
  const reloaded = (await h.rpc('state')).value.board.tasks.find((entry) => entry.id === concurrent.id)
  check('legacy acceptance IDs are usable and stable before the next save', typeof legacyCheckId === 'string'
    && legacyCheckId === reloaded.checks[0].id)
  check('old board receives revision on next save', (await h.rpc('setTaskStatus', { id: task.id, status: 'doing' })).value.board.revision === 1)
  const migrated = JSON.parse(await fs.readFile(file, 'utf8')).tasks.find((entry) => entry.id === concurrent.id)
  check('next save persists the legacy acceptance ID', migrated.checks[0].id === legacyCheckId)
  check('legacy task without progress remains editable', (await h.rpc('upsertTask', { taskId: counted.id, note: 'legacy update' })).value.task.progress.total === 0)
  const create = async (title, dependsOn) => (await h.rpc('upsertTask', { projectId: project.id, title, dependsOn })).value.task
  const first = await create('First')
  const second = await create('Second', first.id)
  const dispatch = id => h.rpc('dispatchTask', { taskId: id, sessionId: 'worker', requestId: 'chain-' + id })
  check('cycle rejected', !(await h.rpc('upsertTask', { taskId: first.id, dependsOn: second.id })).ok)
  check('cross-project link rejected', !(await h.rpc('upsertTask', { taskId: first.id, dependsOn: 'T-078' })).ok)
  const inboxBefore = inbox.length
  check('blocked dispatch sends nothing', !(await dispatch(second.id)).ok && inbox.length === inboxBefore)
  const assigned = (await dispatch(first.id)).value.task
  check('delivery awaits acknowledgement', assigned.awaitingAck)
  check('prompt includes run ID', inbox.at(-1).content[0].text.includes(assigned.run.id))
  const report = args => h.tools.get('collab_task_upsert').execute({ taskId: first.id, runId: assigned.run.id, ...args }, { agent })
  const ack = (await report({ status: 'doing' })).task
  check('agent acknowledgement recorded', ack.agentAt && !ack.awaitingAck)
  const review = (await report({ status: 'done', checks: ['test'], note: 'result-123' })).task
  check('agent completion requests review', review.status === 'review')
  const approve = expectedAt => h.rpc('setTaskStatus', { id: first.id, status: 'done', expectedAt })
  check('incomplete checks prevent approval', !(await approve(review.updatedAt)).ok)
  const ready = (await report({ doneChecks: ['test'] })).task
  check('stale approval rejected', !(await approve('stale')).ok)
  check('approved after checks', (await approve(ready.updatedAt)).ok)
  check('handoff includes result', (await dispatch(second.id)).ok && inbox.at(-1).content[0].text.includes('result-123'))
  const memory = { projectId: project.id, expected: '', memory: 'Project memory ABC' }
  check('project memory saved', (await h.rpc('saveMemory', memory)).ok)
  check('stale memory update rejected', !(await h.rpc('saveMemory', memory)).ok)
  const parent = await create('Approval')
  const child = await create('Automatic', parent.id)
  const lost = await create('Unavailable', parent.id)
  const configure = (taskId, autoTarget, reviewTarget) => h.rpc('upsertTask', { taskId, autoTarget, reviewTarget })
  check('same reviewer rejected', !(await configure(child.id, 'worker', 'worker')).ok)
  check('human configures automation', (await configure(child.id, 'worker', 'reviewer')).ok)
  await configure(lost.id, 'closed')
  const change = (id, status) => h.rpc('setTaskStatus', { id, status })
  await h.rpc('upsertTask', { taskId: parent.id, note: 'parent verified', checks: ['A'], doneChecks: ['A'] })
  await change(parent.id, 'doing')
  await change(parent.id, 'review')
  const startCount = inbox.length
  const accepted = await change(parent.id, 'done')
  const auto = accepted.value.board.tasks.find(t => t.id === child.id)
  check('scheduled once with memory', auto.awaitingAck && !auto.autoTarget && inbox.at(-1).content[0].text.includes(memory.memory))
  check('closed target keeps todo and failure', accepted.value.board.tasks.some(t => t.id === lost.id && t.status === 'todo' && t.automation.status === 'failed'))
  h = await host()
  await change(parent.id, 'done')
  check('restart does not repeat dispatch', inbox.length === startCount + 1)
  const update = (data, sender = agent) => h.tools.get('collab_task_upsert').execute({ taskId: child.id, runId: auto.run.id, ...data }, { agent: sender })
  const result = await update({ status: 'review', checks: ['B'], doneChecks: ['B'], note: 'works' })
  const reviewId = result.task.audit.id
  check('review routed separately', result.task.audit.target === 'reviewer' && inbox.at(-1).content[0].text.includes(reviewId))
  const evidence = { reviewId, verdict: 'pass', evidence: 'tested' }
  await assert.rejects(() => update(evidence), /Invalid reviewer/)
  check('no approval without report', !(await change(child.id, 'done')).ok)
  const reviewer = { session: { header: { id: 'reviewer', origin: 'user' } } }
  await update(evidence, reviewer)
  await update({ note: 'changed result' })
  check('edited result invalidates review', !(await change(child.id, 'done')).ok)
  await assert.rejects(() => update(evidence, reviewer), /outdated/)
  const revised = (await h.rpc('state')).value.board.tasks.find(t => t.id === child.id)
  const retry = await h.rpc('requestAudit', { taskId: child.id, expectedAt: revised.updatedAt })
  const newId = retry.value.board.tasks.find(t => t.id === child.id).audit.id
  const bad = await update({ ...evidence, reviewId: newId, evidence: '16300 + 9780 + 489 = 4401' }, reviewer)
  check('T-090 false pass intercepted', bad.task.audit.status === 'invalid' && bad.task.audit.verification.issues[0].expected === '26569')
  check('conflicting evidence blocks approval', !(await change(child.id, 'done')).ok)
  const requestAgain = task => h.rpc('requestAudit', { taskId: child.id, expectedAt: task.updatedAt })
  const pendingReview = (await requestAgain(bad.task)).value.board.tasks.find(t => t.id === child.id)
  check('pending requests cannot be repeated', !(await requestAgain(pendingReview)).ok)
  await assert.rejects(() => update({ ...evidence, reviewId: newId }, reviewer), /outdated/)
  const corrected = await update({ ...evidence, reviewId: pendingReview.audit.id, evidence: '27×(160+3)=4320+81=4401' }, reviewer)
  check('corrected pass', corrected.task.audit.status === 'pass' && corrected.task.audit.verification.equations === 2)
  const again = (await requestAgain(corrected.task)).value.board.tasks.find(t => t.id === child.id)
  check('recheck invalidates prior pass', !(await change(child.id, 'done')).ok && again.run.id === auto.run.id)
  await update({ ...evidence, reviewId: again.audit.id }, reviewer)
  check('fresh report permits human approval', (await change(child.id, 'done')).ok)

  // v0.6 execution identity, approval locks and durable history.
  const guarded = await create('Guarded')
  const id = guarded.id
  const taskRpc = data => h.rpc('upsertTask', { taskId: id, ...data })
  const submit = (runId, data, actor = agent) => h.tools.get('collab_task_upsert')
    .execute({ taskId: id, runId, ...data }, { agent: actor })
  check('no direct completion via either RPC', !(await change(id, 'done')).ok && !(await taskRpc({ status: 'done' })).ok)
  check('cannot skip doing', !(await change(id, 'review')).ok)
  const firstRun = (await dispatch(id)).value.task.run.id
  await assert.rejects(() => submit(firstRun, { note: 'foreign' }, reviewer), /Invalid session/)
  await assert.rejects(() => submit(undefined, { note: 'missing' }), /runId/)
  await assert.rejects(() => ask({ taskId: id, title: 'late', runId: 'invalid' }), /runId/)
  check('no foreign updates or questions without a valid execution', true)
  await change(id, 'todo')
  await assert.rejects(() => submit(firstRun, { status: 'review' }), /runId/)
  const secondRun = (await h.rpc('dispatchTask', { taskId: id, sessionId: 'worker', requestId: 'retry-guard' })).value.task.run.id
  await assert.rejects(() => submit(firstRun, { note: 'late' }), /runId/)
  check('return and reassignment revoke prior execution', secondRun !== firstRun)
  await submit(secondRun, { status: 'doing' })
  await submit(secondRun, { status: 'review' })
  check('empty approval blocked', !(await change(id, 'done')).ok)
  const duplicate = (await submit(secondRun, { checks: ['same', 'same'] })).task
  await assert.rejects(() => submit(secondRun, { doneChecks: ['same'] }), /doneCheckIds/)
  const one = await submit(secondRun, { doneCheckIds: [duplicate.checks[0].id] })
  check('only selected duplicate passes', one.task.progress.passed === 1 && !one.task.checks[1].ok)
  await submit(secondRun, { doneCheckIds: [duplicate.checks[1].id] })
  check('missing verification note blocks approval', !(await change(id, 'done')).ok)
  await submit(secondRun, { note: 'verified result' })
  check('valid submission approved', (await change(id, 'done')).ok)
  h = await host()
  await assert.rejects(() => submit(secondRun, { note: 'too late' }), /Reopen/)
  check('approved edits, checkbox changes and dispatch locked after restart',
    !(await taskRpc({ note: 'bad' })).ok && !(await h.rpc('toggleCheck', { taskId: id, index: 0 })).ok &&
    !(await h.rpc('dispatchTask', { taskId: id, sessionId: 'worker', requestId: 'locked' })).ok)
  await change(id, 'todo')
  const reopened = (await taskRpc({ note: 'new work' })).value.task
  const snapshot = reopened.history.find(e => e.type === 'approved').snapshot
  check('reopening preserves original snapshot and resets checks', snapshot.note === 'verified result' &&
    snapshot.run.id === secondRun && snapshot.checks.every(c => c.ok) && reopened.progress.passed === 0 &&
    reopened.history.some(e => e.type === 'reopened') && reopened.history.some(e => e.type === 'ack'))

  // 0.7: fan-in, overlapping work, independent review and bounded retries.
  const edit = (taskId, data) => h.rpc('upsertTask', { taskId, ...data })
  const lookup = async taskId => (await h.rpc('state')).value.board.tasks.find(t => t.id === taskId)
  const prepare = async t => {
    assert.ok((await edit(t.id, { note: 'result-' + t.id, checks: ['A'], doneChecks: ['A'] })).ok)
    assert.ok((await change(t.id, 'doing')).ok)
    assert.ok((await change(t.id, 'review')).ok)
  }
  const left = await create('left')
  const right = await create('right')
  const merge = await create('merge', left.id + '，' + right.id + ', ' + left.id)
  check('canonical, deduplicated dependencies', merge.dependsOn === left.id + ', ' + right.id)
  const deep = await create('deep', merge.id)
  check('indirect cycle in second branch blocked', !(await edit(right.id, { dependsOn: left.id + ',' + deep.id })).ok)
  await configure(merge.id, 'worker')
  await prepare(left)
  await prepare(right)
  const startMerge = inbox.length
  await change(left.id, 'done')
  check('partial fan-in waits, including manual GO', !(await dispatch(merge.id)).ok && inbox.length === startMerge)
  await Promise.all([change(right.id, 'done'), change(right.id, 'done')])
  check('last approval sends once with both results', inbox.length === startMerge + 1 &&
    [left, right].every(t => inbox.at(-1).content[0].text.includes('result-' + t.id)))
  await change(left.id, 'todo')
  check('reopened ancestor blocks new work', !(await dispatch(merge.id)).ok)
  const writer = await create('writer')
  const competitor = await create('competitor')
  check('reject paths outside project', !(await edit(writer.id, { files: '../secret' })).ok &&
    !(await edit(writer.id, { files: '/etc/config' })).ok)
  await edit(writer.id, { files: './src/App.tsx\nsrc/App.tsx' })
  await edit(competitor.id, { files: 'src\\App.tsx' })
  const raceStart = inbox.length
  const race = await Promise.all([dispatch(writer.id), dispatch(competitor.id)])
  check('only one overlapping writer is dispatched', race[0].ok && !race[1].ok && inbox.length === raceStart + 1)
  check('manual status cannot bypass conflict', !(await change(competitor.id, 'doing')).ok)
  await change(writer.id, 'todo')
  check('released file becomes available', (await dispatch(competitor.id)).ok)
  const trigger = await create('trigger')
  const held = await create('held', trigger.id)
  await edit(held.id, { autoTarget: 'worker', files: 'src/App.tsx' })
  await prepare(trigger)
  const holdStart = inbox.length
  await change(trigger.id, 'done')
  const heldResult = await lookup(held.id)
  check('automatic file conflict cancels send and records a reason', inbox.length === holdStart &&
    heldResult.status === 'todo' && !heldResult.autoTarget && heldResult.history.at(-1).type === 'conflict')

  const fix = await create('fix')
  check('limit requires reviewer and cannot exceed two', !(await edit(fix.id, { reworkLimit: '1' })).ok &&
    !(await edit(fix.id, { reworkLimit: '3', reviewTarget: 'reviewer' })).ok)
  await edit(fix.id, { reviewTarget: 'reviewer', reworkLimit: '2' })
  const perform = (taskId, data, sender = agent) => h.tools.get('collab_task_upsert').execute({ taskId, ...data }, { agent: sender })
  const handIn = task => perform(task.id, { runId: task.run.id, status: 'review', checks: ['verify'], doneChecks: ['verify'], note: 'result' })
  const reject = task => perform(task.id, { reviewId: task.audit.id, verdict: 'changes', evidence: 'correct-case-42' }, reviewer)
  let attempt = (await dispatch(fix.id)).value.task
  for (let n = 1; n <= 2; n++) {
    const oldRun = attempt.run.id
    const submitted = (await handIn(attempt)).task
    const startRetry = inbox.length
    attempt = (await reject(submitted)).task
    check('bounded retry ' + n + ' uses fresh ID, original worker and cleared checks',
      attempt.reworkCount === n && attempt.run.id !== oldRun && attempt.run.sessionId === 'worker' &&
      attempt.awaitingAck && attempt.progress.passed === 0 && !attempt.audit &&
      inbox.length === startRetry + 1 && inbox.at(-1).content[0].text.includes('correct-case-42'))
    await assert.rejects(() => reject(submitted), /outdated/)
    await assert.rejects(() => perform(fix.id, { runId: oldRun, note: 'late' }), /runId/)
    h = await host()
  }
  const third = (await handIn(attempt)).task
  const stop = inbox.length
  const paused = (await reject(third)).task
  check('limit survives restart and prevents third retry', paused.reworkPause === 'limit' &&
    paused.status === 'review' && inbox.length === stop && !(await change(fix.id, 'done')).ok)
  const manual = await create('manual')
  await configure(manual.id, '', 'reviewer')
  const manualReview = (await handIn((await dispatch(manual.id)).value.task)).task
  const manualStart = inbox.length
  await reject(manualReview)
  check('automatic rework off by default', inbox.length === manualStart)
  const blockedFix = await create('blocked fix')
  await edit(blockedFix.id, { reviewTarget: 'reviewer', reworkLimit: '1' })
  const blockedSubmission = (await handIn((await dispatch(blockedFix.id)).value.task)).task
  await ask({ taskId: blockedFix.id, runId: blockedSubmission.run.id, title: 'hold' })
  const decisionStart = inbox.length
  check('open decision pauses automatic rework', (await reject(blockedSubmission)).task.reworkPause === 'decision' && inbox.length === decisionStart)
  {
    const projectId = (await h.rpc('createProject', { name: 'Archive test' })).value.project.id
    const parent = (await h.rpc('upsertTask', { projectId, title: 'Parent' })).value.task
    await h.rpc('upsertTask', { projectId, title: 'Child', dependsOn: parent.id })
    const state = async () => (await h.rpc('state')).value
    const action = async (action, extra = {}) => h.rpc('projectAction', {
      projectId, action, revision: (await state()).board.revision, ...extra })
    check('host version', (await state()).hostVersion === '0.9.2')
    const memory = { projectId, expected: '', memory: '', previousSections: {}, sections: { risks: 'risk' } }
    check('structured memory saved', (await h.rpc('saveMemory', memory)).ok)
    check('stale section rejected', !(await h.rpc('saveMemory', memory)).ok)
    check('invalid usage rejected', !(await action('usage', { taskId: parent.id, tokens: -1, cents: 0 })).ok)
    check('usage saved', (await action('usage', { taskId: parent.id, tokens: 100, cents: 5 })).ok)
    check('stale archive rejected', !(await action('archive', { revision: -1 })).ok)
    const start = inbox.length
    check('backup', (await action('backup')).ok)
    check('archive', (await action('archive')).ok)
    check('archive blocks edit', !(await h.rpc('upsertTask', { taskId: parent.id, note: 'edit' })).ok)
    check('archive blocks dispatch', !(await dispatch(parent.id)).ok)
    const copies = (await action('list')).value.copies
    check('archive saves another backup', copies.length === 2)
    check('unknown backup rejected', !(await action('restore', { name: '../board.json' })).ok)
    const result = await action('restore', { name: copies[0] })
    check('restore succeeds', result.ok)
    const { selected, board } = result.value
    const restored = board.tasks.filter(t => t.projectId === selected)
    check('restored dependencies', selected !== projectId && restored.length === 2 &&
      restored[1].dependsOn === restored[0].id && restored[0].id !== parent.id)
    check('usage and memory restored', restored[0].usage.tokens === 100 &&
      board.projects.find(p => p.id === selected).sections.risks === 'risk')
    check('no delivery', inbox.length === start)
    check('unarchive', (await action('unarchive')).ok)
    const child = board.tasks.find(t => t.projectId === projectId && t.title === 'Child')
    check('configure automatic handoff', (await edit(child.id, { autoTarget: 'worker', reviewTarget: 'reviewer' })).ok)
    check('scheduled work blocks archive', !(await action('archive')).ok)
    const activeCopy = await action('backup')
    const clone = (await action('restore', { name: activeCopy.value.name })).value
    const clonedChild = clone.board.tasks.find(t => t.projectId === clone.selected && t.title === 'Child')
    check('clone strips active routes', !clonedChild.autoTarget && !clonedChild.reviewTarget && !clonedChild.run && inbox.length === start)
  }
  console.log(`\n${checks} BOARD RULE CHECKS PASSED`)
} finally {
  await fs.rm(home, { recursive: true, force: true })
}
