import { useEffect } from "react";
import { prefersReducedMotion } from "./motion";
import { journey } from "../components/Journey";

/** Room above a window so its title (set into the top border) stays visible. */
const OFFSET = 28;

/**
 * ↓ / ↑ move between windows (".frame"), as the "press ↓ to start" prompt promises.
 * Inside a window taller than the screen they page through it (¾ of a screen at a
 * time, never past the next window), so nothing is skipped. The first window (the
 * start screen) always jumps. While the story runs, ↓ / ↑ instead walk the adventurer
 * between waypoints (components/Journey). R restarts from the top.
 */
export const useSectionKeys = () => {
  useEffect(() => {
    // While a smooth scroll is running, measure from where it is heading,
    // so pressing ↓ twice quickly moves two sections.
    let pending: { y: number; at: number } | null = null;

    const onKeyDown = (event: KeyboardEvent) => {
      const restartKey = event.key === "r" || event.key === "R";
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && !restartKey) return;
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.shiftKey && !restartKey) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;

      // "press R to restart"
      if (restartKey) {
        event.preventDefault();
        if (journey.restart) journey.restart();
        else window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
        return;
      }

      // Resting on a gate (the opening zoom, a stretch of road across the page, a fight)? Play it.
      if (journey.keyStep?.(event.key === "ArrowDown" ? 1 : -1)) {
        event.preventDefault();
        return;
      }

      const vh = window.innerHeight;
      const max = document.documentElement.scrollHeight - vh;
      const recent = pending && performance.now() - pending.at < 900 ? pending.y : null;
      const y = recent ?? window.scrollY;
      const frames = [...document.querySelectorAll<HTMLElement>(".frame")].map((frame) => {
        const rect = frame.getBoundingClientRect();
        return {
          top: Math.max(0, Math.round(rect.top + window.scrollY - OFFSET)),
          bottom: Math.round(rect.bottom + window.scrollY),
        };
      });
      if (!frames.length) return;

      let destination: number | null = null;

      const page = Math.round(vh * 0.75);

      if (event.key === "ArrowDown") {
        const currentIndex = frames.findLastIndex((frame) => frame.top <= y + 1);
        const current = frames[currentIndex];
        const next = frames.find((frame) => frame.top > y + 1);
        const nextTop = next ? Math.min(next.top, max) : max;
        // More of this window below the fold: page through it first.
        const hidden = current && currentIndex > 0 && current.bottom > y + vh + 4;
        destination = hidden ? Math.min(y + page, nextTop) : nextTop;
      } else {
        const previous = frames.filter((frame) => frame.top < y - 1).pop();
        const previousTop = previous ? previous.top : 0;
        // Deep inside a tall window: page back up through it.
        destination = y - previousTop > vh ? Math.max(y - page, previousTop) : previousTop;
      }

      // Never jump over a gate that hasn't been played: stop at it instead.
      if (destination !== null && journey.clampScroll) destination = journey.clampScroll(window.scrollY, destination);
      if (destination === null || destination === Math.round(y)) return;
      event.preventDefault();
      pending = { y: destination, at: performance.now() };
      window.scrollTo({ top: destination, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
};
