use serde::Serialize;
use std::io::{Read, Write};
use std::net::TcpListener;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{Duration, Instant};
use tauri::{Emitter, Manager};
use tauri_plugin_opener::OpenerExt;

static OAUTH_GENERATION: AtomicU64 = AtomicU64::new(0);

#[derive(Clone, Serialize)]
struct OAuthLoopbackInfo {
  port: u16,
  redirect_uri: String,
}

fn bind_oauth_listener() -> Result<TcpListener, String> {
  for port in [42813u16, 42814, 42815, 0] {
    if let Ok(listener) = TcpListener::bind(("127.0.0.1", port)) {
      return Ok(listener);
    }
  }
  Err("Failed to bind local OAuth loopback listener on 127.0.0.1".to_string())
}

fn send_http_response(stream: &mut std::net::TcpStream, status: &str, content_type: &str, body: &str) {
  let header = format!(
    "HTTP/1.1 {status}\r\nContent-Type: {content_type}; charset=utf-8\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n",
    body.len()
  );
  let _ = stream.write_all(header.as_bytes());
  let _ = stream.write_all(body.as_bytes());
  let _ = stream.flush();
}

const OAUTH_CALLBACK_HTML: &str = r#"<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Noor Al-Quran — Google Sign-In</title>
  <style>
    :root { color-scheme: light dark; }
    body {
      margin: 0; min-height: 100vh; display: grid; place-items: center;
      font-family: system-ui, -apple-system, sans-serif;
      background: #faf9f6; color: #1b2420;
    }
    @media (prefers-color-scheme: dark) {
      body { background: #0c120e; color: #f3f1ea; }
      .card { background: #141e17; border-color: #26362b; }
    }
    .card {
      max-width: 380px; margin: 20px; padding: 28px 24px; text-align: center;
      border-radius: 20px; border: 1px solid #e5e0d5; background: #ffffff;
      box-shadow: 0 12px 32px rgba(0,0,0,0.08);
    }
    h1 { font-size: 18px; margin: 0 0 8px; }
    p { font-size: 14px; opacity: 0.8; margin: 0 0 18px; line-height: 1.5; }
    .btn {
      display: inline-block; padding: 10px 18px; border-radius: 12px;
      background: #1a4d2e; color: #fff; text-decoration: none; font-weight: 600; font-size: 14px;
    }
  </style>
</head>
<body>
  <div class="card">
    <h1 id="title">Completing Google Sign-In...</h1>
    <p id="desc">Sending your sign-in session securely back to Noor Al-Quran.</p>
    <a id="returnBtn" class="btn" href="nooralquran://oauth" style="display:none">Return to Noor Al-Quran</a>
  </div>
  <script>
    (async function () {
      var rawHash = window.location.hash ? window.location.hash.slice(1) : "";
      var rawSearch = window.location.search ? window.location.search.slice(1) : "";
      var params = {};
      [rawSearch, rawHash].forEach(function (part) {
        if (!part) return;
        new URLSearchParams(part).forEach(function (v, k) { params[k] = v; });
      });
      var deepLink = "nooralquran://oauth" + (window.location.hash || window.location.search || "");
      var btn = document.getElementById("returnBtn");
      btn.href = deepLink;
      if (/Android/i.test(navigator.userAgent)) {
        btn.style.display = "inline-block";
      }
      try {
        var ac = typeof AbortController !== "undefined" ? new AbortController() : null;
        var timer = ac ? setTimeout(function () { ac.abort(); }, 2000) : null;
        await fetch("/oauth/token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(params),
          signal: ac ? ac.signal : undefined
        });
        if (timer) clearTimeout(timer);
      } catch (e) {}
      var hasError = !!params.error;
      document.getElementById("title").textContent = hasError
        ? "Sign-In Cancelled or Blocked"
        : "Sign-In Complete";
      document.getElementById("desc").textContent = hasError
        ? (params.error_description || params.error || "Please return to Noor Al-Quran.")
        : "You can now return to Noor Al-Quran. This tab can be closed.";
      if (/Android/i.test(navigator.userAgent)) {
        setTimeout(function () { window.location.href = deepLink; }, 120);
      }
    })();
  </script>
</body>
</html>"#;

fn read_http_request(stream: &mut std::net::TcpStream) -> Option<(String, String)> {
  let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));
  let mut raw: Vec<u8> = Vec::with_capacity(4096);
  let mut chunk = [0u8; 2048];
  let mut header_end: Option<usize> = None;
  let mut content_length: usize = 0;

  while raw.len() < 65536 {
    match stream.read(&mut chunk) {
      Ok(0) => break,
      Ok(n) => {
        raw.extend_from_slice(&chunk[..n]);
        if header_end.is_none() {
          if let Some(pos) = raw.windows(4).position(|w| w == b"\r\n\r\n") {
            let end = pos + 4;
            header_end = Some(end);
            let headers_str = String::from_utf8_lossy(&raw[..pos]);
            for line in headers_str.lines() {
              if let Some((name, val)) = line.split_once(':') {
                if name.trim().eq_ignore_ascii_case("Content-Length") {
                  content_length = val.trim().parse::<usize>().unwrap_or(0).min(65536);
                }
              }
            }
          }
        }
        if let Some(end) = header_end {
          if raw.len() >= end + content_length {
            break;
          }
        }
      }
      Err(ref e) if e.kind() == std::io::ErrorKind::WouldBlock || e.kind() == std::io::ErrorKind::TimedOut => {
        break;
      }
      Err(_) => return None,
    }
  }

  let end = header_end?;
  let header_str = String::from_utf8_lossy(&raw[..end]).to_string();
  let body_slice = &raw[end..raw.len().min(end + content_length)];
  let body_str = String::from_utf8_lossy(body_slice).to_string();
  Some((header_str, body_str))
}

