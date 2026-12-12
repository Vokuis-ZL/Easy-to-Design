import { describe, expect, it } from "vitest"
import {
  DEFAULT_KEYS,
  SHORTCUTS,
  applyBinding,
  comboFromEvent,
  findConflicts,
  keysFor,
  normalizeCombo,
  parseCombo,
  resetAllBindings,
  resetBinding,
} from "./shortcuts"

/** 造一个最小可用的 KeyboardEvent 形状（只读 key + 四个修饰位） */
const ev = (key: string, mods: Partial<Record<"ctrlKey" | "shiftKey" | "altKey" | "metaKey", boolean>> = {}) =>
  ({ key, ctrlKey: false, shiftKey: false, altKey: false, metaKey: false, ...mods }) as KeyboardEvent

describe("normalizeCombo · 归一化", () => {
  it("修饰键顺序固定：乱序输入塌成同一个串", () => {
    expect(normalizeCombo("shift+ctrl+k")).toBe("Ctrl+Shift+K")
    expect(normalizeCombo("shift+ctrl+k")).toBe(normalizeCombo("Ctrl+Shift+K"))
    expect(normalizeCombo("meta+alt+shift+ctrl+z")).toBe("Ctrl+Shift+Alt+Meta+Z")
  })

  it("重复修饰键去重", () => {
    expect(normalizeCombo("Ctrl+Ctrl+K")).toBe("Ctrl+K")
    expect(normalizeCombo("shift+SHIFT+shift+ctrl+K")).toBe("Ctrl+Shift+K")
  })

  it("主键大小写不敏感，统一大写", () => {
    expect(normalizeCombo("k")).toBe("K")
    expect(normalizeCombo("K")).toBe("K")
    expect(normalizeCombo("ctrl+p")).toBe("Ctrl+P")
  })

  it("功能键保持原样大写", () => {
    expect(normalizeCombo("f5")).toBe("F5")
    expect(normalizeCombo("F12")).toBe("F12")
    expect(normalizeCombo("ctrl+f5")).toBe("Ctrl+F5")
  })

  it("别名归一", () => {
    expect(normalizeCombo("Esc")).toBe("Escape")
    expect(normalizeCombo("Spacebar")).toBe("Space")
    expect(normalizeCombo("Space")).toBe("Space")
    expect(normalizeCombo("Del")).toBe("Delete")
    expect(normalizeCombo("Return")).toBe("Enter")
    expect(normalizeCombo("Cmd+K")).toBe("Meta+K")
    expect(normalizeCombo("Command+K")).toBe("Meta+K")
    expect(normalizeCombo("Win+K")).toBe("Meta+K")
    expect(normalizeCombo("Control+K")).toBe("Ctrl+K")
    expect(normalizeCombo("Option+K")).toBe("Alt+K")
  })

  it("方向键 / 具名键别名", () => {
    expect(normalizeCombo("up")).toBe("ArrowUp")
    expect(normalizeCombo("left")).toBe("ArrowLeft")
    expect(normalizeCombo("pageup")).toBe("PageUp")
    expect(normalizeCombo("backspace")).toBe("Backspace")
  })

  it("「+」本身是合法主键（缩放键就是它）", () => {
    expect(normalizeCombo("+")).toBe("+")
    expect(normalizeCombo("Ctrl++")).toBe("Ctrl++")
    expect(normalizeCombo("ctrl++")).toBe("Ctrl++")
  })

  it("非法输入一律返回空串，绝不抛错", () => {
    expect(normalizeCombo("Ctrl+AB")).toBe("")
    expect(normalizeCombo("Ctrl+Shift")).toBe("")
    expect(normalizeCombo("Shift+Alt")).toBe("")
    expect(normalizeCombo("")).toBe("")
    expect(normalizeCombo("   ")).toBe("")
    expect(normalizeCombo("Ctrl+")).toBe("")
    expect(normalizeCombo("A+")).toBe("")
    expect(normalizeCombo("hello world")).toBe("")
    expect(normalizeCombo("Ctrl+Nonsense")).toBe("")
    expect(normalizeCombo(undefined as unknown as string)).toBe("")
    expect(normalizeCombo(null as unknown as string)).toBe("")
    expect(normalizeCombo(42 as unknown as string)).toBe("")
  })

  it("Shift + 可打印字符时砍掉多余 Shift（? 来自 Shift+/）", () => {
    expect(normalizeCombo("Shift+?")).toBe("?")
    expect(normalizeCombo("Shift+P")).toBe("P")
    // 具名键的 Shift 是独立含义，保留
    expect(normalizeCombo("Shift+Tab")).toBe("Shift+Tab")
    expect(normalizeCombo("Shift+ArrowUp")).toBe("Shift+ArrowUp")
    // 有别的修饰键时 Shift 不砍
    expect(normalizeCombo("Ctrl+Shift+Z")).toBe("Ctrl+Shift+Z")
  })
})

