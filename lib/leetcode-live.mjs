/**
 * Shared zero-dependency live LeetCode fetcher with 15-second in-memory caching
 * and in-flight request deduplication. Used by server.mjs (production) and
 * vite.config.ts (local dev / preview).
 */

const DEFAULT_HANDLE = "arihantb";
const CACHE_TTL_MS = 15_000;
const UA = "Mozilla/5.0 (portfolio live leetcode sync)";

const LIVE_QUERY = `query ($u: String!) {
  matchedUser(username: $u) {
    profile { ranking }
    submitStatsGlobal { acSubmissionNum { difficulty count } }
  }
  allQuestionsCount { difficulty count }
  recentAcSubmissionList(username: $u, limit: 20) {
    titleSlug
    timestamp
  }
}`;

const cache = new Map();
const inflight = new Map();

const toCounts = (rows = []) =>
  Object.fromEntries(rows.map((r) => [String(r.difficulty).toLowerCase(), Number(r.count) || 0]));

/**
 * Fetches live totals, ranking, per-difficulty counts, and the last 20 accepted
 * problem slugs from LeetCode's public GraphQL API.
 */
export async function fetchLiveLeetCode(handle = DEFAULT_HANDLE, { bypassCache = false } = {}) {
  const now = Date.now();
  const cached = cache.get(handle);
  if (!bypassCache && cached && now - cached.at < CACHE_TTL_MS) {
    return { ...cached.data, cached: true };
  }

  if (inflight.has(handle)) {
    return inflight.get(handle);
  }

  const job = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12_000);
    try {
      const response = await fetch("https://leetcode.com/graphql", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Referer: "https://leetcode.com/problemset/",
          "User-Agent": UA,
        },
        body: JSON.stringify({ query: LIVE_QUERY, variables: { u: handle } }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`LeetCode HTTP ${response.status}`);
      const body = await response.json();
      if (body.errors?.length) throw new Error(body.errors[0].message);

      const user = body.data?.matchedUser;
      if (!user) throw new Error(`User ${handle} not found`);

      const solvedBy = toCounts(user.submitStatsGlobal?.acSubmissionNum);
      const totalBy = toCounts(body.data?.allQuestionsCount);
      const recentSlugs = [
        ...new Set(
          (body.data?.recentAcSubmissionList ?? [])
            .map((item) => item?.titleSlug)
            .filter(Boolean)
        ),
      ];

      const payload = {
        handle,
        solved: solvedBy.all ?? 0,
        ranking: Number(user.profile?.ranking) || 0,
        easy: { solved: solvedBy.easy ?? 0, total: totalBy.easy ?? 0 },
        medium: { solved: solvedBy.medium ?? 0, total: totalBy.medium ?? 0 },
        hard: { solved: solvedBy.hard ?? 0, total: totalBy.hard ?? 0 },
        recentSlugs,
        fetchedAt: new Date().toISOString(),
      };

      cache.set(handle, { at: Date.now(), data: payload });
      return { ...payload, cached: false };
    } catch (err) {
      if (cached) return { ...cached.data, cached: true, stale: true };
      throw err;
    } finally {
      clearTimeout(timer);
      inflight.delete(handle);
    }
  })();

  inflight.set(handle, job);
  return job;
}
