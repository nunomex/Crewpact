/*
 * O ícone da app: "a cauda e o sol" (a 1 de design/icone-3.html, escolhida a 2026-12-26). UM desenho, todos os ficheiros:
 *   node scripts/build-icon.js
 * design/icone/*.svg = os vetores (a prova do desenho próprio) · assets/*.png = o que o app.json usa, a 1024 × 1024:
 *   icon · icon-dark · icon-tinted            iPhone de dia, de noite e de uma só cor (opacos; os cantos corta-os o iPhone)
 *   adaptive-icon · adaptive-monochrome       Android (transparentes; o fundo é o adaptiveIcon.backgroundColor)
 *   splash-icon · splash-icon-dark            o ecrã de abertura (o ícone já com os cantos)
 * Sem dependências: pinta os pixels e codifica o PNG com o zlib do Node.
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const S = 1024;    // lado
const SUB = 8;     // linhas por pixel (na horizontal a conta é exata)

// ── o desenho, numa folha de 100 × 100 ──
const SOL = { cx: 63, cy: 57, r: 25 };
const COSTAS = [['C', 70, 95, 34, 92, 7, 82.5], ['C', 5, 81.5, 5, 79.5, 7, 79], ['L', 27.5, 76]];
const CAUDA = [['M', 21, 17], ['L', 38.5, 17], ['L', 79, 72.5], ['L', 100, 70], ['L', 100, 93], ...COSTAS];
// No Android a fuselagem continua para lá da borda: cada telemóvel corta o ícone à sua maneira.
const LONGA = [['M', 21, 17], ['L', 38.5, 17], ['L', 79, 72.5], ['L', 170, 61.7], ['L', 170, 93], ['L', 100, 93], ...COSTAS];
// O intervalo entre a cauda e o sol quando tudo tem a mesma cor (Android): a mesma cauda, 2 mais larga do lado do sol.
const FOLGA = [['M', 38.5, 13], ['L', 40.1, 15.8], ['L', 79.9, 70.4], ['L', 170, 59.7], ['L', 170, 95], ['L', 21, 95]];
// Android: 108 dp de tela; 1 unidade = 0,61 dp, ao centro, para a ponta da cauda ficar dentro da zona que nunca se corta.
const TELA = { k: 0.61 * (100 / 108), o: 50 - 50 * 0.61 * (100 / 108) };
const CHEIO = { k: 1, o: 0 };
const QUADRADO = (() => {   // o quadrado de cantos redondos do iPhone (superelipse)
  const p = [];
  for (let a = 0; a < 360; a += 1) {
    const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180);
    p.push([a ? 'L' : 'M', +(50 + 50 * Math.sign(c) * Math.abs(c) ** 0.4).toFixed(3), +(50 + 50 * Math.sign(s) * Math.abs(s) ** 0.4).toFixed(3)]);
  }
  return p;
})();

// ── as versões (as cores são as da app: data/constants.js, CARD.day e CARD.night) ──
const DIA = { fundo: '#6DBEFA', sol: '#FFB800', cauda: '#141414' };
const NOITE = { fundo: '#14161B', sol: '#FFB800', cauda: '#F4F2ED' };
const VERSOES = {
  icon: DIA,
  'icon-dark': NOITE,
  'icon-tinted': { fundo: '#1A1A1A', sol: '#8C8C8C', cauda: '#F2F2F2' },
  'adaptive-icon': { ...DIA, fundo: null, tela: TELA, longa: true },
  'adaptive-monochrome': { fundo: null, sol: '#FFFFFF', solAlfa: 0.6, cauda: '#FFFFFF', tela: TELA, longa: true, folga: true },
  'splash-icon': { ...DIA, cantos: true },
  'splash-icon-dark': { ...NOITE, fundo: '#262A33', cantos: true },   // um tom acima do fundo do ecrã, para o quadrado se ver
};

// ── vetor ──
const d = (forma) => forma.map(([c, ...n]) => c + n.join(' ')).join(' ') + ' Z';
function svg(v) {
  const { k, o } = v.tela || CHEIO;
  const sol = `<circle cx="${SOL.cx}" cy="${SOL.cy}" r="${SOL.r}" fill="${v.sol}"${v.solAlfa ? ` fill-opacity="${v.solAlfa}"` : ''}/>`;
  const partes = [
    v.fundo ? `<rect width="100" height="100" fill="${v.fundo}"/>` : '',
    `<g transform="translate(${+o.toFixed(4)} ${+o.toFixed(4)}) scale(${+k.toFixed(5)})">`,
    v.folga ? `<mask id="f" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="#fff"/><path d="${d(FOLGA)}" fill="#000"/></mask><g mask="url(#f)">${sol}</g>` : sol,
    `<path d="${d(v.longa ? LONGA : CAUDA)}" fill="${v.cauda}"/></g>`,
  ].join('');
  const dentro = v.cantos ? `<clipPath id="q"><path d="${d(QUADRADO)}"/></clipPath><g clip-path="url(#q)">${partes}</g>` : partes;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${S}" height="${S}">${dentro}</svg>\n`;
}

// ── pixels: quanto de cada pixel fica dentro de uma forma ──
function pontos(forma, { k, o }) {
  const out = []; let x = 0, y = 0;
  for (const [c, ...n] of forma) {
    if (c === 'C') for (let i = 1; i <= 48; i++) {
      const t = i / 48, u = 1 - t, b = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      out.push([b[0] * x + b[1] * n[0] + b[2] * n[2] + b[3] * n[4], b[0] * y + b[1] * n[1] + b[2] * n[3] + b[3] * n[5]]);
    } else out.push([n[0], n[1]]);
    [x, y] = n.slice(-2);
  }
  return out.map(([a, b]) => [((a * k + o) * S) / 100, ((b * k + o) * S) / 100]);
}
const cortes = (poly) => (y) => {
  const xs = [];
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y)) xs.push(((xj - xi) * (y - yi)) / (yj - yi) + xi);
  }
  return xs.sort((a, b) => a - b);
};
const cortesSol = ({ k, o }) => {
  const [cx, cy, r] = [SOL.cx * k + o, SOL.cy * k + o, SOL.r * k].map((n) => (n * S) / 100);
  return (y) => { const h = r * r - (y - cy) ** 2; return h > 0 ? [cx - Math.sqrt(h), cx + Math.sqrt(h)] : []; };
};
function cobertura(corta) {
  const c = new Float64Array(S * S);
  for (let l = 0; l < S * SUB; l++) {
    const xs = corta((l + 0.5) / SUB), row = Math.floor(l / SUB) * S;
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const a = Math.max(0, xs[i]), b = Math.min(S, xs[i + 1]);
      for (let px = Math.floor(a); px < b; px++) c[row + px] += (Math.min(b, px + 1) - Math.max(a, px)) / SUB;
    }
  }
  return c;
}
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function pinta(v) {
  const t = v.tela || CHEIO;
  const camadas = [
    { c: cobertura(cortesSol(t)), cor: rgb(v.sol), alfa: v.solAlfa || 1, menos: v.folga ? cobertura(cortes(pontos(FOLGA, t))) : null },
    { c: cobertura(cortes(pontos(v.longa ? LONGA : CAUDA, t))), cor: rgb(v.cauda), alfa: 1 },
  ];
  const cantos = v.cantos ? cobertura(cortes(pontos(QUADRADO, CHEIO))) : null;
  const canais = v.fundo && !v.cantos ? 3 : 4, fundo = v.fundo ? rgb(v.fundo) : [0, 0, 0];
  const raw = Buffer.alloc(S * (1 + S * canais));
  for (let i = 0; i < S * S; i++) {
    let [r, g, b] = fundo, a = v.fundo ? 1 : 0;
    for (const { c, cor, alfa, menos } of camadas) {
      const f = Math.min(1, c[i]) * alfa * (menos ? 1 - Math.min(1, menos[i]) : 1);
      if (!f) continue;
      const n = f + a * (1 - f), mix = (x, y) => (x * f + y * a * (1 - f)) / n;
      r = mix(cor[0], r); g = mix(cor[1], g); b = mix(cor[2], b); a = n;
    }
    if (cantos) a *= Math.min(1, cantos[i]);
    const p = Math.floor(i / S) * (1 + S * canais) + 1 + (i % S) * canais;
    raw[p] = Math.round(r); raw[p + 1] = Math.round(g); raw[p + 2] = Math.round(b);
    if (canais === 4) raw[p + 3] = Math.round(a * 255);
  }
  return { raw, canais };
}

// ── codificador PNG mínimo (8 bits, com ou sem alfa) ──
const CRC = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}
function png({ raw, canais }) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(S, 0); ihdr.writeUInt32BE(S, 4);
  ihdr[8] = 8; ihdr[9] = canais === 4 ? 6 : 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const VETORES = path.resolve(__dirname, '../design/icone'), ASSETS = path.resolve(__dirname, '../assets');
fs.mkdirSync(VETORES, { recursive: true });
for (const [nome, v] of Object.entries(VERSOES)) {
  const img = pinta(v), buf = png(img);
  fs.writeFileSync(path.join(VETORES, `${nome}.svg`), svg(v));
  fs.writeFileSync(path.join(ASSETS, `${nome}.png`), buf);
  console.log(`${nome.padEnd(20)} ${S}×${S}  ${String(Math.round(buf.length / 1024)).padStart(3)} KB  ${img.canais === 3 ? 'opaco' : 'transparente'}`);
}
