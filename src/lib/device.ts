/**
 * 设备切换的纯逻辑：屏幕尺寸真相源 = data.ts 的 DEVICES，本文件不另写尺寸表。
 *
 * 关键约定（AGENTS.md）：
 * - 画布是 4dp 网格 → 所有产出坐标/尺寸走 snap4
 * - 组件有可读尺寸下限 → 缩到下限以下时宁可保持原尺寸，不缩成一条线
 * - 纯函数：不 import React、不 import store，可被 vitest 直接断言
 */
import type { CanvasComp, Page } from "../types"
import { DEVICES } from "../data"

/** 画布网格步长 */
export const GRID = 4
/** 组件宽度下限（可读性） */
export const COMP_MIN_W = 24
/** 组件高度下限（可读性） */
export const COMP_MIN_H = 16
/** 页间落位间距 */
export const PAGE_GAP = 160

/** 对齐到 4dp 网格 */
export function snap4(v: number): number {
  if (!Number.isFinite(v)) return 0
  return Math.round(v / GRID) * GRID
}

/** 设备 id → 尺寸；未知 id 返回 null（调用方据此原样返回，不写坏文档） */
export function deviceSize(id: string): { w: number; h: number } | null {
  const d = DEVICES.find((q) => q.id === id)
  return d ? { w: d.w, h: d.h } : null
}

export type FitMode = "keep" | "scale" | "clamp"

const eqSize = (a: { w: number; h: number }, b: { w: number; h: number }) => a.w === b.w && a.h === b.h

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, hi))

/** 把一个 w/h 收敛到「新屏幕内 + 不小于下限」，并按网格对齐 */
function sizeTo(v: number, scaled: number, min: number, screen: number): number {
  // 缩放后小于可读下限 → 保持原尺寸（「宁可不动也不要糊成一团」）
  if (scaled < min) return clamp(snap4(v), min, Math.max(min, screen))
  return clamp(snap4(scaled), min, Math.max(min, screen))
}

/** clamp 模式用：只在超出新屏幕时才缩小，否则保持原尺寸 */
function fitOnly(v: number, min: number, screen: number): number {
  return clamp(snap4(v), min, Math.max(min, screen))
}

/**
 * 让一组组件适配新屏幕尺寸。纯函数，不改入参。
 * - keep  组件逐字节不动，只改屏幕尺寸
 * - scale 等比缩放 x/y/w/h（默认，最符合「屏幕自适应」直觉）
 * - clamp 位置不动，只把越界组件拉回屏内并按需缩小
 */
export function fitComps(
  comps: CanvasComp[],
  from: { w: number; h: number },
  to: { w: number; h: number },
  mode: FitMode,
): CanvasComp[] {
  // 同尺寸换设备（只有一个组件被单独拽过的情况也走这条路）时不动组件
  if (mode === "keep" || eqSize(from, to)) return comps
  const sx = to.w / Math.max(1, from.w)
  const sy = to.h / Math.max(1, from.h)
  return comps.map((c) => {
    const w = mode === "clamp" ? fitOnly(c.w, COMP_MIN_W, to.w) : sizeTo(c.w, c.w * sx, COMP_MIN_W, to.w)
    const h = mode === "clamp" ? fitOnly(c.h, COMP_MIN_H, to.h) : sizeTo(c.h, c.h * sy, COMP_MIN_H, to.h)
    const rx = mode === "clamp" ? c.x : snap4(c.x * sx)
    const ry = mode === "clamp" ? c.y : snap4(c.y * sy)
    const x = clamp(snap4(rx), 0, Math.max(0, to.w - w))
    const y = clamp(snap4(ry), 0, Math.max(0, to.h - h))
    if (x === c.x && y === c.y && w === c.w && h === c.h) return c
    return { ...c, x, y, w, h }
  })
}

/**
 * 把所有页的 w/h 改成目标设备尺寸，并顺带把组件按 mode 适配、
 * 横向重排落位（不让所有屏叠在一起）。
 * 未知设备 id → 原样返回（同一引用，调用方可直接判等）。
 */
export function resizePages(pages: Page[], id: string, mode: FitMode): Page[] {
  const size = deviceSize(id)
  if (!size) return pages
  const baseY = snap4(pages.length ? pages[0].y : 0)
  let cursor = 0
  return pages.map((p, i) => {
    const x = i === 0 ? snap4(p.x) : cursor
    cursor = snap4(x + size.w + PAGE_GAP)
    return {
      ...p,
      w: size.w,
      h: pageHAfterSwitch(p, size),
      x,
      y: baseY,
      comps: fitComps(p.comps, { w: p.w, h: p.h }, size, mode),
    }
  })
}

/**
 * 换设备之后，这一页的**页高**该取什么值。
 *
 *  原来这里是**无条件** `h: size.h`。于是用户在画布底边拉长的页
 * （页高可拉伸，见 AGENTS.md「页高可拉伸」）一换设备就被压回 892 ——
 * 精心排的长页当场消失。这是「工具替用户做决定」的典型反面。
 *
 * 规则：**只有没被动过的页高才跟着换设备**。
 * 判据是「这一页自己的宽度对应的标准高」——
 * `Page` 不带「我是哪个设备」，只能按宽度反查设备表（`stdHByWidth`）。
 *
 * 三种情形：
 * | 页高 | 判定 | 结果 |
 * |---|---|---|
 * | = 标准高（没动过） | 干净 | 跟新设备（换设备本就该换尺寸） |
 * | > 标准高（拉长过） | 用户有意 | **保留**，且不低于新设备高 |
 * | ≠ 任何标准高（宽度查不到，如网页模板 1280 宽自定义高） | 保守 | **保留**，且不低于新设备高 |
 *
 * 那个 `Math.max(size.h, …)` 的下限是必须的：新设备更矮时不能把页压到内容之下，
 * 否则 `fitComps` 缩放后的组件会溢出，而 `.etd-screen` 是 `overflow:hidden`
 * （症状和「组件不见了」一模一样）。
 */
export function pageHAfterSwitch(p: Page, next: { w: number; h: number }): number {
  const std = stdHByWidth(p.w)
  const untouched = std > 0 && Math.round(p.h) === std
  return untouched ? next.h : Math.max(next.h, p.h)
}

/** 按宽度反查设备表里的标准高；查不到（自定义宽度）返回 0 */
function stdHByWidth(w: number): number {
  for (const d of DEVICES) {
    const s = deviceSize(d.id)
    if (s && Math.round(s.w) === Math.round(w)) return s.h
  }
  return 0
}
