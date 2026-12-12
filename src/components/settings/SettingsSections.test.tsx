/**
 * 设置分区的结构契约 + 交互契约。
 *
 * 覆盖 AGENTS.md 里那条最容易被违反的铁律：**每个 tab 恰好一张 `.etd-sheet`**。
 * 分区组件因此**不许**自己渲染 `.etd-sheet`，也不许在卡内造内层滚动容器。
 */
import { describe, expect, it, vi } from "vitest"
import { useState } from "react"
import type { ReactNode } from "react"
import { fireEvent, render, screen } from "@testing-library/react"
import { DEFAULT_SETTINGS } from "../../lib/settings"
import type { Settings } from "../../lib/settings"
import {
  AiSection,
  AppearanceSection,
  CanvasSection,
  DataSection,
  EditorSection,
  LocaleSection,
  ShortcutsSection,
} from "./SettingsSections"
import { SLOP_MAX, SLOP_MIN, clampSlop, comboOf, groupShortcuts, hasConflict } from "./settings-shared"
import type { ShortcutLike, TFn } from "./settings-shared"

/** `t` 直接回键名：既能断言文案，也能断言"没有漏 g11n 键"这种结构性事实 */
const t = (k: string, vars?: Record<string, string | number>) =>
  vars ? `${k}{${JSON.stringify(vars)}}` : k

const s = (over: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, keys: {}, ...over })

/** 分区组件是受控的，onChange 一次都不该自己改 value —— 所以统一用桩 */
const patcher = () => {
  const spy = vi.fn()
  return { spy, props: { onChange: spy } }
}

/**
 * 真正受控的宿主：把 onChange 的 patch 应用回 value。
 * 分区自己**不允许**改 value（那是 store 的活），但"提交后输入框显示什么"
 * 这类断言只有真受控才有意义，所以单独搭一个。
 */
function Harness({
  Comp,
  initial,
  spy,
  extra,
}: {
  Comp: (p: { value: Settings; onChange: (p: Partial<Settings>) => void; t: TFn }) => ReactNode
  initial: Partial<Settings>
  spy: (p: Partial<Settings>) => void
  extra?: object
}) {
  const [v, setV] = useState<Settings>(() => s(initial))
  return <Comp value={v} t={t} onChange={(p) => { spy(p); setV((x) => ({ ...x, ...p })) }} {...extra} />
}

const ALL = [
  ["AppearanceSection", AppearanceSection],
  ["EditorSection", EditorSection],
  ["CanvasSection", CanvasSection],
  ["DataSection", DataSection],
  ["AiSection", AiSection],
  ["LocaleSection", LocaleSection],
  ["ShortcutsSection", ShortcutsSection],
] as const

const shortcuts: ShortcutLike[] = [
  { id: "undo", combo: "Ctrl+Z", group: "set.grp.edit", labelKey: "set.sc.undo", order: 1 },
  { id: "redo", combo: "Ctrl+Shift+Z", group: "set.grp.edit", labelKey: "set.sc.redo", order: 2 },
  { id: "save", combo: "Ctrl+S", group: "set.grp.file", labelKey: "set.sc.save", order: 1 },
]

/** 逐个分区的额外 props：快捷键表不注入数据就是零行空态，注入了才有行可查 */
const EXTRA: Record<string, object> = { ShortcutsSection: { shortcuts } }

/* ─────────────────── 结构铁律 ─────────────────── */

