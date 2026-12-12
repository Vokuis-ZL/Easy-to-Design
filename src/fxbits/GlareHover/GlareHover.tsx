/**
 * GlareHover — 起点为 `vendor/react-bits/src/ts-default/Animations/GlareHover/GlareHover.tsx`
 * 与同目录 `GlareHover.css`（均已删除）。上游：React Bits（MIT + Commons Clause License,
 * Copyright (c) 2024 David Haz）。
 *  上游许可证带 Commons Clause（禁止把组件本身单独/打包/移植再分发）。本文件已是
 * 按本仓约束重写的壳内部件（默认值/样式/结构全部换掉），不对外作为组件再分发。
 *
 *  上游默认值的每一个都违反本仓约束，逐条替换（原文 → 现在）：
 *
 * | 上游 | 现值 | 原因 |
 * |---|---|---|
 * | `transitionDuration = 650` | `var(--fxb-glare-dur)` = 180ms | R5.4 上限 320ms，650 远超 |
 * | `easing` 写死 `ease` | `var(--ease)` | R5.1：`--ease` 专供颜色/透明度/阴影，不过冲 |
 * | `glareOpacity = 0.5` | `var(--fxb-glare-a)` = .09 / 深色 .13 | 见下「重新配色」 |
 * | `background = '#000'` | `transparent` | 上游画的是一张黑卡；我们要的是**擦过既有表面**的一层光 |
 * | `borderColor = '#333'` | `transparent` | 同上，且 R2.2 禁止新增第四级描边 |
 * | `borderRadius = '10px'` | `var(--fxb-glare-r)` = `--r-lg` 20px | R4.1 表面族 20–36px；10px 既不是控制族也不是表面族 |
 * | `glareColor = '#ffffff'` | `var(--fxb-glare-c)` | 上游白色在浅色 off-white 表面上等于不存在 |
 * | `width/height = '500px'` | `100%` | 上游给的是固定 500×500 的展示用大方块 |
 * | `.glare-hover:hover{cursor:pointer}` | 整条删除 | 这个效果贴在**行**上，行不是链接；给行挂 pointer 是错的 |
 * | 无 reduced-motion | `transition:none` + 保留静态微光 | R5.3 逐项降级 |
 *
 * **为什么只保留静态微光而不是完全归零**：这层光承载的是「指针在这张卡上」
 * 这条信息。R5.3 禁的是 blanket `0.01ms`（把信号一起抹掉），不是禁效果本身。
 * 降级后保留一个 40ms 的透明度变化 —— 极轻，但仍在说「hover 生效了」。
 *
 * R5.2：只动 `background-position`。这不是 `width/height/top/left`，
 * 所以不构成逐帧 layout —— `background-position` 只触发 paint，不触发 reflow。
 * （这是上游唯一的实现方式，也是唯一能做出「斜向扫光」的办法。）
 */

import type { CSSProperties, ReactNode } from "react"

export interface GlareHoverProps {
  children?: ReactNode
  className?: string
  /** 扫光角度（deg）。默认 -45。 */
  glareAngle?: number
  /** 扫光光斑的边长（%）。默认 250。 */
  glareSize?: number
  /** 只在第一次 hover 时播放，之后常亮。上游的 playOnce。 */
  playOnce?: boolean
  style?: CSSProperties
}

export default function GlareHover({
  children,
  className,
  glareAngle = -45,
  glareSize = 250,
  playOnce = false,
  style,
}: GlareHoverProps) {
  const vars = {
    "--gh-angle": `${glareAngle}deg`,
    "--gh-size": `${glareSize}%`,
    ...style,
  } as CSSProperties

  return (
    <div
      className={["etd-fxb-glare", playOnce ? "etd-fxb-glare-once" : "", className ?? ""]
        .filter(Boolean)
        .join(" ")}
      style={vars}
    >
      {children}
    </div>
  )
}
