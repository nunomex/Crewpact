/*
 * Golden dos SERVIÇOS A QUE FALTAM HORAS (sessão Fable 5.2, ponto 3, 2026-11-17): os dias "a corrigir" da importação entram
 * como "incerto", sem nunca se perder um dia. O que a escala não diz não se inventa — contam as duas pontas:
 *   · ORO.FTL.210 — no mínimo o que se sabe (nada); no máximo o tempo que o serviço pode ter ocupado: da apresentação até ao
 *     serviço seguinte, ou 24 h (sem fim); desde as 00:00 do dia até ao fim (sem início); o dia inteiro (sem horas). O teto das
 *     24 h e o "desde as 00:00 do próprio dia" são CONVENÇÃO da app, dita no ecrã: a lei não dá um teto ao período de serviço.
 *   · ORO.FTL.235 — um serviço sem início não está na linha do repouso (não se sabe quando começou), mas existe: o repouso à
 *     volta dele fica incerto, salvo quando é certo ou curto em todas as leituras.
 * Executar:  node scripts/incomplete.test.js   (ou: npm run test:incomplete)
 */
process.env.TZ = 'Europe/Lisbon';   // as noites da mudança da hora (29 de março e 25 de outubro de 2026)
const path = require('path');
const fs = require('fs');
const Module = require('module');
const babel = require(path.resolve('node_modules/@babel/core'));
let cjsPlugin;
try { cjsPlugin = require.resolve('@babel/plugin-transform-modules-commonjs'); } catch { cjsPlugin = null; }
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

const { incompleteSpans, unknownDayMax } = require(path.resolve('ftl/unknownCodes.js'));
const { reconcileDayLog, limitsAround } = require(path.resolve('ftl/index.js'));
const { restStatus, restVerdicts, restUntilAfter, legalStatus } = require(path.resolve('data/today.js'));
const { simulateDuty, issueText } = require(path.resolve('data/simulation.js'));
const { restItem, buildTodayItems } = require(path.resolve('data/hojeItems.js'));

let ok = 0, fail = 0;
const eq = (label, got, exp) => {
  const g = JSON.stringify(got), e = JSON.stringify(exp);
  if (g === e) { ok++; } else { fail++; console.log(`✗ ${label}: ${g} ≠ ${e}`); }
};
const at = (iso, hm) => { const [h, m] = hm.split(':').map(Number); const d = new Date(iso + 'T00:00:00'); d.setHours(h, m, 0, 0); return d; };
const F = (rep, on, route = 'LIS-FNC-LIS', sectors = 2) => ({ kind: 'flight', report_time: rep, block_on: on, route, sectors, flight_minutes: 240 });
const C = { base: 'LIS', postFlightMin: 30, isPilot: true };
const OFC_NO_END = { kind: 'office', report_time: '09:00', block_on: null, sectors: 0, flight_minutes: 0 };
const OFC_NO_START = { kind: 'office', report_time: null, block_on: '17:00', sectors: 0, flight_minutes: 0 };
const FL_NO_TIMES = { kind: 'flight', report_time: null, block_off: null, block_on: null, route: 'LIS-FNC-LIS', sectors: 2, flight_minutes: 0 };
const FL_NO_BLOCKS = { kind: 'flight', report_time: '06:00', block_off: null, block_on: null, route: 'LIS-FNC-LIS', sectors: 2, flight_minutes: 0 };
// 1/7: voo 08:00–16:00 (acaba às 16:30) · 2/7: o serviço a que faltam horas · 3/7: voo 06:00–10:00 (acaba às 10:30)
const D = (x, d3 = '2026-07-03') => ({ '2026-07-01': F('08:00', '16:00'), '2026-07-02': x, [d3]: F('06:00', '10:00') });
const sp = (duties, o = C) => incompleteSpans(duties, o).map((u) => [u.iso, u.why, `${u.start.getDate()} ${String(u.start.getHours()).padStart(2, '0')}:${String(u.start.getMinutes()).padStart(2, '0')}`, `${u.end.getDate()} ${String(u.end.getHours()).padStart(2, '0')}:${String(u.end.getMinutes()).padStart(2, '0')}`, u.c210, u.rest, u.fdp]);

