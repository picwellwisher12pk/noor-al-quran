import { GeneratedVerseImage } from "@/services/verseImageGenerator";
import { isAndroid, isTauri, safeCopyToClipboard } from "@/utils/platform";

interface NoorAndroidBridge {
  savePngToGallery?: (base64Png: string, fileName: string) => string;
  copyImageToClipboard?: (base64Png: string, fileName: string) => boolean;
  shareImage?: (base64Png: string, fileName: string, caption: string) => boolean;
  shareText?: (title: string, text: string) => boolean;
}

declare global {
  interface Window {
    __NAQ_ANDROID__?: NoorAndroidBridge;
  }
}

export interface ShareActionOutcome {
  ok: boolean;
  message: string;
  cancelled?: boolean;
  savedPath?: string;
}

export type DirectShareTarget = "whatsapp" | "telegram" | "x" | "email";

function getAndroidBridge(): NoorAndroidBridge | null {
  if (typeof window !== "undefined" && window.__NAQ_ANDROID__) {
    return window.__NAQ_ANDROID__;
  }
  return null;
}

function isIOSWeb(): boolean {
  if (typeof navigator === "undefined") return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

/**
 * Whether the current runtime supports opening an OS/device image share sheet or native viewer.
 */
export function hasNativeImageShareSupport(): boolean {
  if (getAndroidBridge()?.shareImage) return true;
  if (isTauri()) return true;
  if (typeof navigator !== "undefined" && typeof navigator.canShare === "function" && typeof File !== "undefined") {
    try {
      const probe = new File([new Uint8Array([137, 80, 78, 71])], "verse.png", {
        type: "image/png",
      });
      return navigator.canShare({ files: [probe] });
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Saves the generated verse PNG reliably across:
 * 1. Android Native Bridge (MediaStore -> Gallery Pictures/Noor-ul-Quran)
 * 2. Tauri Native Command (Downloads/Noor-ul-Quran or Pictures/Noor-ul-Quran)
 * 3. iOS Safari Web Share / Save-to-Photos fallback
 * 4. Standard Web Browser Blob Object-URL download
 */
export async function saveVerseImageFile(
  image: GeneratedVerseImage,
  fileName: string
): Promise<ShareActionOutcome> {
  // 1. Android native MediaStore gallery save
  const bridge = getAndroidBridge();
  if (bridge?.savePngToGallery) {
    try {
      const savedLocation = bridge.savePngToGallery(image.dataUrl, fileName);
      if (savedLocation) {
        return {
          ok: true,
          savedPath: savedLocation,
          message: "Saved to Gallery (Pictures/Noor-ul-Quran)",
        };
      }
    } catch (err) {
      console.warn("[VerseShare] Android MediaStore save failed, trying Tauri fallback:", err);
    }
  }

  // 2. Tauri Desktop / Mobile Rust command
  if (isTauri()) {
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      const savedPath = await invoke<string>("save_shared_image", {
        base64Png: image.dataUrl,
        fileName,
        openAfterSave: isAndroid(),
      });
      return {
        ok: true,
        savedPath,
        message: isAndroid()
          ? "Image saved & opened"
          : "Saved to Downloads/Noor-ul-Quran",
      };
    } catch (err) {
      console.error("[VerseShare] Tauri save_shared_image failed:", err);
      return {
        ok: false,
        message: "Could not save PNG to device storage.",
      };
    }
  }

  // 3. Web Browser download via Blob URL (much more reliable on mobile browsers than long data: URIs)
  if (typeof window !== "undefined" && typeof document !== "undefined") {
    try {
      // On iOS Safari PWA / mobile Safari where <a download> sometimes opens inline,
      // standard Blob URL download works in iOS 15+, and if blocked we open in a clean tab.
      const blobUrl = URL.createObjectURL(image.blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = fileName;
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setTimeout(() => URL.revokeObjectURL(blobUrl), 30_000);

      return {
        ok: true,
        message: isIOSWeb()
          ? "Download started (check Downloads or tap Save Image)"
          : "PNG downloaded",
      };
    } catch (err) {
      console.error("[VerseShare] Browser blob download failed:", err);
    }
  }

  return {
    ok: false,
    message: "Image download is unavailable in this browser.",
  };
}

/**
 * Copies the generated verse PNG to the system clipboard honestly—without
 * faking a download toast when image clipboard write is unsupported.
 */
export async function copyVerseImageToClipboard(
  image: GeneratedVerseImage,
  fileName: string
): Promise<ShareActionOutcome> {
  // 1. Android native ClipboardManager image URI support
  const bridge = getAndroidBridge();
  if (bridge?.copyImageToClipboard) {
    try {
      const copied = bridge.copyImageToClipboard(image.dataUrl, fileName);
      if (copied) {
        return {
          ok: true,
          message: "Image copied to clipboard",
        };
      }
    } catch (err) {
      console.warn("[VerseShare] Android clipboard image copy failed:", err);
    }
  }

  // 2. Standard Web ClipboardItem API (Chrome, Edge, Safari 16.4+, Desktop WebView2)
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.clipboard?.write === "function" &&
    typeof ClipboardItem !== "undefined"
  ) {
    try {
      // Passing Promise.resolve(blob) satisfies both Chromium and WebKit/Safari ClipboardItem implementations
      const item = new ClipboardItem({
        "image/png": Promise.resolve(image.blob),
      });
      await navigator.clipboard.write([item]);
      return {
        ok: true,
        message: "Image copied to clipboard",
      };
    } catch {
      try {
        // Fallback with direct Blob instance for older Chromium versions
        const directItem = new ClipboardItem({ "image/png": image.blob });
        await navigator.clipboard.write([directItem]);
        return {
          ok: true,
          message: "Image copied to clipboard",
        };
      } catch (err) {
        console.warn("[VerseShare] ClipboardItem write rejected:", err);
      }
    }
  }

  return {
    ok: false,
    message: "Image copy isn't supported on this device — use Share or Save PNG instead.",
  };
}

/**
 * Shares the generated verse image directly to other apps (WhatsApp, Instagram,
 * Messages, Telegram, etc.) via:
 * 1. Android native Intent.ACTION_SEND chooser (__NAQ_ANDROID__)
 * 2. Web Share API Level 2 (navigator.share with File)
 * 3. Tauri Desktop native save + OS viewer/share launch
 */
export async function shareVerseImageNatively(
  image: GeneratedVerseImage,
  fileName: string,
  title: string,
  caption: string
): Promise<ShareActionOutcome> {
  // 1. Android native Share Sheet
  const bridge = getAndroidBridge();
  if (bridge?.shareImage) {
    try {
      const launched = bridge.shareImage(image.dataUrl, fileName, caption);
      if (launched) {
        return {
          ok: true,
          message: "Opened share sheet",
        };
      }
    } catch (err) {
      console.warn("[VerseShare] Android native image share failed:", err);
    }
  }

  // 2. Web Share API Level 2 (Mobile Chrome, Safari, Edge)
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof File !== "undefined"
  ) {
    const file = new File([image.blob], fileName, { type: "image/png" });
    const canShareFiles =
      typeof navigator.canShare === "function"
        ? navigator.canShare({ files: [file] })
        : false;

    if (canShareFiles) {
      try {
        const sharePayload: ShareData = caption.trim()
          ? { files: [file], title, text: caption }
          : { files: [file] };
        await navigator.share(sharePayload);
        return { ok: true, message: "Shared successfully" };
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return { ok: false, cancelled: true, message: "" };
        }
        // Some mobile browsers reject combining `files` + `text` in one share call; retry with files only
        try {
          await navigator.share({ files: [file], title });
          return { ok: true, message: "Shared image" };
        } catch (retryErr: unknown) {
          if (retryErr instanceof DOMException && retryErr.name === "AbortError") {
            return { ok: false, cancelled: true, message: "" };
          }
        }
      }
    }
  }

  // 3. Tauri Desktop / Fallback: save PNG and open directly in OS handler so user can share/drag
  if (isTauri()) {
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      const savedPath = await invoke<string>("save_shared_image", {
        base64Png: image.dataUrl,
        fileName,
        openAfterSave: true,
      });
      return {
        ok: true,
        savedPath,
        message: "Saved & opened image for sharing",
      };
    } catch (err) {
      console.warn("[VerseShare] Tauri share fallback failed:", err);
    }
  }

  return saveVerseImageFile(image, fileName);
}

