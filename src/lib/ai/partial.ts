/**
 * 容错的流式 JSON 增量解析器。
 *
 * 背景：AI 生成设计时 JSON 是**逐字流出来**的，任何时刻 buffer 的尾巴都是截断的
 * （半个对象、半个字符串）。旧实现把原始文本塞进 `<pre>`，用户盯一大坨字符，
 * 最后一次性 applyDesign —— 中间什么都没发生。
 *
 * 这里的做法：**手写括号/引号状态机**，从截断文本里只抠出「已完整闭合」的屏，
 * 让上层每拿到一屏就临时画到画布上（见 `live.ts`）。
 *
 * 为什么不能 `JSON.parse` 整体：流一定抛。整体 parse 只能在结束后用一次。
 * 本文件**只对单个已闭合的元素**做 `JSON.parse`（那段文本保证是完整合法对象），
 * 外层结构全靠状态机。
 *
 * 三条铁律：
 * 1. **半个对象绝对不返回** —— 返回了就会渲染出坏元素，所以只认配对括号闭合的那一刀。
 * 2. **绝不抛错** —— 畸形输入返回「能返回的部分 + 空数组」。所以循环里没有任何
 *    可能抛的调用，字符越界、退化输入、乱码都不炸。
 * 3. **纯逻辑、零运行时依赖** —— 只 `import type`，测试直接断言，不牵进 React / 画布。
 *
 * 字符串字面量的处理（整个文件最容易错的地方）：
 * 只要进了字符串，`{` `}` `[` `]` `,` 全是普通字符，不参与深度计数；
 * `\"` 是被转义的引号，**不能**当成字符串结束。判据不是「前面有没有反斜杠」，
 * 而是维护一个 `esc` 标志：`\` 置位，下一个字符消费掉标志。
 * 这样 `\\"`（反斜杠 + 引号）会被正确当成**字符串结束**，而 `\"` 不是。
 */
import type { AiNode, AiScreen } from "./schema"
import type { CanvasComp, Page, PartKind } from "../../types"

export interface ScanResult {
  /** 已完整闭合的屏（顺序即流里出现的顺序） */
  screens: AiScreen[]
  /** 正在写、还没写完的那一屏的名字；空串表示还没读到 */
  pendingName: string
  /** 顶层 JSON 完整闭合（screens 的 `]` 与外层 `}` 都到齐） */
  complete: boolean
}

// ---------------------------------------------------------------- 归一化常量

/** 画布是 4dp 网格，坐标与尺寸一律取整到 4 的倍数 */
const GRID = 4
const DEF_PAGE_W = 412
const DEF_PAGE_H = 892
const DEF_BG = "#FEF7FF"
const MIN_SIDE = GRID
const PAGE_MIN = 120
const PAGE_MAX = 4096
const NAME_MAX = 24
const TEXT_MAX = 80
const GAP = 160

const HEX = /^#?[0-9a-fA-F]{3,8}$/

/** 常见 kind 的兜底尺寸。本文件不 import `lib/spec`（那是运行时代码，会把
 *  画布依赖拖进测试），所以只带一份**够用**的默认表；缺表内项用通用兜底。 */
const KIND_DEF: Record<string, { w: number; h: number }> = {
  text: { w: 200, h: 24 },
  title: { w: 280, h: 40 },
  divider: { w: 380, h: 8 },
  dividertext: { w: 380, h: 32 },
  appbar: { w: 412, h: 88 },
  navbar: { w: 412, h: 72 },
  tabbar: { w: 412, h: 80 },
  input: { w: 380, h: 56 },
  search: { w: 380, h: 56 },
  primary: { w: 200, h: 52 },
  button: { w: 120, h: 44 },
  card: { w: 380, h: 200 },
  list: { w: 380, h: 320 },
  image: { w: 380, h: 240 },
  cover: { w: 412, h: 240 },
  avatar: { w: 48, h: 48 },
  fab: { w: 56, h: 56 },
  iconbtn: { w: 48, h: 48 },
}
const DEF_KIND = { w: 160, h: 52 }
const ROUND_KINDS = new Set(["avatar", "fab", "iconbtn"])

const isFiniteNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v)
const snap = (v: number): number => Math.round(v / GRID) * GRID
const clamp = (v: number, lo: number, hi: number): number => (lo > hi ? lo : Math.max(lo, Math.min(hi, v)))
const span = (v: number, lo: number, hi: number): number => clamp(snap(v), lo, hi)

/** 只保留已知的、有限数；越界夹取；结果恒 ≥ MIN_SIDE 且 4dp 对齐 */
function side(raw: unknown, def: number, lo: number, hi: number): number {
  const v = isFiniteNum(raw) ? raw : def
  return Math.max(MIN_SIDE, span(v, MIN_SIDE, Math.max(MIN_SIDE, hi)))
}

function str(raw: unknown, max: number): string | undefined {
  if (typeof raw !== "string") return undefined
  return raw.length > max ? raw.slice(0, max) : raw
}

/** AiNode → AiScreen.nodes 的一项。kind 非字符串/空串的节点直接丢弃（不留垃圾元素）。 */
function toNode(raw: unknown, w: number, h: number): AiNode | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  const kind = typeof r.kind === "string" ? r.kind.trim() : ""
  if (!kind) return null
  const d = KIND_DEF[kind] || DEF_KIND
  const nw = side(r.w, d.w, MIN_SIDE, w)
  const nh = side(r.h, d.h, MIN_SIDE, h)
  const node: AiNode = {
    kind: kind as PartKind,
    x: clamp(snap(isFiniteNum(r.x) ? r.x : 0), 0, Math.max(0, w - nw)),
    y: clamp(snap(isFiniteNum(r.y) ? r.y : 0), 0, Math.max(0, h - nh)),
    w: nw,
    h: nh,
  }
  const text = str(r.text, TEXT_MAX)
  if (text !== undefined) node.text = text
  const note = str(r.note, 160)
  if (note !== undefined) node.note = note
  const variant = str(r.variant, 16)
  if (variant) node.variant = variant
  const anim = str(r.anim, 32)
  if (anim) node.anim = anim
  if (typeof r.toggle === "boolean") node.toggle = r.toggle
  if (isFiniteNum(r.link) && Number.isInteger(r.link) && r.link >= 0) node.link = r.link
  else if (typeof r.link === "string" && r.link.trim()) node.link = r.link.trim().slice(0, 40)
  return node
}

/** 单个已闭合元素 → AiScreen。任何一步失败都返回 null（宁可不返回也不返回坏的）。 */
function toScreen(raw: unknown, index: number): AiScreen | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  const w = span(isFiniteNum(r.w) ? r.w : DEF_PAGE_W, PAGE_MIN, PAGE_MAX)
  const h = span(isFiniteNum(r.h) ? r.h : DEF_PAGE_H, PAGE_MIN, PAGE_MAX)
  const rawName = typeof r.name === "string" ? r.name.trim().slice(0, NAME_MAX) : ""
  const nodesRaw = Array.isArray(r.nodes) ? r.nodes : []
  const nodes: AiNode[] = []
  for (const n of nodesRaw) {
    const node = toNode(n, w, h)
    if (node) nodes.push(node)
  }
  const bgRaw = typeof r.bg === "string" ? r.bg.trim() : ""
  return {
    name: rawName || "页面 " + (index + 1),
    w,
    h,
    bg: HEX.test(bgRaw) ? bgRaw : DEF_BG,
    nodes,
  }
}

// ---------------------------------------------------------------- 状态机

const M_PROSE = 0 // 还没进 JSON（前导自然语言 / 代码围栏 / 空）
const M_SEEK = 1 // 已在 JSON 里，等 `"screens": [`
const M_SCREENS = 2 // 正在读 screens 数组
const M_DONE = 3 // 顶层闭合，收工

