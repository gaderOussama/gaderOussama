// Generates the monochrome aurora SVG cards used by README.md.
// Run: node scripts/build-profile.mjs
import { writeFileSync, mkdirSync } from "node:fs";

const OUT = new URL("../profile/", import.meta.url);
mkdirSync(OUT, { recursive: true });

const FONT = `ui-monospace,'JetBrains Mono','SF Mono',Menlo,Consolas,'Liberation Mono',monospace`;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Black & white aurora: blurred grey ribbons drifting over pure black, with film grain.
function aurora(id, w, h, intensity = 1) {
  const r = (n) => Math.round(n);
  return `
  <defs>
    <filter id="blur-${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${r(h * 0.09)}"/></filter>
    <filter id="grain-${id}"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .07 0"/></filter>
    <linearGradient id="fade-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".85"/></linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="#000"/>
  <g filter="url(#blur-${id})" opacity="${intensity}">
    <path class="a1" fill="#fff" fill-opacity=".55" d="M${-w * 0.1} ${h * 0.35} C ${w * 0.2} ${h * 0.05}, ${w * 0.45} ${h * 0.55}, ${w * 0.75} ${h * 0.2} S ${w * 1.1} ${h * 0.1}, ${w * 1.1} ${h * 0.25} L ${w * 1.1} ${h * 0.42} C ${w * 0.8} ${h * 0.4}, ${w * 0.5} ${h * 0.75}, ${w * 0.2} ${h * 0.45} S ${-w * 0.1} ${h * 0.55}, ${-w * 0.1} ${h * 0.5} Z"/>
    <path class="a2" fill="#bdbdbd" fill-opacity=".45" d="M${-w * 0.1} ${h * 0.7} C ${w * 0.25} ${h * 0.45}, ${w * 0.55} ${h * 0.95}, ${w * 0.85} ${h * 0.55} S ${w * 1.1} ${h * 0.5}, ${w * 1.1} ${h * 0.6} L ${w * 1.1} ${h * 0.72} C ${w * 0.8} ${h * 0.75}, ${w * 0.5} ${h * 1.05}, ${w * 0.15} ${h * 0.82} Z"/>
    <ellipse class="a3" cx="${w * 0.78}" cy="${h * 0.15}" rx="${w * 0.18}" ry="${h * 0.12}" fill="#fff" fill-opacity=".35"/>
  </g>
  <rect width="${w}" height="${h}" fill="url(#fade-${id})"/>
  <rect width="${w}" height="${h}" filter="url(#grain-${id})"/>`;
}

const style = `<style>
  text{font-family:${FONT};fill:#fff}
  .dim{fill:#8a8a8a}.mute{fill:#5a5a5a}.inv{fill:#000}
  .a1{animation:d1 14s ease-in-out infinite alternate}
  .a2{animation:d2 18s ease-in-out infinite alternate}
  .a3{animation:d3 11s ease-in-out infinite alternate}
  @keyframes d1{from{transform:translateX(-4%)}to{transform:translateX(5%) translateY(3%)}}
  @keyframes d2{from{transform:translateX(5%)}to{transform:translateX(-5%) translateY(-4%)}}
  @keyframes d3{from{transform:translate(0,0)}to{transform:translate(-12%,8%)}}
  .glow{animation:g 4s ease-in-out infinite;transform-origin:center;transform-box:fill-box}@keyframes g{0%,100%{opacity:1}50%{opacity:.7}}
  .blink{animation:b 1.1s steps(1) infinite}@keyframes b{50%{opacity:0}}
  @media (prefers-reduced-motion:reduce){.a1,.a2,.a3,.glow{animation:g 4s ease-in-out infinite;transform-origin:center;transform-box:fill-box}@keyframes g{0%,100%{opacity:1}50%{opacity:.7}}
  .blink{animation:none}}
</style>`;

