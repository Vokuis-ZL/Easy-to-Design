/**
 * 快捷键分区的**改绑交互**契约（捕获态 / 冲突 / 恢复默认）。
 *
 *  这里**一条 `getComputedStyle` 断言都没有**：vitest 默认 `css:false`，
 * jsdom 读不到外部样式表，写出来的样式断言会恒绿，等于没测。
 * 能测的是**行为与结构契约**：
 * - 进入 / 退出捕获态（`aria-pressed` + `data-testid` 可见）
 * - 捕获期间 `preventDefault` + `stopPropagation`（F5 / Ctrl+S 不会被浏览器抢走）
 * - 只按修饰键不写入且**保持**捕获态
 * - Esc 取消且**不写入**
 * - 冲突标**双方**，并说清与谁冲突
 * - 单条恢复 / 全部恢复（全部要二次确认）；没改绑的行「恢复」是 `disabled`
 */
import { describe, expect, it, vi } from "vitest"
import { useState } from "react"
import { createEvent, fireEvent, render, screen } from "@testing-library/react"
import { DEFAULT_SETTINGS } from "../lib/settings"
import type { Settings } from "../lib/settings"
import { DEFAULT_KEYS, SHORTCUTS, keysFor } from "../lib/shortcuts"
import { shortcutGroupKey, shortcutLabelKey } from "../lib/prefs"
import { ShortcutsSection } from "./settings/SettingsSections"
import type { ShortcutLike } from "./settings/settings-shared"
import en from "../locales/en"
import ja from "../locales/ja"
import ko from "../locales/ko"
import zh from "../locales/zh"

/** `t` 直接回键名：既能断言文案，也能断言「没有漏 g11n 键」这种结构性事实。
 *  带变量时用 `k[name=value,…]`，比 JSON 顺眼，断言里也能一眼看出插了什么 */
const t = (k: string, vars?: Record<string, string | number>) =>
  vars ? `${k}[${Object.entries(vars).map(([n, v]) => `${n}=${v}`).join(",")}]` : k

/** 拼出上面那个 `t` 会返回的串，省得每处手写一遍插值格式 */
const tv = (k: string, vars: Record<string, string | number>) => t(k, vars)

/** 与 `SettingsPanel` 完全相同的注入方式：真实注册表 + `prefs` 的 g11n 映射 */
const likes: ShortcutLike[] = SHORTCUTS.map((s, i) => ({
  id: s.actionId,
  combo: s.keys,
  group: shortcutGroupKey(s.group),
  labelKey: shortcutLabelKey(s.actionId),
  order: i,
}))

/** 真受控的宿主：把 onChange 的 patch 应用回 `value.keys`，并把每次 patch 交给 spy */
function Host({ initialKeys, spy }: { initialKeys: Record<string, string>; spy: (k: Record<string, string>) => void }) {
  const [keys, setKeys] = useState<Record<string, string>>(initialKeys)
  const value: Settings = { ...DEFAULT_SETTINGS, keys }
  return (
    <ShortcutsSection
      value={value}
      t={t}
      shortcuts={likes}
      onChange={(p) => {
        if (!p.keys) return
        spy(p.keys)
        setKeys(p.keys)
      }}
    />
  )
}

const mount = (initialKeys: Record<string, string> = {}) => {
  const spy = vi.fn()
  return { spy, ...render(<Host initialKeys={initialKeys} spy={spy} />) }
}

/** 派发一次 keydown 并把事件本身交回去 —— 只有这样才能断言 `defaultPrevented` */
const press = (el: Element, init: KeyboardEventInit) => {
  const ev = createEvent.keyDown(el, init)
  fireEvent(el, ev)
  return ev
}

const pill = (id: string) => screen.getByTestId(`sc-rebind-${id}`)
const hint = () => screen.queryByTestId("sc-capture-hint")

/** 进入捕获态（等价于用户点了一下键位药丸） */
const startCapture = (id: string) => fireEvent.click(pill(id))

/* ─────────────────── 捕获态：进 / 出 / 拦键 ─────────────────── */

