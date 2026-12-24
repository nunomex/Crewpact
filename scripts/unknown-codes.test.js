/*
 * Golden da CAMADA 2 dos códigos que a app não conhece (sessão Fable 5.2, ponto 9, 2026-11-17): o MOTOR conta-os com as duas
 * pontas, sem nunca escolher ("a lei é que manda"). Um evento com horas e forma de código pode ser um serviço ou não ser nada:
 *   · ORO.FTL.210 — no mínimo nada, no máximo a duração do evento (menos o que já conta como serviço);
 *   · ORO.FTL.235 — o repouso à volta dele: curto só se o for em todas as leituras, certo só se o for em todas;
 *   · recuperação (ORO.FTL.235(d)) e noites seguidas (CS FTL.1.205(a)(1)) — o que só uma leitura dá fica incerto.
 * Executar:  node scripts/unknown-codes.test.js   (ou: npm run test:unknown)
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

const { unknownSpans, unknownLoose, unknownMaybe, unknownDayMax, unknownOutside, unknownByDay, unknownAhead, mergeUnknown, freshUnknown, withUnknownAs, hasUnknown, unknownWithout } = require(path.resolve('ftl/unknownCodes.js'));
const { reconcileDayLog, limitsAround, computeDutyTime, computeFlightTime, flightYearWindow } = require(path.resolve('ftl/index.js'));
const { restStatus, restUntilAfter, restVerdicts, restAround, legalStatus, recoveryIssues } = require(path.resolve('data/today.js'));
const { nightSectorIssues, simulateDuty, issueText } = require(path.resolve('data/simulation.js'));
const { restItem, buildTodayItems } = require(path.resolve('data/hojeItems.js'));

let ok = 0, fail = 0;
const eq = (label, got, exp) => {
  const g = JSON.stringify(got), e = JSON.stringify(exp);
  if (g === e) { ok++; } else { fail++; console.log(`✗ ${label}: ${g} ≠ ${e}`); }
};
const at = (iso, hm) => { const [h, m] = hm.split(':').map(Number); const d = new Date(iso + 'T00:00:00'); d.setHours(h, m, 0, 0); return d; };
const F = (rep, on, route = 'LIS-FNC-LIS', sectors = 2) => ({ kind: 'flight', report_time: rep, block_on: on, route, sectors, flight_minutes: 240 });
const U = (code, start, end) => ({ code, title: `${code} ${start}-${end}`, start, end });
const C = { base: 'LIS', postFlightMin: 30, isPilot: true };

// ── 1 · Os eventos no tempo ──
{
  const unk = { '2026-07-01': [U('SBYX', '06:00', '14:00')], '2026-07-02': [U('XQT', '22:00', '06:30')], '2026-07-04': [{ code: 'ZZ', title: 'ZZ', start: null, end: null }] };
  const sp = unknownSpans(unk);
  eq('eventos: por ordem, com a duração (o que passa a meia-noite acaba no dia seguinte; sem horas não se situa)',
    sp.map((u) => [u.iso, u.code, Math.round((+u.end - +u.start) / 60000), u.end.getDate()]), [['2026-07-01', 'SBYX', 480, 1], ['2026-07-02', 'XQT', 510, 3]]);
  eq('há códigos novos?', [hasUnknown(unk), hasUnknown({}), hasUnknown(null), hasUnknown({ '2026-07-01': [] })], [true, false, false, false]);
  // O máximo por DIA LOCAL: o que passa a meia-noite reparte-se (22:00–24:00 = 2 h; 00:00–06:30 = 6 h 30).
  // (2026-12-24: o código SEM HORAS, a 4 de julho, deixou de ficar de fora — conta, no máximo, o dia inteiro; ver a parte 9.)
  eq('máximo por dia local', unknownDayMax(unk, {}), { '2026-07-01': { min: 480, codes: ['SBYX'], voo: 480 }, '2026-07-02': { min: 120, codes: ['XQT'], voo: 120, spill: true }, '2026-07-03': { min: 390, codes: ['XQT'], voo: 390 },
    '2026-07-04': { min: 1440, codes: ['ZZ'], voo: 1440, loose: true } });
  // Um voo das 05:00 às 10:00 (+30 de pós-voo) no mesmo dia: o que o código tem DENTRO do voo já é serviço — só acrescenta o resto.
  eq('máximo: menos o que já conta como serviço (06:00–10:30 está dentro do voo)', unknownDayMax(unk, { '2026-07-01': F('05:00', '10:00') }, { postFlightMin: 30 })['2026-07-01'], { min: 210, codes: ['SBYX'], voo: 210 });
  eq('máximo: um código todo dentro de um serviço não acrescenta nada', unknownDayMax({ '2026-07-01': [U('MEAL', '07:00', '07:30')] }, { '2026-07-01': F('05:00', '10:00') }, { postFlightMin: 30 }), {});
  // A assistência em casa só conta 25 % (CS FTL.1.225(b)(3)): o código por cima dela pode ser um serviço inteiro — não se desconta.
  eq('máximo: por cima de uma assistência em casa não se desconta', unknownDayMax(unk, { '2026-07-01': { kind: 'standby_home', report_time: '06:00', block_on: '14:00', sectors: 0 } })['2026-07-01'].min, 480);
  // Os que podem ser um serviço que FALTA na escala (o Registo de tempos, data/ftlRecord.js): um por evento, com o fim em instantes.
  const out = (u, d = {}) => unknownOutside(u, d, { postFlightMin: 30 }).map((x) => [x.iso, x.code, x.end ? `${x.end.getDate()} ${x.end.getHours()}:${String(x.end.getMinutes()).padStart(2, '0')}` : null]);
  eq('em falta: todos, também o que não tem horas (não se sabe)', out(unk), [['2026-07-01', 'SBYX', '1 14:00'], ['2026-07-02', 'XQT', '3 6:30'], ['2026-07-04', 'ZZ', null]]);
  eq('em falta: um código todo dentro de um serviço não falta', out({ '2026-07-01': [U('MEAL', '07:00', '07:30')] }, { '2026-07-01': F('05:00', '10:00') }), []);
  eq('em falta: o que sai do serviço conta', out({ '2026-07-01': [U('SBYX', '06:00', '14:00')] }, { '2026-07-01': F('05:00', '10:00') }).length, 1);
  eq('em falta: por cima de uma assistência em casa também', out({ '2026-07-01': [U('SBYX', '07:00', '09:00')] }, { '2026-07-01': { kind: 'standby_home', report_time: '06:00', block_on: '14:00', sectors: 0 } }).length, 1);
  eq('em falta: um serviço apagado não o tapa', out({ '2026-07-01': [U('SBYX', '07:00', '07:30')] }, { '2026-07-01': { ...F('05:00', '10:00'), deleted: true } }).length, 1);
  eq('em falta: com o início igual ao fim não se sabe quanto durou (achado 11), nem se está todo dentro do serviço', out({ '2026-07-01': [U('MEAL', '07:00', '07:00')] }, { '2026-07-01': F('05:00', '10:00') }), [['2026-07-01', 'MEAL', null]]);
  // Mais de 24 h num só evento é um serviço por dia, como nos códigos que a app conhece (A-229, data/calendarParse.js mapNonFlightDays): sem isto,
  // um curso de 29 de junho a 3 de julho não se dizia no mês de julho. Os dias do meio acabam à meia-noite.
  const multi = (iso, start, end, endISO) => ({ [iso]: [{ code: 'TRN4', start, end, endISO }] }), trn = multi('2026-06-29', '08:00', '17:00', '2026-07-03');
  eq('em falta: vários dias num só evento, um por dia', out(trn), [['2026-06-29', 'TRN4', '30 0:00'], ['2026-06-30', 'TRN4', '1 0:00'], ['2026-07-01', 'TRN4', '2 0:00'], ['2026-07-02', 'TRN4', '3 0:00'], ['2026-07-03', 'TRN4', '3 17:00']]);
  eq('em falta: … menos o dia que é todo de um serviço conhecido', out(trn, { '2026-07-01': F('00:00', '23:59') }).map((x) => x[0]), ['2026-06-29', '2026-06-30', '2026-07-02', '2026-07-03']);
  eq('em falta: o que acaba à meia-noite não passa ao dia seguinte', out(multi('2026-07-06', '08:00', '00:00', '2026-07-08')).map((x) => x[0]), ['2026-07-06', '2026-07-07']);
  eq('em falta: até 24 h é um só, no dia em que começa', out(multi('2026-07-06', '20:00', '20:00', '2026-07-07')).map((x) => x[0]), ['2026-07-06']);
  // A noite da mudança da hora: o serviço acaba à hora do relógio, não 24 h certas depois (errava 1 h, também no máximo do 210).
  const night = (d0, d1, s, e) => { const u = { [d1]: [U('SBYX', s, e)] }, d = { [d0]: F('20:00', '05:00') }; return [unknownDayMax(u, d, { postFlightMin: 30 }), out(u, d).length]; };
  eq('mudança da hora, março: logo a seguir ao serviço (até às 05:30) conta inteiro', night('2026-03-28', '2026-03-29', '05:30', '06:30'), [{ '2026-03-29': { min: 60, codes: ['SBYX'], voo: 60 } }, 1]);
  eq('mudança da hora, outubro: dentro do serviço não acrescenta nada', night('2026-10-24', '2026-10-25', '04:30', '05:30'), [{}, 0]);
  eq('em falta: sem nada, ou com lixo, não rebenta', [out(null), out({}), out({ x: [U('A', '06:00', '07:00')], '2026-07-01': null, '2026-07-02': [null] })], [[], [], []]);
  // As leituras "é um serviço": entram na escala (só para comparar).
  const asOfc = withUnknownAs({ '2026-07-01': F('15:00', '19:00') }, unk, 'office');
  // (2026-12-24: o código SEM HORAS, a 4 de julho, também entra — pelo dia inteiro; antes ficava de fora desta leitura. Ver a parte 9.)
  eq('leitura "serviço em terra": junta-se ao dia que já tem serviço, cria o dia que não tem',
    [asOfc['2026-07-01'].extra.map((s) => [s.kind, s.report_time, s.signOff]), [asOfc['2026-07-02'].kind, asOfc['2026-07-02'].report_time, asOfc['2026-07-02'].block_on], [asOfc['2026-07-04'].kind, asOfc['2026-07-04'].report_time, asOfc['2026-07-04'].block_on]],
    [[['office', '06:00', '14:00']], ['office', '22:00', '06:30'], ['office', '00:00', '23:59']]);
}

// ── 2 · ORO.FTL.210: o registo dos dias e os períodos ──
{
  const duties = {};
  for (let d = 1; d <= 6; d++) duties[`2026-07-0${d}`] = { kind: 'office', report_time: '08:00', block_on: '17:40', sectors: 0, flight_minutes: 0 };   // 9 h 40 × 6 = 58 h
  const unk = { '2026-07-07': [U('SBYX', '06:00', '14:00')] };   // 8 h: com ele, 66 h em 7 dias (máx. 60 h)
  const rc = { postFlightMin: 30, isPilot: true, base: 'LIS' };
  const log0 = reconcileDayLog(duties, {}, rc);
  const log = reconcileDayLog(duties, {}, { ...rc, unknown: unk });
  eq('registo: o dia só com um código novo — no mínimo nada, no máximo a duração', [log['2026-07-07'].src, log['2026-07-07'].servicoMin, log['2026-07-07'].vooMin, log['2026-07-07'].servicoMaxMin, log['2026-07-07'].unkMin, log['2026-07-07'].unkCodes], ['unknown', 0, 0, 480, 480, ['SBYX']]);
  eq('registo: os outros dias não mudam', [log['2026-07-01'].servicoMin, log['2026-07-01'].servicoMaxMin === undefined, log['2026-07-01'].sig === log0['2026-07-01'].sig], [580, true, true]);
  eq('registo: idempotente (a mesma referência à 2.ª vez)', reconcileDayLog(duties, log, { ...rc, unknown: unk }) === log, true);
  // O código no mesmo dia de um serviço: o máximo do dia = o serviço + o que o código tem fora dele.
  const unkSame = { '2026-07-06': [U('SBYX', '16:00', '20:00')] };   // 16:00–17:40 está dentro do escritório → acrescenta 2 h 20
  const logS = reconcileDayLog(duties, log0, { ...rc, unknown: unkSame });
  eq('registo: código no dia de um serviço', [logS['2026-07-06'].src, logS['2026-07-06'].servicoMin, logS['2026-07-06'].servicoMaxMin, logS['2026-07-06'].unkMin], ['duty', 580, 720, 140]);
  // O código desaparece da escala (a leitura seguinte já o conhece): o registo volta ao que era.
  const back = reconcileDayLog(duties, log, rc);
  eq('registo: sem o código, o dia só dele sai e nada fica marcado', [back['2026-07-07'] === undefined, Object.values(back).some((e) => e.unkMin)], [true, false]);
  const backS = reconcileDayLog(duties, logS, rc);
  eq('registo: sem o código, o dia do serviço perde o máximo', [backS['2026-07-06'].servicoMaxMin === undefined, backS['2026-07-06'].unkMin === undefined], [true, true]);
  // Os períodos que contêm o dia (a Simulação e a importação): 58 h certas, até 66 h → incerto (nem "dentro" nem "excede").
  const w7 = limitsAround(log, '2026-07-07').find((w) => w.key === 'servico' && w.days === 7);
  eq('7 dias à volta: incerto, com as duas pontas e os dias com código', [!!w7.over, !!w7.uncertain, w7.doneMin, w7.doneMaxMin, w7.unkDays, w7.unkCodes], [false, true, 3480, 3960, 1, ['SBYX']]);
  eq('7 dias à volta, sem o código: dentro', [!!limitsAround(log0, '2026-07-07').find((w) => w.key === 'servico' && w.days === 7).uncertain], [false]);
  // O período que acaba hoje (o "Dentro dos limites?" do Início).
  const t7 = computeDutyTime(log, at('2026-07-07', '15:00')).find((w) => w.days === 7);
  eq('7 dias até hoje: incerto', [!!t7.over, !!t7.uncertain, t7.doneMin, t7.doneMaxMin, t7.unkDays, t7.unkCodes], [false, true, 3480, 3960, 1, ['SBYX']]);
  const ls = legalStatus({}, log, at('2026-07-07', '15:00'));
  eq('"Dentro dos limites?": incerto pelo código novo', [ls.status, ls.kind, ls.cat, ls.days, ls.doneMin, ls.doneMaxMin, ls.unkCodes], ['warn', 'limitUncertain', 'servico', 7, 3480, 3960, ['SBYX']]);
  eq('"Dentro dos limites?" sem o código: como antes', [legalStatus({}, log0, at('2026-07-07', '15:00')).kind], ['legal']);
  // Um período já passado de certeza continua "excede" (o certo vem antes do incerto).
  const over = reconcileDayLog({ ...duties, '2026-07-07': { kind: 'office', report_time: '08:00', block_on: '11:00', sectors: 0, flight_minutes: 0 } }, {}, { ...rc, unknown: { '2026-07-07': [U('SBYX', '12:00', '14:00')] } });
  eq('"Dentro dos limites?": acima de certeza → excede', [legalStatus({}, over, at('2026-07-07', '15:00')).kind], ['limitOver']);
  // O código que passa a meia-noite conta em cada dia local a sua parte: os 7 dias que acabam a 7/7 só levam as 2 h até às 24:00.
  const logM = reconcileDayLog(duties, {}, { ...rc, unknown: { '2026-07-07': [U('XQT', '22:00', '06:00')] } });
  eq('passa a meia-noite: cada dia local leva a sua parte', [logM['2026-07-07'].servicoMaxMin, logM['2026-07-08'].servicoMaxMin, logM['2026-07-08'].src], [120, 360, 'unknown']);
  eq('passa a meia-noite: os 7 dias até 7/7 cabem (58 h + 2 h = 60 h, o limite não se passa)', !!computeDutyTime(logM, at('2026-07-07', '23:00')).find((w) => w.days === 7).uncertain, false);
  // A frase do "Dentro dos limites?".
  const items = buildTodayItems({ ftlSnap: {}, dayLog: log, duties: [], todayISO: '2026-07-07', now: at('2026-07-07', '15:00') }, 'pt');
  const li = (items || []).find((i) => i.id === 'legal');
  eq('a frase', li && [li.status, li.answer, li.suggestion], ['warn', 'Incerto — serviço em 7 dias entre 58 h e 66 h (máx. 60 h)',
    'Nesse período há 1 dia com um código que a app não conhece (SBYX): se for serviço, conta para o limite (ORO.FTL.210) — no mínimo nada, no máximo a duração do evento. Quem acrescenta o código é a CrewPact: avisa na Escala.']);
}

// ── 3 · ORO.FTL.235: o repouso à volta de um código novo ──
{
  const pk = (r) => [r.status, r.kind || null, r.actualMin, r.unkCode || null, r.unkIso || null];
  const D = { '2026-07-01': F('08:00', '16:00'), '2026-07-03': F('08:00', '12:00') };   // acaba às 16:30 de 1/7; apresenta-se às 08:00 de 3/7 (39 h 30)
  const now = at('2026-07-02', '20:00');
  // Longe de tudo: 13 h 30 depois do voo (o mínimo dele: 12 h) e 18 h antes do seguinte (o mais que um serviço de 8 h pode pedir:
  // 14 h + 4 h de um prolongamento) → certo em todas as leituras.
  eq('código longe dos dois serviços → continua certo', pk(restStatus(D, '2026-07-02', now, { ...C, unknown: { '2026-07-02': [U('SBYX', '06:00', '14:00')] } })), ['ok', null, 2370, null, null]);
  // Acaba 16 h antes do seguinte: se for um PSV prolongado com fuso, o repouso a seguir pode ter de ser 18 h → incerto.
  eq('código a 16 h do serviço seguinte → incerto', pk(restStatus(D, '2026-07-02', now, { ...C, unknown: { '2026-07-02': [U('SBYX', '06:00', '16:00')] } })), ['warn', 'unknownCode', 2370, 'SBYX', '2026-07-02']);
  // Começa 5 h 30 depois do voo: se for um PSV, o repouso antes DELE é curto → incerto.
  eq('código 5 h 30 depois do serviço anterior → incerto', pk(restStatus(D, '2026-07-02', now, { ...C, unknown: { '2026-07-01': [U('SBYX', '22:00', '23:00')] } })), ['warn', 'unknownCode', 2370, 'SBYX', '2026-07-01']);
  // Curto de certeza: o repouso já é curto sem o código, e depois do código há menos de 10 h.
  const S = { '2026-07-01': F('08:00', '20:00'), '2026-07-02': F('06:00', '10:00') };   // 20:30 → 06:00 = 9 h 30
  eq('curto com e sem o código → curto', pk(restStatus(S, '2026-07-01', at('2026-07-01', '21:00'), { ...C, unknown: { '2026-07-01': [U('SBYX', '22:00', '23:00')] } })).slice(0, 2), ['bad', null]);
  // Curto sem o código (11 h de 12 h 30), mas o código acaba 10 h antes do voo: se for um serviço à parte, mede-se por ele → incerto.
  const S2 = { '2026-07-01': F('08:00', '20:00'), '2026-07-02': F('07:30', '10:00') };   // 20:30 → 07:30 = 11 h
  eq('curto sem o código, mas 10 h depois dele → incerto', pk(restStatus(S2, '2026-07-01', at('2026-07-01', '21:00'), { ...C, unknown: { '2026-07-01': [U('SBYX', '21:00', '21:30')] } })).slice(0, 2), ['warn', 'unknownCode']);
  // O código COLADO antes do serviço anterior: pode ser o início do mesmo período de serviço (o "serviço precedente" é mais
  // longo). 05:00 → 18:30 = 13 h 30; o mais que pode pedir: 14 h + 4 h = 18 h; houve 14 h 30 → incerto. Com 18 h → certo.
  const G = { '2026-07-01': F('08:00', '18:00'), '2026-07-02': F('09:00', '12:00') };
  eq('código colado antes do serviço anterior → incerto', pk(restStatus(G, '2026-07-01', at('2026-07-01', '19:00'), { ...C, unknown: { '2026-07-01': [U('BRF', '05:00', '07:30')] } })), ['warn', 'unknownCode', 870, 'BRF', '2026-07-01']);
  const G2 = { ...G, '2026-07-02': F('12:30', '15:00') };
  eq('… com 18 h de repouso → certo', pk(restStatus(G2, '2026-07-01', at('2026-07-01', '19:00'), { ...C, unknown: { '2026-07-01': [U('BRF', '05:00', '07:30')] } })).slice(0, 3), ['ok', null, 1080]);
  // Sem códigos novos: nada muda.
  eq('sem códigos → como antes', pk(restStatus(D, '2026-07-02', now, C)), ['ok', null, 2370, null, null]);
  // As outras vistas dizem o mesmo.
  const unk = { '2026-07-02': [U('SBYX', '06:00', '16:00')] };
  eq('Estatísticas: o mesmo', restVerdicts(D, { ...C, unknown: unk }).map((v) => [v.status, v.kind]), [['unc', 'unknownCode']]);
  const ra = restAround(D, (s, iso) => iso === '2026-07-03', { ...C, unknown: unk });
  eq('à volta do serviço: o mesmo', [ra.before.status, ra.before.kind, ra.before.unkCode], ['unc', 'unknownCode', 'SBYX']);
  // "Repouso até": um código que começa antes de o mínimo se cumprir (16:30 + 12 h = 04:30) → só a ponta de baixo.
  const ru = restUntilAfter(D, '2026-07-01', { ...C, unknown: { '2026-07-01': [U('SBYX', '22:00', '23:00')] } });
  eq('"Repouso até" com um código dentro do mínimo → incerto, sem teto', [ru.uncertain, ru.why, ru.requiredLoMin, ru.requiredHiMin, ru.unkCode], [true, 'unknownCode', 720, null, 'SBYX']);
  eq('"Repouso até" com o código depois do mínimo → certo', !!restUntilAfter(D, '2026-07-01', { ...C, unknown: { '2026-07-02': [U('SBYX', '06:00', '14:00')] } }).uncertain, false);
  // A frase.
  const it = restItem(restStatus(D, '2026-07-02', now, { ...C, unknown: unk }), { status: 'ok', issues: [] }, 'pt');
  eq('"Tenho descanso?" · a frase', [it.answer, it.suggestion], ['Incerto · no máximo 39 h 30 antes do report',
    'A 02/07 a escala tem um código que a app não conhece (SBYX). Se for um serviço, muda o repouso que tiveste e o mínimo (ORO.FTL.235). Quem acrescenta o código é a CrewPact: avisa na Escala.']);
}

// ── 4 · A recuperação (ORO.FTL.235(d)): as três leituras ──
{
  const W = (rep = '08:00', on = '16:00') => F(rep, on);
  const duties = { '2026-06-27': W() };
  for (const d of ['01', '02', '03', '04', '05', '06', '09', '10']) duties[`2026-07-${d}`] = W();
  const ctx = { base: 'LIS', postFlightMin: 30, disruptiveType: 'early' };
  eq('recuperação sem códigos: sem avisos', recoveryIssues(duties, ctx).filter((x) => x.type === 'recovery168'), []);
  // O código parte ao meio a única recuperação (6/7 16:30 → 9/7 08:00): se for um serviço, passam mais de 168 h sem recuperação.
  const unk = { '2026-07-07': [U('XQT', '20:00', '04:00')] };
  eq('recuperação: o código pode tirá-la → incerto ("unknown")', recoveryIssues(duties, { ...ctx, unknown: unk }).filter((x) => x.type === 'recovery168').map((x) => [x.date, x.uncertain, x.why, x.unkCode]), [['2026-07-09', true, 'unknown', 'XQT']]);
  // Um código que não muda nada (um troço com 36 h e 2 noites fica de fora dele): sem avisos.
  eq('recuperação: o código não a tira → sem avisos', recoveryIssues(duties, { ...ctx, unknown: { '2026-07-08': [U('XQT', '20:00', '22:00')] } }).filter((x) => x.type === 'recovery168'), []);
}

// ── 5 · Noites seguidas (CS FTL.1.205(a)(1)): no máximo 4 setores por serviço ──
{
  const baseOf = () => 'LIS';
  const opts = { postFlightMin: 30, isPilot: true };
  const N5 = { kind: 'flight', report_time: '22:00', block_on: '05:00', route: 'LIS-FNC-LIS-OPO-LIS-FAO', sectors: 5, flight_minutes: 300 };
  const N2 = { kind: 'flight', report_time: '22:30', block_on: '04:00', route: 'FAO-LIS-FAO', sectors: 2, flight_minutes: 200 };
  const lv = (r) => r.map((x) => [x.level, x.it.sectors, x.it.why || null, x.it.unkCode || null]);
  eq('noite com 5 setores, sozinha: sem aviso', lv(nightSectorIssues({ '2026-07-10': N5 }, '2026-07-10', opts, baseOf, (f) => f.iso === '2026-07-10')), []);
  // O código da noite seguinte (23:00–05:30) pode ser um serviço noturno: então são noites seguidas → incerto.
  eq('… com um código na noite seguinte → incerto ("unknown")', lv(nightSectorIssues({ '2026-07-10': N5 }, '2026-07-10', opts, baseOf, (f) => f.iso === '2026-07-10', { '2026-07-11': [U('XQT', '23:00', '05:30')] })), [['unc', 5, 'unknown', 'XQT']]);
  // Um código de DIA não faz uma noite seguida.
  eq('… com um código de dia → sem aviso', lv(nightSectorIssues({ '2026-07-10': N5 }, '2026-07-10', opts, baseOf, (f) => f.iso === '2026-07-10', { '2026-07-11': [U('XQT', '14:00', '18:00')] })), []);
  // Duas noites seguidas certas (5 setores na 1.ª): excede. Com um código de dia ENTRE as duas pode haver um serviço pelo meio → incerto.
  const two = { '2026-07-10': N5, '2026-07-11': N2 };
  eq('duas noites seguidas: excede', lv(nightSectorIssues(two, '2026-07-10', opts, baseOf, (f) => f.iso === '2026-07-10')), [['bad', 5, null, null]]);
  eq('… com um código entre as duas → incerto', lv(nightSectorIssues(two, '2026-07-10', opts, baseOf, (f) => f.iso === '2026-07-10', { '2026-07-11': [U('XQT', '14:00', '15:00')] })).map((x) => x.slice(0, 3)), [['unc', 5, 'between']]);
}

// ── 6 · A Simulação: as mesmas contas ──
{
  const duties = {};
  for (let d = 1; d <= 5; d++) duties[`2026-07-0${d}`] = { kind: 'office', report_time: '08:00', block_on: '17:40', sectors: 0, flight_minutes: 0 };
  const unk = { '2026-07-06': [U('SBYX', '06:00', '14:00')] };
  const sim = { duty_date: '2026-07-07', kind: 'office', report_time: '08:00', block_on: '17:40', sectors: 0, flight_minutes: 0 };
  const r = simulateDuty(sim, { duties, dayLog: {}, ...C, unknown: unk });
  const lu = r.issues.find((i) => i.type === 'limitUnc');
  eq('Simulação: 7 dias incertos pelo código', [r.verdict, lu && lu.doneMin, lu && lu.doneMaxMin, lu && lu.unkDays], ['unc', 3480, 3960, 1]);
  eq('Simulação: a frase', lu && issueText(lu, 'pt', '2026-07-07'), 'serviço 58 h a 66 h em 7 dias (máx. 60 h): 1 dia com um código que a app não conhece (SBYX)');
  eq('Simulação sem o código: certo', simulateDuty(sim, { duties, dayLog: {}, ...C }).verdict, 'ok');
}

// ── 7 · REVISÃO INDEPENDENTE do ponto 9 (2026-11-18) ──
{
  const { headroomStatus } = require(path.resolve('data/today.js'));
  const pk = (r) => [r.status, r.kind || null];
  // Achado 2: depois de uma rotação com fuso o repouso na base conta-se em NOITES LOCAIS (CS FTL.1.235(b)(3)(i)). LIS→EWR a
  // 10/1, EWR→LIS a 11/1 (acaba às 07:00 de 12/1: 2 noites), voo a 15/1 às 14:00. Um código a 13/1 das 10:00 às 14:00: se for
  // um PSV, antes dele só houve 1 noite → incerto. A 14/1 já houve as 2 → certo.
  const out = { kind: 'flight', report_time: '10:00', block_on: '19:00', sectors: 1, legs: [{ dep: 'LIS', arr: 'EWR', off: '11:00', on: '19:00', offZ: '11:00', onZ: '19:00' }] };
  const back = { kind: 'flight', report_time: '18:00', block_on: '06:30', sectors: 1, legs: [{ dep: 'EWR', arr: 'LIS', off: '19:00', on: '06:30', offZ: '00:00', onZ: '06:30' }] };
  const R = { '2026-01-10': out, '2026-01-11': back, '2026-01-15': { kind: 'flight', report_time: '14:00', block_on: '18:00', route: 'LIS-FNC-LIS', sectors: 2, flight_minutes: 200 } };
  const nowR = at('2026-01-13', '08:00');
  eq('revisão 2: a rotação sem códigos → certo (2 noites pedidas, 3 havidas)', pk(restStatus(R, '2026-01-13', nowR, C)), ['ok', null]);
  eq('revisão 2: código com 1 noite local antes dele → incerto', pk(restStatus(R, '2026-01-13', nowR, { ...C, unknown: { '2026-01-13': [U('XQT', '10:00', '14:00')] } })), ['warn', 'unknownCode']);
  eq('revisão 2: código com as 2 noites antes dele → certo', pk(restStatus(R, '2026-01-13', nowR, { ...C, unknown: { '2026-01-14': [U('XQT', '10:00', '14:00')] } })), ['ok', null]);
  // … e sem serviço seguinte: o "Tenho descanso?" e o "Repouso até" dizem o mesmo (incerto).
  const R0 = { '2026-01-10': out, '2026-01-11': back };
  const u13 = { '2026-01-13': [U('XQT', '10:00', '14:00')] };
  eq('revisão 2: sem serviço seguinte, as duas vistas dizem incerto', [restStatus(R0, '2026-01-12', at('2026-01-12', '09:00'), { ...C, unknown: u13 }).kind, restUntilAfter(R0, '2026-01-11', { ...C, unknown: u13 }).why], ['unknownCode', 'unknownCode']);

  // Achado 8: um código inofensivo pelo meio não esconde o código colado antes do serviço. LNG de 30/6 às 12:00 a 1/7 às
  // 07:30, voo 08:00–18:00, voo seguinte 32 h depois (o mais que o período pode pedir: 30 h 30 + 4 h).
  const G = { '2026-07-01': F('08:00', '18:00'), '2026-07-03': F('02:30', '06:00') };
  const glued = { '2026-06-30': [U('LNG', '12:00', '07:30')] };
  eq('revisão 8: só o código colado → incerto', pk(restStatus(G, '2026-07-01', at('2026-07-01', '19:00'), { ...C, unknown: glued })), ['warn', 'unknownCode']);
  eq('revisão 8: … mais um código inofensivo pelo meio → continua incerto', pk(restStatus(G, '2026-07-01', at('2026-07-01', '19:00'), { ...C, unknown: { ...glued, '2026-07-02': [U('XQT', '06:30', '07:00')] } })), ['warn', 'unknownCode']);
  // O caso colado: o repouso que houve é exato (o que muda é o mínimo) — a frase não diz "no máximo".
  const rg = restStatus(G, '2026-07-01', at('2026-07-01', '19:00'), { ...C, unknown: glued });
  eq('revisão 14: código colado — a frase', [restItem(rg, { status: 'ok', issues: [] }, 'pt').answer, rg.unkGlued], ['Incerto · 32 h antes do report', true]);

  // Dois códigos seguidos com pouco tempo entre eles: se o 1.º for um serviço e o 2.º um PSV, o repouso entre os dois é curto.
  const D2 = { '2026-07-01': F('08:00', '16:00'), '2026-07-06': F('08:00', '12:00') };
  const two = { '2026-07-02': [U('AAA', '08:00', '20:00')], '2026-07-03': [U('BBB', '04:00', '08:00')] };
  eq('dois códigos com 8 h entre eles, longe do resto → incerto', pk(restStatus(D2, '2026-07-04', at('2026-07-04', '12:00'), { ...C, unknown: two })), ['warn', 'unknownCode']);
  eq('… com 40 h entre eles → certo', pk(restStatus(D2, '2026-07-04', at('2026-07-04', '12:00'), { ...C, unknown: { '2026-07-02': [U('AAA', '08:00', '12:00')], '2026-07-04': [U('BBB', '04:00', '08:00')] } })), ['ok', null]);

  // Achado 4: o mínimo a seguir da Simulação (`need`) é o mesmo do "Repouso até".
  const D = { '2026-07-01': F('08:00', '16:00') };
  const u22 = { '2026-07-01': [U('SBYX', '22:00', '23:00')] };
  const nd = restAround(D, (s, iso) => iso === '2026-07-01', { ...C, unknown: u22 }).need;
  eq('revisão 4: o mínimo a seguir com um código dentro dele', [nd.uncertain, nd.why, nd.requiredLoMin, nd.requiredHiMin, nd.unkCode], [true, 'unknownCode', 720, null, 'SBYX']);
  const rs = simulateDuty({ duty_date: '2026-07-01', ...F('08:00', '16:00') }, { duties: {}, dayLog: {}, ...C, unknown: u22 });
  eq('revisão 4: a Simulação não dá "certo" com um código logo a seguir', [rs.verdict, rs.rest.need.uncertain], ['unc', true]);

  // Achado 5: um serviço sem apresentação pelo meio não apaga a dúvida do código (antes de um serviço que não é PSV).
  const D5 = { '2026-07-01': F('08:00', '16:00'), '2026-07-02': { kind: 'flight', report_time: null, block_off: '08:00', block_on: '09:00', sectors: 1, flight_minutes: 60, extra: [{ kind: 'office', report_time: '16:00', block_on: '18:00', sectors: 0, flight_minutes: 0 }] } };
  const b5 = restAround(D5, (s) => s.kind === 'office', { ...C, unknown: u22 }).before;
  eq('revisão 5: à volta do serviço, o código continua a dizer-se', [b5.status, b5.kind], ['unc', 'unknownCode']);

  // Achado 9: "Quanto me falta para o limite?" não afirma a folga quando o máximo possível passa o limite.
  const duties = {};
  for (let d = 1; d <= 6; d++) duties[`2026-07-0${d}`] = { kind: 'office', report_time: '08:00', block_on: '17:40', sectors: 0, flight_minutes: 0 };
  const log = reconcileDayLog(duties, {}, { ...C, unknown: { '2026-07-07': [U('SBYX', '06:00', '14:00')] } });
  const hd = headroomStatus(log, at('2026-07-07', '15:00'));
  eq('revisão 9: a folga com o máximo possível acima do limite → incerta', [hd.status, hd.uncertain, hd.windowId, hd.headroomMin, hd.doneMaxMin], ['warn', true, '7d', 120, 3960]);

  // Achado 10: se o código for um VOO, também o tempo de voo conta (ORO.FTL.210(b): 100 h em 28 dias) — no máximo a duração.
  const fl = {};
  for (let d = 1; d <= 23; d += 2) fl[`2026-07-${String(d).padStart(2, '0')}`] = { kind: 'flight', report_time: '06:00', block_on: '15:30', route: 'LIS-FNC-LIS', sectors: 2, flight_minutes: 495 };   // 12 × 8 h 15 = 99 h
  const logF = reconcileDayLog(fl, {}, { ...C, unknown: { '2026-07-25': [U('XQT', '06:00', '10:00')] } });
  eq('revisão 10: o dia do código leva o máximo de voo', [logF['2026-07-25'].vooMin, logF['2026-07-25'].vooMaxMin], [0, 240]);
  const v28 = limitsAround(logF, '2026-07-25').find((w) => w.key === 'voo' && w.id === '28d');
  eq('revisão 10: voo em 28 dias — 99 h certas, até 103 h → incerto', [!!v28.over, !!v28.uncertain, v28.doneMin, v28.doneMaxMin, v28.unkCodes], [false, true, 5940, 6180, ['XQT']]);
  const lf = legalStatus({}, logF, at('2026-07-25', '12:00'));
  eq('revisão 10: "Dentro dos limites?" diz o voo incerto', [lf.kind, lf.cat, lf.windowId, lf.doneMaxMin], ['limitUncertain', 'voo', '28d', 6180]);

  // Achado 11: um evento com início igual ao fim não tem duração conhecida (não se inventam 24 h); um evento de vários dias
  // conta até ao dia em que acaba (`endISO`).
  eq('revisão 11: início = fim → não se situa', unknownSpans({ '2026-07-01': [U('ZZ', '08:00', '08:00')] }), []);
  const multi = unknownSpans({ '2026-07-01': [{ code: 'TRN', title: 'TRN', start: '08:00', end: '17:00', endISO: '2026-07-03' }] });
  eq('revisão 11: evento de 3 dias → 57 h', multi.map((u) => [u.iso, Math.round((+u.end - +u.start) / 60000), u.end.getDate()]), [['2026-07-01', 3420, 3]]);

  // Achado 15: um código no próprio dia pode alongar o PSV de hoje (o posicionamento antes de operar conta como PSV,
  // ORO.FTL.215(a)) — o "Dentro dos limites?" não diz "Sim" (como o cartão do Início e a Escala).
  const it = buildTodayItems({ ftlSnap: {}, dayLog: {}, duties: {}, todayISO: '2026-07-01', now: at('2026-07-01', '12:00'), unknown: { '2026-07-01': [U('SBYX', '06:00', '14:00')] } }, 'pt').find((i) => i.id === 'legal');
  eq('revisão 15: código hoje → "Dentro dos limites?" incerto', [it.status, it.answer], ['warn', 'Incerto — falta saber o que é o código SBYX (a app não o conhece)']);
}

// ── 8 · Sem serviço anterior na escala: o código antes do 1.º voo também conta ──
{
  // Só um voo às 06:00 de 2/7, e um código na véspera das 12:00 às 20:00: se for um serviço, o repouso antes do voo são 10 h —
  // e um serviço de 8 h pode pedir até 18 h (14 h + 4 h). Antes: "sem dados" (não havia serviço anterior). Com o código dois
  // dias antes, chega em qualquer leitura: fica como estava.
  const one = { '2026-07-02': F('06:00', '10:00') };
  const r = restStatus(one, '2026-07-01', at('2026-07-01', '21:00'), { ...C, unknown: { '2026-07-01': [U('SBYX', '12:00', '20:00')] } });
  eq('código antes do 1.º voo da escala → incerto', [r.status, r.kind, r.actualMin, r.unkCode], ['warn', 'unknownCode', 600, 'SBYX']);
  const r2 = restStatus(one, '2026-07-01', at('2026-07-01', '21:00'), { ...C, unknown: { '2026-06-30': [U('SBYX', '08:00', '12:00')] } });
  eq('… dois dias antes → como antes (sem serviço anterior)', [r2.status, r2.kind], ['neutral', 'noPrev']);
  eq('as outras vistas dizem o mesmo', [restVerdicts(one, { ...C, unknown: { '2026-07-01': [U('SBYX', '12:00', '20:00')] } }).map((v) => [v.status, v.kind]), restAround(one, () => true, { ...C, unknown: { '2026-07-01': [U('SBYX', '12:00', '20:00')] } }).before.kind], [[['unc', 'unknownCode']], 'unknownCode']);
}

// ── 9 · 2.ª REVISÃO INDEPENDENTE (2026-11-18) ──
{
  const pk = (r) => [r.status, r.kind || null, !!r.unkPrev];
  // Achado 3: um código ANTES do serviço anterior (não colado: 13 h antes). Se for um serviço de 14 h, essas 13 h foram um repouso
  // reduzido (CS FTL.1.235(c)(1)) e o repouso seguinte "is extended by the difference" ((c)(3)). O mais que pode pedir: 14 h + 4 h
  // = 18 h → a diferença pode ir até 5 h: com 12 h 30 depois do voo é incerto; com 17 h já chega em qualquer leitura.
  const P = (rep3) => ({ '2026-07-02': F('09:00', '15:00'), '2026-07-03': F(rep3, '12:00') });   // o voo de 2/7 acaba às 15:30
  const x = { '2026-07-01': [U('XSIM', '06:00', '20:00')] };
  eq('revisão 2/3: código 13 h antes do serviço anterior, 12 h 30 depois dele → incerto', pk(restStatus(P('04:00'), '2026-07-02', at('2026-07-02', '16:00'), { ...C, unknown: x })), ['warn', 'unknownCode', true]);
  eq('revisão 2/3: … com 17 h → certo', pk(restStatus(P('08:30'), '2026-07-02', at('2026-07-02', '16:00'), { ...C, unknown: x })), ['ok', null, false]);
  eq('revisão 2/3: sem o código → certo', pk(restStatus(P('04:00'), '2026-07-02', at('2026-07-02', '16:00'), C)), ['ok', null, false]);
  const ru = restUntilAfter(P('04:00'), '2026-07-02', { ...C, unknown: x });
  eq('revisão 2/3: o "Repouso até" leva o mesmo teto', [ru.uncertain, ru.why, ru.requiredLoMin, ru.requiredHiMin], [true, 'unknownCode', 720, 1020]);
  // Achado 5: sem serviço anterior, o repouso conta do fim do código SE ele for um serviço — é o mínimo que houve, não o máximo.
  const one = { '2026-07-02': F('06:00', '10:00') };
  const r5 = restStatus(one, '2026-07-01', at('2026-07-01', '21:00'), { ...C, unknown: { '2026-07-01': [U('SBYX', '12:00', '20:00')] } });
  eq('revisão 2/5: código antes do 1.º voo — "pelo menos"', restItem(r5, { status: 'ok', issues: [] }, 'pt').answer, 'Incerto · pelo menos 10 h antes do report');
  // Achado 6: o voo de hoje passa a meia-noite e amanhã há um código — o período de 28 dias que acaba AMANHÃ também se vê.
  const fl = {};
  for (let d = 1; d <= 27; d++) fl[`2026-07-${String(d).padStart(2, '0')}`] = { kind: 'flight', report_time: '08:00', block_on: '12:00', route: 'LIS-FNC-LIS', sectors: 2, flight_minutes: 210 };
  fl['2026-07-28'] = { kind: 'flight', report_time: '20:00', block_off: '21:00', block_on: '01:00', route: 'LIS-FNC', sectors: 1, flight_minutes: 240, legs: [{ dep: 'LIS', arr: 'FNC', off: '21:00', on: '01:00' }] };
  const logS = reconcileDayLog(fl, {}, { ...C, unknown: { '2026-07-29': [U('XQT', '06:00', '14:00')] } });
  const lg = legalStatus({}, logS, at('2026-07-28', '22:00'));
  eq('revisão 2/6: voo que passa a meia-noite + código amanhã → voo em 28 dias incerto no Início', [lg.kind, lg.cat, lg.windowId], ['limitUncertain', 'voo', '28d']);
  // Achado 13: 12 meses — o máximo vê-se em TODOS os períodos que contêm o dia, não só no mais carregado pelo mínimo.
  const iso = (n) => { const t = new Date(2026, 6, 1 + n, 12); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
  const log12 = { [iso(-350)]: { src: 'duty', vooMin: 1800, servicoMin: 0 }, [iso(-200)]: { src: 'duty', vooMin: 58000, servicoMin: 0 }, [iso(100)]: { src: 'unknown', vooMin: 600, vooMaxMin: 3000, servicoMin: 0, unkCodes: ['XQT'] } };
  const w12 = limitsAround(log12, iso(0)).find((w) => w.key === 'voo' && w.id === '12m');
  eq('revisão 2/13: 12 meses — o período com o máximo acima das 1 000 h', [!!w12.over, !!w12.uncertain, w12.doneMaxMin], [false, true, 61000]);
}

// ── OS CÓDIGOS NOS ECRÃS (2026-12-24: a "folga" errada) ──
// Um dia que só tem um código por conhecer não é uma folga: a app não sabe se é um serviço. Os ecrãs todos (a Escala, os Números, o
// Início) leem os códigos do MESMO sítio, já por dia: um evento de vários dias aparece em cada um, e um que está todo dentro de um
// serviço conhecido (o MEAL do voo) não aparece como serviço que pode faltar.
{
  const flat = (m) => Object.keys(m).map((k) => [k, m[k].map((c) => [c.code, c.start, c.end, c.iso0].join(' '))]);
  const unk = { '2026-12-26': [U('SBYX', '15:00', '19:00')], '2026-12-28': [{ code: 'CRMX', title: 'CRMX', start: '09:00', end: '17:00', endISO: '2026-12-30' }],
    '2026-12-31': [{ code: 'ZZ', title: 'ZZ', start: null, end: null }, { code: 'QQ', title: 'QQ', start: '08:00', end: '08:00' }] };
  eq('por dia: as horas do dia, e o dia em que o evento começa (é por ele que se avisa)', flat(unknownByDay(unk, {})),
    [['2026-12-26', ['SBYX 15:00 19:00 2026-12-26']], ['2026-12-28', ['CRMX 09:00 00:00 2026-12-28']], ['2026-12-29', ['CRMX 00:00 00:00 2026-12-28']], ['2026-12-30', ['CRMX 00:00 17:00 2026-12-28']],
      ['2026-12-31', ['QQ 08:00  2026-12-31', 'ZZ   2026-12-31']]]);
  eq('por dia: pela hora, os sem hora no fim', unknownByDay({ '2026-12-26': [{ code: 'ZZ', start: null, end: null }, U('BB', '15:00', '19:00'), U('AA', '06:00', '08:00')] }, {})['2026-12-26'].map((c) => c.code), ['AA', 'BB', 'ZZ']);
  eq('por dia: o que está dentro de um serviço conhecido não aparece', unknownByDay({ '2026-07-01': [U('MEAL', '07:00', '07:30'), U('SBYX', '16:00', '20:00')] }, { '2026-07-01': F('05:00', '10:00') }, { postFlightMin: 30 }), 
    { '2026-07-01': [{ code: 'SBYX', title: 'SBYX 16:00-20:00', start: '16:00', end: '20:00', iso0: '2026-07-01' }] });
  eq('por dia: o que passa a meia-noite fica no dia em que começa (como um voo)', flat(unknownByDay({ '2026-07-02': [U('XQT', '22:00', '06:30')] }, {})), [['2026-07-02', ['XQT 22:00 06:30 2026-07-02']]]);
  eq('por dia: sem códigos, nada', [unknownByDay(null, {}), unknownByDay({}, {})], [{}, {}]);

  // À frente: de agora em diante, por ordem — o que ainda não acabou.
  const ah = (now) => unknownAhead(unk, {}, now).map((c) => `${c.iso} ${c.code}`);
  eq('à frente: antes de tudo', ah(at('2026-12-26', '10:00')), ['2026-12-26 SBYX', '2026-12-28 CRMX', '2026-12-29 CRMX', '2026-12-30 CRMX', '2026-12-31 QQ', '2026-12-31 ZZ']);
  eq('à frente: a meio do código ainda conta', ah(at('2026-12-26', '18:59'))[0], '2026-12-26 SBYX');
  eq('à frente: acabado, já não', ah(at('2026-12-26', '19:00'))[0], '2026-12-28 CRMX');
  eq('à frente: um sem horas conta o dia todo', [ah(at('2026-12-31', '23:00')), ah(at('2027-01-01', '00:10'))], [['2026-12-31 QQ', '2026-12-31 ZZ'], []]);
  eq('à frente: o que passa a meia-noite ainda conta de madrugada', unknownAhead({ '2026-07-02': [U('XQT', '22:00', '06:30')] }, {}, at('2026-07-03', '05:00')).map((c) => [c.iso, c.code, c.live]), [['2026-07-02', 'XQT', true]]);
}
// O que cada leitura do calendário guarda. De hoje em diante a escala manda (o que saiu do calendário sai); nos dias que já passaram só
// se acrescenta — os calendários das companhias apagam os eventos antigos, e um código não deixa de ter existido por isso.
{
  const L = (dateISO, code, start = '15:00', end = '19:00', more = {}) => ({ dateISO, code, title: code, start, end, ...more });
  const E = (code, start = '15:00', end = '19:00', more = {}) => ({ code, title: code, start, end, ...more });
  const win = { start: '2026-12-24', end: '2027-01-31', today: '2026-12-24' };
  const prev = { '2026-11-03': [E('OLD')], '2026-12-26': [E('SBYX')], '2027-03-01': [E('FAR')] };
  const nx = mergeUnknown(prev, [L('2026-12-28', 'NEW', '09:00', '17:00', { endISO: '2026-12-30' }), L('2026-11-10', 'PAST')], win);
  eq('leitura: à frente substitui, atrás acrescenta, fora da janela fica', nx, { '2026-11-03': [E('OLD')], '2026-11-10': [E('PAST')], '2026-12-28': [E('NEW', '09:00', '17:00', { endISO: '2026-12-30' })], '2027-03-01': [E('FAR')] });
  eq('leitura: um código antigo lido outra vez não se repete', mergeUnknown(prev, [L('2026-11-03', 'OLD'), L('2026-11-03', 'OLD', '08:00', '09:00'), L('2026-12-26', 'SBYX')], win)['2026-11-03'], [E('OLD'), E('OLD', '08:00', '09:00')]);
  eq('leitura: sem mudanças devolve o mesmo objeto (não refaz as contas a cada leitura)', mergeUnknown(prev, [L('2026-12-26', 'SBYX')], win) === prev, true);
  eq('leitura: uma leitura sem códigos limpa os de hoje em diante', Object.keys(mergeUnknown(prev, [], win)), ['2026-11-03', '2027-03-01']);
  eq('leitura: sem nada guardado', mergeUnknown(null, [L('2026-12-26', 'SBYX')], win), { '2026-12-26': [E('SBYX')] });
  eq('novos: os que esta leitura trouxe, de hoje em diante', freshUnknown(prev, nx, '2026-12-24'), [{ iso: '2026-12-28', code: 'NEW' }]);
  eq('novos: a hora que mudou não é um código novo', freshUnknown(prev, mergeUnknown(prev, [L('2026-12-26', 'SBYX', '16:00', '20:00')], win), '2026-12-24'), []);
}

// ── A SIMULAÇÃO (2026-12-24): o dia livre e o próprio dia ──
{
  const F2 = (report, on) => ({ kind: 'flight', report_time: report, block_on: on, sectors: 2, flight_minutes: 200, route: 'LIS-OPO-LIS' });
  const saved = { '2026-07-10': F2('05:00', '10:00') }, u = { '2026-07-10': [U('MEAL', '07:00', '07:30'), U('SBYX', '18:00', '22:00')], '2026-07-11': [U('ADX', null, null)], '2026-07-13': [U('XQT', '08:00', '09:00')] };
  const wo = (free, near, x = u, d = saved) => unknownWithout(x, d, { free, near }, { postFlightMin: 30 });
  eq('dia livre: saem todos os códigos desse dia, os outros ficam', wo(['2026-07-10'], ['2026-07-10']), { '2026-07-11': u['2026-07-11'], '2026-07-13': u['2026-07-13'] });
  eq('dia livre: também um sem horas', Object.keys(wo(['2026-07-11'], ['2026-07-11'])), ['2026-07-10', '2026-07-13']);
  eq('um serviço que sai leva o código que tinha lá dentro; o de fora fica', wo([], ['2026-07-10'])['2026-07-10'], [u['2026-07-10'][1]]);
  eq('longe da troca nada muda', wo([], ['2026-07-20']), u);
  eq('sem códigos, ou sem troca, devolve o mesmo', [wo(['2026-07-10'], ['2026-07-10'], null), wo([], []) === u], [null, true]);
  // um evento de vários dias: só sai a parte do dia livre (das 09:00 de 14 às 17:00 de 16)
  const days = { '2026-07-14': [U('LONG', '09:00', '17:00')].map((c) => ({ ...c, endISO: '2026-07-16' })) };
  eq('evento de vários dias: só sai o dia livre', unknownSpans(wo(['2026-07-15'], ['2026-07-15'], days, {})).map((s) => [s.iso, s.start.getDate(), s.start.getHours(), s.end.getDate(), s.end.getHours()]), [['2026-07-14', 14, 9, 15, 0], ['2026-07-16', 16, 0, 16, 17]]);

  // o código no PRÓPRIO dia: um "dentro" passa a incerto, dito uma vez; um PSV já acima continua acima
  const sim = { duty_date: '2026-07-20', ...F2('14:00', '20:00') };
  const go = (codes, s = sim) => simulateDuty(s, { duties: {}, dayLog: {}, ...C, unknown: codes.length ? { '2026-07-20': codes } : {} });
  const kinds = (r) => [r.verdict, r.issues.map((i) => `${i.level}:${i.type}`)];
  eq('no próprio dia: sem códigos, dentro', kinds(go([])), ['ok', []]);
  eq('no próprio dia: um código sem horas → incerto', kinds(go([U('ADX', null, null)])), ['unc', ['unc:dayCode']]);
  eq('no próprio dia: um código por cima do voo → incerto', kinds(go([U('SBYX', '15:00', '18:00')])), ['unc', ['unc:dayCode']]);
  eq('no próprio dia: antes do voo → incerto, dito uma vez (o repouso não o repete)', kinds(simulateDuty(sim, { duties: { '2026-07-19': F2('06:00', '12:00') }, dayLog: {}, ...C, unknown: { '2026-07-20': [U('SBYX', '06:00', '08:00')] } })), ['unc', ['unc:dayCode']]);
  eq('no próprio dia: dentro do voo que já lá está não muda nada', kinds(simulateDuty({ ...sim, duty_date: '2026-07-10', ...F2('05:00', '10:00') }, { duties: saved, dayLog: {}, ...C, unknown: { '2026-07-10': [u['2026-07-10'][0]] } })), ['ok', []]);
  const far = go([U('SBYX', '23:00', '23:30')], { ...sim, report_time: '05:00', block_on: '21:30' });
  eq('no próprio dia: um PSV já acima continua acima', [far.verdict, far.issues.some((i) => i.type === 'dayCode')], ['bad', false]);
  eq('no próprio dia: a importação não muda aqui', simulateDuty(sim, { duties: { '2026-07-20': F2('14:00', '20:00') }, dayLog: {}, ...C, scope: 'day', unknown: { '2026-07-20': [U('ADX', null, null)] } }).issues.some((i) => i.type === 'dayCode'), false);
  const say = (codes, lang) => issueText(go(codes).issues[0], lang, '2026-07-20');
  eq('no próprio dia: a frase', [say([U('SBYX', '06:00', '08:00')], 'pt'), say([U('SBYX', '06:00', '08:00'), U('ADX', null, null)], 'en')],
    ['código por conhecer nesse dia (SBYX, 06:00–08:00); se for um serviço, os limites mudam', 'unknown codes that day (SBYX, ADX); if they are duties, the limits change']);
}

// ── 9 · OS CÓDIGOS SEM HORAS (sessão Fable 5.2, 2026-12-24) ──
// Um evento com a forma de um código e SEM as duas horas (um dia inteiro com "RP 05:40" no texto; um evento com o início igual ao
// fim) pode ser um serviço como os outros. Antes não se situava no tempo e não entrava em conta nenhuma: os limites do ORO.FTL.210
// e o repouso davam por certo um período que podia ter mais um serviço. Conta com as duas pontas — no mínimo nada; no máximo o
// tempo que pode ter ocupado, pelas MESMAS convenções dos serviços conhecidos a que faltam horas (ditas no ecrã — a lei não dá um
// teto ao período de serviço, ORO.FTL.105(11)): sem horas → o dia inteiro (ORO.FTL.105(15): das 00:00 às 24:00); só com o início,
// ou com o fim igual ao início → até ao serviço seguinte ou 24 h depois.
{
  const Z = (code, start = null, end = null, more = {}) => ({ code, title: code, start, end, ...more });
  const hh = (t) => `${t.getDate()} ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
  const show = (xs) => xs.map((u) => [u.iso, u.code, u.loose, hh(u.start), hh(u.end)]);
  const D4 = '2026-07-04';
  // 9.1 · O tempo que cada um pode ter ocupado
  eq('sem horas: o dia inteiro', show(unknownLoose({ [D4]: [Z('ZZ')] })), [[D4, 'ZZ', 'noTimes', '4 00:00', '5 00:00']]);
  eq('início igual ao fim: 24 h a partir dessa hora', show(unknownLoose({ [D4]: [Z('QQ', '08:00', '08:00')] })), [[D4, 'QQ', 'noEnd', '4 08:00', '5 08:00']]);
  eq('só com o início: 24 h a partir dele', show(unknownLoose({ [D4]: [Z('ST', '21:00')] })), [[D4, 'ST', 'noEnd', '4 21:00', '5 21:00']]);
  eq('… ou até ao serviço seguinte da escala', show(unknownLoose({ [D4]: [Z('QQ', '08:00', '08:00')] }, { '2026-07-05': F('06:00', '10:00') }, { postFlightMin: 30 })), [[D4, 'QQ', 'noEnd', '4 08:00', '5 06:00']]);
  eq('… também no próprio dia', show(unknownLoose({ [D4]: [Z('QQ', '08:00', '08:00')] }, { [D4]: F('14:00', '18:00') }, { postFlightMin: 30 })), [[D4, 'QQ', 'noEnd', '4 08:00', '4 14:00']]);
  eq('só com o fim: o dia inteiro (o início não se sabe)', show(unknownLoose({ [D4]: [Z('EN', null, '17:00')] })), [[D4, 'EN', 'noTimes', '4 00:00', '5 00:00']]);
  eq('os que têm as duas horas não entram aqui', unknownLoose({ [D4]: [U('SBYX', '06:00', '14:00'), Z('TRN', '08:00', '08:00', { endISO: '2026-07-06' })] }), []);
  eq('sem códigos, ou com o dia mal escrito', [unknownLoose(null), unknownLoose({}), unknownLoose({ x: [Z('ZZ')] })], [[], [], []]);
  eq('todos juntos, pela hora (os que têm horas ficam exatos)', unknownMaybe({ [D4]: [Z('ZZ'), U('SBYX', '06:00', '14:00')] }).map((u) => [u.code, u.loose || null, hh(u.start), hh(u.end)]),
    [['ZZ', 'noTimes', '4 00:00', '5 00:00'], ['SBYX', null, '4 06:00', '4 14:00']]);
  eq('o que se situa com as duas horas continua igual (revisão 11)', unknownSpans({ [D4]: [Z('ZZ'), Z('QQ', '08:00', '08:00')] }), []);

  // 9.2 · ORO.FTL.210: o máximo por dia local
  const dm = (u, d = {}) => unknownDayMax(u, d, { postFlightMin: 30 });
  eq('210: num dia com um voo, só o que fica fora dele (05:00–10:30)', dm({ [D4]: [Z('ZZ')] }, { [D4]: F('05:00', '10:00') }), { [D4]: { min: 1110, codes: ['ZZ'], voo: 1110, loose: true } });
  eq('210: o início às 23:00 reparte-se pelos dois dias', dm({ [D4]: [Z('QQ', '23:00', '23:00')] }),
    { [D4]: { min: 60, codes: ['QQ'], voo: 60, spill: true, loose: true }, '2026-07-05': { min: 1380, codes: ['QQ'], voo: 1380, loose: true } });
  // O tempo não se conta duas vezes: dois eventos por cima um do outro ocupam, no máximo, a UNIÃO dos dois (um dia local tem 24 h).
  eq('210: um código com horas e outro sem horas no mesmo dia → 24 h, não 32 h', dm({ [D4]: [U('SBYX', '06:00', '14:00'), Z('ZZ')] }), { [D4]: { min: 1440, codes: ['ZZ', 'SBYX'], voo: 1440, loose: true } });   // os códigos pela hora a que podem começar
  eq('210: dois códigos sobrepostos (06–14 e 12–16) → 10 h, não 12 h', dm({ [D4]: [U('AA', '06:00', '14:00'), U('BB', '12:00', '16:00')] }), { [D4]: { min: 600, codes: ['AA', 'BB'], voo: 600 } });
  // (o escritório sem horas não é um voo; o código pode sê-lo: o tempo de voo possível é o do código)
  eq('210: um serviço sem horas e um código sem horas no mesmo dia → 24 h', dm({ [D4]: [Z('ZZ')] }, { [D4]: { kind: 'office', report_time: null, block_on: null, sectors: 0 } }), { [D4]: { min: 1440, codes: ['ZZ'], voo: 1440, miss: 1, loose: true } });
  // O que já é serviço tira-se em todos os dias de um evento de vários dias (29/6 08:00 → 3/7 17:00, com um voo a 2/7 das 05:00 às 10:30).
  eq('210: evento de vários dias com um voo num dos dias do meio', dm({ '2026-06-29': [Z('TRN4', '08:00', '17:00', { endISO: '2026-07-03' })] }, { '2026-07-02': F('05:00', '10:00') })['2026-07-02'], { min: 1110, codes: ['TRN4'], voo: 1110, spill: true });

  // 9.3 · O registo do dia e os períodos de 7, 14 e 28 dias
  const ten = (n) => { const o = {}; for (let d = 1; d <= n; d++) o[`2026-07-0${d}`] = { kind: 'flight', report_time: '06:00', block_on: '15:30', route: 'LIS-FNC-LIS', sectors: 2, flight_minutes: 300 }; return o; };   // 10 h de serviço cada
  const pick = (e) => e && [e.src, e.servicoMin, e.servicoMaxMin, e.vooMin, e.vooMaxMin, e.unkCodes, !!e.unkLoose];
  const log4 = reconcileDayLog(ten(4), {}, { ...C, unknown: { '2026-07-05': [Z('ZZ')] } });
  eq('o dia só com o código sem horas: 0 certo, até 24 h de serviço e de voo', pick(log4['2026-07-05']), ['unknown', 0, 1440, 0, 1440, ['ZZ'], true]);
  const w7 = (log, iso = '2026-07-05') => limitsAround(log, iso).find((w) => w.key === 'servico' && w.id === '7d');
  eq('7 dias: 40 h certas, até 64 h (máx. 60 h) → incerto, pelo código',
    ((w) => [!!w.over, !!w.uncertain, w.doneMin, w.doneMaxMin, w.unkCodes, w.unkDays, w.looseDays])(w7(log4)), [false, true, 2400, 3840, ['ZZ'], 1, 1]);
  const log3 = reconcileDayLog(ten(3), {}, { ...C, unknown: { '2026-07-05': [Z('ZZ')] } });
  eq('7 dias: 30 h certas, até 54 h → dentro, como antes', ((w) => [!!w.over, !!w.uncertain, w.doneMin])(w7(log3)), [false, false, 1800]);
  const ls = legalStatus({}, log4, at('2026-07-05', '12:00'));
  eq('"Dentro dos limites?" diz o período incerto', [ls.kind, ls.cat, ls.windowId, ls.doneMin, ls.doneMaxMin, ls.unkCodes, ls.looseDays], ['limitUncertain', 'servico', '7d', 2400, 3840, ['ZZ'], 1]);
  const dc = computeDutyTime(log4, at('2026-07-05', '12:00')).find((w) => w.id === '7d');
  eq('… e o período a contar de hoje também (os Números e o "Quanto me falta?")', [!!dc.uncertain, dc.doneMaxMin, dc.looseDays], [true, 3840, 1]);
  const legalIt = (log, unknown) => buildTodayItems({ ftlSnap: {}, dayLog: log, duties: ten(4), todayISO: '2026-07-06', now: at('2026-07-06', '12:00'), unknown }, 'pt').find((i) => i.id === 'legal');
  eq('a frase diz a convenção do código sem horas', legalIt(log4, { '2026-07-05': [Z('ZZ')] }).suggestion,
    'Nesse período há 1 dia com um código que a app não conhece (ZZ): se for serviço, conta para o limite (ORO.FTL.210) — no mínimo nada, no máximo a duração do evento. Sem as duas horas conta, no máximo, o dia inteiro, ou até ao serviço seguinte ou 24 h depois da hora que tem: é uma convenção da app — a lei não dá um teto ao período de serviço. Quem acrescenta o código é a CrewPact: avisa na Escala.');
  const logT = reconcileDayLog(ten(4), {}, { ...C, unknown: { '2026-07-05': [U('SBYX', '00:00', '23:00')] } });
  eq('… e com as horas todas fica como estava', legalIt(logT, { '2026-07-05': [U('SBYX', '00:00', '23:00')] }).suggestion,
    'Nesse período há 1 dia com um código que a app não conhece (SBYX): se for serviço, conta para o limite (ORO.FTL.210) — no mínimo nada, no máximo a duração do evento. Quem acrescenta o código é a CrewPact: avisa na Escala.');
  // O tempo de voo (pode ser um voo): 12 voos de 8 h 15 = 99 h; o código sem horas no dia 25 → até 123 h em 28 dias (máx. 100 h).
  const fl = {};
  for (let d = 1; d <= 23; d += 2) fl[`2026-07-${String(d).padStart(2, '0')}`] = { kind: 'flight', report_time: '06:00', block_on: '15:30', route: 'LIS-FNC-LIS', sectors: 2, flight_minutes: 495 };
  const v28 = limitsAround(reconcileDayLog(fl, {}, { ...C, unknown: { '2026-07-25': [Z('ZZ')] } }), '2026-07-25').find((w) => w.key === 'voo' && w.id === '28d');
  eq('voo em 28 dias: 99 h certas, até 123 h → incerto', [!!v28.over, !!v28.uncertain, v28.doneMin, v28.doneMaxMin, v28.unkCodes], [false, true, 5940, 7380, ['ZZ']]);

  // 9.4 · O repouso (ORO.FTL.235): certo e curto só em todas as leituras
  const A1 = { '2026-07-01': F('14:00', '20:00') }, B3 = { '2026-07-03': F('06:00', '10:00') };
  const rs = (duties, today, hm, unknown) => restStatus(duties, today, at(today, hm), { ...C, unknown });
  const r1 = rs({ ...A1, ...B3 }, '2026-07-02', '12:00', { '2026-07-02': [Z('ZZ')] });
  eq('um código sem horas no dia livre entre dois voos → incerto; o que se vê é o máximo', [r1.status, r1.kind, r1.actualMin, r1.unkCode, !!r1.unkLoose, !!r1.unkAtLeast, !!r1.unkExact], ['warn', 'unknownCode', 2010, 'ZZ', true, false, false]);
  eq('… sem o código era certo', rs({ ...A1, ...B3 }, '2026-07-02', '12:00', {}).status, 'ok');
  // Longe dos dois: 37 h 30 antes do dia do código e 32 h depois dele (um serviço de 24 h pode pedir até 28 h) → certo.
  const far = { '2026-07-01': F('06:00', '10:00'), '2026-07-05': F('08:00', '12:00') };
  eq('longe dos dois serviços → certo em todas as leituras', rs(far, '2026-07-04', '12:00', { '2026-07-03': [Z('ZZ')] }).status, 'ok');
  eq('… com o voo seguinte 20 h depois do dia do código → incerto', rs({ ...far, '2026-07-05': undefined, '2026-07-04': F('20:00', '23:00') }, '2026-07-04', '12:00', { '2026-07-03': [Z('ZZ')] }).status, 'warn');
  // Sem serviço seguinte, com o código à frente: se for um PSV, o repouso antes dele conta — e pode começar mais tarde: "pelo menos".
  const r2 = rs(A1, '2026-07-01', '21:00', { '2026-07-02': [Z('ZZ')] });
  eq('sem serviço seguinte: o repouso antes do código é "pelo menos"', [r2.status, r2.kind, r2.actualMin, !!r2.toCode, !!r2.unkAtLeast, !!r2.unkLoose], ['warn', 'unknownCode', 210, true, true, true]);
  eq('… e a frase diz "pelo menos"', restItem(r2, 'pt').answer, 'Incerto · pelo menos 3 h 30 antes do código ZZ');
  const r3 = rs(A1, '2026-07-01', '21:00', { '2026-07-02': [U('SBYX', '06:00', '14:00')] });
  eq('… com as horas é exato, como antes', [r3.actualMin, !!r3.unkAtLeast, restItem(r3, 'pt').answer], [570, false, 'Incerto · 9 h 30 antes do código SBYX']);
  // No próprio dia de um voo: pode ser um serviço colado antes dele, ou depois dele.
  const r4 = rs({ ...A1, ...B3 }, '2026-07-02', '12:00', { '2026-07-01': [Z('ZZ')] });
  eq('no dia do voo anterior → o repouso a seguir fica incerto', [r4.status, r4.kind, r4.unkCode], ['warn', 'unknownCode', 'ZZ']);

  // 9.5 · A recuperação e as noites seguidas: as três leituras também o veem — um serviço por dia (um evento de vários dias
  // contava só com as horas do 1.º dia: ponto (d) que as revisões de novembro deixaram por fechar).
  eq('lido como serviço: sem horas → o dia inteiro', withUnknownAs({}, { [D4]: [Z('ZZ')] }, 'office'),
    { [D4]: { kind: 'office', report_time: '00:00', block_on: '23:59', signOff: '23:59', sectors: 0, flight_minutes: 0, unknownCode: 'ZZ' } });
  const tr3 = withUnknownAs({}, { '2026-07-01': [Z('TRN', '08:00', '17:00', { endISO: '2026-07-03' })] }, 'office');
  eq('lido como serviço: um evento de 3 dias → um serviço em cada dia', Object.keys(tr3).map((k) => [k, tr3[k].report_time, tr3[k].block_on]), [['2026-07-01', '08:00', '00:00'], ['2026-07-02', '00:00', '23:59'], ['2026-07-03', '00:00', '17:00']]);
  eq('lido como serviço: com horas no mesmo dia fica como estava', withUnknownAs({}, { [D4]: [U('SBYX', '06:00', '14:00')] }, 'flight')[D4], { kind: 'flight', report_time: '06:00', block_on: '14:00', signOff: '14:00', sectors: 0, flight_minutes: 0, unknownCode: 'SBYX' });
  eq('lido como serviço: junta-se ao serviço que o dia já tem', ((x) => [x.kind, x.extra.length, x.extra[0].unknownCode])(withUnknownAs({ [D4]: F('05:00', '10:00') }, { [D4]: [Z('ZZ')] }, 'office', { postFlightMin: 30 })[D4]), ['flight', 1, 'ZZ']);
  // Voos de manhã de 1 a 6 e a 8 e 9, o código sem horas a 7. Lido como um PSV que ocupa o dia inteiro acaba tarde, e o voo das 06:00
  // do dia 8 começa cedo: a passagem de um para o outro pede uma noite local (CS FTL.1.235(a)(1)) → o aviso só existe nessa leitura:
  // incerto, com o código. (Antes o código sem horas não chegava aqui.)
  const run = {}; for (const d of [1, 2, 3, 4, 5, 6, 8, 9]) run[`2026-07-0${d}`] = F('06:00', '14:00');
  const recs = recoveryIssues(run, { ...C, unknown: { '2026-07-07': [Z('ZZ')] } });
  eq('recuperação: o que só uma leitura dá fica incerto, com o código sem horas', recs.map((x) => [x.type, x.date, !!x.uncertain, x.unkCode]), [['transitionNight', '2026-07-08', true, 'ZZ']]);
  eq('… sem o código não há aviso nenhum', recoveryIssues(run, { ...C }).length, 0);

  // 9.6 · A Simulação: o voo simulado no dia seguinte a um código sem horas
  const simR = simulateDuty({ duty_date: '2026-07-03', ...F('06:00', '10:00') }, { duties: A1, dayLog: {}, ...C, unknown: { '2026-07-02': [Z('ZZ')] } });
  eq('Simulação: o repouso antes do voo simulado fica incerto, com o código', [simR.verdict, simR.issues.filter((i) => i.unkCode === 'ZZ').map((i) => i.level)[0]], ['unc', 'unc']);
  eq('… sem o código, dentro', simulateDuty({ duty_date: '2026-07-03', ...F('06:00', '10:00') }, { duties: A1, dayLog: {}, ...C }).verdict, 'ok');
}

// ── 10 · O QUE FALTA PARA AS 900 H (Números, vista do ano, folha "Voo") ──
// ORO.FTL.210(b)(2): 900 h de tempo de voo por ano civil. A folha dizia "faltam N h" pelas horas certas, mesmo com um código que
// pode ser um voo: segue agora a regra dos outros períodos — se só o máximo possível passa o limite, incerto, com as duas pontas.
{
  const y = (certainH, extra = null, year = 2026) => ({ [`${year}-03-01`]: { src: 'duty', vooMin: certainH * 60, servicoMin: certainH * 60 }, ...(extra ? { [`${year}-05-10`]: extra } : {}) });
  const code = (min) => ({ src: 'unknown', servicoMin: 0, vooMin: 0, servicoMaxMin: min, vooMaxMin: min, unkMin: min, unkCodes: ['XQT'] });
  const pk = (w) => [!!w.over, !!w.uncertain, w.doneMin, w.uncertain ? w.doneMaxMin : null, w.headroomMin, w.limitMin, (w.unkCodes || []).join()];
  eq('ano: 890 h certas e um código de 12 h → incerto, até 902 h', pk(flightYearWindow(y(890, code(720)), 2026)), [false, true, 53400, 54120, 600, 54000, 'XQT']);
  eq('ano: 700 h certas e o mesmo código → faltam 200 h, como antes', pk(flightYearWindow(y(700, code(720)), 2026)), [false, false, 42000, null, 12000, 54000, '']);
  eq('ano: 901 h certas → excede (o certo vem antes do incerto)', pk(flightYearWindow(y(901, code(720)), 2026)), [true, false, 54060, null, 0, 54000, '']);
  eq('ano: sem códigos, o que falta é exato', pk(flightYearWindow(y(890), 2026)), [false, false, 53400, null, 600, 54000, '']);
  eq('ano: só conta o ano escolhido', pk(flightYearWindow({ ...y(890, code(720), 2025), ...y(100) }, 2026)), [false, false, 6000, null, 48000, 54000, '']);
  eq('ano: o código sem horas do motor chega aqui', ((log) => pk(flightYearWindow({ ...log, '2026-03-01': { src: 'duty', vooMin: 53400, servicoMin: 53400 } }, 2026)))(reconcileDayLog({}, {}, { ...C, unknown: { '2026-05-10': [{ code: 'ZZ', title: 'ZZ', start: null, end: null }] } })),
    [false, true, 53400, 54840, 600, 54000, 'ZZ']);
  eq('ano: o identificador e o rótulo são os do período do motor', ((w) => [w.id, w.key, w.limit])(flightYearWindow({}, 2026)), ['year', 'voo', 900]);
  // O motivo que a folha "Voo" escreve por baixo (a mesma frase da Simulação).
  const why = (log, lang) => issueText({ type: 'limitUnc', key: 'voo', id: 'year', ...flightYearWindow(log, 2026) }, lang);
  eq('ano: o motivo, com o código', [why(y(890, code(720)), 'pt'), why(y(890, code(720)), 'en')],
    ['voo 890 h a 902 h no ano civil (máx. 900 h): 1 dia com um código que a app não conhece (XQT)', 'flight 890 h to 902 h in the calendar year (max 900 h): 1 day with a code the app does not know (XQT)']);
  eq('ano: o motivo, com um código sem as duas horas', why({ ...y(890), '2026-05-10': { ...code(1440), unkCodes: ['ZZ'], unkLoose: true } }, 'pt'),
    'voo 890 h a 914 h no ano civil (máx. 900 h): 1 dia com um código que a app não conhece (ZZ) (sem as duas horas, o máximo é uma convenção: o dia inteiro, ou até ao serviço seguinte ou 24 h)');
}

// ── 11 · REVISÃO INDEPENDENTE DAS TRÊS CONTAS (2026-12-24): o motor ──
{
  const Z = (code, start = null, end = null, more = {}) => ({ code, title: code, start, end, ...more });
  const dm = (u, d = {}) => unknownDayMax(u, d, { postFlightMin: 30 });
  const D = '2026-07-05';
  // 11.1 · O TEMPO DE VOO NÃO É O SERVIÇO (ANO-1). Uma assistência no aeroporto, um escritório ou uma formação contam por inteiro
  // como serviço (ORO.FTL.225(c)) e têm 0 min de voo (ORO.FTL.105(13)): o código por cima pode ser o voo da chamada. Ao serviço
  // tira-se o que já é serviço; ao tempo de voo só o que já é um voo.
  const ASB = { kind: 'standby_airport', report_time: '06:00', block_on: '18:00', sectors: 0 };
  eq('voo ≠ serviço: por cima de uma assistência no aeroporto, o serviço só acresce fora dela; o voo, o código todo', dm({ [D]: [U('XQT', '06:00', '20:00')] }, { [D]: ASB })[D], { min: 120, codes: ['XQT'], voo: 840 });
  eq('voo ≠ serviço: todo dentro da assistência não acresce serviço, mas pode ser voo', dm({ [D]: [U('XQT', '06:30', '17:30')] }, { [D]: ASB })[D], { min: 0, codes: ['XQT'], voo: 660 });
  eq('voo ≠ serviço: escritório 00:00–16:00 e um código sem horas', dm({ [D]: [Z('ZZ')] }, { [D]: { kind: 'office', report_time: '00:00', block_on: '16:00', sectors: 0 } })[D], { min: 480, codes: ['ZZ'], voo: 1440, loose: true });
  eq('voo ≠ serviço: dentro de um VOO continua a não acrescer nada', dm({ [D]: [U('MEAL', '07:00', '07:30')] }, { [D]: F('05:00', '10:00') }), {});
  {
    const log = reconcileDayLog({ [D]: ASB }, { '2026-03-01': { src: 'duty', vooMin: 890 * 60, servicoMin: 890 * 60 } }, { ...C, unknown: { [D]: [U('XQT', '06:00', '20:00')] } });
    const w = flightYearWindow(log, 2026);
    eq('voo ≠ serviço: no ano, 890 h e o código por cima da assistência → incerto até 904 h (dizia "faltam 10 h")', [!!w.uncertain, w.doneMin, w.doneMaxMin, (w.unkCodes || []).join()], [true, 53400, 54240, 'XQT']);
    eq('voo ≠ serviço: o serviço desse dia só sobe as 2 h de fora da assistência', [log[D].servicoMin, log[D].servicoMaxMin, log[D].vooMaxMin], [720, 840, 840]);
    const in28 = reconcileDayLog({ [D]: ASB }, {}, { ...C, unknown: { [D]: [U('XQT', '06:30', '17:30')] } });
    eq('voo ≠ serviço: todo dentro da assistência, o dia fica com o código e sem máximo de serviço', [in28[D].unkCodes, in28[D].servicoMaxMin == null, in28[D].vooMaxMin], [['XQT'], true, 660]);
  }

  // 11.2 · UM DIA LOCAL TEM 24 H (M3; ORO.FTL.105(15)). O máximo do dia já trazia tempo que o código também ocupa (as horas das
  // 00:00 aos calços de um voo sem apresentação; a assistência em casa): somavam-se e o dia chegava a 38 h.
  {
    const noRep = { kind: 'flight', block_off: '14:00', block_on: '18:00', route: 'LIS-FNC-LIS', sectors: 2, flight_minutes: 240 };
    const one = (duty, unk, d = D) => reconcileDayLog({ [d]: duty }, {}, { ...C, unknown: unk ? { [d]: unk } : null })[d];
    const len = (d) => { const [y, m, dd] = d.split('-').map(Number); return Math.round((+new Date(y, m - 1, dd + 1) - +new Date(y, m - 1, dd)) / 60000); };
    eq('24 h: voo sem apresentação (até 18 h 30) e um código sem horas → no máximo o dia', [one(noRep).servicoMaxMin, one(noRep, [Z('ZZ')]).servicoMaxMin], [1110, len(D)]);
    eq('24 h: assistência em casa (25 %) e um código sem horas → no máximo o dia', one({ kind: 'standby_home', report_time: '06:00', block_on: '14:00', sectors: 0 }, [Z('ZZ')]).servicoMaxMin, len(D));
    const onlyMin = { kind: 'flight', route: 'LIS-FNC-LIS', sectors: 2, flight_minutes: 120 };
    eq('24 h: um máximo que já passa do dia (voo só com o tempo de voo) não cresce com o código', one(onlyMin, [Z('ZZ')]).servicoMaxMin, one(onlyMin).servicoMaxMin);
    eq('24 h: um código com horas num dia livre continua a somar por inteiro', one(F('05:00', '10:00'), [U('SBYX', '12:00', '20:00')]).servicoMaxMin, 330 + 480);
    eq('24 h: um serviço que passa a meia-noite leva a parte do dia seguinte por cima do teto', one(F('20:00', '03:00'), [Z('ZZ')]).servicoMaxMin, len(D) + 210);
    const dst = '2026-03-29';
    eq('24 h: na noite da mudança da hora o teto é o comprimento do dia', one(noRep, [Z('ZZ')], dst).servicoMaxMin, len(dst));
  }

  // 11.3 · A NOITE DA MUDANÇA DA HORA (M5): 24 h reais a partir das 08:00 de 28/3 acabam às 09:00 de 29/3 — lia-se "08:00–09:00", 1 h.
  {
    const svc = (iso, u, kind = 'flight') => { const w = withUnknownAs({}, { [iso]: [u] }, kind, {}); return Object.keys(w).sort().flatMap((k) => [w[k], ...(w[k].extra || [])].map((s) => [k, s.report_time, s.signOff])); };
    const mins = (rows) => rows.reduce((t, [, a, b]) => { const m = (x) => +x.slice(0, 2) * 60 + +x.slice(3); return t + ((m(b) - m(a) + 1440) % 1440 || 1440); }, 0);
    eq('mudança da hora: início igual ao fim a 28/3 → um dia inteiro (não 1 h)', svc('2026-03-28', Z('QQ', '08:00', '08:00')), [['2026-03-28', '08:00', '07:59']]);
    eq('… como numa semana normal', svc('2026-03-21', Z('QQ', '08:00', '08:00')), [['2026-03-21', '08:00', '07:59']]);
    eq('mudança da hora: um código de 28/3 08:00 a 29/3 08:30 não fica com 30 min', mins(svc('2026-03-28', Z('QQ', '08:00', '08:30', { endISO: '2026-03-29' }))) >= 23 * 60, true);
  }

  // 11.4 · A RECUPERAÇÃO COM CÓDIGOS (L2, M4/L6, N1 e o código encostado a um matinal).
  {
    const ctx = { base: 'LIS', postFlightMin: 30, disruptiveType: 'early' };
    const pick = (r, t) => r.filter((x) => x.type === t).map((x) => [x.date, !!x.uncertain, x.unkCode || null]);
    // L2: um código que CONTÉM um voo do mesmo dia. O repouso contava do fim do voo, como se o código não existisse.
    const d7 = { '2026-06-27': F('07:00', '10:00') };
    for (const d of ['01', '02', '03', '04', '05', '06', '07']) d7[`2026-07-${d}`] = F('07:00', '10:00');
    d7['2026-07-09'] = F('08:00', '12:00');
    eq('recuperação: sem códigos, a de 7 a 9/7 chega (sem aviso)', pick(recoveryIssues(d7, ctx), 'recovery168'), []);
    eq('recuperação: um código com horas depois do voo de 7/7 pode tirá-la', pick(recoveryIssues(d7, { ...ctx, unknown: { '2026-07-07': [U('ZZ', '16:00', '23:30')] } }), 'recovery168'), [['2026-07-09', true, 'ZZ']]);
    // (Lido como um serviço que começa ao fim de 7/7, o próprio código também já passa das 168 h: os dois avisos são incertos.)
    eq('recuperação: o mesmo código SEM horas também (dizia "ok": media do fim do voo)', pick(recoveryIssues(d7, { ...ctx, unknown: { '2026-07-07': [Z('ZZ')] } }), 'recovery168').sort(), [['2026-07-07', true, 'ZZ'], ['2026-07-09', true, 'ZZ']]);
    eq('recuperação: … e um código com horas que contém o voo (06:00–23:30)', pick(recoveryIssues(d7, { ...ctx, unknown: { '2026-07-07': [U('ZZ', '06:00', '23:30')] } }), 'recovery168'), [['2026-07-09', true, 'ZZ']]);
    // A assistência em casa cortada pela chamada NÃO muda: acaba quando o tripulante se apresenta (CS FTL.1.225(b)(5)).
    const sb = { '2026-06-25': F('08:00', '12:00'), '2026-07-02': { kind: 'standby_home', report_time: '06:00', block_on: '23:00', sectors: 0, extra: [F('08:00', '12:00')] }, '2026-07-04': F('08:00', '12:00') };
    eq('recuperação: a assistência em casa com a chamada pelo meio conta como antes', pick(recoveryIssues(sb, ctx), 'recovery168'), pick(recoveryIssues(sb, { ...ctx, unknown: { '2026-08-20': [Z('ZZ')] } }), 'recovery168'));
    // M4/L6: lido das 00:00 às 23:59 o código sem horas nunca era um INÍCIO MATINAL (CS FTL.1.235(a)(1)).
    const late = { '2026-07-04': F('16:00', '22:40', 'LIS-FNC-LIS'), '2026-07-08': F('10:00', '14:00') };
    eq('matinal: com o código às 05:30 há aviso', pick(recoveryIssues(late, { ...ctx, unknown: { '2026-07-05': [U('ZZ', '05:30', '13:00')] } }), 'transitionNight'), [['2026-07-05', true, 'ZZ']]);
    eq('matinal: sem horas também (pode começar cedo)', pick(recoveryIssues(late, { ...ctx, unknown: { '2026-07-05': [Z('ZZ')] } }), 'transitionNight'), [['2026-07-05', true, 'ZZ']]);
    // N1: um código sem horas pode ser um serviço que começa nesse dia e acaba no seguinte.
    const n1 = { '2026-06-27': F('10:00', '14:00') };
    for (const d of ['01', '02', '03', '04', '05']) n1[`2026-07-${d}`] = F('10:00', '13:30');
    n1['2026-07-08'] = F('14:00', '18:00'); n1['2026-07-09'] = F('14:00', '18:00');
    eq('recuperação: num dia livre, o código das 22:00 às 06:00 pode tirá-la', pick(recoveryIssues(n1, { ...ctx, unknown: { '2026-07-06': [U('ZZ', '22:00', '06:00')] } }), 'recovery168'), [['2026-07-08', true, 'ZZ']]);
    eq('recuperação: sem horas também (pode passar a meia-noite)', pick(recoveryIssues(n1, { ...ctx, unknown: { '2026-07-06': [Z('ZZ')] } }), 'recovery168'), [['2026-07-08', true, 'ZZ']]);
    // O código só com o início conta até ao serviço seguinte: os dois tocam-se — e a passagem para o matinal não se via.
    const touch = { '2026-07-08': F('05:30', '10:00') };
    eq('matinal: o código das 14:00 às 23:30 antes de um voo às 05:30', pick(recoveryIssues(touch, { ...ctx, unknown: { '2026-07-07': [U('QQ', '14:00', '23:30')] } }), 'transitionNight'), [['2026-07-08', true, 'QQ']]);
    eq('matinal: o mesmo código só com o início (encostado ao voo) também', pick(recoveryIssues(touch, { ...ctx, unknown: { '2026-07-07': [Z('QQ', '14:00', '14:00')] } }), 'transitionNight'), [['2026-07-08', true, 'QQ']]);
  }

  // 11.5 · AS 900 H: o que os testes da parte 10 não prendiam (ANO-3) e as duas razões no mesmo dia (ANO-2).
  {
    const big = (h, iso = '2026-03-01') => ({ [iso]: { src: 'duty', vooMin: h * 60, servicoMin: h * 60 } });
    const pk = (w) => [!!w.over, !!w.uncertain, w.doneMin, w.uncertain ? w.doneMaxMin : null, w.headroomMin, w.overMin];
    const rec = (duties, unknown, seed = {}) => reconcileDayLog(duties, seed, { ...C, unknown });
    const nye = rec({ '2026-12-31': { kind: 'flight', report_time: '21:00', block_off: '22:00', block_on: '02:00', route: 'LIS-FNC-LIS', sectors: 2, flight_minutes: 240 } }, null);
    eq('ano: um voo de 31/12 22:00 a 02:00 conta 2 h em cada ano', [flightYearWindow(nye, 2026).doneMin, flightYearWindow(nye, 2027).doneMin], [120, 120]);
    const nyc = rec({}, { '2026-12-31': [U('XQT', '22:00', '10:00')] }, big(899));
    eq('ano: 899 h e um código de 31/12 22:00 a 10:00 → 2026 incerto até 901 h; 2027 com nada certo', [pk(flightYearWindow(nyc, 2026)), flightYearWindow(nyc, 2027).doneMin], [[false, true, 53940, 54060, 60, 0], 0]);
    eq('ano: o máximo exatamente nas 900 h não é incerto (só acima)', pk(flightYearWindow(rec({}, { '2026-05-10': [U('XQT', '06:00', '16:00')] }, big(890)), 2026)), [false, false, 53400, null, 600, 0]);
    const late = rec({ '2026-12-31': { kind: 'flight', report_time: '21:30', block_off: '22:30', block_on: '04:00', route: 'LIS-FNC-LIS', sectors: 2, flight_minutes: 330 } }, null, big(899));
    eq('ano: 899 h e um voo de 31/12 22:30 a 04:00 → excede 30 min (só a parte de 2026)', pk(flightYearWindow(late, 2026)), [true, false, 54030, null, 0, 30]);
    const noHours = rec({ '2026-05-10': { kind: 'flight', route: 'LIS-FNC-LIS', sectors: 2 } }, null, big(890));
    const wm = flightYearWindow(noHours, 2026);
    eq('ano: 890 h e um voo sem horas → incerto até 914 h, pelas horas em falta', [pk(wm).slice(0, 4), wm.missDays, wm.unkDays], [[false, true, 53400, 54840], 1, 0]);
    {
      const ref = new Date(2026, 5, 15);
      const same = (log) => { const a = flightYearWindow(log, 2026), b = computeFlightTime(log, ref).find((p) => p.id === 'year'); return JSON.stringify(a) === JSON.stringify(b); };
      eq('ano: a folha "Voo" e os períodos do motor dão o mesmo', [same(nyc), same(noHours), same(big(890))], [true, true, true]);
    }
    // ANO-2: um voo sem horas e um código curto no mesmo dia. O que faz passar as 900 h é o voo a que faltam horas — dizem-se as duas.
    const both = rec({ '2026-05-10': { kind: 'flight', route: 'LIS-FNC-LIS', sectors: 2 } }, { '2026-05-10': [U('XQT', '06:00', '08:00')] }, big(890));
    const wb = flightYearWindow(both, 2026);
    eq('duas razões no mesmo dia: contam as duas', [wb.uncertain, wb.doneMaxMin, wb.unkDays, wb.missDays, wb.estDays], [true, 54840, 1, 1, 1]);
    eq('duas razões no mesmo dia: a frase diz as duas, e a convenção', issueText({ type: 'limitUnc', key: 'voo', id: 'year', ...wb }, 'pt'),
      'voo 890 h a 914 h no ano civil (máx. 900 h): 1 dia com um código que a app não conhece (XQT) e 1 dia com um serviço a que faltam horas (o máximo é uma convenção: até ao serviço seguinte ou 24 h, ou desde as 00:00)');
    // … e a conta do que sobra não perde um OUTRO dia sem hora de apresentação (2 dias com máximo, 1 por duas razões).
    eq('duas razões no mesmo dia: o resto não fica negativo nem esconde o outro dia', issueText({ type: 'limitUnc', key: 'servico', id: '7d', doneMin: 3000, doneMaxMin: 4000, estDays: 2, unkDays: 1, missDays: 1, bothDays: 1, unkCodes: ['XQT'] }, 'pt').endsWith('e serviços sem hora de apresentação'), true);
  }
}

// ── 12 · REVISÃO INDEPENDENTE DAS TRÊS CONTAS (2026-12-24): o repouso e as noites seguidas ──
{
  const Z = (code, start = null, end = null) => ({ code, title: code, start, end });
  const rs = (duties, today, ref, unknown) => restStatus(duties, today, ref, { ...C, unknown });
  const ans = (duties, today, ref, unknown, lang = 'pt') => restItem(rs(duties, today, ref, unknown), { status: 'ok', issues: [] }, lang).answer;
  const sug = (duties, today, ref, unknown, lang = 'pt') => restItem(rs(duties, today, ref, unknown), { status: 'ok', issues: [] }, lang).suggestion || '';
  // L1 · um código SEM HORAS no dia de um serviço que acaba nesse dia saía da conta (o "00:00" dele ficava antes desse fim): "Sim" falso.
  const l1 = { '2026-07-01': F('20:00', '03:00'), '2026-07-02': F('18:00', '01:00'), '2026-07-03': F('16:00', '20:00') };
  const r3 = at('2026-07-03', '03:00');
  eq('repouso: sem código, 14 h 30 chegam', ans(l1, '2026-07-03', r3, null), 'Sim · 14 h 30 antes do report');
  eq('repouso: um código das 10:00 às 17:00 antes do voo da véspera → incerto', ans(l1, '2026-07-03', r3, { '2026-07-02': [U('ZZ', '10:00', '17:00')] }), 'Incerto · 14 h 30 antes do report');
  eq('repouso: o mesmo código SEM horas também (dizia "Sim")', [ans(l1, '2026-07-03', r3, { '2026-07-02': [Z('ZZ')] }), !!rs(l1, '2026-07-03', r3, { '2026-07-02': [Z('ZZ')] }).unkGlued], ['Incerto · 14 h 30 antes do report', true]);
  eq('repouso: … e a frase não afirma que foi "logo antes": só se sabe o dia (L8)', /que pode ter sido logo antes do teu último serviço/.test(sug(l1, '2026-07-03', r3, { '2026-07-02': [Z('ZZ')] })), true);
  // L3 · abaixo do mínimo: com um código sem as duas horas media-se do fim MÁXIMO dele e dizia-se "Não" de certeza.
  const l3 = { '2026-07-01': F('08:00', '18:00'), '2026-07-02': F('06:00', '10:00') };
  const r1 = at('2026-07-01', '20:00');
  eq('abaixo do mínimo: sem código é "Não"', ans(l3, '2026-07-02', r1, null), 'Não · 11 h 30 (mín 12 h)');
  eq('abaixo do mínimo: com um código curto pelo meio é incerto (como já era)', ans(l3, '2026-07-02', r1, { '2026-07-01': [U('ZZ', '18:45', '19:15')] }), 'Incerto · no máximo 11 h 30 antes do report');
  eq('abaixo do mínimo: o mesmo código só com o início também (pode ter sido curto)', ans(l3, '2026-07-02', r1, { '2026-07-01': [Z('ZZ', '18:45', '18:45')] }), 'Incerto · no máximo 11 h 30 antes do report');
  eq('abaixo do mínimo: sem horas, na véspera, também', ans(l3, '2026-07-02', r1, { '2026-07-01': [Z('ZZ')] }), 'Incerto · no máximo 11 h 30 antes do report');
  eq('abaixo do mínimo: sem horas no próprio dia do voo das 06:00 continua "Não" (antes dele não cabem 10 h)', ans(l3, '2026-07-02', r1, { '2026-07-02': [Z('ZZ')] }), 'Não · 11 h 30 (mín 12 h)');
  // L4 / N2 · "pelo menos" só quando o INÍCIO não se sabe.
  const l4 = { '2026-07-01': F('08:00', '19:30') };
  const r21 = at('2026-07-01', '21:00');
  eq('até ao código: com as duas horas é exato', ans(l4, '2026-07-01', r21, { '2026-07-02': [U('ZZ', '03:00', '09:00')] }), 'Incerto · 7 h antes do código ZZ');
  eq('até ao código: só com o início também é exato (o que falta é o fim)', [ans(l4, '2026-07-01', r21, { '2026-07-02': [Z('ZZ', '03:00', '03:00')] }), ans(l4, '2026-07-01', r21, { '2026-07-02': [Z('ZZ', '03:00')] })], ['Incerto · 7 h antes do código ZZ', 'Incerto · 7 h antes do código ZZ']);
  eq('até ao código: sem horas é "pelo menos" (pode começar mais tarde nesse dia)', ans(l4, '2026-07-01', r21, { '2026-07-02': [Z('ZZ')] }), 'Incerto · pelo menos 4 h antes do código ZZ');
  const n2 = { '2026-07-01': F('08:00', '19:30'), '2026-07-02': { kind: 'flight', block_off: '04:00', route: 'LIS-FNC', sectors: 1 } };
  eq('até a um serviço só com a hora dos calços: "no máximo" (a apresentação vem antes)', ans(n2, '2026-07-01', r21, null), 'Incerto · no máximo 8 h antes do serviço de 02/07');
  // L5 · sem serviço seguinte: o código sem horas à frente desaparecia ("Sem dados suficientes").
  const l5 = { '2026-07-01': F('20:00', '03:00') };
  eq('sem seguinte: o código sem horas do dia em que o voo acaba não desaparece', [rs(l5, '2026-07-01', at('2026-07-01', '22:00'), { '2026-07-02': [Z('ZZ')] }).kind, ans(l5, '2026-07-01', at('2026-07-01', '22:00'), { '2026-07-02': [Z('ZZ')] })], ['unknownCode', 'Incerto · código ZZ de 02/07']);
  eq('sem seguinte: … nem depois da meia-noite desse dia', ans(l4, '2026-07-02', at('2026-07-02', '00:10'), { '2026-07-02': [Z('ZZ')] }), 'Incerto · pelo menos 4 h antes do código ZZ');
  eq('sem seguinte: quando o dia do código acaba, já não há nada à frente', rs(l4, '2026-07-03', at('2026-07-03', '00:10'), { '2026-07-02': [Z('ZZ')] }).kind, 'noNext');
  // N1 · sem serviço antes: o número contava das 24:00 do dia do código e dizia-se "pelo menos" — mas o código pode passar a meia-noite.
  const n1 = { '2026-07-03': F('10:00', '14:00') };
  const r23 = at('2026-07-02', '23:00');
  eq('sem horas antes do 1.º voo: não se dá um número como mínimo', ans(n1, '2026-07-03', r23, { '2026-07-02': [Z('ZZ')] }), 'Incerto · código ZZ de 02/07 antes do report');
  eq('… e diz-se a convenção', /Sem as duas horas, conta-se o tempo que pode ter ocupado/.test(sug(n1, '2026-07-03', r23, { '2026-07-02': [Z('ZZ')] })), true);
  eq('com as duas horas, o mínimo é o que é', ans(n1, '2026-07-03', r23, { '2026-07-02': [U('ZZ', '22:00', '06:00')] }), 'Incerto · pelo menos 4 h antes do report');
  eq('só com o início (vai até ao voo): sem número, em vez de "pelo menos 0 min"', ans(n1, '2026-07-03', r23, { '2026-07-02': [Z('ZZ', '22:00')] }), 'Incerto · código ZZ de 02/07 antes do report');
  eq('em inglês', ans(n1, '2026-07-03', r23, { '2026-07-02': [Z('ZZ')] }, 'en'), 'Uncertain · code ZZ on 02/07 before report');
  // A Simulação escreve a mesma dúvida sem o número.
  eq('Simulação: sem horas, a frase não dá o número', /pelo menos|no máximo/.test(issueText({ type: 'restBefore', status: 'unc', kind: 'unknownCode', actualMin: 600, unkCode: 'ZZ', unkIso: '2026-07-02', unkNoNum: true }, 'pt')), false);

  // L7 · noites seguidas: o código sem horas no dia do PSV noturno, ou no dia seguinte, era saltado.
  const baseOf = () => 'LIS';
  const opts = { postFlightMin: 30, isPilot: true };
  const N5 = { kind: 'flight', report_time: '21:30', block_on: '05:00', route: 'LIS-FNC-LIS-OPO-LIS-FAO', sectors: 5, flight_minutes: 300 };
  const lv = (unknown) => nightSectorIssues({ '2026-07-02': N5 }, '2026-07-02', opts, baseOf, (f) => f.iso === '2026-07-02', unknown).map((x) => [x.level, x.it.why || null, x.it.unkCode || null]);
  eq('noites seguidas: um código na madrugada do próprio dia → incerto', lv({ '2026-07-02': [U('ZZ', '00:30', '06:00')] }), [['unc', 'unknown', 'ZZ']]);
  eq('noites seguidas: sem horas no próprio dia também', lv({ '2026-07-02': [Z('ZZ')] }), [['unc', 'unknown', 'ZZ']]);
  eq('noites seguidas: sem horas no dia seguinte também (pode ser a noite a seguir)', lv({ '2026-07-03': [Z('ZZ')] }), [['unc', 'unknown', 'ZZ']]);
  eq('noites seguidas: um código de dia continua sem aviso', lv({ '2026-07-03': [U('ZZ', '14:00', '18:00')] }), []);
}

console.log(`\ncódigos novos (camada 2) — ${ok} passou, ${fail} falhou (${ok + fail} asserções)`);
if (fail) process.exit(1);
