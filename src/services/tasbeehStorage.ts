import { TasbeehPersistedState } from "@/types/duas";

const TASBEEH_STORAGE_KEY = "naq_tasbeeh_state_v1";
const FAVORITE_DUAS_STORAGE_KEY = "naq_favorite_duas_v1";

export const DEFAULT_TASBEEH_STATE: TasbeehPersistedState = {
  selectedId: "subhanallah",
  countsById: {},
  lifetimeTotal: 0,
  targetOverrides: {},
  targetEnabled: true,
  soundMode: "chime",
  vibrationEnabled: true,
  sequenceMode: false,
  sequenceStep: 0,
  customItems: [],
};

export function loadTasbeehState(): TasbeehPersistedState {
  if (typeof window === "undefined") return DEFAULT_TASBEEH_STATE;
  try {
    const raw = localStorage.getItem(TASBEEH_STORAGE_KEY);
    if (!raw) return DEFAULT_TASBEEH_STATE;
    const parsed = JSON.parse(raw) as Partial<TasbeehPersistedState>;
    return {
      ...DEFAULT_TASBEEH_STATE,
      ...parsed,
      countsById: parsed.countsById || {},
      targetOverrides: parsed.targetOverrides || {},
      customItems: Array.isArray(parsed.customItems) ? parsed.customItems : [],
    };
  } catch {
    return DEFAULT_TASBEEH_STATE;
  }
}

export function saveTasbeehState(state: TasbeehPersistedState): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(TASBEEH_STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new Event("naq:local-data-changed"));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadFavoriteDuaIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(FAVORITE_DUAS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function saveFavoriteDuaIds(ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(FAVORITE_DUAS_STORAGE_KEY, JSON.stringify(ids));
    window.dispatchEvent(new Event("naq:local-data-changed"));
  } catch {
    // Ignore storage quota errors
  }
}
