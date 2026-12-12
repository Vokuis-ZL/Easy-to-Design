import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { Launcher } from "./Launcher"
import { G11nProvider } from "./G11n"
import { ToastProvider } from "./Toast"
import { StoreProvider } from "../store"
import { useStore } from "../store/context"
import { Boot } from "./Boot"
import {
  MAX_OPEN_TABS,
  createProject,
  listProjects,
  readProjectDoc,
  type ProjectMeta,
} from "../lib/workspace"

// `App` is the whole editor; the cap logic under test lives in `Boot`, so the editor is
// stubbed. Without this every Boot spec would drag in the canvas, the library chunk and
// the six exporters.
vi.mock("../App", () => ({ default: () => <div data-testid="app" /> }))

/** Flips `migrateLegacyDocs` into a hard failure for one spec. */
const native = vi.hoisted(() => ({ migrateFails: false }))
vi.mock("../lib/workspace", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../lib/workspace")>()
  return {
    ...actual,
    migrateLegacyDocs: () =>
      native.migrateFails ? Promise.reject(new Error("EACCES")) : actual.migrateLegacyDocs(),
  }
})

beforeEach(() => {
  native.migrateFails = false
})

/** 语言一栏的文案来自已存在的 `export.*` 键，所以这里断言的是用户真会看到的字 */
const LANG = { react: "React", web: "纯 HTML/CSS", android: "Android Compose", flutter: "Flutter" } as const

/**
 *  这些断言**曾经**写的是键名本身（`S.empty`），靠 `t()` 在词典缺键时
 * 回落到键来通过。四语词典补齐之后 DOM 里渲染的是中文，断言就再也匹配不上 ——
 * 那批测试当时断言的是「还没写文案」这个中间状态，不是界面。
 * 现在断言真实文案：`t()` 有 bug（回落到键、或者键查错了）会被立刻抓住。
 */
const S = {
  empty: "还没有项目",
  emptyHint: "在电脑上新建一个项目，或从桌面 ETD-user 文件夹里打开一个",
  navNew: "新建",
  create: "创建项目",
  newTab: "打开其他项目",
  namePlaceholder: "例如：落地页 A",
  descPlaceholder: "这个项目是做什么的",
  nameRequired: "请填写项目名称",
} as const

/** 「创建项目」在页签条与空列表引导里都出现，用 landmark 把它定位到唯一的那一个 */
const toCreateView = () =>
  fireEvent.click(within(screen.getByRole("navigation")).getByRole("button", { name: S.navNew }))

describe("Launcher · 打开项目", () => {
  it("空工作区 → 引导 + 指向「创建项目」", async () => {
    render(
      <G11nProvider initial="zh">
        <Launcher onOpen={() => {}} />
      </G11nProvider>,
    )
    expect(await screen.findByText(S.empty)).toBeTruthy()
    expect(screen.getByText(S.emptyHint)).toBeTruthy()
    expect(screen.queryByRole("list")).toBeNull()
  })

  it("卡片给出图标/名称/描述/语言，点哪张就报哪个项目", async () => {
    const p = await createProject({ name: "结算页", description: "收银流程改版", language: "android", icon: "🚀" })
    const onOpen = vi.fn()
    render(
      <G11nProvider initial="zh">
        <Launcher onOpen={onOpen} />
      </G11nProvider>,
    )

    const card = await screen.findByRole("button", { name: /结算页/ })
    expect(card.textContent).toContain("收银流程改版")
    expect(card.textContent).toContain(LANG.android)
    expect(card.textContent).toContain("🚀")
    fireEvent.click(card)
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: p.id, name: "结算页" }))
  })
})

