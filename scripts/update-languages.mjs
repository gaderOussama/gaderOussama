// Recomputes profile/languages.json from the GitHub API: bytes per language
// summed over all public, non-fork repos (same source as GitHub's language bar).
// Run: GITHUB_TOKEN=... node scripts/update-languages.mjs
import { writeFileSync } from "node:fs";

const USER = process.env.PROFILE_USER || "gaderOussama";
const EXCLUDE_LANGS = new Set(["Jupyter Notebook"]);
const EXCLUDE_REPOS = new Set([USER]); // the profile repo itself
const TOP = 7;

const headers = { Accept: "application/vnd.github+json", "User-Agent": "profile-languages" };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function gh(path) {
  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return res.json();
}

const repos = [];
for (let page = 1; ; page++) {
  const batch = await gh(`/users/${USER}/repos?type=owner&per_page=100&page=${page}`);
  repos.push(...batch);
  if (batch.length < 100) break;
}

const totals = {};
for (const r of repos) {
  if (r.fork || r.archived || r.private || EXCLUDE_REPOS.has(r.name)) continue;
  const langs = await gh(`/repos/${USER}/${r.name}/languages`);
  for (const [lang, bytes] of Object.entries(langs)) {
    if (EXCLUDE_LANGS.has(lang)) continue;
    totals[lang] = (totals[lang] || 0) + bytes;
  }
}

const sum = Object.values(totals).reduce((a, b) => a + b, 0);
if (!sum) throw new Error("no language data returned");
const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]);
const top = sorted.slice(0, TOP).map(([name, b]) => [name, +((b / sum) * 100).toFixed(1)]);
const rest = sorted.slice(TOP).reduce((a, [, b]) => a + b, 0);
if (rest) top.push(["Other", +((rest / sum) * 100).toFixed(1)]);

writeFileSync(new URL("../profile/languages.json", import.meta.url), JSON.stringify(top, null, 2) + "\n");
console.log(top.map(([n, p]) => `${n} ${p}%`).join(", "));
