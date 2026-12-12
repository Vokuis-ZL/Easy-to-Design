import { describe, expect, it } from "vitest"
import {
  ARCHETYPES,
  FORBIDDEN_BRANDS,
  WEB_DUP_THRESHOLD,
  WEB_H,
  WEB_LANDING_MAX_H,
  WEB_LANDING_MIN_H,
  WEB_SCREEN_DUP_THRESHOLD,
  WEB_TPL_LICENSE,
  WEB_TPL_LICENSE_NOTICE,
  WEB_W,
  checkAll,
  checkArchetypes,
  checkCompliance,
  checkDistinct,
  checkLanding,
  checkScreen,
  checkSite,
  skeletonSimilar,
} from "./web-tpl"
import type { WebLanding, WebSite } from "./web-tpl"

const item = (over: Partial<{ x: number; y: number; w: number; h: number; text: string }> = {}) => ({
  kind: "box" as const,
  x: 0,
  y: 0,
  w: 100,
  h: 60,
  text: "",
  ...over,
})

const screen = (over: Partial<{ name: string; w: number; h: number; items: ReturnType<typeof item>[] }> = {}) => ({
  name: "首页",
  w: WEB_W,
  h: WEB_H,
  bg: "#FFFFFF",
  items: [item()],
  ...over,
})

const site = (over: Partial<WebSite> = {}): WebSite => ({
  id: "web-cn-a-minimal-luxe",
  name: "极简白底高端",
  desc: "留白充足的桌面官网",
  styleNote: "大量留白、超大标题字重、细分割线",
  region: "cn",
  screens: [screen({ name: "首页" }), screen({ name: "定价" })],
  ...over,
})

const landing = (over: Partial<WebLanding> = {}): WebLanding => ({
  id: "web-cn-a-minimal-luxe-landing",
  name: "极简白底高端",
  desc: "留白充足的桌面官网",
  styleNote: "大量留白、超大标题字重、细分割线",
  region: "cn",
  w: WEB_W,
  h: WEB_LANDING_MIN_H,
  bg: "#FFFFFF",
  items: [item()],
  ...over,
})

/** 造 n 个几何各不相同的长页：坐标逐项错开，保证相似度低 */
const spreadLanding = (id: string, n: number, seed: number) =>
  landing({
    id,
    items: Array.from({ length: n }, (_, i) => item({ x: i * 8, y: (i + seed) * 24, w: 100 + i, h: 60 })),
  })

/**
 * 造几何互不相同的屏组。
 *
 * `site()` 的默认屏全是同一个 `item()`，两套默认站点之间会**逐项 100% 相同** ——
 * 那是测试自己踩了「单屏照抄」检查。要断言「不重复」时必须用这个。
 */
const seededScreens = (names: readonly string[], seed: number) =>
  names.map((name, i) =>
    screen({
      name,
      items: [
        item({ x: seed * 7 + i * 3, y: seed * 13 + i * 5 }),
        item({ x: 900 + seed * 3 + i, y: 400 + seed * 11 }),
      ],
    }),
  )

