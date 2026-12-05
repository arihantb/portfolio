import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "../lib/motion";

interface Star {
  x: number;
  y: number;
  speed: number;
  size: number;
  phase: number;
  colour: string;
}

const COLOURS = ["255,255,255", "41,173,255", "255,119,168", "255,236,39", "0,228,54"];

/** Sparse pixel stars drifting behind the page; scrolling makes them stream past (parallax). */
export const Starfield = () => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let stars: Star[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = performance.now();
    let lastScroll = window.scrollY;
    let scrollDelta = 0;
    const reduced = prefersReducedMotion();

    const resize = () => {
      width = canvas.width = Math.ceil(window.innerWidth / 2);
      height = canvas.height = Math.ceil(window.innerHeight / 2);
      const count = Math.round((width * height) / 9000);
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        speed: 1.5 + Math.random() * 4, // px per second, at half resolution
        size: Math.random() < 0.15 ? 2 : 1,
        phase: Math.random() * Math.PI * 2,
        // Mostly white, the odd coloured one.
        colour: Math.random() < 0.82 ? COLOURS[0] : COLOURS[1 + Math.floor(Math.random() * 4)],
      }));
    };

    const draw = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      context.clearRect(0, 0, width, height);
      // Half-resolution canvas, so half the scroll distance; nearer (faster) stars move more.
      const scrolled = scrollDelta / 2;
      scrollDelta = 0;
      for (const star of stars) {
        if (!reduced) {
          star.y -= star.speed * dt + scrolled * (star.speed / 6);
          if (star.y > height + 2) {
            star.y = -2;
            star.x = Math.random() * width;
          }
          if (star.y < -2) {
            star.y = height + 2;
            star.x = Math.random() * width;
          }
        }
        const twinkle = reduced ? 1 : 0.55 + 0.45 * Math.sin(now / 900 + star.phase);
        context.fillStyle = `rgba(${star.colour},${(0.15 + 0.35 * twinkle) * (star.size === 2 ? 1.3 : 1)})`;
        context.fillRect(Math.round(star.x), Math.round(star.y), star.size, star.size);
      }
      if (!reduced) frame = requestAnimationFrame(draw);
    };

    const onVisibility = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(draw);
      }
    };

    const onScroll = () => {
      scrollDelta += window.scrollY - lastScroll;
      lastScroll = window.scrollY;
    };

    resize();
    frame = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full"
    />
  );
};
