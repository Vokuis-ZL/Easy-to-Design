import { describe, expect, it, vi } from "vitest"
import { render, fireEvent, waitFor } from "@testing-library/react"

import type { RegistryItem } from "@/lib/registry/raw"
import { translate } from "../lib/g11n"

/**
 * The enlarged preview is the one panel in the inspiration library where a regression is
 * silent: a missing `aria-expanded` or a dead size toggle still *looks* like a dialog.
 * These five assertions are the contract the reference implementation has and this one
 * must keep — accessible name, expand toggle, Esc, rails, copy.
 *
 *  The registry is **mocked**, not stubbed by hand at each use. `lib/registry/raw.ts`
 * globs all 60 content modules with `eager: true` (3.6 MB of third-party demos); importing
 * it for real costs ~35 s of jsdom transform and makes this suite hostage to whatever
 * state `content/**` happens to be in. None of it is what is under test here — the panel
 * reads exactly three fields off an item (`id`, `section`, `sourceKey`).
 * Scoped to this file for the same reason `EntryCard.test.tsx` is: rendering the real
 * library means mounting hundreds of demos per assertion.
 */
const { REGISTRY } = vi.hoisted(() => ({
  REGISTRY: [] as unknown[],
}))

vi.mock("@/lib/registry/raw", () => ({ REGISTRY }))

const { InspirationDetail } = await import("./InspirationDetail")

const ITEM = {
  id: "entrance/one",
  name: { zh: "测试", en: "Test" },
  description: { zh: "描述", en: "Desc" },
  category: "entrance",
  section: "motion",
  tags: ["a"],
  engines: ["css"],
  deps: [],
  sourceKey: "content/motion/entrance-core.tsx",
  demo: () => <div data-testid="demo">demo</div>,
} as unknown as RegistryItem

//  `sourceKey` 必须与 ITEM 不同 —— 面板按它判断「这段源码属不属于当前条目」。
const NEIGHBOUR = {
  ...ITEM,
  id: "exit/one",
  name: { zh: "邻居", en: "Neighbour" },
  sourceKey: "content/motion/exit-core.tsx",
} as unknown as RegistryItem
REGISTRY.push(NEIGHBOUR, ITEM)

const dialog = () => document.querySelector("[role=dialog]") as HTMLElement

/**
 *  Queries go through `document`, never RTL's `container`. `Dialog.Portal` moves the
 * content to `document.body`, so `container` is empty and every query inside it silently
 * returns null — a test written against `container` fails for the wrong reason and reads
 * like a component bug.
 */
const $ = <T extends Element>(sel: string) => document.querySelector<T>(sel)
const $$ = <T extends Element>(sel: string) => [...document.querySelectorAll<T>(sel)]

function renderDetail(onClose = () => {}) {
  render(<InspirationDetail item={ITEM} locale="zh" onClose={onClose} />)
  return dialog()
}