// ── 1 · O tempo que o serviço pode ter ocupado ──
{
  eq('sem fim (escritório às 09:00): até ao serviço seguinte (06:00 do dia 3)', sp(D(OFC_NO_END)), [['2026-07-02', 'noEnd', '2 09:00', '3 06:00', true, false, false]]);
  eq('sem fim e sem serviço a seguir: 24 h (convenção)', sp({ '2026-07-02': OFC_NO_END }), [['2026-07-02', 'noEnd', '2 09:00', '3 09:00', true, false, false]]);
  eq('sem início (escritório até às 17:00): desde as 00:00 do dia', sp(D(OFC_NO_START)), [['2026-07-02', 'noStart', '2 00:00', '2 17:00', true, true, false]]);
  // Um voo sem horas: o dia inteiro. Para o 210 o motor já o conta (o pós-voo no mínimo, mais 24 h no máximo — noReportEntry).
  eq('voo sem horas: o dia inteiro; o 210 já o conta pelo registo do voo', sp(D(FL_NO_TIMES)), [['2026-07-02', 'noTimes', '2 00:00', '3 00:00', false, true, true]]);
  eq('… sem pós-voo o registo do voo não o conta: conta aqui', sp(D(FL_NO_TIMES), { postFlightMin: 0 })[0][4], true);
  eq('voo com apresentação e sem calços: sem fim', sp(D(FL_NO_BLOCKS)), [['2026-07-02', 'noEnd', '2 06:00', '3 06:00', true, false, true]]);
  eq('serviços completos, voo sem apresentação mas com calços, reserva: nada', sp({ '2026-07-01': F('08:00', '16:00'), '2026-07-02': { kind: 'flight', report_time: null, block_off: '07:00', block_on: '09:00', sectors: 1, flight_minutes: 120 }, '2026-07-03': { kind: 'reserve' } }), []);
  eq('o máximo por dia local (sem fim: 09:00–24:00 e 00:00–06:00)', unknownDayMax(null, D(OFC_NO_END), C), { '2026-07-02': { min: 900, codes: [], miss: 1, spill: true }, '2026-07-03': { min: 360, codes: [], miss: 1 } });
}

