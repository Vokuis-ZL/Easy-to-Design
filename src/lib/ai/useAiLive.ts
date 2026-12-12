/**
 * AI 生成过程的状态机（**模块级**）—— 把 `live.ts` 的契约接进 React。
 *
 * 为什么状态不能放组件 `useState`（AGENTS.md「组件会卸载的状态」）：
 * 流式推进发生在 `await generateDesign(...)` 的回调里，而面板里的 tab 切换、
 * 折叠、任何一次 re-render 都不该把「已经生成了几屏」清零。放模块级，
 * 状态只跟着**这一次生成**走，不跟着组件的挂载周期走。
 *
 * 但模块级状态必须有唯一的收敛口，否则会留残状态：
 * - `cancelAiLive()` —— 用户点取消 / 面板卸载 / provider 报错 / 校验失败
 * - `clearAiLive()` —— 用户确认落库之后
 * 两者都只动这里的状态，**一个字节都不碰用户的 `doc`**（临时副本在 `store.doc` 里）。
 *
 * 推进粒度：**按屏，不按组件**。`partial.ts` 的状态机只吐「已完整闭合」的屏
 * （流式 JSON 的尾部随时是截断的，半个组件落进画布会渲染出坏元素），
 * 这里直接用它的 `ScanResult`，绝不自己再解析一遍。
 *
 * `AiLive`（`live.ts`）是**只读契约**，所以「生成中 / 待确认」这两个阶段
 * 记在本文件自己的 `AiLiveStore.phase` 上，不污染那个已交付并被 29 项测试守死的结构。
 */
import { useMemo, useSyncExternalStore } from "react"
import type { Doc, Page } from "../../types"
import { AI_LIVE_IDLE, advanceLive, beginLive, liveDocFrom, liveProgress, type AiLive } from "./live"
import { createStreamScanner, screensToPages, type StreamScanner } from "./partial"

/**
 * 三个阶段：
 * - `idle`     无 live（渲染层回到真实 doc）
 * - `streaming` 正在流式生成
 * - `confirm`  流已收完、校验通过，**停在待确认**等用户拍板
 */
export type AiLivePhase = "idle" | "streaming" | "confirm"

export interface AiLiveStore {
  phase: AiLivePhase
  /** 给 `AiLiveOverlay` 的只读契约 */
  live: AiLive
  /** 已完整闭合的屏（预览渲染这一份，不渲染用户原有的页面） */
  pages: Page[]
  /** 临时预览 doc —— **临时副本**，`liveDocFrom()` 每次返回新对象，绝不写回用户的 doc */
  doc: Doc | null
  /** 累积的原始流文本（折叠区，默认收起） */
  raw: string
  rawOpen: boolean
}

const IDLE: AiLiveStore = { phase: "idle", live: AI_LIVE_IDLE, pages: [], doc: null, raw: "", rawOpen: false }

let store: AiLiveStore = IDLE
let scanner: StreamScanner | null = null
let controller: AbortController | null = null
/** 已提交给 `store` 的屏数 / 正在写的那一屏名 —— 用来判断「这一段 delta 有没有推进」 */
let screensDone = 0
let pendingName = ""
/** raw 单独放模块变量：绝大多数 delta 不推进任何东西，不该触发 re-render */
let rawBuf = ""

const listeners = new Set<() => void>()

function emit(): void {
  for (const l of Array.from(listeners)) l()
}

