"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import {
  GoogleDriveUser,
  CloudBackupPayload,
  getGoogleClientId,
  loadGsiScript,
  fetchGoogleProfile,
  downloadCloudBackup,
  uploadCloudBackup,
  reconcileProgress,
  STORAGE_KEY_TOKEN,
  STORAGE_KEY_TOKEN_EXPIRY,
  STORAGE_KEY_REFRESH_TOKEN,
  STORAGE_KEY_USER,
  STORAGE_KEY_LAST_SYNCED,
  STORAGE_KEY_CLIENT_ID,
  STORAGE_KEY_AUTO_SYNC,
  STORAGE_KEY_SETTINGS_UPDATED_AT,
  PERSISTENT_STATE_KEYS,
  CLOUD_SYNC_APPLIED_EVENT,
  LOCAL_DATA_CHANGED_EVENT,
  createPkcePair,
  exchangeAuthCodeForTokens,
  refreshGoogleAccessToken,
  loadNativePersistentState,
  saveNativePersistentState,
} from "@/services/googleDriveSync";
import { useLearningStore } from "@/store/useLearningStore";

interface GoogleAuthContextType {
  user: GoogleDriveUser | null;
  isSignedIn: boolean;
  isSyncing: boolean;
  autoSyncEnabled: boolean;
  setAutoSyncEnabled: (enabled: boolean) => void;
  lastSyncedAt: string | null;
  syncError: string | null;
  clientId: string;
  setCustomClientId: (id: string) => void;
  signInWithGoogle: () => Promise<void>;
  signOut: () => void;
  syncNow: () => Promise<void>;
}

const GoogleAuthContext = createContext<GoogleAuthContextType | undefined>(undefined);

