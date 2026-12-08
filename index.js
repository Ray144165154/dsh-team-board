/**
 * Host half of the team-board bundle.
 *
 * Owns one durable board file, three model-facing tools, and the small /api
 * RPC surface the Client page calls. Every mutation goes through the same
 * functions the tools use, so the UI and an agent can never disagree about
 * the board's rules.
 */
import { createHash, randomUUID } from 'node:crypto'
import { constants, promises as fs } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'

const ENDPOINT = 'dsh-team-board'
const RPC_PATH = '/api/dsh-team-board'

const TASK_STATUSES = ['todo', 'doing', 'done']

// The delivery-dedupe log only needs to cover the retry window in which the
// page still holds the same request id. Pending records are always kept.
const DELIVERY_REQUEST_TTL_MS = 7 * 24 * 60 * 60 * 1000
const DELIVERY_REQUEST_TERMINAL_LIMIT = 200

function boardDirectory() {
  const home = typeof process.env.DSH_HOME === 'string' && process.env.DSH_HOME.trim() !== ''
    ? process.env.DSH_HOME
    : path.join(homedir(), '.dsh')
  return path.join(home, 'team-board')
}

function boardFile() {
  return path.join(boardDirectory(), 'board.json')
}

function nowIso() {
  return new Date().toISOString()
}

function minutesAgo(minutes) {
  return new Date(Date.now() - minutes * 60_000).toISOString()
}

function seedBoard() {
  const createdAt = minutesAgo(42)
  return {
    version: 1,
    updatedAt: nowIso(),
    projects: [
      {
        id: 'P-1',
        name: '示例项目',
        status: 'active',
        goal: '示例目标：把一个想法变成可验收的任务，派发给 agent，并在需要时由人拍板。这是首次打开时生成的样例，可以直接改名或新建项目。',
        currentTask: 'T-078',
        createdAt,
        updatedAt: nowIso(),
      },
    ],
    decisions: [
      {
        id: 'D-1',
        projectId: 'P-1',
        title: '先做哪一部分',
        detail: '**先完成主流程**，周边功能放到下一轮',
        status: 'open',
        answer: '',
        createdAt,
        answeredAt: null,
      },
      {
        id: 'D-2',
        projectId: 'P-1',
        title: '要不要保留旧的入口',
        detail: '**保留**，标记为兼容入口，暂不删除',
        status: 'open',
        answer: '',
        createdAt,
        answeredAt: null,
      },
      {
        id: 'D-3',
        projectId: 'P-1',
        title: '验收标准以谁为准',
        detail: '以任务卡上的验收清单为准；agent 补充的验收项需要人确认后再勾选',
        status: 'open',
        answer: '',
        createdAt,
        answeredAt: null,
      },
      {
        id: 'D-4',
        projectId: 'P-1',
        title: '遇到阻塞怎么办',
        detail: '**先写清原因并停在当前步骤**，再发一张待拍板卡，不要自行猜测决定',
        status: 'open',
        answer: '',
        createdAt,
        answeredAt: null,
      },
    ],
    tasks: [
      {
        id: 'T-078',
        projectId: 'P-1',
        title: '示例任务：梳理需求并补充验收项',
        status: 'doing',
        commander: 'claude',
        executor: 'deepseek',
        reviewer: 'human',
        progress: { passed: 0, total: 3 },
        checks: [
          { label: '需求已复述并确认，范围写清楚', ok: false },
          { label: '验收项覆盖主要风险，可直接勾选', ok: false },
          { label: '自测通过，并在 note 里记录验证证据', ok: false },
        ],
        note: '',
        createdAt,
        updatedAt: nowIso(),
      },
      {
        id: 'T-079',
        projectId: 'P-1',
        title: '示例任务：完成第一个小改动',
        status: 'todo',
        commander: 'claude',
        executor: 'deepseek',
        reviewer: 'human',
        progress: { passed: 0, total: 0 },
        checks: [],
        note: '',
        createdAt,
        updatedAt: nowIso(),
      },
    ],
  }
}

/* ------------------------------------------------------------------ */
/* Durable store                                                       */
/* ------------------------------------------------------------------ */

let cached
let writeChain = Promise.resolve()
let loading
/** Cordis context of the mounted Host plugin; delivery reads optional DSH services from it. */
let runtime
/** Session -> { seq, title }; session titles are immutable per event sequence. */
const titleCache = new WeakMap()

/** Serialize every mutation so two callers cannot interleave writes. */
function serialize(work) {
  const run = writeChain.then(work, work)
  writeChain = run.then(() => undefined, () => undefined)
  return run
}

function isBoardRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function validateBoardRecords(board, collection, fields) {
  const records = board[collection]
  if (!Array.isArray(records)) throw new Error(`${collection} must be an array`)
  if (!records.every((entry) => isBoardRecord(entry) && typeof entry.id === 'string'
    && entry.id.trim() !== '' && fields.every((field) => typeof entry[field] === 'string'))) {
    throw new Error(`${collection} contains a malformed record`)
  }
  if (new Set(records.map((entry) => entry.id)).size !== records.length) {
    throw new Error(`${collection} contains duplicate IDs`)
  }
}

/**
 * Bound the delivery-dedupe log. Pending records always survive so an
 * interrupted send keeps blocking the same request; terminal records only need
 * to cover the retry window the page keeps in sessionStorage, so old ones are
 * dropped whenever the board is loaded or saved.
 */
function pruneDeliveryRequests(requests) {
  if (!Array.isArray(requests) || requests.length === 0) return []
  const cutoff = Date.now() - DELIVERY_REQUEST_TTL_MS
  const keep = new Set()
  const terminal = []
  for (const request of requests) {
    if (request?.status === 'pending') {
      keep.add(request)
      continue
    }
    const at = Date.parse(typeof request?.at === 'string' ? request.at : '')
    // A record without a usable timestamp is kept rather than guessed away.
    if (Number.isNaN(at) || at >= cutoff) terminal.push(request)
  }
  for (const request of terminal.slice(-DELIVERY_REQUEST_TERMINAL_LIMIT)) keep.add(request)
  return requests.filter((request) => keep.has(request))
}