// Sharp frame: 1px hairline border + square corner ticks.
function frame(w, h, label) {
  const t = 14, m = 0.5;
  const ticks = [
    [m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1],
  ].map(([x, y, dx, dy]) => `<path d="M${x} ${y + dy * t}V${y}H${x + dx * t}" stroke="#fff" stroke-width="2" fill="none"/>`).join("");
  const lab = label
    ? `<rect x="24" y="0" width="${label.length * 7.4 + 16}" height="18" fill="#fff"/><text x="32" y="13" font-size="11" class="inv" letter-spacing="1">${esc(label)}</text>`
    : "";
  return `<rect x="${m}" y="${m}" width="${w - 1}" height="${h - 1}" fill="none" stroke="#fff" stroke-opacity=".22"/>${ticks}${lab}${northStar(w - 32, 30, 11)}`;
}

// Signature: the north star — 8 rays, long vertical axis, razor-thin waist.
function northStar(cx, cy, R, cls = "") {
  const pt = (a, r) => `${(cx + Math.sin(a) * r).toFixed(2)},${(cy - Math.cos(a) * r).toFixed(2)}`;
  const rays = [R, R * 0.62, R * 0.34, R * 0.62, R, R * 0.62, R * 0.34, R * 0.62];
  const lens = [R, R * 0.34, R * 0.62, R * 0.34, R * 0.78, R * 0.34, R * 0.62, R * 0.34];
  const w = R * 0.07;
  let d = "";
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    d += (i ? "L" : "M") + pt(a, lens[i]) + "L" + pt(a + Math.PI / 8, w);
  }
  return `<path class="${cls}" d="${d}Z" fill="#fff"/>`;
}

