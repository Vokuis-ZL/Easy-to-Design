import { describe, expect, it, beforeEach, vi } from "vitest"
import { act, render } from "@testing-library/react"

declare const process: { cwd: () => string }

/**
 * 灵感库的**预览链路**守卫。
 *
 * ## 覆盖的三件事
 *
 * 1. 层带（读 `ui/library.css` 源码）。灵感库有两套并行的预览浮层：
 *    新内容层用 Radix `Dialog.Portal`（挂 `document.body`），素材库用 `motion.aside`
 *    挂在 `.etd-lib` 之外。两者的 z-index 都必须**高于 `.etd-lib` 的 80**。
 *    历史上新内容层是 60/61 —— 浮层整个画在不透明的库窗口**背后**，症状是「点卡片没反应」，
 *    而且 Radix 的 modal 顺手把 `document.body` 置成 `pointer-events:none`，连关都关不掉。
 *    **全程没有报错，只有一块死掉的界面。**
 *
 * 2. 卡片上的「复制名称」+「引用」两个按钮。
 *
 * ## 为什么注册表要 mock
 *
 * `lib/registry/raw.ts` 用 `eager: true` glob 全部内容模块；为断言「浮层能打开」而真渲染
 * 几百个 demo，成本（jsdom transform）与被测物（层带 + Esc + 两个按钮）都不成比例。
 * 与 `InspirationDetail.test.tsx` 同一理由、同一做法。
 */
const { REGISTRY } = vi.hoisted(() => ({ REGISTRY: [] as unknown[] }))
vi.mock("@/lib/registry/raw", () => ({ REGISTRY, countsBySection: () => ({}) }))

const { InspirationDetail } = await import("./InspirationDetail")
const { EntryCard } = await import("./EntryCard")
const { writeClipboard } = await import("../lib/platform")
const { __resetLibRefusalForTest, onLibRefusal, requestLibRefusal, takePendingLibRefusal } =
  await import("../lib/libref")
const { resetLibView } = await import("../lib/libview")
const { translate } = await import("../lib/g11n")

// @ts-expect-error node:fs 没有类型声明
import { readFileSync } from "node:fs"
// @ts-expect-error node:path 没有类型声明
import { resolve } from "node:path"

const NAME_ZH = "测试"

const ITEM = {
  id: "entrance/one",
  name: { zh: NAME_ZH, en: "Test" },
  description: { zh: "描述", en: "Desc" },
  category: "entrance",
  section: "motion",
  tags: [],
  engines: ["css"],
  deps: [],
  sourceKey: "content/motion/entrance-core.tsx",
  demo: () => <div data-testid="demo">demo</div>,
} as never
REGISTRY.push(ITEM)

const $ = <T extends Element>(sel: string) => document.querySelector<T>(sel)
/** 文案从词典推导，不写死字面量（AGENTS.md：别把会变的东西写进断言）。 */
const LABEL = {
  copyName: translate("zh", "library.copyName"),
  ref: translate("zh", "library.ref"),
}
const byLabel = (root: ParentNode, label: string) =>
  root.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)

beforeEach(() => {
  __resetLibRefusalForTest()
  resetLibView()
})

// ───────────────────────── 层带 ─────────────────────────

/**
 * 直接读 CSS 源码，不看计算样式。
 *
 * `vitest.config.ts` 设了 `css: false`，jsdom 里**没有任何样式表**，`getComputedStyle`
 * 对 z-index 一律返回 `auto` —— 那样的断言恒绿。所以这里解析 `ui/library.css`。
 * 变异测试：把 98/99 改回 60/61 → 本文件红。
 */
describe("灵感库 · 预览浮层的层带", () => {
  const css = readFileSync(resolve(process.cwd(), "src/ui/library.css"), "utf8")

  const zOf = (selector: string): number => {
    // 带 `{` 一起找：`.etd-lib{` 不会误伤 `.etd-lib-win{`
    const i = css.indexOf(selector + "{")
    expect(i, `${selector} 在 ui/library.css 里没有规则`).toBeGreaterThan(-1)
    const m = /z-index:(\d+)/.exec(css.slice(i, css.indexOf("}", i)))
    expect(m, `${selector} 没有声明 z-index`).toBeTruthy()
    return Number(m![1])
  }

  it("两条预览浮层都必须高于库窗口，否则点卡片等于点空气", () => {
    const lib = zOf(".etd-lib")
    expect(lib, "库窗口必须是本文件的层带基准").toBeGreaterThan(0)
    // 新内容层：Radix Portal 挂在 body 上，与 `.etd-lib` 比的是**根层叠上下文**里的 z-index。
    expect(zOf(".etd-ins-overlay"), "新内容层遮罩落在库窗口之下").toBeGreaterThan(lib)
    expect(zOf(".etd-ins-dialog"), "新内容层对话框落在库窗口之下").toBeGreaterThan(lib)
    // 素材库抽屉与 `.etd-lib` 是兄弟节点，同样直接比 z-index。
    expect(zOf(".etd-libdetail-backdrop"), "素材库遮罩落在库窗口之下").toBeGreaterThan(lib)
    expect(zOf(".etd-libdetail"), "素材库抽屉落在库窗口之下").toBeGreaterThan(lib)
  })

  /**
   * 层带的上界也要守：灵感库是「从浮层里再浮一层」，压过真正的模态就是另一个 bug。
   * `.etd-modal`(120) / `.etd-cmdk`(130) 的数字写在这里，而不是去读 `ui/floats.css` ——
   * 那个文件归别的 agent，跨文件读常量就等于造了第二份真相。
   */
  it("不能压过通用模态（120）", () => {
    for (const sel of [".etd-ins-overlay", ".etd-ins-dialog", ".etd-libdetail-backdrop", ".etd-libdetail"]) {
      expect(zOf(sel), `${sel} 压过了通用模态`).toBeLessThan(120)
    }
  })

  /**
   * 挂载位置：**必须在 `.etd-lib` 之外**。
   *
   * `.etd-lib` 有 `backdrop-filter`，按规范它会给 `position:fixed` 的后代造出包含块 ——
   * 抽屉挂进去就不再相对视口，而是相对那个被 blur 的面板。这类错误 jsdom 完全看不见
   * （没有样式表、没有布局），只能断言 DOM 归属。
   */
  it("对话框挂在 document.body 上，不是库面板的后代", () => {
    render(<InspirationDetail item={ITEM} locale="zh" onClose={() => {}} />)
    const dlg = $("[role=dialog]")
    expect(dlg, "预览浮层没打开").toBeTruthy()
    expect(dlg!.closest(".etd-lib"), "对话框落进库面板里了").toBeFalsy()
    expect(dlg!.parentElement, "Radix Portal 没把内容搬到 body 上").toBe(document.body)
  })
})

