import { describe, expect, it } from "vitest"
import type { CanvasComp, Page } from "../types"
import { COMP_MIN_H, COMP_MIN_W, GRID, deviceSize, fitComps, pageHAfterSwitch, resizePages, snap4 } from "./device"

const comp = (over: Partial<CanvasComp> = {}): CanvasComp => ({
  id: over.id || "c1",
  kind: "box",
  x: 0,
  y: 0,
  w: 160,
  h: 80,
  text: "",
  icon: "",
  src: "",
  variant: "",
  anim: "",
  duration: 0,
  delay: 0,
  loop: false,
  radius: 0,
  link: "",
  back: false,
  gid: "",
  locked: false,
  note: "",
  on: false,
  htmlId: "",
  htmlCode: "",
  ...over,
})

const page = (id: string, over: Partial<Page> = {}): Page => ({
  id,
  name: id,
  bg: "#fff",
  bgSize: "cover",
  bgCls: "",
  w: 390,
  h: 844,
  x: 0,
  y: 0,
  comps: [],
  swipeLeft: "",
  swipeRight: "",
  swipeUp: "",
  swipeDown: "",
  ...over,
})

const PHONE = { w: 390, h: 844 }
const DESK = { w: 1440, h: 900 }

describe("deviceSize", () => {
  it("已知 id 返回 DEVICES 里的尺寸", () => {
    expect(deviceSize("p360")).toEqual({ w: 360, h: 740 })
    expect(deviceSize("desk")).toEqual({ w: 1440, h: 900 })
    expect(deviceSize("wide")).toEqual({ w: 2560, h: 1080 })
  })
  it("未知 / 空 id 返回 null", () => {
    expect(deviceSize("nope")).toBeNull()
    expect(deviceSize("")).toBeNull()
  })
})

describe("snap4", () => {
  it("对齐到 4dp 网格并吃掉 NaN", () => {
    expect(snap4(0)).toBe(0)
    expect(snap4(6)).toBe(8)
    expect(snap4(-6)).toBe(-4)
    expect(snap4(Number.NaN)).toBe(0)
  })
})

describe("fitComps", () => {
  it("keep 模式逐字节不变", () => {
    const cs = [comp({ id: "a", x: 7, y: 11, w: 33, h: 21 }), comp({ id: "b", x: 200, y: 600, w: 120, h: 40 })]
    const out = fitComps(cs, PHONE, DESK, "keep")
    expect(out).toBe(cs)
    expect(JSON.parse(JSON.stringify(out))).toEqual(JSON.parse(JSON.stringify(cs)))
  })

  it("scale 模式等比缩放且全部是 4dp 倍数", () => {
    const cs = [comp({ id: "a", x: 16, y: 40, w: 320, h: 200 }), comp({ id: "b", x: 0, y: 700, w: 390, h: 120 })]
    const out = fitComps(cs, PHONE, DESK, "scale")
    for (const c of out) {
      for (const v of [c.x, c.y, c.w, c.h]) expect(v % GRID).toBe(0)
    }
    // 等比：x 比例 = 1440/390，y 比例 = 900/844
    expect(out[0].w).toBe(snap4(320 * (DESK.w / PHONE.w)))
    expect(out[0].x).toBe(snap4(16 * (DESK.w / PHONE.w)))
    expect(out[0].h).toBe(snap4(200 * (DESK.h / PHONE.h)))
    expect(out[1].w).toBe(DESK.w)
    expect(out[1].h).toBe(snap4(120 * (DESK.h / PHONE.h)))
  })

  it("scale 之后 w/h 不为 0、不小于下限、且不超出新屏幕", () => {
    // 手机 → 桌面（放大）与 桌面 → 手机（缩小）两个方向
    const cs = [
      comp({ id: "a", x: 0, y: 0, w: 4, h: 4 }), // 小到会被下限接住
      comp({ id: "b", x: 380, y: 800, w: 390, h: 844 }),
      comp({ id: "c", x: 100, y: 100, w: 200, h: 120 }),
    ]
    for (const [from, to] of [
      [PHONE, DESK],
      [DESK, PHONE],
    ] as const) {
      for (const c of fitComps(cs, from, to, "scale")) {
        expect(c.w).toBeGreaterThan(0)
        expect(c.h).toBeGreaterThan(0)
        expect(c.w).toBeGreaterThanOrEqual(Math.min(COMP_MIN_W, to.w))
        expect(c.h).toBeGreaterThanOrEqual(Math.min(COMP_MIN_H, to.h))
        expect(c.x).toBeGreaterThanOrEqual(0)
        expect(c.y).toBeGreaterThanOrEqual(0)
        expect(c.x + c.w).toBeLessThanOrEqual(to.w)
        expect(c.y + c.h).toBeLessThanOrEqual(to.h)
        for (const v of [c.x, c.y, c.w, c.h]) expect(v % GRID).toBe(0)
      }
    }
  })

  it("缩到下限以下时保持原尺寸而不是缩成 0", () => {
    const cs = [comp({ id: "a", x: 8, y: 8, w: 8, h: 8 })]
    const out = fitComps(cs, DESK, { w: 360, h: 740 }, "scale")
    expect(out[0].w).toBe(COMP_MIN_W)
    expect(out[0].h).toBe(COMP_MIN_H)
  })

  it("clamp 把越界组件拉回屏内并按需缩小", () => {
    const cs = [comp({ id: "a", x: 1300, y: 800, w: 300, h: 200 }), comp({ id: "b", x: 40, y: 40, w: 100, h: 60 })]
    const out = fitComps(cs, DESK, PHONE, "clamp")
    expect(out[0].x).toBe(PHONE.w - 300)
    expect(out[0].y).toBe(PHONE.h - 200)
    expect(out[0].w).toBe(300)
    expect(out[0].h).toBe(200)
    // 屏内组件原样不动
    expect(out[1]).toBe(cs[1])
    // 组件比新屏还大时缩小到屏内
    const big = fitComps([comp({ id: "c", x: 0, y: 0, w: 1200, h: 900 })], DESK, PHONE, "clamp")
    expect(big[0].w).toBeLessThanOrEqual(PHONE.w)
    expect(big[0].h).toBeLessThanOrEqual(PHONE.h)
  })

  it("同尺寸换设备时组件不动", () => {
    const cs = [comp({ id: "a", x: 6, y: 10, w: 100, h: 50 })]
    expect(fitComps(cs, PHONE, { ...PHONE }, "scale")).toBe(cs)
  })

  it("不改入参", () => {
    const cs = [comp({ id: "a", x: 16, y: 16, w: 320, h: 200 })]
    const before = JSON.stringify(cs)
    fitComps(cs, PHONE, DESK, "scale")
    fitComps(cs, DESK, PHONE, "clamp")
    expect(JSON.stringify(cs)).toBe(before)
  })
})