export function GoogleAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<GoogleDriveUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [autoSyncEnabled, setAutoSyncEnabledState] = useState<boolean>(true);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [clientId, setClientId] = useState<string>("");
  const isSyncInProgressRef = useRef(false);
  const autoSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nativeSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const accessTokenRef = useRef<string | null>(null);
  const refreshTokenRef = useRef<string | null>(null);
  const clientIdRef = useRef<string>("");

  useEffect(() => {
    accessTokenRef.current = accessToken;
  }, [accessToken]);

  useEffect(() => {
    refreshTokenRef.current = refreshToken;
  }, [refreshToken]);

  useEffect(() => {
    clientIdRef.current = clientId;
  }, [clientId]);

  const persistSnapshotToNative = useCallback(() => {
    if (typeof window === "undefined") return;
    const snapshot: Record<string, string> = {};
    for (const key of PERSISTENT_STATE_KEYS) {
      try {
        const val = localStorage.getItem(key);
        if (val !== null) {
          snapshot[key] = val;
        }
      } catch {}
    }
    void saveNativePersistentState(snapshot);
  }, []);

  const scheduleNativePersist = useCallback(() => {
    if (nativeSaveTimerRef.current) {
      clearTimeout(nativeSaveTimerRef.current);
    }
    nativeSaveTimerRef.current = setTimeout(() => {
      persistSnapshotToNative();
    }, 800);
  }, [persistSnapshotToNative]);

  const refreshAccessTokenNow = useCallback(
    async (explicitRefreshToken?: string | null): Promise<string | null> => {
      const rt = explicitRefreshToken ?? refreshTokenRef.current;
      const cid = clientIdRef.current || getGoogleClientId();
      if (!rt || !cid) return null;

      try {
        const refreshed = await refreshGoogleAccessToken({ refreshToken: rt, clientId: cid });
        const expiresIn = (Number(refreshed.expires_in) || 3600) * 1000;
        const expiryTimestamp = Date.now() + expiresIn;
        setAccessToken(refreshed.access_token);
        accessTokenRef.current = refreshed.access_token;
        setSyncError(null);
        try {
          localStorage.setItem(STORAGE_KEY_TOKEN, refreshed.access_token);
          localStorage.setItem(STORAGE_KEY_TOKEN_EXPIRY, String(expiryTimestamp));
          if (refreshed.refresh_token) {
            localStorage.setItem(STORAGE_KEY_REFRESH_TOKEN, refreshed.refresh_token);
            setRefreshToken(refreshed.refresh_token);
            refreshTokenRef.current = refreshed.refresh_token;
          }
        } catch {}
        persistSnapshotToNative();
        return refreshed.access_token;
      } catch (err: any) {
        if (err?.oauthError === "invalid_grant") {
          setAccessToken(null);
          setRefreshToken(null);
          setUser(null);
          accessTokenRef.current = null;
          refreshTokenRef.current = null;
          try {
            localStorage.removeItem(STORAGE_KEY_TOKEN);
            localStorage.removeItem(STORAGE_KEY_TOKEN_EXPIRY);
            localStorage.removeItem(STORAGE_KEY_REFRESH_TOKEN);
            localStorage.removeItem(STORAGE_KEY_USER);
          } catch {}
          persistSnapshotToNative();
          setSyncError("Google session was revoked. Please reconnect Google Drive.");
        } else {
          console.warn("Silent Google token refresh failed:", err);
        }
        return null;
      }
    },
    [persistSnapshotToNative]
  );

  const ensureValidAccessToken = useCallback(
    async (forceRefresh = false): Promise<string | null> => {
      const current = accessTokenRef.current;
      if (!forceRefresh && current) {
        try {
          const expiry = Number(localStorage.getItem(STORAGE_KEY_TOKEN_EXPIRY) || 0);
          if (expiry > Date.now() + 60_000) {
            return current;
          }
        } catch {
          return current;
        }
      }
      if (refreshTokenRef.current) {
        return refreshAccessTokenNow(refreshTokenRef.current);
      }
      return forceRefresh ? null : current;
    },
    [refreshAccessTokenNow]
  );

  // Initialize saved session & clientId on mount, and hydrate from native persistent storage if needed
  useEffect(() => {
    let cancelled = false;

    const hydrateFromLocalStorage = () => {
      const activeClientId = getGoogleClientId();
      setClientId(activeClientId);
      clientIdRef.current = activeClientId;

      const savedAutoSync = localStorage.getItem(STORAGE_KEY_AUTO_SYNC);
      if (savedAutoSync === "false") {
        setAutoSyncEnabledState(false);
      } else if (savedAutoSync === "true") {
        setAutoSyncEnabledState(true);
      }

      const savedUser = localStorage.getItem(STORAGE_KEY_USER);
      const savedToken = localStorage.getItem(STORAGE_KEY_TOKEN);
      const savedRefresh = localStorage.getItem(STORAGE_KEY_REFRESH_TOKEN);
      const tokenExpiry = localStorage.getItem(STORAGE_KEY_TOKEN_EXPIRY);
      const savedLastSynced = localStorage.getItem(STORAGE_KEY_LAST_SYNCED);

      if (savedLastSynced) {
        setLastSyncedAt(savedLastSynced);
      }

      if (savedRefresh) {
        setRefreshToken(savedRefresh);
        refreshTokenRef.current = savedRefresh;
      }

      if (savedUser) {
        try {
          setUser(JSON.parse(savedUser));
        } catch {}
      }

      if (savedToken && tokenExpiry && Date.now() < Number(tokenExpiry)) {
        setAccessToken(savedToken);
        accessTokenRef.current = savedToken;
        return { hasValidToken: true, refreshTok: savedRefresh };
      }

      localStorage.removeItem(STORAGE_KEY_TOKEN);
      localStorage.removeItem(STORAGE_KEY_TOKEN_EXPIRY);
      return { hasValidToken: false, refreshTok: savedRefresh };
    };

    const boot = async () => {
      let initial = { hasValidToken: false, refreshTok: null as string | null };
      try {
        initial = hydrateFromLocalStorage();
      } catch (e) {
        console.warn("Failed to restore Google Drive session:", e);
      }

      const nativeState = await loadNativePersistentState();
      if (cancelled) return;

      if (nativeState) {
        let restoredAnySetting = false;
        let restoredAuth = false;
        for (const key of PERSISTENT_STATE_KEYS) {
          const nativeVal = nativeState[key];
          if (typeof nativeVal !== "string") continue;
          try {
            if (localStorage.getItem(key) === null) {
              localStorage.setItem(key, nativeVal);
              if (
                key === STORAGE_KEY_TOKEN ||
                key === STORAGE_KEY_TOKEN_EXPIRY ||
                key === STORAGE_KEY_REFRESH_TOKEN ||
                key === STORAGE_KEY_USER ||
                key === STORAGE_KEY_CLIENT_ID ||
                key === STORAGE_KEY_AUTO_SYNC ||
                key === STORAGE_KEY_LAST_SYNCED
              ) {
                restoredAuth = true;
              } else {
                restoredAnySetting = true;
              }
            }
          } catch {}
        }

        if (restoredAnySetting) {
          try {
            await useLearningStore.persist?.rehydrate?.();
          } catch {}
          window.dispatchEvent(new Event(CLOUD_SYNC_APPLIED_EVENT));
        }

        if (restoredAuth || restoredAnySetting) {
          try {
            initial = hydrateFromLocalStorage();
          } catch {}
        }
      }

      // Silently refresh expired access token on startup if refresh_token is available
      if (!initial.hasValidToken && initial.refreshTok && !cancelled) {
        await refreshAccessTokenNow(initial.refreshTok);
      }
    };

    void boot();

    return () => {
      cancelled = true;
    };
  }, [refreshAccessTokenNow]);

  // Keep native persistent state synchronized whenever local settings or cloud sync change
  useEffect(() => {
    const onDataChange = () => scheduleNativePersist();
    window.addEventListener(LOCAL_DATA_CHANGED_EVENT, onDataChange);
    window.addEventListener(CLOUD_SYNC_APPLIED_EVENT, onDataChange);
    return () => {
      if (nativeSaveTimerRef.current) clearTimeout(nativeSaveTimerRef.current);
      window.removeEventListener(LOCAL_DATA_CHANGED_EVENT, onDataChange);
      window.removeEventListener(CLOUD_SYNC_APPLIED_EVENT, onDataChange);
    };
  }, [scheduleNativePersist]);

  const setCustomClientId = useCallback((newId: string) => {
    const trimmed = newId.trim();
    setClientId(trimmed);
    clientIdRef.current = trimmed;
    try {
      if (trimmed) {
        localStorage.setItem(STORAGE_KEY_CLIENT_ID, trimmed);
      } else {
        localStorage.removeItem(STORAGE_KEY_CLIENT_ID);
      }
    } catch {}
    persistSnapshotToNative();
  }, [persistSnapshotToNative]);

  const setAutoSyncEnabled = useCallback((enabled: boolean) => {
    setAutoSyncEnabledState(enabled);
    try {
      localStorage.setItem(STORAGE_KEY_AUTO_SYNC, String(enabled));
    } catch {}
    persistSnapshotToNative();
  }, [persistSnapshotToNative]);

  // Assemble full local state snapshot for synchronization
  const collectLocalSnapshot = useCallback((): CloudBackupPayload => {
    const learnState = useLearningStore.getState();
    let bookmarks = [];
    let lastRead = null;
    let readingActivity: Record<string, any> = {};
    let notes = [];
    let khatmahPlan = null;
    let sajdahPerformed: Record<string, boolean> = {};
    let readingPrefs: Record<string, unknown> | undefined;
    let themeStyle: string | undefined;
    let themeMode: string | undefined;
    let globalLanguage: string | undefined;
    let readingMode: string | undefined;
    let setupWizardCompleted = false;
    let settingsUpdatedAt = new Date(0).toISOString();

    try {
      const rawBm = localStorage.getItem("naq_bookmarks");
      if (rawBm) bookmarks = JSON.parse(rawBm);
      const rawLr = localStorage.getItem("naq_last_read");
      if (rawLr) lastRead = JSON.parse(rawLr);
      const rawAct = localStorage.getItem("naq_reading_activity_v1");
      if (rawAct) readingActivity = JSON.parse(rawAct);
      const rawNotes = localStorage.getItem("naq_quran_notes_v1");
      if (rawNotes) notes = JSON.parse(rawNotes);
      const rawKhatmah = localStorage.getItem("naq_khatmah_plan");
      if (rawKhatmah) khatmahPlan = JSON.parse(rawKhatmah);
      const rawSajdah = localStorage.getItem("naq_performed_sajdahs");
      if (rawSajdah) sajdahPerformed = JSON.parse(rawSajdah);
      const rawPrefs = localStorage.getItem("naq_reading_prefs");
      if (rawPrefs) readingPrefs = JSON.parse(rawPrefs);

      themeStyle = localStorage.getItem("naq_theme_style") || undefined;
      themeMode = localStorage.getItem("naq_theme_mode") || undefined;
      globalLanguage = localStorage.getItem("naq_global_lang_pref") || undefined;
      readingMode = localStorage.getItem("naq_reading_mode") || undefined;
      setupWizardCompleted = localStorage.getItem("naq_setup_wizard_completed_v1") === "true";
      settingsUpdatedAt =
        localStorage.getItem(STORAGE_KEY_SETTINGS_UPDATED_AT) ||
        (readingPrefs || themeStyle || themeMode ? new Date().toISOString() : new Date(0).toISOString());
    } catch {}

    return {
      version: 2,
      updatedAt: new Date().toISOString(),
      learningStore: {
        totalXP: learnState.totalXP || 0,
        barakahGems: learnState.barakahGems || 0,
        currentStreak: learnState.currentStreak || 0,
        lastActiveDate: learnState.lastActiveDate || "",
        completedNodeIds: learnState.completedNodeIds || [],
        unlockedNodeIds: learnState.unlockedNodeIds || ["s1_u1_n1"],
        nodeStars: learnState.nodeStars || {},
        activeNodeId: learnState.activeNodeId || "s1_u1_n1",
        srsWords: learnState.srsWords || {},
        masteredWordIds: learnState.masteredWordIds || [],
        reviewWordIds: learnState.reviewWordIds || [],
        gameStats: learnState.gameStats || {},
        langPreference: learnState.langPreference || "bilingual",
        learnerProfile: learnState.learnerProfile,
      },
      readingActivity,
      bookmarks,
      lastRead,
      notes,
      khatmahPlan,
      sajdahPerformed,
      settings: {
        updatedAt: settingsUpdatedAt,
        readingPrefs,
        themeStyle,
        themeMode,
        globalLanguage,
        readingMode,
        setupWizardCompleted,
      },
    };
  }, []);

  // Execute bi-directional synchronization with Google Drive
  const executeSync = useCallback(
    async (token: string) => {
      if (isSyncInProgressRef.current) return;
      isSyncInProgressRef.current = true;
      setIsSyncing(true);
      setSyncError(null);

      try {
        const localSnapshot = collectLocalSnapshot();
        const cloudSnapshot = await downloadCloudBackup(token);
        const reconciled = reconcileProgress(localSnapshot, cloudSnapshot);

        // Apply reconciled learning state to local store
        if (reconciled.learningStore) {
          useLearningStore.setState({
            totalXP: reconciled.learningStore.totalXP,
            barakahGems: reconciled.learningStore.barakahGems,
            currentStreak: reconciled.learningStore.currentStreak,
            lastActiveDate: reconciled.learningStore.lastActiveDate,
            completedNodeIds: reconciled.learningStore.completedNodeIds,
            unlockedNodeIds: reconciled.learningStore.unlockedNodeIds,
            nodeStars: (reconciled.learningStore.nodeStars || {}) as Record<string, 1 | 2 | 3>,
            activeNodeId: reconciled.learningStore.activeNodeId,
            srsWords: reconciled.learningStore.srsWords,
            masteredWordIds: reconciled.learningStore.masteredWordIds,
            reviewWordIds: reconciled.learningStore.reviewWordIds,
            gameStats: reconciled.learningStore.gameStats,
          });
        }

        // Apply reconciled bookmarks, reading activity, notes, Khatmah, Sajdah, and Settings
        // (Verse Identifier AI API keys remain strictly device-local)
        try {
          if (reconciled.bookmarks) {
            localStorage.setItem("naq_bookmarks", JSON.stringify(reconciled.bookmarks));
          }
          if (reconciled.lastRead) {
            localStorage.setItem("naq_last_read", JSON.stringify(reconciled.lastRead));
          }
          if (reconciled.readingActivity) {
            localStorage.setItem(
              "naq_reading_activity_v1",
              JSON.stringify(reconciled.readingActivity)
            );
          }
          if (reconciled.notes) {
            localStorage.setItem("naq_quran_notes_v1", JSON.stringify(reconciled.notes));
            window.dispatchEvent(new CustomEvent("naq_notes_updated"));
          }
          if (reconciled.khatmahPlan) {
            localStorage.setItem("naq_khatmah_plan", JSON.stringify(reconciled.khatmahPlan));
          }
          if (reconciled.sajdahPerformed) {
            localStorage.setItem("naq_performed_sajdahs", JSON.stringify(reconciled.sajdahPerformed));
            window.dispatchEvent(new CustomEvent("naq:sajdah-updated"));
          }
          if (reconciled.settings) {
            const s = reconciled.settings;
            if (s.readingPrefs) {
              localStorage.setItem("naq_reading_prefs", JSON.stringify(s.readingPrefs));
            }
            if (s.themeStyle) {
              localStorage.setItem("naq_theme_style", s.themeStyle);
            }
            if (s.themeMode) {
              localStorage.setItem("naq_theme_mode", s.themeMode);
            }
            if (s.globalLanguage) {
              localStorage.setItem("naq_global_lang_pref", s.globalLanguage);
            }
            if (s.readingMode) {
              localStorage.setItem("naq_reading_mode", s.readingMode);
            }
            if (s.setupWizardCompleted) {
              localStorage.setItem("naq_setup_wizard_completed_v1", "true");
            }
            if (s.updatedAt) {
              localStorage.setItem(STORAGE_KEY_SETTINGS_UPDATED_AT, s.updatedAt);
            }
          }
          window.dispatchEvent(new Event(CLOUD_SYNC_APPLIED_EVENT));
        } catch {}

        // Upload unified snapshot back to Google Drive appDataFolder
        await uploadCloudBackup(token, reconciled);

        const nowIso = new Date().toISOString();
        setLastSyncedAt(nowIso);
        try {
          localStorage.setItem(STORAGE_KEY_LAST_SYNCED, nowIso);
        } catch {}
        persistSnapshotToNative();
      } catch (err: any) {
        console.error("Google Drive sync failed:", err);
        if (err.message === "AUTH_EXPIRED") {
          if (refreshTokenRef.current) {
            const refreshed = await refreshAccessTokenNow(refreshTokenRef.current);
            if (refreshed) {
              isSyncInProgressRef.current = false;
              setIsSyncing(false);
              await executeSync(refreshed);
              return;
            }
          }
          setAccessToken(null);
          accessTokenRef.current = null;
          localStorage.removeItem(STORAGE_KEY_TOKEN);
          localStorage.removeItem(STORAGE_KEY_TOKEN_EXPIRY);
          if (!refreshTokenRef.current) {
            setUser(null);
            setSyncError("Session expired. Please reconnect Google Drive.");
          }
          persistSnapshotToNative();
        } else {
          setSyncError(err.message || "Failed to sync with Google Drive");
        }
      } finally {
        setIsSyncing(false);
        isSyncInProgressRef.current = false;
      }
    },
    [collectLocalSnapshot, persistSnapshotToNative, refreshAccessTokenNow]
  );

  const syncNow = useCallback(async () => {
    const validToken = await ensureValidAccessToken();
    if (!validToken) {
      setSyncError("Sign in to Google Drive first");
      return;
    }
    await executeSync(validToken);
  }, [ensureValidAccessToken, executeSync]);

  // Automatic debounced background sync when local progress or settings change
  useEffect(() => {
    if ((!accessToken && !refreshToken) || !user || !autoSyncEnabled) return;

    const handleLocalChange = () => {
      if (autoSyncTimerRef.current) {
        clearTimeout(autoSyncTimerRef.current);
      }
      autoSyncTimerRef.current = setTimeout(() => {
        void (async () => {
          const validToken = await ensureValidAccessToken();
          if (validToken) await executeSync(validToken);
        })();
      }, 8000);
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        const last = lastSyncedAt ? new Date(lastSyncedAt).getTime() : 0;
        if (Date.now() - last > 120_000) {
          void (async () => {
            const validToken = await ensureValidAccessToken();
            if (validToken) await executeSync(validToken);
          })();
        }
      }
    };

    window.addEventListener(LOCAL_DATA_CHANGED_EVENT, handleLocalChange);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      if (autoSyncTimerRef.current) clearTimeout(autoSyncTimerRef.current);
      window.removeEventListener(LOCAL_DATA_CHANGED_EVENT, handleLocalChange);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [accessToken, refreshToken, user, autoSyncEnabled, lastSyncedAt, ensureValidAccessToken, executeSync]);

  const completeOAuthLogin = useCallback(
    async (token: string, expiresInSeconds?: number | string, newRefreshToken?: string) => {
      const expiresIn = (Number(expiresInSeconds) || 3600) * 1000;
      const expiryTimestamp = Date.now() + expiresIn;

      setAccessToken(token);
      accessTokenRef.current = token;
      setSyncError(null);
      try {
        localStorage.setItem(STORAGE_KEY_TOKEN, token);
        localStorage.setItem(STORAGE_KEY_TOKEN_EXPIRY, String(expiryTimestamp));
        if (newRefreshToken) {
          setRefreshToken(newRefreshToken);
          refreshTokenRef.current = newRefreshToken;
          localStorage.setItem(STORAGE_KEY_REFRESH_TOKEN, newRefreshToken);
        }
      } catch {}

      const profile = await fetchGoogleProfile(token);
      setUser(profile);
      try {
        localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(profile));
      } catch {}
      persistSnapshotToNative();

      // Run initial sync
      await executeSync(token);
    },
    [executeSync, persistSnapshotToNative]
  );

  const signInWithGoogle = useCallback(async () => {
    const activeClientId = clientId || getGoogleClientId();
    if (!activeClientId) {
      throw new Error(
        "NO_CLIENT_ID: Please provide a Google Client ID in settings to enable Google Drive sync."
      );
    }

    const win = window as any;
    const isTauri = Boolean(win.__TAURI_INTERNALS__ || win.__NAQ_ANDROID__);

    // In Tauri (Android & Desktop), Google OAuth 2.0 policy forbids embedded WebViews
    // (`disallowed_useragent`). Launch the system browser and receive the callback via
    // local loopback + deep-link redirect.
    if (isTauri) {
      const [{ invoke }, { listen }, { openUrl }] = await Promise.all([
        import("@tauri-apps/api/core"),
        import("@tauri-apps/api/event"),
        import("@tauri-apps/plugin-opener"),
      ]);

      const { redirect_uri: loopbackRedirectUri } = await invoke<{
        port: number;
        redirect_uri: string;
      }>("start_oauth_loopback");

      const { codeVerifier, codeChallenge } = await createPkcePair();

      const state =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

      const buildAuthUrl = (useCodeFlow: boolean) => {
        const authParams = new URLSearchParams({
          client_id: activeClientId,
          redirect_uri: loopbackRedirectUri,
          response_type: useCodeFlow ? "code" : "token",
          scope: "https://www.googleapis.com/auth/drive.appdata profile email",
          include_granted_scopes: "true",
          prompt: "consent",
          state,
        });
        if (useCodeFlow) {
          authParams.set("access_type", "offline");
          authParams.set("code_challenge", codeChallenge);
          authParams.set("code_challenge_method", "S256");
        }
        return `https://accounts.google.com/o/oauth2/v2/auth?${authParams.toString()}`;
      };

      const openInSystemBrowser = async (targetUrl: string) => {
        if (win.__NAQ_ANDROID__?.openExternalUrl) {
          const ok = win.__NAQ_ANDROID__.openExternalUrl(targetUrl);
          if (ok) return;
        }
        await openUrl(targetUrl);
      };

      return new Promise<void>((resolve, reject) => {
        let settled = false;
        let unlistenTauri: (() => void) | null = null;
        let timeoutId: ReturnType<typeof setTimeout> | null = null;
        let pollTimerId: ReturnType<typeof setInterval> | null = null;
        let didFallbackToImplicit = false;

        const cleanup = () => {
          if (timeoutId) clearTimeout(timeoutId);
          if (pollTimerId) clearInterval(pollTimerId);
          window.removeEventListener("naq:oauth-callback", handleDomCallback as EventListener);
          window.removeEventListener("focus", checkPendingAndroidBridge);
          document.removeEventListener("visibilitychange", checkPendingAndroidBridge);
          if (unlistenTauri) {
            try {
              unlistenTauri();
            } catch {}
          }
        };

        const handlePayload = async (payload: Record<string, any> | null | undefined) => {
          if (settled || !payload || typeof payload !== "object") return;
          if (payload.state && payload.state !== state) return;

          if (payload.error) {
            settled = true;
            cleanup();
            const rawErr = String(payload.error_description || payload.error);
            const friendly =
              payload.error === "redirect_uri_mismatch"
                ? `Add ${loopbackRedirectUri} to Authorized redirect URIs in Google Cloud Console.`
                : rawErr;
            setSyncError(friendly);
            reject(new Error(friendly));
            return;
          }

          if (payload.code) {
            try {
              const tokens = await exchangeAuthCodeForTokens({
                code: String(payload.code),
                codeVerifier,
                clientId: activeClientId,
                redirectUri: loopbackRedirectUri,
              });
              settled = true;
              cleanup();
              await completeOAuthLogin(
                tokens.access_token,
                tokens.expires_in,
                tokens.refresh_token
              );
              resolve();
              return;
            } catch (err: any) {
              const desc = String(err?.oauthDescription || err?.message || "");
              if (!didFallbackToImplicit && desc.includes("client_secret")) {
                didFallbackToImplicit = true;
                openInSystemBrowser(buildAuthUrl(false)).catch((openErr) => {
                  if (settled) return;
                  settled = true;
                  cleanup();
                  reject(openErr instanceof Error ? openErr : new Error(String(openErr)));
                });
                return;
              }
              settled = true;
              cleanup();
              const msg = err?.message || "Failed to finish Google Sign-In.";
              setSyncError(msg);
              reject(err instanceof Error ? err : new Error(msg));
              return;
            }
          }

          if (!payload.access_token) {
            settled = true;
            cleanup();
            const msg = "Google Sign-In did not return an access token.";
            setSyncError(msg);
            reject(new Error(msg));
            return;
          }

          settled = true;
          cleanup();
          try {
            await completeOAuthLogin(String(payload.access_token), payload.expires_in);
            resolve();
          } catch (err: any) {
            console.error("Failed post-auth profile fetch / sync:", err);
            const msg = err?.message || "Failed to finish Google Sign-In.";
            setSyncError(msg);
            reject(err instanceof Error ? err : new Error(msg));
          }
        };

        const handleDomCallback = (ev: CustomEvent<Record<string, any>>) => {
          void handlePayload(ev.detail);
        };

        const checkPendingAndroidBridge = () => {
          if (settled) return;
          if (document.visibilityState && document.visibilityState !== "visible") return;
          try {
            const raw = win.__NAQ_ANDROID__?.consumePendingOAuthCallback?.();
            if (raw) {
              void handlePayload(JSON.parse(raw));
            }
          } catch {}
        };

        window.addEventListener("naq:oauth-callback", handleDomCallback as EventListener);
        window.addEventListener("focus", checkPendingAndroidBridge);
        document.addEventListener("visibilitychange", checkPendingAndroidBridge);
        if (win.__NAQ_ANDROID__?.consumePendingOAuthCallback) {
          pollTimerId = setInterval(checkPendingAndroidBridge, 1000);
        }

        listen<Record<string, any>>("oauth-callback", (event) => {
          void handlePayload(event.payload);
        })
          .then((unlisten) => {
            if (settled) {
              unlisten();
            } else {
              unlistenTauri = unlisten;
            }
          })
          .catch(() => {});

        timeoutId = setTimeout(() => {
          if (settled) return;
          settled = true;
          cleanup();
          const msg = "Google Sign-In timed out. Please try again.";
          setSyncError(msg);
          reject(new Error(msg));
        }, 180_000);

        openInSystemBrowser(buildAuthUrl(true)).catch((err) => {
          if (settled) return;
          settled = true;
          cleanup();
          const msg = err?.message || "Failed to open system browser for Google Sign-In.";
          setSyncError(msg);
          reject(new Error(msg));
        });
      });
    }

    await loadGsiScript();
    const google = win.google;
    if (!google?.accounts?.oauth2) {
      throw new Error("Google Identity Services failed to initialize.");
    }

    return new Promise<void>((resolve, reject) => {
      try {
        const tokenClient = google.accounts.oauth2.initTokenClient({
          client_id: activeClientId,
          scope: "https://www.googleapis.com/auth/drive.appdata profile email",
          callback: async (resp: any) => {
            if (resp.error) {
              setSyncError(resp.error_description || resp.error);
              reject(new Error(resp.error));
              return;
            }

            try {
              await completeOAuthLogin(resp.access_token, resp.expires_in);
              resolve();
            } catch (err: any) {
              console.error("Failed post-auth profile fetch / sync:", err);
              reject(err);
            }
          },
        });

        tokenClient.requestAccessToken({ prompt: "consent" });
      } catch (e) {
        reject(e);
      }
    });
  }, [clientId, completeOAuthLogin]);

  const signOut = useCallback(() => {
    setAccessToken(null);
    setRefreshToken(null);
    accessTokenRef.current = null;
    refreshTokenRef.current = null;
    setUser(null);
    setSyncError(null);
    try {
      localStorage.removeItem(STORAGE_KEY_TOKEN);
      localStorage.removeItem(STORAGE_KEY_TOKEN_EXPIRY);
      localStorage.removeItem(STORAGE_KEY_REFRESH_TOKEN);
      localStorage.removeItem(STORAGE_KEY_USER);
    } catch {}
    persistSnapshotToNative();
  }, [persistSnapshotToNative]);

  return (
    <GoogleAuthContext.Provider
      value={{
        user,
        isSignedIn: Boolean(user && (accessToken || refreshToken)),
        isSyncing,
        autoSyncEnabled,
        setAutoSyncEnabled,
        lastSyncedAt,
        syncError,
        clientId,
        setCustomClientId,
        signInWithGoogle,
        signOut,
        syncNow,
      }}
    >
      {children}
    </GoogleAuthContext.Provider>
  );
}

export function useGoogleAuth() {
  const ctx = useContext(GoogleAuthContext);
  if (!ctx) {
    throw new Error("useGoogleAuth must be used within a GoogleAuthProvider");
  }
  return ctx;
}
