/*
 * O CARTÃO DO ANO PARA PARTILHAR (data/yearCard.js) — PURO. A 3 de design/ano-3.html, "as tuas rotas".
 *   Parte 1 — só o que já se voou: um voo entra quando acaba (o cartão antigo somava a escala do ano inteiro).
 *   Parte 2 — a base não é destino, os posicionamentos não contam, e os dois serviços de um dia contam.
 *   Parte 3 — os textos: até que dia, desde quando, o singular, e nunca o nome.
 *   Parte 4 — o mapa: tudo dentro da imagem, as etiquetas sem se taparem, em escalas inventadas ao acaso.
 * Executar:  node scripts/yearcard.test.js   (dentro de npm run test:stats)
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
const { yearCard, yearMap } = require(path.resolve('data/yearCard.js'));
let ok = 0, fail = 0;
const eq = (label, got, exp) => { const g = JSON.stringify(got), e = JSON.stringify(exp); if (g === e) ok++; else { fail++; console.log(`✗ ${label}: ${g} ≠ ${e}`); } };
const yes = (label, v) => eq(label, !!v, true);

// Dados inventados.
const f = (route, min, x = {}) => ({ kind: 'flight', report_time: '06:00', block_on: '11:00', route, sectors: route.split('-').length - 1, flight_minutes: min, ...x });
const NOW = new Date('2026-12-26T20:00:00');
const Y = (duties, x = {}) => yearCard({ duties, year: '2026', now: NOW, baseAt: 'LIS', isPilot: true, companyName: 'easyJet', lang: 'pt', ...x });

// ── Parte 1 — só o que já se voou ──
const D1 = { '2026-01-10': f('LIS-FNC-LIS', 210), '2026-12-12': f('LIS-OPO-LIS', 110), '2026-12-29': f('LIS-LGW-LIS', 300), '2026-12-30': f('LIS-FNC-LIS', 210), '2025-12-30': f('LIS-GVA-LIS', 320), '2027-01-02': f('LIS-GVA-LIS', 320) };
const a = Y(D1);
eq('5 h 20 já voadas, e não as 13 h 50 da escala', [a.hours, a.sectors], [5, 4]);
eq('os destinos já feitos, do mais voado para o menos', a.dests, [{ code: 'FNC', n: 1 }, { code: 'OPO', n: 1 }]);
eq('o voo de hoje entra quando acaba', [Y({ '2026-12-26': f('LIS-FNC-LIS', 210) }, { now: new Date('2026-12-26T10:59:00') }), Y({ '2026-12-26': f('LIS-FNC-LIS', 210) }, { now: new Date('2026-12-26T13:00:00') }).hours], [null, 3]);
eq('sem nada voado não há cartão', [Y({}), Y({ '2026-12-29': f('LIS-LGW-LIS', 300) }), Y({ '2026-01-10': f('LIS-OPO', 50) })], [null, null, null]);
eq('um serviço apagado não conta', Y({ ...D1, '2026-03-01': { ...f('LIS-MAD-LIS', 150), deleted: true } }).hours, 5);
eq('as horas são sempre para baixo (59 min não fazem outra)', Y({ '2026-01-10': f('LIS-FNC-LIS', 239) }).t.hours, '3');

// ── Parte 2 — a base, os posicionamentos, os dois serviços do dia ──
yes('a base nunca é um destino', !a.dests.some((d) => d.code === 'LIS'));
const mv = Y({ '2026-02-10': f('OPO-LIS-OPO', 110), '2026-06-10': f('LIS-OPO-LIS', 110) }, { baseAt: (d) => (d < '2026-05-01' ? 'OPO' : 'LIS') });
eq('quem mudou de base: cada dia com a sua', [mv.dests, mv.bases.sort()], [[{ code: 'LIS', n: 1 }, { code: 'OPO', n: 1 }], ['LIS', 'OPO']]);
eq('um posicionamento não é um voo teu', Y({ '2026-01-10': f('LIS-OPO-FNC-LIS', 210, { sectors: 2, legs: [{ dep: 'LIS', arr: 'OPO', dh: true }, { dep: 'OPO', arr: 'FNC' }, { dep: 'FNC', arr: 'LIS' }] }) }).dests, [{ code: 'FNC', n: 1 }]);
eq('dois serviços no mesmo dia contam os dois', ((c) => [c.hours, c.sectors, c.dests.length])(Y({ '2026-01-10': { ...f('LIS-FNC-LIS', 210), extra: [f('LIS-OPO-LIS', 110, { report_time: '14:00', block_on: '18:00' })] } })), [5, 4, 2]);
eq('um standby não conta', Y({ ...D1, '2026-03-01': { kind: 'standby_home', report_time: '06:00', block_on: '14:00' } }).sectors, 4);
eq('sem base conhecida, faz de base de onde mais se parte', Y(D1, { baseAt: null }).bases, ['LIS']);
eq('as linhas juntam a ida e a volta', a.lines, [{ a: 'FNC', b: 'LIS', n: 2 }, { a: 'LIS', b: 'OPO', n: 2 }]);

// ── Parte 3 — os textos ──
eq('os textos', a.t, { title: 'O meu ano de 2026', range: 'até 26 de dezembro', who: 'easyJet · Piloto', hours: '5', hoursLbl: 'no ar', facts: [{ v: '2', l: 'destinos' }, { v: '4', l: 'setores' }] });
eq('em inglês', Y(D1, { lang: 'en' }).t, { title: 'My 2026', range: 'to 26 December', who: 'easyJet · Pilot', hours: '5', hoursLbl: 'in the air', facts: [{ v: '2', l: 'destinations' }, { v: '4', l: 'sectors' }] });
eq('a escala que começa a meio do ano diz desde quando', Y({ '2026-11-03': f('LIS-FNC-LIS', 210) }).t.range, 'de 3 de novembro a 26 de dezembro');
eq('no mesmo mês, o mês diz-se uma vez; e no primeiro dia, só o dia', [Y({ '2026-12-15': f('LIS-MAD-LIS', 210) }).t.range, Y({ '2026-12-15': f('LIS-MAD-LIS', 210) }, { lang: 'en' }).t.range, Y({ '2026-12-26': f('LIS-MAD-LIS', 210) }).t.range], ['de 15 a 26 de dezembro', '15 to 26 December', '26 de dezembro']);
eq('um ano acabado não precisa de dizer até quando', [Y(D1, { year: '2025', now: NOW }).t.range, Y({ '2025-01-05': f('LIS-GVA-LIS', 320) }, { year: '2025' }).t.range], ['desde 30 de dezembro', '']);
eq('um destino, um setor', Y({ '2026-01-10': f('LIS-FNC', 110) }).t.facts, [{ v: '1', l: 'destino' }, { v: '1', l: 'setor' }]);
eq('a cabine; um nome comprido de companhia sai para caber', [Y(D1, { isPilot: false }).t.who, Y(D1, { isPilot: false, companyName: 'Companhia Aérea Comprida' }).t.who], ['easyJet · Tripulante de cabine', 'Tripulante de cabine']);
eq('o que o VoiceOver lê', a.say, 'O meu ano de 2026, até 26 de dezembro. 5 horas no ar, 2 destinos, 4 setores. Onde foste mais: FNC, OPO.');
eq('mais de mil: o espaço dos milhares', Y(Object.fromEntries(Array.from({ length: 250 }, (_, i) => [new Date(Date.UTC(2026, 0, 2 + i)).toISOString().slice(0, 10), f('LIS-FNC-LIS-OPO-LIS', 240)]))).t.facts[1].v, '1 000');

// ── Parte 4 — o mapa ──
const BOX = { post: { W: 360, H: 450, top: 116, h: 220 }, story: { W: 360, H: 640, top: 196, h: 272 } };
const over = (p, q) => p.x < q.x + q.w - 0.05 && q.x < p.x + p.w - 0.05 && p.y < q.y + q.h - 0.05 && q.y < p.y + p.h - 0.05;
const wrong = (c, B) => {
  const m = yearMap(c, B), bad = [];
  const pts = [...m.dots, ...m.bases];
  for (const p of pts) if (!(p.x - p.r >= 0 && p.x + p.r <= B.W && p.y >= B.top && p.y <= B.top + B.h)) bad.push(`ponto fora ${p.x},${p.y}`);
  m.labels.forEach((L, i) => {
    if (L.x < 8 || L.x + L.w > B.W - 8 || L.y < B.top - 14.1 || L.y + L.h > B.top + B.h + 14.1) bad.push(`etiqueta fora ${L.code}`);
    for (const p of pts) if (over(L, { x: p.x - p.r, y: p.y - p.r, w: p.r * 2, h: p.r * 2 })) bad.push(`${L.code} tapa um ponto`);
    for (const q of m.labels.slice(i + 1)) if (over(L, q)) bad.push(`${L.code} tapa ${q.code}`);
  });
  if (/NaN|Infinity/.test(m.land + JSON.stringify(m.lines))) bad.push('conta partida');
  return bad;
};
const one = yearMap(Y({ '2026-01-10': f('LIS-FNC-LIS', 210) }), BOX.post);
eq('um só destino: o mapa, a linha e as duas etiquetas', [one.lines.length, one.dots.length, one.bases.length, one.labels.map((x) => x.code)], [1, 1, 1, ['LIS', 'FNC']]);
yes('a terra vê-se', one.land.length > 500);
const two = yearMap(Y({ ...D1, '2026-02-01': f('LIS-FNC-LIS', 210), '2026-02-02': f('LIS-FNC-LIS', 210) }), BOX.post);
yes('a linha mais voada é a mais grossa e a que fica por cima', two.lines[two.lines.length - 1].w > two.lines[0].w && two.lines[0].w >= 1.2);
eq('um aeroporto que o catálogo não tem conta nos destinos e não parte o mapa', ((c) => [c.dests.length, yearMap(c, BOX.post).dots.length])(Y({ '2026-01-10': f('LIS-FNC-LIS', 210), '2026-01-12': f('LIS-ZZZ-LIS', 210) })), [2, 1]);
const NET = ['FNC', 'OPO', 'LGW', 'ORY', 'GVA', 'PDL', 'MAD', 'BSL', 'LTN', 'AMS', 'BER', 'LYS', 'MXP', 'NCE', 'BOD', 'BRS', 'MAN', 'EDI', 'NTE', 'TLS', 'VCE', 'ZRH', 'PXO', 'RAK', 'CPH', 'KEF', 'HRG', 'TLV', 'SID', 'FAO', 'TFS', 'ATH', 'PMO', 'BCN', 'AGA', 'CDG', 'LIN', 'NAP'];
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const T0 = Date.now(); let n = 0, few = 0; const bads = [];
for (let r = 0; r < 160; r++) {
  const base = ['LIS', 'OPO', 'FAO'][r % 3], size = 1 + Math.floor(rnd() * (r % 4 === 0 ? 3 : 30)), set = [...NET].filter((c) => c !== base).sort(() => rnd() - 0.5).slice(0, size), duties = {};
  for (let i = 0; i < size * 3; i++) duties[new Date(Date.UTC(2026, 0, 2 + i)).toISOString().slice(0, 10)] = f(`${base}-${set[Math.floor(rnd() * rnd() * size)]}-${base}`, 200);
  const c = Y(duties, { baseAt: base });
  for (const B of Object.values(BOX)) { n++; bads.push(...wrong(c, B)); if (yearMap(c, B).labels.length < Math.min(3, c.dests.length + 1)) few++; }
}
eq(`${n} mapas ao acaso sem nada fora nem tapado`, [bads.length, bads[0] || null], [0, null]);
yes(`quase todos com a base e os dois mais voados à vista (${few} sem)`, few <= n * 0.05);
yes('cada mapa faz-se depressa', (Date.now() - T0) / (n * 2) < 120);

console.log(fail ? `✗ yearcard: ${ok} ok, ${fail} falharam` : `✓ yearcard: ${ok} ok`);
process.exit(fail ? 1 : 0);
