/**
 * 工作区层的测试。**不 mock 任何东西** —— jsdom 里 `isTauri()` 为假，所以这些
 * 断言跑的正是 localStorage 兜底实现的真实代码路径（真 Tauri 的那条在
 * `src-tauri/src/workspace.rs` 的 `#[cfg(test)]` 里逐条覆盖）。
 *
 * 覆盖的是「用户真的会经历的事」：建项目 → 列出 → 写文档 → 再读出来 →
 * 改元信息 → 备份 → 迁移老档。任何一条断了，启动页就会白屏或者丢作品。
 */
import { beforeEach, describe, expect, it } from "vitest"
import {
  DEFAULT_LANGUAGE,
  MAX_OPEN_TABS,
  PROJECT_ICONS,
  PROJECT_LANGUAGES,
  backupProject,
  createProject,
  listProjects,
  migrateLegacyDocs,
  readProjectDoc,
  readProjectFile,
  updateProjectMeta,
  writeProjectDoc,
  writeProjectFile,
} from "./workspace"
import { KEY as LEGACY_DOC_KEY, seed } from "../store/persist"

beforeEach(() => {
  localStorage.clear()
})

describe("常量 · 与单一真相对齐", () => {
  it("六个语言目标正好是 ir.ts 的六个 Platform", () => {
    expect(PROJECT_LANGUAGES).toHaveLength(6)
    expect([...PROJECT_LANGUAGES].sort()).toEqual(
      ["android", "flutter", "ios", "miniprogram", "react", "web"].sort(),
    )
    expect(PROJECT_LANGUAGES).toContain(DEFAULT_LANGUAGE)
  })

  it("标签上限与图标候选有明确边界", () => {
    // 8 是内存上限：每个标签是一整个 Doc + 撤销栈，画布还要按全部组件做布局。
    expect(MAX_OPEN_TABS).toBe(8)
    expect(PROJECT_ICONS.length).toBeGreaterThanOrEqual(8)
    expect(PROJECT_ICONS.length).toBeLessThanOrEqual(12)
    expect(new Set(PROJECT_ICONS).size).toBe(PROJECT_ICONS.length)
  })
})

