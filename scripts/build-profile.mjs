// Profile sections: pitch-black glass panels (dark theme) and frosted white panels (light theme).
// Writes profile/<name>-<theme>.svg. Text is converted to outlines (Geist), logos come from Simple Icons.
// The languages panel reads profile/languages.json, which scripts/update-languages.mjs refreshes weekly.
// Run: npm ci && node scripts/build-profile.mjs
import opentype from "opentype.js";
import * as si from "simple-icons";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const FD = ROOT + "node_modules/geist/dist/fonts/";
const load = (f) => { const b = readFileSync(FD + f); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const F = { regular: load("geist-sans/Geist-Regular.ttf"), medium: load("geist-sans/Geist-Medium.ttf"), semibold: load("geist-sans/Geist-SemiBold.ttf"), mono: load("geist-mono/GeistMono-Regular.ttf") };
const LANGS = JSON.parse(readFileSync(ROOT + "profile/languages.json", "utf8"));

const TH = {
  dark: { ink: "#f5f5f7", sub: "#8e8e93", faint: "#5c5c60", base: "#000000", glass: "#ffffff", glassA: 0.035, glow: "#ffffff", glowA: 0.075, warm: "#f4e2bf", warmA: 0.06, edgeA: [0.38, 0.06, 0.16], edge: "#ffffff", chip: "#ffffff", chipA: 0.07, chipEdge: 0.14, logo: "#f5f5f7", shades: ["#f5f5f7", "#c7c7cc", "#9b9ba1", "#74747a", "#55555a", "#3f3f44", "#303034", "#26262a"] },
  light: { ink: "#1d1d1f", sub: "#6e6e73", faint: "#aeaeb2", base: "#f5f5f7", glass: "#ffffff", glassA: 0.55, glow: "#ffffff", glowA: 0.9, warm: "#e9dcc4", warmA: 0.35, edgeA: [0.14, 0.05, 0.1], edge: "#000000", chip: "#ffffff", chipA: 0.85, chipEdge: 0.08, logo: "#1d1d1f", shades: ["#1d1d1f", "#48484a", "#6e6e73", "#8e8e93", "#aeaeb2", "#c7c7cc", "#d8d8dc", "#e5e5ea"] },
};

/* ---------- content ---------- */
const PROJECTS = [
  { id: "taskx", name: "TaskX", status: "In progress", line: "An always-on-top Windows panel that keeps one log and one next step for every project.", detail: "1.7 MB installer · ~30 MB RAM · built-in MCP server", tags: ["Rust", "Tauri", "Win32", "MCP"], cta: "View on GitHub" },
  { id: "readerx", name: "ReaderX", status: "In progress", line: "A desktop bookshelf for PDFs and EPUBs that never loses your place.", detail: "Content-hash identity · sandboxed EPUBs · 198 tests", tags: ["Rust", "Tauri 2", "PDF.js", "Security"], cta: "View on GitHub" },
  { id: "micromanus", name: "MicroManus", status: "Live", line: "An open-source deep-research agent that works across five LLM providers.", detail: "Tool-calling loop · per-chat cost tracking · Stripe credits", tags: ["Next.js", "Supabase", "Stripe", "Agents"], cta: "View on GitHub" },
  { id: "githubtrends", name: "GitHub Trends", status: "Live", line: "A daily radar of the rising repos that make AI agents better.", detail: "Claude skills · MCP servers · memory tools · refreshed every morning", tags: ["TypeScript", "GitHub API", "Actions", "Vercel"], cta: "Open the site" },
];
const HIGHLIGHTS = [
  { big: "Winner", label: "Palete AI Creative Experience Award", sub: "GOMYCODE × NVIDIA hackathon, 2026" },
  { big: "280K+", label: "Followers grown from zero", sub: "Founder, Sidi Alouane News" },
  { big: "M.Sc.", label: "Data Science, in progress", sub: "ISIMM · Université de Monastir" },
];
// [label, simple-icons key or null (monogram)]
const STACK = [
  ["Build", [["TypeScript", "typescript"], ["Next.js", "nextdotjs"], ["React", "react"], ["Node.js", "nodedotjs"], ["Python", "python"], ["FastAPI", "fastapi"], ["Rust", "rust"], ["Tauri", "tauri"], ["Tailwind CSS", "tailwindcss"]]],
  ["Data & infra", [["PostgreSQL", "postgresql"], ["Supabase", "supabase"], ["Redis", "redis"], ["Convex", "convex"], ["Docker", "docker"], ["Vercel", "vercel"], ["Grafana", "grafana"], ["Git", "git"]]],
  ["AI & ML", [["PyTorch", "pytorch"], ["Hugging Face", "huggingface"], ["TensorFlow", "tensorflow"], ["scikit-learn", "scikitlearn"], ["MCP", "modelcontextprotocol"], ["Gemini", "googlegemini"]]],
  ["Integrations", [["Stripe", "stripe"], ["Telegram", "telegram"], ["Twilio", null]]],
  ["AI tools", [["Claude Code", "claude"], ["Codex", null], ["Trae", "trae"], ["Kimi", "kimi"], ["GLM", null]]],
];
const CONCEPTS = "RAG · agent systems · tool calling · multi-provider LLMs · XGBoost · random forests · CNNs · RNNs / LSTMs · transformers";
const LINKS = [{ id: "portfolio", label: "Portfolio", sub: "oussamagader.tech" }, { id: "github", label: "GitHub", sub: "@gaderOussama" }, { id: "linkedin", label: "LinkedIn", sub: "Oussama Gader" }, { id: "email", label: "Email", sub: "Say hello" }];

/* ---------- helpers ---------- */
function measure(s, size, w = "regular", ls = 0) { const f = F[w]; const g = f.stringToGlyphs(s); return g.reduce((a, x) => a + x.advanceWidth * (size / f.unitsPerEm), 0) + ls * Math.max(0, g.length - 1); }
function txt(s, { x = 0, y, size, w = "regular", fill, anchor = "start", ls = 0 }) {
  const f = F[w]; const gl = f.stringToGlyphs(s); const width = measure(s, size, w, ls);
  let cx = anchor === "middle" ? x - width / 2 : anchor === "end" ? x - width : x; let d = "";
  for (const g of gl) { d += g.getPath(cx, y, size).toPathData(1); cx += g.advanceWidth * (size / f.unitsPerEm) + ls; }
  return `<path fill="${fill}" d="${d}"/>`;
}
function wrap(s, size, maxW, w = "regular") { const words = s.split(" "); const lines = []; let cur = ""; for (const wd of words) { const t = cur ? cur + " " + wd : wd; if (measure(t, size, w) > maxW && cur) { lines.push(cur); cur = wd; } else cur = t; } if (cur) lines.push(cur); return lines; }
const arrow = (x, y, s, c, sw = 1.6) => `<path d="M${x} ${y + s}L${x + s} ${y}M${x + s * 0.3} ${y}H${x + s}V${y + s * 0.7}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
const star4 = (cx, cy, s, c) => { const w = s * 0.2; return `<path d="M${cx} ${cy - s}L${cx + w} ${cy - w}L${cx + s} ${cy}L${cx + w} ${cy + w}L${cx} ${cy + s}L${cx - w} ${cy + w}L${cx - s} ${cy}L${cx - w} ${cy - w}Z" fill="${c}"/>`; };
function logo(key, label, x, y, s, t) {
  if (key) { const ic = si["si" + key[0].toUpperCase() + key.slice(1)]; return `<path transform="translate(${x} ${y}) scale(${s / 24})" d="${ic.path}" fill="${t.logo}"/>`; }
  return `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s * 0.28}" fill="none" stroke="${t.logo}" stroke-width="1.4"/>${txt(label[0], { x: x + s / 2, y: y + s * 0.72, size: s * 0.62, w: "semibold", fill: t.logo, anchor: "middle" })}`;
}
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// Glass panel: base, blurred light leaks seen through frosted glass, sheen, gradient hairline edge.
let pid = 0;
function panel(x, y, w, h, r, t, seed = 1, { glows = 3, warm = true } = {}) {
  const id = `g${pid++}`, rand = rng(seed * 97 + 13);
  let blobs = "";
  for (let i = 0; i < glows; i++) {
    const bx = x + rand() * w, by = y + (i === 0 ? -0.1 : rand()) * h, br = Math.min(170, Math.min(w, h) * (0.35 + rand() * 0.35));
    blobs += `<ellipse cx="${bx.toFixed(0)}" cy="${by.toFixed(0)}" rx="${(br * 1.5).toFixed(0)}" ry="${br.toFixed(0)}" fill="${t.glow}" fill-opacity="${(t.glowA * (0.6 + rand() * 0.6)).toFixed(3)}"/>`;
  }
  if (warm) blobs += `<ellipse cx="${(x + w * (0.15 + rand() * 0.7)).toFixed(0)}" cy="${(y + h * 1.05).toFixed(0)}" rx="${(w * 0.35).toFixed(0)}" ry="${Math.min(140, h * 0.4).toFixed(0)}" fill="${t.warm}" fill-opacity="${t.warmA}"/>`;
  return `<defs>
    <clipPath id="${id}c"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath>
    <filter id="${id}b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${Math.round(Math.min(60, Math.min(w, h) * 0.18))}"/></filter>
    <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${t === TH.dark ? 0.07 : 0.6}"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="${id}e" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.edge}" stop-opacity="${t.edgeA[0]}"/><stop offset=".5" stop-color="${t.edge}" stop-opacity="${t.edgeA[1]}"/><stop offset="1" stop-color="${t.edge}" stop-opacity="${t.edgeA[2]}"/></linearGradient>
  </defs>
  <g clip-path="url(#${id}c)"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${t.base}"/><g filter="url(#${id}b)">${blobs}</g>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${t.glass}" fill-opacity="${t.glassA}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id}s)"/></g>
  <rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" rx="${r}" fill="none" stroke="url(#${id}e)"/>`;
}
const chip = (x, y, w, h, t) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${t.chip}" fill-opacity="${t.chipA}" stroke="${t === TH.dark ? "#fff" : "#000"}" stroke-opacity="${t.chipEdge}"/>`;