describe("resizePages", () => {
  it("每页 w/h 都改成目标尺寸且页面数量不变", () => {
    const pages = [page("a", { comps: [comp({ id: "c1" })] }), page("b"), page("c")]
    const out = resizePages(pages, "desk", "scale")
    expect(out).toHaveLength(3)
    expect(out.map((p) => [p.w, p.h])).toEqual([
      [1440, 900],
      [1440, 900],
      [1440, 900],
    ])
    expect(out.map((p) => p.id)).toEqual(["a", "b", "c"])
  })

  it("屏幕横向错开、y 对齐到同一行，不会叠在一起", () => {
    const out = resizePages([page("a"), page("b"), page("c")], "desk", "scale")
    expect(out[0].x).toBe(0)
    expect(out[1].x).toBeGreaterThan(out[0].x + out[0].w)
    expect(out[2].x).toBeGreaterThan(out[1].x + out[1].w)
    expect(new Set(out.map((p) => p.y)).size).toBe(1)
  })

  it("手机 → 桌面 与 桌面 → 手机 两个方向都工作", () => {
    const mk = () => [
      page("a", { w: 390, h: 844, comps: [comp({ id: "c1", x: 20, y: 100, w: 300, h: 150 })] }),
      page("b", { w: 390, h: 844, comps: [comp({ id: "c2", x: 0, y: 700, w: 390, h: 120 })] }),
    ]
    const up = resizePages(mk(), "desk", "scale")
    expect(up.every((p) => p.w === 1440 && p.h === 900)).toBe(true)
    expect(up[0].comps[0].w).toBeGreaterThan(300)
    // 桌面尺寸的页面切回手机：组件必须等比缩下来
    const mkDesk = () =>
      [
        page("a", { w: 1440, h: 900, comps: [comp({ id: "c1", x: 100, y: 100, w: 600, h: 300 })] }),
        page("b", { w: 1440, h: 900, comps: [comp({ id: "c2", x: 0, y: 700, w: 1440, h: 200 })] }),
      ]
    const down = resizePages(mkDesk(), "p390", "scale")
    expect(down.every((p) => p.w === 390 && p.h === 844)).toBe(true)
    expect(down[0].comps[0].w).toBeLessThan(600)
    expect(down[0].comps[0].x + down[0].comps[0].w).toBeLessThanOrEqual(390)
    expect(down[1].comps[0].w).toBe(390)
  })

  it("keep 模式只改屏幕尺寸", () => {
    const cs = [comp({ id: "c1", x: 380, y: 800, w: 300, h: 200 })]
    const out = resizePages([page("a", { comps: cs })], "p360", "keep")
    expect(out[0].w).toBe(360)
    expect(out[0].h).toBe(740)
    expect(out[0].comps[0].x).toBe(380)
  })

  it("未知设备原样返回", () => {
    const pages = [page("a")]
    expect(resizePages(pages, "nope", "scale")).toBe(pages)
  })

  it("空页数组安全", () => {
    expect(resizePages([], "desk", "scale")).toEqual([])
  })

  it("纯函数：同样输入两次调用 deepEqual，且不改入参", () => {
    const pages = [
      page("a", { x: 0, y: 32, comps: [comp({ id: "c1", x: 12, y: 44, w: 300, h: 150 })] }),
      page("b", { x: 550, y: 32, comps: [comp({ id: "c2", x: 8, y: 8, w: 390, h: 844 })] }),
    ]
    const before = JSON.stringify(pages)
    const a = resizePages(pages, "desk", "scale")
    const b = resizePages(pages, "desk", "scale")
    expect(a).toEqual(b)
    expect(JSON.stringify(pages)).toBe(before)
    expect(a[0]).not.toBe(pages[0])
  })

  /**
   * 换设备时**不能吞掉用户拉过的页高**。
   *
   * 原来 `resizePages` 无条件写 `h: size.h`。用户用画布底边把手把页拉长
   * （见 AGENTS.md「页高可拉伸」）之后，一换设备就被压回设备标准高 ——
   * 精心排的长页当场消失，而且是在「换设备」这个看似无关的操作里丢的。
   *
   * 规则：只有**没被动过**的页高才跟着换；拉长过的一律保留。
   * 判据是「按这一页自己的宽度反查设备标准高」（`Page` 不带设备 id）。
   */
  describe("换设备时的页高（pageHAfterSwitch）", () => {
    const PHONE = { w: 412, h: 892 }
    // 对齐 data.ts 的 DEVICES：`desk` 是 1440×900（1280×800 的是 `lap`）
    const DESK = { w: 1440, h: 900 }
    const at = (h: number) => ({ ...PHONE, h }) as never

    it("没动过的页高 → 跟着换设备（换设备本就该换尺寸）", () => {
      expect(pageHAfterSwitch(at(892), DESK)).toBe(DESK.h)
      // 反向：桌面 → 手机
      expect(pageHAfterSwitch({ ...DESK, h: 800 } as never, PHONE)).toBe(892)
    })

    it("★ 拉长过的页高 → 保留，不被压回 892", () => {
      expect(pageHAfterSwitch(at(1530), DESK)).toBe(1530)
      expect(pageHAfterSwitch(at(2400), DESK)).toBe(2400)
    })

    it("压矮过的页高 → 也保留（用户主动缩的）", () => {
      expect(pageHAfterSwitch(at(600), DESK)).toBe(DESK.h) // 但不低于新设备高
    })

    it("保留时不低于新设备高（否则 fitComps 缩放后组件会溢出）", () => {
      // 600 保留不了（比 900 矮）→ 取 900，而不是 600
      expect(pageHAfterSwitch(at(600), DESK)).toBe(DESK.h)
      // 反向：手机 → 桌面，1530 比 900 高，保留 1530
      expect(pageHAfterSwitch(at(1530), DESK)).toBeGreaterThanOrEqual(DESK.h)
    })

    it("宽度查不到（自定义宽度，如网页模板）→ 一律保留", () => {
      const custom = { w: 1280, h: 3240 } as never
      expect(pageHAfterSwitch(custom, PHONE)).toBe(3240)
    })

    it("走 resizePages 全链路也一样保留", () => {
      const pages = [{ ...page("a"), h: 1530 }] as Page[]
      const out = resizePages(pages, "desk", "scale")
      expect(out[0].h, "resizePages 把用户拉长的页压回去了").toBe(1530)
      // 没动过的那页仍跟着换
      const plain = resizePages([page("b")], "desk", "scale")
      expect(plain[0].h).toBe(DESK.h)
    })
  })

})
