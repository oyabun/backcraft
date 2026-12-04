//! Native side of Backcraft: file dialogs and file I/O, and the system keychain.
//!
//! The webview never gets a general file-system API. Rust opens the dialog itself and only writes
//! to paths the user picked in a dialog during this session (`Granted`).

use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

use percent_encoding::percent_decode_str;
use serde::Serialize;
use tauri::ipc::{InvokeBody, Request};
use tauri::{AppHandle, State};
use tauri_plugin_dialog::DialogExt;

const KEYCHAIN_SERVICE: &str = "com.backcraft.editor";

/// Paths the user chose in a save or open dialog. `save_to` may only overwrite these.
#[derive(Default)]
struct Granted(Mutex<HashSet<PathBuf>>);

impl Granted {
    fn add(&self, p: &Path) {
        self.0.lock().unwrap().insert(p.to_path_buf());
    }
    fn has(&self, p: &Path) -> bool {
        self.0.lock().unwrap().contains(p)
    }
}

/// Reads a percent-encoded header (header values are ASCII only; file names may not be).
fn header(req: &Request<'_>, name: &str) -> Result<String, String> {
    let raw = req
        .headers()
        .get(name)
        .and_then(|v| v.to_str().ok())
        .ok_or_else(|| format!("missing header {name}"))?;
    percent_decode_str(raw)
        .decode_utf8()
        .map(|s| s.into_owned())
        .map_err(|e| e.to_string())
}

fn raw_body<'a>(req: &'a Request<'_>) -> Result<&'a [u8], String> {
    match req.body() {
        InvokeBody::Raw(bytes) => Ok(bytes),
        _ => Err("expected a raw byte body".into()),
    }
}

/// Filter shown in the save dialog, from the suggested file name.
fn filter_for(name: &str) -> (&'static str, &'static [&'static str]) {
    match Path::new(name).extension().and_then(|e| e.to_str()).unwrap_or("") {
        "svg" => ("SVG", &["svg"]),
        "pdf" => ("PDF", &["pdf"]),
        "png" => ("PNG", &["png"]),
        _ => ("Backcraft", &["json"]),
    }
}

/// Asks where to save (native dialog), writes the request body there and returns the path,
/// or `None` if the user cancelled.
#[tauri::command]
async fn save_as(app: AppHandle, granted: State<'_, Granted>, request: Request<'_>) -> Result<Option<String>, String> {
    let name = header(&request, "name")?;
    let (label, exts) = filter_for(&name);
    let picked = app.dialog().file().set_file_name(&name).add_filter(label, exts).blocking_save_file();
    let Some(picked) = picked else { return Ok(None) };
    let path = picked.into_path().map_err(|e| e.to_string())?;
    std::fs::write(&path, raw_body(&request)?).map_err(|e| e.to_string())?;
    granted.add(&path);
    Ok(Some(path.to_string_lossy().into_owned()))
}

/// Overwrites a file the user already picked in this session (Save on an open project).
#[tauri::command]
async fn save_to(granted: State<'_, Granted>, request: Request<'_>) -> Result<(), String> {
    let path = PathBuf::from(header(&request, "path")?);
    if !granted.has(&path) {
        return Err("this path was not chosen in a dialog".into());
    }
    std::fs::write(&path, raw_body(&request)?).map_err(|e| e.to_string())
}

#[derive(Serialize)]
struct Opened {
    path: String,
    text: String,
}

/// Native open dialog for a project file. Returns its path and contents, or `None` if cancelled.
#[tauri::command]
async fn open_project(app: AppHandle, granted: State<'_, Granted>) -> Result<Option<Opened>, String> {
    let picked = app.dialog().file().add_filter("Backcraft", &["json"]).blocking_pick_file();
    let Some(picked) = picked else { return Ok(None) };
    let path = picked.into_path().map_err(|e| e.to_string())?;
    let text = std::fs::read_to_string(&path).map_err(|e| e.to_string())?;
    granted.add(&path);
    Ok(Some(Opened { path: path.to_string_lossy().into_owned(), text }))
}

fn entry(name: &str) -> Result<keyring::Entry, String> {
    keyring::Entry::new(KEYCHAIN_SERVICE, name).map_err(|e| e.to_string())
}

/// Reads a secret from the system keychain (macOS Keychain, Windows Credential Manager, Secret Service).
#[tauri::command]
fn secret_get(name: String) -> Result<Option<String>, String> {
    match entry(&name)?.get_password() {
        Ok(v) => Ok(Some(v)),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(e) => Err(e.to_string()),
    }
}

/// Stores a secret in the system keychain; an empty value deletes it.
#[tauri::command]
fn secret_set(name: String, value: String) -> Result<(), String> {
    let e = entry(&name)?;
    if value.is_empty() {
        return match e.delete_credential() {
            Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
            Err(err) => Err(err.to_string()),
        };
    }
    e.set_password(&value).map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_http::init())
        .manage(Granted::default())
        .invoke_handler(tauri::generate_handler![save_as, save_to, open_project, secret_get, secret_set])
        .run(tauri::generate_context!())
        .expect("error while running Backcraft");
}
