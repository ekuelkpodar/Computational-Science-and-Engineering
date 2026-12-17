#!/usr/bin/env node
/**
 * Builds the static GitHub Pages site into out/.
 *
 * GitHub Pages serves files only, so the read-only API (app/api) is set aside for the
 * duration of the build and restored afterwards; the pre-built exports in
 * public/data/exports stand in for it. Usage:
 *   NEXT_PUBLIC_BASE_PATH=/Computational-Science-and-Engineering node scripts/build-pages.mjs
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const api = path.join(root, "app/api");
const parked = path.join(root, ".pages-build/api");

const run = (cmd, env = {}) => execSync(cmd, { cwd: root, stdio: "inherit", env: { ...process.env, ...env } });

run("npm run content:build");
run("npm run content:export");

fs.mkdirSync(path.dirname(parked), { recursive: true });
if (fs.existsSync(parked)) throw new Error(`${parked} exists from an interrupted build; move it back to app/api first.`);
fs.renameSync(api, parked);
try {
  run("npx next build", { NEXT_OUTPUT: "export", NEXT_PUBLIC_STATIC_SITE: "1" });
} finally {
  fs.renameSync(parked, api);
  fs.rmSync(path.dirname(parked), { recursive: true, force: true });
}
// GitHub Pages caps a site at 1 GB. Next writes each page's data twice: split into the
// per-segment files the client router fetches (__next.*.txt), and whole (index.txt), which the
// router only needs as a fallback. Drop the whole-page copies (about 230 MB).
let dropped = 0;
const prune = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) prune(p);
    else if (e.name === "index.txt") { dropped += fs.statSync(p).size; fs.unlinkSync(p); }
  }
};
prune(path.join(root, "out"));
console.log(`Removed ${(dropped / 1e6).toFixed(0)} MB of duplicate page data files.`);
// Stop GitHub Pages' Jekyll step from hiding the _next/ folder.
fs.writeFileSync(path.join(root, "out/.nojekyll"), "");
console.log("Static site written to out/.");