const STYLE = `<style>.fade{animation:fi 1s cubic-bezier(.22,.61,.36,1) both}@keyframes fi{from{opacity:0;transform:translateY(10px)}}@media (prefers-reduced-motion:reduce){.fade{animation:none}}</style>`;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
function out(layout, name, theme, w, h, title, body) {
  mkdirSync(ROOT + "profile", { recursive: true });
  writeFileSync(`${ROOT}profile/${name}-${theme}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>${STYLE}<g class="fade">${body}</g></svg>\n`);
}

const W = 880, M = 8, R = 30; // full width, inset (gives 16px gutters), corner radius

/* ---------- shared pieces ---------- */
function titlePanel(L, name, eyebrow, title, theme, seed) {
  const t = TH[theme], H = 172;
  out(L, name, theme, W, H, `${eyebrow}. ${title}`, panel(M, M, W - 2 * M, H - 2 * M, R, t, seed, { glows: 2 }) + txt(eyebrow, { x: 48, y: 82, size: 17, w: "medium", fill: t.sub }) + txt(title, { x: 48, y: 128, size: 42, w: "semibold", fill: t.ink, ls: -1.3 }));
}
function linksAndFooter(L, theme) {
  const t = TH[theme];
  LINKS.forEach((l, i) => {
    const b = panel(M, M, 220 - 2 * M, 96 - 2 * M, 24, t, 40 + i, { glows: 1, warm: false }) + txt(l.label, { x: 30, y: 50, size: 19, w: "semibold", fill: t.ink }) + arrow(186, 36, 10, t.ink) + txt(l.sub, { x: 30, y: 72, size: 13.5, fill: t.sub });
    out(L, `l-${l.id}`, theme, 220, 96, l.label, b);
  });
  const H = 210;
  out(L, "footer", theme, W, H, "Walk north. The path isn't always clear. The destination is.",
    panel(M, M, W - 2 * M, H - 2 * M, R, t, 77, { glows: 2 }) + star4(W / 2, 74, 15, t.ink) + txt("Walk north.", { x: W / 2, y: 134, size: 19, w: "medium", fill: t.ink, anchor: "middle" }) + txt("The path isn't always clear. The destination is.", { x: W / 2, y: 162, size: 15, fill: t.sub, anchor: "middle" }));
}
function langBar(t, x, y, bw, h) {
  let b = `<clipPath id="lb${pid}"><rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="${h / 2}"/></clipPath><g clip-path="url(#lb${pid})">`; let cx = x;
  LANGS.forEach(([n, p], i) => { const w = (bw * p) / 100; b += `<rect x="${cx.toFixed(1)}" y="${y}" width="${(w - 2).toFixed(1)}" height="${h}" fill="${t.shades[i]}"/>`; cx += w; });
  return b + "</g>";
}
function langLegend(t, x, y, bw, size = 15) {
  return LANGS.map(([n, p], i) => { const cx = x + (i % 4) * (bw / 4), cy = y + Math.floor(i / 4) * 34; return `<circle cx="${cx + 5}" cy="${cy - 5}" r="5" fill="${t.shades[i]}"/>${txt(n, { x: cx + 18, y: cy, size, w: "medium", fill: t.ink })}${txt(`${p.toFixed(1)}%`, { x: cx + 24 + measure(n, size, "medium"), y: cy, size, fill: t.sub })}`; }).join("");
}

