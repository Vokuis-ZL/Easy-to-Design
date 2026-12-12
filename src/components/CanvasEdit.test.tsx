import { describe, expect, it, beforeEach, vi } from "vitest"
import { act, fireEvent, render, screen } from "@testing-library/react"
import Canvas from "./Canvas"
import { StoreProvider } from "../store"
import { useStore } from "../store/context"
import { G11nProvider } from "./G11n"
import { ToastProvider } from "./Toast"
import { KEY, UIK } from "../store/persist"
import { comp, doc, page } from "../test/factory"
import type { CanvasComp, PartKind } from "../types"

function Probe() {
  const { doc, view } = useStore()
  return <>
    <span data-testid="texts">{doc.pages.flatMap((p) => p.comps.map((c) => `${c.id}=${c.text}`)).join("|")}</span>
    <span data-testid="view">{`${view.x},${view.y}`}</span>
    <span data-testid="frames">{doc.pages.map((p) => `${p.id}@${p.x},${p.y}`).join("|")}</span>
    {/*
      组件的**局部**坐标。
      加上它才守得住「拖画框不动组件局部坐标」——
      没有它的话，`frames` 只报页原点，而组件是页的子节点，
      页原点一变，屏幕上看到的就是"组件跟着动了"，
      于是真正该守的「局部坐标不许被改」根本没被看见
      （拖画框把组件移动双倍距离的 bug 就是这样活下来的）。
    */}
    <span data-testid="comps">{doc.pages.flatMap((p) => p.comps.map((c) => `${c.id}@${c.x},${c.y}`)).join("|")}</span>
  </>
}

function mount(items: { id: string; kind: PartKind; text: string; locked?: boolean }[]) {
  localStorage.setItem(
    KEY,
    JSON.stringify(
      doc({
        pages: [
          page({
            id: "p1",
            name: "Home",
            w: 412,
            h: 892,
            comps: items.map((i) => comp("button", { id: i.id, kind: i.kind, text: i.text, locked: i.locked, x: 16, y: 16 })),
          }),
        ],
        activePage: "p1",
      }),
    ),
  )
  return render(
    <StoreProvider>
      <G11nProvider initial="en">
        <ToastProvider>
          <Canvas onPreview={() => undefined} />
          <Probe />
        </ToastProvider>
      </G11nProvider>
    </StoreProvider>,
  )
}

const editor = () => document.querySelector(".etd-comp-edit") as HTMLInputElement | null
const texts = () => screen.getByTestId("texts").textContent
const viewXY = () => screen.getByTestId("view").textContent
const frames = () => screen.getByTestId("frames").textContent
const comps = () => screen.getByTestId("comps").textContent

/** jsdom 没实现 elementFromPoint：命中判定归画布自己管，这里打桩 */
function hit(el: Element | null) {
  Object.defineProperty(document, "elementFromPoint", { value: () => el, configurable: true, writable: true })
}

beforeEach(() => {
  localStorage.clear()
  hit(null)
})

