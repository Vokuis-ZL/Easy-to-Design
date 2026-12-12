/**
 * CollabPanel 的结构契约。
 *
 *  为什么全 mock 掉 `@tauri-apps/api/*`：那一层没有 socket，只有 `invoke`
 * 与 `listen`（AGENTS.md 不变量 6）。真连房间要两台机器，不是组件测试该干的事。
 * 这里要证明的是**界面**：必填校验拦住了、房间逐条列出、房主才看得到管理控件、
 * 中继消息落进了操作流。
 *
 *  为什么注入一个「`t` 原样返回键」的 g11n context：`collab.*` 的词条由
 * `src/locales/*` 拥有，而这份测试要断言的是**结构与命令**，不是文案。
 * 词条被改写时这些断言不该跟着红。
 */
import { beforeEach, describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { CollabPanel } from "./CollabPanel"
import { G11nContext } from "../g11n-context"

const core = vi.hoisted(() => ({ invoke: vi.fn(), listen: vi.fn() }))

vi.mock("@tauri-apps/api/core", () => ({ invoke: core.invoke }))
vi.mock("@tauri-apps/api/event", () => ({ listen: core.listen }))

const IDLE = { hosting: false, joined: false, role: "viewer", info: null, members: [] }

/** 房主视角的 `collab_state()`：房间里只有远端房客（Rust 的 peers 不含自己） */
const HOSTING_STATE = {
  hosting: true,
  joined: false,
  role: "owner",
  info: { name: "评审间", desc: "周一评审", host: "192.168.1.9", port: 5123, locked: true, members: 2 },
  members: [
    { id: "c1", name: "ann", role: "editor", editing: "p-home" },
    { id: "c2", name: "bob", role: "viewer", editing: "" },
  ],
}

const JOINED_STATE = { ...IDLE, joined: true }

const ROOMS = [
  { name: "评审间", desc: "周一评审", host: "192.168.1.9", port: 5123, locked: true, members: 2 },
  { name: "草稿", desc: "", host: "192.168.1.20", port: 6001, locked: false, members: 1 },
]

const WELCOME = { t: "welcome", id: "c9", role: "viewer", seq: 4, room: ROOMS[0] }

let emit: (m: unknown) => void

beforeEach(() => {
  core.invoke.mockReset()
  core.listen.mockReset()
  emit = () => {}
  core.listen.mockImplementation((_name: string, cb: (e: { payload: unknown }) => void) => {
    emit = (m: unknown) => cb({ payload: m })
    return Promise.resolve(() => {})
  })
})

/** 渲染并等首屏的 `collabState()` 落地（不落地会闪一下未连接态） */
async function open(state: unknown = IDLE, onClose = () => {}) {
  core.invoke.mockImplementation((cmd: string) => Promise.resolve(cmd === "collab_state" ? state : undefined))
  render(
    <G11nContext.Provider value={{ locale: "zh", setLocale: () => {}, t: (k) => k }}>
      <CollabPanel onClose={onClose} />
    </G11nContext.Provider>,
  )
  await waitFor(() => expect(core.invoke).toHaveBeenCalledWith("collab_state"))
}

/** 让 `collab_discover` 回固定房间表 */
function discoverRooms(rooms: unknown[] = ROOMS) {
  core.invoke.mockImplementation((cmd: string) =>
    Promise.resolve(cmd === "collab_discover" ? rooms : undefined),
  )
}

describe("CollabPanel · 未连接", () => {
  it("建房：房间名称必填，空名不建房", async () => {
    await open()
    fireEvent.click(screen.getByRole("button", { name: "collab.startHost" }))
    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "collab.roomNameRequired")
    expect(core.invoke).not.toHaveBeenCalledWith("collab_host", expect.anything())
  })

  it("建房：只有空格的房间名同样算空", async () => {
    await open()
    fireEvent.change(screen.getByLabelText("collab.roomName"), { target: { value: "   " } })
    fireEvent.click(screen.getByRole("button", { name: "collab.startHost" }))
    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "collab.roomNameRequired")
  })

  it("建房：填了名称 → collab_host 收到 name/description/password，密码可留空", async () => {
    await open()
    fireEvent.change(screen.getByLabelText("collab.nickname"), { target: { value: "我" } })
    fireEvent.change(screen.getByLabelText("collab.roomName"), { target: { value: "评审间" } })
    fireEvent.change(screen.getByLabelText("collab.password"), { target: { value: "" } })
    fireEvent.click(screen.getByRole("button", { name: "collab.startHost" }))

    await waitFor(() =>
      expect(core.invoke).toHaveBeenCalledWith("collab_host", {
        name: "评审间",
        description: "",
        password: "",
      }),
    )
  })

  it("搜索：发现到的房间逐条渲染，加锁的带 🔒 且多一个密码框", async () => {
    await open()
    discoverRooms()
    fireEvent.click(screen.getByRole("button", { name: "collab.discover" }))

    const list = await screen.findAllByTestId("collab-room")
    expect(list).toHaveLength(ROOMS.length)
    expect(list[0].textContent).toContain("评审间")
    expect(list[0].textContent).toContain("192.168.1.9:5123")
    expect(within(list[0]).getByTitle("collab.locked").textContent).toBe("🔒")
    expect(within(list[1]).queryByTitle("collab.locked")).toBeNull()
    expect(within(list[0]).getByLabelText("collab.passwordRequired")).toBeTruthy()
    expect(within(list[1]).queryByLabelText("collab.passwordRequired")).toBeNull()
  })

  it("搜索期间有一条「搜索中」，动画用的是基线那个 shimmer（不再造一个）", async () => {
    await open()
    let release: (v: unknown[]) => void = () => {}
    core.invoke.mockImplementation((cmd: string) =>
      cmd === "collab_discover" ? new Promise((r) => (release = r)) : Promise.resolve(undefined),
    )
    fireEvent.click(screen.getByRole("button", { name: "collab.discover" }))
    await waitFor(() => expect(core.invoke).toHaveBeenCalledWith("collab_discover", { timeoutMs: 1200 }))

    const scan = await screen.findByText("collab.discovering")
    expect(scan.className).toContain("etd-anim-shimmer")
    await act(async () => release(ROOMS))
    await waitFor(() => expect(screen.queryByText("collab.discovering")).toBeNull())
  })

  it("加入：锁着的房间把密码一起带上，昵称空着时退回 guest", async () => {
    await open()
    discoverRooms()
    fireEvent.click(screen.getByRole("button", { name: "collab.discover" }))
    const list = await screen.findAllByTestId("collab-room")

    fireEvent.change(within(list[0]).getByLabelText("collab.passwordRequired"), {
      target: { value: "s3cret" },
    })
    fireEvent.click(within(list[0]).getByRole("button", { name: "collab.join" }))

    await waitFor(() =>
      expect(core.invoke).toHaveBeenCalledWith("collab_join", {
        host: "192.168.1.9",
        port: 5123,
        password: "s3cret",
        name: "guest",
      }),
    )
  })
})

