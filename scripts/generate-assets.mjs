import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const assetsDir = path.join(rootDir, 'assets');
const tokens = JSON.parse(fs.readFileSync(path.join(rootDir, 'design-tokens.json'), 'utf8'));

fs.mkdirSync(assetsDir, { recursive: true });

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Deterministic FNV-1a hash + mulberry32 PRNG for the algorithmic hero graphic.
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
  const { bg, border, color, fontSize = 10.5, mono = true, padX = 8, height = 21 } = opts;
  const width = (mono ? estimateMonoWidth(label, fontSize) : Math.ceil(label.length * fontSize * 0.56)) + padX * 2;
  const fontAttr = mono ? 'class="mono"' : 'class="sans"';
  return {
    width,
    svg: `<g transform="translate(${x}, ${y})">
      <rect width="${width}" height="${height}" rx="6" fill="${bg}" stroke="${border}" stroke-width="1"/>
      <text x="${width / 2}" y="${height / 2 + 3.5}" text-anchor="middle" ${fontAttr} font-size="${fontSize}" font-weight="500" fill="${color}">${esc(label)}</text>
    </g>`,
  };
}

function renderPillRow(startX, y, labels, opts) {
  let x = startX;
  const gap = opts.gap ?? 6;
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
    @media (prefers-reduced-motion: reduce) {
      .blink, .pulse-dot, .signal-flow, .signal-flow-slow, .ring-pulse, .cursor-float, .node-a, .node-b, .node-c {
        animation: none !important;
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
  for (let gx = x0 + 18; gx < x0 + w - 12; gx += 18) {
    for (let gy = y0 + 18; gy < y0 + h - 38; gy += 18) {
      dots.push(`<circle cx="${gx}" cy="${gy}" r="0.9" fill="${t.border}" opacity="0.72"/>`);
    }
  }

  const curves = [];
  const curveCount = 7;
  const centerY = y0 + (h - 32) / 2;
  const highlightNodes = [];

  for (let i = 0; i < curveCount; i += 1) {
    const freq1 = 0.014 + rand() * 0.016;
    const freq2 = 0.028 + rand() * 0.022;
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
      curves.push(`<path d="${d}" fill="none" stroke="${t.accent}" stroke-width="1.5" opacity="0.38"/>`);
      curves.push(`<path d="${d}" fill="none" stroke="${t.accent}" stroke-width="2" stroke-linecap="round" class="signal-flow"/>`);
    } else if (i === 4) {
      curves.push(`<path d="${d}" fill="none" stroke="${t.secondary}" stroke-width="1.3" opacity="0.32"/>`);
      curves.push(`<path d="${d}" fill="none" stroke="${t.secondary}" stroke-width="1.8" stroke-linecap="round" class="signal-flow-slow"/>`);
    } else {
      const opacity = (0.16 + rand() * 0.16).toFixed(2);
      curves.push(`<path d="${d}" fill="none" stroke="${t.textMuted}" stroke-width="1" opacity="${opacity}"/>`);
    }
  }

  // Keep exactly 12 clean lattice nodes.
  const nodesSvg = highlightNodes
    .slice(0, 12)
    .map((n, idx) => {
      const color = n.group === 'accent' ? t.accent : t.secondary;
      const cls = idx % 3 === 0 ? 'node-a' : idx % 3 === 1 ? 'node-b' : 'node-c';
      return `<g class="${cls}">
        <circle cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="4.5" fill="${color}" opacity="0.18"/>
        <circle cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="2" fill="${color}"/>
      </g>`;
    })
    .join('\n');

  // Subtle vertical axis ticks framing the field.
  const axisLine = `<line x1="${x0 + 14}" y1="${centerY.toFixed(1)}" x2="${x0 + w - 14}" y2="${centerY.toFixed(1)}" stroke="${t.border}" stroke-width="1" stroke-dasharray="3 4"/>`;

  return { dots: dots.join(''), axisLine, curves: curves.join('\n'), nodesSvg };
}

function buildHero(mode, t) {
  const w = 880;
  const h = 308;
  const divX = 516;
  const lattice = generateSignalLattice(t, divX, 37, w - divX, h - 37);

  const defs = `
    <clipPath id="hero-clip">
      <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="12"/>
    </clipPath>
    <clipPath id="lattice-clip">
      <rect x="${divX + 1}" y="37" width="${w - divX - 2}" height="${h - 38}"/>
    </clipPath>
    <linearGradient id="header-grad-${mode}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${t.surfaceAlt}"/>
      <stop offset="100%" stop-color="${t.surface}"/>
    </linearGradient>
    <linearGradient id="lattice-bg-${mode}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${t.surfaceAlt}" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="${t.canvas}" stop-opacity="0.45"/>
    </linearGradient>
  `;

  const body = `
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="12" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
  <g clip-path="url(#hero-clip)">
    <!-- Window Title Bar -->
    <rect x="0" y="0" width="${w}" height="36" fill="url(#header-grad-${mode})"/>
    <line x1="0" y1="36.5" x2="${w}" y2="36.5" stroke="${t.border}" stroke-width="1"/>
    <circle cx="20" cy="18.5" r="4.8" fill="${t.dotClose}" opacity="0.88"/>
    <circle cx="36" cy="18.5" r="4.8" fill="${t.dotMin}" opacity="0.88"/>
    <circle cx="52" cy="18.5" r="4.8" fill="${t.dotMax}" opacity="0.88"/>
    <text x="${w / 2}" y="22.5" text-anchor="middle" class="mono" font-size="11.5" fill="${t.textMuted}">s3cretcode@github: ~</text>
    <g transform="translate(${w - 72}, 13)">
      <circle cx="4" cy="5.5" r="3.4" fill="${t.accent}" class="pulse-dot"/>
      <text x="14" y="9.5" class="mono" font-size="10.5" fill="${t.accent}">active</text>
    </g>

    <!-- Left Pane: Terminal Session -->
    <g class="s1">
      <text x="28" y="68" class="mono" font-size="12" fill="${t.textMuted}"><tspan fill="${t.accent}">$</tspan> whoami</text>
      <text x="28" y="103" class="sans" font-size="29" font-weight="700" letter-spacing="-0.6" fill="${t.textPrimary}">S3cretCode</text>
      <text x="28" y="125" class="sans" font-size="12.5" fill="${t.textSecondary}">interactive web apps, science tools, and browser experiments</text>
    </g>

    <g class="s2">
      <text x="28" y="160" class="mono" font-size="12" fill="${t.textMuted}"><tspan fill="${t.accent}">$</tspan> cat focus.txt</text>
      <text x="28" y="182" class="sans" font-size="12.5" fill="${t.textPrimary}">I build web projects that people can open and test right away.</text>
      <text x="28" y="201" class="sans" font-size="12.5" fill="${t.textSecondary}">Clear UI on the surface, real mechanics underneath.</text>
    </g>

    <g class="s3">
      <text x="28" y="233" class="mono" font-size="12" fill="${t.textMuted}"><tspan fill="${t.accent}">$</tspan> ls ./shipped</text>
      <text x="28" y="253" class="mono" font-size="11" fill="${t.accent}">getpointr/  <tspan fill="${t.secondary}">chargedup/</tspan>  lakeside-farm/  <tspan fill="${t.secondary}">artifacts/</tspan>  cyberctf/</text>
    </g>

    <g class="s4">
      <text x="28" y="283" class="mono" font-size="12" fill="${t.accent}">$</text>
      <rect x="41" y="271.5" width="7.5" height="14" rx="1.5" fill="${t.accent}" class="blink"/>
    </g>

    <!-- Divider -->
    <line x1="${divX}.5" y1="36" x2="${divX}.5" y2="${h}" stroke="${t.border}" stroke-width="1"/>

    <!-- Right Pane: Deterministic Signal Lattice -->
    <g clip-path="url(#lattice-clip)">
      <rect x="${divX + 1}" y="37" width="${w - divX - 1}" height="${h - 37}" fill="url(#lattice-bg-${mode})"/>
      <text x="${divX + 20}" y="60" class="mono" font-size="10" letter-spacing="0.8" fill="${t.textMuted}">SIGNAL LATTICE // DETERMINISTIC</text>
      ${lattice.dots}
      ${lattice.axisLine}
      ${lattice.curves}
      ${lattice.nodesSvg}
      <!-- Right Pane Telemetry Footer -->
      <line x1="${divX + 1}" y1="${h - 36.5}" x2="${w}" y2="${h - 36.5}" stroke="${t.borderSubtle}" stroke-width="1"/>
      <text x="${divX + 20}" y="${h - 14.5}" class="mono" font-size="10.2" fill="${t.textMuted}">SEED <tspan fill="${t.textPrimary}">0xS3CR3T</tspan></text>
      <text x="${divX + 178}" y="${h - 14.5}" class="mono" font-size="10.2" fill="${t.textMuted}">REPOS <tspan fill="${t.accent}">05</tspan></text>
      <text x="${divX + 278}" y="${h - 14.5}" class="mono" font-size="10.2" fill="${t.textMuted}">LIVE <tspan fill="${t.secondary}">04</tspan></text>
    </g>
  </g>
  `;

  return wrapSvg(w, h, 'S3cretCode terminal hero and deterministic signal lattice', mode, defs, body);
}

function buildAboutBento(mode, t) {
  const w = 880;
  const h = 146;
  const cardW = 282;
  const cardH = 144;
  const gap = 17;

  const cards = [
    {
      label: '01 / HOW I BUILD',
      color: t.accent,
      lines: [
        'Start with a real problem or class',
        'topic, then turn it into something',
        'interactive you can actually click',
        'through in a browser.',
      ],
    },
    {
      label: '02 / WORKING ON',
      color: t.secondary,
      lines: [
        'Refining GetPointr (remote phone',
        'guidance without remote control)',
        'and polishing smaller web',
        'simulations and visual tools.',
      ],
    },
    {
      label: '03 / STACK CHOICE',
      color: t.projects.chargedup,
      lines: [
        'TypeScript, Next.js, and Supabase',
        'when an app needs live sync. Plain',
        'HTML, CSS, and JS when a',
        'zero-build static site is faster.',
      ],
    },
  ];

  const body = cards
    .map((card, i) => {
      const cx = i * (cardW + gap);
      const textLines = card.lines
        .map(
          (line, li) =>
            `<text x="20" y="${61 + li * 19}" class="sans" font-size="12.5" fill="${t.textSecondary}">${esc(line)}</text>`
        )
        .join('\n');
      return `<g transform="translate(${cx}, 1)">
        <rect x="0.5" y="0" width="${cardW - 1}" height="${cardH}" rx="12" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
        <circle cx="24" cy="27" r="3" fill="${card.color}"/>
        <text x="35" y="31" class="mono" font-size="10.2" font-weight="600" letter-spacing="0.7" fill="${t.textMuted}">${esc(card.label)}</text>
        <line x1="20" y1="42" x2="${cardW - 20}" y2="42" stroke="${t.borderSubtle}" stroke-width="1"/>
        ${textLines}
      </g>`;
    })
    .join('\n');

  return wrapSvg(w, h, 'About S3cretCode bento cards', mode, '', body);
}

function renderProjectLogo(id, mode, t) {
  if (id === 'getpointr') {
    // Gentle Beacon mark from GetPointr/src/components/Logo.tsx (40x40)
    return `<g transform="translate(28, 49)">
      <rect width="40" height="40" rx="10" fill="#232830"/>
      <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="9.25" stroke="#F6F5F0" stroke-opacity="0.16" stroke-width="1.5" fill="none"/>
      <path d="M 23.8 30.8 A 11.5 11.5 0 1 1 30.8 23.6" fill="none" stroke="#78A3C8" stroke-width="3.6" stroke-linecap="round"/>
      <circle cx="19.5" cy="19.5" r="4.2" fill="#F6F5F0"/>
      <path d="M 23.4 23.4 L 31.8 26.5 L 28.4 28.0 L 31.3 30.9 L 29.5 32.7 L 26.6 29.8 L 25.1 33.2 Z" fill="#F6F5F0"/>
    </g>`;
  }
  if (id === 'chargedup') {
    // RC-car battery mark from ChargeLab/assets/logo.svg (100x100 scaled into 32x32)
    return `<g transform="translate(24, 49)">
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
    // Contour + shoreline mark from Agriculture Summit/favicon.svg (64x64 scaled 0.5 to 32x32)
    return `<g transform="translate(24, 49) scale(0.5)">
      <rect x="2" y="2" width="60" height="60" rx="12" fill="#FFFFFF" stroke="${mode === 'dark' ? '#DFE4DF' : '#cbd5cd'}" stroke-width="3"/>
      <path d="M12 22 C24 18, 34 24, 44 20" fill="none" stroke="#1F5E3B" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M12 33 C24 29, 34 35, 44 31" fill="none" stroke="#1F5E3B" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M12 44 C24 40, 34 46, 44 42" fill="none" stroke="#1F5E3B" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M51 14 C48 26, 52 38, 49 50" fill="none" stroke="#1D5F8A" stroke-width="4.5" stroke-linecap="round"/>
    </g>`;
  }
  if (id === 'artifacts') {
    // Grandfather clock mark from ID Artifacts Project/assets/favicon.svg (native 32x32)
    return `<g transform="translate(24, 49)">
      <rect width="32" height="32" rx="7" fill="#0a0a0f" stroke="${t.border}" stroke-width="${mode === 'dark' ? '1' : '0'}"/>
      <rect x="2.5" y="2.5" width="27" height="27" rx="5" fill="none" stroke="#c9a84c" stroke-opacity="0.55" stroke-width="1.2"/>
      <circle cx="16" cy="16" r="8.2" fill="none" stroke="#c9a84c" stroke-width="1.4"/>
      <line x1="16" y1="16" x2="16" y2="10.8" stroke="#c9a84c" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="16" y1="16" x2="19.8" y2="18.2" stroke="#c9a84c" stroke-width="1.4" stroke-linecap="round"/>
      <circle cx="16" cy="16" r="1.3" fill="#c9a84c"/>
    </g>`;
  }
  // cyberctf: matching custom emblem (flag pennant + keyhole)
  return `<g transform="translate(24, 49)">
    <rect width="32" height="32" rx="7" fill="#0b1118" stroke="#22d3ee" stroke-opacity="0.45" stroke-width="1"/>
    <line x1="10" y1="7.5" x2="10" y2="24.5" stroke="#e6edf3" stroke-width="1.9" stroke-linecap="round"/>
    <path d="M10.5 8.5 L23.5 11.8 L10.5 16.5 Z" fill="#22d3ee" opacity="0.92"/>
    <rect x="16" y="18.5" width="8.5" height="6.5" rx="1.6" fill="#0b1118" stroke="#34d399" stroke-width="1.4"/>
    <path d="M18 18.5 V16.4 A2.25 2.25 0 0 1 22.5 16.4 V18.5" fill="none" stroke="#34d399" stroke-width="1.3"/>
    <circle cx="20.25" cy="21.7" r="1" fill="#34d399"/>
  </g>`;
}

function buildGetPointrCard(mode, t) {
  const w = 880;
  const h = 204;
  const pColor = t.projects.getpointr;

  const defs = `
    <clipPath id="gp-stage-clip">
      <rect x="606" y="20" width="248" height="164" rx="10"/>
    </clipPath>
    <radialGradient id="gp-glow-${mode}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${pColor}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="${pColor}" stop-opacity="0"/>
    </radialGradient>
  `;

  const pills = renderPillRow(28, 159, ['TypeScript', 'Next.js', 'Tailwind', 'Supabase', 'PWA', 'Vercel'], {
    bg: t.chipBg,
    border: t.border,
    color: t.textSecondary,
    fontSize: 9.8,
    padX: 6.5,
    height: 21,
    gap: 5,
  });

  const livePill = renderPill(134, 21, 'LIVE DEMO', {
    bg: t.accentSoft,
    border: t.accentBorder,
    color: pColor,
    fontSize: 9.8,
    padX: 7,
    height: 19,
  });

  const pwaPill = renderPill(134 + livePill.width + 6, 21, 'PWA', {
    bg: t.chipBg,
    border: t.border,
    color: t.textSecondary,
    fontSize: 9.8,
    padX: 7,
    height: 19,
  });

  const body = `
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="12" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
  <rect x="0.5" y="18" width="3" height="${h - 36}" rx="1.5" fill="${pColor}"/>

  <!-- Left Content Column -->
  <text x="28" y="34" class="mono" font-size="10.2" font-weight="600" letter-spacing="0.7" fill="${t.textMuted}">01 / FLAGSHIP</text>
  ${livePill.svg}
  ${pwaPill.svg}

  ${renderProjectLogo('getpointr', mode, t)}
  <text x="80" y="69" class="sans" font-size="23" font-weight="700" letter-spacing="-0.4" fill="${t.textPrimary}">GetPointr</text>
  <text x="80" y="87" class="sans" font-size="13" font-weight="600" fill="${pColor}">Point the way. Never take over.</text>
  <text x="28" y="114" class="sans" font-size="12.5" fill="${t.textSecondary}">Cross-device guidance prototype where helpers place live visual pointers</text>
  <text x="28" y="133" class="sans" font-size="12.5" fill="${t.textSecondary}">while sensitive areas stay blurred and the owner keeps 100% control.</text>

  ${pills}
  <text x="588" y="173" text-anchor="end" class="mono" font-size="10.8" font-weight="600" fill="${pColor}">getpointr.vercel.app -&gt;</text>

  <!-- Right Mini Device Stage -->
  <rect x="606" y="20" width="248" height="164" rx="10" fill="${t.surfaceAlt}" stroke="${t.border}" stroke-width="1"/>
  <g clip-path="url(#gp-stage-clip)">
    <circle cx="742" cy="108" r="78" fill="url(#gp-glow-${mode})"/>
    <!-- Subtle helper viewport grid -->
    <path d="M606 60 H854 M606 102 H854 M606 144 H854 M654 20 V184 M738 20 V184 M814 20 V184" stroke="${t.borderSubtle}" stroke-width="1"/>
    <!-- Status tag in stage (clear of phone frame) -->
    <rect x="615" y="30" width="76" height="18" rx="4" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
    <circle cx="624" cy="39" r="2.4" fill="${pColor}"/>
    <text x="631" y="42.2" class="mono" font-size="8" fill="${t.textSecondary}">PRIVACY ON</text>

    <!-- Phone frame -->
    <g transform="translate(700, 34)">
      <rect x="0" y="0" width="82" height="142" rx="13" fill="${t.canvas}" stroke="${t.border}" stroke-width="1.5"/>
      <rect x="28" y="6" width="26" height="4" rx="2" fill="${t.border}"/>
      <!-- Mock top card (blurred sensitive row) -->
      <rect x="9" y="19" width="64" height="28" rx="5" fill="${t.surfaceAlt}" stroke="${t.borderSubtle}" stroke-width="1"/>
      <rect x="15" y="26" width="28" height="5" rx="2.5" fill="${t.textMuted}" opacity="0.35"/>
      <rect x="15" y="35" width="44" height="5" rx="2.5" fill="${t.textMuted}" opacity="0.22"/>
      <!-- Blurred sensitive block -->
      <rect x="9" y="54" width="64" height="22" rx="5" fill="${t.chipBg}"/>
      <rect x="15" y="62.5" width="38" height="5" rx="2.5" fill="${t.textMuted}" opacity="0.28"/>
      <circle cx="61" cy="65" r="3" fill="${t.textMuted}" opacity="0.4"/>
      <!-- Highlighted interactive button targeted by pointer -->
      <rect x="9" y="86" width="64" height="22" rx="6" fill="${t.accentSoft}" stroke="${pColor}" stroke-width="1.2"/>
      <rect x="21" y="94.5" width="40" height="5" rx="2.5" fill="${pColor}" opacity="0.85"/>
      <!-- Bottom mock bar -->
      <rect x="9" y="116" width="29" height="15" rx="4" fill="${t.surfaceAlt}"/>
      <rect x="44" y="116" width="29" height="15" rx="4" fill="${t.surfaceAlt}"/>
      <!-- Animated pointer ring -->
      <circle cx="52" cy="97" r="9" fill="none" stroke="${pColor}" stroke-width="1.8" class="ring-pulse"/>
      <circle cx="52" cy="97" r="4" fill="none" stroke="${pColor}" stroke-width="1.6"/>
      <circle cx="52" cy="97" r="1.8" fill="${pColor}"/>
    </g>

    <!-- Helper cursor arrow -->
    <g class="cursor-float" transform="translate(762, 134)">
      <path d="M0 0 L0 19 L5 14.5 L8.8 21.5 L11.5 20 L7.7 13 L14 13 Z" fill="${pColor}" stroke="${t.canvas}" stroke-width="1.2" stroke-linejoin="round"/>
    </g>
    <!-- Quick caption chip -->
    <rect x="789" y="54" width="56" height="19" rx="5" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
    <text x="817" y="67" text-anchor="middle" class="mono" font-size="8.2" fill="${t.textSecondary}">Tap here</text>
  </g>
  `;

  return wrapSvg(w, h, 'GetPointr flagship project card', mode, defs, body);
}

function renderCornerMotif(id, color, t) {
  if (id === 'chargedup') {
    // Oscilloscope sine wave + minimal battery terminal schematic
    return `<g transform="translate(324, 46)">
      <rect width="84" height="42" rx="7" fill="${t.surfaceAlt}" stroke="${t.borderSubtle}" stroke-width="1"/>
      <line x1="8" y1="21" x2="76" y2="21" stroke="${t.border}" stroke-width="0.9" stroke-dasharray="2 3"/>
      <path d="M8 21 C15 8, 22 8, 29 21 C36 34, 43 34, 50 21 C57 8, 64 8, 71 21" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round"/>
      <circle cx="71" cy="21" r="2.2" fill="${color}"/>
    </g>`;
  }
  if (id === 'lakeside') {
    // Layered topographic contour arcs
    return `<g transform="translate(324, 46)">
      <rect width="84" height="42" rx="7" fill="${t.surfaceAlt}" stroke="${t.borderSubtle}" stroke-width="1"/>
      <path d="M8 34 Q28 18 46 24 T78 10" fill="none" stroke="${color}" stroke-width="1.4" opacity="0.45"/>
      <path d="M8 26 Q30 12 49 18 T78 6" fill="none" stroke="${color}" stroke-width="1.5" opacity="0.72"/>
      <path d="M12 39 Q34 26 54 31 T78 20" fill="none" stroke="${color}" stroke-width="1.6"/>
      <circle cx="52" cy="18" r="2.2" fill="${color}"/>
    </g>`;
  }
  if (id === 'artifacts') {
    // Minimal timeline ruler with 5 era nodes
    return `<g transform="translate(324, 46)">
      <rect width="84" height="42" rx="7" fill="${t.surfaceAlt}" stroke="${t.borderSubtle}" stroke-width="1"/>
      <line x1="12" y1="22" x2="72" y2="22" stroke="${t.border}" stroke-width="1.2"/>
      <circle cx="16" cy="20" r="2.6" fill="${color}" opacity="0.55"/>
      <circle cx="29" cy="20" r="2.6" fill="${color}" opacity="0.7"/>
      <circle cx="42" cy="20" r="3.2" fill="${color}"/>
      <circle cx="55" cy="20" r="2.6" fill="${color}" opacity="0.7"/>
      <circle cx="68" cy="20" r="2.6" fill="${color}" opacity="0.55"/>
      <text x="18" y="33" text-anchor="middle" class="mono" font-size="6.4" fill="${t.textMuted}">1600</text>
      <text x="66" y="33" text-anchor="middle" class="mono" font-size="6.4" fill="${t.textMuted}">2003</text>
    </g>`;
  }
  // cyberctf: terminal hex-block / keylock schematic
  return `<g transform="translate(324, 46)">
    <rect width="84" height="42" rx="7" fill="${t.surfaceAlt}" stroke="${t.borderSubtle}" stroke-width="1"/>
    <text x="10" y="18" class="mono" font-size="8.2" fill="${t.textMuted}">0x4F 0x4B</text>
    <text x="10" y="30" class="mono" font-size="8.2" fill="${color}">flag{...}</text>
    <rect x="61" y="18" width="13" height="10" rx="2" fill="none" stroke="${color}" stroke-width="1.3"/>
    <path d="M64 18 V14.5 A3.5 3.5 0 0 1 71 14.5 V18" fill="none" stroke="${color}" stroke-width="1.3"/>
  </g>`;
}

function buildHalfProjectCard(mode, t, project) {
  const w = 432;
  const h = 214;
  const pColor = t.projects[project.id];

  const statusWidth = estimateMonoWidth(project.status, 9.5) + 14;
  const statusBadge = renderPill(w - 24 - statusWidth, 16, project.status, {
    bg: project.status === 'LIVE' ? t.accentSoft : t.chipBg,
    border: project.status === 'LIVE' ? t.accentBorder : t.border,
    color: project.status === 'LIVE' ? pColor : t.textSecondary,
    fontSize: 9.5,
    padX: 7,
    height: 19,
  });

  const pills = renderPillRow(24, 146, project.stack, {
    bg: t.chipBg,
    border: t.border,
    color: t.textSecondary,
    fontSize: 10,
    padX: 7.5,
    height: 20,
    gap: 5.5,
  });

  const descSvg = project.lines
    .map(
      (line, idx) =>
        `<text x="24" y="${100 + idx * 16.5}" class="sans" font-size="12.2" fill="${t.textSecondary}">${esc(line)}</text>`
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
            `<text x="66" y="${62 + idx * 17}" class="sans" font-size="${project.titleSize ?? 14.5}" font-weight="700" letter-spacing="-0.2" fill="${t.textPrimary}">${esc(line)}</text>`
        )
        .join('\n')
    : `<text x="66" y="71" class="sans" font-size="${project.titleSize ?? 19}" font-weight="700" letter-spacing="-0.3" fill="${t.textPrimary}">${esc(project.title)}</text>`;

  const body = `
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="12" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
  <rect x="18" y="0.5" width="44" height="2.5" rx="1.25" fill="${pColor}"/>

  <text x="24" y="30" class="mono" font-size="10" font-weight="600" letter-spacing="0.7" fill="${t.textMuted}">${esc(project.eyebrow)}</text>
  ${statusBadge.svg}

  ${renderProjectLogo(project.id, mode, t)}
  ${titleSvg}
  ${renderCornerMotif(project.id, pColor, t)}

  ${descSvg}
  ${pills}

  <line x1="24" y1="179.5" x2="${w - 24}" y2="179.5" stroke="${t.borderSubtle}" stroke-width="1"/>
  <text x="24" y="199" class="mono" font-size="10.8" font-weight="500" fill="${pColor}">${esc(project.urlLabel)} -&gt;</text>
  <text x="${w - 24}" y="199" text-anchor="end" class="mono" font-size="10.2" fill="${t.textMuted}">${esc(project.metaRight)}</text>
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
      // Vercel triangle
      return `<path d="M14 4.8 L24.5 22.5 H3.5 Z" fill="${c.vercel}"/>`;
  }
}

function buildStack(mode, t) {
  const w = 880;
  const h = 218;
  const items = [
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

  const tileW = 156;
  const tileH = 64;
  const gapX = 12;
  const gapY = 12;
  const startX = 26;
  const startY = 60;

  const tiles = items
    .map((item, idx) => {
      const col = idx % 5;
      const row = Math.floor(idx / 5);
      const tx = startX + col * (tileW + gapX);
      const ty = startY + row * (tileH + gapY);
      return `<g transform="translate(${tx}, ${ty})">
        <rect x="0.5" y="0.5" width="${tileW - 1}" height="${tileH - 1}" rx="8" fill="${t.surfaceAlt}" stroke="${t.borderSubtle}" stroke-width="1"/>
        <g transform="translate(13, 18)">${techIcon(item.id, t)}</g>
        <text x="50" y="29.5" class="sans" font-size="12.5" font-weight="600" fill="${t.textPrimary}">${esc(item.name)}</text>
        <text x="50" y="45" class="mono" font-size="9.8" fill="${t.textMuted}">${esc(item.role)}</text>
      </g>`;
    })
    .join('\n');

  const body = `
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="12" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
  <text x="26" y="30" class="mono" font-size="10.5" font-weight="600" letter-spacing="0.8" fill="${t.textMuted}">TOOLS &amp; STACK</text>
  <text x="${w - 26}" y="30" text-anchor="end" class="mono" font-size="10.2" fill="${t.textMuted}">used across public repos</text>
  <line x1="26" y1="43.5" x2="${w - 26}" y2="43.5" stroke="${t.borderSubtle}" stroke-width="1"/>
  ${tiles}
  `;

  return wrapSvg(w, h, 'Tools and tech stack grid', mode, '', body);
}

function buildFooter(mode, t) {
  const w = 880;
  const h = 56;
  const body = `
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="10" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
  <text x="24" y="32.5" class="mono" font-size="12" fill="${t.textSecondary}"><tspan fill="${t.accent}">$</tspan> echo &quot;thanks for stopping by&quot;</text>
  <g transform="translate(${w - 114}, 23)">
    <circle cx="4" cy="5.5" r="3.2" fill="${t.accent}" class="pulse-dot"/>
    <text x="14" y="9.5" class="mono" font-size="11.5" font-weight="600" fill="${t.textPrimary}">S3cretCode</text>
  </g>
  `;
  return wrapSvg(w, h, 'S3cretCode profile footer', mode, '', body);
}

const halfProjects = [
  {
    id: 'chargedup',
    eyebrow: '02 / SCIENCE SIMULATOR',
    status: 'LIVE',
    title: 'ChargedUP',
    titleSize: 19.5,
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
    titleSize: 19.5,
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
    titleSize: 14.5,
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
    titleSize: 19.5,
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

const generated = [];
for (const mode of ['dark', 'light']) {
  const t = tokens.themes[mode];
  const files = [
    [`hero-${mode}.svg`, buildHero(mode, t)],
    [`about-bento-${mode}.svg`, buildAboutBento(mode, t)],
    [`project-getpointr-${mode}.svg`, buildGetPointrCard(mode, t)],
    ...halfProjects.map((p) => [`project-${p.id}-${mode}.svg`, buildHalfProjectCard(mode, t, p)]),
    [`stack-${mode}.svg`, buildStack(mode, t)],
    [`footer-${mode}.svg`, buildFooter(mode, t)],
  ];
  for (const [name, content] of files) {
    fs.writeFileSync(path.join(assetsDir, name), content, 'utf8');
    generated.push(name);
  }
}

console.log(`Generated ${generated.length} SVG assets in ${assetsDir}`);
