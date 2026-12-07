import { useEffect, useMemo, useState } from "react";
import staticSummary from "../data/leetcode-summary.json";
import fallbackIndex from "../data/notes-index.json";

/** Shape of src/data/leetcode.json, written by `npm run sync`. */

export type Difficulty = "E" | "M" | "H";

/** [id, title, slug, difficulty, solved, paidOnly] */
export type ProblemRow = [number, string, string, Difficulty, 0 | 1, 0 | 1];

export interface LeetCodeData {
  handle: string;
  syncedAt: string;
  solvedListSyncedAt: string | null;
  ranking: number;
  solved: Record<"all" | "easy" | "medium" | "hard", number>;
  total: Record<"all" | "easy" | "medium" | "hard", number>;
  problems: ProblemRow[];
}

export interface LeetCodeSummary {
  solved: number;
  ranking: number;
  easy: { solved: number; total: number };
  medium: { solved: number; total: number };
  hard: { solved: number; total: number };
  syncedAt: string;
  live: boolean;
}

export interface LiveLeetCodePatch {
  solved: number;
  ranking: number;
  easy: { solved: number; total: number };
  medium: { solved: number; total: number };
  hard: { solved: number; total: number };
  recentSlugs: string[];
  fetchedAt: string;
}

export const difficultyName: Record<Difficulty, string> = {
  E: "Easy",
  M: "Medium",
  H: "Hard",
};

const HANDLE = "arihantb";

let rawCache: Promise<LeetCodeData> | null = null;
let livePatch: LiveLeetCodePatch | null = null;
let liveStarted = false;
let liveInflight: Promise<LiveLeetCodePatch | null> | null = null;

let summaryState: LeetCodeSummary = {
  ...staticSummary,
  live: false,
};

const summaryListeners = new Set<(s: LeetCodeSummary) => void>();
const patchListeners = new Set<(p: LiveLeetCodePatch | null) => void>();

const notifySummary = () => summaryListeners.forEach((fn) => fn(summaryState));
const notifyPatch = () => patchListeners.forEach((fn) => fn(livePatch));

const applyPatchToSummary = (patch: LiveLeetCodePatch) => {
  summaryState = {
    solved: patch.solved || summaryState.solved,
    ranking: patch.ranking || summaryState.ranking,
    easy: {
      solved: patch.easy.solved || summaryState.easy.solved,
      total: patch.easy.total || summaryState.easy.total,
    },
    medium: {
      solved: patch.medium.solved || summaryState.medium.solved,
      total: patch.medium.total || summaryState.medium.total,
    },
    hard: {
      solved: patch.hard.solved || summaryState.hard.solved,
      total: patch.hard.total || summaryState.hard.total,
    },
    syncedAt: patch.fetchedAt,
    live: true,
  };
  livePatch = patch;
  notifySummary();
  notifyPatch();
};

const fetchJsonWithTimeout = async (url: string, timeoutMs: number) => {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal, cache: "no-cache" });
    const ct = response.headers.get("content-type") ?? "";
    if (!response.ok || !ct.includes("application/json")) return null;
    return await response.json();
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
};

/** Tier 1: first-party /api/leetcode-live (Node server.mjs, Vite dev, or VITE_LEETCODE_API_URL). */
const fetchFirstParty = async (force: boolean): Promise<LiveLeetCodePatch | null> => {
  const base = (import.meta.env.VITE_LEETCODE_API_URL as string | undefined) || "/api/leetcode-live";
  const url = force ? `${base}${base.includes("?") ? "&" : "?"}refresh=1` : base;
  const body = await fetchJsonWithTimeout(url, 10_000);
  if (!body || typeof body.solved !== "number" || !Array.isArray(body.recentSlugs)) return null;
  return {
    solved: body.solved,
    ranking: Number(body.ranking) || summaryState.ranking,
    easy: body.easy ?? summaryState.easy,
    medium: body.medium ?? summaryState.medium,
    hard: body.hard ?? summaryState.hard,
    recentSlugs: body.recentSlugs.filter((s: unknown): s is string => typeof s === "string"),
    fetchedAt: typeof body.fetchedAt === "string" ? body.fetchedAt : new Date().toISOString(),
  };
};