function normalizeBoard(board) {
  if (!isBoardRecord(board)) throw new Error('the board must be an object')
  if (board.version !== 1) throw new Error('unsupported board version, expected version 1')
  validateBoardRecords(board, 'projects', ['name'])
  validateBoardRecords(board, 'decisions', ['projectId', 'title'])
  validateBoardRecords(board, 'tasks', ['projectId', 'title'])
  if (board.revision !== undefined && (!Number.isSafeInteger(board.revision) || board.revision < 0)) {
    throw new Error('revision must be a nonnegative integer')
  }
  if (board.deliveryRequests !== undefined) {
    validateBoardRecords(board, 'deliveryRequests', ['fingerprint', 'status'])
    if (!board.deliveryRequests.every((entry) => entry.status === 'pending'
      || (['sent', 'failed'].includes(entry.status) && entry.delivery?.status === entry.status))) {
      throw new Error('deliveryRequests contains an invalid receipt')
    }
  }
  for (const task of board.tasks) {
    if (task.checks !== undefined && (!Array.isArray(task.checks)
      || !task.checks.every((entry) => isBoardRecord(entry) && typeof entry.label === 'string'
        && (entry.ok === undefined || typeof entry.ok === 'boolean')))) {
      throw new Error(`task ${task.id} contains an invalid checklist`)
    }
    for (const field of ['dispatches', 'messages']) {
      if (task[field] !== undefined && (!Array.isArray(task[field]) || !task[field].every(isBoardRecord))) {
        throw new Error(`task ${task.id} contains invalid ${field}`)
      }
    }
  }
  ensureCheckIds(board.tasks)
  return {
    ...board,
    revision: board.revision ?? 0,
    updatedAt: typeof board.updatedAt === 'string' ? board.updatedAt : nowIso(),
    deliveryRequests: pruneDeliveryRequests(board.deliveryRequests ?? []),
  }
}

/** Retry transient Windows locks without falling back to a destructive overwrite. */
const WINDOWS_REPLACE_CODES = new Set(['EPERM', 'EBUSY', 'EACCES', 'EEXIST'])

async function replaceBoardFile(temporary, file) {
  try {
    await fs.rename(temporary, file)
    return
  } catch (error) {
    if (process.platform !== 'win32' || !WINDOWS_REPLACE_CODES.has(error?.code)) throw error
    for (let attempt = 0; attempt < 4; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 40 * (attempt + 1)))
      try {
        await fs.rename(temporary, file)
        return
      } catch (retry) {
        if (!WINDOWS_REPLACE_CODES.has(retry?.code)) throw retry
      }
    }
    throw new Error('board file is locked; original data was preserved, please retry')
  }
}

// fsync is best effort: a filesystem that rejects it only weakens the crash
// guarantee, so a normal write still succeeds after the rename below.
const SYNC_UNSUPPORTED_CODES = new Set(['EINVAL', 'ENOSYS', 'ENOTSUP', 'EOPNOTSUPP', 'EPERM', 'EISDIR'])

async function syncFile(file) {
  let handle
  try {
    handle = await fs.open(file, 'r+')
    await handle.sync()
  } catch (error) {
    if (!SYNC_UNSUPPORTED_CODES.has(error?.code)) throw error
  } finally {
    if (handle !== undefined) await handle.close().catch(() => undefined)
  }
}

/** Sync the directory too, so the rename itself survives a crash (POSIX only). */
async function syncDirectory(directory) {
  if (process.platform === 'win32') return
  let handle
  try {
    handle = await fs.open(directory, 'r')
    await handle.sync()
  } catch {
    // Directory fsync is not available everywhere; the file fsync still helps.
  } finally {
    if (handle !== undefined) await handle.close().catch(() => undefined)
  }
}

async function persist(board) {
  await fs.mkdir(boardDirectory(), { recursive: true })
  const file = boardFile()
  const temporary = `${file}.${process.pid}.tmp`
  // Enforce the cap on every write, including boards saved by older versions.
  board.deliveryRequests = pruneDeliveryRequests(board.deliveryRequests)
  board.revision = (cached?.revision ?? board.revision ?? 0) + 1
  try {
    await fs.writeFile(temporary, `${JSON.stringify(board, null, 2)}\n`, 'utf8')
    // rename is atomic, but a crash without fsync can still publish an empty
    // or partially written file; flush the data before swapping the name in.
    await syncFile(temporary)
    await replaceBoardFile(temporary, file)
    await syncDirectory(boardDirectory())
    cached = structuredClone(board)
  } finally {
    await fs.rm(temporary, { force: true }).catch(() => undefined)
  }
}

async function loadBoard() {
  const file = boardFile()
  let raw
  try {
    raw = await fs.readFile(file, 'utf8')
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
    const seeded = normalizeBoard(seedBoard())
    await persist(seeded)
    return seeded
  }
  let board
  try {
    board = JSON.parse(raw)
  } catch {
    // Keep the unreadable file for inspection instead of silently losing it.
    const backup = `${file}.corrupt-${Date.now()}.json`
    // Do not replace the original unless its backup is safely written.
    await fs.copyFile(file, backup, constants.COPYFILE_EXCL)
    // The backup must reach disk before the damaged original is replaced.
    await syncFile(backup).catch(() => undefined)
    const seeded = normalizeBoard(seedBoard())
    await persist(seeded)
    return seeded
  }
  try {
    cached = normalizeBoard(board)
    return cached
  } catch (error) {
    // Valid JSON may contain recoverable records or belong to a newer version.
    throw new Error(`Cannot load board file at ${file} (${error.message}). The original file was preserved. Use a compatible plugin version or restore a valid backup, then retry.`, { cause: error })
  }
}

async function readBoard() {
  if (cached !== undefined) return structuredClone(cached)
  // One first-read at a time: a concurrent second caller must not seed twice.
  if (loading === undefined) {
    loading = loadBoard().finally(() => { loading = undefined })
  }
  return structuredClone(await loading)
}

/* ------------------------------------------------------------------ */
/* Validation helpers                                                  */
/* ------------------------------------------------------------------ */

function text(value, field, options = {}) {
  const { max = 4000, required = false } = options
  if (value === undefined || value === null) {
    if (required) throw new Error(`${field} is required`)
    return undefined
  }
  if (typeof value !== 'string') throw new Error(`${field} must be a string`)
  const trimmed = value.trim()
  if (required && trimmed === '') throw new Error(`${field} must not be empty`)
  if (trimmed.length > max) throw new Error(`${field} exceeds ${max} characters`)
  return trimmed
}

function optionalCount(value, field) {
  if (value === undefined) return undefined
  if (!Number.isSafeInteger(value) || value < 0) throw new Error(`${field} must be a non-negative safe integer`)
  return value
}

function projectOf(board, projectId) {
  if (projectId !== undefined) {
    const found = board.projects.find((project) => project.id === projectId)
    if (found === undefined) throw new Error(`unknown project ${projectId}`)
    return found
  }
  if (board.projects.length === 0) throw new Error('the board has no project yet')
  return board.projects[0]
}

