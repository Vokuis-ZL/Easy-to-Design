/**
 * 量一个目标元素的屏幕位置，并在窗口变化时重新量。
 *
 * 三件必须处理的事：
 * 1. **目标可能还没渲染**。巡游第 1 步在编辑器刚挂载的那一帧就要画，
 *    此时 `querySelector` 可能还拿不到 —— 于是逐帧重试（最多 24 帧 ≈ 400ms），
 *    而不是「找不到就永远不显示」。
 * 2. **量完再画**。测量放在 `requestAnimationFrame` 里，而不是 effect 体里同步 setState：
 *    后者会触发 React 的 set-state-in-effect 规则，也会让首帧用旧布局。
 * 3. 滚动 / 改窗口要跟着重算。滚轮缩放画布时目标会动。
 */
import { useEffect, useState } from "react"
import type { Box } from "./geometry"

export interface TargetBox {
  box: Box | null
  vw: number
  vh: number
}

const viewport = () => ({
  vw: typeof window === "undefined" ? 1280 : window.innerWidth || 1280,
  vh: typeof window === "undefined" ? 800 : window.innerHeight || 800,
})

const rectOf = (el: Element): Box => {
  const r = el.getBoundingClientRect()
  return { left: r.left, top: r.top, width: r.width, height: r.height }
}

/** 目标还没渲染时的重试帧数（≈400ms，足够等到编辑器首屏布局完成） */
const RETRIES = 24

export function useTargetBox(selector: string | null): TargetBox {
  const [state, setState] = useState<TargetBox>(() => ({ box: null, ...viewport() }))

  useEffect(() => {
    if (!selector) return
    let raf = 0
    let tries = 0

    const measure = () => {
      const el = document.querySelector(selector)
      setState({ box: el ? rectOf(el) : null, ...viewport() })
      return !!el
    }

    const tick = () => {
      if (!measure() && tries++ < RETRIES) raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)

    const onMove = () => {
      cancelAnimationFrame(raf)
      measure()
    }
    window.addEventListener("resize", onMove)
    window.addEventListener("scroll", onMove, true)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("resize", onMove)
      window.removeEventListener("scroll", onMove, true)
    }
  }, [selector])

  return state
}
