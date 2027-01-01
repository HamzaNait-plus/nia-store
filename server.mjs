// Serveur local complet (Boutique + Back-Office /admin.html + API /api/orders) avec persistance dans data/orders.json.
// En production sur Vercel, Vercel sert directement les fichiers statiques et exécute api/orders.mjs sur Fluid Compute.
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as ordersApi from "./api/orders.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "data", "orders.json");
const PORT = Number(process.env.PORT || 8123);
const HOST = process.env.HOST || "0.0.0.0";

globalThis.__NIA_LOCAL_STORE__ = {
  async read() {
    try {
      const raw = await fs.readFile(DATA_FILE, "utf8");
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },
  async write(orders) {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(orders, null, 2), "utf8");
  }
};

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 1_000_000) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

export function createServer() {
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

      if (url.pathname === "/api/orders") {
        const handler = ordersApi[req.method];
        if (!handler) {
          res.writeHead(405, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Method not allowed" }));
          return;
        }
        const bodyBuf = req.method === "GET" || req.method === "HEAD" ? undefined : await readRawBody(req);
        const webReq = new Request(url.toString(), {
          method: req.method,
          headers: req.headers,
          body: bodyBuf && bodyBuf.length ? bodyBuf : undefined
        });
        const webRes = await handler(webReq);
        const headersObj = {};
        webRes.headers.forEach((v, k) => {
          headersObj[k] = v;
        });
        res.writeHead(webRes.status, headersObj);
        const ab = await webRes.arrayBuffer();
        res.end(Buffer.from(ab));
        return;
      }

      // Fichiers statiques sécurisés (bloque l'accès à data/, ops/, .env*)
      let relPath = decodeURIComponent(url.pathname);
      if (relPath === "/") relPath = "/index.html";
      if (relPath === "/admin") relPath = "/admin.html";
      if (relPath === "/ugg") relPath = "/ugg.html";

      const safeRel = path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, "");
      if (
        safeRel.startsWith("/data") ||
        safeRel.startsWith("/ops") ||
        safeRel.startsWith("/api") ||
        path.basename(safeRel).startsWith(".")
      ) {
        res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Forbidden");
        return;
      }

      const filePath = path.join(__dirname, safeRel);
      const stat = await fs.stat(filePath).catch(() => null);
      if (!stat || !stat.isFile()) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not Found");
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
      res.end(await fs.readFile(filePath));
    } catch (err) {
      console.error("Server error:", err);
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Internal server error" }));
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  createServer().listen(PORT, HOST, () => {
    console.log(`NIA Store + Ops running on http://${HOST}:${PORT}`);
  });
}