describe("ShortcutsSection · 捕获态", () => {
  it("点键位药丸进入捕获态：提示可见、aria-pressed 变 true、同一时刻只捕获一行", () => {
    mount()
    expect(hint()).toBe(null)
    startCapture("undo")
    expect(hint()).not.toBe(null)
    expect(hint()!.textContent).toBe("set.shortcuts.capturing")
    expect(pill("undo").getAttribute("aria-pressed")).toBe("true")
    expect(pill("save").getAttribute("aria-pressed")).toBe("false")

    // 换到另一行 = 前一行自动退出，不能同时存在两个捕获口
    startCapture("save")
    expect(pill("undo").getAttribute("aria-pressed")).toBe("false")
    expect(pill("save").getAttribute("aria-pressed")).toBe("true")
    expect(screen.getAllByTestId("sc-capture-hint")).toHaveLength(1)
  })

  it("再点一次药丸可以主动退出捕获态", () => {
    mount()
    startCapture("undo")
    startCapture("undo")
    expect(hint()).toBe(null)
    expect(pill("undo").getAttribute("aria-pressed")).toBe("false")
  })

  it("捕获 Ctrl+U：写入 Settings.keys.undo 并退出捕获态", () => {
    const { spy } = mount()
    startCapture("undo")
    press(pill("undo"), { key: "u", ctrlKey: true })
    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy).toHaveBeenLastCalledWith({ undo: "Ctrl+U" })
    expect(keysFor("undo", spy.mock.calls[0][0])).toBe("Ctrl+U")
    // 药丸当场换成新键，捕获态同时收掉
    expect(pill("undo").textContent).toBe("Ctrl+U")
    expect(hint()).toBe(null)
  })

  it("捕获期间无条件 preventDefault + stopPropagation（F5 / Ctrl+S 不会被浏览器抢走）", () => {
    mount()
    startCapture("undo")
    // 挂在 body 上的原生监听：捕获阶段 stopPropagation 之后它**不该**被叫到
    const downstream = vi.fn()
    document.body.addEventListener("keydown", downstream)
    try {
      const ev = press(pill("undo"), { key: "u", ctrlKey: true })
      expect(ev.defaultPrevented).toBe(true)
      expect(downstream).not.toHaveBeenCalled()
    } finally {
      document.body.removeEventListener("keydown", downstream)
    }
  })

  it("只按 Control：不写入，且**保持**捕获态（等用户补上主键）", () => {
    const { spy } = mount()
    startCapture("undo")
    const ev = press(pill("undo"), { key: "Control", ctrlKey: true })
    expect(spy).not.toHaveBeenCalled()
    // 拦截不能漏在 return 之后：只按 Ctrl 这一次也得被拦下来
    expect(ev.defaultPrevented).toBe(true)
    expect(hint()).not.toBe(null)

    // 保持捕获态的真正意义：后面补一个主键仍然录得到
    press(pill("undo"), { key: "u", ctrlKey: true })
    expect(spy).toHaveBeenLastCalledWith({ undo: "Ctrl+U" })
  })

  it("只按 Shift / Alt / Meta 同样不写入", () => {
    for (const mod of ["Shift", "Alt", "Meta"]) {
      const { spy, unmount } = mount()
      startCapture("undo")
      press(pill("undo"), { key: mod, shiftKey: mod === "Shift", altKey: mod === "Alt", metaKey: mod === "Meta" })
      expect(spy).not.toHaveBeenCalled()
      expect(hint()).not.toBe(null)
      unmount()
    }
  })

  it("Esc 取消：不写入并退出捕获态", () => {
    const { spy } = mount({ undo: "Ctrl+Y" })
    startCapture("undo")
    press(pill("undo"), { key: "Escape" })
    expect(spy).not.toHaveBeenCalled()
    expect(hint()).toBe(null)
    // 原键原样留着，没被 Esc 覆盖
    expect(pill("undo").textContent).toBe("Ctrl+Y")
  })

  it("重按同一个键：不产出 patch（否则会白写一次偏好）", () => {
    const { spy } = mount({ undo: "Ctrl+U" })
    startCapture("undo")
    press(pill("undo"), { key: "u", ctrlKey: true })
    expect(spy).not.toHaveBeenCalled()
    expect(hint()).toBe(null)
  })

  it("把 redo 改绑成它自己的默认键：照写覆盖（不是多余的写）", () => {
    // `allCombosFor` 在**有覆盖**时会关掉历史别名（redo 的 `Ctrl+Y`），
    // 所以「显式设成默认值」与「不设」在行为上并不等价 —— 这里必须真的落盘。
    const { spy } = mount()
    startCapture("redo")
    press(pill("redo"), { key: "z", ctrlKey: true, shiftKey: true })
    expect(spy).toHaveBeenLastCalledWith({ redo: "Ctrl+Shift+Z" })
  })

  it("默认无键的行也能改绑（药丸显示「未绑定」而不是空白）", () => {
    const { spy } = mount()
    expect(DEFAULT_KEYS["share-link"]).toBe("")
    expect(pill("share-link").textContent).toBe("set.shortcuts.unbound")
    startCapture("share-link")
    press(pill("share-link"), { key: "l", ctrlKey: true, shiftKey: true })
    expect(spy).toHaveBeenLastCalledWith({ "share-link": "Ctrl+Shift+L" })
    expect(pill("share-link").textContent).toBe("Ctrl+Shift+L")
  })

  it("卸载后不再拦截按键（监听器必须回收，否则整页快捷键全哑）", () => {
    const { spy, unmount } = mount()
    startCapture("undo")
    unmount()
    const ev = press(document.body, { key: "u", ctrlKey: true })
    expect(ev.defaultPrevented).toBe(false)
    expect(spy).not.toHaveBeenCalled()
  })
})

