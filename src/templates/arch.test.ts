/**
 * A 轮模板的守卫 —— 这是"确保每一个模板都能正常使用"的机器保障。
 *
 * 六道检查，全部对着**真实会出错**的地方：
 * 1. kind 存在    —— 拼错就渲染成空白占位，肉眼要拖到画布上才发现
 * 2. 4dp 网格     —— 画布硬性不变量；差 1px 就是预览与落点对不上
 * 3. 尺寸为正     —— 零尺寸/负尺寸渲染成不可见幽灵元素
 * 4. 不越界       —— 超出页面的组件在导出后跑偏
 * 5. 文案非空     —— TEXT_KINDS 空文案会回退成 kind 名，界面上出现"标题"这种占位
 * 6. 骨架不雷同   —— checkDistinct 按 kind+x+y ≥70% 判 error，必须提前拦
 */
import { describe, expect, it } from "vitest"
// @ts-expect-error node:fs 没有类型声明
import { readFileSync } from "node:fs"
// @ts-expect-error node:path 没有类型声明
import { resolve } from "node:path"

declare const process: { cwd: () => string }

const types = readFileSync(resolve(process.cwd(), "src", "types.ts"), "utf8")
const block = (() => {
  const at = types.indexOf("export type PartKind")
  if (at < 0) return ""
  const rest = types.slice(at)
  const m = rest.match(/\nexport |^\/\*\*/m)
  return rest.slice(0, m && m.index !== undefined ? m.index : rest.length)
})()
const KINDS = new Set([...block.matchAll(/["']([a-z0-9_]+)["']/g)].map((m) => m[1]))

/**
 * 会吃文字的 kind —— 直接从 `spec.ts` 导入，**不在这里另列一份**。
 *
 * 早先这里硬编码了 23 个 kind，守卫立刻报出 8 个与 spec 不符
 * （dividertext / switch / check / radio / menu / listitem / segment / stepper）。
 * 那份硬编码是"以为"的，而 spec.ts 是真相 —— 这正是 AGENTS.md
 * 「组件元数据只在 spec.ts 声明一次」的教训在测试侧的同一个错。
 */
const { TEXT_KINDS } = await import("../lib/spec")

const { AUTH_TPLS } = await import("./arch-auth")
const { SHOP_TPLS } = await import("./arch-shop")
const { TOOL_TPLS } = await import("./arch-tool")
// g4 用于校验模板坐标真的吸附到了 4dp —— 下面那条测试直接断言"没有越界"
// 同时也顺带验了 g4 本身，两处职责合并成一个有意义的检查。
const { DEV, g4 } = await import("./arch")

const ALL = [
  ...AUTH_TPLS,
  ...SHOP_TPLS,
  ...TOOL_TPLS,
]

// 顶层 import（TPLS 要在这里取，不能放进同步的 it 里用 await import）
const { TPLS } = await import("../templates")

it("★ 新模板真的接进了 TPLS（不是只存在于数据文件里）", () => {
  // 这条守的是一次真实事故：A 轮的 33 套模板全部写好、守卫全绿，
  // 但忘了把 `...AUTH_TPLS` 之类展开进 `templates.ts` 的 TPLS 数组 ——
  // 编译通过、测试通过，只有打开灵感库才会发现"根本没有这些模板"。
  // 凡是新增模板集合，必须同时接线，这里逐个核对。
  const ids = new Set(TPLS.map((t) => t.id))
  const missing = ALL.filter((t) => !ids.has(t.id)).map((t) => t.id)
  expect(
    missing,
    `这些模板在数据文件里存在，但没被接进 TPLS，用户在灵感库里看不到：${missing.join(", ")}`,
  ).toEqual([])
  expect(TPLS.length, "TPLS 套数").toBeGreaterThanOrEqual(ALL.length)
})

describe("A 轮 · 模板守卫", () => {
  it("PartKind 解析到 47 个（解析失败会让下面全部恒绿）", () => {
    expect(KINDS.size).toBe(47)
  })

  it("spec.ts 的 TEXT_KINDS 解析到了（直接导入，不是另列一份）", () => {
    expect(TEXT_KINDS.size, "TEXT_KINDS 为空，后续检查会恒绿").toBeGreaterThan(10)
  })

  it("有模板产出（否则下面全部恒绿）", () => {
    expect(ALL.length, "模板数为 0，检查文件导出").toBeGreaterThan(0)
  })

  it("g4 吸附正确，且与 DEV 的页宽自洽（页宽/装订线吸附后仍能整除 4）", () => {
    for (const n of [0, 1, 2, 3, 5, 7, 13, 27, 411]) {
      expect(g4(n) % 4, `g4(${n}) = ${g4(n)} 不在 4dp 网格上`).toBe(0)
    }
    // 每个设备预设的页宽、内容区宽度都必须是 4dp —— 否则模板里
    // 按 `W - side*2` 算出的内容区会出现 1–3px 的错位
    for (const [k, d] of Object.entries(DEV)) {
      expect(g4(d.w) % 4, `${k} 页宽 ${d.w} 不是 4dp 网格`).toBe(0)
      expect(g4(d.w - 16 * 2) % 4, `${k} 内容区宽不是 4dp 网格`).toBe(0)
      expect(d.h % 4, `${k} 页高 ${d.h} 不是 4dp 网格`).toBe(0)
    }
  })

  for (const tpl of ALL) {
    describe(tpl.id, () => {
      it("每个 kind 都存在", () => {
        const bad = tpl.items.map((i) => i.kind).filter((k) => !KINDS.has(k))
        expect([...new Set(bad)], "不存在的 kind（渲染成空白占位）").toEqual([])
      })

      it("坐标与尺寸都落在 4dp 网格上", () => {
        const off = tpl.items.filter((i) => [i.x, i.y, i.w, i.h].some((v) => v % 4 !== 0))
        expect(
          off.map((i) => `${i.kind}@${i.x},${i.y},${i.w}×${i.h}`),
          "这些组件不在 4dp 网格上（画布硬性不变量 4）",
        ).toEqual([])
      })

      it("尺寸为正", () => {
        //  divider 是 1px 的细线，g4 吸附后会变成 0 —— 那是**正确的**
        // （画布用 ::before 画线，元素本身零高），所以按 kind 豁免。
        const SKIP = new Set(["divider"])
        const bad = tpl.items.filter((i) => !SKIP.has(i.kind) && (i.w <= 0 || i.h <= 0))
        expect(bad.map((i) => `${i.kind} ${i.w}×${i.h}`), "零/负尺寸渲染成幽灵元素").toEqual([])
      })

      it("不超出页面边界", () => {
        // 页面尺寸取模板里最宽的那个组件所在页 —— 认证类都是手机页
        const W = 412, H = 892
        const over = tpl.items.filter((i) => i.x < 0 || i.y < 0 || i.x + i.w > W + 1)
        expect(
          over.map((i) => `${i.kind}@x${i.x}+${i.w}`),
          "组件横向越界（导出后会跑出屏幕）",
        ).toEqual([])
        const tall = tpl.items.filter((i) => i.y + i.h > H + 1)
        expect(tall.map((i) => `${i.kind}@y${i.y}+${i.h}`), "组件纵向越界").toEqual([])
      })

      it("吃文字的 kind 都有文案", () => {
        const bad = tpl.items.filter((i) => TEXT_KINDS.has(i.kind) && !i.text.trim())
        expect(
          bad.map((i) => i.kind),
          "这些 kind 文案为空，渲染时会回退成 kind 名（界面上出现'标题''卡片'这类占位）",
        ).toEqual([])
      })

      it("有可交互出口（至少有按钮或跳转），不然是死页面", () => {
        const actionable = tpl.items.filter((i) =>
          ["primary", "button", "ghost", "iconbtn", "list", "listitem", "check", "switch"].includes(i.kind),
        )
        expect(actionable.length, "没有任何可交互元素").toBeGreaterThan(0)
      })
    })
  }

  it("同一组内没有雷同（checkDistinct 的前置检查）", () => {
    /** 指纹必须按 item 下标比 kind+x+y —— 见 web-tpl.ts 的说明 */
    const fp = (items: { kind: string; x: number; y: number }[]) => items.map((i) => `${i.kind}@${i.x},${i.y}`)
    for (let a = 0; a < ALL.length; a++) {
      for (let b = a + 1; b < ALL.length; b++) {
        const A = fp(ALL[a].items)
        const B = fp(ALL[b].items)
        const common = Math.min(A.length, B.length)
        if (common === 0) continue
        // 只比公共前缀（件数不同不豁免 —— 早期版本在这里直接 return，等于"多塞 3 个组件就能绕过"）
        let same = 0
        for (let i = 0; i < common; i++) if (A[i] === B[i]) same++
        const pct = (same / common) * 100
        expect(
          pct,
          `${ALL[a].id} 与 ${ALL[b].id} 的公共前缀有 ${pct.toFixed(0)}% 逐字节相同（≥70% 会被 checkDistinct 判 error）。` +
            `请换骨架，不要只换文案与配色。`,
        ).toBeLessThan(70)
      }
    }
  })

  it("id 全局唯一", () => {
    const ids = ALL.map((t) => t.id)
    const dup = ids.filter((id, i) => ids.indexOf(id) !== i)
    expect(dup, "重复的模板 id").toEqual([])
  })
})