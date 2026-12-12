/**
 * 对话队列 —— 对齐 opencode 的「排队 / 引导」。
 *
 * ## opencode 的语义（这里是照抄的部分）
 *
 * 一个回合正在跑的时候，输入框**不是禁用的**。用户在里敲的东西有两个去处：
 *
 * - **排队（queue）**：回车即入队，本轮结束后自动按顺序发出去。
 *   适合「等它画完这一屏，再让它改配色」这类**有先后**的需求。
 * - **引导（steer）**：`Alt+Enter` 立刻中断当前请求，把这句话当作新指令发出去。
 *   适合「方向错了，别画了」—— 此时等它画完再纠正纯属浪费。
 *
 * 两者的差别不是快捷键不同，而是**要不要保住当前这半截输出**：
 * 排队保，引导不保。所以引导必须是显式组合键，不能是回车。
 *
 * ## 为什么是纯函数
 *
 * 队列的每个操作（入队 / 出队 / 删除 / 编辑 / 重排）都在 UI 之外，
 * 这样状态迁移可以单独测 —— 而这类「只在本轮结束后才跑」的逻辑，
 * 在界面上最难复现（要真的等一次请求结束）。
 */

export interface QueuedMsg {
  id: string
  text: string
  /** 入队时间（ms）。只用于稳定排序与测试断言，不显示 */
  at: number
}

/** 一轮结束时该干什么 —— 由调用方决定怎么执行，本模块只判类型。 */
export type SendAction = "send" | "queue" | "steer" | "ignore"

/**
 * 回车 / 组合键的决策表。
 *
 * | 忙碌 | 有内容 | 修饰键 | 结果 |
 * |---|---|---|---|
 * | 否 | 是 | 任意 | `send`（普通发送） |
 * | 是 | 是 | 无 | `queue` |
 * | 是 | 是 | Alt/Meta | `steer` |
 * | 任意 | 否 | 任意 | `ignore` |
 *
 *  `Meta` 也算引导：macOS 上 Alt 常被输入法占用，只认 Alt 会让 Mac 用户
 * 根本触发不了引导。`Ctrl` **不算** —— 它是「换行」的既有约定（Ctrl+Enter 发送），
 * 把它抢过来会让老用户的肌肉记忆出错。
 */
export function sendAction(opts: { busy: boolean; hasText: boolean; altKey?: boolean }): SendAction {
  if (!opts.hasText) return "ignore"
  if (!opts.busy) return "send"
  return opts.altKey ? "steer" : "queue"
}

let seq = 0

export function newQueueId(now = Date.now()): string {
  seq = (seq + 1) % 10_000
  return "q" + now.toString(36) + seq.toString(36)
}

export function enqueue(list: QueuedMsg[], text: string, now = Date.now()): QueuedMsg[] {
  const t = text.trim()
  if (!t) return list
  return [...list, { id: newQueueId(now), text: t, at: now }]
}

/** 取出队首；空队列返回 `null`（调用方据此决定不发请求）。 */
export function takeFirst(list: QueuedMsg[]): { first: QueuedMsg | null; rest: QueuedMsg[] } {
  if (!list.length) return { first: null, rest: list }
  return { first: list[0], rest: list.slice(1) }
}

export function removeQueued(list: QueuedMsg[], id: string): QueuedMsg[] {
  // 没命中就原样返回同一个数组：`filter` 会造一个新数组，让「什么都没发生」
  // 也触发一次重渲染（下游 memo 全部失效）。
  return list.some((x) => x.id === id) ? list.filter((x) => x.id !== id) : list
}

/** 编辑后为空 = 删除。留一条空消息在队列里没有任何意义，只会让下一轮多发一次空请求。 */
export function editQueued(list: QueuedMsg[], id: string, text: string): QueuedMsg[] {
  const t = text.trim()
  if (!t) return removeQueued(list, id)
  return list.map((x) => (x.id === id ? { ...x, text: t } : x))
}

/** 上下移动一位（`delta` 只认 ±1，其余夹取）。越界原样返回，不抛。 */
export function moveQueued(list: QueuedMsg[], id: string, delta: number): QueuedMsg[] {
  const i = list.findIndex((x) => x.id === id)
  if (i < 0) return list
  const j = Math.max(0, Math.min(list.length - 1, i + (delta < 0 ? -1 : 1)))
  if (i === j) return list
  const next = list.slice()
  const [it] = next.splice(i, 1)
  next.splice(j, 0, it)
  return next
}

/** 测试用：把自增序号归零，避免用例之间互相影响 id。 */
export function __resetQueueSeq(): void {
  seq = 0
}