/// Starts a temporary 1-shot loopback HTTP server on 127.0.0.1 for Google OAuth
/// so system-browser sign-in works cleanly on both Desktop and Android Tauri.
#[tauri::command]
async fn start_oauth_loopback(app: tauri::AppHandle) -> Result<OAuthLoopbackInfo, String> {
  let gen = OAUTH_GENERATION.fetch_add(1, Ordering::SeqCst) + 1;
  // Give any previous loopback listener thread up to ~60ms to notice the generation bump and drop its socket
  std::thread::sleep(Duration::from_millis(65));

  let listener = bind_oauth_listener()?;
  let port = listener.local_addr().map_err(|e| e.to_string())?.port();
  let redirect_uri = format!("http://127.0.0.1:{port}/oauth/callback");
  let _ = listener.set_nonblocking(true);

  std::thread::spawn(move || {
    let deadline = Instant::now() + Duration::from_secs(180);
    while Instant::now() < deadline && OAUTH_GENERATION.load(Ordering::SeqCst) == gen {
      match listener.accept() {
        Ok((mut stream, _)) => {
          let Some((headers, body_str)) = read_http_request(&mut stream) else { continue };
          let first_line = headers.lines().next().unwrap_or("");
          if first_line.starts_with("POST /oauth/token") {
            if let Ok(json_val) = serde_json::from_str::<serde_json::Value>(body_str.trim()) {
              let _ = app.emit("oauth-callback", json_val);
              send_http_response(&mut stream, "200 OK", "application/json", "{\"ok\":true}");
              break;
            } else {
              send_http_response(&mut stream, "400 Bad Request", "application/json", "{\"ok\":false}");
            }
          } else if first_line.starts_with("GET /oauth/callback") {
            send_http_response(&mut stream, "200 OK", "text/html", OAUTH_CALLBACK_HTML);
          } else {
            send_http_response(&mut stream, "404 Not Found", "text/plain", "Not Found");
          }
        }
        Err(ref e) if e.kind() == std::io::ErrorKind::WouldBlock => {
          std::thread::sleep(Duration::from_millis(50));
        }
        Err(_) => break,
      }
    }
  });

  Ok(OAuthLoopbackInfo { port, redirect_uri })
}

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
    .tcp_nodelay(true)
    .pool_max_idle_per_host(8)
    .connect_timeout(Duration::from_secs(15))
    .read_timeout(Duration::from_secs(30))
    .build()
    .map_err(|e| format!("Failed to initialize HTTP client: {e}"))?;

  // Probe final URL, Content-Length, and Accept-Ranges for parallel chunked download
  let head_res = client
    .head(&url)
    .timeout(Duration::from_secs(10))
    .send()
    .await
    .ok();
  let (resolved_url, head_total, supports_ranges) = match head_res {
    Some(res) if res.status().is_success() => {
      let final_url = res.url().to_string();
      let len = res.content_length();
      let is_html = res
        .headers()
        .get(reqwest::header::CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .map(|v| v.to_ascii_lowercase().contains("text/html"))
        .unwrap_or(false);
      if is_html {
        return Err("Installer is not ready yet (update URL returned a web page instead of a binary).".to_string());
      }
      let ranges = res
        .headers()
        .get(reqwest::header::ACCEPT_RANGES)
        .and_then(|v| v.to_str().ok())
        .map(|v| v.eq_ignore_ascii_case("bytes"))
        .unwrap_or(false);
      (final_url, len, ranges)
    }
    _ => (url.clone(), None, false),
  };

  const PARALLEL_THRESHOLD: u64 = 2 * 1024 * 1024; // 2 MB
  const NUM_WORKERS: u64 = 4;

  if supports_ranges {
    if let Some(total) = head_total.filter(|&len| len >= PARALLEL_THRESHOLD) {
      let _ = app.emit(
        "update-download-progress",
        UpdateDownloadProgress {
          downloaded: 0,
          total: Some(total),
          percent: Some(0),
        },
      );

      let file = std::fs::File::create(&dest_path)
        .map_err(|e| format!("Failed to create update file: {e}"))?;
      file
        .set_len(total)
        .map_err(|e| format!("Failed to pre-allocate update file: {e}"))?;

      let shared_file = std::sync::Arc::new(std::sync::Mutex::new(file));
      let downloaded = std::sync::Arc::new(std::sync::atomic::AtomicU64::new(0));
      let last_emit_ms = std::sync::Arc::new(std::sync::atomic::AtomicU64::new(0));
      let started_at = Instant::now();

      let chunk_size = total.div_ceil(NUM_WORKERS);
      let mut handles = Vec::with_capacity(NUM_WORKERS as usize);

      for i in 0..NUM_WORKERS {
        let start = i * chunk_size;
        if start >= total {
          break;
        }
        let end = ((i + 1) * chunk_size - 1).min(total - 1);

        let worker_client = client.clone();
        let worker_url = resolved_url.clone();
        let worker_file = std::sync::Arc::clone(&shared_file);
        let worker_downloaded = std::sync::Arc::clone(&downloaded);
        let worker_last_emit = std::sync::Arc::clone(&last_emit_ms);
        let worker_app = app.clone();

        handles.push(tauri::async_runtime::spawn(async move {
          use std::io::Seek;

          let range_header = format!("bytes={start}-{end}");
          let mut resp = worker_client
            .get(&worker_url)
            .header(reqwest::header::RANGE, range_header)
            .send()
            .await
            .map_err(|e| format!("Parallel chunk download failed: {e}"))?;

          if !resp.status().is_success() {
            return Err(format!("Update server returned HTTP {}", resp.status()));
          }

          let mut write_offset = start;
          let mut buf: Vec<u8> = Vec::with_capacity(256 * 1024);

          while let Some(chunk) = resp
            .chunk()
            .await
            .map_err(|e| format!("Download interrupted: {e}"))?
          {
            buf.extend_from_slice(&chunk);
            let chunk_len = chunk.len() as u64;
            let total_dl = worker_downloaded.fetch_add(chunk_len, std::sync::atomic::Ordering::Relaxed) + chunk_len;

            if buf.len() >= 256 * 1024 {
              let mut guard = worker_file
                .lock()
                .map_err(|_| "File lock poisoned".to_string())?;
              guard
                .seek(std::io::SeekFrom::Start(write_offset))
                .map_err(|e| format!("Failed to seek update file: {e}"))?;
              guard
                .write_all(&buf)
                .map_err(|e| format!("Failed to write update file: {e}"))?;
              write_offset += buf.len() as u64;
              buf.clear();
            }

            let elapsed_ms = started_at.elapsed().as_millis() as u64;
            let prev_ms = worker_last_emit.load(std::sync::atomic::Ordering::Relaxed);
            if elapsed_ms.saturating_sub(prev_ms) >= 120 || total_dl >= total {
              worker_last_emit.store(elapsed_ms, std::sync::atomic::Ordering::Relaxed);
              let pct = ((total_dl.saturating_mul(100)) / total.max(1)).min(100) as u8;
              let _ = worker_app.emit(
                "update-download-progress",
                UpdateDownloadProgress {
                  downloaded: total_dl,
                  total: Some(total),
                  percent: Some(pct),
                },
              );
            }
          }

          if !buf.is_empty() {
            let mut guard = worker_file
              .lock()
              .map_err(|_| "File lock poisoned".to_string())?;
            guard
              .seek(std::io::SeekFrom::Start(write_offset))
              .map_err(|e| format!("Failed to seek update file: {e}"))?;
            guard
              .write_all(&buf)
              .map_err(|e| format!("Failed to write update file: {e}"))?;
          }

          Ok::<(), String>(())
        }));
      }

      for handle in handles {
        handle
          .await
          .map_err(|e| format!("Download worker panicked: {e}"))??;
      }

      let mut guard = shared_file
        .lock()
        .map_err(|_| "File lock poisoned".to_string())?;
      guard
        .flush()
        .map_err(|e| format!("Failed to finalize update file: {e}"))?;
      drop(guard);

      let _ = app.emit(
        "update-download-progress",
        UpdateDownloadProgress {
          downloaded: total,
          total: Some(total),
          percent: Some(100),
        },
      );

      let path_str = dest_path.to_string_lossy().to_string();
      app
        .opener()
        .open_path(path_str.clone(), None::<&str>)
        .map_err(|e| format!("Downloaded update to {path_str}, but failed to open installer: {e}"))?;

      return Ok(path_str);
    }
  }

  // Fallback: single-stream buffered download
  let mut response = client
    .get(&resolved_url)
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

  let raw_file = std::fs::File::create(&dest_path)
    .map_err(|e| format!("Failed to create update file: {e}"))?;
  let mut file = std::io::BufWriter::with_capacity(256 * 1024, raw_file);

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

fn decode_base64_standard(input: &str) -> Result<Vec<u8>, String> {
  let payload = input
    .split_once(";base64,")
    .map(|(_, b64)| b64)
    .unwrap_or(input)
    .trim();

  let mut table = [255u8; 256];
  for (i, &b) in b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
    .iter()
    .enumerate()
  {
    table[b as usize] = i as u8;
  }
  // Also accept URL-safe base64 variants
  table[b'-' as usize] = 62;
  table[b'_' as usize] = 63;

  let mut out = Vec::with_capacity((payload.len() * 3) / 4);
  let mut buf: u32 = 0;
  let mut bits: u8 = 0;

  for byte in payload.bytes() {
    if byte == b'=' || byte.is_ascii_whitespace() {
      continue;
    }
    let val = table[byte as usize];
    if val == 255 {
      return Err("Invalid base64 image payload.".to_string());
    }
    buf = (buf << 6) | (val as u32);
    bits += 6;
    if bits >= 8 {
      bits -= 8;
      out.push(((buf >> bits) & 0xFF) as u8);
    }
  }

  if out.is_empty() {
    return Err("Decoded image payload is empty.".to_string());
  }
  Ok(out)
}

/// Saves a generated PNG verse card to Pictures/Noor-ul-Quran or Downloads/Noor-ul-Quran
/// and optionally opens it in the OS image viewer / share handler.
#[tauri::command]
async fn save_shared_image(
  app: tauri::AppHandle,
  base64_png: String,
  file_name: String,
  open_after_save: bool,
) -> Result<String, String> {
  let bytes = decode_base64_standard(&base64_png)?;

  let raw_name = std::path::Path::new(&file_name)
    .file_name()
    .and_then(|n| n.to_str())
    .filter(|n| !n.is_empty())
    .unwrap_or("noor-ul-quran-verse.png");

  let safe_name = if raw_name.to_lowercase().ends_with(".png") {
    raw_name.to_string()
  } else {
    format!("{raw_name}.png")
  };

  let mut candidate_dirs: Vec<std::path::PathBuf> = Vec::new();

  #[cfg(target_os = "android")]
  {
    candidate_dirs.push(std::path::PathBuf::from("/storage/emulated/0/Pictures/Noor-ul-Quran"));
    candidate_dirs.push(std::path::PathBuf::from("/storage/emulated/0/Download"));
  }

  if let Ok(dl) = app.path().download_dir() {
    candidate_dirs.push(dl.join("Noor-ul-Quran"));
    candidate_dirs.push(dl);
  }
  if let Ok(pic) = app.path().picture_dir() {
    candidate_dirs.push(pic.join("Noor-ul-Quran"));
    candidate_dirs.push(pic);
  }
  if let Ok(cache) = app.path().app_cache_dir() {
    candidate_dirs.push(cache.join("shared_verses"));
  }

  let mut saved_path: Option<std::path::PathBuf> = None;
  let mut last_err = String::new();

  for dir in candidate_dirs {
    if let Err(e) = std::fs::create_dir_all(&dir) {
      last_err = e.to_string();
      continue;
    }
    let dest = dir.join(&safe_name);
    match std::fs::File::create(&dest).and_then(|mut f| {
      f.write_all(&bytes)?;
      f.flush()
    }) {
      Ok(()) => {
        saved_path = Some(dest);
        break;
      }
      Err(e) => {
        last_err = e.to_string();
      }
    }
  }

  let final_path = saved_path
    .ok_or_else(|| format!("Could not write verse image to storage: {last_err}"))?;
  let path_str = final_path.to_string_lossy().to_string();

  if open_after_save {
    let _ = app.opener().open_path(path_str.clone(), None::<&str>);
  }

  Ok(path_str)
}

#[derive(Clone, Serialize)]
struct GoogleApiResponse {
  status: u16,
  body: String,
}

/// Executes Google OAuth/Drive REST calls natively via reqwest so Android/Desktop
/// Tauri WebViews never hit CORS preflight or WebView `Failed to fetch` issues.
#[tauri::command]
async fn google_api_request(
  url: String,
  method: String,
  access_token: String,
  content_type: Option<String>,
  body: Option<String>,
) -> Result<GoogleApiResponse, String> {
  if !url.starts_with("https://www.googleapis.com/") && !url.starts_with("https://oauth2.googleapis.com/") {
    return Err("Blocked non-Google API URL".to_string());
  }

  let http_method = reqwest::Method::from_bytes(method.trim().to_uppercase().as_bytes())
    .map_err(|e| format!("Invalid HTTP method: {e}"))?;

  let client = reqwest::Client::builder()
    .timeout(Duration::from_secs(30))
    .build()
    .map_err(|e| format!("HTTP client error: {e}"))?;

  let mut req = client.request(http_method, &url);
  if !access_token.trim().is_empty() {
    req = req.bearer_auth(access_token);
  }

  if let Some(ct) = content_type {
    req = req.header(reqwest::header::CONTENT_TYPE, ct);
  }
  if let Some(payload) = body {
    req = req.body(payload);
  }

  let res = req.send().await.map_err(|e| format!("Network request failed: {e}"))?;
  let status = res.status().as_u16();
  let text = res.text().await.map_err(|e| format!("Failed to read response: {e}"))?;

  Ok(GoogleApiResponse { status, body: text })
}

const PERSISTENT_STATE_FILENAME: &str = "naq_persistent_state.json";

/// Saves critical auth & app settings outside WebView localStorage so they survive
/// desktop installer upgrades and mobile APK updates.
#[tauri::command]
async fn save_persistent_state(
  app: tauri::AppHandle,
  state_json: String,
) -> Result<(), String> {
  let data_dir = app
    .path()
    .app_data_dir()
    .map_err(|e| format!("Failed to resolve app data directory: {e}"))?;
  std::fs::create_dir_all(&data_dir)
    .map_err(|e| format!("Failed to create app data directory: {e}"))?;

  let target_path = data_dir.join(PERSISTENT_STATE_FILENAME);
  let tmp_path = data_dir.join(format!("{PERSISTENT_STATE_FILENAME}.tmp"));
  std::fs::write(&tmp_path, state_json.as_bytes())
    .map_err(|e| format!("Failed to write temporary persistent state: {e}"))?;
  std::fs::rename(&tmp_path, &target_path)
    .map_err(|e| format!("Failed to commit persistent state: {e}"))?;
  Ok(())
}

/// Loads persisted auth & app settings from app_data_dir() if present.
#[tauri::command]
async fn load_persistent_state(app: tauri::AppHandle) -> Result<String, String> {
  let data_dir = app
    .path()
    .app_data_dir()
    .map_err(|e| format!("Failed to resolve app data directory: {e}"))?;
  let target_path = data_dir.join(PERSISTENT_STATE_FILENAME);
  if !target_path.exists() {
    return Ok("{}".to_string());
  }
  std::fs::read_to_string(&target_path)
    .map_err(|e| format!("Failed to read persistent state: {e}"))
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
    .invoke_handler(tauri::generate_handler![
      download_and_install_package,
      save_shared_image,
      start_oauth_loopback,
      google_api_request,
      save_persistent_state,
      load_persistent_state
    ])
    .run(tauri::generate_context!())
    .expect("error while building tauri application");
}
