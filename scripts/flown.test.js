/*
 * O JÁ VOADO E O QUE AINDA ESTÁ SÓ NA ESCALA (data/flown.js) — PURO. A 1 de design/horas-3.html, "uma barra, dois troços" (auditoria A-269).
 *   Parte 1 — o ano: o já voado e o por voar somam o total do limite das 900 h, ao minuto.
 *   Parte 2 — hoje: um voo passa de um lado para o outro quando o serviço acaba.
 *   Parte 3 — a passagem de ano (o ano conta por dia local) e os anos que já acabaram.
 *   Parte 4 — o mês, os tipos, os destinos.
 *   Parte 5 — 400 escalas inventadas ao acaso: nada se perde, e o já voado nunca desce com o tempo.
 * Executar:  node scripts/flown.test.js   (dentro de npm run test:stats)
 */
const path = require('path');
const fs = require('fs');
const Module = require('module');
const babel = require(path.resolve('node_modules/@babel/core'));
const cjsPlugin = require.resolve('@babel/plugin-transform-modules-commonjs');
const origJs = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (filename.includes('node_modules')) return origJs(m, filename);
  m._compile(babel.transformSync(fs.readFileSync(filename, 'utf8'), { filename, babelrc: false, configFile: false, plugins: [cjsPlugin] }).code, filename);
};
const { flownSplit, hopsOf } = require(path.resolve('data/flown.js'));
const { reconcileDayLog, flightYearWindow } = require(path.resolve('ftl/index.js'));
const { monthStats } = require(path.resolve('data/stats.js'));
let ok = 0, fail = 0;
const eq = (label, got, exp) => { const g = JSON.stringify(got), e = JSON.stringify(exp); if (g === e) ok++; else { fail++; console.log(`✗ ${label}: ${g} ≠ ${e}`); } };

// Dados inventados. O registo e o total do ano são os verdadeiros (o motor dos limites), como no ecrã.
const f = (route, min, x = {}) => ({ kind: 'flight', report_time: '06:00', block_off: '07:00', block_on: '11:00', route, sectors: route.split('-').length - 1, flight_minutes: min, ...x });
const NOW = new Date('2026-12-26T20:00:00'), at = (s) => ({ now: new Date(s) });
const logOf = (duties) => reconcileDayLog(duties, {}, { postFlightMin: 30, isPilot: true, base: 'LIS', baseAt: () => 'LIS' });
const S = (duties, x = {}) => { const o = { period: '2026', now: NOW, postFlightMin: 30, isPilot: true, baseAt: 'LIS', ...x }, dayLog = logOf(duties); return flownSplit({ duties, dayLog, totalMin: String(o.period).length === 4 ? flightYearWindow(dayLog, +o.period).doneMin : monthStats(duties, { ym: o.period }).flightMin, ...o }); };
const mins = (r) => [r.flownMin, r.aheadMin, r.totalMin];

// ── Parte 1 — o ano ──
const D = { '2026-01-10': f('LIS-FNC-LIS', 210), '2026-12-12': f('LIS-OPO-LIS', 110), '2026-12-29': f('LIS-LGW-LIS', 300), '2026-12-30': f('LIS-FNC-LIS', 210) };
const a = S(D);
eq('5 h 20 voadas e 8 h 30 por voar: as 13 h 50 do limite', mins(a), [320, 510, 830]);
eq('os voos e os setores, dos dois lados', [a.flights, a.sectors, a.aheadFlights, a.aheadSectors], [2, 4, 2, 4]);
eq('até quando vai a escala, e os dois troços', [a.lastISO, a.split], ['2026-12-30', true]);
eq('as barras: só o já voado, mês a mês', a.bars, [210, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 110]);
eq('nada por voar: um só número', ((r) => [r.split, r.lastISO, ...mins(r)])(S(D, at('2026-12-31T12:00:00'))), [false, null, 830, 0, 830]);
eq('ainda nada voado', ((r) => [r.split, ...mins(r)])(S(D, at('2026-01-02T12:00:00'))), [true, 0, 830, 830]);
eq('sem escala', ((r) => [r.split, ...mins(r), r.flights])(S({})), [false, 0, 0, 0, 0]);
eq('um serviço apagado não conta', mins(S({ ...D, '2026-12-28': { ...f('LIS-MAD-LIS', 150), deleted: true } })), [320, 510, 830]);

// ── Parte 2 — hoje: calços às 11:00 e 30 min de pós-voo (piloto) ──
const T = { '2026-12-26': f('LIS-FNC-LIS', 210) };
eq('antes de o serviço acabar ainda está por voar', mins(S(T, at('2026-12-26T11:29:00'))), [0, 210, 210]);
eq('quando acaba, já está voado', mins(S(T, at('2026-12-26T11:30:00'))), [210, 0, 210]);
const T2 = { '2026-12-26': { ...f('LIS-OPO-LIS', 110), extra: [f('LIS-FNC-LIS', 210, { report_time: '16:00', block_off: '17:00', block_on: '21:00' })] } };
eq('dois serviços no mesmo dia: o da manhã feito, o da tarde não', ((r) => [...mins(r), r.flights, r.aheadFlights])(S(T2, at('2026-12-26T15:00:00'))), [110, 210, 320, 1, 1]);

