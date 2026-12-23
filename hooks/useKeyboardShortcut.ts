"use client";

import { useEffect } from "react";

export function useKeyboardShortcut(
  key: string,
  handler: (event: KeyboardEvent) => void,
  options: { metaOrCtrl?: boolean; enabled?: boolean; ignoreInputs?: boolean } = {}
) {
  const { metaOrCtrl = false, enabled = true, ignoreInputs = false } = options;

  useEffect(() => {
    if (!enabled) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (ignoreInputs) {
        const target = event.target as HTMLElement | null;
        const tag = target?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable) {
          return;
        }
      }

      const keyMatch = event.key.toLowerCase() === key.toLowerCase();
      if (!keyMatch) return;

      if (metaOrCtrl && !(event.metaKey || event.ctrlKey)) {
        return;
      }

      handler(event);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [key, handler, metaOrCtrl, enabled, ignoreInputs]);
}
