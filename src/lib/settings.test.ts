import { describe, expect, it } from "vitest"
import { DEFAULT_SETTINGS, SETTINGS_KEY, SETTINGS_VERSION, clearSettings, isDefaultSettings, loadSettings, normalizeSettings, resolveMotion, resolveShellScheme, saveSettings, settingsEqual } from "./settings"

const mem = () => {
  const m = new Map<string, string>()
  return {
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    _m: m,
  }
}

describe("settings · 偏好模型", () => {
  it("非对象输入回落默认值，不抛错", () => {
    for (const bad of [null, undefined, 0, "", [], "x", 3]) {
      const s = normalizeSettings(bad)
      expect(s.shell).toBe(DEFAULT_SETTINGS.shell)
      expect(s.keys).toEqual({})
    }
  })

  it("逐字段清洗：非法值回落、缺字段补默认", () => {
    const s = normalizeSettings({ shell: "neon", motion: "fast", snap: "half", unit: "inch", dateFormat: "mdy", dragSlop: 999 })
    expect(s.shell).toBe(DEFAULT_SETTINGS.shell)
    expect(s.motion).toBe("system")
    expect(s.snap).toBe("full")
    expect(s.unit).toBe("px")
    expect(s.dateFormat).toBe("iso")
    expect(s.dragSlop).toBe(24)
  })

  it("dragSlop 被夹在 [2,24]；非数字回落默认", () => {
    expect(normalizeSettings({ dragSlop: -5 }).dragSlop).toBe(2)
    expect(normalizeSettings({ dragSlop: 1e9 }).dragSlop).toBe(24)
    expect(normalizeSettings({ dragSlop: "abc" }).dragSlop).toBe(DEFAULT_SETTINGS.dragSlop)
  })

  it("布尔字段只接受真布尔，字符串 'true' 不算", () => {
    expect(normalizeSettings({ canvasDark: "true" }).canvasDark).toBe(false)
    expect(normalizeSettings({ canvasDark: true }).canvasDark).toBe(true)
    expect(normalizeSettings({ rememberKey: 0 }).rememberKey).toBe(DEFAULT_SETTINGS.rememberKey)
  })

  it("keys 覆盖表只留合法项：空串、超长、非字符串都丢", () => {
    const s = normalizeSettings({ keys: { undo: "Ctrl+Z", empty: "  ", long: "x".repeat(99), num: 5, ok: "Ctrl+Shift+P" } })
    expect(s.keys).toEqual({ undo: "Ctrl+Z", ok: "Ctrl+Shift+P" })
  })

  it("settingsEqual 能识别键覆盖表的增删改（顺序无关）", () => {
    const a = normalizeSettings({ keys: { undo: "Ctrl+Z", redo: "Ctrl+Y" } })
    const b = normalizeSettings({ keys: { redo: "Ctrl+Y", undo: "Ctrl+Z" } })
    expect(settingsEqual(a, b)).toBe(true)
    expect(settingsEqual(a, normalizeSettings({ keys: { undo: "Ctrl+Z" } }))).toBe(false)
    expect(settingsEqual(a, normalizeSettings({ keys: { undo: "Ctrl+Z", redo: "Ctrl+X" } }))).toBe(false)
  })

  it("isDefaultSettings：新装的与恢复默认后都成立", () => {
    expect(isDefaultSettings(normalizeSettings({}))).toBe(true)
    /*  这里要挑一个**当下不是默认**的值。2026-10 起默认外壳是 `dark`，
       原来写的 `shell:"dark"` 于是变成了"默认"，断言反过来失败。
       今后改默认值只需保证这一行挑的是非默认项，不要去改断言本身。 */
    expect(isDefaultSettings(normalizeSettings({ shell: "light" }))).toBe(false)
    expect(isDefaultSettings(normalizeSettings({ keys: { undo: "Ctrl+Z" } }))).toBe(false)
  })

  it("持久化往返：写入后读回完全一致", () => {
    const st = mem()
    const s = normalizeSettings({ shell: "dark", canvasDark: true, dragSlop: 10, keys: { undo: "Ctrl+Z" } })
    expect(saveSettings(s, st)).toBe(true)
    expect(st._m.has(SETTINGS_KEY)).toBe(true)
    expect(loadSettings(st)).toEqual(s)
  })

  it("存储里的坏 JSON 与坏数据都不抛错", () => {
    const st = mem()
    st.setItem(SETTINGS_KEY, "{ 这不是 json")
    expect(loadSettings(st).shell).toBe(DEFAULT_SETTINGS.shell)
    st.setItem(SETTINGS_KEY, JSON.stringify({ shell: 123, keys: "not-object" }))
    const s = loadSettings(st)
    expect(s.shell).toBe(DEFAULT_SETTINGS.shell)
    expect(s.keys).toEqual({})
  })

  it("无 localStorage 环境安全返回默认", () => {
    expect(loadSettings(null).v).toBe(SETTINGS_VERSION)
    expect(saveSettings(DEFAULT_SETTINGS, null)).toBe(false)
    expect(clearSettings(null)).toBe(false)
  })

  it("clearSettings 能真的清掉", () => {
    const st = mem()
    saveSettings(normalizeSettings({ shell: "dark" }), st)
    expect(loadSettings(st).shell).toBe("dark")
    expect(clearSettings(st)).toBe(true)
    expect(loadSettings(st).shell).toBe(DEFAULT_SETTINGS.shell)
  })

  it("版本号被强制为当前版本（老存档读入后自动升级标记）", () => {
    expect(normalizeSettings({ v: 0 }).v).toBe(SETTINGS_VERSION)
  })

  it("resolveShellScheme：system 跟随系统", () => {
    expect(resolveShellScheme("light", true)).toBe("light")
    expect(resolveShellScheme("dark", false)).toBe("dark")
    expect(resolveShellScheme("system", true)).toBe("dark")
    expect(resolveShellScheme("system", false)).toBe("light")
  })

  it("resolveMotion：返回值语义是「要不要减弱动效」", () => {
    expect(resolveMotion("full", true)).toBe(false)
    expect(resolveMotion("reduced", false)).toBe(true)
    expect(resolveMotion("system", true)).toBe(true)
    expect(resolveMotion("system", false)).toBe(false)
  })
})