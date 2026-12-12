/**
 * 端到端：快捷键**改绑真的改变了运行时行为**。
 *
 * 这个文件存在的唯一理由：`shortcuts.bind.test.ts` 只能证明「契约层查表正确」，
 *   证明不了「运行时真的去查了那张表」。如果 Canvas / App / Toolbar / AiStudio
 *   里还留着硬编码的 `e.key === "z"`，契约层 16 项测试照样全绿，而「改绑」是假功能。
 *   所以下面每一条都**真的派发 keydown** 并断言 store / DOM 的后果，
 *   只断言「设置里存进去了」等于没测。
 *
 * 为什么放在 `src/lib/`：它测的是 `lib/shortcuts.ts` 与运行时的**契约**，
 * 与 `shortcuts.bind.test.ts`（纯查表）同源同目录。
 *
 *  本文件刻意不写 JSX（文件名是 `.ts`），一律用 `createElement` —— 这样
 *   `vitest run src/lib/shortcuts.runtime.test.ts` 这个精确路径能直接命中。
 */
import { describe, expect, it, beforeEach, afterEach } from "vitest"
import { act, fireEvent, render, screen } from "@testing-library/react"
import { createElement as h } from "react"
import Canvas from "../components/Canvas"
import Toolbar from "../components/Toolbar"
import AiStudio from "../components/AiStudio"
import { StoreProvider } from "../store"
import { useStore } from "../store/context"
import { G11nProvider } from "../components/G11n"
import { ToastProvider } from "../components/Toast"
import { KEY } from "../store/persist"
import { comp, doc, page } from "../test/factory"
import { patchPrefs, resetPrefsModule } from "./prefs-store"
import { resetActionIndex } from "./shortcuts"
import type { CanvasComp, Doc, PartKind } from "../types"

/* ── 探针：把 store 的可观测后果暴露成 DOM ───────────────────────────────── */

/** snap key 计数器。放模块级而不是组件里 —— 见下面 editOnce 的注释。 */
let snapSeq = 0

/**
 * 造一个「编辑一次」的回调。
 *
 * 刻意做成**模块级工厂**而不是组件内的内联箭头函数：`react-hooks/purity` 会把
 * 组件作用域里的 `Date.now()` / `Math.random()` 判成「渲染期副作用」而报错，
 * 模块级函数不在那个作用域里。
 *
 * snap key 必须每次唯一：store 的 snap() 对同 key 有 800ms 合并节流，
 * 复用同一个 key 会让第二次编辑不落撤销点，断言就会假绿。
 */
function editOnce(d: Doc, updateComp: (id: string, patch: Partial<CanvasComp>, key?: string) => void) {
  return () => {
    const first = d.pages[0].comps[0]
    if (!first) return
    snapSeq += 1
    // 文案累加一个字符：这样 texts() 里能直接看出「编辑了几次 / 撤销了几次」
    updateComp(first.id, { text: first.text + "!" }, "k" + snapSeq)
  }
}

function Probe() {
  const { doc: d, view, canUndo, canRedo, updateComp, select } = useStore()
  const texts = d.pages.flatMap((p) => p.comps.map((c) => `${c.id}=${c.text}`)).join("|")
  return h(
    "div",
    null,
    h("span", { "data-testid": "texts" }, texts),
    h("span", { "data-testid": "undo" }, String(canUndo)),
    h("span", { "data-testid": "redo" }, String(canRedo)),
    h("span", { "data-testid": "z" }, String(view.z)),
    h("span", { "data-testid": "xy" }, `${view.x},${view.y}`),
    h("button", { "data-testid": "edit", onClick: editOnce(d, updateComp) }),
    h("button", { "data-testid": "pick", onClick: () => select(d.pages[0].comps[0]?.id ?? "") }),
  )
}

function mount(items: { id: string; kind: PartKind; text: string }[]) {
  localStorage.setItem(
    KEY,
    JSON.stringify(
      doc({
        pages: [page({ id: "p1", name: "Home", w: 412, h: 892, comps: items.map((i) => comp("button", { ...i, x: 16, y: 16 })) })],
        activePage: "p1",
      }),
    ),
  )
  //  `children` 必须**写进 props**：G11nProvider 的类型把它声明成必填，
  // 只靠 createElement 的第三个参数过不了 tsc。
  return render(tree(h(Canvas, { onPreview: () => undefined })))
}

