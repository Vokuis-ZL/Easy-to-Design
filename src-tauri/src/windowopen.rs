//! 真·独立窗口（目前只有监测页）。
//!
//! ── 为什么主窗口和它长得不一样 ────────────────────────────────────────────
//! 主窗口 `tauri.conf.json` 里是 `decorations: false`：它是编辑器，需要自绘标题栏
//! 才能把顶栏、dock 与画布连成一片（那套样式与拖拽区是外壳的一部分，`.etd-winbtn*`）。
//! 监测页**没有**这套需求 —— 它是个一次性的工具窗口，装着系统标题栏更对：
//! 少了 minimize/maximize/close 三个按钮与 `-webkit-app-region: drag` 的全套接线，
//! 还白拿「拖到别处、alt-tab、任务栏图标」这些系统行为。所以这里 `decorations(true)`。
//!
//! ── 为什么 path 要走白名单 ───────────────────────────────────────────────
//! 这个命令把一个字符串变成「webview 要加载的位置」。不设白名单，它就是一个
//! 「加载任意 URL / 任意本地文件」的洞：任何能调到它的前端代码都能让用户点一下
//! 就打开 `file://` 或任意外站。白名单只有 `monitor` 与 `monitor.html` 两个值，
//! 两者都是**前端自己的路由名**，不含任何协议头、不含 `..`。
//!
//! 而 `?panel=monitor` 这个 query 是**本文件写死的**：调用方只能选「哪个页面」，
//! 选不了「带什么 query」，所以白名单的保证不会被一个精心构造的 path 绕过。

use tauri::{Manager, WebviewUrl, WebviewWindowBuilder};

/// 本命令唯一允许开的窗口标签。用户连点两次监测按钮不该开出两扇窗。
pub const MONITOR_LABEL: &str = "monitor";

/// 白名单。`monitor`（Vite 的 SPA fallback 会回 index.html）与 `monitor.html`
/// 都接受，是因为打包形态不同：`dist/` 里可能只有 `index.html`。
const ALLOWED_PATHS: [&str; 2] = ["monitor", "monitor.html"];

/// query 固定在这里而不是由前端传 —— 见文件头。
const PANEL_QUERY: &str = "?panel=monitor";

/// 与 `tauri.conf.json` 主窗口 `backgroundColor` 同一个值（`#121214`）。
/// Rust 侧读不到那份 JSON，所以这是一份**必须同步**的字面量；改主窗口底色时一并改这里。
/// 同色底直接绘制，避免窗口先闪一下白再被前端铺满（AGENTS.md「Tauri 层」）。
const BG: tauri::window::Color = tauri::window::Color(0x12, 0x12, 0x14, 0xff);

/// label + path 的校验，返回拼好的 URL 片段。纯函数，所以能脱离 Tauri 单测。
fn target(label: &str, path: &str) -> Result<String, String> {
    if label != MONITOR_LABEL {
        return Err(format!("unknown window label: {label}"));
    }
    if !ALLOWED_PATHS.contains(&path) {
        return Err(format!("path not allowed: {path}"));
    }
    Ok(format!("{path}{PANEL_QUERY}"))
}

/// 打开（或聚焦）一个独立窗口。
///
/// 幂等：标签已存在就把它 focus 起来并直接返回，不建第二扇窗。
#[tauri::command]
pub fn window_open(
    app: tauri::AppHandle,
    label: String,
    title: String,
    path: String,
) -> Result<(), String> {
    let url = target(&label, &path)?;
    if let Some(w) = app.get_webview_window(&label) {
        // 从最小化状态回来的窗口要先取消最小化，否则 focus 之后用户看见的还是任务栏
        let _ = w.unminimize();
        w.set_focus().map_err(|e| e.to_string())?;
        return Ok(());
    }
    WebviewWindowBuilder::new(&app, label.clone(), WebviewUrl::App(url.into()))
        .title(title)
        .inner_size(900.0, 720.0)
        .resizable(true)
        .decorations(true)
        // 创建时就锁死 devtools（主闸是 build 后的 harden_webview_keys，这里是双保险）
        .devtools(false)
        .background_color(BG)
        .build()
        // 监测页同样不该有浏览器行为（F12 / Ctrl+F / Ctrl+P …），主闸在 lib.rs
        .map(|w| crate::harden_webview_keys(&w))
        .map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn 非法_path_被拒() {
        // 这条是这个文件存在的理由：命令把字符串变成「要加载的位置」，
        // 白名单之外的一切（协议头、..、绝对路径、外站 URL）都必须落到 Err。
        for bad in [
            "",
            "../secrets.html",
            "/etc/passwd",
            "file:///etc/passwd",
            "https://example.com/",
            "index.html",
            "monitor/../../x",
            "MONITOR",
        ] {
            assert!(target(MONITOR_LABEL, bad).is_err(), "{bad} 不该通过");
        }
    }

    #[test]
    fn 白名单里的_path_通过且_query_写死() {
        for good in ["monitor", "monitor.html"] {
            assert_eq!(
                target(MONITOR_LABEL, good).unwrap(),
                format!("{good}{PANEL_QUERY}")
            );
        }
    }

    #[test]
    fn 白名单_不_挡_调用方自己拼_query() {
        // path 里带 query 必须被拒：否则调用方能自己决定窗口打开后加载什么面板
        assert!(target(MONITOR_LABEL, "monitor?panel=anything").is_err());
        assert!(target(MONITOR_LABEL, "monitor?panel=library").is_err());
    }

    #[test]
    fn 别的_label_被拒() {
        // 只有 monitor 一个标签是白名单：主窗口不能被这个命令重建
        for label in ["", "main", "MONITOR", "settings"] {
            assert!(target(label, "monitor").is_err(), "{label} 不该通过");
        }
    }
}