/**
 * The one place that knows whether we are running inside Tauri.
 *
 * Every other module asks this file. Nothing else may reference `__TAURI_INTERNALS__`,
 * `@tauri-apps/*`, or branch on "am I native" - one seam, so the browser build stays
 * a first-class target and the 112 vitest suites keep running under jsdom.
 *
 * Native calls are async; the synchronous `localStorage` API is not. That mismatch is
 * resolved once, here, by hydrating the whole Rust-side store into memory during boot
 * and exposing a Map-backed `Storage` shim. Write-through is fire-and-forget because
 * the in-memory copy is already authoritative for the running session - a failed disk
 * write loses durability, never data the user can still see and re-save.
 */

import { invoke } from "@tauri-apps/api/core"
import { listen } from "@tauri-apps/api/event"

/** True inside the Tauri webview. False in a plain browser, and under vitest. */
export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window
}

export interface BootInfo {
  version: string
  data_dir: string
  store_bytes: number
  keys: number
  fonts: number
}

export interface BootProgress {
  step: string
  index: number
  total: number
  state: "running" | "done" | "failed"
  detail: string | null
}

// ---------------------------------------------------------------- lifecycle

/**
 * Run the native startup steps, streaming progress. Resolves once every step is done.
 * In a browser there is nothing to bootstrap, so it resolves immediately - the splash
 * still runs, it just has nothing real to report, which is honest.
 */
export async function boot(onProgress: (p: BootProgress) => void): Promise<BootInfo | null> {
  if (!isTauri()) return null
  const unlisten = await listen<BootProgress>("boot://progress", (e) => onProgress(e.payload))
  try {
    return await invoke<BootInfo>("bootstrap")
  } finally {
    unlisten()
  }
}

export type WindowAction = "minimize" | "maximize" | "unmaximize" | "toggle-maximize" | "close"

/** Returns the resulting maximized state so the titlebar can swap its glyph. */
export async function windowAction(action: WindowAction): Promise<boolean> {
  if (!isTauri()) return false
  return invoke<boolean>("window_action", { action })
}

export async function isMaximized(): Promise<boolean> {
  if (!isTauri()) return false
  return invoke<boolean>("window_is_maximized").catch(() => false)
}

/**
 * Open the monitor page in a real OS window (Rust: `windowopen.rs::window_open`).
 *
 * Returns false when the window could not be opened - a browser build, a backend
 * that has not registered the command yet, a create failure. The caller's only
 * sensible response is to show the page inline instead, so this never throws:
 * a monitor button that throws would take the settings panel down with it.
 */
export async function openMonitorWindow(title = "Easy to Design · Monitor"): Promise<boolean> {
  if (!isTauri()) return false
  try {
    await invoke<void>("window_open", { label: "monitor", title, path: "monitor" })
    return true
  } catch {
    return false
  }
}

/**
 * Commands the monitor page is allowed to actually call.
 *
 * Read-only ones only: probing a command that writes (`write_text_file`,
 * `store_set`) would mean "the user clicked refresh and lost data".
 * All of them take zero arguments, which is what makes a bare `invoke(name)` safe.
 *
 * Mirrored by `probe: true` in `DevMonitor.tsx`'s command list;
 * `DevMonitor.window.test.tsx` asserts the two do not drift.
 */
export const PROBE_COMMANDS = ["window_is_maximized", "store_all", "store_load", "workspace_ensure", "workspace_list"]

export async function probeNativeCommands(): Promise<Record<string, "ok" | "fail">> {
  const out: Record<string, "ok" | "fail"> = {}
  if (!isTauri()) return out
  await Promise.all(
    PROBE_COMMANDS.map(async (name) => {
      try {
        await invoke(name)
        out[name] = "ok"
      } catch {
        out[name] = "fail"
      }
    }),
  )
  return out
}

export async function reloadApp(): Promise<void> {
  if (isTauri()) {
    await invoke("reload")
    return
  }
  window.location.reload()
}

/**
 * 用**系统默认浏览器**打开一个外链。
 *
 *  Tauri 下**不能**退回 `window.open`：那会在应用里再造一个 webview 窗口，
 * 用户以为「跳转了」其实还困在应用里。所以这里只做一件事 —— 走 opener 插件，
 * 失败就把错误抛给调用方（它负责提示「复制链接」这类兜底）。
 * 权限在 `src-tauri/capabilities/default.json`：`opener:default`（不是裸的
 * `opener:allow-open-url`）。`open_url` 命令是**作用域受限**的 —— 只开命令、不配作用域，
 * 任何 URL 都会被 scope 拒掉、插件抛错、我们这里就退回到复制链接兜底。
 * `opener:default` 同时带上了 `allow-default-urls` 的 `https://*` `http://*` 作用域，
 * 这正是之前「点了只提示已复制、却跳不出去」的根因。
 */
export async function openExternal(url: string): Promise<void> {
  if (isTauri()) {
    const { openUrl } = await import("@tauri-apps/plugin-opener")
    await openUrl(url)
    return
  }
  window.open(url, "_blank", "noopener,noreferrer")
}

// ---------------------------------------------------------------- storage

/**
 * Install a synchronous `Storage` over the native store.
 *
 * Must run before anything reads `localStorage` - `App.tsx` loads user settings during
 * its first render, so ordering here is load-bearing, not a preference.
 */
