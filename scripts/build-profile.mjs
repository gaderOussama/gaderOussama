// Profile sections: flat, sharp-edged Keynote panels. Pitch black in dark theme, white in light theme.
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
const F = { regular: load("geist-sans/Geist-Regular.ttf"), medium: load("geist-sans/Geist-Medium.ttf"), semibold: load("geist-sans/Geist-SemiBold.ttf") };
const LANGS = JSON.parse(readFileSync(ROOT + "profile/languages.json", "utf8"));

const TH = {
  dark: { base: "#000000", hair: "#f5f5f7", ink: "#f5f5f7", sub: "#8e8e93", faint: "#5c5c60", shades: ["#f5f5f7", "#c7c7cc", "#9b9ba1", "#74747a", "#55555a", "#3f3f44", "#303034", "#26262a"] },
  light: { base: "#ffffff", hair: "#1d1d1f", ink: "#1d1d1f", sub: "#6e6e73", faint: "#aeaeb2", shades: ["#1d1d1f", "#48484a", "#6e6e73", "#8e8e93", "#aeaeb2", "#c7c7cc", "#d8d8dc", "#e5e5ea"] },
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
// [label, simple-icons key or null (letter box)]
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
const arrow = (x, y, s, c, sw = 1.4) => `<path d="M${x} ${y + s}L${x + s} ${y}M${x + s * 0.3} ${y}H${x + s}V${y + s * 0.7}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="square"/>`;
const star4 = (cx, cy, s, c) => { const w = s * 0.2; return `<path d="M${cx} ${cy - s}L${cx + w} ${cy - w}L${cx + s} ${cy}L${cx + w} ${cy + w}L${cx} ${cy + s}L${cx - w} ${cy + w}L${cx - s} ${cy}L${cx - w} ${cy - w}Z" fill="${c}"/>`; };
function logo(key, label, x, y, s, t) {
  if (key) { const ic = si["si" + key[0].toUpperCase() + key.slice(1)]; return `<path transform="translate(${x} ${y}) scale(${s / 24})" d="${ic.path}" fill="${t.ink}"/>`; }
  return `<rect x="${x + 0.5}" y="${y + 0.5}" width="${s - 1}" height="${s - 1}" fill="none" stroke="${t.ink}" stroke-width="1"/>${txt(label[0], { x: x + s / 2, y: y + s * 0.74, size: s * 0.64, w: "semibold", fill: t.ink, anchor: "middle" })}`;
}
// Flat, sharp panel with a 1px border (white on black, black on white).
const panel = (x, y, w, h, t) => `<rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" fill="${t.base}" stroke="${t.hair}"/>`;

const STYLE = `<style>.fade{animation:fi 1s cubic-bezier(.22,.61,.36,1) both}@keyframes fi{from{opacity:0;transform:translateY(10px)}}@media (prefers-reduced-motion:reduce){.fade{animation:none}}</style>`;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
// The whole canvas is filled (pitch black / white), so stacked panels read as one continuous surface.
function out(name, theme, w, h, title, body) {
  mkdirSync(ROOT + "profile", { recursive: true });
  writeFileSync(`${ROOT}profile/${name}-${theme}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>${STYLE}<rect width="${w}" height="${h}" fill="${TH[theme].base}"/><g class="fade">${body}</g></svg>\n`);
}

const W = 880, M = 8, X = 64; // canvas width, inset, inner left margin
const full = (H, t) => panel(M, M, W - 2 * M, H - 2 * M, t);
const head = (eyebrow, title, t, y = 104) => txt(eyebrow, { x: X, y, size: 15, w: "medium", fill: t.sub }) + txt(title, { x: X, y: y + 50, size: 40, w: "semibold", fill: t.ink, ls: -1.2 });

function build(theme) {
  const t = TH[theme];

  for (const [name, eyebrow, title] of [["h-work", "Selected work", "Built in the open."], ["h-links", "Contact", "Let's build something."]]) {
    const H = 236;
    out(name, theme, W, H, `${eyebrow}. ${title}`, full(H, t) + head(eyebrow, title, t));
  }

  PROJECTS.forEach((p) => {
    const RX = 384, lines = wrap(p.line, 18, W - M - X - RX);
    const H = Math.max(260, 96 + lines.length * 28 + 96);
    let b = full(H, t);
    b += txt(p.name, { x: X, y: 104, size: 28, w: "semibold", fill: t.ink, ls: -0.7 }) + txt(p.status, { x: X, y: 132, size: 14, fill: t.sub });
    b += txt(p.cta, { x: X, y: H - 64, size: 14, w: "medium", fill: t.ink }) + arrow(X + measure(p.cta, 14, "medium") + 8, H - 75, 9, t.ink);
    lines.forEach((l, j) => (b += txt(l, { x: RX, y: 102 + j * 28, size: 18, fill: t.ink })));
    const y2 = 102 + lines.length * 28 + 16;
    b += txt(p.detail, { x: RX, y: y2, size: 14, fill: t.sub });
    b += txt(p.tags.join("   "), { x: RX, y: y2 + 30, size: 13, w: "medium", fill: t.faint });
    out(`p-${p.id}`, theme, W, H, `${p.name}: ${p.line}`, b);
  });

  { // highlights
    const H = 400; let b = full(H, t) + head("Highlights", "A few things I'm proud of.", t);
    const cw = (W - 2 * X) / 3;
    HIGHLIGHTS.forEach((x, i) => {
      const X0 = X + i * cw;
      b += txt(x.big, { x: X0, y: 262, size: 44, w: "semibold", fill: t.ink, ls: -1.4 });
      const ll = wrap(x.label, 14, cw - 24, "medium");
      ll.forEach((l, j) => (b += txt(l, { x: X0, y: 298 + j * 20, size: 14, w: "medium", fill: t.ink })));
      wrap(x.sub, 13, cw - 24).forEach((l, j) => (b += txt(l, { x: X0, y: 298 + ll.length * 20 + 6 + j * 18, size: 13, fill: t.sub })));
    });
    out("highlights", theme, W, H, HIGHLIGHTS.map((x) => `${x.big}: ${x.label}, ${x.sub}`).join("; "), b);
  }

  { // languages: thin, square-ended bar
    const H = 352, bw = W - 2 * X; let b = full(H, t) + head("Languages", "What my code is written in.", t);
    let cx = X;
    LANGS.forEach(([n, p], i) => { const w = (bw * p) / 100; b += `<rect x="${cx.toFixed(1)}" y="214" width="${Math.max(0.5, w - 2).toFixed(1)}" height="6" fill="${t.shades[i]}"/>`; cx += w; });
    LANGS.forEach(([n, p], i) => {
      const lx = X + (i % 4) * (bw / 4), ly = 268 + Math.floor(i / 4) * 32;
      b += `<rect x="${lx}" y="${ly - 9}" width="8" height="8" fill="${t.shades[i]}"/>` + txt(n, { x: lx + 16, y: ly, size: 14, w: "medium", fill: t.ink }) + txt(`${p.toFixed(1)}%`, { x: lx + 22 + measure(n, 14, "medium"), y: ly, size: 14, fill: t.sub });
    });
    out("languages", theme, W, H, "Languages: " + LANGS.map(([n, p]) => `${n} ${p}%`).join(", "), b);
  }

  { // stack: group label on the left, small logo + name flowing on the right
    const LX = 224, RMAX = W - X, size = 14, icon = 14, gap = 28, rowH = 34;
    let y = 222, inner = "";
    STACK.forEach(([k, items]) => {
      inner += txt(k, { x: X, y, size: 14, w: "medium", fill: t.sub });
      let px = LX;
      items.forEach(([name, key]) => {
        const w = icon + 8 + measure(name, size, "medium");
        if (px + w > RMAX) { px = LX; y += rowH; }
        inner += logo(key, name, px, y - 12, icon, t) + txt(name, { x: px + icon + 8, y, size, w: "medium", fill: t.ink });
        px += w + gap;
      });
      y += rowH + 14;
    });
    inner += txt("Also", { x: X, y, size: 14, w: "medium", fill: t.sub });
    const cl = wrap(CONCEPTS, 14, RMAX - LX);
    cl.forEach((l, j) => (inner += txt(l, { x: LX, y: y + j * 24, size: 14, fill: t.ink })));
    const H = y + (cl.length - 1) * 24 + 72;
    out("stack", theme, W, H, "Stack: " + STACK.map(([k, v]) => `${k}: ${v.map((x) => x[0]).join(", ")}`).join("; ") + ". Also: " + CONCEPTS,
      full(H, t) + head("Stack", "Tools, not identity.", t) + inner);
  }

  LINKS.forEach((l) => {
    const w = 220, H = 120;
    out(`l-${l.id}`, theme, w, H, l.label, panel(M, M, w - 2 * M, H - 2 * M, t) + txt(l.label, { x: 32, y: 58, size: 17, w: "semibold", fill: t.ink }) + arrow(w - 46, 46, 9, t.ink) + txt(l.sub, { x: 32, y: 82, size: 13, fill: t.sub }));
  });

  { const H = 260;
    out("footer", theme, W, H, "Walk north. The path isn't always clear. The destination is.",
      full(H, t) + star4(W / 2, 92, 14, t.ink) + txt("Walk north.", { x: W / 2, y: 152, size: 18, w: "medium", fill: t.ink, anchor: "middle" }) + txt("The path isn't always clear. The destination is.", { x: W / 2, y: 180, size: 14, fill: t.sub, anchor: "middle" })); }
}

for (const th of ["dark", "light"]) build(th);
console.log("profile sections written");