function nextId(items, prefix, digits) {
  let highest = 0
  for (const item of items) {
    const match = new RegExp(`^${prefix}-(\\d+)$`).exec(String(item.id ?? ''))
    if (match !== null) highest = Math.max(highest, Number(match[1]))
  }
  return `${prefix}-${String(highest + 1).padStart(digits, '0')}`
}

function ensureCheckIds(tasks) {
  for (const task of tasks) {
    const checks = task.checks ?? []
    const reserved = new Set(checks.map((check) => check.id))
    const seen = new Set()
    for (const [index, check] of checks.entries()) {
      const id = check.id
      if (typeof id !== 'string' || id === '' || id.length > 64 || id.trim() !== id || seen.has(id)) {
        // Derive legacy IDs so a reload before the next save keeps the same checklist identities.
        let attempt = 0
        do {
          check.id = createHash('sha256').update(JSON.stringify([task.id, index, check.label, attempt])).digest('hex')
          attempt += 1
        } while (reserved.has(check.id))
        reserved.add(check.id)
      }
      seen.add(check.id)
    }
  }
}

/* ------------------------------------------------------------------ */
/* Session delivery                                                    */
/* ------------------------------------------------------------------ */

/** Read one optional DSH service; a minimal profile may not compose it. */
function service(name) {
  const ctx = runtime
  if (ctx === undefined) return undefined
  try {
    return typeof ctx.get === 'function' ? ctx.get(name) : ctx[name]
  } catch {
    return undefined
  }
}

function sessionIdOf(session) {
  if (session === null || typeof session !== 'object') return ''
  const header = session.header
  if (header !== null && typeof header === 'object' && typeof header.id === 'string') return header.id
  return typeof session.id === 'string' ? session.id : ''
}

function sessionTitleOf(session) {
  if (session === null || typeof session !== 'object') return ''
  const seq = Number.isSafeInteger(session.seq) ? session.seq : undefined
  const cached = titleCache.get(session)
  if (cached !== undefined && cached.seq === seq) return cached.title
  const titles = service('sessionTitle')
  if (titles === null || titles === undefined || typeof titles.get !== 'function') return ''
  try {
    const snapshot = titles.get(session)
    const title = typeof snapshot?.title === 'string' ? snapshot.title : ''
    titleCache.set(session, { seq, title })
    return title
  } catch {
    return ''
  }
}

/** Walk a subagent's live parent chain to the top-level (human-facing) agent. */
function rootAgentOf(agent) {
  const agents = service('agents')
  const seen = new Set()
  let current = agent
  while (current?.session?.header?.parentSession !== undefined) {
    const parentId = current.session.header.parentSession
    if (typeof parentId !== 'string' || seen.has(parentId)) break
    seen.add(parentId)
    const parent = typeof agents?.get === 'function' ? agents.get(parentId) : undefined
    if (parent === null || parent === undefined) break
    current = parent
  }
  return current
}

/**
 * Pick the session that should receive a decision answer. A Team teammate can
 * be woken in place; a plain subagent usually disposes when its turn ends, so
 * route the answer to its top-level parent instead of a session that cannot
 * receive it.
 */
function decisionSource(agent) {
  const session = agent?.session
  if (session === null || session === undefined) return undefined
  const sessionId = sessionIdOf(session)
  if (sessionId === '') return undefined
  if (session.header?.origin === 'subagent') {
    let member
    try {
      member = service('agentTeams')?.tryMembership?.(agent)
    } catch {
      member = undefined
    }
    if (member?.role !== 'teammate') {
      const root = rootAgentOf(agent)
      const rootId = sessionIdOf(root?.session)
      if (rootId !== '') return { sessionId: rootId, sessionTitle: agentLabel(root) }
    }
  }
  return { sessionId, sessionTitle: agentLabel(agent) }
}

/** Prefer a Team teammate's stable name; fall back to the session title. */
function agentLabel(agent) {
  const session = agent?.session
  if (session?.header?.origin === 'subagent') {
    try {
      const member = service('agentTeams')?.tryMembership?.(agent)
      if (typeof member?.name === 'string' && member.name !== '') return member.name
    } catch {
      // fall through to the session title
    }
  }
  return sessionTitleOf(session)
}

/**
 * Build the user message the session inbox accepts. It deliberately keeps
 * `source.kind === 'user'`: a board dispatch / human message is authored by
 * the human, so it must render and title like a human prompt. Only the fields
 * the session log validates are required.
 */
function userMessage(body) {
  return {
    id: randomUUID(),
    role: 'user',
    content: [{ type: 'text', text: body }],
    source: { kind: 'user' },
  }
}

/**
 * Every live, user-facing session with its current availability. Delivery can
 * only reach sessions an agent is currently running on, so the page shows this
 * list instead of pretending every stored session is addressable.
 */
function listLiveSessions() {
  const sessions = service('sessions')
  const agents = service('agents')
  if (sessions === null || sessions === undefined || typeof sessions.list !== 'function'
    || agents === null || agents === undefined || typeof agents.get !== 'function') {
    return { sessions: [], unavailable: true }
  }
  const teams = service('agentTeams')
  const items = []
  for (const session of sessions.list()) {
    const id = sessionIdOf(session)
    if (id === '') continue
    const header = session.header ?? {}
    const agent = agents.get(id)
    if (agent === null || agent === undefined) continue
    // Ephemeral subagents are noise here, but a named Team teammate is a
    // first-class dispatch target even though it is persisted as a child.
    let teammate
    if (header.origin === 'subagent') {
      try {
        teammate = typeof teams?.tryMembership === 'function' ? teams.tryMembership(agent) : undefined
      } catch {
        teammate = undefined
      }
      if (teammate === undefined || teammate === null) continue
    }
    items.push({
      id,
      title: teammate !== undefined
        ? (typeof teammate.name === 'string' && teammate.name !== '' ? teammate.name : sessionTitleOf(session))
        : sessionTitleOf(session),
      cwd: typeof header.cwd === 'string' ? header.cwd : '',
      status: agent.status === 'running' ? 'running' : 'idle',
      kind: teammate === undefined ? 'session' : 'teammate',
      createdAt: Number.isFinite(header.createdAt) ? header.createdAt : 0,
      events: Number.isSafeInteger(session.seq) ? session.seq : 0,
    })
  }
  items.sort((left, right) => {
    if (left.status !== right.status) return left.status === 'running' ? -1 : 1
    if (left.createdAt !== right.createdAt) return right.createdAt - left.createdAt
    return right.events - left.events
  })
  return { sessions: items, unavailable: false }
}

/**
 * Push one human message into a live session. A running agent receives a
 * `steer` at its nearest step boundary; otherwise the message becomes the next
 * turn (`followup`) and wakes the agent. Acceptance is synchronous, but it only
 * means the message joined the inbox — not that the agent has processed it.
 */