interface St {
  buf: string
  pos: number
  inStr: boolean
  esc: boolean
  depth: number
  mode: number
  bodyFound: boolean
  bodyIsArray: boolean
  /** screens 数组「内部」的深度：{...} 包裹时是 2，裸数组时是 1 */
  screensDepth: number
  /** 当前未闭合元素的起始下标，-1 表示不在元素里 */
  elemStart: number
  screensClosed: boolean
  complete: boolean
  expectColon: boolean
  afterColon: boolean
  /** 只在 depth<=2 时累积（找 "screens" 键用），其余一律不记，避免长文本 O(n²) */
  raw: string
  screens: AiScreen[]
}

function fresh(): St {
  return {
    buf: "",
    pos: 0,
    inStr: false,
    esc: false,
    depth: 0,
    mode: M_PROSE,
    bodyFound: false,
    bodyIsArray: false,
    screensDepth: -1,
    elemStart: -1,
    screensClosed: false,
    complete: false,
    expectColon: false,
    afterColon: false,
    raw: "",
    screens: [],
  }
}

const isWs = (c: string): boolean => c === " " || c === "\n" || c === "\r" || c === "\t"

function pushScreen(st: St, end: number): void {
  const start = st.elemStart
  st.elemStart = -1
  if (start < 0) return
  let raw: unknown
  try {
    // 这一段一定是完整闭合的对象，逐元素 parse 是安全的
    raw = JSON.parse(st.buf.slice(start, end))
  } catch {
    return // 畸形元素：跳过，但状态机继续（后面可能还有好屏）
  }
  const s = toScreen(raw, st.screens.length)
  if (s) st.screens.push(s)
}

/** 从 st.pos 往后吃字符。喂多少吃多少，可反复调用（O(增量)）。 */
function advance(st: St): void {
  const buf = st.buf
  const n = buf.length
  let i = st.pos
  while (i < n) {
    // 顶层已闭合：剩下的字符全是噪音（收尾的 ``` 或闲聊），不再计深度
    if (st.mode === M_DONE) {
      i = n
      break
    }
    const c = buf[i]

    // ---- 字符串字面量内部：一切结构字符都是普通字符 ----
    if (st.inStr) {
      if (st.esc) st.esc = false
      else if (c === "\\") st.esc = true
      else if (c === '"') {
        st.inStr = false
        // 刚结束一个字符串：它在 depth<=2 且还没进 screens 时有可能是 "screens" 键
        if (st.mode !== M_SCREENS && st.mode !== M_DONE && st.bodyFound && st.depth <= 2 && st.raw === "screens") {
          st.expectColon = true
        }
      } else if (st.depth <= 2 && st.raw.length < 24) st.raw += c
      i++
      continue
    }

    if (isWs(c)) {
      i++
      continue
    }

    // ---- `"screens"` 之后必须紧跟 : 再跟 [，否则不是数组入口 ----
    if (st.afterColon) {
      st.afterColon = false
      if (c === "[") {
        st.mode = M_SCREENS
        st.screensDepth = st.depth + 1
        st.depth++
        st.elemStart = -1
        i++
        continue
      }
      // 不是数组 → 落回常规处理（下面的分支会重新看这个 c）
    } else if (st.expectColon) {
      st.expectColon = false
      if (c === ":") {
        st.afterColon = true
        i++
        continue
      }
    }

    if (c === '"') {
      st.inStr = true
      st.esc = false
      st.raw = ""
      i++
      continue
    }

    if (c === "{") {
      if (!st.bodyFound) {
        st.bodyFound = true
        st.bodyIsArray = false
        st.mode = M_SEEK
      }
      st.depth++
      if (st.mode === M_SCREENS && st.depth === st.screensDepth + 1 && st.elemStart < 0) st.elemStart = i
      i++
      continue
    }

    if (c === "[") {
      if (!st.bodyFound) {
        // 裸数组：整体就是 screens
        st.bodyFound = true
        st.bodyIsArray = true
        st.mode = M_SCREENS
        st.screensDepth = 1
        st.depth = 1
        st.elemStart = -1
        i++
        continue
      }
      st.depth++
      i++
      continue
    }

    if (c === "}") {
      // 元素闭合的那一刀 —— 唯一的「屏提交点」
      if (st.mode === M_SCREENS && st.depth === st.screensDepth + 1 && st.elemStart >= 0) {
        pushScreen(st, i + 1)
      }
      if (st.depth <= 0) {
        i++
        continue // 游离的 }：忽略（不能让 depth 变负，否则后面的真实 JSON 全乱）
      }
      st.depth--
      // 顶层闭合。**只有真的读到过 screens 才算结束**；否则这多半是前导自然语言里的
      // 孤零零花括号（"参考 {x} 这个写法："），复位成 PROSE 继续往后找真正的 JSON。
      if (st.depth === 0 && (st.screensClosed || st.bodyIsArray)) {
        st.mode = M_DONE
        st.complete = true
      } else if (st.depth === 0) {
        st.mode = M_PROSE
        st.bodyFound = false
        st.bodyIsArray = false
        st.screensClosed = false
        st.elemStart = -1
      }
      i++
      continue
    }

    if (c === "]") {
      if (st.mode === M_SCREENS && st.depth === st.screensDepth) st.screensClosed = true
      if (st.depth <= 0) {
        i++
        continue // 游离的 ]：忽略
      }
      st.depth--
      if (st.depth === 0 && (st.screensClosed || st.bodyIsArray)) {
        st.mode = M_DONE
        st.complete = true
      } else if (st.depth === 0) {
        st.mode = M_PROSE
        st.bodyFound = false
        st.bodyIsArray = false
        st.screensClosed = false
        st.elemStart = -1
      }
      i++
      continue
    }

    // 其它字符（自然语言残余 / 逗号 / 数字碎片）直接跳过，不崩
    i++
  }
  st.pos = i
}