/** Tier 2: best-effort public CORS fallback when hosted on a pure static site (e.g. Render Static). */
const fetchPublicFallback = async (): Promise<LiveLeetCodePatch | null> => {
  const base = `https://alfa-leetcode-api.onrender.com/${HANDLE}`;
  const [solvedRes, acRes, profileRes] = await Promise.all([
    fetchJsonWithTimeout(`${base}/solved`, 4000),
    fetchJsonWithTimeout(`${base}/acSubmission?limit=20`, 4000),
    fetchJsonWithTimeout(base, 4000),
  ]);
  if (!solvedRes || typeof solvedRes.solvedProblem !== "number") return null;
  const slugs: string[] = Array.isArray(acRes?.submission)
    ? acRes.submission
        .map((s: { titleSlug?: unknown }) => s?.titleSlug)
        .filter((s: unknown): s is string => typeof s === "string")
    : [];
  return {
    solved: solvedRes.solvedProblem,
    ranking: Number(profileRes?.ranking) || summaryState.ranking,
    easy: { solved: Number(solvedRes.easySolved) || summaryState.easy.solved, total: summaryState.easy.total },
    medium: { solved: Number(solvedRes.mediumSolved) || summaryState.medium.solved, total: summaryState.medium.total },
    hard: { solved: Number(solvedRes.hardSolved) || summaryState.hard.solved, total: summaryState.hard.total },
    recentSlugs: [...new Set(slugs)],
    fetchedAt: new Date().toISOString(),
  };
};

/** Triggers a live refresh (deduplicated). Runs automatically once per page load. */
export const refreshLiveLeetCode = (force = false): Promise<LeetCodeSummary | null> => {
  if (!force && liveInflight) return liveInflight.then((p) => (p ? summaryState : null));
  liveStarted = true;
  const job = (async () => {
    const patch = (await fetchFirstParty(force)) ?? (await fetchPublicFallback());
    if (patch) applyPatchToSummary(patch);
    return patch;
  })().finally(() => {
    if (liveInflight === job) liveInflight = null;
  });
  liveInflight = job;
  return job.then((p) => (p ? summaryState : null));
};

const ensureLiveSync = () => {
  if (!liveStarted && typeof window !== "undefined") void refreshLiveLeetCode(false);
};

export const getLeetCodeSummary = () => summaryState;

/** React hook returning instant static summary that seamlessly upgrades to live stats on load. */
export const useLeetCodeSummary = (): LeetCodeSummary => {
  const [summary, setSummary] = useState<LeetCodeSummary>(summaryState);
  useEffect(() => {
    summaryListeners.add(setSummary);
    setSummary(summaryState);
    ensureLiveSync();
    return () => {
      summaryListeners.delete(setSummary);
    };
  }, []);
  return summary;
};

const mergeData = (base: LeetCodeData, patch: LiveLeetCodePatch | null): LeetCodeData => {
  if (!patch) return base;
  const recent = new Set(patch.recentSlugs);
  let changed = false;
  const problems: ProblemRow[] = base.problems.map((row) => {
    if (!row[4] && recent.has(row[2])) {
      changed = true;
      return [row[0], row[1], row[2], row[3], 1, row[5]];
    }
    return row;
  });
  return {
    ...base,
    syncedAt: patch.fetchedAt,
    ranking: patch.ranking || base.ranking,
    solved: {
      all: patch.solved || base.solved.all,
      easy: patch.easy.solved || base.solved.easy,
      medium: patch.medium.solved || base.solved.medium,
      hard: patch.hard.solved || base.solved.hard,
    },
    total: {
      all: (patch.easy.total + patch.medium.total + patch.hard.total) || base.total.all,
      easy: patch.easy.total || base.total.easy,
      medium: patch.medium.total || base.total.medium,
      hard: patch.hard.total || base.total.hard,
    },
    problems: changed ? problems : base.problems,
  };
};

/** The catalogue is ~350 KB, so it is fetched on demand and merged with any live solves. */
export const loadLeetCode = async (): Promise<LeetCodeData> => {
  rawCache ??= import("../data/leetcode.json").then(
    (module) => module.default as unknown as LeetCodeData
  );
  ensureLiveSync();
  const base = await rawCache;
  return mergeData(base, livePatch);
};

/** React hook loading the full catalogue and automatically patching newly solved dots live. */
export const useLeetCodeData = (): LeetCodeData | null => {
  const [raw, setRaw] = useState<LeetCodeData | null>(null);
  const [patch, setPatch] = useState<LiveLeetCodePatch | null>(livePatch);

  useEffect(() => {
    let active = true;
    rawCache ??= import("../data/leetcode.json").then(
      (module) => module.default as unknown as LeetCodeData
    );
    rawCache.then((d) => active && setRaw(d));
    patchListeners.add(setPatch);
    setPatch(livePatch);
    ensureLiveSync();
    return () => {
      active = false;
      patchListeners.delete(setPatch);
    };
  }, []);

  return useMemo(() => (raw ? mergeData(raw, patch) : null), [raw, patch]);
};