/**
 * 统一的 Provider 外壳（Store → G11n → Toast）。
 * 探针挂在最里层**且每条用例都挂**，否则 `screen.getByTestId` 会撞上多个同名节点
 * （`cleanup` 只在 afterEach 跑，用例内部的二次 render 会留下旧树）。
 */
function tree(ui: React.ReactNode) {
  const inner = h(ToastProvider, { children: [ui, h(Probe)] })
  return h(StoreProvider, { children: h(G11nProvider, { initial: "en" as const, children: inner }) })
}

const stage = () => document.querySelector(".etd-stage") as HTMLElement
const texts = () => screen.getByTestId("texts").textContent
const canUndo = () => screen.getByTestId("undo").textContent
const canRedo = () => screen.getByTestId("redo").textContent
const zoom = () => screen.getByTestId("z").textContent
const xy = () => screen.getByTestId("xy").textContent

/** 点一下探针按钮。包 act()：这两个按钮会改 store，不包会刷一堆 act 警告。 */
function tap(which: "edit" | "pick") {
  act(() => {
    fireEvent.click(screen.getByTestId(which))
  })
}

/** 在画布自己的元素上派发按键 —— 事件冒泡到 window 才命中 Canvas 的原生监听 */
function key(init: Record<string, unknown>) {
  act(() => {
    fireEvent.keyDown(stage(), init)
  })
}
function keyUp(init: Record<string, unknown>) {
  act(() => {
    fireEvent.keyUp(stage(), init)
  })
}

/** jsdom 没有 elementFromPoint：命中判定归画布自己管，这里打桩 */
function hit(el: Element | null) {
  Object.defineProperty(document, "elementFromPoint", { value: () => el, configurable: true, writable: true })
}

/** 在 stage 上按下 → 移动 → 抬起，横向位移 dx */
function drag(dx: number) {
  const el = stage()
  act(() => {
    fireEvent.pointerDown(el, { clientX: 100, clientY: 100, button: 0, pointerId: 1 })
  })
  act(() => {
    fireEvent.pointerMove(el, { clientX: 100 + dx, clientY: 100, pointerId: 1 })
  })
  act(() => {
    fireEvent.pointerUp(el, { clientX: 100 + dx, clientY: 100, pointerId: 1 })
  })
}

/* ── 复位 ─────────────────────────────────────────────────────────────────── */

beforeEach(() => {
  localStorage.clear()
  snapSeq = 0
  // prefs-store 的当前值是模块级缓存，必须复位，否则上一条用例的改绑会渗进来
  resetPrefsModule()
  resetActionIndex()
  hit(null)
})

function bindKeys(keys: Record<string, string>) {
  resetPrefsModule()
  patchPrefs({ keys })
  resetActionIndex()
}

/* ── 1. 改绑 undo：新键生效、旧键失效 ─────────────────────────────────────── */

