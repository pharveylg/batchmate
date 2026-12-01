import { useCallback, useState } from "react";

/**
 * Keeps unsent text in the browser so a session timeout or accidental refresh
 * doesn't lose it. Cleared once it has been sent.
 */
export function useDraft(key: string): [string, (v: string) => void, () => void] {
  const storageKey = `batchmate-draft:${key}`;
  const [value, setValue] = useState(() => {
    try {
      return window.localStorage.getItem(storageKey) ?? "";
    } catch {
      return "";
    }
  });
  const set = useCallback(
    (v: string) => {
      setValue(v);
      try {
        if (v) window.localStorage.setItem(storageKey, v);
        else window.localStorage.removeItem(storageKey);
      } catch {
        /* storage unavailable: the draft just won't persist */
      }
    },
    [storageKey]
  );
  const clear = useCallback(() => set(""), [set]);
  return [value, set, clear];
}
