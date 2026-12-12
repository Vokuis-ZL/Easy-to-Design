import { describe, expect, it } from "vitest"
import {
  DEF_M3,
  KEY,
  LEGACY_KEY,
  SNAPK,
  carryPage,
  pageShrinkFloor,
  PAGE_H_MAX,
  PAGE_H_MIN,
  resizePageH,
  clone,
  loadFrom,
  loadSnapsFrom,
  loadViewFrom,
  migrate,
  mkComp,
  mkPage,
  parseDoc,
  parseSnaps,
  pushSnap,
  safeSet,
  seed,
  trimPast,
  type StorageLike,
  type View,
} from "./persist"
import type { Doc, Page } from "../types"
import { PHONE_H, PHONE_W } from "../material"
import { page } from "../test/factory"

const mem = (init: Record<string, string> = {}): StorageLike => {
  const m = new Map(Object.entries(init))
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => {
      m.set(k, v)
    },
  }
}

describe("seed", () => {
  const s = seed()
  it("两页起步，激活首页", () => {
    expect(s.pages).toHaveLength(2)
    expect(s.activePage).toBe("page1")
    expect(s.pages[1].x).toBe(PHONE_W + 160)
  })
  it("默认皮肤与设备", () => {
    expect(s.theme).toBe("glass")
    expect(s.device).toBe("p412")
  })
  it("M3 主题为默认值", () => {
    expect(s.m3).toEqual(DEF_M3)
  })
  it("每次调用返回独立副本（不会共享引用）", () => {
    const a = seed()
    const b = seed()
    a.pages[0].name = "改过"
    expect(b.pages[0].name).toBe("首页")
    expect(a.m3).not.toBe(b.m3)
  })
})

describe("mkComp", () => {
  it("尺寸与文案取自组件预设", () => {
    const c = mkComp("card", 10, 20, "")
    expect(c.w).toBe(300)
    expect(c.h).toBe(180)
    expect(c.text).toBe("卡片标题")
  })
  it("圆形类组件默认全圆角", () => {
    for (const k of ["avatar", "fab", "iconbtn"] as const) {
      expect(mkComp(k, 0, 0, "").radius).toBe(999)
    }
  })
  it("其余组件默认 16 圆角", () => {
    expect(mkComp("button", 0, 0, "").radius).toBe(16)
  })
  it("坐标被取整且不为负", () => {
    const c = mkComp("button", -30.6, -0.4, "")
    expect(c.x).toBe(0)
    expect(c.y).toBe(0)
    expect(mkComp("button", 10.7, 20.2, "").x).toBe(11)
    expect(mkComp("button", 10.7, 20.2, "").y).toBe(20)
  })
  it("传入图片地址被写入 src", () => {
    expect(mkComp("cover", 0, 0, "https://a/b.png").src).toBe("https://a/b.png")
  })
  it("未知 kind 使用兜底尺寸", () => {
    const c = mkComp("unknown" as never, 0, 0, "")
    expect(c.w).toBe(160)
    expect(c.h).toBe(52)
    expect(c.text).toBe("unknown")
  })
  it("默认状态全开、未锁定、无动效", () => {
    const c = mkComp("switch", 0, 0, "")
    expect(c.on).toBe(true)
    expect(c.locked).toBe(false)
    expect(c.anim).toBe("none")
    expect(c.loop).toBe(false)
  })
})

describe("mkPage", () => {
  it("新页使用手机默认尺寸与默认背景", () => {
    const p = mkPage("x", "页面", 100)
    expect(p.w).toBe(PHONE_W)
    expect(p.h).toBe(PHONE_H)
    expect(p.bg).toBe("#FEF7FF")
    expect(p.x).toBe(100)
    expect(p.comps).toEqual([])
  })
})

