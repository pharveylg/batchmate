import { useEffect, useState } from "react";
import { toast } from "sonner";

/** useState that persists to localStorage (browser-only storage). */
export function useStoredState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === "undefined") return initial;
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      toast.error("Browser storage is full or unavailable.", {
        description: "Recent changes may not be saved. Remove some photos to free space.",
      });
    }
  }, [key, value]);
  return [value, setValue] as const;
}
