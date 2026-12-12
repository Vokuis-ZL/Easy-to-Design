/**
 * 多工程工作区：一个项目 = 一个目录，工程数据在**桌面**上，不在应用私有目录里。
 *
 * ## 为什么有两套实现
 *
 * 真 Tauri 走 Rust 落盘（`src-tauri/src/workspace.rs`），浏览器 / jsdom 走 localStorage。
 * 不是「降级兜底」而已 —— 启动页在没有原生壳的浏览器预览里也得能建项目、列项目、读文档，
 * 否则每次改前端都得先 `pnpm tauri dev` 才看得到界面。两套共用同一份导出 API，
 * 调用方永远不需要知道自己在哪一边（和 `lib/platform.ts` 是同一条缝）。
 *
 * ## 为什么 `id` 是 `<slug>-<随机>`
 *
 * 目录名就是 `id`，而用户会在文件管理器里看到它，所以它得**能读**：中文名保留、
 * 非法字符去掉、字母转小写。尾部那 6 位 base36 是为了让两个同名项目各自成目录，
 * 而不是让第二次创建失败 —— 同名项目是正常需求，不是错误。
 */

import { invoke } from "@tauri-apps/api/core"
import { isTauri } from "./platform"
import { loadSettings } from "./settings"
import { parseDoc, seed } from "../store/persist"
import { KEY as LEGACY_DOC_KEY } from "../store/persist"
import type { Doc } from "../types"

/**
 * 同时打开的工程上限。
 *
 * 上限的意义是**内存**而不是界面：每个标签是一个完整的 `Doc` 加上撤销栈，
 * 而画布要按当前页全部组件做布局，所以十几个标签就会开始掉帧。8 个是一屏能扫完、
 * 又能让绝大多数人一次开着的量。
 */
export const MAX_OPEN_TABS = 8

/** 六个导出目标。与 `lib/ir.ts` 的 `Platform` 同一套 id —— 这里是 `import type` 过去的单一真相。 */
export type ProjectLanguage = "web" | "react" | "android" | "ios" | "flutter" | "miniprogram"

/** 新建工程的默认目标：与 `DEFAULT_SETTINGS.platform` 同值。 */
export const DEFAULT_LANGUAGE: ProjectLanguage = "react"

export const PROJECT_LANGUAGES: ProjectLanguage[] = [
  "web",
  "react",
  "android",
  "ios",
  "flutter",
  "miniprogram",
]

/**
 * 图标候选。
 *
 * emoji 而不是自绘图标或字体图标：它们**在项目目录之外**也认得出来（用户从标题栏就能
 * 认出自己开着哪个工程），而且零依赖、跨平台自带。顺序有意义 —— 第一项是默认值。
 */
export const PROJECT_ICONS: string[] = [
  "📁",
  "🚀",
  "📱",
  "🎨",
  "🧩",
  "🛒",
  "💬",
  "📊",
  "🎮",
  "🧪",
  "📚",
  "⭐",
]

export interface ProjectMeta {
  id: string
  name: string
  description: string
  language: ProjectLanguage
  icon: string
  /** ISO 字符串。列表按 `updatedAt` 倒序 —— ISO 定长且字典序即时间序，排序不需要解析。 */
  createdAt: string
  updatedAt: string
}

// ---------------------------------------------------------------- 本地兜底存储

/** localStorage 里的一份工作区。形状刻意扁平：一个 key 就是整个工作区。 */
const LOCAL_KEY = "etd.workspace.v1"
const MIGRATED_KEY = "etd.workspace.migrated"
const LOCAL_ROOT = "local://ETD-user"

interface LocalStore {
  root: string
  projects: ProjectMeta[]
  files: Record<string, Record<string, string>>
}

function readLocal(): LocalStore {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    if (!raw) return { root: LOCAL_ROOT, projects: [], files: {} }
    const v = JSON.parse(raw) as Partial<LocalStore>
    return {
      root: typeof v.root === "string" ? v.root : LOCAL_ROOT,
      projects: Array.isArray(v.projects) ? (v.projects as ProjectMeta[]) : [],
      files: v.files && typeof v.files === "object" ? (v.files as LocalStore["files"]) : {},
    }
  } catch {
    return { root: LOCAL_ROOT, projects: [], files: {} }
  }
}

function writeLocal(s: LocalStore): void {
  // 配额满了就是满了。让它抛出去 —— 启动流程据此判定「迁移没成功」，
  // 而不是安静地丢掉一个项目。
  localStorage.setItem(LOCAL_KEY, JSON.stringify(s))
}

