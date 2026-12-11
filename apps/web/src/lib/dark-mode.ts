export const DARK_MODE_KEY = "cardpin:dark_mode";
export const LEGACY_DARK_MODE_KEY = "darkMode";
export const DARK_MODE_MEDIA_QUERY = "(prefers-color-scheme: dark)";

// One-time migration helper: legacy `darkMode` is moved into the namespaced
// key and then removed. Never writes the media-query fallback — only explicit
// preferences (and the migration) are persisted.
export function resolveDarkMode(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem">,
  media: { matches: boolean } | null
): boolean {
  const newVal = storage.getItem(DARK_MODE_KEY);
  if (newVal === "true") return true;
  if (newVal === "false") return false;
  const legacy = storage.getItem(LEGACY_DARK_MODE_KEY);
  if (legacy !== null) {
    storage.setItem(DARK_MODE_KEY, legacy);
    storage.removeItem(LEGACY_DARK_MODE_KEY);
    return legacy === "true";
  }
  return media?.matches ?? false;
}

export function persistDarkMode(storage: Pick<Storage, "setItem">, isDark: boolean): void {
  storage.setItem(DARK_MODE_KEY, String(isDark));
}

export function applyDarkModeClass(isDark: boolean): void {
  if (typeof document === "undefined") return;
  if (isDark) document.documentElement.classList.add("dark");
  else document.documentElement.classList.remove("dark");
}

// Self-contained synchronous script used in <head> to avoid a flash of the
// wrong theme before React hydrates. Must stay dependency-free; the constants
// are interpolated from the single source of truth above.
export function darkModeInitScript(): string {
  return `
    try {
      var s = localStorage;
      var v = s.getItem('${DARK_MODE_KEY}');
      if (v !== 'true' && v !== 'false') {
        var legacy = s.getItem('${LEGACY_DARK_MODE_KEY}');
        if (legacy !== null) {
          v = legacy;
          s.setItem('${DARK_MODE_KEY}', legacy);
          s.removeItem('${LEGACY_DARK_MODE_KEY}');
        } else {
          v = window.matchMedia('${DARK_MODE_MEDIA_QUERY}').matches ? 'true' : 'false';
        }
      }
      document.documentElement.classList.toggle('dark', v === 'true');
    } catch (_) {}
  `;
}
