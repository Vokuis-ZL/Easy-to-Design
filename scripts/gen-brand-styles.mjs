#!/usr/bin/env node
/**
 * 抓各品牌官网的真实样式 —— 品牌 1:1 还原的第一步。
 *
 *   node scripts/gen-brand-styles.mjs > src/brands-web.generated.ts
 *
 * ## 抓什么
 *
 * - `og:image`：品牌自己的分享封面（卡片上直接铺它，比任何生成的图都真）
 * - 主色 / 背景 / 墨色：CSS 与内联样式里的 hex/rgb 频次统计（跳过纯灰，
 *   取最「饱和」的那个当强调色；最频繁的亮色当背景、暗色当墨色）
 * - 字体：第一个非纯回退的 `font-family`
 * - 圆角：`border-radius` 的 px 众数
 *
 * ## 边界
 *
 * - 只 GET 首页 HTML（≤256KB），不执行 JS、不下载子资源。
 * - 并发 4，单站超时 8 秒 —— 这是「读样式」不是压测。
 * - 抓不到就标 `ok:false`，调用方回落到 `brands.ts` 里那份人工值。
 *   **人工值永远是兜底**，不是替代品。
 */
import { readFileSync, writeFileSync } from "node:fs"

const header = `/**
 * 品牌官网的真实样式 —— **生成文件**，别手改（改 \`scripts/gen-brand-styles.mjs\` 后重跑）。
 *
 * 每条都是「从官网首页抓回来的」：主色 / 背景 / 墨色取 CSS 里的频次统计，
 * 字体与圆角取众数，og 是该站自己的分享封面。\`ok:false\` = 没抓到（403 / 超时 / 没有官网），
 * 调用方此时回落到 \`brands.ts\` 里那份人工值。
 */

export interface BrandWebStyle {
  id: string
  url: string
  ok: boolean
  og: string
  primary: string
  bg: string
  ink: string
  radius: number
  font: string
}

`


/** id → 官网。默认 https://<id>.com，这里只列例外与要跳过的。 */
const OVERRIDES = {
  "linear.app": "https://linear.app",
  "opencode.ai": "https://opencode.ai",
  "mistral.ai": "https://mistral.ai",
  "together.ai": "https://together.ai",
  "x.ai": "https://x.ai",
  runwayml: "https://runwayml.com",
  cal: "https://cal.com",
  clay: "https://clay.earth",
  "bmw-m": "https://www.bmw-m.com",
  spotify: "https://spotify.com",
  nintendo: "https://nintendo.com",
}
/** 没有官网可抓的（历史页面 / 内部原型）—— 直接用手工值。 */
const SKIP = new Set(["dell-1996", "nintendo-2001", "emerald-dev", "clay"])

const urlOf = (id) => OVERRIDES[id] || `https://${id}.com`

