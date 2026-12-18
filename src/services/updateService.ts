import { APP_CONFIG } from "@/config/version";
import { getPlatformType, PlatformType, getPlatformDisplayName, isTauri } from "@/utils/platform";

export interface AppUpdateAsset {
  name: string;
  downloadUrl: string;
  size: number;
  type: "apk" | "windows" | "mac" | "linux" | "other";
}

export interface AppUpdateInfo {
  hasUpdate: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseName: string;
  releaseNotes: string;
  publishedAt: string;
  htmlUrl: string;
  apkDownloadUrl?: string;
  windowsDownloadUrl?: string;
  macDownloadUrl?: string;
  linuxDownloadUrl?: string;
  targetAsset?: AppUpdateAsset;
  targetDownloadUrl: string;
  detectedPlatform: PlatformType;
  detectedPlatformName: string;
  assets: AppUpdateAsset[];
}

/**
 * Compares two semantic version strings (e.g. "1.37.0" and "1.36.2").
 * Returns:
 *   1 if v1 > v2
 *  -1 if v1 < v2
 *   0 if v1 === v2
 */
export function compareVersions(v1: string, v2: string): number {
  const clean1 = v1.replace(/^v/, "").split("-")[0];
  const clean2 = v2.replace(/^v/, "").split("-")[0];

  const parts1 = clean1.split(".").map(Number);
  const parts2 = clean2.split(".").map(Number);

  for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
    const num1 = parts1[i] || 0;
    const num2 = parts2[i] || 0;
    if (num1 > num2) return 1;
    if (num1 < num2) return -1;
  }
  return 0;
}

/**
 * Checks GitHub Releases API for the latest published release.
 */
export async function checkForAppUpdates(): Promise<AppUpdateInfo> {
  const currentVersion = APP_CONFIG.version;
  const repo = APP_CONFIG.githubRepo || "picwellwisher12pk/noor-al-quran";
  const apiUrl = `https://api.github.com/repos/${repo}/releases/latest`;

  const response = await fetch(apiUrl, {
    headers: {
      Accept: "application/vnd.github.v3+json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Failed to check updates (HTTP ${response.status})`);
  }

  const release = await response.json();
  const latestTag = release.tag_name || "";
  const latestVersion = latestTag.replace(/^v/, "");
  const hasUpdate = compareVersions(latestVersion, currentVersion) > 0;

  const rawAssets = Array.isArray(release.assets) ? release.assets : [];
  const assets: AppUpdateAsset[] = rawAssets.map((a: { name: string; browser_download_url: string; size: number }) => {
    let type: AppUpdateAsset["type"] = "other";
    const lower = a.name.toLowerCase();
    if (lower.endsWith(".apk")) type = "apk";
    else if (lower.endsWith(".exe") || lower.endsWith(".msi")) type = "windows";
    else if (lower.endsWith(".dmg")) type = "mac";
    else if (lower.endsWith(".appimage") || lower.endsWith(".deb")) type = "linux";

    return {
      name: a.name,
      downloadUrl: a.browser_download_url,
      size: a.size,
      type,
    };
  });

  // Prefer signed release APK, or any .apk
  const apkAsset =
    assets.find((a) => a.name.includes("-release.apk") || a.name.includes("-signed.apk")) ||
    assets.find((a) => a.type === "apk");

  // Prefer .exe installer on Windows, fallback to .msi
  const windowsAsset =
    assets.find((a) => a.name.endsWith(".exe")) ||
    assets.find((a) => a.type === "windows");

  // macOS dmg
  const macAsset =
    assets.find((a) => a.name.endsWith(".dmg")) ||
    assets.find((a) => a.type === "mac");

  // Linux AppImage / deb
  const linuxAsset =
    assets.find((a) => a.name.endsWith(".appimage")) ||
    assets.find((a) => a.type === "linux");

  const platform = getPlatformType();
  const platformName = getPlatformDisplayName();

  let targetAsset: AppUpdateAsset | undefined;
  if (platform === "windows") {
    targetAsset = windowsAsset;
  } else if (platform === "android") {
    targetAsset = apkAsset;
  } else if (platform === "mac") {
    targetAsset = macAsset;
  } else if (platform === "linux") {
    targetAsset = linuxAsset;
  }

  const targetDownloadUrl = targetAsset?.downloadUrl || release.html_url || `https://github.com/${repo}/releases`;

  return {
    hasUpdate,
    currentVersion,
    latestVersion,
    releaseName: release.name || latestTag,
    releaseNotes: release.body || "",
    publishedAt: release.published_at || "",
    htmlUrl: release.html_url || `https://github.com/${repo}/releases`,
    apkDownloadUrl: apkAsset?.downloadUrl,
    windowsDownloadUrl: windowsAsset?.downloadUrl,
    macDownloadUrl: macAsset?.downloadUrl,
    linuxDownloadUrl: linuxAsset?.downloadUrl,
    targetAsset,
    targetDownloadUrl,
    detectedPlatform: platform,
    detectedPlatformName: platformName,
    assets,
  };
}

/**
 * Reads cached update info and invalidates it automatically if the installed app
 * version has caught up to or surpassed the cached latestVersion.
 */
export function getValidCachedUpdateInfo(): AppUpdateInfo | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("naq_cached_update_info");
    if (!raw) return null;
    const info = JSON.parse(raw) as AppUpdateInfo;
    if (!info?.latestVersion || compareVersions(info.latestVersion, APP_CONFIG.version) <= 0) {
      localStorage.removeItem("naq_cached_update_info");
      localStorage.removeItem("naq_last_update_check_time");
      return null;
    }
    return {
      ...info,
      currentVersion: APP_CONFIG.version,
      hasUpdate: true,
    };
  } catch {
    return null;
  }
}

