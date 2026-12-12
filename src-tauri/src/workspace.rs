//! Multi-project workspace: one directory per project, under `Desktop/ETD-user`.
//!
//! ## Why the desktop
//!
//! Projects are the one thing a user must be able to find without this app: an
//! `AppData` folder is invisible in a file manager, so "where did my work go" becomes a
//! support question. Desktop is the one location every OS already agrees on.
//!
//! ## Why every command takes a `file` name and a whitelist
//!
//! The webview could ask for any path; it may not. Both `id` and `file` go through
//! [`safe_segment`] / [`safe_rel`] before touching the filesystem, so a compromised or
//! merely buggy frontend cannot read or write outside `project/<id>/`. `..`, absolute
//! paths and backslashes are rejected outright rather than canonicalised — the caller
//! has no legitimate reason to send them, and "no legitimate reason" is the cheapest
//! rule to audit.
//!
//! ## Why Rust knows nothing about `Doc`
//!
//! Pages travel as opaque JSON text. The same reasoning as `collab.rs`: the caller owns
//! the document shape, this module only moves bytes. A new `Doc` field therefore never
//! requires a Rust change, and a stale Rust parser can never silently drop a field.

use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::{SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

use crate::write_atomic;

/// Fixed on purpose: the workspace must not move under the user's feet between runs.
const ROOT_NAME: &str = "ETD-user";
const PROJECT_SUFFIX: &str = "bak-";
const META_FILE: &str = "project.json";

/// The five files a project is made of. `doc.json` and friends are the documents;
/// `project.json` is handled by the create / update-meta commands only, so it is
/// deliberately absent here.
const DOC_FILES: [&str; 4] = ["doc.json", "ui.json", "snaps.json", "trash.json"];

// ---------------------------------------------------------------- model

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjectMeta {
    pub id: String,
    pub name: String,
    pub description: String,
    /// One of `lib/ir.ts`'s six `Platform` ids. Kept as a plain string on purpose:
    /// Rust must not be the place that decides what a project may target.
    pub language: String,
    pub icon: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceListing {
    pub root: String,
    pub projects: Vec<ProjectMeta>,
}

// ---------------------------------------------------------------- path safety

/// One path component that cannot escape its parent.
fn safe_segment(seg: &str) -> Result<&str, String> {
    if seg.is_empty() {
        return Err("empty path segment".into());
    }
    if seg == "." || seg == ".." || seg.contains("..") {
        return Err(format!("path segment escapes its parent: {seg}"));
    }
    if seg.contains('/') || seg.contains('\\') || seg.contains('\0') {
        return Err(format!("path segment is not a single component: {seg}"));
    }
    // `C:` / `foo:bar` — colon is legal on Linux and illegal on Windows, so it is
    // banned everywhere rather than platform-conditional.
    if seg.contains(':') {
        return Err(format!("path segment contains a drive/stream separator: {seg}"));
    }
    Ok(seg)
}

/// Map a requested file name onto a relative path inside a project directory.
///
/// Only the four known documents, or `ai/<convId>.json`, pass. `ai` is the one nested
/// case the workspace actually has (one file per AI conversation), so the second
/// component is validated rather than pattern-matched.
fn safe_rel(file: &str) -> Result<PathBuf, String> {
    if DOC_FILES.contains(&file) {
        return Ok(PathBuf::from(file));
    }
    if let Some(rest) = file.strip_prefix("ai/") {
        let name = safe_segment(rest)?;
        if !name.ends_with(".json") {
            return Err(format!("not an ai conversation file: {file}"));
        }
        return Ok(PathBuf::from("ai").join(name));
    }
    Err(format!("file not in the workspace whitelist: {file}"))
}

fn project_dir(root: &Path, id: &str) -> Result<PathBuf, String> {
    Ok(root.join("project").join(safe_segment(id)?))
}

// ---------------------------------------------------------------- clock

/// Milliseconds since the epoch as an ISO-8601 UTC string.
///
/// `SystemTime` has no formatter and pulling in `chrono`/`time` for one timestamp would
/// break "no new Cargo dependencies". Howard Hinnant's civil-from-days conversion is 12
/// lines and is exact for every day this century.
fn iso_from_ms(ms: i64) -> String {
    let secs = ms.div_euclid(1000);
    let millis = ms.rem_euclid(1000);
    let days = secs.div_euclid(86_400);
    let tod = secs.rem_euclid(86_400);

    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097);
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let day = doy - (153 * mp + 2) / 5 + 1;
    let month = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = yoe + era * 400 + if month <= 2 { 1 } else { 0 };

    format!(
        "{year:04}-{month:02}-{day:02}T{:02}:{:02}:{:02}.{millis:03}Z",
        tod / 3600,
        (tod % 3600) / 60,
        tod % 60
    )
}

fn now_iso() -> String {
    iso_from_ms(
        SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_millis() as i64)
            .unwrap_or(0),
    )
}

