/*
 * OS RELATÓRIOS (data/reportBoard.js) — PURO. A opção A de design/relatorios-3.html: o mês em cima.
 *   Parte 1 — o período: abre no último mês completo; a folha lista os meses com serviços feitos e os outros anos.
 *   Parte 2 — o topo diz que papel é (o círculo do menu fá-lo) e o que lá vai: os mesmos serviços do Registo e da tabela
 *             (data/ftlRecord.js · doneServices).
 *   Parte 3 — o que está por reclamar: por mês, sem os já registados; o incerto não é dinheiro certo.
 *   Parte 4 — a carreira, que não depende do mês.
 * Executar:  node scripts/reports.test.js   (ou: npm run test:reports)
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
const { reportBoard, reportPeriods, claimCards, signalCount, periodRange, csvName } = require(path.resolve('data/reportBoard.js'));
const { buildRecordModel } = require(path.resolve('data/ftlRecord.js'));

let ok = 0, fail = 0;
const eq = (label, got, exp) => { const g = JSON.stringify(got), e = JSON.stringify(exp); if (g === e) ok++; else { fail++; console.log(`✗ ${label}: ${g} ≠ ${e}`); } };

const F = (min, x = {}) => ({ kind: 'flight', report_time: '06:00', block_off: '07:00', block_on: '11:00', sectors: 2, flight_minutes: min, ...x });
const duties = {
  '2025-03-04': F(100), '2025-11-10': F(110),
  '2026-10-05': F(120),
  '2026-11-02': F(200), '2026-11-15': F(215, { extra: [F(65, { report_time: '18:00', block_off: '19:00', block_on: '21:00' })] }), '2026-11-20': { kind: 'reserve' }, '2026-11-21': { ...F(500), deleted: true },
  '2026-12-01': F(60), '2026-12-23': F(90, { report_time: '18:00', block_off: '19:00', block_on: '22:00' }), '2026-12-28': F(300),
};
const now = new Date('2026-12-23T12:00:00');
const B = (x = {}) => reportBoard({ duties, now, lang: 'pt', postFlightMin: 30, ...x });

// ── Parte 1 — o período ──
eq('abre no último mês completo', B().period, '2026-11');
eq('sem serviços no mês passado: o mês a decorrer', B({ duties: { '2026-12-01': F(60) } }).period, '2026-12');
eq('só há meses antigos: o mais recente', B({ duties: { '2025-03-04': F(100), '2025-11-10': F(110) } }).period, '2025-11');
eq('um período escolhido que já não tem serviços volta ao de abertura', B({ period: '2024-05' }).period, '2026-11');
eq('sem nada feito, não há papel', (({ period, top, can, lead }) => ({ period, top, can, lead }))(B({ duties: { '2026-12-28': F(300) } })), { period: null, top: null, can: false, lead: 'Os papéis fazem-se com os serviços que já fizeste.' });
eq('sem escala nenhuma também não rebenta', B({ duties: null }).can, false);
const P = reportPeriods({ duties, now, lang: 'pt', postFlightMin: 30, year: '2026', period: '2026-11' });
eq('a folha: os meses com serviços feitos, o mais recente em cima, e o ano', P.rows, [
  { id: '2026-12', title: 'Dezembro, até hoje', sub: '1 serviço', on: false }, { id: '2026-11', title: 'Novembro', sub: '3 serviços', on: true },
  { id: '2026-10', title: 'Outubro', sub: '1 serviço', on: false }, { id: '2026', title: '2026, até hoje', sub: '5 serviços', on: false }]);
eq('os outros anos', P.years, [{ year: '2025', sub: '2 serviços' }]);
eq('um ano que já acabou', reportPeriods({ duties, now, lang: 'pt', year: '2025', period: '2025' }), { year: '2025', rows: [
  { id: '2025-11', title: 'Novembro', sub: '1 serviço', on: false }, { id: '2025-03', title: 'Março', sub: '1 serviço', on: false }, { id: '2025', title: '2025 inteiro', sub: '2 serviços', on: true }], years: [{ year: '2026', sub: '5 serviços' }] });
eq('o mês em datas', [periodRange('2026-12'), periodRange('2026')], [{ start: '2026-12-01', end: '2027-01-01' }, { start: '2026-01-01', end: '2027-01-01' }]);
eq('o nome do ficheiro', [csvName('2026-03', 'pt'), csvName('2026', 'pt'), csvName('2026-03', 'en')], ['CrewPact-escala-marco-2026.csv', 'CrewPact-escala-2026.csv', 'CrewPact-roster-march-2026.csv']);

// ── Parte 2 — o topo ──
eq('novembro', B().top, { what: 'Registo de tempos de novembro', giant: { l1: '3', unit: 'serviços' }, facts: [{ v: '8 h', l: 'de voo' }, { v: '6', l: 'setores' }] });
eq('o topo é o Registo: os mesmos números', (() => { const m = buildRecordModel({ duties: Object.fromEntries(Object.entries(duties).filter(([k]) => k.startsWith('2026-11'))), dayLog: {}, asOf: now }).totals; return [m.duties, m.flightMin, m.sectors]; })(), [3, 480, 6]);
eq('dezembro ainda corre', (({ top, note, pill }) => [top.what, top.giant, top.facts[1], note, pill])(B({ period: '2026-12' })),
  ['Registo de tempos de dezembro, até hoje', { l1: '1', unit: 'serviço' }, { v: '2', l: 'setores' }, 'Os 2 serviços que ainda não fizeste entram quando os fizeres.', 'Dezembro']);
eq('falta só um', B({ period: '2026-12', now: new Date('2026-12-24T12:00:00') }).note, 'O serviço que ainda não fizeste entra quando o fizeres.');
eq('um mês que acabou não tem nota', B().note, null);
eq('o ano', (({ top, note, pill }) => [top.what, top.giant.l1, note, pill])(B({ period: '2026' })), ['Registo de tempos de 2026, até hoje', '5', 'Os 2 serviços que ainda não fizeste entram quando os fizeres.', '2026']);
eq('um mês de outro ano leva o ano', (({ top, pill }) => [top.what, pill])(B({ period: '2025-11' })), ['Registo de tempos de novembro de 2025', 'Nov 2025']);
eq('o ano passado', B({ period: '2025' }).top.what, 'Registo de tempos de 2025');
eq('a linha do Perfil: o mês e os serviços', [B().short, B({ period: '2026-12' }).short, B({ period: '2025-11' }).short], ['novembro, 3 serviços', 'dezembro, 1 serviço até hoje', B({ period: '2025-11' }).line.split(' · ').slice(0, 2).join(', ')]);
eq('a linha da folha do nome', [B().line, B({ period: '2026-12' }).line, B({ period: '2025-11' }).line], ['novembro · 3 serviços · 8 h de voo', 'dezembro, até hoje · 1 serviço · 1 h de voo', 'novembro de 2025 · 1 serviço · 1 h 50 de voo']);
eq('um mês só em terra: 0 h de voo', B({ duties: { '2026-11-03': { kind: 'office', report_time: '09:00', block_on: '17:00' } } }).top.facts, [{ v: '0 h', l: 'de voo' }, { v: '0', l: 'setores' }]);
eq('em inglês', (({ top, note, pill, line }) => [top.what, top.giant.unit, top.facts.map((f) => f.l), note, pill, line])(B({ period: '2026-12', lang: 'en' })),
  ['Times record for December so far', 'duty', ['flying', 'sectors'], 'The 2 duties you haven’t done yet join once you do them.', 'December', 'December so far · 1 duty · 1 h flying']);
eq('novembro em inglês', B({ lang: 'en' }).top.what, 'Times record for November');

// ── Parte 3 — por reclamar ──
const c = (date, type, x = {}) => ({ id: `${type}${date}`, dutyDate: date, type, ...x });
const eurOf = (k) => (k.type === 'snc' ? 20 : 45.4);
const C = (cands, x = {}) => claimCards({ cands, events: [], eurOf, now, period: '2026-11', lang: 'pt', ...x });
eq('uma SNC deste mês, vista em novembro', C([c('2026-12-09', 'snc')]), [{ ym: '2026-12', title: 'Até 20,00 € por reclamar', sub: 'SNC de quarta, 9 dez · falta confirmares' }]);
eq('várias no mês', C([c('2026-12-09', 'snc'), c('2026-12-11', 'snc'), c('2026-12-12', 'rdp')])[0], { ym: '2026-12', title: 'Até 85,40 € por reclamar', sub: '2 SNC e 1 RDP em dezembro · falta confirmares' });
eq('a já registada no mês não se reclama outra vez', C([c('2026-12-09', 'snc')], { events: [{ type: 'snc', date: '2026-12-09' }] }), []);
eq('a incerta não é dinheiro certo', C([c('2026-12-12', 'rdp', { uncertain: true })]), [{ ym: '2026-12', title: '1 RDP por confirmar', sub: 'RDP de sábado, 12 dez · incerto' }]);
eq('… nem entra na soma', C([c('2026-12-09', 'snc'), c('2026-12-12', 'rdp', { uncertain: true })])[0].title, 'Até 20,00 € por reclamar');
eq('um cartão por mês: o corrente, o anterior e o que se está a ver', C([c('2026-12-09', 'snc'), c('2026-11-09', 'snc'), c('2026-08-09', 'snc'), c('2026-07-09', 'snc')], { period: '2026-08' }).map((x) => x.ym), ['2026-12', '2026-11', '2026-08']);
eq('no ano, os meses dele', C([c('2025-02-09', 'snc'), c('2026-08-09', 'snc')], { period: '2025' }).map((x) => x.ym), ['2025-02']);
eq('de outro ano, com o ano', C([c('2025-02-09', 'snc')], { period: '2025' })[0].sub, 'SNC de domingo, 9 fev 2025 · falta confirmares');
eq('a mudança de um serviço de amanhã já conta, como no ecrã da Disrupção', C([c('2026-12-24', 'snc')]).length, 1);
eq('os sinais da estabilidade, nos mesmos meses', signalCount({ cands: [c('2026-12-09', 'x'), c('2026-11-09', 'x'), c('2026-06-09', 'x')], now, period: '2026-10' }), 2);
eq('sem valor no acordo', C([c('2026-12-09', 'snc')], { eurOf: () => null })[0].title, '1 SNC por reclamar');
// as respostas do ecrã "Mudanças da escala" (data/changesBoard.js)
{
  const { claimKey, claimSig } = require(path.resolve('data/changesBoard.js'));
  const s = c('2026-12-09', 'snc'), r = c('2026-12-18', 'rdp'), rec = (k, x) => ({ [claimKey(k)]: { sig: claimSig(k), ...x } });
  eq('o que não se aplica não se reclama', C([s, r], { claims: rec(s, { a: 'y', out: true }) }), [{ ym: '2026-12', title: 'Até 45,40 € por reclamar', sub: 'RDP de sexta, 18 dez · falta confirmares' }]);
  eq('com a prova feita, falta pô-lo no mês, e já não é laranja', C([r], { claims: rec(r, { a: 'n', b: 'n', doneAt: 'x' }) }), [{ ym: '2026-12', title: 'Até 45,40 € por reclamar', sub: 'RDP de sexta, 18 dez · prova feita', done: true }]);
  eq('uma por fazer mantém a cor', C([s, r], { claims: rec(r, { a: 'n', b: 'n', doneAt: 'x' }) })[0].done, undefined);
}
eq('em inglês, com milhares', C([c('2026-12-09', 'snc')], { lang: 'en', eurOf: () => 1240.5 })[0], { ym: '2026-12', title: 'Up to €1,240.50 to claim', sub: 'SNC on Wed, 9 Dec · to be confirmed' });

// ── Parte 4 — a carreira ──
eq('desde o início de serviço', B({ serviceStart: '2019-04-01' }).career, 'desde abril de 2019 · 14 h registadas');
eq('sem ele, desde o 1.º serviço', B().career, 'desde março de 2025 · 14 h registadas');
eq('o futuro não é carreira, nem os dias por vir sozinhos', B({ duties: { '2026-12-28': F(300) }, serviceStart: '2019-04-01' }).career, null);
eq('em inglês', B({ lang: 'en', serviceStart: '2019-04-01' }).career, 'since April 2019 · 14 h logged');

console.log(`\nrelatórios — ${ok} passou, ${fail} falhou (${ok + fail} asserções)`);
if (fail) process.exit(1);
console.log('✓ O topo, o Registo e a tabela contam os mesmos serviços: só os que já se fizeram.');
