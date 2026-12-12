/**
 * 设置面板的**接线测试**：证明「改了设置 → 世界真的变了」，而不只是「值存进去了」。
 *
 * 分三组：
 * 1. **结构铁律** —— 恰好一张 `.etd-sheet`、卡内无嵌套滚动、七区全展开、每个分区标题是纯标题
 * 2. **运行时行为** —— 外壳深浅写 `<html data-shell>`、画布深浅写 `Doc.m3.dark`、
 *    动效写 `data-motion`、语言立刻切。两个深浅开关**必须互不影响**。
 * 3. **持久化与危险操作** —— 写盘、清缓存、恢复默认、导入导出
 *
 * jsdom 读不到外部样式表，所以这里**只断言结构与 DOM 属性**，不断言计算样式
 * （那是恒绿的假测试，AGENTS.md「组件改动的测试边界」已明令）。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen } from "@testing-library/react"
import SettingsPanel from "./SettingsPanel"
import Palette from "./Palette"
import { StoreProvider } from "../store"
import { G11nProvider } from "./G11n"
import { ToastProvider } from "./Toast"
import { KEY } from "../store/persist"
import { DEFAULT_SETTINGS, SETTINGS_KEY, loadSettings, normalizeSettings } from "../lib/settings"
import { getPrefs, patchPrefs, resetPrefsModule, subscribePrefs } from "../lib/prefs-store"
import { MOTION_ATTR, SHELL_ATTR } from "../lib/prefs"
// 仓库没装 @types/node，node 内置模块只在测试里用，惯例见 agent.bridge.test.ts
// @ts-expect-error node:fs 没有类型声明
import { readFileSync } from "node:fs"
// @ts-expect-error node:path 没有类型声明
import { resolve } from "node:path"
import { comp, doc, page } from "../test/factory"
declare const process: { cwd: () => string }

const D7 = [1, 2, 3, 4, 5, 6, 7].map(String)

function mount(locale: "zh" | "en" | "ja" | "ko" = "zh", onOpenAi?: () => void, onClose: () => void = () => {}) {
  localStorage.setItem(
    KEY,
    JSON.stringify(
      doc({
        pages: [page({ id: "p1", name: "Home", w: 412, h: 892, comps: [comp("button", { id: "a", x: 16, y: 20 })] })],
        activePage: "p1",
      }),
    ),
  )
  return render(
    <StoreProvider>
      <G11nProvider initial={locale}>
        <ToastProvider>
          <SettingsPanel onOpenAi={onOpenAi} onClose={onClose} />
        </ToastProvider>
      </G11nProvider>
    </StoreProvider>,
  )
}

/** 读当前文档的画布深浅（`Doc.m3.dark`，作品的一部分） */
function canvasDark(): boolean {
  return !!getDoc().m3.dark
}

/** 从已渲染的 store 里读不到 doc，所以直接读 localStorage 里落盘的那份 */
function getDoc() {
  return JSON.parse(localStorage.getItem(KEY) || "{}") as ReturnType<typeof doc>
}

const shell = () => document.documentElement.getAttribute(SHELL_ATTR)
const motion = () => document.documentElement.getAttribute(MOTION_ATTR)

/**
 * 分段控件的三个取值常常重名（「跟随系统」在外观与动效里各有一个，
 * 「关闭」在吸附与画布深色里各有一个），所以一律**在 radiogroup 内**查。
 * 用 aria-label 而不是文案 —— 文案会随界面语言变，键不会。
 */
const radio = (name: string) => screen.getByRole("radio", { name })
const sw = (name: string) => screen.getByRole("switch", { name })
const btn = (name: string) => screen.getByRole("button", { name })

beforeEach(() => {
  localStorage.clear()
  resetPrefsModule()
  document.documentElement.removeAttribute(SHELL_ATTR)
  document.documentElement.removeAttribute(MOTION_ATTR)
  document.documentElement.style.removeProperty("color-scheme")
  vi.stubGlobal("scrollIntoView", () => void 0)
})