describe("InspirationDetail", () => {
  it("有可访问名（Radix 的 Dialog.Title 就是 name）", () => {
    const dlg = renderDetail()
    expect(dlg, "浮层没打开").toBeTruthy()
    const labelledBy = dlg.getAttribute("aria-labelledby")
    expect(labelledBy, "Title 没和浮层关联").toBeTruthy()
    expect(document.getElementById(labelledBy as string)?.textContent).toContain("测试")
  })

  /**
   *  断言在 **class 契约 + data-size** 上，不是计算样式：`vitest.config.ts` 设了
   * `css: false`，没有任何样式表被加载，`getComputedStyle` 对一切都返回 UA 默认值 ——
   * 那种断言恒绿，等于没测。
   * 变异测试：把 `data-size` 写死成 `"fit"`（或去掉 `.etd-insd-dialog`）都会红。
   */
  it("展开开关同时翻 aria-expanded 与尺寸态", () => {
    const dlg = renderDetail()

    const toggle = $<HTMLButtonElement>("[aria-expanded]") as HTMLButtonElement
    expect(toggle, "没有展开开关").toBeTruthy()
    expect(toggle.getAttribute("aria-label"), "图标按钮必须有可访问名").toBeTruthy()
    expect(toggle.getAttribute("aria-expanded")).toBe("false")
    expect(dlg.getAttribute("data-size")).toBe("fit")
    expect(dlg.className).toContain("etd-insd-dialog")

    fireEvent.click(toggle)

    expect(toggle.getAttribute("aria-expanded"), "aria-expanded 没翻").toBe("true")
    expect(dlg.getAttribute("data-size"), "尺寸态没翻").toBe("full")
  })

  it("Esc 请求关闭（由 Radix 处理，不重复绑 keydown）", () => {
    const onClose = vi.fn()
    renderDetail(onClose)
    fireEvent.keyDown(document, { key: "Escape" })
    expect(onClose, "Esc 没有请求关闭").toHaveBeenCalled()
  })

  it("左右轨在浮层内部换条目（Radix 焦点陷阱才够得着）", () => {
    const dlg = renderDetail()
    const rails = $$<HTMLButtonElement>(".etd-insd-rail")
    expect(rails.length, "缺左右轨").toBe(2)
    // REGISTRY 是 [NEIGHBOUR, ITEM]，所以 ITEM 有上一条、没有下一条。
    expect(rails[0].disabled, "上一条存在却被禁用").toBe(false)
    expect(rails[1].disabled, "最后一条却能往后翻").toBe(true)
    // 轨道必须在 Dialog.Content 内：Content 外的按钮 Radix 焦点陷阱圈不到，Tab 永远到不了。
    expect(dlg.contains(rails[0]), "轨道跑到浮层外面了").toBe(true)

    fireEvent.click(rails[0])
    expect(dialog().textContent).toContain("邻居")
  })

  /**
   * 代码按 `sourceKey` 归档，而不是只存一段文本。曾经只存文本，于是用左轨换条目之后
   * 面板还留着上一条的源码 —— 复制按钮会把 A 的源码当成 B 的复制出去，而且没有任何提示。
   */
  it("换条目后代码面板不沿用上一条的源码", async () => {
    renderDetail()
    fireEvent.click($$('[role="tab"]')[1])
    await waitFor(() => expect($$<HTMLButtonElement>(".etd-insd-tools button").pop()?.disabled).toBe(false))

    fireEvent.click($$<HTMLButtonElement>(".etd-insd-rail")[0])
    expect(dialog().textContent).toContain("邻居")

    // 邻居的 sourceKey 与 ITEM 不同 → 复制按钮必须回到「还没取到源码」的禁用态。
    expect(
      $$<HTMLButtonElement>(".etd-insd-tools button").pop()?.disabled,
      "换条目后仍在复制上一条的源码",
    ).toBe(true)
  })

  it("复制按钮在代码页签里，取到源码后可达", async () => {
    renderDetail()
    const tabs = $$('[role="tab"]')
    expect(tabs.length, "预览 / 代码两个页签").toBe(2)

    // 工具条里最后一个按钮就是复制（预览页签里它是唯一的）。
    const copyBtn = () => {
      const btns = $$<HTMLButtonElement>(".etd-insd-tools button")
      return btns[btns.length - 1]
    }
    // 文案从词典推导，不写死字面量（AGENTS.md：别把会变的东西写进断言）。
    expect(copyBtn()?.textContent, "预览页签里没有复制按钮").toContain(translate("zh", "ui.copyCode"))

    fireEvent.click(tabs[1])

    const copy = copyBtn() as HTMLButtonElement
    expect(copy, "切到代码页签后没有复制按钮").toBeTruthy()
    expect(copy.textContent).toContain(translate("zh", "ui.copyCode"))
    // 源码是懒取的，取到之前按钮禁用 —— 这才是「按钮存在但点不动」与「按钮可用」的区别。
    // 这一条同时证明 `?raw` 那条链路真的接通了（等的是真文件 `content/motion/entrance-core.tsx`）。
    await waitFor(() => expect(copy.disabled, "源码到位后复制按钮仍禁用").toBe(false))
  })
})