// ── 2 · ORO.FTL.210: nenhum dia se perde ──
{
  const pk = (e) => (e ? [e.src, e.servicoMin, e.servicoMaxMin === undefined ? null : e.servicoMaxMin, e.missN || 0] : null);
  const a = reconcileDayLog(D(OFC_NO_END), {}, C);
  eq('sem fim: o dia entra — no mínimo nada, no máximo até às 24:00', pk(a['2026-07-02']), ['unknown', 0, 900, 1]);
  eq('… e o resto (00:00–06:00) no dia seguinte, por cima do voo dele (4 h 30)', pk(a['2026-07-03']), ['duty', 270, 630, 1]);
  eq('sem início: no máximo desde as 00:00', pk(reconcileDayLog(D(OFC_NO_START), {}, C)['2026-07-02']), ['unknown', 0, 1020, 1]);
  eq('voo sem horas: como antes (o pós-voo, mais 24 h)', pk(reconcileDayLog(D(FL_NO_TIMES), {}, C)['2026-07-02']), ['duty', 30, 1470, 0]);
  eq('voo com apresentação e sem calços: entra', pk(reconcileDayLog(D(FL_NO_BLOCKS), {}, C)['2026-07-02']), ['unknown', 0, 1080, 1]);
  eq('idempotente', (() => { const l1 = reconcileDayLog(D(OFC_NO_END), {}, C); return reconcileDayLog(D(OFC_NO_END), l1, C) === l1; })(), true);
  // Quando a hora chega (a leitura seguinte do calendário), o dia passa a contar certo e o máximo sai.
  const fixed = reconcileDayLog(D({ ...OFC_NO_END, block_on: '17:00' }), a, C);
  eq('com a hora de fim: certo, sem máximo', [pk(fixed['2026-07-02']), pk(fixed['2026-07-03'])], [['duty', 480, null, 0], ['duty', 270, null, 0]]);
  // Os períodos: 6 dias de 9 h 40 (58 h) e um escritório sem fim no 7.º → até 15 h a mais nesse dia: incerto.
  const duties = {};
  for (let d = 1; d <= 6; d++) duties[`2026-07-0${d}`] = { kind: 'office', report_time: '08:00', block_on: '17:40', sectors: 0, flight_minutes: 0 };
  duties['2026-07-07'] = OFC_NO_END;
  const log = reconcileDayLog(duties, {}, C);
  const w7 = limitsAround(log, '2026-07-07').find((w) => w.key === 'servico' && w.days === 7);
  eq('7 dias: incerto pelas horas em falta', [!!w7.over, !!w7.uncertain, w7.doneMin, w7.doneMaxMin, w7.missDays, w7.unkDays], [false, true, 3480, 4380, 1, 0]);
  const ls = legalStatus({}, log, at('2026-07-07', '15:00'));
  eq('"Dentro dos limites?": incerto, com os dias a que faltam horas', [ls.kind, ls.doneMin, ls.doneMaxMin, ls.missDays, ls.unkDays], ['limitUncertain', 3480, 4380, 1, 0]);
  // (a verificação da importação: o dia na escala completa, scope 'day')
  const sim = simulateDuty({ duty_date: '2026-07-07', ...OFC_NO_END, extra: [] }, { duties, dayLog: {}, ...C, mode: 'replace', scope: 'day' });
  eq('importação: o dia a que faltam horas verifica-se e entra incerto', [sim.verdict, sim.issues.filter((i) => i.type === 'missingTimes').map((i) => issueText(i, 'pt'))], ['unc', ['falta a hora de fim: o dia entra incerto (conta, no máximo, até ao serviço seguinte ou 24 h)']]);
  const lu = sim.issues.find((i) => i.type === 'limitUnc');
  eq('Simulação/importação: a frase', lu && issueText(lu, 'pt', '2026-07-07'), 'serviço 58 h a 73 h em 7 dias (máx. 60 h): 1 dia com um serviço a que faltam horas (o máximo é uma convenção: até ao serviço seguinte ou 24 h, ou desde as 00:00)');
}