describe("Launcher · 创建项目", () => {
  it("名称必填：空名点创建只报错，不落盘", async () => {
    render(
      <G11nProvider initial="zh">
        <Launcher onOpen={vi.fn()} />
      </G11nProvider>,
    )
    await screen.findByText(S.empty)
    toCreateView()

    fireEvent.click(screen.getByRole("button", { name: S.create }))
    expect(await screen.findByRole("alert")).toHaveProperty("textContent", S.nameRequired)
    expect((await listProjects()).projects).toHaveLength(0)
  })

  it("名称只由空格组成同样算空 —— trim 之后没东西", async () => {
    render(
      <G11nProvider initial="zh">
        <Launcher onOpen={vi.fn()} />
      </G11nProvider>,
    )
    await screen.findByText(S.empty)
    toCreateView()
    fireEvent.change(screen.getByPlaceholderText(S.namePlaceholder), { target: { value: "   " } })
    fireEvent.click(screen.getByRole("button", { name: S.create }))
    expect(await screen.findByRole("alert")).toBeTruthy()
    expect((await listProjects()).projects).toHaveLength(0)
  })

  it("填了名称 + 描述 + 语言 + 图标 → 建出来并报给宿主，元数据跟着项目走", async () => {
    const onOpen = vi.fn()
    render(
      <G11nProvider initial="zh">
        <Launcher onOpen={onOpen} />
      </G11nProvider>,
    )
    await screen.findByText(S.empty)
    toCreateView()

    fireEvent.change(screen.getByPlaceholderText(S.namePlaceholder), { target: { value: "落地页 A" } })
    fireEvent.change(screen.getByPlaceholderText(S.descPlaceholder), { target: { value: "首屏实验" } })
    fireEvent.click(screen.getByRole("button", { name: LANG.flutter }))
    fireEvent.click(screen.getByRole("button", { name: "📱" }))
    fireEvent.click(screen.getByRole("button", { name: S.create }))

    await waitFor(() => expect(onOpen).toHaveBeenCalledTimes(1))
    expect(onOpen.mock.calls[0][0]).toMatchObject({
      name: "落地页 A",
      description: "首屏实验",
      language: "flutter",
      icon: "📱",
    })
    // 建完就回到列表，并且看得到新项目
    expect(await screen.findByRole("button", { name: /落地页 A/ })).toBeTruthy()
  })
it("名称框里回车 = 点「创建」（表单是真 form，不是 div + onClick）", async () => {
    const onOpen = vi.fn()
    render(
      <G11nProvider initial="zh">
        <Launcher onOpen={onOpen} />
      </G11nProvider>,
    )
    await screen.findByText(S.empty)
    toCreateView()
    fireEvent.change(screen.getByPlaceholderText(S.namePlaceholder), { target: { value: "回车项目" } })
    const form = screen.getByRole("button", { name: S.create }).closest("form")
    expect(form).not.toBeNull()
    fireEvent.submit(form as HTMLFormElement)
    await waitFor(() => expect(onOpen).toHaveBeenCalledTimes(1))
    expect((onOpen.mock.calls[0][0] as ProjectMeta).name).toBe("回车项目")
  })
})

/** 编辑探针：给当前文档加一屏，用来证明「关标签之前落过盘」而不是「关标签不删文件」 */
function EditProbe() {
  const { doc, setDoc } = useStore()
  return (
    <button
      type="button"
      data-testid="edit"
      onClick={() => setDoc({ ...doc, pages: [...doc.pages, { ...doc.pages[0], id: "edited-" + doc.pages.length }] })}
    >
      edit
    </button>
  )
}

describe("Boot · 启动", () => {
  const mountBoot = () =>
    render(
      <G11nProvider initial="zh">
        <ToastProvider>
          <StoreProvider>
            <Boot />
            <EditProbe />
          </StoreProvider>
        </ToastProvider>
      </G11nProvider>,
    )

  const toLauncher = () => fireEvent.click(screen.getByRole("button", { name: S.newTab }))

  it("启动页每次启动都出现，主界面此刻还没挂上", async () => {
    mountBoot()
    expect(await screen.findByText(S.empty)).toBeTruthy()
    expect(screen.queryByTestId("app")).toBeNull()
  })

  it("★ 迁移抛错不白屏：仍然走到启动页", async () => {
    native.migrateFails = true
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    try {
      mountBoot()
      expect(await screen.findByText(S.empty)).toBeTruthy()
      expect(screen.queryByTestId("app")).toBeNull()
      expect(warn).toHaveBeenCalled()
    } finally {
      warn.mockRestore()
    }
  })

  it("★ 超过 8 个标签：最旧的被关掉，而它关掉之前的改动已经在磁盘上", async () => {
    const made: ProjectMeta[] = []
    for (let i = 1; i <= MAX_OPEN_TABS + 1; i++) made.push(await createProject({ name: "P" + i }))

    mountBoot()
    await screen.findByText(S.empty)

    const clicked: ProjectMeta[] = []
    let pagesBeforeEdit = 0
    for (let i = 0; i <= MAX_OPEN_TABS; i++) {
      // 列表按 updatedAt 倒序，不保证顺序；按名字挑还没点过的那张。
      const next = made.find((m) => !clicked.some((c) => c.id === m.id)) as ProjectMeta
      clicked.push(next)

      fireEvent.click(await screen.findByTitle(next.name))
      await screen.findByTestId("app")

      if (i === 0) {
        pagesBeforeEdit = (await readProjectDoc(next.id))!.doc.pages.length
        fireEvent.click(screen.getByTestId("edit"))
      }
      if (i < MAX_OPEN_TABS) toLauncher()
    }

    const open = screen.getAllByRole("tab").map((x) => within(x).getByText(/^P\d$/).textContent)
    expect(open.length).toBe(MAX_OPEN_TABS)
    // 最旧的（第一个点开的）已经从标签栏消失
    expect(open).not.toContain(clicked[0].name)

    // 而它被关掉之前的那次编辑，确实写进了它自己的工程文件。
    const evicted = await readProjectDoc(clicked[0].id)
    expect(evicted).not.toBeNull()
    expect(evicted!.doc.pages.length).toBe(pagesBeforeEdit + 1)
  })
})