// ───────────────────── 卡片上的两个按钮 ─────────────────────

describe("灵感库 · 卡片上的「复制名称」与「引用」", () => {
  it("复制名称交出去的是名字，而不是 id", () => {
    const onCopyName = vi.fn()
    const { container } = render(
      <EntryCard item={ITEM} locale="zh" onOpen={() => {}} onCopyName={onCopyName} />,
    )
    const btn = byLabel(container, LABEL.copyName)
    expect(btn, "卡片上没有复制名称按钮").toBeTruthy()
    act(() => {
      btn!.click()
    })
    expect(onCopyName).toHaveBeenCalledWith(NAME_ZH)
  })

  /**
   * 剪贴板必须走 `platform.writeClipboard`（AGENTS 不变量 6：webview 里没有安全上下文，
   * `navigator.clipboard` 会静默失败）。宿主那一侧的实现不在卡片里，所以这里守的是
   * **通道本身**：web 分支最终落到 `navigator.clipboard.writeText`，Tauri 分支走 Rust。
   */
  it("剪贴板走 platform 通道而不是裸 navigator", async () => {
    // jsdom 没有 `navigator.clipboard`，先补一个能被 spy 的
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true })
    await writeClipboard("x")
    expect(writeText).toHaveBeenCalledWith("x")
  })

  it("引用把条目名交给 AI 通道，且取一次就没了（不会重复插两条 @）", () => {
    const seen: (string | null)[] = []
    // AI 侧接线长什么样，这里就照着长：订阅回调里立刻取走
    const off = onLibRefusal(() => seen.push(takePendingLibRefusal()))
    const onRef = vi.fn(requestLibRefusal)
    const { container } = render(
      <EntryCard item={ITEM} locale="zh" onOpen={() => {}} onRef={onRef} />,
    )
    const btn = byLabel(container, LABEL.ref)
    expect(btn, "卡片上没有引用按钮").toBeTruthy()
    expect(takePendingLibRefusal(), "还没引用就有残留").toBeNull()

    act(() => {
      btn!.click()
    })
    expect(onRef, "引用按钮没有把名字交出去").toHaveBeenCalledWith(NAME_ZH)
    expect(seen, "AI 侧没收到条目名").toEqual([NAME_ZH])
    expect(takePendingLibRefusal(), "取走之后还有残留").toBeNull()
    off()
  })

  /**
   * 卡片上的这两个按钮**不能**顺手把预览打开：整张卡就是一个「打开预览」的命中区
   * （`EntryCard.test.tsx` 里那条「inset-0 只长到 28px」守的就是它）。两个小按钮压在它
   * 上面时必须能拦住这一次点击，否则用户点复制却弹出了预览。
   */
  it("两个按钮不会顺手触发打开预览", () => {
    const onOpen = vi.fn()
    const onCopyName = vi.fn()
    const onRef = vi.fn()
    const { container } = render(
      <EntryCard
        item={ITEM}
        locale="zh"
        onOpen={onOpen}
        onCopyName={onCopyName}
        onRef={onRef}
      />,
    )
    for (const label of [LABEL.copyName, LABEL.ref]) {
      act(() => {
        byLabel(container, label)!.click()
      })
    }
    expect(onOpen, "点小按钮却打开了预览").not.toHaveBeenCalled()
    expect(onCopyName).toHaveBeenCalledTimes(1)
    expect(onRef).toHaveBeenCalledTimes(1)
  })

  it("宿主没接线时不画这两个按钮（不留点了没反应的死键）", () => {
    const { container } = render(<EntryCard item={ITEM} locale="zh" onOpen={() => {}} />)
    expect(byLabel(container, LABEL.ref)).toBeFalsy()
    expect(byLabel(container, LABEL.copyName)).toBeFalsy()
  })
})