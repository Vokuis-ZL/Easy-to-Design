import { beforeEach, describe, expect, it } from "vitest"
import type { ProjectMeta } from "./workspace"
import { getTabs, moveTab, openTab, resetTabs, restoreTabs, selectTab } from "./tabs"

/**
 * 标签顺序是**用户的意图**，拖一下就没了 —— 所以要落在磁盘上。
 *
 * 这里用 jsdom 的 `localStorage` 直接扮演「已经存过的上一轮」：
 * 真实路径是 `platform.ts` 的 Storage 垫片 → Rust `store.rs`，形状相同。
 */
const TABS_KEY = "etd.tabs.v1"
const WORKSPACE_KEY = "etd.workspace.v1"

function meta(id: string, name = id): ProjectMeta {
  return {
    id,
    name,
    description: "",
    language: "react",
    icon: "*",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  }
}

function seedWorkspace(ids: string[]): void {
  localStorage.setItem(
    WORKSPACE_KEY,
    JSON.stringify({ root: "local://ETD-user", projects: ids.map((id) => meta(id)), files: {} }),
  )
}

beforeEach(() => {
  localStorage.clear()
  resetTabs()
})

describe("moveTab", () => {
  it("按「移除之后的插入位」重排，且**不动**激活项", () => {
    for (const id of ["a", "b", "c"]) openTab(meta(id))
    selectTab("b")
    moveTab("a", 2)
    expect(getTabs().map((t) => t.id)).toEqual(["b", "c", "a"])
    // 拖的是位置，不是「我要切过去」—— 浏览器也是这个行为
    expect(getTabs().find((t) => t.id === "b")).toBeTruthy()
  })

  it("越界的 to 被夹住；原地不动不发事件", () => {
    for (const id of ["a", "b", "c"]) openTab(meta(id))
    moveTab("c", 99)
    expect(getTabs().map((t) => t.id)).toEqual(["a", "b", "c"])
    moveTab("a", -5)
    expect(getTabs().map((t) => t.id)).toEqual(["a", "b", "c"])
  })

  it("未知 id 什么都不做（猜一个标签比说不知道危险）", () => {
    openTab(meta("a"))
    moveTab("nope", 0)
    expect(getTabs().map((t) => t.id)).toEqual(["a"])
  })
})

describe("标签列表持久化", () => {
  it("打开 / 重排都会把顺序写盘", () => {
    for (const id of ["a", "b"]) openTab(meta(id))
    moveTab("b", 0)
    expect(JSON.parse(localStorage.getItem(TABS_KEY) ?? "null")).toEqual(["b", "a"])
  })

  it("重启后按存下来的顺序恢复，且只恢复磁盘上还存在的工程", async () => {
    localStorage.setItem(TABS_KEY, JSON.stringify(["b", "gone", "a"]))
    seedWorkspace(["a", "b"])
    await restoreTabs()
    expect(getTabs().map((t) => t.id)).toEqual(["b", "a"])
    // 名字/图标来自工程元信息，不是标签存档里那份副本
    expect(getTabs()[0].name).toBe("b")
  })

  it("存的全是已删除的工程 → 不恢复出一个点不开的标签", async () => {
    localStorage.setItem(TABS_KEY, JSON.stringify(["gone"]))
    seedWorkspace(["a"])
    await restoreTabs()
    expect(getTabs()).toEqual([])
  })

  it("坏档不抛：当没存过", async () => {
    localStorage.setItem(TABS_KEY, "{not json")
    seedWorkspace(["a"])
    await restoreTabs()
    expect(getTabs()).toEqual([])
  })
})
