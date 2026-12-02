use serde::Serialize;
use std::io::Write;
use tauri::{Emitter, Manager};
use tauri_plugin_opener::OpenerExt;

#[derive(Clone, Serialize)]
struct UpdateDownloadProgress {
  downloaded: u64,
  total: Option<u64>,
  percent: Option<u8>,
}

/// Downloads a release package (.apk, .exe, .dmg, .AppImage) inside the app
/// and opens it with the OS native installer/package handler without launching a web browser.
#[tauri::command]
async fn download_and_install_package(
  app: tauri::AppHandle,
  url: String,
  file_name: String,
) -> Result<String, String> {
  if !url.starts_with("https://") {
    return Err("Only HTTPS update URLs are allowed.".to_string());
  }

  // Sanitize filename to a single path segment
  let safe_name = std::path::Path::new(&file_name)
    .file_name()
    .and_then(|n| n.to_str())
    .filter(|n| !n.is_empty())
    .unwrap_or("noor-al-quran-update.bin")
    .to_string();

  let base_dir = app
    .path()
    .app_cache_dir()
    .or_else(|_| app.path().temp_dir())
    .map_err(|e| format!("Failed to resolve cache directory: {e}"))?;

  let updates_dir = base_dir.join("updates");
  std::fs::create_dir_all(&updates_dir)
    .map_err(|e| format!("Failed to create updates directory: {e}"))?;

  let dest_path = updates_dir.join(&safe_name);

  let client = reqwest::Client::builder()
    .user_agent("Noor-Al-Quran-Updater/1.0")
    .build()
    .map_err(|e| format!("Failed to initialize HTTP client: {e}"))?;

  let mut response = client
    .get(&url)
    .send()
    .await
    .map_err(|e| format!("Failed to download update: {e}"))?;

  if !response.status().is_success() {
    return Err(format!("Update server returned HTTP {}", response.status()));
  }

  let total = response.content_length();
  let mut downloaded: u64 = 0;
  let mut last_percent: Option<u8> = None;

  let _ = app.emit(
    "update-download-progress",
    UpdateDownloadProgress {
      downloaded: 0,
      total,
      percent: total.map(|_| 0),
    },
  );

  let mut file = std::fs::File::create(&dest_path)
    .map_err(|e| format!("Failed to create update file: {e}"))?;

  while let Some(chunk) = response
    .chunk()
    .await
    .map_err(|e| format!("Download interrupted: {e}"))?
  {
    file
      .write_all(&chunk)
      .map_err(|e| format!("Failed to write update file: {e}"))?;

    downloaded += chunk.len() as u64;
    let percent = total.map(|t| ((downloaded.saturating_mul(100)) / t.max(1)).min(100) as u8);

    if percent != last_percent || total.is_none() {
      last_percent = percent;
      let _ = app.emit(
        "update-download-progress",
        UpdateDownloadProgress {
          downloaded,
          total,
          percent,
        },
      );
    }
  }

  file
    .flush()
    .map_err(|e| format!("Failed to finalize update file: {e}"))?;
  drop(file);

  let path_str = dest_path.to_string_lossy().to_string();
  app
    .opener()
    .open_path(path_str.clone(), None::<&str>)
    .map_err(|e| format!("Downloaded to {path_str}, but failed to launch installer: {e}"))?;

  Ok(path_str)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  #[allow(unused_mut)]
  let mut builder = tauri::Builder::default();

  #[cfg(not(any(target_os = "android", target_os = "ios")))]
  {
    builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
      if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
      }
    }));
    builder = builder.plugin(tauri_plugin_updater::Builder::new().build());
  }

  builder
    .plugin(tauri_plugin_opener::init())
    .plugin(tauri_plugin_process::init())
    .plugin(
      tauri_plugin_log::Builder::default()
        .level(log::LevelFilter::Info)
        .build(),
    )
    .invoke_handler(tauri::generate_handler![download_and_install_package])
    .run(tauri::generate_context!())
    .expect("error while building tauri application");
}