describe("migrate", () => {
  it("非对象输入回退为 seed", () => {
    for (const bad of [null, undefined, 42, "str", true]) {
      expect(migrate(bad).pages.length).toBe(2)
    }
  })

  it("pages 不是数组时回退为 seed 页", () => {
    expect(migrate({ pages: "nope" }).pages.length).toBe(2)
  })

  it("pages 为空数组时回退为 seed 页", () => {
    expect(migrate({ pages: [] }).pages.length).toBe(2)
  })

  it("保留合法字段", () => {
    const d = migrate({
      pages: [{ id: "p9", name: "我的页", bg: "#000000", w: 500, h: 700, x: 5, y: 6, comps: [] }],
      activePage: "p9",
      theme: "wild",
      device: "pad",
      m3: { preset: "paper", dark: true },
    })
    expect(d.pages[0].id).toBe("p9")
    expect(d.pages[0].name).toBe("我的页")
    expect(d.activePage).toBe("p9")
    expect(d.theme).toBe("wild")
    expect(d.device).toBe("pad")
    expect(d.m3.preset).toBe("paper")
    expect(d.m3.dark).toBe(true)
  })

  it("补齐 M3 主题缺失字段", () => {
    const d = migrate({ pages: [{ id: "a" }], m3: { dark: true } })
    expect(d.m3.dark).toBe(true)
    expect(d.m3.shape).toBe(DEF_M3.shape)
    expect(d.m3.motion).toBe(DEF_M3.motion)
  })

  it("非法尺寸回退，合法的被保留", () => {
    const d = migrate({ pages: [{ id: "a", w: -5, h: 0 }, { id: "b", w: 300, h: 400 }] })
    expect(d.pages[0].w).toBe(PHONE_W)
    expect(d.pages[0].h).toBe(PHONE_H)
    expect(d.pages[1].w).toBe(300)
    expect(d.pages[1].h).toBe(400)
  })

  it("缺失 x 时按索引水平铺开，避免重叠", () => {
    const d = migrate({ pages: [{ id: "a" }, { id: "b" }, { id: "c" }] })
    expect(d.pages[0].x).toBe(0)
    expect(d.pages[1].x).toBe(PHONE_W + 160)
    expect(d.pages[2].x).toBe((PHONE_W + 160) * 2)
  })

  it("组件补齐后续版本新增字段", () => {
    const d = migrate({ pages: [{ id: "a", comps: [{ id: "c1", kind: "button" }] }] })
    const c = d.pages[0].comps[0]
    expect(c.gid).toBe("")
    expect(c.locked).toBe(false)
    expect(c.note).toBe("")
    expect(c.on).toBe(true)
    expect(c.htmlId).toBe("")
    expect(c.htmlCode).toBe("")
  })

  it("已存在的组件字段不会被默认值覆盖", () => {
    const d = migrate({ pages: [{ id: "a", comps: [{ id: "c1", kind: "button", note: "保留", on: false }] }] })
    expect(d.pages[0].comps[0].note).toBe("保留")
    expect(d.pages[0].comps[0].on).toBe(false)
  })

  it("comps 非数组时视为空", () => {
    expect(migrate({ pages: [{ id: "a", comps: "x" }] }).pages[0].comps).toEqual([])
  })

  it("非法主题回退为 glass", () => {
    expect(migrate({ pages: [{ id: "a" }], theme: 123 }).theme).toBe("glass")
  })

  it("清空选中态，防止指向已不存在的组件", () => {
    expect(migrate({ pages: [{ id: "a" }], selected: "ghost" }).selected).toBe("")
  })

  it("滑动手势字段缺失时补空串", () => {
    const p = migrate({ pages: [{ id: "a" }] }).pages[0]
    expect(p.swipeLeft).toBe("")
    expect(p.swipeRight).toBe("")
    expect(p.swipeUp).toBe("")
    expect(p.swipeDown).toBe("")
  })

  it("幂等：迁移两次结果一致", () => {
    const once = migrate({ pages: [{ id: "a", comps: [{ id: "c1", kind: "card" }] }], m3: { dark: true } })
    expect(migrate(once)).toEqual(once)
  })

  it("组件数值字段归一：字符串/null 不进 doc（x:'10', w:null, m3 缺失）", () => {
    const d = migrate({
      pages: [{ id: "a", comps: [{ id: "c1", kind: "button", x: "10", y: null, w: null, h: "abc" }] }],
    })
    const c = d.pages[0].comps[0]
    expect(typeof c.x).toBe("number")
    expect(Number.isFinite(c.x)).toBe(true)
    expect(Number.isFinite(c.y)).toBe(true)
    // w/h 非法时回落到组件预设的正数最小值，不保留 null/0/NaN
    expect(Number.isFinite(c.w)).toBe(true)
    expect(c.w).toBeGreaterThan(0)
    expect(Number.isFinite(c.h)).toBe(true)
    expect(c.h).toBeGreaterThan(0)
    // m3 缺失时整套补齐
    expect(d.m3).toEqual(DEF_M3)
    // 序列化不再产出 null（JSON.stringify(NaN) === "null" 的回归保护）
    expect(JSON.stringify(d.pages[0].comps[0])).not.toContain(":null")
  })

  it("组件字符串字段归一：text/link 等缺失或非字符串时给默认值", () => {
    const d = migrate({
      pages: [{ id: "a", comps: [{ id: "c1", kind: "button", text: 123, link: null }] }],
    })
    const c = d.pages[0].comps[0]
    expect(typeof c.text).toBe("string")
    expect(c.text.length).toBeGreaterThan(0)
    expect(c.link).toBe("")
    expect(typeof c.icon).toBe("string")
    expect(typeof c.variant).toBe("string")
  })

  it("负坐标是合法值（nudge 可以移出边界），不被强行归零", () => {
    const d = migrate({ pages: [{ id: "a", comps: [{ id: "c1", kind: "button", x: -8, y: -4 }] }] })
    expect(d.pages[0].comps[0].x).toBe(-8)
    expect(d.pages[0].comps[0].y).toBe(-4)
  })
})