function deliverToSession(sessionId, body, options = {}) {
  const agents = service('agents')
  if (agents === null || agents === undefined || typeof agents.get !== 'function') {
    throw new Error('the DSH agent service is unavailable; restart DSH after installing this version')
  }
  const agent = agents.get(sessionId)
  if (agent === null || agent === undefined) {
    throw new Error(`session ${sessionId} is not open; open it in the sidebar once, then retry`)
  }
  const message = userMessage(body)
  const mode = options.mode === 'steer' && agent.status === 'running' ? 'steer' : 'queue'
  if (mode === 'steer') agent.steer(message)
  else agent.followup(message)
  return {
    status: 'sent',
    sessionId,
    sessionTitle: agentLabel(agent),
    mode,
    at: nowIso(),
  }
}

/**
 * Reserve one delivery request. The caller persists the board (which now
 * carries the `pending` intent) before sending, so an interrupted send is
 * never repeated automatically.
 */
function prepareDelivery(board, requestId, operation, payload) {
  const fingerprint = createHash('sha256').update(JSON.stringify([operation, payload])).digest('hex')
  const requests = board.deliveryRequests ??= []
  let request = requests.find((entry) => entry.id === requestId)
  if (request !== undefined) {
    if (request.fingerprint !== fingerprint) throw new Error('requestId was already used for a different delivery')
    if (request.delivery?.status === 'sent') return { request, alreadySent: true }
    if (request.status === 'pending') {
      throw new Error('delivery outcome is uncertain; check the target session before starting a new send')
    }
  } else {
    request = { id: requestId, fingerprint }
    requests.push(request)
  }
  request.status = 'pending'
  request.at = nowIso()
  return { request, alreadySent: false }
}

/** Send after the pending intent is durable, then persist the receipt. */
async function sendDelivery(board, request, sessionId, body, mode, record) {
  let delivery
  try {
    delivery = deliverToSession(sessionId, body, { mode })
  } catch (error) {
    delivery = deliveryFailure(sessionId, '', error)
  }
  request.status = delivery.status
  request.delivery = delivery
  record(delivery)
  board.updatedAt = nowIso()
  try {
    await persist(board)
  } catch (error) {
    // The durable pending record blocks retries even after a Host restart.
    runtime?.logger?.warn?.('team-board: delivery receipt was not saved', error)
    return {
      board: await readBoard(), delivery,
      warning: 'Delivery receipt could not be saved. Check the target session before sending again.',
    }
  }
  return { board, delivery }
}

/** Reserve, persist the pending intent, then send. */
async function deliverOnce(board, requestId, operation, payload, sessionId, body, mode, record) {
  const prepared = prepareDelivery(board, requestId, operation, payload)
  if (prepared.alreadySent) return { board, delivery: prepared.request.delivery }
  await persist(board)
  return sendDelivery(board, prepared.request, sessionId, body, mode, record)
}

function deliveryFailure(sessionId, title, error) {
  return {
    status: 'failed',
    sessionId,
    sessionTitle: typeof title === 'string' ? title : '',
    at: nowIso(),
    error: String(error?.message ?? error),
  }
}

function dispatchPrompt(task, project, note) {
  const lines = [
    `【协作台 · 任务派发】${task.id} · ${task.title}`,
    `项目：${project.name}（${project.id}）`,
  ]
  if (typeof project.goal === 'string' && project.goal !== '') lines.push(`项目目标：${project.goal}`)
  lines.push(`角色：指挥 ${task.commander || '—'} · 执行 ${task.executor || '—'} · 验收 ${task.reviewer || '—'}`)
  if (Array.isArray(task.checks) && task.checks.length > 0) {
    lines.push('验收清单：')
    task.checks.forEach((check, index) => { lines.push(`${index + 1}. ${check.label}`) })
  }
  if (typeof task.note === 'string' && task.note !== '') lines.push(`当前备注：${task.note}`)
  if (typeof note === 'string' && note !== '') lines.push(`人的补充：${note}`)
  lines.push('')
  lines.push(`请接单：先用 collab_board_read(${JSON.stringify({ projectId: project.id })}) 读取项目；用 collab_task_upsert 更新任务时携带 ${JSON.stringify({ taskId: task.id, projectId: project.id })}，完成验收时填写 doneChecks。`)
  lines.push(`需要人拍板时用 collab_decision_ask 发卡，必须携带 ${JSON.stringify({ taskId: task.id, projectId: project.id })} 及问题 title（人的答案会自动回到这个会话）。`)
  lines.push('请自行维护看板，不要要求人手动登记进度：接单后补充必要的验收项；每完成一个阶段，用 collab_task_upsert 更新 note 和已验证的 doneChecks；遇到阻塞先写明原因，再发待拍板卡；全部完成并验证后设 status 为 done，note 写明结果和验证证据。不要把未验证的事项标为通过。')
  return lines.join('\n')
}

function decisionReply(decision) {
  return [
    `【协作台 · 拍板结果】${decision.id} · ${decision.title}`,
    typeof decision.detail === 'string' && decision.detail !== '' ? `问题背景：${decision.detail}` : '',
    `人的拍板：${decision.answer}`,
    '请按这个结果继续；后续需要新的决策就再发一张卡。',
  ].filter((line) => line !== '').join('\n')
}

/* ------------------------------------------------------------------ */
/* Operations (shared by tools and the Client RPC)                     */
/* ------------------------------------------------------------------ */

async function getState() {
  const board = await readBoard()
  return { board }
}

/**
 * A compact task record for model-facing reads. Routine reads should not
 * carry dispatch/message history; `full` restores the stored record.
 */
function taskForRead(task, full, blocked) {
  if (full) return { ...task, blocked }
  const dispatches = Array.isArray(task.dispatches) ? task.dispatches : []
  return {
    id: task.id,
    projectId: task.projectId,
    title: task.title,
    status: task.status,
    commander: task.commander,
    executor: task.executor,
    reviewer: task.reviewer,
    progress: task.progress,
    checks: task.checks,
    note: task.note,
    blocked,
    updatedAt: task.updatedAt,
    lastDispatch: dispatches.length === 0 ? undefined : dispatches[dispatches.length - 1],
  }
}

/**
 * Read the board for an agent. Finished tasks are omitted by default so a
 * growing board does not flood the model context; `includeDone` brings them
 * back, and `full` also restores dispatch/message history.
 */