describe("分区结构：卡由外面渲染，分区自己不造卡", () => {
  it.each(ALL)("%s 不渲染 .etd-sheet", (_name, C) => {
    const { container } = render(<C value={s()} t={t} {...patcher().props} />)
    expect(container.querySelectorAll(".etd-sheet")).toHaveLength(0)
  })

  it.each(ALL)("%s 也不渲染 .etd-panel（避免卡套卡）", (_name, C) => {
    const { container } = render(<C value={s()} t={t} {...patcher().props} />)
    expect(container.querySelectorAll(".etd-panel")).toHaveLength(0)
  })

  it.each(ALL)("%s 卡内没有 max-height / overflow:auto 的内层滚动容器", (_name, C) => {
    const { container } = render(<C value={s()} t={t} {...patcher().props} />)
    const scoped = Array.from(container.querySelectorAll("*")) as HTMLElement[]
    const hidden = scoped.filter((el) => {
      const st = el.style
      return (st.maxHeight && st.maxHeight !== "none") || st.overflowY === "auto" || st.overflowY === "scroll"
    })
    expect(hidden.map((el) => el.className || el.tagName)).toEqual([])
  })

  it.each(ALL)("%s 的分区标题是纯标题，没有折叠符号", (_name, C) => {
    const { container } = render(<C value={s()} t={t} {...patcher().props} />)
    const heads = Array.from(container.querySelectorAll(".etd-sec-head"))
    expect(heads.length).toBeGreaterThan(0)
    for (const h of heads) {
      const txt = (h.textContent || "").trim()
      expect(txt).not.toBe("")
      expect(txt).not.toMatch(/[+−]\s*$/)
    }
  })

  it.each(ALL)("%s 每一行都带 .etd-row-ico 图标格", (name, C) => {
    const { container } = render(<C value={s()} t={t} {...patcher().props} {...(EXTRA[name] ?? {})} />)
    const rows = Array.from(container.querySelectorAll(".etd-set-row"))
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.filter((r) => !r.querySelector(".etd-row-ico")).length).toBe(0)
  })
})

/* ─────────────────── 外观 ─────────────────── */

describe("AppearanceSection", () => {
  it("外观区只保留三段：语言 / 画布深浅 / 动效（主界面深浅已移除）", () => {
    const { props } = patcher()
    const view = render(<AppearanceSection value={s({ motion: "full" })} t={t} {...props} />)
    //  主界面深浅控件必须**不存在** —— 它被移到了「首次引导 + 系统」这一层
    expect(screen.queryByRole("radio", { name: "set.shellDark" })).toBeNull()

    fireEvent.click(screen.getByRole("radio", { name: "set.motionReduced" }))
    expect(props.onChange).toHaveBeenLastCalledWith({ motion: "reduced" })

    fireEvent.click(screen.getByRole("radio", { name: "English" }))
    expect(props.onChange).toHaveBeenLastCalledWith({ lang: "en" })

    fireEvent.click(screen.getByRole("radio", { name: "set.langAuto" }))
    expect(props.onChange).toHaveBeenLastCalledWith({ lang: "" })
    view.rerender(<AppearanceSection value={s({ motion: "reduced" })} t={t} {...props} />)
    expect(screen.getByRole("radio", { name: "set.motionReduced" }).getAttribute("aria-checked")).toBe("true")
    view.unmount()
  })

  it("画布深色开关回传取反", () => {
    const { props } = patcher()
    render(<AppearanceSection value={s({ canvasDark: false })} t={t} {...props} />)
    fireEvent.click(screen.getByRole("switch", { name: "set.canvasDark" }))
    expect(props.onChange).toHaveBeenCalledWith({ canvasDark: true })
  })

  it("语言列表四种自称 + 跟随浏览器都齐", () => {
    render(<AppearanceSection value={s()} t={t} {...patcher().props} />)
    for (const n of ["set.langAuto", "中文", "English", "日本語", "한국어"]) {
      expect(screen.getByRole("radio", { name: n })).toBeTruthy()
    }
  })

  it("外观区保留「画布深色属于作品」与语言说明这两句", () => {
    const { container } = render(<AppearanceSection value={s()} t={t} {...patcher().props} />)
    const notes = Array.from(container.querySelectorAll(".etd-set-note")).map((n) => n.textContent)
    expect(notes).toContain("set.canvasDarkDesc")
    expect(notes).toContain("set.langDesc")
    // 语言排在最前：它是这一节里唯一会改变整屏阅读的选项
    expect(notes[0]).toBe("set.langDesc")
  })
})

