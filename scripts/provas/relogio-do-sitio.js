/*
 * O RELÓGIO EM QUE A ESCALA ESTÁ ESCRITA NÃO MUDA NADA (2026-12-27).
 * O calendário dá as horas de cada voo no relógio de cada aeroporto ou, quando não as traz por escrito, todas no do telemóvel, com a hora
 * universal ao lado. A lei mede tempo que passou (ORO.FTL.105(11), (12), ORO.FTL.235): a mesma escala escrita das duas maneiras tem de dar as
 * mesmas respostas. O defeito que esta prova apanha: o "serviço precedente" do repouso media-se pelo relógio, e um serviço que acaba noutro
 * fuso contava a mais ou a menos (data/today.js, "O RELÓGIO DE CADA HORA"; ftl/index.js, dutyClock; ftl/utils/placeClock.js).
 *
 * O gerador faz a escala em INSTANTES (o tripulante está sempre num sítio) e escreve-a duas vezes:
 *   · `sitio` — cada hora no relógio do sítio onde o tripulante está (os serviços em terra e os códigos também: a convenção da app);
 *   · `telemovel` — todas no de Lisboa, com offZ/onZ nas pernas. Aqui não há nada a acertar: é a resposta com que se compara.
 * Compara o repouso antes e depois de cada serviço, o que falta a seguir, o "Repouso até" de cada dia e o registo do dia: as horas de serviço, o PSV
 * e o máximo dele (dois voos em cada três levam a escala publicada, para o prolongamento planeado do ORO.FTL.205(d) também entrar).
 * Só entram escalas em que cada serviço cai no mesmo DIA nos dois relógios (a regra do mesmo dia é outra pergunta). E num dia em que um serviço em
 * terra fora da hora de Lisboa pode começar o PSV não se compara o máximo: as horas dele são sempre as do sítio, por convenção (o calendário não diz
 * onde é), e a escrita no relógio do telemóvel não a cumpre. Com `faltas` também não se compara o máximo de horas de um voo sem apresentação (conta
 * desde a meia-noite, e a meia-noite não é a mesma nos dois relógios). Com `faltas` ficam umas poucas diferenças, em respostas incertas: um voo
 * sem hora de fim de que não se sabe em que relógio está escrito, e um repouso medido através de um voo sem apresentação entre dois fusos. (Com
 * `codigos,faltas`, em 2 escalas de 237 só uma das escritas é que é incerta, a do sítio: fica do lado da dúvida.)
 *
 * Executar, a partir da raiz do projeto:
 *   node scripts/provas/relogio-do-sitio.js 1,2,3 400               sementes · escalas por semente (um 3.º argumento = quantos exemplos)
 *   node scripts/provas/relogio-do-sitio.js 1,2,3 400 3 codigos     com 1 ou 2 códigos que a app não conhece
 *   node scripts/provas/relogio-do-sitio.js 1,2,3 400 3 faltas      com serviços sem hora de apresentação ou sem hora de fim
 *   node scripts/provas/relogio-do-sitio.js 1,2,3 400 3 inverno     em dezembro, com Amã e Istambul (3 h de Lisboa: a aclimatação do Quadro 1)
 *   (as opções juntam-se por vírgulas: codigos,faltas)
 * Contra o motor de outro commit: ROOT=<cópia do motor> PROJ="$PWD" NODE_PATH="$PWD/node_modules" node scripts/provas/relogio-do-sitio.js …
 */