function subscribe(l: () => void): () => void {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

/** `useSyncExternalStore` 的 getSnapshot：引用只在状态真的变了时才换 */
function getSnapshot(): AiLiveStore {
  return store
}

/**
 * 开始一次生成。返回 `AbortSignal` 交给 provider，中止走 `cancelAiLive()`。
 *
 * `pendingName` 传「厂商 / 模型名」—— 用户在这个阶段唯一能问的问题是「它到底在给我调什么」。
 */
export function beginAiLive(pendingNameIn: string): AbortSignal {
  // 上一次没收尾的（例如面板被切走又切回来）先掐掉，绝不叠加两个 scanner
  controller?.abort()
  scanner = createStreamScanner()
  controller = new AbortController()
  screensDone = 0
  pendingName = ""
  rawBuf = ""
  store = { ...IDLE, phase: "streaming", live: { ...beginLive(), pendingName: pendingNameIn } }
  emit()
  return controller.signal
}

/**
 * 喂一段流式增量。**按屏推进**：只有 `partial.ts` 抠出新的完整屏时才重建预览与进度。
 *
 * `baseDoc` 是用户当前的 doc —— 只被 `liveDocFrom()` 读取来拼临时副本，绝不被写。
 */
export function pushAiLive(chunk: string, baseDoc: Doc): void {
  if (!scanner || store.phase !== "streaming") return
  if (typeof chunk !== "string" || !chunk) return
  rawBuf += chunk
  const r = scanner.push(chunk)
  const grew = r.screens.length !== screensDone || r.pendingName !== pendingName
  // 没推进就不 emit：一次生成能到上千个 delta，逐个 re-render 会把面板拖死
  if (!grew && !store.rawOpen) return
  screensDone = r.screens.length
  pendingName = r.pendingName
  const pages = screensToPages(r.screens)
  store = {
    ...store,
    live: advanceLive(store.live, pages, r.pendingName),
    pages,
    doc: liveDocFrom(baseDoc, pages),
    raw: rawBuf,
  }
  emit()
}

/**
 * 流收完（拿到完整 `raw`）后**补一刀**。
 *
 * 为什么需要它：provider 只在**流式**分支里调 `onDelta`。关掉「流式输出」时
 * 整段 JSON 一次性返回，全程零回调 —— 不补这一刀，非流式用户的预览永远是空的
 * （而且是「看起来正常但什么也没发生」的那种空，最难查）。
 *
 * 刻意**重建 scanner 再整体喂一遍**，而不是往现有 scanner 上追加：
 * `partial.ts` 的状态机是「buffer 的纯函数」，用完整 raw 从零重扫得到的结果
 * 与逐段 push 的结果**逐字节一致**（`screensToPages` 的 id 是下标派生、确定性的），
 * 所以流式与非流式两条路在这里收敛成同一个状态。追加则会在流式下把文本喂两遍。
 */
export function flushAiLive(text: string, baseDoc: Doc): void {
  if (store.phase !== "streaming") return
  if (typeof text !== "string") return
  rawBuf = text
  scanner = createStreamScanner()
  const r = scanner.push(text)
  screensDone = r.screens.length
  pendingName = r.pendingName
  const pages = screensToPages(r.screens)
  store = {
    ...store,
    live: advanceLive(store.live, pages, r.pendingName),
    pages,
    doc: liveDocFrom(baseDoc, pages),
    raw: rawBuf,
  }
  emit()
}

/**
 * 流收完且校验通过：停在**待确认**，预览与取消按钮都还在，等用户拍板。
 *
 * 进度推到渐近公式的**上界**：流已经不会再推进了，此刻还显示「正在解析」是骗人。
 * 上界取自 `liveProgress` 自己（传一个大 n 就命中它的 clamp），不另写一个魔数 ——
 * 且它**仍然不到 100%**，因为「完成」的语义属于用户拍板那一刻，不属于「生成中」。
 */
export function settleAiLive(): void {
  if (store.phase !== "streaming") return
  store = { ...store, phase: "confirm", live: { ...store.live, progress: liveProgress(Number.MAX_SAFE_INTEGER) } }
  emit()
}

/** 取消并回退：中止请求 + 丢弃临时副本。**不碰用户的 doc** */
export function cancelAiLive(): void {
  controller?.abort()
  resetAiLive()
}

/** 确认落库（或任何主动收尾）之后：清掉 live，不中止（请求已经结束了） */
export function clearAiLive(): void {
  resetAiLive()
}

/** 清零（测试与「重置」入口用，同 `libview.resetLibView` 的角色） */
export function resetAiLive(): void {
  scanner = null
  controller = null
  screensDone = 0
  pendingName = ""
  rawBuf = ""
  store = IDLE
  emit()
}

export function toggleAiLiveRaw(): void {
  store = { ...store, raw: rawBuf, rawOpen: !store.rawOpen }
  emit()
}

/**
 * 当前状态的只读快照 —— 组件外（命令面板、快捷键、测试）的读取入口。
 *
 * 刻意**不给可变引用**：拿到的对象改了也不会影响模块状态，所以调用方不可能
 * 「顺手把 live 改坏了」—— 状态只有 `begin/push/flush/settle/cancel/clear` 这几条路能改。
 */
export function getAiLive(): AiLiveStore {
  return store
}

export interface AiLiveApi extends AiLiveStore {
  begin: typeof beginAiLive
  push: typeof pushAiLive
  flush: typeof flushAiLive
  settle: typeof settleAiLive
  cancel: typeof cancelAiLive
  clear: typeof clearAiLive
  toggleRaw: typeof toggleAiLiveRaw
}

const begin = beginAiLive
const push = pushAiLive
const flush = flushAiLive
const settle = settleAiLive
const cancel = cancelAiLive
const clear = clearAiLive

/** 接进组件的入口。函数引用全是模块级常量，重渲染不会导致订阅抖动。 */
export function useAiLive(): AiLiveApi {
  const s = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  return useMemo(
    () => ({ ...s, begin, push, flush, settle, cancel, clear, toggleRaw: toggleAiLiveRaw }),
    [s],
  )
}
