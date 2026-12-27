/*
 * Testes do registo individual ORO.FTL.245 (data/ftlRecord.js). A regra-chave: UMA linha
 * por PERÍODO DE SERVIÇO (não por dia) — um dia com 2 serviços rende 2 linhas e os totais
 * somam ambos. Sem framework; ESM→CJS via @babel/core (igual aos golden).
 * Executar: node scripts/record.test.js
 */
const path = require('path');
const fs = require('fs');
const Module = require('module');
const babel = require(path.resolve('node_modules/@babel/core'));

let cjsPlugin;
try { cjsPlugin = require.resolve('@babel/plugin-transform-modules-commonjs'); }
catch { cjsPlugin = null; }
const transform = (src, filename) => babel.transformSync(src, {
  filename, babelrc: false, configFile: false,
  presets: cjsPlugin ? [] : [[require.resolve('@babel/preset-env'), { targets: { node: 'current' } }]],
  plugins: cjsPlugin ? [cjsPlugin] : [],
}).code;
const origJs = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (filename.includes('node_modules')) return origJs(m, filename);
  m._compile(transform(fs.readFileSync(filename, 'utf8'), filename), filename);
};

const { buildRecordModel, recordHtml } = require(path.resolve('data/ftlRecord.js'));

let pass = 0, fail = 0; const fails = [];
const eq = (name, got, want) => {
  if (JSON.stringify(got) === JSON.stringify(want)) { pass++; }
  else { fail++; fails.push(`  ✗ ${name}\n      esperado: ${JSON.stringify(want)}\n      obtido:   ${JSON.stringify(got)}`); }
};

// Dia com 1 serviço.
const d1 = { duty_date: '2026-06-15', report_time: '06:00', block_off: '06:30', block_on: '10:00', sectors: 1, flight_minutes: 180 };
// Dia com 2 serviços (primária + 1 extra) — a EASA conta os dois.
const d2 = {
  duty_date: '2026-06-16', report_time: '05:45', block_off: '06:15', block_on: '07:45', sectors: 1, flight_minutes: 90,
  extra: [{ report_time: '18:45', block_off: '19:15', block_on: '20:45', sectors: 1, flight_minutes: 90 }],
};
const model = buildRecordModel({ duties: { '2026-06-15': d1, '2026-06-16': d2 }, dayLog: {} });

eq('245: 1 dia simples + 1 dia de 2 serviços → 3 linhas', model.rows.length, 3);
eq('245: o dia simples mantém a data limpa', model.rows[0].date, '2026-06-15');
eq('245: 1.º serviço do dia duplo marcado (1/2)', model.rows[1].date, '2026-06-16 (1/2)');
eq('245: 2.º serviço do dia duplo marcado (2/2)', model.rows[2].date, '2026-06-16 (2/2)');
eq('245: serviços dentro do dia ordenados pelo report', [model.rows[1].report, model.rows[2].report], ['05:45', '18:45']);
eq('245: totais contam PERÍODOS de serviço (3)', model.totals.duties, 3);
eq('245: voo total soma os 3 serviços (180+90+90)', model.totals.flightMin, 360);
eq('245: setores totais somam os 3', model.totals.sectors, 3);

// Serviço extra sem horas → ignorado (não cria linha inválida).
const d3 = { duty_date: '2026-06-17', report_time: '08:00', block_on: '12:00', sectors: 1, flight_minutes: 120, extra: [{ kind: 'flight' }] };
const m3 = buildRecordModel({ duties: { '2026-06-17': d3 }, dayLog: {} });
eq('245: extra sem horas é ignorado → 1 linha, data limpa', [m3.rows.length, m3.rows[0].date], [1, '2026-06-17']);

// ── Auditoria 2026-11-06 (A-168): o PDF que o tripulante ASSINA (ORO.FTL.245(a)(1)) — "o início, a duração e o fim
// de cada período de serviço e de cada PSV" e "os períodos de repouso". O serviço inclui o pós-voo (ORO.FTL.105(11));
// o repouso é o que HOUVE até ao report seguinte, não o mínimo exigido; um serviço sem setores não tem PSV. ──
{
  const ds = {
    '2026-06-20': { report_time: '06:00', block_off: '06:30', block_on: '15:00', signOff: '15:45', sectors: 2, flight_minutes: 420 },
    '2026-06-21': { report_time: '06:30', block_off: '07:00', block_on: '12:00', sectors: 2, flight_minutes: 240 },
    '2026-06-22': { report_time: '17:00', block_on: '05:00', sectors: 0, kind: 'standby_home' },
  };
  const m = buildRecordModel({ duties: ds, dayLog: {}, postFlightMin: 30 });
  eq('A-168: PSV = apresentação → calços (9 h)', m.rows[0].fdp, '9 h');
  eq('A-168: Serviço = até ao sign-off (9 h 45)', m.rows[0].duty, '9 h 45');
  eq('A-168: Repouso = o que houve até ao report seguinte (14 h 45)', m.rows[0].rest, '14 h 45');
  eq('A-168: sem sign-off, serviço com o pós-voo do perfil (6 h)', m.rows[1].duty, '6 h');
  eq('A-168: standby em casa não tem PSV', m.rows[2].fdp, '—');
  eq('A-168: standby em casa nunca a vermelho', m.rows[2].over, false);
  eq('A-168: standby em casa — duração 12 h', m.rows[2].duty, '12 h');
  eq('A-168: o último serviço sem seguinte → repouso por saber', m.rows[2].rest, '—');
  // Voo sem hora de report: a linha existe (o voo conta), sem PSV nem serviço inventados.
  const mn = buildRecordModel({ duties: { '2026-06-23': { report_time: null, block_off: '07:00', block_on: '09:00', sectors: 1, flight_minutes: 120 } }, dayLog: {} });
  eq('Sem report: a linha existe e conta o voo', [mn.rows.length, mn.totals.flightMin, mn.rows[0].fdp], [1, 120, '—']);
}

