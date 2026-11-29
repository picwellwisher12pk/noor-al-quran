/**
 * Platform Detection & Fail-Safe Runtime Environment Bridge
 *
 * Ensures all native Tauri and Desktop APIs gracefully fallback to standard
 * Web browser capabilities (Fullscreen API, location routing, Web Share)
 * when running as a web application.
 */

export function isTauri(): boolean {
  return typeof window !== "undefined" && ("__TAURI_INTERNALS__" in window || "__TAURI__" in window);
}

export function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function isMac(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Mac|iPod|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
}

export function isWindows(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Win/i.test(navigator.platform || navigator.userAgent);
}

export function isAndroid(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Android/i.test(navigator.userAgent);
}

export function isLinux(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Linux/i.test(navigator.platform || navigator.userAgent) && !isAndroid();
}

export type PlatformType = "windows" | "android" | "mac" | "linux" | "web";

export function getPlatformType(): PlatformType {
  if (isAndroid()) return "android";
  if (isWindows()) return "windows";
  if (isMac()) return "mac";
  if (isLinux()) return "linux";
  return "web";
}

export function getPlatformDisplayName(): string {
  const p = getPlatformType();
  switch (p) {
    case "windows":
      return "Windows";
    case "android":
      return "Android";
    case "mac":
      return "macOS";
    case "linux":
      return "Linux";
    default:
      return "Web";
  }
}

/**
 * Safely closes the application window in Tauri,
 * or navigates to the root home route in web browser mode.
 */
export async function safeCloseWindow(): Promise<void> {
  if (isTauri()) {
    try {
      const { getCurrentWindow } = await import("@tauri-apps/api/window");
      const win = getCurrentWindow();
      try {
        await win.close();
      } catch {
        // Fallback to destroy if close event was canceled or errored
        await win.destroy();
      }
    } catch (err) {
      console.error("[Platform] Failed to close Tauri window:", err);
    }
  } else if (typeof window !== "undefined") {
    window.location.href = "/";
  }
}

/**
 * Safely minimizes the window in Tauri desktop mode.
 */
export async function safeMinimizeWindow(): Promise<void> {
  if (isTauri()) {
    try {
      const { getCurrentWindow } = await import("@tauri-apps/api/window");
      const win = getCurrentWindow();
      await win.minimize();
    } catch (err) {
      console.error("[Platform] Failed to minimize Tauri window:", err);
    }
  }
}

/**
 * Safely toggles fullscreen / maximize across Tauri desktop
 * and standard modern web browsers using the Fullscreen API.
 */
export async function safeToggleMaximize(): Promise<void> {
  if (isTauri()) {
    try {
      const { getCurrentWindow } = await import("@tauri-apps/api/window");
      const win = getCurrentWindow();
      await win.toggleMaximize();
      return;
    } catch (err) {
      console.error("[Platform] Failed to toggle maximize in Tauri:", err);
    }
  }
  toggleWebFullscreen();
}

function toggleWebFullscreen(): void {
  if (typeof document === "undefined") return;
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else {
    document.exitFullscreen().catch(() => {});
  }
}

/**
 * Safely copies text to clipboard with modern Clipboard API
 * and textarea fallback for restricted web contexts.
 */
export async function safeCopyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Continue to fallback
    }
  }

  if (typeof document !== "undefined") {
    try {
      const el = document.createElement("textarea");
      el.value = text;
      el.setAttribute("readonly", "");
      el.style.position = "absolute";
      el.style.left = "-9999px";
      document.body.appendChild(el);
      el.select();
      const success = document.execCommand("copy");
      document.body.removeChild(el);
      return success;
    } catch {
      return false;
    }
  }

  return false;
}
