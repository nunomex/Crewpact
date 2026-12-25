/*
 * O CONFERIDOR POR LEITURAS do repouso mínimo com códigos que a app não conhece (2026-12-25).
 * Cada código é lido, POR SI, como nada, um serviço em terra ou um voo (ftl/unknownCodes.js · unknownReadings), e a escala assim conhecida
 * passa pelas MESMAS contas do repouso. O que a app dá por certo com os códigos por conhecer tem de sair igual em todas as leituras:
 *   · "Sim" (ou "sem mínimo") antes/depois de um serviço → em nenhuma leitura sai "Não" nem incerto              (certoFalso)
 *   · "Não" → em nenhuma leitura sai "Sim"                                                                         (curtoFalso)
 *   · "Repouso até": o intervalo da app contém a hora de cada leitura                                              (ateBaixo · ateCima)
 * Cada falha diz se já acontece com UM código sozinho ("um:") ou só com vários ("varios:").
 *
 * Executar, a partir da raiz do projeto:
 *   node scripts/provas/codigos-leituras.js 7,11 300            sementes · escalas por semente
 *   node scripts/provas/codigos-leituras.js 11 500 3 exact      3 exemplos por classe · só códigos com as duas horas
 *   node scripts/provas/codigos-leituras.js 11 500 3 exact 1    o mesmo, com as escalas dos exemplos escritas por extenso
 * Opções (4.º argumento, juntas por vírgulas): exact (só códigos com as duas horas) · flights (só voos) · max2 / max3 (códigos por escala).
 *
 * Não tem respostas certas escritas: compara a app com ela própria, leitura a leitura. A 2026-12-25 AINDA NÃO DÁ ZERO — o que encontra está
 * em docs/decisoes.md ("O repouso mínimo com dois ou mais códigos" → o que o conferidor ainda encontra). O objetivo de cada correção é baixar
 * estes números sem que apareça uma classe nova.
 */
process.env.TZ = 'Europe/Lisbon';
const path = require('path');
const { today: T, ROOT } = require('./h.js');
const UC = require(path.join(ROOT, 'ftl/unknownCodes.js'));

const SEEDS = String(process.argv[2] || '20261225').split(',').map(Number).filter((x) => Number.isFinite(x));
const N = Number(process.argv[3] || 200), SHOW = Number(process.argv[4] || 3), O = String(process.argv[5] || ''), DUMP = !!process.argv[6];
const C = { base: 'LIS', postFlightMin: 30, isPilot: true };

// ── O gerador: escalas ao acaso de 5 a 10 dias, com os códigos APONTADOS para junto dos serviços (logo depois, colados antes, um ou dois
//    dias antes) — ao acaso puro quase nunca calham perto, e é perto que os erros aparecem.
const FL = [['06:00', '13:30', 'LIS-FNC-LIS', 2], ['08:00', '20:00', 'LIS-FNC-LIS', 2], ['05:00', '13:30', 'LIS-FNC-LIS', 2], ['15:00', '20:30', 'LIS-FNC-LIS', 2],
  ['19:00', '23:00', 'LIS-OPO-LIS', 2], ['07:30', '10:00', 'LIS-OPO-LIS', 2], ['04:00', '09:00', 'LIS-MAD-LIS', 2], ['01:00', '06:00', 'LIS-FNC-LIS', 2],
  ['12:00', '21:30', 'LIS-LGW-LIS', 2], ['06:00', '10:00', 'LIS-OPO', 1], ['08:00', '10:00', 'OPO-LIS', 1], ['16:00', '22:00', 'LIS-MAD', 1],
  ['09:00', '12:00', 'MAD-LIS', 1], ['20:00', '02:00', 'LIS-FNC-LIS', 2]];
const GR = [['office', '09:00', '17:00'], ['training', '08:00', '16:00'], ['standby_home', '06:00', '14:00'], ['standby_airport', '05:00', '11:00'], ['office', '14:00', '20:00']];
const EX = [['21:00', '21:30'], ['23:00', '23:30'], ['14:00', '14:45'], ['16:00', '17:00'], ['01:00', '02:00'], ['04:30', '05:30'], ['20:00', '21:00'], ['09:00', '11:00'],
  ['10:00', '18:00'], ['00:30', '03:00'], ['12:00', '13:00'], ['06:00', '07:00'], ['18:00', '23:50'], ['08:00', null], ['15:00', null], [null, null], [null, null]];
