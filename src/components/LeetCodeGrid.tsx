import { MouseEvent, useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { prefersReducedMotion } from "../lib/motion";
import {
  Difficulty,
  difficultyName,
  LeetCodeData,
  leetcodeUrl,
  loadLeetCode,
  ProblemRow,
} from "../lib/leetcode";
import summary from "../data/leetcode-summary.json";
import { BossFight, SolvedPanel } from "./BossFight";

const COLOR: Record<Difficulty, string> = { E: "#00e436", M: "#ffa300", H: "#ff004d" };
const UNSOLVED = "#1f1f1f";

/** Deterministic pseudo-random reveal threshold per cell, so the grid assembles scattered. */
const threshold = (i: number) => (((i * 2654435761) >>> 0) % 1000) / 1000;

/** How long the grid takes to assemble once it comes into view. */
const ASSEMBLE_SECONDS = 1.6;

/**
 * Every LeetCode problem as one square, coloured by difficulty when solved.
 * Scrolling assembles the grid; scrolling back up takes it apart again.
 */
export const LeetCodeGrid = () => {
  const wrapper = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const layout = useRef({ cols: 1, step: 8, cell: 6 });
  const progressRef = useRef(0);
  const hoveredIndex = useRef(-1);
  const navigate = useNavigate();

  const [data, setData] = useState<LeetCodeData | null>(null);
  const [hovered, setHovered] = useState<ProblemRow | null>(null);
  const [width, setWidth] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    loadLeetCode().then(setData);
  }, []);

  useEffect(() => {
    const element = wrapper.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const draw = useCallback(() => {
    const context = canvas.current?.getContext("2d");
    if (!context || !data) return;
    const { cols, step, cell } = layout.current;
    const dpr = window.devicePixelRatio || 1;
    const p = progressRef.current;

    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, canvas.current!.width, canvas.current!.height);
    data.problems.forEach((row, i) => {
      if (threshold(i) > p) return;
      context.fillStyle =
        i === hoveredIndex.current
          ? "#ffffff"
          : row[4] ? COLOR[row[3]] : UNSOLVED;
      const x = (i % cols) * step;
      const y = Math.floor(i / cols) * step;
      context.fillRect(x, y, cell, cell);
    });
  }, [data]);

  // Size the canvas to its container.
  useEffect(() => {
    const element = canvas.current;
    if (!element || !data || !width) return;
    const cell = width >= 560 ? 6 : 4;
    const gap = 2;
    const step = cell + gap;
    const cols = Math.max(1, Math.floor((width + gap) / step));
    const rows = Math.ceil(data.problems.length / cols);
    layout.current = { cols, step, cell };
    const dpr = window.devicePixelRatio || 1;
    element.style.width = `${cols * step - gap}px`;
    element.style.height = `${rows * step - gap}px`;
    element.width = Math.round((cols * step - gap) * dpr);
    element.height = Math.round((rows * step - gap) * dpr);
    draw();
  }, [data, width, draw]);

  // The grid assembles itself square by square, once, when it first comes into view: a timed
  // animation, not tied to scrolling.
  useEffect(() => {
    const element = wrapper.current;
    if (!data || !element) return;
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      progressRef.current = Math.min(1, progressRef.current + dt / ASSEMBLE_SECONDS);
      setProgress(Math.round(progressRef.current * 40) / 40);
      draw();
      if (progressRef.current < 1) raf = requestAnimationFrame(tick);
    };
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        seen.disconnect();
        if (prefersReducedMotion()) {
          progressRef.current = 1;
          setProgress(1);
          draw();
        } else if (progressRef.current < 1) raf = requestAnimationFrame(tick);
      },
      { threshold: 0.1 }
    );
    seen.observe(element);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [data, draw]);

  const indexAt = (event: MouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const { cols, step } = layout.current;
    const col = Math.floor((event.clientX - rect.left) / step);
    const row = Math.floor((event.clientY - rect.top) / step);
    const index = row * cols + col;
    return data && col < cols && index < data.problems.length ? index : -1;
  };

  const onMove = (event: MouseEvent<HTMLCanvasElement>) => {
    const index = indexAt(event);
    if (index === hoveredIndex.current) return;
    hoveredIndex.current = index;
    setHovered(index >= 0 && data ? data.problems[index] : null);
    draw();
  };

  const onLeave = () => {
    hoveredIndex.current = -1;
    setHovered(null);
    draw();
  };

  const onClick = (event: MouseEvent<HTMLCanvasElement>) => {
    const index = indexAt(event);
    if (index < 0 || !data) return;
    const row = data.problems[index];
    if (row[4]) navigate(`/leetcode/${row[0]}`);
    else window.open(leetcodeUrl(row[2]), "_blank", "noopener");
  };

  const count = summary.solved;

  return (
    <div>
      <div className="step flex flex-wrap items-start justify-between gap-6 pl-[48px] sm:pl-[72px]">
        <div>
          <p className="label text-dim">player stats</p>
          <p className="mt-3 font-pixel text-3xl tabular-nums text-pico-yellow sm:text-4xl">
            {count.toLocaleString()}
          </p>
          <p className="mt-2 text-dim">
            solved · rank <span className="text-fg">#{summary.ranking.toLocaleString()}</span>
          </p>
        </div>
        <SolvedPanel />
      </div>

      <BossFight />

      <div ref={wrapper} className="mt-4 min-h-[120px] pr-[48px] sm:pr-[72px]">
        <canvas
          ref={canvas}
          role="img"
          aria-label={`Grid of ${data?.problems.length ?? ""} LeetCode problems, coloured by difficulty when solved.`}
          className="cursor-pointer"
          onMouseMove={onMove}
          onMouseLeave={onLeave}
          onClick={onClick}
        />
      </div>

      <p className="mt-4 min-h-[3.4em] sm:min-h-[1.7em]" aria-live="polite">
        {hovered ? (
          <>
            <span style={{ color: hovered[4] ? COLOR[hovered[3]] : undefined }}>#{hovered[0]}</span>{" "}
            {hovered[1]} <span className="text-dim">· {difficultyName[hovered[3]].toLowerCase()} · {hovered[4] ? "solved" : "not yet"}</span>
          </>
        ) : (
          <span className="text-faint">one square per problem · colour = solved · click one</span>
        )}
      </p>

      <p className="step mt-4">
        <Link to="/patterns" className="link">
          algorithm notes →
        </Link>
      </p>
    </div>
  );
};
