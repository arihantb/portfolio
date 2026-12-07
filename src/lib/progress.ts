import { useEffect, useState } from "react";

export interface PageProgress {
  /** How far down the page the window is: 0 at the top, 1 at the bottom. */
  at: number;
  /** Where each section (".frame") becomes the one being read, on the same 0…1 scale: when its
      top reaches the middle of the window. */
  stops: number[];
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Progress through the page, live. Read from the page's scroll position, which works with the
 * story too: there the camera moves the page (components/Journey), so it scrolls all the same.
 */
export const usePageProgress = (): PageProgress => {
  const [at, setAt] = useState(0);
  const [stops, setStops] = useState<number[]>([]);

  useEffect(() => {
    let raf = 0;
    let lastStops = "";
    const read = () => {
      raf = 0;
      const vh = window.innerHeight;
      const max = document.documentElement.scrollHeight - vh;
      if (max <= 0) return;
      setAt(clamp(window.scrollY / max));
      const next = [...document.querySelectorAll<HTMLElement>(".frame")].map((frame) =>
        clamp((frame.getBoundingClientRect().top + window.scrollY - vh / 2) / max)
      );
      const key = next.map((stop) => stop.toFixed(4)).join();
      if (key !== lastStops) {
        lastStops = key;
        setStops(next);
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // Sections grow as their content loads and boots in.
    const resized = new ResizeObserver(schedule);
    resized.observe(document.body);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      resized.disconnect();
    };
  }, []);

  return { at, stops };
};

/** The section nearest a point on the progress scale. */
export const nearestStop = (stops: number[], at: number) =>
  stops.reduce((best, stop, i) => (Math.abs(stop - at) < Math.abs(stops[best] - at) ? i : best), 0);