describe("改绑 undo · 端到端派发 keydown", () => {
  it("Ctrl+U 触发撤销，Ctrl+Z 不再触发", () => {
    bindKeys({ undo: "Ctrl+U" })
    mount([{ id: "a", kind: "button", text: "x" }])

    tap("edit")
    expect(texts()).toBe("a=x!")
    expect(canUndo()).toBe("true")

    // 新键：真的撤销了
    key({ key: "u", ctrlKey: true })
    expect(texts()).toBe("a=x")
    expect(canUndo()).toBe("false")
    expect(canRedo()).toBe("true")

    // 再编辑一次，然后按**旧键**：必须毫无反应（否则「改绑」是假的）
    //  撤销把文案退回 "x" 了，所以这次编辑是 "x" + "!" = "x!"，不是 "x!!"
    tap("edit")
    expect(texts()).toBe("a=x!")
    expect(canUndo()).toBe("true")
    key({ key: "z", ctrlKey: true })
    expect(texts()).toBe("a=x!")
    expect(canUndo()).toBe("true")
  })

  it("改绑后 Command+Z（macOS 的 Cmd）也跟着换键", () => {
    bindKeys({ undo: "Ctrl+U" })
    mount([{ id: "a", kind: "button", text: "x" }])
    tap("edit")
    key({ key: "u", metaKey: true })
    expect(texts()).toBe("a=x")
    // 旧键的 Cmd 变体同样失效（撤销已把文案退回 "x"，这次编辑是 "x!"）
    tap("edit")
    key({ key: "z", metaKey: true })
    expect(texts()).toBe("a=x!")
  })

  it("改绑 redo 后 Ctrl+Y 别名失效，但没改绑的 redo 仍保留 Ctrl+Y", () => {
    // 只改 undo：redo 走默认键，Ctrl+Y 这条历史别名必须还在
    bindKeys({ undo: "Ctrl+U" })
    mount([{ id: "a", kind: "button", text: "x" }])
    tap("edit")
    key({ key: "u", ctrlKey: true })
    expect(canRedo()).toBe("true")
    key({ key: "y", ctrlKey: true })
    expect(texts()).toBe("a=x!")
    expect(canRedo()).toBe("false")
  })

  it("★ 改绑 redo 自身后，Ctrl+Y 这条历史别名按契约失效", () => {
    bindKeys({ redo: "Ctrl+R" })
    mount([{ id: "a", kind: "button", text: "x" }])
    tap("edit")
    key({ key: "z", ctrlKey: true })
    expect(canRedo()).toBe("true")
    // 别名不再命中 —— 用户按旧键不该做出改绑前才会发生的事
    key({ key: "y", ctrlKey: true })
    expect(canRedo()).toBe("true")
    // 新键才生效
    key({ key: "r", ctrlKey: true })
    expect(canRedo()).toBe("false")
  })

  it("默认键下 Ctrl+Y 仍然是 redo（别名没丢）", () => {
    mount([{ id: "a", kind: "button", text: "x" }])
    tap("edit")
    key({ key: "z", ctrlKey: true })
    expect(texts()).toBe("a=x")
    expect(canRedo()).toBe("true")
    key({ key: "y", ctrlKey: true })
    expect(texts()).toBe("a=x!")
  })

  it("Ctrl+Shift+Z 仍然是 redo", () => {
    mount([{ id: "a", kind: "button", text: "x" }])
    tap("edit")
    key({ key: "z", ctrlKey: true })
    key({ key: "Z", ctrlKey: true, shiftKey: true })
    expect(texts()).toBe("a=x!")
  })
})

/* ── 2. 特殊行为没被改绑改造破坏 ─────────────────────────────────────────── */

describe("既有特殊行为 · 必须原样保住", () => {
  it("方向键 Shift 变体是 8px 大步长（不是 1px）", () => {
    mount([{ id: "a", kind: "button", text: "x" }])
    tap("pick")
    key({ key: "ArrowRight" })
    key({ key: "ArrowRight", shiftKey: true })
    // 一格 1px + 一格 8px = 起始 x 16 → 25
    key({ key: "ArrowDown", shiftKey: true })
    expect(texts()).toBe("a=x")
    // 用 nudge 的落点反推：探针暴露的是文本，这里改看选中组件位置
    const box = document.querySelector('[data-comp-id="a"]') as HTMLElement
    expect(box.style.left).toBe("25px")
  })

  it("Delete 是 delete", () => {
    mount([{ id: "a", kind: "button", text: "x" }, { id: "b", kind: "button", text: "y" }])
    tap("pick")
    key({ key: "Delete" })
    expect(texts()).toBe("b=y")
  })

  it("Backspace 是 delete（别名没丢）", () => {
    mount([{ id: "a", kind: "button", text: "x" }])
    tap("pick")
    key({ key: "Backspace" })
    expect(texts()).toBe("")
  })

  it("+ / = 放大，- / _ 缩小（zoom 的历史别名）", () => {
    mount([{ id: "a", kind: "button", text: "x" }])
    const z0 = Number(zoom())
    key({ key: "=" })
    const zUp = Number(zoom())
    expect(zUp).toBeGreaterThan(z0)
    key({ key: "+" })
    expect(Number(zoom())).toBeGreaterThan(zUp)
    key({ key: "-" })
    expect(Number(zoom())).toBeCloseTo(zUp, 5)
    key({ key: "_" })
    expect(Number(zoom())).toBeLessThan(zUp)
  })

  it("Esc 退出运行态，且运行态下编辑快捷键全部被屏蔽", () => {
    mount([{ id: "a", kind: "button", text: "x" }])
    tap("edit")
    fireEvent.click(screen.getByRole("button", { name: "Run in canvas" }))
    // 运行态：编辑类快捷键无效（画布世界整个卸载了）
    expect(document.querySelector(".etd-world")).toBeNull()
    key({ key: "ArrowRight" })
    key({ key: "z", ctrlKey: true })
    key({ key: "Delete" })
    // Esc 仍然退出
    key({ key: "Escape" })
    expect(document.querySelector(".etd-world")).not.toBeNull()
    expect(texts()).toBe("a=x!")
  })

  it("Space 是「按住」做 pan：keydown 进、松开退", () => {
    // jsdom 没实现 setPointerCapture，实现它会抛 NotFoundError，先打桩
    Element.prototype.setPointerCapture = function () {}
    Element.prototype.releasePointerCapture = function () {}
    mount([{ id: "a", kind: "button", text: "x" }])

    // 命中判定固定成「落在屏幕内」：这样**不**按空格时 stageDown 会走框选分支，
    // 只有按住空格才会改成平移 —— 两者才有可比性
    // （若命中屏幕外，不按空格也会平移，这条测试就恒绿了）
    hit(document.querySelector(".etd-screen"))
    const before = xy()

    // 没按住空格：按下 → 框选，不平移画布
    drag(100)
    expect(xy()).toBe(before)

    // 按住空格：同一次按下改成平移画布
    key({ key: " ", code: "Space" })
    drag(100)
    const panned = xy()
    expect(panned).not.toBe(before)

    // 松开空格：抓手立刻失效，回到框选
    keyUp({ key: " ", code: "Space" })
    drag(160)
    expect(xy()).toBe(panned)
  })
})