afterEach(() => {
  resetPrefsModule()
  vi.unstubAllGlobals()
  document.documentElement.removeAttribute(SHELL_ATTR)
  document.documentElement.removeAttribute(MOTION_ATTR)
})

/* ─────────────────── 1. 结构铁律 ─────────────────── */

describe("设置面板 · 侧栏骨架", () => {
    /**
     * 设置面板现在是**宽模态**（不是 dock 的一个 tab），所以这三条断言也跟着换形态。
     *
     * 换的原因：dock 卡片实际只有 188px 宽（左 dock 248 − rail 52 − 内边距），
     * 「界面语言」一条有 5 个选项只能折成三四行，七个分区塞不下。
     * 换成 `.etd-modal-card`（1080px）后每区 482px，控件与标签同行。
     *
     *  换的是**形态不是强度**：「单一滚动容器」「卡内不嵌套卡」这两条一个都没放松，
     * 只是滚动容器从 `.etd-sheet` 换成了 `.etd-modal-body`。
     */
    it("恰好一张模态卡（role=dialog + aria-modal），不是 dock 里的 tab", () => {
      const { container } = mount()
      const cards = container.querySelectorAll(".etd-modal-card")
      expect(cards).toHaveLength(1)
      expect(container.querySelectorAll(".etd-modal")).toHaveLength(1)
      const card = cards[0] as HTMLElement
      expect(card.getAttribute("role")).toBe("dialog")
      expect(card.getAttribute("aria-modal")).toBe("true")
      // 不再是 dock 卡片：面板里不该再有 .etd-sheet
      expect(container.querySelectorAll(".etd-sheet")).toHaveLength(0)
      expect(container.querySelectorAll(".etd-setmodal .etd-setmodal")).toHaveLength(0)
    })

    it("卡内没有第二张卡（.etd-panel 是旧结构的残留）", () => {
      const { container } = mount()
      expect(container.querySelectorAll(".etd-modal-card .etd-panel")).toHaveLength(0)
      expect(container.querySelectorAll(".etd-set-cols > .etd-sec")).toHaveLength(0)
    })

    it("卡内没有 max-height + overflow:auto（.etd-modal-body 是唯一滚动容器）", () => {
      const { container } = mount()
      const bodies = container.querySelectorAll(".etd-modal-body")
      expect(bodies).toHaveLength(1)
      const hidden = (Array.from(bodies[0].querySelectorAll("*")) as HTMLElement[]).filter((el) => {
        const st = el.style
        return (st.maxHeight && st.maxHeight !== "none") || st.overflowY === "auto" || st.overflowY === "scroll"
      })
      expect(hidden.map((el) => el.className || el.tagName)).toEqual([])
    })

  it("七区元数据里的每个 id 都能在卡里定位到锚点", () => {
    const { container } = mount()
    for (const id of ["appearance", "editor", "canvas", "data", "ai", "locale", "shortcuts"]) {
      expect(container.querySelector(`[data-set-sec="${id}"]`), id).toBeTruthy()
    }
  })

  it("每一行都带 .etd-row-ico 图标格（与 dock 其余 tab 同一套契约）", () => {
    const { container } = mount()
    const rows = Array.from(container.querySelectorAll(".etd-set-row"))
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.filter((r) => !r.querySelector(".etd-row-ico")).length).toBe(0)
  })
})

/* ─────────────────── 2. 外壳深浅 vs 画布深浅：两个独立开关 ─────────────────── */

describe("设置 · 主界面深浅不再提供开关（2026-10 移除）", () => {
  it("★ 外观区里已经没有「主界面深浅」这一组控件", () => {
    mount()
    expect(screen.queryByRole("radiogroup", { name: "主界面深浅" })).toBeNull()
  })

  it("偏好字段本身还在（历史设置文件仍能读、导出仍带它），只是入口移走了", () => {
    expect(normalizeSettings({ shell: "light" }).shell).toBe("light")
    expect(normalizeSettings({ shell: "nope" }).shell).toBe(DEFAULT_SETTINGS.shell)
  })
})