describe("web-tpl · 重复度守卫（交付 N 套不能只有 1 套）", () => {
  it("skeletonSimilar 只看几何，不看文案", () => {
    const a = [item({ x: 0, y: 0, text: "完全不同的甲" }), item({ x: 8, y: 24, text: "甲二" })]
    const b = [item({ x: 0, y: 0, text: "毫无关系的乙" }), item({ x: 8, y: 24, text: "乙二" })]
    expect(skeletonSimilar(a, b)).toBe(100)
    const c = [item({ x: 0, y: 0 }), item({ x: 400, y: 900 })]
    expect(skeletonSimilar(a, c)).toBe(50)
  })

  it("两套站点几何逐屏全同时判 error", () => {
    const geo = [screen({ name: "首页" }), screen({ name: "定价" })]
    const a = site({ id: "web-cn-a-x", screens: geo })
    const b = site({ id: "web-cn-a-y", screens: geo })
    // 整套 1 条 + 单屏 2 对 = 3 条；这里只断言「整套那条」在
    const r = checkDistinct([a, b], []).filter((x) => !x.message.includes("单屏"))
    expect(r).toHaveLength(1)
    expect(r[0].level).toBe("error")
    expect(r[0].message).toContain("web-cn-a-x")
    expect(r[0].message).toContain("不是两套")
  })

  it("屏数不同就不算重复（骨架根本不同轴，无从比）", () => {
    const a = site({ id: "web-cn-a-x", screens: seededScreens(["首页", "定价"], 1) })
    const b = site({ id: "web-cn-a-y", screens: seededScreens(["首页"], 2) })
    expect(checkDistinct([a, b], [])).toEqual([])
  })

  it("★ 逐屏件数不同不再免检 —— 多塞几个组件不能绕过检查", () => {
    const a = site({ id: "web-cn-a-x", screens: [screen({ name: "首页" }), screen({ name: "定价" })] })
    // 只在首屏尾部多塞 2 个完全不同的组件，屏内件数因此不同
    const b = site({
      id: "web-cn-a-y",
      screens: [
        screen({ name: "首页", items: [item(), item({ x: 500, y: 500 }), item({ x: 600, y: 600 })] }),
        screen({ name: "定价" }),
      ],
    })
    // 公共前缀仍 100% 相同 → 必须报出来，不能因为件数不同就放过
    // （整套 1 条 + 2 对单屏各 1 条 = 3；这里只要整套那条在）
    const r = checkDistinct([a, b], []).filter((x) => !x.message.includes("单屏"))
    expect(r).toHaveLength(1)
  })

  it("件数不同且几何真的重排过，不误报", () => {
    const a = site({
      id: "web-cn-a-x",
      screens: [
        screen({ name: "首页", items: [item({ x: 0, y: 0 }), item({ x: 40, y: 80 })] }),
        screen({ name: "定价", items: [item({ x: 8, y: 24 })] }),
      ],
    })
    const b = site({
      id: "web-cn-a-y",
      screens: [
        screen({ name: "首页", items: [item({ x: 40, y: 80 }), item({ x: 500, y: 500 }), item({ x: 640, y: 720 })] }),
        screen({ name: "定价", items: [item({ x: 12, y: 340 })] }),
      ],
    })
    // 跨套：首页 0/2、定价 0/1 → 整体 0%
    // 套内：a 的两屏 0/1、b 的两屏 0/1 → 也不报
    expect(checkDistinct([a, b], [])).toEqual([])
  })

  it("两套长页骨架雷同判 error", () => {
    const r = checkDistinct([], [
      landing({ id: "web-cn-a-x-landing" }),
      landing({ id: "web-cn-a-y-landing" }),
    ])
    expect(r).toHaveLength(1)
    expect(r[0].level).toBe("error")
    expect(r[0].message).toContain("换词")
  })

  it("真正不同的长页不误报", () => {
    expect(
      checkDistinct([], [spreadLanding("web-cn-a-x-landing", 20, 0), spreadLanding("web-cn-a-y-landing", 20, 7)]),
    ).toEqual([])
  })

  it("阈值是 70%，且相邻档位不误伤", () => {
    expect(WEB_DUP_THRESHOLD).toBe(70)
    // 20 个 item 里前 nSame 个几何相同，其余按 seed 错开
    const mk = (id: string, nSame: number, seed: number) =>
      landing({
        id,
        items: Array.from({ length: 20 }, (_, i) =>
          i < nSame ? item({ x: i, y: 0 }) : item({ x: 900 + i, y: 500 + i * 7 + seed * 331 }),
        ),
      })
    // 12/20 = 60%，低于阈值
    expect(checkDistinct([], [mk("web-cn-a-x-landing", 12, 0), mk("web-cn-a-y-landing", 12, 1)])).toEqual([])
    // 16/20 = 80%，高于阈值
    expect(checkDistinct([], [mk("web-cn-a-x-landing", 16, 0), mk("web-cn-a-y-landing", 16, 1)])).toHaveLength(1)
  })

  it("★ 单屏被整段照抄要单独报（整套平均分会把它盖掉）", () => {
    expect(WEB_SCREEN_DUP_THRESHOLD).toBe(90)
    // 两套站点的其它屏几何完全不同 → 整套相似度远低于 70，会被放过
    const shared = screen({ name: "关于我们", items: [item(), item({ x: 40, y: 80 }), item({ x: 80, y: 160 })] })
    const a = site({
      id: "web-cn-a-x",
      screens: [screen({ name: "首页", items: [item({ x: 10, y: 10 }), item({ x: 900, y: 400 })] }), shared],
    })
    const b = site({
      id: "web-cn-a-y",
      screens: [screen({ name: "总览", items: [item({ x: 700, y: 20 }), item({ x: 300, y: 950 })] }), { ...shared, name: "关于" }],
    })
    // 整套比：首页 vs 总览 0%、首页 vs 关于 0%、关于我们 vs 总览 0%、关于我们 vs 关于 100% → 平均 25%，不报
    const whole = checkDistinct([a, b], []).filter((x) => !x.message.includes("单屏"))
    expect(whole).toEqual([])
    // 单屏比：关于我们 vs 关于 100% → 必须报出来，并指名道姓
    const r = checkDistinct([a, b], [])
    expect(r).toHaveLength(1)
    expect(r[0].level).toBe("error")
    expect(r[0].screen).toBe("web-cn-a-x / 关于我们")
    expect(r[0].message).toContain("web-cn-a-y")
    expect(r[0].message).toContain("关于")
    expect(r[0].message).toContain("平均分会把它盖掉")
  })

  it("同一套模板内部的两屏雷同也要报", () => {
    const one = screen({ name: "首页", items: [item(), item({ x: 40, y: 80 })] })
    const a = site({ id: "web-cn-a-x", screens: [one, { ...one, name: "定价" }] })
    const r = checkDistinct([a], [])
    expect(r).toHaveLength(1)
    expect(r[0].message).toContain("定价")
  })

  it("单屏只是「长得像」不误报（80% < 90%）", () => {
    const base = [item(), item({ x: 40, y: 80 }), item({ x: 80, y: 160 }), item({ x: 120, y: 240 }), item({ x: 160, y: 320 })]
    const near = base.map((it, i) => (i === 4 ? item({ x: 999, y: 999 }) : it))
    const a = site({ id: "web-cn-a-x", screens: [screen({ name: "首页", items: base })] })
    const b = site({ id: "web-cn-a-y", screens: [screen({ name: "总览", items: near })] })
    expect(checkDistinct([a, b], []).filter((x) => x.message.includes("单屏"))).toEqual([])
  })

  it("全量交付的 30 套必须没有雷同对（真实数据守卫）", async () => {
    // glob 收集 6 个切片。
    //
    //  **必须排除 `.test.ts`** —— `src/templates/web/` 下还放着 `webIcons.test.ts`，
    // 它顶层有 `describe()`，被动态 import 进测试体里会抛
    // 「Calling the suite function inside test function」，整条断言根本跑不到，
    // 而且报错信息完全指不到真凶（历史教训：这个 bug 让人误以为是数据有问题）。
    //
    //  **必须排除 `index.ts`** —— 它导出的 `ALL_WEB_SITES` **以 `_SITES` 结尾**，
    // 会被下面的 `pick(m, "_SITES")` 当成切片再收一遍，30 直接变 60。
    // 这个坑很阴：名字看着像聚合就不像切片，但后缀匹配不看语义。
    const files = import.meta.glob("../templates/web/*.ts") as Record<string, () => Promise<Record<string, unknown>>>
    const sliceFiles = Object.keys(files)
      .filter((k) => !k.includes(".test.") && !k.endsWith("/index.ts"))
      .sort()
    for (const s of ["cn-a", "cn-b", "cn-c", "intl-a", "intl-b", "intl-c"]) {
      expect(sliceFiles.some((k) => k.endsWith("/" + s + ".ts"))).toBe(true)
    }
    //  这里原来写的是 `toHaveLength(6)`，把**切片数量**锁死了 ——
      // 于是新增任何一个切片（例如 A 轮加的 `pro.ts`）都会让它变红，
      // 而新增切片本身是好事。该断言的真实意图是「每个存在的切片都被加载进来」，
      // 上面的循环已经逐个校验过了，所以这里改成下限：
      // 少于 6 个才说明有切片被误删或 glob 失败。
      expect(sliceFiles.length, "切片少于 6 个，说明有切片被误删或 glob 失败").toBeGreaterThanOrEqual(6)
    const mods = await Promise.all(sliceFiles.map((k) => files[k]()))
    const pick = <T,>(m: Record<string, unknown>, suffix: string): T[] =>
      Object.entries(m)
        .filter(([k]) => k.endsWith(suffix))
        .flatMap(([, v]) => v as T[])
    const sites = mods.flatMap((m) => pick<WebSite>(m, "_SITES"))
    const landings = mods.flatMap((m) => pick<WebLanding>(m, "_LANDINGS"))
    //  原来写的是 `toHaveLength(30)`，把**模板总数**锁死了 ——
  // A 轮新增 6 套专业/工业长页后变成 36，于是变红。但新增模板是好事，
  // 该断言真正想守的是「每个切片都被加载进来」与「数量不被误删」。
  // 所以改成下限：少于 30 说明有切片掉了，那才是真问题。
  expect(sites.length, "站点模板少于 30 套，说明有切片被误删或 glob 失败").toBeGreaterThanOrEqual(30)
    // 同上： landings 也是下限断言（新增 `pro.ts` 的 6 套后变成 36）
    expect(landings.length, "落地页模板少于 30 套，说明有切片被误删或 glob 失败").toBeGreaterThanOrEqual(30)
    expect(checkDistinct(sites, landings)).toEqual([])
  })
})

