#!/usr/bin/env node
/**
 * Zero-dependency production HTTP server for Render Web Service & private VPS hosting.
 * Serves the built SPA from dist/ and proxies GET /api/leetcode-live with a 15s cache.
 *
 *   npm run build && npm start
 */

import { createReadStream, existsSync, statSync } from "node:fs";
import http from "node:http";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fetchLiveLeetCode } from "./lib/leetcode-live.mjs";

const root = dirname(fileURLToPath(import.meta.url));
const distDir = resolve(root, "dist");
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".pdf": "application/pdf",
  ".txt": "text/plain; charset=utf-8",
};

const sendFile = (res, filePath, cacheControl) => {
  const ext = extname(filePath).toLowerCase();
  res.writeHead(200, {
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Cache-Control": cacheControl,
  });
  createReadStream(filePath).pipe(res);
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

  if (url.pathname === "/api/leetcode-live") {
    if (req.method === "OPTIONS") {
      res.writeHead(204, { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS" });
      res.end();
      return;
    }
    try {
      const bypassCache = url.searchParams.get("refresh") === "1";
      const data = await fetchLiveLeetCode(undefined, { bypassCache });
      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": bypassCache ? "no-store" : "public, max-age=15, s-maxage=15, stale-while-revalidate=30",
        "Access-Control-Allow-Origin": "*",
      });
      res.end(JSON.stringify(data));
    } catch (error) {
      res.writeHead(502, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify({ error: error instanceof Error ? error.message : "Live LeetCode fetch failed" }));
    }
    return;
  }

  // Static files from dist/ with path-traversal guard and SPA fallback.
  const rawPath = decodeURIComponent(url.pathname).replace(/^\/+/, "");
  const candidate = resolve(distDir, rawPath);
  if (candidate.startsWith(distDir) && existsSync(candidate) && statSync(candidate).isFile()) {
    const isHashedAsset = rawPath.startsWith("assets/") || rawPath.startsWith("fonts/");
    sendFile(res, candidate, isHashedAsset ? "public, max-age=31536000, immutable" : "public, max-age=300");
    return;
  }

  const indexFile = join(distDir, "index.html");
  if (existsSync(indexFile)) {
    sendFile(res, indexFile, "no-cache");
    return;
  }

  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not found — run `npm run build` first.");
});

server.listen(PORT, HOST, () => {
  console.log(`Portfolio server listening on http://${HOST}:${PORT}`);
});