describe("parseDoc", () => {
  it("null / 空串返回 null", () => {
    expect(parseDoc(null)).toBeNull()
    expect(parseDoc("")).toBeNull()
  })
  it("坏 JSON 返回 null", () => {
    expect(parseDoc("{oops")).toBeNull()
  })
  it("没有 pages 返回 null", () => {
    expect(parseDoc(JSON.stringify({ a: 1 }))).toBeNull()
    expect(parseDoc(JSON.stringify({ pages: [] }))).toBeNull()
  })
  it("合法文档返回可用 Doc", () => {
    const d = parseDoc(JSON.stringify({ pages: [{ id: "a", name: "A" }] }))
    expect(d).not.toBeNull()
    expect(d!.pages[0].name).toBe("A")
  })
})

describe("parseSnaps", () => {
  it("坏数据返回空数组", () => {
    expect(parseSnaps(null)).toEqual([])
    expect(parseSnaps("nope")).toEqual([])
    expect(parseSnaps('{"a":1}')).toEqual([])
  })
  it("数组原样返回", () => {
    expect(parseSnaps('[{"id":"s1"}]')).toHaveLength(1)
  })

  it("每个快照的 doc 都经过 migrate：旧数据恢复不再因缺 m3 崩溃", () => {
    const raw = JSON.stringify([
      { id: "s1", time: 1, label: "旧档", auto: false, doc: { pages: [{ id: "p1", name: "P" }] } },
    ])
    const out = parseSnaps(raw)
    expect(out).toHaveLength(1)
    expect(out[0].doc.m3).toEqual(DEF_M3)
    expect(out[0].doc.pages).toHaveLength(1)
    expect(out[0].label).toBe("旧档")
    expect(out[0].auto).toBe(false)
  })

  it("非对象条目被过滤，doc 缺失/非对象的条目补成可恢复文档", () => {
    const out = parseSnaps(JSON.stringify([{ id: "s1" }, null, 42, { id: "s2", doc: "broken" }]))
    expect(out).toHaveLength(2)
    for (const s of out) {
      expect(Array.isArray(s.doc.pages)).toBe(true)
      expect(s.doc.m3).toEqual(DEF_M3)
    }
  })
})

describe("loadFrom", () => {
  it("优先读取新键", () => {
    const d = loadFrom(mem({ [KEY]: JSON.stringify({ pages: [{ id: "new", name: "新" }] }) }))
    expect(d.pages[0].name).toBe("新")
  })
  it("新键缺失时迁移旧键", () => {
    const d = loadFrom(mem({ [LEGACY_KEY]: JSON.stringify({ pages: [{ id: "old", name: "旧" }] }) }))
    expect(d.pages[0].name).toBe("旧")
  })
  it("都没有时给出 seed", () => {
    expect(loadFrom(mem()).pages).toHaveLength(2)
  })
  it("新键损坏时回退旧键", () => {
    const d = loadFrom(
      mem({ [KEY]: "broken", [LEGACY_KEY]: JSON.stringify({ pages: [{ id: "old", name: "旧" }] }) }),
    )
    expect(d.pages[0].name).toBe("旧")
  })
})

describe("loadSnapsFrom", () => {
  it("读取快照数组", () => {
    expect(loadSnapsFrom(mem({ [SNAPK]: '[{"id":"s1"}]' }))).toHaveLength(1)
  })
  it("缺失时为空数组", () => {
    expect(loadSnapsFrom(mem())).toEqual([])
  })
})

describe("loadViewFrom", () => {
  const fb: View = { x: 60, y: 40, z: 0.8, tool: "select" }
  it("无数据时用默认", () => {
    expect(loadViewFrom(mem(), fb)).toEqual(fb)
  })
  it("部分字段损坏时逐字段回退", () => {
    const v = loadViewFrom(mem({ "easy-to-design-ui-v1": JSON.stringify({ z: 2 }) }), fb)
    expect(v.z).toBe(2)
    expect(v.x).toBe(60)
    expect(v.tool).toBe("select")
  })
  it("坏 JSON 用默认", () => {
    expect(loadViewFrom(mem({ "easy-to-design-ui-v1": "{{" }), fb)).toEqual(fb)
  })
})

