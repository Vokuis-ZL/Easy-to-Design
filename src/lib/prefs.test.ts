/**
 * `lib/prefs.ts` 与 `lib/prefs-store.ts` 的接线契约。
 *
 * 这一层的价值全在「**它真的改了什么**」：每个用例都断言 DOM 属性 / 存储内容，
 * 而不是断言函数返回值好看。只测返回值的测试恒绿，等于没测。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  MOTION_ATTR,
  SHELL_ATTR,
  applyMotionPref,
  applyShellPref,
  clearLocalData,
  downloadTextFile,
  resolveLocalePref,
  settingsFileName,
  shortcutGroupKey,
  shortcutLabelKey,
  storageStats,
  systemPrefersDark,
  systemPrefersReduced,
  watchSystemPrefs,
} from "./prefs"
import {
  getPrefs,
  invalidatePrefs,
  patchPrefs,
  primePrefs,
  replacePrefs,
  resetPrefs,
  resetPrefsModule,
  setPrefs,
  subscribePrefs,
} from "./prefs-store"
import { DEFAULT_SETTINGS, SETTINGS_KEY, loadSettings, normalizeSettings } from "./settings"

/* ─────────────────── matchMedia 桩 ─────────────────── */

type Listener = () => void
let mediaDark = false
let mediaReduced = false
const mqlListeners: Record<string, Set<Listener>> = {}

const installMatchMedia = () => {
  mqlListeners["(prefers-color-scheme: dark)"] = new Set()
  mqlListeners["(prefers-reduced-motion: reduce)"] = new Set()
  window.matchMedia = ((q: string) => ({
    get matches() {
      return q.includes("color-scheme") ? mediaDark : mediaReduced
    },
    media: q,
    onchange: null,
    addEventListener: (_: "change", cb: Listener) => void mqlListeners[q]?.add(cb),
    removeEventListener: (_: "change", cb: Listener) => void mqlListeners[q]?.delete(cb),
    addListener: (cb: Listener) => void mqlListeners[q]?.add(cb),
    removeListener: (cb: Listener) => void mqlListeners[q]?.delete(cb),
    dispatchEvent: () => false,
  })) as never
}

/** 模拟用户在系统设置里切换深浅 / 减弱动效 */
const fireSystem = (q: string) => {
  for (const cb of [...(mqlListeners[q] || [])]) cb()
}

const shell = () => document.documentElement.getAttribute(SHELL_ATTR)
const motion = () => document.documentElement.getAttribute(MOTION_ATTR)

beforeEach(() => {
  localStorage.clear()
  mediaDark = false
  mediaReduced = false
  installMatchMedia()
  resetPrefsModule()
  document.documentElement.removeAttribute(SHELL_ATTR)
  document.documentElement.removeAttribute(MOTION_ATTR)
  document.documentElement.style.removeProperty("color-scheme")
})

afterEach(() => {
  resetPrefsModule()
  document.documentElement.removeAttribute(SHELL_ATTR)
  document.documentElement.removeAttribute(MOTION_ATTR)
  document.documentElement.style.removeProperty("color-scheme")
})

/* ─────────────────── 外壳深浅 ─────────────────── */

describe("prefs · 主界面深浅落到 <html>", () => {
  it("显式 light / dark 不看系统偏好", () => {
    mediaDark = true
    expect(applyShellPref("light")).toBe("light")
    expect(shell()).toBe("light")
    expect(applyShellPref("dark")).toBe("dark")
    expect(shell()).toBe("dark")
    expect(document.documentElement.style.getPropertyValue("color-scheme")).toBe("dark")
  })

  it("system 跟随系统，并且改系统后能重新解析", () => {
    expect(applyShellPref("system")).toBe("light")
    expect(shell()).toBe("light")
    mediaDark = true
    expect(applyShellPref("system")).toBe("dark")
    expect(shell()).toBe("dark")
  })

  it("只改根元素属性，不碰画布内容的任何东西", () => {
    applyShellPref("dark")
    // 画布深浅是 Doc.m3.dark 的事，这里一个 DOM 属性都不该多出来
    expect(document.querySelectorAll("[data-shell]").length).toBe(1)
    expect(document.querySelectorAll("[style*='--accent']").length).toBe(0)
  })

  it("root 传 null 时不抛错（SSR / 无 document）", () => {
    expect(() => applyShellPref("dark", null)).not.toThrow()
  })

  it("systemPrefersDark 读的是 matchMedia", () => {
    expect(systemPrefersDark()).toBe(false)
    mediaDark = true
    expect(systemPrefersDark()).toBe(true)
  })
})

