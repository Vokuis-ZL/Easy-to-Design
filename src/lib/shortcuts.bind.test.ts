import { describe, expect, it, beforeEach } from "vitest"
import {
  SHORTCUTS,
  SHORTCUT_ALIASES,
  actionFor,
  actionForAll,
  allCombosFor,
  findConflicts,
  keysFor,
  resetActionIndex,
  resetAllBindings,
  resetBinding,
  applyBinding,
} from "./shortcuts"

beforeEach(() => resetActionIndex())

describe("actionFor · 组合键反查 actionId", () => {
  it("默认键能反查到 actionId", () => {
    expect(actionFor("Ctrl+Z", {})).toBe("undo")
    expect(actionFor("Ctrl+C", {})).toBe("copy")
    expect(actionFor("Ctrl+K", {})).toBe("cmd-palette")
    expect(actionFor("P", {})).toBe("preview")
    expect(actionFor("0", {})).toBe("fit")
  })

  it("未知键返回 undefined，空串返回 undefined", () => {
    expect(actionFor("Ctrl+Alt+F19", {})).toBeUndefined()
    expect(actionFor("", {})).toBeUndefined()
    expect(actionFor("Shift", {})).toBeUndefined()
  })

  it("归一化：Ctrl+U 与 ctrl+u、Control+u 是同一个", () => {
    for (const raw of ["Ctrl+U", "ctrl+u", "Control+U", "CTRL+U"]) {
      expect(actionFor(raw, { undo: "Ctrl+U" })).toBe("undo")
    }
  })

  it("★ 改绑后新键生效、旧键失效", () => {
    const ov = applyBinding("undo", "Ctrl+U", {})
    expect(actionFor("Ctrl+U", ov)).toBe("undo")
    expect(actionFor("Ctrl+Z", ov)).toBeUndefined()
  })

  it("★ 历史别名必须保住（重构最容易丢的东西）", () => {
    expect(actionFor("Ctrl+Y", {})).toBe("redo")
    expect(actionFor("+", {})).toBe("zoom-in")
    expect(actionFor("=", {})).toBe("zoom-in")
    expect(actionFor("-", {})).toBe("zoom-out")
    expect(actionFor("_", {})).toBe("zoom-out")
    expect(actionFor("Delete", {})).toBe("delete")
    expect(actionFor("Backspace", {})).toBe("delete")
  })

  it("别名表里的每一项都真的能反查到它声明的 actionId", () => {
    for (const [id, aliases] of Object.entries(SHORTCUT_ALIASES)) {
      for (const a of aliases) {
        expect(actionFor(a, {}), id + " 的别名 " + a).toBe(id)
      }
    }
  })

  it("★ 改绑后别名不再生效（否则按旧键会做出改绑前才会发生的事）", () => {
    const ov = applyBinding("redo", "Ctrl+U", {})
    expect(actionFor("Ctrl+U", ov)).toBe("redo")
    expect(actionFor("Ctrl+Y", ov)).toBeUndefined()
    expect(allCombosFor("redo", ov)).toEqual(["Ctrl+U"])
  })

  it("allCombosFor：主键在前、别名在后、都已归一化", () => {
    expect(allCombosFor("redo", {})).toEqual(["Ctrl+Shift+Z", "Ctrl+Y"])
    expect(allCombosFor("zoom-in", {})).toEqual(["=", "+"])
    // 没有默认键也没有改绑的动作 → 空数组
    expect(allCombosFor("tidy", {})).toEqual([])
  })

  it("同一 combo 对应多个 actionId 时返回全部，actionFor 取声明顺序最前的", () => {
    const ov = { ...applyBinding("copy", "Ctrl+Alt+1", {}), ...applyBinding("paste", "Ctrl+Alt+1", {}) }
    const all = actionForAll("Ctrl+Alt+1", ov)
    expect(all).toHaveLength(2)
    expect(all.sort()).toEqual(["copy", "paste"])
    // copy 在 SHORTCUTS 里声明在 paste 之前
    expect(SHORTCUTS.findIndex((s) => s.actionId === "copy")).toBeLessThan(
      SHORTCUTS.findIndex((s) => s.actionId === "paste"),
    )
    expect(actionFor("Ctrl+Alt+1", ov)).toBe("copy")
  })

  it("反向索引有缓存，且 overrides 内容变化后会重建", () => {
    expect(actionFor("Ctrl+Z", {})).toBe("undo")
    // 改绑后同一个 combo 不再命中 —— 证明缓存按内容失效而不是永久保留
    expect(actionFor("Ctrl+Z", applyBinding("undo", "Ctrl+U", {}))).toBeUndefined()
    // 键顺序不同但内容相同 → 仍应命中缓存（签名是排序过的）
    const a = { undo: "Ctrl+U", redo: "Ctrl+Alt+2" }
    const b = { redo: "Ctrl+Alt+2", undo: "Ctrl+U" }
    expect(actionFor("Ctrl+U", a)).toBe("undo")
    expect(actionFor("Ctrl+U", b)).toBe("undo")
  })

  it("空 overrides / 非对象 overrides 都不炸", () => {
    // 显式标成 `Record<string,string> | undefined | null`：数组里混着这些脏值，
    // 不标的话 TS 会在数组字面量处就报错（TS2322），传不进去
    const weird = [{}, undefined, null, "x"] as unknown as Array<Record<string, string> | undefined | null>
    for (const ov of weird) {
      expect(() => actionFor("Ctrl+Z", ov as Record<string, string>)).not.toThrow()
      expect(actionFor("Ctrl+Z", ov as Record<string, string>)).toBe("undo")
    }
  })
})

describe("改绑 / 恢复默认的完整链路", () => {
  it("keysFor 改绑后读新键、恢复后回默认", () => {
    const ov = applyBinding("undo", "Ctrl+U", {})
    expect(keysFor("undo", ov)).toBe("Ctrl+U")
    expect(keysFor("undo", {})).toBe("Ctrl+Z")
    const back = resetBinding("undo", ov)
    expect(keysFor("undo", back)).toBe("Ctrl+Z")
  })

  it("非法 combo 不写入", () => {
    const ov = applyBinding("undo", "", {})
    expect(ov).toEqual({})
    expect(applyBinding("", "Ctrl+U", {})).toEqual({})
  })

  it("resetAllBindings 清空全部覆盖", () => {
    let ov: Record<string, string> = {}
    ov = applyBinding("undo", "Ctrl+U", ov)
    ov = applyBinding("copy", "Ctrl+Alt+3", ov)
    expect(Object.keys(ov)).toHaveLength(2)
    ov = resetAllBindings(ov)
    expect(ov).toEqual({})
    expect(actionFor("Ctrl+U", ov)).toBeUndefined()
    expect(actionFor("Ctrl+Z", ov)).toBe("undo")
  })

  it("★ 冲突要报出双方，不只是新改的那一个", () => {
    const ov = applyBinding("copy", "Ctrl+V", {}) // 撞上 paste 的默认键
    const c = findConflicts(ov)
    expect(c).toHaveLength(1)
    expect(c[0].combo).toBe("Ctrl+V")
    expect(c[0].actionIds.sort()).toEqual(["copy", "paste"])
  })

  it("把 copy 改成与 paste 相同后，actionFor 仍确定性地返回 copy", () => {
    const ov = applyBinding("copy", "Ctrl+V", {})
    // 行为可预测：同键时取声明顺序最前的，不是「随机一个」
    expect(actionFor("Ctrl+V", ov)).toBe(actionFor("Ctrl+V", ov))
    expect(actionFor("Ctrl+V", ov)).toBe("copy")
  })
})