describe("safeSet", () => {
  it("成功返回 true", () => {
    expect(safeSet(mem(), "k", "v")).toBe(true)
  })
  it("写入抛错（配额满/隐私模式）时返回 false 且不抛", () => {
    const bad: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceeded")
      },
    }
    expect(safeSet(bad, "k", "v")).toBe(false)
  })
})

describe("pushSnap", () => {
  const snap = (id: string, auto = false) => ({ id, time: 0, label: id, auto, doc: {} as Doc })

  it("未超上限时追加", () => {
    expect(pushSnap([snap("a")], snap("b"), 5)).toHaveLength(2)
  })
  it("超上限时优先淘汰自动快照", () => {
    const list = [snap("manual1"), snap("auto1", true), snap("manual2")]
    const out = pushSnap(list, snap("new"), 3)
    expect(out.map((s) => s.id)).toEqual(["manual1", "manual2", "new"])
  })
  it("没有自动快照时淘汰最旧的", () => {
    const out = pushSnap([snap("a"), snap("b")], snap("c"), 2)
    expect(out.map((s) => s.id)).toEqual(["b", "c"])
  })

  it("自动档持续产生时，手动档（auto=false）始终保留", () => {
    let list = [snap("manual")]
    for (let i = 0; i < 5; i++) list = pushSnap(list, snap("auto" + i, true), 3)
    expect(list.map((s) => s.id)).toContain("manual")
    expect(list.every((s) => s.id === "manual" || s.auto)).toBe(true)
  })
})

describe("trimPast", () => {
  it("超过上限时从头部截断", () => {
    const out = trimPast([1, 2, 3, 4, 5], 3)
    expect(out).toEqual([3, 4, 5])
  })
  it("未超上限时原样返回", () => {
    expect(trimPast([1, 2], 5)).toEqual([1, 2])
  })
})

describe("clone", () => {
  it("深拷贝，互不影响", () => {
    const a = { x: { y: [1, 2] } }
    const b = clone(a)
    b.x.y.push(3)
    expect(a.x.y).toEqual([1, 2])
  })
})

describe("resizePageH / 用户拉伸页高", () => {
  /** 一张空页，最小起点 */
  const bare = (): Page => mkPage("a", "A", 0)

  it("拉长：只改 h，组件一个字节都不动", () => {
    const p = bare()
    const b = mkComp("button", 16, 40, "")
    b.w = 120
    b.h = 48
    p.comps = [b]
    const out = resizePageH(p, 2000)
    expect(out.h).toBe(2000)
    // 组件是**页局部**坐标，页高变了它们的相对位置不变
    expect(out.comps[0]).toEqual(b)
    expect(out.comps).toBe(p.comps)
  })

  it("拉长：原页对象不被就地改（纯函数）", () => {
    const p = bare()
    p.h = 892
    resizePageH(p, 2000)
    expect(p.h, "resizePageH 就地改了入参").toBe(892)
  })

  it("缩短被内容挡住：夹到内容最低边 + 16，绝不让内容看不见", () => {
    const p = bare()
    const b = mkComp("button", 16, 1000, "")
    b.w = 120
    b.h = 48 // 底边 = 1048
    p.comps = [b]
    const out = resizePageH(p, 300)
    expect(out.h, "页高缩到内容之下 → 组件被 overflow:hidden 裁掉，用户以为丢了").toBe(1048 + 16)
  })

  it("缩短地板不超过上限，也不低于 PAGE_H_MIN", () => {
    const p = bare()
    // 空页可以缩到地板
    expect(resizePageH(p, 10).h).toBe(PAGE_H_MIN)
    // 内容贴着上限时，地板也不能超过上限（否则 floor > max 的矛盾区间）
    const b = mkComp("button", 0, 4000, "")
    b.w = 100
    b.h = 90 // 底边 4090
    p.comps = [b]
    const out = resizePageH(p, 100)
    expect(out.h).toBe(PAGE_H_MAX)
  })

  it("拉伸上限 PAGE_H_MAX（与 AI 协议同一个量级）", () => {
    expect(resizePageH(bare(), 99999).h).toBe(PAGE_H_MAX)
    expect(resizePageH(bare(), 2400).h).toBe(2400) // 网页长页的量级必须放得下
  })

  it("非法输入原样返回（不抛、不产生 NaN 高度）", () => {
    const p = bare()
    for (const bad of [NaN, Infinity, -Infinity, Number.NaN]) {
      const out = resizePageH(p, bad)
      expect(out.h, `h=${bad} 时高度变成了非数`).toBe(p.h)
      expect(Number.isFinite(out.h)).toBe(true)
    }
  })

  it("pageShrinkFloor 与实际夹取一致（画布手柄画的提示不能骗人）", () => {
    const p = bare()
    const b = mkComp("button", 0, 500, "")
    b.w = 10
    b.h = 20
    p.comps = [b]
    expect(resizePageH(p, 1).h).toBe(pageShrinkFloor(p))
  })

  it("★ 绝不能用 carryPage 做这件事（语义相反）", () => {
    // 这条把两者的区别钉死。`carryPage` 里 navbar 会被重新贴到**新页底**
    // （`y = h - ch`，见 persist.ts 的 `else if (c.kind === "navbar")` 分支），
    // 也就是「拉长页高」会连带把底部导航也顶上去 —— 与需求正好相反：
    // 用户要的是「下面多一块空间」，底部导航就该留在原处。
    const p = bare()
    const nav = mkComp("navbar", 0, 788, "")
    nav.w = 412
    nav.h = 104 // 底边 = 892，贴着一张 892 高的手机页
    p.comps = [nav]
    // resizePageH：navbar 原地不动
    expect(resizePageH(p, 2000).comps[0].y).toBe(788)
    // carryPage：navbar 被顶到新页底
    expect(carryPage(p, 412, 2000).comps[0].y).toBe(2000 - 104)
  })
})

