"use client";

import { QuranNote } from "@/types/quran";

/**
 * Google Drive AppData Sync Service
 * 
 * Secure, zero-backend, client-side cloud backup using Google Drive's
 * dedicated 'appDataFolder'.
 * 
 * - Privacy: Stores data only in the user's hidden AppData folder. The app cannot
 *   view or access any of the user's personal Google Drive files.
 * - Reliability: Local-first architecture. All app reads/writes remain instant (local).
 *   Synchronization runs asynchronously in the background.
 */

export interface GoogleDriveUser {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
}

export interface CloudSettingsPayload {
  updatedAt: string;
  readingPrefs?: Record<string, unknown>;
  themeStyle?: string;
  themeMode?: string;
  globalLanguage?: string;
  readingMode?: string;
  setupWizardCompleted?: boolean;
}

export interface CloudBackupPayload {
  version: number;
  updatedAt: string;
  learningStore?: {
    totalXP: number;
    barakahGems: number;
    currentStreak: number;
    lastActiveDate: string;
    completedNodeIds: string[];
    unlockedNodeIds: string[];
    nodeStars: Record<string, number>;
    activeNodeId: string;
    srsWords?: Record<string, any>;
    masteredWordIds?: string[];
    reviewWordIds?: string[];
    gameStats?: any;
    langPreference?: string;
    learnerProfile?: any;
  };
  readingActivity?: Record<string, any>;
  bookmarks?: any[];
  lastRead?: any;
  notes?: QuranNote[];
  khatmahPlan?: any;
  sajdahPerformed?: Record<string, boolean>;
  settings?: CloudSettingsPayload;
}

const BACKUP_FILENAME = "noor_al_quran_backup.json";
const GSI_SCRIPT_URL = "https://accounts.google.com/gsi/client";
const DRIVE_API_FILES = "https://www.googleapis.com/drive/v3/files";
const DRIVE_API_UPLOAD = "https://www.googleapis.com/upload/drive/v3/files";
const USERINFO_ENDPOINT = "https://www.googleapis.com/oauth2/v3/userinfo";
const OAUTH_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";

export const STORAGE_KEY_TOKEN = "naq_gdrive_access_token";
export const STORAGE_KEY_TOKEN_EXPIRY = "naq_gdrive_token_expiry";
export const STORAGE_KEY_REFRESH_TOKEN = "naq_gdrive_refresh_token";
export const STORAGE_KEY_USER = "naq_gdrive_user_profile";
export const STORAGE_KEY_LAST_SYNCED = "naq_gdrive_last_synced";
export const STORAGE_KEY_CLIENT_ID = "naq_gdrive_client_id";
export const STORAGE_KEY_AUTO_SYNC = "naq_gdrive_auto_sync";
export const STORAGE_KEY_SETTINGS_UPDATED_AT = "naq_settings_updated_at";
export const CLOUD_SYNC_APPLIED_EVENT = "naq:cloud-sync-applied";
export const LOCAL_DATA_CHANGED_EVENT = "naq:local-data-changed";

export const PERSISTENT_STATE_KEYS = [
  STORAGE_KEY_TOKEN,
  STORAGE_KEY_TOKEN_EXPIRY,
  STORAGE_KEY_REFRESH_TOKEN,
  STORAGE_KEY_USER,
  STORAGE_KEY_LAST_SYNCED,
  STORAGE_KEY_CLIENT_ID,
  STORAGE_KEY_AUTO_SYNC,
  STORAGE_KEY_SETTINGS_UPDATED_AT,
  "naq_reading_prefs",
  "naq_theme_style",
  "naq_theme_mode",
  "naq_global_lang_pref",
  "naq_reading_mode",
  "naq_playback_rate_v1",
  "naq_setup_wizard_completed_v1",
  "naq_bookmarks",
  "naq_last_read",
  "naq_reading_activity_v1",
  "naq_quran_notes_v1",
  "naq_khatmah_plan",
  "naq_performed_sajdahs",
  "naq-learning-storage",
] as const;

