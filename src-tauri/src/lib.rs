//! Native command surface. Everything here is something the webview genuinely
//! cannot do on its own: real files, a real window, real persistence, real
//! cross-origin HTTP.

mod boot;
mod collab;
mod net;
mod store;
mod windowopen;
mod workspace;

use std::collections::HashMap;

use base64::Engine as _;
use tauri::{AppHandle, Manager, State, WebviewWindow};

use crate::boot::BootInfo;
use crate::store::Store;
// 直接引入而不是在 `generate_handler!` 里写 `workspace::…`：
// `DevMonitor.test.tsx` 把那份清单按逗号切开当命令名读，带路径会读成
// `workspace::workspace_list`，于是镜像与后端就再也对不上了。
use crate::collab::{
    collab_discover, collab_host, collab_join, collab_leave, collab_ping, collab_send, collab_state,
    collab_stop_host,
};
use crate::workspace::{
    workspace_backup, workspace_create, workspace_ensure, workspace_list, workspace_ls, workspace_read,
    workspace_reveal, workspace_update_meta, workspace_write,
};
use crate::net::http_fetch;
use crate::windowopen::window_open;

// ---------------------------------------------------------------- lifecycle

/// Run every startup step, emitting `boot://progress` for each.
#[tauri::command]
fn bootstrap(app: AppHandle) -> Result<BootInfo, String> {
    boot::run(&app)
}

// ---------------------------------------------------------------- window

/// `minimize` | `maximize` | `unmaximize` | `toggle-maximize` | `close`
///
/// Returns the resulting maximized state so the custom titlebar can swap its
/// restore glyph without a second round trip.
#[tauri::command]
fn window_action(window: WebviewWindow, action: &str) -> Result<bool, String> {
    match action {
        "minimize" => window.minimize().map_err(|e| e.to_string())?,
        "maximize" => window.maximize().map_err(|e| e.to_string())?,
        "unmaximize" => window.unmaximize().map_err(|e| e.to_string())?,
        "toggle-maximize" => {
            if window.is_maximized().map_err(|e| e.to_string())? {
                window.unmaximize().map_err(|e| e.to_string())?;
            } else {
                window.maximize().map_err(|e| e.to_string())?;
            }
        }
        "close" => window.close().map_err(|e| e.to_string())?,
        other => return Err(format!("unknown window action: {other}")),
    }
    window.is_maximized().map_err(|e| e.to_string())
}

/// Initial maximized state, so the titlebar paints the right glyph on first frame
/// instead of flashing "restore" on an already-maximized window.
#[tauri::command]
fn window_is_maximized(window: WebviewWindow) -> Result<bool, String> {
    window.is_maximized().map_err(|e| e.to_string())
}