describe("parseCombo", () => {
  it("返回规范顺序的 mods 与主键", () => {
    expect(parseCombo("meta+ctrl+shift+alt+k")).toEqual({ mods: ["Ctrl", "Shift", "Alt", "Meta"], key: "K" })
  })

  it("无修饰键就是空 mods", () => {
    expect(parseCombo("p")).toEqual({ mods: [], key: "P" })
  })

  it("非法输入返回 null", () => {
    expect(parseCombo("Ctrl+AB")).toBeNull()
    expect(parseCombo("Ctrl+Shift")).toBeNull()
    expect(parseCombo("")).toBeNull()
    expect(parseCombo({} as unknown as string)).toBeNull()
  })
})

describe("comboFromEvent", () => {
  it("纯修饰键按下不产出串", () => {
    expect(comboFromEvent(ev("Control", { ctrlKey: true }))).toBe("")
    expect(comboFromEvent(ev("Shift", { shiftKey: true }))).toBe("")
    expect(comboFromEvent(ev("Alt", { altKey: true }))).toBe("")
    expect(comboFromEvent(ev("Meta", { metaKey: true }))).toBe("")
    expect(comboFromEvent(ev("CapsLock"))).toBe("")
  })

  it("可打印字符 + Ctrl 正确产出", () => {
    expect(comboFromEvent(ev("k", { ctrlKey: true }))).toBe("Ctrl+K")
    expect(comboFromEvent(ev("K", { metaKey: true }))).toBe("Meta+K")
    expect(comboFromEvent(ev("z", { ctrlKey: true, shiftKey: true }))).toBe("Ctrl+Shift+Z")
  })

  it("无修饰键的可打印字符也能用", () => {
    expect(comboFromEvent(ev("p"))).toBe("P")
    expect(comboFromEvent(ev("P", { shiftKey: true }))).toBe("P")
    expect(comboFromEvent(ev("?"))).toBe("?")
    expect(comboFromEvent(ev("?", { shiftKey: true }))).toBe("?")
  })

  it("具名键与方向键", () => {
    expect(comboFromEvent(ev("Delete"))).toBe("Delete")
    expect(comboFromEvent(ev("Backspace"))).toBe("Backspace")
    expect(comboFromEvent(ev("Escape"))).toBe("Escape")
    expect(comboFromEvent(ev(" "))).toBe("Space")
    expect(comboFromEvent(ev("ArrowLeft"))).toBe("ArrowLeft")
    expect(comboFromEvent(ev("F5"))).toBe("F5")
  })

  it("与注册表默认键自洽：按默认键能算出同一个串", () => {
    // 每条默认键都必须能被自己「按出来」，否则改绑 UI 录到的键存回去就对不上
    for (const s of SHORTCUTS) {
      if (!s.keys) continue
      const parts = s.keys.split("+")
      const key = parts[parts.length - 1]
      const mods = parts.slice(0, -1)
      const got = comboFromEvent(
        ev(
          key.toLowerCase() === "space" ? " " : key,
          {
            ctrlKey: mods.includes("Ctrl"),
            shiftKey: mods.includes("Shift"),
            altKey: mods.includes("Alt"),
            metaKey: mods.includes("Meta"),
          },
        ),
      )
      expect(got).toBe(s.keys)
    }
  })

  it("垃圾事件不抛错", () => {
    expect(comboFromEvent({} as KeyboardEvent)).toBe("")
    expect(comboFromEvent({ key: "" } as KeyboardEvent)).toBe("")
    expect(comboFromEvent(undefined as unknown as KeyboardEvent)).toBe("")
    expect(comboFromEvent({ key: "Unidentified" } as KeyboardEvent)).toBe("")
  })
})