// ── 3 · ORO.FTL.235: o serviço sem início não fica invisível ──
{
  const pk = (r) => [r.status, r.kind || null, r.actualMin, r.unkWhy || null, r.unkIso || null];
  const now = at('2026-07-02', '23:00');
  // Escritório sem início, fim às 17:00, e o voo às 06:00 do dia seguinte: 13 h depois dele. Se começou às 00:00 durou 17 h e o
  // repouso a seguir teria de ser de 17 h → incerto. (Antes: "certo", 37 h 30 — o escritório não existia para o repouso.)
  // (2.ª revisão, achado 5: o repouso que houve conta do fim do escritório e é exato — 13 h; o que não se sabe é o mínimo.)
  eq('sem início, 13 h antes do voo → incerto', pk(restStatus(D(OFC_NO_START), '2026-07-02', now, C)), ['warn', 'unknownCode', 780, 'noStart', '2026-07-02']);
  // O voo só a 4/7 (37 h depois do fim do escritório): chega em qualquer leitura. Antes de um escritório a lei não fixa mínimo
  // (ORO.FTL.235(a)/(b): "antes de um PSV"), por isso as 7 h 30 entre o voo de 1/7 e as 00:00 não contam contra.
  eq('sem início, 37 h antes do voo → certo', pk(restStatus(D(OFC_NO_START, '2026-07-04'), '2026-07-02', now, C)).slice(0, 2), ['ok', null]);
  // Um VOO sem horas pode ser um PSV em qualquer hora do dia: o repouso antes dele (7 h 30 até às 00:00) pode ser curto → incerto.
  eq('voo sem horas no dia seguinte a um voo → incerto', pk(restStatus(D(FL_NO_TIMES, '2026-07-05'), '2026-07-02', now, C)).slice(0, 4), ['warn', 'unknownCode', 5130, 'noTimes']);
  eq('Estatísticas: o mesmo', restVerdicts(D(OFC_NO_START), C).map((v) => [v.status, v.kind, v.unkWhy]), [['unc', 'unknownCode', 'noStart']]);
  // "Repouso até" depois do voo de 1/7 (16:30 + 12 h = 04:30): o escritório sem início pode ter começado antes → só a ponta de baixo.
  const ru = restUntilAfter(D(OFC_NO_START), '2026-07-01', C);
  eq('"Repouso até" com um serviço sem início dentro do mínimo', [ru.uncertain, ru.why, ru.unkWhy, ru.requiredLoMin, ru.requiredHiMin], [true, 'unknownCode', 'noStart', 720, null]);
  // As frases.
  const it = restItem(restStatus(D(OFC_NO_START), '2026-07-02', now, C), { status: 'ok', issues: [] }, 'pt');
  eq('"Tenho descanso?" · sem início', [it.answer, it.suggestion], ['Incerto · 13 h antes do report',
    'A 02/07 a escala tem um serviço sem hora de início: não se sabe quanto durou, nem o repouso mínimo a seguir (ORO.FTL.235). A hora tem de vir do calendário.']);
  const it2 = restItem(restStatus(D(FL_NO_TIMES, '2026-07-05'), '2026-07-02', now, C), { status: 'ok', issues: [] }, 'pt');
  eq('"Tenho descanso?" · sem horas', it2.suggestion, 'A 02/07 a escala tem um serviço sem horas: não se sabe quando foi, nem o repouso antes e depois dele (ORO.FTL.235). As horas têm de vir do calendário.');
}

// ── 4 · 2.ª REVISÃO INDEPENDENTE (2026-11-18), achado 4: um serviço sem início com o fim de MADRUGADA pode ter acabado no dia
// seguinte (apresentou-se à noite) — convenção dita: um fim até ao meio-dia conta até ao dia seguinte. ──
{
  const ON3 = { kind: 'flight', report_time: null, block_off: null, block_on: '03:00', route: 'LIS-FNC-LIS', sectors: 2, flight_minutes: 200 };
  const Dn = { '2026-07-01': F('05:00', '09:00'), '2026-07-02': ON3, '2026-07-03': F('14:00', '18:00') };
  eq('só calços dentro às 03:00: pode ser a madrugada do dia seguinte', sp(Dn), [['2026-07-02', 'noStart', '2 00:00', '3 03:30', false, true, true]]);
  // Na noite da mudança da hora, a madrugada seguinte é à mesma hora do relógio (somavam-se 24 h certas: 04:30 em março, 02:30 em outubro).
  eq('… também na noite da mudança da hora', ['2026-03-28', '2026-10-24'].map((d) => sp({ [d]: { ...Dn['2026-07-02'], duty_date: d } })[0][3]), ['29 03:30', '25 03:30']);
  const r = restStatus(Dn, '2026-07-02', at('2026-07-02', '12:00'), C);
  eq('… o voo das 14:00 de 3/7 (10 h 30 depois, nessa leitura) → incerto', [r.status, r.kind, r.unkWhy], ['warn', 'unknownCode', 'noStart']);
}

