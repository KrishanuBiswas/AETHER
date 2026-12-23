"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "[role='button']:not([aria-disabled='true'])",
  "[role='tab']:not([aria-disabled='true'])",
  "[tabindex='0']",
].join(",");

type Direction = "up" | "down" | "left" | "right";

function isVisible(el: HTMLElement): boolean {
  const style = window.getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 1 && rect.height > 1;
}

function getScopeRoot(): HTMLElement {
  const dialogs = Array.from(document.querySelectorAll<HTMLElement>("[role='dialog']"));
  for (let i = dialogs.length - 1; i >= 0; i -= 1) {
    if (isVisible(dialogs[i])) return dialogs[i];
  }
  return document.body;
}

function findNextFocusable(current: HTMLElement | null, dir: Direction): HTMLElement | null {
  const root = getScopeRoot();
  const candidates = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => el !== current && isVisible(el)
  );
  if (candidates.length === 0) return null;

  if (!current || !root.contains(current)) {
    return candidates[0];
  }

  const from = current.getBoundingClientRect();
  const fromCx = from.left + from.width / 2;
  const fromCy = from.top + from.height / 2;

  let bestEl: HTMLElement | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const candidate of candidates) {
    const rect = candidate.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = cx - fromCx;
    const dy = cy - fromCy;

    // Require strict progress in the requested direction
    if (dir === "left" && dx >= -6) continue;
    if (dir === "right" && dx <= 6) continue;
    if (dir === "up" && dy >= -6) continue;
    if (dir === "down" && dy <= 6) continue;

    const isHorizontal = dir === "left" || dir === "right";
    const primaryDist = isHorizontal ? Math.abs(dx) : Math.abs(dy);
    const perpDist = isHorizontal ? Math.abs(dy) : Math.abs(dx);

    // Check span overlap on the perpendicular axis to reward aligned rows/columns
    const overlap = isHorizontal
      ? Math.max(0, Math.min(from.bottom, rect.bottom) - Math.max(from.top, rect.top))
      : Math.max(0, Math.min(from.right, rect.right) - Math.max(from.left, rect.left));

    const alignmentWeight = overlap > 8 ? 0.55 : 2.35;
    const score = primaryDist + perpDist * alignmentWeight;

    if (score < bestScore) {
      bestScore = score;
      bestEl = candidate;
    }
  }

  return bestEl;
}

/**
 * Global spatial D-pad & TV remote navigation provider.
 * Supports ArrowUp/Down/Left/Right focus traversal, Enter activation,
 * and Backspace/Escape back navigation across Web, Desktop, and Android TV.
 */
export function SpatialNavProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;

      const active = document.activeElement as HTMLElement | null;
      const tag = active?.tagName ?? "";
      const isTextInput =
        tag === "TEXTAREA" ||
        active?.isContentEditable ||
        (tag === "INPUT" &&
          !["button", "submit", "checkbox", "radio"].includes(
            (active as HTMLInputElement).type
          ));

      // Backspace navigates back on TV remotes when not editing text
      if (event.key === "Backspace" && !isTextInput) {
        const hasDialog = Boolean(document.querySelector("[role='dialog']"));
        if (!hasDialog && pathname !== "/") {
          event.preventDefault();
          router.back();
        }
        return;
      }

      // Skip spatial arrow handling inside text inputs, native selects, or opted-out regions (video player)
      if (isTextInput || tag === "SELECT") return;
      if (active?.closest("[data-spatial-nav='off']")) return;
      if (document.querySelector("[data-spatial-nav-root='player']")) return;

      let direction: Direction | null = null;
      switch (event.key) {
        case "ArrowUp":
          direction = "up";
          break;
        case "ArrowDown":
          direction = "down";
          break;
        case "ArrowLeft":
          direction = "left";
          break;
        case "ArrowRight":
          direction = "right";
          break;
      }

      if (direction) {
        // Let SearchOverlay own ArrowUp/ArrowDown when its list is open
        if (
          active?.closest("[aria-label='Spotlight search']") &&
          (direction === "up" || direction === "down")
        ) {
          return;
        }
        const next = findNextFocusable(active === document.body ? null : active, direction);
        if (next) {
          event.preventDefault();
          next.focus({ preventScroll: true });
          next.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
            inline: "center",
          });
        }
        return;
      }

      // Enter activates custom non-native role="button" elements cleanly
      if (event.key === "Enter" && active) {
        const isCustomInteractive =
          active.getAttribute("role") === "button" && tag !== "BUTTON" && tag !== "A";
        if (isCustomInteractive) {
          event.preventDefault();
          active.click();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pathname, router]);

  return <>{children}</>;
}