describe("keysFor", () => {
  it("有覆盖用覆盖", () => {
    expect(keysFor("undo", { undo: "Ctrl+Q" })).toBe("Ctrl+Q")
  })

  it("覆盖值会重新归一化（老存档里的乱序写法也能用）", () => {
    expect(keysFor("undo", { undo: "ctrl+shift+k" })).toBe("Ctrl+Shift+K")
  })

  it("覆盖值非法时回落默认键", () => {
    expect(keysFor("undo", { undo: "Ctrl+AB" })).toBe("Ctrl+Z")
    expect(keysFor("undo", { undo: "" })).toBe("Ctrl+Z")
  })

  it("无覆盖用默认键", () => {
    expect(keysFor("undo", {})).toBe("Ctrl+Z")
    expect(keysFor("cmd-palette", {})).toBe("Ctrl+K")
  })

  it("未知 actionId 返回空串", () => {
    expect(keysFor("nope", {})).toBe("")
    expect(keysFor("", {})).toBe("")
    expect(keysFor("nope", { nope: "Ctrl+Z" })).toBe("Ctrl+Z")
  })

  it("垃圾 overrides 不抛错", () => {
    expect(keysFor("undo", undefined as unknown as Record<string, string>)).toBe("Ctrl+Z")
    expect(keysFor("undo", null as unknown as Record<string, string>)).toBe("Ctrl+Z")
  })
})

describe("findConflicts · 冲突检测", () => {
  it("无覆盖时无冲突（默认键自身必须干净）", () => {
    expect(findConflicts({})).toEqual([])
  })

  it("两个自定义撞键", () => {
    const c = findConflicts({ undo: "Ctrl+Q", redo: "ctrl+q" })
    expect(c).toHaveLength(1)
    expect(c[0].combo).toBe("Ctrl+Q")
    expect(c[0].actionIds).toEqual(["redo", "undo"])
  })

  it("覆盖撞别人的默认键也算冲突", () => {
    const c = findConflicts({ tidy: "Ctrl+C" })
    expect(c).toHaveLength(1)
    expect(c[0].combo).toBe("Ctrl+C")
    expect(c[0].actionIds).toEqual(["copy", "tidy"])
  })

  it("改绑后自己原来的默认键被让出来，不再冲突", () => {
    // undo 从 Ctrl+Z 让走，同时把 redo 挪到 Ctrl+Z —— 只剩 redo 一项，不算冲突
    const c = findConflicts({ undo: "Ctrl+Q", redo: "Ctrl+Z" })
    expect(c).toEqual([])
  })

  it("actionIds 排序确定，输出顺序按 combo 排", () => {
    // 两个自定义互撞 + 一个自定义撞默认键（pan 的默认键是 Space）
    const c = findConflicts({ tidy: "Ctrl+C", "lint-fix": "ctrl+c", "theme-dark": "Space" })
    expect(c.map((x) => x.combo)).toEqual(["Ctrl+C", "Space"])
    expect(c[0].actionIds).toEqual(["copy", "lint-fix", "tidy"])
    expect(c[1].actionIds).toEqual(["pan", "theme-dark"])
  })

  it("每条冲突至少两个 actionId", () => {
    const c = findConflicts({ undo: "Ctrl+C", tidy: "ctrl+c" })
    for (const x of c) expect(x.actionIds.length).toBeGreaterThanOrEqual(2)
  })

  it("非法覆盖不制造假冲突", () => {
    expect(findConflicts({ undo: "Ctrl+AB" })).toEqual([])
    expect(findConflicts({ undo: "" })).toEqual([])
  })

  it("注册表外的 actionId 也参与冲突", () => {
    const c = findConflicts({ "my-custom": "ctrl+z" })
    expect(c).toHaveLength(1)
    expect(c[0].actionIds).toEqual(["my-custom", "undo"])
  })

  it("垃圾输入不抛错", () => {
    expect(findConflicts(undefined as unknown as Record<string, string>)).toEqual([])
    expect(findConflicts(null as unknown as Record<string, string>)).toEqual([])
  })
})