// ── Parte 3 — a passagem de ano ──
const N = { '2026-12-10': f('LIS-OPO-LIS', 110), '2026-12-31': f('LIS-GVA', 180, { report_time: '21:30', block_off: '22:30', block_on: '01:30' }) };
const n1 = S(N, at('2026-12-31T18:00:00')), n2 = S(N, at('2027-01-01T08:00:00'));
eq('o voo que passa a meia-noite de 31/12: por voar, só a parte deste ano', [n1.flownMin, n1.totalMin < 290, n1.flownMin + n1.aheadMin === n1.totalMin], [110, true, true]);
eq('… e depois de feito, tudo voado', [n2.split, n2.aheadMin, n2.flownMin === n1.totalMin], [false, 0, true]);
const n3 = S(N, { period: '2027', ...at('2026-12-31T18:00:00') });
eq('o ano seguinte, visto de véspera: a parte dele ainda está por voar', [n3.totalMin > 0, n3.flownMin, n3.aheadMin === n3.totalMin], [true, 0, true]);
eq('um ano que já acabou', ((r) => [r.split, ...mins(r)])(S({ '2025-03-10': f('LIS-GVA-LIS', 320), ...D }, { period: '2025' })), [false, 320, 0, 320]);

// ── Parte 4 — o mês, os tipos, os destinos ──
const M = { '2026-12-02': f('LIS-FNC-LIS', 210), '2026-12-05': { kind: 'standby_home', report_time: '06:00', block_on: '14:00' }, '2026-12-28': { kind: 'standby_airport', report_time: '06:00', block_on: '12:00' }, '2026-12-29': f('LIS-LGW-LIS', 300), '2026-11-30': f('LIS-GVA-LIS', 320) };
const m = S(M, { period: '2026-12' });
eq('o mês em curso', [...mins(m), m.bars.length, m.bars[1], m.bars[28], m.lastISO], [210, 300, 510, 31, 210, 0, '2026-12-29']);
eq('os tipos já feitos', m.kinds, { flight: 1, standby_home: 1 });
eq('um mês que já acabou', ((r) => [r.split, ...mins(r), r.bars.length])(S(M, { period: '2026-11' })), [false, 320, 0, 320, 30]);
eq('um standby por fazer não são horas por voar', S({ '2026-12-02': M['2026-12-02'], '2026-12-28': M['2026-12-28'] }).split, false);
eq('a base não é um destino, e os voos por fazer também não contam', a.dests, [{ code: 'FNC', n: 1 }, { code: 'OPO', n: 1 }]);
eq('quem mudou de base: cada dia com a sua', S({ '2026-02-10': f('OPO-LIS-OPO', 110), '2026-06-10': f('LIS-OPO-LIS', 110) }, { baseAt: (d) => (d < '2026-05-01' ? 'OPO' : 'LIS') }).dests, [{ code: 'LIS', n: 1 }, { code: 'OPO', n: 1 }]);
eq('um posicionamento dentro do serviço não é um voo teu', hopsOf({ route: 'LIS-OPO-FNC', legs: [{ dep: 'LIS', arr: 'OPO', dh: true }, { dep: 'OPO', arr: 'FNC' }] }), [['OPO', 'FNC']]);

// ── Parte 5 — ao acaso (com semente: repete-se igual) ──
let seed = 20261226; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }, pick = (l) => l[Math.floor(rnd() * l.length)];
const p2 = (n) => String(n).padStart(2, '0'), DEST = ['FNC', 'OPO', 'LGW', 'GVA', 'MAD', 'PDL'];
let bad = [];
for (let i = 0; i < 400; i++) {
  const duties = {}, one = () => { const h = Math.floor(rnd() * 20), len = 3 + Math.floor(rnd() * 8), c = pick(DEST); return rnd() < 0.8 ? f(`LIS-${c}-LIS`, 60 + Math.floor(rnd() * 300), { report_time: `${p2(h)}:00`, block_off: `${p2((h + 1) % 24)}:00`, block_on: `${p2((h + len) % 24)}:00` }) : { kind: pick(['standby_home', 'standby_airport', 'training', 'office']), report_time: `${p2(h)}:00`, block_on: `${p2((h + len) % 24)}:00` }; };
  for (let k = 0; k < 14; k++) { const d = `2026-${p2(pick([1, 6, 11, 12, 12, 12]))}-${p2(1 + Math.floor(rnd() * 30))}`; duties[d] = one(); if (rnd() < 0.15) duties[d].extra = [one()]; }
  if (rnd() < 0.5) duties['2026-12-31'] = one();
  const dayLog = logOf(duties), period = pick(['2026', '2026', '2026-12', '2026-11']);
  const totalMin = period.length === 4 ? flightYearWindow(dayLog, 2026).doneMin : monthStats(duties, { ym: period }).flightMin;
  let last = -1;
  for (const now of ['2025-12-31T12:00:00', '2026-06-15T09:30:00', '2026-12-10T13:10:00', '2026-12-31T23:30:00', '2027-01-03T00:00:00']) {
    const r = flownSplit({ duties, dayLog, period, totalMin, now: new Date(now), postFlightMin: 30, isPilot: true, baseAt: 'LIS' });
    if (r.flownMin + r.aheadMin !== totalMin || r.flownMin < last || r.aheadMin < 0) bad.push([i, now, r.flownMin, r.aheadMin, totalMin, last]);
    if (now < '2026' && r.flownMin !== 0) bad.push([i, 'antes do ano', r.flownMin]);
    if (now > '2027' && (r.aheadMin !== 0 || r.split)) bad.push([i, 'depois do ano', r.aheadMin]);
    if (period.length > 4 && r.bars.reduce((x, v) => x + v, 0) !== r.flownMin) bad.push([i, 'barras do mês', r.flownMin]);
    if (r.dests.some((d) => d.code === 'LIS')) bad.push([i, 'a base nos destinos']);
    last = r.flownMin;
  }
}
eq('400 escalas ao acaso, em 5 momentos: tudo soma, e o já voado nunca desce', bad.slice(0, 3), []);

console.log(fail ? `✗ flown: ${ok} ok, ${fail} falharam` : `✓ flown: ${ok} ok`);
process.exit(fail ? 1 : 0);
