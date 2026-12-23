import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const assetsDir = path.join(rootDir, 'assets');
const tokens = JSON.parse(fs.readFileSync(path.join(rootDir, 'design-tokens.json'), 'utf8'));

fs.mkdirSync(assetsDir, { recursive: true });

// Remove legacy monolithic SVGs replaced by the responsive modular set.
const staleFiles = [
  'hero-dark.svg',
  'hero-light.svg',
  'about-bento-dark.svg',
  'about-bento-light.svg',
  'stack-dark.svg',
  'stack-light.svg',
];
for (const file of staleFiles) {
  const full = path.join(assetsDir, file);
  if (fs.existsSync(full)) {
    fs.unlinkSync(full);
  }
}

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function fnv1a(input) {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function estimateMonoWidth(text, fontSize) {
  return Math.ceil(text.length * fontSize * 0.62);
}

function renderPill(x, y, label, opts) {
  const { bg, border, color, fontSize = 10.6, mono = true, padX = 7.5, height = 22 } = opts;
  const width = (mono ? estimateMonoWidth(label, fontSize) : Math.ceil(label.length * fontSize * 0.56)) + padX * 2;
  const fontAttr = mono ? 'class="mono"' : 'class="sans"';
  return {
    width,
    svg: `<g transform="translate(${x}, ${y})">
      <rect width="${width}" height="${height}" rx="6" fill="${bg}" stroke="${border}" stroke-width="1"/>
      <text x="${width / 2}" y="${height / 2 + 3.6}" text-anchor="middle" ${fontAttr} font-size="${fontSize}" font-weight="500" fill="${color}">${esc(label)}</text>
    </g>`,
  };
}

function renderPillRow(startX, y, labels, opts) {
  let x = startX;
  const gap = opts.gap ?? 5.5;
  return labels
    .map((label) => {
      const pill = renderPill(x, y, label, opts);
      x += pill.width + gap;
      return pill.svg;
    })
    .join('\n');
}

function baseStyle(mode) {
  const { mono, sans } = tokens.typography;
  return `
    .mono { font-family: ${mono}; }
    .sans { font-family: ${sans}; }
    @keyframes blink {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0; }
    }
    @keyframes pulseDot {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.45; transform: scale(0.92); }
    }
    @keyframes fadeSlideIn {
      from { opacity: 0; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes signalDash {
      from { stroke-dashoffset: 420; }
      to { stroke-dashoffset: 0; }
    }
    @keyframes ringPulse {
      0% { transform: scale(0.82); opacity: 0.9; }
      70% { transform: scale(1.48); opacity: 0; }
      100% { transform: scale(1.48); opacity: 0; }
    }
    @keyframes cursorFloat {
      0%, 100% { transform: translate(0, 0); }
      50% { transform: translate(-4px, -4px); }
    }
    @keyframes nodeGlow {
      0%, 100% { opacity: 0.95; }
      50% { opacity: 0.35; }
    }
    @keyframes arcSpinCW {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    @keyframes arcSpinCCW {
      from { transform: rotate(360deg); }
      to { transform: rotate(0deg); }
    }
    @keyframes doomScan {
      0% { transform: translateY(-20px); opacity: 0; }
      12% { opacity: 0.78; }
      88% { opacity: 0.78; }
      100% { transform: translateY(240px); opacity: 0; }
    }
    @keyframes footerScan {
      0% { transform: translateX(-80px); opacity: 0; }
      15% { opacity: 0.65; }
      85% { opacity: 0.65; }
      100% { transform: translateX(460px); opacity: 0; }
    }
    .blink { animation: blink 1.1s steps(1, end) infinite; }
    .pulse-dot { animation: pulseDot 2.4s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    .s1 { opacity: 0; animation: fadeSlideIn 0.45s ease-out 0.10s forwards; }
    .s2 { opacity: 0; animation: fadeSlideIn 0.45s ease-out 0.35s forwards; }
    .s3 { opacity: 0; animation: fadeSlideIn 0.45s ease-out 0.65s forwards; }
    .s4 { opacity: 0; animation: fadeSlideIn 0.45s ease-out 0.95s forwards; }
    .signal-flow { stroke-dasharray: 56 364; animation: signalDash 9s linear infinite; }
    .signal-flow-slow { stroke-dasharray: 42 378; animation: signalDash 13s linear infinite; }
    .ring-pulse { animation: ringPulse 2.3s cubic-bezier(0.2, 0.7, 0.2, 1) infinite; transform-box: fill-box; transform-origin: center; }
    .cursor-float { animation: cursorFloat 3.6s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    .node-a { animation: nodeGlow 3.2s ease-in-out infinite; }
    .node-b { animation: nodeGlow 4.4s ease-in-out 0.9s infinite; }
    .node-c { animation: nodeGlow 3.8s ease-in-out 1.7s infinite; }
    .arc-cw { animation: arcSpinCW 20s linear infinite; transform-box: fill-box; transform-origin: center; }
    .arc-ccw { animation: arcSpinCCW 14s linear infinite; transform-box: fill-box; transform-origin: center; }
    .doom-scan { animation: doomScan 5.2s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
    .footer-scan { animation: footerScan 6.5s linear infinite; }
    @media (prefers-reduced-motion: reduce) {
      .blink, .pulse-dot, .signal-flow, .signal-flow-slow, .ring-pulse, .cursor-float, .node-a, .node-b, .node-c, .arc-cw, .arc-ccw {
        animation: none !important;
      }
      .doom-scan, .footer-scan {
        animation: none !important;
        opacity: 0 !important;
      }
      .s1, .s2, .s3, .s4 {
        opacity: 1 !important;
        transform: none !important;
        animation: none !important;
      }
    }
    /* mode: ${mode} */
  `;
}

function wrapSvg(width, height, title, mode, defs, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <defs>
    <style>${baseStyle(mode)}</style>
    ${defs}
  </defs>
  ${body}
</svg>
`;
}

function generateSignalLattice(t, x0, y0, w, h) {
  const rand = mulberry32(fnv1a('S3cretCode'));
  const dots = [];
  for (let gx = x0 + 20; gx < x0 + w - 14; gx += 20) {
    for (let gy = y0 + 20; gy < y0 + h - 14; gy += 20) {
      dots.push(`<circle cx="${gx}" cy="${gy}" r="1" fill="${t.border}" opacity="0.72"/>`);
    }
  }

  const curves = [];
  const curveCount = 7;
  const centerY = y0 + h / 2;
  const highlightNodes = [];

  for (let i = 0; i < curveCount; i += 1) {
    const freq1 = 0.013 + rand() * 0.014;
    const freq2 = 0.025 + rand() * 0.02;
    const phase1 = rand() * Math.PI * 2;
    const phase2 = rand() * Math.PI * 2;
    const amp = 18 + rand() * 34;
    const baseOffset = (i - 3) * 16;

    const pts = [];
    const steps = 42;
    for (let s = 0; s <= steps; s += 1) {
      const px = x0 + 14 + ((w - 28) * s) / steps;
      const dx = px - x0;
      const env = Math.sin((s / steps) * Math.PI);
      const py =
        centerY +
        baseOffset +
        (Math.sin(dx * freq1 + phase1) * 0.65 + Math.cos(dx * freq2 + phase2) * 0.35) * amp * (0.45 + 0.55 * env);
      pts.push(`${s === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`);
      if ((i === 2 || i === 4) && s > 4 && s < steps - 4 && s % 6 === 0) {
        highlightNodes.push({ x: px, y: py, group: i === 2 ? 'accent' : 'secondary' });
      }
    }

    const d = pts.join(' ');
    if (i === 2) {
      curves.push(`<path d="${d}" fill="none" stroke="${t.accent}" stroke-width="1.8" opacity="0.4"/>`);
      curves.push(`<path d="${d}" fill="none" stroke="${t.accent}" stroke-width="2.4" stroke-linecap="round" class="signal-flow"/>`);
    } else if (i === 4) {
      curves.push(`<path d="${d}" fill="none" stroke="${t.secondary}" stroke-width="1.6" opacity="0.34"/>`);
      curves.push(`<path d="${d}" fill="none" stroke="${t.secondary}" stroke-width="2.2" stroke-linecap="round" class="signal-flow-slow"/>`);
    } else {
      const opacity = (0.18 + rand() * 0.16).toFixed(2);
      curves.push(`<path d="${d}" fill="none" stroke="${t.textMuted}" stroke-width="1.1" opacity="${opacity}"/>`);
    }
  }

  const nodesSvg = highlightNodes
    .slice(0, 12)
    .map((n, idx) => {
      const color = n.group === 'accent' ? t.accent : t.secondary;
      const cls = idx % 3 === 0 ? 'node-a' : idx % 3 === 1 ? 'node-b' : 'node-c';
      return `<g class="${cls}">
        <circle cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="5" fill="${color}" opacity="0.2"/>
        <circle cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="2.3" fill="${color}"/>
      </g>`;
    })
    .join('\n');

  const axisLine = `<line x1="${x0 + 16}" y1="${centerY.toFixed(1)}" x2="${x0 + w - 16}" y2="${centerY.toFixed(1)}" stroke="${t.border}" stroke-width="1" stroke-dasharray="3 4"/>`;

  return { dots: dots.join(''), axisLine, curves: curves.join('\n'), nodesSvg };
}

function buildHeroTerminal(mode, t) {
  const w = 440;
  const h = 302;
  const defs = `
    <clipPath id="ht-clip-${mode}">
      <rect x="3" y="4" width="434" height="294" rx="12"/>
    </clipPath>
    <linearGradient id="ht-header-${mode}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${t.surfaceAlt}"/>
      <stop offset="100%" stop-color="${t.surface}"/>
    </linearGradient>
  `;
  const body = `
  <rect x="3" y="4" width="434" height="294" rx="12" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
  <g clip-path="url(#ht-clip-${mode})">
    <rect x="3" y="4" width="434" height="36" fill="url(#ht-header-${mode})"/>
    <line x1="3" y1="40.5" x2="437" y2="40.5" stroke="${t.border}" stroke-width="1"/>
    <circle cx="24" cy="22" r="5" fill="${t.dotClose}" opacity="0.9"/>
    <circle cx="40" cy="22" r="5" fill="${t.dotMin}" opacity="0.9"/>
    <circle cx="56" cy="22" r="5" fill="${t.dotMax}" opacity="0.9"/>
    <text x="220" y="26" text-anchor="middle" class="mono" font-size="11.8" fill="${t.textMuted}">s3cretcode@github: ~</text>

    <g class="s1">
      <text x="26" y="69" class="mono" font-size="13" fill="${t.textMuted}"><tspan fill="${t.accent}">$</tspan> whoami</text>
      <text x="26" y="106" class="sans" font-size="31" font-weight="700" letter-spacing="-0.7" fill="${t.textPrimary}">S3cretCode</text>
      <text x="26" y="128" class="sans" font-size="13.2" fill="${t.textSecondary}">web apps, science tools, browser builds</text>
    </g>

    <g class="s2">
      <text x="26" y="160" class="mono" font-size="13" fill="${t.textMuted}"><tspan fill="${t.accent}">$</tspan> cat focus.txt</text>
      <text x="26" y="182" class="sans" font-size="13.6" fill="${t.textPrimary}">I build interactive tools you can open and</text>
      <text x="26" y="202" class="sans" font-size="13.6" fill="${t.textSecondary}">test right away in any browser.</text>
    </g>

    <g class="s3">
      <text x="26" y="232" class="mono" font-size="13" fill="${t.textMuted}"><tspan fill="${t.accent}">$</tspan> ls ./shipped</text>
      <text x="26" y="252" class="mono" font-size="12.2" fill="${t.accent}">getpointr/  <tspan fill="${t.secondary}">chargedup/</tspan>  lakeside-farm/</text>
      <text x="26" y="270" class="mono" font-size="12.2" fill="${t.secondary}">artifacts-project/  <tspan fill="${t.accent}">cyberctf/</tspan></text>
    </g>

    <g class="s4">
      <text x="26" y="289" class="mono" font-size="12.5" fill="${t.accent}">$</text>
      <rect x="40" y="278" width="8" height="13" rx="1.5" fill="${t.accent}" class="blink"/>
    </g>
  </g>
  `;
  return wrapSvg(w, h, 'S3cretCode terminal intro card', mode, defs, body);
}

function buildHeroLattice(mode, t) {
  const w = 440;
  const h = 302;
  const lattice = generateSignalLattice(t, 4, 41, 432, 214);
  const defs = `
    <clipPath id="hl-clip-${mode}">
      <rect x="3" y="4" width="434" height="294" rx="12"/>
    </clipPath>
    <clipPath id="hl-field-${mode}">
      <rect x="4" y="41" width="432" height="214"/>
    </clipPath>
    <linearGradient id="hl-header-${mode}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${t.surfaceAlt}"/>
      <stop offset="100%" stop-color="${t.surface}"/>
    </linearGradient>
    <linearGradient id="hl-bg-${mode}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${t.surfaceAlt}" stop-opacity="0.58"/>
      <stop offset="100%" stop-color="${t.canvas}" stop-opacity="0.45"/>
    </linearGradient>
  `;
  const body = `
  <rect x="3" y="4" width="434" height="294" rx="12" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
  <g clip-path="url(#hl-clip-${mode})">
    <rect x="3" y="4" width="434" height="36" fill="url(#hl-header-${mode})"/>
    <line x1="3" y1="40.5" x2="437" y2="40.5" stroke="${t.border}" stroke-width="1"/>
    <text x="22" y="26" class="mono" font-size="10.8" letter-spacing="0.7" fill="${t.textMuted}">SIGNAL LATTICE // DETERMINISTIC</text>
    <g transform="translate(364, 16.5)">
      <circle cx="4" cy="5.5" r="3.6" fill="${t.accent}" class="pulse-dot"/>
      <text x="14" y="9.5" class="mono" font-size="11.2" fill="${t.accent}">active</text>
    </g>

    <g clip-path="url(#hl-field-${mode})">
      <rect x="4" y="41" width="432" height="214" fill="url(#hl-bg-${mode})"/>
      ${lattice.dots}
      ${lattice.axisLine}
      ${lattice.curves}
      ${lattice.nodesSvg}
    </g>

    <line x1="3" y1="255.5" x2="437" y2="255.5" stroke="${t.borderSubtle}" stroke-width="1"/>
    <text x="24" y="281" class="mono" font-size="11.8" fill="${t.textMuted}">SEED <tspan fill="${t.textPrimary}">0xS3CR3T</tspan></text>
    <text x="232" y="281" text-anchor="middle" class="mono" font-size="11.8" fill="${t.textMuted}">REPOS <tspan fill="${t.accent}">05</tspan></text>
    <text x="414" y="281" text-anchor="end" class="mono" font-size="11.8" fill="${t.textMuted}">LIVE <tspan fill="${t.secondary}">04</tspan></text>
  </g>
  `;
  return wrapSvg(w, h, 'Deterministic signal lattice card', mode, defs, body);
}

function buildAboutCard(mode, t, card) {
  const w = 440;
  const h = 166;
  const lines = card.lines
    .map(
      (line, idx) =>
        `<text x="26" y="${73 + idx * 21}" class="sans" font-size="13.6" fill="${t.textSecondary}">${esc(line)}</text>`
    )
    .join('\n');

  let ironManAccent = '';
  if (card.key === 'about-build') {
    const mkPill = renderPill(332, 19, 'MK-VII', {
      bg: t.secondarySoft,
      border: t.secondaryBorder,
      color: t.secondary,
      fontSize: 9.2,
      padX: 6.5,
      height: 19,
    });
    const coreStroke = t.projects.chargedup;
    const coreDot = mode === 'dark' ? '#e6edf3' : '#0284c7';
    ironManAccent = `
      ${mkPill.svg}
      <g transform="translate(400, 28.5)">
        <circle cx="0" cy="0" r="12" fill="none" stroke="${t.secondary}" stroke-width="1.2" stroke-dasharray="4.2 3.3" stroke-opacity="0.85" class="arc-cw"/>
        <circle cx="0" cy="0" r="8" fill="none" stroke="${coreStroke}" stroke-width="1" stroke-dasharray="3.2 2.4" stroke-opacity="0.8" class="arc-ccw"/>
        <path d="M0 -4 L3.8 2.5 H-3.8 Z" fill="none" stroke="${coreStroke}" stroke-width="1.15" stroke-linejoin="round"/>
        <circle cx="0" cy="0.3" r="1.8" fill="${coreDot}"/>
      </g>
    `;
  }

  const body = `
  <rect x="3" y="4" width="434" height="158" rx="12" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
  <circle cx="30" cy="30" r="3.4" fill="${card.color}"/>
  <text x="42" y="34" class="mono" font-size="11.2" font-weight="600" letter-spacing="0.7" fill="${t.textMuted}">${esc(card.label)}</text>
  ${ironManAccent}
  <line x1="26" y1="47.5" x2="414" y2="47.5" stroke="${t.borderSubtle}" stroke-width="1"/>
  ${lines}
  `;
  return wrapSvg(w, h, card.label, mode, '', body);
}

function renderProjectLogo(id, mode, t, x, y, size) {
  if (id === 'getpointr') {
    const scale = size / 40;
    return `<g transform="translate(${x}, ${y}) scale(${scale})">
      <rect width="40" height="40" rx="10" fill="#232830"/>
      <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="9.25" stroke="#F6F5F0" stroke-opacity="0.16" stroke-width="1.5" fill="none"/>
      <path d="M 23.8 30.8 A 11.5 11.5 0 1 1 30.8 23.6" fill="none" stroke="#78A3C8" stroke-width="3.6" stroke-linecap="round"/>
      <circle cx="19.5" cy="19.5" r="4.2" fill="#F6F5F0"/>
      <path d="M 23.4 23.4 L 31.8 26.5 L 28.4 28.0 L 31.3 30.9 L 29.5 32.7 L 26.6 29.8 L 25.1 33.2 Z" fill="#F6F5F0"/>
    </g>`;
  }
  if (id === 'chargedup') {
    const scale = size / 32;
    return `<g transform="translate(${x}, ${y}) scale(${scale})">
      <rect width="32" height="32" rx="7" fill="#0b1118" stroke="${mode === 'dark' ? '#26303d' : '#cfd7df'}" stroke-width="1"/>
      <g transform="translate(4.1, 0.2) scale(0.28)">
        <rect x="20" y="30" width="60" height="45" rx="6" fill="url(#cu-logo-grad-${mode})"/>
        <rect x="38" y="22" width="24" height="8" rx="3" fill="#34D399"/>
        <path d="M55 40 L45 55 L52 55 L47 70 L60 50 L53 50 L55 40" fill="#0B0F14" stroke="#0B0F14" stroke-width="1"/>
        <circle cx="28" cy="82" r="10" fill="#0B0F14" stroke="url(#cu-logo-grad-${mode})" stroke-width="3"/>
        <circle cx="28" cy="82" r="4" fill="#34D399"/>
        <circle cx="72" cy="82" r="10" fill="#0B0F14" stroke="url(#cu-logo-grad-${mode})" stroke-width="3"/>
        <circle cx="72" cy="82" r="4" fill="#34D399"/>
        <line x1="5" y1="40" x2="15" y2="40" stroke="#38BDF8" stroke-width="2" stroke-linecap="round"/>
        <line x1="3" y1="50" x2="12" y2="50" stroke="#38BDF8" stroke-width="2" stroke-linecap="round"/>
        <line x1="5" y1="60" x2="15" y2="60" stroke="#38BDF8" stroke-width="2" stroke-linecap="round"/>
      </g>
    </g>`;
  }
  if (id === 'lakeside') {
    const scale = size / 64;
    return `<g transform="translate(${x}, ${y}) scale(${scale})">
      <rect x="2" y="2" width="60" height="60" rx="12" fill="#FFFFFF" stroke="${mode === 'dark' ? '#DFE4DF' : '#cbd5cd'}" stroke-width="3"/>
      <path d="M12 22 C24 18, 34 24, 44 20" fill="none" stroke="#1F5E3B" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M12 33 C24 29, 34 35, 44 31" fill="none" stroke="#1F5E3B" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M12 44 C24 40, 34 46, 44 42" fill="none" stroke="#1F5E3B" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M51 14 C48 26, 52 38, 49 50" fill="none" stroke="#1D5F8A" stroke-width="4.5" stroke-linecap="round"/>
    </g>`;
  }
  if (id === 'artifacts') {
    const scale = size / 32;
    return `<g transform="translate(${x}, ${y}) scale(${scale})">
      <rect width="32" height="32" rx="7" fill="#0a0a0f" stroke="${t.border}" stroke-width="${mode === 'dark' ? '1' : '0'}"/>
      <rect x="2.5" y="2.5" width="27" height="27" rx="5" fill="none" stroke="#c9a84c" stroke-opacity="0.55" stroke-width="1.2"/>
      <circle cx="16" cy="16" r="8.2" fill="none" stroke="#c9a84c" stroke-width="1.4"/>
      <line x1="16" y1="16" x2="16" y2="10.8" stroke="#c9a84c" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="16" y1="16" x2="19.8" y2="18.2" stroke="#c9a84c" stroke-width="1.4" stroke-linecap="round"/>
      <circle cx="16" cy="16" r="1.3" fill="#c9a84c"/>
    </g>`;
  }
  const scale = size / 32;
  return `<g transform="translate(${x}, ${y}) scale(${scale})">
    <rect width="32" height="32" rx="7" fill="#0b1118" stroke="#22d3ee" stroke-opacity="0.45" stroke-width="1"/>
    <line x1="10" y1="7.5" x2="10" y2="24.5" stroke="#e6edf3" stroke-width="1.9" stroke-linecap="round"/>
    <path d="M10.5 8.5 L23.5 11.8 L10.5 16.5 Z" fill="#22d3ee" opacity="0.92"/>
    <rect x="16" y="18.5" width="8.5" height="6.5" rx="1.6" fill="#0b1118" stroke="#34d399" stroke-width="1.4"/>
    <path d="M18 18.5 V16.4 A2.25 2.25 0 0 1 22.5 16.4 V18.5" fill="none" stroke="#34d399" stroke-width="1.3"/>
    <circle cx="20.25" cy="21.7" r="1" fill="#34d399"/>
  </g>`;
}

function buildGetPointrCard(mode, t) {
  const w = 440;
  const h = 256;
  const pColor = t.projects.getpointr;

  const livePill = renderPill(134, 21, 'LIVE DEMO', {
    bg: t.accentSoft,
    border: t.accentBorder,
    color: pColor,
    fontSize: 9.8,
    padX: 7,
    height: 20,
  });

  const pwaPill = renderPill(134 + livePill.width + 6, 21, 'PWA', {
    bg: t.chipBg,
    border: t.border,
    color: t.textSecondary,
    fontSize: 9.8,
    padX: 7,
    height: 20,
  });

  const pills = renderPillRow(26, 176, ['TypeScript', 'Next.js', 'Tailwind', 'Supabase', 'Vercel'], {
    bg: t.chipBg,
    border: t.border,
    color: t.textSecondary,
    fontSize: 10.6,
    padX: 7.5,
    height: 22,
    gap: 5.5,
  });

  const body = `
  <rect x="3" y="4" width="434" height="248" rx="12" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
  <rect x="22" y="4" width="52" height="3" rx="1.5" fill="${pColor}"/>

  <text x="26" y="34.5" class="mono" font-size="10.4" font-weight="600" letter-spacing="0.7" fill="${t.textMuted}">01 / FLAGSHIP</text>
  ${livePill.svg}
  ${pwaPill.svg}

  ${renderProjectLogo('getpointr', mode, t, 26, 54, 40)}
  <text x="78" y="74" class="sans" font-size="22.5" font-weight="700" letter-spacing="-0.4" fill="${t.textPrimary}">GetPointr</text>
  <text x="78" y="92.5" class="sans" font-size="13" font-weight="600" fill="${pColor}">Point the way. Never take over.</text>

  <text x="26" y="121" class="sans" font-size="13.4" fill="${t.textSecondary}">Cross-device guidance prototype where helpers</text>
  <text x="26" y="139.5" class="sans" font-size="13.4" fill="${t.textSecondary}">place live pointers while sensitive areas stay</text>
  <text x="26" y="158" class="sans" font-size="13.4" fill="${t.textSecondary}">blurred and the owner keeps 100% control.</text>

  ${pills}
  <line x1="26" y1="213.5" x2="414" y2="213.5" stroke="${t.borderSubtle}" stroke-width="1"/>
  <text x="26" y="235" class="mono" font-size="12" font-weight="600" fill="${pColor}">getpointr.vercel.app -&gt;</text>
  <text x="414" y="235" text-anchor="end" class="mono" font-size="11" fill="${t.textMuted}">flagship pwa</text>
  `;

  return wrapSvg(w, h, 'GetPointr flagship project card', mode, '', body);
}

function buildGetPointrStage(mode, t) {
  const w = 440;
  const h = 256;
  const pColor = t.projects.getpointr;
  const defs = `
    <clipPath id="gps-clip-${mode}">
      <rect x="3" y="4" width="434" height="248" rx="12"/>
    </clipPath>
    <clipPath id="gps-stage-${mode}">
      <rect x="4" y="40" width="432" height="211"/>
    </clipPath>
    <radialGradient id="gps-glow-${mode}" cx="50%" cy="52%" r="48%">
      <stop offset="0%" stop-color="${pColor}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="${pColor}" stop-opacity="0"/>
    </radialGradient>
  `;
  const body = `
  <rect x="3" y="4" width="434" height="248" rx="12" fill="${t.surfaceAlt}" stroke="${t.border}" stroke-width="1"/>
  <g clip-path="url(#gps-clip-${mode})">
    <rect x="3" y="4" width="434" height="36" fill="${t.surface}"/>
    <line x1="3" y1="40.5" x2="437" y2="40.5" stroke="${t.border}" stroke-width="1"/>
    <text x="22" y="26" class="mono" font-size="10.2" letter-spacing="0.6" fill="${t.textMuted}">PREVIEW // LIVE POINTER + PRIVACY SHIELD</text>
    <circle cx="412" cy="22" r="3.6" fill="${pColor}" class="pulse-dot"/>

    <g clip-path="url(#gps-stage-${mode})">
      <circle cx="220" cy="148" r="118" fill="url(#gps-glow-${mode})"/>
      <path d="M4 86 H436 M4 146 H436 M4 206 H436 M88 40 V252 M220 40 V252 M352 40 V252" stroke="${t.borderSubtle}" stroke-width="1"/>

      <!-- Left status badge (clear of phone frame) -->
      <rect x="28" y="76" width="102" height="26" rx="6" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
      <circle cx="42" cy="89" r="3" fill="${pColor}"/>
      <text x="52" y="92.8" class="mono" font-size="9.8" fill="${t.textSecondary}">PRIVACY ON</text>

      <!-- Phone mockup -->
      <g transform="translate(168, 54)">
        <rect x="0" y="0" width="104" height="184" rx="15" fill="${t.canvas}" stroke="${t.border}" stroke-width="1.8"/>
        <rect x="36" y="8" width="32" height="5" rx="2.5" fill="${t.border}"/>
        <!-- Mock blurred card -->
        <rect x="11" y="24" width="82" height="36" rx="6" fill="${t.surfaceAlt}" stroke="${t.borderSubtle}" stroke-width="1"/>
        <rect x="19" y="33" width="36" height="6" rx="3" fill="${t.textMuted}" opacity="0.35"/>
        <rect x="19" y="44" width="56" height="6" rx="3" fill="${t.textMuted}" opacity="0.22"/>
        <!-- Blurred sensitive block -->
        <rect x="11" y="69" width="82" height="28" rx="6" fill="${t.chipBg}"/>
        <rect x="19" y="80" width="48" height="6" rx="3" fill="${t.textMuted}" opacity="0.28"/>
        <circle cx="78" cy="83" r="4" fill="${t.textMuted}" opacity="0.4"/>
        <!-- Highlighted target button -->
        <rect x="11" y="110" width="82" height="28" rx="7" fill="${t.accentSoft}" stroke="${pColor}" stroke-width="1.4"/>
        <rect x="25" y="121" width="54" height="6" rx="3" fill="${pColor}" opacity="0.88"/>
        <!-- Bottom mock blocks -->
        <rect x="11" y="150" width="37" height="20" rx="5" fill="${t.surfaceAlt}"/>
        <rect x="56" y="150" width="37" height="20" rx="5" fill="${t.surfaceAlt}"/>
        <!-- Animated pointer ring -->
        <circle cx="66" cy="124" r="12" fill="none" stroke="${pColor}" stroke-width="2" class="ring-pulse"/>
        <circle cx="66" cy="124" r="5" fill="none" stroke="${pColor}" stroke-width="1.8"/>
        <circle cx="66" cy="124" r="2.2" fill="${pColor}"/>
      </g>

      <!-- Animated helper cursor -->
      <g class="cursor-float" transform="translate(248, 186)">
        <path d="M0 0 L0 23 L6 17.5 L10.5 26 L13.8 24.2 L9.2 15.8 L17 15.8 Z" fill="${pColor}" stroke="${t.canvas}" stroke-width="1.4" stroke-linejoin="round"/>
      </g>

      <!-- Right quick caption badge (clear of phone frame) -->
      <rect x="308" y="136" width="96" height="26" rx="6" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
      <text x="356" y="152.8" text-anchor="middle" class="mono" font-size="10" fill="${t.textSecondary}">Tap here</text>

      <!-- Connector line from Tap here to phone edge -->
      <line x1="276" y1="149" x2="308" y2="149" stroke="${pColor}" stroke-width="1" stroke-dasharray="3 3" opacity="0.6"/>
    </g>
  </g>
  `;
  return wrapSvg(w, h, 'GetPointr interactive phone pointer preview', mode, defs, body);
}

function renderCornerMotif(id, color, t) {
  if (id === 'chargedup') {
    return `<g transform="translate(326, 50)">
      <rect width="88" height="44" rx="7" fill="${t.surfaceAlt}" stroke="${t.borderSubtle}" stroke-width="1"/>
      <line x1="8" y1="22" x2="80" y2="22" stroke="${t.border}" stroke-width="0.9" stroke-dasharray="2 3"/>
      <path d="M9 22 C16 8, 24 8, 31 22 C38 36, 46 36, 53 22 C60 8, 68 8, 75 22" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="75" cy="22" r="2.4" fill="${color}"/>
    </g>`;
  }
  if (id === 'lakeside') {
    return `<g transform="translate(326, 50)">
      <rect width="88" height="44" rx="7" fill="${t.surfaceAlt}" stroke="${t.borderSubtle}" stroke-width="1"/>
      <path d="M9 35 Q30 19 48 25 T81 11" fill="none" stroke="${color}" stroke-width="1.4" opacity="0.45"/>
      <path d="M9 27 Q31 12 51 19 T81 7" fill="none" stroke="${color}" stroke-width="1.6" opacity="0.74"/>
      <path d="M13 40 Q35 27 56 32 T81 21" fill="none" stroke="${color}" stroke-width="1.7"/>
      <circle cx="54" cy="19" r="2.3" fill="${color}"/>
    </g>`;
  }
  if (id === 'artifacts') {
    return `<g transform="translate(326, 50)">
      <rect width="88" height="44" rx="7" fill="${t.surfaceAlt}" stroke="${t.borderSubtle}" stroke-width="1"/>
      <line x1="12" y1="20" x2="76" y2="20" stroke="${t.border}" stroke-width="1.2"/>
      <circle cx="16" cy="20" r="2.7" fill="${color}" opacity="0.55"/>
      <circle cx="30" cy="20" r="2.7" fill="${color}" opacity="0.7"/>
      <circle cx="44" cy="20" r="3.4" fill="${color}"/>
      <circle cx="58" cy="20" r="2.7" fill="${color}" opacity="0.7"/>
      <circle cx="72" cy="20" r="2.7" fill="${color}" opacity="0.55"/>
      <text x="19" y="34" text-anchor="middle" class="mono" font-size="6.8" fill="${t.textMuted}">1600</text>
      <text x="69" y="34" text-anchor="middle" class="mono" font-size="6.8" fill="${t.textMuted}">2003</text>
    </g>`;
  }
  return `<g transform="translate(326, 50)">
    <rect width="88" height="44" rx="7" fill="${t.surfaceAlt}" stroke="${t.borderSubtle}" stroke-width="1"/>
    <text x="11" y="19" class="mono" font-size="8.6" fill="${t.textMuted}">0x4F 0x4B</text>
    <text x="11" y="32" class="mono" font-size="8.6" fill="${color}">flag{...}</text>
    <rect x="64" y="19" width="13.5" height="10.5" rx="2" fill="none" stroke="${color}" stroke-width="1.3"/>
    <path d="M67.2 19 V15.3 A3.6 3.6 0 0 1 74.4 15.3 V19" fill="none" stroke="${color}" stroke-width="1.3"/>
  </g>`;
}

function buildProjectCard(mode, t, project) {
  const w = 440;
  const h = 256;
  const pColor = t.projects[project.id];

  const statusWidth = estimateMonoWidth(project.status, 9.8) + 14;
  const statusBadge = renderPill(414 - statusWidth, 20, project.status, {
    bg: project.status === 'LIVE' ? t.accentSoft : t.chipBg,
    border: project.status === 'LIVE' ? t.accentBorder : t.border,
    color: project.status === 'LIVE' ? pColor : t.textSecondary,
    fontSize: 9.8,
    padX: 7,
    height: 20,
  });

  const pills = renderPillRow(26, 176, project.stack, {
    bg: t.chipBg,
    border: t.border,
    color: t.textSecondary,
    fontSize: 10.6,
    padX: 7.5,
    height: 22,
    gap: 5.5,
  });

  const descSvg = project.lines
    .map(
      (line, idx) =>
        `<text x="26" y="${121 + idx * 18.5}" class="sans" font-size="13.4" fill="${t.textSecondary}">${esc(line)}</text>`
    )
    .join('\n');

  const defs =
    project.id === 'chargedup'
      ? `<linearGradient id="cu-logo-grad-${mode}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#38BDF8" stop-opacity="1"/>
          <stop offset="100%" stop-color="#34D399" stop-opacity="1"/>
        </linearGradient>`
      : '';

  const titleSvg = project.titleLines
    ? project.titleLines
        .map(
          (line, idx) =>
            `<text x="74" y="${69 + idx * 18}" class="sans" font-size="${project.titleSize ?? 16}" font-weight="700" letter-spacing="-0.25" fill="${t.textPrimary}">${esc(line)}</text>`
        )
        .join('\n')
    : `<text x="74" y="79" class="sans" font-size="${project.titleSize ?? 20.5}" font-weight="700" letter-spacing="-0.3" fill="${t.textPrimary}">${esc(project.title)}</text>`;

  const body = `
  <rect x="3" y="4" width="434" height="248" rx="12" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
  <rect x="22" y="4" width="48" height="3" rx="1.5" fill="${pColor}"/>

  <text x="26" y="34" class="mono" font-size="10.4" font-weight="600" letter-spacing="0.7" fill="${t.textMuted}">${esc(project.eyebrow)}</text>
  ${statusBadge.svg}

  ${renderProjectLogo(project.id, mode, t, 26, 54, 36)}
  ${titleSvg}
  ${renderCornerMotif(project.id, pColor, t)}

  ${descSvg}
  ${pills}

  <line x1="26" y1="213.5" x2="414" y2="213.5" stroke="${t.borderSubtle}" stroke-width="1"/>
  <text x="26" y="235" class="mono" font-size="12" font-weight="500" fill="${pColor}">${esc(project.urlLabel)} -&gt;</text>
  <text x="414" y="235" text-anchor="end" class="mono" font-size="11" fill="${t.textMuted}">${esc(project.metaRight)}</text>
  `;

  return wrapSvg(w, h, `${project.title} project card`, mode, defs, body);
}

function techIcon(id, t) {
  const c = t.tech;
  switch (id) {
    case 'ts':
      return `<rect x="2" y="2" width="24" height="24" rx="5" fill="${c.ts}"/>
        <text x="14" y="20" text-anchor="middle" class="sans" font-size="11.5" font-weight="800" fill="#ffffff">TS</text>`;
    case 'next':
      return `<circle cx="14" cy="14" r="11.5" fill="none" stroke="${c.next}" stroke-width="1.8"/>
        <path d="M10 19 V9.5 L20.5 21.5 M18 9.5 V15" fill="none" stroke="${c.next}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'react':
      return `<circle cx="14" cy="14" r="2.2" fill="${c.react}"/>
        <ellipse cx="14" cy="14" rx="11" ry="4.4" fill="none" stroke="${c.react}" stroke-width="1.4"/>
        <ellipse cx="14" cy="14" rx="11" ry="4.4" fill="none" stroke="${c.react}" stroke-width="1.4" transform="rotate(60 14 14)"/>
        <ellipse cx="14" cy="14" rx="11" ry="4.4" fill="none" stroke="${c.react}" stroke-width="1.4" transform="rotate(120 14 14)"/>`;
    case 'tailwind':
      return `<path d="M14 7.5 C10.6 7.5 8.5 9.2 7.6 12.6 C8.9 10.9 10.4 10.3 12.1 10.7 C13.1 10.95 13.8 11.65 14.55 12.45 C15.8 13.7 17.25 15.2 20.4 15.2 C23.8 15.2 25.9 13.5 26.8 10.1 C25.5 11.8 24 12.4 22.3 12 C21.3 11.75 20.6 11.05 19.85 10.25 C18.6 9 17.15 7.5 14 7.5 Z" transform="translate(-3.2, -0.4)" fill="${c.tailwind}"/>
        <path d="M7.6 15.2 C4.2 15.2 2.1 16.9 1.2 20.3 C2.5 18.6 4 18 5.7 18.4 C6.7 18.65 7.4 19.35 8.15 20.15 C9.4 21.4 10.85 22.9 14 22.9 C17.4 22.9 19.5 21.2 20.4 17.8 C19.1 19.5 17.6 20.1 15.9 19.7 C14.9 19.45 14.2 18.75 13.45 17.95 C12.2 16.7 10.75 15.2 7.6 15.2 Z" transform="translate(3.2, -1.6)" fill="${c.tailwind}"/>`;
    case 'supabase':
      return `<path d="M15.8 3.2 L6.5 15.2 H13.8 L12.2 24.8 L21.5 12.8 H14.2 Z" fill="${c.supabase}"/>`;
    case 'js':
      return `<rect x="2" y="2" width="24" height="24" rx="5" fill="${c.js}"/>
        <text x="15.5" y="20.5" text-anchor="middle" class="sans" font-size="11.5" font-weight="800" fill="#14171a">JS</text>`;
    case 'html':
      return `<path d="M5 4 H23 L21.2 21.5 L14 24 L6.8 21.5 Z" fill="${c.html}"/>
        <text x="14" y="17.5" text-anchor="middle" class="sans" font-size="9.5" font-weight="800" fill="#ffffff">5</text>`;
    case 'css':
      return `<path d="M5 4 H23 L21.2 21.5 L14 24 L6.8 21.5 Z" fill="${c.css}"/>
        <text x="14" y="17.5" text-anchor="middle" class="sans" font-size="9.5" font-weight="800" fill="#ffffff">3</text>`;
    case 'python':
      return `<path d="M14 4 C9.6 4 9.9 5.9 9.9 5.9 V8.5 H14.2 V9.4 H8 C8 9.4 5 9.1 5 13.6 C5 18.1 7.6 17.9 7.6 17.9 H9.2 V15.7 C9.2 15.7 9.1 13.1 11.7 13.1 H16 C16 13.1 18.4 13.15 18.4 10.8 V6.6 C18.4 6.6 18.8 4 14 4 Z" fill="${c.python}"/>
        <path d="M14 24 C18.4 24 18.1 22.1 18.1 22.1 V19.5 H13.8 V18.6 H20 C20 18.6 23 18.9 23 14.4 C23 9.9 20.4 10.1 20.4 10.1 H18.8 V12.3 C18.8 12.3 18.9 14.9 16.3 14.9 H12 C12 14.9 9.6 14.85 9.6 17.2 V21.4 C9.6 21.4 9.2 24 14 24 Z" fill="${c.pythonAlt}"/>
        <circle cx="11.6" cy="6.6" r="1" fill="#ffffff"/>
        <circle cx="16.4" cy="21.4" r="1" fill="#14171a"/>`;
    default:
      return `<path d="M14 4.8 L24.5 22.5 H3.5 Z" fill="${c.vercel}"/>`;
  }
}

function buildTechTile(mode, t, item) {
  const w = 176;
  const h = 76;
  const body = `
  <rect x="2" y="3" width="172" height="70" rx="10" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
  <g transform="translate(13, 22.5) scale(1.1)">${techIcon(item.id, t)}</g>
  <text x="54" y="35" class="sans" font-size="14" font-weight="600" fill="${t.textPrimary}">${esc(item.name)}</text>
  <text x="54" y="52" class="mono" font-size="10.8" fill="${t.textMuted}">${esc(item.role)}</text>
  `;
  return wrapSvg(w, h, `${item.name} (${item.role})`, mode, '', body);
}

function buildDoomsdayTrigger(mode, t) {
  const w = 220;
  const h = 30;
  const body = `
  <rect x="1" y="1" width="218" height="28" rx="7" fill="${t.surface}" stroke="${t.accentBorder}" stroke-width="1"/>
  <path d="M6 10 V6 H10 M210 6 H214 V10 M6 20 V24 H10 M210 24 H214 V20" fill="none" stroke="${t.accent}" stroke-width="1" stroke-opacity="0.55"/>
  <circle cx="18" cy="15" r="2.6" fill="${t.accent}" class="pulse-dot"/>
  <text x="115" y="18.6" text-anchor="middle" class="mono" font-size="11" font-weight="600" fill="${t.textPrimary}"><tspan fill="${t.accent}">$</tspan> inspect doomsday.cfg</text>
  `;
  return wrapSvg(w, h, '$ inspect doomsday.cfg', mode, '', body);
}

function buildDoomsdayCard(mode, t) {
  const w = 440;
  const h = 228;
  const steel = mode === 'dark' ? '#cbd5e1' : '#334155';
  const steelDim = mode === 'dark' ? '#64748b' : '#64748b';
  const maskFill = mode === 'dark' ? 'rgba(15, 23, 30, 0.72)' : 'rgba(15, 23, 42, 0.06)';
  const grilleFill = mode === 'dark' ? 'rgba(52, 211, 153, 0.09)' : 'rgba(5, 150, 105, 0.08)';
  const dotColor = mode === 'dark' ? '#334155' : '#cbd5e1';

  const dots = [];
  for (let gx = 32; gx <= 186; gx += 16) {
    for (let gy = 62; gy <= 198; gy += 16) {
      dots.push(`<circle cx="${gx}" cy="${gy}" r="0.9" fill="${dotColor}" opacity="0.55"/>`);
    }
  }

  const p1 = renderPill(214, 182, 'CAD WIREFRAME', {
    bg: t.accentSoft,
    border: t.accentBorder,
    color: t.accent,
    fontSize: 9.2,
    padX: 7,
    height: 20,
  });
  const p2 = renderPill(214 + p1.width + 6, 182, 'PURE SVG', {
    bg: t.chipBg,
    border: t.border,
    color: t.textSecondary,
    fontSize: 9.2,
    padX: 7,
    height: 20,
  });

  const defs = `
    <clipPath id="dd-clip-${mode}">
      <rect x="3" y="4" width="434" height="220" rx="12"/>
    </clipPath>
    <clipPath id="dd-chamber-${mode}">
      <rect x="18" y="48" width="180" height="164" rx="8"/>
    </clipPath>
    <linearGradient id="dd-header-${mode}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${t.surfaceAlt}"/>
      <stop offset="100%" stop-color="${t.surface}"/>
    </linearGradient>
    <linearGradient id="dd-scan-${mode}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="0"/>
      <stop offset="80%" stop-color="${t.accent}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="${t.accent}" stop-opacity="0.85"/>
    </linearGradient>
  `;

  const body = `
  <rect x="3" y="4" width="434" height="220" rx="12" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
  <g clip-path="url(#dd-clip-${mode})">
    <rect x="3" y="4" width="434" height="34" fill="url(#dd-header-${mode})"/>
    <line x1="3" y1="38.5" x2="437" y2="38.5" stroke="${t.border}" stroke-width="1"/>
    <circle cx="22" cy="21" r="4.5" fill="${t.dotClose}" opacity="0.9"/>
    <circle cx="37" cy="21" r="4.5" fill="${t.dotMin}" opacity="0.9"/>
    <circle cx="52" cy="21" r="4.5" fill="${t.dotMax}" opacity="0.9"/>
    <text x="220" y="25" text-anchor="middle" class="mono" font-size="10.8" fill="${t.textMuted}">doomsday.cfg // STANDBY</text>
    <g transform="translate(382, 15.5)">
      <circle cx="4" cy="5.5" r="3.2" fill="${t.accent}" class="pulse-dot"/>
      <text x="12" y="9" class="mono" font-size="10" fill="${t.accent}">live</text>
    </g>

    <!-- Left CAD wireframe chamber -->
    <rect x="18" y="48" width="180" height="164" rx="8" fill="${t.canvas}" stroke="${t.borderSubtle}" stroke-width="1"/>
    <g clip-path="url(#dd-chamber-${mode})">
      ${dots.join('')}
      <!-- Subtle corner reticle brackets -->
      <path d="M26 64 V56 H34 M182 56 H190 V64 M26 196 V204 H34 M182 204 H190 V196" fill="none" stroke="${t.accent}" stroke-width="1.2" stroke-opacity="0.7"/>

      <!-- Doctor Doom CAD Wireframe (standalone, brushed steel + emerald) -->
      <g transform="translate(108, 130) scale(0.56)">
        <!-- Outer angular cloak hood -->
        <path d="M0 -116 L-68 -80 L-92 0 L-82 94 L-44 118 M0 -116 L68 -80 L92 0 L82 94 L44 118" fill="none" stroke="${t.accent}" stroke-width="2.6" stroke-linecap="square" stroke-linejoin="miter"/>
        <!-- Inner hood fold -->
        <path d="M0 -98 L-50 -64 L-70 6 L-60 76 M0 -98 L50 -64 L70 6 L60 76" fill="none" stroke="${steelDim}" stroke-width="1.5" stroke-dasharray="4 5" stroke-opacity="0.65"/>
        <!-- Brushed-steel faceted faceplate -->
        <path d="M-38 -74 L38 -74 L56 -48 L60 -8 L50 38 L36 74 L18 92 L-18 92 L-36 74 L-50 38 L-60 -8 L-56 -48 Z" fill="${maskFill}" stroke="${steel}" stroke-width="2.5" stroke-linejoin="miter"/>
        <!-- Brow plane & vertical nasal ridge -->
        <path d="M-46 -26 L-12 -14 L0 -20 L12 -14 L46 -26 M0 -74 V-18 M0 -10 V32" fill="none" stroke="${steel}" stroke-width="1.7" stroke-opacity="0.88"/>
        <!-- Cheek bevels -->
        <path d="M-50 18 L-24 30 L-32 74 M50 18 L24 30 L32 74" fill="none" stroke="${steelDim}" stroke-width="1.4" stroke-opacity="0.75"/>
        <!-- Emerald forehead diamond -->
        <path d="M0 -50 L7 -42 L0 -34 L-7 -42 Z" fill="${grilleFill}" stroke="${t.accent}" stroke-width="1.7"/>
        <!-- Sharp angular emerald eye slits -->
        <path d="M-38 -6 L-10 -1 L-12 7 L-36 3 Z" fill="${t.accent}" stroke="${t.accent}" stroke-width="1"/>
        <path d="M38 -6 L10 -1 L12 7 L36 3 Z" fill="${t.accent}" stroke="${t.accent}" stroke-width="1"/>
        <!-- Riveted metallic mouth grille -->
        <path d="M-26 38 H26 L22 72 H-22 Z" fill="${grilleFill}" stroke="${t.accent}" stroke-width="1.8"/>
        <path d="M-16 38 V72 M-6 38 V72 M6 38 V72 M16 38 V72 M-24 50 H24 M-23 61 H23" stroke="${steel}" stroke-width="1.4" stroke-opacity="0.9"/>
        <!-- Corner rivets -->
        <circle cx="-36" cy="34" r="2.2" fill="${t.accent}"/>
        <circle cx="36" cy="34" r="2.2" fill="${t.accent}"/>
        <circle cx="-30" cy="68" r="2" fill="${steel}"/>
        <circle cx="30" cy="68" r="2" fill="${steel}"/>
      </g>

      <!-- Slow vertical emerald scanline -->
      <rect x="18" y="48" width="180" height="22" fill="url(#dd-scan-${mode})" class="doom-scan"/>
    </g>

    <!-- Right telemetry column -->
    <text x="214" y="65" class="mono" font-size="9.8" font-weight="600" letter-spacing="0.8" fill="${t.accent}">EASTER EGG // DOOMSDAY</text>
    <text x="214" y="88" class="sans" font-size="18.5" font-weight="700" letter-spacing="-0.3" fill="${t.textPrimary}">Doomsday Protocol</text>
    <line x1="214" y1="100.5" x2="418" y2="100.5" stroke="${t.borderSubtle}" stroke-width="1"/>

    <text x="214" y="121" class="mono" font-size="10.2" fill="${t.textMuted}">MODE</text>
    <text x="282" y="121" class="mono" font-size="10.2" fill="${t.textPrimary}">STANDBY</text>

    <text x="214" y="138" class="mono" font-size="10.2" fill="${t.textMuted}">ARMOR</text>
    <text x="282" y="138" class="mono" font-size="10.2" fill="${t.textPrimary}">BRUSHED STEEL</text>

    <text x="214" y="155" class="mono" font-size="10.2" fill="${t.textMuted}">SIGNAL</text>
    <text x="282" y="155" class="mono" font-size="10.2" fill="${t.textPrimary}">EMERALD // 532 NM</text>

    <text x="214" y="172" class="mono" font-size="10.2" fill="${t.textMuted}">STATUS</text>
    <text x="282" y="172" class="mono" font-size="10.2" font-weight="600" fill="${t.accent}">MONITORING</text>

    ${p1.svg}
    ${p2.svg}
  </g>
  `;
  return wrapSvg(w, h, 'Doomsday protocol CAD wireframe card', mode, defs, body);
}

function buildFooter(mode, t) {
  const w = 440;
  const h = 56;
  const steel = mode === 'dark' ? '#cbd5e1' : '#334155';
  const defs = `
    <clipPath id="ft-clip-${mode}">
      <rect x="3" y="4" width="434" height="48" rx="10"/>
    </clipPath>
    <linearGradient id="ft-beam-${mode}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${t.accent}" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="${t.accent}" stop-opacity="0"/>
    </linearGradient>
  `;
  const body = `
  <rect x="3" y="4" width="434" height="48" rx="10" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
  <g clip-path="url(#ft-clip-${mode})">
    <rect x="0" y="4" width="38" height="48" fill="url(#ft-beam-${mode})" class="footer-scan"/>
    <path d="M10 17 V11 H16 M424 11 H430 V17 M10 39 V45 H16 M424 45 H430 V39" fill="none" stroke="${t.accent}" stroke-width="1.2" stroke-opacity="0.55"/>
    <text x="24" y="32.5" class="mono" font-size="12.2" fill="${t.textSecondary}"><tspan fill="${t.accent}">$</tspan> echo &quot;thanks for stopping by&quot;</text>
    <!-- Minimalist steel/emerald Doom crest -->
    <g transform="translate(300, 19)">
      <path d="M9 1 L16 5.2 L14.8 13.8 L9 17 L3.2 13.8 L2 5.2 Z" fill="none" stroke="${t.accent}" stroke-width="1.15" stroke-linejoin="miter"/>
      <path d="M5.2 6.8 H12.8 L12 12.2 L9 14.2 L6 12.2 Z" fill="none" stroke="${steel}" stroke-width="1"/>
      <rect x="6.5" y="8.4" width="2" height="1.2" fill="${t.accent}"/>
      <rect x="9.5" y="8.4" width="2" height="1.2" fill="${t.accent}"/>
    </g>
    <g transform="translate(324, 22)">
      <circle cx="4.5" cy="6" r="3.4" fill="${t.accent}" class="pulse-dot"/>
      <text x="15" y="10.2" class="mono" font-size="12.5" font-weight="600" fill="${t.textPrimary}">S3cretCode</text>
    </g>
  </g>
  `;
  return wrapSvg(w, h, 'S3cretCode profile footer', mode, defs, body);
}

const aboutCards = [
  {
    key: 'about-build',
    label: '01 / HOW I BUILD',
    colorKey: 'accent',
    lines: [
      'Start with a real problem or class topic, then',
      'build something you can open and click through',
      'in a browser. TypeScript and Next.js for live',
      'sync, plain HTML/CSS/JS when static is faster.',
    ],
  },
  {
    key: 'about-now',
    label: '02 / WORKING ON',
    colorKey: 'secondary',
    lines: [
      'Refining GetPointr (remote phone guidance',
      'without remote control) and polishing smaller',
      'interactive science, history, and security',
      'projects built for the web.',
    ],
  },
];

const halfProjects = [
  {
    id: 'chargedup',
    eyebrow: '02 / SCIENCE SIMULATOR',
    status: 'LIVE',
    title: 'ChargedUP',
    titleSize: 20.5,
    lines: [
      'Interactive look at the battery chemistry',
      '(AA alkaline and NiMH) and DC motor physics',
      'behind an RC car, with virtual lab simulators.',
    ],
    stack: ['HTML', 'CSS', 'JavaScript', 'Canvas', 'Vercel'],
    urlLabel: 'chargedup1.vercel.app',
    metaRight: 'chem + physics',
  },
  {
    id: 'lakeside',
    eyebrow: '03 / INTERACTIVE MAP',
    status: 'LIVE',
    title: 'Lakeside Farm',
    titleSize: 20.5,
    lines: [
      '240 ha environmental farm plan pairing russet',
      'potatoes and hardneck garlic with runoff',
      'filtration, 4R habits, and winter park revenue.',
    ],
    stack: ['HTML', 'CSS', 'JavaScript', 'Python', 'Vercel'],
    urlLabel: 'lakeside-farm.vercel.app',
    metaRight: 'case study',
  },
  {
    id: 'artifacts',
    eyebrow: '04 / DIGITAL EXHIBITION',
    status: 'LIVE',
    title: '400 Years of Canadian Tech',
    titleLines: ['400 Years of', 'Canadian Tech'],
    titleSize: 16,
    lines: [
      '17-slide interactive exhibition tracing five',
      'artifacts across four centuries, with zero',
      'build step, keyboard shortcuts, and swipes.',
    ],
    stack: ['HTML', 'CSS', 'JavaScript', 'Canvas', 'Vercel'],
    urlLabel: 'artifacts-project.vercel.app',
    metaRight: 'history exhibit',
  },
  {
    id: 'cyberctf',
    eyebrow: '05 / SECURITY PUZZLE',
    status: 'REPO',
    title: 'CyberCTF',
    titleSize: 20.5,
    lines: [
      'Capture the Flag web challenge built to',
      'explore source obfuscation, steganography,',
      'and client-side logic through hidden clues.',
    ],
    stack: ['HTML', 'CSS', 'JavaScript', 'Steganography'],
    urlLabel: 'github.com/S3cretCode/CyberCTF',
    metaRight: 'ctf puzzle',
  },
];

const techItems = [
  { id: 'ts', name: 'TypeScript', role: 'language' },
  { id: 'next', name: 'Next.js', role: 'framework' },
  { id: 'react', name: 'React', role: 'ui library' },
  { id: 'tailwind', name: 'Tailwind CSS', role: 'styling' },
  { id: 'supabase', name: 'Supabase', role: 'realtime / db' },
  { id: 'js', name: 'JavaScript', role: 'language' },
  { id: 'html', name: 'HTML5', role: 'markup' },
  { id: 'css', name: 'CSS3', role: 'styles' },
  { id: 'python', name: 'Python', role: 'scripting' },
  { id: 'vercel', name: 'Vercel', role: 'deployment' },
];

const generated = [];
for (const mode of ['dark', 'light']) {
  const t = tokens.themes[mode];
  const files = [
    [`hero-terminal-${mode}.svg`, buildHeroTerminal(mode, t)],
    [`hero-lattice-${mode}.svg`, buildHeroLattice(mode, t)],
    ...aboutCards.map((c) => [
      `${c.key}-${mode}.svg`,
      buildAboutCard(mode, t, { ...c, color: t[c.colorKey] }),
    ]),
    [`project-getpointr-${mode}.svg`, buildGetPointrCard(mode, t)],
    [`project-getpointr-stage-${mode}.svg`, buildGetPointrStage(mode, t)],
    ...halfProjects.map((p) => [`project-${p.id}-${mode}.svg`, buildProjectCard(mode, t, p)]),
    ...techItems.map((item) => [`tech-${item.id}-${mode}.svg`, buildTechTile(mode, t, item)]),
    [`doomsday-trigger-${mode}.svg`, buildDoomsdayTrigger(mode, t)],
    [`doomsday-card-${mode}.svg`, buildDoomsdayCard(mode, t)],
    [`footer-${mode}.svg`, buildFooter(mode, t)],
  ];
  for (const [name, content] of files) {
    fs.writeFileSync(path.join(assetsDir, name), content, 'utf8');
    generated.push(name);
  }
}

console.log(`Generated ${generated.length} responsive SVG assets in ${assetsDir}`);
