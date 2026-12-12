/**
 * `RULER_T` 与 `labelUnderRuler()` 的守卫。
 *
 * 这两条是**新加的**（画框标题被标尺切掉那次修复），单独成文件是为了让
 * 「判据本身对不对」有独立断言 —— 组件里那行 `className` 挂了不会有人发现，
 * 但纯函数算错了会一路错到界面上。
 *
 *  这里**不**用 `readFileSync` 去扫 canvas.css：项目没装 `@types/node`，
 *   测试里 import `node:fs` 会让 `tsc` 报 TS2307（AGENTS.md「测试约定」）。
 *   真正强制「CSS 里不再写 --ruler-t」的是 `scripts/check-css-vars.mjs` 的
 *   JS_INJECTED 白名单：它要求所有 JS 注入的变量都**带 fallback**，
 *   所以注入断掉时守卫会红；而字面量被加回 CSS 就等于与 TS 的单一真相分家。
 */
import { describe, expect, it } from "vitest"
import { labelUnderRuler, RULER_T } from "./ruler"

describe("标尺厚度 RULER_T", () => {
  it("是 16（CSS 侧已改成由 Rulers.tsx 注入，这里是唯一出处）", () => {
    expect(RULER_T).toBe(16)
  })
})

describe("labelUnderRuler · 画框标题会不会掉进标尺遮挡带", () => {
  it("画框顶到画布最上沿时判为遮挡（这是实测截图里的那一种）", () => {
    // 世界 y=0、没平移、1× → 屏幕 y=0，正好在尺带里
    expect(labelUnderRuler(0, 0, 1)).toBe(true)
  })

  it("画框往下挪一点就露出来了", () => {
    // 屏幕 y 超过 16px 就不再被切
    expect(labelUnderRuler(RULER_T + 1, 0, 1)).toBe(false)
  })

  it("★ 缩放会改变判定（同一世界 y，0.25× 时还在带里，2× 时已露出）", () => {
    const worldY = 20
    expect(labelUnderRuler(worldY, 0, 0.25)).toBe(true) // 20 * 0.25 = 5px < 16
    expect(labelUnderRuler(worldY, 0, 2)).toBe(false) // 20 * 2 = 40px > 16
  })

  it("★ 平移会改变判定（把画布往下拖，标题就露出尺外了）", () => {
    expect(labelUnderRuler(0, 0, 1)).toBe(true)
    expect(labelUnderRuler(0, 40, 1)).toBe(false) // view.y=40 → 屏幕 y=40 > 16
  })

  it("边界值：恰好等于厚度时算露出（尺是 [0, RULER_T) 半开区间）", () => {
    expect(labelUnderRuler(RULER_T, 0, 1)).toBe(false)
    expect(labelUnderRuler(RULER_T - 0.001, 0, 1)).toBe(true)
  })
})