describe("CollabPanel · 已连接", () => {
  it("房主看到角色下拉与踢出，改角色 / 踢人各发一条对应消息", async () => {
    await open(HOSTING_STATE)

    const rows = await screen.findAllByTestId("collab-member")
    expect(rows).toHaveLength(2)
    expect(rows[0].textContent).toContain("ann")
    expect(rows[0].textContent).toContain("collab.editing")

    const selects = screen.getAllByLabelText("collab.role")
    expect(selects).toHaveLength(2)
    fireEvent.change(selects[1], { target: { value: "editor" } })
    await waitFor(() =>
      expect(core.invoke).toHaveBeenCalledWith("collab_send", {
        payload: JSON.stringify({ t: "role", target: "c2", role: "editor" }),
      }),
    )

    fireEvent.click(screen.getAllByLabelText("collab.kick")[0])
    await waitFor(() =>
      expect(core.invoke).toHaveBeenCalledWith("collab_send", {
        payload: JSON.stringify({ t: "kick", target: "c1" }),
      }),
    )
  })

  it("房客看不到角色下拉与踢出（管理动作只给房主）", async () => {
    await open(JOINED_STATE)
    //  必须先让**成员表非空**：房客收得到 members（Rust 在握手时推一次，
    // 之后每次 announce 都推）。成员表空着的时候控件根本不渲染，
    // 那条断言会恒绿 —— 它证明不了门控。
    await act(async () => void emit(WELCOME))
    await act(async () =>
      void emit({ t: "members", members: [{ id: "c1", name: "ann", role: "editor", editing: "p-home" }] }),
    )
    const rows = await screen.findAllByTestId("collab-member")
    expect(rows).toHaveLength(1)

    expect(screen.queryByLabelText("collab.role")).toBeNull()
    expect(screen.queryByLabelText("collab.kick")).toBeNull()
  })

  it("patch 消息进操作流，谁 · 什么时候 · 做了什么 · 哪一页", async () => {
    await open(HOSTING_STATE)
    await act(async () =>
      void emit({ t: "patch", seq: 12, from: "c1", fromName: "ann", page: "p-home", pages: [{ id: "p-home" }] }),
    )

    const row = within(await screen.findByTestId("collab-ops")).getByText("ann").closest("li") as HTMLElement
    expect(row.textContent).toContain("collab.op.patch")
    expect(row.textContent).toContain("p-home")
    expect(row.textContent).toMatch(/\d\d:\d\d:\d\d/)
  })

  it("中继没有可辨认的页面时留空，而不是打出 [object Object]", async () => {
    await open(HOSTING_STATE)
    await act(async () => void emit({ t: "act", seq: 13, from: "c2", fromName: "bob", what: "undo" }))
    const row = within(await screen.findByTestId("collab-ops")).getByText("bob").closest("li") as HTMLElement
    expect(row.textContent).toContain("collab.op.act")
    expect(row.textContent).not.toContain("[object Object]")
  })

  it("最新在最上面；清空会真的清掉", async () => {
    await open(HOSTING_STATE)
    for (const [seq, who] of [
      [1, "ann"],
      [2, "bob"],
    ] as const) {
      await act(async () => void emit({ t: "patch", seq, from: "c" + seq, fromName: who, page: "p" + seq }))
    }
    const ops = await screen.findByTestId("collab-ops")
    expect((ops.firstElementChild as HTMLElement).textContent).toContain("bob")

    fireEvent.click(screen.getByRole("button", { name: "collab.clear" }))
    await waitFor(() => expect(screen.queryByTestId("collab-ops")).toBeNull())
  })

  it("暂停接收：期间的条目被攒着，恢复时按时间顺序补回去（不丢）", async () => {
    await open(HOSTING_STATE)
    // 名字特意用「迟到的」：成员表里已有 ann / bob，撞名会让人以为暂停没生效
    await act(async () => void emit({ t: "patch", seq: 1, from: "c1", fromName: "ann", page: "p1" }))
    fireEvent.click(screen.getByRole("button", { name: "collab.pause" }))
    await act(async () => void emit({ t: "patch", seq: 2, from: "c2", fromName: "迟到的", page: "p2" }))
    expect(screen.queryByText("迟到的")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "collab.resume" }))
    const rows = within(await screen.findByTestId("collab-ops")).getAllByRole("listitem")
    expect(rows[0].textContent).toContain("迟到的")
    expect(rows[1].textContent).toContain("ann")
  })

  it("members 消息刷新成员表", async () => {
    await open(HOSTING_STATE)
    await act(async () =>
      void emit({ t: "members", members: [{ id: "c1", name: "ann", role: "viewer", editing: "p-x" }] }),
    )
    await waitFor(async () => expect(await screen.findAllByTestId("collab-member")).toHaveLength(1))
    expect(screen.getByTestId("collab-member").textContent).toContain("viewer")
  })

  it("被踢 → 回到未连接态并说清原因，底部按钮消失", async () => {
    await open(JOINED_STATE)
    await act(async () => void emit({ t: "kicked", by: "host" }))
    expect((await screen.findByRole("alert")).textContent).toBe("collab.kicked")
    expect(screen.queryByRole("button", { name: "collab.leave" })).toBeNull()
    expect(screen.getByRole("button", { name: "collab.discover" })).toBeTruthy()
  })

  it("密码不对 → 同样回到未连接态", async () => {
    await open(JOINED_STATE)
    await act(async () => void emit({ t: "denied", reason: "password" }))
    expect((await screen.findByRole("alert")).textContent).toBe("collab.wrongPassword")
  })

  it("底部按钮按身份给：房主停止房间 / 房客离开房间", async () => {
    await open(HOSTING_STATE)
    fireEvent.click(screen.getByRole("button", { name: "collab.stopRoom" }))
    await waitFor(() => expect(core.invoke).toHaveBeenCalledWith("collab_stop_host"))

    await open(JOINED_STATE)
    await act(async () => void emit(WELCOME))
    fireEvent.click(await screen.findByRole("button", { name: "collab.leave" }))
    await waitFor(() => expect(core.invoke).toHaveBeenCalledWith("collab_leave"))
  })

  it("关闭按钮走 onClose", async () => {
    const onClose = vi.fn()
    await open(IDLE, onClose)
    fireEvent.click(screen.getByRole("button", { name: "collab.close" }))
    expect(onClose).toHaveBeenCalled()
  })
})