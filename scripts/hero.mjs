// Profile hero: a distant galaxy and the North Star. The intro plays once, then stays calm.
// Writes profile/hero-dark.svg and profile/hero-light.svg, each inside a flat, sharp-edged panel.
// Run: npm ci && node scripts/hero.mjs
import opentype from "opentype.js";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const FONT_DIR = ROOT + "node_modules/geist/dist/fonts/geist-sans/";
const load = (f) => { const b = readFileSync(FONT_DIR + f); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const fonts = {
  medium: load("Geist-Medium.ttf"),
  semibold: load("Geist-SemiBold.ttf"),
  regular: load("Geist-Regular.ttf"),
};
const OUT = ROOT + "profile/";
mkdirSync(OUT, { recursive: true });

const W = 1200, H = 720, CX = W / 2;
const T = 6.6; // intro length in seconds

const THEMES = {
  dark: { ink: "#ffffff", sub: "#7a7a7a", faint: "#8f8f8f", star: "#ffffff", core: "#f4e2bf", coreA: 0.55, dust: 1, line: "#ffffff" },
  light: { ink: "#111111", sub: "#9a9a9a", faint: "#6b6b6b", star: "#111111", core: "#b8925a", coreA: 0.22, dust: 0.9, line: "#111111" },
};

/* ---------- helpers ---------- */
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const gauss = (r) => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());

function text(str, { size, weight = "medium", x = CX, y, anchor = "middle", ls = 0, fill, cls = "", opacity }) {
  const f = fonts[weight];
  let width = 0;
  const glyphs = f.stringToGlyphs(str);
  glyphs.forEach((g, i) => { width += g.advanceWidth * (size / f.unitsPerEm) + (i < glyphs.length - 1 ? ls : 0); });
  let cx = anchor === "middle" ? x - width / 2 : anchor === "end" ? x - width : x;
  let d = "";
  glyphs.forEach((g) => {
    d += g.getPath(cx, y, size).toPathData(1);
    cx += g.advanceWidth * (size / f.unitsPerEm) + ls;
  });
  return `<path class="${cls}" fill="${fill}"${opacity != null ? ` opacity="${opacity}"` : ""} d="${d}"/>`;
}

// keyframes from [time(s), css] pairs over the intro length T
let kfCss = "";
function seq(name, frames, { ease = "cubic-bezier(.22,.61,.36,1)" } = {}) {
  const body = frames.map(([t, css]) => `${((t / T) * 100).toFixed(2)}%{${css}}`).join("");
  kfCss += `@keyframes ${name}{${body}}.${name}{animation:${name} ${T}s ${ease} both}`;
  return name;
}

function starfield(n, seed, th, { twinkle = true, avoid } = {}) {
  const r = rng(seed);
  const groups = [[], [], [], []];
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H;
    if (avoid && avoid(x, y)) continue;
    const s = r() < 0.08 ? 1.3 + r() * 0.6 : 0.5 + r() * 0.7;
    const o = (0.18 + r() * 0.55) * th.dust;
    groups[i % 4].push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s.toFixed(2)}" fill-opacity="${o.toFixed(2)}"/>`);
  }
  return `<g class="sf" fill="${th.star}">${groups.map((g, i) => `<g class="${twinkle && i ? "tw" + i : ""}">${g.join("")}</g>`).join("")}</g>`;
}

// spiral galaxy particles centred on 0,0 (radius R)
function spiral(n, R, seed, th, { arms = 2, wind = 3.1, spread = 0.32, thickness = 1 } = {}) {
  const r = rng(seed);
  let dots = "";
  for (let i = 0; i < n; i++) {
    const t = Math.pow(r(), 0.7);
    const rad = t * R;
    const arm = i % arms;
    const theta = (arm * 2 * Math.PI) / arms + t * wind * Math.PI + gauss(r) * spread * (1 - t * 0.4);
    const jitter = gauss(r) * R * 0.035 * thickness;
    const x = rad * Math.cos(theta) + jitter, y = rad * Math.sin(theta) + gauss(r) * R * 0.035 * thickness;
    const near = 1 - t;
    const s = 0.45 + r() * 0.9 + near * 0.8;
    const o = Math.min(1, (0.25 + near * 0.6 + r() * 0.3)) * th.dust;
    dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s.toFixed(2)}" fill-opacity="${o.toFixed(2)}"/>`;
  }
  // haze
  for (let i = 0; i < n * 0.25; i++) {
    const rad = Math.abs(gauss(r)) * R * 0.45;
    const a = r() * Math.PI * 2;
    dots += `<circle cx="${(rad * Math.cos(a)).toFixed(1)}" cy="${(rad * Math.sin(a)).toFixed(1)}" r="${(0.4 + r() * 0.6).toFixed(2)}" fill-opacity="${((0.3 + r() * 0.4) * th.dust).toFixed(2)}"/>`;
  }
  return `<g fill="${th.star}">${dots}</g>`;
}

