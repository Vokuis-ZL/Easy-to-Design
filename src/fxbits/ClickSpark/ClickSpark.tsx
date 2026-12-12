/**
 * ClickSpark — 起点为 `vendor/react-bits/src/ts-default/Animations/ClickSpark/ClickSpark.tsx`（已删除）。
 * 上游：React Bits（MIT + Commons Clause License，Copyright (c) 2024 David Haz / reactbits.dev）。
 *  上游许可证带 Commons Clause（禁止把组件本身单独/打包/移植再分发）。本文件是
 * 强改造后的**壳内部件**，不对外作为组件再分发；不要再从这里拆出可独立复制的组件。
 *
 * 改动清单（每一处都是为了满足本仓的硬约束，逐条对应 DESIGN_RULES.md）：
 *
 * 1. **时长 400ms → 220ms（`--m-flash`）。**
 *    上游默认 `duration = 400`，越过 R5.4 的 320ms 上限。这里不写死数字，
 *    由 CSS 自定义属性 `--fxb-spark-dur` 提供，默认值写在 `fxbits.css` 的
 *    `:root`，深浅两套自动一致。
 *
 * 2. **缓动 `t*(2-t)` → `--ease-out` 的 `cubic-bezier(.32,.72,0,1)`。**
 *    上游的 `easeFunc` 是手写多项式，等于绕过 R5.1 偷偷引入第四条曲线。
 *    canvas 拿不到 CSS 变量，所以曲线在 `../ease.ts` 里解一次（单一真相仍是
 *    `styles.css` 的 `--ease-out`）。`easing` prop 整个删掉：留一个只能选
 *    `linear|ease-in|ease-out|ease-in-out` 的枚举只会诱导人写出违规值。
 *
 * 3. **颜色从 CSS 变量读，不再写死 `#fff`。**
 *    上游默认 `sparkColor = '#fff'`。ETD 的强调按钮在浅色下是**近黑底白字**
 *    （`--accent` `#111114`），深色下反过来（`--accent` `#F0F0F2` + 深字）。
 *    写死白色在浅色外壳上等于看不见。改成读 `--fxb-spark`（`fxbits.css` 里
 *    两套外壳各给一次）。
 *
 * 4. **rAF 循环空转时自动停（上游是永久循环）。**
 *    上游 `useEffect` 里 `requestAnimationFrame(draw)` 一次就再也不停，
 *    没有火花时每帧都在 `clearRect`。挂一个常驻顶栏的按钮 = 每秒 60 次
 *    无谓的绘制提交。这是 R7 的直接违反，也是最容易在 3,802 条网格里放大成
 *    卡顿的写法。这里改成「有火花才起循环，画完最后一条自己停」。
 *
 * 5. **`prefers-reduced-motion` + `html[data-motion="reduced"]` 双通道短路。**
 *    上游完全没有减弱动效处理。这是 R5.3 的**逐项**降级：火花是纯装饰，
 *    关掉它不损失任何「状态变了」的信号 —— 按下按钮的 `transform: scale()`
 *    由 `.etd-btn:active` 独立提供，与本组件无关，也不在降级范围内。
 *
 * 6. **不引入 `will-change`。** 上游没有，本仓也不加（R7：不给已知不昂贵的
 *    动画开这个提示）。
 *
 * 7. **`ResizeObserver` + rAF + `useCallback` 的骨架照旧保留**，
 *    `sparkCount` / `sparkSize` / `sparkRadius` / `extraScale` 语义不变。
 */

import { useCallback, useEffect, useRef } from "react"
import { EASE_OUT } from "../ease"

export interface ClickSparkProps {
  /** 每条火花的长度（px）。上游默认 10。 */
  sparkSize?: number
  /** 火花飞出的最大距离（px）。上游默认 15。 */
  sparkRadius?: number
  /** 一次点击炸出几条。上游默认 8。 */
  sparkCount?: number
  /** 整体距离缩放。上游默认 1。 */
  extraScale?: number
  /**
   * 覆盖时长（ms）。默认读语义令牌 `--m-flash`（220ms，R5.4 的 flash 档）。
   * 刻意**不**在 CSS 里再声明一个 `--fxb-spark-dur` 转一手：`var(--m-flash)`
   * 在 canvas 侧解不开（`getComputedStyle` 拿到的是字面串），而多一个别名变量
   * 就多一处能和 `--m-flash` 对不上的地方 —— 对不上的症状是「火花比别处收得慢」，
   * 肉眼只会觉得「有点黏」，查不出是哪个变量。
   */
  duration?: number
  className?: string
}

interface Spark {
  x: number
  y: number
  angle: number
  startTime: number
}

/** 从 CSS 变量读一个数值；读不到就退回兜底值（jsdom 下没有外部样式表）。 */
function cssNumber(name: string, fallback: number): number {
  if (typeof window === "undefined" || typeof getComputedStyle !== "function") return fallback
  try {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
    if (!raw) return fallback
    const n = Number.parseFloat(raw)
    return Number.isFinite(n) ? n : fallback
  } catch {
    return fallback
  }
}

/**
 * 减弱动效命中判定。**系统偏好与 ETD 自己的开关都要看**：
 * `prefers-reduced-motion` 是操作系统的选择，`data-motion="reduced"` 是
 * 用户在设置面板里显式选的（`lib/prefs.ts` 的 `applyMotionPref` 把它写到
 * `<html>` 上）。只认前者会让「我在设置里关了动效但系统没开」的用户继续看动画。
 */