/* ─────────────────── 冲突：双方都标 ─────────────────── */

describe("ShortcutsSection · 冲突", () => {
  it("把 copy 改成 Ctrl+V（撞 paste 默认键）：**两行**都标出来，并说清与谁冲突", () => {
    const { spy, container } = mount()
    startCapture("copy")
    press(pill("copy"), { key: "v", ctrlKey: true })
    expect(spy).toHaveBeenLastCalledWith({ copy: "Ctrl+V" })

    expect(container.querySelectorAll(".etd-set-combo.bad")).toHaveLength(2)
    expect(pill("copy").className).toContain("bad")
    expect(pill("paste").className).toContain("bad")

    // 说明句指名道姓，而不是只说「有冲突」
    const note = document.getElementById("etd-sc-clash-paste")
    expect(note).not.toBe(null)
    expect(note!.textContent).toBe(tv("set.shortcuts.conflictWith", { name: shortcutLabelKey("copy")!, key: "Ctrl+V" }))
    expect(document.getElementById("etd-sc-clash-copy")!.textContent).toContain("shortcut.paste")
    // 药丸通过 aria-describedby 指到这句说明，屏幕阅读器才读得到
    expect(pill("paste").getAttribute("aria-describedby")).toContain("etd-sc-clash-paste")
  })

  it("冲突在分区末尾另给一句汇总", () => {
    const { container } = mount({ copy: "Ctrl+V" })
    expect(container.textContent).toContain(tv("set.shortcuts.conflict", { n: 2 }))
  })

  it("没有改绑时一行都不标红", () => {
    const { container } = mount()
    expect(container.querySelectorAll(".etd-set-combo.bad")).toHaveLength(0)
    expect(container.textContent).not.toContain("set.shortcuts.conflictWith")
  })

  it("只注入 conflicts（没有详情）时退到「1 处冲突」，不会编出一个假的「与 X 冲突」", () => {
    const { container } = render(
      <ShortcutsSection
        value={{ ...DEFAULT_SETTINGS, keys: {} }}
        t={t}
        shortcuts={likes}
        onChange={vi.fn()}
        conflicts={["undo"]}
      />,
    )
    expect(container.querySelectorAll(".etd-set-combo.bad")).toHaveLength(1)
    const note = document.getElementById("etd-sc-clash-undo")
    expect(note!.textContent).toBe(tv("set.shortcuts.conflict", { n: 1 }))
  })
})

/* ─────────────────── 恢复默认 ─────────────────── */

