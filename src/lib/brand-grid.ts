/**
 * 主题面板的「75 家品牌网格」筛选逻辑。
 *
 * 为什么单独成文件：
 * - 组件文件只导出组件（react-refresh 约定），这里全是纯函数；
 * - 筛选 / 搜索 / 分类计数能被 vitest 直接覆盖（覆盖率只统计 src/lib）。
 *
 * 浏览状态（搜索词 / 分类）放**模块级**而不是组件 state：
 * 切到别的 tab 时 ThemePanel 会卸载，组件 state 一并消失，
 * 用户回来就得重新输一遍搜索词 —— 与 `src/lib/libview.ts` 的灵感库状态同理。
 */
import { brandMatchesQuery } from "./libview"

export interface BrandRow {
  id: string
  name: string
  category: string
  desc: string
  primary: string
  bg: string
  ink: string
  radius: number
  font: string
}

export interface BrandGridState {
  q: string
  cat: string
}

export const BRAND_GRID: BrandGridState = { q: "", cat: "__all" }

export function setBrandGridQuery(q: string): void {
  BRAND_GRID.q = q
}

export function setBrandGridCat(cat: string): void {
  BRAND_GRID.cat = cat
}

/** 复位（主题 tab 的默认视图 / 测试入口） */
export function resetBrandGrid(): void {
  BRAND_GRID.q = ""
  BRAND_GRID.cat = "__all"
}

/** 分类 → 品牌数。`cat` 取 BRAND_CATEGORIES 的 id，`__all` 永远是总数。 */
export function brandCatCounts<T extends BrandRow>(brands: T[], cats: { id: string }[]): Record<string, number> {
  const out: Record<string, number> = { __all: brands.length }
  for (const c of cats) out[c.id] = brands.filter((b) => b.category === c.id).length
  return out
}

/**
 * 品牌网格的一行结果：先按分类筛，再按搜索词筛。
 * 搜索命中范围与灵感库品牌 tab 完全一致（`brandMatchesQuery`）：品牌 id / 品牌名，
 * 搜不到品牌名时还能落到该品牌下的版式名上 —— 所以搜 "Storefront" 能落到 DJI。
 *
 * `tplsOf` 注入而不是直接 import 品牌数据，保持本文件零数据依赖、可单测。
 */
export function brandGridRows<T extends BrandRow>(
  brands: T[],
  q: string,
  cat: string,
  tplsOf: (b: T) => { id: string; name: string }[],
): T[] {
  const byCat = !cat || cat === "__all" ? brands : brands.filter((b) => b.category === cat)
  if (!q.trim()) return byCat
  return byCat.filter((b) => brandMatchesQuery(b, tplsOf(b), q))
}