async function readProject(projectId, options = {}) {
  const includeDone = options.includeDone === true
  const full = options.full === true
  const board = await readBoard()
  const blockedTasks = new Set(board.decisions
    .filter((decision) => decision.status === 'open' && typeof decision.taskId === 'string')
    .map((decision) => decision.taskId))
  const scope = (tasks, decisions, projects) => {
    const visible = includeDone ? tasks : tasks.filter((task) => task.status !== 'done')
    return {
      tasks: visible.map((task) => taskForRead(task, full, blockedTasks.has(task.id))),
      counts: {
        projects,
        tasks: tasks.length,
        todo: tasks.filter((task) => task.status === 'todo').length,
        doing: tasks.filter((task) => task.status === 'doing').length,
        done: tasks.filter((task) => task.status === 'done').length,
        blocked: tasks.filter((task) => blockedTasks.has(task.id)).length,
        openDecisions: decisions.filter((decision) => decision.status === 'open').length,
      },
    }
  }
  if (projectId !== undefined) {
    const project = board.projects.find((entry) => entry.id === projectId)
    if (project === undefined) throw new Error(`unknown project ${projectId}`)
    const decisions = board.decisions.filter((decision) => decision.projectId === project.id)
    const tasks = board.tasks.filter((task) => task.projectId === project.id)
    const { tasks: visible, counts } = scope(tasks, decisions, 1)
    return { project, decisions, tasks: visible, counts }
  }
  const { tasks: visible, counts } = scope(board.tasks, board.decisions, board.projects.length)
  return { projects: board.projects, decisions: board.decisions, tasks: visible, counts }
}

async function answerDecision(input) {
  const id = text(input?.id, 'id', { required: true, max: 64 })
  const answer = text(input?.answer, 'answer', { required: true, max: 4000 })
  return serialize(async () => {
    const board = await readBoard()
    const decision = board.decisions.find((entry) => entry.id === id)
    if (decision === undefined) throw new Error(`unknown decision ${id}`)
    if (decision.status === 'answered') throw new Error(`decision ${id} is already answered`)
    decision.status = 'answered'
    decision.answer = answer
    decision.answeredAt = nowIso()
    board.updatedAt = nowIso()
    if (typeof decision.sourceSessionId !== 'string' || decision.sourceSessionId === '') {
      await persist(board)
      return { board }
    }
    // The answer and the send intent share one write: the answer is durable
    // before the side effect, and a crash before the send leaves the same
    // `pending` record a dispatch would leave, so it is never silently resent.
    const prepared = prepareDelivery(board, `decision:${decision.id}`, 'decision',
      { id: decision.id, answer: decision.answer })
    await persist(board)
    if (prepared.alreadySent) return { board, delivery: prepared.request.delivery }
    try {
      return await sendDelivery(board, prepared.request, decision.sourceSessionId,
        decisionReply(decision), 'queue', (delivery) => { decision.delivery = delivery })
    } catch (error) {
      return { board: await readBoard(), warning: `Answer saved, but delivery could not start: ${error.message}` }
    }
  })
}

async function deliverDecision(input) {
  const id = text(input?.id, 'id', { required: true, max: 64 })
  const force = input?.force === true
  return serialize(async () => {
    const board = await readBoard()
    const decision = board.decisions.find((entry) => entry.id === id)
    if (decision === undefined) throw new Error(`unknown decision ${id}`)
    if (decision.status !== 'answered') throw new Error(`decision ${id} has no answer yet`)
    if (typeof decision.sourceSessionId !== 'string' || decision.sourceSessionId === '') {
      throw new Error(`decision ${id} has no source session to deliver to`)
    }
    if (decision.delivery?.status === 'sent' && !force) {
      throw new Error(`decision ${id} was already delivered; pass force to send it again`)
    }
    return relayDecision(board, decision, force)
  })
}

async function relayDecision(board, decision, force = false) {
  const prepared = prepareDelivery(board, force ? randomUUID() : `decision:${decision.id}`, 'decision',
    { id: decision.id, answer: decision.answer })
  if (prepared.alreadySent) return { board, delivery: prepared.request.delivery }
  await persist(board)
  return sendDelivery(board, prepared.request, decision.sourceSessionId, decisionReply(decision), 'queue',
    (delivery) => { decision.delivery = delivery })
}

async function setTaskStatus(input) {
  const id = text(input?.id, 'id', { required: true, max: 64 })
  const status = text(input?.status, 'status', { required: true, max: 16 })
  if (!TASK_STATUSES.includes(status)) throw new Error(`status must be one of ${TASK_STATUSES.join(', ')}`)
  return serialize(async () => {
    const board = await readBoard()
    const task = board.tasks.find((entry) => entry.id === id)
    if (task === undefined) throw new Error(`unknown task ${id}`)
    task.status = status
    task.updatedAt = nowIso()
    board.updatedAt = nowIso()
    await persist(board)
    return { board }
  })
}

async function toggleCheck(input) {
  const taskId = text(input?.taskId, 'taskId', { required: true, max: 64 })
  const checkId = input?.checkId === undefined ? undefined : text(input.checkId, 'checkId', { required: true, max: 64 })
  const index = input?.index
  if (checkId === undefined && !Number.isInteger(index)) throw new Error('index is required and must be an integer')
  const ok = input?.ok
  if (ok !== undefined && typeof ok !== 'boolean') throw new Error('ok must be a boolean')
  if (checkId !== undefined && ok === undefined) throw new Error('ok is required when checkId is supplied')
  return serialize(async () => {
    const board = await readBoard()
    const task = board.tasks.find((entry) => entry.id === taskId)
    if (task === undefined) throw new Error(`unknown task ${taskId}`)
    const checks = Array.isArray(task.checks) ? task.checks : []
    const check = checkId === undefined ? checks[index] : checks.find((entry) => entry.id === checkId)
    if (check === undefined) {
      if (checkId === undefined) throw new Error(`index ${index} is out of range`)
      throw new Error('the acceptance item no longer exists; refresh the board and try again')
    }
    check.ok = ok === undefined ? check.ok !== true : ok
    task.progress = { passed: checks.filter((entry) => entry.ok === true).length, total: checks.length }
    task.updatedAt = nowIso()
    board.updatedAt = nowIso()
    await persist(board)
    return { board }
  })
}

async function createProject(input) {
  const name = text(input?.name, 'name', { required: true, max: 120 })
  const goal = text(input?.goal, 'goal', { max: 4000 }) ?? ''
  return serialize(async () => {
    const board = await readBoard()
    const project = {
      id: nextId(board.projects, 'P', 1),
      name,
      status: 'active',
      goal,
      currentTask: '',
      createdAt: nowIso(),
      updatedAt: nowIso(),
    }
    board.projects.push(project)
    board.updatedAt = nowIso()
    await persist(board)
    return { board, project: { ...project } }
  })
}

