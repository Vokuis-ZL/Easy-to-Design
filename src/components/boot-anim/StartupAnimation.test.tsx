import { afterEach, describe, expect, it, vi } from "vitest"
import { act, render } from "@testing-library/react"
import StartupAnimation from "./StartupAnimation"
import { HELLO_TOTAL, STARTUP } from "../../lib/startup-anim"

afterEach(() => {
  vi.useRealTimers()
})

// jsdom 没有 SVGPathElement.getTotalLength；组件内部已按「缺失 → 0」处理，
// 所以这里不需要 polyfill（测试只断言结构与阶段切换）。
const mount = (appReady = false) =>
  render(
    <StartupAnimation appReady={appReady} onReveal={() => {}} onLogo={() => {}} onDone={() => {}} />,
  )

describe("StartupAnimation", () => {
  it("hello 阶段渲染手写字形（填充轮廓）+ 5 组笔迹（mask 用），且还没有浮动图标", () => {
    const { container } = mount()
    // 字形：填充轮廓（1:1，还原参考图的空心环与粗细变化）
    const shape = container.querySelector(".etd-hello-shape") as SVGPathElement
    expect(shape).toBeTruthy()
    expect((shape.getAttribute("d")?.length ?? 0)).toBeGreaterThan(1000)
    expect(shape.getAttribute("fill-rule")).toBe("evenodd")
    // 笔迹：5 个字母组（连笔字 → 每组 1–2 笔），进 mask
    const strokes = Array.from(container.querySelectorAll<SVGPathElement>(".etd-hello-stroke"))
    expect(strokes.length).toBeGreaterThanOrEqual(5)
    expect(new Set(strokes.map((s) => s.dataset.letter)).size).toBe(5)
    for (const s of strokes) {
      expect(s.getAttribute("d")?.length).toBeGreaterThan(20)
      expect(s.getAttribute("pathLength")).toBe("1")
      expect(Number(s.getAttribute("stroke-width"))).toBeGreaterThan(20)
    }
    // 字形被 mask 罩住（生长靠 mask 推进，不是整块显现）
    expect(container.querySelector("mask#etd-hello-mask")).toBeTruthy()
    expect(container.querySelector("g[mask='url(#etd-hello-mask)']")).toBeTruthy()
    expect(container.querySelector(".etd-startup-icon")).toBeNull()
    expect(container.querySelector(".etd-startup")?.getAttribute("data-stage")).toBe("hello")
  })

  it("恒定笔速：每笔时长 ∝ 笔迹长度，背靠背推进，退场是同一条时间轴的倒放", () => {
    const { container } = mount()
    const strokes = Array.from(container.querySelectorAll<HTMLElement>(".etd-hello-stroke"))
    const ms = (s: HTMLElement, key: string) => Number(s.style.getPropertyValue(key).replace("ms", ""))
    const delay = strokes.map((s) => ms(s, "--hl-delay"))
    const dur = strokes.map((s) => ms(s, "--hl-dur"))
    const xdelay = strokes.map((s) => ms(s, "--hl-xdelay"))
    const xdur = strokes.map((s) => ms(s, "--hl-xdur"))

    // 背靠背：上一笔的结束 = 下一笔的开始（除提笔停顿外不留空档）
    for (let i = 1; i < strokes.length; i++) {
      expect(delay[i]).toBeGreaterThanOrEqual(delay[i - 1] + dur[i - 1] - 0.01)
    }
    // 全部写完恰好落在 helloWrite 内（下限留 10% 余量给提笔停顿）
    const end = delay[delay.length - 1] + dur[dur.length - 1]
    expect(end).toBeLessThanOrEqual(STARTUP.helloWrite)
    expect(end).toBeGreaterThan(STARTUP.helloWrite * 0.9)
    // 时长 ∝ 长度：最长的那笔（h 主体）必须不是最短的那笔
    const longest = dur.indexOf(Math.max(...dur))
    const shortest = dur.indexOf(Math.min(...dur))
    expect(longest).not.toBe(shortest)
    // 退场：逆序（最后一笔先收）+ 总时长挤满 helloExit
    expect(xdelay[xdelay.length - 1]).toBe(0)
    for (let i = 1; i < strokes.length; i++) {
      expect(xdelay[i - 1]).toBeGreaterThan(xdelay[i])
    }
    // 退场时长等比缩放 k = helloExit/helloWrite，末笔段恰好把 helloExit 占满
    const xEnd = xdelay[0] + xdur[0]
    expect(xEnd).toBeCloseTo(STARTUP.helloExit, 5)
  })

  it("HELLO_TOTAL 之后切到 icon 阶段并出现图标", () => {
    vi.useFakeTimers()
    const { container } = mount()
    act(() => {
      vi.advanceTimersByTime(HELLO_TOTAL)
    })
    expect(container.querySelector(".etd-startup")?.getAttribute("data-stage")).toBe("icon")
    expect(container.querySelector(".etd-startup-icon")).toBeTruthy()
  })

  it("保持期结束后进入「收」相（沿原路径逆序收回）", () => {
    vi.useFakeTimers()
    const { container } = mount()
    const root = container.querySelector(".etd-startup")
    expect(root?.getAttribute("data-hello-phase")).toBe("write")
    act(() => {
      vi.advanceTimersByTime(STARTUP.helloWrite + STARTUP.helloHold)
    })
    expect(root?.getAttribute("data-hello-phase")).toBe("erase")
  })

  /**
   * 退场**不能**被 reduced-motion 降级成淡出。
   *
   * 踩过的坑：这台机器的 Windows 动画效果是关的（SPI_GETCLIENTAREAANIMATION=0），
   * 于是 Chromium 恒定命中 `prefers-reduced-motion: reduce` → 退场被换成淡出，
   * 而淡出取的是**逐笔的 `--hl-xdur`**（最短那笔只有 9ms）→ 肉眼看到的是
   * 「hello 直接消失」，根本没有「倒着走、吸回笔尖」。
   *
   * 这条规则由 **CSS 守卫** `scripts/check-css-reduced-motion.mjs` 承担
   * （CSS 原文在 vitest 里拿不到），已挂进 `pnpm verify`。
   * 组件这一侧只锁「退场相存在、且笔都还在 mask 里」：
   */
  it("退场相存在：笔迹仍挂在 mask 上（由 mask 负责收回）", () => {
    const { container } = mount()
    const mask = container.querySelector("mask#etd-hello-mask")
    expect(mask).toBeTruthy()
    expect(mask?.querySelectorAll(".etd-hello-stroke")).toHaveLength(9)
    // 退场是「把遮罩收回」而不是「把字淡出」：字形自身不参与淡出
    expect(container.querySelector(".etd-hello-shape")).toBeTruthy()
  })
})