/* ─────────────────── 编辑 ─────────────────── */

describe("EditorSection", () => {
  it("吸附三段回传正确", () => {
    const { props } = patcher()
    render(<EditorSection value={s({ snap: "full" })} t={t} {...props} />)
    expect(screen.getByRole("radio", { name: "set.snapFull" }).getAttribute("aria-checked")).toBe("true")
    fireEvent.click(screen.getByRole("radio", { name: "set.snapOff" }))
    expect(props.onChange).toHaveBeenLastCalledWith({ snap: "off" })
  })

  it("网格与就地编辑两个开关各自回传取反", () => {
    const { props } = patcher()
    render(<EditorSection value={s({ showGrid: false, inlineEdit: true })} t={t} {...props} />)
    fireEvent.click(screen.getByRole("switch", { name: "set.showGrid" }))
    expect(props.onChange).toHaveBeenLastCalledWith({ showGrid: true })
    fireEvent.click(screen.getByRole("switch", { name: "set.inlineEdit" }))
    expect(props.onChange).toHaveBeenLastCalledWith({ inlineEdit: false })
  })

  it("拖动阈值输入 999 被夹到上限 24，真受控下失焦后输入框也显示 24", () => {
    const spy = vi.fn()
    render(<Harness Comp={EditorSection} initial={{ dragSlop: 6 }} spy={spy} />)
    const input = screen.getByLabelText("set.dragSlop")
    fireEvent.change(input, { target: { value: "999" } })
    expect(spy).toHaveBeenLastCalledWith({ dragSlop: SLOP_MAX })
    fireEvent.blur(input)
    expect((screen.getByLabelText("set.dragSlop") as HTMLInputElement).value).toBe("24")
  })

  it("拖动阈值输入 0 被夹到下限 2", () => {
    const { props } = patcher()
    render(<EditorSection value={s({ dragSlop: 6 })} t={t} {...props} />)
    fireEvent.change(screen.getByLabelText("set.dragSlop"), { target: { value: "0" } })
    expect(props.onChange).toHaveBeenLastCalledWith({ dragSlop: SLOP_MIN })
  })

  it("拖动阈值输入非数字 / 空串：不崩，也不误触发 onChange，失焦回落原值", () => {
    const spy = vi.fn()
    render(<Harness Comp={EditorSection} initial={{ dragSlop: 6 }} spy={spy} />)
    const input = screen.getByLabelText("set.dragSlop")
    fireEvent.change(input, { target: { value: "abc" } })
    fireEvent.change(input, { target: { value: "" } })
    expect(spy).not.toHaveBeenCalled()
    fireEvent.blur(input)
    expect((screen.getByLabelText("set.dragSlop") as HTMLInputElement).value).toBe("6")
  })

  it("夹取是纯函数：非有限数回落默认，越界贴边", () => {
    expect(clampSlop(999)).toBe(SLOP_MAX)
    expect(clampSlop(-5)).toBe(SLOP_MIN)
    expect(clampSlop("abc")).toBe(6)
    expect(clampSlop(7.6)).toBe(8)
  })
})

/* ─────────────────── 画布 ─────────────────── */

