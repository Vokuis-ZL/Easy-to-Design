import { describe, expect, it, beforeEach } from "vitest"
import { fireEvent, render } from "@testing-library/react"
import ThemePanel from "./ThemePanel"
import { StoreProvider } from "../store"
import { useStore } from "../store/context"
import { G11nProvider } from "./G11n"
import { ToastProvider } from "./Toast"
import { KEY } from "../store/persist"
import { BRANDS, BRAND_CATEGORIES } from "../brands"
import { resetBrandGrid } from "../lib/brand-grid"
import { comp, doc, page } from "../test/factory"

/** 探针：把品牌令牌与页数暴露出来，用于断言「套用品牌版式」真的落到了文档上 */
function Probe() {
  const { doc: d } = useStore()
  return (
    <div>
      <span data-testid="brand">{d.m3.brand ? d.m3.brand.primary + "|" + d.m3.brand.bg : ""}</span>
      <span data-testid="pages">{String(d.pages.length)}</span>
      <span data-testid="active">{d.activePage}</span>
      <span data-testid="comps">{String(d.pages.flatMap((p) => p.comps).length)}</span>
    </div>
  )
}

function mount() {
  localStorage.setItem(
    KEY,
    JSON.stringify(
      doc({
        pages: [page({ id: "p1", name: "Home", w: 412, h: 892, comps: [comp("button", { id: "a", x: 16, y: 20, w: 200, h: 52 })] })],
        activePage: "p1",
      }),
    ),
  )
  const out = render(
    <StoreProvider>
      <G11nProvider initial="en">
        <ToastProvider>
          <ThemePanel />
          <Probe />
        </ToastProvider>
      </G11nProvider>
    </StoreProvider>,
  )
  return { ...out, root: out.container as HTMLElement }
}

const cards = (root: HTMLElement) => Array.from(root.querySelectorAll(".etd-brand-card")) as HTMLElement[]
const search = (root: HTMLElement) => root.querySelector("[data-brand-search]") as HTMLInputElement

/** 点「加载更多」直到铺满 */
function showAll(root: HTMLElement) {
  // 循环条件用「还有没有『加载更多』」，不写死数量：品牌表会增长（本轮 76 → 116），
  // 写死 75 会让循环在 90 张时提前停下，剩下的卡片永远不铺开。
  for (let i = 0; i < 60 && root.querySelector(".etd-brand-more"); i++) {
    const more = root.querySelector(".etd-brand-more") as HTMLElement | null
    if (!more) break
    fireEvent.click(more)
  }
}

beforeEach(() => {
  localStorage.clear()
  resetBrandGrid()
})

describe("主题面板 · 品牌网格可发现", () => {
  it("品牌总数与数据一致（不再只是主题 tab 里一排小色板）", () => {
    expect(BRANDS.length).toBeGreaterThanOrEqual(76)
    const { root } = mount()
    const head = root.querySelector(`[data-brand-total="${BRANDS.length}"]`)
    expect(head).toBeTruthy()
  })

  it("品牌网格存在，且第一页就铺出多张缩略卡（不是空列表）", () => {
    const { root } = mount()
    expect(root.querySelector(".etd-brand-grid")).toBeTruthy()
    expect(cards(root).length).toBeGreaterThan(5)
  })

  it("品牌卡分批渲染，不一次全铺（避免 dock 卡顿）", () => {
    const { root } = mount()
    const shown = cards(root).length
    expect(shown).toBeGreaterThan(0)
    expect(shown).toBeLessThan(BRANDS.length)
    expect(root.querySelector(".etd-brand-more")).toBeTruthy()
  })

  it("「加载更多」把剩下的品牌补齐", () => {
    const { root } = mount()
    showAll(root)
    expect(cards(root)).toHaveLength(BRANDS.length)
    expect(root.querySelector(".etd-brand-more")).toBe(null)
  })

  it("每张卡都有官方标识 + 色卡 + 名称 + 分类", () => {
    const { root } = mount()
    for (const c of cards(root).slice(0, 5)) {
      expect(c.querySelector(".etd-brand-mark svg path")).toBeTruthy()
      expect((c.querySelector(".etd-brand-card-main b")!.textContent || "").trim().length).toBeGreaterThan(0)
      expect(c.querySelectorAll(".etd-brand-dots i")).toHaveLength(3)
      expect(c.querySelector(".etd-brand-cat")!.textContent!.trim().length).toBeGreaterThan(0)
    }
  })

  it("搜索 dji 只命中 DJI 一张卡", () => {
    const { root } = mount()
    fireEvent.change(search(root), { target: { value: "dji" } })
    expect(cards(root)).toHaveLength(1)
    expect((cards(root)[0].querySelector("b")!.textContent || "").trim().toLowerCase()).toBe("dji")
  })

  it("搜索状态放模块级：切走再切回关键词还在", () => {
    const { root, unmount } = mount()
    fireEvent.change(search(root), { target: { value: "dji" } })
    expect(cards(root)).toHaveLength(1)
    unmount()
    // 重挂载后搜索词仍在（组件 state 会丢，模块级不会）
    const { root: r2 } = mount()
    expect((search(r2) as HTMLInputElement).value).toBe("dji")
    expect(cards(r2)).toHaveLength(1)
  })

  it("搜不到时给「没有匹配」而不是空白网格", () => {
    const { root } = mount()
    fireEvent.change(search(root), { target: { value: "zzz-nope" } })
    expect(cards(root)).toHaveLength(0)
    expect(root.querySelector(".etd-brand-grid")).toBe(null)
  })

  it("可按分类筛选（全部 + 9 个分类）", () => {
    const { root } = mount()
    const chips = Array.from(root.querySelectorAll(".etd-brand-cats button")) as HTMLElement[]
    expect(chips).toHaveLength(BRAND_CATEGORIES.length + 1)
    fireEvent.click(chips[1])
    const shown = cards(root).length
    expect(shown).toBeGreaterThan(0)
    expect(shown).toBeLessThan(75)
    expect(chips[1].className).toContain("on")
  })
})