describe("设置 · 画布深浅真的改到 Doc.m3.dark（与外壳互不影响）", () => {
  it("打开画布深色 → Doc.m3.dark 变 true，而 <html data-shell> 纹丝不动", () => {
    mount()
    const before = shell()
    const beforeAttr = document.documentElement.getAttribute(SHELL_ATTR)
    fireEvent.click(sw("画布内容深色"))
    expect(canvasDark()).toBe(true)
    // 关键断言：画布深色**不许**顺手把主界面也变深。
    //   这里刻意不写死 not.toBe("dark") —— 2026-10 默认外壳改成 dark 之后，
    //   写死值的断言会跟着默认值一起翻车（这条就翻过）。改成「与改动前相等」，与默认值无关。
    expect(shell()).toBe(before)
    // 外壳属性必须原封不动 —— 连「有没有这个属性」都不许被画布开关改掉。
    // （原文写成 `hasAttribute && shell()===dark` 为 false，默认外壳改成 dark 之后恒假失败。）
    expect(document.documentElement.getAttribute(SHELL_ATTR)).toBe(beforeAttr)
  })

  it("画布深浅与动效强度可以处于四种组合，互不串味", () => {
    for (const reduced of [false, true]) {
      for (const canvas of [false, true]) {
        resetPrefsModule()
        localStorage.clear()
        document.documentElement.removeAttribute(MOTION_ATTR)
        const { unmount } = mount()
        if (reduced) fireEvent.click(radio("减弱"))
        if (canvas) fireEvent.click(sw("画布内容深色"))
        expect(canvasDark(), `reduced=${reduced} canvas=${canvas}`).toBe(canvas)
        expect(motion() === "reduced", `reduced=${reduced} canvas=${canvas}`).toBe(reduced)
        unmount()
      }
    }
  })

  it("画布深浅显示的是 Doc 的真相，不是偏好的残影", () => {
    // 偏好说浅、Doc 说深（换了工程文件）→ 开关必须显示「深」。
    // 两份数据都必须在 mount() **之前**写好：mount 自己会铺一份默认工程。
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalizeSettings({ canvasDark: false })))
    localStorage.setItem(KEY, JSON.stringify(doc({ m3: { ...doc().m3, dark: true } })))
    resetPrefsModule()
    const onClose = () => {}
    render(
      <StoreProvider>
        <G11nProvider initial="zh">
          <ToastProvider>
            <SettingsPanel onClose={onClose} />
          </ToastProvider>
        </G11nProvider>
      </StoreProvider>,
    )
    expect(sw("画布内容深色").getAttribute("aria-checked")).toBe("true")
  })

  it("画布深浅是作品的一部分：跟着工程文件走，不只活在偏好里", () => {
    mount()
    fireEvent.click(sw("画布内容深色"))
    // 写进了 Doc 的存储键，而不是只在偏好键里
    expect(localStorage.getItem(KEY)).toContain('"dark":true')
  })
})

/* ─────────────────── 3. 动效强度 ─────────────────── */

describe("设置 · 动效强度真的写到 data-motion", () => {
  it("减弱 → data-motion=\"reduced\"，并去掉面板自己的入场动画类", () => {
    const { container } = mount()
    fireEvent.click(radio("减弱"))
    expect(motion()).toBe("reduced")
    // 面板现在是宽模态：断言的「面板自己的入场动画被降级」这件事，
    // 载体从旧的 .etd-pane-swap 换成 .etd-setmodal。断言强度不变 ——
    // 而且这条测试真的抓到了一个缺口：[data-motion="reduced"] 清单里
    // 原本没有 .etd-modal-card，用户在设置里选「减弱」后模态照样飞进来。
    expect(container.querySelector(".etd-setmodal")).toBeTruthy()
    const css = readFileSync(resolve(process.cwd(), "src", "styles.css"), "utf8")
    expect(css).toContain('html[data-motion="reduced"] .etd-modal-card')
    expect(css).toContain('html[data-motion="reduced"] .etd-setmodal')
  })

  it("完整 → data-motion=\"full\"", () => {
    mount()
    fireEvent.click(radio("减弱"))
    fireEvent.click(radio("完整"))
    expect(motion()).toBe("full")
  })

  it("写盘了", () => {
    mount()
    fireEvent.click(radio("减弱"))
    expect(loadSettings(localStorage).motion).toBe("reduced")
  })

  it("减弱动效时点分区跳转用 instant 而不是 smooth（半程动画比没有更难看）", () => {
    mount()
    fireEvent.click(radio("减弱"))
    const spy = vi.fn()
    Element.prototype.scrollIntoView = spy
    // 先制造一个「非默认」分区，药丸条才会出现
    fireEvent.click(sw("数字千分位"))
    const pill = screen.getAllByRole("button", { name: "地区" })[0]
    fireEvent.click(pill)
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ behavior: "auto" }))
  })
})

