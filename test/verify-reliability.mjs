/** Failure injection uses temporary homes only; no real DSH state or sessions. */
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const home = await fs.mkdtemp(path.join(tmpdir(), 'team-board-reliability-'))
process.env.DSH_HOME = home
const file = path.join(home, 'team-board', 'board.json')
const inbox = []
const agent = {
  session: { header: { id: 'live', origin: 'user' } }, status: 'idle',
  followup(message) { inbox.push(message) },
}
let moduleSequence = 0
let checks = 0
function check(label, value) {
  assert.ok(value, label)
  checks++
  console.log(`  ok   ${label}`)
}
async function host() {
  const tools = new Map()
  let route
  const { apply } = await import(`../index.js?reliability=${++moduleSequence}`)
  apply({
    effect(fn) { fn(); return () => {} },
    tools: { register(definition) { tools.set(definition.name, definition); return () => {} } },
    get(name) { return name === 'agents' ? { get: () => agent } : undefined },
    logger: { warn() {} },
    connection: { fetch: { register(value) { route = value; return () => {} } } },
  })
  return {
    tools,
    async rpc(method, payload = {}) {
      const response = await route.fetch(new Request('http://localhost/api/dsh-team-board', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ type: 'client-request', rpcId: 'test', method: 'dsh-team-board', payload: { method, payload } }),
      }))
      return (await response.json()).result
    },
  }
}
async function failWrite(number, work) {
  const original = fs.writeFile
  let count = 0
  fs.writeFile = async (...args) => {
    if (++count === number) throw Object.assign(new Error('simulated disk full'), { code: 'ENOSPC' })
    return original(...args)
  }
  try { return await work() } finally { fs.writeFile = original }
}
async function disk() { return JSON.parse(await fs.readFile(file, 'utf8')) }
try {
  let h = await host()
  await h.rpc('state')
  const mutations = [
    ['answerDecision', { id: 'D-1', answer: 'answer' }],
    ['setTaskStatus', { id: 'T-079', status: 'doing' }],
    ['toggleCheck', { taskId: 'T-078', index: 0 }],
    ['createProject', { name: 'should not exist' }],
    ['upsertTask', { title: 'should not exist' }],
  ]
  for (const [method, payload] of mutations) {
    const before = (await h.rpc('state')).value.board
    const failed = await failWrite(1, () => h.rpc(method, payload))
    check(`${method}: disk failure is reported`, !failed.ok)
    assert.deepEqual((await h.rpc('state')).value.board, before)
    check(`${method}: cache still matches saved state`, true)
  }
  check('answer can be retried after failed save', (await h.rpc('answerDecision', { id: 'D-1', answer: 'answer' })).ok)

  for (const method of ['dispatchTask', 'sendMessage', 'createAndDispatch']) {
    const payload = method === 'createAndDispatch'
      ? { projectId: 'P-1', title: 'quick task', sessionId: 'live' }
      : method === 'dispatchTask'
      ? { taskId: 'T-079', sessionId: 'live', note: method }
      : { taskId: 'T-079', sessionId: 'live', text: method }
    const before = inbox.length
    const taskCount = (await disk()).tasks.length
    check(`${method}: missing request ID rejected`, !(await h.rpc(method, payload)).ok)
    const intentFailure = await failWrite(1, () => h.rpc(method, { ...payload, requestId: `${method}-intent` }))
    check(`${method}: failed intent save sends nothing`, !intentFailure.ok && inbox.length === before)
    if (method === 'createAndDispatch') check('quick task: failed intent save creates no task', (await disk()).tasks.length === taskCount)
    const request = { ...payload, requestId: `${method}-receipt` }
    const receiptFailure = await failWrite(2, () => h.rpc(method, request))
    check(`${method}: sent message returns success with warning if receipt save fails`, receiptFailure.ok && !!receiptFailure.value.warning && receiptFailure.value.delivery.status === 'sent' && inbox.length === before + 1)
    check(`${method}: pending intent remains on disk`, (await disk()).deliveryRequests.find(entry => entry.id === request.requestId)?.status === 'pending')
    check(`${method}: uncertain retry blocked`, !(await h.rpc(method, request)).ok && inbox.length === before + 1)
    h = await host()
    check(`${method}: uncertain retry blocked after restart`, !(await h.rpc(method, request)).ok && inbox.length === before + 1)
    if (method === 'createAndDispatch') check('quick task: receipt failure and restart keep just one task', (await disk()).tasks.length === taskCount + 1)
    const success = { ...payload, requestId: `${method}-success` }
    const results = await Promise.all([h.rpc(method, success), h.rpc(method, success)])
    check(`${method}: concurrent identical requests send once`, results.every(result => result.ok) && inbox.length === before + 2)
    h = await host()
    check(`${method}: saved success deduplicates after restart`, (await h.rpc(method, success)).ok && inbox.length === before + 2)
    if (method === 'createAndDispatch') check('quick task: concurrent requests and restart create just one additional task', (await disk()).tasks.length === taskCount + 2)
    const conflict = { ...success, sessionId: 'other' }
    check(`${method}: ID reuse with different payload rejected`, !(await h.rpc(method, conflict)).ok)
  }

  // The answer and the pending intent share one write; a failure of that write
  // must leave both the answer and the dedupe log untouched.
  const savedAnswer = await h.tools.get('collab_decision_ask').execute({ title: 'shared intent failure', projectId: 'P-1' }, { agent })
  const savedResult = await failWrite(1, () => h.rpc('answerDecision', { id: savedAnswer.decision.id, answer: 'saved' }))
  const untouched = (await disk()).decisions.find(entry => entry.id === savedAnswer.decision.id)
  check('decision: failed shared write leaves the answer open', !savedResult.ok && untouched.status === 'open' && untouched.answer === '')
  check('decision: failed shared write leaves no pending intent',
    !(await disk()).deliveryRequests.some(entry => entry.id === `decision:${savedAnswer.decision.id}`))
  check('decision: answer can retry after the failed shared write',
    (await h.rpc('answerDecision', { id: savedAnswer.decision.id, answer: 'saved' })).value.delivery.status === 'sent')

  const counted = await h.tools.get('collab_decision_ask').execute({ title: 'answer write count', projectId: 'P-1' }, { agent })
  const originalWriteFile = fs.writeFile
  let answerWrites = 0
  fs.writeFile = async (...args) => { answerWrites += 1; return originalWriteFile(...args) }
  try {
    const countedAnswer = await h.rpc('answerDecision', { id: counted.decision.id, answer: 'two writes' })
    check('decision: answer and relay use two board writes', countedAnswer.ok && answerWrites === 2, answerWrites)
  } finally { fs.writeFile = originalWriteFile }

  const decision = await h.tools.get('collab_decision_ask').execute({ title: 'receipt failure', projectId: 'P-1' }, { agent })
  const sentBefore = inbox.length
  const answer = await failWrite(2, () => h.rpc('answerDecision', { id: decision.decision.id, answer: 'yes' }))
  check('decision: failed receipt save still reports delivery and warning', answer.ok && !!answer.value.warning && answer.value.delivery.status === 'sent' && inbox.length === sentBefore + 1)
  check('decision: answer stays durable', (await disk()).decisions.find(entry => entry.id === decision.decision.id).answer === 'yes')
  check('decision: pending intent stays on disk', (await disk()).deliveryRequests.find(entry => entry.id === `decision:${decision.decision.id}`)?.status === 'pending')
  h = await host()
  check('decision: uncertain resend blocked after restart', !(await h.rpc('deliverDecision', { id: decision.decision.id })).ok && inbox.length === sentBefore + 1)

  const raw = '{"important": BROKEN JSON'
  await fs.writeFile(file, raw)
  const copyFile = fs.copyFile
  fs.copyFile = async () => { throw Object.assign(new Error('backup denied'), { code: 'EPERM' }) }
  try {
    h = await host()
    check('backup failure reports an error', !(await h.rpc('state')).ok)
    check('backup failure preserves original bytes', await fs.readFile(file, 'utf8') === raw)
  } finally { fs.copyFile = copyFile }
  const recovered = await h.rpc('state')
  check('recovery succeeds after backup becomes writable', recovered.ok)
  const backup = (await fs.readdir(path.dirname(file))).find(name => name.includes('.corrupt-'))
  check('corrupt original is retained in backup', !!backup && await fs.readFile(path.join(path.dirname(file), backup), 'utf8') === raw)

  // Exhaust the Windows rename retries on every CI platform via a temporary override.
  const descriptor = Object.getOwnPropertyDescriptor(process, 'platform')
  const rename = fs.rename
  const originalCopy = fs.copyFile
  let copies = 0
  Object.defineProperty(process, 'platform', { value: 'win32' })
  fs.rename = async () => { throw Object.assign(new Error('locked'), { code: 'EPERM' }) }
  fs.copyFile = async (...args) => { copies++; return originalCopy(...args) }
  const beforeLock = await fs.readFile(file, 'utf8')
  try {
    check('Windows lock is reported', !(await h.rpc('createProject', { name: 'locked' })).ok)
    check('Windows lock never falls back to copy overwrite', copies === 0 && await fs.readFile(file, 'utf8') === beforeLock)
    const lockedBoard = JSON.parse(beforeLock)
    delete lockedBoard.deliveryRequests
    assert.deepEqual((await h.rpc('state')).value.board, lockedBoard)
    check('Windows lock leaves cache unchanged', true)
  } finally {
    fs.rename = rename
    fs.copyFile = originalCopy
    Object.defineProperty(process, 'platform', descriptor)
  }

  const valid = await disk()
  const filesBefore = await fs.readdir(path.dirname(file))
  const invalidBoards = [
    [null, 'the board must be an object'],
    [{ ...valid, version: 2 }, 'unsupported board version'],
    [{ ...valid, tasks: Object.fromEntries(valid.tasks.map(task => [task.id, task])) }, 'tasks must be an array'],
    [{ ...valid, tasks: [null] }, 'tasks contains a malformed record'],
    [{ ...valid, tasks: [{ ...valid.tasks[0], checks: [null] }] }, 'invalid checklist'],
    [{ ...valid, deliveryRequests: {} }, 'deliveryRequests must be an array'],
  ]
  for (const [invalid, reason] of invalidBoards) {
    const bytes = JSON.stringify(invalid)
    await fs.writeFile(file, bytes)
    h = await host()
    const state = await h.rpc('state')
    const mutation = await h.rpc('createProject', { name: 'should not overwrite the board' })
    check(`invalid board reports file path and cause for reads and writes: ${reason}`,
      [state, mutation].every(result => !result.ok && result.error.message.includes(reason)
        && result.error.message.includes(file) && result.error.message.includes('original file was preserved')))
    assert.deepEqual(await fs.readdir(path.dirname(file)), filesBefore)
    check(`invalid board leaves the original bytes intact: ${reason}`, await fs.readFile(file, 'utf8') === bytes)
  }

  delete valid.deliveryRequests
  valid.metadata = { keep: 'extra fields' }
  await fs.writeFile(file, JSON.stringify(valid))
  const updated = await h.rpc('createProject', { name: 'first edit after board recovery' })
  check('restoring a valid legacy board lets the same Host save again', updated.ok)
  const saved = await disk()
  assert.deepEqual(saved.tasks, valid.tasks)
  assert.deepEqual(saved.metadata, valid.metadata)
  check('the first save preserves restored tasks and extra data', true)

  // Delivery-log retention: RPC responses omit it and saves bound its growth.
  const recentAt = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const expiredAt = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString()
  const retentionBoard = await disk()
  retentionBoard.deliveryRequests = [
    ...Array.from({ length: 240 }, (_, index) => ({
      id: `retention-sent-${index}`,
      fingerprint: 'fingerprint',
      status: 'sent',
      at: index < 20 ? expiredAt : recentAt,
      delivery: { status: 'sent', sessionId: 'live', at: recentAt },
    })),
    { id: 'retention-pending', fingerprint: 'fingerprint', status: 'pending', at: expiredAt },
  ]
  await fs.writeFile(file, JSON.stringify(retentionBoard))
  h = await host()
  const pageAfterLoad = await h.rpc('state')
  check('state omits the internal delivery log', pageAfterLoad.ok && pageAfterLoad.value.board.deliveryRequests === undefined)
  const savedAfterPrune = await h.rpc('upsertTask', { title: 'Trigger a real write after pruning' })
  const pruned = (await disk()).deliveryRequests
  check('saving prunes expired terminal records', savedAfterPrune.ok
    && pruned.length === 201
    && pruned.filter(entry => entry.status === 'pending').length === 1
    && !pruned.some(entry => entry.id === 'retention-sent-0'))
  check('pruning keeps the newest terminal records', pruned.some(entry => entry.id === 'retention-sent-239')
    && !pruned.some(entry => entry.id === 'retention-sent-39'))
  console.log(`\n${checks} RELIABILITY CHECKS PASSED`)
} finally {
  await fs.rm(home, { recursive: true, force: true })
}