// ── O ARQUIVO COMO PROVA (sessão Fable 5.2, ponto 7, 2026-11-17) ──
// A companhia corrige as horas no calendário depois do voo, e a app guarda a mudança no arquivo (antes → depois + quando a viu).
// O Registo 245 mostra as horas REAIS (as que ficaram na escala); a correção vai com a linha, como prova: prevista → real ·
// vista a … Só conta como correção o que a app viu DEPOIS de o serviço começar (a hora de apresentação prevista): antes disso é
// uma mudança de escala, não as horas reais.
{
  const { hourCorrections } = require(path.resolve('data/ftlRecord.js'));
  const svc = { duty_date: '2026-07-14', report_time: '09:30', block_off: '10:00', block_on: '19:35', sectors: 2, flight_minutes: 300 };
  const E = (o) => ({ id: 'x', dutyDate: '2026-07-14', source: 'calendar', before: { report: '09:30', end: '17:30', sectors: 2, kind: 'flight' }, after: { report: '09:30', end: '19:35', sectors: 2, kind: 'flight' }, ...o });
  const run = (log) => buildRecordModel({ duties: { '2026-07-14': svc }, dayLog: {}, rosterLog: log });
  const c1 = run([E({ detectedAt: '2026-07-14T21:40' })]).rows[0].corrected;
  eq('correção vista depois do voo: prevista → real, com a hora em que a app a viu', c1, { plannedReport: '09:30', plannedEnd: '17:30', realReport: '09:30', realEnd: '19:35', seenAt: '2026-07-14T21:40' });
  eq('mudança vista ANTES de o serviço começar: é escala, não correção', run([E({ detectedAt: '2026-07-14T08:00' })]).rows[0].corrected, undefined);
  eq('sem arquivo: a linha não muda', run([]).rows[0].corrected, undefined);
  // Duas correções depois do voo: a prevista é a da 1.ª, a real a da última, e a hora a da última.
  const two = run([E({ detectedAt: '2026-07-14T20:00', after: { report: '09:30', end: '19:00', sectors: 2, kind: 'flight' } }),
    E({ detectedAt: '2026-07-15T07:10', before: { report: '09:30', end: '19:00', sectors: 2, kind: 'flight' } })]).rows[0].corrected;
  eq('duas correções: a prevista da 1.ª, a real da última', two, { plannedReport: '09:30', plannedEnd: '17:30', realReport: '09:30', realEnd: '19:35', seenAt: '2026-07-15T07:10' });
  // Uma mudança de escala antes e a correção depois: a "prevista" é a que estava na escala quando o serviço começou.
  const mix = run([E({ detectedAt: '2026-07-13T10:00', before: { report: '08:00', end: '16:00', sectors: 2, kind: 'flight' }, after: { report: '09:30', end: '17:30', sectors: 2, kind: 'flight' } }),
    E({ detectedAt: '2026-07-14T21:40' })]).rows[0].corrected;
  eq('mudança de escala antes + correção depois: a prevista é a do início do serviço', [mix.plannedReport, mix.plannedEnd, mix.realEnd], ['09:30', '17:30', '19:35']);
  // Só os setores mudaram (as horas iguais): não é uma correção de horas.
  eq('horas iguais: sem correção', run([E({ detectedAt: '2026-07-14T21:40', after: { report: '09:30', end: '17:30', sectors: 4, kind: 'flight' } })]).rows[0].corrected, undefined);
  // A lista pura (para os outros relatórios): por dia.
  eq('hourCorrections: por dia', Object.keys(hourCorrections([E({ detectedAt: '2026-07-14T21:40' }), E({ dutyDate: '2026-07-20', detectedAt: '2026-07-19T10:00' })])), ['2026-07-14']);
  // O modelo diz quantas linhas levam correção (o PDF decide como as mostra).
  eq('modelo: a conta das linhas corrigidas', run([E({ detectedAt: '2026-07-14T21:40' })]).header.corrected, 1);
}