describe("web-tpl · 几何校验", () => {
  it("合规内容零问题", () => {
    expect(checkScreen(screen())).toEqual([])
    expect(checkSite(site())).toEqual([])
    expect(checkLanding(landing())).toEqual([])
  })

  it("坐标/尺寸必须 4dp（warn）", () => {
    const r = checkScreen(screen({ items: [item({ x: 13 })] }))
    expect(r.some((x) => x.message.includes("不是 4dp"))).toBe(true)
    expect(r[0].level).toBe("warn")
  })

  it("非有限数字是 error；尺寸必须 >0；不小于可读下限", () => {
    const bad = [{ kind: "box" as const, x: Number.NaN, y: 0, w: 40, h: 40, text: "" }]
    expect(checkScreen(screen({ items: bad }))[0].level).toBe("error")
    expect(checkScreen(screen({ items: [item({ h: 0 })] })).some((x) => x.message.includes("大于 0"))).toBe(true)
    expect(checkScreen(screen({ items: [item({ w: 8, h: 8 })] })).some((x) => x.message.includes("可读下限"))).toBe(true)
  })

  it("越界是 warn（允许故意的出血），负坐标也报", () => {
    expect(checkScreen(screen({ items: [item({ x: WEB_W - 20, w: 100 })] })).some((x) => x.message.includes("右侧越界"))).toBe(true)
    expect(checkScreen(screen({ items: [item({ x: -8 })] })).some((x) => x.message.includes("坐标为负"))).toBe(true)
  })

  it("整套网站少于 2 屏是 error", () => {
    expect(checkSite(site({ screens: [screen()] })).some((x) => x.message.includes("至少 2 屏"))).toBe(true)
  })

  it("屏名重复与空屏名都是 error", () => {
    expect(checkSite(site({ screens: [screen({ name: "A" }), screen({ name: "A" })] })).some((x) => x.message.includes("屏名重复"))).toBe(true)
    expect(checkSite(site({ screens: [screen({ name: "" }), screen({ name: "B" })] })).some((x) => x.message.includes("空屏名"))).toBe(true)
  })

  it("checkAll 查跨切片 id 重复", () => {
    expect(checkAll([site({ id: "dup" })], [landing({ id: "dup" })]).some((x) => x.message.includes("id 重复"))).toBe(true)
    expect(checkAll([site()], [landing()])).toEqual([])
  })
})