function byUpdatedDesc(a: ProjectMeta, b: ProjectMeta): number {
  return b.updatedAt < a.updatedAt ? -1 : b.updatedAt > a.updatedAt ? 1 : 0
}

// ---------------------------------------------------------------- 本地兜底操作

function localList(): Promise<{ root: string; projects: ProjectMeta[] }> {
  const s = readLocal()
  return Promise.resolve({ root: s.root, projects: [...s.projects].sort(byUpdatedDesc) })
}

async function localCreate(meta: ProjectMeta): Promise<ProjectMeta> {
  const s = readLocal()
  if (s.projects.some((p) => p.id === meta.id)) throw new Error(`project already exists: ${meta.id}`)
  s.projects.push(meta)
  s.files[meta.id] = { "doc.json": JSON.stringify(seed()) }
  writeLocal(s)
  return meta
}

async function localRead(id: string, file: string): Promise<string | null> {
  return readLocal().files[id]?.[file] ?? null
}

async function localWrite(id: string, file: string, contents: string): Promise<void> {
  const s = readLocal()
  if (!s.files[id]) throw new Error(`no such project: ${id}`)
  s.files[id][file] = contents
  writeLocal(s)
}

async function localUpdateMeta(id: string, patch: Partial<ProjectMeta>): Promise<ProjectMeta> {
  const s = readLocal()
  const at = s.projects.findIndex((p) => p.id === id)
  if (at < 0) throw new Error(`no such project: ${id}`)
  const next: ProjectMeta = {
    ...s.projects[at],
    ...patch,
    // `createdAt` 刻意不从 patch 里取：调用方通常没有它，信任它等于允许一次
    // 陈旧的重命名改掉工程的出生日期。
    createdAt: s.projects[at].createdAt,
    updatedAt: new Date().toISOString(),
  }
  s.projects[at] = next
  writeLocal(s)
  return next
}

function localBackup(id: string): Promise<string> {
  // 浏览器里没有目录可复制，所以这里只给出一个**说明性**地址而不假装做了备份。
  // 真拷贝在 Rust 那边（`workspace_backup` 复制整个工程目录）。
  if (!readLocal().files[id]) return Promise.reject(new Error(`no such project: ${id}`))
  return Promise.resolve(`${LOCAL_ROOT}/project/${id}.bak-${Date.now()}`)
}

// ---------------------------------------------------------------- 公开 API

export async function listProjects(): Promise<{ root: string; projects: ProjectMeta[] }> {
  if (!isTauri()) return localList()
  return invoke<{ root: string; projects: ProjectMeta[] }>("workspace_list")
}

export async function createProject(input: {
  name: string
  description?: string
  language?: ProjectLanguage
  icon?: string
}): Promise<ProjectMeta> {
  const now = new Date().toISOString()
  const meta: ProjectMeta = {
    id: makeId(input.name),
    name: input.name.trim(),
    description: (input.description ?? "").trim(),
    language: input.language ?? DEFAULT_LANGUAGE,
    icon: input.icon || PROJECT_ICONS[0],
    createdAt: now,
    updatedAt: now,
  }
  if (!meta.name) throw new Error("name required")
  if (isTauri()) {
    await invoke("workspace_ensure")
    const made = await invoke<ProjectMeta>("workspace_create", { meta })
    // Rust 只放一份空占位，真正能编辑的初始文档在这里写一次 ——
    // 让「新建」和「打开」拿到的是同一种文件，而不是空文档与种子文档两种。
    await writeProjectDoc(made.id, seed())
    return made
  }
  return localCreate(meta)
}

/** 读一个工程的文档 + 元信息。文件不在就是 `null`（还没保存过），不是错误。 */
export async function readProjectDoc(id: string): Promise<{ doc: Doc; meta: ProjectMeta } | null> {
  const listing = await listProjects()
  const meta = listing.projects.find((p) => p.id === id)
  if (!meta) return null
  // 走**原始字符串**而不是 `readProjectFile`（那个已经 JSON.parse 过了）——
  // `parseDoc` 要的就是文本，而且它对坏档的处理比裸 JSON.parse 温和。
  const raw = await rawFile(id, "doc.json")
  if (raw === null) return null
  const doc = parseDoc(raw)
  return doc ? { doc, meta } : null
}

export async function writeProjectDoc(id: string, doc: Doc): Promise<void> {
  await writeProjectFile(id, "doc.json", JSON.stringify(doc))
}

/**
 *  刻意**不**顺手刷 `updatedAt`。
 *
 * 启动页按 `updatedAt` 倒序，而自动保存是高频的 —— 每存一次就多一次元信息写，
 * 换来的是「打开哪个工程」的顺序被自己刚才的编辑悄悄改掉。排序该由显式动作
 * （新建、重命名）决定，所以这一层不动 `project.json`。
 */