describe("applyBinding · 改绑", () => {
  it("合法值写入并归一化", () => {
    expect(applyBinding("undo", "ctrl+shift+q", {})).toEqual({ undo: "Ctrl+Shift+Q" })
  })

  it("非法值原样返回 overrides，不做任何改动", () => {
    const before = { undo: "Ctrl+Z" }
    expect(applyBinding("undo", "Ctrl+AB", before)).toBe(before)
    expect(applyBinding("undo", "", before)).toBe(before)
    expect(applyBinding("undo", "Ctrl+Shift", before)).toBe(before)
  })

  it("actionId 非法时不动 overrides", () => {
    const before = {}
    expect(applyBinding("", "Ctrl+K", before)).toBe(before)
  })

  it("撞键也照样写入（冲突只是提示，不是硬拦截）", () => {
    const next = applyBinding("tidy", "Ctrl+C", {})
    expect(next).toEqual({ tidy: "Ctrl+C" })
    expect(findConflicts(next)).toHaveLength(1)
  })

  it("不改动传入的对象", () => {
    const before = { redo: "Ctrl+Y" }
    applyBinding("undo", "Ctrl+Q", before)
    expect(before).toEqual({ redo: "Ctrl+Y" })
  })
})

describe("resetBinding / resetAllBindings", () => {
  it("resetBinding 删掉该条覆盖", () => {
    expect(resetBinding("undo", { undo: "Ctrl+Q", redo: "Ctrl+Y" })).toEqual({ redo: "Ctrl+Y" })
  })

  it("resetBinding 对不存在的 actionId 是无操作", () => {
    expect(resetBinding("nope", { undo: "Ctrl+Q" })).toEqual({ undo: "Ctrl+Q" })
  })

  it("resetAllBindings 返回空对象", () => {
    expect(resetAllBindings({ undo: "Ctrl+Q" })).toEqual({})
    expect(resetAllBindings({})).toEqual({})
  })

  it("恢复默认后冲突随之消失", () => {
    const dirty = applyBinding("tidy", "Ctrl+C", {})
    expect(findConflicts(dirty)).toHaveLength(1)
    expect(findConflicts(resetAllBindings(dirty))).toEqual([])
    expect(keysFor("tidy", resetBinding("tidy", dirty))).toBe("")
  })
})

describe("SHORTCUTS · 注册表自身", () => {
  it("actionId 唯一", () => {
    const ids = SHORTCUTS.map((s) => s.actionId)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("默认键无重复冲突（抄错了就会红）", () => {
    const seen = new Map<string, string>()
    for (const s of SHORTCUTS) {
      if (!s.keys) continue
      expect(seen.has(s.keys), `默认键重复：${s.keys}（${seen.get(s.keys)} vs ${s.actionId}）`).toBe(false)
      seen.set(s.keys, s.actionId)
    }
    expect(findConflicts({})).toEqual([])
  })

  it("每条 keys 已经是归一化串（幂等）", () => {
    for (const s of SHORTCUTS) {
      if (!s.keys) continue
      expect(normalizeCombo(s.keys)).toBe(s.keys)
    }
  })

  it("labelKey 遵循 key.<actionId> 命名建议", () => {
    for (const s of SHORTCUTS) expect(s.labelKey).toBe("key." + s.actionId)
  })

  it("group 取值受限，且五组都有人（不然说明抄漏了）", () => {
    const groups = new Set(SHORTCUTS.map((s) => s.group))
    for (const s of SHORTCUTS) expect(["文件", "编辑", "视图", "画布", "其他"]).toContain(s.group)
    expect(groups.size).toBe(5)
  })

  it("DEFAULT_KEYS 与 SHORTCUTS 一致（没有第二份真相）", () => {
    for (const s of SHORTCUTS) expect(DEFAULT_KEYS[s.actionId]).toBe(s.keys)
  })

  it("覆盖任务要求的动作都在表里", () => {
    const need = [
      "undo", "redo", "copy", "paste", "delete", "select-all", "new-page", "delete-page", "switch-page",
      "fit", "preview", "exit-run", "tidy", "lint-fix", "export", "open", "save", "share-link",
      "cmd-palette", "help", "history-back", "history-forward", "nudge-up", "zoom-in", "zoom-out",
    ]
    for (const id of need) expect(DEFAULT_KEYS[id] !== undefined, `缺 action：${id}`).toBe(true)
  })
})
