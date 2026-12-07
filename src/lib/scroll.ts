import { useEffect } from "react";
import { prefersReducedMotion } from "./motion";

/**
 * Scroll-driven scene. One rAF loop, no animation library:
 *
 *  .frame          --p (0…1): border draws in as the window scrolls into view and
 *                  un-draws as it leaves through the top. Quantised to 1/16 so it
 *                  moves in visible pixel steps. Title scrambles in on every entry.
 *  .step           [data-show] while on screen; removed again once scrolled past,
 *                  so content appears on the way down and disappears on the way up.
 *  [data-scrub]    --s (0…1): how far the reader is through the element.
 *  [data-fade]     the hero: fades in steps as you scroll away. Every other window's content
 *                  fades in steps too, as it leaves through the top.
 */

const GLYPHS = "█▓▒░#@$%&*+=<>/";
const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const quantise = (value: number, steps: number) => Math.round(value * steps) / steps;

const scrambleTimers = new WeakMap<Element, number>();

const scramble = (element: HTMLElement) => {
  const text = element.dataset.scramble ?? "";
  window.clearTimeout(scrambleTimers.get(element));
  const start = performance.now();
  const tick = () => {
    const progress = Math.min(1, (performance.now() - start) / 650);
    const resolved = Math.floor(progress * text.length);
    element.textContent = [...text]
      .map((char, i) =>
        i < resolved || char === " " ? char : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
      )
      .join("");
    if (progress < 1) scrambleTimers.set(element, window.setTimeout(tick, 45));
  };
  tick();
};

interface FrameState {
  shown: number;
  on: boolean;
}

export const useScrollScene = () => {
  useEffect(() => {
    const reduced = prefersReducedMotion();
    const frames = new Map<HTMLElement, FrameState>();
    /** How faded each window's content is (0…1), so it is only written when it changes. */
    const fades = new WeakMap<HTMLElement, number>();
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const vh = window.innerHeight;
      let settling = false;

      // Measure everything first, then write: interleaving the two would make the browser
      // recompute the layout once per element, every frame.
      const frameList = [...document.querySelectorAll<HTMLElement>(".frame")];
      const frameRects = frameList.map((frame) => frame.getBoundingClientRect());
      const stepList = [...document.querySelectorAll<HTMLElement>(".step")];
      const stepRects = stepList.map((step) => step.getBoundingClientRect());
      const scrubList = [...document.querySelectorAll<HTMLElement>("[data-scrub]")];
      const scrubRects = scrubList.map((element) => element.getBoundingClientRect());
      const scrollY = window.scrollY;

      // Window borders.
      frameList.forEach((frame, i) => {
        let state = frames.get(frame);
        if (!state) {
          state = { shown: 0, on: false };
          frames.set(frame, state);
        }
        const rect = frameRects[i];
        const span = Math.min(rect.height, vh);
        const enter = (vh - rect.top) / (span * 0.5 + 1);
        const exit = rect.bottom / (span * 0.45 + 1);
        const target = reduced ? 1 : clamp(Math.min(enter, exit));

        // Ease towards the target at a capped speed so jumps still animate.
        const diff = target - state.shown;
        const maxStep = 2.4 * dt;
        state.shown = Math.abs(diff) <= maxStep ? target : state.shown + Math.sign(diff) * maxStep;
        if (state.shown !== target) settling = true;

        const p = quantise(state.shown, 16);
        if (frame.style.getPropertyValue("--p") !== String(p)) frame.style.setProperty("--p", String(p));

        const title = frame.querySelector<HTMLElement>(":scope > .frame-title [data-scramble]");
        if (!state.on && p >= 0.25) {
          state.on = true;
          frame.classList.add("is-on");
          if (title) reduced ? (title.textContent = title.dataset.scramble ?? "") : scramble(title);
        } else if (state.on && p < 0.1) {
          state.on = false;
          frame.classList.remove("is-on");
        }
      });
      frames.forEach((_, frame) => !frame.isConnected && frames.delete(frame));

      // Content blocks: show while on screen, staggered when several enter together.
      let stagger = 0;
      stepList.forEach((step, i) => {
        const rect = stepRects[i];
        const frame = step.closest<HTMLElement>(".frame");
        const visible =
          reduced ||
          (rect.top < vh * 0.94 && rect.bottom > vh * 0.04 && (!frame || frames.get(frame)?.on));
        if (visible && !step.hasAttribute("data-show")) {
          const delay = `${Math.min(stagger++, 8) * 70}ms`;
          step.style.transitionDelay = delay;
          step.style.animationDelay = delay;
          step.setAttribute("data-show", "");
        } else if (!visible && step.hasAttribute("data-show")) {
          step.style.transitionDelay = "0ms";
          step.removeAttribute("data-show");
        }
      });

      // Scroll-scrubbed elements.
      scrubList.forEach((element, i) => {
        const rect = scrubRects[i];
        const s = reduced ? 1 : quantise(clamp((vh * 0.6 - rect.top) / rect.height), 48);
        if (element.style.getPropertyValue("--s") !== String(s)) element.style.setProperty("--s", String(s));
      });

      // Every other window's content fades the same way as it leaves through the top: from when
      // its bottom edge is 60% of the way down the screen to when it is 15% down, so it's gone
      // once the next window has the screen (and a window taller than the screen stays put while
      // you're still in it). Its border and title are left alone: they un-draw (above).
      if (!reduced) {
        frameList.forEach((frame, i) => {
          if (frame.querySelector("[data-fade]")) return; // (the hero: below)
          const amount = quantise(clamp((vh * 0.6 - frameRects[i].bottom) / (vh * 0.45)), 8);
          if (fades.get(frame) === amount) return;
          fades.set(frame, amount);
          frame
            .querySelectorAll<HTMLElement>(":scope > :not(.edge):not(.frame-title)")
            .forEach((child) => (child.style.opacity = amount ? String(1 - amount) : ""));
        });
      }

      // Hero drifting away.
      if (!reduced) {
        const amount = quantise(clamp(scrollY / (vh * 0.75)), 8);
        document.querySelectorAll<HTMLElement>("[data-fade]").forEach((element) => {
          // Opacity only: the adventurer's start box lives in here, so it must not move.
          if (element.style.opacity !== String(1 - amount)) element.style.opacity = String(1 - amount);
        });
      }

      if (settling) schedule();
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    // React renders new content (e.g. after data loads): pick it up.
    const mutations = new MutationObserver(schedule);
    mutations.observe(document.body, { childList: true, subtree: true });

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();

    return () => {
      cancelAnimationFrame(raf);
      mutations.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);
};
