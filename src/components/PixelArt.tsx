import { memo, useEffect, useMemo, useRef, useState } from "react";
import { prefersReducedMotion } from "../lib/motion";
import { PALETTE, Sprite } from "../lib/sprites";

/** Text-row pixel art as SVG paths, one per colour (far fewer DOM nodes than a rect per run). */
export const pixelPaths = (rows: string[], colors?: Record<string, string>) => {
  const byColour = new Map<string, string[]>();
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const key = row[x];
      let end = x + 1;
      while (end < row.length && row[end] === key) end++;
      const fill = colors?.[key] ?? PALETTE[key];
      if (key !== "." && fill) {
        const list = byColour.get(fill) ?? [];
        list.push(`M${x} ${y}h${end - x}v1h${x - end}z`);
        byColour.set(fill, list);
      }
      x = end;
    }
  });
  return [...byColour].map(([fill, parts]) => ({ fill, d: parts.join("") }));
};

/** Renders text-row pixel art as crisp SVG; cycles frames if given several. Memoised, so a
    parent re-rendering doesn't redraw it. */
export const PixelArt = memo(function PixelArt({
  sprite,
  scale = 4,
  interval = 500,
  className = "",
  label,
  colors,
}: {
  sprite: Sprite;
  scale?: number;
  interval?: number;
  className?: string;
  label?: string;
  /** Extra or replacement palette entries, e.g. { C: "#ff77a8" } for a door. */
  colors?: Record<string, string>;
}) {
  const frames = Array.isArray(sprite[0]) ? (sprite as string[][]) : [sprite as string[]];
  const [index, setIndex] = useState(0);
  const svg = useRef<SVGSVGElement>(null);
  // Animated sprites only cycle while on screen: every frame change rewrites SVG paths, and
  // browsers (Safari especially) re-render those even when nobody can see them.
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    const element = svg.current;
    if (frames.length < 2 || !element) return;
    const seen = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    seen.observe(element);
    return () => seen.disconnect();
  }, [frames.length]);

  useEffect(() => {
    if (frames.length < 2 || !onScreen || prefersReducedMotion()) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % frames.length), interval);
    return () => window.clearInterval(timer);
  }, [frames.length, interval, onScreen]);

  const rows = frames[index % frames.length];
  const width = Math.max(...rows.map((row) => row.length));
  const height = rows.length;

  // Horizontal runs of each colour, merged into one path per colour.
  const colourKey = colors ? JSON.stringify(colors) : "";
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const paths = useMemo(() => pixelPaths(rows, colors), [rows, colourKey]);

  return (
    <svg
      ref={svg}
      className={`pixel ${className}`}
      width={width * scale}
      height={height * scale}
      viewBox={`0 0 ${width} ${height}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {paths.map((path) => (
        <path key={path.fill} d={path.d} fill={path.fill} />
      ))}
    </svg>
  );
});
