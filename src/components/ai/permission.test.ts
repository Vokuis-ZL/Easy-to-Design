/**
 * 权限模型的纯逻辑测试。
 *
 *  这条守卫的**核心断言是 last-match-wins 与默认 `ask`**。
 * 两者都是「改错了不会报错、只会静默放宽权限」的那种属性：
 * 默认改成 `allow` 时，全应用照样跑、界面照样显示三档，
 * 只有在真出事的那一天才���显出差别。所以它们必须被钉死。
 */
import { describe, expect, it } from "vitest"
import {
  PERMISSION_ACTIONS,
  resolvePermission,
  setPermission,
  WILDCARD,
  WRITE_KEY,
  type PermissionEntries,
} from "./permission"

describe("resolvePermission · 三档", () => {
  it("三档就是 allow / ask / deny，且顺序是从宽到紧", () => {
    expect(PERMISSION_ACTIONS).toEqual(["allow", "ask", "deny"])
  })

  it("显式条目命中时返回它", () => {
    expect(resolvePermission([[WRITE_KEY, "deny"]], WRITE_KEY)).toBe("deny")
    expect(resolvePermission([[WRITE_KEY, "allow"]], WRITE_KEY)).toBe("allow")
    expect(resolvePermission([[WRITE_KEY, "ask"]], WRITE_KEY)).toBe("ask")
  })

  it("★ 查不到任何条目 = ask（fail safe），不是 allow", () => {
    // 这是最贵的一条：默认 allow 会让「用户还没表态」等价于「用户同意了」。
    expect(resolvePermission([], WRITE_KEY)).toBe("ask")
    // 有条目但没这条能力，也一样回落 ask
    expect(resolvePermission([["websearch", "allow"]], WRITE_KEY)).toBe("ask")
  })
})

describe("resolvePermission · last-match-wins", () => {
  it("通配在前、具体在后 → 具体胜（opencode 的 { '*': allow, websearch: ask }）", () => {
    const entries: PermissionEntries = [
      [WILDCARD, "allow"],
      [WRITE_KEY, "ask"],
    ]
    expect(resolvePermission(entries, WRITE_KEY)).toBe("ask")
    // 没被覆盖的能力仍吃通配
    expect(resolvePermission(entries, "websearch")).toBe("allow")
  })

  it("★ 具体在前、通配在后 → 通配胜（顺序即策略，不是「更具体的永远赢」）", () => {
    // 这条最容易被实现成「精确匹配优先」而红。opencode 的注释写得很明确：
    // 「Permission rules are last-match-wins, so the order an author writes keys in is policy」。
    const entries: PermissionEntries = [
      [WRITE_KEY, "deny"],
      [WILDCARD, "allow"],
    ]
    expect(resolvePermission(entries, WRITE_KEY)).toBe("allow")
  })

  it("同一键写两遍，最后一遍赢", () => {
    const entries: PermissionEntries = [
      [WRITE_KEY, "allow"],
      [WRITE_KEY, "deny"],
    ]
    expect(resolvePermission(entries, WRITE_KEY)).toBe("deny")
  })
})

describe("setPermission", () => {
  it("新键追加到末尾", () => {
    expect(setPermission([[WILDCARD, "allow"]], WRITE_KEY, "ask")).toEqual([
      [WILDCARD, "allow"],
      [WRITE_KEY, "ask"],
    ])
  })

  it("★ 已存在的键就地替换，不追加第二条", () => {
    // 否则同一个键会散在数组里多处，last-match-wins 的可读性随编辑次数崩塌
    const out = setPermission(
      [
        [WRITE_KEY, "allow"],
        [WILDCARD, "ask"],
      ],
      WRITE_KEY,
      "deny",
    )
    expect(out.filter(([k]) => k === WRITE_KEY)).toHaveLength(1)
    expect(resolvePermission(out, WRITE_KEY)).toBe("deny")
  })

  it("★ 改一个键 = 把它挪到**末尾**，于是这次点击说了算", () => {
    // 这条是三档下拉能用起来的唯一理由。设想 `[["*","deny"],["write","allow"]]`：
    // 用户在界面上把 write 明确选成「允许」，若就地替换，结果仍是末尾的通配 deny
    // —— 用户刚点的按钮**静默什么都没做**，而界面还显示「允许」。
    // 「就地替换」在这里是最坏的一种错：它看起来是成功的。
    const before: PermissionEntries = [
      [WILDCARD, "deny"],
      [WRITE_KEY, "allow"],
    ]
    const after = setPermission(before, WRITE_KEY, "ask")
    expect(after[after.length - 1][0]).toBe(WRITE_KEY)
    expect(resolvePermission(after, WRITE_KEY)).toBe("ask")
    // 通配仍在，只是不再压得住这条具体键
    expect(resolvePermission(after, "websearch")).toBe("deny")
  })

  it("不改动传入的数组（纯函数）", () => {
    const src: PermissionEntries = [[WILDCARD, "ask"]]
    setPermission(src, WRITE_KEY, "deny")
    expect(src).toEqual([[WILDCARD, "ask"]])
  })
})