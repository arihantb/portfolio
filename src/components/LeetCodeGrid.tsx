import { MouseEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { prefersReducedMotion } from "../lib/motion";
import {
  Difficulty,
  difficultyName,
  loadNotesIndex,
  NotesIndex,
  ProblemRow,
  useLeetCodeData,
  useLeetCodeSummary,
} from "../lib/leetcode";
import { sfx } from "../lib/sfx";
import { BossFight, SolvedPanel } from "./BossFight";

const COLOR: Record<Difficulty, string> = { E: "#00e436", M: "#ffa300", H: "#ff004d" };
const UNSOLVED = "#1f1f1f";

type GridFilter = "all" | "notes" | "E" | "M" | "H";

/** Deterministic pseudo-random reveal threshold per cell, so the grid assembles scattered. */
const threshold = (i: number) => (((i * 2654435761) >>> 0) % 1000) / 1000;

/** How long the grid takes to assemble once it comes into view. */
const ASSEMBLE_SECONDS = 1.6;

/**
 * Every LeetCode problem as one square, coloured by difficulty when solved.
 * Supports filtering by handwritten notes, difficulty, or grep query.
 */
export const LeetCodeGrid = () => {
  const wrapper = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const layout = useRef({ cols: 1, step: 10, cell: 8 });
  const progressRef = useRef(0);
  const hoveredIndex = useRef(-1);

  const data = useLeetCodeData();
  const summary = useLeetCodeSummary();
  const [notes, setNotes] = useState<NotesIndex | null>(null);
  const [filter, setFilter] = useState<GridFilter>("all");
  const [query, setQuery] = useState("");
  const [hovered, setHovered] = useState<ProblemRow | null>(null);
  const [width, setWidth] = useState(0);
  const [, setProgress] = useState(0);

  useEffect(() => {
    loadNotesIndex().then(setNotes);
  }, []);

  useEffect(() => {
    const element = wrapper.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const problems = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase().replace(/^#/, "");
    return data.problems.filter((row) => {
      if (filter === "notes" && !notes?.has(row[0])) return false;
      if ((filter === "E" || filter === "M" || filter === "H") && row[3] !== filter) return false;
      if (q && !String(row[0]).includes(q) && !row[1].toLowerCase().includes(q)) return false;
      return true;
    });
  }, [data, notes, filter, query]);

  const draw = useCallback(() => {
    const context = canvas.current?.getContext("2d");
    if (!context || !data) return;
    const { cols, step, cell } = layout.current;
    const dpr = window.devicePixelRatio || 1;
    const p = progressRef.current;

    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, canvas.current!.width, canvas.current!.height);
    problems.forEach((row, i) => {
      if (threshold(i) > p) return;
      const isHovered = i === hoveredIndex.current;
      context.fillStyle = isHovered ? "#ffffff" : row[4] ? COLOR[row[3]] : UNSOLVED;
      const x = (i % cols) * step;
      const y = Math.floor(i / cols) * step;
      context.fillRect(x, y, cell, cell);
      // Mark problems that have handwritten Obsidian notes with a crisp bright pip.
      if (!isHovered && notes?.has(row[0])) {
        const pip = cell >= 10 ? 4 : 2;
        const off = Math.floor((cell - pip) / 2);
        context.fillStyle = "#fff1e8";
        context.fillRect(x + off, y + off, pip, pip);
      }
    });
  }, [data, problems, notes]);

  // Size the canvas to its container.
  useEffect(() => {
    const element = canvas.current;
    if (!element || !data || !width) return;
    const cell = width >= 560 ? 10 : 8;
    const gap = 2;
    const step = cell + gap;
    const cols = Math.max(1, Math.floor((width + gap) / step));
    const rows = Math.max(1, Math.ceil(problems.length / cols));
    layout.current = { cols, step, cell };
    const dpr = window.devicePixelRatio || 1;
    element.style.width = `${cols * step - gap}px`;
    element.style.height = `${rows * step - gap}px`;
    element.width = Math.round((cols * step - gap) * dpr);
    element.height = Math.round((rows * step - gap) * dpr);
    hoveredIndex.current = -1;
    setHovered(null);
    if (filter !== "all" || query.trim()) progressRef.current = 1;
    draw();
  }, [data, problems, width, draw, filter, query]);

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
    return col >= 0 && col < cols && index >= 0 && index < problems.length ? index : -1;
  };

  const onMove = (event: MouseEvent<HTMLCanvasElement>) => {
    const index = indexAt(event);
    if (index === hoveredIndex.current) return;
    hoveredIndex.current = index;
    setHovered(index >= 0 ? problems[index] : null);
    draw();
  };

  const onLeave = () => {
    hoveredIndex.current = -1;
    setHovered(null);
    draw();
  };

  const onClick = (event: MouseEvent<HTMLCanvasElement>) => {
    const index = indexAt(event);
    if (index < 0) return;
    const row = problems[index];
    sfx.click();
    window.open(`/leetcode/${row[0]}`, "_blank", "noopener");
  };

  const count = summary.solved;
  const noteCount = notes?.size ?? 0;

  const filters: { id: GridFilter; label: string; color?: string }[] = [
    { id: "all", label: "all" },
    { id: "notes", label: noteCount ? `notes ★ (${noteCount})` : "notes ★", color: "#ffec27" },
    { id: "E", label: "easy", color: COLOR.E },
    { id: "M", label: "med", color: COLOR.M },
    { id: "H", label: "hard", color: COLOR.H },
  ];

  return (
    <div>
      <p className="step label mb-3 pl-[48px] text-dim sm:mb-4 sm:pl-[72px]">
        <span className="mr-2 text-pico-blue">$</span>stat ~/leetcode --bosses
      </p>
      <div className="step flex flex-wrap items-start justify-between gap-4 pl-[48px] sm:gap-6 sm:pl-[72px]">
        <div>
          <p className="label text-dim">player stats</p>
          <p className="mt-2 font-pixel text-2xl tabular-nums text-pico-yellow sm:mt-3 sm:text-4xl">
            {count.toLocaleString()}
          </p>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-dim sm:mt-2">
            <span>
              solved · rank <span className="text-fg">#{summary.ranking.toLocaleString()}</span>
            </span>
            {summary.live && (
              <span className="label inline-flex items-center gap-1 text-pico-green" title="Live from LeetCode">
                <span aria-hidden>●</span>live
              </span>
            )}
          </p>
        </div>
        <SolvedPanel />
      </div>

      <BossFight />

      {/* Filter pills & grep search above the grid (kept clear of the right road lane). */}
      <div className="mt-3 flex flex-wrap items-center gap-2 pr-[48px] sm:mt-4 sm:pr-[72px]">
        <div className="flex flex-wrap items-center gap-1.5">
          {filters.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  sfx.click();
                  setFilter(f.id);
                }}
                aria-pressed={active}
                className={`label border px-2 py-1 ${
                  active
                    ? "border-fg bg-fg text-bg"
                    : "border-ghost bg-bg text-dim hover:border-faint hover:text-fg"
                }`}
                style={!active && f.color ? { color: f.color } : undefined}
              >
                {f.label}
              </button>
            );
          })}
        </div>
        <label className="flex items-center gap-1.5 border border-ghost bg-bg px-2 py-1 text-[11px] text-dim focus-within:border-fg sm:ml-auto sm:text-[12px]">
          <span className="text-pico-blue">$ grep</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="#id or title"
            aria-label="Filter LeetCode problems by id or title"
            className="w-28 bg-transparent font-mono text-fg placeholder:text-faint focus:outline-none sm:w-36"
          />
        </label>
      </div>

      <div ref={wrapper} className="mt-3 min-h-[48px] pr-[48px] sm:mt-4 sm:pr-[72px]">
        {problems.length === 0 && data ? (
          <p className="py-4 text-[0.9rem] text-faint">no matching problems for &ldquo;{query}&rdquo;.</p>
        ) : (
          <canvas
            ref={canvas}
            role="img"
            aria-label={`Grid of ${problems.length} LeetCode problems, coloured by difficulty when solved.`}
            className="cursor-pointer"
            onMouseMove={onMove}
            onMouseLeave={onLeave}
            onClick={onClick}
          />
        )}
      </div>

      <p className="mt-4 min-h-[3.4em] sm:min-h-[1.7em]" aria-live="polite">
        {hovered ? (
          <>
            <span style={{ color: hovered[4] ? COLOR[hovered[3]] : undefined }}>#{hovered[0]}</span>{" "}
            {hovered[1]}{" "}
            <span className="text-dim">
              · {difficultyName[hovered[3]].toLowerCase()} · {hovered[4] ? "solved" : "not yet"}
              {notes?.has(hovered[0]) ? " · has notes ★" : ""}
            </span>
          </>
        ) : (
          <span className="text-faint">
            one square per problem · white pip = handwritten note · tap one to open notes
          </span>
        )}
      </p>

      <p className="step mt-4">
        <Link to="/patterns" className="link">
          <span className="text-pico-blue">$</span> cd ~/patterns →
        </Link>
      </p>
    </div>
  );
};
