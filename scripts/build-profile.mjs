// Generates the pitch-black, pixel-aurora SVG cards used by README.md.
// Run: node scripts/build-profile.mjs
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";

const OUT = new URL("../profile/", import.meta.url);
mkdirSync(OUT, { recursive: true });

const FONT = `ui-monospace,'JetBrains Mono','SF Mono',Menlo,Consolas,'Liberation Mono',monospace`;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/* ------------------------------------------------------------------ *
 * Pixel aurora: a curtain-like brightness field, Bayer-dithered and
 * quantised to a few greys, drawn as square cells. Three phase-shifted
 * frames crossfade back and forth with easing so the aurora drifts smoothly.
 * ------------------------------------------------------------------ */
const GREYS = ["#141414", "#262626", "#3b3b3b", "#575757", "#7d7d7d", "#b3b3b3", "#ffffff"];
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]].map((r) => r.map((v) => (v + 0.5) / 16));

function field(u, v, t, seed, hole) {
  // u,v in 0..1 ; t = phase ; seed varies the shape per card
  const s = seed * 1.7;
  let f = 0;
  const ribbons = [
    { y: 0.32, a: 0.13, k: 5.5, p: 0.3, w: 0.11, amp: 1.0 },
    { y: 0.55, a: 0.1, k: 7.5, p: 2.1, w: 0.08, amp: 0.7 },
    { y: 0.18, a: 0.08, k: 3.2, p: 4.0, w: 0.07, amp: 0.55 },
  ];
  for (const r of ribbons) {
    const yc = r.y + r.a * Math.sin(u * r.k + r.p + s + t) + 0.03 * Math.sin(u * 23 + s - t * 2);
    const d = (v - yc) / r.w;
    // asymmetric: sharp lower edge, long soft upper glow (like real curtains)
    const g = d > 0 ? Math.exp(-d * d * 2.2) : Math.exp(-d * d * 0.35);
    const curtain = 0.62 + 0.38 * Math.sin(u * 61 + s * 3 + t * 1.5) * Math.sin(u * 17 - t);
    f += r.amp * g * curtain;
  }
  f *= 0.55 + 0.45 * Math.sin(u * 2.4 + s + 0.6); // fade across width
  f *= 1 - Math.max(0, v - 0.55) * 1.6; // darker towards the bottom
  if (hole) {
    // soften the aurora behind big type so it stays readable
    const [x0, y0, x1, y1] = hole;
    const dx = Math.max(x0 - u, 0, u - x1) * 8, dy = Math.max(y0 - v, 0, v - y1) * 8;
    f *= 1 - 0.75 * Math.exp(-(dx * dx + dy * dy));
  }
  return Math.max(0, Math.min(1, f));
}

function pixelFrame(w, h, cell, t, seed, gain, hole) {
  const cols = Math.ceil(w / cell), rows = Math.ceil(h / cell);
  const paths = GREYS.map(() => []);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const f = field(i / cols, j / rows, t, seed, hole) * gain;
      const q = f * (GREYS.length) + (BAYER[j % 4][i % 4] - 0.5) * 1.1;
      const lvl = Math.min(GREYS.length - 1, Math.floor(q));
      if (lvl < 0) continue;
      paths[lvl].push(`M${i * cell} ${j * cell}h${cell - 1}v${cell - 1}h-${cell - 1}z`);
    }
  }
  return paths.map((p, l) => (p.length ? `<path fill="${GREYS[l]}" d="${p.join("")}"/>` : "")).join("");
}

function aurora(w, h, { seed = 0, gain = 1, cell = 10, hole } = {}) {
  return `<rect width="${w}" height="${h}" fill="#000"/>
  <g>${pixelFrame(w, h, cell, 0, seed, gain, hole)}</g>
  <g class="fb">${pixelFrame(w, h, cell, 0.35, seed, gain, hole)}</g>
  <g class="fc">${pixelFrame(w, h, cell, 0.7, seed, gain, hole)}</g>`;
}