describe("web-tpl · 合规（无法律风险 + 允许二次改编）", () => {
  it("许可声明明确允许二次改编与再分发", () => {
    expect(WEB_TPL_LICENSE).toBe("CC0-1.0")
    expect(WEB_TPL_LICENSE_NOTICE).toContain("二次创作")
    expect(WEB_TPL_LICENSE_NOTICE).toContain("再分发")
    expect(WEB_TPL_LICENSE_NOTICE).toContain("无需署名")
  })

  it("公司名出现在任何文案里都是 error（含元数据，不只组件 text）", () => {
    expect(checkCompliance([], [landing({ items: [item({ text: "华为商城" })] })]).some((x) => x.message.includes("公司名"))).toBe(true)
    expect(checkCompliance([], [landing({ name: "Apple 官网风格" })]).some((x) => x.message.includes("公司名"))).toBe(true)
    expect(checkCompliance([], [landing({ desc: "对标 Stripe 的风格" })]).some((x) => x.message.includes("公司名"))).toBe(true)
    expect(checkCompliance([], [landing({ styleNote: "参考 Vercel 的排版" })]).some((x) => x.message.includes("公司名"))).toBe(true)
    expect(checkCompliance([site({ screens: [screen({ items: [item({ text: "DJI" })] })] })], []).some((x) => x.message.includes("公司名"))).toBe(true)
  })

  it("公司名黑名单大小写不敏感，且覆盖国内外主要厂商", () => {
    const hit = (s: string) => checkCompliance([], [landing({ items: [item({ text: s })] })]).length > 0
    expect(hit("apple")).toBe(true)
    expect(hit("APPLE")).toBe(true)
    expect(hit("iPhone")).toBe(true)
    expect(hit("ChatGPT")).toBe(true)
    expect(hit("小红书")).toBe(true)
    expect(hit("网易")).toBe(true)
  })

  it("商标符号是 error", () => {
    expect(checkCompliance([], [landing({ items: [item({ text: "商标®" })] })]).some((x) => x.message.includes("商标符号"))).toBe(true)
    expect(checkCompliance([], [landing({ items: [item({ text: "™" })] })]).some((x) => x.message.includes("商标符号"))).toBe(true)
  })

  it("干净文案通过合规校验", () => {
    expect(checkCompliance([site()], [landing()])).toEqual([])
  })

  it("30 个风格原型：key 唯一、不含公司名、地区与色值齐全", () => {
    expect(ARCHETYPES).toHaveLength(30)
    const keys = ARCHETYPES.map((a) => a.key)
    expect(new Set(keys).size).toBe(30)
    for (const a of ARCHETYPES) {
      expect(a.region === "cn" || a.region === "intl").toBe(true)
      expect(a.accent).toMatch(/^#[0-9A-Fa-f]{6}$/)
      expect(a.bg).toMatch(/^#[0-9A-Fa-f]{6}$/)
      expect(a.note.length).toBeGreaterThan(4)
      for (const b of FORBIDDEN_BRANDS) {
        expect((a.name + a.note).toLowerCase()).not.toContain(b.toLowerCase())
      }
    }
  })

  it("国内外两类都有，且分布不至于失衡", () => {
    const cn = ARCHETYPES.filter((a) => a.region === "cn").length
    const intl = ARCHETYPES.filter((a) => a.region === "intl").length
    expect(cn + intl).toBe(30)
    expect(cn).toBeGreaterThanOrEqual(10)
    expect(intl).toBeGreaterThanOrEqual(10)
  })

  it("id 里的风格 key 必须在 ARCHETYPES 里", () => {
    expect(checkArchetypes([site()], [landing()])).toEqual([])
    expect(checkArchetypes([site({ id: "web-cn-a-not-a-style" })], []).some((x) => x.message.includes("不在 ARCHETYPES"))).toBe(true)
  })

  it("长滚动页高度区间被定义且合理", () => {
    expect(WEB_LANDING_MIN_H).toBeLessThan(WEB_LANDING_MAX_H)
    expect(landing().h).toBeGreaterThanOrEqual(WEB_LANDING_MIN_H)
  })
})