// ── 5 · UM CÓDIGO NOVO E UM SERVIÇO A QUE FALTAM HORAS NO MESMO PERÍODO (2026-12-23, ao preparar o guião do iPhone). O aviso dizia
// "e serviços sem hora de apresentação" quando o que falta é a hora de fim (ou de início); o Início só falava do código e deixava
// as horas em falta por dizer. Cada dia diz-se pelo que é. ──
{
  // 5 dias de escritório de 9 h 40 (48 h 20), o SBYX das 06:00 às 14:00 no 6.º (até 8 h) e um escritório sem fim às 09:00 do 7.º
  // (até às 24:00: 15 h) → no mínimo 48 h 20, no máximo 71 h 20 em 7 dias (ORO.FTL.210: 60 h).
  const duties = {};
  for (let d = 1; d <= 5; d++) duties[`2026-07-0${d}`] = { kind: 'office', report_time: '08:00', block_on: '17:40', sectors: 0, flight_minutes: 0 };
  duties['2026-07-07'] = OFC_NO_END;
  const unknown = { '2026-07-06': [{ code: 'SBYX', title: 'SBYX', start: '06:00', end: '14:00' }] };
  const log = reconcileDayLog(duties, {}, { ...C, unknown });
  const w7 = limitsAround(log, '2026-07-07').find((w) => w.key === 'servico' && w.days === 7);
  eq('código + horas em falta: as duas pontas e os dias de cada', [w7.doneMin, w7.doneMaxMin, w7.estDays, w7.unkDays, w7.missDays], [2900, 4280, 2, 1, 1]);
  const sim = simulateDuty({ duty_date: '2026-07-07', ...OFC_NO_END, extra: [] }, { duties, dayLog: {}, ...C, unknown, mode: 'replace', scope: 'day' });
  const lu = sim.issues.find((i) => i.type === 'limitUnc');
  const CONV = '(o máximo é uma convenção: até ao serviço seguinte ou 24 h, ou desde as 00:00)';
  eq('Simulação/importação: diz os dois, sem "hora de apresentação"', lu && issueText(lu, 'pt', '2026-07-07'), `serviço 48 h 20 a 71 h 20 em 7 dias (máx. 60 h): 1 dia com um código que a app não conhece (SBYX) e 1 dia com um serviço a que faltam horas ${CONV}`);
  eq('… em inglês', lu && issueText(lu, 'en', '2026-07-07'), 'duty 48 h 20 to 71 h 20 in 7 days (max 60 h): 1 day with a code the app does not know (SBYX) and 1 day with a duty missing its times (the maximum is a convention: until the next duty or 24 h, or from 00:00)');
  // Os três casos juntos: só o que sobra é que é "sem hora de apresentação".
  eq('… com um serviço sem apresentação também: os três', lu && issueText({ ...lu, estDays: 4, missDays: 2 }, 'pt', '2026-07-07'), `serviço 48 h 20 a 71 h 20 em 7 dias (máx. 60 h): 1 dia com um código que a app não conhece (SBYX), 2 dias com um serviço a que faltam horas ${CONV} e serviços sem hora de apresentação`);
  eq('… código e apresentação, sem horas em falta: como antes', lu && issueText({ ...lu, estDays: 2, missDays: 0 }, 'pt', '2026-07-07'), 'serviço 48 h 20 a 71 h 20 em 7 dias (máx. 60 h): 1 dia com um código que a app não conhece (SBYX) e serviços sem hora de apresentação');
  // O Início: "Dentro dos limites?" e "Quanto me falta para o limite?".
  const items = buildTodayItems({ ftlSnap: {}, dayLog: log, duties: [], todayISO: '2026-07-07', now: at('2026-07-07', '15:00') }, 'pt');
  const by = (id) => items.find((i) => i.id === id) || {};
  eq('"Dentro dos limites?": o código e as horas em falta', [by('legal').answer, by('legal').suggestion], ['Incerto — serviço em 7 dias entre 48 h 20 e 71 h 20 (máx. 60 h)',
    'Nesse período há 1 dia com um código que a app não conhece (SBYX): se for serviço, conta para o limite (ORO.FTL.210) — no mínimo nada, no máximo a duração do evento e as esperas que ele ligar. Quem acrescenta o código é a CrewPact: avisa na Escala. Há também 1 dia com um serviço a que faltam horas nesse período: conta, no máximo, até ao serviço seguinte ou 24 h, ou desde as 00:00 (convenção da app). As horas têm de vir do calendário.']);
  eq('"Quanto me falta?": não põe tudo na conta do código', by('headroom').suggestion, 'A folga conta só o que é certo. Há tempo que a escala não diz (o código SBYX, que a app não conhece, e um serviço a que faltam horas): com ele, o serviço em 7 dias pode chegar a 71 h 20, acima do limite (ORO.FTL.210).');
}

