#!/usr/bin/env node
// Builds every SVG in assets/: English and French, GitHub dark and light themes.
//   node scripts/build.mjs        (Node 20+, no dependencies, no network)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
mkdirSync(new URL('assets/', root), { recursive: true });
const save = (name, svg) => writeFileSync(new URL(`assets/${name}`, root), svg);

const THEMES = {
  dark: {
    bg1: '#0b0f14', bg2: '#111923', border: '#202b38', dot: '#1b2531', text: '#e6edf3', muted: '#8b949e',
    mint: '#5fe3c1', ember: '#ff8a4c', gold: '#ffcf6b', glow: 0.26, shadow: 0.55, shine: 0.9, title: ['#ffffff', '#93a1b1'],
  },
  light: {
    bg1: '#ffffff', bg2: '#f3f6f9', border: '#d5dce3', dot: '#e3e8ee', text: '#1f2328', muted: '#59636e',
    mint: '#0b9a78', ember: '#e0561c', gold: '#c98400', glow: 0.14, shadow: 0.2, shine: 0.85, title: ['#1f2328', '#5a6573'],
  },
};
// The terminal stays dark in both themes, like a real one.
const TERM = { bg: '#0d1218', bar: '#151d27', stroke: '#26323f', text: '#d6dde5', muted: '#6e7a87', mint: '#5fe3c1', gold: '#ffcf6b', ember: '#ff8a4c' };

const MONO = `J,ui-monospace,'SF Mono','Cascadia Code',Menlo,Consolas,'DejaVu Sans Mono',monospace`;
const SANS = `-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif`;
const REDUCED = '@media (prefers-reduced-motion:reduce){*{animation:none!important}}';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const len = (s) => [...s].length;
const f = (n) => +n.toFixed(2);

// Fonts can't be fetched from inside an <img> SVG, so the header and the flagship carry theirs (JetBrains Mono, OFL).
const font = (file, weight) =>
  `@font-face{font-family:J;font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(new URL(`scripts/fonts/${file}`, root)).toString('base64')}) format('woff2')}`;
const fonts = () => font('jbm-400.woff2', 400) + font('jbm-800.woff2', 800);