const svg = (name, w, h, title, body) =>
  writeFileSync(new URL(`${name}.svg`, OUT),
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>${style}${body}</svg>\n`);

const chips = (x, y, items, size = 11) => {
  let cx = x, out = "";
  for (const it of items) {
    const cw = it.length * size * 0.61 + 16;
    out += `<rect x="${cx}" y="${y}" width="${cw}" height="22" fill="none" stroke="#fff" stroke-opacity=".35"/><text x="${cx + 8}" y="${y + 15}" font-size="${size}">${esc(it)}</text>`;
    cx += cw + 6;
  }
  return out;
};

/* ---------- HEADER ---------- */
{
  const W = 880, H = 440;
  svg("header", W, H, "Oussama Gader — AI Engineer, Full-Stack Developer, Product Builder. I build things I wish existed.", `
  ${aurora("h", W, H)}
  ${frame(W, H, "~/gaderOussama")}
  <text x="40" y="58" font-size="12" class="dim" letter-spacing="2">TUNISIA · OPEN TO REMOTE &amp; RELOCATION</text>
  <text x="${W - 40}" y="58" font-size="12" text-anchor="end" letter-spacing="2"><tspan class="dim">STATUS </tspan>■ SHIPPING</text>

  <text x="36" y="190" font-size="92" font-weight="800" letter-spacing="-4">OUSSAMA</text>
  <text x="36" y="282" font-size="92" font-weight="800" letter-spacing="-4">GADER<tspan class="blink">_</tspan></text>
  <g class="glow">${northStar(W - 150, 180, 86)}</g>
  <text x="${W - 150}" y="${180 + 112}" font-size="10" class="dim" text-anchor="middle" letter-spacing="3">NORTH STAR</text>

  <rect x="40" y="306" width="${W - 80}" height="1" fill="#fff" fill-opacity=".3"/>
  <text x="40" y="336" font-size="15" letter-spacing="1.5">AI ENGINEER <tspan class="mute">/</tspan> FULL-STACK DEVELOPER <tspan class="mute">/</tspan> PRODUCT BUILDER</text>
  <text x="40" y="364" font-size="14" class="dim">&gt; I build things I wish existed.</text>

  <rect x="40" y="384" width="${W - 80}" height="30" fill="#fff"/>
  <text x="54" y="404" font-size="13" class="inv" letter-spacing="1">idea  →  code  →  product  →  real users</text>
  <text x="${W - 54}" y="404" font-size="13" class="inv" text-anchor="end" letter-spacing="1">NOW: BUD BUD</text>`);
}

/* ---------- PROJECT CARDS ---------- */
function project(name, idx, title, kicker, desc, tags, foot) {
  const W = 440, H = 300;
  const lines = desc.map((l, i) => `<text x="28" y="${150 + i * 20}" font-size="13" class="dim">${esc(l)}</text>`).join("");
  svg(name, W, H, `${title}: ${desc.join(" ")}`, `
  ${aurora(name, W, H, 0.75)}
  ${frame(W, H, idx)}
  <text x="28" y="66" font-size="11" class="dim" letter-spacing="2">${esc(kicker)}</text>
  <text x="26" y="114" font-size="38" font-weight="800" letter-spacing="-1.5">${esc(title)}</text>
  ${lines}
  ${chips(28, 210, tags, 10.5)}
  <rect x="0" y="${H - 40}" width="${W}" height="40" fill="#fff"/>
  <text x="28" y="${H - 15}" font-size="12" class="inv" letter-spacing="1">${esc(foot)}</text>
  <text x="${W - 28}" y="${H - 15}" font-size="14" class="inv" text-anchor="end">↗</text>`);
}
project("project-budbud", "01 / NOW BUILDING", "BUD BUD", "AI COMPANION",
  ["Not an assistant — a buddy.", "Natural conversation, personality,", "memory and everyday life. 0 → launch."],
  ["LLMs", "Memory", "Telegram", "Product"], "budbud.me");
project("project-micromanus", "02 / OPEN SOURCE", "MICROMANUS", "DEEP-RESEARCH AGENT",
  ["Bring your own LLM key. Tool-calling", "agent loop with a per-chat cost &", "usage dashboard."],
  ["Agents", "Tool use", "Next.js", "TypeScript"], "live demo · github");

/* ---------- SHIPPED @ KWEEKTECH ---------- */
{
  const W = 880, H = 250;
  const items = [
    ["KWEEKSERV", "HORECA platform", ["QR ordering, kitchen", "management, waiter tools", "&amp; business dashboards"]],
    ["SMARTAVIS", "QR / NFC experience", ["Digital experience for", "businesses and their", "customers"]],
    ["FIRST CLASS", "Rent-a-car platform", ["Multilingual, built for", "SEO and online", "acquisition"]],
  ];
  const colW = (W - 80) / 3;
  const cols = items.map(([t, k, d], i) => {
    const x = 40 + i * colW;
    return `${i ? `<rect x="${x}" y="96" width="1" height="124" fill="#fff" fill-opacity=".2"/>` : ""}
    <text x="${x + (i ? 20 : 0)}" y="122" font-size="11" class="mute">0${i + 1}</text>
    <text x="${x + (i ? 20 : 0)}" y="148" font-size="20" font-weight="800" letter-spacing="-.5">${t}</text>
    <text x="${x + (i ? 20 : 0)}" y="170" font-size="12">${k}</text>
    ${d.map((l, j) => `<text x="${x + (i ? 20 : 0)}" y="${192 + j * 16}" font-size="11.5" class="dim">${l}</text>`).join("")}`;
  }).join("");
  svg("shipped", W, H, "Co-Founder & Tech Lead at Kweektech, Oct 2025 – Aug 2026: shipped KweekServ, SMARTAVIS and First Class Rent A Car", `
  ${aurora("s", W, H, 0.5)}
  ${frame(W, H, "03 / SHIPPED")}
  <text x="40" y="62" font-size="22" font-weight="800">4 PRODUCTS IN PRODUCTION</text>
  <text x="${W - 40}" y="62" font-size="12" class="dim" text-anchor="end" letter-spacing="1">CO-FOUNDER &amp; TECH LEAD @ KWEEKTECH · OCT 2025 – AUG 2026</text>
  <rect x="40" y="78" width="${W - 80}" height="1" fill="#fff" fill-opacity=".3"/>
  ${cols}`);
}

/* ---------- STACK ---------- */
{
  const W = 880, H = 270;
  const rows = [
    ["AI / ML", ["Python", "LLMs", "RAG", "AI Agents", "TensorFlow", "Scikit-learn"]],
    ["SOFTWARE", ["TypeScript", "React", "Next.js", "Node.js", "tRPC", "React Query", "Zustand", "Tailwind"]],
    ["DATA", ["PostgreSQL", "Supabase / pgvector", "MongoDB", "GraphQL", "Pandas", "NumPy"]],
    ["INFRA", ["Docker", "Vercel", "Railway", "Hetzner", "AWS"]],
  ];
  const body = rows.map(([k, v], i) => {
    const y = 92 + i * 42;
    return `<text x="40" y="${y + 15}" font-size="12" class="dim" letter-spacing="2">${k}</text>${chips(170, y, v, 11)}`;
  }).join("");
  svg("stack", W, H, "Stack: " + rows.map(([k, v]) => `${k}: ${v.join(", ")}`).join("; "), `
  ${aurora("k", W, H, 0.4)}
  ${frame(W, H, "04 / STACK")}
  <text x="40" y="62" font-size="22" font-weight="800">WHAT I WORK WITH</text>
  <rect x="40" y="76" width="${W - 80}" height="1" fill="#fff" fill-opacity=".3"/>
  ${body}`);
}

/* ---------- LOOP / APPROACH ---------- */
{
  const W = 880, H = 230;
  const steps = ["BUILD", "SHIP", "LEARN", "IMPROVE", "REPEAT"];
  const sw = (W - 80 - 4 * 24) / 5;
  const boxes = steps.map((s, i) => {
    const x = 40 + i * (sw + 24);
    const filled = i === 1;
    return `<rect x="${x}" y="150" width="${sw}" height="44" ${filled ? 'fill="#fff"' : 'fill="#000" stroke="#fff"'}/>
      <text x="${x + sw / 2}" y="177" font-size="14" font-weight="700" text-anchor="middle" letter-spacing="2" ${filled ? 'class="inv"' : ""}>${s}</text>
      ${i < 4 ? `<text x="${x + sw + 12}" y="177" font-size="14" text-anchor="middle" class="dim">→</text>` : ""}`;
  }).join("");
  svg("loop", W, H, "Approach: Build, Ship, Learn, Improve, Repeat. One finished thing is worth more than ten unfinished ideas.", `
  ${aurora("l", W, H, 0.45)}
  ${frame(W, H, "05 / APPROACH")}
  <text x="40" y="66" font-size="13" class="mute"><tspan text-decoration="line-through">idea → overthink → plan → start → new idea → abandon</tspan></text>
  <text x="40" y="104" font-size="26" font-weight="800">One finished thing &gt; ten unfinished ideas.</text>
  <text x="40" y="130" font-size="12" class="dim">Learning now: LLM engineering · agents &amp; tool use · production AI · system design · AppSec (HackerOne)</text>
  ${boxes}`);
}

/* ---------- SIGNATURE ---------- */
{
  const W = 880, H = 150;
  svg("signature", W, H, "Signed with the north star — Oussama Gader", `
  ${aurora("sig", W, H, 0.35)}
  <rect x="40" y="75" width="${W / 2 - 110}" height="1" fill="#fff" fill-opacity=".3"/>
  <rect x="${W / 2 + 70}" y="75" width="${W / 2 - 110}" height="1" fill="#fff" fill-opacity=".3"/>
  <g class="glow">${northStar(W / 2, 75, 52)}</g>
  <text x="40" y="112" font-size="11" class="dim" letter-spacing="3">BUILD · SHIP · LEARN · REPEAT</text>
  <text x="${W - 40}" y="112" font-size="11" class="dim" text-anchor="end" letter-spacing="3">— OUSSAMA GADER</text>`);
}

/* ---------- LINK BUTTONS ---------- */
const links = ["budbud", "micromanus", "github", "linkedin"];
links.forEach((l, i) => {
  const W = 220, H = 64;
  svg(`link-${l}`, W, H, l, `
  <rect width="${W}" height="${H}" fill="#000"/>
  <rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" fill="none" stroke="#fff" stroke-opacity=".35"/>
  <rect x="0" y="0" width="6" height="${H}" fill="#fff"/>
  <text x="24" y="38" font-size="15" letter-spacing="2">${l.toUpperCase()}</text>
  <text x="${W - 22}" y="38" font-size="15" text-anchor="end" class="dim">↗</text>`);
});
console.log("profile svgs written");
