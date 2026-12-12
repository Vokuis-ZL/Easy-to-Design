import { describe, expect, it } from "vitest"
import { BEZEL, EXPANDED_W } from "../material"
import { DRAG_SLOP, beyondSlop, frameRadii, insideScreen, screenRadius } from "./canvas-geom"

describe("边框环与屏幕同心同曲率", () => {
  it("外框圆角 = 屏幕圆角 + BEZEL（不是魔法数 R+10）", () => {
    for (const w of [360, 390, 412, 768, 840, 1440, 4096]) {
      const r = frameRadii(w)
      expect(r.screen).toBe(screenRadius(w))
      expect(r.outer).toBe(r.screen + BEZEL)
      expect(r.bezel).toBe(BEZEL)
    }
  })

  it("圆角不能写死 +10：BEZEL 一改公式自动跟着走", () => {
    // BEZEL=10 时 R+10 恰好等于 R+BEZEL（所以旧代码「看起来」没错），
    // 但公式必须绑在 BEZEL 上，否则改 BEZEL 就会在四角错位
    expect(BEZEL).toBe(10)
    expect(frameRadii(412).outer).toBe(50)
    expect(frameRadii(EXPANDED_W).outer).toBe(38)
  })

  it("宽屏（>= EXPANDED_W）用小圆角，手机用大圆角", () => {
    expect(screenRadius(EXPANDED_W - 1)).toBe(40)
    expect(screenRadius(EXPANDED_W)).toBe(28)
  })

  it("圆角不得超过短边一半（不能变成药丸）", () => {
    for (const [w, h] of [[360, 640], [412, 892], [768, 1024], [1440, 900]]) {
      const r = frameRadii(w)
      expect(r.screen).toBeLessThanOrEqual(Math.min(w, h) / 2)
      expect(r.outer).toBeLessThanOrEqual((Math.min(w, h) + BEZEL * 2) / 2)
    }
  })
})

describe("DRAG_SLOP：低于阈值按单击处理", () => {
  it("阈值是 6px", () => {
    expect(DRAG_SLOP).toBe(6)
  })

  it("位移不足阈值算点击，越过才算拖拽", () => {
    expect(beyondSlop(0, 0)).toBe(false)
    expect(beyondSlop(3, 0)).toBe(false)
    expect(beyondSlop(0, -5.9)).toBe(false)
    expect(beyondSlop(0, 6)).toBe(true)
    expect(beyondSlop(4, 5)).toBe(true)
    expect(beyondSlop(40, 260)).toBe(true)
  })
})

describe("insideScreen：落点判定拖组件还是拖画布", () => {
  it("空命中 = 屏幕外（stage 空白）", () => {
    expect(insideScreen(null)).toBe(false)
  })

  it("屏幕内（含组件自身）= true", () => {
    const scr = document.createElement("div")
    scr.className = "etd-screen"
    const comp = document.createElement("div")
    comp.className = "etd-comp"
    scr.appendChild(comp)
    document.body.appendChild(scr)
    expect(insideScreen(scr)).toBe(true)
    expect(insideScreen(comp)).toBe(true)
    expect(insideScreen(comp.firstElementChild)).toBe(false)
    scr.remove()
  })
})