function newTask(board, project, title) {
  const task = {
    id: nextId(board.tasks, 'T', 3), projectId: project.id, title, status: 'todo',
    commander: 'claude', executor: 'deepseek', reviewer: 'human',
    progress: { passed: 0, total: 0 }, checks: [], note: '',
    createdAt: nowIso(), updatedAt: nowIso(),
  }
  board.tasks.push(task)
  return task
}

async function upsertTask(input) {
  const requestedId = text(input?.taskId, 'taskId', { max: 64 })
  const expected = input?.expected
  if (expected !== undefined && (requestedId === undefined || !isBoardRecord(expected))) {
    throw new Error('expected must be an object and requires taskId')
  }
  const title = text(input?.title, 'title', { max: 200 })
  if (title === '') throw new Error('title must not be empty')
  const note = text(input?.note, 'note', { max: 4000 })
  const commander = text(input?.commander, 'commander', { max: 64 })
  const executor = text(input?.executor, 'executor', { max: 64 })
  const reviewer = text(input?.reviewer, 'reviewer', { max: 64 })
  const status = text(input?.status, 'status', { max: 16 })
  if (status !== undefined && !TASK_STATUSES.includes(status)) {
    throw new Error(`status must be one of ${TASK_STATUSES.join(', ')}`)
  }
  const passed = optionalCount(input?.progressPassed, 'progressPassed')
  const total = optionalCount(input?.progressTotal, 'progressTotal')
  if (input?.checks !== undefined && !Array.isArray(input.checks)) throw new Error('checks must be an array')
  if (input?.doneChecks !== undefined && !Array.isArray(input.doneChecks)) throw new Error('doneChecks must be an array')
  const checks = Array.isArray(input?.checks)
    ? input.checks.map((entry) => {
      const label = text(typeof entry === 'string' ? entry : entry?.label, 'checks[].label', { required: true, max: 500 })
      const ok = typeof entry === 'object' && entry !== null && entry.ok === true
      const suppliedId = entry?.id
      const id = suppliedId === undefined || suppliedId === null
        ? suppliedId
        : text(suppliedId, 'checks[].id', { required: true, max: 64 })
      return { id, label, ok }
    })
    : undefined
  const doneChecks = Array.isArray(input?.doneChecks)
    ? input.doneChecks.map((entry) => text(entry, 'doneChecks[]', { required: true, max: 500 }))
    : undefined

  return serialize(async () => {
    const board = await readBoard()
    const projectId = text(input?.projectId, 'projectId', { max: 64 })
    let task
    if (requestedId !== undefined) {
      task = board.tasks.find((entry) => entry.id === requestedId)
      if (task === undefined) throw new Error(`unknown task ${requestedId}`)
      if (projectId !== undefined && task.projectId !== projectId) throw new Error('task does not belong to projectId')
      for (const [field, original] of Object.entries(expected ?? {})) {
        if (!['title', 'commander', 'executor', 'reviewer', 'note', 'checks'].includes(field)
          || !Object.hasOwn(input, field)) {
          throw new Error(`expected.${field} requires a corresponding editable field`)
        }
        const current = field === 'checks' ? task.checks ?? [] : task[field] ?? ''
        const matches = field === 'checks'
          ? Array.isArray(original) && current.length === original.length
            && current.every((check, index) => check.id === original[index]?.id && check.label === original[index]?.label)
          : current === original
        if (!matches) throw new Error('This task field changed while you were editing. Reopen the editor to see the latest values.')
      }
    } else {
      const project = projectOf(board, projectId)
      if (title === undefined) throw new Error('title is required when creating a task')
      task = newTask(board, project, title)
    }

    if (title !== undefined) task.title = title
    if (status !== undefined) task.status = status
    if (commander !== undefined) task.commander = commander
    if (executor !== undefined) task.executor = executor
    if (reviewer !== undefined) task.reviewer = reviewer
    if (note !== undefined) task.note = note
    if (passed !== undefined || total !== undefined) {
      const current = task.progress ?? { passed: 0, total: 0 }
      task.progress = { passed: passed ?? current.passed ?? 0, total: total ?? current.total ?? 0 }
    }
    if (checks !== undefined) {
      const previousChecks = task.checks ?? []
      const previousById = new Map(previousChecks.map((entry) => [entry.id, entry]))
      const reserved = new Set()
      for (const { id, label } of checks) {
        if (typeof id !== 'string') continue
        if (previousById.get(id)?.label !== label) {
          throw new Error('the acceptance item changed; refresh the board and try again')
        }
        if (reserved.has(id)) throw new Error('checks contains a repeated acceptance item ID')
        reserved.add(id)
      }
      const previousByLabel = new Map()
      for (const entry of previousChecks) {
        if (reserved.has(entry.id)) continue
        const matches = previousByLabel.get(entry.label) ?? []
        matches.push(entry)
        previousByLabel.set(entry.label, matches)
      }
      task.checks = checks.map((entry) => {
        // Explicit null starts a new item even when its label matches an old one.
        let match
        if (entry.id === undefined) match = previousByLabel.get(entry.label)?.shift()
        if (typeof entry.id === 'string') match = previousById.get(entry.id)
        return { id: match?.id ?? randomUUID(), label: entry.label, ok: match?.ok === true || entry.ok }
      })
    }
    if (doneChecks !== undefined) {
      const marks = new Set(doneChecks)
      task.checks = (task.checks ?? []).map((entry) => ({ ...entry, ok: entry.ok || marks.has(entry.label) }))
    }
    // The acceptance list is the source of truth for progress: an agent that
    // reports doneChecks must not leave the card at its old 0/N.
    if (checks !== undefined || doneChecks !== undefined || task.checks?.length > 0) {
      const list = Array.isArray(task.checks) ? task.checks : []
      task.progress = { passed: list.filter((entry) => entry.ok === true).length, total: list.length }
    }
    task.progress ??= { passed: 0, total: 0 }
    if (task.progress.passed > task.progress.total) throw new Error('progressPassed must not exceed progressTotal')
    task.updatedAt = nowIso()
    board.updatedAt = nowIso()
    await persist(board)
    return { task: { ...task }, board }
  })
}

function recordDispatch(task, project, note, delivery) {
  if (delivery.status !== 'sent') return
  task.status = 'doing'
  task.dispatches = [...(task.dispatches ?? []).slice(-9), { ...delivery, note }]
  task.updatedAt = nowIso()
  project.currentTask = task.id
  project.updatedAt = nowIso()
}