const NAME_RE = /"name"\s*:\s*"((?:[^"\\]|\\.)*)"/

function unquote(s: string): string {
  try {
    return JSON.parse('"' + s + '"') as string
  } catch {
    return s
  }
}

/** 正在写的那一屏的名字（AI 通常先写 name）。没在写屏、或名字还没闭合 → ""。 */
function pendingOf(st: St): string {
  if (st.mode !== M_SCREENS || st.elemStart < 0) return ""
  const m = NAME_RE.exec(st.buf.slice(st.elemStart, st.pos))
  if (!m) return ""
  return unquote(m[1]).trim().slice(0, NAME_MAX)
}

function snapshot(st: St): ScanResult {
  return { screens: st.screens.slice(), pendingName: pendingOf(st), complete: st.complete }
}

/** 纯函数版：一次性扫全 buffer。有状态版（createStreamScanner）走的是同一段代码。 */
export function scanStream(buf: string): ScanResult {
  const st = fresh()
  st.buf = typeof buf === "string" ? buf : ""
  advance(st)
  return snapshot(st)
}

/** 从任意截断的流式文本里，抠出所有「已完整闭合」的屏 */
export function extractScreens(buf: string): AiScreen[] {
  return scanStream(buf).screens
}

/** 正在写、还没写完的那一屏的名字（AI 通常先写 name），空串表示还没读到 */
export function pendingScreenName(buf: string): string {
  return scanStream(buf).pendingName
}

// ---------------------------------------------------------------- 有状态版

export interface StreamScanner {
  /** 追加一段增量并推进状态机（O(本次增量)，不是 O(全量)） */
  push(chunk: string): ScanResult
  /** 当前快照，不推进 */
  snapshot(): ScanResult
  /** 清空重来（换一次生成时调用） */
  reset(): void
  /** 已吃进去的总字符数（调试 / 测试用） */
  readonly consumed: number
}

/**
 * 有状态版：同一个 buffer 每来一个 delta 就要扫一次，纯函数版会每次从头扫。
 * 这里只往回吃**新增的字符**，已闭合的屏缓存复用 —— 于是整体 O(n)。
 */
export function createStreamScanner(): StreamScanner {
  let st = fresh()
  return {
    push(chunk: string): ScanResult {
      if (typeof chunk === "string" && chunk.length) {
        st.buf += chunk
        advance(st)
      }
      return snapshot(st)
    },
    snapshot(): ScanResult {
      return snapshot(st)
    },
    reset(): void {
      st = fresh()
    },
    get consumed(): number {
      return st.pos
    },
  }
}