const style = `<style>
  text{font-family:${FONT};fill:#fff}
  .dim{fill:#9a9a9a}.mute{fill:#5e5e5e}.inv{fill:#000}
  .fb,.fc{opacity:0;animation:9s ease-in-out infinite alternate}
  .fb{animation-name:xb}.fc{animation-name:xc}
  @keyframes xb{0%{opacity:0}50%,100%{opacity:1}}
  @keyframes xc{0%,50%{opacity:0}100%{opacity:1}}
  .glow{animation:g 4s ease-in-out infinite}@keyframes g{50%{opacity:.55}}
  .blink{animation:b 1.1s steps(1) infinite}@keyframes b{50%{opacity:0}}
  @media (prefers-reduced-motion:reduce){.fb,.fc,.glow,.blink{animation:none}}
</style>`;

// Signature: the north star. 8 rays, long vertical axis, razor-thin waist.
function northStar(cx, cy, R, fill = "#fff") {
  const pt = (a, r) => `${(cx + Math.sin(a) * r).toFixed(2)},${(cy - Math.cos(a) * r).toFixed(2)}`;
  const lens = [R, R * 0.34, R * 0.62, R * 0.34, R * 0.78, R * 0.34, R * 0.62, R * 0.34];
  const waist = R * 0.07;
  let d = "";
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    d += (i ? "L" : "M") + pt(a, lens[i]) + "L" + pt(a + Math.PI / 8, waist);
  }
  return `<path d="${d}Z" fill="${fill}"/>`;
}

// Sharp frame: hairline border, square corner ticks, white tab label, small star.
function frame(w, h, label, star = true) {
  const t = 14, m = 0.5;
  const ticks = [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]]
    .map(([x, y, dx, dy]) => `<path d="M${x} ${y + dy * t}V${y}H${x + dx * t}" stroke="#fff" stroke-width="2" fill="none"/>`).join("");
  const lab = label
    ? `<rect x="24" y="0" width="${label.length * 7.4 + 16}" height="18" fill="#fff"/><text x="32" y="13" font-size="11" class="inv" letter-spacing="1">${esc(label)}</text>`
    : "";
  return `<rect x="${m}" y="${m}" width="${w - 1}" height="${h - 1}" fill="none" stroke="#fff" stroke-opacity=".25"/>${ticks}${lab}${star ? northStar(w - 30, 28, 10) : ""}`;
}

// Text on aurora gets a black plate so it always reads.
const plate = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#000"/>`;

const chips = (x, y, items, size = 11) => {
  let cx = x, out = "";
  for (const it of items) {
    const cw = it.length * size * 0.61 + 16;
    out += `<rect x="${cx}" y="${y}" width="${cw}" height="22" fill="#000" stroke="#fff" stroke-opacity=".4"/><text x="${cx + 8}" y="${y + 15}" font-size="${size}">${esc(it)}</text>`;
    cx += cw + 6;
  }
  return out;
};