function prng(seed) { // mulberry32: same embers on every build, so unchanged files stay unchanged in git
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const svg = (w, h, label, style, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
<title>${esc(label)}</title>
<style>${style}${REDUCED}</style>
${body}
</svg>
`;

// Rounded panel with a soft diagonal gradient; everything drawn after it is clipped to its corners.
const panel = (t, w, h, r = 20) => `<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.bg1}"/><stop offset="1" stop-color="${t.bg2}"/></linearGradient>
<clipPath id="clip"><rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="${r}"/></clipPath>
</defs>
<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="${r}" fill="url(#bg)" stroke="${t.border}"/>`;

const dots = (t, w, h, cx, cy) => `<defs>
<pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="${t.dot}"/></pattern>
<radialGradient id="fadeG" cx="${cx}" cy="${cy}" r=".7"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<mask id="fade"><rect width="${w}" height="${h}" fill="url(#fadeG)"/></mask>
</defs>
<rect width="${w}" height="${h}" fill="url(#dots)" mask="url(#fade)"/>`;

const glow = (t, w, h, cx, cy, r, color = t.ember) => `<defs><radialGradient id="glow" cx="${cx}" cy="${cy}" r="${r}">
<stop offset="0" stop-color="${color}" stop-opacity="${t.glow}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs>
<rect width="${w}" height="${h}" fill="url(#glow)" class="breathe"/>`;

function embers(t, w, h, count, seed) {
  const rnd = prng(seed);
  let css = '', out = '';
  for (let i = 0; i < count; i++) {
    const x = 30 + rnd() * (w - 60), r = 0.9 + rnd() * 2.1, dur = 6 + rnd() * 6, delay = -rnd() * dur;
    const dx = (rnd() - 0.5) * 90, rise = h * 0.55 + rnd() * h * 0.4, o = f(0.3 + rnd() * 0.55);
    const fill = rnd() < 0.72 ? t.ember : rnd() < 0.6 ? t.gold : t.mint;
    css += `@keyframes e${i}{0%{transform:translate(0,0);opacity:0}15%,70%{opacity:${o}}100%{transform:translate(${f(dx)}px,-${f(rise)}px);opacity:0}}`;
    out += `<circle cx="${f(x)}" cy="${h + 6}" r="${f(r)}" fill="${fill}" style="opacity:0;animation:e${i} ${f(dur)}s linear ${f(delay)}s infinite"/>`;
  }
  return { css, out };
}

// ---------------------------------------------------------------- words, in both languages

const row = (step, task, status, color = TERM.mint) => [[step.padEnd(10), TERM.muted], [task.padEnd(22), TERM.text], [status, color]];
const TEXT = {
  en: {
    header: {
      label: 'Aprilox: I build tools that keep working while I sleep. A terminal shows Athanor building a multiplayer game milestone after milestone, through the night.',
      tagline: ['I build tools that keep working while I sleep:', 'autonomous AI agents, GPU tools and web apps.'],
      nowLabel: 'now',
      now: ['building Athanor Hub: Claude Code, unattended', 'running 10 Claude agents in parallel, all night', 'turning one sentence into a whole game'],
      lines: [
        [['$ ', TERM.mint], ['athanor launch "open-world survival game, UE5"', TERM.text]],
        [['▸ plan'.padEnd(10), TERM.muted], ['48 milestones · 10 parallel workers', TERM.text]],
        row('▸ day 1', 'procedural terrain', '✓ verified'),
        row('▸ day 2', '64-player netcode', '✓ verified'),
        row('▸ day 3', 'AI creatures & combat', '✓ verified'),
        row('▸ day 4', 'dedicated servers up', '✓ deployed', TERM.gold),
        [['▸ 03:12'.padEnd(10), TERM.muted], ["you went to bed. it didn't.", TERM.text]],
        [['● ', TERM.ember], ['4 days · 1,284 commits · 0 keys leaked', TERM.text]],
      ],
    },
    flagship: {
      label: 'Athanor Hub, the furnace that never goes out: one hub on your PC where Claude Code builds your projects, ships them to your servers and never holds the keys.',
      kicker: 'FLAGSHIP · GO · WINDOWS / LINUX / MACOS',
      tagline: 'The furnace that never goes out.',
      desc: ['Claude Code builds your project, cycle after', 'cycle, ships it to your own servers and never', 'holds the keys. You can go to bed.'],
      hub: 'the hub',
      nodes: [['Studio', 'builds it'], ['Servers', 'ships it'], ['Vault', 'keeps the keys']],
    },
    athanor: 'Download Athanor',
  },
  fr: {
    header: {
      label: "Aprilox : des outils qui travaillent pendant que je dors. Un terminal montre Athanor qui construit un jeu multijoueur, jalon après jalon, toute la nuit.",
      tagline: ['Des outils qui travaillent pendant que je dors :', 'agents IA autonomes, outils GPU et applis web.'],
      nowLabel: 'en cours',
      now: ['Athanor Hub, Claude Code en autonomie', '10 agents Claude en parallèle, toute la nuit', 'transformer une phrase en un jeu entier'],
      lines: [
        [['$ ', TERM.mint], ['athanor launch "jeu de survie multijoueur, UE5"', TERM.text]],
        [['▸ plan'.padEnd(10), TERM.muted], ['48 jalons · 10 workers en parallèle', TERM.text]],
        row('▸ jour 1', 'terrain procédural', '✓ vérifié'),
        row('▸ jour 2', 'netcode 64 joueurs', '✓ vérifié'),
        row('▸ jour 3', 'créatures IA & combat', '✓ vérifié'),
        row('▸ jour 4', 'serveurs dédiés', '✓ déployé', TERM.gold),
        [['▸ 03:12'.padEnd(10), TERM.muted], ['vous dormiez. lui, non.', TERM.text]],
        [['● ', TERM.ember], ['4 jours · 1 284 commits · 0 clé exposée', TERM.text]],
      ],
    },
    flagship: {
      label: "Athanor Hub, le four qui ne s'éteint jamais : un seul hub sur votre PC, où Claude Code construit vos projets, les met en ligne sur vos serveurs et ne détient jamais les clés.",
      kicker: 'PROJET PHARE · GO · WINDOWS / LINUX / MACOS',
      tagline: "Le four qui ne s'éteint jamais.",
      desc: ['Claude Code construit votre projet, cycle', 'après cycle, le met en ligne sur vos serveurs', 'et ne détient jamais les clés. Allez dormir.'],
      hub: 'le hub',
      nodes: [['Studio', 'le construit'], ['Serveurs', 'le met en ligne'], ['Coffre', 'garde les clés']],
    },
    athanor: 'Télécharger Athanor',
  },
};

// ---------------------------------------------------------------- header

function header(t, s) {
  const W = 1200, H = 400, T = 18, Y0 = 112, LH = 28; // T: one loop of the terminal, in seconds
  const em = embers(t, W, H, 28, 7);
  const tx = 660, ty = 48, tw = 490, th = 304, lx = 684, CH = 14.5 * 0.6; // JetBrains Mono advance is .6em
  const starts = [0.6, 4.2, 5.3, 6.4, 7.5, 8.6, 10.1, 11.6]; // the command is typed slowly, the output lands fast
  const pct = (v) => f((v / T) * 100);
  let css = '', body = '', end = 0, lastLen = 0;
  s.lines.forEach((segs, i) => {
    const n = len(segs.map((g) => g[0]).join('')), y = Y0 + i * LH, w = f(n * CH + 6);
    end = starts[i] + n / (i ? 70 : 17);
    lastLen = n;
    css += `@keyframes c${i}{0%,${pct(starts[i])}%{transform:translateX(0)}${pct(end)}%,100%{transform:translateX(${w}px)}}`;
    // Each segment gets its own x: SVG collapses runs of spaces, and the columns must line up.
    let col = 0;
    body += `<text y="${y}">${segs.map(([g, c]) => { const x = f(lx + col * CH); col += len(g); return `<tspan x="${x}" fill="${c}">${esc(g.trim())}</tspan>`; }).join('')}</text>`;
    // Typing = a cover the colour of the terminal sliding off the line. Its resting place is "revealed", for reduced motion.
    body += `<rect x="${lx - 2}" y="${y - 17}" width="480" height="24" fill="${TERM.bg}" style="transform:translateX(${w}px);animation:c${i} ${T}s steps(${n}) infinite"/>`;
  });
  const cx = f(lx + lastLen * CH + 8), cy = Y0 + (s.lines.length - 1) * LH - 14;
  css += `@keyframes ap{0%,${pct(end)}%{opacity:0}${pct(end + 0.05)}%,100%{opacity:1}}`;
  body += `<g style="animation:ap ${T}s linear infinite"><rect x="${cx}" y="${cy}" width="9" height="18" fill="${TERM.mint}" class="blink"/></g>`;

  const nowX = f(70 + (len(s.nowLabel) + 3) * 9.6);
  const style = `${fonts()}
text{font-family:${MONO}}
.breathe{animation:breathe 5s ease-in-out infinite alternate}@keyframes breathe{from{opacity:.55}to{opacity:1}}
.blink{animation:blink 1s steps(1) infinite}@keyframes blink{50%{opacity:0}}
.pulse{animation:pulse 1.4s ease-in-out infinite alternate}@keyframes pulse{from{opacity:.35}to{opacity:1}}
.term{animation:fade ${T}s linear infinite}@keyframes fade{0%,92%{opacity:1}97%,100%{opacity:0}}
.m{opacity:0;animation:m ${s.now.length * 4}s ease-out infinite both}
@keyframes m{0%{opacity:0;transform:translateY(8px)}3%,30%{opacity:1;transform:translateY(0)}33.3%,100%{opacity:0;transform:translateY(-8px)}}
@media (prefers-reduced-motion:reduce){.m0{opacity:1}}
${em.css}${css}`;

  return svg(W, H, s.label, style, `${panel(t, W, H, 24)}
<g clip-path="url(#clip)">
${dots(t, W, H, 0.3, 0.4)}
${glow(t, W, H, 0.5, 1.05, 0.65)}
${em.out}
</g>
<defs>
<linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset=".2" stop-color="${t.title[0]}"/><stop offset="1" stop-color="${t.title[1]}"/></linearGradient>
<linearGradient id="sh" x1="0" x2="1"><stop offset=".38" stop-color="${t.mint}" stop-opacity="0"/><stop offset=".5" stop-color="${t.mint}" stop-opacity="${t.shine}"/><stop offset=".62" stop-color="${t.mint}" stop-opacity="0"/>
<animateTransform attributeName="gradientTransform" type="translate" values="-.7 0;-.7 0;.7 0" keyTimes="0;.55;1" dur="7s" repeatCount="indefinite"/></linearGradient>
<filter id="shadow" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#000" flood-opacity="${t.shadow}"/></filter>
<clipPath id="tc"><rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="14"/></clipPath>
</defs>
<text x="70" y="96" font-size="17"><tspan fill="${t.mint}">~/aprilox</tspan><tspan fill="${t.muted}"> $ </tspan><tspan fill="${t.text}">whoami</tspan></text>
<text x="64" y="196" font-size="104" font-weight="800" letter-spacing="-2" fill="url(#tg)">Aprilox</text>
<text x="64" y="196" font-size="104" font-weight="800" letter-spacing="-2" fill="url(#sh)">Aprilox</text>
<text x="70" y="248" font-size="18" fill="${t.text}">${esc(s.tagline[0])}</text>
<text x="70" y="276" font-size="18" fill="${t.text}">${esc(s.tagline[1])}</text>
<text x="70" y="338" font-size="16"><tspan fill="${t.ember}" class="pulse">●</tspan><tspan fill="${t.muted}"> ${esc(s.nowLabel)}</tspan></text>
${s.now.map((m, i) => `<text x="${nowX}" y="338" font-size="16" fill="${t.text}" class="m m${i}" style="animation-delay:${i * 4}s">${esc(m)}</text>`).join('\n')}
<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="14" fill="${TERM.bg}" filter="url(#shadow)"/>
<g clip-path="url(#tc)">
<rect x="${tx}" y="${ty}" width="${tw}" height="38" fill="${TERM.bar}"/>
<circle cx="${tx + 22}" cy="${ty + 19}" r="6" fill="#ff5f57"/><circle cx="${tx + 42}" cy="${ty + 19}" r="6" fill="#febc2e"/><circle cx="${tx + 62}" cy="${ty + 19}" r="6" fill="#28c840"/>
<text x="${tx + tw / 2}" y="${ty + 24}" font-size="13" fill="${TERM.muted}" text-anchor="middle">athanor · studio</text>
<g class="term" font-size="14.5">
${body}
</g>
</g>
<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="14" fill="none" stroke="${TERM.stroke}"/>`);
}

// ---------------------------------------------------------------- flagship

function flagship(t, s) {
  const W = 1200, H = 300;
  const hub = { x: 800, y: 150 };
  const nodes = s.nodes.map(([label, sub], i) => ({ label, sub, x: 1078, y: 70 + i * 80, dir: i === 2 ? 'in' : 'out' })); // keys flow into the hub
  const box = (n, w, h, stroke, label, sub, size) => `<rect x="${n.x - w / 2}" y="${n.y - h / 2}" width="${w}" height="${h}" rx="12" fill="${t.bg1}" stroke="${stroke}"/>
<text x="${n.x}" y="${n.y - 2}" text-anchor="middle" font-size="${size}" font-weight="800" fill="${t.text}">${esc(label)}</text>
<text x="${n.x}" y="${n.y + 15}" text-anchor="middle" font-size="11" fill="${t.muted}">${esc(sub)}</text>`;
  const links = nodes.map((n, i) => {
    const a = { x: hub.x + 92, y: hub.y }, b = { x: n.x - 75, y: n.y }, mid = (a.x + b.x) / 2; // edge to edge
    const d = n.dir === 'out' ? `M${a.x} ${a.y} C${mid} ${a.y} ${mid} ${b.y} ${b.x} ${b.y}` : `M${b.x} ${b.y} C${mid} ${b.y} ${mid} ${a.y} ${a.x} ${a.y}`;
    return `<path d="${d}" stroke="${t.border}" stroke-width="1.6" fill="none"/>
<path d="${d}" stroke="${t.ember}" stroke-opacity=".55" stroke-width="1.6" fill="none" class="flow"/>
<circle r="3.5" fill="${n.dir === 'in' ? t.mint : t.gold}"><animateMotion dur="${2.2 + i * 0.3}s" repeatCount="indefinite" path="${d}"/></circle>`;
  });
  const style = `${fonts()}
text{font-family:${MONO}}
.breathe{animation:breathe 5s ease-in-out infinite alternate}@keyframes breathe{from{opacity:.55}to{opacity:1}}
.flow{stroke-dasharray:4 10;animation:flow 1.1s linear infinite}@keyframes flow{to{stroke-dashoffset:-14}}
.ring{transform-box:fill-box;transform-origin:center;animation:ring 2.6s ease-out infinite}@keyframes ring{0%{transform:scale(1);opacity:.7}100%{transform:scale(1.35);opacity:0}}`;
  return svg(W, H, s.label, style, `${panel(t, W, H)}
<g clip-path="url(#clip)">
${dots(t, W, H, 0.8, 0.5)}
${glow(t, W, H, 0.8, 0.5, 0.55)}
</g>
<text x="56" y="70" font-size="13" letter-spacing="2" fill="${t.ember}">${esc(s.kicker)}</text>
<text x="52" y="132" font-size="58" font-weight="800" letter-spacing="-1.5" fill="${t.text}">Athanor Hub</text>
<text x="56" y="170" font-size="18" fill="${t.gold}">${esc(s.tagline)}</text>
<text font-size="15" fill="${t.muted}">${s.desc.map((l, i) => `<tspan x="56" y="${210 + i * 24}">${esc(l)}</tspan>`).join('')}</text>
${links.join('\n')}
<rect x="${hub.x - 92}" y="${hub.y - 31}" width="184" height="62" rx="14" fill="none" stroke="${t.ember}" class="ring"/>
${box(hub, 184, 62, t.ember, 'Athanor', s.hub, 20)}
${nodes.map((n) => box(n, 150, 50, t.border, n.label, n.sub, 16)).join('\n')}`);
}

// ---------------------------------------------------------------- buttons

// One file for both themes: GitHub splits a <picture> that sits inside a link, so buttons stay plain linked images.
function button(label, glyph, primary) {
  const H = 44, W = Math.round((len(label) + 3) * 8.6 + 44);
  const [fill, stroke, color, accent] = primary ? ['#5fe3c1', '#5fe3c1', '#06231c', '#06231c'] : ['#161b22', '#30363d', '#e6edf3', '#5fe3c1'];
  return svg(W, H, label, '', `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="22" fill="${fill}" stroke="${stroke}"/>
<text x="${W / 2}" y="27.5" text-anchor="middle" font-family="${MONO}" font-size="14" font-weight="700" fill="${color}"><tspan fill="${accent}">${esc(glyph)}</tspan>  ${esc(label)}</text>`);
}

// ---------------------------------------------------------------- main

for (const [lang, s] of Object.entries(TEXT)) {
  for (const [theme, t] of Object.entries(THEMES)) {
    const name = (base) => `${base}-${theme}${lang === 'en' ? '' : `.${lang}`}.svg`; // header-dark.svg, header-dark.fr.svg
    save(name('header'), header(t, s.header));
    save(name('athanor'), flagship(t, s.flagship));
  }
  save(`btn-athanor${lang === 'en' ? '' : `.${lang}`}.svg`, button(s.athanor, '↓', true));
}
save('btn-mail.svg', button('contact@aprilox.fr', '@', false));
console.log('built assets/');