describe("画布内就地编辑", () => {
  it("输入框双击 → 浮出输入框，能直接打字写回文档", () => {
    const { container } = mount([{ id: "a", kind: "input", text: "手机号" }])
    const box = container.querySelector('[data-comp-id="a"]') as HTMLElement
    expect(editor()).toBeNull()

    fireEvent.doubleClick(box)
    const el = editor()
    expect(el).toBeTruthy()
    expect(el!.value).toBe("手机号")

    fireEvent.change(el!, { target: { value: "邮箱地址" } })
    expect(texts()).toBe("a=邮箱地址")

    fireEvent.blur(el!)
    expect(editor()).toBeFalsy()
  })

  it("搜索框、标题、正文、按钮同样可编辑", () => {
    for (const kind of ["search", "title", "text", "primary"] as PartKind[]) {
      const { container, unmount } = mount([{ id: "a", kind, text: "old" }])
      fireEvent.doubleClick(container.querySelector('[data-comp-id="a"]') as HTMLElement)
      const el = editor()
      expect(el, kind).toBeTruthy()
      fireEvent.change(el!, { target: { value: "new-" + kind } })
      expect(texts()).toContain("new-" + kind)
      unmount()
    }
  })

  it("回车与 Esc 都能结束编辑", () => {
    for (const key of ["Enter", "Escape"]) {
      const { container, unmount } = mount([{ id: "a", kind: "input", text: "x" }])
      fireEvent.doubleClick(container.querySelector('[data-comp-id="a"]') as HTMLElement)
      fireEvent.keyDown(editor()!, { key })
      expect(editor(), key).toBeFalsy()
      unmount()
    }
  })

  it("纯图形组件（bg）不给就地编辑", () => {
    const { container } = mount([{ id: "a", kind: "bg", text: "" }])
    fireEvent.doubleClick(container.querySelector('[data-comp-id="a"]') as HTMLElement)
    expect(editor()).toBeFalsy()
  })

  it("锁定的组件不给就地编辑（要走 Inspector）", () => {
    const { container } = mount([{ id: "a", kind: "input", text: "locked text", locked: true }])
    fireEvent.doubleClick(container.querySelector('[data-comp-id="a"]') as HTMLElement)
    expect(editor()).toBeFalsy()
  })

  it("编辑时在输入框上拖动不会移动组件", () => {
    const { container } = mount([{ id: "a", kind: "input", text: "x" }])
    fireEvent.doubleClick(container.querySelector('[data-comp-id="a"]') as HTMLElement)
    const el = editor()!
    // 指针事件必须被输入框吃掉，否则会冒泡到组件上启动拖动
    fireEvent.pointerDown(el, { clientX: 10, clientY: 10, button: 0, pointerId: 1 })
    fireEvent.pointerMove(el, { clientX: 300, clientY: 300, pointerId: 1 })
    fireEvent.pointerUp(el, { clientX: 300, clientY: 300, pointerId: 1 })
    expect(texts()).toBe("a=x")
  })
})

/** 拖一次：按下 → 移动 → 抬起，全程把命中测试固定成 target */
function drag(from: Element, dx: number, dy: number, target: Element | null = from, button = 0) {
  hit(target)
  fireEvent.pointerDown(from, { clientX: 100, clientY: 100, button, pointerId: 1 })
  act(() => {
    fireEvent.pointerMove(from, { clientX: 100 + dx, clientY: 100 + dy, pointerId: 1 })
  })
  act(() => {
    fireEvent.pointerUp(from, { clientX: 100 + dx, clientY: 100 + dy, pointerId: 1 })
  })
}

