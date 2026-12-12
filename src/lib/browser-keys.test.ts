import { describe, expect, it } from "vitest"
import { BROWSER_COMBOS, installBrowserKeyBlock, isBrowserCombo, KEPT } from "./browser-keys"
import { SHORTCUTS, SHORTCUT_ALIASES, comboFromEvent } from "./shortcuts"

const c = (combo: string) => isBrowserCombo(combo)

describe("browser-keys · 拦截清单", () => {
  it("★ DevTools / 源码 / 打印 全部命中", () => {
    for (const combo of ["F12", "Ctrl+Shift+I", "Ctrl+Shift+J", "Ctrl+Shift+C", "Ctrl+U", "Ctrl+P", "Ctrl+O", "Ctrl+L", "Ctrl+H", "Ctrl+J"]) {
      expect(c(combo), combo).toBe(true)
    }
  })

  it("★ 黑名单 ∩ 应用默认键/别名 = ∅（冲突就改 ETD 默认 —— 用户拍板的规则）", () => {
    // 这个不变式一旦被新加的默认键打破，正确动作是**改 ETD 的默认键**，不是把组合从黑名单挪出去
    // （唯一例外往回走历史：Escape/Backspace 压根不是浏览器操作，已从清单移除，见 BROWSER_COMBOS 注释）。
    const appCombos = new Set<string>()
    for (const s of SHORTCUTS) if (s.keys) appCombos.add(s.keys)
    for (const list of Object.values(SHORTCUT_ALIASES)) for (const a of list) appCombos.add(a)
    for (const combo of BROWSER_COMBOS) expect(appCombos.has(combo), combo).toBe(false)
  })

  it("★ Escape / Backspace 不在清单里（是 exit-run / delete 的入口，不算浏览器操作）", () => {
    expect(BROWSER_COMBOS).not.toContain("Escape")
    expect(BROWSER_COMBOS).not.toContain("Backspace")
  })

  it("★ 刷新家族：只保留 Ctrl+R / Meta+R，其余全拦", () => {
    expect(c("Ctrl+R")).toBe(false)
    expect(c("Meta+R")).toBe(false)
    expect(KEPT).toContain("Ctrl+R")
    expect(c("F5")).toBe(true)
    expect(c("Ctrl+Shift+R")).toBe(true)
  })

  it("★ macOS 变体（Meta）同样拦截", () => {
    expect(c("Meta+U")).toBe(true)
    expect(c("Meta+Shift+I")).toBe(true)
  })

  it("★ 用户改键优先：把 Ctrl+F 指给应用动作就放行", () => {
    expect(c("Ctrl+F")).toBe(true)
    // overrides 的形状是 actionId → 组合串（Settings.keys），值允许是用户原样输入
    expect(isBrowserCombo("Ctrl+F", { undo: "Ctrl+F" })).toBe(false)
    expect(isBrowserCombo("Ctrl+F", { undo: "ctrl+f" })).toBe(false)
  })

  it("普通按键与空串不受影响", () => {
    expect(c("A")).toBe(false)
    expect(c("Ctrl+Enter")).toBe(false)
    expect(c("")).toBe(false)
  })

  it("事件对象也能判（comboFromEvent 打通）", () => {
    const e = { key: "u", ctrlKey: true, shiftKey: false, altKey: false, metaKey: false } as KeyboardEvent
    expect(isBrowserCombo(comboFromEvent(e))).toBe(true)
  })
})

describe("browser-keys · 安装拦截（injectable reload）", () => {
  /** 派发 keydown 并返回事件本身，才能断言 defaultPrevented。 */
  const press = (init: KeyboardEventInit) => {
    const ev = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init })
    window.dispatchEvent(ev)
    return ev
  }

  it("★ Ctrl+R 走保留分支：吞默认 + 触发 reload", () => {
    let reloaded = 0
    const uninstall = installBrowserKeyBlock(() => ({}), () => { reloaded++ })
    const ev = press({ key: "r", ctrlKey: true })
    uninstall()
    expect(reloaded).toBe(1)
    expect(ev.defaultPrevented).toBe(true)
  })

  it("★ 黑名单组合只吞默认、不触发 reload", () => {
    let reloaded = 0
    const uninstall = installBrowserKeyBlock(() => ({}), () => { reloaded++ })
    const ev = press({ key: "p", ctrlKey: true })
    uninstall()
    expect(reloaded).toBe(0)
    expect(ev.defaultPrevented).toBe(true)
  })

  it("普通按键既不拦也不 reload", () => {
    let reloaded = 0
    const uninstall = installBrowserKeyBlock(() => ({}), () => { reloaded++ })
    const ev = press({ key: "a" })
    uninstall()
    expect(reloaded).toBe(0)
    expect(ev.defaultPrevented).toBe(false)
  })

  /** 捕获阶段拦截必须挡住下游（应用冒泡阶段）的监听 —— 否则 Ctrl+F 会被当成应用动作。 */
  it("拦截后下游监听收不到（stopPropagation 生效）", () => {
    let downstream = 0
    const after = () => { downstream++ }
    document.body.addEventListener("keydown", after)
    const uninstall = installBrowserKeyBlock(() => ({}), () => {})
    press({ key: "p", ctrlKey: true })
    uninstall()
    document.body.removeEventListener("keydown", after)
    expect(downstream).toBe(0)
  })
})
