import type { GItem } from "../galaxy"
import { galaxyCode } from "../inspire"

/**
 * 素材标签索引：3,802 条片段的 `tags` 字段大多为空，因此标签从
 * name / author / tags / cat 派生 —— 用一组确定性的关键词规则，无随机、无外部依赖。
 * 标签以 g11n 键表示（`tag.*`）；作者标签以 `@` 前缀原样展示。
 *
 * 两处派生兜底（都不改数据文件，只在索引层算）：
 * 1. 作者反推 —— `id` 本身编码了作者（`0x_sarthak_hungry_penguin_30` → `0x_sarthak`），
 *    `name` 首段是同一个 handle 的展示形态（`0x-Sarthak`）。两边能对上就当作者，
 *    对不上就保持空串，绝不瞎猜。
 * 2. 样式可用性 —— Tailwind 片段依赖产物 CSS，CSS 没随片段入库，渲染出来是裸 HTML。
 *    `tw===1` 且没有任何可解析样式 → 判定「样式缺失」，UI 可据此置灰。
 */

export interface TagRule {
  key: string
  re: RegExp
}

export const TAG_RULES: TagRule[] = [
  { key: "tag.threeD", re: /3d|three[- ]?d|isometric|perspective|parallax/ },
  { key: "tag.glass", re: /glass|frost|blur|translucen|acrylic|glassmorph/ },
  { key: "tag.neumorph", re: /neumorph|soft[- ]?ui|claymorph|skeuomorph/ },
  { key: "tag.gradient", re: /gradient|mesh[- ]?gradient|aurora|conic|linear-gradient/ },
  { key: "tag.shadow", re: /shadow|elevation|depth|drop-shadow/ },
  { key: "tag.hover", re: /hover|mousemove|cursor/ },
  { key: "tag.skeleton", re: /skeleton|shimmer|placeholder[- ]?load|ghost/ },
  { key: "tag.loading", re: /load|spinner|progress|indeterminate|pulse|meter/ },
  { key: "tag.ripple", re: /ripple|ink|water|waveform/ },
  { key: "tag.morph", re: /morph|morphing|shape[- ]?shift|metaball/ },
  { key: "tag.text", re: /text|type|typo|title|heading|label|font|glitch/ },
  { key: "tag.icon", re: /icon|glyph|symbol|emoji/ },
  { key: "tag.toggle", re: /toggle|switch/ },
  { key: "tag.checkbox", re: /checkbox|check[- ]?box|tick/ },
  { key: "tag.radio", re: /radio/ },
  { key: "tag.tooltip", re: /tooltip|popover|hint|balloon/ },
  { key: "tag.notification", re: /notif|toast|snackbar|alert|banner|badge/ },
  { key: "tag.form", re: /form|field|select|dropdown|validation|stepper/ },
  { key: "tag.input", re: /input|textarea|search|otp|pin/ },
  { key: "tag.card", re: /card|tile|panel|surface/ },
  { key: "tag.button", re: /button|btn|cta|action/ },
  { key: "tag.border", re: /border|outline|stroke|ring|frame/ },
  { key: "tag.animated", re: /anim|motion|transition|keyframe|spring|ease/ },
  { key: "tag.dark", re: /dark|night|black/ },
  { key: "tag.light", re: /light|white|day|bright/ },
  { key: "tag.minimal", re: /minimal|simple|clean|flat|subtle/ },
]

export interface GalaxyFilterOpts {
  cat?: string
  query?: string
  tags?: string[]
  /** 只保留「有可解析样式」的素材（剔除 Tailwind 僵尸条目）；默认 false = 行为不变 */
  styledOnly?: boolean
}

export interface GalaxyIndex {
  byId: Map<string, GItem>
  /** 有命中的标签键，按命中数量降序 */
  tags: string[]
  tagCounts: Record<string, number>
  idsByTag: Record<string, string[]>
  /** 某条素材的标签（g11n 键或 @作者） */
  tagsOf: (id: string) => string[]
  filter: (opts: GalaxyFilterOpts) => GItem[]
}

const WORD_STOP = new Set(["the", "and", "for", "with", "a", "an", "of", "to", "in", "on", "by", "ui", "css", "html", "demo", "test"])

/** handle 只允许字母数字与 `._-`，且不以分隔符开头 */
const HANDLE_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/

/** handle 长度上限，超长不认（防把整句当作者） */
const HANDLE_MAX_LEN = 32

function normHandle(s: string): string {
  return s.toLowerCase().replace(/[-_.]+/g, "")
}

/**
 * 作者反推：`id` 与 `name` 是同一条素材的两种写法，`<handle>` 两边只差大小写与分隔符。
 * 判据是「整条 round-trip 对得上」，不是「首段像不像」：
 *   - `name` 必须恰好两段（`<handle>` + `形容词-动物-序号`）；
 *   - `id` 取能与 `name` 首段对上（归一化后相等）的**最长**前缀作为 handle；
 *   - 该前缀剩下的片段连起来必须等于 `name` 的第二段。
 * 正样本 `0x3ther_afraid-eagle-38` ↔ `0x3ther afraid-eagle-38`、
 * `0x_sarthak_hungry_penguin_30` ↔ `0x-Sarthak hungry-penguin-30`。
 * 任一条不满足（名字被截断、没有 handle 形态、id 不以序号结尾等）→ 空串，不猜。
 */