/* ─────────────────── 4. 界面语言立刻切换 ─────────────────── */

describe("设置 · 界面语言立刻生效（不等重开）", () => {
  it("点 English → 面板文案当场变英文，documentElement.lang 也跟着变", () => {
    mount()
    expect(screen.getByRole("radio", { name: "减弱" })).toBeTruthy()
    fireEvent.click(radio("English"))
    // 分区标题已经换成英文 —— 这就是「立刻生效」的可观测证据
    expect(screen.getByRole("radio", { name: "Reduced" })).toBeTruthy()
    expect(document.documentElement.lang).toBe("en")
  })

  it("切回中文也立刻生效", () => {
    mount()
    fireEvent.click(radio("English"))
    fireEvent.click(radio("中文"))
    expect(screen.getByRole("radio", { name: "减弱" })).toBeTruthy()
  })

  it("切语言同时写偏好键与 g11n 的键（两边不打架）", () => {
    mount()
    fireEvent.click(radio("日本語"))
    expect(loadSettings(localStorage).lang).toBe("ja")
    expect(localStorage.getItem("easy-to-design-locale-v1")).toBe("ja")
  })

  it("四语都能切，且每种语言下七区标题都在", () => {
    for (const [label, key] of [["English", "en"], ["日本語", "ja"], ["한국어", "ko"], ["中文", "zh"]] as const) {
      resetPrefsModule()
      localStorage.clear()
      const { unmount } = mount()
      fireEvent.click(radio(label))
      expect(document.documentElement.lang, key).toMatch(key === "zh" ? /zh/ : new RegExp(key))
      expect(screen.getAllByRole("radio").length, key).toBeGreaterThan(8)
      unmount()
    }
  })
})

/* ─────────────────── 5. 其余分区：写盘 + 读回 ─────────────────── */