// ── 2.ª REVISÃO INDEPENDENTE (2026-11-18) ──
{
  // Achado 9: a apresentação adiada das 11:00 para as 15:00, vista às 12:00 — o serviço ainda não tinha começado (a apresentação
  // nova é às 15:00): é uma mudança de escala, não uma correção das horas.
  const svc = { duty_date: '2026-07-14', report_time: '15:00', block_off: '15:30', block_on: '21:30', sectors: 2, flight_minutes: 300 };
  const log = [{ id: 'x', dutyDate: '2026-07-14', detectedAt: '2026-07-14T12:00', source: 'calendar', before: { report: '11:00', end: '17:30', sectors: 2, kind: 'flight' }, after: { report: '15:00', end: '21:30', sectors: 2, kind: 'flight' } }];
  eq('revisão 2/9: adiada antes de começar (a nova apresentação ainda não passou) → não é correção', buildRecordModel({ duties: { '2026-07-14': svc }, dayLog: {}, rosterLog: log }).rows[0].corrected, undefined);
  // Achado 7: um serviço sem horas tem a sua linha (com "—"), e o repouso de antes dele não se afirma por cima dele.
  const A = { duty_date: '2026-07-01', report_time: '06:00', block_off: '06:30', block_on: '10:00', sectors: 1, flight_minutes: 180 };
  const B = { duty_date: '2026-07-02', kind: 'flight', report_time: null, block_off: null, block_on: null, route: 'LIS-FNC-LIS', sectors: 2, flight_minutes: 0 };
  const C4 = { duty_date: '2026-07-04', report_time: '06:00', block_off: '06:30', block_on: '10:00', sectors: 1, flight_minutes: 180 };
  const m = buildRecordModel({ duties: { '2026-07-01': A, '2026-07-02': B, '2026-07-04': C4 }, dayLog: {} });
  eq('revisão 2/7: o serviço sem horas tem linha; o repouso antes dele fica em aberto', [m.rows.length, m.rows[0].rest, m.rows[1].report, m.rows[1].duty, m.rows[1].rest], [3, '—', '—', '—', '—']);
  eq('revisão 2/7: sem ele, o repouso é o que houve', buildRecordModel({ duties: { '2026-07-01': A, '2026-07-04': C4 }, dayLog: {} }).rows[0].rest, '68 h');
  // Um código que a app não conhece pode ser um serviço (2026-12-24): o repouso à volta dele também não se afirma. O PDF dizia "68 h" por
  // cima dele, e as outras contas da app (data/today.js) já o davam como incerto.
  const X = (iso, start, end) => ({ [iso]: [{ code: 'XYZ', title: 'XYZ', start, end }] }), days = { '2026-07-01': A, '2026-07-04': C4 };
  const rest = (unknown) => buildRecordModel({ duties: days, dayLog: {}, unknown }).rows[0].rest;
  eq('um código por conhecer no meio: o repouso fica em aberto', rest(X('2026-07-02', '09:00', '17:00')), '—');
  eq('fora desse repouso não muda nada', [rest(X('2026-07-04', '12:00', '14:00')), rest(X('2026-06-30', '09:00', '17:00')), rest({}), rest(null)], ['68 h', '68 h', '68 h', '68 h']);
  // … também um código SEM as duas horas (2026-12-24), pelo tempo que pode ter ocupado: o dia inteiro; ou, só com a hora de início,
  // dessa hora até ao serviço seguinte ou 24 h depois. No dia do voo seguinte pode ser um serviço de madrugada, antes dele.
  const Zr = (iso, start = null, end = null) => ({ [iso]: [{ code: 'XYZ', title: 'XYZ', start, end }] });
  eq('um código sem horas no meio: o repouso fica em aberto', [rest(Zr('2026-07-02')), rest(Zr('2026-07-03', '08:00', '08:00')), rest(Zr('2026-07-04'))], ['—', '—', '—']);
  eq('… antes desse repouso não muda nada', [rest(Zr('2026-06-30')), rest(Zr('2026-06-30', '20:00', '20:00'))], ['68 h', '68 h']);
  eq('o serviço que se assina continua a ser só o que se conhece', buildRecordModel({ duties: days, dayLog: {}, unknown: X('2026-07-02', '09:00', '17:00') }).rows.length, 2);
  // … e o papel di-lo (2026-12-24, com o sim do Nuno): pode faltar um serviço no que se assina. Diz-se o código e o dia; só os do período,
  // só os que já acabaram (como os serviços), e nunca os que estão inteiros dentro de um serviço conhecido.
  const july = { duties: days, dayLog: {}, start: '2026-07-01', end: '2026-08-01' };
  const codes = (unknown, x = {}) => buildRecordModel({ ...july, unknown, ...x }).codes;
  const two = { ...X('2026-07-02', '09:00', '17:00'), '2026-07-09': [{ code: 'ADTY', start: '09:00', end: '17:00' }, { code: 'XYZ', start: '18:00', end: '19:00' }, { code: 'XYZ', start: '20:00', end: '21:00' }] };
  eq('o código por conhecer, com o dia', codes(X('2026-07-02', '09:00', '17:00')), [{ code: 'XYZ', days: ['2026-07-02'] }]);
  eq('um por código, com os dias todos (cada dia uma vez)', codes(two), [{ code: 'XYZ', days: ['2026-07-02', '2026-07-09'] }, { code: 'ADTY', days: ['2026-07-09'] }]);
  eq('os de outro mês não são deste papel', codes({ ...X('2026-06-30', '09:00', '17:00'), ...X('2026-08-01', '09:00', '17:00') }), []);
  eq('no fim do mês, depois do último serviço, também conta', codes(X('2026-07-31', '09:00', '17:00')).length, 1);
  eq('o que ainda não acabou não é deste papel; entra quando acaba', ['16:59', '17:00'].map((t) => codes(X('2026-07-20', '09:00', '17:00'), { asOf: new Date(`2026-07-20T${t}:00`) }).length), [0, 1]);
  eq('sem horas, entra quando o dia passa', ['2026-07-20T23:00:00', '2026-07-21T00:10:00'].map((t) => codes({ '2026-07-20': [{ code: 'XYZ', start: null, end: null }] }, { asOf: new Date(t) }).length), [0, 1]);
  eq('inteiro dentro de um serviço, não falta nada', codes(X('2026-07-01', '07:00', '09:00')), []);
  eq('sem códigos, nada', [codes({}), codes(null), buildRecordModel({}).codes], [[], [], []]);
  eq('sem o período, vale o dos serviços', ['2026-06-30', '2026-07-02', '2026-07-05'].map((d) => buildRecordModel({ duties: days, dayLog: {}, unknown: X(d, '09:00', '17:00') }).codes.length), [0, 1, 0]);
  const paper = (unknown, lang = 'pt') => recordHtml(buildRecordModel({ ...july, unknown }), lang), says = (h) => (h.match(/<p class="sm codes">(.*?)<\/p>/) || [])[1];
  // O papel vai para outras pessoas e um compromisso pessoal em maiúsculas passa por código ("AA", "IVF"): diz os dias, nunca o código, que
  // só se vê na página. O dia e o mês não se separam no fim da linha (espaço que não parte).
  const nb = (x) => x && x.replace(/\u00a0/g, '~');
  eq('no papel: um código', nb(says(paper(X('2026-07-02', '09:00', '17:00')))), 'A 2~jul, a escala tem um código que a aplicação não conhece. Se for um período de serviço, não está neste registo.');
  eq('no papel: vários dias, por ordem', nb(says(paper({ ...X('2026-07-05', '09:00', '17:00'), '2026-07-09': [{ code: 'ADTY', start: '09:00', end: '17:00' }], ...X('2026-07-25', '09:00', '17:00') }))),
    'A 5~jul, 9~jul e 25~jul, a escala tem códigos que a aplicação não conhece. Se forem períodos de serviço, não estão neste registo.');
  eq('no papel: dois códigos no mesmo dia', nb(says(paper({ '2026-07-09': two['2026-07-09'] }))), 'A 9~jul, a escala tem códigos que a aplicação não conhece. Se forem períodos de serviço, não estão neste registo.');
  eq('no papel, em inglês', [says(paper(X('2026-07-02', '09:00', '17:00'), 'en')), says(paper(two, 'en'))].map(nb), ['On 2~Jul, the roster has a code the app does not know. If it is a duty period, it is not in this record.',
    'On 2~Jul and 9~Jul, the roster has codes the app does not know. If they are duty periods, they are not in this record.']);
  eq('o código nunca vai no papel', [paper(two).includes('XYZ'), paper(two).includes('ADTY')], [false, false]);
  eq('no papel, antes da declaração que se assina', ((h) => h.indexOf('class="sm codes"') > h.indexOf('</table>') && h.indexOf('class="sm codes"') < h.indexOf('class="sm decl"'))(paper(two)), true);
  eq('no papel, sem códigos não se diz nada', [says(paper({})), paper({}).includes('não conhece')], [undefined, false]);
}

