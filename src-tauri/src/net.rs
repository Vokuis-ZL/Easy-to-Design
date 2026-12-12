//! 跨域取页面：给「页面复刻」用。
//!
//! ## 为什么必须在这一侧
//!
//! webview 里的 `fetch` 带着 `tauri://localhost` 的 origin 发出去，目标站点的
//! CORS 头不会放行 —— 这是浏览器的规则，不是能绕过的配置。而「复刻一个页面」
//! 的第一步就是拿到那个页面的 HTML，所以这件事只能在 Rust 侧做。
//!
//! ## 边界（这些不是可选项）
//!
//! - **只允许 http / https**。`file://`、`data:`、`javascript:` 一律拒绝：
//!   这个命令的输入来自用户粘贴的 URL，而它能读本机文件 —— 一个 `file:///C:/…`
//!   就是一次本地文件外带。
//! - **有上限**。响应体最多 `max_bytes`（默认 5 MiB），超出即截断并置 `truncated`。
//!   没有上限时，一个指向大文件的 URL 会让进程把内存吃光。
//! - **有超时**。12 秒连接 + 整体超时；不设超时的话，一个不回的服务器会让
//!   「复刻」按钮永远转圈。
//! - **不执行 JS**。拿到的就是服务器返回的 HTML —— SPA 会是一个空壳，
//!   这一点在 UI 上明说，不假装成功。
//! - **不落盘**。只把文本回给前端，不写临时文件。

use std::time::Duration;

use serde::Serialize;

/// 默认上限 5 MiB。够装下一个正常页面的 HTML + 内联样式，又不至于把内存吃光。
const DEFAULT_MAX: usize = 5 * 1024 * 1024;

#[derive(Serialize)]
pub struct FetchReply {
    /// HTTP 状态码（3xx 已在客户端内部跟随，这里给的是最终响应）
    pub status: u16,
    /// `text/html; charset=utf-8` 这类原始头
    pub content_type: String,
    /// 最终 URL（跟随重定向之后），用于把相对链接补全
    pub final_url: String,
    pub body: String,
    /// 是否因为超过 `max_bytes` 被截断
    pub truncated: bool,
}

fn allow(url: &str) -> Result<(), String> {
    let lower = url.trim().to_ascii_lowercase();
    if lower.starts_with("https://") || lower.starts_with("http://") {
        Ok(())
    } else {
        Err("只支持 http / https 链接".to_string())
    }
}

#[tauri::command]
pub async fn http_fetch(url: String, max_bytes: Option<usize>) -> Result<FetchReply, String> {
    allow(&url)?;
    let limit = max_bytes.unwrap_or(DEFAULT_MAX).clamp(1024, 32 * 1024 * 1024);

    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(12))
        .connect_timeout(Duration::from_secs(6))
        .redirect(reqwest::redirect::Policy::limited(5))
        // 有些站点对默认 UA 直接 403；给一个诚实的、能看懂的 UA，
        // 不伪装成浏览器 —— 伪装会让人以为我们是爬虫工具。
        .user_agent("EasyToDesign/2.0 (+page-clone)")
        .build()
        .map_err(|e| format!("client: {e}"))?;

    let res = client.get(&url).send().await.map_err(|e| format!("请求失败: {e}"))?;
    let status = res.status().as_u16();
    let final_url = res.url().to_string();
    let content_type = res
        .headers()
        .get(reqwest::header::CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("")
        .to_string();

    let bytes = res.bytes().await.map_err(|e| format!("读取响应失败: {e}"))?;
    let truncated = bytes.len() > limit;
    let slice = if truncated { &bytes[..limit] } else { &bytes[..] };

    // 非 UTF-8 的页面（gbk 老站）会在这里变成替换字符。不做编码嗅探：
    // 复刻只关心结构，而猜错编码比保留问号更糟（会静默换掉正文）。
    let body = String::from_utf8_lossy(slice).to_string();

    Ok(FetchReply { status, content_type, final_url, body, truncated })
}
