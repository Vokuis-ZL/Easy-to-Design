/**
 * 浏览器按键拦截 —— 桌面壳里不该有浏览器行为。
 *
 * ## 为什么需要
 *
 * `decorations:false` 的自绘标题栏骗得过眼睛，骗不住 WebView：F12、Ctrl+U、
 * Ctrl+Shift+I 这些组合**照样**能打开 DevTools / 查看源码 / 打印对话框。
 * 一个「设计工具」里弹出「查看网页源代码」的窗口，用户对这是什么玩意的信任会直接归零。
 *
 * ## 双层防线（用户拍板的规则）
 *
 * **页内这一层拦不住保留键**：F12 / Ctrl+Shift+I 由 WebView2 的浏览器进程先行处理，
 * JS 根本收不到 keydown。所以 Rust 侧（`src-tauri/src/lib.rs::harden_webview_keys`）
 * 才是主闸：`AreDevToolsEnabled(false)` 灭掉整个 DevTools 键族；`AreBrowserAcceleratorKeysEnabled
 * (false)`（Settings3）让 Ctrl+P / Ctrl+F / Ctrl+S / Ctrl+0/± / Ctrl+T/W/N 这些浏览器
 * 加速键**不再被 WebView2 消费**，事件原样落到页面 —— 然后由本文件的捕获监听 preventDefault。
 * WKWebView / WebKitGTK 没有 Settings3 这条路，页内这层就是它们的主闸。
 *
 * - **保留 Ctrl+R / Meta+R（刷新）**—— Windows 上由 COM 层完成（`lib.rs::harden_webview_keys`
 *   就地 `ICoreWebView2::Reload`，因为关掉浏览器加速键后 Ctrl+R 变成孤儿事件，页面收不到）；
 *   本文件的 KEPT 分支是 WKWebView / WebKitGTK 的兜（那里 keydown 正常到达页面），
 *   Tauri 下走 `platform.ts::reloadApp`（Rust `reload` 命令 —— `location.reload()`
 *   对自定义协议不可靠，见 lib.rs 的 `reload` 文档注释）。
 * - **黑名单优先**。应用注册表（`lib/shortcuts.ts`）里**不允许**有任何默认键落在黑名单上 ——
 *   撞了就改应用的默认键（测试 `browser-keys.test.ts` 锁死零交集）。用户在设置里把某个动作
 *   改键到黑名单组合上，以用户的改为准（放行）。
 * - 因此 **Escape / Backspace 不在清单里**：exit-run（Esc 退出原型）与 delete（Backspace 删除）
 *   是本应用的正式入口，且这两者也不算「浏览器操作」—— Backspace 在 Chromium 里早就不当后退键了。
 *
 * ## 跨平台
 *
 * - Windows WebView2：Rust 层已灭掉保留键，本层兜住剩下的页面默认行为。
 * - macOS WKWebView：浏览器行为大多在 Cmd+* 上（Cmd+R / Cmd+Option+I / Cmd+U…），
 *   所以下面每一条都同时拦 Ctrl 与 Meta 两个变体。
 * - Linux WebKitGTK：与 WebView2 接近，但部分组合（如 Ctrl+Shift+I）由 GTK 先吃掉，
 *   拦不到也不报错 —— preventDefault 对「根本没到 WebView」的组合是无害的。
 */

import { comboFromEvent, normalizeCombo } from "./shortcuts"
import { reloadApp } from "./platform"

/**
 * 要拦的组合。**不含修饰键前缀** —— 匹配时 Ctrl 与 Meta 都算。
 *
 * 刻意**不含** Ctrl+S / Ctrl+E / Ctrl+K / Ctrl+D / Ctrl+G / Ctrl+C / Ctrl+X / Ctrl+V /
 * Ctrl+A / Ctrl+Z / Ctrl+Shift+Z / Ctrl+Shift+G / Ctrl+Enter：它们是本应用自己的动作
 * （见 `lib/shortcuts.ts` 的注册表），拦了就没法干活了。
 * 同理**不含** Escape / Backspace（exit-run / delete 是本应用的正式入口，且不算浏览器操作）
 * 与 Ctrl+R / Meta+R（用户点名保留的刷新，见 `KEPT`）。
 */
