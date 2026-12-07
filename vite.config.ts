import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { fetchLiveLeetCode } from "./lib/leetcode-live.mjs";

/** Serves GET /api/leetcode-live during `vite dev` and `vite preview`. */
const leetcodeLivePlugin = (): Plugin => {
  const attach = (middlewares: { use: (path: string, handler: (req: any, res: any) => void) => void }) => {
    middlewares.use("/api/leetcode-live", async (req, res) => {
      try {
        const url = new URL(req.url || "/", "http://localhost");
        const bypassCache = url.searchParams.get("refresh") === "1";
        const data = await fetchLiveLeetCode(undefined, { bypassCache });
        res.statusCode = 200;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader(
          "Cache-Control",
          bypassCache ? "no-store" : "public, max-age=15, s-maxage=15, stale-while-revalidate=30"
        );
        res.end(JSON.stringify(data));
      } catch (error) {
        res.statusCode = 502;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ error: error instanceof Error ? error.message : "Live fetch failed" }));
      }
    });
  };

  return {
    name: "leetcode-live-api",
    configureServer(server) {
      attach(server.middlewares);
    },
    configurePreviewServer(server) {
      attach(server.middlewares);
    },
  };
};

export default defineConfig({
  plugins: [react(), leetcodeLivePlugin()],
});
