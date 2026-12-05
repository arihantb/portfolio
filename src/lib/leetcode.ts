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

export const difficultyName: Record<Difficulty, string> = {
  E: "Easy",
  M: "Medium",
  H: "Hard",
};

let cache: Promise<LeetCodeData> | null = null;

/** The catalogue is ~350 KB, so it is fetched on demand and shared between pages. */
export const loadLeetCode = () => {
  cache ??= import("../data/leetcode.json").then(
    (module) => module.default as unknown as LeetCodeData
  );
  return cache;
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
