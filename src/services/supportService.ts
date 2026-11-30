import { APP_CONFIG } from "@/config/version";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

export type SupportCategory = "bug" | "feature" | "content" | "audio" | "general";

export interface SupportTicketInput {
  category: SupportCategory;
  subject: string;
  message: string;
  replyEmail?: string;
  language: "en" | "ur";
  metadata?: Record<string, unknown>;
}

export type SupportSubmitResult =
  | { ok: true }
  | {
      ok: false;
      reason: "not_configured" | "validation" | "network";
      error: string;
    };

/**
 * Detects the current runtime platform (Tauri desktop/mobile or web browser).
 */
export function detectAppPlatform(): string {
  if (typeof window === "undefined") {
    return "ssr";
  }

  const isTauri = "__TAURI_INTERNALS__" in window;
  const ua = navigator.userAgent.toLowerCase();

  let os = "web";
  if (ua.includes("android")) os = "android";
  else if (ua.includes("iphone") || ua.includes("ipad")) os = "ios";
  else if (ua.includes("win")) os = "windows";
  else if (ua.includes("mac")) os = "macos";
  else if (ua.includes("linux")) os = "linux";

  return isTauri ? `tauri-${os}` : `web-${os}`;
}

/**
 * Submits a support/feedback ticket to the Supabase `support_tickets` table.
 * Automatically attaches single-source `APP_CONFIG.version` and runtime platform.
 */
export async function submitSupportTicket(
  input: SupportTicketInput
): Promise<SupportSubmitResult> {
  const subject = input.subject.trim();
  const message = input.message.trim();
  const replyEmail = input.replyEmail?.trim() || null;

  if (subject.length < 2 || subject.length > 200) {
    return {
      ok: false,
      reason: "validation",
      error: "Subject must be between 2 and 200 characters.",
    };
  }

  if (message.length < 10 || message.length > 5000) {
    return {
      ok: false,
      reason: "validation",
      error: "Message must be between 10 and 5000 characters.",
    };
  }

  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      reason: "not_configured",
      error:
        "Supabase support backend is not configured yet (missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY).",
    };
  }

  const client = getSupabaseClient();
  if (!client) {
    return {
      ok: false,
      reason: "not_configured",
      error: "Unable to initialize Supabase client.",
    };
  }

  const platform = detectAppPlatform();

  try {
    const { error } = await client.from("support_tickets").insert({
      category: input.category,
      subject,
      message,
      reply_email: replyEmail,
      app_version: APP_CONFIG.version,
      platform,
      language: input.language,
      status: "open",
      metadata: input.metadata ?? {},
    });

    if (error) {
      return {
        ok: false,
        reason: "network",
        error: error.message || "Failed to submit support ticket.",
      };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      reason: "network",
      error:
        err instanceof Error
          ? err.message
          : "Network error while submitting support ticket.",
    };
  }
}
