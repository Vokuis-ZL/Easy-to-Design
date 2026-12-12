import { describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
// 仓库没装 @types/node，node 内置模块只在测试里用，惯例见 src/lib/agent.bridge.test.ts
// @ts-expect-error node:fs 没有类型声明
import { readFileSync } from "node:fs"
// @ts-expect-error node:path 没有类型声明
import { resolve } from "node:path"
import AiLiveOverlay from "./AiLiveOverlay"
import type { AiLive } from "../lib/ai/live"

declare const process: { cwd: () => string }

/** 全量词典：测试里所有键都能翻出来，才能断言真实文案而不是 key 本身 */
const dict: Record<string, string> = {
  "ai.live.stageStart": "准备生成",
  "ai.live.stageParse": "正在解析",
  "ai.live.stageFinishing": "即将完成",
  "ai.live.previewBadge": "临时预览",
  "ai.live.creating": "正在创建：{name}",
  "ai.live.counts": "已生成 {screens} 屏 · {comps} 个组件",
  "ai.live.progressLabel": "生成进度",
  "ai.live.cancel": "取消并回退",
  "ai.live.rawShow": "查看原始 JSON",
  "ai.live.rawHide": "收起原始 JSON",
}
const t = (k: string, vars?: Record<string, string | number>) => {
  const s = dict[k]
  if (s === undefined) return k
  return s.replace(/\{(\w+)\}/g, (_, n: string) => String(vars?.[n] ?? ""))
}

function live(p: Partial<AiLive> = {}): AiLive {
  return { active: true, label: "首页", progress: 0.5, screensDone: 2, compsDone: 7, pendingName: "详情页", ...p }
}

describe("AiLiveOverlay", () => {
  it("active=false 渲染 null", () => {
    const { container } = render(<AiLiveOverlay live={live({ active: false })} t={t} onCancel={() => {}} />)
    expect(container.firstChild).toBeNull()
  })

  it("active=false 时不挂载任何节点（连 style 都没有）", () => {
    const { container } = render(<AiLiveOverlay live={live({ active: false })} t={t} onCancel={() => {}} raw="{}" />)
    expect(container.querySelector("style")).toBeNull()
    expect(container.querySelector('[role="progressbar"]')).toBeNull()
  })

  it("active=true 渲染状态条 / 进度条 / 取消按钮", () => {
    render(<AiLiveOverlay live={live()} t={t} onCancel={() => {}} />)
    expect(screen.getByTestId("ai-live")).toBeTruthy()
    expect(screen.getByText("正在解析")).toBeTruthy()
    expect(screen.getByRole("progressbar")).toBeTruthy()
    expect(screen.getByRole("button", { name: "取消并回退" })).toBeTruthy()
  })

  it("has a temp-preview badge so canvas reads as provisional", () => {
    render(<AiLiveOverlay live={live()} t={t} onCancel={() => {}} />)
    expect(screen.getByText("临时预览")).toBeTruthy()
  })

  it("显示正在创建的那一屏名", () => {
    render(<AiLiveOverlay live={live()} t={t} onCancel={() => {}} />)
    expect(screen.getByTestId("ai-live-pending").textContent).toBe("正在创建：详情页")
  })

  it("pendingName 为空时回落到 label", () => {
    render(<AiLiveOverlay live={live({ pendingName: "" })} t={t} onCancel={() => {}} />)
    expect(screen.getByTestId("ai-live-pending").textContent).toBe("正在创建：首页")
  })

  it("pendingName 与 label 都空时不渲染 pending 行", () => {
    render(<AiLiveOverlay live={live({ pendingName: "", label: "" })} t={t} onCancel={() => {}} />)
    expect(screen.queryByTestId("ai-live-pending")).toBeNull()
  })

  it("进度条 aria-valuenow 与 live.progress 一致", () => {
    render(<AiLiveOverlay live={live({ progress: 0.67 })} t={t} onCancel={() => {}} />)
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("67")
  })

  it("进度条填充宽度与 live.progress 一致", () => {
    render(<AiLiveOverlay live={live({ progress: 0.75 })} t={t} onCancel={() => {}} />)
    const bar = screen.getByRole("progressbar")
    const fill = bar.firstElementChild as HTMLElement
    expect(fill.style.width).toBe("75%")
  })

  it("progressbar 具备 min/max/valuetext 无障碍属性", () => {
    render(<AiLiveOverlay live={live({ progress: 0.5 })} t={t} onCancel={() => {}} />)
    const bar = screen.getByRole("progressbar")
    expect(bar.getAttribute("aria-valuemin")).toBe("0")
    expect(bar.getAttribute("aria-valuemax")).toBe("100")
    expect(bar.getAttribute("aria-valuetext")).toBe("50%")
    expect(bar.getAttribute("aria-label")).toBe("生成进度")
  })

  it("stage semantics: 0 screens means not-started", () => {
    render(<AiLiveOverlay live={live({ screensDone: 0, progress: 0 })} t={t} onCancel={() => {}} />)
    expect(screen.getByText("准备生成")).toBeTruthy()
  })

  it("stage semantics: progress >= 0.9 means finishing", () => {
    render(<AiLiveOverlay live={live({ screensDone: 8, progress: 0.97 })} t={t} onCancel={() => {}} />)
    expect(screen.getByText("即将完成")).toBeTruthy()
  })

  it("screensDone / compsDone 的数字出现在界面上", () => {
    render(<AiLiveOverlay live={live({ screensDone: 3, compsDone: 42 })} t={t} onCancel={() => {}} />)
    expect(screen.getByTestId("ai-live-meta").textContent).toContain("已生成 3 屏 · 42 个组件")
  })

  it("进度永不到 100%（live.progress=1 也被夹住）", () => {
    render(<AiLiveOverlay live={live({ progress: 1 })} t={t} onCancel={() => {}} />)
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("97")
  })

  it("progress=0 不崩，且宽度为 0%", () => {
    const { container } = render(<AiLiveOverlay live={live({ progress: 0 })} t={t} onCancel={() => {}} />)
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("0")
    expect(container.textContent).not.toContain("NaN")
  })

  it("progress=0.97 不崩", () => {
    render(<AiLiveOverlay live={live({ progress: 0.97 })} t={t} onCancel={() => {}} />)
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("97")
  })

  it("点取消调用 onCancel 一次", () => {
    const onCancel = vi.fn()
    render(<AiLiveOverlay live={live()} t={t} onCancel={onCancel} />)
    fireEvent.click(screen.getByRole("button", { name: "取消并回退" }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it("取消按钮点击不会连带触发 raw 切换", () => {
    const onCancel = vi.fn()
    const onToggleRaw = vi.fn()
    render(<AiLiveOverlay live={live()} t={t} onCancel={onCancel} raw="{}" onToggleRaw={onToggleRaw} />)
    fireEvent.click(screen.getByRole("button", { name: "取消并回退" }))
    expect(onToggleRaw).not.toHaveBeenCalled()
  })

  it("传 raw 出现折叠区，rawOpen=false 时内容不展开", () => {
    render(<AiLiveOverlay live={live()} t={t} onCancel={() => {}} raw='{"a":1}' />)
    expect(screen.getByTestId("ai-live-raw-toggle")).toBeTruthy()
    expect(screen.queryByTestId("ai-live-raw")).toBeNull()
  })

  it("rawOpen=true 展开原始 JSON", () => {
    render(<AiLiveOverlay live={live()} t={t} onCancel={() => {}} raw='{"a":1}' rawOpen />)
    expect(screen.getByTestId("ai-live-raw").textContent).toBe('{"a":1}')
  })

  it("rawOpen 切换按钮文案并调 onToggleRaw", () => {
    const onToggleRaw = vi.fn()
    const { rerender } = render(<AiLiveOverlay live={live()} t={t} onCancel={() => {}} raw="{}" onToggleRaw={onToggleRaw} />)
    fireEvent.click(screen.getByTestId("ai-live-raw-toggle"))
    expect(onToggleRaw).toHaveBeenCalledTimes(1)
    rerender(<AiLiveOverlay live={live()} t={t} onCancel={() => {}} raw="{}" onToggleRaw={onToggleRaw} rawOpen />)
    expect(screen.getByTestId("ai-live-raw-toggle").textContent).toBe("收起原始 JSON")
    expect(screen.getByTestId("ai-live-raw-toggle").getAttribute("aria-expanded")).toBe("true")
  })

  it("不传 raw 折叠区完全不出现", () => {
    render(<AiLiveOverlay live={live()} t={t} onCancel={() => {}} />)
    expect(screen.queryByTestId("ai-live-raw-toggle")).toBeNull()
    expect(screen.queryByTestId("ai-live-raw")).toBeNull()
  })

  it("t 返回空串时不崩，且不显示 undefined", () => {
    const blank = () => ""
    const { container } = render(<AiLiveOverlay live={live()} t={blank} onCancel={() => {}} raw="" />)
    expect(container.textContent).not.toContain("undefined")
    expect(container.textContent).not.toContain("NaN")
    expect(screen.getByTestId("ai-live")).toBeTruthy()
  })

  it("t 未知键回落为键名而不是空字面量", () => {
    const bare = (k: string) => k
    render(<AiLiveOverlay live={live()} t={bare} onCancel={() => {}} />)
    expect(screen.getByText("ai.live.stageParse")).toBeTruthy()
  })

  it("状态条是 aria-live=polite 的 status，屏幕阅读器可播报", () => {
    render(<AiLiveOverlay live={live()} t={t} onCancel={() => {}} />)
    const root = screen.getByTestId("ai-live")
    expect(root.getAttribute("role")).toBe("status")
    expect(root.getAttribute("aria-live")).toBe("polite")
  })

  it("取消按钮有可读的无障碍名（可访问名等于文案）", () => {
    render(<AiLiveOverlay live={live()} t={t} onCancel={() => {}} />)
    const b = screen.getByRole("button", { name: "取消并回退" })
    expect(b.getAttribute("aria-label")).toBe("取消并回退")
  })

  // 这两条从「读组件内联 <style>」改成「读 ui/floats.css」。
  //
  // 为什么改：内联 <style> **绕过 `check-css-ownership.mjs` 与 `check-css-vars.mjs`** ——
  // 类名跨文件冲突与 `var(--拼错)` 都会静默失效，而这两个守卫是本项目唯一能拦这两类问题的机制。
  // 组件内联样式在全项目是孤例（只有这一个文件），所以样式搬回 floats.css（浮层归它，与 modal / toast 同族）。
  // 顺带的好处：这两条测试现在**顺带守住了样式归属不变量**。
  //
  //  jsdom 读不到外部样式表（vitest 默认 css:false），所以这里读的是**文件文本**，
  // 不是 getComputedStyle —— 后者在 jsdom 里恒为空，等于没测。
  const readFloats = () => readFileSync(resolve(process.cwd(), "src", "ui", "floats.css"), "utf8")

  it("样式在 ui/floats.css 里（不在组件内联），有关键帧且带 prefers-reduced-motion 降级", () => {
    const { container } = render(<AiLiveOverlay live={live()} t={t} onCancel={() => {}} />)
    // 组件里不该再有内联样式块
    expect(container.querySelector("style")).toBeNull()
    const css = readFloats()
    expect(css).toContain(".etd-live{")
    expect(css).toContain("@keyframes")
    expect(css).toContain("etdLiveShimmer")
    expect(css).toContain("etdLivePulse")
    expect(css).toContain("prefers-reduced-motion")
  })

  it("reduced-motion 规则不是 blanket 通配（不出现裸 * 选择器）", () => {
    const css = readFloats()
    // 只看 .etd-live* 那一段，别的地方有通配也不归它管
    const seg = css.slice(css.indexOf(".etd-live{"), css.indexOf(".etd-live-thumb{"))
    expect(seg).toContain("@media (prefers-reduced-motion: reduce)")
    expect(seg).not.toMatch(/\*\s*\{/)
  })

  it("组件源码里不再有内联 style 块", () => {
    const src = readFileSync(resolve(process.cwd(), "src", "components", "AiLiveOverlay.tsx"), "utf8")
    expect(src).not.toContain("<style>")
    expect(src).not.toContain("const STYLE")
  })

  it("进度变化后宽度与文案同步更新", () => {
    const { rerender } = render(<AiLiveOverlay live={live({ progress: 0.5, screensDone: 1 })} t={t} onCancel={() => {}} />)
    rerender(<AiLiveOverlay live={live({ progress: 0.75, screensDone: 3, compsDone: 42 })} t={t} onCancel={() => {}} />)
    const bar = screen.getByRole("progressbar")
    expect(bar.getAttribute("aria-valuenow")).toBe("75")
    expect(screen.getByTestId("ai-live-meta").textContent).toContain("已生成 3 屏 · 42 个组件")
  })
})