/* ── 3. 改绑 delete / preview / fit：运行时跟着换 ──────────────────────────── */

describe("改绑其它画布动作 · 端到端", () => {
  it("delete 改绑后 Delete 失效、新键生效；没改绑的 Backspace 也一起失效（同一动作）", () => {
    bindKeys({ delete: "Ctrl+Backspace" })
    mount([{ id: "a", kind: "button", text: "x" }])
    tap("pick")
    key({ key: "Delete" })
    expect(texts()).toBe("a=x")
    key({ key: "Backspace" })
    expect(texts()).toBe("a=x")
    key({ key: "Backspace", ctrlKey: true })
    expect(texts()).toBe("")
  })

  it("fit 改绑后 0 失效", () => {
    bindKeys({ fit: "F9" })
    mount([{ id: "a", kind: "button", text: "x" }])
    // 先随便缩放，让 0 的 fit 效果可辨
    key({ key: "=" })
    const zoomed = zoom()
    key({ key: "0" })
    expect(zoom()).toBe(zoomed)
    key({ key: "F9" })
    expect(zoom()).not.toBe(zoomed)
  })

  it("preview 改绑后 P 失效、新键触发 onPreview", () => {
    bindKeys({ preview: "F10" })
    let hits = 0
    localStorage.setItem(
      KEY,
      JSON.stringify(doc({ pages: [page({ id: "p1", name: "Home", comps: [comp("button", { id: "a", text: "x" })] })], activePage: "p1" })),
    )
    render(
      tree(
        h(Canvas, {
          onPreview: () => {
            hits += 1
          },
        }),
      ),
    )
    key({ key: "p" })
    expect(hits).toBe(0)
    key({ key: "F10" })
    expect(hits).toBe(1)
  })
})

/* ── 4. Toolbar 的 Ctrl+S / AiStudio 的 Ctrl+Enter ─────────────────────────── */