const makeGen = (seed0, opts = {}) => {
  let seed = seed0;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const pick = (xs) => xs[Math.floor(rnd() * xs.length)];
  const fmtD = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const iso = (i) => fmtD(new Date(2026, 6, 1 + i, 12));
  const mm = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const hh = (x) => { const y = ((x % 1440) + 1440) % 1440; return `${String(Math.floor(y / 60)).padStart(2, '0')}:${String(y % 60).padStart(2, '0')}`; };
  const dayAdd = (d, k) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + k); return fmtD(x); };
  const exact = !!opts.exact, flightsOnly = !!opts.flightsOnly, maxCodes = opts.maxCodes || 4, minCodes = opts.minCodes || 2;
  return () => {
    const n = 5 + Math.floor(rnd() * 6), duties = {}, free = [];
    for (let i = 0; i < n; i++) {
      const r = rnd();
      if (r < 0.28) { free.push(i); continue; }
      if (r < 0.4 && !flightsOnly) { const [k, a, b] = pick(GR); duties[iso(i)] = { kind: k, report_time: a, block_on: b, signOff: b, sectors: 0, flight_minutes: 0, route: '' }; continue; }
      const [a, b, route, sec] = pick(FL);
      duties[iso(i)] = { kind: 'flight', report_time: a, block_on: b, route, sectors: sec, flight_minutes: 240 };
    }
    const unknown = {}, nc = minCodes + Math.floor(rnd() * (maxCodes - minCodes + 1)), codes = [];
    const svcDays = Object.keys(duties).sort();
    const put = (d, code, a, b) => { if (exact && (a == null || b == null)) { a = '10:00'; b = '12:00'; } (unknown[d] = unknown[d] || []).push({ code, title: code, start: a, end: b }); codes.push(`${d}/${code}`); };
    for (let k = 0; k < nc; k++) {
      const code = 'K' + k, r = rnd();
      if (r < 0.4 && svcDays.length) {                 // logo depois de um serviço
        const d = pick(svcDays), s = duties[d], end = mm(s.block_on) + (s.kind === 'flight' ? 30 : 0) + (mm(s.block_on) < mm(s.report_time) ? 1440 : 0);
        const st = end + pick([0, 30, 150, 240]), du = pick([30, 45, 60, 120]);
        put(dayAdd(d, Math.floor(st / 1440)), code, hh(st), rnd() < 0.15 ? null : hh(st + du));
      } else if (r < 0.6 && svcDays.length) {          // logo antes de um serviço (colado)
        const d = pick(svcDays), s = duties[d], st = mm(s.report_time) - pick([60, 90, 180, 300, 480, 660]), du = pick([30, 60, 120, 240]);
        put(dayAdd(d, Math.floor(st / 1440)), code, hh(st), hh(st + Math.min(du, mm(s.report_time) - st)));
      } else if (r < 0.8 && svcDays.length) {          // um ou dois dias antes de um serviço
        const d = dayAdd(pick(svcDays), -1 - Math.floor(rnd() * 2)), [a, b] = pick(EX);
        put(d, code, a, b);
      } else { const di = rnd() < 0.5 && free.length ? pick(free) : Math.floor(rnd() * (n + 2)) - 1, [a, b] = pick(EX); put(iso(di), code, a, b); }
    }
    return { duties, unknown, codes };
  };
};
const sub = (u, keys) => { const o = {}; for (const k of keys) { const [d, c] = k.split('/'); const x = (u[d] || []).filter((e) => e.code === c); if (x.length) o[d] = [...(o[d] || []), ...x]; } return o; };