const svg = (name, w, h, title, body) =>
  writeFileSync(new URL(`${name}.svg`, OUT),
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>${style}${body}</svg>\n`);

/* ---------- HEADER ---------- */
{
  const W = 880, H = 460;
  svg("header", W, H, "Oussama Gader — Full-stack & product engineer in Monastir, Tunisia. I build software. I care about the problem behind it.", `
  ${aurora(W, H, { seed: 0, gain: 1.1, hole: [0.03, 0.22, 0.47, 0.66] })}
  ${frame(W, H, "~/gaderOussama", false)}
  ${plate(36, 44, 330, 22)}<text x="44" y="60" font-size="12" class="dim" letter-spacing="2">MONASTIR, TUNISIA · OPEN TO REMOTE</text>
  ${plate(W - 214, 44, 178, 22)}<text x="${W - 44}" y="60" font-size="12" text-anchor="end" letter-spacing="2"><tspan class="dim">STATUS </tspan>■ SHIPPING</text>

  <text x="36" y="196" font-size="92" font-weight="800" letter-spacing="-4">OUSSAMA</text>
  <text x="36" y="288" font-size="92" font-weight="800" letter-spacing="-4">GADER<tspan class="blink">_</tspan></text>

  <g class="glow">${northStar(W - 150, 186, 86)}</g>

  ${plate(0, 312, W, H - 312)}
  <rect x="40" y="312" width="${W - 80}" height="1" fill="#fff" fill-opacity=".35"/>
  <text x="40" y="342" font-size="15" letter-spacing="1.5">FULL-STACK &amp; PRODUCT ENGINEER <tspan class="mute">/</tspan> M.SC. DATA SCIENCE</text>
  <text x="40" y="370" font-size="14" class="dim">&gt; I build software. I care about the problem behind it.</text>
  <text x="40" y="394" font-size="12" class="mute">The North Star is not the destination. It is a reference point when everything else is moving.</text>

  <rect x="40" y="410" width="${W - 80}" height="30" fill="#fff"/>
  <text x="54" y="430" font-size="13" class="inv" letter-spacing="1">idea  →  code  →  product  →  real users</text>
  <text x="${W - 54}" y="430" font-size="13" class="inv" text-anchor="end" letter-spacing="1">NOW BUILDING: BUD BUD ✦</text>
  <rect x="0" y="${H - 1}" width="${W}" height="1" fill="#fff" fill-opacity=".25"/>`);
}

/* ---------- REPO CARDS ---------- */
function repo(name, idx, title, kicker, desc, tags, foot, seed) {
  const W = 440, H = 300;
  const lines = desc.map((l, i) => `<text x="28" y="${146 + i * 20}" font-size="13" class="dim">${esc(l)}</text>`).join("");
  svg(name, W, H, `${title}: ${desc.join(" ")}`, `
  ${aurora(W, H, { seed, gain: 0.85 })}
  ${plate(0, 120, W, H - 120)}
  ${frame(W, H, idx)}
  ${plate(24, 52, kicker.length * 8.2 + 10, 20)}<text x="28" y="66" font-size="11" class="dim" letter-spacing="2">${esc(kicker)}</text>
  ${plate(20, 80, title.length * 23 + 14, 44)}<text x="26" y="114" font-size="38" font-weight="800" letter-spacing="-1.5">${esc(title)}</text>
  ${lines}
  ${chips(28, 212, tags, 10.5)}
  <rect x="0" y="${H - 40}" width="${W}" height="40" fill="#fff"/>
  <text x="28" y="${H - 15}" font-size="12" class="inv" letter-spacing="1">${esc(foot)}</text>
  <text x="${W - 28}" y="${H - 15}" font-size="14" class="inv" text-anchor="end">↗</text>`);
}
repo("repo-taskx", "01 / RUST · TAURI", "TASKX", "ALWAYS-ON-TOP PROJECT PANEL",
  ["One log + one next step per project.", "1.7 MB installer, ~30 MB RAM, native", "Win32 animation, built-in MCP server."],
  ["Rust", "Tauri", "Win32", "MCP"], "github.com/gaderOussama/TaskX", 1);
repo("repo-readerx", "02 / RUST · SECURITY", "READERX", "DESKTOP PDF & EPUB BOOKSHELF",
  ["Content-hash identity, crash-safe saves,", "5-layer EPUB sandbox, Obsidian sync.", "127 Rust + 71 JS tests, zero network."],
  ["Rust", "Tauri 2", "PDF.js", "foliate-js"], "github.com/gaderOussama/readerx", 2);
repo("repo-micromanus", "03 / OPEN SOURCE · LIVE", "MICROMANUS", "DEEP-RESEARCH AI AGENT",
  ["Tool-calling agent: search, fetch, PDF", "reports. BYO keys for 5 LLM providers,", "AES-256 at rest, Stripe credits."],
  ["Next.js", "Supabase", "Stripe", "Agents"], "live demo · github", 3);
repo("repo-githubtrends", "04 / LIVE · DAILY CRON", "GITHUB TRENDS", "AI AGENT TOOLING RADAR",
  ["Tracks rising repos that make agents", "better: Claude skills, MCP servers,", "memory tools. Refreshes every morning."],
  ["TypeScript", "GitHub API", "Actions", "Vercel"], "githubtrends-five.vercel.app", 4);

/* ---------- HIGHLIGHTS ---------- */
{
  const W = 880, H = 210;
  const items = [
    ["AWARD", "Palete AI Creative", "Experience Award", "Tempo · GOMYCODE × NVIDIA", "hackathon, Sep 2026"],
    ["AUDIENCE", "280K+ followers", "grown from zero", "Founder, Sidi Alouane News", "since 2018"],
    ["NOW", "Bud Bud", "accountability buddy", "AI · Telegram · Gemini", "in Tunisian Derja"],
  ];
  const colW = (W - 80) / 3;
  const cols = items.map(([k, a, b, c, d], i) => {
    const x = 40 + i * colW + (i ? 22 : 0);
    return `${i ? `<rect x="${40 + i * colW}" y="70" width="1" height="112" fill="#fff" fill-opacity=".25"/>` : ""}
    <rect x="${x}" y="70" width="${k.length * 7.6 + 14}" height="18" fill="#fff"/><text x="${x + 7}" y="83" font-size="11" class="inv" letter-spacing="1.5">${k}</text>
    <text x="${x}" y="118" font-size="19" font-weight="800">${esc(a)}</text>
    <text x="${x}" y="140" font-size="13">${esc(b)}</text>
    <text x="${x}" y="164" font-size="11.5" class="dim">${esc(c)}</text>
    <text x="${x}" y="181" font-size="11.5" class="dim">${esc(d)}</text>`;
  }).join("");
  svg("highlights", W, H, "Highlights: Palete AI Creative Experience Award (GOMYCODE × NVIDIA hackathon); 280K+ followers grown as founder of Sidi Alouane News; now building Bud Bud.", `
  ${aurora(W, H, { seed: 5, gain: 0.45 })}
  ${plate(0, 40, W, H - 40)}
  ${frame(W, H, "05 / HIGHLIGHTS")}
  ${cols}`);
}

/* ---------- LANGUAGES BAR ---------- */
// Share of code bytes across public repos, notebooks excluded.
// Refreshed weekly by .github/workflows/profile.yml via scripts/update-languages.mjs.
const LANGS = JSON.parse(readFileSync(new URL("../profile/languages.json", import.meta.url), "utf8"));
{
  const W = 880, H = 250;
  const shades = ["#ffffff", "#c9c9c9", "#9a9a9a", "#747474", "#535353", "#3a3a3a", "#2a2a2a", "#1c1c1c"];
  const bx = 40, by = 96, bw = W - 80, bh = 26;
  let x = bx, bar = "";
  LANGS.forEach(([n, p], i) => {
    const w = (bw * p) / 100;
    bar += `<rect x="${x.toFixed(2)}" y="${by}" width="${Math.max(1, w - 2).toFixed(2)}" height="${bh}" fill="${shades[i]}"/>`;
    x += w;
  });
  const legend = LANGS.map(([n, p], i) => {
    const c = i % 4, r = Math.floor(i / 4);
    const lx = 40 + c * ((W - 80) / 4), ly = 160 + r * 34;
    return `<rect x="${lx}" y="${ly - 11}" width="12" height="12" fill="${shades[i]}" stroke="#fff" stroke-opacity=".5"/>
      <text x="${lx + 22}" y="${ly}" font-size="13">${esc(n)}</text><text x="${lx + (W - 80) / 4 - 22}" y="${ly}" font-size="13" class="dim" text-anchor="end">${p.toFixed(1)}%</text>`;
  }).join("");
  svg("languages", W, H, "Languages by share of code: " + LANGS.map(([n, p]) => `${n} ${p}%`).join(", "), `
  ${aurora(W, H, { seed: 6, gain: 0.4 })}
  ${plate(0, 40, W, H - 40)}
  ${frame(W, H, "06 / LANGUAGES")}
  <text x="40" y="70" font-size="22" font-weight="800">MOST USED, MOST TO LEAST</text>
  <text x="${W - 40}" y="70" font-size="11" class="dim" text-anchor="end" letter-spacing="1">BY BYTES ACROSS PUBLIC REPOS</text>
  <rect x="${bx - 4}" y="${by - 4}" width="${bw + 8}" height="${bh + 8}" fill="none" stroke="#fff" stroke-opacity=".5"/>
  ${bar}
  ${legend}`);
}

/* ---------- STACK ---------- */
{
  const W = 880, H = 330;
  const rows = [
    ["BUILD", ["TypeScript", "Next.js", "React", "Node.js", "Python", "FastAPI", "Rust", "Tauri", "Tailwind"]],
    ["DATA / INFRA", ["PostgreSQL", "Supabase", "Redis", "Convex", "Docker", "Vercel", "Grafana", "Git"]],
    ["AI / AGENTS", ["RAG", "pgvector", "Agent systems", "Tool calling", "MCP", "Multi-provider LLMs"]],
    ["ML", ["PyTorch", "Hugging Face", "XGBoost", "Random Forest", "CNNs", "RNNs / LSTMs", "Transformers"]],
    ["INTEGRATIONS", ["Stripe", "Twilio", "Telegram", "Gemini", "Whisper"]],
    ["AI TOOLS", ["Claude Code", "Codex", "Trae", "Kimi", "GLM"]],
  ];
  const body = rows.map(([k, v], i) => {
    const y = 92 + i * 38;
    return `<text x="40" y="${y + 15}" font-size="12" class="dim" letter-spacing="2">${k}</text>${chips(170, y, v, 11)}`;
  }).join("");
  svg("stack", W, H, "Stack: " + rows.map(([k, v]) => `${k}: ${v.join(", ")}`).join("; "), `
  ${aurora(W, H, { seed: 7, gain: 0.4 })}
  ${plate(0, 40, W, H - 40)}
  ${frame(W, H, "07 / STACK")}
  <text x="40" y="66" font-size="22" font-weight="800">WHAT I BUILD WITH</text>
  <text x="${W - 40}" y="66" font-size="11" class="dim" text-anchor="end" letter-spacing="1">MEANS, NOT IDENTITY</text>
  ${body}`);
}

/* ---------- SOCIAL BUTTONS ---------- */
[["portfolio", "PORTFOLIO"], ["github", "GITHUB"], ["linkedin", "LINKEDIN"], ["email", "EMAIL"]].forEach(([id, label]) => {
  const W = 220, H = 64;
  svg(`link-${id}`, W, H, label, `
  <rect width="${W}" height="${H}" fill="#000"/>
  <rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" fill="none" stroke="#fff" stroke-opacity=".4"/>
  <rect x="0" y="0" width="6" height="${H}" fill="#fff"/>
  <text x="24" y="38" font-size="15" letter-spacing="2">${label}</text>
  <text x="${W - 22}" y="38" font-size="15" text-anchor="end" class="dim">↗</text>`);
});

/* ---------- SIGNATURE ---------- */
{
  const W = 880, H = 170;
  svg("signature", W, H, "NorthStar — a reminder of the person I'm working to become. Oussama Gader.", `
  ${aurora(W, H, { seed: 9, gain: 0.55, cell: 8 })}
  ${plate(0, 100, W, H - 100)}
  <rect x="40" y="70" width="${W / 2 - 110}" height="1" fill="#fff" fill-opacity=".35"/>
  <rect x="${W / 2 + 70}" y="70" width="${W / 2 - 110}" height="1" fill="#fff" fill-opacity=".35"/>
  <g class="glow">${northStar(W / 2, 70, 54)}</g>
  <text x="${W / 2}" y="140" font-size="11" class="dim" text-anchor="middle" letter-spacing="3">NORTHSTAR — A REMINDER OF THE PERSON I'M WORKING TO BECOME</text>
  <text x="${W / 2}" y="160" font-size="11" class="mute" text-anchor="middle" letter-spacing="3">— OUSSAMA GADER</text>`);
}

console.log("profile svgs written");