/* ================= Keynote layout ================= */
function A(theme) {
  const t = TH[theme], L = "A";
  titlePanel(L, "h-work", "Selected work", "Built in the open.", theme, 3);
  PROJECTS.forEach((p, i) => {
    const lines = wrap(p.line, 18.5, 430); const H = Math.max(196, 92 + lines.length * 27 + 62);
    let b = panel(M, M, W - 2 * M, H - 2 * M, R, t, 10 + i);
    b += txt(p.name, { x: 48, y: 82, size: 32, w: "semibold", fill: t.ink, ls: -0.8 }) + txt(p.status, { x: 48, y: 110, size: 15, fill: t.sub });
    b += txt(p.cta, { x: 48, y: H - 50, size: 15, w: "medium", fill: t.ink }) + arrow(48 + measure(p.cta, 15, "medium") + 8, H - 62, 10, t.ink, 1.5);
    lines.forEach((l, j) => (b += txt(l, { x: 360, y: 78 + j * 27, size: 18.5, fill: t.ink })));
    const y2 = 78 + lines.length * 27 + 8;
    b += txt(p.detail, { x: 360, y: y2, size: 14.5, fill: t.sub });
    let px = 360; p.tags.forEach((tag) => { const w = measure(tag, 13, "medium") + 24; b += chip(px, y2 + 18, w, 28, t) + txt(tag, { x: px + 12, y: y2 + 37, size: 13, w: "medium", fill: t.ink }); px += w + 8; });
    out(L, `p-${p.id}`, theme, W, H, `${p.name}: ${p.line}`, b);
  });
  { // highlights panel with header
    const H = 330; let b = panel(M, M, W - 2 * M, H - 2 * M, R, t, 21) + txt("Highlights", { x: 48, y: 82, size: 17, w: "medium", fill: t.sub }) + txt("A few things I'm proud of.", { x: 48, y: 128, size: 42, w: "semibold", fill: t.ink, ls: -1.3 });
    HIGHLIGHTS.forEach((x, i) => { const X = 48 + i * 270; b += txt(x.big, { x: X, y: 218, size: 52, w: "semibold", fill: t.ink, ls: -1.8 }) + txt(x.label, { x: X, y: 256, size: 15, w: "medium", fill: t.ink }); wrap(x.sub, 13.5, 240).forEach((l, j) => (b += txt(l, { x: X, y: 280 + j * 19, size: 13.5, fill: t.sub }))); });
    out(L, "highlights", theme, W, H, HIGHLIGHTS.map((x) => `${x.big}: ${x.label}`).join("; "), b);
  }
  { // languages
    const H = 300; let b = panel(M, M, W - 2 * M, H - 2 * M, R, t, 22) + txt("Languages", { x: 48, y: 82, size: 17, w: "medium", fill: t.sub }) + txt("What my code is written in.", { x: 48, y: 128, size: 42, w: "semibold", fill: t.ink, ls: -1.3 });
    b += langBar(t, 48, 168, W - 96, 10) + langLegend(t, 48, 226, W - 96, 16);
    out(L, "languages", theme, W, H, "Languages: " + LANGS.map(([n, p]) => `${n} ${p}%`).join(", "), b);
  }
  { // stack: logo grid, icon above name
    const cols = 6, cw = (W - 96) / cols, rowH = 96; let y = 170, inner = "";
    STACK.forEach(([k, items]) => {
      inner += txt(k, { x: 48, y, size: 15, w: "medium", fill: t.sub }); y += 22;
      items.forEach(([name, key], i) => {
        if (i && i % cols === 0) y += rowH;
        const cx = 48 + (i % cols) * cw + cw / 2;
        inner += chip(cx - cw / 2 + 4, y, cw - 8, rowH - 12, t).replace(/rx="[\d.]+"/, 'rx="18"');
        inner += logo(key, name, cx - 13, y + 16, 26, t) + txt(name, { x: cx, y: y + 66, size: 13, w: "medium", fill: t.ink, anchor: "middle" });
      });
      y += rowH + 22;
    });
    inner += txt("Also", { x: 48, y: y + 4, size: 15, w: "medium", fill: t.sub });
    const cl = wrap(CONCEPTS, 15, W - 96); cl.forEach((l, j) => (inner += txt(l, { x: 48, y: y + 30 + j * 22, size: 15, fill: t.ink })));
    const H = y + 30 + cl.length * 22 + 36;
    out(L, "stack", theme, W, H, "Stack: " + STACK.map(([k, v]) => `${k}: ${v.map((x) => x[0]).join(", ")}`).join("; ") + ". Also: " + CONCEPTS,
      panel(M, M, W - 2 * M, H - 2 * M, R, t, 23, { glows: 4 }) + txt("Stack", { x: 48, y: 82, size: 17, w: "medium", fill: t.sub }) + txt("Tools, not identity.", { x: 48, y: 128, size: 42, w: "semibold", fill: t.ink, ls: -1.3 }) + inner);
  }
  titlePanel(L, "h-links", "Contact", "Let's build something.", theme, 5);
  linksAndFooter(L, theme);
}

for (const th of ["dark", "light"]) A(th);
console.log("profile sections written");