describe("智能拖拽：落点决定拖组件还是拖画布", () => {
  it("落点在屏幕内 → 不平移画布（走框选）", () => {
    const { container } = mount([{ id: "a", kind: "button", text: "x" }])
    const stage = container.querySelector(".etd-stage") as HTMLElement
    const scr = container.querySelector(".etd-screen") as HTMLElement
    const before = viewXY()
    drag(stage, 30, 40, scr)
    expect(viewXY()).toBe(before)
  })

  it("落点在屏幕外（stage 空白）→ 立即平移画布", () => {
    const { container } = mount([{ id: "a", kind: "button", text: "x" }])
    const stage = container.querySelector(".etd-stage") as HTMLElement
    const before = viewXY()
    drag(stage, 30, 40, stage)
    expect(viewXY()).not.toBe(before)
  })

  it("边框环（frame-outer）属于屏幕外 → 平移画布，不动屏", () => {
    const { container } = mount([{ id: "a", kind: "button", text: "x" }])
    const ring = container.querySelector(".etd-frame-outer") as HTMLElement
    const before = viewXY()
    drag(ring, 25, 25, ring)
    expect(viewXY()).not.toBe(before)
    expect(frames()).toBe("p1@0,0")
  })

  it("屏幕内点组件仍然是拖组件，不平移画布", () => {
    const { container } = mount([{ id: "a", kind: "button", text: "x" }])
    const comp0 = container.querySelector('[data-comp-id="a"]') as HTMLElement
    const before = viewXY()
    drag(comp0, 0, 60, comp0)
    expect(viewXY()).toBe(before)
  })

  it("中键拖动仍然平移（哪怕按在屏幕上）", () => {
    const { container } = mount([{ id: "a", kind: "button", text: "x" }])
    const stage = container.querySelector(".etd-stage") as HTMLElement
    const scr = container.querySelector(".etd-screen") as HTMLElement
    const before = viewXY()
    drag(stage, 20, 0, scr, 1)
    expect(viewXY()).not.toBe(before)
  })

  it("按住空格拖动仍然平移（哪怕按在屏幕上）", () => {
    const { container } = mount([{ id: "a", kind: "button", text: "x" }])
    const stage = container.querySelector(".etd-stage") as HTMLElement
    const scr = container.querySelector(".etd-screen") as HTMLElement
    fireEvent.keyDown(window, { code: "Space", key: " " })
    const before = viewXY()
    drag(stage, 20, 0, scr)
    expect(viewXY()).not.toBe(before)
    fireEvent.keyUp(window, { code: "Space", key: " " })
  })

  it("view.tool 不再影响交互：存量存档是 hand 也照样能拖组件", () => {
    // 老存档里 tool 仍是 "hand"，画布必须照样按落点判定
    localStorage.setItem(UIK, JSON.stringify({ x: 60, y: 40, z: 0.8, tool: "hand" }))
    const { container } = mount([{ id: "a", kind: "button", text: "x" }])
    const comp0 = container.querySelector('[data-comp-id="a"]') as HTMLElement
    fireEvent.pointerDown(comp0, { clientX: 100, clientY: 100, button: 0, pointerId: 1 })
    act(() => {
      fireEvent.pointerMove(comp0, { clientX: 100, clientY: 400, pointerId: 1 })
    })
    // 组件被移动（选中框跟随），画布视图纹丝不动
    expect(viewXY()).toBe("60,40")
    expect(comp0.className).toContain("sel")
    act(() => {
      fireEvent.pointerUp(comp0, { clientX: 100, clientY: 400, pointerId: 1 })
    })
  })
})

describe("DRAG_SLOP：低于 6px 按单击处理", () => {
  it("屏幕内轻微拖动 = 点空白，取消选择，不产生框选框", () => {
    const { container } = mount([{ id: "a", kind: "button", text: "x" }])
    const scr = container.querySelector(".etd-screen") as HTMLElement
    drag(scr, 3, 0, scr)
    expect(container.querySelector(".etd-marquee")).toBeFalsy()
    expect(viewXY()).toBe("60,40")
  })

  it("拖名签只动 3px = 单击切页，屏不挪位", () => {
    const { container } = mount([{ id: "a", kind: "button", text: "x" }])
    const label = container.querySelector(".etd-frame-label") as HTMLElement
    drag(label, 3, 0, label)
    expect(frames()).toBe("p1@0,0")
  })
})

/**
 * 坐标系回归守卫（守一个真 bug）。
 *
 * `CanvasComp.x/y` 是**页局部**坐标，世界位置 = `page.x + comp.x`。
 * 拖画框时只要改 `page.x`，组件作为子节点自然跟着走。
 *
 * 旧实现在改完 `page.x` 之后**又**给每个 `comp.x` 加了同量的 dx，
 * 于是组件实际移动 **2×dx** —— 拖 100px，画框走 100、组件走 200。
 * 之前没被发现，是因为唯一那条用例只测「未过 6px 阈值」那侧（根本没走到提交）。
 */