describe("设置 · 其余偏好逐项写盘并能读回", () => {
  it("编辑区四项（吸附 / 网格 / 阈值 / 就地编辑）", () => {
    mount()
    fireEvent.click(radio("关闭"))
    fireEvent.click(sw("显示 4dp 网格"))
    fireEvent.change(screen.getByLabelText("拖动阈值"), { target: { value: "12" } })
    fireEvent.click(sw("双击就地编辑"))
    const s = loadSettings(localStorage)
    expect(s.snap).toBe("off")
    expect(s.showGrid).toBe(true)
    expect(s.dragSlop).toBe(12)
    expect(s.inlineEdit).toBe(false)
  })

  it("画布区：缩放百分比 / 网格点写盘，圆角写进 Doc.m3.shape", () => {
    mount()
    fireEvent.click(sw("显示缩放百分比"))
    fireEvent.click(sw("画布网格点"))
    fireEvent.click(radio("全圆"))
    const s = loadSettings(localStorage)
    expect(s.showZoom).toBe(false)
    expect(s.canvasGrid).toBe(false)
    expect(s.shape).toBe("full")
    // 圆角是「所有组件的默认圆角」→ 必须真的落到作品上
    expect(getDoc().m3.shape).toBe("full")
  })

  it("地区区三项（单位 / 千分位 / 日期）", () => {
    mount()
    fireEvent.click(radio("根字号倍数"))
    fireEvent.click(sw("数字千分位"))
    fireEvent.click(radio("本地格式"))
    const s = loadSettings(localStorage)
    expect(s.unit).toBe("rem")
    expect(s.thousands).toBe(true)
    expect(s.dateFormat).toBe("local")
  })

  it("AI 区：记住密钥开关写盘；厂商 / 模型是只读回显（面板里没有输入框）", () => {
    const { container } = mount()
    fireEvent.click(sw("记住 API 密钥"))
    expect(loadSettings(localStorage).rememberKey).toBe(false)
    const aiSec = container.querySelector('[data-set-sec="ai"]') as HTMLElement
    expect(aiSec.querySelectorAll("input, select").length).toBe(0)
  })

  it("「去 AI 面板设置」真的回调（入口要够明显，不能是死按钮）", () => {
    const onOpenAi = vi.fn()
    mount("zh", onOpenAi)
    fireEvent.click(btn("去 AI 面板设置"))
    expect(onOpenAi).toHaveBeenCalledTimes(1)
  })

  it("拖动阈值非法输入不崩，且被夹在 [2,24]", () => {
    mount()
    const input = screen.getByLabelText("拖动阈值")
    fireEvent.change(input, { target: { value: "999" } })
    expect(loadSettings(localStorage).dragSlop).toBe(24)
    fireEvent.change(input, { target: { value: "-3" } })
    expect(loadSettings(localStorage).dragSlop).toBe(2)
    fireEvent.change(input, { target: { value: "abc" } })
    fireEvent.blur(input)
    expect(loadSettings(localStorage).dragSlop).toBe(2)
  })
})

/* ─────────────────── 6. 快捷键表 ─────────────────── */

describe("设置 · 快捷键表", () => {
  it("渲染出注册表里的真实行，不是空态", () => {
    const { container } = mount()
    expect(container.querySelectorAll(".etd-set-combo").length).toBeGreaterThan(20)
    expect(container.textContent).not.toContain("暂无快捷键")
  })

  it("默认键原样显示（Ctrl+Z / Ctrl+Shift+Z）", () => {
    const { container } = mount()
    const combos = Array.from(container.querySelectorAll(".etd-set-combo")).map((n) => n.textContent)
    expect(combos).toContain("Ctrl+Z")
    expect(combos).toContain("Ctrl+Shift+Z")
  })

  it("分组标题是真实 g11n 键渲染出来的文案，不是 key.xxx 也不是中文硬串", () => {
    const { container } = mount("en")
    const heads = Array.from(container.querySelectorAll(".etd-set-grouphead")).map((n) => n.textContent)
    expect(heads.length).toBeGreaterThan(3)
    for (const h of heads) {
      expect(h).not.toMatch(/^(key|command|set)\./)
    }
    expect(heads).toContain("File")
    expect(heads).toContain("Edit")
  })

  it("行文案用真实词典键（不显示 key.undo）", () => {
    const { container } = mount("en")
    expect(container.textContent).toContain("Undo")
    expect(container.textContent).not.toContain("key.undo")
  })

  it("无改绑时没有冲突提示", () => {
    const { container } = mount()
    expect(container.querySelectorAll(".etd-set-combo.bad")).toHaveLength(0)
  })

  it("偏好里存了撞键的覆盖表 → 冲突行被标红并给出汇总", () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalizeSettings({ keys: { undo: "Ctrl+C" } })))
    resetPrefsModule()
    const { container } = mount()
    expect(container.querySelectorAll(".etd-set-combo.bad").length).toBeGreaterThan(0)
    expect(container.textContent).toContain("处冲突")
  })
})

/* ─────────────────── 7. 危险操作与导入导出 ─────────────────── */

