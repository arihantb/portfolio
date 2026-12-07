import { RefObject, useEffect, useState, useSyncExternalStore } from "react";

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ------------------------------------------------------------ story mode */

/**
 * "Skip the story": the page scrolls like a plain CV, with no walking adventurer and no
 * scroll takeover (the same path reduced motion takes). Chosen with the button on the start
 * screen or the status bar, remembered across visits, and forced on by a `?cv` link.
 */
const SKIP_KEY = "story-skipped";

const readSkipped = () => {
  if (typeof window === "undefined") return false;
  if (new URLSearchParams(window.location.search).has("cv")) return true;
  try {
    return window.localStorage.getItem(SKIP_KEY) === "1";
  } catch {
    return false; // (storage blocked)
  }
};

let skipped = readSkipped();
const skipListeners = new Set<() => void>();

export const storySkipped = () => skipped;

/** True when the story should not play: skipped by the visitor, or reduced motion. */
export const storyOff = () => skipped || prefersReducedMotion();

export const setStorySkipped = (on: boolean) => {
  if (on === skipped) return;
  skipped = on;
  try {
    window.localStorage.setItem(SKIP_KEY, on ? "1" : "0");
  } catch {
    // (storage blocked: the choice lasts for this visit)
  }
  // The story begins on the start screen: going back to it starts from the top. So the address
  // loses the section it was following (lib/deeplinks), which would send him straight there,
  // and a `?cv` link's flag, which would turn the story straight back off at the next load.
  if (!on) {
    const url = new URL(window.location.href);
    url.searchParams.delete("cv");
    url.hash = "";
    const next = url.href.replace(/#$/, "");
    if (next !== window.location.href) window.history.replaceState(window.history.state, "", next);
    window.scrollTo(0, 0);
  }
  skipListeners.forEach((listener) => listener());
};

const subscribeSkipped = (listener: () => void) => {
  skipListeners.add(listener);
  return () => void skipListeners.delete(listener);
};

/** The visitor's choice, live. */
export const useStorySkipped = () => useSyncExternalStore(subscribeSkipped, storySkipped, () => false);

/** True once the element has scrolled into view (never flips back). */
export const useInView = <T extends Element>(
  ref: RefObject<T>,
  rootMargin = "0px 0px -15% 0px"
) => {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || inView) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, rootMargin, inView]);

  return inView;
};

/** Counts from 0 to `target` in visible steps once `active` is true. */
export const useCountUp = (target: number, active: boolean, duration = 1200) => {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active) return;
    if (prefersReducedMotion()) {
      setValue(target);
      return;
    }
    const steps = 24;
    let step = 0;
    const timer = setInterval(() => {
      step++;
      setValue(Math.round((target * step) / steps));
      if (step >= steps) clearInterval(timer);
    }, duration / steps);
    return () => clearInterval(timer);
  }, [target, active, duration]);

  return value;
};