describe("拖动画框：只动页原点，不动组件局部坐标", () => {
  it("拖过阈值后组件局部坐标逐字节不变", () => {
    const { container } = mount([{ id: "a", kind: "button", text: "x" }])
    const frameBefore = frames()
    const compBefore = comps()
    expect(compBefore, "前置条件：初始局部坐标").toBe("a@16,16")

    const label = container.querySelector(".etd-frame-label") as HTMLElement
    drag(label, 40, 24, label)

    // 页原点**确实动了**（否则下面那条就是恒绿）
    //  这里刻意不断言具体坐标：拖拽落点会乘上 `view.z`，
    // 而 z 是测试夹具的细节。写死数字 = 埋一个自动对不上的陷阱。
    expect(frames(), "画框根本没动，测不到任何东西").not.toBe(frameBefore)
    // 组件局部坐标**一个字都没动** —— 这才是「页局部坐标」的定义
    expect(comps(), "拖画框把组件局部坐标也改了 → 组件会移动双倍距离").toBe(compBefore)
  })

  it("连续拖两次也只累积页原点（不是累积组件位移）", () => {
    const { container } = mount([{ id: "a", kind: "button", text: "x" }])
    const dragOnce = () => {
      const l = container.querySelector(".etd-frame-label") as HTMLElement
      drag(l, 40, 24, l)
    }
    dragOnce()
    const compAfter1 = comps()
    const frameAfter1 = frames()
    dragOnce()
    expect(comps(), "第二次拖又把组件局部坐标改了").toBe(compAfter1)
    expect(frames(), "第二次拖画框竟然没动").not.toBe(frameAfter1)
  })
})

describe("画布顶栏：只剩整理/缩放/适应/运行", () => {
  const bar = (c: HTMLElement) => c.querySelector(".etd-canvasbar") as HTMLElement
  const labels = (c: HTMLElement) =>
    Array.from(bar(c).querySelectorAll("button")).map((b) => b.textContent)

  it("不再有设备下拉 / 宽高数字框 / 手机·桌面按钮", () => {
    const { container } = mount([{ id: "a", kind: "button", text: "x" }])
    const b = bar(container)
    expect(b.querySelector("select")).toBeNull()
    expect(b.querySelector('input[type="number"]')).toBeNull()
    expect(b.querySelector("input")).toBeNull()
    expect(labels(container)).not.toContain("Phone")
    expect(labels(container)).not.toContain("Desktop")
  })

  it("保留 缩放 + / 缩放 - / 适应窗口 / 屏内运行 / 整理 / 诊断 / PNG", () => {
    const { container } = mount([{ id: "a", kind: "button", text: "x" }])
    // 画布工具条从「stage 上方的一条药丸」搬成了浮在 stage 上的 HUD，
    // 并把整理 / 诊断 / PNG 从顶栏接了过来。断言改成**按可访问名**逐个点，
    // 而不是把按钮文字钉死成一个数组 —— 后者每次挪一个按钮就得改一次，
    // 于是「这些功能还在不在」这个真正要守的问题反而没人守了。
    for (const name of ["Fit canvas", "Run in canvas", "Tidy", "Check"]) {
      expect(screen.getByRole("button", { name }), name).toBeTruthy()
    }
    // 缩放两个动作是纯符号（+ / -），没有可访问名，按文字找
    const txt = bar(container).textContent || ""
    expect(txt).toContain("+")
    expect(txt).toContain("-")
    // PNG 还在（从顶栏搬到了 HUD）
    expect(screen.getByTitle(/PNG/)).toBeTruthy()
  })

  it("★ HUD 里不再显示缩放百分比 —— 数字归状态栏", () => {
    // 纪律：「HUD 管动作、状态栏管数字」。同一个数字在屏幕上出现两次就有两处
    // 可能过期，而且 `getByText("80%")` 会撞成 "Found multiple elements"。
    const { container } = mount([{ id: "a", kind: "button", text: "x" }])
    expect(bar(container).textContent).not.toContain("80%")
  })

  it("★ 操作提示不再常驻工具条（挤占空间且抢注意力）", () => {
    // 永久指令该进空态与帮助面板，而不是钉在工具条上。
    const { container } = mount([{ id: "a", kind: "button", text: "x" }])
    expect(bar(container).textContent).not.toContain("Wheel to pan")
  })

  it("顶栏顺序：缩放 - → 缩放 + → 适应窗口 → 屏内运行", () => {
    const { container } = mount([{ id: "a", kind: "button", text: "x" }])
    const txt = bar(container).textContent || ""
    const order = ["-", "+", "Fit canvas", "Run in canvas"]
    let at = -1
    for (const s of order) {
      const i = txt.indexOf(s, at + 1)
      expect(i, s).toBeGreaterThan(at)
      at = i
    }
  })
})

