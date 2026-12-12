import { useEffect, useMemo, useRef, useState } from "react"
import type { RefObject } from "react"
import { rulerMarker, rulerStep, rulerTicks, rulerWorldOf, RULER_T } from "../lib/ruler"
import type { View } from "../store/persist"

/**
 * 画布标尺（top + left 两条 16px 的尺）。
 *
 *  为什么「钉」在 stage 的上/左两条内边上，而不是跟着内容一起滚：
 *   标尺是**参照物**，参照物必须原地不动。跟着世界一起动的尺只能告诉你
 *   「内容动过了」，而你要的是「内容现在在哪」。所以尺带本身不参与平移，
 *   只有刻度层被 `view.x / view.y` 推走 —— 尺不动、刻度动，这正是
 *   `.etd-world` 那条 `translate + scale` 在标尺上的镜像。
 *
 *  为什么指针标记**不走 React state**：
 *   AGENTS.md 明令「3,802 条动效网格里的条目不做 JS 指针跟随 —— 否则滚动会卡」，
 *   画布更甚：指针每动一下就 `setState` 一次 = 整棵 Canvas 重渲染一次。
 *   所以这里 `pointermove` 只做一件事：把结果直接写进
 *   `ref.current.style.transform`（合成器线程上的纯位移，零重排零重渲染）。
 *   节流用 `requestAnimationFrame`（一帧最多写一次，而不是每个事件写一次），
 *   且 rAF 句柄在卸载时 `cancelAnimationFrame` —— 一个卸载后才落地的 rAF
 *   会去写一个已经脱离文档的 ref 的 style，那是本仓库踩过的定时器类别泄漏。
 *
 * 刻度本身只在**平移 / 缩放 / 改变视口尺寸**时重算（`useMemo` 的依赖就是这三样），
 * 指针移动完全不参与 —— 这是「尺不动」在实现上的保证。
 */