export async function installNativeStorage(): Promise<void> {
  if (!isTauri()) return
  await invoke<void>("store_load")
  const seed = await invoke<Record<string, string>>("store_all")
  const map = new Map(Object.entries(seed))

  const shim: Storage = {
    get length() {
      return map.size
    },
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    getItem: (k: string) => (map.has(k) ? (map.get(k) as string) : null),
    setItem: (k: string, v: string) => {
      map.set(k, String(v))
      void invoke("store_set", { key: k, value: String(v) }).catch(reportStoreError)
    },
    removeItem: (k: string) => {
      map.delete(k)
      void invoke("store_remove", { key: k }).catch(reportStoreError)
    },
    clear: () => {
      for (const k of Array.from(map.keys())) map.delete(k)
      void invoke("store_all").catch(reportStoreError)
    },
  }

  Object.defineProperty(window, "localStorage", { value: shim, configurable: true })
}

/**
 * A store write failed. Surfacing it matters: `store.json` is now the user's only copy,
 * and the old status-bar quota indicator watches a different mechanism entirely.
 */
let storeErrorShown = false
function reportStoreError(err: unknown): void {
  if (storeErrorShown) return
  storeErrorShown = true
  const message = err instanceof Error ? err.message : String(err)
  window.dispatchEvent(new CustomEvent("etd:store-error", { detail: message }))
}

/** Subscribe to store write failures. Returns an unsubscribe function. */
export function onStoreError(handler: (message: string) => void): () => void {
  const listener = (e: Event) => handler((e as CustomEvent<string>).detail)
  window.addEventListener("etd:store-error", listener)
  return () => window.removeEventListener("etd:store-error", listener)
}

// ---------------------------------------------------------------- files

export async function readTextFile(path: string): Promise<string> {
  return invoke<string>("read_text_file", { path })
}

/** The webview has no Downloads folder, so every export is an explicit path write. */
export async function writeTextFile(path: string, contents: string): Promise<void> {
  return invoke<void>("write_text_file", { path, contents })
}

export async function writeBinaryFile(path: string, bytes: Uint8Array): Promise<void> {
  const b64 = bytesToBase64(bytes)
  return invoke<void>("write_binary_file", { path, bytesB64: b64 })
}

export async function readDataUrl(path: string): Promise<string> {
  return invoke<string>("read_data_url", { path })
}

/** `http_fetch` 的回包。字段名在这里转成 camelCase —— Rust 那边是 snake_case。 */
export interface HttpReply {
  status: number
  contentType: string
  finalUrl: string
  body: string
  truncated: boolean
}

/**
 * 取一个页面的 HTML。
 *
 *  只有这一条路能拿到**别的站点**的内容：webview 的 `fetch` 带着 `tauri://` 的
 * origin 发出去，目标站点的 CORS 头不会放行（AGENTS.md 不变量 6 的「跨域 HTTP」）。
 * 所以这里不提供「浏览器里也能用」的降级 —— 降级成一个必然失败的分支只会让
 * 调用方以为是自己写错了。非 Tauri 环境直接抛，由 UI 提示改用「粘贴 HTML」。
 */
export async function httpFetch(url: string, maxBytes?: number): Promise<HttpReply> {
  if (!isTauri()) throw new Error("http_fetch 需要桌面版")
  const r = await invoke<{
    status: number
    content_type: string
    final_url: string
    body: string
    truncated: boolean
  }>("http_fetch", { url, maxBytes })
  return {
    status: r.status,
    contentType: r.content_type,
    finalUrl: r.final_url,
    body: r.body,
    truncated: r.truncated,
  }
}

/** Workspace root on disk, or null when there is no backend / the call failed. */
export async function workspaceRoot(): Promise<string | null> {
  if (!isTauri()) return null
  try {
    const listing = await invoke<{ root?: string }>("workspace_list")
    return listing?.root || null
  } catch {
    return null
  }
}

/** Native save dialog. Returns null when the user cancels. */
export async function pickSavePath(opts: {
  defaultPath: string
  filters: { name: string; extensions: string[] }[]
}): Promise<string | null> {
  if (!isTauri()) return null
  const { save } = await import("@tauri-apps/plugin-dialog")
  const picked = await save({ defaultPath: opts.defaultPath, filters: opts.filters })
  return typeof picked === "string" ? picked : null
}

/** Native open dialog. Returns null when the user cancels. */
export async function pickOpenFiles(opts: {
  multiple: boolean
  filters: { name: string; extensions: string[] }[]
}): Promise<string[]> {
  if (!isTauri()) return []
  const { open } = await import("@tauri-apps/plugin-dialog")
  const picked = await open({ multiple: opts.multiple, filters: opts.filters })
  if (!picked) return []
  return Array.isArray(picked) ? picked : [picked]
}

export async function writeClipboard(text: string): Promise<void> {
  if (isTauri()) {
    const { writeText } = await import("@tauri-apps/plugin-clipboard-manager")
    await writeText(text)
    return
  }
  await navigator.clipboard.writeText(text)
}

// ---------------------------------------------------------------- helpers

/** Chunked so a 10 MB ZIP does not blow the argument limit on one `String.fromCharCode`. */
function bytesToBase64(bytes: Uint8Array): string {
  const CHUNK = 0x8000
  let binary = ""
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK))
  }
  return btoa(binary)
}