/*
 * HOTÉIS DE PERNOITA (data/hotelBoard.js e data/airports.js · cityName) — PURO.
 *   Parte 1 — os nomes das cidades: em português no ecrã em português, nunca a freguesia do aeroporto ("Ferno (VA)" era Milão).
 *   Parte 2 — o que vai para onde (a opção A de design/hoteis-3.html): a próxima pernoita em grande, um cartão por pernoita marcada,
 *             os outros aeroportos a seguir. As estadias são as da escala (data/hotels.js); nada se atribui a um hotel.
 *   Parte 3 — a folha do hotel.
 * Executar:  node scripts/hotels.test.js   (ou: npm run test:hotels)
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
const { cityName, searchAirports } = require(path.resolve('data/airports.js'));
const H = require(path.resolve('data/hotels.js'));
const { hotelBoard, hotelCard, nowParts } = require(path.resolve('data/hotelBoard.js'));

let ok = 0, fail = 0;
const eq = (label, got, exp) => { const g = JSON.stringify(got), e = JSON.stringify(exp); if (g === e) ok++; else { fail++; console.log(`✗ ${label}: ${g} ≠ ${e}`); } };

// ── Parte 1 — as cidades ──
eq('MXP em português', cityName('MXP', 'pt'), 'Milão Malpensa');
eq('MXP em inglês (não "Ferno (VA)")', cityName('MXP', 'en'), 'Milan Malpensa');
eq('LGW em português', cityName('lgw', 'pt'), 'Londres Gatwick');
eq('LGW em inglês', cityName('LGW', 'en'), 'London Gatwick');
eq('um aeroporto português vem do catálogo', cityName('FNC', 'pt'), 'Funchal');
eq('a ilha e não a vila', [cityName('PXO', 'pt'), cityName('TER', 'pt'), cityName('SID', 'pt')], ['Porto Santo', 'Terceira', 'Sal']);
eq('sem nome em português: nenhum (nunca em inglês)', cityName('GOT', 'pt'), null);
eq('em inglês, sem o condado', cityName('NQY', 'en'), 'Newquay');
eq('código que não existe', [cityName('ZZZ', 'pt'), cityName('', 'en'), cityName(null)], [null, null, null]);
eq('procurar "Londres" encontra Londres', searchAirports('Londres', 6).map((a) => a.iata).includes('LGW'), true);
eq('procurar "Milão" encontra Milão', searchAirports('Milão', 6).map((a) => a.iata).slice(0, 2).sort(), ['LIN', 'MXP']);
eq('procurar "genebra", sem maiúscula', searchAirports('genebra', 6)[0].iata, 'GVA');
eq('o código exato continua primeiro', searchAirports('LIS', 6)[0].iata, 'LIS');
eq('a cidade em inglês continua a dar', searchAirports('London', 8).map((a) => a.iata).includes('LGW'), true);

// ── Parte 2 — o quadro ──
const n = (iso, st, x = {}) => [iso, { duty_date: iso, kind: 'flight', report_time: '14:05', route: `LIS-${st}`, nightStop: true, legs: [{ dep: 'LIS', arr: st, flightNo: 'EZY1' }], ...x }];
const D = (...l) => Object.fromEntries(l);
const past = [n('2025-11-02', 'BSL'), n('2026-02-11', 'LGW'), n('2026-04-19', 'LGW'), n('2026-06-06', 'LGW'), n('2026-06-07', 'LGW'), n('2026-08-22', 'GVA'), n('2026-10-15', 'LGW'), n('2026-11-14', 'GVA'), n('2026-12-01', 'LGW')];
const hotels = {
  LGW: { name: 'Gatwick Meadow Hotel', phone: '+44 1632 960 014', note: 'Carrinha de 20 em 20 minutos.', others: [{ name: 'Hotel do Terminal Sul', phone: null, note: null }] },
  GVA: { name: 'Hôtel du Petit Lac', phone: null, note: null },
  BSL: { name: 'Rheinblick Basel', phone: null, note: null },
  AMS: { name: 'Hotel do Canal', phone: null, note: null },
};
const now = { iso: '2026-12-23', hhmm: '18:00' };
const B = (duties, x = {}) => hotelBoard({ hotels, duties, base: 'LIS', now, lang: 'pt', ...x });

const a = B(D(...past, n('2026-12-26', 'LGW'), n('2027-01-02', 'MXP'), n('2027-01-09', 'LGW')));
eq('as contas', [a.total, a.airports, a.missing], [5, 4, 1]);
eq('o topo: a próxima pernoita', a.top, { what: 'Londres Gatwick · dormes lá daqui a', giant: { l1: '3', unit: 'dias' }, facts: [{ v: 'sáb 26 dez', l: '1 noite' }, { v: 'MXP · 2 jan', l: 'a seguir, sem hotel' }] });
eq('as marcadas, por data; cada aeroporto uma vez', a.up.map((x) => [x.st, x.day, x.mon, x.hotel && x.hotel.name, x.more]), [['LGW', '26', 'dez', 'Gatwick Meadow Hotel', 1], ['MXP', '2', 'jan', null, 0]]);
eq('o sítio escrito por extenso', a.up.map((x) => x.place), ['LGW · Londres Gatwick', 'MXP · Milão Malpensa']);
eq('o que se ouve', a.up[0].when, 'dormes lá sáb 26 dez');
eq('os outros: a última estadia mais recente primeiro, os sem estadias no fim', a.rest.map((x) => [x.st, x.name, x.sub]), [
  ['GVA', 'Hôtel du Petit Lac', 'Genebra · última estadia 14 nov'],
  ['BSL', 'Rheinblick Basel', 'Basileia · última estadia 2 nov 2025'],
  ['AMS', 'Hotel do Canal', 'Amesterdão · ainda sem estadias na escala']]);
eq('com topo não há frase', a.lead, null);

const en = B(D(...past, n('2026-12-24', 'LGW')), { lang: 'en' });
eq('em inglês, amanhã', en.top, { what: 'London Gatwick · you sleep there in', giant: { l1: '1', unit: 'day' }, facts: [{ v: 'Thu 24 Dec', l: '1 night' }] });
eq('em inglês, os outros', en.rest[0].sub, 'Geneva · last stay 14 Nov');

const h = B(D(...past, n('2026-12-23', 'LGW'), n('2026-12-24', 'LGW')));
eq('hoje, duas noites', [h.top.what, h.top.giant, h.top.facts], ['Londres Gatwick · dormes lá', { l1: 'hoje', unit: null }, [{ v: '23–24 dez', l: '2 noites' }]]);
const ch = B(D(n('2026-12-31', 'LGW'), n('2027-01-01', 'LGW')));
eq('a noite que atravessa o ano', ch.top.facts[0], { v: '31 dez – 1 jan', l: '2 noites' });
const mid = B(D(n('2026-12-22', 'LGW'), n('2026-12-23', 'LGW')));
eq('a meio de duas noites: agora', [mid.top.what, mid.top.giant.l1], ['Londres Gatwick · a pernoita é', 'agora']);

// Depois da meia-noite a pernoita ainda é a de ontem: é quando se chega ao hotel e se precisa do telefone.
const late = D(...past, n('2026-12-22', 'LGW'), ['2026-12-23', { duty_date: '2026-12-23', kind: 'flight', report_time: '10:30', route: 'LGW-LIS' }]);
eq('00:30: a pernoita de ontem é agora', [B(late, { now: { iso: '2026-12-23', hhmm: '00:30' } }).top.giant.l1, B(late, { now: { iso: '2026-12-23', hhmm: '00:30' } }).up[0].day], ['agora', '22']);
eq('10:29, antes do report: ainda', B(late, { now: { iso: '2026-12-23', hhmm: '10:29' } }).up.length, 1);
eq('10:30, com o report: já saiu', B(late, { now: { iso: '2026-12-23', hhmm: '10:30' } }).up.length, 0);
const noRep = D(n('2026-12-22', 'LGW'));
eq('sem serviço no dia seguinte: até ao meio-dia', [B(noRep, { now: { iso: '2026-12-23', hhmm: '11:59' } }).up.length, B(noRep, { now: { iso: '2026-12-23', hhmm: '12:00' } }).up.length], [1, 0]);
eq('um serviço apagado não conta como saída', B({ ...noRep, '2026-12-23': { report_time: '06:00', deleted: true } }, { now: { iso: '2026-12-23', hhmm: '08:00' } }).up.length, 1);

const none = B(D(...past));
eq('nenhuma pernoita marcada', [none.top, none.lead, none.up.length], [null, '5 hotéis em 4 aeroportos · nenhuma pernoita marcada', 0]);
eq('um só', hotelBoard({ hotels: { GVA: { name: 'X' } }, duties: {}, base: 'LIS', now, lang: 'pt' }).lead, '1 hotel num aeroporto · nenhuma pernoita marcada');
const first = hotelBoard({ hotels: {}, duties: D(n('2026-12-26', 'LGW')), base: 'LIS', now, lang: 'pt' });
eq('a primeira vez: sem número, a frase, e a pernoita a pedir o hotel', [first.top, first.lead, first.up.map((x) => [x.st, x.hotel]), first.total], [null, 'Guardas o hotel uma vez; a app mostra-o sempre que lá dormires.', [['LGW', null]], 0]);
const zero = hotelBoard({ hotels: null, duties: null, base: 'LIS', now, lang: 'pt' });
eq('sem nada', [zero.total, zero.up, zero.rest, zero.top], [0, [], [], null]);
eq('uma cidade sem nome em português: só o código', hotelBoard({ hotels: { GOT: { name: 'X' } }, duties: D(n('2026-12-26', 'GOT')), base: 'LIS', now, lang: 'pt' }).top.what, 'GOT · dormes lá daqui a');
eq('a base em vigor no dia (função)', hotelBoard({ hotels, duties: D(n('2026-12-26', 'LGW')), base: () => 'LGW', now, lang: 'pt' }).up.length, 0);

eq('a hora do telemóvel', nowParts(new Date(2026, 0, 5, 0, 7)), { iso: '2026-01-05', hhmm: '00:07' });

// ── Parte 3 — a folha do hotel ──
const src = { hotels, duties: D(...past, n('2026-12-26', 'LGW'), n('2027-01-09', 'LGW')), base: 'LIS', now, lang: 'pt' };
const c = hotelCard(src, 'LGW', 0);
eq('o hotel', [c.name, c.place, c.current, c.phone, c.note], ['Gatwick Meadow Hotel', 'LGW · Londres Gatwick', true, '+44 1632 960 014', 'Carrinha de 20 em 20 minutos.']);
eq('dormes lá', c.next, { value: 'sáb 26 dez · 1 noite', then: 'depois, 9 jan' });
eq('as estadias deste ano, a mais recente primeiro', c.stays, { year: true, value: '1 dez · 15 out · 6–7 jun · 19 abr · 11 fev' });
eq('os outros hotéis do aeroporto', c.others, [{ idx: 1, name: 'Hotel do Terminal Sul' }]);
const o = hotelCard(src, 'LGW', 1);
eq('o outro: não é o atual, e daqui volta-se ao atual', [o.name, o.current, o.others], ['Hotel do Terminal Sul', false, [{ idx: 0, name: 'Gatwick Meadow Hotel' }]]);
eq('no que não é o atual não se diz "dormes lá" nem estadias (são do aeroporto)', [o.next, o.stays], [null, null]);
eq('um só hotel: não se diz "o atual"', hotelCard(src, 'GVA', 0).current, null);
eq('só estadias de outros anos: a última, com o ano', hotelCard(src, 'BSL', 0).stays, { year: false, value: '2 nov 2025' });
eq('sem estadias', [hotelCard(src, 'AMS', 0).stays, hotelCard(src, 'AMS', 0).next], [null, null]);
const many = D(...Array.from({ length: 11 }, (_, i) => n(`2026-${String(i + 1).padStart(2, '0')}-05`, 'GVA')));
eq('muitas: as 8 últimas e quantas mais', hotelCard({ ...src, duties: many }, 'GVA', 0).stays.value, '5 nov · 5 out · 5 set · 5 ago · 5 jul · 5 jun · 5 mai · 5 abr · mais 3');
eq('apagado: nada', hotelCard(src, 'LGW', 7), null);
eq('aeroporto sem hotel: nada', hotelCard(src, 'MXP', 0), null);

// Juntar num aeroporto que já tem hotel nunca apaga o que lá estava.
eq('escolher à mão um aeroporto com hotel: junta', H.savesAsAnother(hotels, 'lgw'), true);
eq('corrigir o hotel do aeroporto: grava nele', H.savesAsAnother(hotels, 'LGW', { fixed: true }), false);
eq('"Juntar outro": junta', H.savesAsAnother(hotels, 'LGW', { fixed: true, other: true }), true);
eq('aeroporto sem hotel: é o primeiro', [H.savesAsAnother(hotels, 'MXP'), H.savesAsAnother(null, 'MXP')], [false, false]);
const plus = H.hotelAddAsCurrent(hotels.LGW, { name: 'Novo', phone: null, note: null });
eq('o novo é o atual e os dois antigos ficam', [H.hotelCount(plus), [0, 1, 2].map((i) => H.hotelAt(plus, i).name)], [3, ['Novo', 'Gatwick Meadow Hotel', 'Hotel do Terminal Sul']]);

console.log(`\nhotéis — ${ok} passou, ${fail} falhou (${ok + fail} asserções)`);
if (fail) process.exit(1);