describe("Toolbar · save 走注册表", () => {
  /**
   * jsdom 的 `URL.createObjectURL` 走不到真实的 Blob 实现，会抛
   * `Cannot read properties of undefined (reading '_buffer')`。而 Ctrl+S 的落点
   * 就是保存按钮的 onClick → downloadHtmlProject，所以必须先把下载打桩，
   * 否则异常会变成 vitest 的 unhandled error（测试本身仍绿，但污染整轮输出）。
   */
  let realCOU: typeof URL.createObjectURL
  let realRevoke: typeof URL.revokeObjectURL
  let realAnchorClick: typeof HTMLAnchorElement.prototype.click
  beforeEach(() => {
    realCOU = URL.createObjectURL
    realRevoke = URL.revokeObjectURL
    realAnchorClick = HTMLAnchorElement.prototype.click
    URL.createObjectURL = () => "blob:stub"
    URL.revokeObjectURL = () => {}
    // 下载最后落在 `<a download>.click()`，jsdom 会报 "Not implemented: navigation"。
    // 这里只关心「有没有点中保存按钮」，下载本身不打桩就会污染整轮输出。
    HTMLAnchorElement.prototype.click = function () {}
  })
  afterEach(() => {
    URL.createObjectURL = realCOU
    URL.revokeObjectURL = realRevoke
    HTMLAnchorElement.prototype.click = realAnchorClick
  })

  function mountToolbar() {
    return render(h(StoreProvider, { children: h(G11nProvider, { initial: "en" as const, children: h(ToastProvider, { children: h(Toolbar, { onPreview: () => {}, onExport: () => {}, onCommand: () => {}, onVersions: () => {} }) }) }) }))
  }

  /** 在保存按钮上计一次点击：Ctrl+S 的落点就是 `el.click()`，计数即「有没有触发」 */
  function watchSave() {
    const btn = document.querySelector("[data-etd-save]") as HTMLButtonElement
    const counter = { n: 0 }
    btn.addEventListener("click", () => {
      counter.n += 1
    })
    return { btn, counter }
  }

  it("默认 Ctrl+S 触发保存按钮", () => {
    mountToolbar()
    const { btn, counter } = watchSave()
    // 打在按钮自己身上：事件冒泡到 window 才命中 Toolbar 的原生监听
    fireEvent.keyDown(btn, { key: "s", ctrlKey: true })
    expect(counter.n).toBe(1)
  })

  it("★ 改绑 save 后 Ctrl+S 失效、新键生效", () => {
    bindKeys({ save: "Ctrl+Alt+S" })
    mountToolbar()
    const { btn, counter } = watchSave()
    fireEvent.keyDown(btn, { key: "s", ctrlKey: true })
    expect(counter.n).toBe(0)
    fireEvent.keyDown(btn, { key: "s", ctrlKey: true, altKey: true })
    expect(counter.n).toBe(1)
  })

  it("Command+S（macOS）同样触发", () => {
    mountToolbar()
    const { btn, counter } = watchSave()
    fireEvent.keyDown(btn, { key: "s", metaKey: true })
    expect(counter.n).toBe(1)
  })

  it("焦点在输入框里时 Ctrl+S 不触发（既有守卫没被拆）", () => {
    mountToolbar()
    const { btn, counter } = watchSave()
    const input = document.createElement("input")
    document.body.appendChild(input)
    input.focus()
    fireEvent.keyDown(btn, { key: "s", ctrlKey: true })
    expect(counter.n).toBe(0)
    input.remove()
  })
})

describe("AiStudio · Ctrl+Enter 发送走注册表", () => {
  function mountChat() {
    localStorage.setItem(
      KEY,
      JSON.stringify(doc({ pages: [page({ id: "p1", name: "Home", comps: [comp("button", { id: "a", text: "x" })] })], activePage: "p1" })),
    )
    render(h(StoreProvider, { children: h(G11nProvider, { initial: "zh" as const, children: h(ToastProvider, { children: h(AiStudio) }) }) }))
    // 切到「对话」页签才有输入框
    fireEvent.click(screen.getByRole("button", { name: "对话" }))
    const ta = document.querySelector("textarea") as HTMLTextAreaElement
    fireEvent.change(ta, { target: { value: "hello" } })
    return ta
  }

  /**
   * 「确实发起了」的判据。
   *
   * 没配 apiKey 时 `runChat` 走 `setErr(t("ai.noKey"))` 分支，错误条就会渲染出来 ——
   * 这是不依赖网络、也不依赖 mock 的唯一可观测后果。
   *  必须匹配**精确文案**：面板里常驻着「下一步」提示之类的 `API` 字样，
   *   用 `/API/i` 这种宽泛正则会撞上它，断言就恒绿了。
   */
  const NO_KEY = "请先填写 API Key"
  const sent = () => screen.queryByText(NO_KEY) !== null

  it("★ 焦点在 textarea 里按 Ctrl+Enter 真的能发（没被「焦点在输入框就 return」挡掉）", () => {
    const ta = mountChat()
    expect(sent()).toBe(false)
    fireEvent.keyDown(ta, { key: "Enter", ctrlKey: true })
    expect(sent()).toBe(true)
  })

  it("★ 改绑 ai-send 后 Ctrl+Enter 失效、新键生效", () => {
    bindKeys({ "ai-send": "Ctrl+Alt+Enter" })
    const ta = mountChat()
    fireEvent.keyDown(ta, { key: "Enter", ctrlKey: true })
    expect(sent()).toBe(false)
    fireEvent.keyDown(ta, { key: "Enter", ctrlKey: true, altKey: true })
    expect(sent()).toBe(true)
  })

  it("裸回车不发送（没绑定就不触发）", () => {
    const ta = mountChat()
    fireEvent.keyDown(ta, { key: "Enter" })
    expect(sent()).toBe(false)
  })

  it("Command+Enter（macOS）同样能发", () => {
    const ta = mountChat()
    fireEvent.keyDown(ta, { key: "Enter", metaKey: true })
    expect(sent()).toBe(true)
  })
})
