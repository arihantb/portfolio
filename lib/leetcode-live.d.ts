export interface LiveLeetCodeResponse {
  handle: string;
  solved: number;
  ranking: number;
  easy: { solved: number; total: number };
  medium: { solved: number; total: number };
  hard: { solved: number; total: number };
  recentSlugs: string[];
  fetchedAt: string;
  cached: boolean;
}

export function fetchLiveLeetCode(
  handle?: string,
  options?: { bypassCache?: boolean }
): Promise<LiveLeetCodeResponse>;