/* ─────────────────── 动效强度 ─────────────────── */

describe("prefs · 动效强度落到 data-motion", () => {
  it("reduced 写 reduced，full 写 full，两者都不看系统", () => {
    mediaReduced = true
    expect(applyMotionPref("reduced")).toBe(true)
    expect(motion()).toBe("reduced")
    expect(applyMotionPref("full")).toBe(false)
    expect(motion()).toBe("full")
  })

  it("system 跟随系统", () => {
    expect(applyMotionPref("system")).toBe(false)
    expect(motion()).toBe("full")
    mediaReduced = true
    expect(applyMotionPref("system")).toBe(true)
    expect(motion()).toBe("reduced")
  })

  it("systemPrefersReduced 读的是 matchMedia", () => {
    expect(systemPrefersReduced()).toBe(false)
    mediaReduced = true
    expect(systemPrefersReduced()).toBe(true)
  })
})

/* ─────────────────── 跟随系统的实时订阅 ─────────────────── */

describe("prefs · 跟随系统实时变化", () => {
  it("系统切换会触发回调，退订后不再触发", () => {
    const onChange = vi.fn()
    const off = watchSystemPrefs(onChange)
    fireSystem("(prefers-color-scheme: dark)")
    fireSystem("(prefers-reduced-motion: reduce)")
    expect(onChange).toHaveBeenCalledTimes(2)
    off()
    fireSystem("(prefers-color-scheme: dark)")
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it("退订可重复调用，不抛错", () => {
    const off = watchSystemPrefs(() => void 0)
    off()
    expect(() => off()).not.toThrow()
  })

  it("兼容只有旧 addListener 接口的浏览器", () => {
    // 老 Safari 没有 addEventListener，只有 addListener
    const q = "(prefers-color-scheme: dark)"
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      addListener: (cb: Listener) => void mqlListeners[query]?.add(cb),
      removeListener: (cb: Listener) => void mqlListeners[query]?.delete(cb),
    })) as never
    const onChange = vi.fn()
    const off = watchSystemPrefs(onChange)
    fireSystem(q)
    expect(onChange).toHaveBeenCalled()
    off()
    fireSystem(q)
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it("matchMedia 整个不存在时返回可安全调用的退订函数", () => {
    // @ts-expect-error 故意删掉，模拟没有 matchMedia 的老环境
    delete window.matchMedia
    const off = watchSystemPrefs(() => void 0)
    expect(typeof off).toBe("function")
    expect(() => off()).not.toThrow()
    installMatchMedia()
  })
})

/* ─────────────────── 界面语言 ─────────────────── */

describe("prefs · 界面语言偏好", () => {
  it("空串 = 跟随浏览器", () => {
    expect(resolveLocalePref("", { language: "ja-JP" })).toBe("ja")
    expect(resolveLocalePref("", { language: "ko" })).toBe("ko")
    expect(resolveLocalePref("", { language: "fr-FR" })).toBe("zh")
  })

  it("四种显式语言直接生效，不受 navigator 影响", () => {
    expect(resolveLocalePref("en", { language: "ja" })).toBe("en")
    expect(resolveLocalePref("ja")).toBe("ja")
    expect(resolveLocalePref("ko")).toBe("ko")
    expect(resolveLocalePref("zh")).toBe("zh")
  })

  it("非法语言码回落跟随浏览器而不是抛错", () => {
    expect(resolveLocalePref("klingon", { language: "en-US" })).toBe("en")
  })
})

/* ─────────────────── 本地存储 ─────────────────── */

describe("prefs · 本地存储统计与清空", () => {
  it("只数 easy-to-design- 前缀的键，同域别人的键不碰", () => {
    localStorage.setItem("easy-to-design-doc-v2", "{}")
    localStorage.setItem(SETTINGS_KEY, '{"shell":"dark"}')
    localStorage.setItem("some-other-site", "x")
    const s = storageStats()
    expect(s.entries).toBe(2)
    expect(s.bytes).toBeGreaterThan(0)
  })

  it("存储是空的时返回 0 而不是抛错", () => {
    expect(storageStats()).toEqual({ entries: 0, bytes: 0 })
  })

  it("清空只删自己的键，并返回删除条数", () => {
    localStorage.setItem("easy-to-design-doc-v2", "{}")
    localStorage.setItem(SETTINGS_KEY, "{}")
    localStorage.setItem("keep-me", "1")
    expect(clearLocalData()).toBe(2)
    expect(localStorage.getItem("keep-me")).toBe("1")
    expect(localStorage.getItem(SETTINGS_KEY)).toBeNull()
  })

  it("没有 localStorage 时安全返回 0", () => {
    expect(clearLocalData(null)).toBe(0)
    expect(storageStats(null)).toEqual({ entries: 0, bytes: 0 })
  })
})

/* ─────────────────── 导出下载 ─────────────────── */

describe("prefs · 导出偏好", () => {
  it("文件名带日期，便于换设备时对版本", () => {
    expect(settingsFileName(new Date(2026, 9, 1))).toBe("etd-settings-20261001.json")
    expect(settingsFileName(new Date(2026, 0, 9))).toBe("etd-settings-20260109.json")
  })

  it("真的创建了带 download 名的 <a> 并点了一下", () => {
    const clicks: string[] = []
    const origClick = HTMLAnchorElement.prototype.click
    HTMLAnchorElement.prototype.click = function () {
      clicks.push(this.download)
    }
    try {
      expect(downloadTextFile("x.json", '{"a":1}')).toBe(true)
      expect(clicks).toEqual(["x.json"])
    } finally {
      HTMLAnchorElement.prototype.click = origClick
    }
  })

  it("拿不到 document 时返回 false 而不是抛错", () => {
    expect(downloadTextFile("x.json", "{}", null)).toBe(false)
  })
})

/* ─────────────────── 快捷键 g11n 映射 ─────────────────── */

describe("prefs · 快捷键注册表的 g11n 映射", () => {
  it("五个分组都映射到真实存在的词典键（不新增任何键）", () => {
    for (const g of ["文件", "编辑", "视图", "画布", "其他"]) {
      const k = shortcutGroupKey(g)
      expect(k).toMatch(/^(command|set|app)\./)
    }
    expect(shortcutGroupKey("不存在的组")).toBe("app.more")
  })

  it("常见动作有文案键；映射不到的返回 undefined（由调用方回落成 actionId）", () => {
    expect(shortcutLabelKey("undo")).toBe("shortcut.undo")
    expect(shortcutLabelKey("cmd-palette")).toBe("shortcut.command")
    expect(shortcutLabelKey("zoom-in")).toBeUndefined()
  })

  it("映射出去的键在四语词典里都真的存在（不能显示 key.xxx）", async () => {
    const { DICTS, LOCALES } = await import("./g11n")
    const { SHORTCUTS } = await import("./shortcuts")
    const bad: string[] = []
    for (const s of SHORTCUTS) {
      for (const k of [shortcutGroupKey(s.group), shortcutLabelKey(s.actionId)]) {
        if (!k) continue
        for (const l of LOCALES) if (!DICTS[l][k]) bad.push(`${l}:${k}`)
      }
    }
    expect(bad).toEqual([])
  })
})

/* ─────────────────── 模块级偏好 store ─────────────────── */

describe("prefs-store · 模块级真相", () => {
  it("首次读盘，之后以内存为准（改完不再回读存储）", () => {
    saveSettingsLike({ shell: "dark" })
    expect(getPrefs().shell).toBe("dark")
    setPrefs(normalizeSettings({ ...getPrefs(), shell: "light" }))
    expect(getPrefs().shell).toBe("light")
    // setPrefs 刻意**不**写盘：它只给「已经落过盘」的值用
  })

  it("patchPrefs / replacePrefs / resetPrefs 三条用户可见路径都写盘（刷新后不丢）", () => {
    patchPrefs({ shell: "dark" })
    expect(loadSettings(localStorage).shell).toBe("dark")
    replacePrefs({ motion: "reduced" })
    expect(loadSettings(localStorage).motion).toBe("reduced")
    resetPrefs()
    expect(loadSettings(localStorage).shell).toBe(DEFAULT_SETTINGS.shell)
  })

  it("patchPrefs 逐字段清洗并写盘", () => {
    patchPrefs({ shell: "dark" })
    patchPrefs({ dragSlop: 999 })
    expect(getPrefs().dragSlop).toBe(24)
    expect(loadSettings(localStorage).shell).toBe("dark")
  })

  it("非法 patch 不炸，非法值回落默认", () => {
    patchPrefs({ shell: "neon" as never })
    expect(getPrefs().shell).toBe(DEFAULT_SETTINGS.shell)
  })

  it("replacePrefs 接受垃圾输入，逐字段回落而不是抛错", () => {
    expect(() => replacePrefs("{ 不是 json")).not.toThrow()
    expect(replacePrefs(null).shell).toBe(DEFAULT_SETTINGS.shell)
    expect(replacePrefs({ unit: "furlong" }).unit).toBe("px")
  })

  it("订阅者在变化时收到通知，退订后不再收到", () => {
    const fn = vi.fn()
    const off = subscribePrefs(fn)
    patchPrefs({ shell: "dark" })
    expect(fn).toHaveBeenCalledTimes(1)
    off()
    patchPrefs({ shell: "light" })
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it("一个订阅者抛错不影响其它订阅者（订阅循环是 try/catch 的）", () => {
    const good = vi.fn()
    const bad = subscribePrefs(() => {
      throw new Error("boom")
    })
    subscribePrefs(good)
    expect(() => patchPrefs({ shell: "dark" })).not.toThrow()
    expect(good).toHaveBeenCalled()
    bad()
  })

  it("resetPrefs 回到出厂默认，快捷键改绑一并清空", () => {
    patchPrefs({ shell: "dark", dragSlop: 20, keys: { undo: "Ctrl+Z" } })
    expect(loadSettings(localStorage).shell).toBe("dark")
    resetPrefs()
    expect(getPrefs().shell).toBe(DEFAULT_SETTINGS.shell)
    expect(getPrefs().keys).toEqual({})
    expect(loadSettings(localStorage).keys).toEqual({})
  })

  it("invalidatePrefs 丢掉内存副本，下次读重新从存储来（清缓存后用）", () => {
    patchPrefs({ shell: "dark" })
    expect(getPrefs().shell).toBe("dark")
    localStorage.removeItem(SETTINGS_KEY)
    invalidatePrefs()
    expect(getPrefs().shell).toBe(DEFAULT_SETTINGS.shell)
  })

  it("primePrefs 立刻读盘一次（启动时避免首帧闪出厂值）", () => {
    saveSettingsLike({ motion: "reduced" })
    expect(primePrefs().motion).toBe("reduced")
  })

  it("存储里是坏 JSON 时也不抛错", () => {
    localStorage.setItem(SETTINGS_KEY, "{ 坏的")
    expect(getPrefs().shell).toBe(DEFAULT_SETTINGS.shell)
  })
})

function saveSettingsLike(patch: Record<string, unknown>): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalizeSettings(patch)))
}