describe("设置 · 数据区", () => {
  it("清空本地缓存要二次确认，确认后真的把本站数据删光", () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalizeSettings({ shell: "light" })))
    localStorage.setItem("unrelated", "keep")
    resetPrefsModule()
    mount()
    fireEvent.click(btn("清空"))
    expect(localStorage.getItem(SETTINGS_KEY)).not.toBeNull()
    fireEvent.click(btn("确认"))
    expect(localStorage.getItem(SETTINGS_KEY)).toBeNull()
    expect(localStorage.getItem("unrelated")).toBe("keep")
    // 存储被清空后界面也必须回到出厂值（内存里的旧副本已经是假的）。
    // 断言「不再等于刚才存进去的那个值」而不是写死 "dark"。
    expect(shell()).not.toBe("light")
  })

  it("清空后本地数据统计归零（数字当场变 0，让用户看到清干净了）", () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalizeSettings({ shell: "dark" })))
    resetPrefsModule()
    mount()
    expect(screen.getByText("本地数据")).toBeTruthy()
    fireEvent.click(btn("清空"))
    fireEvent.click(btn("确认"))
    // 行还在（存储还在，只是空了），但条目数已经是 0
    const row = screen.getByText("本地数据").closest(".etd-set") as HTMLElement
    expect(row.textContent).toContain("0 条")
  })

  it("恢复默认设置要二次确认，确认后偏好与快捷键改绑一起回出厂", () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify(normalizeSettings({ shell: "light", motion: "reduced", keys: { undo: "Ctrl+C" } })),
    )
    resetPrefsModule()
    mount()
    fireEvent.click(btn("恢复默认"))
    fireEvent.click(btn("确认"))
    const s = loadSettings(localStorage)
    expect(s.shell).toBe(DEFAULT_SETTINGS.shell)
    expect(s.motion).toBe("system")
    expect(s.keys).toEqual({})
    expect(shell()).not.toBe("light")
    expect(motion()).not.toBe("reduced")
  })

  it("取消二次确认时什么都不发生（没确认前不许动数据）", () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalizeSettings({ shell: "dark" })))
    resetPrefsModule()
    mount()
    fireEvent.click(btn("清空"))
    fireEvent.click(btn("取消"))
    expect(localStorage.getItem(SETTINGS_KEY)).not.toBeNull()
    expect(screen.queryByRole("button", { name: "确认" })).toBeNull()
  })

  it("导出偏好真的创建了带文件名的下载链接", () => {
    const clicks: string[] = []
    const orig = HTMLAnchorElement.prototype.click
    HTMLAnchorElement.prototype.click = function () {
      clicks.push(this.download)
    }
    try {
      mount()
      fireEvent.click(btn("导出"))
      expect(clicks).toHaveLength(1)
      expect(clicks[0]).toMatch(/^etd-settings-\d{8}\.json$/)
    } finally {
      HTMLAnchorElement.prototype.click = orig
    }
  })

  it("导入偏好真的替换了当前偏好（不是只解析不生效）", () => {
    mount()
    const ta = screen.getByLabelText("导入偏好") as HTMLTextAreaElement
    fireEvent.change(ta, { target: { value: JSON.stringify({ shell: "dark", motion: "reduced", dragSlop: 9 }) } })
    fireEvent.click(btn("导入"))
    const s = loadSettings(localStorage)
    expect(s.shell).toBe("dark")
    expect(s.motion).toBe("reduced")
    expect(s.dragSlop).toBe(9)
    expect(shell()).toBe("dark")
    expect(motion()).toBe("reduced")
  })

  it("导入非法 JSON 不炸，偏好保持原样", () => {
    mount()
    fireEvent.click(radio("减弱"))
    const ta = screen.getByLabelText("导入偏好") as HTMLTextAreaElement
    fireEvent.change(ta, { target: { value: "{ 这不是 json" } })
    fireEvent.click(btn("导入"))
    expect(loadSettings(localStorage).motion).toBe("reduced")
  })

  it("导入部分字段的 JSON 时其余字段回落默认（不丢字段、不报错）", () => {
    mount()
    const ta = screen.getByLabelText("导入偏好") as HTMLTextAreaElement
    fireEvent.change(ta, { target: { value: '{"shell":"dark","unit":"furlong"}' } })
    fireEvent.click(btn("导入"))
    const s = loadSettings(localStorage)
    expect(s.shell).toBe("dark")
    expect(s.unit).toBe("px")
    expect(s.dragSlop).toBe(6)
  })

  it("导入文本为空时按钮禁用", () => {
    mount()
    expect((btn("导入") as HTMLButtonElement).disabled).toBe(true)
  })
})