function core(id, rx, ry, th, strength = 1) {
  return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${th.core}" stop-opacity="${(th.coreA * strength).toFixed(2)}"/><stop offset=".35" stop-color="${th.core}" stop-opacity="${(th.coreA * 0.35 * strength).toFixed(2)}"/><stop offset="1" stop-color="${th.core}" stop-opacity="0"/></radialGradient></defs>
  <ellipse rx="${rx}" ry="${ry}" fill="url(#${id})"/>`;
}

// North Star mark (as on the portfolio): sharp 4-point star, crosshair, faint ring, Little Dipper trail
function northStar(th, { size = 22, trail = true, ring = true } = {}) {
  const s = size, w = s * 0.2;
  const star = `M0 ${-s} L${w} ${-w} L${s} 0 L${w} ${w} L0 ${s} L${-w} ${w} L${-s} 0 L${-w} ${-w}Z`;
  const trailPts = [[22, 24], [38, 38], [58, 42], [66, 52]];
  const trailSvg = trail
    ? `<g class="trail"><path d="M6 7 ${trailPts.map(([x, y]) => `L${x} ${y}`).join(" ")}" fill="none" stroke="${th.line}" stroke-opacity=".35" stroke-width=".8" stroke-dasharray="2 3"/>${trailPts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === 3 ? 1.6 : 1.2}" fill="${th.star}" fill-opacity=".7"/>`).join("")}</g>`
    : "";
  return `<g class="cross"><path d="M0 ${-s * 2.4}V${s * 2.4}M${-s * 2.4} 0H${s * 2.4}" stroke="${th.line}" stroke-opacity=".3" stroke-width="1"/>${ring ? `<circle r="${s * 1.25}" fill="none" stroke="${th.line}" stroke-opacity=".12" stroke-width=".8"/>` : ""}</g>
  <circle class="flare" r="${s * 3.2}" fill="url(#flare)"/>
  <path class="nstar" d="${star}" fill="${th.star}"/>
  ${trailSvg}`;
}

/* ---------- shared intro text + final headline ---------- */
function introAndHeadline(th, { introY = 340, headY = 360, starY = 182, eyebrow = "Oussama Gader  ·  Monastir, Tunisia" } = {}) {
  seq("l1", [[0, "opacity:0;transform:translateY(10px)"], [0.5, "opacity:0;transform:translateY(10px)"], [1.3, "opacity:1;transform:none"], [2.0, "opacity:1"], [2.6, "opacity:.42"], [3.7, "opacity:.42;transform:none"], [4.3, "opacity:0;transform:translateY(-8px)"], [T, "opacity:0"]]);
  seq("l2", [[0, "opacity:0;transform:translateY(10px)"], [1.9, "opacity:0;transform:translateY(10px)"], [2.7, "opacity:1;transform:none"], [3.8, "opacity:1;transform:none"], [4.4, "opacity:0;transform:translateY(-8px)"], [T, "opacity:0"]]);
  seq("eb", [[0, "opacity:0;transform:translateY(8px)"], [5.0, "opacity:0;transform:translateY(8px)"], [5.7, "opacity:1;transform:none"], [T, "opacity:1;transform:none"]]);
  seq("h1", [[0, "opacity:0;transform:translateY(12px)"], [5.15, "opacity:0;transform:translateY(12px)"], [5.95, "opacity:1;transform:none"], [T, "opacity:1;transform:none"]]);
  seq("h2", [[0, "opacity:0;transform:translateY(12px)"], [5.35, "opacity:0;transform:translateY(12px)"], [6.15, "opacity:1;transform:none"], [T, "opacity:1;transform:none"]]);
  seq("st", [[0, "opacity:0;transform:scale(0) rotate(-45deg)"], [4.35, "opacity:0;transform:scale(0) rotate(-45deg)"], [4.85, "opacity:1;transform:scale(1.45) rotate(0)"], [5.4, "opacity:1;transform:scale(1)"], [T, "opacity:1;transform:scale(1)"]]);
  seq("fl", [[0, "opacity:0;transform:scale(.2)"], [4.4, "opacity:0;transform:scale(.2)"], [4.9, "opacity:1;transform:scale(1.6)"], [5.8, "opacity:.45;transform:scale(1)"], [T, "opacity:.45;transform:scale(1)"]]);
  seq("cr", [[0, "opacity:0;transform:scale(.6)"], [4.8, "opacity:0;transform:scale(.6)"], [5.6, "opacity:1;transform:none"], [T, "opacity:1;transform:none"]]);
  seq("tr", [[0, "opacity:0"], [5.4, "opacity:0"], [6.2, "opacity:1"], [T, "opacity:1"]]);

  const l1 = text("The path isn't always clear.", { size: 50, weight: "semibold", y: introY, fill: th.ink, cls: "l1", ls: -1.2 });
  const l2 = text("The destination is.", { size: 50, weight: "semibold", y: introY + 66, fill: th.ink, cls: "l2", ls: -1.2 });
  const eb = text(eyebrow, { size: 21, weight: "regular", y: headY - 76, fill: th.faint, cls: "eb", ls: 0.2 });
  const h1 = text("I love to build, use AI,", { size: 62, weight: "semibold", y: headY, fill: th.ink, cls: "h1", ls: -1.8 });
  const h2 = text("and make an impact.", { size: 62, weight: "semibold", y: headY + 70, fill: th.sub, cls: "h2", ls: -1.8 });
  return { l1, l2, eb, h1, h2, star: `<g transform="translate(${CX} ${starY})"><g class="starwrap">${northStar(th)}</g></g>` };
}

