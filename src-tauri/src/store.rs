//! Key/value persistence backed by a real file in the OS app-data directory.
//!
//! Replaces webview `localStorage`, which under Tauri is origin-scoped (a protocol
//! or port change silently orphans every key) and capped at ~5MB - ETD alone stores
//! up to 20 full document snapshots in `easy-to-design-snaps-v1`.
//!
//! Deliberately not `tauri-plugin-store`: the whole thing is a `HashMap` plus one
//! `fs::write`, so a plugin would be more code than the thing it replaces.

use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;
use std::sync::RwLock;

use tauri::{AppHandle, Manager};

/// Name of the single JSON file inside the app-data directory.
const FILE: &str = "store.json";

pub struct Store {
    map: RwLock<HashMap<String, String>>,
    path: RwLock<Option<PathBuf>>,
}

impl Default for Store {
    fn default() -> Self {
        Self {
            map: RwLock::new(HashMap::new()),
            path: RwLock::new(None),
        }
    }
}

impl Store {
    /// Read `store.json` off disk. A missing file is an empty store, not an error:
    /// first launch is the normal case. A *corrupt* file is preserved as
    /// `store.corrupt.json` so a bad write can never destroy a user's work.
    pub fn load(&self, app: &AppHandle) -> Result<(), String> {
        let dir = app
            .path()
            .app_data_dir()
            .map_err(|e| format!("app data dir unavailable: {e}"))?;
        fs::create_dir_all(&dir).map_err(|e| format!("create {}: {e}", dir.display()))?;
        let path = dir.join(FILE);

        let map = match fs::read_to_string(&path) {
            Ok(raw) => match serde_json::from_str::<HashMap<String, String>>(&raw) {
                Ok(m) => m,
                Err(_) => {
                    let _ = fs::rename(&path, dir.join("store.corrupt.json"));
                    HashMap::new()
                }
            },
            Err(_) => HashMap::new(),
        };

        *self.map.write().unwrap_or_else(|e| e.into_inner()) = map;
        *self.path.write().unwrap_or_else(|e| e.into_inner()) = Some(path);
        Ok(())
    }

    pub fn get(&self, key: &str) -> Option<String> {
        self.map
            .read()
            .unwrap_or_else(|e| e.into_inner())
            .get(key)
            .cloned()
    }

    pub fn all(&self) -> HashMap<String, String> {
        self.map
            .read()
            .unwrap_or_else(|e| e.into_inner())
            .clone()
    }

    pub fn set(&self, key: &str, value: &str) -> Result<(), String> {
        {
            let mut map = self.map.write().unwrap_or_else(|e| e.into_inner());
            map.insert(key.to_string(), value.to_string());
        }
        self.flush()
    }

    pub fn remove(&self, key: &str) -> Result<(), String> {
        {
            let mut map = self.map.write().unwrap_or_else(|e| e.into_inner());
            map.remove(key);
        }
        self.flush()
    }

    fn flush(&self) -> Result<(), String> {
        let path = self
            .path
            .read()
            .unwrap_or_else(|e| e.into_inner())
            .clone()
            .ok_or_else(|| "store not loaded".to_string())?;
        let guard = self.map.read().unwrap_or_else(|e| e.into_inner());
        let json = serde_json::to_string(&*guard).map_err(|e| e.to_string())?;
        // Write-then-rename so a crash mid-write cannot truncate the file.
        let tmp = path.with_extension("json.tmp");
        fs::write(&tmp, json).map_err(|e| format!("write {}: {e}", tmp.display()))?;
        drop(guard);
        fs::rename(&tmp, &path).map_err(|e| format!("rename into {}: {e}", path.display()))
    }
}