describe("工程 · 建 / 列 / 读", () => {
  it("新建后立刻出现在列表里，且带一份能编辑的初始文档", async () => {
    const meta = await createProject({ name: "落地页 A", description: "首屏实验", icon: "🚀" })
    expect(meta.name).toBe("落地页 A")
    expect(meta.icon).toBe("🚀")
    expect(meta.language).toBe(DEFAULT_LANGUAGE)

    const { projects } = await listProjects()
    expect(projects.map((p) => p.id)).toEqual([meta.id])

    // 关键：新建出来的工程必须能直接打开，而不是「有一个空文档等着你从零开始」。
    const got = await readProjectDoc(meta.id)
    expect(got).not.toBeNull()
    expect(got!.meta.name).toBe("落地页 A")
    expect(got!.doc.pages.length).toBeGreaterThan(0)
  })

  it("同名项目各自成目录（id 带随机后缀），不是互相覆盖", async () => {
    const a = await createProject({ name: "结算页" })
    const b = await createProject({ name: "结算页" })
    expect(a.id).not.toBe(b.id)
    expect((await listProjects()).projects).toHaveLength(2)
    // 两份工程互不干扰：改一份不影响另一份。
    await writeProjectDoc(a.id, { ...seed(), name: "A" })
    expect((await readProjectDoc(a.id))!.doc.name).toBe("A")
    expect((await readProjectDoc(b.id))!.doc.name).toBe("")
  })

  it("中文名进 id，中文读出来不变形", async () => {
    const meta = await createProject({ name: "结算页改版" })
    expect(meta.id).toContain("结算页改版")
  })

  it("文件系统非法字符不会进目录名", async () => {
    const meta = await createProject({ name: `a/b\\c:d*e?f"g<h>i|j` })
    expect(meta.id).not.toMatch(/[/\\:*?"<>|]/)
  })

  it("列表按 updatedAt 倒序，最近动的排最前", async () => {
    const older = await createProject({ name: "旧的" })
    const newer = await createProject({ name: "新的" })
    // 手动把 older 改成「很久以前」，避免依赖毫秒时间戳的精度。
    const s = JSON.parse(localStorage.getItem("etd.workspace.v1") as string)
    s.projects = s.projects.map((p: { id: string; updatedAt: string }) =>
      p.id === older.id ? { ...p, updatedAt: "2020-01-01T00:00:00.000Z" } : p,
    )
    localStorage.setItem("etd.workspace.v1", JSON.stringify(s))

    const { projects } = await listProjects()
    expect(projects.map((p) => p.id)).toEqual([newer.id, older.id])
  })

  it("不存在的工程读出来是 null，不是抛错", async () => {
    expect(await readProjectDoc("nope")).toBeNull()
    expect(await readProjectFile("nope", "snaps.json")).toBeNull()
  })
})

describe("工程 · 文档往返", () => {
  it("写进去再读出来，页数与内容一致", async () => {
    const meta = await createProject({ name: "往返" })
    const edited = { ...seed(), pages: [...seed().pages, { ...seed().pages[0], id: "extra" }] }
    await writeProjectDoc(meta.id, edited)

    const back = await readProjectDoc(meta.id)
    expect(back!.doc.pages).toHaveLength(3)
    expect(back!.doc.pages.map((p) => p.id)).toContain("extra")
  })

  it("归档文件（视图 / 快照 / 回收站）各写各的，互不覆盖", async () => {
    const meta = await createProject({ name: "杂项" })
    await writeProjectFile(meta.id, "ui.json", JSON.stringify({ x: 1, y: 2, z: 0.8, tool: "select" }))
    await writeProjectFile(meta.id, "snaps.json", JSON.stringify([{ id: "s1" }]))
    await writeProjectFile(meta.id, "trash.json", JSON.stringify([{ id: "t1" }]))

    expect(await readProjectFile(meta.id, "ui.json")).toMatchObject({ x: 1, z: 0.8 })
    expect(await readProjectFile<{ id: string }[]>(meta.id, "snaps.json")).toHaveLength(1)
    expect(await readProjectFile<{ id: string }[]>(meta.id, "trash.json")).toHaveLength(1)
  })

  it("往不存在的工程写文件会失败，而不是静默丢数据", async () => {
    await expect(writeProjectFile("nope", "doc.json", "{}")).rejects.toThrow()
  })
})

describe("工程 · 元信息与备份", () => {
  it("改名保留出生日期，只推进修改日期", async () => {
    const meta = await createProject({ name: "原名" })
    const after = await updateProjectMeta(meta.id, { name: "新名" })
    expect(after.name).toBe("新名")
    expect(after.createdAt).toBe(meta.createdAt)
    expect(after.icon).toBe(meta.icon)
    expect((await listProjects()).projects[0].name).toBe("新名")
  })

  it("备份给出一个新地址，且不把工程从列表里带走", async () => {
    const meta = await createProject({ name: "要备份" })
    const at = await backupProject(meta.id)
    expect(at).toContain(meta.id)
    expect((await listProjects()).projects.map((p) => p.id)).toEqual([meta.id])
    // 备份不是移动：原工程还能读。
    expect(await readProjectDoc(meta.id)).not.toBeNull()
  })
})

describe("老档迁移", () => {
  it("旧的单文档存档被复制成一个工程，旧数据留着", async () => {
    const old = seed()
    localStorage.setItem(LEGACY_DOC_KEY, JSON.stringify(old))

    await migrateLegacyDocs()

    const { projects } = await listProjects()
    expect(projects).toHaveLength(1)
    expect(projects[0].icon).toBe(PROJECT_ICONS[0])

    const got = await readProjectDoc(projects[0].id)
    expect(got!.doc.pages).toHaveLength(old.pages.length)
    // 只复制不删：旧键必须还在，迁移出问题才能回退。
    expect(localStorage.getItem(LEGACY_DOC_KEY)).not.toBeNull()
  })

  it("迁移过的机器不再重复迁（不会每次启动多出一个同名工程）", async () => {
    localStorage.setItem(LEGACY_DOC_KEY, JSON.stringify(seed()))
    await migrateLegacyDocs()
    await migrateLegacyDocs()
    expect((await listProjects()).projects).toHaveLength(1)
  })

  it("没有旧档时只是记一笔，不建任何工程", async () => {
    await migrateLegacyDocs()
    expect((await listProjects()).projects).toHaveLength(0)
  })
})