function commonCss(th) {
  return `<style>
  .tw1{animation:tw 4.2s ease-in-out ${T}s infinite alternate}
  .tw2{animation:tw 5.6s ease-in-out ${T + 1.3}s infinite alternate}
  .tw3{animation:tw 3.4s ease-in-out ${T + 2.1}s infinite alternate}
  @keyframes tw{to{opacity:.25}}
  .l1,.l2,.eb,.h1,.h2,.nstar,.flare,.cross,.trail{transform-box:fill-box;transform-origin:center}
  .nstar{animation:st ${T}s cubic-bezier(.22,.61,.36,1) both}
  .flare{animation:fl ${T}s ease-out both, br 5s ease-in-out ${T}s infinite alternate}
  .cross{animation:cr ${T}s ease-out both}
  .trail{animation:tr ${T}s ease-out both}
  @keyframes br{from{opacity:.45}to{opacity:.2}}
  ${kfCss}
  @media (prefers-reduced-motion:reduce){*{animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important}}
</style>`;
}

function flareDef(th) {
  return `<defs><radialGradient id="flare"><stop offset="0" stop-color="${th.star}" stop-opacity="${th === THEMES.dark ? 0.55 : 0.18}"/><stop offset=".3" stop-color="${th.star}" stop-opacity="${th === THEMES.dark ? 0.12 : 0.05}"/><stop offset="1" stop-color="${th.star}" stop-opacity="0"/></radialGradient></defs>`;
}

function svg(name, theme, title, body) {
  const th = THEMES[theme];
  const inner = `${commonCss(th)}${flareDef(th)}${body}`;
  // Flat, sharp-edged panel with a hairline edge: pitch black in dark theme, white in light theme.
  const base = theme === "dark" ? "#000000" : "#ffffff", hair = theme === "dark" ? "#f5f5f7" : "#1d1d1f";
  // The hero is 1200 wide but shown at the 880 width of the other panels: scale inset and border to match.
  const k = W / 880, m = 8 * k, sw = +(1 * k).toFixed(2), e = m + sw / 2;
  const content = `<defs><clipPath id="hp"><rect x="${m}" y="${m}" width="${W - 2 * m}" height="${H - 2 * m}"/></clipPath></defs><rect width="${W}" height="${H}" fill="${base}"/><g clip-path="url(#hp)">${inner}</g><rect x="${e.toFixed(2)}" y="${e.toFixed(2)}" width="${(W - 2 * e).toFixed(2)}" height="${(H - 2 * e).toFixed(2)}" fill="none" stroke="${hair}" stroke-width="${sw}"/>`;
  writeFileSync(`${OUT}${name}-${theme}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}"><title>${title}</title>${content}</svg>\n`);
  kfCss = "";
}

const TITLE = "Oussama Gader. The path isn't always clear. The destination is. I love to build, use AI, and make an impact.";

/* ============ V6 · Distant: a small, far galaxy in lots of empty space; the star leads ============ */
function v6(theme) {
  const th = THEMES[theme];
  const t = introAndHeadline(th, { starY: 196 });
  seq("gx", [[0, "opacity:0;transform:scale(.5)"], [2.2, "opacity:1;transform:scale(1)"], [4.0, "opacity:1;transform:scale(1)"], [5.3, "opacity:.55;transform:scale(.8) translate(470px,-230px)"], [T, "opacity:.55;transform:scale(.8) translate(470px,-230px)"]]);
  const body = `${starfield(90, 41, th)}
  <g transform="translate(${CX} 360)"><g class="gx"><g transform="rotate(-28) scale(1 .45)"><g class="spin">${core("c6", 80, 80, th, 1.4)}${spiral(1100, 210, 21, th)}</g></g></g></g>
  ${t.l1}${t.l2}${t.star}${t.eb}${t.h1}${t.h2}
  <style>.gx{transform-origin:0 0}.spin{animation:spin 220s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}</style>`;
  svg("hero", theme, TITLE, body);
}

for (const theme of ["dark", "light"]) v6(theme);
console.log("hero written");