/**
 * Shares formatted verse text via Android Intent, Web Share API, or clipboard fallback.
 */
export async function shareVerseTextNatively(
  title: string,
  text: string
): Promise<ShareActionOutcome> {
  const bridge = getAndroidBridge();
  if (bridge?.shareText) {
    try {
      const launched = bridge.shareText(title, text);
      if (launched) {
        return { ok: true, message: "Opened share sheet" };
      }
    } catch (err) {
      console.warn("[VerseShare] Android text share failed:", err);
    }
  }

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ title, text });
      return { ok: true, message: "Shared text" };
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return { ok: false, cancelled: true, message: "" };
      }
    }
  }

  const copied = await safeCopyToClipboard(text);
  return {
    ok: copied,
    message: copied
      ? "Copied text to clipboard (system share unavailable)"
      : "Could not share text",
  };
}

/**
 * Opens a direct share intent URL for popular messaging & social apps
 * across both Tauri (via plugin-opener) and Web browsers.
 */
export async function openDirectAppShare(
  target: DirectShareTarget,
  text: string,
  title: string
): Promise<void> {
  const encodedText = encodeURIComponent(text);
  const encodedTitle = encodeURIComponent(title);

  let url = "";
  switch (target) {
    case "whatsapp":
      url = `https://wa.me/?text=${encodedText}`;
      break;
    case "telegram":
      url = `https://t.me/share/url?url=${encodeURIComponent("https://noor-ul-quran.app")}&text=${encodedText}`;
      break;
    case "x":
      url = `https://twitter.com/intent/tweet?text=${encodedText}`;
      break;
    case "email":
      url = `mailto:?subject=${encodedTitle}&body=${encodedText}`;
      break;
  }

  if (!url) return;

  if (isTauri()) {
    try {
      const { openUrl } = await import("@tauri-apps/plugin-opener");
      await openUrl(url);
      return;
    } catch (err) {
      console.warn("[VerseShare] Tauri openUrl failed, falling back to window.open:", err);
    }
  }

  if (typeof window !== "undefined") {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}