async function createAndDispatch(input) {
  const projectId = text(input?.projectId, 'projectId', { required: true, max: 64 })
  const title = text(input?.title, 'title', { required: true, max: 200 })
  const sessionId = text(input?.sessionId, 'sessionId', { required: true, max: 200 })
  const requestId = text(input?.requestId, 'requestId', { required: true, max: 200 })
  return serialize(async () => {
    const board = await readBoard()
    const project = projectOf(board, projectId)
    const prepared = prepareDelivery(board, requestId, 'createAndDispatch', { projectId, title, sessionId })
    // Task and send intent share one write; retries must reuse this task too.
    const task = prepared.request.taskId
      ? board.tasks.find((entry) => entry.id === prepared.request.taskId)
      : newTask(board, project, title)
    if (task === undefined) throw new Error('the dispatched task no longer exists; refresh the board')
    prepared.request.taskId = task.id
    if (prepared.alreadySent) return { board, task, delivery: prepared.request.delivery }
    board.updatedAt = nowIso()
    await persist(board)
    const result = await sendDelivery(board, prepared.request, sessionId, dispatchPrompt(task, project, ''), 'queue',
      (delivery) => recordDispatch(task, project, '', delivery))
    if (result.delivery.status === 'failed') throw new Error(result.delivery.error)
    return { ...result, task: result.board.tasks.find((entry) => entry.id === task.id) }
  })
}

async function dispatchTask(input) {
  const taskId = text(input?.taskId, 'taskId', { required: true, max: 64 })
  const sessionId = text(input?.sessionId, 'sessionId', { required: true, max: 200 })
  const note = text(input?.note, 'note', { max: 1000 }) ?? ''
  const mode = input?.mode === 'steer' ? 'steer' : 'queue'
  const requestId = text(input?.requestId, 'requestId', { max: 200, required: true })
  return serialize(async () => {
    const board = await readBoard()
    const task = board.tasks.find((entry) => entry.id === taskId)
    if (task === undefined) throw new Error(`unknown task ${taskId}`)
    const project = projectOf(board, task.projectId)
    const result = await deliverOnce(board, requestId, 'dispatchTask', { taskId, sessionId, note, mode },
      sessionId, dispatchPrompt(task, project, note), mode, (delivery) => recordDispatch(task, project, note, delivery))
    if (result.delivery.status === 'failed') throw new Error(result.delivery.error)
    return { ...result, task: result.board.tasks.find((entry) => entry.id === taskId) }
  })
}

async function sendMessage(input) {
  const sessionId = text(input?.sessionId, 'sessionId', { required: true, max: 200 })
  const body = text(input?.text, 'text', { required: true, max: 4000 })
  const taskId = text(input?.taskId, 'taskId', { max: 64 })
  const mode = input?.mode === 'steer' ? 'steer' : 'queue'
  const requestId = text(input?.requestId, 'requestId', { max: 200, required: true })
  return serialize(async () => {
    const board = await readBoard()
    const task = taskId === undefined ? undefined : board.tasks.find((entry) => entry.id === taskId)
    if (taskId !== undefined && task === undefined) throw new Error(`unknown task ${taskId}`)
    const bodyWithContext = task === undefined
      ? `【协作台 · 传话】来自人：\n${body}`
      : `【协作台 · 传话】关于任务 ${task.id} · ${task.title}\n来自人：\n${body}`
    const result = await deliverOnce(board, requestId, 'sendMessage', { sessionId, body, taskId, mode },
      sessionId, bodyWithContext, mode, (delivery) => {
        if (task === undefined || delivery.status !== 'sent') return
        task.messages = [...(Array.isArray(task.messages) ? task.messages : []).slice(-9), {
          text: body, at: delivery.at, sessionId: delivery.sessionId, sessionTitle: delivery.sessionTitle,
        }]
        task.updatedAt = nowIso()
      })
    if (result.delivery.status === 'failed') throw new Error(result.delivery.error)
    return { ...result, task: result.board.tasks.find((entry) => entry.id === taskId) }
  })
}

async function askDecision(input, source) {
  const title = text(input?.title, 'title', { required: true, max: 200 })
  const detail = text(input?.detail, 'detail', { max: 4000 }) ?? ''
  return serialize(async () => {
    const board = await readBoard()
    const taskId = text(input?.taskId, 'taskId', { max: 64 })
    const projectId = text(input?.projectId, 'projectId', { max: 64 })
    let task = taskId === undefined ? undefined : board.tasks.find((entry) => entry.id === taskId)
    if (taskId !== undefined && task === undefined) throw new Error(`unknown task ${taskId}`)
    if (task !== undefined && projectId !== undefined && task.projectId !== projectId) {
      throw new Error('task does not belong to projectId')
    }
    if (task === undefined && projectId === undefined && source?.sessionId) {
      const candidates = board.tasks.filter((entry) => entry.status === 'doing'
        && entry.dispatches?.at(-1)?.sessionId === source.sessionId
        && entry.dispatches.at(-1).status === 'sent')
      if (candidates.length > 1) throw new Error('multiple active tasks in this session; supply taskId or projectId')
      task = candidates[0]
    }
    if (task === undefined && projectId === undefined && board.projects.length > 1) {
      throw new Error('multiple projects; supply taskId or projectId')
    }
    const project = projectOf(board, task?.projectId ?? projectId)
    const decision = {
      id: nextId(board.decisions, 'D', 1),
      projectId: project.id,
      title,
      detail,
      status: 'open',
      answer: '',
      createdAt: nowIso(),
      answeredAt: null,
    }
    if (task !== undefined) decision.taskId = task.id
    if (typeof source?.sessionId === 'string' && source.sessionId !== '') {
      decision.sourceSessionId = source.sessionId
      decision.sourceSessionTitle = typeof source.sessionTitle === 'string' ? source.sessionTitle : ''
    }
    board.decisions.push(decision)
    board.updatedAt = nowIso()
    await persist(board)
    return { decision: { ...decision }, board }
  })
}

/* ------------------------------------------------------------------ */
/* Agent tools                                                         */
/* ------------------------------------------------------------------ */

function boardOutput(render) {
  return {
    schema: { type: 'object', additionalProperties: true },
    render,
  }
}

