// CrewPact · O CARTÃO DO ANO PARA PARTILHAR (a 3 de design/ano-3.html, "as tuas rotas", escolhida pelo Nuno a 2026-12-26). Módulo PURO
// (sem React Native), golden em scripts/yearcard.test.js (dentro do test:stats). Decide o que a imagem diz e onde cada coisa fica no mapa;
// o desenho é components/YearImage.js e a folha components/YearShareCard.js.
//   · SÓ O QUE JÁ SE VOOU: um voo entra quando acaba, pelo mesmo critério dos papéis que se assinam (data/ftlRecord.js · doneServices). O cartão
//     antigo somava a escala do ano inteiro e dizia mais horas do que as voadas.
//   · A base de cada dia não é um destino. Posicionamentos não contam: não são voos teus.
//   · As horas são inteiras e sempre para baixo; diz-se até que dia são, e desde quando, se a escala só começa depois de janeiro.
//   · Nunca o nome. O mapa é o da terra em contorno: data/coast.json (Natural Earth 1:50m, domínio público; scripts/build-coast.js).
import { doneServices } from './ftlRecord';
import { airportCoord } from './airports';
import COAST from './coast.json';

const MONTHS = {
  pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const p2 = (n) => String(n).padStart(2, '0');
const isoOf = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const code = (c) => String(c || '').trim().toUpperCase();

// Os voos de um serviço, de aeroporto a aeroporto. As pernas mandam (dizem o que foi posicionamento); sem elas, a rota.
const hopsOf = (sv) => {
  const legs = Array.isArray(sv.legs) ? sv.legs.filter(Boolean) : [];
  if (legs.length && legs.every((x) => code(x.dep) && code(x.arr))) return legs.filter((x) => !x.dh).map((x) => [code(x.dep), code(x.arr)]);
  const r = String(sv.route || '').split('-').map(code).filter(Boolean);
  return r.slice(1).map((c, i) => [r[i], c]);
};

// O que a imagem diz. null = ainda não há um ano para mostrar (menos de 1 h voada, ou sem rotas).
export const yearCard = ({ duties = {}, year, now = new Date(), postFlightMin = 0, isPilot = false, baseAt = null, companyName = '', lang = 'pt' } = {}) => {
  const y = String(year || now.getFullYear()), en = lang === 'en', l = (pt, e) => (en ? e : pt);
  const { list } = doneServices({ duties, start: `${y}-01-01`, end: `${+y + 1}-01-01`, asOf: now, postFlightMin, isPilot, baseAt });
  const baseOn = (d) => code(typeof baseAt === 'function' ? baseAt(d) : baseAt);
  const hops = [];
  let min = 0, sectors = 0;
  for (const { date, sv } of list) {
    if ((sv.kind || 'flight') !== 'flight') continue;
    min += sv.flight_minutes || 0; sectors += sv.sectors || 0;
    for (const [a, b] of hopsOf(sv)) if (a !== b) hops.push({ date, a, b });
  }
  const hours = Math.floor(min / 60);
  if (hours < 1 || !hops.length) return null;
  // Sem base conhecida, faz de base o aeroporto de onde mais se parte.
  const from = {}; for (const h of hops) from[h.a] = (from[h.a] || 0) + 1;
  const guess = Object.keys(from).sort((a, b) => from[b] - from[a] || (a < b ? -1 : 1))[0];
  const bases = new Set(), dest = {}, line = {};
  for (const { date, a, b } of hops) {
    const base = baseOn(date) || guess;
    if (a === base || b === base) bases.add(base);
    if (b !== base) dest[b] = (dest[b] || 0) + 1;
    const k = a < b ? `${a}-${b}` : `${b}-${a}`; line[k] = (line[k] || 0) + 1;
  }
  const dests = Object.entries(dest).map(([c, n]) => ({ code: c, n })).sort((p, q) => q.n - p.n || (p.code < q.code ? -1 : 1));
  const lines = Object.entries(line).map(([k, n]) => ({ a: k.split('-')[0], b: k.split('-')[1], n }));
  const day = (iso) => l(`${+iso.slice(8, 10)} de ${MONTHS.pt[+iso.slice(5, 7) - 1]}`, `${+iso.slice(8, 10)} ${MONTHS.en[+iso.slice(5, 7) - 1]}`);
  const today = isoOf(now), running = y === today.slice(0, 4), first = list[0].date, late = first.slice(5, 7) !== '01';
  const range = running ? (late ? (first === today ? day(today) : first.slice(0, 7) === today.slice(0, 7) ? l(`de ${+first.slice(8)} a ${day(today)}`, `${+first.slice(8)} to ${day(today)}`) : l(`de ${day(first)} a ${day(today)}`, `${day(first)} to ${day(today)}`)) : l(`até ${day(today)}`, `to ${day(today)}`))
    : late ? l(`desde ${day(first)}`, `from ${day(first)}`) : '';
  const job = isPilot ? l('Piloto', 'Pilot') : l('Tripulante de cabine', 'Cabin crew'), full = [companyName, job].filter(Boolean).join(' · ');
  const nf = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, en ? ',' : ' ');
  const t = {
    title: l(`O meu ano de ${y}`, `My ${y}`), range, who: full.length <= 32 ? full : job,
    hours: nf(hours), hoursLbl: l('no ar', 'in the air'),
    facts: [{ v: nf(dests.length), l: dests.length === 1 ? l('destino', 'destination') : l('destinos', 'destinations') }, { v: nf(sectors), l: sectors === 1 ? l('setor', 'sector') : l('setores', 'sectors') }],
  };
  const say = `${t.title}${range ? `, ${range}` : ''}. ${t.hours} ${hours === 1 ? l('hora', 'hour') : l('horas', 'hours')} ${t.hoursLbl}, ${t.facts.map((f) => `${f.v} ${f.l}`).join(', ')}.${dests.length ? ` ${l('Onde foste mais', 'Where you went most')}: ${dests.slice(0, 3).map((d) => d.code).join(', ')}.` : ''}`;
  return { year: y, hours, sectors, dests, lines, bases: [...bases], t, say };
};

