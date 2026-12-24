/*
 * OS RELATÓRIOS (data/reportBoard.js) — PURO. A opção A de design/relatorios-3.html: o mês em cima.
 *   Parte 1 — o período: abre no último mês completo; a folha lista os meses com serviços feitos e os outros anos.
 *   Parte 2 — o topo diz de que mês é o registo e o que lá vai: os mesmos serviços do Registo e da tabela
 *             (data/ftlRecord.js · doneServices).
 *   Parte 2b — os serviços um a um (a ideia 2 de design/botao-menu-3.html, 2026-12-23): o que se vê é o que se assina. Num ano, os meses.
 *   Parte 2c — os três papéis da lista que sobe do botão do menu.
 *   Parte 2d — um código que a app não conhece pode ser um serviço que falta: a página di-lo, com os mesmos códigos do papel (2026-12-24).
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
{
  // De madrugada, o voo de ontem ainda vai no ar: falta ao mês (e ao ano) que acabou há umas horas.
  const N = (d) => ({ [d]: F(300, { report_time: '22:00', block_off: '23:00', block_on: '05:00' }) });
  eq('na madrugada de dia 1, o voo que saiu ontem ainda falta ao mês passado', B({ duties: { '2026-11-29': F(100), ...N('2026-11-30') }, now: new Date('2026-12-01T02:00:00') }).note, 'O serviço que ainda não fizeste entra quando o fizeres.');
  eq('… e depois de acabar já lá está', (({ note, top }) => [note, top.giant.l1])(B({ duties: { '2026-11-29': F(100), ...N('2026-11-30') }, now: new Date('2026-12-01T06:00:00') })), [null, '2']);
  eq('na madrugada de 1 de janeiro, ao ano passado', B({ duties: { '2026-12-30': F(100), ...N('2026-12-31') }, now: new Date('2027-01-01T02:00:00'), period: '2026' }).note, 'O serviço que ainda não fizeste entra quando o fizeres.');
}
eq('o ano', (({ top, note, pill }) => [top.what, top.giant.l1, note, pill])(B({ period: '2026' })), ['Registo de tempos de 2026, até hoje', '5', 'Os 2 serviços que ainda não fizeste entram quando os fizeres.', '2026']);
eq('um mês de outro ano leva o ano', (({ top, pill }) => [top.what, pill])(B({ period: '2025-11' })), ['Registo de tempos de novembro de 2025', 'Nov 2025']);
eq('o ano passado', B({ period: '2025' }).top.what, 'Registo de tempos de 2025');
eq('a linha do Perfil: o mês e os serviços', [B().short, B({ period: '2026-12' }).short, B({ period: '2025-11' }).short], ['novembro, 3 serviços', 'dezembro, 1 serviço até hoje', B({ period: '2025-11' }).line.split(' · ').slice(0, 2).join(', ')]);
eq('a linha da folha do nome', [B().line, B({ period: '2026-12' }).line, B({ period: '2025-11' }).line], ['novembro · 3 serviços · 8 h de voo', 'dezembro, até hoje · 1 serviço · 1 h de voo', 'novembro de 2025 · 1 serviço · 1 h 50 de voo']);
eq('um mês só em terra: 0 h de voo', B({ duties: { '2026-11-03': { kind: 'office', report_time: '09:00', block_on: '17:00' } } }).top.facts, [{ v: '0 h', l: 'de voo' }, { v: '0', l: 'setores' }]);
eq('em inglês', (({ top, note, pill, line }) => [top.what, top.giant.unit, top.facts.map((f) => f.l), note, pill, line])(B({ period: '2026-12', lang: 'en' })),
  ['Times record for December so far', 'duty', ['flying', 'sectors'], 'The 2 duties you haven’t done yet join once you do them.', 'December', 'December so far · 1 duty · 1 h flying']);
eq('novembro em inglês', B({ lang: 'en' }).top.what, 'Times record for November');

// ── Parte 2b — os serviços, um a um ──
const nome = (k) => ({ flight: 'Voo', positioning: 'Posicionamento', training: 'Formação', standby_home: 'Standby Casa', office: 'Escritório' }[k] || k);
const V = (route, rep, on, min, x = {}) => ({ kind: 'flight', route, report_time: rep, block_off: rep, block_on: on, sectors: route.split('-').length - 1, flight_minutes: min, ...x });
const nov = {
  '2026-11-01': V('LIS-FNC-LIS', '06:15', '11:40', 205),
  '2026-11-15': V('LIS-OPO', '18:00', '21:05', 55, { extra: [V('LIS-GVA-LIS', '05:50', '11:30', 300)] }),   // o extra é o primeiro do dia
  '2026-11-16': { kind: 'positioning', route: 'OPO-LIS', report_time: '09:10', block_on: '10:20' },
  '2026-11-17': { kind: 'training', report_time: '09:00', block_on: '17:00' },
  '2026-11-18': { kind: 'standby_home' },
  '2026-11-19': { kind: 'standby_home', report_time: '04:00' },
  '2026-11-20': { kind: 'reserve' }, '2026-11-21': { ...V('LIS-OPO', '06:00', '07:00', 50), deleted: true },
  '2026-11-22': V('LIS–OPO-LIS-FNC-LIS-PDL-LIS', '05:00', '17:45', 520),
};
const R = B({ duties: nov, kindLabel: nome });
eq('os serviços do mês, por ordem, como no papel', R.rows.map((r) => [r.day, r.title, r.sub, r.val]), [
  ['1', 'LIS · FNC · LIS', '06:15 a 11:40', '3 h 25'],
  ['15', 'LIS · GVA · LIS', '05:50 a 11:30', '5 h'],
  ['15', 'LIS · OPO', '18:00 a 21:05', '55 min'],
  ['16', 'OPO · LIS', 'Posicionamento, 09:10 a 10:20', null],
  ['17', 'Formação', '09:00 a 17:00', null],
  ['18', 'Standby Casa', 'sem horas na escala', null],
  ['19', 'Standby Casa', '04:00', null],
  ['22', 'LIS · OPO · LIS · FNC · LIS · PDL · LIS', '05:00 a 17:45', '8 h 40']]);
eq('as horas são as do papel: a mesma apresentação e os mesmos calços', R.rows.filter((r) => / a /.test(r.sub)).map((r) => r.sub.replace(/^.*, /, '').split(' a ')),
  buildRecordModel({ duties: nov, dayLog: {}, asOf: now }).rows.filter((r) => r.report !== '—' && r.on !== '—').map((r) => [r.report, r.on]));
eq('tantas linhas quantos serviços no topo', [R.rows.length, R.top.giant.l1], [8, '8']);
eq('tocar abre o serviço certo, mesmo quando o extra é o primeiro do dia', R.rows.map((r) => [r.iso.slice(8), r.idx]).slice(0, 3), [['01', 0], ['15', 1], ['15', 0]]);
eq('cada linha tem uma chave', new Set(R.rows.map((r) => r.key)).size, 8);
eq('o que a linha diz em voz alta', [R.rows[0].say, R.rows[3].say, R.rows[5].say], ['domingo, 1 de novembro, LIS FNC LIS, 06:15 a 11:40, 3 h 25 de voo', 'segunda, 16 de novembro, OPO LIS, Posicionamento, 09:10 a 10:20', 'quarta, 18 de novembro, Standby Casa, sem horas na escala']);
eq('um voo sem rota diz "Voo"', B({ kindLabel: nome }).rows[0].title, 'Voo');
eq('o que se diz por cima', R.head, { what: 'Os serviços que vais assinar', unit: 'voo' });
eq('o mês que corre: só os feitos', B({ period: '2026-12' }).rows.map((r) => r.day), ['1']);
eq('um ano: os meses, o mais recente em cima, e cada um leva ao seu', (({ rows, head }) => [head, rows.map((r) => [r.ym, r.title, r.sub, r.val])])(B({ period: '2026' })),
  [{ what: 'Mês a mês', unit: 'voo' }, [['2026-12', 'Dezembro, até hoje', '1 serviço', '1 h'], ['2026-11', 'Novembro', '3 serviços', '8 h'], ['2026-10', 'Outubro', '1 serviço', '2 h']]]);
eq('em voz alta, um mês', B({ period: '2026' }).rows[1].say, 'Novembro, 3 serviços, 8 h de voo');
eq('sem nada feito, não há linhas nem papéis', (({ rows, papers, head }) => [rows, papers, head])(B({ duties: null })), [[], [], null]);
eq('em inglês', (({ rows, head }) => [head, rows[0].sub, rows[0].say, rows[5].sub])(B({ duties: nov, lang: 'en', kindLabel: nome })), [{ what: 'The duties you’ll sign for', unit: 'flying' }, '06:15 to 11:40', 'Sunday, 1 November, LIS FNC LIS, 06:15 to 11:40, 3 h 25 flying', 'no times in the roster']);

// ── Parte 2c — os três papéis ──
eq('de cima para baixo; o de todos os meses ao pé do polegar', B().papers, [
  { key: 'career', icon: 'rank', title: 'Processo de carreira', sub: 'registos desde março de 2025, em PDF' },
  { key: 'csv', icon: 'stats', title: 'Escala em tabela', sub: 'para o Excel' },
  { key: '245', icon: 'doc', title: 'Registo de tempos', sub: 'para assinares, em PDF' }]);
eq('em inglês', B({ lang: 'en' }).papers.map((x) => [x.title, x.sub]), [['Career record', 'records since March 2025, as a PDF'], ['Roster as a table', 'for Excel'], ['Times record', 'for you to sign, as a PDF']]);

// ── Parte 2d — um código que a app não conhece ──
{
  const U = (code, start = '06:00', end = '14:00') => ({ code, title: code, start, end });
  const D = (unknown, x = {}) => B({ unknown, ...x }).doubt;
  eq('sem códigos, a página não diz nada', [D(null), D({}), D(undefined, { duties: {} })], [null, null, null]);
  eq('um código, num dia', D({ '2026-11-25': [U('SBYX')] }), 'A 25 de novembro a escala tem um código que a app não conhece (SBYX). Se for um serviço, falta aqui e no registo. Avisa a CrewPact na Escala.');
  eq('o mesmo código em vários dias', D({ '2026-11-05': [U('SBYX')], '2026-11-25': [U('SBYX')] }), 'A 5 e 25 de novembro a escala tem um código que a app não conhece (SBYX). Se for um serviço, falta aqui e no registo. Avisa a CrewPact na Escala.');
  eq('os dias por ordem, sejam de que código forem', D({ '2026-11-05': [U('SBYX')], '2026-11-09': [U('ADTY')], '2026-11-25': [U('SBYX')] }).slice(0, 26), 'A 5, 9 e 25 de novembro a ');
  eq('vários códigos no mesmo dia', D({ '2026-11-25': [U('SBYX', '06:00', '09:00'), U('ADTY', '10:00', '14:00')] }), 'A 25 de novembro a escala tem códigos que a app não conhece (SBYX, ADTY). Se forem serviços, faltam aqui e no registo. Avisa a CrewPact na Escala.');
  // Num mês dizem-se todos os dias (é por eles que se procura na Escala); num ano, até quatro — cada mês diz os seus.
  const six = Object.fromEntries(['A1', 'B2', 'C3', 'D4', 'E5', 'F6'].map((c, i) => [`2026-11-0${i + 3}`, [U(c)]]));
  eq('muitos códigos: os primeiros quatro e quantos mais; os dias todos', D(six).slice(0, 101), 'A 3, 4, 5, 6, 7 e 8 de novembro a escala tem códigos que a app não conhece (A1, B2, C3, D4 e mais 2).');
  eq('num ano, em meses diferentes', [D({ '2026-10-06': [U('SBYX')], '2026-11-05': [U('SBYX')], '2026-11-25': [U('SBYX')] }, { period: '2026' }).slice(0, 57), D({ ...six, '2026-10-06': [U('A1')] }, { period: '2026' }).slice(0, 28), D(six, { period: '2026' }).slice(0, 31)],
    ['A 6 de outubro, 5 de novembro e 25 de novembro a escala t', 'Em 7 dias a escala tem códig', 'A 3, 4, 5, 6, 7 e 8 de novembro']);
  eq('já avisaste: a frase deixa de o pedir', [D({ '2026-11-25': [U('SBYX')] }, { told: ['SBYX'] }).slice(-23), D({ '2026-11-05': [U('SBYX')], '2026-11-25': [U('ADTY')] }, { told: ['SBYX'] }).slice(-29), D({ '2026-11-25': [U('SBYX')] }, { told: ['SBYX'], lang: 'en' }).slice(-21)],
    ['Já avisaste a CrewPact.', 'Avisa a CrewPact na Escala.'.padStart(29, '. ').slice(-29), 'You’ve told CrewPact.']);
  eq('em inglês', [D({ '2026-11-25': [U('SBYX')] }, { lang: 'en' }), D({ '2026-11-05': [U('SBYX')], '2026-11-25': [U('ADTY')] }, { lang: 'en' })], [
    'On 25 November the roster has a code the app doesn’t know (SBYX). If it’s a duty, it’s missing here and in the record. Tell CrewPact in the Roster.',
    'On 5 and 25 November the roster has codes the app doesn’t know (SBYX, ADTY). If they’re duties, they’re missing here and in the record. Tell CrewPact in the Roster.']);
  eq('só os do mês que se vê; o ano leva-os todos', [D({ '2026-10-06': [U('SBYX')] }), D({ '2026-10-06': [U('SBYX')] }, { period: '2026' }).slice(0, 14)], [null, 'A 6 de outubro']);
  eq('o que ainda não acabou não conta', [D({ '2026-12-23': [U('SBYX')] }, { period: '2026-12' }), D({ '2026-12-23': [U('SBYX', '06:00', '11:30')] }, { period: '2026-12' }).slice(0, 16)], [null, 'A 23 de dezembro']);
  eq('todo dentro de um serviço, não falta nenhum', D({ '2026-11-02': [U('MEAL', '08:00', '08:30')] }), null);
  eq('num mês sem serviços feitos não há papel, nem frase', B({ duties: { '2026-12-28': F(300) }, unknown: { '2026-11-25': [U('SBYX')] } }).doubt, null);
  // O que a página diz é o que o papel leva: os mesmos códigos e os mesmos dias.
  const both = (unknown, { all = duties, pf = 30 } = {}) => [
    buildRecordModel({ duties: Object.fromEntries(Object.entries(all).filter(([k]) => k.startsWith('2026-11'))), allDuties: all, dayLog: {}, asOf: now, postFlightMin: pf, unknown, ...periodRange('2026-11') }).codes.flatMap((c) => c.days.map((d) => `${c.code} ${+d.slice(8)}`)).join(', '),
    ((s) => s && s.split(' a escala')[0])(D(unknown, { duties: all, postFlightMin: pf }))];
  eq('a página e o papel falam dos mesmos', both({ '2026-11-02': [U('MEAL', '08:00', '08:30')], '2026-11-05': [U('SBYX')], '2026-11-25': [U('ADTY')], '2026-12-02': [U('XQT')] }), ['SBYX 5, ADTY 25', 'A 5 e 25 de novembro']);
  eq('… no dia 1, antes do primeiro serviço do mês', both({ '2026-11-01': [U('SBYX')] }), ['SBYX 1', 'A 1 de novembro']);
  eq('… dentro do serviço da noite do mês anterior, em nenhum', both({ '2026-11-01': [U('SBYX', '02:00', '02:30')] }, { all: { ...duties, '2026-10-31': F(300, { report_time: '20:00', block_off: '21:00', block_on: '03:00' }) } }), ['', null]);
  eq('… dentro do pós-voo, em nenhum; sem pós-voo, nos dois', [30, 0].map((pf) => both({ '2026-11-02': [U('SBYX', '11:00', '11:30')] }, { pf })), [['', null], ['SBYX 2', 'A 2 de novembro']]);
  eq('… num evento de vários dias que vem do mês anterior, os dias deste mês', both({ '2026-10-29': [{ ...U('TRN4', '08:00', '17:00'), endISO: '2026-11-02' }] }), ['TRN4 1, TRN4 2', 'A 1 e 2 de novembro']);
}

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
// O documento leva os serviços que a app tem: quem entrou em 2019 e começou a usar a app em 2025 não tem lá registos "desde 2019" (até
// 2026-12-24 a linha dizia o início de serviço, ao lado das horas registadas). O início de serviço vem dentro do documento, no Percurso.
eq('desde o 1.º serviço que a app tem', B().career, 'desde março de 2025 · 14 h registadas');
eq('… e não desde o início de serviço', B({ serviceStart: '2019-04-01' }).career, 'desde março de 2025 · 14 h registadas');
eq('o futuro não é carreira, nem os dias por vir sozinhos', B({ duties: { '2026-12-28': F(300) } }).career, null);
eq('em inglês', B({ lang: 'en' }).career, 'since March 2025 · 14 h logged');

console.log(`\nrelatórios — ${ok} passou, ${fail} falhou (${ok + fail} asserções)`);
if (fail) process.exit(1);
console.log('✓ O topo, o Registo e a tabela contam os mesmos serviços: só os que já se fizeram.');