// ---------------------------------------------------------------- core (testable)

/// Create `<desktop>/ETD-user/project` and return the root.
///
/// `workspace_ensure` is marked `probe: true` in `DevMonitor`, i.e. the dev panel may
/// call it on "refresh". `create_dir_all` is idempotent, so probing it cannot destroy
/// anything — but it must not touch an existing project's files, and it does not.
pub fn ensure_root(root: &Path) -> Result<PathBuf, String> {
    fs::create_dir_all(root.join("project"))
        .map_err(|e| format!("create {}: {e}", root.join("project").display()))?;
    Ok(root.to_path_buf())
}

/// Every readable project, newest first.
///
/// A directory we cannot read is **skipped**, never fatal: one corrupted project must
/// not blank the launcher for the other nine.
pub fn list_at(root: &Path) -> WorkspaceListing {
    let mut projects: Vec<ProjectMeta> = Vec::new();
    let base = root.join("project");
    let Ok(entries) = fs::read_dir(&base) else {
        return WorkspaceListing {
            root: root.display().to_string(),
            projects,
        };
    };
    for entry in entries.flatten() {
        let path = entry.path();
        if !path.is_dir() {
            continue;
        }
        let Some(name) = path.file_name().and_then(|n| n.to_str()) else {
            continue;
        };
        // Backups live beside the projects and would otherwise show up as duplicates.
        if name.contains(PROJECT_SUFFIX) {
            continue;
        }
        let Ok(raw) = fs::read_to_string(path.join(META_FILE)) else {
            continue;
        };
        let Ok(meta) = serde_json::from_str::<ProjectMeta>(&raw) else {
            continue;
        };
        projects.push(meta);
    }
    // ISO-8601 UTC strings sort chronologically as plain text, so no parsing here.
    projects.sort_by(|a, b| b.updated_at.cmp(&a.updated_at));
    WorkspaceListing {
        root: root.display().to_string(),
        projects,
    }
}

/// Create a project directory with its metadata and a placeholder document.
///
/// A duplicate id is refused rather than merged: two projects sharing one directory
/// would have their documents overwrite each other, and the second one to be written
/// would win silently.
pub fn create_at(root: &Path, mut meta: ProjectMeta) -> Result<ProjectMeta, String> {
    let dir = project_dir(root, &meta.id)?;
    if dir.exists() {
        return Err(format!("project already exists: {}", meta.id));
    }
    fs::create_dir_all(dir.join("ai")).map_err(|e| format!("create {}: {e}", dir.display()))?;

    let now = now_iso();
    if meta.created_at.is_empty() {
        meta.created_at = now.clone();
    }
    meta.updated_at = now;
    write_atomic(
        &dir.join(META_FILE).display().to_string(),
        serde_json::to_string_pretty(&meta).map_err(|e| e.to_string())?.as_bytes(),
    )?;
    write_atomic(
        &dir.join("doc.json").display().to_string(),
        b"{}",
    )?;
    Ok(meta)
}

pub fn read_at(root: &Path, id: &str, file: &str) -> Result<Option<String>, String> {
    let dir = project_dir(root, id)?;
    let rel = safe_rel(file)?;
    match fs::read_to_string(dir.join(rel)) {
        Ok(s) => Ok(Some(s)),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(e) => Err(format!("read {file}: {e}")),
    }
}

pub fn write_at(root: &Path, id: &str, file: &str, contents: &str) -> Result<(), String> {
    let dir = project_dir(root, id)?;
    let rel = safe_rel(file)?;
    if !dir.is_dir() {
        return Err(format!("no such project: {id}"));
    }
    // This is the user's only copy of their work, so a torn write must never be
    // possible. `write_atomic` is lib.rs's, not a second copy.
    write_atomic(&dir.join(rel).display().to_string(), contents.as_bytes())
}

