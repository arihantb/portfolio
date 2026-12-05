#!/usr/bin/env node
/**
 * Pulls LeetCode stats into src/data/leetcode.json (full catalogue, loaded
 * on demand) and src/data/leetcode-summary.json (totals, loaded eagerly), and
 * the list of notes in the notes repo into src/data/notes-index.json (a fallback;
 * the site reads the live list from GitHub).
 *
 * Runs on a schedule in GitHub Actions (.github/workflows/sync.yml). Without a
 * session cookie, newly solved problems are picked up from the public "recent
 * accepted submissions" list (the last 20), so frequent runs keep the grid current.
 * Files are only rewritten when their data changes, so quiet runs commit nothing.
 *
 *   npm run sync
 *
 * LeetCode totals and the problem catalogue are public. Which individual
 * problems you've solved is only visible when logged in, so for that part set
 * LEETCODE_SESSION (and optionally LEETCODE_CSRF) in .env.local, which is git-ignored.
 * Without it, the previously synced solved flags are kept.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = join(root, "src", "data");
const UA = "Mozilla/5.0 (portfolio stats sync)";

const HANDLE = "arihantb";

// --- helpers ---------------------------------------------------------------

const loadEnvFile = (file) => {
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && !(match[1] in process.env)) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  }
};

const readJson = (file, fallback) => {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
};

/** Writes JSON only if something other than the timestamp fields changed. */
const writeIfChanged = (file, value, timestampKeys = [], spacing = 0) => {
  const strip = (object) =>
    JSON.stringify({ ...object, ...Object.fromEntries(timestampKeys.map((k) => [k, null])) });
  const previous = readJson(file, null);
  if (previous && strip(previous) === strip(value)) return false;
  writeFileSync(file, JSON.stringify(value, null, spacing) + "\n");
  return true;
};

const log = (source, message) => console.log(`[${source}] ${message}`);

// --- LeetCode --------------------------------------------------------------