export const BROWSER_COMBOS: readonly string[] = [
  // 开发者工具 / 源码
  "F12",
  "Ctrl+Shift+I",
  "Ctrl+Shift+J",
  "Ctrl+Shift+C",
  "Ctrl+U",
  "Ctrl+Shift+K", // Firefox 控制台
  "Ctrl+Shift+A", // Firefox 插件管理
  "Ctrl+Shift+S", // 部分浏览器 = 另存
  // 打印 / 保存 / 打开
  "Ctrl+P",
  "Ctrl+O",
  "Ctrl+Shift+P", // Firefox 隐私窗口 / Chrome 命令菜单
  // 页面内查找（我们有自己的搜索框，不用浏览器那条）
  "Ctrl+F",
  "F3",
  "Ctrl+Shift+F",
  // 地址栏 / 焦点
  "Ctrl+L",
  "Alt+D",
  "F6",
  "F10",
  "Alt+Left",
  "Alt+Right",
  // 标签 / 窗口
  "Ctrl+T",
  "Ctrl+Shift+T",
  "Ctrl+N",
  "Ctrl+Shift+N",
  "Ctrl+W",
  "Ctrl+Shift+W",
  "Ctrl+Tab",
  "Ctrl+Shift+Tab",
  "Ctrl+1",
  "Ctrl+2",
  "Ctrl+3",
  "Ctrl+4",
  "Ctrl+5",
  "Ctrl+6",
  "Ctrl+7",
  "Ctrl+8",
  "Ctrl+9",
  // 浏览器侧栏 / 历史 / 下载 / 书签
  "Ctrl+H",
  "Ctrl+J",
  "Ctrl+B",
  "Ctrl+Shift+B",
  "Ctrl+Shift+O",
  "Ctrl+Shift+Delete",
  // 缩放（应用自己的缩放是无修饰键的 0 / = / -）
  "Ctrl+0",
  "Ctrl+=",
  "Ctrl+-",
  // 刷新家族：只保留 Ctrl+R / Meta+R
  "F5",
  "Ctrl+Shift+R",
  // 其他
  "F11",
  "F7",
]

/** 用户明确要保留的（优先级最高，写在前头当文档看）。Mac 的 Cmd+R 与 Ctrl+R 同义。 */
export const KEPT = ["Ctrl+R", "Meta+R"] as const

const SET = new Set(BROWSER_COMBOS)

/**
 * 这个组合是不是「浏览器行为」。
 *
 * 黑名单优先：应用**默认键**绝不豁免（不允许撞，撞了就去改 `lib/shortcuts.ts`）。
 * 唯一豁免是用户在设置里把某个动作**改键**到这个组合 —— 用户的配置永远最大。
 */
export function isBrowserCombo(combo: string, userKeys: Record<string, string> = {}): boolean {
  if (!combo) return false
  if (KEPT.includes(combo as (typeof KEPT)[number])) return false
  // 用户改键优先：overrides 的值是用户输入（可能小写 "ctrl+f"），归一化后再比
  if (userKeys && typeof userKeys === "object") {
    for (const v of Object.values(userKeys)) {
      if (normalizeCombo(v) === combo) return false
    }
  }
  // 归一化：组合串形如 "Ctrl+Shift+I" / "Meta+R"
  const parts = combo.split("+")
  const key = parts[parts.length - 1]
  const mods = new Set(parts.slice(0, -1))
  const hasCtrl = mods.has("Ctrl")
  const hasMeta = mods.has("Meta")
  if (!hasCtrl && !hasMeta) {
    // 无修饰键：直接按整串比（F12 / F5 / Backspace / Escape…）
    return SET.has(combo)
  }
  // 重组时必须保持 `BROWSER_COMBOS` 里的修饰键顺序（Ctrl/Meta 在最前），
  // 否则 "Ctrl+Shift+I" 会被重建成 "Shift+Ctrl+I" 而匹配不上。
  const rest = [...mods].filter((m) => m !== "Ctrl" && m !== "Meta").sort()
  const withCtrl = ["Ctrl", ...rest, key].join("+")
  const withMeta = ["Meta", ...rest, key].join("+")
  return SET.has(withCtrl) || SET.has(withMeta)
}

/**
 * 安装拦截。返回卸载函数。
 *
 * `reload` 注入参数只在单测里换掉 —— 真机默认走 `reloadApp`（Tauri 下是 Rust
 * `reload` 命令，浏览器下是 `location.reload()`）。
 *
 * 用**捕获阶段**：应用的快捷键处理挂在 window 的冒泡阶段，
 * 捕获阶段先跑并且 `stopPropagation` 能让浏览器的默认行为与后续监听都拿不到这个事件。
 */
export function installBrowserKeyBlock(
  userKeys: () => Record<string, string> = () => ({}),
  reload: () => void = reloadApp,
): () => void {
  const onKey = (e: KeyboardEvent) => {
    const combo = comboFromEvent(e)
    if (!combo) return
    if (KEPT.includes(combo as (typeof KEPT)[number])) {
      // 保留的刷新：WebView2 的浏览器加速键关掉后刷新不会自动发生，必须自己兜
      e.preventDefault()
      e.stopPropagation()
      reload()
      return
    }
    if (!isBrowserCombo(combo, userKeys())) return
    e.preventDefault()
    e.stopPropagation()
  }
  window.addEventListener("keydown", onKey, true)
  return () => window.removeEventListener("keydown", onKey, true)
}