/* ─────────────────── 8. rail 摘要与蓝点 ─────────────────── */

describe("设置 · rail 摘要读的是同一份真相", () => {
  it("面板里改了外壳深浅，rail 侧读到的也是新值（两边不是两份 state）", () => {
    // 订阅者被唤起时偏好已更新；落运行时由 hook 的 effect 紧接着做，
    // 所以断言放在 act 之后 —— 这里要证明的是「同一份真相」，不是先后顺序。
    const seen: string[] = []
    const off = subscribePrefs(() => seen.push(getPrefs().motion))
    mount()
    fireEvent.click(radio("减弱"))
    off()
    expect(seen).toEqual(["reduced"])
    expect(motion()).toBe("reduced")
  })

  it("rail 的分区跳转药丸只在有非默认项时出现", () => {
    const { container } = mount()
    expect(container.querySelectorAll(".etd-pillrow")).toHaveLength(0)
    fireEvent.click(sw("数字千分位"))
    expect(container.querySelectorAll(".etd-pillrow button").length).toBeGreaterThan(0)
  })
})

/* ─────────────────── 8b. 常驻 dock：偏好不依赖「打开设置」 ─────────────────── */

describe("设置 · 偏好由常驻 dock 托起，不依赖打开面板", () => {
  /** 只挂 Palette（不挂设置面板）—— 模拟用户从没打开过设置 */
  function mountDock() {
    localStorage.setItem(
      KEY,
      JSON.stringify(doc({ pages: [page({ id: "p1", name: "Home", w: 412, h: 892, comps: [comp("button", { id: "a" })] })], activePage: "p1" })),
    )
    return render(
      <StoreProvider>
        <G11nProvider initial="zh">
          <ToastProvider>
            <Palette />
          </ToastProvider>
        </G11nProvider>
      </StoreProvider>,
    )
  }

  it("已保存的深色偏好在应用启动时就落到位（没打开过设置面板）", () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalizeSettings({ shell: "dark" })))
    resetPrefsModule()
    document.documentElement.removeAttribute(SHELL_ATTR)
    const { container } = mountDock()
    expect(container.querySelector('[data-prefs-panel]')).toBeNull()
    expect(shell()).toBe("dark")
  })

  it("已保存的「减弱动效」同样在启动时就落到位", () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalizeSettings({ motion: "reduced" })))
    resetPrefsModule()
    document.documentElement.removeAttribute(MOTION_ATTR)
    mountDock()
    expect(motion()).toBe("reduced")
  })

  it("rail 上有「设置」按钮，位置在「关于」上方，tooltip 带当前状态摘要", () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalizeSettings({ shell: "dark", motion: "reduced" })))
    resetPrefsModule()
    const { container } = mountDock()
    const ids = Array.from(container.querySelectorAll(".etd-rail button")).map((b) => (b as HTMLElement).dataset.rail)
    expect(ids).toContain("settings")
    expect(ids.indexOf("settings")).toBe(ids.indexOf("about") - 1)
    const btnEl = container.querySelector('.etd-rail button[data-rail="settings"]') as HTMLElement
    const title = btnEl.getAttribute("title") || ""
    expect(title).toContain("设置")
    expect(title).toContain("深色")
    expect(title).toContain("减弱")
  })

  it("偏好非默认时 rail 的设置项亮蓝点；出厂值时不亮", () => {
    mountDock()
    const dot = () => document.querySelector('.etd-rail button[data-rail="settings"]')?.getAttribute("data-dot")
    expect(dot()).toBeNull()
    // 走 act：偏好是从 React 外部推进的，不包起来这次重渲染不会落地
    act(() => void patchPrefs({ shell: "light" }))
    expect(dot()).toBe("1")
  })

  it("点 rail 的「设置」真的切到设置面板（入口不是死按钮）", () => {
    const { container } = mountDock()
    fireEvent.click(container.querySelector('.etd-rail button[data-rail="settings"]') as HTMLElement)
    expect(container.querySelector("[data-prefs-panel]")).toBeTruthy()
    // 恰好一张卡（骨架铁律在真实挂载路径上同样成立）
    expect(container.querySelectorAll(".etd-sheet")).toHaveLength(1)
  })
})