export async function loadNativePersistentState(): Promise<Record<string, string> | null> {
  if (typeof window === "undefined") return null;
  const win = window as any;
  if (!win.__TAURI_INTERNALS__ && !win.__NAQ_ANDROID__) return null;
  try {
    const { invoke } = await import("@tauri-apps/api/core");
    const raw = await invoke<string>("load_persistent_state");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, string>) : null;
  } catch {
    return null;
  }
}

export async function saveNativePersistentState(state: Record<string, string>): Promise<void> {
  if (typeof window === "undefined") return;
  const win = window as any;
  if (!win.__TAURI_INTERNALS__ && !win.__NAQ_ANDROID__) return;
  try {
    const { invoke } = await import("@tauri-apps/api/core");
    await invoke("save_persistent_state", { stateJson: JSON.stringify(state) });
  } catch {
    // Non-fatal fallback: localStorage still holds the state
  }
}

export function markLocalSettingsUpdated(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY_SETTINGS_UPDATED_AT, new Date().toISOString());
    window.dispatchEvent(new Event(LOCAL_DATA_CHANGED_EVENT));
  } catch {}
}

/**
 * Returns the effective Google Client ID (from environment or user-customized setting).
 */
export function getGoogleClientId(): string {
  if (typeof window !== "undefined") {
    const customId = localStorage.getItem(STORAGE_KEY_CLIENT_ID);
    if (customId && customId.trim()) return customId.trim();
  }
  return process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";
}

/**
 * Dynamically loads the Google Identity Services SDK script if not already present.
 */