/** 从 brands.ts 里抠出 id（不 import TS，脚本跑在 node 下）。 */
function brandIds() {
  const src = readFileSync("src/brands.ts", "utf8")
  const block = src.slice(src.indexOf("BASE_BRANDS"), src.indexOf("/** 真实品牌 + 应用原型"))
  return [...block.matchAll(/\{"id":"([^"]+)"/g)].map((m) => m[1])
}

const hex = /#([0-9a-f]{3,8})\b/gi
const rgb = /rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/gi

function toHsl(r, g, b) {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  return [max === r ? ((g - b) / d + (g < b ? 6 : 0)) : max === g ? (b - r) / d + 2 : (r - g) / d + 4, s, l]
}

const isGray = (hsl) => hsl[1] < 0.12
const isLight = (hsl) => hsl[2] > 0.72
const isDark = (hsl) => hsl[2] < 0.28

/** 统计一段 HTML/CSS 里的颜色，按「饱和度 × 频次」给强调色排序。 */
function colorsOf(text) {
  const tally = new Map()
  for (const m of text.matchAll(hex)) {
    let h = m[1]
    if (h.length === 3) h = h.split("").map((c) => c + c).join("")
    if (h.length !== 6) continue
    tally.set(h.toLowerCase(), (tally.get(h.toLowerCase()) || 0) + 1)
  }
  for (const m of text.matchAll(rgb)) {
    const v = [1, 2, 3].map((i) => Number(m[i]))
    const h = v.map((n) => n.toString(16).padStart(2, "0")).join("")
    tally.set(h, (tally.get(h) || 0) + 1)
  }
  const rows = [...tally.entries()].map(([hexv, n]) => {
    const r = parseInt(hexv.slice(0, 2), 16)
    const g = parseInt(hexv.slice(2, 4), 16)
    const b = parseInt(hexv.slice(4, 6), 16)
    return { hex: "#" + hexv, n, hsl: toHsl(r, g, b) }
  })
  const sat = rows.filter((r) => !isGray(r.hsl)).sort((a, b) => b.hsl[1] * b.n - a.hsl[1] * a.n)
  const light = rows.filter((r) => isLight(r.hsl)).sort((a, b) => b.n - a.n)
  const dark = rows.filter((r) => isDark(r.hsl)).sort((a, b) => b.n - a.n)
  return {
    primary: sat[0]?.hex || "",
    bg: light[0]?.hex || "",
    ink: dark[0]?.hex || "",
  }
}

function fontOf(text) {
  const m = /font-family\s*:\s*([^;}"]+)/i.exec(text)
  if (!m) return ""
  const first = m[1].split(",")[0].trim().replace(/^["']|["']$/g, "")
  // 只写回退栈（system-ui / serif）等于没抓
  if (!first || /^(system-ui|sans-serif|serif|monospace|inherit|initial)$/i.test(first)) return ""
  return first
}

function radiusOf(text) {
  const tally = new Map()
  for (const m of text.matchAll(/border-radius\s*:\s*(\d+(?:\.\d+)?)px/gi)) {
    tally.set(m[1], (tally.get(m[1]) || 0) + 1)
  }
  const best = [...tally.entries()].sort((a, b) => b[1] - a[1])[0]
  return best ? Math.round(Number(best[0])) : 0
}

function ogOf(text, base) {
  const m =
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i.exec(text) ||
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i.exec(text)
  if (!m) return ""
  try {
    return new URL(m[1], base).toString()
  } catch {
    return ""
  }
}

async function one(id) {
  const url = urlOf(id)
  const ac = new AbortController()
  const timer = setTimeout(() => ac.abort(), 8000)
  try {
    const res = await fetch(url, {
      signal: ac.signal,
      headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36" },
      redirect: "follow",
    })
    if (!res.ok) return { id, url, ok: false }
    const text = (await res.text()).slice(0, 256 * 1024)
    const c = colorsOf(text)
    return {
      id,
      url: res.url || url,
      ok: true,
      og: ogOf(text, res.url || url),
      primary: c.primary,
      bg: c.bg,
      ink: c.ink,
      radius: radiusOf(text),
      font: fontOf(text),
    }
  } catch {
    return { id, url, ok: false }
  } finally {
    clearTimeout(timer)
  }
}

async function pool(items, n, fn) {
  const out = []
  let i = 0
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < items.length) {
        const k = i++
        out[k] = await fn(items[k])
        process.stderr.write(".")
      }
    }),
  )
  return out
}

const ids = brandIds().filter((id) => !SKIP.has(id))
process.stderr.write(`\n抓 ${ids.length} 个品牌官网\n`)
const rows = await pool(ids, 4, one)
writeFileSync(
  "src/brands-web.generated.ts",
  header +
    "export const BRANDS_WEB: Record<string, BrandWebStyle> = " +
    JSON.stringify(Object.fromEntries(rows.map((r) => [r.id, r])), null, 1)
      .split("\n")
      .join("\n")
      .replace(/"([a-z]+)":/g, "$1:") +
    "\n",
  "utf8",
)
process.stderr.write(`\n完成：${rows.filter((r) => r.ok).length}/${rows.length} 抓到\n`)