/* ------------------------------------------------------------------ notes */
/*
 * Write-ups live in the notes repo (an Obsidian vault) and are read straight from
 * GitHub in the browser, so a note pushed there shows up on the next page load.
 * src/data/notes-index.json (written by `npm run sync`) is the fallback index when
 * the GitHub API is unavailable or rate-limited.
 */

const NOTES_REPO = "arihantb/notes";
const NOTES_BRANCH = "main";
const NOTES_DIR = "Study/Leetcode/Leetcode Solutions";
const ASSETS_DIR = "Assets/Study/Leetcode";
const raw = (path: string) =>
  `https://raw.githubusercontent.com/${NOTES_REPO}/${NOTES_BRANCH}/${path.split("/").map(encodeURIComponent).join("/")}`;

export const notesRepoUrl = `https://github.com/${NOTES_REPO}/tree/${NOTES_BRANCH}/${NOTES_DIR}`;

/** problem id → note file name, e.g. 1 → "1. Two Sum.md" */
export type NotesIndex = Map<number, string>;

const toIndex = (files: string[]): NotesIndex =>
  new Map(
    files.flatMap((file) => {
      const match = file.match(/^(\d+)\. .+\.md$/);
      return match ? [[Number(match[1]), file] as [number, string]] : [];
    })
  );

let indexCache: Promise<NotesIndex> | null = null;

export const loadNotesIndex = () => {
  indexCache ??= (async () => {
    const key = "notes-index";
    try {
      const cached = JSON.parse(sessionStorage.getItem(key) ?? "null");
      if (cached && Date.now() - cached.at < 10 * 60 * 1000) return toIndex(cached.files);
    } catch {
      // Storage unavailable: just fetch.
    }
    try {
      const response = await fetch(
        `https://api.github.com/repos/${NOTES_REPO}/contents/${encodeURIComponent(NOTES_DIR).replace(/%2F/g, "/")}?ref=${NOTES_BRANCH}`
      );
      if (!response.ok) throw new Error(String(response.status));
      const files = ((await response.json()) as { name: string }[]).map((entry) => entry.name);
      try {
        sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), files }));
      } catch {
        // Ignore: caching is only an optimisation.
      }
      return toIndex(files);
    } catch {
      return toIndex(fallbackIndex as string[]);
    }
  })();
  return indexCache;
};

export interface Note {
  difficulty?: string;
  tags: string[];
  body: string;
}

/** Wikilinks to notes outside this folder that have an equivalent page here. */
const wikiTargets: Record<string, string> = {
  "Knuth–Morris–Pratt": "/patterns/string#kmp",
};

/** Turns an Obsidian note into plain Markdown the site can render. */
export const prepareNote = (source: string): Note => {
  const front = source.match(/^---\n([\s\S]*?)\n---\n?/);
  const meta = front?.[1] ?? "";
  const difficulty = meta.match(/^difficulty:\s*(\w+)/m)?.[1];
  const tags = [...meta.matchAll(/^\s*-\s+(.+)$/gm)].map((m) => m[1].trim().replace(/_/g, " "));

  const body = source
    .slice(front ? front[0].length : 0)
    // The page header already links to the problem statement.
    .replace(/^##\s*\[Problem Statement\]\([^)]*\)\s*\n/m, "")
    // ![[image.png]] → image from the vault's assets folder.
    .replace(/!\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g, (_, name: string) => `![${name}](${raw(`${ASSETS_DIR}/${name.trim()}`)})`)
    // [[123. Title]] → link to that problem's page; other wikilinks → page here or plain text.
    .replace(/\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g, (_, target: string, alias?: string) => {
      const text = (alias ?? target).trim();
      const problem = target.match(/^(\d+)\.\s/);
      if (problem) return `[${text}](/leetcode/${problem[1]})`;
      const page = wikiTargets[target.trim()];
      return page ? `[${text}](${page})` : `*${text}*`;
    });

  return { difficulty, tags, body };
};

export const loadNote = async (file: string): Promise<Note> => {
  const response = await fetch(raw(`${NOTES_DIR}/${file}`));
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return prepareNote(await response.text());
};

export const leetcodeUrl = (slug: string) => `https://leetcode.com/problems/${slug}/`;
