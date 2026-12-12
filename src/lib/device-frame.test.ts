import { describe, expect, it } from "vitest"
import { DEVICES } from "../data"
import { deviceFrame } from "./device-frame"

/**
 * 外框是纯几何，测的是**分类**而不是像素值：手机/平板必须有机身，
 * 显示器必须没有。像素值随时可调，分类错了就是「2560 宽的预览两边有黑条」。
 */
describe("deviceFrame", () => {
  it("手机和 平板 有实体外框，其余设备只有描边", () => {
    for (const d of DEVICES) {
      const f = deviceFrame(d.id)
      const solid = d.id === "p360" || d.id === "p390" || d.id === "p412" || d.id === "pad"
      expect({ id: d.id, solid: f.solid }).toEqual({ id: d.id, solid })
      if (solid) expect(f.bezel).toBeGreaterThan(0)
      else expect(f.bezel).toBe(0)
    }
  })

  it("外沿圆角与屏幕圆角同心", () => {
    for (const d of DEVICES) {
      const f = deviceFrame(d.id)
      expect(f.outer).toBe(f.screen + f.bezel)
    }
  })

  it("未知 device 落回只描边（旧文档可以是任意字符串）", () => {
    const f = deviceFrame("nope")
    expect(f).toEqual(deviceFrame("desk"))
    expect(f.solid).toBe(false)
  })
})