describe("CanvasSection", () => {
  it("缩放百分比与背景网格点两个开关各自回传取反", () => {
    const { props } = patcher()
    render(<CanvasSection value={s({ showZoom: true, canvasGrid: true })} t={t} {...props} />)
    fireEvent.click(screen.getByRole("switch", { name: "set.showZoom" }))
    expect(props.onChange).toHaveBeenLastCalledWith({ showZoom: false })
    fireEvent.click(screen.getByRole("switch", { name: "set.canvasGrid" }))
    expect(props.onChange).toHaveBeenLastCalledWith({ canvasGrid: false })
  })

  it("圆角三段回传 square / rounded / full", () => {
    const { props } = patcher()
    render(<CanvasSection value={s({ shape: "rounded" })} t={t} {...props} />)
    fireEvent.click(screen.getByRole("radio", { name: "set.shapeSquare" }))
    expect(props.onChange).toHaveBeenLastCalledWith({ shape: "square" })
    fireEvent.click(screen.getByRole("radio", { name: "set.shapeFull" }))
    expect(props.onChange).toHaveBeenLastCalledWith({ shape: "full" })
  })

  it("存了未知圆角值时也不崩，且选中态回落到 rounded", () => {
    render(<CanvasSection value={s({ shape: "-banana" })} t={t} {...patcher().props} />)
    expect(screen.getByRole("radio", { name: "set.shapeRounded" }).getAttribute("aria-checked")).toBe("true")
  })
})

/* ─────────────────── 数据（危险区）────────────────── */