describe("ShortcutsSection · 恢复默认", () => {
  it("没改绑的行「恢复」是 disabled 而不是隐藏（位置稳定）", () => {
    mount()
    expect((screen.getByTestId("sc-reset-undo") as HTMLButtonElement).disabled).toBe(true)
    // 隐藏了就没法断言位置稳定了：每一行都必须带着自己的「恢复」入口
    const rows = Array.from(document.querySelectorAll("[data-sc-row]"))
    expect(rows).toHaveLength(SHORTCUTS.length)
    expect(rows.filter((r) => r.querySelector('[data-testid^="sc-reset-"]'))).toHaveLength(SHORTCUTS.length)
    expect(rows.filter((r) => r.querySelector('[data-testid^="sc-rebind-"]'))).toHaveLength(SHORTCUTS.length)
  })

  it("改绑后该行的「恢复」变为可用", () => {
    const { spy } = mount()
    startCapture("undo")
    press(pill("undo"), { key: "u", ctrlKey: true })
    expect(spy).toHaveBeenCalled()
    expect((screen.getByTestId("sc-reset-undo") as HTMLButtonElement).disabled).toBe(false)
    expect((screen.getByTestId("sc-reset-save") as HTMLButtonElement).disabled).toBe(true)
  })

  it("单条恢复：keysFor 回到默认键，且其它改绑不动", () => {
    const { spy } = mount({ undo: "Ctrl+Y", copy: "Ctrl+V" })
    fireEvent.click(screen.getByTestId("sc-reset-undo"))
    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy).toHaveBeenLastCalledWith({ copy: "Ctrl+V" })
    expect(keysFor("undo", spy.mock.calls[0][0])).toBe(DEFAULT_KEYS.undo)
    expect(pill("undo").textContent).toBe(DEFAULT_KEYS.undo)
    expect(pill("copy").textContent).toBe("Ctrl+V")
  })

  it("没有改绑时不产 patch", () => {
    const { spy } = mount({ undo: "Ctrl+Y" })
    fireEvent.click(screen.getByTestId("sc-reset-undo"))
    fireEvent.click(screen.getByTestId("sc-reset-undo"))
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it("全部恢复默认必须二次确认：点一次只武装，取消后不动任何键", () => {
    const { spy } = mount({ undo: "Ctrl+Y", copy: "Ctrl+V" })
    expect((screen.getByTestId("sc-reset-all") as HTMLButtonElement).disabled).toBe(false)

    fireEvent.click(screen.getByTestId("sc-reset-all"))
    expect(screen.getByTestId("sc-reset-all-confirm")).toBeTruthy()
    expect(spy).not.toHaveBeenCalled()
    expect(pill("undo").textContent).toBe("Ctrl+Y")

    fireEvent.click(screen.getByTestId("sc-reset-all-cancel"))
    expect(screen.queryByTestId("sc-reset-all-confirm")).toBe(null)
    expect(spy).not.toHaveBeenCalled()
    expect(pill("undo").textContent).toBe("Ctrl+Y")
  })

  it("全部恢复默认：确认后覆盖表清空，keysFor 全表回默认", () => {
    const { spy } = mount({ undo: "Ctrl+Y", copy: "Ctrl+V" })
    fireEvent.click(screen.getByTestId("sc-reset-all"))
    fireEvent.click(screen.getByTestId("sc-reset-all-confirm"))
    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy).toHaveBeenLastCalledWith({})
    const after = spy.mock.calls[0][0] as Record<string, string>
    for (const s of SHORTCUTS) expect(keysFor(s.actionId, after)).toBe(DEFAULT_KEYS[s.actionId])
  })

  it("一条都没改绑时「全部恢复」是 disabled", () => {
    mount()
    expect((screen.getByTestId("sc-reset-all") as HTMLButtonElement).disabled).toBe(true)
  })

  it("进入捕获态会顺手解除武装（不然确认按钮会留在屏幕上误导人）", () => {
    const { spy } = mount({ undo: "Ctrl+Y" })
    fireEvent.click(screen.getByTestId("sc-reset-all"))
    expect(screen.getByTestId("sc-reset-all-confirm")).toBeTruthy()
    startCapture("undo")
    expect(screen.queryByTestId("sc-reset-all-confirm")).toBe(null)
    expect(spy).not.toHaveBeenCalled()
  })
})

/* ─────────────────── 改过的行要能看出「原默认是什么」 ─────────────────── */

describe("ShortcutsSection · 改绑痕迹", () => {
  it("改过的行标出原默认键；没改的行不标", () => {
    const { container } = mount({ undo: "Ctrl+U" })
    const row = document.querySelector('[data-sc-row="undo"]') as HTMLElement
    expect(row.textContent).toContain(tv("set.shortcuts.reboundFrom", { key: DEFAULT_KEYS.undo }))
    const save = document.querySelector('[data-sc-row="save"]') as HTMLElement
    expect(save.textContent).not.toContain("set.shortcuts.reboundFrom")
    // 说明句占的是整行，不能把药丸的可见文本挤变形
    expect(pill("undo").textContent).toBe("Ctrl+U")
    expect(container.querySelectorAll(".etd-set-combo")).toHaveLength(SHORTCUTS.length)
  })

  it("捕获期间不显示「原默认」那一行（提示比历史更重要）", () => {
    mount({ undo: "Ctrl+U" })
    startCapture("undo")
    expect(hint()).not.toBe(null)
    const row = document.querySelector('[data-sc-row="undo"]') as HTMLElement
    expect(row.textContent).not.toContain("set.shortcuts.reboundFrom")
  })
})

