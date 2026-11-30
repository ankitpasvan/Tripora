#!/usr/bin/env node
/**
 * Tripora frontend <-> backend API contract check (Worker 12 — QA).
 * Zero-dependency Node script. Run from the repo root or frontend/:
 *   node frontend/src/test/contract-check.mjs
 *   (from frontend/) node src/test/contract-check.mjs
 *
 * What it does:
 *  1. Scans frontend/src for API paths used by the UI (string literals
 *     matching "/api/..." and lib/api endpoint constants).
 *  2. Scans backend/src/main for @RequestMapping / @GetMapping / @PostMapping /
 *     @PutMapping / @PatchMapping / @DeleteMapping values (class + method level).
 *  3. Reports FOUND / MISSING for every frontend-used endpoint.
 * Exit code 0 = every frontend endpoint exists in the backend.
 * Exit code 1 = at least one missing endpoint (or source trees not found).
 *
 * Matching is path-shape based: path params are normalised, so a frontend call
 * to `/api/bookings/123/cancel` matches a backend mapping `/api/bookings/{id}/cancel`.
 * Query strings are stripped. A frontend path is checked against the backend
 * mapping with the same HTTP method when the call site names one (axios/fetch
 * method or api.get/post/put/patch/delete); otherwise any method matches.
 */
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..", "..", "..");
const frontendSrc = join(repoRoot, "frontend", "src");
const backendMain = join(repoRoot, "backend", "src", "main");

const failures = [];
const notes = [];

function walk(dir, exts, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, exts, out);
    else if (exts.some((e) => p.endsWith(e))) out.push(p);
  }
  return out;
}

function normalise(path) {
  return path
    .replace(/\?.*$/, "") // strip query string
    .replace(/\/+$/, "") // strip trailing slash
    .replace(/\/\d+/g, "/{id}") // numeric segments -> {id}
    .replace(/\/[0-9a-f-]{8,}/gi, "/{id}") // uuid-ish segments -> {id}
    .replace(/\$\{[^}]+\}/g, "{id}") // ${var} interpolations -> {id}
    .replace(/\{[^}]+\}/g, "{id}") // {pathVar} -> {id}
    .replace(/:[a-zA-Z_][a-zA-Z0-9_]*/g, "{id}"); // :param -> {id}
}

/** Collect backend mappings: { method, path } */
function backendMappings() {
  const files = walk(backendMain, [".java"]);
  if (files.length === 0) {
    failures.push("No backend Java files found under backend/src/main — backend code has not landed yet.");
    return [];
  }
  const mappings = [];
  // Matches @RequestMapping("/api/x"), @GetMapping("/y"), @PostMapping(value="/y"),
  // and valueless forms like @GetMapping / @PostMapping (path = class base path).
  const methodRe =
    /@(GetMapping|PostMapping|PutMapping|PatchMapping|DeleteMapping|RequestMapping)\s*(?:\(\s*(?:value\s*=\s*)?"([^"]+)")?/g;
  // NOTE: no /g flag here — a shared global regex keeps lastIndex across files.
  const classRe = /@RequestMapping\s*\(\s*(?:value\s*=\s*)?"([^"]+)"/;
  for (const file of files) {
    const src = readFileSync(file, "utf8");
    // Class-level base path (first @RequestMapping on the class)
    let base = "";
    const classMatch = classRe.exec(src);
    if (classMatch) base = classMatch[1];
    let m;
    const re2 = new RegExp(methodRe.source, "g");
    while ((m = re2.exec(src)) !== null) {
      const ann = m[1];
      // Skip the class-level @RequestMapping itself (already used as base).
      if (ann === "RequestMapping" && m.index === classMatch?.index) continue;
      const method = ann === "RequestMapping" ? "ANY" : ann.replace("Mapping", "").toUpperCase();
      let path = m[2] ?? "";
      if (path && !path.startsWith("/")) path = "/" + path;
      const full = normalise((base.endsWith("/") ? base.slice(0, -1) : base) + path);
      mappings.push({ method, path: full, file });
    }
  }
  return mappings;
}

/** Collect frontend API usages: { method, path, file } */
function frontendUsages() {
  const files = walk(frontendSrc, [".ts", ".tsx", ".js", ".jsx"]);
  if (files.length === 0) {
    failures.push("No frontend source files found under frontend/src — frontend code has not landed yet.");
    return [];
  }
  const usages = [];
  // api.get("/api/..."), api.post("/api/...", ...), fetch("/api/..."), axios.get("..."),
  // and bare "/api/..." string literals (endpoint constants).
  const callRe = /\b(?:api|axios|fetch)\s*\.\s*(get|post|put|patch|delete)\s*\(\s*["'`](\/api\/[^"'`\s]+)["'`]/g;
  const bareRe = /["'`](\/api\/[A-Za-z0-9\-_/{}$:.?=&()]+)["'`]/g;
  for (const file of files) {
    if (file.endsWith("contract-check.mjs")) continue;
    const src = readFileSync(file, "utf8");
    let m;
    const seen = new Set();
    // Blank out the spans already matched as api.get/post(...) calls so the
    // bare-literal pass below does not count the same string a second time.
    let scrubbed = src;
    const spans = [];
    while ((m = callRe.exec(src)) !== null) {
      const key = m[1].toUpperCase() + " " + normalise(m[2]);
      if (!seen.has(key)) {
        seen.add(key);
        usages.push({ method: m[1].toUpperCase(), path: normalise(m[2]), file });
      }
      spans.push([m.index, m.index + m[0].length]);
    }
    for (const [start, end] of spans.reverse()) {
      scrubbed = scrubbed.slice(0, start) + " ".repeat(end - start) + scrubbed.slice(end);
    }
    while ((m = bareRe.exec(scrubbed)) !== null) {
      const key = "ANY " + normalise(m[1]);
      if (!seen.has(key)) {
        seen.add(key);
        usages.push({ method: "ANY", path: normalise(m[1]), file });
      }
    }
  }
  return usages;
}

const backend = backendMappings();
const frontend = frontendUsages();

if (frontend.length === 0 && failures.length === 0) {
  notes.push("No /api/... usages found in frontend/src — either the API client is not written yet or calls use a different pattern.");
}

let found = 0;
let missing = 0;
const seenMissing = new Set();
for (const use of frontend) {
  const hit = backend.find(
    (b) => b.path === use.path && (use.method === "ANY" || b.method === "ANY" || b.method === use.method),
  );
  if (hit) {
    found++;
  } else {
    missing++;
    const key = `${use.method} ${use.path}`;
    if (!seenMissing.has(key)) {
      seenMissing.add(key);
      failures.push(
        `MISSING endpoint: ${key} (used in ${use.file.replace(repoRoot + "/", "")}) — no matching backend mapping.`,
      );
    }
  }
}

console.log("Tripora API contract check");
console.log(`  backend mappings found : ${backend.length}`);
console.log(`  frontend API usages    : ${frontend.length}`);
console.log(`  matched                : ${found}`);
console.log(`  missing                : ${missing}`);
for (const n of notes) console.log(`  NOTE: ${n}`);
if (failures.length > 0) {
  console.log("\nFAILURES:");
  for (const f of failures) console.log("  - " + f);
  process.exit(1);
}
console.log("\nOK: every frontend-used API endpoint exists in the backend.");