// ONDE FICA CADA COISA no mapa, em pontos do desenho (W × H; as rotas ficam na faixa top…top+h, e a terra enche a imagem toda).
// Projeção simples (equiretangular, à latitude do meio), que chega para uma imagem. Um aeroporto sem coordenadas conta nos destinos e não
// aparece no mapa. As etiquetas: as bases e os destinos mais voados, só onde cabem sem tapar um ponto nem outra etiqueta.
const MAX_SCALE = 11, LABELS = 9, SIDE = 32, EDGE = 8;
export const yearMap = (card, { W, H, top, h, coord = airportCoord } = {}) => {
  const seen = {}, add = (c, n) => { if (!seen[c]) { const g = coord(c); if (!g) return; seen[c] = { code: c, n: 0, lat: g.lat, lon: g.lon, base: card.bases.includes(c) }; } seen[c].n += n; };
  for (const x of card.lines) { add(x.a, x.n); add(x.b, x.n); }
  const pts = Object.values(seen).sort((p, q) => (q.base - p.base) || q.n - p.n || (p.code < q.code ? -1 : 1));
  if (!pts.length) return null;
  const span = (xs) => [Math.min(...xs), Math.max(...xs)], lats = span(pts.map((p) => p.lat)), k = Math.cos(((lats[0] + lats[1]) / 2) * Math.PI / 180);
  const bx = span(pts.map((p) => p.lon * k)), by = span(pts.map((p) => -p.lat));
  const s = Math.min((W - SIDE * 2) / Math.max(bx[1] - bx[0], 1e-6), (h - 26) / Math.max(by[1] - by[0], 1e-6), MAX_SCALE);
  const ox = (W - (bx[0] + bx[1]) * s) / 2, oy = top + h / 2 - ((by[0] + by[1]) / 2) * s, r1 = (v) => Math.round(v * 10) / 10;
  const X = (lon) => ox + lon * k * s, Y = (lat) => oy - lat * s;
  for (const p of pts) { p.x = r1(X(p.lon)); p.y = r1(Y(p.lat)); p.r = p.base ? 8.5 : r1(2.4 + Math.min(2.6, Math.sqrt(p.n) * 0.32)); }
  let land = '';
  for (const c of COAST) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, d = '';
    for (let i = 0; i < c.length; i += 2) { const x = X(c[i]), y = Y(c[i + 1]); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; d += `${i ? 'L' : 'M'}${r1(x)} ${r1(y)}`; }
    if (x1 >= 0 && x0 <= W && y1 >= 0 && y0 <= H) land += `${d}Z`;
  }
  // As linhas, em arco: mais grossas quanto mais vezes se voou. Partem da base, para o arco cair sempre para o mesmo lado.
  const most = Math.max(...card.lines.map((x) => x.n)), walk = [], lines = [];
  for (const x of [...card.lines].sort((p, q) => p.n - q.n)) {
    let a = seen[x.a], b = seen[x.b]; if (!a || !b) continue;
    if (b.base && !a.base) [a, b] = [b, a];
    const dx = b.x - a.x, dy = b.y - a.y, z = dx >= 0 ? 0.14 : -0.14, cx = r1((a.x + b.x) / 2 + dy * z), cy = r1((a.y + b.y) / 2 - dx * z), f = x.n / most;
    lines.push({ d: `M${a.x} ${a.y}Q${cx} ${cy} ${b.x} ${b.y}`, w: r1(1.2 + 2.4 * f), o: Math.round((0.6 + 0.35 * f) * 100) / 100 });
    for (let i = 1; i < 25; i++) { const t = i / 25, u = 1 - t; walk.push([u * u * a.x + 2 * u * t * cx + t * t * b.x, u * u * a.y + 2 * u * t * cy + t * t * b.y]); }
  }
  const box = pts.map((p) => ({ x: p.x - p.r, y: p.y - p.r, w: p.r * 2, h: p.r * 2 })), labels = [];
  const over = (p, q) => p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h;
  pts.slice(0, LABELS).forEach((p, i) => {
    const fs = p.base ? 17 : i < 4 ? 15 : 13, w = fs * 2.3, th = fs * 1.15, g = p.r + 4; let best = null;
    for (const [dx, dy] of [[g, -th / 2], [-w - g, -th / 2], [-w / 2, -th - g], [-w / 2, g], [g - 1, -th - 3], [-w - g + 1, -th - 3], [g - 1, 3], [-w - g + 1, 3], [g + 7, -th / 2], [-w - g - 7, -th / 2], [-w - g - 5, -th - 6], [-w - g - 5, 6]]) {
      const a = { x: r1(p.x + dx), y: r1(p.y + dy), w, h: th };
      if (a.x < EDGE || a.x + w > W - EDGE || a.y < top - 14 || a.y + th > top + h + 14 || box.some((b) => over(a, b))) continue;
      const cut = walk.filter(([x, y]) => x > a.x && x < a.x + w && y > a.y && y < a.y + th).length;
      if (!best || cut < best.cut) best = { ...a, cut };
    }
    // As primeiras (as bases e os três destinos mais voados) entram mesmo por cima de uma linha; as outras só em sítio limpo.
    if (best && (i < 4 || best.cut < 2)) { box.push(best); labels.push({ code: p.code, x: best.x, y: best.y, w, h: th, fs, align: best.x >= p.x ? 'left' : best.x + w <= p.x ? 'right' : 'center' }); }
  });
  return { land, lines, dots: pts.filter((p) => !p.base).map(({ x, y, r }) => ({ x, y, r })), bases: pts.filter((p) => p.base).map(({ x, y, r }) => ({ x, y, r })), labels };
};