describe("carryPage / 换屏尺寸迁移", () => {
  const navbar = mkComp("navbar", 0, 828, "")
  navbar.w = 412
  navbar.h = 104

  it("手机 → 桌面：导航栏变成侧边导轨贴左上", () => {
    const p: Page = mkPage("a", "A", 0)
    p.comps = [navbar]
    const out = carryPage(p, 1280, 800)
    const c = out.comps[0]
    expect(c.x).toBe(0)
    expect(c.y).toBe(0)
    expect(c.w).toBe(80)
    expect(c.h).toBe(800)
  })

  it("桌面 → 手机：导轨形态的导航栏落回底部并铺满宽度", () => {
    const rail = mkComp("navbar", 0, 0, "")
    rail.w = 80
    rail.h = 800
    const p: Page = { ...mkPage("a", "A", 0), w: 1280, h: 800, comps: [rail] }
    const out = carryPage(p, 412, 892)
    const c = out.comps[0]
    expect(c.x).toBe(0)
    expect(c.w).toBe(412)
    expect(c.y).toBe(892 - c.h)
  })

  it("顶栏始终铺满宽度并贴左", () => {
    const bar = mkComp("appbar", 30, 40, "")
    const p: Page = mkPage("a", "A", 0)
    p.comps = [bar]
    const out = carryPage(p, 1280, 800)
    expect(out.comps[0].x).toBe(0)
    expect(out.comps[0].w).toBe(1280)
  })

  it("悬浮按钮被重新贴到右下角", () => {
    const fab = mkComp("fab", 100, 100, "")
    const p: Page = mkPage("a", "A", 0)
    p.comps = [fab]
    const out = carryPage(p, 412, 892)
    const c = out.comps[0]
    expect(c.x).toBe(412 - 16 - c.w)
    expect(c.y).toBe(892 - 16 - c.h)
  })

  it("弹窗保持居中", () => {
    const dlg = mkComp("dialog", 0, 0, "")
    const p: Page = mkPage("a", "A", 0)
    p.comps = [dlg]
    const out = carryPage(p, 1280, 800)
    const c = out.comps[0]
    expect(c.x).toBe(Math.round((1280 - c.w) / 2))
    expect(c.y).toBe(Math.round((800 - c.h) / 2))
  })

  it("普通组件按比例缩放且不越界", () => {
    const b = mkComp("button", 300, 800, "")
    const p: Page = mkPage("a", "A", 0)
    p.comps = [b]
    const out = carryPage(p, 1280, 800)
    const c = out.comps[0]
    expect(c.x + c.w).toBeLessThanOrEqual(1280)
    expect(c.y + c.h).toBeLessThanOrEqual(800)
    expect(c.x).toBeGreaterThanOrEqual(0)
  })

  it("页宽高被更新为新的尺寸", () => {
    const out = carryPage(mkPage("a", "A", 0), 1280, 800)
    expect(out.w).toBe(1280)
    expect(out.h).toBe(800)
  })

  it("空页面迁移不报错", () => {
    expect(carryPage(page(), 1280, 800).comps).toEqual([])
  })
})