function reducedMotion(): boolean {
  if (typeof document !== "undefined" && document.documentElement?.getAttribute("data-motion") === "reduced") {
    return true
  }
  try {
    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches === true
    }
  } catch {
    /* matchMedia 不可用：宁可动也不要崩 */
  }
  return false
}

/** 时长兜底 = `--m-flash` 的值（220ms）。令牌读不到时的唯一副本。 */
const DURATION_FALLBACK = 220

const DEFAULTS = { sparkSize: 10, sparkRadius: 15, sparkCount: 8, extraScale: 1 }

export default function ClickSpark({
  sparkSize = DEFAULTS.sparkSize,
  sparkRadius = DEFAULTS.sparkRadius,
  sparkCount = DEFAULTS.sparkCount,
  extraScale = DEFAULTS.extraScale,
  duration,
  className,
}: ClickSparkProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const sparksRef = useRef<Spark[]>([])
  const frameRef = useRef(0)
  const startRef = useRef(0)
  /** 帧回调的自我引用容器（rAF 续帧必须走它，见 `draw` 末尾的注释）。 */
  const tickRef = useRef<((ts: number) => void) | null>(null)

  const dur = duration ?? cssNumber("--m-flash", DURATION_FALLBACK)

  // 画布尺寸跟着宿主走。上游用的是 debounce(100ms) 的 ResizeObserver，
  // 但按钮在顶栏里高度是写死的 32px，唯一会变的是宽度（窄屏收字），
  // 所以这里去掉了 debounce —— 少一个定时器，也少一次「刚 resize 完 100ms
  // 内点下去火花画在旧尺寸上」的窗口。
  useEffect(() => {
    const canvas = canvasRef.current
    const parent = canvas?.parentElement
    if (!canvas || !parent) return
    const fit = () => {
      const { width, height } = parent.getBoundingClientRect()
      const w = Math.round(width)
      const h = Math.round(height)
      if (w > 0 && h > 0 && (canvas.width !== w || canvas.height !== h)) {
        canvas.width = w
        canvas.height = h
      }
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(parent)
    return () => ro.disconnect()
  }, [])

  // 有火花才起循环；画完最后一条自己停（见文件头改动 4）。
  const draw = useCallback(
    (timestamp: number) => {
      frameRef.current = 0
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext("2d")
      if (!ctx) return
      if (!startRef.current) startRef.current = timestamp

      ctx.clearRect(0, 0, canvas.width, canvas.height)

      let color = "currentColor"
      try {
        color = getComputedStyle(canvas).getPropertyValue("--fxb-spark").trim() || color
      } catch {
        /* 读不到就用 currentColor */
      }

      const alive: Spark[] = []
      for (const s of sparksRef.current) {
        const elapsed = timestamp - s.startTime
        if (elapsed >= dur) continue
        const eased = EASE_OUT(elapsed / dur)
        const distance = eased * sparkRadius * extraScale
        const lineLength = sparkSize * (1 - eased)
        ctx.strokeStyle = color
        ctx.lineWidth = 2
        ctx.lineCap = "round"
        ctx.beginPath()
        ctx.moveTo(s.x + distance * Math.cos(s.angle), s.y + distance * Math.sin(s.angle))
        ctx.lineTo(
          s.x + (distance + lineLength) * Math.cos(s.angle),
          s.y + (distance + lineLength) * Math.sin(s.angle),
        )
        ctx.stroke()
        alive.push(s)
      }
      sparksRef.current = alive

      // 续帧走 ref 而不是直接调 `draw`：rAF 必须读到**最新的**闭包，
      // 而在 useCallback 体内直接引用自己既拿到旧值，也过不了 react-hooks 的
      // immutability 规则（它把这种自引用判成「读取未声明的变量」）。
      if (alive.length) frameRef.current = requestAnimationFrame((ts) => tickRef.current?.(ts))
    },
    [dur, extraScale, sparkRadius, sparkSize],
  )
  // 在 effect 里同步（不是渲染期）：渲染期写 ref 会被 react-hooks/refs 判为错误。
  useEffect(() => {
    tickRef.current = draw
  }, [draw])

  // 卸载时必须撤掉挂起的帧，否则会对已废弃的 canvas 继续绘制。
  useEffect(
    () => () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current)
      frameRef.current = 0
    },
    [],
  )

  const onClick = useCallback(
    (e: React.MouseEvent<HTMLSpanElement>) => {
      if (reducedMotion()) return
      const canvas = canvasRef.current
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const now = performance.now()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      const n = sparksRef.current
      for (let i = 0; i < sparkCount; i++) {
        n.push({ x, y, angle: (2 * Math.PI * i) / sparkCount, startTime: now })
      }
      if (!frameRef.current) frameRef.current = requestAnimationFrame((ts) => tickRef.current?.(ts))
    },
    [sparkCount],
  )

  //  结构与上游不同，这是**必须的**：上游把 children 包进一个
  // `width:100%;height:100%;position:relative` 的 div 里。挂到 `<button>` 上时
  // 那个 div 会变成按钮 flex 布局里的一个子项，把 32px 高的顶栏按钮顶变形。
  // 所以这里只渲染**一层绝对定位的覆盖层**，按钮内容完全不受影响；
  // 点击事件从覆盖层冒泡到按钮本体，按钮自己的 onClick 不受影响。
  return (
    <span className={className ? `etd-fxb-spark ${className}` : "etd-fxb-spark"} onClick={onClick}>
      <canvas ref={canvasRef} aria-hidden="true" />
    </span>
  )
}