export async function updateProjectMeta(
  id: string,
  patch: Partial<ProjectMeta>,
): Promise<ProjectMeta> {
  if (!isTauri()) return localUpdateMeta(id, patch)
  const listing = await listProjects()
  const current = listing.projects.find((p) => p.id === id)
  if (!current) throw new Error(`no such project: ${id}`)
  // Rust 侧只接受一份完整 meta（它没有「合并补丁」的语义，也没有第二处真相）。
  const merged: ProjectMeta = { ...current, ...patch }
  return invoke<ProjectMeta>("workspace_update_meta", { id, meta: merged })
}

/** 一个工程文件里的原始文本（`null` = 没有这个文件）。 */
async function rawFile(id: string, file: string): Promise<string | null> {
  if (isTauri()) return invoke<string | null>("workspace_read", { id, file })
  return localRead(id, file)
}

/** 工程目录里**白名单内**的文件（AI 工具与 `@` 引用共用）。 */
export interface ProjectFileEntry {
  path: string
  size: number
}

export async function listProjectFiles(id: string): Promise<ProjectFileEntry[]> {
  try {
    return await invoke<ProjectFileEntry[]>("workspace_ls", { id })
  } catch {
    // 浏览器 / 老版本后端：没有列表就当作空，工具会自己说「没有文件」
    return []
  }
}

export async function readProjectFile<T>(id: string, file: string): Promise<T | null> {
  const raw = await rawFile(id, file)
  if (raw === null) return null
  return JSON.parse(raw) as T
}

export async function writeProjectFile(id: string, file: string, text: string): Promise<void> {
  if (!isTauri()) return localWrite(id, file, text)
  return invoke<void>("workspace_write", { id, file, contents: text })
}

/** 拷贝一份工程，返回新路径（本地兜底返回的是一个说明性的地址，不做真实拷贝）。 */
export function backupProject(id: string): Promise<string> {
  if (!isTauri()) return localBackup(id)
  return invoke<string>("workspace_backup", { id })
}

/** 在文件管理器里定位工程目录。失败静默：它是一个便利动作，不是主流程。 */
export async function revealProject(id: string): Promise<void> {
  if (!isTauri()) return
  try {
    await invoke<void>("workspace_reveal", { id })
  } catch {
    /* 没有文件管理器的机器上点一下就该没反应，而不是弹一个错误框 */
  }
}

// ---------------------------------------------------------------- 老档迁移

/**
 * 把旧的单文档存档复制成一个新工程。
 *
 * **只复制不删** —— 旧键留着。用户可能同时开着旧版本，也可能这次迁移因为权限失败；
 * 删掉原档会让「迁移失败」从「多一个项目」变成「丢了作品」。
 *
 * 可读不可写时**让错误冒出去**：启动流程据此决定要不要提示，安静吞掉只会让用户
 * 以为迁移成功了。
 */
export async function migrateLegacyDocs(): Promise<void> {
  if (localStorage.getItem(MIGRATED_KEY) === "1") return
  const doc = parseDoc(localStorage.getItem(LEGACY_DOC_KEY))
  if (!doc) {
    // 没有可迁的东西，记一笔，免得每次启动都重试。
    localStorage.setItem(MIGRATED_KEY, "1")
    return
  }
  const meta = await createProject({
    name: "我的第一个项目",
    description: "",
    // 老存档不带目标平台，所以只能取当前偏好；连偏好都读不到时用默认值。
    language: readPlatform(),
    icon: PROJECT_ICONS[0],
  })
  await writeProjectDoc(meta.id, doc)
  localStorage.setItem(MIGRATED_KEY, "1")
}

function readPlatform(): ProjectLanguage {
  const p = loadSettings().platform
  return (PROJECT_LANGUAGES as string[]).includes(p) ? p : DEFAULT_LANGUAGE
}

// ---------------------------------------------------------------- id

/**
 * `<slug>-<6 位 base36>`。
 *
 * slug 保留中文（用户在文件管理器里看到的就是它，中文名被转成拼音或哈希等于
 * 让用户猜哪个目录是自己的），只去掉 Windows 文件名非法字符、路径分隔符和标点。
 * 全被去掉时退回 `project` —— 不能因为名字是「」就生成一个以 `-` 开头的目录。
 */
function makeId(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[<>:"/\\|?* -]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32)
  const rand = Math.random().toString(36).slice(2, 8).padEnd(6, "0")
  return `${slug || "project"}-${rand}`
}