// ---------------------------------------------------------------- AiScreen[] → Page[]

const num = (v: number): number => (Number.isFinite(v) ? v : 0)

function toComp(n: AiNode, id: string): CanvasComp {
  const w = Math.max(MIN_SIDE, num(n.w))
  const h = Math.max(MIN_SIDE, num(n.h))
  return {
    id,
    kind: n.kind,
    x: clamp(snap(num(n.x)), 0, Math.max(0, w)),
    y: clamp(snap(num(n.y)), 0, Math.max(0, h)),
    w: snap(w),
    h: snap(h),
    text: typeof n.text === "string" ? n.text : "",
    icon: "",
    src: "",
    variant: typeof n.variant === "string" && n.variant ? n.variant : "filled",
    anim: typeof n.anim === "string" && n.anim && n.anim !== "none" ? n.anim : "none",
    duration: 600,
    delay: 0,
    loop: false,
    radius: ROUND_KINDS.has(n.kind) ? 999 : 16,
    link: "",
    back: false,
    gid: "",
    locked: false,
    note: typeof n.note === "string" ? n.note : "",
    on: n.toggle === undefined ? true : !n.toggle,
    htmlId: "",
    htmlCode: "",
  }
}

/**
 * 把已解析的屏变成可渲染的 Page[]。确定性输出：同一份输入两次调用 deepEqual。
 *
 * id 策略：`ai-<屏序>`（页）与 `ai-<屏序>-<组件序>`（组件）。不用 uid()、不用 name 派生 ——
 * ① 名字会重复（两屏都叫「详情」），派生必然撞号；② uid() 每次调用都不同，
 * 会让 `liveDocFrom` 的合并判定失效、也让 React 每次重渲染都认成新页面。
 * 顺序即流里出现的顺序，重跑解析得到的是同一组 id。
 *
 * 4dp：坐标与尺寸在 toScreen / toComp 两侧都过 snap，保证画布网格与 snapBox 落点一致。
 */
export function screensToPages(screens: AiScreen[]): Page[] {
  const list = Array.isArray(screens) ? screens : []
  const pages: Page[] = []
  const idByIndex: string[] = []
  const idByName = new Map<string, string>()
  let x = 0

  list.forEach((s, i) => {
    const id = "ai-" + i
    idByIndex.push(id)
    const name = typeof s.name === "string" && s.name.trim() ? s.name.trim().slice(0, NAME_MAX) : "页面 " + (i + 1)
    if (!idByName.has(name)) idByName.set(name, id)
    const w = Math.max(MIN_SIDE, snap(isFiniteNum(s.w) ? s.w : DEF_PAGE_W))
    const h = Math.max(MIN_SIDE, snap(isFiniteNum(s.h) ? s.h : DEF_PAGE_H))
    const bgRaw = typeof s.bg === "string" ? s.bg.trim() : ""
    const nodes = Array.isArray(s.nodes) ? s.nodes : []
    const comps = nodes.filter((n): n is AiNode => !!n && typeof n === "object").map((n, j) => toComp(n, id + "-" + j))
    pages.push({
      id,
      name,
      bg: HEX.test(bgRaw) ? bgRaw : DEF_BG,
      bgSize: "",
      bgCls: "",
      w,
      h,
      x,
      y: 0,
      comps,
      swipeLeft: "",
      swipeRight: "",
      swipeUp: "",
      swipeDown: "",
    })
    x += w + GAP
  })

  // link 回填：数字 → 同序屏，字符串 → 首个同名屏。自引用置空（自己跳自己没意义）。
  list.forEach((s, i) => {
    const page = pages[i]
    const nodes = Array.isArray(s.nodes) ? s.nodes : []
    nodes.forEach((n, j) => {
      const comp = page.comps[j]
      if (!comp || !n || n.link === undefined) return
      let target = ""
      if (typeof n.link === "number") target = idByIndex[n.link] || ""
      else if (typeof n.link === "string") target = idByName.get(n.link) || ""
      if (target && target !== page.id) comp.link = target
    })
  })

  return pages
}