describe("DataSection · 二次确认", () => {
  it("清空缓存：点一次只武装，不触发 onDanger", () => {
    const onDanger = vi.fn()
    render(<DataSection value={s()} t={t} onChange={vi.fn()} onDanger={onDanger} />)
    fireEvent.click(screen.getByRole("button", { name: "set.data.clearCacheBtn" }))
    expect(onDanger).not.toHaveBeenCalled()
    expect(screen.getByRole("button", { name: "set.confirm" })).toBeTruthy()
  })

  it("清空缓存：确认后才触发 onDanger('cache')", () => {
    const onDanger = vi.fn()
    render(<DataSection value={s()} t={t} onChange={vi.fn()} onDanger={onDanger} />)
    fireEvent.click(screen.getByRole("button", { name: "set.data.clearCacheBtn" }))
    fireEvent.click(screen.getByRole("button", { name: "set.confirm" }))
    expect(onDanger).toHaveBeenCalledTimes(1)
    expect(onDanger).toHaveBeenCalledWith("cache")
  })

  it("取消后解除武装，再点主按钮只是重新武装", () => {
    const onDanger = vi.fn()
    render(<DataSection value={s()} t={t} onChange={vi.fn()} onDanger={onDanger} />)
    fireEvent.click(screen.getByRole("button", { name: "set.data.clearCacheBtn" }))
    fireEvent.click(screen.getByRole("button", { name: "set.cancel" }))
    expect(screen.queryByRole("button", { name: "set.confirm" })).toBe(null)
    fireEvent.click(screen.getByRole("button", { name: "set.data.clearCacheBtn" }))
    expect(onDanger).not.toHaveBeenCalled()
  })

  it("恢复默认同样要确认，回传 'reset'", () => {
    const onDanger = vi.fn()
    render(<DataSection value={s()} t={t} onChange={vi.fn()} onDanger={onDanger} />)
    fireEvent.click(screen.getByRole("button", { name: "set.data.resetAllBtn" }))
    fireEvent.click(screen.getByRole("button", { name: "set.confirm" }))
    expect(onDanger).toHaveBeenCalledWith("reset")
  })

  it("危险区有独立的视觉类，且不传 onDanger 也不崩", () => {
    const { container, rerender } = render(<DataSection value={s()} t={t} onChange={vi.fn()} onDanger={vi.fn()} />)
    expect(container.querySelectorAll(".etd-set-danger").length).toBe(1)
    rerender(<DataSection value={s()} t={t} onChange={vi.fn()} />)
    fireEvent.click(screen.getByRole("button", { name: "set.data.clearCacheBtn" }))
    fireEvent.click(screen.getByRole("button", { name: "set.confirm" }))
    expect(container.querySelectorAll(".etd-set-danger").length).toBe(1)
  })

  it("导出：序列化当前设置交给 onExport", () => {
    const onExport = vi.fn()
    render(<DataSection value={s({ dragSlop: 9 })} t={t} onChange={vi.fn()} onDanger={vi.fn()} onExport={onExport} />)
    fireEvent.click(screen.getByRole("button", { name: "set.data.exportBtn" }))
    expect(JSON.parse(onExport.mock.calls[0][0] as string).dragSlop).toBe(9)
  })

  it("导入：空文本时按钮禁用，有文本才回调", () => {
    const onImport = vi.fn()
    render(<DataSection value={s()} t={t} onChange={vi.fn()} onDanger={vi.fn()} onImport={onImport} />)
    const ta = screen.getByLabelText("set.data.import") as HTMLTextAreaElement
    const btn = screen.getByRole("button", { name: "set.data.importBtn" }) as HTMLButtonElement
    expect((btn as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(ta, { target: { value: '{"shell":"dark"}' } })
    fireEvent.click(btn)
    expect(onImport).toHaveBeenCalledWith('{"shell":"dark"}')
  })

  it("不传 stats 就不显示存储条目那一行", () => {
    const { rerender, container } = render(<DataSection value={s()} t={t} onChange={vi.fn()} onDanger={vi.fn()} />)
    expect(screen.queryByText(/set\.data\.stats$/)).toBeNull()
    rerender(<DataSection value={s()} t={t} onChange={vi.fn()} onDanger={vi.fn()} stats={{ entries: 12, bytes: 2048 }} />)
    expect(container.textContent).toContain("set.data.stats")
    expect(container.textContent).toContain("2 KB")
  })
})

/* ─────────────────── AI ─────────────────── */

describe("AiSection", () => {
  it("只回显厂商 / 模型，不在这里改（没有输入框也没有下拉）", () => {
    const { container } = render(<AiSection value={s({ vendor: "openai", model: "gpt-x" })} t={t} {...patcher().props} />)
    expect(container.textContent).toContain("openai")
    expect(container.textContent).toContain("gpt-x")
    expect(container.querySelectorAll("input, select, textarea")).toHaveLength(0)
  })

  it("未选厂商 / 模型时给占位文案", () => {
    const { container } = render(<AiSection value={s()} t={t} {...patcher().props} />)
    expect(container.textContent).toContain("set.ai.vendorNone")
    expect(container.textContent).toContain("set.ai.modelNone")
  })

  it("记住 API Key 开关回传取反", () => {
    const { props } = patcher()
    render(<AiSection value={s({ rememberKey: true })} t={t} {...props} />)
    fireEvent.click(screen.getByRole("switch", { name: "set.ai.rememberKey" }))
    expect(props.onChange).toHaveBeenLastCalledWith({ rememberKey: false })
  })

  it("给了 onOpenAi 才渲染跳转按钮，点它回调", () => {
    const onOpenAi = vi.fn()
    const { rerender } = render(<AiSection value={s()} t={t} {...patcher().props} onOpenAi={onOpenAi} />)
    fireEvent.click(screen.getByRole("button", { name: "set.ai.openPanel" }))
    expect(onOpenAi).toHaveBeenCalledTimes(1)
    rerender(<AiSection value={s()} t={t} {...patcher().props} />)
    expect(screen.queryByRole("button", { name: "set.ai.openPanel" })).toBe(null)
  })
})

/* ─────────────────── 地区 ─────────────────── */

describe("LocaleSection", () => {
  it("单位三段回传 px / rem", () => {
    const { props } = patcher()
    render(<LocaleSection value={s({ unit: "px" })} t={t} {...props} />)
    expect(screen.getByRole("radio", { name: "set.unitPx" }).getAttribute("aria-checked")).toBe("true")
    fireEvent.click(screen.getByRole("radio", { name: "set.unitRem" }))
    expect(props.onChange).toHaveBeenLastCalledWith({ unit: "rem" })
  })

  it("千分位开关回传取反", () => {
    const { props } = patcher()
    render(<LocaleSection value={s({ thousands: false })} t={t} {...props} />)
    fireEvent.click(screen.getByRole("switch", { name: "set.thousands" }))
    expect(props.onChange).toHaveBeenLastCalledWith({ thousands: true })
  })

  it("日期格式三段回传 iso / local", () => {
    const { props } = patcher()
    render(<LocaleSection value={s({ dateFormat: "iso" })} t={t} {...props} />)
    fireEvent.click(screen.getByRole("radio", { name: "set.dateLocal" }))
    expect(props.onChange).toHaveBeenLastCalledWith({ dateFormat: "local" })
  })
})

/* ─────────────────── 快捷键表（可选注入）─────────────────── */

describe("ShortcutsSection", () => {
  it("不传 shortcuts：优雅空态，不崩", () => {
    const { container } = render(<ShortcutsSection value={s()} t={t} {...patcher().props} />)
    expect(container.textContent).toContain("set.shortcuts.empty")
    expect(container.querySelectorAll(".etd-set-group")).toHaveLength(0)
  })

  it("传了 shortcuts：按 group 分组渲染每一行", () => {
    const { container } = render(<ShortcutsSection value={s()} t={t} {...patcher().props} shortcuts={shortcuts} />)
    expect(Array.from(container.querySelectorAll(".etd-set-grouphead")).map((n) => n.textContent)).toEqual([
      "set.grp.edit",
      "set.grp.file",
    ])
    expect(container.textContent).toContain("set.sc.undo")
    expect(container.textContent).toContain("Ctrl+Shift+Z")
  })

  it("改绑覆盖优先于默认组合键", () => {
    const { container } = render(
      <ShortcutsSection value={s({ keys: { undo: "Cmd+U" } })} t={t} {...patcher().props} shortcuts={shortcuts} />,
    )
    const combos = Array.from(container.querySelectorAll(".etd-set-combo")).map((n) => n.textContent)
    expect(combos[0]).toBe("Cmd+U")
    expect(combos[1]).toBe("Ctrl+Shift+Z")
  })

  it("conflicts 命中的行标 bad，并给一句汇总提示", () => {
    const { container } = render(
      <ShortcutsSection value={s()} t={t} {...patcher().props} shortcuts={shortcuts} conflicts={["undo"]} />,
    )
    expect(container.querySelectorAll(".etd-set-combo.bad")).toHaveLength(1)
    expect(container.textContent).toContain("set.shortcuts.conflict")
  })

  it("分组聚合与冲突判断是纯函数：order 小在前，未传 order 保持传入顺序", () => {
    const g = groupShortcuts(shortcuts)
    expect([...g.keys()]).toEqual(["set.grp.edit", "set.grp.file"])
    expect(groupShortcuts([shortcuts[2], shortcuts[0], shortcuts[1]]).get("set.grp.edit")?.map((x) => x.id)).toEqual(["undo", "redo"])
    expect(hasConflict(["undo"], "undo")).toBe(true)
    expect(hasConflict(new Set(["redo"]), "undo")).toBe(false)
    expect(hasConflict(undefined, "undo")).toBe(false)
    expect(comboOf(shortcuts[0], { undo: " Cmd+U " })).toBe("Cmd+U")
    expect(comboOf(shortcuts[0], {})).toBe("Ctrl+Z")
  })
})

/* ─────────────────── 退化 ─────────────────── */

describe("t 返回空串也不崩", () => {
  const blank = () => ""
  it.each(ALL)("%s 渲染空文案", (_name, C) => {
    const { container } = render(<C value={s()} t={blank} {...patcher().props} />)
    expect(container.querySelectorAll(".etd-sec-head").length).toBeGreaterThan(0)
  })

  it.each(ALL)("%s 不传 onDanger / onExport / onImport 也不崩", (_name, C) => {
    expect(() => render(<C value={s()} t={blank} onChange={vi.fn()} />)).not.toThrow()
  })
})