process.env.TZ = 'Europe/Lisbon';
const path = require('path');
const { today: T, ftl } = require(path.join(process.env.PROJ || process.cwd(), 'scripts/provas/h.js'));
const SEEDS = (process.argv[2] || '1,2,3').split(',').map(Number), N = Number(process.argv[3] || 400), SHOW = Number(process.argv[4] || 3), O = String(process.argv[5] || '');
const CODES = O.includes('codigos'), MISS = O.includes('faltas'), WINTER = O.includes('inverno');
const rng = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
// Minutos a somar à hora universal, em julho e em dezembro (Amã e Istambul não mudam a hora). O telemóvel está em Lisboa.
const TZ = WINTER ? { LIS: 0, OPO: 0, FNC: 0, LGW: 0, TFS: 0, PDL: -60, TER: -60, MAD: 60, GVA: 60, LYS: 60, BER: 60, HRG: 120, ATH: 120, AMM: 180, SAW: 180 }
  : { LIS: 60, OPO: 60, FNC: 60, LGW: 60, TFS: 60, PDL: 0, TER: 0, MAD: 120, GVA: 120, LYS: 120, BER: 120, HRG: 180, ATH: 180 }, PHONE = TZ.LIS;
const DUR = { OPO: 60, FNC: 105, LGW: 165, TFS: 140, PDL: 140, TER: 150, MAD: 80, GVA: 155, LYS: 145, BER: 220, HRG: 330, ATH: 250, AMM: 310, SAW: 275 };
const DEST = ['PDL', 'PDL', 'TER', 'GVA', 'GVA', 'LYS', 'MAD', 'BER', 'HRG', 'ATH', 'OPO', 'FNC', 'LGW', 'TFS', ...(WINTER ? ['AMM', 'AMM', 'SAW', 'SAW'] : [])];
const DAY0 = WINTER ? Date.UTC(2026, 11, 7) : Date.UTC(2026, 6, 6);
const pad = (n) => String(n).padStart(2, '0'), hm = (m) => { const x = ((m % 1440) + 1440) % 1440; return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`; };
const isoOf = (m) => { const d = new Date(DAY0 + Math.floor(m / 1440) * 86400000); return d.toISOString().slice(0, 10); };
const C = { postFlightMin: 30, isPilot: true, base: 'LIS' };

// Uma escala em instantes (minutos UTC desde o 1.º dia): cada serviço com o sítio do início (`p0`) e do fim (`p1`).
const make = (r) => {
  const q = (lo, hi, st = 5) => lo + Math.floor(r() * ((hi - lo) / st + 1)) * st, pick = (xs) => xs[Math.floor(r() * xs.length)];
  const L = []; let at = 'LIS', free = 0;
  const flight = (s) => {
    const legs = []; let t = s + 60, here = at; const n = 1 + Math.floor(r() * 3), dhEnd = r() < 0.12;
    for (let i = 0; i < n; i++) { const to = here === 'LIS' ? pick(DEST) : 'LIS', d = DUR[here === 'LIS' ? to : here] + q(-10, 15); legs.push({ dep: here, arr: to, off: t, on: t + d }); here = to; t += d + q(35, r() < 0.12 ? 260 : 60); }
    if (dhEnd && legs.length > 1) legs[legs.length - 1].dh = true;
    const last = legs[legs.length - 1]; at = here;
    return { k: 'flight', s, e: last.on + (last.dh ? 0 : 30), p0: legs[0].dep, p1: here, legs };
  };
  const ground = (s) => ({ k: pick(['office', 'training', 'standby_home', 'standby_airport']), s, e: s + q(90, 540, 15), p0: at, p1: at, legs: [] });
  for (let i = 0; i < 4 + Math.floor(r() * 3); i++) {
    let s = Math.max(i * 1440 + q(240, 1140), free); if (r() < 0.12) s = Math.max(free, i * 1440 + q(0, 240));
    const a = r() < 0.72 ? flight(s) : ground(s); L.push(a); free = a.e;
    if (r() < 0.35) { const b = r() < 0.5 ? flight(free + pick([0, 15, 30, 60, 185, 400, 610, 660])) : ground(free + pick([0, 15, 30, 60, 185, 400])); L.push(b); free = b.e; }
    free += r() < 0.25 ? q(420, 620) : q(620, 900);
  }
  if (MISS) for (const x of L) { const y = r(); if (x.k === 'flight' && y < 0.12) x.noRep = true; else if (x.k !== 'standby_home' && y < 0.2) x.noEnd = true; }
  const codes = [];
  if (CODES) for (let k = 0; k < 1 + Math.floor(r() * 2); k++) {
    const x = pick(L), y = r(), du = q(30, 360, 15), s = y < 0.45 ? x.e + q(0, 700, 5) : x.s - du - q(0, 700, 5);
    codes.push({ code: 'K' + k, s, e: s + du });
  }
  return { L, codes };
};
// O sítio do tripulante num instante: o do último serviço que já acabou (ou o do 1.º, antes dele). null a meio de um serviço que se desloca.
const placeAt = (L, t) => { let p = L[0].p0; for (const x of L) { if (t >= x.e) p = x.p1; else if (t > x.s && x.p0 !== x.p1) return null; else break; } return p; };
// A mesma escala escrita: `site` = cada hora no relógio do sítio; senão todas no do telemóvel, com a hora universal nas pernas.
const write = ({ L, codes }, site) => {
  const z = (ap) => (site ? TZ[ap] : PHONE), duties = {}, unknown = {}, list = [];
  for (const x of L) {
    const rep = x.s + z(x.p0), k = isoOf(x.noRep ? x.legs[0].off + z(x.p0) : rep), legs = x.legs.map((l) => ({ flightNo: 'U2', dep: l.dep, arr: l.arr, off: hm(l.off + z(l.dep)), on: hm(l.on + z(l.arr)), ...(l.dh ? { dh: true } : {}), ...(site ? {} : { offZ: hm(l.off), onZ: hm(l.on) }) }));
    const op = x.legs.filter((l) => !l.dh), lo = op[op.length - 1], tail = x.legs.length && x.legs[x.legs.length - 1].dh ? x.legs[x.legs.length - 1] : null;
    const d = x.k === 'flight'
      ? { kind: 'flight', report_time: hm(rep), block_off: legs[0].off, block_on: hm(lo.on + z(lo.arr)), ...(tail ? { signOff: hm(tail.on + z(tail.arr)) } : {}), sectors: op.length, flight_minutes: op.reduce((a, l) => a + l.on - l.off, 0), route: [x.p0, ...x.legs.map((l) => l.arr)].join('-'), legs }
      : { kind: x.k, report_time: hm(rep), block_on: hm(x.e + z(x.p1)), signOff: hm(x.e + z(x.p1)), sectors: 0, flight_minutes: 0, route: '' };
    if (x.noRep) d.report_time = null;
    if (x.noEnd) { d.block_on = null; d.signOff = null; if (d.legs) d.legs[d.legs.length - 1] = { ...d.legs[d.legs.length - 1], on: null, onZ: null }; }
    if (x.k === 'flight' && !x.noRep && !x.noEnd && (x.s / 5) % 3) d.snap = JSON.parse(JSON.stringify(d));   // a escala publicada
    if (duties[k]) (duties[k].extra = duties[k].extra || []).push(d); else duties[k] = d;
    list.push({ k, d, ap: x.p0 });
  }
  for (const c of codes) { const p = placeAt(L, c.s), p2 = placeAt(L, c.e); const k = isoOf(c.s + z(p)); (unknown[k] = unknown[k] || []).push({ code: c.code, title: c.code, start: hm(c.s + z(p)), end: hm(c.e + z(p2)) }); }
  return { duties, unknown, list };
};
const f = (v) => (v ? [v.status, v.kind || '', v.actualMin ?? '', v.requiredMin ?? '', v.requiredHiMin ?? '', v.prevDutyMin ?? '', v.place || ''].join('|') : '-');
const nd = (u) => (u ? [u.requiredMin ?? '', u.requiredLoMin ?? '', u.requiredHiMin ?? '', u.uncertain ? u.why || 'unc' : ''].join('|') : '-');
const views = ({ duties, unknown, list }) => {
  const ctx = CODES ? { ...C, unknown } : C, out = [];
  list.forEach(({ k, d }, i) => {
    if (d.report_time) { const a = T.restAround(duties, (s, iso) => iso === k && s === d, ctx); out.push(['antes', i, a ? f(a.before) : '-'], ['depois', i, a ? f(a.after) : '-'], ['falta', i, a ? nd(a.need) : '-']); }
  });
  for (const k of Object.keys(duties).sort()) {
    out.push(['até', k, nd(T.restUntilAfter(duties, k, ctx))]);
    const day = [duties[k], ...(duties[k].extra || [])], g = ftl.dayFtlFromDuties(day, { ...C, date: k, duties }), p = (g && g.psv) || {};
    const byPlace = list.some((x) => x.k === k && x.d.kind !== 'flight' && TZ[x.ap] !== PHONE);   // um serviço em terra lido à hora do sítio
    out.push(['registo', k, g ? [g.servicoMin, MISS ? '' : g.servicoMaxMin ?? '', g.vooMin ?? '', p.result ?? '', ...(byPlace ? [] : [p.max ?? '', p.maxHi ?? '', p.uncertain ? 'inc' : '', p.over ? 'excede' : ''])].join('|') : '-']);
  }
  return out;
};
const show = (L, codes) => L.map((x) => `${isoOf(x.s + TZ[x.p0]).slice(8)}{${x.k === 'flight' ? 'voo' : x.k} ${x.noRep ? 'sem apr.' : hm(x.s + TZ[x.p0])}–${x.noEnd ? 'sem fim' : hm(x.e + TZ[x.p1])}${x.legs.length ? ' ' + [x.p0, ...x.legs.map((l) => l.arr + (l.dh ? '*' : ''))].join('-') : ` (${x.p0})`}}`).join(' ') + (codes.length ? '  códigos: ' + codes.map((c) => `${isoOf(c.s + TZ[placeAt(L, c.s)]).slice(8)} ${hm(c.s + TZ[placeAt(L, c.s)])}–${hm(c.e + TZ[placeAt(L, c.e)])}`).join(', ') : '');

let n = 0, skipped = 0, answers = 0; const dif = {}, ex = {}, bad = new Set();
for (const seed of SEEDS) {
  const r = rng(seed * 7919 + 13);
  for (let k = 0; k < N; k++) {
    const w = make(r);
    const sameDay = (t, p) => p != null && isoOf(t + TZ[p]) === isoOf(t + PHONE);
    // (Um serviço de 20 h ou mais é impossível, e no relógio do sítio pode dar a volta às 24 h: a hora de fim, sem data, lia-se no dia errado.)
    if (w.L.some((x) => x.e - x.s >= 1200)) { skipped++; continue; }
    if (!w.L.every((x) => sameDay(x.noRep ? x.legs[0].off : x.s, x.p0)) || !w.codes.every((c) => sameDay(c.s, placeAt(w.L, c.s)) && placeAt(w.L, c.e) != null)) { skipped++; continue; }
    n++;
    const a = views(write(w, true)), b = views(write(w, false));
    answers += a.length;
    a.forEach((x, i) => { if (x[2] === b[i][2]) return; dif[x[0]] = (dif[x[0]] || 0) + 1; bad.add(`${seed}/${k}`); (ex[x[0]] = ex[x[0]] || []).push(`${show(w.L, w.codes)}\n      ${x[0]} ${x[1]}: sítio ${x[2]}  ·  telemóvel ${b[i][2]}`); });
  }
}
console.log(`${n} escalas (${skipped} saltadas) · ${answers} respostas · ${bad.size} escalas com diferenças · ${JSON.stringify(dif)}`);
for (const c of Object.keys(ex)) ex[c].slice(0, SHOW).forEach((x) => console.log(`  [${c}] ${x}`));