export default function Rulers({ view, stage }: { view: View; stage: RefObject<HTMLDivElement | null> }) {
  /**
   * stage 的像素尺寸。
   *
   * 只用来把「可视范围」换算成世界区间，好让 `rulerTicks` 只生成看得见的那几根。
   * 之所以要量：DOM 里没有「可视宽度」这个东西，只能从 stage 的 rect 拿。
   * 这里的 `setState` 只在 resize / 折叠 dock 时触发，与 pointermove 无关。
   */
  const [box, setBox] = useState({ w: 0, h: 0 })

  /**
   * 指针标记的两个元素。
   * 用 ref 而不是 state —— 理由见文件头。
   */
  const hMark = useRef<HTMLDivElement>(null)
  const vMark = useRef<HTMLDivElement>(null)

  /**
   * 监听器里读到的最新 view。
   *
   *  放进 ref 而不是放进依赖数组：监听器只注册一次（依赖 stage），
   *   每次 pan/zoom 都重新 add/remove 监听纯属浪费，而且会丢掉正在飞的那一帧。
   *   在 `useEffect` 里同步（而不是 render 里直接赋值 `ref.current = view`），
   *   是为了不踩 react-hooks 的「渲染期不许写 ref」。
   */
  const viewRef = useRef(view)
  useEffect(() => {
    viewRef.current = view
  }, [view])

  useEffect(() => {
    const el = stage.current
    if (!el) return
    const read = () => {
      const r = el.getBoundingClientRect()
      // jsdom / 折叠态下量到 0：保留上一次的尺寸，绝不拿 0 去算刻度（会退化成「没有刻度」而不是报错）
      setBox((prev) => (prev.w === r.width && prev.h === r.height ? prev : { w: r.width, h: r.height }))
    }
    read()
    // ResizeObserver 缺席（老浏览器 / jsdom）时退到 window.resize，尺寸照样对得上
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(read) : null
    if (el && ro) ro.observe(el)
    window.addEventListener("resize", read)
    return () => {
      ro?.disconnect()
      window.removeEventListener("resize", read)
    }
  }, [stage])

  /**
   * 刻度层。
   *
   * 两条轴共用**同一个** `rulerStep(view.z)`：缩放相同，可读区间相同，
   * 两边的刻度间隔理应一致 —— 分开算就会出现「横轴 80 一格、竖轴 100 一格」，
   * 那种尺读起来像坏了。
   *
   * 世界区间 = `rulerWorldOf(0 … 视口宽)`，与指针标记用的是同一个纯函数，
   * 所以刻度起点与指针位置**必然**对齐（对齐 = 同一份代数，不是两处手工凑）。
   */
  const step = rulerStep(view.z)
  const ticks = useMemo(
    () => ({
      x: rulerTicks(rulerWorldOf(0, view.x, view.z), rulerWorldOf(box.w, view.x, view.z), view.z, step),
      y: rulerTicks(rulerWorldOf(0, view.y, view.z), rulerWorldOf(box.h, view.y, view.z), view.z, step),
    }),
    [view.x, view.y, view.z, box.w, box.h, step],
  )

  useEffect(() => {
    const el = stage.current
    if (!el) return
    let raf: number | null = null
    /** rAF 还没落地就被卸载了：这一次写入必须放弃（ref 已经脱离文档） */
    let alive = true
    const paint = (e: PointerEvent) => {
      const v = viewRef.current
      const r = el.getBoundingClientRect()
      // 与 `Canvas.tsx` 的 `toWorld()` 同一条代数（`lib/ruler.ts` 里是同一个纯函数）：
      // 屏幕 px → 世界坐标。少减/多减一个 view.x，标记就会与画布命中判定分家。
      const wx = rulerWorldOf(e.clientX - r.left, v.x, v.z)
      const wy = rulerWorldOf(e.clientY - r.top, v.y, v.z)
      // 再正变换回屏幕 px：标记要落在指针**当下**的位置，而不是世界坐标上。
      const h = hMark.current
      const q = vMark.current
      if (h) {
        h.style.transform = "translateX(" + rulerMarker(wx, v.x, v.z) + "px)"
        h.style.opacity = "1"
      }
      if (q) {
        q.style.transform = "translateY(" + rulerMarker(wy, v.y, v.z) + "px)"
        q.style.opacity = "1"
      }
    }
    const onMove = (e: PointerEvent) => {
      // 一帧最多写一次：pointermove 的频率高于帧率，逐事件写 transform 是白写
      if (raf !== null) return
      raf = requestAnimationFrame(() => {
        raf = null
        if (alive) paint(e)
      })
    }
    /** 指针离开画布：标记收回（也是唯一的隐藏路径 —— 不写 state，所以没有额外的渲染） */
    const onLeave = () => {
      if (raf !== null) {
        cancelAnimationFrame(raf)
        raf = null
      }
      if (hMark.current) hMark.current.style.opacity = "0"
      if (vMark.current) vMark.current.style.opacity = "0"
    }
    el.addEventListener("pointermove", onMove)
    el.addEventListener("pointerleave", onLeave)
    return () => {
      alive = false
      //  必须清：卸载后才落地的 rAF 会去写一个已经脱离文档的 ref
      if (raf !== null) cancelAnimationFrame(raf)
      el.removeEventListener("pointermove", onMove)
      el.removeEventListener("pointerleave", onLeave)
    }
  }, [stage])

  return (
    /**
     * `aria-hidden`：标尺是**纯装饰读数**。同一批数字在状态栏（x/y/w/h）与
     * 检查器里有带语义、带动作的版本，把标尺暴露成可读内容只会让读屏用户
     * 多听一堆「没有东西可聚焦」的数字（而且它 `pointer-events:none`，点不到）。
     *  代价（写在这里是为了下一个查测试的人不用重推一遍）：
     *   - `getByRole` / `getByLabelText` / `getAllByRole` **查不到**它；
     *   - `getByText` **仍然查得到**它里面那些数字（`aria-hidden` 不影响文本查询）。
     *     所以标尺里的文本绝不能是界面上别处也会出现的字符串。
     *     本文件只渲染 `t.world`（世界坐标），而现有唯一含数字的文本断言
     *     `getByText("80%")` 走的是 `.etd-status` 作用域 —— 标尺的数字不会撞上它。
     */
    <div className="etd-ruler" style={{ "--ruler-t": RULER_T + "px" } as React.CSSProperties} aria-hidden="true">
      <div className="etd-ruler-h">
        {/* 刻度层：唯一的平移载体。用 transform 而不是给每根刻度写 left，
            于是 pan/zoom 只是合成器上的一次位移，不会触发上百次重排。 */}
        <div className="etd-ruler-ticks" style={{ transform: "translateX(" + view.x + "px)" }}>
          {ticks.x.map((t) => (
            <span key={t.world} className={"etd-ruler-tick" + (t.major ? " is-major" : "")} style={{ left: t.at }}>
              {/* 主刻度才带数字。world 恒为整数（step 必是 4 的倍数，见 lib/ruler.ts） */}
              {t.major && <span className="etd-ruler-label">{t.world}</span>}
            </span>
          ))}
        </div>
      </div>
      <div className="etd-ruler-v">
        <div className="etd-ruler-ticks" style={{ transform: "translateY(" + view.y + "px)" }}>
          {ticks.y.map((t) => (
            <span key={t.world} className={"etd-ruler-tick" + (t.major ? " is-major" : "")} style={{ top: t.at }}>
              {t.major && <span className="etd-ruler-label">{t.world}</span>}
            </span>
          ))}
        </div>
      </div>
      {/* 角块：见 canvas.css 里的说明 —— 它不需要自己的圆角，
          `.etd-stage` 的 overflow + --r-3xl 会替它把外角修出来。 */}
      <div className="etd-ruler-corner" />
      <div ref={hMark} className="etd-ruler-marker" />
      <div ref={vMark} className="etd-ruler-marker is-v" />
    </div>
  )
}