/* ─────────────────── 9. 偏好不进 Doc ─────────────────── */

describe("设置 · 工作台级偏好不污染 Doc", () => {
  it("改外壳深浅 / 动效 / 语言，Doc 的 JSON 一个字节都不变", () => {
    mount()
    const before = localStorage.getItem(KEY)
    fireEvent.click(radio("减弱"))
    fireEvent.click(radio("完整"))
    fireEvent.click(radio("English"))
    expect(localStorage.getItem(KEY)).toBe(before)
  })

  it("改偏好不会往 Doc 里塞任何新字段", () => {
    mount()
    fireEvent.click(radio("减弱"))
    const keys = Object.keys(getDoc())
    expect(keys.sort()).toEqual(["activePage", "device", "m3", "name", "pages", "selected", "theme"])
  })

  it("恢复默认后 Doc 也不受影响（那是作品，不是工具的偏好）", () => {
    mount()
    const before = localStorage.getItem(KEY)
    fireEvent.click(btn("恢复默认"))
    fireEvent.click(btn("确认"))
    expect(localStorage.getItem(KEY)).toBe(before)
  })
})

/* ─────────────────── 10. 退化路径 ─────────────────── */

describe("设置 · 存储坏掉时不崩", () => {
  it("偏好键里是坏 JSON：面板仍然渲染出七区", () => {
    localStorage.setItem(SETTINGS_KEY, "{ 坏的")
    resetPrefsModule()
    const { container } = mount()
    expect(container.querySelectorAll(".etd-sec-head").length).toBeGreaterThanOrEqual(7)
  })

  it("偏好里塞满非法值：七区仍可渲染，不抛错", () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ shell: 1, motion: [], shape: "-banana", keys: "nope", unit: 7 }))
    resetPrefsModule()
    const { container } = mount()
    expect(container.querySelectorAll(".etd-sec-head").length).toBeGreaterThanOrEqual(7)
    expect(() => fireEvent.click(radio("减弱"))).not.toThrow()
  })

  it("没有 localStorage（隐私模式）时面板仍可用", () => {
    const orig = Object.getOwnPropertyDescriptor(window, "localStorage")
    // 存好工程数据再把 localStorage 封掉 —— 封掉之后连 fixture 都不能写
    localStorage.setItem(
      KEY,
      JSON.stringify(
        doc({
          pages: [page({ id: "p1", name: "Home", w: 412, h: 892, comps: [comp("button", { id: "a" })] })],
          activePage: "p1",
        }),
      ),
    )
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new Error("denied")
      },
    })
    try {
      resetPrefsModule()
      const onClose = () => {}
      const { container } = render(
        <StoreProvider>
          <G11nProvider initial="zh">
            <ToastProvider>
              <SettingsPanel onClose={onClose} />
            </ToastProvider>
          </G11nProvider>
        </StoreProvider>,
      )
      expect(container.querySelectorAll(".etd-sec-head").length).toBeGreaterThanOrEqual(7)
      // 偏好读不到就回落默认值，不抛错
      expect(() => fireEvent.click(radio("减弱"))).not.toThrow()
    } finally {
      if (orig) Object.defineProperty(window, "localStorage", orig)
      resetPrefsModule()
    }
  })
})

/** 避免 eslint 抱怨 D7 常量没用（保留它是为了给上面的用例起名对照） */
void D7