/// 把 WebView2 的「浏览器按键」整体关掉（Windows）。
///
/// 页内 `preventDefault` 拦不住保留键：F12 / Ctrl+Shift+I 这类组合由 WebView2 的浏览器
/// 进程先行处理，JS 根本收不到 keydown —— 只能从 COM 层关（这是主闸）：
/// - `AreDevToolsEnabled(false)`：F12 / Ctrl+Shift+I / J / C 全灭（基础接口，任何运行时都有）。
/// - `AreBrowserAcceleratorKeysEnabled(false)`（`ICoreWebView2Settings3`）：Ctrl+P / Ctrl+S /
///   Ctrl+F / Ctrl+U / Ctrl+0/± / Ctrl+T/W/N 等浏览器加速键不再被 WebView2 消费，
///   事件原样落到页面，由 `src/lib/browser-keys.ts` 兜底 preventDefault。
///   **例外**：刷新归我们自己 —— Ctrl+R 走 `platform.ts::reloadApp`（Rust `reload`
///   命令；`location.reload()` 对自定义协议不可靠，见下方 `reload` 的文档注释）。
///
/// 运行时太老没有 Settings3 时 cast 失败 → 只剩 DevTools 一层生效，无害。
///
/// Settings 不够：
/// - `AreDevToolsEnabled=false` 拦不住 Ctrl+Shift+I 的全部变体（F12 / I / J / C），
///   还要在 `add_AcceleratorKeyPressed`（挂在 Controller 上）里对这组 `SetHandled(true)`；
/// - 关掉加速键后 Ctrl+R 成孤儿事件：页面收不到 keydown、WebView2 也不消费 ——
///   就地 `ICoreWebView2::Reload` 兜刷新（与 Tauri `window.reload()` 同一 COM 调用）；
///   纯 Ctrl+R 之外的变体（F5 / Ctrl+Shift+R）只 SetHandled。
#[cfg(windows)]
fn harden_webview_keys(window: &WebviewWindow) {
    let _ = window.with_webview(move |wv| {
        use webview2_com::Microsoft::Web::WebView2::Win32::{
            ICoreWebView2Settings3, COREWEBVIEW2_KEY_EVENT_KIND_KEY_DOWN,
        };
        use windows_core::Interface as _;

        unsafe {
            let controller = wv.controller();
            let Ok(webview) = controller.CoreWebView2() else { return };
            let Ok(settings) = webview.Settings() else { return };
            let _ = settings.SetAreDevToolsEnabled(false);
            if let Ok(s3) = settings.cast::<ICoreWebView2Settings3>() {
                let _ = s3.SetAreBrowserAcceleratorKeysEnabled(false);
            }
            let reload_webview = webview.clone();
            let handler = webview2_com::AcceleratorKeyPressedEventHandler::create(Box::new(
                move |_, args| {
                    let Some(args) = args else { return Ok(()) };
                    let mut kind = COREWEBVIEW2_KEY_EVENT_KIND_KEY_DOWN;
                    let _ = args.KeyEventKind(&mut kind);
                    if kind != COREWEBVIEW2_KEY_EVENT_KIND_KEY_DOWN {
                        return Ok(());
                    }
                    let mut vk = 0u32;
                    let _ = args.VirtualKey(&mut vk);
                    // VK_F12。单独的 I/J/C 是普通打字，只有 Ctrl+Shift 修饰才是 DevTools 组合。
                    let devtools_combo = match vk {
                        0x7B => true,
                        0x49 | 0x4A | 0x43 => {
                            user32_key_down(0x11) && user32_key_down(0x10)
                        }
                        _ => false,
                    };
                    // 刷新家族（VK_R=Ctrl+R 系，VK_F5=0x74）是浏览器行为：黑名单，一律吞掉。
                    // Ctrl+R 之外还要拦住 Shift/Alt/Win 的变体（强制刷新/别的不放行）。
                    let refresh_combo = matches!(vk, 0x52 | 0x74)
                        && user32_key_down(0x11) || matches!(vk, 0x74);
                    if devtools_combo || refresh_combo {
                        let _ = args.SetHandled(true);
                    }
                    if vk == 0x52
                        && user32_key_down(0x11)
                        && !user32_key_down(0x10)
                        && !user32_key_down(0x12)
                        && !user32_key_down(0x5B)
                        && !user32_key_down(0x5C)
                    {
                        let _ = reload_webview.Reload();
                    }
                    Ok(())
                },
            ));
            let mut token: i64 = 0;
            let _ = controller.add_AcceleratorKeyPressed(&handler, &mut token);
        }
    });
}

/// 只这一个 user32 函数，不值得为它拉 `windows` crate 的 Win32 feature 组。
/// 返回值为 0x8000 置位 = 该键此刻物理按下。
#[cfg(windows)]
fn user32_key_down(vk: i32) -> bool {
    #[link(name = "user32")]
    extern "system" {
        fn GetAsyncKeyState(vkey: std::ffi::c_int) -> std::ffi::c_short;
    }
    unsafe { (GetAsyncKeyState(vk) as u16 & 0x8000) != 0 }
}

/// 非 Windows 没有 COM 层可关 —— 页内 `browser-keys.ts` 是它们的主闸（WKWebView / WebKitGTK）。
#[cfg(not(windows))]
fn harden_webview_keys(window: &WebviewWindow) {
    let _ = window;
}

// ---------------------------------------------------------------- storage

#[tauri::command]
fn store_get(store: State<'_, Store>, key: String) -> Option<String> {
    store.get(&key)
}

#[tauri::command]
fn store_set(store: State<'_, Store>, key: String, value: String) -> Result<(), String> {
    store.set(&key, &value)
}

#[tauri::command]
fn store_remove(store: State<'_, Store>, key: String) -> Result<(), String> {
    store.remove(&key)
}

#[tauri::command]
fn store_all(store: State<'_, Store>) -> HashMap<String, String> {
    store.all()
}

/// Load the store without running the rest of the startup steps.
///
/// Separate from `bootstrap` because the frontend must install the synchronous
/// `localStorage` shim *before* React renders anything: `I18nProvider` reads the saved
/// locale on its first render, so a splash mounted ahead of hydration paints in the
/// wrong language.
#[tauri::command]
fn store_load(app: AppHandle) -> Result<(), String> {
    app.state::<Store>().load(&app)
}

// ---------------------------------------------------------------- files

