import { emit } from "@tauri-apps/api/event"

/**
 * AI 往返记录 —— 监测页第 4 区的数据源。
 *
 * 为什么需要它：AI 出问题时，第一个该看的是「我到底给它发了什么、它答了什么」。
 * 那两段文本在**发送之后就不存在于任何地方**了（面板上的 `aiLive.raw` 是流式响应，
 * 把它标成「提示词」会让人对着自己的回答调试 —— 而回答通常是对的，
 * 于是查了半天提示词，方向一开始就错了）。
 *
 * ##  为什么必须有跨窗口广播
 *
 * 2026-10-18：监测窗口是 Rust `window_open` 开出来的**第二个 webview**，
 * 而每个 webview 有**各自独立的 JS 堆**。所以本模块那个模块级数组
 * 在监测窗口里**永远是空的** —— 用户看到的是「尚未发起请求」，
 * 而主窗口明明刚发过一次。这不是「没数据」，是「数据在另一个进程映像里」。
 *
 * 修法是 `emit`/`listen`（Tauri 的事件总线是跨 webview 的）：
 * 主窗口记一条就广播，监测窗口订阅。这条通道不传业务数据只传这一次往返，
 * 所以「payload 能不能被第三方读到」不构成额外暴露面 —— 它本来就来自本地前端。
 *
 * ## 为什么极小
 *
 * 纯内存、固定长度、无持久化、无过滤。20 条足够覆盖「刚才那次失败」；
 * 再多只是内存。**刻意不落盘**：落盘就等于把用户的设计上下文存到盘上等它过期。
 */

/** 一次请求的元信息。全是可选的：调用方拿得到什么就传什么 */
export interface InjectedMeta {
  /** 厂商 / 模型名，出错时用户会先报这个 */
  model?: string
  /** 这次请求是否要求 JSON（生成 / 改图 / 重绘是，对话 / 备注不是） */
  json?: boolean
}

/** 一次完整往返：发出去的 + 回来的 */
export interface AiExchange {
  /** 发出去的**完整**提示词（含注入的规范） */
  prompt: string
  /** 模型的返回文本。请求失败时是错误信息而不是空串 —— 空串会读成「它啥也没说」 */
  response: string
  meta: InjectedMeta
  at: number
}

/** 上限。`shift()` 而不是取模的循环队列：这个量级下 O(n) 完全无所谓，可读性更值钱 */
const LIMIT = 20

/** 跨 webview 的广播频道名。与 `src-tauri/src/collab.rs` 的 `collab://msg` 同一套前缀法。 */
export const EXCHANGE_EVENT = "etd://ai-exchange"

const buf: AiExchange[] = []
const listeners = new Set<(x: AiExchange) => void>()

function emitLocal(x: AiExchange): void {
  for (const l of Array.from(listeners)) l(x)
}

/**
 * 跨窗口广播。**永不抛**：不在 Tauri 里（浏览器构建 / vitest）时 `emit` 会直接 reject，
 * 而这条日志的全部价值是「安静地记下来」，不该因为发不出去就把调用方也带崩。
 */
async function broadcast(x: AiExchange): Promise<void> {
  try {
    await emit(EXCHANGE_EVENT, x)
  } catch {
    /* 浏览器里没有事件总线 —— 那就只有本窗口的监听者 */
  }
}

/**
 * 记一次**真正发出去**的提示词。空文本不入缓冲 —— 记录一条空的会让「尚未发起请求」
 * 这句话变成谎话，而这条日志的全部价值就是它不说谎。
 *
 * @param response 这一次的返回文本；留空表示「还没有返回」（请求进行中）。
 */
export function recordInjectedPrompt(prompt: string, meta: InjectedMeta = {}, response = ""): AiExchange | null {
  if (typeof prompt !== "string" || !prompt.trim()) return null
  const entry: AiExchange = { prompt, response, meta, at: Date.now() }
  // 同一条请求会记两次（发出一次、返回一次），所以先按 prompt 去掉上一条空返回
  const i = buf.length - 1
  if (i >= 0 && buf[i].prompt === prompt && !buf[i].response) buf.pop()
  buf.push(entry)
  while (buf.length > LIMIT) buf.shift()
  emitLocal(entry)
  void broadcast(entry)
  return entry
}

/** 旧 → 新。返回副本：调用方改了返回的数组不该改到缓冲本身 */
export function getInjectedPrompts(): AiExchange[] {
  return buf.slice()
}

/** 最近一次往返，没有就是 null（= 界面上的「尚未发起请求」） */
export function latestExchange(): AiExchange | null {
  return buf.length ? buf[buf.length - 1] : null
}

/** 最近一次注入的提示词文本，没有就是 null */
export function latestInjectedPrompt(): string | null {
  return buf.length ? buf[buf.length - 1].prompt : null
}

/** 订阅**本窗口**的新记录。返回退订函数 */
export function onInjectedPrompts(cb: (x: AiExchange) => void): () => void {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

/**
 * 把一条来自**别的窗口**的记录并进本地视图。
 *
 * 监测窗口专用：它的本模块缓冲天生是空的（另一个 JS 堆），
 * 所以收到广播只更新 React state，不进 `buf` —— 否则它会把自己刚收到的又广播回去。
 */
export function adoptRemoteExchange(x: AiExchange): void {
  if (!x || typeof x.prompt !== "string" || !x.prompt.trim()) return
  emitLocal(x)
}

/** 清零（测试与「新会话」用，角色同 `libview.resetLibView`） */
export function resetInjectedPrompts(): void {
  buf.length = 0
}