function registerTools(ctx) {
  ctx.effect(() => ctx.tools.register({
    name: 'collab_board_read',
    description: 'Read the human collaboration board (协作台): projects with their goal and current task, decision cards awaiting the human (待拍板) together with the answer once one is given, tasks with commander/executor/reviewer roles, status, progress, acceptance checks and note, plus counts for the returned scope. Done tasks are omitted by default to keep the read small: pass includeDone to include them, and full for dispatch/message history. A task reports blocked=true while an open decision is tied to it. Call it before picking up board work and again before reporting, so status and evidence stay current.',
    parameters: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Optional project id. Omit to read the whole board.' },
        includeDone: { type: 'boolean', description: 'Include finished tasks. Defaults to false.' },
        full: { type: 'boolean', description: 'Return complete task records, including dispatch and message history. Defaults to false.' },
      },
      additionalProperties: false,
    },
    output: boardOutput((_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }]),
    async execute(args) {
      return readProject(args?.projectId, args ?? {})
    },
  }), 'team-board: collab_board_read')

  ctx.effect(() => ctx.tools.register({
    name: 'collab_task_upsert',
    description: 'Create or update one task on the human collaboration board (协作台). Omit taskId to create the next task id; pass taskId to update roles, status, progress, acceptance checks or the note. Checks keep their done state when the same label is passed again, so re-send the full check list with doneChecks naming the ones you have just proven.',
    parameters: {
      type: 'object',
      properties: {
        taskId: { type: 'string', description: 'Existing task id such as T-078. Omit to create a task.' },
        projectId: { type: 'string', description: 'Project id; defaults to the first project.' },
        title: { type: 'string', description: 'Task title. Required when creating.' },
        status: { type: 'string', enum: TASK_STATUSES, description: 'todo, doing or done.' },
        commander: { type: 'string', description: 'Who directs the task.' },
        executor: { type: 'string', description: 'Who executes it.' },
        reviewer: { type: 'string', description: 'Who accepts it.' },
        progressPassed: { type: 'integer', minimum: 0, maximum: Number.MAX_SAFE_INTEGER, description: 'Passed count; derived from checks when a checklist exists.' },
        progressTotal: { type: 'integer', minimum: 0, maximum: Number.MAX_SAFE_INTEGER, description: 'Total count; must be at least passed. Derived from checks when a checklist exists.' },
        checks: {
          type: 'array',
          items: { type: 'string' },
          description: 'Full replacement acceptance-check list. Existing done marks survive by label.',
        },
        doneChecks: {
          type: 'array',
          items: { type: 'string' },
          description: 'Labels of checks that now pass.',
        },
        note: { type: 'string', description: 'Free-form status note shown on the card.' },
      },
      additionalProperties: false,
    },
    output: boardOutput((_args, value) => [{ type: 'text', text: JSON.stringify(value?.task ?? value, null, 2) }]),
    async execute(args) {
      return upsertTask(args)
    },
  }), 'team-board: collab_task_upsert')

  ctx.effect(() => ctx.tools.register({
    name: 'collab_decision_ask',
    description: 'Post one 待拍板 card on the human collaboration board (协作台) when a decision blocks your work. The human answers it in the board page, and the answer is delivered back into the asking session automatically; it also stays readable with collab_board_read. Use one card per decision and keep the title short.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Short question title.' },
        detail: { type: 'string', description: 'Context the human needs to decide. **bold** is supported.' },
        projectId: { type: 'string', description: 'Project id. Must match taskId when both are supplied. Required if task/session context is ambiguous.' },
        taskId: { type: 'string', description: 'Task this question blocks. Determines the project; always pass this for dispatched work.' },
      },
      required: ['title'],
      additionalProperties: false,
    },
    output: boardOutput((_args, value) => [{ type: 'text', text: JSON.stringify(value?.decision ?? value, null, 2) }]),
    async execute(args, exec) {
      // Remember who asked so the human's answer can be relayed back. A plain
      // subagent disposes after its turn, so its question routes to the
      // top-level parent; a Team teammate is woken in place.
      return askDecision(args, decisionSource(exec?.agent))
    },
  }), 'team-board: collab_decision_ask')
}

/* ------------------------------------------------------------------ */
/* Client RPC                                                          */
/* ------------------------------------------------------------------ */

const OPERATIONS = {
  state: () => getState(),
  listSessions: () => listLiveSessions(),
  answerDecision,
  setTaskStatus,
  toggleCheck,
  createProject,
  upsertTask,
  createAndDispatch,
  dispatchTask,
  sendMessage,
  deliverDecision,
}

function reply(rpcId, result) {
  return Response.json({ type: 'server-response', rpcId, result })
}

/**
 * The page only needs board state; the delivery-dedupe log is a Host detail and
 * would otherwise grow the payload of every poll.
 */
function pageResult(value) {
  if (!isBoardRecord(value) || !isBoardRecord(value.board) || !Object.hasOwn(value.board, 'deliveryRequests')) {
    return value
  }
  const { deliveryRequests: _internal, ...board } = value.board
  return { ...value, board }
}

function registerRpc(ctx) {
  const connection = ctx.connection
  if (typeof connection?.fetch?.register !== 'function') return
  const stop = connection.fetch.register({
    path: RPC_PATH,
    methods: ['POST'],
    requestBody: 'buffered',
    async fetch(request) {
      if (request.method !== 'POST') return new Response('method not allowed', { status: 405 })
      const contentType = request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase()
      if (contentType !== 'application/json') return new Response('content type must be application/json', { status: 415 })
      let message
      try {
        message = await request.json()
      } catch {
        return new Response('body is not JSON', { status: 400 })
      }
      const call = message?.payload
      const rpcId = typeof message?.rpcId === 'string' ? message.rpcId : 'invalid-request'
      if (
        message === null || typeof message !== 'object'
        || message.type !== 'client-request'
        || typeof message.rpcId !== 'string'
        || message.method !== ENDPOINT
        || call === null || typeof call !== 'object'
        || typeof call.method !== 'string'
        || !Object.hasOwn(call, 'payload')
      ) {
        return reply(rpcId, { ok: false, error: { code: 'team-board/bad-request', message: 'Invalid team board request.', details: {} } })
      }
      const operation = OPERATIONS[call.method]
      if (typeof operation !== 'function') {
        return reply(rpcId, { ok: false, error: { code: 'team-board/unknown-method', message: `Unknown board operation ${call.method}`, details: {} } })
      }
      try {
        return reply(rpcId, { ok: true, value: pageResult(await operation(call.payload)) })
      } catch (error) {
        return reply(rpcId, {
          ok: false,
          error: {
            code: 'team-board/failed',
            message: String(error?.message ?? error),
            details: {},
          },
        })
      }
    },
  })
  ctx.effect(() => stop, 'team-board: rpc route')
}

/* ------------------------------------------------------------------ */
/* Entry                                                               */
/* ------------------------------------------------------------------ */

export function apply(ctx) {
  runtime = ctx
  ctx.effect(() => {
    void readBoard().catch((error) => {
      ctx.logger?.warn?.('team-board: failed to prepare the board file', error)
    })
    return () => {}
  }, 'team-board: prepare board file')
  registerTools(ctx)
  registerRpc(ctx)
}

export const inject = ['tools', 'connection']
