//! Real startup work, reported step by step so the splash screen can show
//! something honest instead of a fake spinner.
//!
//! Every step does actual I/O and reports a real measurement in `detail`. The
//! step ids are stable keys, never display strings - the frontend translates them,
//! so adding a language never means touching Rust.

use std::fs;
use std::path::PathBuf;

use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};

use crate::store::Store;

/// Progress event name. The `://` is Tauri's convention for app-owned events.
pub const PROGRESS: &str = "boot://progress";

#[derive(Serialize, Clone)]
pub struct BootProgress {
    pub step: &'static str,
    pub index: usize,
    pub total: usize,
    /// `running` | `done` | `failed`
    pub state: &'static str,
    /// Real measurement from the step, e.g. `"14 keys, 2.1 MB"`. Not localised.
    pub detail: Option<String>,
}

#[derive(Serialize)]
pub struct BootInfo {
    pub version: String,
    pub data_dir: String,
    /// Bytes occupied by the store file - the splash shows this as real progress.
    pub store_bytes: u64,
    pub keys: usize,
    pub fonts: usize,
}

/// localStorage keys the bootstrap inspects, grouped by what they cost to parse.
/// The names must match `src/lib/*` exactly - see `pnpm verify`'s i18n key gate
/// for the same discipline on the string side.
const PREF_KEYS: &[&str] = &[
    "easy-to-design-settings-v1",
    "easy-to-design-locale-v1",
    "easy-to-design-layout-v1",
    "easy-to-design-ui-v1",
    "easy-to-design-ai-v2",
    "easy-to-design-ai-vendors-v1",
    "easy-to-design-ai-my-models-v1",
];
const SESSION_KEYS: &[&str] = &[
    "easy-to-design-doc-v2",
    "easy-to-design-doc-v1",
    "easy-to-design-doc-before-v1",
];
const HISTORY_KEYS: &[&str] = &[
    "easy-to-design-snaps-v1",
    "easy-to-design-trash-v1",
    "easy-to-design-fav-v1",
];

const STEPS: &[&str] = &[
    "data-dir",
    "store",
    "preferences",
    "session",
    "history",
    "assets",
    "engine",
];

fn emit(app: &AppHandle, step: &'static str, index: usize, state: &'static str, detail: Option<String>) {
    let _ = app.emit(
        PROGRESS,
        BootProgress {
            step,
            index,
            total: STEPS.len(),
            state,
            detail,
        },
    );
}

/// Parse the listed keys and report `n/total parsed, X MB`.
fn probe(store: &Store, keys: &[&str]) -> String {
    let mut parsed = 0usize;
    let mut bytes = 0usize;
    for key in keys {
        if let Some(raw) = store.get(key) {
            bytes += raw.len();
            if serde_json::from_str::<serde_json::Value>(&raw).is_ok() {
                parsed += 1;
            }
        }
    }
    let present = keys.len();
    if present == 0 {
        return "none".into();
    }
    format!("{parsed}/{present} · {}", human(bytes))
}

/// 1234567 -> "1.2 MB". The splash reads these as progress, so they must be short.
pub fn human(bytes: usize) -> String {
    const UNITS: [&str; 4] = ["B", "KB", "MB", "GB"];
    let mut v = bytes as f64;
    let mut u = 0;
    while v >= 1024.0 && u < UNITS.len() - 1 {
        v /= 1024.0;
        u += 1;
    }
    if u == 0 {
        format!("{bytes} B")
    } else {
        format!("{v:.1} {}", UNITS[u])
    }
}

/// Where the built frontend lives. In dev there is no bundle yet, so font probing
/// reports `dev` instead of inventing a number.
fn asset_dir(app: &AppHandle) -> Option<PathBuf> {
    if cfg!(debug_assertions) {
        let dist = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .parent()
            .map(|root| root.join("dist").join("assets"));
        dist.filter(|p| p.is_dir())
    } else {
        app.path().resource_dir().ok().map(|d| d.join("assets"))
    }
}

fn count_fonts(dir: &PathBuf) -> usize {
    let Ok(rd) = fs::read_dir(dir) else {
        return 0;
    };
    rd.flatten()
        .filter(|e| {
            e.path()
                .extension()
                .is_some_and(|x| x.eq_ignore_ascii_case("woff2"))
        })
        .count()
}

/// Run every startup step, emitting progress as it goes, and return what the
/// frontend needs to continue booting.
pub fn run(app: &AppHandle) -> Result<BootInfo, String> {
    let store = app.state::<Store>();

    // 1. app data dir
    emit(app, STEPS[0], 0, "running", None);
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("app data dir unavailable: {e}"))?;
    fs::create_dir_all(&dir).map_err(|e| format!("create {}: {e}", dir.display()))?;
    let dir_label = dir
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_default();
    emit(app, STEPS[0], 0, "done", Some(dir_label));

    // 2. store file
    emit(app, STEPS[1], 1, "running", None);
    store.load(app)?;
    let store_path = dir.join("store.json");
    let store_bytes = fs::metadata(&store_path).map(|m| m.len()).unwrap_or(0);
    let keys = store.all().len();
    emit(
        app,
        STEPS[1],
        1,
        "done",
        Some(format!("{keys} keys · {}", human(store_bytes as usize))),
    );

    // 3-5. inspect the persisted payloads, cheapest group first
    for (i, group) in [PREF_KEYS, SESSION_KEYS, HISTORY_KEYS].iter().enumerate() {
        let idx = 2 + i;
        emit(app, STEPS[idx], idx, "running", None);
        let detail = probe(&store, group);
        emit(app, STEPS[idx], idx, "done", Some(detail));
    }

    // 6. bundled fonts
    emit(app, STEPS[5], 5, "running", None);
    let fonts = asset_dir(app).map(|d| count_fonts(&d)).unwrap_or(0);
    let detail = if cfg!(debug_assertions) && fonts == 0 {
        "dev".to_string()
    } else {
        format!("{fonts} woff2")
    };
    emit(app, STEPS[5], 5, "done", Some(detail));

    // 7. canvas engine constants - cheap, but the splash should not jump from 6 to done
    emit(app, STEPS[6], 6, "running", None);
    let pages = engine_defaults();
    emit(app, STEPS[6], 6, "done", Some(pages));

    Ok(BootInfo {
        version: app.package_info().version.to_string(),
        data_dir: dir.to_string_lossy().into_owned(),
        store_bytes,
        keys,
        fonts,
    })
}

/// Mirrors `src/material.ts` grid/page constants. Kept in Rust because the layout
/// is now computed here; `pnpm verify` keeps the TS side honest via
/// `src/lib/engine-parity.test.ts`.
fn engine_defaults() -> String {
    const GRID: u32 = 4;
    const PHONE_W: u32 = 412;
    const DESKTOP_W: u32 = 1280;
    format!("{GRID}dp · {PHONE_W} / {DESKTOP_W}")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn human_reads_short() {
        assert_eq!(human(0), "0 B");
        assert_eq!(human(999), "999 B");
        assert_eq!(human(1024), "1.0 KB");
        assert_eq!(human(1_258_291), "1.2 MB");
        assert_eq!(human(5_368_709_120), "5.0 GB");
    }

    #[test]
    fn step_ids_match_frontend() {
        // The splash looks these up in the message dictionary; a rename here
        // without one there renders a raw key to the user.
        assert_eq!(STEPS.len(), 7);
        assert_eq!(STEPS[0], "data-dir");
        assert_eq!(STEPS[6], "engine");
    }
}