/// Replace the metadata, keeping the original `createdAt`.
///
/// `createdAt` is deliberately **not** taken from the argument: the frontend does not
/// have it (it does not re-read the file before every rename), so trusting it would let
/// a stale value rewrite a project's birth date.
pub fn update_meta_at(root: &Path, id: &str, meta: ProjectMeta) -> Result<ProjectMeta, String> {
    let dir = project_dir(root, id)?;
    let file = dir.join(META_FILE);
    let raw = fs::read_to_string(&file).map_err(|e| format!("read {}: {e}", file.display()))?;
    let mut existing: ProjectMeta =
        serde_json::from_str(&raw).map_err(|e| format!("{} is not a project: {e}", file.display()))?;
    existing.name = meta.name;
    existing.description = meta.description;
    existing.language = meta.language;
    existing.icon = meta.icon;
    existing.updated_at = now_iso();
    write_atomic(
        &file.display().to_string(),
        serde_json::to_string_pretty(&existing).map_err(|e| e.to_string())?.as_bytes(),
    )?;
    Ok(existing)
}

/// Copy the whole project directory next to it, stamped. Returns the new path.
pub fn backup_at(root: &Path, id: &str) -> Result<String, String> {
    let src = project_dir(root, id)?;
    if !src.is_dir() {
        return Err(format!("no such project: {id}"));
    }
    let stamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    let dst = root
        .join("project")
        .join(format!("{id}{PROJECT_SUFFIX}{stamp}"));
    copy_tree(&src, &dst)?;
    Ok(dst.display().to_string())
}

fn copy_tree(src: &Path, dst: &Path) -> Result<(), String> {
    fs::create_dir_all(dst).map_err(|e| format!("create {}: {e}", dst.display()))?;
    for entry in fs::read_dir(src).map_err(|e| format!("read {}: {e}", src.display()))? {
        let entry = entry.map_err(|e| e.to_string())?;
        let from = entry.path();
        let to = dst.join(entry.file_name());
        if from.is_dir() {
            copy_tree(&from, &to)?;
        } else {
            fs::copy(&from, &to).map_err(|e| format!("copy {}: {e}", from.display()))?;
        }
    }
    Ok(())
}

/// Show a directory in the platform file manager.
///
/// Failures are swallowed: "reveal" is a convenience, and a machine with no file
/// manager (or a stripped-down container) must not turn a stray click into an error
/// dialog — and above all must not panic.
fn reveal_dir(dir: &Path) {
    let launched = {
        #[cfg(target_os = "windows")]
        {
            // `/select,` (with the comma) is what makes Explorer highlight the folder.
            Command::new("explorer")
                .arg(format!("/select,{}", dir.display()))
                .spawn()
                .map(|_| ())
        }
        #[cfg(target_os = "macos")]
        {
            Command::new("open").arg(dir).spawn().map(|_| ())
        }
        #[cfg(all(not(target_os = "windows"), not(target_os = "macos")))]
        {
            Command::new("xdg-open").arg(dir).spawn().map(|_| ())
        }
    };
    let _ = launched;
}

// ---------------------------------------------------------------- commands

fn desktop_root(app: &AppHandle) -> Result<PathBuf, String> {
    let desktop = app
        .path()
        .desktop_dir()
        .map_err(|e| format!("desktop dir unavailable: {e}"))?;
    Ok(desktop.join(ROOT_NAME))
}

/// Create the workspace root and report it. Read-only from the user's point of view.
#[tauri::command]
pub fn workspace_ensure(app: AppHandle) -> Result<String, String> {
    let root = ensure_root(&desktop_root(&app)?)?;
    Ok(root.display().to_string())
}

#[tauri::command]
pub fn workspace_list(app: AppHandle) -> Result<WorkspaceListing, String> {
    let root = desktop_root(&app)?;
    // No `ensure_root` here: listing is a probe, and probing must not create folders on
    // a machine that has never opened ETD. A missing root is simply an empty list.
    Ok(list_at(&root))
}

#[tauri::command]
pub fn workspace_create(app: AppHandle, meta: ProjectMeta) -> Result<ProjectMeta, String> {
    let root = ensure_root(&desktop_root(&app)?)?;
    create_at(&root, meta)
}

#[tauri::command]
pub fn workspace_read(app: AppHandle, id: String, file: String) -> Result<Option<String>, String> {
    read_at(&desktop_root(&app)?, &id, &file)
}

#[tauri::command]
pub fn workspace_write(
    app: AppHandle,
    id: String,
    file: String,
    contents: String,
) -> Result<(), String> {
    write_at(&desktop_root(&app)?, &id, &file, &contents)
}