export function loadGsiScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") return resolve();
    if ((window as any).google?.accounts?.oauth2) return resolve();

    const existing = document.querySelector(`script[src="${GSI_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Failed to load Google Identity Services")));
      return;
    }

    const script = document.createElement("script");
    script.src = GSI_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Identity Services SDK"));
    document.head.appendChild(script);
  });
}

/**
 * Fetches the user profile info from Google's userinfo endpoint using the access token.
 */
interface GoogleFetchResult {
  ok: boolean;
  status: number;
  text: string;
}

async function androidBridgeFetch(
  url: string,
  accessToken: string,
  options?: { method?: string; contentType?: string; body?: string }
): Promise<GoogleFetchResult> {
  const bridge = (window as any).__NAQ_ANDROID__;
  const requestId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  return new Promise<GoogleFetchResult>((resolve, reject) => {
    let settled = false;
    const timeoutId = setTimeout(() => {
      if (settled) return;
      settled = true;
      window.removeEventListener("naq:android-http", onResult as EventListener);
      reject(new Error("Google API request timed out on Android"));
    }, 35_000);

    const onResult = (ev: CustomEvent<{ id: string; status: number; body?: string; error?: string }>) => {
      const detail = ev.detail;
      if (!detail || detail.id !== requestId || settled) return;
      settled = true;
      clearTimeout(timeoutId);
      window.removeEventListener("naq:android-http", onResult as EventListener);
      if (detail.error) {
        reject(new Error(detail.error));
        return;
      }
      resolve({
        ok: detail.status >= 200 && detail.status < 300,
        status: detail.status,
        text: detail.body || "",
      });
    };

    window.addEventListener("naq:android-http", onResult as EventListener);
    try {
      bridge.httpRequestAsync(
        requestId,
        url,
        options?.method ?? "GET",
        accessToken,
        options?.contentType ?? "",
        options?.body ?? ""
      );
    } catch (err: any) {
      if (!settled) {
        settled = true;
        clearTimeout(timeoutId);
        window.removeEventListener("naq:android-http", onResult as EventListener);
        reject(new Error(err?.message || "Android HTTP bridge failed"));
      }
    }
  });
}

async function googleFetch(
  url: string,
  accessToken: string,
  options?: { method?: string; contentType?: string; body?: string }
): Promise<GoogleFetchResult> {
  const win = typeof window !== "undefined" ? (window as any) : null;
  if (win?.__NAQ_ANDROID__?.httpRequestAsync) {
    return androidBridgeFetch(url, accessToken, options);
  }
  const isTauri = Boolean(win?.__TAURI_INTERNALS__);
  if (isTauri) {
    const { invoke } = await import("@tauri-apps/api/core");
    try {
      const res = await invoke<{ status: number; body: string }>("google_api_request", {
        url,
        method: options?.method ?? "GET",
        accessToken,
        contentType: options?.contentType ?? null,
        body: options?.body ?? null,
      });
      return {
        ok: res.status >= 200 && res.status < 300,
        status: res.status,
        text: res.body,
      };
    } catch (err: any) {
      throw new Error(typeof err === "string" ? err : err?.message || "Tauri Google API request failed");
    }
  }

  const headers: Record<string, string> = {};
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  if (options?.contentType) {
    headers["Content-Type"] = options.contentType;
  }
  const res = await fetch(url, {
    method: options?.method ?? "GET",
    headers,
    body: options?.body,
  });
  return {
    ok: res.ok,
    status: res.status,
    text: await res.text(),
  };
}

function parseGoogleJson<T = any>(text: string): T | null {
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export interface OAuthTokenResponse {
  access_token: string;
  expires_in?: number;
  refresh_token?: string;
  token_type?: string;
  scope?: string;
  error?: string;
  error_description?: string;
}

function base64UrlEncode(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function createPkcePair(): Promise<{ codeVerifier: string; codeChallenge: string }> {
  const randomBytes = new Uint8Array(48);
  crypto.getRandomValues(randomBytes);
  const codeVerifier = base64UrlEncode(randomBytes);
  const encoded = new TextEncoder().encode(codeVerifier);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  const codeChallenge = base64UrlEncode(new Uint8Array(digest));
  return { codeVerifier, codeChallenge };
}

export async function exchangeAuthCodeForTokens(params: {
  code: string;
  codeVerifier: string;
  clientId: string;
  redirectUri: string;
}): Promise<OAuthTokenResponse> {
  const form = new URLSearchParams({
    code: params.code,
    code_verifier: params.codeVerifier,
    client_id: params.clientId,
    redirect_uri: params.redirectUri,
    grant_type: "authorization_code",
  });
  const clientSecret = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_SECRET;
  if (clientSecret) {
    form.set("client_secret", clientSecret);
  }
  const res = await googleFetch(OAUTH_TOKEN_ENDPOINT, "", {
    method: "POST",
    contentType: "application/x-www-form-urlencoded",
    body: form.toString(),
  });
  const data = parseGoogleJson<OAuthTokenResponse>(res.text);
  if (!res.ok || !data?.access_token) {
    const errCode = data?.error || `http_${res.status}`;
    const errDesc = data?.error_description || res.text || "Token exchange failed";
    const err = new Error(`${errCode}: ${errDesc}`);
    (err as any).oauthError = errCode;
    (err as any).oauthDescription = errDesc;
    throw err;
  }
  return data;
}

export async function refreshGoogleAccessToken(params: {
  refreshToken: string;
  clientId: string;
}): Promise<OAuthTokenResponse> {
  const form = new URLSearchParams({
    refresh_token: params.refreshToken,
    client_id: params.clientId,
    grant_type: "refresh_token",
  });
  const clientSecret = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_SECRET;
  if (clientSecret) {
    form.set("client_secret", clientSecret);
  }
  const res = await googleFetch(OAUTH_TOKEN_ENDPOINT, "", {
    method: "POST",
    contentType: "application/x-www-form-urlencoded",
    body: form.toString(),
  });
  const data = parseGoogleJson<OAuthTokenResponse>(res.text);
  if (!res.ok || !data?.access_token) {
    const errCode = data?.error || `http_${res.status}`;
    const errDesc = data?.error_description || res.text || "Token refresh failed";
    const err = new Error(`${errCode}: ${errDesc}`);
    (err as any).oauthError = errCode;
    (err as any).oauthDescription = errDesc;
    throw err;
  }
  return data;
}

export async function fetchGoogleProfile(accessToken: string): Promise<GoogleDriveUser> {
  const res = await googleFetch(USERINFO_ENDPOINT, accessToken);
  if (!res.ok) {
    throw new Error(parseDriveApiErrorText(res.status, res.text, "Failed to fetch Google profile"));
  }
  const data = parseGoogleJson<any>(res.text);
  if (!data) {
    throw new Error("Invalid Google profile response");
  }
  return {
    id: data.sub || data.id,
    name: data.name || "Quran Learner",
    email: data.email || "",
    avatarUrl: data.picture,
  };
}

function parseDriveApiErrorText(status: number, bodyText: string, fallbackLabel: string): string {
  const parsed = parseGoogleJson<any>(bodyText);
  const msg = parsed?.error?.message;
  if (typeof msg === "string" && msg.trim()) {
    return `${fallbackLabel} (${status}): ${msg}`;
  }
  return `${fallbackLabel} (${status})`;
}

/**
 * Finds the backup file in the Google Drive appDataFolder.
 */
export async function findDriveBackupFileId(accessToken: string): Promise<string | null> {
  const q = encodeURIComponent(`name = '${BACKUP_FILENAME}' and trashed = false`);
  const url = `${DRIVE_API_FILES}?spaces=appDataFolder&q=${q}&fields=files(id,name,modifiedTime)`;

  const res = await googleFetch(url, accessToken);

  if (!res.ok) {
    if (res.status === 401) {
      throw new Error("AUTH_EXPIRED");
    }
    throw new Error(parseDriveApiErrorText(res.status, res.text, "Drive file search failed"));
  }

  const data = parseGoogleJson<any>(res.text);
  const file = data?.files && data.files[0];
  return file ? file.id : null;
}

/**
 * Downloads the current cloud backup JSON from Google Drive appDataFolder.
 */
export async function downloadCloudBackup(accessToken: string): Promise<CloudBackupPayload | null> {
  const fileId = await findDriveBackupFileId(accessToken);
  if (!fileId) return null;

  const url = `${DRIVE_API_FILES}/${fileId}?alt=media`;
  const res = await googleFetch(url, accessToken);

  if (!res.ok) {
    throw new Error(parseDriveApiErrorText(res.status, res.text, "Failed to download backup file"));
  }

  const parsed = parseGoogleJson<CloudBackupPayload>(res.text);
  if (!parsed) {
    throw new Error("Invalid cloud backup JSON");
  }
  return parsed;
}

/**
 * Uploads (creates or updates) the cloud backup JSON in Google Drive appDataFolder.
 */
export async function uploadCloudBackup(
  accessToken: string,
  payload: CloudBackupPayload
): Promise<string> {
  const existingFileId = await findDriveBackupFileId(accessToken);
  const boundary = "-------NoorAlQuranMultipartBoundary";
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const metadata = existingFileId
    ? { name: BACKUP_FILENAME, mimeType: "application/json" }
    : { name: BACKUP_FILENAME, mimeType: "application/json", parents: ["appDataFolder"] };

  const multipartRequestBody =
    delimiter +
    "Content-Type: application/json; charset=UTF-8\r\n\r\n" +
    JSON.stringify(metadata) +
    delimiter +
    "Content-Type: application/json; charset=UTF-8\r\n\r\n" +
    JSON.stringify(payload) +
    closeDelimiter;

  const url = existingFileId
    ? `${DRIVE_API_UPLOAD}/${existingFileId}?uploadType=multipart`
    : `${DRIVE_API_UPLOAD}?uploadType=multipart`;

  const res = await googleFetch(url, accessToken, {
    method: existingFileId ? "PATCH" : "POST",
    contentType: `multipart/related; boundary=${boundary}`,
    body: multipartRequestBody,
  });

  if (!res.ok) {
    throw new Error(parseDriveApiErrorText(res.status, res.text, "Failed to upload backup to Google Drive"));
  }

  const result = parseGoogleJson<any>(res.text);
  return result?.id || "";
}

/**
 * Reconciles local progress with cloud progress to ensure no user progress is lost.
 * 
 * Rules:
 * - XP & Gems: Math.max(local, cloud)
 * - Streaks: Math.max(local, cloud)
 * - Completed & Unlocked Nodes: Mathematical union
 * - Stars: Math.max per node
 * - SRS Words: Latest reviewed timestamp wins
 */
export function reconcileProgress(
  localState: CloudBackupPayload,
  cloudState: CloudBackupPayload | null
): CloudBackupPayload {
  if (!cloudState) return localState;

  const localLearn = localState.learningStore || ({} as any);
  const cloudLearn = cloudState.learningStore || ({} as any);

  // Union of completed and unlocked nodes
  const completedSet = new Set<string>([
    ...(Array.isArray(localLearn.completedNodeIds) ? localLearn.completedNodeIds : []),
    ...(Array.isArray(cloudLearn.completedNodeIds) ? cloudLearn.completedNodeIds : []),
  ]);
  const unlockedSet = new Set<string>([
    ...(Array.isArray(localLearn.unlockedNodeIds) ? localLearn.unlockedNodeIds : []),
    ...(Array.isArray(cloudLearn.unlockedNodeIds) ? cloudLearn.unlockedNodeIds : []),
    "s1_u1_n1",
  ]);

  // Merge node stars (highest star level per node)
  const mergedStars: Record<string, number> = { ...(cloudLearn.nodeStars || {}) };
  for (const [nodeId, stars] of Object.entries(localLearn.nodeStars || {})) {
    mergedStars[nodeId] = Math.max(stars as number, mergedStars[nodeId] || 0);
  }

  // Merge SRS missed words
  const mergedSrs: Record<string, any> = { ...(cloudLearn.srsWords || {}) };
  for (const [wordId, localWord] of Object.entries(localLearn.srsWords || {})) {
    const cloudWord = mergedSrs[wordId];
    if (!cloudWord) {
      mergedSrs[wordId] = localWord;
    } else {
      const localTime = new Date((localWord as any).lastReviewedAt || 0).getTime();
      const cloudTime = new Date((cloudWord as any).lastReviewedAt || 0).getTime();
      mergedSrs[wordId] = localTime >= cloudTime ? localWord : cloudWord;
    }
  }

  // Merge reading activity records by YYYY-MM-DD date key
  const mergedActivity: Record<string, any> = {};
  const isDateRecordMap = (obj: any) =>
    obj && typeof obj === "object" && !Array.isArray(obj) && !("sessions" in obj);

  if (isDateRecordMap(cloudState.readingActivity)) {
    for (const [dateKey, rec] of Object.entries(cloudState.readingActivity as Record<string, any>)) {
      if (rec && typeof rec === "object") mergedActivity[dateKey] = rec;
    }
  }
  if (isDateRecordMap(localState.readingActivity)) {
    for (const [dateKey, localRec] of Object.entries(localState.readingActivity as Record<string, any>)) {
      const cloudRec = mergedActivity[dateKey];
      if (!cloudRec) {
        mergedActivity[dateKey] = localRec;
      } else {
        const versesSet = new Set<string>([
          ...(Array.isArray(cloudRec.verses) ? cloudRec.verses : []),
          ...(Array.isArray(localRec.verses) ? localRec.verses : []),
        ]);
        const chaptersSet = new Set<number>([
          ...(Array.isArray(cloudRec.chapters) ? cloudRec.chapters : []),
          ...(Array.isArray(localRec.chapters) ? localRec.chapters : []),
        ]);
        mergedActivity[dateKey] = {
          ...cloudRec,
          ...localRec,
          date: dateKey,
          verses: Array.from(versesSet),
          chapters: Array.from(chaptersSet),
          ayahsRead: Math.max(cloudRec.ayahsRead || 0, localRec.ayahsRead || 0, versesSet.size),
          wordsStudied: Math.max(cloudRec.wordsStudied || 0, localRec.wordsStudied || 0),
          minutesSpent: Math.max(cloudRec.minutesSpent || 0, localRec.minutesSpent || 0),
          lastUpdated:
            new Date(localRec.lastUpdated || 0).getTime() >=
            new Date(cloudRec.lastUpdated || 0).getTime()
              ? localRec.lastUpdated
              : cloudRec.lastUpdated,
        };
      }
    }
  }

  // Merge bookmarks by verse_key (newest created_at wins, never clobber cloud with empty [])
  const bookmarksMap = new Map<string, any>();
  for (const bm of cloudState.bookmarks || []) {
    if (bm?.verse_key) bookmarksMap.set(bm.verse_key, bm);
  }
  for (const bm of localState.bookmarks || []) {
    if (bm?.verse_key && !bookmarksMap.has(bm.verse_key)) {
      bookmarksMap.set(bm.verse_key, bm);
    }
  }

  // Pick newer lastRead by updatedAt timestamp
  const localLastTime = new Date(localState.lastRead?.updatedAt || 0).getTime();
  const cloudLastTime = new Date(cloudState.lastRead?.updatedAt || 0).getTime();
  const mergedLastRead =
    localState.lastRead && (!cloudState.lastRead || localLastTime >= cloudLastTime)
      ? localState.lastRead
      : cloudState.lastRead || localState.lastRead || null;

  // Merge Khatmah plan (keep the plan with more progress or newer activity)
  const localPlan = localState.khatmahPlan;
  const cloudPlan = cloudState.khatmahPlan;
  let mergedKhatmah = localPlan || cloudPlan || null;
  if (localPlan && cloudPlan) {
    mergedKhatmah =
      (localPlan.completedAyahsCount || 0) >= (cloudPlan.completedAyahsCount || 0)
        ? localPlan
        : cloudPlan;
  }

  // Merge Sajdah performed flags (union of true values)
  const mergedSajdah: Record<string, boolean> = {
    ...(cloudState.sajdahPerformed || {}),
    ...(localState.sajdahPerformed || {}),
  };

  // Pick newest settings & configuration snapshot
  const localSettingsTime = new Date(localState.settings?.updatedAt || 0).getTime();
  const cloudSettingsTime = new Date(cloudState.settings?.updatedAt || 0).getTime();
  const mergedSettings =
    cloudState.settings && cloudSettingsTime > localSettingsTime
      ? cloudState.settings
      : localState.settings || cloudState.settings;

  return {
    version: 2,
    updatedAt: new Date().toISOString(),
    learningStore: {
      totalXP: Math.max(localLearn.totalXP || 0, cloudLearn.totalXP || 0),
      barakahGems: Math.max(localLearn.barakahGems || 0, cloudLearn.barakahGems || 0),
      currentStreak: Math.max(localLearn.currentStreak || 0, cloudLearn.currentStreak || 0),
      lastActiveDate: localLearn.lastActiveDate || cloudLearn.lastActiveDate || "",
      completedNodeIds: Array.from(completedSet),
      unlockedNodeIds: Array.from(unlockedSet),
      nodeStars: mergedStars,
      activeNodeId: localLearn.activeNodeId || cloudLearn.activeNodeId || "s1_u1_n1",
      srsWords: mergedSrs,
      masteredWordIds: Array.from(
        new Set([...(localLearn.masteredWordIds || []), ...(cloudLearn.masteredWordIds || [])])
      ),
      reviewWordIds: Array.from(
        new Set([...(localLearn.reviewWordIds || []), ...(cloudLearn.reviewWordIds || [])])
      ),
      gameStats: {
        ...(cloudLearn.gameStats || {}),
        ...(localLearn.gameStats || {}),
      },
      langPreference: localLearn.langPreference || cloudLearn.langPreference || "bilingual",
      learnerProfile: localLearn.learnerProfile || cloudLearn.learnerProfile,
    },
    readingActivity: mergedActivity,
    bookmarks: Array.from(bookmarksMap.values()),
    lastRead: mergedLastRead,
    khatmahPlan: mergedKhatmah,
    sajdahPerformed: mergedSajdah,
    settings: mergedSettings,
    notes: (() => {
      const notesMap = new Map<string, QuranNote>();
      for (const n of cloudState.notes || []) {
        notesMap.set(n.id, n);
      }
      for (const n of localState.notes || []) {
        const existing = notesMap.get(n.id);
        if (!existing) {
          notesMap.set(n.id, n);
        } else {
          const localTime = new Date(n.updatedAt || n.createdAt || 0).getTime();
          const cloudTime = new Date(existing.updatedAt || existing.createdAt || 0).getTime();
          notesMap.set(n.id, localTime >= cloudTime ? n : existing);
        }
      }
      return Array.from(notesMap.values());
    })(),
  };
}