// ── 6 · CADA DIA PELO QUE É (2026-12-23, no calendário do guião do iPhone): um dia com assistência em casa e voo tem o tempo em terra
// a ler-se de duas maneiras — não lhe falta nada. Ao lado de um código ou de horas em falta, a app dizia "serviços sem hora de
// apresentação". ──
{
  const { headroomStatus } = require(path.resolve('data/today.js'));
  const duties = {};
  for (let d = 1; d <= 4; d++) duties[`2026-07-0${d}`] = { kind: 'office', report_time: '08:00', block_on: '17:40', sectors: 0, flight_minutes: 0 };
  // Assistência em casa 05:00–09:00 e voo com report às 13:00 (o tempo entre as 09:00 e as 13:00: assistência até à apresentação, ou não).
  duties['2026-07-05'] = { ...F('13:00', '17:55'), block_off: '14:00', extra: [{ kind: 'standby_home', report_time: '05:00', block_on: '09:00', sectors: 0, flight_minutes: 0 }] };
  duties['2026-07-07'] = OFC_NO_END;
  const unknown = { '2026-07-06': [{ code: 'SBYX', title: 'SBYX', start: '06:00', end: '14:00' }] };
  const w7of = (dd, u) => limitsAround(reconcileDayLog(dd, {}, { ...C, unknown: u }), '2026-07-07').find((w) => w.key === 'servico' && w.days === 7);
  const w = w7of(duties, unknown);
  eq('três dias, três razões: código, horas em falta, duas leituras', [w.uncertain, w.estDays, w.unkDays, w.missDays, w.readDays], [true, 3, 1, 1, 1]);
  // Um dia com duas leituras E um código conta uma só vez, pelo código.
  const both = w7of(duties, { ...unknown, '2026-07-05': [{ code: 'XQT', title: 'XQT', start: '19:00', end: '20:00' }] });
  eq('um dia com código e duas leituras conta uma vez (pelo código)', [both.estDays, both.unkDays, both.missDays, both.readDays], [3, 2, 1, 0]);
  const CONV = '(o máximo é uma convenção: até ao serviço seguinte ou 24 h, ou desde as 00:00)';
  const READ = 'em que o tempo em terra se lê de duas maneiras (intervalo ou repouso)';
  const it = (x) => issueText({ type: 'limitUnc', key: 'servico', id: '7d', doneMin: 2900, doneMaxMin: 4280, unkCodes: ['SBYX'], estDays: 0, unkDays: 0, missDays: 0, readDays: 0, ...x }, 'pt', '2026-07-07').replace('serviço 48 h 20 a 71 h 20 em 7 dias (máx. 60 h): ', '');
  eq('código + horas em falta + duas leituras', it({ estDays: 3, unkDays: 1, missDays: 1, readDays: 1 }), `1 dia com um código que a app não conhece (SBYX), 1 dia com um serviço a que faltam horas ${CONV} e 1 dia ${READ}`);
  eq('código + duas leituras', it({ estDays: 3, unkDays: 1, readDays: 2 }), `1 dia com um código que a app não conhece (SBYX) e 2 dias ${READ}`);
  eq('horas em falta + sem apresentação', it({ estDays: 2, missDays: 1 }), `1 dia com um serviço a que faltam horas ${CONV} e serviços sem hora de apresentação`);
  eq('duas leituras + sem apresentação', it({ estDays: 2, readDays: 1 }), `1 dia ${READ} e serviços sem hora de apresentação`);
  eq('uma razão só: as frases de sempre', [it({ estDays: 1, missDays: 1 }), it({ estDays: 1, readDays: 1 }), it({ estDays: 2 })],
    [`1 dia com um serviço a que faltam horas ${CONV}`, 'depende de como se lê o tempo em terra de 1 dia (intervalo ou repouso)', 'falta a hora de apresentação de 2 serviços']);
  // O Início.
  const log = reconcileDayLog(duties, {}, { ...C, unknown });
  const items = buildTodayItems({ ftlSnap: {}, dayLog: log, duties: [], todayISO: '2026-07-07', now: at('2026-07-07', '15:00') }, 'pt');
  const by = (id) => items.find((i) => i.id === id) || {};
  eq('"Dentro dos limites?": as três, e nada de apresentação', [/código que a app não conhece \(SBYX\)/.test(by('legal').suggestion), /1 dia com um serviço a que faltam horas/.test(by('legal').suggestion), /Num dia desse período, o serviço também depende de como se lê o tempo em terra \(um intervalo ou um repouso\)\.$/.test(by('legal').suggestion), /apresentação/.test(by('legal').suggestion)], [true, true, true, false]);
  const h = headroomStatus(log, at('2026-07-07', '15:00'));
  eq('"Quanto me falta?": leva as contagens', [h.unkDays, h.missDays, h.readDays, h.estDays], [1, 1, 1, 3]);
  eq('… e diz as três', by('headroom').suggestion.split(': com ele')[0], 'A folga conta só o que é certo. Há tempo que a escala não diz (o código SBYX, que a app não conhece, um serviço a que faltam horas e um tempo em terra que se lê de duas maneiras)');
}

