import { mkComp, mkPage } from "../store/persist"
import { PARTS } from "../data"
import { exportHTML } from "../codegen"
import { TPLS, type Tpl } from "../templates"
import { BRAND_TPLS, type BrandTpl } from "../brand-templates"
import { BRANDS, type Brand } from "../brands"
import { LUCIDE_NAMES } from "../lucide/icons"
import { DEFAULT_PRESET } from "../material"
import type { Doc, M3Theme, Page, ThemeKey } from "../types"

const valid = new Set<string>(PARTS.map((q) => q.kind))

function itemsToComps(items: Tpl["items"]): Page["comps"] {
  return items
    .filter((it) => valid.has(it.kind))
    .map((it) => {
      const c = mkComp(it.kind, it.x, it.y, "", "")
      if (it.w) c.w = Math.round(it.w)
      if (it.h) c.h = Math.round(it.h)
      if (it.text !== undefined) c.text = String(it.text).slice(0, 60)
      if (it.note) c.note = String(it.note).slice(0, 120)
      if (it.style) c.style = String(it.style).slice(0, 40)
      return c
    })
}

export function tplPage(tp: Tpl, w: number, h: number): Page {
  const p = mkPage("tpl-" + tp.id, tp.name, 0)
  p.w = w
  p.h = h
  p.bg = tp.bg
  p.comps = itemsToComps(tp.items)
  return p
}

const DEF_M3: M3Theme = {
  preset: DEFAULT_PRESET,
  dark: false,
  contrast: "medium",
  shape: "rounded",
  font: "system",
  emphasized: true,
  motion: "standard",
  brand: null,
}

function previewDoc(p: Page, theme: ThemeKey, brand: Brand | null): Doc {
  return {
    id: "doc-tpl-preview",
    name: p.name,
    activePage: p.id,
    view: { x: 0, y: 0, z: 1 },
    theme,
    device: "custom",
    selected: "",
    m3: brand
      ? { ...DEF_M3, brand: { primary: brand.primary, bg: brand.bg, ink: brand.ink, radius: brand.radius, font: brand.font } }
      : { ...DEF_M3 },
    pages: [p],
  } as Doc
}

const cache = new Map<string, string>()

/** 模板预览 = 真实导出器产物：卡片所见即导出所得，不做假线框 */
export function tplPreviewHTML(tp: Tpl, w: number, h: number, theme: ThemeKey = "mui"): string {
  const key = "tpl:" + tp.id + ":" + w + "x" + h + ":" + theme
  const hit = cache.get(key)
  if (hit) return hit
  const p = tplPage(tp, w, h)
  const html = exportHTML(p, previewDoc(p, theme, null)).replace(/<script>[\s\S]*?<\/script>/g, "")
  cache.set(key, html)
  return html
}

export function brandTplPage(bt: BrandTpl): Page {
  const p = mkPage("btpl-" + bt.id, bt.name, 0)
  p.w = bt.w
  p.h = bt.h
  p.bg = bt.bg
  p.comps = itemsToComps(bt.items)
  return p
}

/** 品牌版式预览：用该品牌主题色渲染它自己的真实版式 */
export function brandTplPreviewHTML(brand: Brand, bt: BrandTpl): string {
  const key = "btpl:" + bt.id
  const hit = cache.get(key)
  if (hit) return hit
  const p = brandTplPage(bt)
  const html = exportHTML(p, previewDoc(p, "mui", brand)).replace(/<script>[\s\S]*?<\/script>/g, "")
  cache.set(key, html)
  return html
}

const BRAND_IDS = new Set(BRANDS.map((b) => b.id))

export function brandTplsOf(brandId: string): BrandTpl[] {
  return BRAND_TPLS.filter((b) => b.brandId === brandId)
}

export function brandTplOf(brandId: string): BrandTpl | null {
  return brandTplsOf(brandId)[0] || null
}

/** 版式声明的图标名必须在 Lucide 仓库里真实存在，否则调用方要回退 */
export function safeTplIcon(bt: BrandTpl): string {
  return LUCIDE_NAMES.includes(bt.icon) ? bt.icon : "layout-grid"
}

/** 品牌自身的标记名合法性（防止上游写错导致空图标） */
export const BRAND_TPL_IDS = BRAND_TPLS.map((b) => b.id)
export const TPL_IDS = TPLS.map((t) => t.id)
export const VALID_BRAND_IDS = BRAND_IDS
