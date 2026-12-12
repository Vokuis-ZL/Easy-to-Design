/**
 * A 轮 · 网页模板守卫（专业/工业切片）。
 *
 * 这里守的是**网页模板特有的**陷阱，比手机模板多几条：
 * 1. 落地页高度必须落在 `WEB_LANDING_MIN_H`–`MAX_H`（2400–4200）。
 *    低于下限说明区块太少（页面撑不满，导出后底部一大片空白）；
 *    高于上限会超出契约。
 * 2. 宽度必须正好 1280（`WEB_W`）。
 * 3. 坐标落 4dp。
 * 4. kind 真实存在、TEXT_KINDS 有文案、组件不横向越界。
 * 5. **文案不得命中禁用品牌词**（`checkCompliance` 的黑名单）。
 *    这一条最容易被忽略 —— 写"某某品牌"会直接让合规校验红。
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
  const rest = types.slice(at)
  const m = rest.match(/\nexport |^\/\*\*/m)
  return rest.slice(0, m && m.index !== undefined ? m.index : rest.length)
})()
const KINDS = new Set([...block.matchAll(/["']([a-z0-9_]+)["']/g)].map((m) => m[1]))

// 注意：本文件在 `src/templates/web/` 下，引用 `src/lib/` 要多一级
const { TEXT_KINDS } = await import("../../lib/spec")
const { WEB_W, WEB_LANDING_MIN_H, WEB_LANDING_MAX_H, checkCompliance, FORBIDDEN_BRANDS } = await import("../../lib/web-tpl")
const { WEB_PRO_LANDINGS } = await import("./pro")

describe("A 轮 · 专业/工业网页模板", () => {
  it("有模板产出（否则下面全部恒绿）", () => {
    expect(WEB_PRO_LANDINGS.length).toBeGreaterThan(0)
  })

  it("PartKind 解析到 47 个", () => {
    expect(KINDS.size).toBe(47)
  })

  it("合规校验通过（禁用品牌词 / 商标符号 / 未填占位）", () => {
    //  `checkCompliance` 的签名是 `(sites, landings)` **两个参数**，
    // 只传一个会让 `s.screens` 在第二个参数为 undefined 时炸掉。
    const issues = checkCompliance([], WEB_PRO_LANDINGS as never)
    expect(
      issues.filter((i) => i.level === "error"),
      "合规校验失败（checkCompliance 会同时扫禁用品牌、®™©，以及未填的 ??? 占位）",
    ).toEqual([])
  })

  it("文案里没有未填的占位符（??? 会让用户拿到半成品模板）", () => {
    for (const t of WEB_PRO_LANDINGS) {
      expect(JSON.stringify(t).includes("???"), `${t.id} 里有 ??? 占位`).toBe(false)
    }
  })

  it("文案不命中禁用品牌黑名单（指名道姓再断言一次，报错信息更具体）", () => {
    for (const t of WEB_PRO_LANDINGS) {
      const blob = JSON.stringify(t)
      for (const b of FORBIDDEN_BRANDS) {
        expect(blob.includes(b), `${t.id} 的文案里出现了禁用品牌 "${b}"`).toBe(false)
      }
      expect(/[®™©]/.test(blob), `${t.id} 里有商标符号`).toBe(false)
    }
  })

  for (const t of WEB_PRO_LANDINGS) {
    describe(t.id, () => {
      it("宽度正好 1280", () => {
        expect(t.w, `宽度 ${t.w} 不是 WEB_W(${WEB_W})`).toBe(WEB_W)
      })

      it(`高度落在 ${WEB_LANDING_MIN_H}–${WEB_LANDING_MAX_H}`, () => {
        expect(t.h, `高度 ${t.h} 越界 —— 太矮撑不满页面，太高超出契约`).toBeGreaterThanOrEqual(WEB_LANDING_MIN_H)
        expect(t.h).toBeLessThanOrEqual(WEB_LANDING_MAX_H)
      })

      it("组件数量足够撑起一屏（不是三件套）", () => {
        expect(t.items.length, `只有 ${t.items.length} 个组件，太稀疏`).toBeGreaterThan(15)
      })

      it("每个 kind 都存在", () => {
        const bad = t.items.map((i) => i.kind).filter((k) => !KINDS.has(k))
        expect([...new Set(bad)], "不存在的 kind（渲染成空白）").toEqual([])
      })

      it("坐标与尺寸落在 4dp 网格上", () => {
        const off = t.items.filter((i) => [i.x, i.y, i.w, i.h].some((v) => v % 4 !== 0))
        expect(off.map((i) => `${i.kind}@${i.x},${i.y},${i.w}×${i.h}`), "不在 4dp 网格上").toEqual([])
      })

      it("不横向越界", () => {
        const over = t.items.filter((i) => i.x < 0 || i.x + i.w > WEB_W + 1)
        expect(over.map((i) => `${i.kind}@x${i.x}+${i.w}`), "横向越界").toEqual([])
      })

      it("吃文字的 kind 都有文案（cover/avatar 豁免 —— 它们是视觉占位）", () => {
        // `cover` 在 spec.ts 的 TEXT_KINDS 里，但那是因为画布上它可以带标题；
        // 在**网页长页**里它一律用作纯视觉占位（案例图 / 作品图），编文案反而怪。
        const SKIP = new Set(["cover", "avatar"])
        const bad = t.items.filter((i) => TEXT_KINDS.has(i.kind) && !SKIP.has(i.kind) && !i.text.trim())
        expect(
          bad.map((i) => i.kind),
          "文案为空，渲染时会回退成 kind 名（界面上出现'标题''卡片'这类占位）",
        ).toEqual([])
      })

      it("有可交互出口", () => {
        const n = t.items.filter((i) => ["primary", "ghost", "button", "input", "chip", "chipgroup", "navrail"].includes(i.kind)).length
        expect(n, "没有可交互元素，是死页面").toBeGreaterThan(2)
      })
    })
  }

  it("同组内骨架不雷同（公共前缀 kind@x,y 逐字节相同率 <70%）", () => {
    const fp = (items: { kind: string; x: number; y: number }[]) => items.map((i) => `${i.kind}@${i.x},${i.y}`)
    for (let a = 0; a < WEB_PRO_LANDINGS.length; a++) {
      for (let b = a + 1; b < WEB_PRO_LANDINGS.length; b++) {
        const A = fp(WEB_PRO_LANDINGS[a].items)
        const B = fp(WEB_PRO_LANDINGS[b].items)
        const common = Math.min(A.length, B.length)
        if (!common) continue
        let same = 0
        for (let i = 0; i < common; i++) if (A[i] === B[i]) same++
        const pct = (same / common) * 100
        expect(
          pct,
          `${WEB_PRO_LANDINGS[a].id} 与 ${WEB_PRO_LANDINGS[b].id} 公共前缀 ${pct.toFixed(0)}% 相同，≥70% 会被 checkDistinct 判 error。请换骨架。`,
        ).toBeLessThan(70)
      }
    }
  })

  it("id 唯一", () => {
    const ids = WEB_PRO_LANDINGS.map((t) => t.id)
    expect(ids.filter((id, i) => ids.indexOf(id) !== i), "重复 id").toEqual([])
  })
})