const leetcodeQuery = async (query, variables = {}) => {
  const session = process.env.LEETCODE_SESSION;
  const csrf = process.env.LEETCODE_CSRF;
  const headers = {
    "Content-Type": "application/json",
    Referer: "https://leetcode.com/problemset/",
    "User-Agent": UA,
  };
  if (session) {
    headers.Cookie = `LEETCODE_SESSION=${session}${csrf ? `; csrftoken=${csrf}` : ""}`;
    if (csrf) headers["x-csrftoken"] = csrf;
  }

  const response = await fetch("https://leetcode.com/graphql", {
    method: "POST",
    headers,
    body: JSON.stringify({ query, variables }),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const body = await response.json();
  if (body.errors) throw new Error(body.errors[0].message);
  return body.data;
};

const syncLeetCode = async () => {
  const file = join(dataDir, "leetcode.json");
  const previous = readJson(file, { problems: [] });
  const previousSolved = new Set(
    previous.problems.filter((p) => p[4]).map((p) => p[0])
  );

  const { matchedUser, allQuestionsCount } = await leetcodeQuery(
    `query ($u: String!) {
      matchedUser(username: $u) {
        profile { ranking }
        submitStatsGlobal { acSubmissionNum { difficulty count } }
      }
      allQuestionsCount { difficulty count }
    }`,
    { u: HANDLE }
  );
  if (!matchedUser) throw new Error(`user ${HANDLE} not found`);

  const toCounts = (rows) =>
    Object.fromEntries(rows.map((r) => [r.difficulty.toLowerCase(), r.count]));

  const questions = [];
  for (let skip = 0; ; skip = questions.length) {
    const { questionList } = await leetcodeQuery(
      `query ($skip: Int!) {
        questionList(categorySlug: "", limit: 500, skip: $skip, filters: {}) {
          total: totalNum
          data { questionFrontendId title titleSlug difficulty status isPaidOnly }
        }
      }`,
      { skip }
    );
    questions.push(...questionList.data);
    if (questions.length >= questionList.total || !questionList.data.length) break;
  }

  const authenticated = questions.some((q) => q.status !== null);
  if (process.env.LEETCODE_SESSION && !authenticated) {
    log("leetcode", "LEETCODE_SESSION looks expired or invalid; keeping previous solved flags.");
  }

  // Public: the last 20 accepted problems. Enough to keep up between scheduled runs.
  const recent = new Set();
  if (!authenticated) {
    const { recentAcSubmissionList } = await leetcodeQuery(
      `query ($u: String!) { recentAcSubmissionList(username: $u, limit: 20) { titleSlug } }`,
      { u: HANDLE }
    );
    for (const submission of recentAcSubmissionList ?? []) recent.add(submission.titleSlug);
  }

  const problems = questions
    .map((q) => {
      const id = Number(q.questionFrontendId);
      const solved = authenticated
        ? q.status === "ac"
        : previousSolved.has(id) || recent.has(q.titleSlug);
      return [id, q.title, q.titleSlug, q.difficulty[0], solved ? 1 : 0, q.isPaidOnly ? 1 : 0];
    })
    .filter((p) => Number.isFinite(p[0]))
    .sort((a, b) => a[0] - b[0]);

  const now = new Date().toISOString();
  writeIfChanged(file, {
    handle: HANDLE,
    syncedAt: now,
    solvedListSyncedAt: authenticated ? now : previous.solvedListSyncedAt ?? null,
    ranking: matchedUser.profile.ranking,
    solved: toCounts(matchedUser.submitStatsGlobal.acSubmissionNum),
    total: toCounts(allQuestionsCount),
    // [id, title, slug, difficulty (E/M/H), solved, paidOnly]
    problems,
  }, ["syncedAt", "solvedListSyncedAt"]);

  const solvedBy = toCounts(matchedUser.submitStatsGlobal.acSubmissionNum);
  const totalBy = toCounts(allQuestionsCount);
  const summary = {
    solved: solvedBy.all,
    ranking: matchedUser.profile.ranking,
    // Per difficulty, for the boss fight's health bars.
    easy: { solved: solvedBy.easy, total: totalBy.easy },
    medium: { solved: solvedBy.medium, total: totalBy.medium },
    hard: { solved: solvedBy.hard, total: totalBy.hard },
  };

  log(
    "leetcode",
    `${matchedUser.submitStatsGlobal.acSubmissionNum[0].count} solved; ` +
      `${problems.length} problems in catalogue; ` +
      `${problems.filter((p) => p[4]).length} marked solved` +
      (authenticated ? " (from your session)" : ` (previous + ${recent.size} recent)`)
  );
  return summary;
};

// --- main ------------------------------------------------------------------

loadEnvFile(join(root, ".env.local"));
loadEnvFile(join(root, ".env"));

try {
  const summary = await syncLeetCode();
  writeIfChanged(
    join(dataDir, "leetcode-summary.json"),
    { ...summary, syncedAt: new Date().toISOString() },
    ["syncedAt"],
    2
  );
} catch (error) {
  log("leetcode", `failed: ${error.message} (keeping previous data)`);
  process.exitCode = 1;
}

// Note file names in the notes repo; the site's fallback when GitHub's API is unreachable.
try {
  const response = await fetch(
    "https://api.github.com/repos/arihantb/notes/contents/Study/Leetcode/Leetcode%20Solutions?ref=main",
    { headers: { "User-Agent": UA, ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) } }
  );
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const files = (await response.json())
    .map((entry) => entry.name)
    .filter((name) => /^\d+\. .+\.md$/.test(name))
    .sort((a, b) => parseInt(a) - parseInt(b));
  writeIfChanged(join(dataDir, "notes-index.json"), files, [], 2);
  log("notes", `${files.length} notes`);
} catch (error) {
  log("notes", `failed: ${error.message} (keeping previous index)`);
  process.exitCode = 1;
}