// ── SÓ O QUE JÁ ACONTECEU (2026-12-23) ──
// O tripulante assina "os registos acima refletem os meus períodos de serviço": um serviço que ainda não acabou não é um registo. O
// documento levava os voos por fazer do mês a decorrer, nas linhas, nos totais e nos acumulados, e contava como repouso o tempo até um
// serviço futuro. Com `asOf`, um serviço entra quando acaba (o fim do SERVIÇO, com o pós-voo); sem hora de fim, quando o dia passa.
{
  const { doneServices, doneDuties, doneCodes, dutiesCsv } = require(path.resolve('data/ftlRecord.js'));
  const { dayFtlFromDuties } = require(path.resolve('ftl/index.js'));
  const F = (r, off, on, min, x = {}) => ({ kind: 'flight', report_time: r, block_off: off, block_on: on, sectors: 2, flight_minutes: min, ...x });
  const all = {
    '2026-12-20': F('06:00', '07:00', '10:00', 120),
    '2026-12-21': F('20:00', '21:00', '02:00', 240),                                   // acaba às 02:30 de dia 22
    '2026-12-23': F('05:00', '06:00', '09:00', 100, { extra: [F('18:00', '19:00', '22:00', 90)] }),
    '2026-12-28': F('06:00', '07:00', '13:00', 300),
  };
  const dayLog = Object.fromEntries(Object.entries(all).map(([d, v]) => [d, dayFtlFromDuties([v, ...(v.extra || [])], { postFlightMin: 30, date: d })]));
  const at = (t, duties = all, x = {}) => buildRecordModel({ duties, dayLog, postFlightMin: 30, asOf: new Date(t), ...x });
  const row = (m) => m.rows.map((r) => r.date);
  eq('sem asOf, como antes: todas as linhas', row(buildRecordModel({ duties: all, dayLog, postFlightMin: 30 })).length, 5);
  const noon = at('2026-12-23T12:00:00');
  eq('ao meio-dia de 23: só os três que acabaram', row(noon), ['2026-12-20', '2026-12-21', '2026-12-23']);
  eq('os totais também', noon.totals, { flightMin: 460, sectors: 6, duties: 3 });
  eq('o repouso até um serviço que ainda não começou não se afirma', noon.rows.map((r) => r.rest), ['33 h 30', '26 h 30', '—']);
  eq('às 19:00 o repouso já foi (o serviço da tarde começou), mas esse serviço ainda não entra', [row(at('2026-12-23T19:00:00')).length, at('2026-12-23T19:00:00').rows[2].rest], [3, '8 h 30']);
  eq('às 22:15 ainda está no pós-voo', row(at('2026-12-23T22:15:00')).length, 3);
  eq('às 22:30 entra', row(at('2026-12-23T22:30:00')), ['2026-12-20', '2026-12-21', '2026-12-23 (1/2)', '2026-12-23 (2/2)']);
  eq('o que passa a meia-noite só entra quando acaba', [row(at('2026-12-22T01:00:00')).length, row(at('2026-12-22T02:30:00')).length], [1, 2]);
  // Os acumulados: "Realizado" é o que se fez. Nem o serviço da tarde nem o de dia 28 (o ano civil somava-os).
  const of = (m, k, id) => m.cumulative[k].find((w) => w.id === id).doneMin;
  eq('7 dias de serviço: 4 h 30 + 6 h 30 + 4 h 30', of(noon, 'duty', '7d'), 930);
  eq('o ano civil de voo: só o voado', of(noon, 'flight', 'year'), 460);
  // (2026-12-24, revisão independente: um dia local tem 24 h. O teste punha 60 h de código num só dia, que o teto deixa de aceitar —
  // passa a um código de 15 h por cima de uma semana já carregada: 36 h + 15 h 30 certas, até 66 h 30 com o código.)
  const heavy = { '2026-12-17': { src: 'duty', servicoMin: 720 }, '2026-12-18': { src: 'duty', servicoMin: 720 }, '2026-12-19': { src: 'duty', servicoMin: 720 } };
  const withCode = at('2026-12-23T12:00:00', all, { dayLog: { ...heavy, ...dayLog, '2026-12-23': { ...dayLog['2026-12-23'], servicoMaxMin: 540 + 900, unkMin: 900, unkCodes: ['XYZ'] } } }).cumulative.duty.find((w) => w.id === '7d');
  eq('num código novo de hoje, a dúvida fica', [withCode.uncertain, withCode.doneMin, withCode.doneMaxMin], [true, 3090, 3990]);
  const tooMuch = at('2026-12-23T12:00:00', all, { dayLog: { ...dayLog, '2026-12-23': { ...dayLog['2026-12-23'], servicoMaxMin: 540 + 3600, unkMin: 3600, unkCodes: ['XYZ'] } } }).cumulative.duty.find((w) => w.id === '7d');
  eq('… e um dia não leva mais do que 24 h de dúvida (60 h de código num dia não passam o limite sozinhas)', [!!tooMuch.uncertain, tooMuch.doneMin], [false, 930]);
  // (2026-12-27, a soma dos períodos — ftl-golden "soma: …".) A espera entre um voo e o serviço em terra de depois da meia-noite, e a hora que os dois
  // têm em comum, estão na entrada da VÉSPERA: enquanto o segundo não acaba, nem se somam nem se tiram.
  { const { reconcileDayLog } = require(path.resolve('ftl/index.js'));
    const g = (kind, a, b) => ({ kind, report_time: a, block_on: b, signOff: b, sectors: 0, flight_minutes: 0 });
    const wait = { '2026-12-22': F('13:30', '14:30', '22:55', 200), '2026-12-23': g('positioning', '00:10', '03:15') }, over = { '2026-12-21': all['2026-12-21'], '2026-12-22': g('office', '02:00', '05:00') };
    const m7 = (d, t) => of(buildRecordModel({ duties: d, dayLog: reconcileDayLog(d, {}, { postFlightMin: 30 }), postFlightMin: 30, asOf: new Date(t) }), 'duty', '7d');
    eq('a espera até ao posicionamento da 00:10: só quando ele acaba (9 h 55 e depois 13 h 45)', ['2026-12-22T23:50:00', '2026-12-23T02:00:00', '2026-12-23T03:15:00'].map((t) => m7(wait, t)), [595, 595, 825]);
    eq('… e a hora em comum com um escritório que ainda decorre não se tira (6 h 30 e depois 9 h)', ['2026-12-22T03:00:00', '2026-12-22T05:00:00'].map((t) => m7(over, t)), [390, 540]);
    // (Revisão independente, 2026-12-27.) Refazer a véspera não pode perder o que a app NÃO sabe dela: um código que pode ser um voo de 8 h. Perdia-se
    // quando havia um serviço por acabar no dia seguinte, e o papel dizia "98 h de 100 h" sem a dúvida.
    const many = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`2026-07-${String(2 + i * 2).padStart(2, '0')}`, F('07:00', '08:00', '16:30', 480)]));
    const july = { ...many, '2026-07-27': F('06:00', '07:00', '09:30', 120), '2026-07-28': F('18:00', '19:00', '22:30', 180) };
    const xyz = { '2026-07-27': [{ code: 'XYZ', title: 'XYZ', start: '13:00', end: '21:00' }] };
    const v28 = (d, u, t) => { const w = buildRecordModel({ duties: d, dayLog: reconcileDayLog(d, {}, { postFlightMin: 30, unknown: u }), postFlightMin: 30, asOf: new Date(t), unknown: u }).cumulative.flight.find((x) => x.id === '28d'); return [w.doneMin, !!w.uncertain, w.doneMaxMin, w.unkCodes]; };
    eq('a dúvida de ontem fica no papel, com um voo de hoje por fazer (98 h, até 106 h)', v28(july, xyz, '2026-07-28T12:00:00'), [5880, true, 6360, ['XYZ']]);
    eq('… e com o dia a meio também: escritório feito e o voo da noite por fazer', v28({ ...july, '2026-07-28': { ...g('office', '08:00', '10:00'), extra: [F('18:00', '19:00', '22:30', 180)] } }, xyz, '2026-07-28T12:00:00'), [5880, true, 6360, ['XYZ']]);
    const half = { ...many, '2026-07-27': { ...F('06:00', '07:00', '09:30', 120), extra: [F('22:00', '23:00', '02:00', 60)] } };
    eq('… e no próprio dia que vai a meio (o código já passou)', v28(half, xyz, '2026-07-27T21:30:00'), [5880, true, 6360, ['XYZ']]);
    // (2.ª revisão independente, 2026-12-27.) O código cai na espera entre um serviço feito e um voo que ainda decorre. Na escala inteira não acresce nada (a
    // espera já conta); no papel esse voo ainda não entra, e o código volta a ser uma dúvida: as horas dele e a espera desde o que já se fez.
    // (`s7`: com quatro dias de escritório antes, que levam o feito a 59 h 40 das 60 h; devolve o que os últimos dois dias somam, no certo e no possível.)
    const s7 = (sure, d0, u, t) => { const len = (3580 - sure) / 4, e = `${String(5 + Math.floor(len / 60)).padStart(2, '0')}:${String(len % 60).padStart(2, '0')}`;
      const d = { ...Object.fromEntries(['2026-06-29', '2026-06-30', '2026-07-01', '2026-07-02'].map((k) => [k, g('office', '05:00', e)])), ...d0 };
      const w = buildRecordModel({ duties: d, dayLog: reconcileDayLog(d, {}, { postFlightMin: 30, unknown: u }), postFlightMin: 30, asOf: new Date(t), unknown: u }).cumulative.duty.find((x) => x.id === '7d'); return [w.doneMin - 4 * len, !!w.uncertain, (w.doneMaxMin || w.doneMin) - 4 * len]; };
    const Q = (a, b) => ({ XYZ: { code: 'XYZ', title: 'XYZ', start: a, end: b } }).XYZ, jul = '2026-07-05';
    const od = { [jul]: { ...g('office', '08:00', '11:00'), extra: [F('14:00', '15:00', '21:30', 300)] } };
    eq('papel às 15:00: escritório 08:00–11:00, código 11:30–13:30 e voo às 14:00 a decorrer: 3 h, até 5 h 30 (dizia 3 h certas)', s7(180, od, { [jul]: [Q('11:30', '13:30')] }, `${jul}T15:00:00`), [180, true, 330]);
    eq('… com o voo acabado, a espera é dele: 14 h certas', s7(840, od, { [jul]: [Q('11:30', '13:30')] }, `${jul}T22:00:00`), [840, false, 840]);
    eq('… entre dois voos: 4 h, até 8 h', s7(240, { [jul]: { ...F('05:00', '06:00', '08:30', 120), extra: [F('16:00', '17:00', '20:30', 180)] } }, { [jul]: [Q('10:00', '13:00')] }, `${jul}T14:00:00`), [240, true, 480]);
    eq('… através da meia-noite: escritório até às 23:00, código 23:10–00:30 e voo da 01:00 a decorrer: 3 h, até 4 h 30', s7(180, { '2026-07-04': g('office', '20:00', '23:00'), [jul]: F('01:00', '02:00', '05:30', 180) }, { '2026-07-04': [{ ...Q('23:10', '00:30'), endISO: jul }] }, `${jul}T03:00:00`), [180, true, 270]);
    eq('… e um código dentro do voo que decorre não é um serviço que falta: 3 h', s7(180, od, { [jul]: [Q('16:00', '18:00')] }, `${jul}T19:00:00`), [180, false, 180]);
    // Um voo que ainda decorre não conta, mas a assistência de que ele foi chamado acabou na apresentação dele (CS FTL.1.225(b)(3)).
    const call = { '2026-12-22': { kind: 'standby_home', report_time: '20:00', block_on: '04:00', signOff: '04:00', sectors: 0, flight_minutes: 0 }, '2026-12-23': F('01:00', '02:00', '08:30', 300) };
    eq('voo chamado da assistência da véspera, ainda a meio: 1 h 15 (25 % de 5 h), e não 2 h', ['2026-12-23T05:00:00', '2026-12-23T09:00:00'].map((t) => m7(call, t)), [75, 555]); }
  // O último dia com dois serviços: a data da linha é "2026-12-23 (2/2)" e os acumulados saíam todos a zero.
  const two = buildRecordModel({ duties: { '2026-12-23': all['2026-12-23'] }, dayLog: { '2026-12-23': dayLog['2026-12-23'] }, postFlightMin: 30 });
  eq('o último dia com dois serviços: os acumulados contam', [of(two, 'duty', '7d') > 0, of(two, 'flight', '28d')], [true, 190]);
  // Sem hora de fim, ou sem horas: quando o dia passa.
  const noEnd = { '2026-12-22': F('06:00', '07:00', null, 0), '2026-12-23': { kind: 'flight', route: 'LIS-FNC-LIS', sectors: 2 } };
  eq('sem hora de fim: o de ontem entra, o de hoje não', row(at('2026-12-23T23:00:00', noEnd)), ['2026-12-22']);
  // A lista partilhada com o ecrã e com a tabela.
  const ds = doneServices({ duties: all, start: '2026-12-01', end: '2027-01-01', asOf: new Date('2026-12-23T12:00:00'), postFlightMin: 30 });
  eq('a lista: feitos e por fazer', [ds.list.map((x) => [x.date, x.idx, x.n]), ds.ahead], [[['2026-12-20', 0, 1], ['2026-12-21', 0, 1], ['2026-12-23', 0, 1]], 2]);
  eq('o período corta', doneServices({ duties: all, start: '2026-12-21', end: '2026-12-22', asOf: new Date('2026-12-23T12:00:00') }).list.length, 1);
  eq('um dia apagado ou de reserva não é um serviço do registo', doneServices({ duties: { '2026-12-01': { ...all['2026-12-20'], deleted: true }, '2026-12-02': { kind: 'reserve' } }, asOf: new Date('2026-12-23T12:00:00') }), { list: [], ahead: 0 });
  // A tabela (2026-12-24): o Excel em português separa as colunas com ";" (a vírgula é a das casas decimais) e punha tudo numa coluna só; os
  // títulos eram os nomes internos da app; um dia em terra não dizia o que era; e "1/2" virava 1 de fevereiro.
  const kind = (k) => ({ flight: 'Voo', training: 'Formação', standby_home: 'Standby Casa' }[k] || k);
  const table = (duties, lang, when = '2026-12-23T22:30:00') => dutiesCsv(doneServices({ duties, asOf: new Date(when), postFlightMin: 30 }).list, { lang, kindLabel: kind }).split('\n');
  eq('a tabela: uma linha por serviço feito, a mais recente em cima', table(all, 'pt'), [
    'data;serviço do dia;tipo;rota;apresentação;calços fora;calços dentro;setores;minutos de voo',
    '2026-12-23;1 de 2;Voo;;05:00;06:00;09:00;2;100', '2026-12-23;2 de 2;Voo;;18:00;19:00;22:00;2;90', '2026-12-21;;Voo;;20:00;21:00;02:00;2;240', '2026-12-20;;Voo;;06:00;07:00;10:00;2;120']);
  const land = { '2026-12-20': { ...F('06:00', '07:00', '10:00', 120), route: 'LIS-FNC-LIS' }, '2026-12-21': { kind: 'training', report_time: '09:00', block_on: '17:00' }, '2026-12-22': { kind: 'standby_home' } };
  eq('a rota e o tipo de cada serviço; o que a escala não diz fica vazio', table(land, 'pt').slice(1), ['2026-12-22;;Standby Casa;;;;;0;0', '2026-12-21;;Formação;;09:00;;17:00;0;0', '2026-12-20;;Voo;LIS-FNC-LIS;06:00;07:00;10:00;2;120']);
  eq('em inglês, com vírgulas', table(land, 'en').filter((x, i) => i === 0 || i === 3), ['date,duty of the day,type,route,report,off-block,on-block,sectors,flight minutes', '2026-12-20,,Voo,LIS-FNC-LIS,06:00,07:00,10:00,2,120']);
  const head = (lang, decimal, duties = land) => dutiesCsv(doneServices({ duties, asOf: new Date('2026-12-23T22:30:00') }).list, { lang, kindLabel: kind, decimal }).split('\n')[0].replace(/[^;,]/g, '')[0];
  eq('o separador é o do Excel da região do telemóvel, seja qual for a língua da app; sem se saber a região, o da língua',
    [head('en', ','), head('pt', '.'), head('pt', ','), head('en', '.'), head('pt', null), head('en', null)], [';', ',', ';', ',', ';', ',']);
  // Os códigos que a app não conhece (2026-12-24): uma linha própria, sem setores nem minutos (vazios, não zero), e só os que já acabaram.
  const U = (code, start, end) => ({ code, title: code, start, end }), unk = { '2026-12-19': [U('ADX', null, null)], '2026-12-20': [U('SBYX', '18:00', '22:00')], '2026-12-29': [U('SBYX', '06:00', '14:00')] };
  const coded = (lang) => { const asOf = new Date('2026-12-23T22:30:00'); return dutiesCsv(doneServices({ duties: { '2026-12-20': land['2026-12-20'] }, asOf, postFlightMin: 30 }).list, { lang, kindLabel: kind, codes: doneCodes({ unknown: unk, duties: land, asOf, postFlightMin: 30 }) }).split('\n').slice(1); };
  eq('a tabela diz os códigos por conhecer', coded('pt'), ['2026-12-20;;Voo;LIS-FNC-LIS;06:00;07:00;10:00;2;120', '2026-12-20;;"código por conhecer (SBYX, 18:00–22:00)";;;;;;'.replace(/"/g, ''), '2026-12-19;;"código por conhecer (ADX, sem horas)";;;;;;'.replace(/"/g, '')].map((x) => x.replace(/(código por conhecer \([^)]*\))/, '"$1"')));
  eq('em inglês', coded('en')[1], '2026-12-20,,"unknown code (SBYX, 18:00–22:00)",,,,,,');
  eq('em inglês, dois serviços no dia', table(all, 'en').slice(1, 3).map((x) => x.split(',')[1]), ['1 of 2', '2 of 2']);
  eq('um texto com o separador, aspas ou um sinal de conta não parte a tabela nem vira fórmula', table({ '2026-12-20': { ...F('06:00', '07:00', '10:00', 120), route: 'LIS;"X"' }, '2026-12-21': { ...F('06:00', '07:00', '10:00', 120), route: '=1+1' } }, 'pt').slice(1).map((x) => x.split('06:00')[0]), ["2026-12-21;;Voo;'=1+1;", '2026-12-20;;Voo;"LIS;""X""";']);
  // O mapa dos dias só com o que se fez (o Processo de carreira, que também se assina).
  const dd = doneDuties(all, { asOf: new Date('2026-12-23T12:00:00'), postFlightMin: 30 });
  eq('os dias feitos', [Object.keys(dd), dd['2026-12-23'].extra, dd['2026-12-20'] === all['2026-12-20']], [['2026-12-20', '2026-12-21', '2026-12-23'], [], true]);
  const late = { '2026-12-23': { ...F('18:00', '19:00', '22:00', 90), extra: [F('05:00', '06:00', '09:00', 100)] } };   // o 1.º do dia veio como extra
  eq('se só o extra se fez, é ele o dia', (({ report_time, flight_minutes, extra }) => [report_time, flight_minutes, extra])(doneDuties(late, { asOf: new Date('2026-12-23T12:00:00') })['2026-12-23']), ['05:00', 100, []]);
}