#[tauri::command]
pub fn workspace_update_meta(
    app: AppHandle,
    id: String,
    meta: ProjectMeta,
) -> Result<ProjectMeta, String> {
    update_meta_at(&desktop_root(&app)?, &id, meta)
}

#[tauri::command]
pub fn workspace_backup(app: AppHandle, id: String) -> Result<String, String> {
    backup_at(&desktop_root(&app)?, &id)
}

#[tauri::command]
pub fn workspace_reveal(app: AppHandle, id: String) -> Result<(), String> {
    let dir = project_dir(&desktop_root(&app)?, &id)?;
    reveal_dir(&dir);
    Ok(())
}

// ---------------------------------------------------------------- tests

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicU64, Ordering};

    static COUNTER: AtomicU64 = AtomicU64::new(0);

    /// A throwaway root. Uniqued by pid + counter because cargo runs tests in threads
    /// inside one process, so a fixed name would collide with itself.
    fn scratch(tag: &str) -> PathBuf {
        let n = COUNTER.fetch_add(1, Ordering::SeqCst);
        let dir = std::env::temp_dir().join(format!("etd-ws-{}-{}-{}", tag, std::process::id(), n));
        let _ = fs::remove_dir_all(&dir);
        ensure_root(&dir).expect("scratch root");
        dir
    }

    fn meta(id: &str) -> ProjectMeta {
        ProjectMeta {
            id: id.into(),
            name: "demo".into(),
            description: String::new(),
            language: "react".into(),
            icon: "🚀".into(),
            created_at: String::new(),
            updated_at: String::new(),
        }
    }

    #[test]
    fn the_epoch_formats_as_iso() {
        assert_eq!(iso_from_ms(0), "1970-01-01T00:00:00.000Z");
        // A leap day, and an instant with milliseconds: the two places a hand-rolled
        // civil conversion normally goes wrong.
        assert_eq!(iso_from_ms(1_709_164_800_123), "2024-02-29T00:00:00.123Z");
        assert_eq!(iso_from_ms(1_700_000_000_000), "2023-11-14T22:13:20.000Z");
    }

    #[test]
    fn traversal_is_refused_at_every_segment() {
        for bad in [
            "../escape.json",
            "..\\escape.json",
            "/etc/passwd",
            "C:\\Windows\\win.ini",
            "ai/../../../etc/passwd",
            "ai/..",
            "",
        ] {
            assert!(safe_rel(bad).is_err(), "accepted {bad:?}");
        }
        for bad in ["..", "a/b", "a\\b", "C:", "", "a:b"] {
            assert!(safe_segment(bad).is_err(), "accepted {bad:?}");
        }
    }

    #[test]
    fn only_known_files_are_readable() {
        assert!(safe_rel("doc.json").is_ok());
        assert!(safe_rel("ai/c1.json").is_ok());
        for bad in ["project.json", "doc.json.bak", "ai/c1.txt", "other.json"] {
            assert!(safe_rel(bad).is_err(), "accepted {bad:?}");
        }
    }

    #[test]
    fn a_write_survives_a_read() {
        let root = scratch("rw");
        let made = create_at(&root, meta("p1")).expect("create");
        write_at(&root, "p1", "doc.json", r#"{"pages":[]}"#).expect("write");
        let back = read_at(&root, "p1", "doc.json").expect("read");
        assert_eq!(back.as_deref(), Some(r#"{"pages":[]}"#));
        // A file nobody wrote is `None`, not an error — "no snapshots yet" is normal.
        assert_eq!(read_at(&root, "p1", "snaps.json").expect("read"), None);
        // Nothing outside the project is reachable.
        assert!(write_at(&root, "../p1", "doc.json", "x").is_err());
        assert!(made.updated_at.ends_with('Z'));
    }

    #[test]
    fn a_duplicate_id_is_refused() {
        let root = scratch("dup");
        create_at(&root, meta("same")).expect("create");
        let err = create_at(&root, meta("same")).expect_err("second create must fail");
        assert!(err.contains("already exists"), "{err}");
    }

    #[test]
    fn an_unreadable_project_is_skipped_not_fatal() {
        let root = scratch("bad");
        create_at(&root, meta("good")).expect("create");
        // A directory with no metadata, one with garbage, and a stray file.
        fs::create_dir_all(root.join("project/empty")).unwrap();
        fs::create_dir_all(root.join("project/junk")).unwrap();
        fs::write(root.join("project/junk/project.json"), "{not json").unwrap();
        fs::write(root.join("project/stray.json"), "{}").unwrap();

        let listed = list_at(&root);
        assert_eq!(listed.projects.len(), 1, "{:?}", listed.projects);
        assert_eq!(listed.projects[0].id, "good");
        assert!(listed.root.contains("etd-ws-bad"));
    }

    #[test]
    fn a_missing_root_lists_empty_rather_than_failing() {
        let ghost = std::env::temp_dir().join("etd-ws-ghost-does-not-exist-xyz");
        let _ = fs::remove_dir_all(&ghost);
        assert!(list_at(&ghost).projects.is_empty());
    }

    #[test]
    fn newest_project_comes_first_and_backups_are_hidden() {
        let root = scratch("order");
        let mut a = meta("older");
        a.updated_at = "2020-01-01T00:00:00.000Z".into();
        let mut b = meta("newer");
        b.updated_at = "2026-01-01T00:00:00.000Z".into();
        create_at(&root, a).expect("create a");
        create_at(&root, b).expect("create b");
        backup_at(&root, "newer").expect("backup");

        let listed = list_at(&root);
        assert_eq!(listed.projects.len(), 2, "a backup showed up as a project");
        assert_eq!(listed.projects[0].id, "newer");
        assert_eq!(listed.projects[1].id, "older");
    }

    #[test]
    fn renaming_keeps_the_birth_date_and_moves_the_modified_one() {
        let root = scratch("meta");
        let made = create_at(&root, meta("ren")).expect("create");
        let mut patch = meta("ren");
        patch.name = "renamed".into();
        patch.created_at = "1999-01-01T00:00:00.000Z".into();
        patch.updated_at = "1999-01-01T00:00:00.000Z".into();

        let stale = patch.updated_at.clone();
        let after = update_meta_at(&root, "ren", patch).expect("update");
        assert_eq!(after.name, "renamed");
        assert_eq!(
            after.created_at, made.created_at,
            "a stale createdAt from the frontend overwrote the real one"
        );
        assert_ne!(after.updated_at, stale, "updatedAt was not refreshed");
    }

    #[test]
    fn a_backup_is_a_full_copy_outside_the_listing() {
        let root = scratch("bak");
        create_at(&root, meta("b1")).expect("create");
        write_at(&root, "b1", "doc.json", r#"{"pages":[1]}"#).expect("write");

        let path = backup_at(&root, "b1").expect("backup");
        let copy = PathBuf::from(&path);
        assert!(copy.exists());
        assert!(copy.join("doc.json").exists());
        assert!(copy.join("project.json").exists());
        assert_eq!(fs::read_to_string(copy.join("doc.json")).unwrap(), r#"{"pages":[1]}"#);
        // The original is untouched — a backup is a copy, not a move.
        assert!(root.join("project/b1/doc.json").exists());
        assert!(backup_at(&root, "nope").is_err());
    }

    #[test]
    fn writing_into_a_project_that_does_not_exist_fails() {
        let root = scratch("ghost");
        assert!(write_at(&root, "nope", "doc.json", "{}").is_err());
    }
}
// ---------------------------------------------------------------- listing

/// One file the AI tools may read.
///
/// 只列**白名单内**的文件（`DOC_FILES` + `ai/*.json`）：这不是「为了省事」，
/// 而是和读写用同一张表。列出来的东西一定读得到，读得到的东西一定列得出来 ——
/// 否则模型会对着一个「看得见但打不开」的路径反复试。
#[derive(serde::Serialize)]
pub struct FileEntry {
    pub path: String,
    pub size: u64,
}

#[tauri::command]
pub fn workspace_ls(app: AppHandle, id: String) -> Result<Vec<FileEntry>, String> {
    let root = desktop_root(&app)?;
    let dir = project_dir(&root, &id)?;
    if !dir.is_dir() {
        return Err(format!("no such project: {id}"));
    }
    let mut out: Vec<FileEntry> = Vec::new();
    for name in DOC_FILES {
        if let Ok(md) = fs::metadata(dir.join(name)) {
            out.push(FileEntry { path: name.to_string(), size: md.len() });
        }
    }
    if let Ok(rd) = fs::read_dir(dir.join("ai")) {
        for e in rd.flatten() {
            let name = e.file_name().to_string_lossy().to_string();
            if !name.ends_with(".json") {
                continue;
            }
            let size = e.metadata().map(|m| m.len()).unwrap_or(0);
            out.push(FileEntry { path: format!("ai/{name}"), size });
        }
    }
    out.sort_by(|a, b| a.path.cmp(&b.path));
    Ok(out)
}