describe("主题面板 · 换品牌只影响画布", () => {
  it("面板里明说「换品牌不影响编辑器外壳」", () => {
    const { root } = mount()
    const scope = root.querySelector(".etd-brand-scope")
    expect(scope).toBeTruthy()
    expect((scope!.textContent || "").trim().length).toBeGreaterThan(5)
  })

  it("并排对比「当前品牌」与默认信号蓝", () => {
    const { root } = mount()
    const cmp = root.querySelector(".etd-brand-cmp")
    expect(cmp).toBeTruthy()
    expect(cmp!.querySelector(".etd-brand-cmp-side")).toBeTruthy()
    // 默认态第一颗色点是信号蓝 #0B57D0（jsdom 会归一成 rgb）
    const dots = Array.from(cmp!.querySelectorAll(".etd-brand-dots i")) as HTMLElement[]
    expect(dots[0].style.background.replace(/\s/g, "")).toContain("rgb(11,87,208)")
  })

  it("套用品牌后卡片高亮跟到那一张", () => {
    const { root } = mount()
    fireEvent.change(search(root), { target: { value: "vercel" } })
    fireEvent.click(cards(root)[0].querySelector(".etd-brand-card-main") as HTMLElement)
    expect(cards(root)[0].className).toContain("on")
    const dots = Array.from(root.querySelectorAll(".etd-brand-cmp-side .etd-brand-dots i")) as HTMLElement[]
    expect(dots[0].style.background).not.toContain("11, 87, 208")
  })
})

describe("主题面板 · 一键套用品牌页面版式", () => {
  it("有版式的品牌卡上出现「使用该模板」按钮", () => {
    const { root } = mount()
    fireEvent.change(search(root), { target: { value: "dji" } })
    expect(cards(root)[0].querySelector(".etd-brand-tpl")).toBeTruthy()
  })

  it("没有版式的品牌不给这个按钮（不是每张卡都塞一个死按钮）", () => {
    const { root } = mount()
    showAll(root)
    const withTpl = cards(root).filter((c) => c.querySelector(".etd-brand-tpl"))
    expect(withTpl.length).toBeGreaterThan(0)
    expect(withTpl.length).toBeLessThan(75)
  })

  it("点版式按钮会新增一屏并写上品牌令牌（不是只换色）", () => {
    const { root } = mount()
    fireEvent.change(search(root), { target: { value: "dji" } })
    fireEvent.click(cards(root)[0].querySelector(".etd-brand-tpl") as HTMLElement)
    expect(Number(root.ownerDocument.querySelector('[data-testid="pages"]')!.textContent)).toBeGreaterThan(1)
    const brand = root.ownerDocument.querySelector('[data-testid="brand"]')!.textContent || ""
    expect(brand).not.toBe("")
    const comps = Number(root.ownerDocument.querySelector('[data-testid="comps"]')!.textContent)
    expect(comps).toBeGreaterThan(1)
  })
})