export function inferAuthor(id: string, name: string): string {
  if (!id || !name) return ""
  const parts = name.split(" ").filter(Boolean)
  if (parts.length !== 2) return ""
  const head = parts[0]
  const slug = parts[1].toLowerCase()
  const segs = id.split("_")
  if (segs.length < 2 || !/\d+$/.test(segs[segs.length - 1])) return ""
  let handle = ""
  let tail = ""
  for (let k = 1; k < segs.length; k++) {
    const cand = segs.slice(0, k).join("_")
    if (cand.length < 2 || cand.length > HANDLE_MAX_LEN || !HANDLE_RE.test(cand)) continue
    if (normHandle(cand) !== normHandle(head)) continue
    handle = cand
    tail = segs.slice(k).join("-").toLowerCase()
  }
  if (!handle || tail !== slug) return ""
  return handle
}

/** 作者：优先用数据里的 `author`，为空才反推 */
export function authorOf(item: GItem): string {
  const a = (item.author || "").trim()
  return a || inferAuthor(item.id, item.name)
}

const STYLE_BLOCK = /<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi
const CSS_COMMENT = /\/\*[\s\S]*?\*\//g
/** `sanitizeSnippet` 会给每条素材注入 blanket 降级，它不是作者自己的样式，量样式时必须剔掉 */
const REDUCED_MOTION = /@media[^{}]*prefers-reduced-motion[^{}]*\{(?:[^{}]|\{[^{}]*\})*\}/gi

export interface StyleInfo {
  /** `<style>` 块数量 */
  blocks: number
  /** 去掉注释、空白与注入降级后的 CSS 字符数 */
  chars: number
  /** 是否存在作者自己的可解析样式 */
  styled: boolean
}

export function styleInfo(code: string): StyleInfo {
  const src = code || ""
  STYLE_BLOCK.lastIndex = 0
  let m: RegExpExecArray | null
  let blocks = 0
  let chars = 0
  while ((m = STYLE_BLOCK.exec(src))) {
    blocks++
    const css = m[1].replace(CSS_COMMENT, "").replace(REDUCED_MOTION, "")
    chars += css.trim().length
  }
  STYLE_BLOCK.lastIndex = 0
  return { blocks, chars, styled: chars > 0 }
}

export function hasUsableStyle(code: string): boolean {
  return styleInfo(code).styled
}

/** 僵尸条目：依赖 Tailwind（`tw===1`）但片段里没有任何可解析样式，渲染出来是裸 HTML */
export function isStyleMissing(item: GItem, code: string = galaxyCode(item.id)): boolean {
  return item.tw === 1 && !hasUsableStyle(code)
}

export function tagsFor(item: GItem): string[] {
  const author = authorOf(item)
  const hay = (item.name + " " + item.tags + " " + author + " " + item.cat).toLowerCase()
  const out: string[] = []
  if (item.tw) out.push("tag.network")
  for (const rule of TAG_RULES) if (rule.re.test(hay)) out.push(rule.key)
  if (author) out.push("@" + author)
  return out
}

export function buildGalaxyIndex(items: GItem[]): GalaxyIndex {
  const byId = new Map<string, GItem>()
  const tagMap = new Map<string, string[]>()
  const tagCounts: Record<string, number> = {}

  for (const it of items) {
    byId.set(it.id, it)
    const tags = tagsFor(it)
    tagMap.set(it.id, tags)
    for (const t of tags) {
      // 作者标签只用于展示与搜索，不作为规范标签进入标签云（否则会膨胀到上千项）
      if (t.startsWith("@")) continue
      tagCounts[t] = (tagCounts[t] || 0) + 1
      const list = tagMap.get("__by__" + t)
      if (list) list.push(it.id)
      else tagMap.set("__by__" + t, [it.id])
    }
  }

  const idsByTag: Record<string, string[]> = {}
  for (const [k, v] of tagMap) if (k.startsWith("__by__")) idsByTag[k.slice(6)] = v

  const tags = Object.keys(tagCounts).sort((a, b) => {
    const byCount = tagCounts[b] - tagCounts[a]
    return byCount !== 0 ? byCount : a < b ? -1 : 1
  })

  const filter = (opts: GalaxyFilterOpts): GItem[] => {
    const active = (opts.tags || []).filter(Boolean)
    let base: GItem[]
    if (active.length) {
      // 从命中数最少的标签开始求交集，减少比较量
      const sorted = [...active].sort((a, b) => (idsByTag[a] || []).length - (idsByTag[b] || []).length)
      const first = idsByTag[sorted[0]] || []
      base = first.map((id) => byId.get(id)).filter(Boolean) as GItem[]
      for (let i = 1; i < sorted.length; i++) {
        const set = new Set(idsByTag[sorted[i]] || [])
        base = base.filter((x) => set.has(x.id))
        if (!base.length) break
      }
    } else {
      base = items
    }
    if (opts.cat && opts.cat !== "__all") base = base.filter((x) => x.cat === opts.cat)
    const q = (opts.query || "").trim().toLowerCase()
    if (q) {
      const words = q.split(/\s+/).filter((w) => w && !WORD_STOP.has(w))
      base = base.filter((x) => {
        const hay = (x.name + " " + authorOf(x) + " " + x.tags + " " + x.cat + " " + x.id).toLowerCase()
        return words.every((w) => hay.includes(w))
      })
    }
    if (opts.styledOnly) base = base.filter((x) => !isStyleMissing(x))
    return base
  }

  return {
    byId,
    tags,
    tagCounts,
    idsByTag,
    tagsOf: (id) => tagMap.get(id) || [],
    filter,
  }
}

let cache: { items: GItem[]; index: GalaxyIndex } | null = null

/** 进程内缓存：同一次会话只构建一次（3820 条 × 26 条规则，约数毫秒） */
export function galaxyIndex(items: GItem[]): GalaxyIndex {
  if (cache && cache.items === items) return cache.index
  const index = buildGalaxyIndex(items)
  cache = { items, index }
  return index
}