/**
 * Formats byte size into human readable string (e.g. "84.2 MB")
 */
export function formatUpdateSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export interface UpdateDownloadProgress {
  downloaded: number;
  total?: number;
  percent?: number;
  stage?: "connecting" | "downloading" | "installing";
}

export interface InAppUpdateResult {
  method: "tauri-updater" | "native-package" | "browser";
  needsRestart: boolean;
  filePath?: string;
}

export function canInstallAndroidPackages(): boolean {
  if (typeof window === "undefined") return true;
  const bridge = (window as any).__NAQ_ANDROID__;
  if (typeof bridge?.canInstallPackages === "function") {
    try {
      return Boolean(bridge.canInstallPackages());
    } catch {
      return true;
    }
  }
  return true;
}

export function openAndroidUnknownAppsSettings(): boolean {
  if (typeof window === "undefined") return false;
  const bridge = (window as any).__NAQ_ANDROID__;
  if (typeof bridge?.openInstallUnknownAppsSettings === "function") {
    try {
      return Boolean(bridge.openInstallUnknownAppsSettings());
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Downloads and installs an app update inside the Tauri app without opening a web browser.
 * - Desktop (Windows/macOS/Linux): tries `@tauri-apps/plugin-updater` first (silent in-place + relaunch),
 *   and falls back to in-app Rust download + native installer launch if the updater manifest isn't available.
 * - Mobile (Android): downloads the `.apk` in-app with live progress and launches the native Android Package Installer.
 * - Web browser: falls back to opening the download URL.
 */
export async function installUpdateInApp(
  updateInfo: AppUpdateInfo,
  onProgress?: (progress: UpdateDownloadProgress) => void
): Promise<InAppUpdateResult> {
  if (!isTauri()) {
    await openAppUpdateLink(updateInfo.targetDownloadUrl);
    return { method: "browser", needsRestart: false };
  }

  const platform = updateInfo.detectedPlatform;

  // 1. Desktop: Try official Tauri Updater plugin first
  if (platform !== "android") {
    try {
      const { check } = await import("@tauri-apps/plugin-updater");
      const update = await check();
      if (update) {
        let downloaded = 0;
        let total: number | undefined;

        await update.downloadAndInstall((event) => {
          if (event.event === "Started") {
            total = event.data.contentLength;
            onProgress?.({ downloaded: 0, total, percent: total ? 0 : undefined });
          } else if (event.event === "Progress") {
            downloaded += event.data.chunkLength;
            const percent = total
              ? Math.min(100, Math.round((downloaded / total) * 100))
              : undefined;
            onProgress?.({ downloaded, total, percent });
          } else if (event.event === "Finished") {
            onProgress?.({ downloaded: total ?? downloaded, total, percent: 100 });
          }
        });

        return { method: "tauri-updater", needsRestart: true };
      }
    } catch (err) {
      console.warn("[UpdateService] Tauri updater unavailable, falling back to in-app package download:", err);
    }
  }

  // 2. Android (and Desktop fallback): Download directly inside the app and open native installer
  if (!updateInfo.targetAsset) {
    throw new Error(
      `The ${updateInfo.detectedPlatformName} installer for v${updateInfo.latestVersion} is still building on GitHub. Please try again in a few minutes.`
    );
  }

  const fileName =
    updateInfo.targetAsset.name ||
    (platform === "android"
      ? `Noor-Al-Quran-v${updateInfo.latestVersion}-release.apk`
      : platform === "windows"
      ? `Noor-Al-Quran-v${updateInfo.latestVersion}-setup.exe`
      : platform === "mac"
      ? `Noor-Al-Quran-v${updateInfo.latestVersion}.dmg`
      : `Noor-Al-Quran-v${updateInfo.latestVersion}.AppImage`);

  if (platform === "android" && typeof window !== "undefined") {
    const androidBridge = (window as any).__NAQ_ANDROID__;
    if (!androidBridge?.downloadAndInstallApk) {
      throw new Error(
        "Android native update bridge is unavailable in this build. Please download the APK using your browser."
      );
    }
    const filePath = await downloadApkViaAndroidBridge(
      androidBridge,
      updateInfo.targetDownloadUrl,
      fileName,
      onProgress
    );
    return { method: "native-package", needsRestart: false, filePath };
  }

  const { invoke } = await import("@tauri-apps/api/core");
  const { listen } = await import("@tauri-apps/api/event");

  const unlisten = await listen<UpdateDownloadProgress>("update-download-progress", (event) => {
    onProgress?.(event.payload);
  });

  try {
    const filePath = await invoke<string>("download_and_install_package", {
      url: updateInfo.targetDownloadUrl,
      fileName,
    });
    return { method: "native-package", needsRestart: false, filePath };
  } finally {
    unlisten();
  }
}

function downloadApkViaAndroidBridge(
  bridge: { downloadAndInstallApk: (requestId: string, url: string, fileName: string) => void },
  url: string,
  fileName: string,
  onProgress?: (progress: UpdateDownloadProgress) => void
): Promise<string> {
  const requestId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  return new Promise<string>((resolve, reject) => {
    let settled = false;
    let stallTimer: ReturnType<typeof setTimeout> | null = null;

    const cleanup = () => {
      if (stallTimer) clearTimeout(stallTimer);
      window.removeEventListener("naq:update-download-progress", onProgressEvent as EventListener);
      window.removeEventListener("naq:update-download-complete", onCompleteEvent as EventListener);
      window.removeEventListener("naq:update-download-error", onErrorEvent as EventListener);
    };

    const resetStallTimer = () => {
      if (stallTimer) clearTimeout(stallTimer);
      stallTimer = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error("Download stalled with no data received. Please check your connection and retry."));
      }, 45_000);
    };

    const onProgressEvent = (
      ev: CustomEvent<{
        id: string;
        downloaded: number;
        total?: number;
        percent?: number;
        stage?: "connecting" | "downloading" | "installing";
      }>
    ) => {
      const d = ev.detail;
      if (!d || d.id !== requestId || settled) return;
      resetStallTimer();
      onProgress?.({
        downloaded: d.downloaded ?? 0,
        total: d.total,
        percent: d.percent,
        stage: d.stage,
      });
    };

    const onCompleteEvent = (ev: CustomEvent<{ id: string; filePath?: string }>) => {
      const d = ev.detail;
      if (!d || d.id !== requestId || settled) return;
      settled = true;
      cleanup();
      resolve(d.filePath || "");
    };

    const onErrorEvent = (ev: CustomEvent<{ id: string; error?: string }>) => {
      const d = ev.detail;
      if (!d || d.id !== requestId || settled) return;
      settled = true;
      cleanup();
      reject(new Error(d.error || "Failed to download APK update."));
    };

    window.addEventListener("naq:update-download-progress", onProgressEvent as EventListener);
    window.addEventListener("naq:update-download-complete", onCompleteEvent as EventListener);
    window.addEventListener("naq:update-download-error", onErrorEvent as EventListener);

    resetStallTimer();
    try {
      bridge.downloadAndInstallApk(requestId, url, fileName);
    } catch (err: any) {
      if (!settled) {
        settled = true;
        cleanup();
        reject(new Error(err?.message || "Failed to start Android APK download."));
      }
    }
  });
}

/**
 * Relaunches the desktop Tauri application after an in-place update.
 */
export async function relaunchAfterUpdate(): Promise<void> {
  const { relaunch } = await import("@tauri-apps/plugin-process");
  await relaunch();
}

/**
 * Safely opens a download or release URL using Tauri's opener plugin or browser window.
 */
export async function openAppUpdateLink(url: string) {
  try {
    const { openUrl } = await import("@tauri-apps/plugin-opener");
    await openUrl(url);
  } catch {
    if (typeof window !== "undefined") {
      window.open(url, "_blank");
    }
  }
}