// ── As vistas: o repouso antes e depois de cada serviço, e o "Repouso até"
const pickOf = (d, s0) => (s, iso) => iso === d && !s.unknownCode && s.kind === s0.kind && s.report_time === s0.report_time;
const lohi = (u) => (u ? [u.uncertain ? u.untilLoMs : u.untilMs, u.uncertain ? (u.untilHiMs == null ? Infinity : u.untilHiMs) : u.untilMs] : null);
const stOf = (x) => (x ? x.status : 'none');
const clk = (ms) => new Date(ms).toISOString().slice(5, 16);
const full = (duties, unknown) => {
  const ctx = { ...C, unknown }, tl = T.restTimeline(duties, ctx), o = {};
  for (const d of Object.keys(duties)) { const a = T.restAround(duties, pickOf(d, duties[d]), { ...ctx, ...tl }); o[d] = { b: a && a.before, a: a && a.after, u: lohi(T.restUntilAfter(duties, d, ctx)) }; }
  return o;
};
// Todas as combinações de leituras (uma amostra regular, acima de 240)
const readingsOf = (duties, unknown) => {
  const rs = UC.unknownReadings(unknown, duties, C), out = [];
  const total = rs.reduce((m, r) => m * (1 + r.variants.length), 1);
  const step = total > 240 ? Math.ceil(total / 240) : 1;
  for (let k = 0; k < total; k += step) {
    let q = k; const rows = [], name = [];
    for (const r of rs) {
      const c = q % (1 + r.variants.length); q = Math.floor(q / (1 + r.variants.length));
      if (c) { const v = r.variants[c - 1]; rows.push(...v.rows); name.push(`${r.code}=${v.kind === 'office' ? 'terra' : 'voo'}${v.noTimes ? '/' + v.noTimes : ''}`); }
    }
    out.push({ name: name.join(' ') || '(nada)', duties: UC.withReading(duties, rows) });
  }
  return out;
};
const check = (duties, unknown) => {
  const F = full(duties, unknown), flags = [];
  for (const r of readingsOf(duties, unknown)) {
    const tl = T.restTimeline(r.duties, C);
    for (const d of Object.keys(duties)) {
      const a = T.restAround(r.duties, pickOf(d, duties[d]), { ...C, ...tl }), f = F[d];
      for (const [side, fx, rx] of [['antes', f.b, a && a.before], ['depois', f.a, a && a.after]]) {
        const fs = stOf(fx), rs2 = stOf(rx);
        // o silêncio da app depois do último serviço ('none' no lado "depois") não é um "certo": só conta no lado "antes"
        if ((fs === 'ok' || fs === 'na' || (fs === 'none' && side === 'antes')) && (rs2 === 'bad' || rs2 === 'unc')) flags.push({ key: `${d}/${side}`, type: 'certoFalso', msg: `${side} de ${d.slice(5)}: a app diz ${fs}, na leitura [${r.name}] sai ${rs2}${rx.kind ? ':' + rx.kind : ''} (${rx.actualMin} min)` });
        if (fs === 'bad' && (rs2 === 'ok' || rs2 === 'na')) flags.push({ key: `${d}/${side}`, type: 'curtoFalso', msg: `${side} de ${d.slice(5)}: a app diz bad, na leitura [${r.name}] sai ${rs2}` });
      }
      const u = lohi(T.restUntilAfter(r.duties, d, C));
      if (f.u && u) {
        if (f.u[0] > u[0] + 1) flags.push({ key: `${d}/ate`, type: r.name === '(nada)' ? 'ateBaixoNada' : 'ateBaixo', msg: `repouso até de ${d.slice(5)}: ponta de baixo da app ${clk(f.u[0])}, na leitura [${r.name}] ${clk(u[0])}` });
        if (f.u[1] < u[1] - 1) flags.push({ key: `${d}/ate`, type: r.name === '(nada)' ? 'ateCimaNada' : 'ateCima', msg: `repouso até de ${d.slice(5)}: teto da app ${clk(f.u[1])}, na leitura [${r.name}] ${u[1] === Infinity ? 'sem teto' : clk(u[1])}` });
      }
    }
  }
  return flags;
};

let total = 0;
for (const seed of SEEDS) {
  const gen = makeGen(seed, { exact: /exact/.test(O), flightsOnly: /flights/.test(O), maxCodes: /max2/.test(O) ? 2 : /max3/.test(O) ? 3 : 4 });
  const tally = { semente: seed, escalas: 0, comFalha: 0 }, by = {}, shown = {};
  const t0 = Date.now();
  for (let t = 0; t < N; t++) {
    const g = gen();
    tally.escalas++;
    const fl = check(g.duties, g.unknown);
    if (!fl.length) continue;
    // A falha já existe com UM código sozinho? (essas são da regra de um código, não da soma de dois)
    const single = new Set();
    for (const k of g.codes) for (const x of check(g.duties, sub(g.unknown, [k]))) single.add(x.key + '|' + x.type);
    const seen = new Set();
    for (const x of fl) {
      const id = x.key + '|' + x.type; if (seen.has(id)) continue; seen.add(id);
      const cls = (single.has(id) ? 'um:' : 'varios:') + x.type;
      by[cls] = (by[cls] || 0) + 1;
      if ((shown[cls] = shown[cls] || []).length < SHOW) shown[cls].push({ t, msg: x.msg, duties: g.duties, unknown: g.unknown });
    }
    tally.comFalha++;
  }
  total += tally.comFalha;
  console.log(JSON.stringify(tally), JSON.stringify(by), `${Math.round((Date.now() - t0) / 1000)} s`);
  for (const k of Object.keys(shown).sort()) for (const s of shown[k]) { console.log(`[${k}] escala ${s.t}: ${s.msg}`); if (DUMP) console.log('    ', JSON.stringify({ duties: s.duties, unknown: s.unknown })); }
}
console.log(total ? `\n${total} escala(s) com falha` : '\n0 falhas');