// Four `std::fs` calls beat `tauri-plugin-fs` here. The plugin's value is path
// scoping, but every path ETD touches came from a save/open dialog the user
// just approved - and a scoped plugin would then need an fs scope broad enough
// to cover the whole disk anyway, which is the thing scoping exists to prevent.

/// Replaces `FileReader.readAsText` (`src/lib/project.ts`).
#[tauri::command]
fn read_text_file(path: String) -> Result<String, String> {
    std::fs::read_to_string(&path).map_err(|e| format!("read {path}: {e}"))
}

/// Replaces `downloadText()` (`src/lib/project.ts`) - the webview has no
/// "Downloads" folder, so a save is an explicit path write.
#[tauri::command]
fn write_text_file(path: String, contents: String) -> Result<(), String> {
    write_atomic(&path, contents.as_bytes())
}

/// Writes a ZIP export. Takes base64 rather than `Vec<u8>` because Tauri would
/// otherwise serialise a 10 MB archive into a JSON array of numbers.
#[tauri::command]
fn write_binary_file(path: String, bytes_b64: String) -> Result<(), String> {
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(bytes_b64.as_bytes())
        .map_err(|e| format!("decode payload: {e}"))?;
    write_atomic(&path, &bytes)
}

pub(crate) fn write_atomic(path: &str, bytes: &[u8]) -> Result<(), String> {
    let target = std::path::Path::new(path);
    if let Some(parent) = target.parent() {
        std::fs::create_dir_all(parent).map_err(|e| format!("create {}: {e}", parent.display()))?;
    }
    // Write-then-rename: a crash or a full disk mid-write must not leave a
    // half-written export that looks complete.
    let tmp = target.with_extension("etd-tmp");
    std::fs::write(&tmp, bytes).map_err(|e| format!("write {}: {e}", tmp.display()))?;
    std::fs::rename(&tmp, target).map_err(|e| format!("rename into {path}: {e}"))
}

/// Read an image as a `data:` URL.
///
/// Every image consumer in ETD wants a `data:` URL (`src/components/Inspector.tsx`
/// image pick, the AI vision upload), so the encoding happens once, here.
#[tauri::command]
fn read_data_url(path: String) -> Result<String, String> {
    let bytes = std::fs::read(&path).map_err(|e| format!("read {path}: {e}"))?;
    let mime = mime_of(&path);
    Ok(format!(
        "data:{mime};base64,{}",
        base64::engine::general_purpose::STANDARD.encode(bytes)
    ))
}

/// Extensions only. The alternative is the `mime_guess` crate, which is a whole
/// dependency to answer a question the app already restricts to image pickers.
fn mime_of(path: &str) -> &'static str {
    let ext = path.rsplit('.').next().unwrap_or("").to_ascii_lowercase();
    match ext.as_str() {
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "svg" => "image/svg+xml",
        "avif" => "image/avif",
        "bmp" => "image/bmp",
        "ico" => "image/x-icon",
        _ => "application/octet-stream",
    }
}

/// Reload the webview. `location.reload()` is unreliable on a custom protocol.
#[tauri::command]
fn reload(window: WebviewWindow) -> Result<(), String> {
    window.reload().map_err(|e| e.to_string())
}

///  下面的 handler 清单里**不许写注释**。
///
/// `DevMonitor.test.tsx` 用一个非贪婪正则截取这段文本、再按逗号切开当命令名读，
/// 所以：一行 `// …` 会把它后面的第一个命令吞进自己那一段；而**本函数的文档注释里
/// 也不能出现那段清单的字面写法**，否则正则会先匹配到注释。
/// workspace / collab 的名字另有一份手工镜像 `DevMonitor.tsx` 的 `RUST_COMMANDS`，
/// 两边由那条测试保持一一对应。
pub fn run() {
    tauri::Builder::default()
        .manage(Store::default())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            if let Some(w) = app.get_webview_window("main") {
                harden_webview_keys(&w);
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            bootstrap,
            window_action,
            window_is_maximized,
            window_open,
            store_get,
            store_set,
            store_remove,
            store_all,
            store_load,
            read_text_file,
            write_text_file,
            write_binary_file,
            read_data_url,
            reload,
            http_fetch,
            workspace_ensure,
            workspace_list,
            workspace_create,
            workspace_read,
            workspace_write,
            workspace_ls,
            workspace_update_meta,
            workspace_backup,
            workspace_reveal,
            collab_host,
            collab_stop_host,
            collab_discover,
            collab_join,
            collab_send,
            collab_leave,
            collab_state,
            collab_ping,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Easy to Design");
}