/* ─────────────────── 结构契约 ─────────────────── */

describe("ShortcutsSection · 结构铁律", () => {
  it("组件里没有内联 <style> 块（那会绕过两个守卫脚本）", () => {
    const { container } = mount()
    expect(container.querySelectorAll("style")).toHaveLength(0)
  })

  it("不造卡、不套卡", () => {
    const { container } = mount()
    expect(container.querySelectorAll(".etd-sheet")).toHaveLength(0)
    expect(container.querySelectorAll(".etd-panel")).toHaveLength(0)
  })

  it("卡内没有 max-height + overflow:auto 的内层滚动容器", () => {
    const { container } = mount()
    const hidden = (Array.from(container.querySelectorAll("*")) as HTMLElement[]).filter((el) => {
      const st = el.style
      return (st.maxHeight && st.maxHeight !== "none") || st.overflowY === "auto" || st.overflowY === "scroll"
    })
    expect(hidden.map((el) => el.className || el.tagName)).toEqual([])
  })

  it("每一行都带 .etd-row-ico 图标格", () => {
    const { container } = mount({ undo: "Ctrl+U" })
    const rows = Array.from(container.querySelectorAll(".etd-set-row"))
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.filter((r) => !r.querySelector(".etd-row-ico")).length).toBe(0)
  })

  it("不传 shortcuts 就是空态，且不出现在空态下也不给恢复入口", () => {
    const { container } = render(<ShortcutsSection value={{ ...DEFAULT_SETTINGS, keys: {} }} t={t} onChange={vi.fn()} />)
    expect(container.textContent).toContain("set.shortcuts.empty")
    expect(container.querySelectorAll(".etd-set-group")).toHaveLength(0)
    expect(screen.queryByTestId("sc-reset-all")).toBe(null)
  })
})

/* ─────────────────── g11n ─────────────────── */

/** 这一批改绑交互文案。分组名与动作名不在此列 —— 它们复用 `prefs.ts` 的既有映射 */
const REBIND_KEYS = [
  "set.shortcuts.rebind",
  "set.shortcuts.capturing",
  "set.shortcuts.unbound",
  "set.shortcuts.resetOne",
  "set.shortcuts.resetOneAria",
  "set.shortcuts.resetAll",
  "set.shortcuts.resetAllDesc",
  "set.shortcuts.resetAllBtn",
  "set.shortcuts.conflictWith",
  "set.shortcuts.reboundFrom",
] as const

describe("改绑文案 · 四语", () => {
  const dicts = { zh, en, ja, ko } as const

  it.each(REBIND_KEYS)("%s 四语都存在", (k) => {
    for (const [name, d] of Object.entries(dicts)) {
      expect(typeof (d as Record<string, string>)[k], `${name} 缺 ${k}`).toBe("string")
      expect((d as Record<string, string>)[k].length, `${name} 的 ${k} 是空串`).toBeGreaterThan(0)
    }
  })

  it("冲突说明句四种语言各写各的，没有把 ja / ko 留成 en", () => {
    const k = "set.shortcuts.conflictWith"
    const seen = new Set(REBIND_KEYS.map((x) => (dicts.en as Record<string, string>)[x]))
    expect(seen.size).toBe(REBIND_KEYS.length)
    for (const lang of ["ja", "ko"] as const) {
      expect((dicts[lang] as Record<string, string>)[k]).not.toBe((dicts.en as Record<string, string>)[k])
    }
    // 四语都要留下 {name} / {key} 这两个占位符，漏一个界面就会显示 "{name}"
    for (const [name, d] of Object.entries(dicts)) {
      const s = (d as Record<string, string>)[k]
      expect(s.includes("{name}"), `${name} 的 ${k} 漏了 {name}`).toBe(true)
      expect(s.includes("{key}"), `${name} 的 ${k} 漏了 {key}`).toBe(true)
    }
  })

  it("捕获提示四语都点名了取消键（文案说 A、代码认 B 就是骗人）", () => {
    for (const [name, d] of Object.entries(dicts)) {
      expect((d as Record<string, string>)["set.shortcuts.capturing"], name).toMatch(/esc/i)
    }
  })
})