/**
 * 页高把手（拖画框底边改屏幕高度）。
 *
 * 这条链路**曾经完全没有测试**：`resizePageH` 那个纯函数被测得很细
 * （`persist.test.ts` 里上下限、夹取、组件坐标不动都有），
 * 但从「按下把手」到「`frs.current` 被 `moving` 读到」这一段接线没人守。
 * 实测正是这一段之外的地方出了用户可见的问题：
 * 逻辑是好的（页高确实会变），**但把手只有 2.5 屏幕像素高，抓不住**。
 *
 * 「抓不住」jsdom 测不到（没有真实布局），所以这里守两件能测的：
 *   ① 交互链路真的通（页高会变）；
 *   ② 把手的高度**乘了 `--inv-z` 抵消缩放** —— 这条正是「恒定屏幕像素」的实现，
 *      写成结构性断言（内联样式里有 `var(--inv-z)`），改回去就会红。
 */
describe("页高把手：拖画框底边改屏幕高度", () => {
  const handleOf = (c: HTMLElement) => c.querySelector(".etd-frame-size") as HTMLElement
  const stageOf = (c: HTMLElement) => c.querySelector(".etd-stage") as HTMLElement

  it("按下并向下拖，页高真的变大", () => {
    const { container } = mount([{ id: "a", kind: "button", text: "x" }])
    const handle = handleOf(container)
    const stage = stageOf(container)
    const before = handle.getAttribute("aria-valuenow")

    fireEvent.pointerDown(handle, { clientX: 200, clientY: 400, pointerId: 1, button: 0, buttons: 1 })
    fireEvent.pointerMove(stage, { clientX: 200, clientY: 700, pointerId: 1, buttons: 1 })
    fireEvent.pointerUp(stage, { clientX: 200, clientY: 700, pointerId: 1, button: 0, buttons: 0 })

    const after = handle.getAttribute("aria-valuenow")
    expect(after).not.toBe(before)
    expect(Number(after)).toBeGreaterThan(Number(before))
  })

  it("★ 把手高度乘了 --inv-z（否则缩到 0.25× 就只剩 2.5px 抓不住）", () => {
    const { container } = mount([{ id: "a", kind: "button", text: "x" }])
    const style = handleOf(container).getAttribute("style") || ""
    // 交互控件的可抓尺寸必须恒定屏幕像素：`--inv-z` = 1/zoom，由 .etd-world 内联
    expect(style).toContain("--inv-z")
    expect(style).toMatch(/height:\s*calc\(\s*12px\s*\*\s*var\(--inv-z/)
  })

  it("把手锚在屏幕内容下沿之外，不覆盖屏幕最下面几像素", () => {
    const { container } = mount([{ id: "a", kind: "button", text: "x" }])
    // 屏幕最下面那几像素是用户最想放东西的地方 —— 把手不得压进屏幕内容。
    const style = handleOf(container).getAttribute("style") || ""
    expect(style).not.toMatch(/top:\s*\d+px;\s*width/)
  })
})

describe("运行态：画布不接管任何拖拽", () => {
  const enterRun = (container: HTMLElement) => {
    const btn = Array.from(container.querySelectorAll(".etd-canvasbar button")).find(
      (b) => b.textContent === "Run in canvas",
    ) as HTMLElement
    expect(btn).toBeTruthy()
    act(() => {
      fireEvent.click(btn)
    })
  }

  it("进入运行态后双击屏幕：屏幕不跟着鼠标跑，画布也不平移", () => {
    const { container } = mount([{ id: "a", kind: "button", text: "x" }])
    enterRun(container)
    const runSlot = container.querySelector("[data-run-slot]") as HTMLElement
    expect(runSlot).toBeTruthy()
    const beforeView = viewXY()
    const beforeFrames = frames()
    hit(runSlot)
    fireEvent.pointerDown(runSlot, { clientX: 100, clientY: 100, button: 0, pointerId: 1 })
    fireEvent.doubleClick(runSlot, { clientX: 100, clientY: 100, button: 0 })
    act(() => {
      fireEvent.pointerMove(runSlot, { clientX: 320, clientY: 480, pointerId: 1 })
    })
    act(() => {
      fireEvent.pointerUp(runSlot, { clientX: 320, clientY: 480, pointerId: 1 })
    })
    expect(viewXY()).toBe(beforeView)
    expect(frames()).toBe(beforeFrames)
  })

  it("退出运行态后画布照常工作（就地编辑没被破坏）", () => {
    const { container } = mount([{ id: "a", kind: "input", text: "x" }])
    enterRun(container)
    const out = Array.from(container.querySelectorAll(".etd-canvasbar button")).find(
      (b) => b.textContent === "Exit run",
    ) as HTMLElement
    act(() => {
      fireEvent.click(out)
    })
    const comp0 = container.querySelector('[data-comp-id="a"]') as HTMLElement
    fireEvent.doubleClick(comp0)
    expect(editor()).toBeTruthy()
  })
})

describe("运行态动作执行：八种动作 + 原生组件本地交互", () => {
  const enterRun = (container: HTMLElement) => {
    const btn = Array.from(container.querySelectorAll(".etd-canvasbar button")).find(
      (b) => b.textContent === "Run in canvas",
    ) as HTMLElement
    expect(btn).toBeTruthy()
    act(() => {
      fireEvent.click(btn)
    })
  }
  const mountRun = (pages: { id: string; name: string; comps: CanvasComp[] }[]) => {
    localStorage.setItem(KEY, JSON.stringify(doc({ pages: pages.map((p) => page({ ...p })), activePage: pages[0].id })))
    const utils = render(
      <StoreProvider>
        <G11nProvider initial="en">
          <ToastProvider>
            <Canvas onPreview={() => undefined} />
            <Probe />
          </ToastProvider>
        </G11nProvider>
      </StoreProvider>,
    )
    enterRun(utils.container as unknown as HTMLElement)
    return utils
  }
  const runSlot = (container: HTMLElement) => container.querySelector("[data-run-slot]") as HTMLElement

  it("goto：点跳转按钮切到目标屏", () => {
    const { container } = mountRun([
      { id: "p1", name: "Home", comps: [comp("button", { id: "go", text: "Go", link: "p2" })] },
      { id: "p2", name: "Next", comps: [comp("text", { id: "t2", text: "Arrived" })] },
    ])
    expect(runSlot(container).textContent).not.toContain("Arrived")
    fireEvent.click(screen.getByText("Go"))
    expect(runSlot(container).textContent).toContain("Arrived")
  })

  it("back：点返回组件回到上一屏", () => {
    const { container } = mountRun([
      { id: "p1", name: "Home", comps: [comp("button", { id: "go", text: "Go", link: "p2" })] },
      { id: "p2", name: "Next", comps: [comp("button", { id: "bk", text: "Back", back: true })] },
    ])
    fireEvent.click(screen.getByText("Go"))
    expect(runSlot(container).textContent).toContain("Back")
    fireEvent.click(screen.getByText("Back"))
    expect(runSlot(container).textContent).toContain("Go")
  })

  it("toast：点动作按钮弹出提示，文档不受影响", () => {
    mountRun([
      { id: "p1", name: "Home", comps: [comp("button", { id: "tb", text: "Ping", action: { kind: "toast", value: "Hello run" } })] },
    ])
    fireEvent.click(screen.getByText("Ping"))
    expect(document.querySelector(".etd-toasts")?.textContent).toContain("Hello run")
    expect(texts()).toContain("tb=Ping")
  })

  it("sheet：点动作按钮出弹层，关闭后消失", () => {
    const { container } = mountRun([
      { id: "p1", name: "Home", comps: [comp("button", { id: "sb", text: "More", action: { kind: "sheet", value: "About this" } })] },
    ])
    expect(container.querySelector("[data-run-sheet]")).toBeFalsy()
    fireEvent.click(screen.getByText("More"))
    const sheet = container.querySelector("[data-run-sheet]") as HTMLElement
    expect(sheet).toBeTruthy()
    expect(sheet.textContent).toContain("About this")
    fireEvent.click(screen.getByRole("button", { name: "Close" }))
    expect(container.querySelector("[data-run-sheet]")).toBeFalsy()
  })

  it("url：点外链动作打开新窗口", () => {
    const open = vi.fn()
    Object.defineProperty(window, "open", { value: open, configurable: true, writable: true })
    mountRun([
      { id: "p1", name: "Home", comps: [comp("button", { id: "ub", text: "Site", action: { kind: "url", url: "https://example.com" } })] },
    ])
    fireEvent.click(screen.getByText("Site"))
    expect(open).toHaveBeenCalledWith("https://example.com", "_blank", "noopener,noreferrer")
    expect(open).toHaveBeenCalledTimes(1)
  })

  it("toggle 动作：点按钮翻转目标开关，文档不落盘", () => {
    const { container } = mountRun([
      {
        id: "p1",
        name: "Home",
        comps: [
          comp("switch", { id: "s1", text: "", on: true }),
          comp("button", { id: "tg", text: "Flip", action: { kind: "toggle", value: "s1" } }),
        ],
      },
    ])
    const sw = () => screen.getByRole("switch")
    expect(sw().getAttribute("aria-checked")).toBe("true")
    fireEvent.click(screen.getByText("Flip"))
    expect(sw().getAttribute("aria-checked")).toBe("false")
    // 退出运行态：文档里的开关还是开着的（本地态没写回）
    const out = Array.from(container.querySelectorAll(".etd-canvasbar button")).find(
      (b) => b.textContent === "Exit run",
    ) as HTMLElement
    act(() => {
      fireEvent.click(out)
    })
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("true")
  })

  it("原生开关：运行态直接拨动，退出后文档还是开着的", () => {
    const { container } = mountRun([{ id: "p1", name: "Home", comps: [comp("switch", { id: "s1", text: "", on: true })] }])
    const sw = () => screen.getByRole("switch")
    fireEvent.click(sw())
    expect(sw().getAttribute("aria-checked")).toBe("false")
    const out = Array.from(container.querySelectorAll(".etd-canvasbar button")).find(
      (b) => b.textContent === "Exit run",
    ) as HTMLElement
    act(() => {
      fireEvent.click(out)
    })
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("true")
  })

  it("原生输入框：运行态打字只改本地，文档原文不动", () => {
    mountRun([{ id: "p1", name: "Home", comps: [comp("input", { id: "in1", text: "old" })] }])
    const field = screen.getByRole("textbox") as HTMLInputElement
    fireEvent.change(field, { target: { value: "new" } })
    expect(field.value).toBe("new")
    expect(texts()).toContain("in1=old")
  })
})