// ── 7 · NADA SE PREENCHE À MÃO (a auditoria do percurso, 2026-12-23): desde 2026-11-14 a app só lê o calendário; três frases do Início
// ainda mandavam pôr a hora "no detalhe" ou indicar o dado "no serviço", onde já não há onde escrever. ──
{
  const ok1 = { status: 'ok', issues: [] };
  const noRep = restItem({ status: 'warn', kind: 'noReport', actualMin: 600, estIso: '2026-07-02' }, ok1, 'pt');
  const noEnd = restItem({ status: 'warn', kind: 'noEnd', actualMin: 600, estIso: '2026-07-02' }, ok1, 'pt');
  eq('sem apresentação: a hora vem do calendário', noRep.suggestion, 'Falta a hora de apresentação do serviço de 02/07: sem ela não se sabe quanto durou, nem o repouso mínimo a seguir (ORO.FTL.235). A hora tem de vir do calendário.');
  eq('sem fim: a hora vem do calendário', noEnd.suggestion, 'Falta a hora de fim do serviço de 02/07: sem ela não se sabe quanto durou, nem o repouso mínimo a seguir (ORO.FTL.235). A hora tem de vir do calendário.');
  const items = buildTodayItems({ ftlSnap: { psv: { result: '10:00', max: '09:00', maxHi: '11:00', uncertain: true, unknowns: ['accommodation'] } }, dayLog: {}, duties: {}, todayISO: '2026-07-01', now: at('2026-07-01', '12:00') }, 'pt');
  const li = items.find((i) => i.id === 'legal') || {};
  eq('PSV incerto: o dado vem do calendário', [li.raw && li.raw.kind, /Tem de vir do calendário\.$/.test(li.suggestion || '')], ['psvUncertain', true]);
}

console.log(`\nserviços a que faltam horas — ${ok} passou, ${fail} falhou (${ok + fail} asserções)`);
if (fail) process.exit(1);
