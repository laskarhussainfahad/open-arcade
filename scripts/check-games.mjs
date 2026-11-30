#!/usr/bin/env node
// Checks every game listed in games/games.json. Run with: node scripts/check-games.mjs
// It runs automatically on every pull request too.
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const errors = [];
const warn = [];
const fail = (slug, msg) => errors.push(`✗ ${slug}: ${msg}`);

let slugs;
try {
  slugs = JSON.parse(readFileSync(join(root, "games/games.json"), "utf8"));
} catch (e) {
  console.error("✗ games/games.json is not valid JSON:", e.message);
  process.exit(1);
}
if (!Array.isArray(slugs)) { console.error("✗ games/games.json must be a list of folder names"); process.exit(1); }

const seen = new Set();
for (const slug of slugs) {
  if (typeof slug !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) { fail(String(slug), "folder names must be lowercase words joined by dashes, like my-game"); continue; }
  if (seen.has(slug)) fail(slug, "listed twice in games/games.json");
  seen.add(slug);
  if (slug.startsWith("_")) fail(slug, "folders starting with _ are not games");

  const dir = join(root, "games", slug);
  if (!existsSync(dir)) { fail(slug, `folder games/${slug} does not exist`); continue; }

  for (const f of ["index.html", "game.json", "thumb.svg"]) {
    if (!existsSync(join(dir, f))) fail(slug, `missing ${f}`);
  }

  let m = {};
  try { m = JSON.parse(readFileSync(join(dir, "game.json"), "utf8")); }
  catch (e) { fail(slug, `game.json is not valid JSON (${e.message})`); continue; }

  if (!m.title || typeof m.title !== "string") fail(slug, 'game.json needs a "title"');
  if (!m.description) fail(slug, 'game.json needs a "description"');
  else if (m.description.length > 110) fail(slug, `"description" is ${m.description.length} characters; keep it under 110`);
  if (!m.author?.name) fail(slug, 'game.json needs "author": { "name": "..." }');
  if (m.color && !/^#[0-9a-fA-F]{6}$/.test(m.color)) fail(slug, '"color" must look like "#FF8A3D"');
  if (m.tags && (!Array.isArray(m.tags) || m.tags.length > 3)) fail(slug, '"tags" must be a list of up to 3 words');
  if (m.score?.better && !["higher", "lower"].includes(m.score.better)) fail(slug, '"score.better" must be "higher" or "lower"');

  if (existsSync(join(dir, "index.html"))) {
    const html = readFileSync(join(dir, "index.html"), "utf8");
    if (!html.includes("../../sdk/arcade.js")) warn.push(`! ${slug}: index.html doesn't load ../../sdk/arcade.js, so best scores won't be saved`);
    if (/<script[^>]+src=["']https?:/i.test(html)) fail(slug, "loads a script from another website; keep all code inside the game folder");
  }

  // keep the arcade quick to load
  const size = (p) => statSync(p).isDirectory() ? readdirSync(p).reduce((s, f) => s + size(join(p, f)), 0) : statSync(p).size;
  const kb = Math.round(size(dir) / 1024);
  if (kb > 2048) fail(slug, `folder is ${kb} KB; keep games under 2 MB`);
  if (existsSync(join(dir, "thumb.svg")) && statSync(join(dir, "thumb.svg")).size > 60 * 1024) fail(slug, "thumb.svg is over 60 KB");
}

warn.forEach((w) => console.log(w));
if (errors.length) {
  errors.forEach((e) => console.log(e));
  console.log(`\n${errors.length} problem${errors.length === 1 ? "" : "s"} found. See CONTRIBUTING.md for the rules.`);
  process.exit(1);
}
console.log(`✓ All ${slugs.length} games look good.`);