// ── O PAPEL (2026-12-26, a 1 e a A de design/pdf-3.html, escolhidas pelo Nuno) ──
// Uma folha A4 limpa: o mês é o título, só preto e fios. O que o ORO.FTL.245(a)(1) pede e o papel não dizia: o FIM de cada período de
// serviço (ii), os dias de folga (iii) e a base (iv). A hora corrigida depois do voo diz-se por baixo da linha.
{
  const { printOptions, PAGE } = require(path.resolve('data/paper.js'));
  const has = (name, h, ...xs) => xs.forEach((x) => eq(`${name}: "${x}"`, h.includes(x), true));
  const not = (name, h, ...xs) => xs.forEach((x) => eq(`${name}: sem "${x}"`, h.includes(x), false));
  const plain = (h) => h.replace(/<style>[\s\S]*?<\/style>/, '').replace(/<\/(td|th|div|p|h1|h2|h3|tr)>/g, ' | ').replace(/<[^>]+>/g, '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ');
  const F = (r, off, on, min, x = {}) => ({ kind: 'flight', report_time: r, block_off: off, block_on: on, sectors: 2, flight_minutes: min, ...x });
  const nov = {
    '2026-10-31': F('20:00', '20:45', '01:00', 200),                                            // acaba às 01:30 de 1 de novembro
    '2026-11-03': F('05:40', '06:25', '14:05', 325),
    '2026-11-06': { kind: 'standby_home', report_time: '04:00', block_on: '12:00', sectors: 0, flight_minutes: 0 },
    '2026-11-09': { kind: 'reserve' },
    '2026-11-12': F('13:50', '14:35', '22:50', 365),
    '2026-11-19': F('10:10', '10:55', '01:55', 385, { sectors: 4 }),                             // 15 h 45 de PSV: acima do limite
    '2026-11-23': { kind: 'positioning', report_time: '09:00', block_off: '10:00', block_on: '12:30', sectors: 0, flight_minutes: 0, route: 'LIS-OPO' },
    '2026-12-01': F('06:00', '06:45', '12:30', 310),
  };
  const log = [{ dutyDate: '2026-11-12', detectedAt: '2026-11-13T08:05', before: { report: '13:50', end: '22:20', kind: 'flight' }, after: { report: '13:50', end: '22:50', kind: 'flight' } }];
  const inNov = Object.fromEntries(Object.entries(nov).filter(([d]) => d.startsWith('2026-11')));
  const names = { LIS: 'Lisboa', OPO: 'Porto' };
  const model = (x = {}) => buildRecordModel({ duties: inNov, allDuties: nov, dayLog: {}, postFlightMin: 30, asOf: new Date('2026-12-02T10:00:00'), start: '2026-11-01', end: '2026-12-01', rosterLog: log, baseAt: () => 'LIS',
    baseName: (c) => names[c], name: 'Rita Almeida', crewId: '48213', operator: 'easyJet', generatedAt: '2026-12-02', unknown: { '2026-11-27': [{ code: 'XGND', start: '08:00', end: '16:00' }] }, ...x });
  const m = model();
  eq('(ii) o fim de cada serviço: calços e o pós-voo; em terra, o fim que está na escala', m.rows.map((r) => [r.iso, r.end]), [['2026-11-03', '14:35'], ['2026-11-06', '12:00'], ['2026-11-12', '23:20'], ['2026-11-19', '02:25'], ['2026-11-23', '12:30']]);
  eq('o sign-off é o fim', buildRecordModel({ duties: { '2026-11-03': F('05:40', '06:25', '14:05', 325, { signOff: '15:20' }) }, dayLog: {}, postFlightMin: 30 }).rows[0].end, '15:20');
  eq('sem calços dentro, o fim não se sabe', buildRecordModel({ duties: { '2026-11-03': F('05:40', '06:25', null, 0) }, dayLog: {}, postFlightMin: 30 }).rows[0].end, null);
  eq('o tipo de cada serviço', m.rows.map((r) => r.kind), ['flight', 'standby_home', 'flight', 'flight', 'positioning']);
  // (iii) Sem serviço = nem começa nem corre nenhum nesse dia, nem há um código por conhecer. O dia 1 ainda tem o serviço de 31 de outubro, o 20 o de
  // 19; o 27 tem o código (o papel di-lo à parte); o 9 é de reserva, que não é serviço nem folga, e diz-se em separado.
  eq('(iii) os dias sem serviço', m.free, [2, 4, 5, 7, 8, 10, 11, 13, 14, 15, 16, 17, 18, 21, 22, 24, 25, 26, 28, 29, 30].map((d) => `2026-11-${String(d).padStart(2, '0')}`));
  eq('… e os de reserva', m.reserve, ['2026-11-09']);
  eq('um código sem horas tira só o dia dele', model({ unknown: { '2026-11-27': [{ code: 'XGND', start: null, end: null }] } }).free.includes('2026-11-28'), true);
  eq('um código que passa a meia-noite tira os dois dias', model({ unknown: { '2026-11-27': [{ code: 'XGND', start: '22:00', end: '06:00' }] } }).free.filter((d) => d > '2026-11-26'), ['2026-11-29', '2026-11-30']);
  eq('com o mês a decorrer, só até ontem: hoje ainda não acabou', model({ asOf: new Date('2026-11-08T15:00:00') }).free.slice(-2), ['2026-11-05', '2026-11-07']);
  eq('… e se ontem ainda não acabou o serviço, hoje também não', model({ asOf: new Date('2026-11-21T01:00:00') }).free.slice(-1), ['2026-11-18']);
  eq('sem o período não há como os contar', buildRecordModel({ duties: inNov, dayLog: {} }).free, null);
  eq('um serviço que acaba à meia-noite certa não entra no dia seguinte', buildRecordModel({ duties: { '2026-11-03': F('15:00', '15:45', '23:30', 200) }, dayLog: {}, postFlightMin: 30, start: '2026-11-03', end: '2026-11-05' }).free, ['2026-11-04']);
  // (iv) A base, com o nome; se mudou a meio, as duas.
  eq('(iv) a base', m.header.bases, [{ name: 'Lisboa', from: '2026-11-01' }]);
  eq('a base que muda dentro do período', buildRecordModel({ duties: nov, dayLog: {}, start: '2026-01-01', end: '2027-01-01', asOf: new Date('2026-12-02T10:00:00'), baseAt: (d) => (d < '2026-12' ? 'LIS' : 'OPO'), baseName: (c) => names[c] }).header.bases, [{ name: 'Lisboa', from: '2026-01-01' }, { name: 'Porto', from: '2026-12-01' }]);
  eq('sem saber a base, nada', buildRecordModel({ duties: inNov, dayLog: {}, start: '2026-11-01', end: '2026-12-01' }).header.bases, []);

  const h = recordHtml(m, 'pt'), t = plain(h);
  has('o papel', t, 'Novembro de 2026 | Registo de tempos de voo e serviço', 'Registo pessoal · modelo do ORO.FTL.245', 'Tripulante | Rita Almeida', 'Número | 48213', 'Companhia | easyJet', 'Base | Lisboa', 'Feito em | 2 dez 2026',
    '5 serviços', '17 h 55 de voo', '8 setores', 'Dia | Início e fim | Calços | Setores | Voo | PSV | Serviço | Repouso a seguir');
  has('uma linha de voo', t, '3 ter | 05:40–14:35 | 06:25–14:05 | 2 | 5 h 25 | 8 h 25 | 8 h 55 | 61 h 25');
  has('em terra diz-se o que foi', t, '6 sex | 04:00–12:00 | assistência em casa | 8 h');
  has('um posicionamento mostra os calços', t, '23 seg | 09:00–12:30 | 10:00–12:30 | posicionamento | 3 h 30');
  has('a marca A', t, 'Hora corrigida. Na escala: último calço às 22:20. Mudança vista a 13 nov, às 08:05.');
  has('o limite passado diz-se com palavras, e não só com a cor', t, '✕ PSV acima do limite');
  eq('… uma vez só', t.split('✕').length, 2);
  has('os dias sem serviço', t, 'Dias sem serviço: 2, 4, 5, 7, 8, 10, 11, 13 a 18, 21, 22, 24 a 26 e 28 a 30.', 'Dias de reserva: 9.');
  has('as somas', t, 'Somas até 23 nov, com os limites do ORO.FTL.210', '7 dias ', 'de 60 h', 'de 1000 h');
  has('o código por conhecer', t, 'A 27 nov, a escala tem um código que a aplicação não conhece.');
  not('o papel', h, 'Barlow', 'undefined', 'NaN', '@page', 'text-transform', '#FF', 'NOV');
  eq('nada abaixo de 8 pontos', [...h.matchAll(/font-size:\s*([\d.]+)px/g)].map((x) => +x[1]).filter((x) => x < 8), []);
  const E = plain(recordHtml(model(), 'en'));
  has('em inglês', E, 'November 2026 | Flight and duty time record', 'Made on | 2 Dec 2026', '3 Tue | 05:40–14:35', 'home standby', 'Corrected time. On the roster: last on-block at 22:20. Change seen on 13 Nov, at 08:05.', '✕ FDP over the limit',
    'Days without duty: 2, 4, 5, 7, 8, 10, 11, 13–18, 21, 22, 24–26 and 28–30.', 'Totals up to 23 Nov, with the ORO.FTL.210 limits');

  // As duas horas corrigidas; um serviço em terra não tem calços; sem a hora em que se viu, só o dia.
  const two = (before, after, d = '2026-11-12', seen = '2026-11-13T08:05') => plain(recordHtml(model({ rosterLog: [{ dutyDate: d, detectedAt: seen, before, after }] }), 'pt'));
  has('as duas horas', two({ report: '13:20', end: '22:20', kind: 'flight' }, { report: '13:50', end: '22:50', kind: 'flight' }), 'Horas corrigidas. Na escala: apresentação às 13:20 e último calço às 22:20.');
  has('em terra', two({ report: '04:00', end: '11:00', kind: 'standby_home' }, { report: '04:00', end: '12:00', kind: 'standby_home' }, '2026-11-06', '2026-11-07T08:05'), 'Hora corrigida. Na escala: fim às 11:00. Mudança vista a 7 nov, às 08:05.');

  // Um mês a decorrer, um ano (com o nome de cada mês na tabela), dois serviços no mesmo dia, o que a escala não diz, e nada feito.
  has('o mês a decorrer', plain(recordHtml(model({ asOf: new Date('2026-11-08T15:00:00') }), 'pt')), 'Dias sem serviço, até 7 nov: 2, 4, 5 e 7.', 'Somas até 6 nov');
  const yr = plain(recordHtml(buildRecordModel({ duties: nov, dayLog: {}, postFlightMin: 30, asOf: new Date('2026-12-02T10:00:00'), start: '2026-01-01', end: '2027-01-01', baseAt: (d) => (d < '2026-12' ? 'LIS' : 'OPO'), baseName: (c) => names[c] }), 'pt'));
  has('o ano', yr, '2026 | Registo de tempos', 'Outubro | | 31 sáb', 'Novembro | | 3 ter', 'Dezembro | | 1 ter', 'Base | Lisboa, Porto desde 1 dez', 'Dias sem serviço, até 1 dez', 'Fevereiro: 1 a 28.');
  has('dois serviços no dia', plain(recordHtml(buildRecordModel({ duties: { '2026-06-16': d2 }, dayLog: {} }), 'pt')), 'Junho de 2026', '16 ter 1/2 | 05:45–07:45', '16 ter 2/2 | 18:45–20:45');
  has('o que a escala não diz', plain(recordHtml(buildRecordModel({ duties: { '2026-06-16': { kind: 'flight', route: 'LIS-FNC', sectors: 2 }, '2026-06-17': F('08:00', '08:45', null, 0), '2026-06-18': F(null, '08:45', '11:00', 100) }, dayLog: {} }), 'pt')),
    '16 ter | — | — | 2 | — | — | — | —', '17 qua | desde 08:00 | desde 08:45 | 2', '18 qui | até 11:00 | 08:45–11:00 | 2');
  has('nada feito', plain(recordHtml(buildRecordModel({ duties: {}, dayLog: {}, start: '2026-11-01', end: '2026-12-01', asOf: new Date('2026-12-02T10:00:00') }), 'pt')), 'Novembro de 2026', 'Sem serviços feitos neste período.', 'Dias sem serviço: 1 a 30.');
  // As janelas: o limite passado e a dúvida também se dizem com palavras.
  const win = (w) => plain(recordHtml({ ...m, cumulative: { duty: [{ id: '7d', limit: 60, done: 0, doneMin: 0, ...w }], flight: [] } }, 'pt'));
  has('a janela passada', win({ doneMin: 3670, over: true }), '7 dias ✕ 61 h 10 de 60 h, acima do limite');
  has('a janela incerta', win({ doneMin: 3300, uncertain: true, doneMaxMin: 3780 }), '7 dias 55 h de 60 h, incerto: até 63 h');

  // A folha: A4, e as margens uma vez só. No iPhone são da impressão (o WebKit novo também lê o @page: contavam a dobrar); no Android, do @page.
  const ios = printOptions('<html><head></head><body></body></html>', 'ios'), droid = printOptions('<html><head></head><body></body></html>', 'android');
  eq('A4 nos dois', [ios.width, ios.height, droid.width, droid.height], [595, 842, 595, 842]);
  eq('no iPhone, as margens vão na opção e não no papel', [ios.margins, /@page/.test(ios.html)], [PAGE.margins, false]);
  eq('no Android, no @page, com a letra do mesmo tamanho', [droid.margins, /@page\{size:A4;margin:34pt 36pt 30pt 36pt\}body\{zoom:1\.3333\}/.test(droid.html)], [undefined, true]);
}

console.log(`\nregisto 245 —${pass} passou, ${fail} falhou (${pass + fail} asserções)`);
if (fail) { console.log('\n' + fails.join('\n')); process.exit(1); }
console.log('✓ Uma linha por período de serviço (ORO.FTL.245) — dias com 2 serviços contam os dois.');
