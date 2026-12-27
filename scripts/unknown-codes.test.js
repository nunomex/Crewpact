/*
 * Golden da CAMADA 2 dos códigos que a app não conhece (sessão Fable 5.2, ponto 9, 2026-11-17): o MOTOR conta-os com as duas
 * pontas, sem nunca escolher ("a lei é que manda"). Um evento com horas e forma de código pode ser um serviço ou não ser nada:
 *   · ORO.FTL.210 — no mínimo nada, no máximo a duração do evento e as esperas que ele ligar (menos o que já conta como serviço);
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
    'Nesse período há 1 dia com um código que a app não conhece (SBYX): se for serviço, conta para o limite (ORO.FTL.210) — no mínimo nada, no máximo a duração do evento e as esperas que ele ligar. Quem acrescenta o código é a CrewPact: avisa na Escala.']);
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

// ── 3b · O repouso com DOIS OU MAIS códigos (sessão Fable 5.2, 2026-12-25: REP-1, REP-2/3, REP-4/5 e REP-8 da revisão) ──
// A regra é a de um código (secção 3), cada código lido POR SI: um não decide o outro, e acrescentar dúvida não tira dúvida.
{
  const pk = (r) => [r.status, r.kind || null, r.unkCode || null];
  const pv = (v) => [v.prevIso.slice(5), v.nextIso.slice(5), v.status, v.kind || null, v.unkCode || null, v.unkGlued ? 'colado' : v.unkPrev ? 'antes' : null];
  const need = (r) => [r.uncertain ? r.requiredLoMin : r.requiredMin, r.uncertain ? r.requiredHiMin : r.requiredMin, r.uncertain ? r.why : null, r.unkCode || null];
  // REP-1 · "Curto" só é certo se o for com CADA código sozinho. Voo até às 20:30, o seguinte às 07:30 (11 h de 12 h 30): curto sem códigos.
  // Com o AAA (21:00–21:30) como serviço à parte há 10 h depois dele → incerto (o caso S2 da secção 3). O BBB (23:00–23:30) não o desfaz.
  const S2 = { '2026-07-01': F('08:00', '20:00'), '2026-07-02': F('07:30', '10:00') };
  const now = at('2026-07-01', '21:00');
  const two = { '2026-07-01': [U('AAA', '21:00', '21:30'), U('BBB', '23:00', '23:30')] };
  eq('dois códigos, 10 h depois do 1.º → incerto (não "curto")', pk(restStatus(S2, '2026-07-01', now, { ...C, unknown: two })), ['warn', 'unknownCode', 'AAA']);
  eq('… só com o que acaba 8 h antes → curto', pk(restStatus(S2, '2026-07-01', now, { ...C, unknown: { '2026-07-01': [U('BBB', '23:00', '23:30')] } })).slice(0, 2), ['bad', null]);
  eq('… os dois a menos de 10 h → curto', pk(restStatus(S2, '2026-07-01', now, { ...C, unknown: { '2026-07-01': [U('AAA', '22:00', '22:30'), U('BBB', '23:00', '23:30')] } })).slice(0, 2), ['bad', null]);
  // O código que faz a dúvida é o que deixa mais repouso (o que acaba mais cedo), não o que começa primeiro.
  eq('… a dúvida tem o nome do código que acaba mais cedo', pk(restStatus(S2, '2026-07-01', now, { ...C, unknown: { '2026-07-01': [U('AAA', '20:45', '23:45'), U('BBB', '21:00', '21:30')] } })), ['warn', 'unknownCode', 'BBB']);
  eq('… as Estatísticas dizem o mesmo', restVerdicts(S2, { ...C, unknown: two }).map(pv), [['07-01', '07-02', 'unc', 'unknownCode', 'AAA', null]]);
  eq('… e a folha do serviço', pk(restAround(S2, (s, iso) => iso === '2026-07-02', { ...C, unknown: two }).before), ['unc', 'unknownCode', 'AAA']);

  // REP-2 · Antes do serviço anterior contam TODOS os códigos, não só o mais perto. Voo A a 4/7 06:00 (acaba às 14:00), voo B a 5/7 às 04:00
  // (14 h depois; o mínimo: 12 h). O XGND de 2/7 só tem a hora de início (08:00 — pode ter ido até às 08:00 de 3/7): se for um serviço, o
  // repouso antes de A pode ter sido reduzido e o de depois aumenta pela diferença (CS FTL.1.235(c)(3)) → incerto. O SBYX de 3/7 não o tapa.
  const A2 = { '2026-07-04': F('06:00', '13:30'), '2026-07-05': F('04:00', '09:00') };
  const x2 = { '2026-07-02': [U('XGND', '08:00', null)] }, s2 = { '2026-07-03': [U('SBYX', '09:00', '11:00')] }, b2 = { ...x2, ...s2 };
  const last = (d, u) => pv(restVerdicts(d, { ...C, unknown: u }).slice(-1)[0]);
  eq('antes do serviço: só o código longo → incerto', last(A2, x2), ['07-04', '07-05', 'unc', 'unknownCode', 'XGND', 'antes']);
  eq('… só o curto, 19 h antes → certo', last(A2, s2).slice(2, 4), ['ok', null]);
  eq('… os dois → incerto (o curto não tapa o longo)', last(A2, b2), ['07-04', '07-05', 'unc', 'unknownCode', 'XGND', 'antes']);
  // Só com o XGND: 28 h − 22 h = 6 h → 18 h. Os dois juntos NÃO são um só período: do início de um ao fim do outro são 27 h (08:00 de
  // 2/7 → 11:00 de 3/7), e a app nunca lê mais de 24 h como um só serviço (ver "a cadeia tem limite", mais abaixo) → o teto é o do XGND.
  eq('"Repouso até": só o longo → 12 h a 18 h', need(restUntilAfter(A2, '2026-07-04', { ...C, unknown: x2 })), [720, 1080, 'unknownCode', 'XGND']);
  eq('"Repouso até": os dois → 12 h a 18 h (nunca menos do que com um)', need(restUntilAfter(A2, '2026-07-04', { ...C, unknown: b2 })), [720, 1080, 'unknownCode', 'XGND']);
  // … e um código SEM HORAS atrás de outro com horas.
  const A3 = { '2026-12-09': F('15:00', '20:30'), '2026-12-10': F('19:00', '23:00') };   // 21:00 → 19:00 = 22 h
  const x3 = { '2026-12-08': [U('XGND', null, null)] }, s3 = { '2026-12-09': [U('SBYX', '01:00', '02:00')] };
  eq('sem horas, atrás de um com horas: só ele → incerto', last(A3, x3).slice(2, 6), ['unc', 'unknownCode', 'XGND', 'antes']);
  eq('… os dois → incerto', last(A3, { ...x3, ...s3 }).slice(2, 6), ['unc', 'unknownCode', 'XGND', 'antes']);

  // REP-3 · Um código COLADO antes do serviço não esconde o de trás. Voo A a 4/7 06:00 (acaba às 14:00), voo B a 5/7 às 09:00 (19 h depois).
  // SBYX colado (04:30–05:30): o período 04:30–14:00 pede no máximo 14 h + 4 h = 18 h → sozinho, certo. XGND a 2/7 10:00 sem fim (até 3/7
  // 10:00, 20 h antes de A): 28 h − 20 h = 8 h → teto de 20 h → sozinho, incerto. Os dois: incerto.
  const A4 = { '2026-07-04': F('06:00', '13:30'), '2026-07-05': F('09:00', '12:00') };
  const g4 = { '2026-07-04': [U('SBYX', '04:30', '05:30')] }, x4 = { '2026-07-02': [U('XGND', '10:00', null)] };
  eq('colado, sozinho, com 19 h → certo', last(A4, g4).slice(2, 4), ['ok', null]);
  eq('o de trás, sozinho → incerto', last(A4, x4).slice(2, 6), ['unc', 'unknownCode', 'XGND', 'antes']);
  // (Revisão independente, 2026-12-25.) Os dois JUNTOS pedem mais do que cada um: se o SBYX é o início do período de A, o repouso depois
  // do XGND acabou às 04:30 (18 h 30 de 28 h → faltaram 9 h 30) e o de depois de A aumenta por isso: 18 h + 9 h 30 = 27 h 30. O nome é o
  // do código colado (é ele que faz o período começar mais cedo).
  eq('colado + o de trás → incerto (o colado não esconde o de trás)', last(A4, { ...g4, ...x4 }).slice(2, 6), ['unc', 'unknownCode', 'SBYX', 'colado']);
  eq('"Repouso até": colado + o de trás → 12 h a 27 h 30', need(restUntilAfter(A4, '2026-07-04', { ...C, unknown: { ...g4, ...x4 } })), [720, 1650, 'unknownCode', 'SBYX']);
  // Dois códigos que podem ser o MESMO período e colam ao serviço: 00:00–06:00 e 09:00–10:00 antes de um voo das 19:00 às 23:00 (acaba às
  // 23:30). Cada um sozinho: certo com 20 h. Os dois: o período pode ter começado às 00:00 (23 h 30 → o mais que pede: 27 h 30) → incerto.
  const A5 = { '2026-07-01': F('19:00', '23:00'), '2026-07-02': F('19:30', '22:00') };
  const k1 = { '2026-07-01': [U('KA', '00:00', '06:00')] }, k2 = { '2026-07-01': [U('KB', '09:00', '10:00')] }, k12 = { '2026-07-01': [U('KA', '00:00', '06:00'), U('KB', '09:00', '10:00')] };
  eq('cadeia: o 1.º sozinho → certo', last(A5, k1).slice(2, 4), ['ok', null]);
  eq('cadeia: o 2.º sozinho → certo', last(A5, k2).slice(2, 4), ['ok', null]);
  eq('cadeia: os dois, com menos de 12 h entre eles → incerto, desde o 1.º', last(A5, k12).slice(2, 6), ['unc', 'unknownCode', 'KA', 'colado']);
  eq('cadeia: "Repouso até" → 12 h a 27 h 30', need(restUntilAfter(A5, '2026-07-01', { ...C, unknown: k12 })), [720, 1650, 'unknownCode', 'KA']);

  // REP-4 · O repouso até um código A SEGUIR mede-se com o que o código de ANTES pode pedir. Voo A a 1/7 06:00 (acaba às 14:00), voo B a 3/7.
  // BRF colado (00:30–05:00): o período pode ser 00:30–14:00 e pedir até 18 h. XQT a 2/7 às 03:00 (13 h depois de A): se for um PSV, antes
  // dele só houve 13 h → incerto. Cada um sozinho dá certo.
  const A6 = { '2026-07-01': F('06:00', '13:30'), '2026-07-03': F('06:00', '10:00') };
  const b6 = { '2026-07-01': [U('BRF', '00:30', '05:00')] }, q6 = { '2026-07-02': [U('XQT', '03:00', '09:00')] };
  eq('colado antes + outro a seguir: o colado sozinho → certo', last(A6, b6).slice(2, 4), ['ok', null]);
  eq('… o de a seguir sozinho → certo', last(A6, q6).slice(2, 4), ['ok', null]);
  eq('… os dois → incerto', last(A6, { ...b6, ...q6 }).slice(2, 5), ['unc', 'unknownCode', 'XQT']);
  // REP-5 · "Repouso até": o teto que o colado dá (14:00 + 18 h = 08:00 de 2/7) cai a meio do XQT (03:00–09:00) → sem teto.
  eq('"Repouso até": o colado sozinho → 12 h a 18 h', need(restUntilAfter(A6, '2026-07-01', { ...C, unknown: b6 })), [720, 1080, 'unknownCode', 'BRF']);
  eq('"Repouso até": com o XQT antes desse teto → sem teto', need(restUntilAfter(A6, '2026-07-01', { ...C, unknown: { ...b6, ...q6 } })), [720, null, 'unknownCode', 'XQT']);

  // REP-8 · Um código não esconde o buraco de sítio. Voo A LIS-FNC-LIS a 1/7 (acaba às 14:00); o seguinte parte do Porto a 3/7 e a viagem
  // LIS-OPO não está na escala: o mínimo é o do sítio onde começa o PSV seguinte → 10 h (ORO.FTL.235(b)) e sem teto. Um código antes de A,
  // ou depois, não muda isto: na leitura "o código não é nada" vale o buraco.
  const A8 = { '2026-07-01': F('06:00', '13:30'), '2026-07-03': F('08:00', '10:00', 'OPO-LIS', 1) };
  eq('buraco de sítio sem códigos → 10 h, sem teto', need(restUntilAfter(A8, '2026-07-01', C)), [600, null, 'placeGap', null]);
  eq('… com um código colado antes → o mesmo (o buraco manda)', need(restUntilAfter(A8, '2026-07-01', { ...C, unknown: { '2026-07-01': [U('PRE', '04:30', '05:30')] } })), [600, null, 'placeGap', null]);
  eq('… com um código a seguir → 10 h, sem teto, e o código (pode ser a viagem)', need(restUntilAfter(A8, '2026-07-01', { ...C, unknown: { '2026-07-01': [U('POS', '20:00', '21:00')] } })), [600, null, 'unknownCode', 'POS']);
  eq('… a folha do serviço diz o mesmo', (() => { const n = restAround(A8, (s, iso) => iso === '2026-07-01', { ...C, unknown: { '2026-07-01': [U('PRE', '04:30', '05:30')] } }).need; return [n.requiredLoMin, n.requiredHiMin, n.why]; })(), [600, null, 'placeGap']);

  // Um código que começa antes de o serviço anterior acabar e PASSA do fim dele também está "antes do bloco" (o conferidor por leituras,
  // 2026-12-25): antes ficava de fora — bastava o voo da véspera acabar depois de o código começar — e o repouso seguinte saía certo.
  // Voo da noite até às 02:30 de 2/7; código 02:00–04:30; voo às 15:00 (acaba às 21:00; o código acaba 10 h 30 antes: colado); voo
  // seguinte às 14:00 de 3/7 (17 h depois). Se o código for o início do período, são 19 h de serviço e o mais que pede são 23 h → incerto.
  const A9 = { '2026-07-01': F('20:00', '02:00'), '2026-07-02': F('15:00', '20:30'), '2026-07-03': F('14:00', '18:00') };
  eq('código por cima do fim do serviço da véspera, colado ao seguinte → incerto', last(A9, { '2026-07-02': [U('KS', '02:00', '04:30')] }).slice(2, 6), ['unc', 'unknownCode', 'KS', 'colado']);
  eq('… se acabar antes do fim desse serviço, não conta (o serviço está pelo meio)', last(A9, { '2026-07-02': [U('KS', '01:00', '02:15')] }).slice(2, 4), ['ok', null]);
  // … e em cadeia: 00:30–03:00 (passa do fim do voo da véspera) e 06:00–07:00, com 3 h entre eles; o voo das 15:00 acaba às 21:00 e o
  // seguinte é 19 h depois. Cada um sozinho: certo (18 h e 19 h de teto). Os dois: o período pode ter começado às 00:30 (20 h 30 → o
  // mais que pede: 24 h 30) → incerto.
  const A10 = { '2026-07-01': F('20:00', '02:00'), '2026-07-02': F('15:00', '20:30'), '2026-07-03': F('16:00', '22:00', 'LIS-MAD', 1) };
  const c1 = [U('KA', '00:30', '03:00')], c2 = [U('KB', '06:00', '07:00')];
  eq('cadeia por cima do fim da véspera: o 1.º sozinho → certo', last(A10, { '2026-07-02': c1 }).slice(2, 4), ['ok', null]);
  eq('… o 2.º sozinho → certo', last(A10, { '2026-07-02': c2 }).slice(2, 4), ['ok', null]);
  eq('… os dois → incerto, desde o 1.º', last(A10, { '2026-07-02': [...c1, ...c2] }).slice(2, 6), ['unc', 'unknownCode', 'KA', 'colado']);
}

// ── 3c · REVISÃO INDEPENDENTE do repouso com dois ou mais códigos (2026-12-25) ──
{
  const pk = (r) => [r.status, r.kind || null, r.unkCode || null];
  const pv = (v) => [v.prevIso.slice(5), v.nextIso.slice(5), v.status, v.kind || null, v.unkCode || v.unkWhy || null, v.unkGlued ? 'colado' : v.unkPrev ? 'antes' : null];
  const need = (r) => [r.uncertain ? r.requiredLoMin : r.requiredMin, r.uncertain ? r.requiredHiMin : r.requiredMin, r.uncertain ? r.why : null, r.unkCode || null];
  const last = (d, u) => pv(restVerdicts(d, { ...C, unknown: u }).slice(-1)[0]);
  const off = (on, rep = null) => ({ kind: 'office', report_time: rep, block_on: on, signOff: on, sectors: 0, flight_minutes: 0 });

  // 1 · UM ATRÁS E UM COLADO, JUNTOS. Voo A a 3/7 das 09:00 às 23:00 (prolongado: pede 18 h), voo B a 5/7 às 00:00 (25 h depois).
  // KA a 2/7 01:00–15:00 (acaba 18 h antes de A: sozinho não pede nada); KB a 3/7 03:00–04:00, colado (o período 03:00–23:00 = 20 h pede
  // no máximo 24 h: sozinho, certo). Os dois: se o KB é o início do período de A, o repouso depois do KA acabou às 03:00 — 12 h, e um
  // serviço de 14 h pode pedir 18 h: faltaram 6 h, um repouso reduzido (CS FTL.1.235(c)(1)) —, e o de depois de A aumenta pela
  // diferença ((c)(3)): 24 h + 6 h = 30 h → incerto. (Media-se o KA até ao voo e o KB só pelo período: nunca os dois juntos.)
  const d1 = { '2026-07-03': F('09:00', '22:30'), '2026-07-05': F('00:00', '05:00') };
  const ka = { '2026-07-02': [U('KA', '01:00', '15:00')] }, kb = { '2026-07-03': [U('KB', '03:00', '04:00')] };
  eq('um atrás + um colado: o de trás sozinho → certo', last(d1, ka).slice(2, 4), ['ok', null]);
  eq('… o colado sozinho → certo (25 h de 24 h)', [last(d1, kb).slice(2, 4), need(restUntilAfter(d1, '2026-07-03', { ...C, unknown: kb }))], [['ok', null], [1080, 1440, 'unknownCode', 'KB']]);
  eq('… os dois → incerto, pelo colado', last(d1, { ...ka, ...kb }).slice(2, 6), ['unc', 'unknownCode', 'KB', 'colado']);
  eq('… "Repouso até": 18 h a 30 h', need(restUntilAfter(d1, '2026-07-03', { ...C, unknown: { ...ka, ...kb } })), [1080, 1800, 'unknownCode', 'KB']);
  // … e com UM só código: o de trás é um serviço CONHECIDO (um escritório das 01:00 às 15:00, que pede 14 h). Com o KB como início do
  // período de A, o repouso depois do escritório foi de 12 h: faltaram 2 h → 24 h + 2 h = 26 h; houve 25 h → incerto (dava certo).
  const d1b = { '2026-07-02': off('15:00', '01:00'), ...d1 };
  eq('um serviço conhecido atrás + um código colado → incerto', last(d1b, kb).slice(2, 6), ['unc', 'unknownCode', 'KB', 'colado']);
  eq('… "Repouso até": 16 h a 26 h', need(restUntilAfter(d1b, '2026-07-03', { ...C, unknown: kb })), [960, 1560, 'unknownCode', 'KB']);
  eq('… sem o código: certo, 16 h', [last(d1b, {}).slice(2, 4), need(restUntilAfter(d1b, '2026-07-03', C))], [['ok', null], [960, 960, null, null]]);

  // 2 · A CADEIA TEM LIMITE. Vários códigos com menos de 12 h entre eles podem ser o MESMO período de serviço — mas só até 24 h do início
  // do 1.º ao fim do último: a app nunca lê mais de 24 h como um só serviço (um evento de mais de 24 h é um serviço por dia: auditoria
  // A-229, `perDay`). CONVENÇÃO. Sem limite, 9 dias seguidos com um código davam um "período" de 9 dias e um teto de 236 h 30 (até 10 dias
  // depois do voo), e a conta demorava segundos.
  // Voo a 12/7 das 08:00 às 16:30; o seguinte a 14/7 às 08:00 (39 h 30). Nos dias antes, um código de dia inteiro sem horas: só o da
  // véspera cola (00:00 de 11/7 → 16:30 de 12/7 = 40 h 30 → o mais que pede: 44 h 30). Com 3 dias ou mais junta-se o que o código de
  // dois dias antes pode ter deixado em falta (ponto 1: um serviço de 24 h a 9/7 pede até 28 h, e com o de 11/7 como início do período
  // só teve 24 h → mais 4 h: 48 h 30) — e fica por aí, sejam quantos forem os dias.
  const p2 = (n) => String(n).padStart(2, '0');
  const d2 = { '2026-07-01': F('08:00', '12:00'), '2026-07-12': F('08:00', '16:00'), '2026-07-14': F('08:00', '12:00'), '2026-07-20': F('08:00', '12:00') };
  const daysOf = (n, mk) => { const u = {}; for (let i = 0; i < n; i++) u[`2026-07-${p2(11 - i)}`] = mk(); return u; };
  const at14 = (u) => pv(restVerdicts(d2, { ...C, unknown: u }).find((x) => x.nextIso === '2026-07-14')).slice(2, 6);
  eq('dias seguidos com um código sem horas: o teto é o de um dia (44 h 30 com 1 ou 2 dias; 48 h 30 com 3, 5 ou 9)',
    [1, 2, 3, 5, 9].map((n) => need(restUntilAfter(d2, '2026-07-12', { ...C, unknown: daysOf(n, () => [U('LVX', null, null)]) }))[1]), [2670, 2670, 2910, 2910, 2910]);
  eq('… e o veredicto: incerto pelo código da véspera', [1, 9].map((n) => at14(daysOf(n, () => [U('LVX', null, null)]))), [['unc', 'unknownCode', 'LVX', 'colado'], ['unc', 'unknownCode', 'LVX', 'colado']]);
  // Um código das 07:00 às 20:00 em dias seguidos (13 h; 11 h entre eles): dois juntos seriam 37 h — não é um só período. Cada um por si:
  // o da véspera acaba 12 h antes do voo e pode pedir 18 h → faltaram 6 h → o teto de depois do voo é 12 h + 6 h = 18 h; houve 39 h 30.
  eq('dias seguidos com um código de 13 h: 12 h a 18 h, com 1, 2, 5 ou 9 dias',
    [1, 2, 5, 9].map((n) => need(restUntilAfter(d2, '2026-07-12', { ...C, unknown: daysOf(n, () => [U('CRSX', '07:00', '20:00')]) }))), [1, 2, 5, 9].map(() => [720, 1080, 'unknownCode', 'CRSX']));
  eq('… e o veredicto: certo (39 h 30 de 18 h)', [1, 9].map((n) => at14(daysOf(n, () => [U('CRSX', '07:00', '20:00')])).slice(0, 2)), [['ok', null], ['ok', null]]);
  // … a cadeia até 24 h continua: 20:00–23:00 e 01:00–04:00 (8 h do início ao fim) antes de um voo das 08:00 às 16:30 → um período das
  // 20:00 às 16:30 (20 h 30 → o mais que pede: 24 h 30).
  const d2c = { '2026-07-12': F('08:00', '16:00'), '2026-07-14': F('08:00', '12:00') };
  eq('cadeia de 8 h colada ao voo → 12 h a 24 h 30, desde o 1.º', need(restUntilAfter(d2c, '2026-07-12', { ...C, unknown: { '2026-07-11': [U('KA', '20:00', '23:00')], '2026-07-12': [U('KB', '01:00', '04:00')] } })), [720, 1470, 'unknownCode', 'KA']);
  // O TEMPO: um ano de códigos (dois por dia) antes do voo. Demorava 44 s; fica em milésimos (o limite aqui é largo: 5 s).
  { const u = {}; for (let i = 1; i <= 360; i++) { const x = new Date(2026, 6, 12 - i, 12); u[`${x.getFullYear()}-${p2(x.getMonth() + 1)}-${p2(x.getDate())}`] = [U('A', '06:00', '12:00'), U('B', '18:00', '22:00')]; }
    const t0 = Date.now(); restUntilAfter(d2c, '2026-07-12', { ...C, unknown: u }); restVerdicts(d2c, { ...C, unknown: u });
    eq('um ano de códigos antes do voo: a conta não demora', Date.now() - t0 < 5000, true); }

  // 3 · UM SERVIÇO SEM HORA DE INÍCIO NÃO ESCONDE UM CÓDIGO. Voo até às 20:30 de 1/7; a 2/7 um escritório só com o fim (15:00) e o código
  // XQT das 02:00 às 08:00; voo a 4/7. Se o XQT for um PSV, antes dele só houve 5 h 30 → incerto. Só se olhava para o 1.º evento (o
  // escritório, que conta desde as 00:00 e não é um PSV), e o XQT fundia-se com ele sem ser visto → saía certo.
  const D3 = { '2026-07-01': F('08:00', '20:00'), '2026-07-02': off('15:00'), '2026-07-04': F('10:00', '14:00') }, x3 = { '2026-07-02': [U('XQT', '02:00', '08:00')] };
  const D30 = { '2026-07-01': D3['2026-07-01'], '2026-07-04': D3['2026-07-04'] };
  eq('código 5 h 30 depois do voo, sozinho → incerto', last(D30, x3).slice(2, 5), ['unc', 'unknownCode', 'XQT']);
  eq('… só o escritório sem hora de início → certo', last(D3, {}).slice(2, 4), ['ok', null]);
  eq('… os dois → incerto, pelo código (o escritório não o esconde)', last(D3, x3).slice(2, 5), ['unc', 'unknownCode', 'XQT']);

  // 4 · UM SERVIÇO CERTO É UM CHÃO COMUM A TODAS AS LEITURAS. Voo até às 20:30 e, no mesmo dia, um escritório só com o fim (23:30); voo às
  // 07:30 (8 h depois do escritório): curto. O código AAA (21:00–21:30) não o desfaz — "o que deixa mais repouso" só vale entre códigos:
  // o escritório é certo, e o repouso nunca conta de antes do fim dele. (O REP-1 media só do código, e o "Não" passava a incerto.)
  const S4 = { '2026-07-01': { ...F('08:00', '20:00'), extra: [off('23:30')] }, '2026-07-02': F('07:30', '10:00') };
  eq('curto com um serviço certo até às 23:30: sem códigos → curto', last(S4, {}).slice(2, 4), ['bad', null]);
  eq('… com um código antes desse fim → continua curto', last(S4, { '2026-07-01': [U('AAA', '21:00', '21:30')] }).slice(2, 4), ['bad', null]);
  eq('… o Início diz o mesmo', pk(restStatus(S4, '2026-07-01', at('2026-07-01', '23:45'), { ...C, unknown: { '2026-07-01': [U('AAA', '21:00', '21:30')] } })).slice(0, 2), ['bad', null]);
  // … e um serviço conhecido SEM HORAS lê-se como um código sem horas: pode ter sido antes do fim do voo (mede-se do início dele, não
  // do fim máximo). Voo até às 20:30, o seguinte às 07:30 (11 h de 12 h 30): com um código sem horas no dia já era incerto; com um
  // escritório sem horas dava "Não" de certeza.
  const S4b = { '2026-07-01': F('08:00', '20:00'), '2026-07-02': F('07:30', '10:00') };
  eq('curto + um código sem horas no dia → incerto', last(S4b, { '2026-07-01': [U('ZZ', null, null)] }).slice(2, 5), ['unc', 'unknownCode', 'ZZ']);
  eq('curto + um serviço conhecido sem horas no dia → incerto também', last({ ...S4b, '2026-07-01': { ...S4b['2026-07-01'], extra: [off(null)] } }, {}).slice(2, 5), ['unc', 'unknownCode', 'noTimes']);

  // 6 · O BURACO DE SÍTIO MANDA EM TODAS AS VISTAS (o REP-8 tinha ficado só no "Repouso até"). Voo LIS-FNC-LIS a 1/7 (acaba às 14:00); o
  // seguinte parte do Porto às 05:00 de 2/7 e a viagem não está na escala. Um código de ANTES do voo (colado, ou atrás) só mexe no teto,
  // e com o buraco já não há teto: o motivo é o buraco, e os 15 h são "no máximo". Um código a seguir pode ser a viagem: o motivo é ele.
  const G6 = { '2026-07-01': F('06:00', '13:30'), '2026-07-02': F('05:00', '10:00', 'OPO-LIS', 1) };
  const pre = { '2026-07-01': [U('PRE', '00:30', '05:30')] }, ant = { '2026-06-30': [U('ANT', '02:00', '16:00')] }, pos = { '2026-07-01': [U('POS', '20:00', '21:00')] };
  const now6 = at('2026-07-01', '15:00');
  const views = (u) => { const cx = { ...C, unknown: u }, r = restStatus(G6, '2026-07-01', now6, cx), a = restAround(G6, (s, iso) => iso === '2026-07-01', cx);
    return [last(G6, u).slice(2, 5), [r.kind || null, r.unkCode || null], [a.after.kind || null, a.after.unkCode || null], need(restUntilAfter(G6, '2026-07-01', cx)).slice(2), restItem(r, { status: 'ok', issues: [] }, 'pt').answer]; };
  const gapAll = [['unc', 'placeGap', null], ['placeGap', null], ['placeGap', null], ['placeGap', null], 'Incerto · no máximo 15 h antes do report'];
  eq('buraco de sítio sem códigos: as quatro vistas e o texto', views({}), gapAll);
  eq('… com um código colado antes: o mesmo', views(pre), gapAll);
  eq('… com um código atrás: o mesmo', views(ant), gapAll);
  eq('… com um código a seguir: o motivo é ele, e os 15 h continuam a ser "no máximo"', views(pos), [['unc', 'unknownCode', 'POS'], ['unknownCode', 'POS'], ['unknownCode', 'POS'], ['unknownCode', 'POS'], 'Incerto · no máximo 15 h antes do report']);
}

// ── 3d · O QUE O CONFERIDOR POR LEITURAS AINDA ENCONTRAVA (sessão Fable 5.2, 2026-12-25) ──
{
  const off = (rep, on) => ({ kind: 'office', report_time: rep, block_on: on, signOff: on, sectors: 0, flight_minutes: 0, route: '' });
  const pv = (v) => (v ? [v.status, v.kind || null, v.actualMin, v.unkCode || null, v.unkAfter ? 'depois' : v.unkGlued ? 'colado' : v.unkPrev ? 'antes' : null] : null);
  const pairOf = (d, u, next) => pv(restVerdicts(d, { ...C, unknown: u }).find((v) => v.nextIso === next));

  // E · UM CÓDIGO LOGO DEPOIS DE UM SERVIÇO EM TERRA. Voo a 1/7 até às 21:00; escritório a 2/7 das 06:00 às 10:00 (9 h depois). Antes de
  // um escritório a lei não fixa mínimo (ORO.FTL.235(a)/(b): "antes de um PSV") — mas um código no MESMO dia, sem repouso pelo meio, pode
  // ser um voo: não há período de repouso entre os dois, e o repouso antes desse PSV é o de antes do escritório (9 h de 12 h). A app dizia
  // "sem mínimo"; numa leitura sai curto → incerto. O repouso que houve é exato (9 h): o que não se sabe é se há um mínimo.
  const dE = { '2026-07-01': F('15:00', '20:30'), '2026-07-02': off('06:00', '10:00') };
  eq('E: escritório 9 h depois do voo, sem códigos → sem mínimo', restAround(dE, (s, iso) => iso === '2026-07-02', C).before.status, 'na');
  eq('E: … com um código 30 min depois do escritório → incerto, exato', pairOf(dE, { '2026-07-02': [U('KE', '10:30', '12:30')] }, '2026-07-02'), ['unc', 'unknownCode', 540, 'KE', 'depois']);
  // (Revisão independente, 2026-12-25, R11.) Um código INTEIRO dentro do escritório não é uma leitura (ftl/unknownCodes.js): esse tempo já é serviço.
  eq('E: … com o código DENTRO do escritório → sem mínimo, como sem códigos', pairOf(dE, { '2026-07-02': [U('KE', '08:00', '09:00')] }, '2026-07-02'), null);
  eq('E: … e com o código a passar do fim do escritório → incerto', pairOf(dE, { '2026-07-02': [U('KE', '09:30', '11:00')] }, '2026-07-02'), ['unc', 'unknownCode', 540, 'KE', 'depois']);
  eq('E: … as outras vistas dizem o mesmo', [pv(restAround(dE, (s, iso) => iso === '2026-07-02', { ...C, unknown: { '2026-07-02': [U('KE', '10:30', '12:30')] } }).before).slice(0, 2),
    pv(restAround(dE, (s, iso) => iso === '2026-07-01', { ...C, unknown: { '2026-07-02': [U('KE', '10:30', '12:30')] } }).after).slice(0, 2),
    restStatus(dE, '2026-07-01', at('2026-07-01', '22:00'), { ...C, unknown: { '2026-07-02': [U('KE', '10:30', '12:30')] } }).status], [['unc', 'unknownCode'], ['unc', 'unknownCode'], 'warn']);
  eq('E: … e a frase do Início', restItem(restStatus(dE, '2026-07-01', at('2026-07-01', '22:00'), { ...C, unknown: { '2026-07-02': [U('KE', '10:30', '12:30')] } }), { status: 'ok', issues: [] }, 'pt').answer, 'Incerto · 9 h antes do report');
  // Com o repouso mínimo do voo já cumprido antes do escritório (13 h de 12 h), o código não muda nada.
  const dE2 = { '2026-07-01': F('15:00', '20:30'), '2026-07-02': off('10:00', '14:00') };
  eq('E: 13 h antes do escritório → sem mínimo, com ou sem o código', pairOf(dE2, { '2026-07-02': [U('KE', '14:30', '16:30')] }, '2026-07-02'), null);
  // O código só no dia seguinte, ou no mesmo dia mas 12 h ou mais depois do escritório (o mínimo que ele pede): há um repouso pelo meio.
  eq('E: o código no dia seguinte → sem mínimo', pairOf(dE, { '2026-07-03': [U('KE', '01:00', '03:00')] }, '2026-07-02'), null);
  eq('E: o código 13 h depois do escritório → sem mínimo', pairOf(dE, { '2026-07-02': [U('KE', '23:00', '23:30')] }, '2026-07-02'), null);

  // C · O REPOUSO REDUZIDO UM SERVIÇO MAIS ATRÁS (o REP-6 da revisão). Voo S a 4/7 das 08:00 às 20:30 (12 h 30); voo A a 5/7 das 12:00 às
  // 22:00, 15 h 30 depois (chega: pede 12 h 30). Depois de A: 12 h, certo. Com um código das 03:00 às 04:00 de 4/7, colado antes de S: se
  // for o início do período de S (03:00–20:30 = 17 h 30, que pode pedir até 17 h 30 + 4 h = 21 h 30), as 15 h 30 antes de A podem ter
  // sido um repouso reduzido (CS FTL.1.235(c)(1)), e o repouso depois de A "is extended by the difference" ((c)(3)): 12 h + 6 h = 18 h.
  // A app dava 12 h como certo; numa leitura sai mais → 12 h a 18 h, incerto.
  const need = (r) => [r.uncertain ? r.requiredLoMin : r.requiredMin, r.uncertain ? r.requiredHiMin : r.requiredMin, r.uncertain ? r.why : null, r.unkCode || null, r.unkPrev ? 'antes' : r.unkGlued ? 'colado' : null];
  const dC = { '2026-07-04': F('08:00', '20:00'), '2026-07-05': F('12:00', '21:30', 'LIS-LGW-LIS') };
  const kC = { '2026-07-04': [U('KC', '03:00', '04:00')] };
  eq('C: sem códigos → 12 h depois de A, certo', need(restUntilAfter(dC, '2026-07-05', C)), [720, 720, null, null, null]);
  eq('C: código colado antes do serviço ANTERIOR → 12 h a 18 h', need(restUntilAfter(dC, '2026-07-05', { ...C, unknown: kC })), [720, 1080, 'unknownCode', 'KC', 'antes']);
  eq('C: … a Simulação diz o mesmo', need(restAround(dC, (s, iso) => iso === '2026-07-05', { ...C, unknown: kC }).need), [720, 1080, 'unknownCode', 'KC', 'antes']);
  // … e o par seguinte: 14 h depois de A → incerto (de 12 h a 18 h); 18 h 30 depois → certo.
  eq('C: … o voo 14 h depois de A → incerto, pelo código', pairOf({ ...dC, '2026-07-06': F('12:00', '16:00') }, kC, '2026-07-06'), ['unc', 'unknownCode', 840, 'KC', 'antes']);
  eq('C: … o voo 18 h 30 depois de A → certo', pairOf({ ...dC, '2026-07-06': F('16:30', '20:00') }, kC, '2026-07-06').slice(0, 2), ['ok', null]);
  // Com o repouso antes de A já acima do mais que o período com o código podia pedir (21 h 30), nada muda.
  const dC2 = { '2026-07-04': F('08:00', '20:00'), '2026-07-05': F('18:30', '22:00', 'LIS-OPO-LIS') };
  eq('C: 22 h antes de A → 12 h depois de A, certo', need(restUntilAfter(dC2, '2026-07-05', { ...C, unknown: kC })), [720, 720, null, null, null]);

  // D · DEPOIS DE UMA ASSISTÊNCIA EM CASA, num dia só dela. O mínimo a seguir é o piso (12 h) ou o do último serviço verdadeiro (a app não
  // escolhe: CS FTL.1.225(b)(4), EASA FAQ 47630): voo a 3/7 das 08:00 às 20:30 (12 h 30), assistência a 4/7 das 06:00 às 14:00 → 12 h a
  // 12 h 30. Com um código das 01:00 às 02:00 de 3/7, colado antes do voo: se for o início do período dele (01:00–20:30 = 19 h 30), essa
  // leitura mede-se por 19 h 30, mais as 4 h de um prolongamento → 12 h a 23 h 30. A app dava 12 h 30 de teto.
  const sbh = (rep, on) => ({ kind: 'standby_home', report_time: rep, block_on: on, signOff: on, sectors: 0, flight_minutes: 0, route: '' });
  const dD = { '2026-07-03': F('08:00', '20:00'), '2026-07-04': sbh('06:00', '14:00') };
  const kD = { '2026-07-03': [U('KD', '01:00', '02:00')] };
  eq('D: sem códigos → 12 h a 12 h 30 (a leitura da assistência)', need(restUntilAfter(dD, '2026-07-04', C)).slice(0, 3), [720, 750, 'standbyHome']);
  eq('D: código colado antes do último voo → 12 h a 23 h 30', need(restUntilAfter(dD, '2026-07-04', { ...C, unknown: kD })), [720, 1410, 'unknownCode', 'KD', 'colado']);
  eq('D: … o voo 18 h depois da assistência → incerto, pelo código', pairOf({ ...dD, '2026-07-05': F('08:00', '12:00') }, kD, '2026-07-05'), ['unc', 'unknownCode', 1080, 'KD', 'colado']);
  eq('D: … e 24 h depois → certo', pairOf({ ...dD, '2026-07-05': F('14:00', '18:00') }, kD, '2026-07-05').slice(0, 2), ['ok', null]);
  // Sem o código, 15 h 30 entre o voo e a assistência já cumprem o mínimo do voo (chega o piso, certo); com ele deixam de chegar.
  const dD2 = { '2026-07-03': F('08:00', '20:00'), '2026-07-04': sbh('12:00', '18:00') };
  eq('D: 15 h 30 antes da assistência, sem códigos → 12 h, certo', need(restUntilAfter(dD2, '2026-07-04', C)), [720, 720, null, null, null]);
  eq('D: … com o código → 12 h a 23 h 30', need(restUntilAfter(dD2, '2026-07-04', { ...C, unknown: kD })), [720, 1410, 'unknownCode', 'KD', 'colado']);
  // … e com um repouso acima do mais que o período com o código pode pedir antes da assistência, nada muda.
  const dD3 = { '2026-07-03': F('08:00', '20:00'), '2026-07-05': sbh('06:00', '14:00') };
  eq('D: 33 h 30 antes da assistência → 12 h, certo', need(restUntilAfter(dD3, '2026-07-05', { ...C, unknown: kD })), [720, 720, null, null, null]);

  // B · O SÍTIO EM DÚVIDA. O piso do repouso é do sítio onde COMEÇA o PSV seguinte: 12 h na base, 10 h fora (ORO.FTL.235(a)(1)/(b)). Um
  // serviço em terra sem rota fica onde o último voo deixou o tripulante: voo LIS–MAD a 2/7 (chega às 22:00), escritório a 4/7 das 09:00
  // às 17:00 → fora da base, 10 h. Com um código das 23:00 às 23:30 de 2/7 pelo meio: se for um voo (de regresso, por exemplo), o
  // escritório pode ser na base → 12 h. A app dava 10 h como certo; fica 10 h a 12 h. E ao contrário (MAD–LIS, 12 h): 10 h a 12 h.
  const needB = (r) => [r.uncertain ? r.requiredLoMin : r.requiredMin, r.uncertain ? r.requiredHiMin : r.requiredMin, r.uncertain ? r.why : null, r.unkCode || null, r.unkPlace ? 'sítio' : null];
  const dB = { '2026-07-02': F('16:00', '22:00', 'LIS-MAD', 1), '2026-07-04': off('09:00', '17:00') };
  const kB = { '2026-07-02': [U('KB', '23:00', '23:30')] };
  eq('B: sem códigos → fora da base, 10 h, certo', needB(restUntilAfter(dB, '2026-07-04', C)), [600, 600, null, null, null]);
  eq('B: um código depois do voo e antes do escritório → 10 h a 12 h', needB(restUntilAfter(dB, '2026-07-04', { ...C, unknown: kB })), [600, 720, 'unknownCode', 'KB', 'sítio']);
  const dB2 = { '2026-07-01': F('06:00', '10:00', 'LIS-MAD', 1), '2026-07-02': F('09:00', '12:00', 'MAD-LIS', 1), '2026-07-04': off('09:00', '17:00') };
  eq('B: chega à base, sem códigos → 12 h, certo', needB(restUntilAfter(dB2, '2026-07-04', C)), [720, 720, null, null, null]);
  eq('B: … com um código pelo meio → 10 h a 12 h', needB(restUntilAfter(dB2, '2026-07-04', { ...C, unknown: { '2026-07-02': [U('KB', '15:00', '16:00')] } })), [600, 720, 'unknownCode', 'KB', 'sítio']);
  // O serviço seguinte tem rota: é ele que diz onde começa o PSV (se não bate com a última chegada, é o aviso da viagem em falta).
  eq('B: o voo seguinte parte de MAD → 10 h, certo, com ou sem o código', needB(restUntilAfter({ ...dB, '2026-07-05': F('09:00', '12:00', 'MAD-LIS', 1) }, '2026-07-04', { ...C, unknown: kB })), [600, 600, null, null, null]);
  // Um código ANTES do voo que dá o sítio não o põe em dúvida.
  eq('B: o código antes do voo → 10 h, certo', needB(restUntilAfter(dB, '2026-07-04', { ...C, unknown: { '2026-06-30': [U('KB', '10:00', '11:00')] } })), [600, 600, null, null, null]);
  // O par: serviço em terra fora da base, assistência no aeroporto 11 h depois. Sem códigos chega (10 h); com o código, 10 h a 12 h.
  const sba = (rep, on) => ({ kind: 'standby_airport', report_time: rep, block_on: on, signOff: on, sectors: 0, flight_minutes: 0, route: '' });
  const dB3 = { ...dB, '2026-07-05': sba('04:00', '10:00') };
  eq('B: o par sem códigos → certo', pairOf(dB3, {}, '2026-07-05').slice(0, 2), ['ok', null]);
  eq('B: … com o código → incerto, o repouso é exato', [pairOf(dB3, kB, '2026-07-05').slice(0, 4), restVerdicts(dB3, { ...C, unknown: kB }).find((v) => v.nextIso === '2026-07-05').unkPlace], [['unc', 'unknownCode', 660, 'KB'], true]);

  // F · UM CÓDIGO DURANTE A ASSISTÊNCIA EM CASA. Assistência a 3/7 das 06:00 às 14:00; código das 10:00 às 12:00. Se o código é o serviço da
  // chamada, a assistência acabou quando ele começou ("standby ceases when the crew member reports", CS FTL.1.225(b)(5)) e o repouso
  // conta do fim DELE (ORO.FTL.105(21): livre de serviço, assistência e reserva): às 12:00, não às 14:00. A app ignorava o código.
  const untilOf = (r) => [r.uncertain ? r.why : null, r.unkCode || null, r.untilLoMs != null ? new Date(r.untilLoMs).getHours() : new Date(r.untilMs).getHours(), r.uncertain ? (r.untilHiMs != null ? new Date(r.untilHiMs).getHours() : null) : new Date(r.untilMs).getHours()];
  const dF = { '2026-07-03': sbh('06:00', '14:00') };
  const kF = { '2026-07-03': [U('KF', '10:00', '12:00')] };
  eq('F: sem códigos → repouso até às 02:00 (14:00 + 12 h), certo', untilOf(restUntilAfter(dF, '2026-07-03', C)), [null, null, 2, 2]);
  // (Revisão independente, 2026-12-25.) O teto é o da mesma conta de qualquer código: o mais que esse serviço pode pedir (18 h), do fim dele.
  // E a ponta de baixo: sem o serviço seguinte conhecido, o voo da chamada pode ter acabado fora da base, onde o mínimo são 10 h (o sítio
  // em dúvida, ORO.FTL.235(b)) — 12:00 + 10 h. Com o serviço seguinte a partir da base são as 12 h: 00:00.
  eq('F: código durante a assistência → a partir das 22:00 (12:00 + 10 h, se acabou fora da base), no máximo até às 06:00 (12:00 + 18 h)', untilOf(restUntilAfter(dF, '2026-07-03', { ...C, unknown: kF })), ['unknownCode', 'KF', 22, 6]);
  eq('F: … com o voo seguinte a partir da base → a partir das 00:00 (12:00 + 12 h)', untilOf(restUntilAfter({ ...dF, '2026-07-05': F('08:00', '12:00') }, '2026-07-03', { ...C, unknown: kF })), ['unknownCode', 'KF', 0, 6]);
  eq('F: … a Simulação fica incerta, pelo código', [restAround(dF, (s, iso) => iso === '2026-07-03', { ...C, unknown: kF }).need.uncertain, restAround(dF, (s, iso) => iso === '2026-07-03', { ...C, unknown: kF }).need.unkCode], [true, 'KF']);
  // O par. Voo à 01:00 de 4/7, 11 h depois do fim da assistência (e 19 h depois do início dela: acima das 16 h, sem leitura de chamada):
  // curto. Com o código como serviço da chamada, o repouso contou das 12:00 — 13 h, chega → incerto; o que se vê (11 h) é o mínimo.
  const dF1 = { ...dF, '2026-07-04': F('01:00', '05:00') };
  eq('F: voo 11 h depois da assistência, sem códigos → curto', pairOf(dF1, {}, '2026-07-04').slice(0, 1), ['bad']);
  eq('F: … com o código durante a assistência → incerto, "pelo menos"', [pairOf(dF1, kF, '2026-07-04').slice(0, 4), !!restVerdicts(dF1, { ...C, unknown: kF }).find((v) => v.nextIso === '2026-07-04').unkAtLeast], [['unc', 'unknownCode', 660, 'KF'], true]);
  // … e com o código a acabar à mesma hora da assistência não há mais repouso em leitura nenhuma: continua curto.
  eq('F: … o código acaba com a assistência → curto', pairOf(dF1, { '2026-07-03': [U('KF', '12:00', '14:00')] }, '2026-07-04').slice(0, 1), ['bad']);
  // Voo às 05:00, 15 h depois da assistência: sem códigos chega (12 h). Se o código é um serviço (06:00–12:00, 6 h), pode pedir até
  // 14 h + 4 h = 18 h a contar das 12:00 (a mesma conta de qualquer código): houve 17 h → incerto. Às 07:00 (19 h) → certo.
  eq('F: voo 15 h depois, sem códigos → certo', pairOf({ ...dF, '2026-07-04': F('05:00', '09:00') }, {}, '2026-07-04').slice(0, 2), ['ok', null]);
  eq('F: … com o código → incerto', pairOf({ ...dF, '2026-07-04': F('05:00', '09:00') }, kF, '2026-07-04').slice(0, 4), ['unc', 'unknownCode', 900, 'KF']);
  eq('F: … e 17 h depois da assistência (19 h depois do código) → certo', pairOf({ ...dF, '2026-07-04': F('07:00', '11:00') }, kF, '2026-07-04').slice(0, 2), ['ok', null]);
}

// ── 3e · O QUE A REVISÃO INDEPENDENTE DAS REGRAS DE 3d ENCONTROU (sessão Fable 5.2, 2026-12-25, à noite) ──
// Treze achados confirmados por sonda: seis eram regressões das regras de 3d (R1, R9, R10, R11, R12 e o sítio no motor do dia, que está no
// ftl-golden), os outros já existiam na fronteira delas. Cada um tem aqui o cenário exato da sonda.
{
  const G = (kind, rep, on) => ({ kind, report_time: rep, block_on: on, signOff: on, sectors: 0, flight_minutes: 0, route: '' });
  const off = (a, b) => G('office', a, b), trn = (a, b) => G('training', a, b), sbh = (a, b) => G('standby_home', a, b), sba = (a, b) => G('standby_airport', a, b);
  const cx = (u) => ({ ...C, unknown: u });
  const flag = (v) => (v.unkSbLink ? 'ligação' : v.unkSb ? 'assistência' : v.unkAfter ? 'depois' : v.unkPlace ? 'sítio' : v.unkGlued ? 'colado' : v.unkPrev ? 'antes' : null);
  const pv = (v) => (v ? [v.status, v.kind || null, v.actualMin, v.unkCode || null, flag(v)] : null);
  const pairOf = (d, u, next) => pv(restVerdicts(d, cx(u)).find((v) => v.nextIso === next));
  const lt = (ms) => { if (ms == null) return null; const t = new Date(ms); return `${String(t.getDate()).padStart(2, '0')}/${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`; };
  const until = (d, iso, u) => { const r = restUntilAfter(d, iso, cx(u)); return [r.uncertain ? r.why : null, r.unkCode || null, lt(r.uncertain ? r.untilLoMs : r.untilMs), lt(r.uncertain ? r.untilHiMs : r.untilMs)]; };
  const need = (d, iso, u) => { const r = restUntilAfter(d, iso, cx(u)); return [r.uncertain ? r.requiredLoMin : r.requiredMin, r.uncertain ? r.requiredHiMin : r.requiredMin, r.uncertain ? r.why : null, r.unkCode || null, flag(r)]; };

  // R1 · O CÓDIGO DURANTE A ASSISTÊNCIA EM CASA, COM MAIS SERVIÇO DEPOIS DELA NO MESMO BLOCO. A regra F contava o repouso do fim do código
  // mesmo quando o dia continuava: assistência das 06:00 às 10:00 com o código das 07:00 às 08:00, e escritório das 14:00 às 18:00. Seja o
  // código o que for, o dia acaba às 18:00: o voo das 02:00 (8 h depois) é curto em todas as leituras, e o repouso nunca chega antes das
  // 06:00. A app dizia "incerto" e "a partir das 20:00" (08:00 + 12 h) — mais cedo do que em qualquer leitura.
  const k1 = { '2026-07-03': [U('KF', '07:00', '08:00')] };
  const d1a = { '2026-07-03': { ...sbh('06:00', '10:00'), extra: [off('14:00', '18:00')] }, '2026-07-04': F('02:00', '06:00') };
  eq('R1: assistência com código + escritório depois, voo 8 h depois → curto', pairOf(d1a, k1, '2026-07-04').slice(0, 1), ['bad']);
  // … e o teto: se o código for um serviço, o período começou com ele (07:00–18:00 = 11 h, que pode pedir até 14 h + 4 h = 18 h).
  eq('R1: … repouso a partir das 06:00 (18:00 + 12 h), no máximo até às 12:00', until(d1a, '2026-07-03', k1), ['unknownCode', 'KF', '04/06:00', '04/12:00']);
  // Duas assistências (06:00–10:00 e 12:00–20:00), o código na primeira: o dia acaba às 20:00 em todas as leituras.
  const d1b = { '2026-07-03': { ...sbh('06:00', '10:00'), extra: [sbh('12:00', '20:00')] }, '2026-07-04': F('05:00', '09:00') };
  eq('R1: duas assistências, o código na primeira, voo 9 h depois → curto', pairOf(d1b, k1, '2026-07-04').slice(0, 1), ['bad']);
  eq('R1: … repouso a partir das 08:00 (20:00 + 12 h), no máximo até às 14:00', until(d1b, '2026-07-03', k1), ['unknownCode', 'KF', '04/08:00', '04/14:00']);

  // R12 · O PAR E O "REPOUSO ATÉ" DIZEM O MESMO. Assistência das 06:00 às 18:00, código das 15:00 às 17:00, voo às 04:00 (10 h depois da
  // assistência, 11 h depois do código). Na base o mínimo é 12 h (e o do repouso reduzido também, CS FTL.1.235(c)(1)): curto em todas as
  // leituras. A app dava "incerto" — bastavam-lhe 10 h — e ao lado o "Repouso até" dizia "nunca antes das 05:00".
  const d12 = { '2026-07-03': sbh('06:00', '18:00'), '2026-07-04': F('04:00', '08:00') };
  const k12 = { '2026-07-03': [U('K0', '15:00', '17:00')] };
  eq('R12: 11 h depois do código, na base → curto', pairOf(d12, k12, '2026-07-04').slice(0, 1), ['bad']);
  eq('R12: … repouso a partir das 05:00 (17:00 + 12 h), no máximo até às 11:00 (17:00 + 18 h)', until(d12, '2026-07-03', k12), ['unknownCode', 'K0', '04/05:00', '04/11:00']);
  eq('R12: 12 h 30 depois do código → incerto, "pelo menos"', pairOf({ ...d12, '2026-07-04': F('05:30', '09:00') }, k12, '2026-07-04'), ['unc', 'unknownCode', 690, 'K0', 'assistência']);
  eq('R12: 18 h depois do código → certo', pairOf({ ...d12, '2026-07-04': F('11:00', '15:00') }, k12, '2026-07-04').slice(0, 2), ['ok', null]);

  // R4 · O TETO CONTA DESDE O INÍCIO DO BLOCO. Voo da 01:00 às 07:30 e, no mesmo dia, assistência das 09:00 às 23:00 com um código das
  // 20:00 às 22:30. Se o código for o voo da chamada, é o mesmo período de serviço do voo da madrugada (01:00–22:30 = 21 h 30): o voo
  // das 17:00 do dia seguinte, 18 h depois, deixa de chegar de certeza. A app contava só desde o início da assistência e dizia "certo".
  const d4 = { '2026-07-03': { ...F('01:00', '07:30'), extra: [sbh('09:00', '23:00')] }, '2026-07-04': F('17:00', '21:00') };
  const k4 = { '2026-07-03': [U('KF', '20:00', '22:30')] };
  eq('R4: sem códigos → certo', pairOf(d4, {}, '2026-07-04').slice(0, 2), ['ok', null]);
  eq('R4: com o código na assistência → incerto', pairOf(d4, k4, '2026-07-04'), ['unc', 'unknownCode', 1080, 'KF', 'assistência']);
  // A ponta de baixo não desce: na leitura em que o dia acaba mais cedo (22:30) o mínimo é o período inteiro (21 h 30), e dá mais tarde.
  eq('R4: … repouso a partir das 11:00 (23:00 + 12 h), no máximo até às 00:00 de dia 5 (22:30 + 25 h 30)', until(d4, '2026-07-03', k4), ['unknownCode', 'KF', '04/11:00', '05/00:00']);
  // … e um serviço mais à frente: se o código foi o voo da chamada, as 18 h 30 antes do voo de 4/7 ficaram abaixo do mais que esse período
  // pode pedir (25 h 30) — podem ter sido um repouso reduzido, e o repouso depois desse voo aumenta pela diferença (CS FTL.1.235(c)(3)):
  // 12 h a 12 h + 7 h.
  eq('R4: … depois do voo seguinte → 12 h a 19 h', need(d4, '2026-07-04', k4), [720, 1140, 'unknownCode', 'KF', 'antes']);

  // R5 · O CÓDIGO NA ASSISTÊNCIA, ANTES DE UM VOO DO MESMO DIA. O período de serviço "começa quando o tripulante se apresenta"
  // (ORO.FTL.105(11)): se o código for um serviço, o período do voo começou com ele. Assistência das 06:00 às 14:00 com o código das 07:00
  // às 08:00, e o voo chamado das 12:00 às 22:00: 07:00–22:30 = 15 h 30, e o mínimo a seguir pode ir até 15 h 30 + 4 h. A app dava 12 h certas.
  const d5a = { '2026-07-03': { ...sbh('06:00', '14:00'), extra: [F('12:00', '22:00')] } };
  eq('R5: sem códigos → 12 h certas, até às 10:30', until(d5a, '2026-07-03', {}), [null, null, '04/10:30', '04/10:30']);
  eq('R5: código na assistência antes do voo chamado → das 10:30 às 18:00', until(d5a, '2026-07-03', k1), ['unknownCode', 'KF', '04/10:30', '04/18:00']);
  // … e um serviço mais à frente: o voo seguinte 14 h 30 depois chega sem códigos (12 h); com o código o período pode pedir até 19 h 30 →
  // incerto, e o repouso depois desse voo vai de 12 h a 12 h + 5 h (CS FTL.1.235(c)(3)).
  const d5n = { ...d5a, '2026-07-04': F('13:00', '17:00') };
  eq('R5: … o voo 14 h 30 depois → incerto, com o repouso exato', pairOf(d5n, k1, '2026-07-04'), ['unc', 'unknownCode', 870, 'KF', 'assistência']);
  eq('R5: … e depois desse voo → 12 h a 17 h', need(d5n, '2026-07-04', k1), [720, 1020, 'unknownCode', 'KF', 'antes']);
  const d5b = { '2026-07-03': { ...sbh('06:00', '10:00'), extra: [F('15:00', '20:00')] } };
  eq('R5: a assistência acaba antes do voo → das 08:30 às 14:30', until(d5b, '2026-07-03', k1), ['unknownCode', 'KF', '04/08:30', '04/14:30']);
  const d5c = { '2026-07-03': { ...sbh('06:00', '10:00'), extra: [sbh('12:00', '20:00'), F('18:00', '23:00')] } };
  eq('R5: duas assistências e o voo na segunda → das 11:30 às 20:00', until(d5c, '2026-07-03', k1), ['unknownCode', 'KF', '04/11:30', '04/20:00']);
  // Um código INTEIRO dentro do voo chamado não é uma leitura: nada muda.
  const dIn = { '2026-07-03': { ...sbh('06:00', '14:00'), extra: [F('08:00', '12:00')] } };
  eq('R5: código dentro do voo chamado → nada muda', until(dIn, '2026-07-03', { '2026-07-03': [U('KI', '09:00', '10:00')] }), until(dIn, '2026-07-03', {}));

  // R3 · DEPOIS DE UMA ASSISTÊNCIA EM CASA, COM UM CÓDIGO ENTRE O ÚLTIMO SERVIÇO VERDADEIRO E ELA. Voo a 3/7 das 08:00 às 20:30, código
  // das 21:00 às 23:00 (colado ao voo: 08:00–23:00 = 15 h, que pode pedir até 19 h), assistência a 4/7 das 12:00 às 18:00, só 13 h
  // depois do código. Numa das leituras o mínimo depois da assistência mede-se pelo último serviço verdadeiro (CS FTL.1.225(b)(4), EASA
  // FAQ 47630) — e esse pode ser o período com o código. A app só via os códigos de ANTES do voo e dizia "12 h, certo".
  const d3 = { '2026-07-03': F('08:00', '20:00'), '2026-07-04': sbh('12:00', '18:00'), '2026-07-05': F('06:30', '10:00') };
  const k3 = { '2026-07-03': [U('KD', '21:00', '23:00')] };
  eq('R3: sem códigos → 12 h depois da assistência, certo', need(d3, '2026-07-04', {}).slice(0, 3), [720, 720, null]);
  eq('R3: código colado depois do último voo → 12 h a 19 h', need(d3, '2026-07-04', k3).slice(0, 4), [720, 1140, 'unknownCode', 'KD']);
  eq('R3: … o voo 12 h 30 depois da assistência → incerto', pairOf(d3, k3, '2026-07-05').slice(0, 4), ['unc', 'unknownCode', 750, 'KD']);
  eq('R3: … e 19 h depois → certo', pairOf({ ...d3, '2026-07-05': F('13:00', '17:00') }, k3, '2026-07-05').slice(0, 2), ['ok', null]);
  // … e um serviço mais à frente: as 12 h 30 antes do voo de 5/7 podem ter sido um repouso reduzido (de 19 h), e o repouso depois desse voo
  // aumenta pela diferença (CS FTL.1.235(c)(3)): 12 h a 12 h + 6 h 30.
  eq('R3: … depois do voo seguinte → 12 h a 18 h 30', need(d3, '2026-07-05', k3), [720, 1110, 'unknownCode', 'KD', 'antes']);
  // Com o mais que o código pode pedir já cumprido ANTES da assistência (19 h), não muda nada.
  eq('R3: 19 h entre o código e a assistência → 12 h, certo', need({ '2026-07-03': F('08:00', '20:00'), '2026-07-04': sbh('18:00', '22:00'), '2026-07-05': F('12:00', '16:00') }, '2026-07-04', k3).slice(0, 3), [720, 720, null]);
  // … e sem o serviço seguinte conhecido fica a dúvida do sítio (o código vem depois do voo que o dava): 10 h a 12 h.
  eq('R3: … sem o serviço seguinte → 10 h a 12 h, pelo sítio', need({ '2026-07-03': F('08:00', '20:00'), '2026-07-04': sbh('18:00', '22:00') }, '2026-07-04', k3), [600, 720, 'unknownCode', 'KD', 'sítio']);
  // R14 · OS CÓDIGOS SEGUIDOS antes da assistência (o conferidor por leituras com o gerador largo, 2026-12-25). Dois códigos com menos de
  // 12 h entre eles podem ser UM SÓ período de serviço (a regra do colado, `unkPeriods`): formação das 03:00 às 07:00, KA das 06:30 às
  // 12:00 (colado a ela) e KB das 22:00 às 02:00 — das 03:00 às 02:00 são 23 h, e é isso que o repouso depois da assistência pode ter de
  // igualar (ORO.FTL.235(a)(1)). O teto lia cada código por si (18 h) e o voo 22 h depois da assistência saía "certo".
  const d14 = { '2026-07-03': trn('03:00', '07:00'), '2026-07-04': sbh('17:30', '22:00'), '2026-07-05': F('20:00', '23:00') };
  const k14 = { '2026-07-03': [U('KA', '06:30', '12:00'), U('KB', '22:00', '02:00')] };
  eq('R14: dois códigos seguidos antes da assistência → 12 h a 27 h', need(d14, '2026-07-04', k14).slice(0, 4), [720, 1620, 'unknownCode', 'KA']);
  eq('R14: … o voo 22 h depois da assistência → incerto', pairOf(d14, k14, '2026-07-05').slice(0, 2), ['unc', 'unknownCode']);
  eq('R14: com 13 h entre os dois códigos não são o mesmo período → 12 h a 18 h', need(d14, '2026-07-04', { '2026-07-03': [U('KA', '06:30', '12:00')], '2026-07-04': [U('KB', '01:00', '05:00')] }).slice(0, 2), [720, 1080]);
  // R15 · O CÓDIGO ANTES DE UMA ASSISTÊNCIA EM CASA COM O VOO LOGO A SEGUIR (o conferidor por leituras com o gerador largo, 2026-12-25).
  // Se o voo é a chamada, a assistência acabou com ele (CS FTL.1.225(b)(5)) e não foi repouso: o período do voo pode ter começado no
  // código das 03:00 (as 9 h até à assistência não chegam a ser um repouso) — das 03:00 às 05:00 são 26 h, e é isso que o repouso
  // seguinte pode ter de igualar (ORO.FTL.235(a)(1)). Com um escritório conhecido nessas horas a app já dava 12 h a 26 h; com o código
  // lia só a linha "sem chamada" (o código 14 h antes do voo: um repouso talvez reduzido, 12 h a 16 h).
  const d15 = { '2026-07-03': { ...sbh('15:00', '19:30'), extra: [F('20:00', '04:30')] }, '2026-07-05': F('09:00', '13:00') };
  const k15 = { '2026-07-03': [U('KE', '03:00', '06:00')] };
  eq('R15: escritório conhecido antes da assistência e do voo → 12 h a 26 h', need({ '2026-07-03': { ...off('03:00', '06:00'), extra: [sbh('15:00', '19:30'), F('20:00', '04:30')] }, '2026-07-05': F('09:00', '13:00') }, '2026-07-03', {}).slice(0, 2), [720, 1560]);
  eq('R15: código antes da assistência e do voo → 12 h a 30 h', need(d15, '2026-07-03', k15), [720, 1800, 'unknownCode', 'KE', 'colado']);
  eq('R15: … o voo 28 h depois → incerto', pairOf(d15, k15, '2026-07-05').slice(0, 2), ['unc', 'unknownCode']);
  // Com 12 h ou mais entre o código e a assistência já não é o mesmo período: fica o repouso que pode ter sido reduzido (CS FTL.1.235(c)(3)),
  // medido — na leitura da chamada — até à ASSISTÊNCIA (12 h 30 contra as 18 h que o código pode pedir: mais 5 h 30), não até ao voo.
  eq('R15: com 12 h 30 entre o código e a assistência fica o repouso talvez reduzido → 12 h a 17 h 30', need({ '2026-07-03': { ...sbh('18:00', '21:30'), extra: [F('22:00', '04:30')] }, '2026-07-05': F('09:00', '13:00') }, '2026-07-03', { '2026-07-03': [U('KE', '03:00', '05:30')] }).slice(0, 5), [720, 1050, 'unknownCode', 'KE', 'antes']);
  // Sem assistência antes do voo não há leitura da chamada: o mesmo código, 16 h 30 antes do voo → 12 h a 13 h 30.
  eq('R15: … e sem a assistência → 12 h a 13 h 30', need({ '2026-07-03': F('22:00', '04:30'), '2026-07-05': F('09:00', '13:00') }, '2026-07-03', { '2026-07-03': [U('KE', '03:00', '05:30')] }).slice(0, 5), [720, 810, 'unknownCode', 'KE', 'antes']);

  // R6 · O SÍTIO EM DÚVIDA, MAIS LONGE. (a) O código DURANTE a assistência no aeroporto: voo LIS–MAD a 2/7, assistência no aeroporto a
  // 3/7 das 16:30 às 23:00, com um código das 18:00 às 21:00 — se for o voo da chamada, não se sabe onde acabou: 10 h a 12 h.
  const d6a = { '2026-07-02': F('07:00', '10:00', 'LIS-MAD', 1), '2026-07-03': sba('16:30', '23:00') };
  eq('R6a: sem códigos → fora da base, 10 h, certo', need(d6a, '2026-07-03', {}), [600, 600, null, null, null]);
  eq('R6a: código durante a assistência no aeroporto → 10 h a 12 h', need(d6a, '2026-07-03', { '2026-07-03': [U('KB', '18:00', '21:00')] }), [600, 720, 'unknownCode', 'KB', 'sítio']);
  // (b) O código entre o voo e a assistência em casa do MESMO dia: o bloco acaba numa assistência e quem dá o sítio é o voo, que tem rota.
  // E o período pode ter ido até ao fim do código (06:00–13:00), que pode pedir até 18 h depois da assistência.
  const d6b = { '2026-07-02': { ...F('06:00', '09:00', 'LIS-MAD', 1), extra: [sbh('15:00', '20:00')] } };
  eq('R6b: sem códigos → 10 h, certo', need(d6b, '2026-07-02', {}), [600, 600, null, null, null]);
  eq('R6b: código entre o voo e a assistência → 10 h a 18 h', need(d6b, '2026-07-02', { '2026-07-02': [U('KB', '12:00', '13:00')] }).slice(0, 4), [600, 1080, 'unknownCode', 'KB']);
  // (c) Sem chegada conhecida antes (o sítio é o valor por omissão, na base): um código que pode ser um voo também o põe em dúvida.
  const d6c = { '2026-07-03': off('09:00', '17:00'), '2026-07-04': sba('04:00', '10:00') };
  eq('R6c: sem códigos → 11 h antes da assistência no aeroporto, na base: curto', pairOf(d6c, {}, '2026-07-04').slice(0, 1), ['bad']);
  eq('R6c: com um código antes → incerto, pelo sítio', pairOf(d6c, { '2026-07-01': [U('KB', '10:00', '13:00')] }, '2026-07-04'), ['unc', 'unknownCode', 660, 'KB', 'sítio']);

  // R7 · UM CÓDIGO ANTES E OUTRO DEPOIS DO INÍCIO DO BLOCO. Voo a 1/7; código K0 das 23:00 às 23:30 de 2/7; escritório a 3/7 das 09:00 às
  // 17:00; código K1 das 17:30 às 19:00. Se K1 for um voo, o bloco do escritório tem um PSV e o repouso antes dele tem um mínimo — e se
  // K0 for um serviço, esse repouso foram 9 h 30, não 43 h. A app via cada código por si e dizia "sem mínimo".
  const d7 = { '2026-07-01': F('06:00', '13:30'), '2026-07-03': off('09:00', '17:00') };
  const k7 = { '2026-07-02': [U('K0', '23:00', '23:30')], '2026-07-03': [U('K1', '17:30', '19:00')] };
  eq('R7: só o código de antes → sem mínimo (antes de um escritório)', pairOf(d7, { '2026-07-02': k7['2026-07-02'] }, '2026-07-03'), null);
  eq('R7: só o código de depois, com 43 h antes do escritório → sem dúvida', pairOf(d7, { '2026-07-03': k7['2026-07-03'] }, '2026-07-03'), null);
  eq('R7: os dois → incerto, pelo código de antes', (() => { const v = pairOf(d7, k7, '2026-07-03'); return v && [v[0], v[1], v[3]]; })(), ['unc', 'unknownCode', 'K0']);

  // R8 · À MEIA-NOITE. Voo que acaba às 06:30 de 2/7; assistência em casa das 15:30 às 03:30 (9 h depois); um código da 01:00 às 03:00 de
  // 3/7, DURANTE a assistência. Se for o voo da chamada, o repouso que conta é o de antes da assistência (9 h de 12 h). A regra E só via
  // os códigos do mesmo dia do calendário; um código que começa durante a assistência é dela em qualquer dia (como o voo chamado).
  const d8 = { '2026-07-01': F('22:00', '06:00'), '2026-07-02': sbh('15:30', '03:30') };
  eq('R8: código durante a assistência, antes da meia-noite → incerto', pairOf(d8, { '2026-07-02': [U('KE', '22:00', '23:30')] }, '2026-07-02'), ['unc', 'unknownCode', 540, 'KE', 'assistência']);
  eq('R8: … e depois da meia-noite → igual', pairOf(d8, { '2026-07-03': [U('KE', '01:00', '03:00')] }, '2026-07-02'), ['unc', 'unknownCode', 540, 'KE', 'assistência']);

  // R13 · A FRASE. Quando o bloco é uma assistência em casa não é "um serviço em terra" nem "o mesmo período de serviço" (a assistência em
  // casa não é serviço para o repouso, EASA FAQ 47630): diz-se a assistência e a chamada (CS FTL.1.225(b)(5)).
  const st13 = restStatus(d8, '2026-07-01', at('2026-07-02', '08:00'), cx({ '2026-07-02': [U('KE', '22:00', '23:30')] }));
  const s13 = (lang) => String(restItem(st13, { status: 'ok', issues: [] }, lang).suggestion);
  eq('R13: a frase do Início fala da assistência e da chamada', [/durante a tua assistência em casa/.test(s13('pt')), /voo da chamada/.test(s13('pt')), /serviço em terra/.test(s13('pt'))], [true, true, false]);
  eq('R13: … em inglês', [/during your home standby/.test(s13('en')), /ground duty/.test(s13('en'))], [true, false]);
  const i13 = (lang) => issueText({ type: 'restBefore', status: 'unc', kind: 'unknownCode', actualMin: 540, unkCode: 'KE', unkIso: '2026-07-02', unkAfter: true, unkSb: true }, lang);
  eq('R13: … e a da Simulação', [/durante a tua assistência em casa/.test(i13('pt')), /serviço em terra/.test(i13('pt')), /during your home standby/.test(i13('en'))], [true, false, true]);

  // R9 · O REPOUSO REDUZIDO TEM UM MÍNIMO PRÓPRIO: 12 h NA BASE, 10 h FORA (CS FTL.1.235(c)(1)). Abaixo dele o repouso anterior não foi
  // um repouso reduzido — foi curto — e o repouso seguinte não "aumenta pela diferença". Voo S a 4/7 até às 20:30, código colado antes
  // dele; voo A a 5/7 às 08:00, 11 h 30 depois, na base: depois de A são 12 h certas. A regra C usava as 10 h também na base.
  const d9 = { '2026-07-04': F('08:00', '20:00'), '2026-07-05': F('08:00', '12:00') };
  const k9 = { '2026-07-04': [U('KC', '03:00', '04:00')] };
  eq('R9: 11 h 30 na base antes de A → 12 h depois de A, certo', need(d9, '2026-07-05', k9), [720, 720, null, null, null]);
  // … com 12 h ou mais (12 h 30) já pode ter sido um repouso reduzido: 12 h a 12 h + (21 h 30 − 12 h 30) = 21 h.
  eq('R9: 12 h 30 na base antes de A → 12 h a 21 h', need({ ...d9, '2026-07-05': F('09:00', '13:00') }, '2026-07-05', k9), [720, 1260, 'unknownCode', 'KC', 'antes']);
  // … e o mesmo quando o código está colado antes do PRÓPRIO serviço: voo P até às 10:30 de 3/7, código das 21:30 às 22:30 (11 h depois, na
  // base), voo A às 05:00 de 4/7. Se o código for o início do período de A, as 11 h antes dele foram curtas, não um repouso reduzido:
  // o teto é só o do período (21:30–09:30 = 12 h, que pode pedir até 18 h).
  const dG = { '2026-07-03': F('06:00', '10:00'), '2026-07-04': F('05:00', '09:00') };
  eq('R9: código colado, 11 h na base depois do serviço anterior → 12 h a 18 h', need(dG, '2026-07-04', { '2026-07-03': [U('KG', '21:30', '22:30')] }), [720, 1080, 'unknownCode', 'KG', 'colado']);

  // R10 · UM CÓDIGO INTEIRO DENTRO DE UM SERVIÇO CONHECIDO NÃO É UMA LEITURA: esse tempo já é serviço, seja o código o que for (a regra
  // de ftl/unknownCodes.js `unknownReadings`). As regras de 3d viam-no: um código no pós-voo do voo que dá o sítio punha o sítio em dúvida…
  const d10 = { '2026-07-02': F('16:00', '22:00', 'LIS-MAD', 1), '2026-07-04': off('09:00', '17:00') };
  eq('R10: código no pós-voo do voo que dá o sítio → 10 h, certo', need(d10, '2026-07-04', { '2026-07-02': [U('DBR', '22:00', '22:30')] }), [600, 600, null, null, null]);
  const d10b = { '2026-07-01': F('05:00', '08:00', 'LIS-MAD', 1), '2026-07-02': trn('09:00', '17:00'), '2026-07-04': off('09:00', '17:00') };
  eq('R10: código dentro de uma formação → 10 h, certo', need(d10b, '2026-07-04', { '2026-07-02': [U('KB', '10:00', '12:00')] }), [600, 600, null, null, null]);
  // R11 · … e um código dentro da formação do dia fazia do bloco "um PSV possível" (a regra E).
  const d11 = { '2026-07-01': F('15:00', '22:30'), '2026-07-02': trn('08:00', '16:00') };
  eq('R11: código dentro da formação → sem mínimo', pairOf(d11, { '2026-07-02': [U('KE', '10:00', '12:00')] }, '2026-07-02'), null);
  eq('R11: … com o código a passar do fim da formação → incerto', pairOf(d11, { '2026-07-02': [U('KE', '15:00', '17:00')] }, '2026-07-02'), ['unc', 'unknownCode', 540, 'KE', 'depois']);
}

// ── 3f · O QUE A 2.ª REVISÃO INDEPENDENTE ENCONTROU (sessão Fable 5.2, 2026-12-25, à noite) ──
// Quatro regressões das regras de 3d e 3e (R16 a R19), confirmadas por sonda, e o erro antigo que se corrige com a R16. Cada uma tem aqui
// o cenário exato da revisão. (As frases — R19 — estão mais abaixo, com os ecrãs.)
{
  const G = (kind, rep, on) => ({ kind, report_time: rep, block_on: on, signOff: on, sectors: 0, flight_minutes: 0, route: '' });
  const off = (a, b) => G('office', a, b), trn = (a, b) => G('training', a, b), sbh = (a, b) => G('standby_home', a, b), sba = (a, b) => G('standby_airport', a, b);
  const cx = (u) => ({ ...C, unknown: u });
  const flag = (v) => (v.unkSbLink ? 'ligação' : v.unkSb ? 'assistência' : v.unkAfter ? 'depois' : v.unkPlace ? 'sítio' : v.unkGlued ? 'colado' : v.unkPrev ? 'antes' : null);
  const pv = (v) => (v ? [v.status, v.kind || null, v.actualMin, v.unkCode || null, flag(v)] : null);
  const pairOf = (d, u, next) => pv(restVerdicts(d, cx(u)).find((v) => v.nextIso === next));
  const need = (d, iso, u) => { const r = restUntilAfter(d, iso, cx(u)); return [r.uncertain ? r.requiredLoMin : r.requiredMin, r.uncertain ? r.requiredHiMin : r.requiredMin, r.uncertain ? r.why : null, r.unkCode || null, flag(r)]; };

  // R16 · O CÓDIGO COLADO DEPOIS DO SERVIÇO ANTERIOR, NO MESMO DIA. A regra dos blocos (buildLine): dois serviços do mesmo dia sem o
  // repouso mínimo entre eles são um só período de serviço. Voo das 06:00 às 07:30, código das 17:30 às 18:30 (10 h depois, na base: não
  // chega a ser um repouso) e voo das 20:30 à 01:30 — se o código for um serviço, o período pode ter começado às 06:00: 19 h 30, e é isso
  // que o repouso seguinte pode ter de igualar (ORO.FTL.105(11), ORO.FTL.235(a)(1)). Com um escritório conhecido nessas horas a app já dá
  // 12 h a 19 h 30. A R9 tinha tirado as 10 h do repouso reduzido na base (bem) e o período só se contava do código: 12 h a 18 h, e o
  // voo 18 h 30 depois saía "certo".
  const d16 = { '2026-07-01': { ...F('06:00', '07:00'), extra: [F('20:30', '01:00')] }, '2026-07-02': F('20:00', '23:00') };
  const k16 = { '2026-07-01': [U('K2', '17:30', '18:30')] };
  eq('R16: escritório conhecido entre os dois voos do dia → 12 h a 19 h 30', need({ ...d16, '2026-07-01': { ...F('06:00', '07:00'), extra: [off('17:30', '18:30'), F('20:30', '01:00')] } }, '2026-07-01', {}).slice(0, 3), [720, 1170, 'breakOrRest']);
  eq('R16: código entre os dois voos do dia, 10 h depois do primeiro → 12 h a 23 h 30', need(d16, '2026-07-01', k16), [720, 1410, 'unknownCode', 'K2', 'colado']);
  eq('R16: … o voo 18 h 30 depois → incerto', pairOf(d16, k16, '2026-07-02').slice(0, 2), ['unc', 'unknownCode']);
  // Com 12 h entre o primeiro voo e o código já houve o mínimo: o período conta do código (19:30–01:30, que pode pedir até 18 h).
  eq('R16: com 12 h entre o primeiro voo e o código → 12 h a 18 h', need(d16, '2026-07-01', { '2026-07-01': [U('K2', '19:30', '20:00')] }), [720, 1080, 'unknownCode', 'K2', 'colado']);
  // … e o mesmo com o código ATRÁS do bloco (o erro antigo, achado 10): formação da 01:00 às 09:30, código das 13:30 às 23:30 do mesmo dia
  // (4 h depois: o mesmo período, 22 h 30, que pode pedir até 26 h 30) e voo LIS–OPO no dia seguinte, 19 h 30 depois do código. Esse
  // repouso pode ter sido um repouso reduzido, e o de depois do voo aumenta pela diferença (CS FTL.1.235(c)(3)): 10 h a 10 h + 7 h. Lia-se
  // o código sozinho (10 h, que pede até 18 h: menos do que as 19 h 30 que houve) e saía "10 h, certo".
  const d16b = { '2026-07-01': trn('01:00', '09:30'), '2026-07-02': F('19:00', '23:00', 'LIS-OPO', 1), '2026-07-03': F('12:00', '16:00', 'OPO-LIS', 1) };
  const k16b = { '2026-07-01': [U('KT', '13:30', '23:30')] };
  eq('R16: código colado depois da formação, atrás do voo → 10 h a 17 h', need(d16b, '2026-07-02', k16b), [600, 1020, 'unknownCode', 'KT', 'antes']);
  eq('R16: … o voo 12 h 30 depois → incerto', pairOf(d16b, k16b, '2026-07-03').slice(0, 2), ['unc', 'unknownCode']);
  // De um dia para o outro não é o mesmo período (a regra dos blocos é do mesmo dia; de um dia para o outro o repouso foi curto, e o par
  // de antes já o diz): formação das 14:00 às 22:00, código da 01:00 às 05:00 do dia seguinte e voo 14 h depois dele → só o código, que
  // pode pedir até 18 h: 10 h a 14 h.
  eq('R16: código 3 h depois da formação, mas no dia seguinte → 10 h a 14 h', need({ '2026-07-01': trn('14:00', '22:00'), '2026-07-02': F('19:00', '23:00', 'LIS-OPO', 1), '2026-07-03': F('12:00', '16:00', 'OPO-LIS', 1) }, '2026-07-02', { '2026-07-02': [U('KT', '01:00', '05:00')] }), [600, 840, 'unknownCode', 'KT', 'antes']);

  // R17 · UM CÓDIGO DEPOIS DE UMA ASSISTÊNCIA EM CASA QUE JÁ ACABOU não faz dela "um serviço em terra com um voo a seguir" (a regra E). A
  // assistência em casa não é serviço para o repouso e é seguida de um repouso próprio (CS FTL.1.225(b)(4); EASA FAQ 47630): voo até às
  // 18:30, assistência em casa das 05:00 às 13:00 e um código das 17:00 às 19:00. Se o código for um voo, o que pode ser curto são as 4 h
  // DEPOIS da assistência — o "Repouso até" desse dia já sai incerto. Antes da assistência a lei não fixa mínimo, em nenhuma leitura. A
  // regra E dava "incerto" a esse par, com a frase do escritório ("sem repouso entre os dois… é do mesmo período de serviço").
  const d17 = { '2026-07-01': F('08:00', '18:00'), '2026-07-02': sbh('05:00', '13:00') };
  eq('R17: código 4 h depois de a assistência em casa acabar → antes dela não há mínimo', pairOf(d17, { '2026-07-02': [U('K0', '17:00', '19:00')] }, '2026-07-02'), null);
  eq('R17: … e o "Repouso até" da assistência fica incerto pelo código', need(d17, '2026-07-02', { '2026-07-02': [U('K0', '17:00', '19:00')] }).slice(0, 4), [720, null, 'unknownCode', 'K0']);
  eq('R17: duas assistências em casa e o código depois da segunda → sem mínimo', pairOf({ '2026-07-01': sbh('11:30', '18:00'), '2026-07-02': sbh('05:00', '13:00') }, { '2026-07-02': [U('K0', '17:00', '19:00')] }, '2026-07-02'), null);
  // … mas o código que começa DURANTE a assistência pode ser a chamada (CS FTL.1.225(b)(5)): aí o repouso antes dela conta (10 h 30).
  eq('R17: código que começa durante a assistência → incerto, com a frase da assistência', pairOf(d17, { '2026-07-02': [U('K0', '12:00', '14:00')] }, '2026-07-02'), ['unc', 'unknownCode', 630, 'K0', 'assistência']);
  // … e depois de um ESCRITÓRIO do mesmo dia a regra E fica como estava.
  eq('R17: código 4 h depois de um escritório → incerto', pairOf({ '2026-07-01': F('08:00', '18:00'), '2026-07-02': off('05:00', '13:00') }, { '2026-07-02': [U('K0', '17:00', '19:00')] }, '2026-07-02'), ['unc', 'unknownCode', 630, 'K0', 'depois']);

  // R18 · O SÍTIO EM DÚVIDA NÃO DESCE O MÍNIMO ABAIXO DO PERÍODO QUE O PRÓPRIO CÓDIGO FAZ. Fora da base o mínimo é "o serviço precedente
  // ou 10 h, o que for maior" (ORO.FTL.235(b)). Voo que volta à base a 1/7; a 2/7 um código das 05:00 às 08:00 e escritório das 09:00 às
  // 17:00; assistência no aeroporto às 04:00 de 3/7, 11 h depois. Se o código for o voo que leva o tripulante para fora, é do mesmo
  // período do escritório (1 h entre os dois): 05:00–17:00 são 12 h, e o mínimo fora da base também são 12 h. Curto em todas as leituras —
  // a R6 dava "incerto, 10 h a 12 h".
  const d18 = { '2026-07-01': F('08:00', '12:00'), '2026-07-02': off('09:00', '17:00'), '2026-07-03': sba('04:00', '18:00') };
  eq('R18: código colado antes do escritório, 12 h com ele → curto', pairOf(d18, { '2026-07-02': [U('KP', '05:00', '08:00')] }, '2026-07-03'), ['bad', null, 660, null, null]);
  eq('R18: … e o "Repouso até" parte das 12 h', need(d18, '2026-07-02', { '2026-07-02': [U('KP', '05:00', '08:00')] }), [720, 1080, 'unknownCode', 'KP', 'colado']);
  // … com o código na véspera (outro dia: não é o mesmo período) o escritório são 8 h e fora da base bastam 10 h: incerto, como estava.
  eq('R18: o mesmo código na véspera → incerto pelo sítio', pairOf(d18, { '2026-07-01': [U('KP', '15:00', '18:00')] }, '2026-07-03'), ['unc', 'unknownCode', 660, 'KP', 'sítio']);
  // … e no mesmo dia mas 11 h antes do escritório (00:00–01:00; escritório das 12:00 às 20:00; assistência às 07:00): houve 10 h entre os
  // dois, o voo e o escritório podem ser dois períodos, e fora da base bastam 10 h → incerto.
  eq('R18: código 11 h antes do escritório, no mesmo dia → incerto pelo sítio', pairOf({ '2026-07-01': F('08:00', '12:00'), '2026-07-02': off('12:00', '20:00'), '2026-07-03': sba('07:00', '18:00') }, { '2026-07-02': [U('KP', '00:00', '01:00')] }, '2026-07-03'), ['unc', 'unknownCode', 660, 'KP', 'sítio']);

  // R18 (acerto, as mesmas escalas da 2.ª revisão conferidas outra vez) · … MAS DEPOIS DE UMA ASSISTÊNCIA EM CASA A PONTA DE BAIXO É O PISO DO
  // SÍTIO. A assistência em casa (ou no hotel) não é serviço para o repouso (GM1 CS FTL.1.225(c); EASA FAQ 47630): numa das leituras o
  // mínimo depois dela é só o piso — 12 h na base, 10 h fora (ORO.FTL.235(a)(1)/(b)) — por mais longo que seja o período de antes. Com um
  // código que pode ser o voo que levou o tripulante para fora, a ponta de baixo desce às 10 h. A R18 somava o código ao "serviço
  // precedente" também aqui, e a ponta de baixo ficava nas 12 h (2 h acima do que uma leitura pede).
  {
    const dSb = { '2026-07-01': sba('08:00', '09:00'), '2026-07-02': sbh('21:00', '07:30') };
    eq('R18 (acerto): código colado antes de uma assistência em casa → de 10 h', need(dSb, '2026-07-02', { '2026-07-02': [U('K0', '07:00', '19:00')] }).slice(0, 4), [600, 1710, 'unknownCode', 'K0']);
    const dOffSb = { '2026-07-01': F('08:00', '12:00'), '2026-07-02': { ...off('09:00', '17:00'), extra: [sbh('18:00', '22:00')] } };
    eq('R18 (acerto): código, escritório e assistência em casa no fim do dia → de 10 h', need(dOffSb, '2026-07-02', { '2026-07-02': [U('KP', '05:00', '08:00')] }).slice(0, 4), [600, 1260, 'unknownCode', 'KP']);
    // … também com um escritório de 13 h antes da assistência: o piso não olha para ele (ficava nas 12 h, sem falar do código).
    const dLong = { '2026-07-01': F('08:00', '12:00'), '2026-07-03': { ...off('06:00', '19:00'), extra: [sbh('20:00', '22:00')] } };
    eq('R18 (acerto): escritório de 13 h e assistência em casa, com um código na véspera → de 10 h a 13 h', need(dLong, '2026-07-03', { '2026-07-02': [U('KR', '10:00', '12:00')] }).slice(0, 4), [600, 780, 'unknownCode', 'KR']);
    eq('R18 (acerto): … e sem o código fica como estava (12 h a 13 h, as duas leituras da assistência)', need(dLong, '2026-07-03', {}).slice(0, 3), [720, 780, 'standbyHome']);
    // A assistência em casa no INÍCIO do bloco: o período que o código faz conta até ao 1.º serviço verdadeiro (03:00–18:00 são 15 h, e
    // fora da base o mínimo seriam 15 h) — a ponta de baixo fica nas 12 h (contava só até à assistência, e descia às 10 h sem razão).
    const dSbOff = { '2026-07-01': F('08:00', '12:00'), '2026-07-02': { ...sbh('05:00', '09:00'), extra: [off('10:00', '18:00')] } };
    eq('R18 (acerto): código antes da assistência em casa que abre o dia → a ponta de baixo fica nas 12 h', need(dSbOff, '2026-07-02', { '2026-07-02': [U('KQ', '03:00', '04:00')] }).slice(0, 1), [720]);
    // … salvo com 10 h ou mais entre essa assistência e o serviço seguinte: fora da base a assistência pede 10 h (ORO.FTL.235(b)) e os dois
    // já não são o mesmo período — o código fica no primeiro, e depois do segundo bastam 10 h (assistência em casa das 02:30 às 10:00,
    // escritório das 20:00 às 23:00, código da 01:00 à 01:30: na base são um só bloco, porque aí a assistência pede 12 h).
    const dSplit = { '2026-07-01': { ...sbh('02:30', '10:00'), extra: [off('20:00', '23:00')] } };
    eq('R18 (acerto): … com 10 h entre a assistência e o escritório → de 10 h', ((r) => [r[0], r[2], r[3]])(need(dSplit, '2026-07-01', { '2026-07-01': [U('K0', '01:00', '01:30')] })), [600, 'unknownCode', 'K0']);
  }

  // R21 · O CÓDIGO QUE LIGA A ASSISTÊNCIA EM CASA A UM VOO DO MESMO DIA (o conferidor por leituras, depois da R17). Um código logo depois de
  // uma assistência em casa que já acabou, se for um SERVIÇO EM TERRA, fica no bloco dela (a regra dos blocos: mesmo dia, sem o repouso
  // mínimo pelo meio); e um voo a seguir a ele no mesmo dia — conhecido, ou outro código — fica no mesmo bloco, sem bifurcação nenhuma
  // (antes do voo está um serviço, não a assistência). O bloco passa a ter um PSV e começa na assistência, que não é repouso ("free of
  // all duties, standby and reserve", ORO.FTL.105(21)): o repouso antes do PSV é o de antes dela (ORO.FTL.235). Com um escritório
  // conhecido nessas horas a app dá "curto"; com o código, a R17 tinha deixado de dizer fosse o que fosse.
  const pair2 = (d, u, prev, next) => pv(restVerdicts(d, cx(u)).find((v) => v.prevIso === prev && v.nextIso === next));
  const d21 = { '2026-07-01': F('08:00', '18:00'), '2026-07-02': { ...sbh('02:00', '08:00'), extra: [F('21:00', '23:00')] } };
  eq('R21: escritório conhecido entre a assistência e o voo → curto (7 h 30 antes da assistência)', pair2({ ...d21, '2026-07-02': { ...sbh('02:00', '08:00'), extra: [off('12:00', '14:00'), F('21:00', '23:00')] } }, {}, '2026-07-01', '2026-07-02').slice(0, 3), ['bad', null, 450]);
  eq('R21: sem código, antes da assistência não há mínimo', pair2(d21, {}, '2026-07-01', '2026-07-02'), null);
  eq('R21: código entre a assistência e o voo do mesmo dia → incerto, com a frase da ligação', pair2(d21, { '2026-07-02': [U('K0', '12:00', '14:00')] }, '2026-07-01', '2026-07-02'), ['unc', 'unknownCode', 450, 'K0', 'ligação']);
  // O voo 11 h depois da assistência (a bifurcação da chamada): com o código lido como serviço não há bifurcação — o mesmo.
  eq('R21: … também com o voo a 11 h da assistência', pair2({ ...d21, '2026-07-02': { ...sbh('02:00', '08:00'), extra: [F('19:00', '21:00')] } }, { '2026-07-02': [U('K0', '12:00', '14:00')] }, '2026-07-01', '2026-07-02'), ['unc', 'unknownCode', 450, 'K0', 'ligação']);
  // Com 12 h ou mais entre o código e o voo (na base) já há um repouso entre os dois: o código não liga nada.
  eq('R21: código a 12 h 15 do voo → sem mínimo', pair2(d21, { '2026-07-02': [U('K0', '08:30', '08:45')] }, '2026-07-01', '2026-07-02'), null);
  // Dois códigos: o primeiro pode ser o serviço que liga, o segundo o voo.
  const d21b = { '2026-07-01': F('08:00', '18:00'), '2026-07-02': sbh('05:00', '13:00') };
  eq('R21: dois códigos depois da assistência (o 2.º pode ser o voo) → incerto', pair2(d21b, { '2026-07-02': [U('K1', '13:30', '14:00'), U('K0', '17:00', '19:00')] }, '2026-07-01', '2026-07-02'), ['unc', 'unknownCode', 630, 'K1', 'ligação']);
  eq('R21: … com 12 h ou mais entre os dois códigos → sem mínimo', pair2({ '2026-07-01': F('08:00', '18:00'), '2026-07-02': sbh('02:00', '06:00') }, { '2026-07-02': [U('K1', '06:30', '07:00'), U('K0', '19:30', '21:00')] }, '2026-07-01', '2026-07-02'), null);
  // Um código sozinho depois da assistência, sem voo nesse dia, continua sem dizer nada (a R17).
  eq('R21: um código sozinho, sem voo nesse dia → sem mínimo (a R17)', pair2(d21b, { '2026-07-02': [U('K0', '17:00', '19:00')] }, '2026-07-01', '2026-07-02'), null);
  // Com o repouso já cumprido antes da assistência (12 h do voo anterior) não há dúvida nenhuma.
  eq('R21: com 12 h de repouso antes da assistência → sem mínimo', pair2({ '2026-07-01': F('08:00', '13:30'), '2026-07-02': { ...sbh('02:00', '08:00'), extra: [F('21:00', '23:00')] } }, { '2026-07-02': [U('K0', '12:00', '14:00')] }, '2026-07-01', '2026-07-02'), null);
  {
    const st = restStatus(d21, '2026-07-02', at('2026-07-02', '01:00'), cx({ '2026-07-02': [U('K0', '12:00', '14:00')] }));
    const sg = (lang) => String(restItem(st, { status: 'ok', issues: [] }, lang).suggestion);
    eq('R21: a frase fala da assistência e do voo a seguir', [!!st.unkSbLink, /logo depois da tua assistência em casa/.test(sg('pt')), /right after your home standby/.test(sg('en')), /serviço em terra/.test(sg('pt'))], [true, true, true, false]);
    const sim = (lang) => issueText({ type: 'restBefore', status: 'unc', kind: 'unknownCode', actualMin: 450, unkCode: 'K0', unkIso: '2026-07-02', unkAfter: true, unkSbLink: true }, lang);
    eq('R21: … e na Simulação', [/logo depois da tua assistência em casa/.test(sim('pt')), /right after your home standby/.test(sim('en'))], [true, true]);
  }

  // R21 (acerto, as mesmas escalas da 2.ª revisão conferidas outra vez) · … TAMBÉM QUANDO O QUE VEM A SEGUIR AO CÓDIGO JÁ ESTÁ NO BLOCO DA
  // ASSISTÊNCIA. Voo até às 14:00 de 1/7; a 2/7 assistência em casa até às 04:30, um código das 06:30 às 14:30, outra assistência em
  // casa às 16:00 e um voo chamado durante ela. Sem o código, a 2.ª assistência cola-se à 1.ª e o voo não se junta (não há mínimo
  // antes da 1.ª). Com o código lido como serviço em terra, a 2.ª assistência fica colada a um serviço verdadeiro do mesmo dia e o voo
  // junta-se: o período começa na 1.ª assistência, e antes dela só houve 10 h (pedem-se 13 h 30) — "curto" com um escritório conhecido.
  {
    const dTwo = { '2026-07-01': F('00:30', '13:30'), '2026-07-02': { ...sbh('00:00', '04:30'), extra: [sbh('16:00', '00:00'), F('22:00', '05:30')] } };
    eq('R21 (acerto): escritório conhecido entre as duas assistências → curto', pair2({ ...dTwo, '2026-07-02': { ...sbh('00:00', '04:30'), extra: [off('06:30', '14:30'), sbh('16:00', '00:00'), F('22:00', '05:30')] } }, {}, '2026-07-01', '2026-07-02').slice(0, 3), ['bad', null, 600]);
    eq('R21 (acerto): sem código, antes da 1.ª assistência não há mínimo', pair2(dTwo, {}, '2026-07-01', '2026-07-02'), null);
    eq('R21 (acerto): código entre as duas assistências, voo chamado na 2.ª → incerto, com a frase da ligação', pair2(dTwo, { '2026-07-02': [U('K0', '06:30', '14:30')] }, '2026-07-01', '2026-07-02'), ['unc', 'unknownCode', 600, 'K0', 'ligação']);
    // O código entre a assistência e um escritório do mesmo dia: lido como voo, é ele o PSV desse período — chamado da assistência, o
    // repouso que conta é o de antes dela (10 h 30); senão, é a hora desde o fim dela. Em nenhuma das duas chega.
    const dOff = { '2026-07-01': F('08:00', '18:00'), '2026-07-02': { ...sbh('05:00', '09:00'), extra: [off('12:00', '15:00')] } };
    eq('R21 (acerto): código entre a assistência e o escritório do mesmo dia → incerto, com a frase da ligação', pair2(dOff, { '2026-07-02': [U('K1', '10:00', '11:00')] }, '2026-07-01', '2026-07-02'), ['unc', 'unknownCode', 630, 'K1', 'ligação']);
    eq('R21 (acerto): … e sem o código não há mínimo', pair2(dOff, {}, '2026-07-01', '2026-07-02'), null);
    // … e entre duas assistências em casa do mesmo dia (a 2.ª começa durante o código): 11 h antes da 1.ª.
    const dSbSb = { '2026-07-01': sbh('12:00', '19:30'), '2026-07-02': { ...sbh('06:30', '11:30'), extra: [sbh('23:00', '14:30')] } };
    eq('R21 (acerto): código entre duas assistências em casa do mesmo dia → incerto', pair2(dSbSb, { '2026-07-02': [U('K0', '21:00', '03:00')] }, '2026-07-01', '2026-07-02'), ['unc', 'unknownCode', 660, 'K0', 'ligação']);
    // A frase já não pode falar só de "um voo a seguir": o voo pode ser o próprio código.
    const st = restStatus(dOff, '2026-07-02', at('2026-07-02', '04:00'), cx({ '2026-07-02': [U('K1', '10:00', '11:00')] }));
    const sg = (lang) => String(restItem(st, { status: 'ok', issues: [] }, lang).suggestion);
    eq('R21 (acerto): a frase serve as duas leituras (o código é o voo, ou liga a um voo)', [!!st.unkSbLink, /logo depois da tua assistência em casa/.test(sg('pt')), /Se houver um voo nesse período/.test(sg('pt')), /right after your home standby/.test(sg('en')), /If there is a flight in that period/.test(sg('en')), /com um voo a seguir/.test(sg('pt'))], [true, true, true, true, true, false]);
    const sim = (lang) => issueText({ type: 'restBefore', status: 'unc', kind: 'unknownCode', actualMin: 630, unkCode: 'K1', unkIso: '2026-07-02', unkAfter: true, unkSbLink: true }, lang);
    eq('R21 (acerto): … e na Simulação', [/logo depois da tua assistência em casa/.test(sim('pt')), /se houver um voo nesse período/.test(sim('pt')), /right after your home standby/.test(sim('en')), /if there is a flight in that period/.test(sim('en'))], [true, true, true, true]);
  }

  // R20 · DEPOIS DE UMA ASSISTÊNCIA EM CASA SEM SERVIÇO CONHECIDO ANTES DELA (um erro antigo, achado 6 da 2.ª revisão). Numa das leituras o
  // mínimo depois da assistência mede-se pelo último serviço verdadeiro (CS FTL.1.225(b)(4); ORO.FTL.235(a)(1)) — e esse pode ser um
  // código: das 16:00 de 1/7 às 04:00 de 2/7 são 12 h, que podem pedir até 18 h; a assistência começa 12 h depois e o voo vem 14 h depois
  // dela. Com um serviço conhecido antes do código a app já o via (R3); sem nenhum, saía da conta antes de olhar para os códigos: "certo".
  const d20 = { '2026-07-02': sbh('16:00', '22:00'), '2026-07-03': F('12:00', '18:00', 'LIS-OPO', 1) };
  const k20 = { '2026-07-01': [U('KS', '16:00', '04:00')] };
  eq('R20: sem códigos → 12 h, certo', need(d20, '2026-07-02', {}), [720, 720, null, null, null]);
  eq('R20: código de 12 h que acaba 12 h antes da assistência → 12 h a 18 h', need(d20, '2026-07-02', k20).slice(0, 4), [720, 1080, 'unknownCode', 'KS']);
  eq('R20: … o voo 14 h depois da assistência → incerto', pairOf(d20, k20, '2026-07-03').slice(0, 2), ['unc', 'unknownCode']);
  // Com 18 h entre o código e a assistência já houve o mais que ele pode pedir: fica o piso.
  eq('R20: com 18 h entre o código e a assistência → certo', pairOf({ '2026-07-02': sbh('22:00', '23:30'), '2026-07-03': F('13:30', '18:00', 'LIS-OPO', 1) }, k20, '2026-07-03').slice(0, 2), ['ok', null]);

  // R19 · A FRASE DO SÍTIO SEM VOO NENHUM. A dúvida do sítio também existe sem chegada conhecida (R6: o sítio é o valor por omissão, na
  // base, e um código dos últimos 7 dias pode ser um voo) — mas aí não há "último voo" de que falar: escritório a 2/7 e assistência no
  // aeroporto a 3/7, com um código a 1/7. As frases diziam "depois do teu último voo".
  const d19 = { '2026-07-02': off('12:00', '19:00'), '2026-07-03': sba('06:00', '12:00') };
  const k19 = { '2026-07-01': [U('KP', '15:00', '18:00')] };
  const st19 = restStatus(d19, '2026-07-02', at('2026-07-02', '20:00'), cx(k19));
  const s19 = (st, lang) => String(restItem(st, { status: 'ok', issues: [] }, lang).suggestion);
  eq('R19: sem voo nenhum, a frase do sítio não fala do "último voo"', [!!st19.unkPlace, /não se sabe onde ficaste/.test(s19(st19, 'pt')), /último voo/.test(s19(st19, 'pt'))], [true, true, false]);
  eq('R19: … em inglês', [/where you ended up is unknown/.test(s19(st19, 'en')), /last flight/.test(s19(st19, 'en'))], [true, false]);
  const st19f = restStatus({ '2026-07-01': F('08:00', '12:00'), ...d19 }, '2026-07-02', at('2026-07-02', '20:00'), cx(k19));
  eq('R19: com um voo antes do código, a frase continua a dizê-lo', [!!st19f.unkPlace, /depois do teu último voo/.test(s19(st19f, 'pt')), /after your last flight/.test(s19(st19f, 'en'))], [true, true, true]);
  const i19 = (x, lang) => issueText({ type: 'restBefore', status: 'unc', kind: 'unknownCode', actualMin: 660, unkCode: 'KP', unkIso: '2026-07-01', unkPlace: true, ...x }, lang);
  eq('R19: … e na Simulação', [/último voo/.test(i19({ unkNoArr: true }, 'pt')), /last flight/.test(i19({ unkNoArr: true }, 'en')), /não se sabe onde ficaste/.test(i19({ unkNoArr: true }, 'pt')), /depois do último voo/.test(i19({}, 'pt'))], [false, false, true, true]);
}

// ── 3g · OS ERROS ANTIGOS QUE A 2.ª REVISÃO INDEPENDENTE DEIXOU ANOTADOS (sessão Fable 5.2, 2026-12-25/26; o Nuno: "corrige os 3") ──
// Seis achados (5, 7, 8, 9, 11 e 12) que o motor gravado em 1394f22 já tinha, mais o do conferidor dos subconjuntos (um código sem horas
// que tirava uma dúvida). Cada regra tem aqui o cenário exato da revisão e o caso que a limita.
{
  const G = (kind, rep, on) => ({ kind, report_time: rep, block_on: on, signOff: on, sectors: 0, flight_minutes: 0, route: '' });
  const off = (a, b) => G('office', a, b), trn = (a, b) => G('training', a, b), sbh = (a, b) => G('standby_home', a, b), sba = (a, b) => G('standby_airport', a, b);
  const cx = (u) => ({ ...C, unknown: u });
  const flag = (v) => (v.unkSbCut ? 'corta' : v.unkSbLink ? 'ligação' : v.unkSb ? 'assistência' : v.unkAfter ? 'depois' : v.unkPlace ? 'sítio' : v.unkGround ? 'terra' : v.unkGlued ? 'colado' : v.unkPrev ? 'antes' : null);
  const pv = (v) => (v ? [v.status, v.kind || null, v.actualMin, v.unkCode || null, flag(v)] : null);
  const pairOf = (d, u, next) => pv(restVerdicts(d, cx(u)).find((v) => v.nextIso === next));
  const need = (d, iso, u) => { const r = restUntilAfter(d, iso, cx(u)); return [r.uncertain ? r.requiredLoMin : r.requiredMin, r.uncertain ? r.requiredHiMin : r.requiredMin, r.uncertain ? r.why : null, r.unkCode || null, flag(r)]; };

  // R22 · A PARTIDA DO BLOCO SEGUINTE SÓ TIRA A DÚVIDA DO SÍTIO SE A CONFIRMAR (achado 5). O piso é do sítio onde COMEÇA o PSV seguinte —
  // 12 h na base, 10 h fora (ORO.FTL.235(a)(1)/(b)). Escritório a 2/7 sem chegada nenhuma conhecida antes (o sítio é o valor por omissão,
  // a base), um código na véspera e, 11 h depois do escritório, um voo que parte de MADRID. Se o código for o voo que levou o tripulante
  // para Madrid, o PSV começa fora da base e bastam 10 h. A regra do sítio saía da conta logo que o bloco seguinte tinha rota ("é ele que
  // diz onde começa o PSV") — e ficava o piso da base: "curto", onde uma leitura diz "certo".
  const d22 = { '2026-07-02': off('12:00', '19:00'), '2026-07-03': F('06:00', '10:00', 'MAD-LIS', 1) };
  const k22 = { '2026-07-01': [U('KM', '15:00', '18:00')] };
  eq('R22: código na véspera, escritório e voo que parte de fora com 11 h → incerto pelo sítio', pairOf(d22, k22, '2026-07-03'), ['unc', 'unknownCode', 660, 'KM', 'sítio']);
  eq('R22: … e o "Repouso até" do escritório vai de 10 h a 12 h', need(d22, '2026-07-02', k22), [600, 720, 'unknownCode', 'KM', 'sítio']);
  eq('R22: … sem chegada conhecida, a frase não fala do "último voo"', !!restVerdicts(d22, cx(k22)).find((v) => v.nextIso === '2026-07-03').unkNoArr, true);
  eq('R22: com menos de 10 h continua curto (o mínimo de todas as leituras)', pairOf({ ...d22, '2026-07-02': off('12:00', '20:30') }, k22, '2026-07-03'), ['bad', null, 570, null, null]);
  eq('R22: … mas o "Repouso até" continua a ir de 10 h a 12 h', need({ ...d22, '2026-07-02': off('12:00', '20:30') }, '2026-07-02', k22), [600, 720, 'unknownCode', 'KM', 'sítio']);
  // Se o voo seguinte parte da BASE, a rota confirma o sítio que a app já dava: curto em todas as leituras coerentes, como estava.
  eq('R22: o voo seguinte parte da base → a rota confirma o sítio: curto', pairOf({ ...d22, '2026-07-03': F('06:00', '10:00', 'LIS-MAD', 1) }, k22, '2026-07-03'), ['bad', null, 660, null, null]);
  // Depois de uma assistência em casa (achado 5b): código de 12 h na véspera e, três dias depois, um voo que parte do Porto.
  eq('R22: assistência em casa, com o voo seguinte a partir de fora → a ponta de baixo desce às 10 h', need({ '2026-07-01': sbh('09:00', '17:00'), '2026-07-04': F('20:00', '21:30', 'OPO-LIS-OPO') }, '2026-07-01', { '2026-06-30': [U('KM', '09:30', '21:30')] }).slice(0, 4), [600, 2130, 'unknownCode', 'KM']);
  // Dois códigos (achado 5c): um antes do escritório e outro depois — a ida e a volta. O voo conhecido que vem a seguir parte da base, mas
  // já não confirma nada: o PSV seguinte pode ser o código da volta, que começa fora.
  const d22c = { '2026-07-02': off('09:00', '17:00'), '2026-07-04': F('20:00', '21:30', 'LIS-MAD', 1) };
  eq('R22: um código antes e outro depois (a ida e a volta) → de 10 h a 12 h', need(d22c, '2026-07-02', { '2026-07-01': [U('K0', '09:30', '13:30')], '2026-07-03': [U('K1', '12:00', '16:00')] }), [600, 720, 'unknownCode', 'K0', 'sítio']);
  eq('R22: … só com o código de antes, a partida da base confirma o sítio → 12 h', need(d22c, '2026-07-02', { '2026-07-01': [U('K0', '09:30', '13:30')] }), [720, 720, null, null, null]);
  // (3.ª revisão independente, 2026-12-26, achado 9 — uma regressão da R22.) "A VIAGEM DE VOLTA" PEDE DOIS CÓDIGOS: um que pode ser a ida
  // e outro, diferente e depois dele, que pode ser a volta. Um só código não faz os dois papéis: com um que começa antes de o escritório
  // acabar e acaba depois dele, a app punha o sítio em dúvida, e 10 h 30 de repouso antes de um voo que parte de Lisboa passavam de
  // "curto" a "incerto". Em nenhuma leitura chegam: sem o código são 10 h 30 para um mínimo de 12 h (o PSV começa na base, ORO.FTL.235
  // (a)(1)); com ele como serviço o repouso conta do fim dele e é ainda menor.
  const d22r = { '2026-07-02': off('09:00', '17:30'), '2026-07-03': F('04:00', '10:00') };
  const k22r = { '2026-07-02': [U('KB', '17:00', '19:00')] };
  eq('R22: um só código, a acabar depois do escritório, e o voo seguinte a partir da base → curto, como no gravado', pairOf(d22r, k22r, '2026-07-03'), ['bad', null, 630, null, null]);
  eq('R22: … e o "Repouso até" do escritório volta às 12 h (sem a dúvida do sítio)', [need(d22r, '2026-07-02', k22r)[0], need(d22r, '2026-07-02', k22r)[4]], [720, null]);
  eq('R22: … depois de uma assistência no aeroporto, com o código a começar durante ela → curto', pairOf({ '2026-07-02': sba('14:00', '22:00'), '2026-07-03': { ...sbh('08:30', '20:00'), extra: [F('12:00', '18:00')] } }, { '2026-07-02': [U('KA', '20:00', '23:30')] }, '2026-07-03'), ['bad', null, 630, null, null]);
  // … e um código que só começa DEPOIS da apresentação do voo seguinte não diz nada sobre onde o tripulante estava antes dele: o
  // veredicto é o mesmo que sem o código.
  const d22s = { '2026-07-01': { ...off('06:00', '09:30'), extra: [sbh('20:30', '08:00')] }, '2026-07-02': F('00:00', '02:30', 'OPO-LIS', 1) };
  eq('R22: um código depois do voo seguinte não põe em dúvida o sítio antes dele', pairOf(d22s, { '2026-07-02': [U('K0', '03:30', '07:30')] }, '2026-07-02'), pairOf(d22s, {}, '2026-07-02'));
  eq('R22: … (e esse veredicto não fala do código)', pairOf(d22s, { '2026-07-02': [U('K0', '03:30', '07:30')] }, '2026-07-02').slice(3), [null, null]);
  // … E NO PAR, com o voo seguinte a partir do sítio esperado, nem com dois códigos: esse PSV começa na base em todas as leituras (12 h,
  // ORO.FTL.235(a)(1)), e com o código da volta como serviço o repouso antes dele é ainda menor. A ida e a volta só contam para o
  // "Repouso até" do escritório — aí o PSV seguinte pode ser o código da volta, que começa fora da base (10 h, ORO.FTL.235(b)) — e
  // só se ela for um PSV À PARTE: 1 h depois do escritório, no mesmo dia, é o mesmo período de serviço em todas as leituras (a regra dos
  // blocos), o repouso começa depois dela e o PSV seguinte é o voo, a partir da base (12 h).
  const d22p = { '2026-07-02': off('09:00', '17:00'), '2026-07-03': F('04:00', '08:00', 'LIS-MAD', 1) };
  const k22p = { '2026-07-01': [U('K0', '09:30', '13:30')], '2026-07-02': [U('K1', '18:00', '19:00')] };
  eq('R22: a ida e a volta, e o voo seguinte a partir da base 11 h depois → o par continua curto, como no gravado', pairOf(d22p, k22p, '2026-07-03'), ['bad', null, 660, null, null]);
  eq('R22: … e o "Repouso até" do escritório fica nas 12 h (a volta, 1 h depois, é do mesmo período: o PSV seguinte é o voo)', need(d22p, '2026-07-02', k22p)[0], 720);
  const k22q = { '2026-07-01': [U('K0', '09:30', '13:30')], '2026-07-03': [U('K1', '01:00', '03:00')] };
  eq('R22: a volta no dia seguinte, 8 h depois do escritório → o par é curto na mesma (12 h em todas as leituras)', pairOf(d22p, k22q, '2026-07-03'), ['bad', null, 660, null, null]);
  eq('R22: … e aí o "Repouso até" do escritório desce às 10 h (o PSV seguinte pode ser o código da volta, fora da base)', need(d22p, '2026-07-02', k22q)[0], 600);
  // … e DEPOIS DE UMA ASSISTÊNCIA EM CASA a volta é sempre um PSV à parte, mesmo 2 h depois dela no mesmo dia: a assistência em casa não
  // é serviço para o repouso (CS FTL.1.225(b)(4); EASA FAQ 47630) e não se junta a um voo pela regra do mesmo dia — ou o voo foi chamado
  // nela, ou já estava na escala. O "Repouso até" continua a descer às 10 h (as escalas 568, 1739 e 2203 das provas, grupo "s").
  const d22h = { '2026-07-01': sbh('03:30', '18:30'), '2026-07-02': F('16:30', '22:00') };
  const k22h = { '2026-06-30': [U('K1', '21:30', '23:30')], '2026-07-01': [U('K0', '20:30', '22:30')] };
  eq('R22: assistência em casa, a ida na véspera e a volta 2 h depois dela → o "Repouso até" desce às 10 h', need(d22h, '2026-07-01', k22h)[0], 600);
  eq('R22: … sem a ida não desce', need(d22h, '2026-07-01', { '2026-07-01': k22h['2026-07-01'] })[0], 720);
  // … MAS NO PAR A DÚVIDA FICA quando o código da volta deixa, antes DELE, o repouso que fora da base chega: se a volta é o 1.º voo do
  // período seguinte (colada à frente do voo conhecido) ou um PSV à parte, o repouso que conta é o que houve até ELA, e ela começa
  // fora da base (10 h, ORO.FTL.235(b)). Voo até às 23:30, a ida às 13:00, formação até às 21:30, a volta às 07:30 e o voo de Lisboa
  // às 08:30: 11 h para 12 h na base, mas 10 h até à volta — "Sim" numa leitura (a escala 2339 das provas, grupo "x"). Com a volta
  // às 06:00 são 8 h 30 até ela: curto em todas as leituras.
  const d22v = { '2026-07-01': F('15:00', '23:30'), '2026-07-02': trn('18:00', '21:30'), '2026-07-03': F('08:30', '11:00') };
  const k22v = (a, b) => ({ '2026-07-02': [U('K0', '13:00', '15:00')], '2026-07-03': [U('K1', a, b)] });
  eq('R22: a volta 10 h depois da formação, colada à frente do voo → o par fica incerto (o sítio)', pairOf(d22v, k22v('07:30', '08:00'), '2026-07-03'), ['unc', 'unknownCode', 660, 'K0', 'sítio']);
  eq('R22: … a volta 8 h 30 depois → curto em todas as leituras', pairOf(d22v, k22v('06:00', '06:30'), '2026-07-03'), ['bad', null, 660, null, null]);
  // Dois códigos por cima do fim do escritório são do mesmo período dele (a regra dos blocos): nenhum é uma volta à parte.
  const k22o = { '2026-07-02': [U('KA', '16:00', '20:00'), U('KB', '17:00', '19:00')] };
  eq('R22: dois códigos por cima um do outro no fim do escritório → curto, e o "Repouso até" fica nas 12 h', [pairOf(d22r, k22o, '2026-07-03'), need(d22r, '2026-07-02', k22o)[0]], [['bad', null, 630, null, null], 720]);

  // R23 · O REPOUSO TALVEZ REDUZIDO LÊ-SE TAMBÉM NA LINHA DA CHAMADA (achado 7). Voo das 16:00 às 04:00 com um código colado antes dele
  // (04:00–14:00); assistência em casa 18 h depois; voo 3 h depois de a assistência acabar (a bifurcação: chamado durante ela, ou não) e
  // outro voo no dia seguinte. Se o voo foi atribuído durante a assistência, o repouso antes dele é o de antes dela (CS FTL.1.225(b)(5)):
  // 18 h. Com o código, o período do 1.º voo pode pedir até 28 h 30 — as 18 h podem ter sido um repouso reduzido, e o repouso depois do
  // voo chamado aumenta pela diferença (CS FTL.1.235(c)(3)): 12 h + 10 h 30. Só se lia a linha "sem chamada" (3 h: nem repouso reduzido é).
  const d23 = { '2026-07-03': F('16:00', '04:00'), '2026-07-04': sbh('22:30', '08:00'), '2026-07-05': F('11:00', '18:30'), '2026-07-06': F('10:00', '11:00') };
  const k23 = { '2026-07-03': [U('KR', '04:00', '14:00')] };
  eq('R23: sem o código → 12 h, certo', need(d23, '2026-07-05', {}), [720, 720, null, null, null]);
  eq('R23: código colado antes do voo de antes da assistência → 12 h a 22 h 30', need(d23, '2026-07-05', k23), [720, 1350, 'unknownCode', 'KR', 'antes']);
  eq('R23: … o voo 15 h depois → incerto', pairOf(d23, k23, '2026-07-06'), ['unc', 'unknownCode', 900, 'KR', 'antes']);
  // Com 42 h entre o 1.º voo e a assistência já houve o mais que esse período pode pedir, com o código e tudo (28 h 30): nada aumenta.
  const d23x = { '2026-07-03': F('16:00', '04:00'), '2026-07-05': sbh('22:30', '08:00'), '2026-07-06': F('11:00', '18:30'), '2026-07-07': F('10:00', '11:00') };
  eq('R23: com 42 h entre o 1.º voo e a assistência → 12 h, certo', need(d23x, '2026-07-06', k23), [720, 720, null, null, null]);
  eq('R23: … e o voo 15 h depois → certo', pairOf(d23x, k23, '2026-07-07').slice(0, 2), ['ok', null]);

  // R24 · DEPOIS DE UMA ASSISTÊNCIA EM CASA, O ÚLTIMO SERVIÇO VERDADEIRO LEVA TUDO O QUE OS CÓDIGOS LHE PODEM PEDIR (achados 8a e 8b). Numa
  // das leituras o mínimo depois da assistência mede-se pelo último serviço verdadeiro (CS FTL.1.225(b)(4)). O que esse serviço pode pedir
  // com os códigos de antes dele é o mesmo que a app já mostra no "Repouso até" DELE — também o repouso talvez reduzido um serviço mais
  // atrás (8a) e a linha da chamada (8b). Depois da assistência só se viam os códigos colados ou logo atrás desse serviço.
  const d24 = { '2026-07-01': F('22:00', '05:30', 'LIS-OPO', 1), '2026-07-02': F('19:00', '00:30', 'OPO-LIS-OPO'), '2026-07-03': sbh('04:00', '16:00'), '2026-07-04': F('12:00', '17:30', 'OPO-LIS', 1) };
  const k24 = { '2026-07-01': [U('KA', '01:00', '13:00')] };
  eq('R24: sem o código, depois da assistência → 10 h, certo', need(d24, '2026-07-03', {}), [600, 600, null, null, null]);
  eq('R24: depois do voo de antes da assistência → 10 h a 30 h (já era assim)', need(d24, '2026-07-02', k24).slice(0, 4), [600, 1800, 'unknownCode', 'KA']);
  eq('R24: … e depois da assistência em casa também (o repouso reduzido um serviço mais atrás)', need(d24, '2026-07-03', k24).slice(0, 4), [600, 1800, 'unknownCode', 'KA']);
  eq('R24: … o voo 20 h depois da assistência → incerto', pairOf(d24, k24, '2026-07-04').slice(0, 4), ['unc', 'unknownCode', 1200, 'KA']);
  eq('R24: … e essas 20 h podem ter sido um repouso reduzido: o de depois desse voo vai até 22 h', need(d24, '2026-07-04', k24).slice(0, 4), [720, 1320, 'unknownCode', 'KA']);
  const d24b = { '2026-07-01': { ...sbh('03:30', '14:00'), extra: [F('19:00', '23:30', 'LIS-OPO', 1)] }, '2026-07-02': sbh('16:00', '21:00'), '2026-07-03': F('12:00', '18:00', 'OPO-LIS', 1) };
  const k24b = { '2026-07-01': [U('KB', '00:30', '01:00')] };
  eq('R24: depois do voo chamado → 10 h a 27 h 30 (já era assim)', need(d24b, '2026-07-01', k24b).slice(0, 4), [600, 1650, 'unknownCode', 'KB']);
  eq('R24: … e depois da assistência do dia seguinte também (a linha da chamada)', need(d24b, '2026-07-02', k24b).slice(0, 4), [600, 1650, 'unknownCode', 'KB']);
  eq('R24: … o voo 15 h depois dessa assistência → incerto', pairOf(d24b, k24b, '2026-07-03').slice(0, 4), ['unc', 'unknownCode', 900, 'KB']);
  eq('R24: … e o repouso depois desse voo vai até 24 h 30', need(d24b, '2026-07-03', k24b).slice(0, 4), [720, 1470, 'unknownCode', 'KB']);

  // R25 · UM SERVIÇO EM TERRA NUM BLOCO SÓ DELE DEPOIS DO ÚLTIMO PSV (achado 9). As horas a mais de um PSV — as do prolongamento, os pisos de
  // 14 h, o aumento depois de um repouso talvez reduzido — podem ainda pedir-se ao repouso de depois de um escritório, se desde esse PSV
  // não houve nenhum repouso com o mínimo dele (a regra 'groundBetween' do motor). Com um código, o que o PSV pode pedir é o que a app já
  // mostra no "Repouso até" dele: voo com um código colado depois (17:30–01:30), voo 13 h depois, escritório 14 h depois desse voo e outro
  // voo no dia seguinte. Depois do escritório só se via o mínimo sem códigos, e saía "certo".
  const d25 = { '2026-07-01': F('08:30', '16:00'), '2026-07-02': F('14:30', '02:30'), '2026-07-03': off('17:00', '19:00'), '2026-07-04': F('10:00', '14:30') };
  const k25 = { '2026-07-01': [U('KG', '17:30', '01:30')] };
  eq('R25: sem o código, depois do escritório → 12 h, certo', need(d25, '2026-07-03', {}), [720, 720, null, null, null]);
  eq('R25: depois do voo → 12 h 30 a 20 h 30 (já era assim)', need(d25, '2026-07-02', k25).slice(0, 4), [750, 1230, 'unknownCode', 'KG']);
  eq('R25: … e depois do escritório, 14 h depois desse voo → 12 h a 20 h 30', need(d25, '2026-07-03', k25), [720, 1230, 'unknownCode', 'KG', 'terra']);
  eq('R25: … o voo 15 h depois do escritório → incerto', pairOf(d25, k25, '2026-07-04'), ['unc', 'unknownCode', 900, 'KG', 'terra']);
  {
    const st = restStatus(d25, '2026-07-03', at('2026-07-03', '20:00'), cx(k25));
    const sg = (lang) => String(restItem(st, { status: 'ok', issues: [] }, lang).suggestion);
    eq('R25: a frase do Início fala do último voo e do serviço em terra pelo meio', [st.status, !!st.unkGround, /antes do teu último voo/.test(sg('pt')), /pelo meio houve um serviço em terra/.test(sg('pt')), /before your last flight/.test(sg('en')), /a ground duty in between/.test(sg('en'))], ['warn', true, true, true, true, true]);
    const sim = (lang) => issueText({ type: 'restBefore', status: 'unc', kind: 'unknownCode', actualMin: 900, unkCode: 'KG', unkIso: '2026-07-01', unkGround: true }, lang);
    eq('R25: … e na Simulação', [/antes do último voo/.test(sim('pt')), /serviço em terra/.test(sim('pt')), /before the last flight/.test(sim('en')), /ground duty/.test(sim('en'))], [true, true, true, true]);
  }
  // Com 20 h 30 entre o voo e o escritório já houve o mais que o voo pode pedir: depois do escritório fica o mínimo dele.
  eq('R25: com 20 h 30 entre o voo e o escritório → 12 h, certo', need({ ...d25, '2026-07-03': off('23:30', '23:45') }, '2026-07-03', k25), [720, 720, null, null, null]);
  // (3.ª revisão independente, 2026-12-26, achado 10.) A R25 VALE TAMBÉM, DE PROPÓSITO, PARA UM SERVIÇO CERTO A QUE FALTA UMA HORA, sem
  // código nenhum (é "tempo que pode ser serviço e a escala não diz", como um código). Escritório a 1/7 só com a hora de fim (06:00), voo
  // a 2/7, formação a 3/7 e voo a 5/7. O "Repouso até" do voo de 2/7 já ia de 10 h a 29 h 30 (o escritório pode ter acabado na madrugada
  // seguinte — a convenção dos serviços sem hora de início, ftl/unknownCodes.js `amb` — e o repouso antes do voo ter sido reduzido); a
  // formação veio 11 h 30 depois, e o repouso a seguir a ela dava "10 h, certo", sem nenhum repouso desse tamanho pelo meio. Agora os
  // dois dizem o mesmo teto, e o repouso antes do voo de 5/7 (21 h 30) fica incerto. Uma escala sem códigos muda, e é de propósito.
  const d25y = { '2026-07-01': off(null, '06:00'), '2026-07-02': F('20:30', '05:30', 'LIS-OPO', 1), '2026-07-03': trn('17:30', '02:30'), '2026-07-05': F('00:00', '03:30', 'OPO-LIS-OPO') };
  eq('R25: serviço sem hora de início antes do último voo, sem códigos → o "Repouso até" do voo e o da formação têm o mesmo teto', [need(d25y, '2026-07-02', {})[1] > 600, need(d25y, '2026-07-03', {})[1] === need(d25y, '2026-07-02', {})[1], need(d25y, '2026-07-03', {})[4]], [true, true, 'terra']);
  eq('R25: … e o repouso antes do voo seguinte fica incerto', pairOf(d25y, {}, '2026-07-05'), ['unc', 'unknownCode', 1290, null, 'terra']);
  eq('R25: … com a hora de início do escritório → certo, como sempre', pairOf({ ...d25y, '2026-07-01': off('00:00', '06:00') }, {}, '2026-07-05').slice(0, 2), ['ok', null]);
  {
    const st = restStatus(d25y, '2026-07-04', at('2026-07-04', '12:00'), cx({}));
    const sg = (lang) => String(restItem(st, { status: 'ok', issues: [] }, lang).suggestion);
    eq('R25: … o Início fala do serviço sem hora de início (não de um código)', [st.status, st.kind, /A 01\/07 a escala tem um serviço sem hora de início/.test(sg('pt')), /código/.test(sg('pt')), /On 01\/07 the roster has a duty without a start time/.test(sg('en'))], ['warn', 'unknownCode', true, false, true]);
    const sim = (lang) => issueText({ type: 'restBefore', status: 'unc', kind: 'unknownCode', actualMin: 1290, unkIso: '2026-07-01', unkWhy: 'noStart', unkGround: true }, lang);
    eq('R25: … e a Simulação não diz "se for um serviço" de um serviço que o é', [/se for um serviço/.test(sim('pt')), /sem essa hora, esse voo pode pedir mais repouso/.test(sim('pt')), /if it is a duty/.test(sim('en')), /without that time, that flight may call for more rest/.test(sim('en'))], [false, true, false, true]);
    // (4.ª revisão independente, achados 14 e 15.) Falta UMA hora: "sem essa hora" (dizia-se "sem as horas dele", que se lia como as do
    // voo); sem horas nenhumas, "sem essas horas". E o mesmo antes do serviço anterior, onde ainda se dizia "se for um serviço".
    const simT = (lang) => issueText({ type: 'restBefore', status: 'unc', kind: 'unknownCode', actualMin: 1290, unkIso: '2026-07-01', unkWhy: 'noTimes', unkGround: true }, lang);
    eq('4.ª rev. 14: … com um serviço sem horas nenhumas diz "sem essas horas"', [/sem essas horas, esse voo/.test(simT('pt')), /without those times, that flight/.test(simT('en'))], [true, true]);
    const simP = (lang) => issueText({ type: 'restBefore', status: 'unc', kind: 'unknownCode', actualMin: 700, unkIso: '2026-07-01', unkWhy: 'noStart', unkPrev: true }, lang);
    eq('4.ª rev. 15: … e antes do serviço anterior também não diz "se for um serviço"', [/se for um serviço/.test(simP('pt')), /sem essa hora, o repouso antes do serviço anterior pode ter sido reduzido/.test(simP('pt')), /if it is a duty/.test(simP('en')), /without that time, the rest before the previous duty may have been reduced/.test(simP('en'))], [false, true, false, true]);
  }

  // R26 · O CÓDIGO DEPOIS DE UMA ASSISTÊNCIA NO AEROPORTO DA VÉSPERA (achado 11). Um voo que se apresenta depois de uma assistência no
  // aeroporto do dia anterior, com menos do que o repouso mínimo pelo meio, pode ter sido atribuído durante ela ("if an assigned FDP
  // starts during airport standby", CS FTL.1.225(a)(2)): não houve repouso entre os dois, e "airport standby shall count in full as duty
  // period for the purpose of points ORO.FTL.210 and ORO.FTL.235" (ORO.FTL.225(c)) — a bifurcação que o motor já lê com um voo
  // conhecido. (3.ª revisão independente, achado 11: citava-se o ORO.FTL.225(d), que é dos outros serviços no aeroporto.) Assistência no aeroporto das 14:00 às 20:30; no dia seguinte um código às 06:30 (10 h depois) colado a uma formação. Se o
  // código for esse voo, o período começa às 14:00 da véspera: 23 h 30, que podem pedir até 27 h 30. Lia-se o código sozinho (7 h → 18 h).
  const d26 = { '2026-07-03': sba('14:00', '20:30'), '2026-07-04': trn('12:30', '13:30'), '2026-07-05': F('09:30', '20:30') };
  const k26 = { '2026-07-04': [U('KV', '06:30', '12:30')] };
  eq('R26: código 10 h depois da assistência no aeroporto, colado à formação → 12 h a 27 h 30', need(d26, '2026-07-04', k26), [720, 1650, 'unknownCode', 'KV', 'colado']);
  eq('R26: … o voo 20 h depois → incerto', pairOf(d26, k26, '2026-07-05').slice(0, 4), ['unc', 'unknownCode', 1200, 'KV']);
  eq('R26: … e o repouso depois desse voo pode aumentar (20 h podem ter sido um repouso reduzido)', need(d26, '2026-07-05', k26).slice(0, 4), [720, 1170, 'unknownCode', 'KV']);
  // Com 12 h entre a assistência e o código houve o repouso mínimo: não há bifurcação, e o período conta do código.
  eq('R26: com 12 h entre a assistência no aeroporto e o código → 12 h a 18 h, como estava', need({ ...d26, '2026-07-03': sba('12:00', '18:30') }, '2026-07-04', k26), [720, 1080, 'unknownCode', 'KV', 'colado']);
  // Depois de um ESCRITÓRIO da véspera não há bifurcação nenhuma (de um dia para o outro os serviços não se juntam): como estava.
  eq('R26: depois de um escritório da véspera → 12 h a 18 h, como estava', need({ ...d26, '2026-07-03': off('14:00', '20:30') }, '2026-07-04', k26), [720, 1080, 'unknownCode', 'KV', 'colado']);

  // R27 · UM CÓDIGO DURANTE A ASSISTÊNCIA EM CASA, ANTES DO VOO CHAMADO NO DIA SEGUINTE (achado 12a). Assistência das 19:30 às 07:30, um
  // código das 23:00 às 00:00 e o voo às 05:30, ainda durante a assistência. Sem o código é uma chamada: o repouso que conta é o de antes
  // da assistência. Se o código for um serviço, entre ele e o voo só houve assistência — que não é repouso ("free of all duties, standby
  // and reserve", ORO.FTL.105(21)) — e de um dia para o outro os dois não são o mesmo período: com um escritório conhecido nessas horas o
  // motor dá "curto" (5 h 30). A app não dizia nada.
  const d27 = { '2026-07-04': sbh('19:30', '07:30'), '2026-07-05': F('05:30', '14:00') };
  const k27 = { '2026-07-04': [U('KN', '23:00', '00:00')] };
  const before = (d, u, pick) => { const r = restAround(d, pick, cx(u)); return r ? pv(r.before) : 'sem serviço'; };
  const isFl = (s, iso) => s.kind === 'flight' && iso === '2026-07-05';   // o voo chamado (o de 5 de julho)
  eq('R27: escritório conhecido nessas horas → curto (5 h 30)', before({ ...d27, '2026-07-04': { ...sbh('19:30', '07:30'), extra: [off('23:00', '00:00')] } }, {}, isFl).slice(0, 3), ['bad', null, 330]);
  eq('R27: sem o código, antes do voo chamado não há nada a dizer', before(d27, {}, isFl), null);
  eq('R27: código durante a assistência, voo chamado no dia seguinte → incerto, no máximo 5 h 30', before(d27, k27, isFl), ['unc', 'unknownCode', 330, 'KN', 'corta']);
  eq('R27: … também nas Estatísticas (todos os repousos da escala)', pv(restVerdicts(d27, cx(k27)).find((v) => v.nextIso === '2026-07-05')), ['unc', 'unknownCode', 330, 'KN', 'corta']);
  // Com um serviço conhecido antes da assistência e o repouso cumprido antes dela (20 h): a dúvida é a mesma.
  eq('R27: com um voo 20 h antes da assistência → incerto pelo código', before({ '2026-07-03': F('10:00', '23:00'), ...d27 }, k27, isFl), ['unc', 'unknownCode', 330, 'KN', 'corta']);
  // No MESMO dia do voo os dois são um só período (a regra dos blocos: o serviço da chamada e o voo, sem repouso pelo meio): o repouso
  // que conta é o de antes da assistência, e aqui não há nada antes dela.
  eq('R27: código e voo no mesmo dia → nada (um só período)', before(d27, { '2026-07-05': [U('KN', '01:00', '02:00')] }, isFl), null);
  // Com o mais que o código pode pedir entre ele e o voo (18 h), também não.
  eq('R27: com 18 h entre o código e o voo → nada', before({ '2026-07-04': sbh('06:00', '03:00'), '2026-07-05': F('02:30', '09:00') }, { '2026-07-04': [U('KN', '07:30', '08:30')] }, isFl), null);
  // "Curto" pela leitura sem o código (10 h antes da assistência, na base): fica curto se também o for com o código como serviço — do
  // fim dele ao voo, menos do que o mínimo de todas as leituras desse sítio (12 h na base, 10 h fora); com isso ou mais, nessa leitura o
  // repouso antes do voo chega.
  const d27s = { '2026-07-03': F('16:00', '01:30'), '2026-07-04': sbh('12:00', '04:00'), '2026-07-05': F('03:30', '09:00') };
  eq('R27: curto sem o código → curto, sem código nenhum', before(d27s, {}, isFl).slice(0, 3), ['bad', null, 600]);
  eq('R27: … com o código 6 h 30 antes do voo → continua curto', before(d27s, { '2026-07-04': [U('KN', '20:00', '21:00')] }, isFl).slice(0, 3), ['bad', null, 600]);
  eq('R27: … com o código 11 h antes do voo, na base → continua curto', before(d27s, { '2026-07-04': [U('KN', '15:30', '16:30')] }, isFl).slice(0, 3), ['bad', null, 600]);
  eq('R27: … com o código 14 h 30 antes do voo → incerto', before(d27s, { '2026-07-04': [U('KN', '12:30', '13:00')] }, isFl), ['unc', 'unknownCode', 870, 'KN', 'corta']);
  {
    const it = restItem({ id: 'rest', status: 'warn', kind: 'unknownCode', actualMin: 870, unkCode: 'KN', unkIso: '2026-07-04', unkSb: true, unkSbCut: true }, { status: 'ok', issues: [] }, 'pt');
    eq('R27: … e o Início diz "no máximo" (sem o código já era curto)', String(it.answer), 'Incerto · no máximo 14 h 30 antes do report');
  }
  {
    const st = restStatus(d27, '2026-07-04', at('2026-07-04', '18:00'), cx(k27));
    const sg = (lang) => String(restItem(st, { status: 'ok', issues: [] }, lang).suggestion);
    eq('R27: o Início diz o mesmo antes de a assistência começar', [st.status, st.kind, st.actualMin, !!st.unkSbCut], ['warn', 'unknownCode', 330, true]);
    eq('R27: a frase fala da assistência, que não é repouso', [/durante a tua assistência em casa, antes do voo/.test(sg('pt')), /a assistência não é repouso/.test(sg('pt')), /during your home standby, before the flight/.test(sg('en')), /standby is not rest/.test(sg('en'))], [true, true, true, true]);
    const sim = (lang) => issueText({ type: 'restBefore', status: 'unc', kind: 'unknownCode', actualMin: 330, unkCode: 'KN', unkIso: '2026-07-04', unkSb: true, unkSbCut: true }, lang);
    eq('R27: … e na Simulação', [/durante a tua assistência em casa, antes do voo/.test(sim('pt')), /during your home standby, before the flight/.test(sim('en'))], [true, true]);
  }

  // R28 · SEM SERVIÇO ANTERIOR NA ESCALA, UM CÓDIGO TAMBÉM PODE FAZER DO BLOCO UM PSV (achado 12b). Assistência em casa das 06:30 às 13:30
  // com um código que começa durante ela (12:00): pode ser o voo da chamada, e o repouso que conta é o de antes da assistência (CS
  // FTL.1.225(b)(5)). Antes dela só há outro código, que acaba 10 h antes: se for um serviço, esse repouso pode não chegar. Com um serviço
  // conhecido antes a app já o dizia (a regra E); sem nenhum, saía da conta por o bloco não ter um PSV.
  const d28 = { '2026-07-01': sbh('06:30', '13:30') };
  const k28 = { '2026-06-30': [U('K1', '12:30', '20:30')], '2026-07-01': [U('K0', '12:00', '14:00')] };
  const isSb = (s) => s.kind === 'standby_home';
  eq('R28: dois códigos (um antes, outro durante a assistência), sem serviço anterior → incerto, com a frase da assistência', before(d28, k28, isSb), ['unc', 'unknownCode', 600, 'K0', 'assistência']);
  eq('R28: … também nas Estatísticas', pv(restVerdicts(d28, cx(k28))[0]), ['unc', 'unknownCode', 600, 'K0', 'assistência']);
  eq('R28: só o código durante a assistência → nada (antes dela não há nada)', before(d28, { '2026-07-01': k28['2026-07-01'] }, isSb), null);
  eq('R28: só o código de antes → nada (antes de uma assistência a lei não fixa mínimo)', before(d28, { '2026-06-30': k28['2026-06-30'] }, isSb), null);
  eq('R28: com 18 h entre o código de antes e a assistência → nada', before(d28, { '2026-06-30': [U('K1', '04:30', '12:30')], '2026-07-01': k28['2026-07-01'] }, isSb), null);

  // R29 · DOIS CÓDIGOS NO MESMO DIA NÃO TÊM UM REPOUSO CURTO ENTRE ELES (o conferidor dos subconjuntos: juntar um código sem horas tirava
  // uma dúvida). A regra dos blocos do motor: dois serviços do mesmo dia com menos do que o repouso mínimo entre eles são um só período; com
  // o mínimo ou mais, houve o repouso. Em nenhuma leitura há um repouso curto ENTRE dois códigos do mesmo dia — a regra dos códigos
  // seguidos pedia-lhes o mais que o 1.º pode pedir (18 h), e dizia "incerto". Um 3.º código sem horas nesse dia, que se conta como o dia
  // inteiro, tapava os outros dois e a dúvida desaparecia: a resposta dependia de um código que não acrescenta nada.
  const d29 = { '2026-07-04': off('14:00', '20:00'), '2026-07-07': sbh('06:00', '14:00') };
  const k29 = [U('K3', '14:00', '14:45'), U('K2', '20:00', '21:00')];
  eq('R29: dois códigos no mesmo dia, 5 h entre eles, antes de uma assistência → sem mínimo', pairOf(d29, { '2026-07-06': k29 }, '2026-07-07'), null);
  eq('R29: … com um 3.º código sem horas nesse dia → o mesmo', pairOf(d29, { '2026-07-06': [{ code: 'K1', title: 'K1', start: null, end: null }, ...k29] }, '2026-07-07'), null);
  // Antes de um VOO o período dos dois códigos conta inteiro (14:00–21:00, que pode pedir até 18 h): 19 h depois chega, 13 h não.
  eq('R29: os dois códigos e um voo 19 h depois → certo', pairOf({ '2026-07-04': off('14:00', '20:00'), '2026-07-07': F('16:00', '20:00') }, { '2026-07-06': k29 }, '2026-07-07').slice(0, 2), ['ok', null]);
  eq('R29: … e um voo 13 h depois → incerto', pairOf({ '2026-07-04': off('14:00', '20:00'), '2026-07-07': F('10:00', '14:00') }, { '2026-07-06': k29 }, '2026-07-07').slice(0, 2), ['unc', 'unknownCode']);
  // De um dia para o outro não é o mesmo período: aí o repouso entre os dois pode ser curto, como estava.
  eq('R29: dois códigos em dias diferentes, 3 h entre eles → incerto, como estava', pairOf(d29, { '2026-07-05': [U('K3', '22:00', '23:00')], '2026-07-06': [U('K2', '02:00', '03:00')] }, '2026-07-07').slice(0, 2), ['unc', 'unknownCode']);
  // (3.ª revisão independente, 2026-12-26, achado 1 — uma regressão da R29.) PELO "MESMO DIA" SÓ SE JUNTAM DOIS CÓDIGOS. Um serviço CERTO a
  // que falta a hora de início (um escritório que acaba às 13:00) e um código 3 h depois, no mesmo dia: se o código for um voo, é do
  // período do escritório, e esse período começou à hora — que a escala não diz — a que o escritório começou. O repouso antes dele,
  // desde as 22:00 da véspera, pode ter sido de 2 h: incerto, como no gravado. A R29 juntava os dois num só período já visto e dizia
  // "sem mínimo".
  const d29s = { '2026-07-01': F('14:00', '21:30'), '2026-07-02': off(null, '13:00'), '2026-07-04': off('10:00', '12:00') };
  const k29s = { '2026-07-02': [U('KQ', '16:00', '18:00')] };
  {
    const v = restVerdicts(d29s, cx(k29s)).find((x) => x.nextIso === '2026-07-04');
    eq('R29: um escritório sem hora de início e um código 3 h depois, no mesmo dia → incerto, como no gravado', v ? [v.status, v.kind, v.actualMin, v.unkWhy || null] : null, ['unc', 'unknownCode', 3600, 'noStart']);
  }
  eq('R29: … só o escritório sem hora de início, sem código → sem mínimo', pairOf(d29s, {}, '2026-07-04'), null);
  eq('R29: … com dois CÓDIGOS no lugar deles → sem mínimo (a regra fica)', pairOf({ '2026-07-01': F('14:00', '21:30'), '2026-07-04': off('10:00', '12:00') }, { '2026-07-02': [U('KP', '11:00', '13:00'), U('KQ', '16:00', '18:00')] }, '2026-07-04'), null);

  // R30 · DEPOIS DE UM SERVIÇO SEM HORA DE APRESENTAÇÃO, UM CÓDIGO QUE PODE SER UM VOO DEIXA O REPOUSO INCERTO (o conferidor por leituras
  // com as escalas da 2.ª revisão, depois da R29: a escala 2083). Um voo de que a escala só traz os calços é um serviço certo, mas a app
  // não sabe quanto durou: o repouso mínimo a seguir não se sabe ("12 h ou mais"; ORO.FTL.235(a)/(b): "o serviço precedente ou 12 h/10 h,
  // o que for maior"), e antes de um voo CONHECIDO a app já dizia "incerto" (`noReport`). Com um CÓDIGO a seguir, que pode ser esse voo,
  // dizia "sem mínimo": esse serviço está fora da linha do repouso e as contas dos códigos não olhavam para ele. Só se via com dois
  // códigos no mesmo dia, e por outro motivo (a regra que a R29 corrigiu).
  const fNoRep = (on, bOff, route = 'OPO-LIS', sectors = 1) => ({ ...F(null, on, route, sectors), block_off: bOff });
  const d30 = { '2026-07-02': { ...fNoRep('07:30', '04:00'), extra: [sbh('23:00', '14:30')] } };
  const k30 = { '2026-07-02': [U('KV', '11:00', '14:00')] };
  eq('R30: voo sem apresentação, um código 3 h depois e assistência em casa à noite → incerto pelo código', before(d30, k30, isSb), ['unc', 'unknownCode', 900, 'KV', null]);
  eq('R30: … com o código 12 h depois também (o mínimo não se sabe, por muito que passe)', before(d30, { '2026-07-02': [U('KV', '20:00', '21:00')] }, isSb), ['unc', 'unknownCode', 900, 'KV', null]);
  eq('R30: … também nas Estatísticas', pv(restVerdicts(d30, cx(k30)).find((v) => v.prevIso === '2026-07-02' && v.nextIso === '2026-07-02')), ['unc', 'unknownCode', 900, 'KV', null]);
  eq('R30: … sem código → sem mínimo, como estava', before(d30, {}, isSb), ['na', 'notFdp', 900, null, null]);
  // Com a hora de apresentação o mínimo sabe-se: 3 h não chegam (já era incerto), 12 h na base chegam.
  const d30k = { '2026-07-02': { ...F('03:00', '07:30', 'OPO-LIS', 1), extra: [sbh('23:00', '14:30')] } };
  eq('R30: o mesmo com a hora de apresentação, código 3 h depois → incerto (já era)', before(d30k, k30, isSb), ['unc', 'unknownCode', 900, 'KV', null]);
  // … e o código que pode fazer do PRÓPRIO bloco um PSV (um escritório e, a seguir no mesmo dia, um código — a regra E): o repouso antes
  // desse PSV é o de antes do escritório, e depois de um voo sem hora de apresentação não tem teto.
  const d30b = { '2026-07-01': fNoRep('19:30', '16:00', 'LIS-FNC-LIS', 2), '2026-07-02': off('10:00', '12:00') };
  const k30b = { '2026-07-02': [U('KW', '13:00', '15:00')] };
  const isOf = (s) => s.kind === 'office';
  eq('R30: voo sem apresentação, escritório 14 h depois e um código a seguir no mesmo dia → incerto pelo código', before(d30b, k30b, isOf), ['unc', 'unknownCode', 840, 'KW', 'depois']);
  eq('R30: … também nas Estatísticas', pairOf(d30b, k30b, '2026-07-02'), ['unc', 'unknownCode', 840, 'KW', 'depois']);
  eq('R30: … sem código → sem mínimo', before(d30b, {}, isOf), ['na', 'notFdp', 840, null, null]);
  eq('R30: … com a hora de apresentação o mínimo sabe-se (12 h) e as 14 h chegam → sem mínimo', before({ ...d30b, '2026-07-01': F('14:00', '19:30') }, k30b, isOf), ['na', 'notFdp', 840, null, null]);
  // … E COM UMA ASSISTÊNCIA EM CASA PELO MEIO: o mínimo antes de um voo depois de assistência em casa mede-se pelo último serviço verdadeiro
  // (o motor: `estBeforeStandby`), e esse é o que não tem hora de apresentação. (As escalas 1287 e 2432 das mesmas provas.)
  const d30c = { '2026-07-03': { ...fNoRep('04:30', '02:30'), extra: [sbh('18:00', '06:30')] }, '2026-07-06': sbh('06:30', '19:00') };
  const k30c = { '2026-07-06': [U('K0', '10:30', '11:00')] };
  const is6 = (s, iso) => iso === '2026-07-06' && s.kind === 'standby_home';
  eq('R30: voo sem apresentação, assistência em casa, e dois dias depois outra assistência com um código durante ela → incerto pelo código', before(d30c, k30c, is6), ['unc', 'unknownCode', 2880, 'K0', 'assistência']);
  eq('R30: … sem código → sem mínimo', before(d30c, {}, is6), ['na', 'notFdp', 2880, null, null]);
  eq('R30: … com a hora de apresentação → sem mínimo (as 48 h chegam)', before({ ...d30c, '2026-07-03': { ...F('01:30', '04:30', 'OPO-LIS', 1), extra: [sbh('18:00', '06:30')] } }, k30c, is6), ['na', 'notFdp', 2880, null, null]);
  const d30d = { '2026-07-02': fNoRep('11:00', '08:00', 'OPO-LIS-OPO', 2), '2026-07-05': sbh('00:00', '16:00'), '2026-07-06': off('16:00', '19:30') };
  const k30d = { '2026-07-06': [U('K2', '20:30', '21:00')] };
  eq('R30: voo sem apresentação, assistência em casa três dias depois, escritório no dia seguinte com um código a seguir → incerto pelo código', before(d30d, k30d, isOf), ['unc', 'unknownCode', 1440, 'K2', 'depois']);
  eq('R30: … também nas Estatísticas', pairOf(d30d, k30d, '2026-07-06'), ['unc', 'unknownCode', 1440, 'K2', 'depois']);
  eq('R30: … sem código → sem mínimo', before(d30d, {}, isOf), ['na', 'notFdp', 1440, null, null]);
  // … e o código ENTRE a assistência e o escritório (pode ser um voo depois da assistência): o mesmo.
  const k30e = { '2026-07-06': [U('K3', '08:00', '09:00')] };
  eq('R30: … com o código antes do escritório, noutro período → incerto pelo código', before(d30d, k30e, isOf), ['unc', 'unknownCode', 1440, 'K3', null]);
  {
    const st = restStatus(d30d, '2026-07-06', at('2026-07-06', '06:00'), cx(k30d));
    eq('R30: … e a frase não diz que o repouso conta do fim desse serviço (conta do fim da assistência): diz de que serviço depende o mínimo', [!!st.unkEst, st.unkEstIso, /o repouso mínimo antes desse período depende do serviço de 02\/07\. Esse serviço não tem hora de apresentação/.test(String(restItem(st, { status: 'ok', issues: [] }, 'pt').suggestion)), /conta do fim/.test(String(restItem(st, { status: 'ok', issues: [] }, 'pt').suggestion))], [true, '2026-07-02', true, false]);
  }
  // O que se diz: sem número (o que se vê não é o repouso antes desse voo) e com o motivo — o serviço sem hora de apresentação.
  {
    const st = restStatus(d30, '2026-07-02', at('2026-07-02', '09:00'), cx(k30));
    const it = (lang) => restItem(st, { status: 'ok', issues: [] }, lang);
    eq('R30: o Início diz o mesmo, com o dia do serviço sem apresentação', [st.status, st.kind, !!st.unkNoNum, !!st.unkEst, st.unkEstIso], ['warn', 'unknownCode', true, true, '2026-07-02']);
    eq('R30: … a resposta não traz número', String(it('pt').answer), 'Incerto · código KV de 02/07 antes do report');
    eq('R30: … e a frase fala do serviço sem hora de apresentação', [/Se for um voo, o repouso mínimo antes dele depende do serviço de 02\/07\. Esse serviço não tem hora de apresentação/.test(String(it('pt').suggestion)), /If it is a flight, the minimum rest before it depends on the duty on 02\/07\. That duty has no report time/.test(String(it('en').suggestion))], [true, true]);
    const sim = (lang) => issueText({ type: 'restBefore', status: 'unc', kind: 'unknownCode', actualMin: 900, unkCode: 'KV', unkIso: '2026-07-02', unkNoNum: true, unkEst: true, unkEstIso: '2026-07-02' }, lang);
    eq('R30: … na Simulação também (e não diz que o código não tem horas)', [/não tem hora de apresentação/.test(sim('pt')), /sem horas/.test(sim('pt')), /has no report time/.test(sim('en')), /without times/.test(sim('en'))], [true, false, true, false]);
  }
  {
    const st = restStatus(d30b, '2026-07-02', at('2026-07-02', '06:00'), cx(k30b));
    eq('R30: o escritório com o código a seguir, no Início', [st.status, st.kind, !!st.unkAfter, !!st.unkNoNum, !!st.unkEst, st.unkEstIso], ['warn', 'unknownCode', true, true, true, '2026-07-01']);
    eq('R30: … e a frase diz de que serviço se conta', /no dia de um serviço em terra, sem repouso entre os dois\. Se for um voo, é do mesmo período de serviço, e o repouso mínimo antes desse período depende do serviço de 01\/07\. Esse serviço não tem hora de apresentação/.test(String(restItem(st, { status: 'ok', issues: [] }, 'pt').suggestion)), true);
  }

  // (3.ª revisão independente, 2026-12-26, achado 8.) ATÉ UM CÓDIGO, SEM SERVIÇO SEGUINTE, COM UM VOO SEM HORA DE APRESENTAÇÃO PELO MEIO. O
  // repouso antes do código conta do fim DESSE voo (os calços de chegada sabem-se), não do último serviço com as horas todas: voo até
  // às 12:30, outro voo só com os calços (14:00–16:00, acaba às 16:30) e um código às 00:00 do dia seguinte. O Início dizia "11 h 30
  // antes do código" como número exato; são 7 h 30. E o mínimo depende desse voo, de que não se sabe quanto durou (como o 'noReport'
  // diz antes de um voo conhecido): a frase diz-o.
  {
    const d30s = { '2026-07-01': { ...F('06:00', '12:00'), extra: [{ ...F(null, '16:00'), block_off: '14:00' }] } };
    const k30s = { '2026-07-02': [U('KX', '00:00', '03:00')] };
    const st = restStatus(d30s, '2026-07-01', at('2026-07-01', '20:00'), cx(k30s));
    const it = (lang) => restItem(st, { status: 'ok', issues: [] }, lang);
    eq('Até um código, com um voo sem apresentação pelo meio: conta do fim desse voo (7 h 30), não do anterior (11 h 30)', [st.status, st.kind, st.actualMin, !!st.toCode, !!st.unkEst, st.unkEstIso], ['warn', 'unknownCode', 450, true, true, '2026-07-01']);
    eq('… a resposta traz esse número', String(it('pt').answer), 'Incerto · 7 h 30 antes do código KX');
    eq('… e a frase diz de que serviço depende o mínimo', [/Se for um voo, o repouso mínimo antes dele depende do serviço de 01\/07\. Esse serviço não tem hora de apresentação/.test(String(it('pt').suggestion)), /If it is a flight, the minimum rest before it depends on the duty on 01\/07\. That duty has no report time/.test(String(it('en').suggestion))], [true, true]);
    // Sem o voo dos calços fica como estava: 11 h 30 desde o fim do voo conhecido, e a frase de sempre.
    const st0 = restStatus({ '2026-07-01': F('06:00', '12:00') }, '2026-07-01', at('2026-07-01', '20:00'), cx(k30s));
    eq('… sem o voo sem apresentação: 11 h 30, como estava', [st0.status, st0.kind, st0.actualMin, !!st0.toCode, !!st0.unkEst], ['warn', 'unknownCode', 690, true, false]);
  }
  // (3.ª revisão independente, 2026-12-26, achado 11.) "PELO MENOS 0 MIN" NÃO DIZ NADA: a Simulação escrevia-o (um código só com a hora de
  // início durante a assistência em casa, antes do voo chamado durante ela); o Início já escondia o número. Sem número nas duas.
  {
    const sim = (extra, lang) => issueText({ type: 'restBefore', status: 'unc', kind: 'unknownCode', actualMin: 0, unkCode: 'KN', unkIso: '2026-07-04', unkLoose: true, unkAtLeast: true, ...extra }, lang);
    eq('Simulação: "pelo menos 0 min" não se escreve (durante a assistência, antes do voo)', [/pelo menos 0/.test(sim({ unkSbCut: true, unkSb: true }, 'pt')), /at least 0/.test(sim({ unkSbCut: true, unkSb: true }, 'en')), /durante a tua assistência em casa, antes do voo/.test(sim({ unkSbCut: true, unkSb: true }, 'pt'))], [false, false, true]);
    eq('Simulação: … nem nas outras frases do código (durante a assistência; depois de um serviço em terra; a de sempre)', [sim({ unkSb: true }, 'pt'), sim({ unkAfter: true }, 'pt'), sim({}, 'pt'), sim({ unkSb: true }, 'en'), sim({ unkAfter: true }, 'en'), sim({}, 'en')].map((t) => /pelo menos 0|at least 0|: 0 min/.test(t)), [false, false, false, false, false, false]);
    eq('Simulação: … com um número a sério continua a dizê-lo', /pelo menos 14 h 30/.test(issueText({ type: 'restBefore', status: 'unc', kind: 'unknownCode', actualMin: 870, unkCode: 'KN', unkIso: '2026-07-04', unkSbCut: true, unkSb: true, unkAtLeast: true }, 'pt')), true);
  }
  // R31 · ANTES DE UM BLOCO QUE NÃO É PSV, O CÓDIGO QUE PODE SER UM VOO MEDE-SE PELO TETO DO "REPOUSO ATÉ" (o conferidor por leituras com as
  // escalas da 2.ª revisão, depois da R30: as escalas 2115 e 1358). Se o código for um voo, antes dele tem de ter havido o mais que o
  // serviço anterior pode pedir — e esse "mais" é o que a app já mostra no "Repouso até" (`needAfter`): com um serviço SEM HORA DE FIM
  // antes do último serviço (o mínimo vai até ao teto que a lei lhe dá, ORO.FTL.235(a)/(b): "o serviço precedente ou 12 h/10 h, o que for
  // maior"), ou com o repouso de antes talvez reduzido (o seguinte aumenta pela diferença, CS FTL.1.235(c)(3)). A conta do código media
  // só pelo mínimo sem essas dúvidas (12 h/10 h), e saía "sem mínimo" onde, com o código lido como voo, o motor diz "incerto".
  // Voo sem hora de fim a 1/7, formação a 2/7 (08:00–15:00): o "Repouso até" é 12 h a 41 h. Código às 11:00 de 3/7 (20 h depois) e
  // assistência em casa às 21:00.
  const d31 = { '2026-07-01': F('02:00', null), '2026-07-02': trn('08:00', '15:00'), '2026-07-03': sbh('21:00', '06:00') };
  const k31 = { '2026-07-03': [U('K0', '11:00', '12:00')] };
  eq('R31: o controlo — o "Repouso até" depois da formação, sem códigos, é 12 h a 41 h (falta a hora de fim do voo da véspera)', need(d31, '2026-07-02', {}).slice(0, 3), [720, 2460, 'noEnd']);
  eq('R31: voo sem hora de fim, formação, e um código 20 h depois (antes da assistência em casa) → incerto pelo código', before(d31, k31, isSb), ['unc', 'unknownCode', 1800, 'K0', null]);
  eq('R31: … também nas Estatísticas', pairOf(d31, k31, '2026-07-03'), ['unc', 'unknownCode', 1800, 'K0', null]);
  eq('R31: … sem código → sem mínimo, como estava', before(d31, {}, isSb), ['na', 'notFdp', 1800, null, null]);
  eq('R31: … com a hora de fim do voo o mínimo sabe-se (12 h) e as 20 h chegam → sem mínimo', before({ ...d31, '2026-07-01': F('02:00', '06:00') }, k31, isSb), ['na', 'notFdp', 1800, null, null]);
  // O teto é o da lei: para lá dele já chega em qualquer leitura.
  const d31b = { '2026-07-01': F('02:00', null), '2026-07-02': trn('08:00', '15:00'), '2026-07-04': sbh('21:00', '06:00') };
  eq('R31: o código 40 h depois (aquém das 41 h) → incerto', before(d31b, { '2026-07-04': [U('K0', '07:00', '08:00')] }, isSb), ['unc', 'unknownCode', 3240, 'K0', null]);
  eq('R31: o código 45 h depois (para lá das 41 h) → sem mínimo', before(d31b, { '2026-07-04': [U('K0', '12:00', '13:00')] }, isSb), ['na', 'notFdp', 3240, null, null]);
  // O código DURANTE a assistência em casa (pode ser o voo da chamada: o repouso que conta é o de antes dela, 30 h, aquém das 41 h).
  eq('R31: o código durante a assistência em casa → incerto, com a frase da assistência', before(d31, { '2026-07-03': [U('K0', '23:00', '23:30')] }, isSb), ['unc', 'unknownCode', 1800, 'K0', 'assistência']);
  {
    const st = restStatus(d31, '2026-07-03', at('2026-07-03', '18:00'), cx(k31));
    const it = restItem(st, { status: 'ok', issues: [] }, 'pt') || {};
    eq('R31: o Início diz o mesmo, com o número pelo que é ("no máximo": o código vem pelo meio)', [st.status, st.kind, st.unkCode, /no máximo 30 h antes do report/.test(String(it.answer || '')), /undefined|null/.test(String(it.suggestion || ''))], ['warn', 'unknownCode', 'K0', true, false]);
  }
  // O repouso de antes talvez reduzido: assistência no aeroporto a 1/7 (16:00–00:00) e voo para o Porto às 03:00 de 2/7 (chamada, ou um
  // repouso de 3 h); assistência em casa 10 h depois do voo, e um código durante ela. O "Repouso até" depois do voo é 10 h a 14 h 30.
  const d31c = { '2026-07-01': sba('16:00', '00:00'), '2026-07-02': { ...F('03:00', '06:00', 'LIS-OPO', 1), extra: [sbh('16:30', '02:00')] } };
  const k31c = { '2026-07-02': [U('K0', '23:00', '07:00')] };
  eq('R31: o controlo — o "Repouso até" depois do voo, sem códigos, é 10 h a 14 h 30 (o repouso de antes talvez reduzido)', need(d31c, '2026-07-02', {}).slice(0, 2), [600, 870]);
  eq('R31: repouso de antes talvez reduzido, assistência em casa 10 h depois e um código durante ela → incerto pelo código', before(d31c, k31c, isSb), ['unc', 'unknownCode', 600, 'K0', 'assistência']);
  eq('R31: … sem código → sem mínimo', before(d31c, {}, isSb), ['na', 'notFdp', 600, null, null]);
  eq('R31: … sem a assistência no aeroporto da véspera as 10 h chegam (fora da base) → sem mínimo', before({ '2026-07-02': d31c['2026-07-02'] }, k31c, isSb), ['na', 'notFdp', 600, null, null]);

  // ── A 4.ª REVISÃO INDEPENDENTE (2026-12-26): onde as regras desta sessão tinham ficado PIORES do que o motor gravado ──
  // O SÍTIO EM DÚVIDA (R22), mais apertado. Em todos estes casos nenhuma leitura dá a dúvida que a app mostrava.
  //   · A ida ACABA DEPOIS do fim do bloco (começa antes de o escritório acabar e acaba depois dele): nessa leitura o período vai até
  //     ao fim DELA e o repouso conta daí — a descida para as 10 h mede-se do fim do código, não do fim do escritório
  //     (ORO.FTL.235(b): "o serviço precedente ou 10 h, o que for maior").
  const d4a = { '2026-07-03': off('09:00', '17:00'), '2026-07-04': F('03:30', '07:30', 'MAD-LIS', 1) };
  const k4a = (b) => ({ '2026-07-03': [U('K0', '16:00', b)] });
  eq('4.ª rev. 1: a ida acaba 2 h 30 depois do escritório, o voo parte de fora 10 h 30 depois dele → curto (8 h desde o código)', pairOf(d4a, k4a('19:30'), '2026-07-04'), ['bad', null, 630, null, null]);
  eq('4.ª rev. 1: … e o "Repouso até" do escritório fica nas 12 h', need(d4a, '2026-07-03', k4a('19:30'))[0], 720);
  eq('4.ª rev. 1: … a acabar 30 min depois → incerto pelo sítio (10 h desde o código); o "Repouso até" desce às 10 h 30', [pairOf(d4a, k4a('17:30'), '2026-07-04'), need(d4a, '2026-07-03', k4a('17:30'))[0]], [['unc', 'unknownCode', 630, 'K0', 'sítio'], 630]);
  eq('4.ª rev. 1: … a acabar 1 h depois → curto (9 h 30 desde o código); o "Repouso até" desce só às 11 h', [pairOf(d4a, k4a('18:00'), '2026-07-04'), need(d4a, '2026-07-03', k4a('18:00'))[0]], [['bad', null, 630, null, null], 660]);
  //   · … e na ida e volta: escritório até às 13:00, a ida das 12:00 às 20:00, a volta às 00:00 e o voo de Lisboa às 00:30 — só 4 h
  //     entre a ida e a volta.
  const d4b = { '2026-07-03': off('05:00', '13:00'), '2026-07-04': F('00:30', '04:30', 'LIS-MAD', 1) };
  const k4b = { '2026-07-03': [U('K1', '12:00', '20:00')], '2026-07-04': [U('K2', '00:00', '08:00')] };
  eq('4.ª rev. 1: a ida acaba 7 h depois do escritório e a volta começa 4 h depois dela → curto; o "Repouso até" fica nas 12 h', [pairOf(d4b, k4b, '2026-07-04'), need(d4b, '2026-07-03', k4b)[0]], [['bad', null, 690, null, null], 720]);
  //   · … mas SÓ ONDE A REGRA É NOVA (o bloco seguinte tem rota). Sem bloco seguinte, ou com um sem rota, a descida fica como no motor
  //     gravado, sem contar o fim do código: um código curto colado DEPOIS do fim do bloco pode ser o voo de saída (10 h desde o fim
  //     dele) e não é candidato — com a descida à medida do outro código, a ponta de baixo ficava acima do que essa leitura dá (a
  //     escala 1542 do grupo "e" das provas: uma falha nova face ao gravado).
  const d4x = { '2026-07-01': off('09:00', '17:00') };
  eq('4.ª rev., acerto: sem bloco seguinte a descida fica como no gravado (10 h), com um código por cima do fim do escritório', need(d4x, '2026-07-01', { '2026-07-01': [U('K1', '10:00', '19:00')] })[0], 600);
  eq('4.ª rev., acerto: … e com outro, curto, colado depois do escritório (se for o voo de saída são 11 h desde o escritório)', need(d4x, '2026-07-01', { '2026-07-01': [U('K0', '17:00', '18:00'), U('K1', '10:00', '19:00')] })[0], 600);
  //   · A IDA É O VOO DA CHAMADA (começa durante a assistência em casa que fecha o bloco): nessa leitura a assistência acaba com a
  //     apresentação (CS FTL.1.225(b)(5)), o bloco vai até ao fim da ida e é DAÍ que conta o repouso; e a volta julga-se em relação
  //     à ida, não ao fim que a escala dá à assistência — depois do fim da ida, e sem ser do mesmo período dela (o mesmo dia e
  //     menos de 10 h: a regra dos blocos). (As provas depois da 4.ª revisão: a medida das dúvidas que nenhuma leitura dá.)
  const nx4 = { '2026-07-04': F('20:00', '23:00', 'LIS-MAD', 1) };
  const need3 = (d, k) => need(d, '2026-07-03', k)[0];
  eq('acerto: a ida chamada acaba 7 h 30 depois do fim da assistência → o "Repouso até" fica nas 12 h', need3({ '2026-07-03': sbh('03:30', '10:00'), ...nx4 }, { '2026-07-03': [U('K1', '07:30', '17:30')], '2026-07-04': [U('K0', '05:00', '07:00')] }), 720);
  eq('acerto: a volta 6 h depois da ida chamada, no mesmo dia, é do mesmo período dela → fica nas 12 h', need3({ '2026-07-03': sbh('06:00', '14:00'), ...nx4 }, { '2026-07-03': [U('K0', '07:00', '08:00'), U('K1', '14:00', '18:00')] }), 720);
  eq('acerto: a volta 10 h 30 depois da ida chamada, ainda dentro das horas da assistência → desce às 10 h (desde a ida)', need3({ '2026-07-03': sbh('08:00', '23:30'), ...nx4 }, { '2026-07-03': [U('K0', '10:00', '12:00'), U('K1', '22:30', '23:50')] }), 600);
  eq('acerto: … e a volta de madrugada, com a assistência a passar a meia-noite', need3({ '2026-07-03': sbh('14:00', '04:00'), ...nx4 }, { '2026-07-03': [U('K0', '15:00', '17:00')], '2026-07-04': [U('K1', '01:00', '03:00')] }), 600);
  eq('acerto (o controlo): a volta depois do fim da assistência, 10 h 30 depois da ida → desce às 10 h', need3({ '2026-07-03': sbh('08:00', '20:00'), ...nx4 }, { '2026-07-03': [U('K0', '10:00', '12:00'), U('K1', '22:30', '23:50')] }), 600);
  //     … e o período de serviço dessa leitura conta desde o 1.º SERVIÇO VERDADEIRO do bloco (ORO.FTL.235(b): "o período de serviço
  //     precedente"), não só o código: escritório das 09:00 às 14:00, assistência em casa até às 04:00 e a ida chamada das 22:00 à
  //     01:00 são 16 h de serviço — o repouso dessa leitura são 16 h, mais do que as 12 h: nada desce.
  const nx5 = { '2026-07-05': F('20:00', '23:00', 'LIS-MAD', 1) };
  eq('acerto: escritório + assistência em casa + a ida chamada: o período conta desde o escritório → fica nas 12 h', need3({ '2026-07-03': { ...off('09:00', '14:00'), extra: [sbh('14:00', '04:00')] }, ...nx5 }, { '2026-07-03': [U('K2', '22:00', '01:00')], '2026-07-04': [U('K1', '12:00', '13:00')] }), 720);
  eq('acerto (o controlo): só a assistência em casa e a mesma ida chamada → desce às 10 h', need3({ '2026-07-03': sbh('14:00', '04:00'), ...nx5 }, { '2026-07-03': [U('K2', '22:00', '01:00')], '2026-07-04': [U('K1', '12:00', '13:00')] }), 600);
  //   · A volta SÓ COM HORA DE INÍCIO sabe-se quando começou: 2 h depois do escritório, no mesmo dia, é do mesmo período dele.
  const k4n = (iso, h) => ({ '2026-07-01': [U('K0', '09:30', '13:30')], [iso]: [U('K1', h, null)] });
  eq('4.ª rev. 2: a volta sem hora de fim, 2 h depois do escritório → curto; o "Repouso até" fica nas 12 h', [pairOf(d22p, k4n('2026-07-02', '19:00'), '2026-07-03'), need(d22p, '2026-07-02', k4n('2026-07-02', '19:00'))[0]], [['bad', null, 660, null, null], 720]);
  eq('4.ª rev. 2: … no dia seguinte, 8 h depois do escritório → curto; o "Repouso até" desce às 10 h (ela pode ser o PSV seguinte)', [pairOf(d22p, k4n('2026-07-03', '01:00'), '2026-07-03'), need(d22p, '2026-07-02', k4n('2026-07-03', '01:00'))[0]], [['bad', null, 660, null, null], 600]);
  //   · A volta que começa ANTES do fim do bloco não é um PSV à parte — nem durante uma assistência em casa (aí seria o voo da chamada,
  //     e o repouso só começa depois dele, já na base: 12 h).
  eq('4.ª rev. 3: a volta começa durante a assistência em casa → o "Repouso até" fica nas 12 h', need({ '2026-07-03': sbh('09:00', '20:00'), '2026-07-04': F('14:00', '18:00', 'LIS-MAD', 1) }, '2026-07-03', { '2026-07-02': [U('K0', '09:30', '13:30')], '2026-07-03': [U('K1', '19:30', '21:30')] })[0], 720);
  eq('4.ª rev. 4: o único código depois começa antes de o escritório acabar → curto; o "Repouso até" fica nas 12 h', [pairOf({ '2026-07-03': off('20:00', '05:00'), '2026-07-04': F('14:00', '18:00', 'LIS-MAD', 1) }, { '2026-07-03': [U('K0', '15:30', '16:00')], '2026-07-04': [U('K1', '04:00', '12:00')] }, '2026-07-04'), need({ '2026-07-03': off('20:00', '05:00'), '2026-07-04': F('14:00', '18:00', 'LIS-MAD', 1) }, '2026-07-03', { '2026-07-03': [U('K0', '15:30', '16:00')], '2026-07-04': [U('K1', '04:00', '12:00')] })[0]], [['bad', null, 540, null, null], 720]);
  //   · O fim do bloco é o do voo CHAMADO, não o fim que a escala dá à assistência em casa: um código que começa 3 h 30 depois desse voo
  //     estica o período até ao fim dele, e daí até à volta já não desce nada.
  eq('4.ª rev. 5: assistência em casa com voo chamado, e um código 3 h 30 depois do fim do voo → o "Repouso até" fica nas 12 h', need({ '2026-07-03': { ...sbh('06:00', '17:00'), extra: [F('07:00', '12:00')] }, '2026-07-04': F('23:30', '02:00', 'LIS-MAD', 1) }, '2026-07-03', { '2026-07-03': [U('K0', '16:00', '18:00')], '2026-07-04': [U('K1', '03:30', '05:00')] })[0], 720);
  eq('4.ª rev. 5: … com a assistência a passar a meia-noite', need({ '2026-07-03': { ...sbh('15:00', '02:00'), extra: [F('15:30', '17:30')] }, '2026-07-04': F('14:30', '18:00', 'LIS-MAD', 1) }, '2026-07-03', { '2026-07-04': [U('K0', '01:00', '03:00'), U('K1', '07:00', '07:30')] })[0], 720);
  // OS CÓDIGOS SEGUIDOS (R29), mais apertados: "mais um código" não pode dar "menos dúvida".
  //   · Pelo "mesmo dia" só se junta um código quando TODOS os do período são desse dia (ou já estão longe): um código da véspera que
  //     acaba 6 h antes continua a deixar a dúvida — com ele como serviço e o seguinte como voo são 6 h de repouso —, haja ou não outro
  //     código por cima do fim dele.
  const d47 = { '2026-07-01': F('06:00', '12:00'), '2026-07-06': off('16:00', '18:00') };
  const k47 = (x) => ({ '2026-07-03': [U('K1', '22:00', '04:00')], '2026-07-04': [...x, U('K3', '10:00', '12:00')] });
  eq('4.ª rev. 7: um código da véspera até às 04:00 e outro às 10:00 → incerto (o controlo)', pairOf(d47, k47([]), '2026-07-06').slice(0, 4), ['unc', 'unknownCode', 7410, 'K1']);
  eq('4.ª rev. 7: … com um 3.º código por cima do fim do primeiro → a dúvida fica, como no gravado', (pairOf(d47, k47([U('K2', '03:00', '05:00')]), '2026-07-06') || []).slice(0, 4), ['unc', 'unknownCode', 7410, 'K1']);
  eq('4.ª rev. 7: … também antes de um voo', (pairOf({ ...d47, '2026-07-06': F('16:00', '20:00') }, k47([U('K2', '03:00', '05:00')]), '2026-07-06') || []).slice(0, 4), ['unc', 'unknownCode', 7410, 'K1']);
  //   · … e nunca com um serviço CERTO a que faltam horas por cima do período: voo só com a hora dos calços (17:00), um código às 10:20
  //     e outro às 14:50, no mesmo dia.
  const d48 = { '2026-07-03': F('06:00', '15:30'), '2026-07-04': { ...F(null, null), block_off: '17:00' }, '2026-07-07': off('03:20', '07:20') };
  eq('4.ª rev. 8: um código antes de um voo sem horas → incerto (o controlo)', pairOf(d48, { '2026-07-04': [U('K0', '10:20', '14:20')] }, '2026-07-07').slice(0, 4), ['unc', 'unknownCode', 5000, 'K0']);
  eq('4.ª rev. 8: … com outro código 30 min depois, por cima desse voo → a dúvida fica, como no gravado', (pairOf(d48, { '2026-07-04': [U('K0', '10:20', '14:20'), U('K1', '14:50', '21:50')] }, '2026-07-07') || []).slice(0, 4), ['unc', 'unknownCode', 5000, 'K0']);
  // SEM TETO CONHECIDO (R31): um código inteiro DENTRO de um serviço conhecido não tem leitura própria — não é ele que traz a dúvida.
  eq('4.ª rev. 11: um código dentro de um voo sem apresentação, antes de um escritório → sem mínimo, como no gravado', pairOf({ '2026-07-01': F('06:00', null), '2026-07-02': off('12:00', '18:00'), '2026-07-04': { ...F(null, '12:00'), block_off: '08:00' }, '2026-07-06': off('10:00', '12:00') }, { '2026-07-04': [U('K1', '09:00', '11:00')] }, '2026-07-06'), null);
}

// ── 3h · O CÓDIGO SEM HORAS POR CIMA DO SERVIÇO DO SEU DIA (sessão Fable 5.2, 2026-12-26: os serviços por cima uns dos outros) ──
// De um código sem horas só se sabe o dia. Se for um serviço, pode ter começado ANTES do serviço conhecido desse dia e acabado DEPOIS dele
// — e o período de serviço só acaba quando a pessoa fica "free of all duties" (ORO.FTL.105(11)): vai do início do código ao fim dele.
// O teto do repouso seguinte contava o período só desde o início do serviço conhecido (voo às 06:00 → 18 h); com o código a começar às
// 00:00 são 24 h. Viu-se quando o repouso passou a contar do fim do serviço que acaba mais tarde (data/today.js, buildLine): a leitura
// "um escritório o dia inteiro" passou a pedir mais do que o teto que a app dava com o código por conhecer.
{
  const G = (kind, rep, on) => ({ kind, report_time: rep, block_on: on, signOff: on, sectors: 0, flight_minutes: 0, route: '' });
  const off = (a, b) => G('office', a, b), trn = (a, b) => G('training', a, b);
  const NT = (code) => ({ code, title: code, start: null, end: null });
  const need = (d, iso, u) => { const r = restUntilAfter(d, iso, { ...C, unknown: u }); return [r.uncertain ? r.requiredLoMin : r.requiredMin, r.uncertain ? r.requiredHiMin : r.requiredMin, r.uncertain ? r.why : null, r.unkCode || null]; };
  // Voo das 06:00 às 10:30 e, no dia seguinte, voo às 15:00 (na base).
  const dA = { '2026-07-03': F('06:00', '10:00', 'LIS-OPO-LIS'), '2026-07-04': F('15:00', '20:30') };
  const kA = { '2026-07-03': [NT('K0')] };
  eq('3h: sem o código → 12 h certas', need(dA, '2026-07-04', {}), [720, 720, null, null]);
  // A leitura que o teto tem de cobrir: um escritório das 00:00 às 23:59 por cima do voo → período de 23 h 59; até ao voo das 15:00 houve
  // 15 h 01 (um repouso reduzido, CS FTL.1.235(c)(1)) → o repouso seguinte aumenta pela diferença ((c)(3)): 12 h + 8 h 58.
  eq('3h: com um escritório CONHECIDO o dia inteiro por cima do voo → 12 h a 20 h 58', need({ ...dA, '2026-07-03': { ...dA['2026-07-03'], extra: [off('00:00', '23:59')] } }, '2026-07-04', {}).slice(0, 3), [720, 1258, 'reducedRestAfter']);
  // Com o código: o período pode ir das 00:00 às 24:00 (um serviço em terra o dia inteiro, por cima do voo), e houve 15 h até ao voo:
  // 12 h + (24 h − 15 h) = 21 h. (2.ª revisão independente, C: somavam-se a essas 24 h as 4 h de um prolongamento — 25 h —, que nenhuma
  // leitura dá: um período de 24 h não é um PSV prolongado, e o voo conhecido não o é. Só dúvida a mais.)
  eq('3h: com o código sem horas no dia do voo → 12 h a 21 h (cobre essa leitura, sem mais)', need(dA, '2026-07-04', kA), [720, 1260, 'unknownCode', 'K0']);
  // O mesmo com um escritório das 09:00 às 17:00 e o voo às 12:00 do dia seguinte: uma formação o dia inteiro por cima dele pede 23 h 58.
  const dB = { '2026-07-03': off('09:00', '17:00'), '2026-07-04': F('12:00', '17:00') };
  eq('3h: com uma formação CONHECIDA o dia inteiro por cima do escritório → 12 h a 23 h 58', need({ ...dB, '2026-07-03': { ...dB['2026-07-03'], extra: [trn('00:00', '23:59')] } }, '2026-07-04', {}).slice(0, 3), [720, 1438, 'reducedRestAfter']);
  // Com o código: as 24 h, menos as 12 h que houve até ao voo (12 h), em cima do que o teto já levava com o código lido ANTES do
  // escritório (das 00:00 às 17:00 → 21 h, e houve 19 h: 2 h, `unkReducedBefore`). O teto soma as duas leituras, como já somava: 12 + 2 + 12.
  eq('3h: com o código sem horas no dia do escritório → 12 h a 26 h', need(dB, '2026-07-04', kA), [720, 1560, 'unknownCode', 'K0']);
  // OS LIMITES. Um código COM as duas horas depois do voo conta de onde começa, como já era (das 06:00 do voo às 18:00: 12 h → 14 h + 4 h,
  // menos as 21 h que houve: não aumenta nada); na véspera do voo, e com dois dias até ao voo seguinte, fica como estava.
  eq('3h: código das 17:00 às 18:00 (com horas) → como já era', need(dA, '2026-07-04', { '2026-07-03': [{ code: 'K0', title: 'K0', start: '17:00', end: '18:00' }] }), [720, 720, null, null]);
  eq('3h: código sem horas na VÉSPERA do voo → como já era (12 h a 22 h)', need(dA, '2026-07-04', { '2026-07-02': [NT('K0')] }), [720, 1320, 'unknownCode', 'K0']);
  eq('3h: com dois dias até ao voo seguinte → 12 h certas, como já era', need({ '2026-07-03': dA['2026-07-03'], '2026-07-05': dA['2026-07-04'] }, '2026-07-05', kA), [720, 720, null, null]);
  // (2.ª revisão independente, C.) SEM DÚVIDA A MAIS. Escritório das 10:00 às 14:00 com um código sem horas no mesmo dia; um dia livre;
  // voo das 02:00 às 08:00 e outro no dia seguinte. A leitura que mais pede é o código das 00:00 às 24:00 (24 h), e houve 26 h até ao
  // voo das 02:00: não foi um repouso reduzido em leitura nenhuma, e o repouso a seguir a esse voo são 12 h certas, como eram.
  const dC = { '2026-07-11': off('10:00', '14:00'), '2026-07-13': F('02:00', '08:00'), '2026-07-14': F('04:00', '09:00') };
  eq('3h: código sem horas no dia de um escritório, 26 h antes do voo → depois desse voo, 12 h certas (saíam 12 h a 14 h)', need(dC, '2026-07-13', { '2026-07-11': [NT('K0')] }), [720, 720, null, null]);
  eq('3h: … com outro código sem horas na véspera → 12 h a 18 h, como era (saíam 12 h a 20 h)', need(dC, '2026-07-13', { '2026-07-10': [NT('K0')], '2026-07-11': [NT('K1')] }).slice(0, 3), [720, 1080, 'unknownCode']);
}

// ── 3i · O CÓDIGO QUE PODE SER A CHAMADA DE UMA ASSISTÊNCIA: O "REPOUSO ATÉ" (2026-12-27; as provas, depois da ordem na escala) ──
// A assistência acaba com o serviço que se apresenta durante ela — em casa com qualquer um (CS FTL.1.225(b)(5)), no aeroporto com o VOO
// atribuído ((a)(2); EASA, FAQ 47630) —, seja esse serviço do mesmo dia ou do seguinte, e o "Repouso até" conta do fim do bloco dele. Um código
// que começa durante a assistência, antes do primeiro serviço conhecido, pode ser essa chamada: a resposta tem de caber em todas as leituras.
{
  const G = (kind, rep, on) => ({ kind, report_time: rep, block_on: on, signOff: on, sectors: 0, flight_minutes: 0, route: '' });
  const sbh = (a, b) => G('standby_home', a, b), sba = (a, b) => G('standby_airport', a, b), trn = (a, b) => G('training', a, b);
  const p2 = (n) => String(n).padStart(2, '0'), hm = (ms) => { if (ms == null) return null; const t = new Date(ms); return `${p2(t.getDate())} ${p2(t.getHours())}:${p2(t.getMinutes())}`; };
  const ate = (d, iso, u) => { const r = restUntilAfter(d, iso, { ...C, unknown: u }); return r.uncertain ? [hm(r.untilLoMs), hm(r.untilHiMs), r.requiredLoMin, r.why, r.unkCode || null] : [hm(r.untilMs), r.requiredMin]; };
  const need = (d, iso, kind, u) => { const n = restAround(d, (s, i) => i === iso && s.kind === kind, { ...C, unknown: u }).need; return n.uncertain ? [n.requiredLoMin, n.requiredHiMin, n.why] : [n.requiredMin]; };
  // No AEROPORTO: assistência das 10:00 às 18:00 com um código das 10:30 às 12:00. Se for o voo atribuído, ela acabou às 10:30 e o repouso
  // conta das 12:00 (12 h: até à meia-noite); se não for (nada, ou um escritório), conta das 18:00 (até às 06:00). Dizia "até às 06:00", certo.
  const dA = { '2026-07-04': sba('10:00', '18:00'), '2026-07-05': F('09:00', '13:00') }, kA = { '2026-07-04': [U('KX', '10:30', '12:00')] };
  eq('3i: assistência no aeroporto com um código durante ela → da meia-noite às 06:00', ate(dA, '2026-07-04', kA), ['05 00:00', '05 06:00', 720, 'unknownCode', 'KX']);
  eq('3i: … com um VOO conhecido a essas horas → até à meia-noite', ate({ ...dA, '2026-07-04': { ...dA['2026-07-04'], extra: [{ ...F('10:30', '11:30'), signOff: '12:00' }] } }, '2026-07-04', {}), ['05 00:00', 720]);
  eq('3i: … com um escritório conhecido a essas horas → até às 06:00', ate({ ...dA, '2026-07-04': { ...dA['2026-07-04'], extra: [G('office', '10:30', '12:00')] } }, '2026-07-04', {}), ['05 06:00', 720]);
  eq('3i: … a Simulação dá o mesmo: 12 h, sem saber de onde contam', need(dA, '2026-07-04', 'standby_airport', kA), [720, 720, 'unknownCode']);
  // Sem dúvida a mais: um código que acaba com a assistência dá a mesma hora em todas as leituras.
  eq('3i: … um código que acaba à hora da assistência → até às 06:00, certo', ate(dA, '2026-07-04', { '2026-07-04': [U('KX', '17:00', '18:00')] }), ['05 06:00', 720]);
  eq('3i: … um código da antevéspera → certo', ate(dA, '2026-07-04', { '2026-07-02': [U('KX', '20:00', '21:00')] }), ['05 06:00', 720]);
  // … e o par não pode dizer "Não" onde o "Repouso até" diz que pode chegar (assistência colada a uma formação: não há a dúvida da chamada).
  const dB = { '2026-07-04': { ...trn('08:00', '09:00'), extra: [sba('10:00', '18:00')] }, '2026-07-05': F('05:00', '09:00') };
  const vB = (u) => { const v = restVerdicts(dB, { ...C, unknown: u }).find((x) => x.nextIso === '2026-07-05'); return [v.status, v.kind || null, v.actualMin, !!v.unkSb, !!v.unkSbAir]; };
  eq('3i: formação, assistência no aeroporto e voo 11 h depois dela: curto sem o código', vB({}), ['bad', null, 660, false, false]);
  eq('3i: … com o código durante a assistência: incerto (se for o voo atribuído, houve 17 h)', vB(kA), ['unc', 'unknownCode', 660, true, true]);
  eq('3i: … e o "Repouso até" vai da meia-noite às 06:00', ate(dB, '2026-07-04', kA), ['05 00:00', '05 06:00', 720, 'unknownCode', 'KX']);
  // A frase fala da assistência NO AEROPORTO e do voo atribuído, com o artigo dela (não da de casa).
  { const st = restVerdicts(dB, { ...C, unknown: kA }).find((x) => x.nextIso === '2026-07-05');
    const it = (lang) => restItem({ ...st, id: 'rest', status: 'warn' }, { status: 'ok', issues: [] }, lang).suggestion, sim = (lang) => issueText({ ...st, type: 'restBefore' }, lang);
    eq('3i: a frase do Início: a assistência no aeroporto, o voo e o artigo', [/durante a tua assistência no aeroporto/.test(it('pt')), /CS FTL\.1\.225\(a\)\(2\)/.test(it('pt')), /em casa/.test(it('pt')), /during your airport standby/.test(it('en')), /home/.test(it('en'))], [true, true, false, true, false]);
    eq('3i: … e a da Simulação', [/durante a tua assistência no aeroporto/.test(sim('pt')), /CS FTL\.1\.225\(a\)\(2\)/.test(sim('pt')), /em casa/.test(sim('pt')), /during your airport standby/.test(sim('en')), /home/.test(sim('en'))], [true, true, false, true, false]); }
  // EM CASA, com a chamada já no dia seguinte. Voo até às 18:30, assistência das 18:30 às 06:00, voo a 2/7 às 07:00 (até às 17:30) e um código
  // das 00:00 às 02:00: se for a chamada, é do mesmo período do voo das 07:00, e o repouso conta das 17:30 (17 h 30: até às 11:00 de 3/7).
  const dC = { '2026-07-01': { ...F('14:00', '18:00'), extra: [sbh('18:30', '06:00')] }, '2026-07-02': F('07:00', '17:00'), '2026-07-03': F('07:00', '08:30') };
  eq('3i: assistência em casa que passa a meia-noite, com um código às 00:00 e um voo às 07:00 → o teto chega às 11:00 de 3/7', ate(dC, '2026-07-01', { '2026-07-02': [U('K1', '00:00', '02:00')] }).slice(0, 2), ['02 14:00', '03 11:00']);
  // Voo até às 18:30, assistência das 21:00 às 05:30 com o voo de 2/7 chamado às 05:00 (até às 12:00) e um código das 23:00 às 03:00: se for
  // ele a chamada, a assistência acabou às 23:00 e o repouso conta das 03:00 (até às 15:00). Dizia "nunca antes da meia-noite de 3/7".
  const dD = { '2026-07-01': { ...F('17:00', '18:00'), extra: [sbh('21:00', '05:30')] }, '2026-07-02': F('05:00', '11:30') };
  eq('3i: … com o voo chamado às 05:00 e um código antes dele → a partir das 15:00 de 2/7', ate(dD, '2026-07-01', { '2026-07-01': [U('K1', '23:00', '03:00')] })[0], '02 15:00');
  eq('3i: … sem o código → até à meia-noite de 3/7, certo', ate(dD, '2026-07-01', {}), ['03 00:00', 720]);
}

// ── 3j · O SERVIÇO QUE ACABA NOUTRO FUSO, COM UM CÓDIGO COLADO (2026-12-27; ftl-golden "fuso: …") ──
// O "serviço precedente" é tempo que passou, da apresentação até ficar livre de todos os serviços (ORO.FTL.105(11)) — também para a ponta de baixo e
// para o teto de quando há um código por conhecer. As horas da escala estão no relógio de cada sítio: Ponta Delgada tem 1 h a menos do que Lisboa,
// Genebra 1 h a mais.
{
  const lg = (dep, arr, off, on) => ({ flightNo: 'U2', dep, arr, off, on });
  const V = (rep, ...legs) => ({ kind: 'flight', report_time: rep, block_off: legs[0].off, block_on: legs[legs.length - 1].on, sectors: legs.length, flight_minutes: 60 * legs.length, route: [legs[0].dep, ...legs.map((l) => l.arr)].join('-'), legs });
  const need = (d, u) => { const r = restUntilAfter(d, '2026-07-15', { ...C, unknown: u }); return r.uncertain ? [r.requiredLoMin, r.requiredHiMin, r.why] : [r.requiredMin]; };
  const manha = [lg('LIS', 'FNC', '08:00', '09:45'), lg('FNC', 'LIS', '10:30', '12:15')];
  const pdl = { '2026-07-15': V('07:00', ...manha, lg('LIS', 'PDL', '16:10', '17:35')) }, gva = { '2026-07-15': V('07:00', ...manha, lg('LIS', 'GVA', '14:00', '17:35')) };
  // Livre às 18:05 de Ponta Delgada, 19:05 em Lisboa: 12 h 05. (No relógio, 11 h 05.)
  eq('fuso: LIS 07:00 → PDL livre às 18:05 → 12 h 05', need(pdl, {}), [725]);
  eq('fuso: … com um código das 18:30 às 21:00 → pelo menos 12 h 05 (dizia 11 h 05)', need(pdl, { '2026-07-15': [U('XQ', '18:30', '21:00')] }).slice(0, 1), [725]);
  // Livre às 18:05 de Genebra, 17:05 em Lisboa: 10 h 05. (No relógio, 11 h 05.)
  eq('fuso: … → GVA com um código das 18:30 às 22:00 → pelo menos 10 h 05 (dizia 11 h 05)', need(gva, { '2026-07-15': [U('XQ', '18:30', '22:00')] }).slice(0, 1), [605]);
  // O código ANTES do serviço, ainda em Genebra: das 05:00 de lá às 20:15 de Lisboa são 16 h 15 (no relógio, 15 h 15), mais as 4 h de um
  // prolongamento (ORO.FTL.205(d)(1)) → até 20 h 15. O voo sozinho: das 08:00 às 20:15 são 13 h 15.
  const volta = { '2026-07-14': V('10:00', lg('LIS', 'GVA', '11:00', '14:30')), '2026-07-15': V('08:00', lg('GVA', 'LIS', '09:00', '10:35'), lg('LIS', 'OPO', '15:00', '16:00'), lg('OPO', 'LIS', '18:45', '19:45')) };
  eq('fuso: GVA 08:00 → LIS livre às 20:15 → 13 h 15', need(volta, {}), [795]);
  eq('fuso: … com um código em Genebra das 05:00 às 07:00 → 13 h 15 a 20 h 15 (dizia 12 h 15 a 19 h 15)', need(volta, { '2026-07-15': [U('XQ', '05:00', '07:00')] }), [795, 1215, 'unknownCode']);
}

// ── 3k · UM CÓDIGO JUNTO À MEIA-NOITE, A MENOS DE 3 H DE UM SERVIÇO CONHECIDO (2026-12-27; ftl-golden "depois da meia-noite: …") ──
// Um serviço em terra que começa menos de 3 h depois do serviço da véspera continua o período dele (ORO.FTL.105(11); as 3 h da CS
// FTL.1.220(a) são a convenção da app). Um código pode ser esse serviço, ou o que o liga ao seguinte: o teto do repouso conta o período
// inteiro. Só se via no mesmo dia, e o repouso saía "certo" pelas horas do código sozinho.
{
  const G = (kind, rep, on) => ({ kind, report_time: rep, block_on: on, signOff: on, sectors: 0, flight_minutes: 0, route: '' });
  const p2 = (n) => String(n).padStart(2, '0'), hm = (ms) => { if (ms == null) return null; const t = new Date(ms); return `${p2(t.getDate())} ${p2(t.getHours())}:${p2(t.getMinutes())}`; };
  const ate = (d, iso, u) => { const r = restUntilAfter(d, iso, { ...C, unknown: u }); return r.uncertain ? [hm(r.untilLoMs), hm(r.untilHiMs), r.requiredLoMin, r.why, r.unkCode || null] : [hm(r.untilMs), r.requiredMin]; };
  const antes = (d, iso, rep, u) => { const b = restAround(d, (s, i) => i === iso && s.report_time === rep, { ...C, unknown: u }).before; return [b.status, b.kind || null, b.actualMin]; };
  // Voo das 10:30 às 23:25, código das 01:00 às 03:00, escritório das 04:00 às 06:00. Com o código em terra é um só período de 19 h 30.
  const dA = (esc) => ({ '2026-07-06': F('10:30', '22:55'), '2026-07-07': esc, '2026-07-08': F('00:30', '05:00') }), esc = G('office', '04:00', '06:00');
  const kA = { '2026-07-07': [U('KX', '01:00', '03:00')] };
  eq('3k: voo até às 23:25, código das 01:00 às 03:00 e escritório das 04:00 às 06:00; voo 18 h 30 depois: incerto (dizia "Sim")', antes(dA(esc), '2026-07-08', '00:30', kA), ['unc', 'unknownCode', 1110]);
  eq('3k: … o "Repouso até" vai das 18:00 às 01:30 (19 h 30, o período inteiro)', ate(dA(esc), '2026-07-07', kA), ['07 18:00', '08 01:30', 720, 'unknownCode', 'KX']);
  eq('3k: … com o código a ser um escritório conhecido: 18 h 30 de 19 h 30, só com repouso reduzido', antes(dA({ ...G('office', '01:00', '03:00'), extra: [esc] }), '2026-07-08', '00:30', {}), ['unc', 'reducedRest', 1110]);
  eq('3k: … sem o código, 4 h 35 depois do voo: certo', antes(dA(esc), '2026-07-08', '00:30', {}), ['ok', null, 1110]);
  // As 3 h: às 02:25 o código já não continua o voo.
  eq('3k: … com o código às 02:25, 3 h depois do voo: certo', antes(dA(esc), '2026-07-08', '00:30', { '2026-07-07': [U('KX', '02:25', '03:30')] }), ['ok', null, 1110]);
  // … e o escritório 3 h depois do código também não.
  eq('3k: … com o escritório 3 h depois do código (06:00 às 08:00): certo', antes({ ...dA(G('office', '06:00', '08:00')), '2026-07-08': F('02:30', '07:00') }, '2026-07-08', '02:30', kA), ['ok', null, 1110]);
  // O código no dia do voo, e o escritório é que passa a meia-noite: voo das 06:30 às 19:00, código das 20:00 às 23:50, escritório 00:30–03:00.
  const dB = { '2026-07-06': F('06:30', '18:30'), '2026-07-07': { ...G('office', '00:30', '03:00'), extra: [F('22:15', '01:30')] } };
  const kB = { '2026-07-06': [U('KX', '20:00', '23:50')] };
  eq('3k: voo até às 19:00, código das 20:00 às 23:50 e escritório às 00:30; voo 19 h 15 depois: incerto (dizia "Sim")', antes(dB, '2026-07-07', '22:15', kB), ['unc', 'unknownCode', 1155]);
  eq('3k: … sem o código, 5 h 30 depois do voo: certo', antes(dB, '2026-07-07', '22:15', {}), ['ok', null, 1155]);
  // Um voo não se junta ao período da véspera (o repouso antes dele é que foi curto): o código colado antes de um voo conta por si, como dantes.
  const dC = { '2026-07-06': F('10:30', '22:55'), '2026-07-07': F('04:00', '08:00'), '2026-07-08': F('03:00', '08:00') };
  eq('3k: controlo — código das 01:00 às 03:00 e VOO às 04:00: o teto conta do código, 18 h', ate(dC, '2026-07-07', kA).slice(0, 2), ['07 20:30', '08 02:30']);
  // (Revisão independente, 2026-12-27.) UM SERVIÇO DO MESMO DIA QUE FICOU À PARTE do período da véspera conta desde o 1.º serviço do seu dia nesse
  // período (`dutyFrom`): o código pode ser esse 1.º serviço, ou estar colado a um que o é. Saía "Sim" (ou um teto baixo) onde a leitura pede mais.
  // Voo até às 00:05, código das 00:25 às 01:35, formação das 02:50 às 08:05, voo das 15:40 às 23:35; voo 21 h 25 depois.
  const dD = (d7) => ({ '2026-07-06': F('17:20', '23:35'), '2026-07-07': d7, '2026-07-08': F('21:00', '23:30') }), frm = G('training', '02:50', '08:05'), vD = F('15:40', '23:05');
  const kD = { '2026-07-07': [U('KX', '00:25', '01:35')] };
  eq('3k: … com o código a ser um escritório conhecido: 21 h 25 de 23 h 10, só com repouso reduzido', antes(dD({ ...G('office', '00:25', '01:35'), extra: [frm, vD] }), '2026-07-08', '21:00', {}), ['unc', 'reducedRest', 1285]);
  eq('3k: voo da véspera, código às 00:25, formação às 02:50 e voo às 15:40; voo 21 h 25 depois: incerto (dizia "Sim")', antes(dD({ ...frm, extra: [vD] }), '2026-07-08', '21:00', kD), ['unc', 'unknownCode', 1285]);
  eq('3k: … o "Repouso até" vai até às 22:45 (23 h 10, desde o código)', ate(dD({ ...frm, extra: [vD] }), '2026-07-07', kD).slice(0, 3), ['08 20:20', '08 22:45', 1245]);
  eq('3k: … sem o código: certo', antes(dD({ ...frm, extra: [vD] }), '2026-07-08', '21:00', {}), ['ok', null, 1285]);
  // Voo até às 23:25, formação das 02:00 às 04:35, escritório das 11:45 às 16:25 e código das 17:00 às 22:10: o dia pode ir das 02:00 às 22:10.
  const dE = (d6) => ({ '2026-07-05': F('13:35', '22:55'), '2026-07-06': d6, '2026-07-07': F('16:05', '20:05') }), frmE = G('training', '02:00', '04:35'), escE = G('office', '11:45', '16:25');
  const lidoE = ate(dE({ ...frmE, extra: [escE, G('office', '17:00', '22:10')] }), '2026-07-07', {}), kE = ate(dE({ ...frmE, extra: [escE] }), '2026-07-07', { '2026-07-06': [U('KX', '17:00', '22:10')] });
  eq('3k: … o código no fim do dia: com ele a ser um escritório, o "Repouso até" do voo seguinte vai às 10:50', lidoE[1], '08 10:50');
  eq('3k: … e com o código o teto não fica abaixo disso (dizia 08:40)', kE[1] >= '08 10:50', true);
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
    'Nesse período há 1 dia com um código que a app não conhece (ZZ): se for serviço, conta para o limite (ORO.FTL.210) — no mínimo nada, no máximo a duração do evento e as esperas que ele ligar. Sem as duas horas conta, no máximo, o dia inteiro, ou até ao serviço seguinte ou 24 h depois da hora que tem: é uma convenção da app — a lei não dá um teto ao período de serviço. Quem acrescenta o código é a CrewPact: avisa na Escala.');
  const logT = reconcileDayLog(ten(4), {}, { ...C, unknown: { '2026-07-05': [U('SBYX', '00:00', '23:00')] } });
  eq('… e com as horas todas fica como estava', legalIt(logT, { '2026-07-05': [U('SBYX', '00:00', '23:00')] }).suggestion,
    'Nesse período há 1 dia com um código que a app não conhece (SBYX): se for serviço, conta para o limite (ORO.FTL.210) — no mínimo nada, no máximo a duração do evento e as esperas que ele ligar. Quem acrescenta o código é a CrewPact: avisa na Escala.');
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
  // (2026-12-24, a recuperação com as leituras de cada código.) O código está dentro da única recuperação da escala (de 6 a 8/7): além do aviso
  // que as leituras escritas dão, a recuperação desse troço não se consegue conferir — se o código foi um serviço, depende das horas dele.
  eq('recuperação: o que só uma leitura dá fica incerto, com o código sem horas — e o troço não se dá por conferido', recs.map((x) => [x.type, x.date, !!x.uncertain, x.unkCode]), [['transitionNight', '2026-07-08', true, 'ZZ'], ['recoveryUnread', '2026-07-07', true, 'ZZ']]);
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
    eq('24 h: um código com horas fora do voo soma por inteiro, com a espera de 1 h 30 até ele (2026-12-27; ver a parte 12)', one(F('05:00', '10:00'), [U('SBYX', '12:00', '20:00')]).servicoMaxMin, 330 + 90 + 480);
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
    // (2.ª revisão, T-6: a comparação de cima era de duas listas vazias.) Com voos de 5 a 9/7: a contar do fim da chamada (12:00 + pós-voo) há
    // recuperação de 2 a 4/7 e não há aviso; a contar das 23:00 da assistência eram 33 h, e as 168 h passavam a 9/7 — é o que dá sem a chamada.
    const sb2 = { ...sb }; for (const d of ['05', '06', '07', '08', '09']) sb2[`2026-07-${d}`] = F('08:00', '12:00');
    eq('recuperação: a chamada acaba a assistência — o repouso conta do fim do voo da chamada', pick(recoveryIssues(sb2, ctx), 'recovery168'), []);
    eq('recuperação: … e sem a chamada a assistência vai até ao fim (33 h até 4/7: as 168 h a 9/7)', pick(recoveryIssues({ ...sb2, '2026-07-02': { ...sb['2026-07-02'], extra: undefined } }, ctx), 'recovery168'), [['2026-07-09', false, null]]);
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

// ── 13 · ACRESCENTAR DÚVIDA NÃO TIRA DÚVIDA (sessão Fable 5.2, 2026-12-25: o conferidor dos subconjuntos) ──
// Escalas ao acaso com 2 a 4 códigos apontados para junto dos serviços (logo depois, colados antes, um ou dois dias antes, soltos; com as
// duas horas, só com a de início e sem horas). Lê-se cada escala com TODOS os subconjuntos dos seus códigos (os outros não existem):
//   · o que a app dá por certo com os códigos todos ("Sim" ou "Não") tem de sair igual com qualquer subconjunto — foi isto que o REP-1
//     (um 2.º código fazia de um incerto um "Não") e o REP-2/REP-3 (um código tapava outro) quebravam;
//   · o intervalo do "Repouso até" com os códigos todos contém o de qualquer subconjunto — o REP-8 (um código escondia o buraco de sítio).
// Não prova que cada "certo" está certo (isso é o conferidor por leituras, fora da suite: ver docs/decisoes.md); tranca a coerência.
{
  let seed = 20261225;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const pick = (xs) => xs[Math.floor(rnd() * xs.length)];
  const isoN = (i) => { const d = new Date(2026, 6, 1 + i, 12); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const mm = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const hh = (x) => { const y = ((x % 1440) + 1440) % 1440; return `${String(Math.floor(y / 60)).padStart(2, '0')}:${String(y % 60).padStart(2, '0')}`; };
  const dayAdd = (d, k) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + k); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const FL = [['06:00', '13:30', 'LIS-FNC-LIS', 2], ['08:00', '20:00', 'LIS-FNC-LIS', 2], ['05:00', '13:30', 'LIS-FNC-LIS', 2], ['15:00', '20:30', 'LIS-FNC-LIS', 2], ['19:00', '23:00', 'LIS-OPO-LIS', 2], ['07:30', '10:00', 'LIS-OPO-LIS', 2],
    ['04:00', '09:00', 'LIS-MAD-LIS', 2], ['01:00', '06:00', 'LIS-FNC-LIS', 2], ['12:00', '21:30', 'LIS-LGW-LIS', 2], ['06:00', '10:00', 'LIS-OPO', 1], ['08:00', '10:00', 'OPO-LIS', 1], ['16:00', '22:00', 'LIS-MAD', 1], ['09:00', '12:00', 'MAD-LIS', 1], ['20:00', '02:00', 'LIS-FNC-LIS', 2]];
  const GR = [['office', '09:00', '17:00'], ['training', '08:00', '16:00'], ['standby_home', '06:00', '14:00'], ['standby_airport', '05:00', '11:00'], ['office', '14:00', '20:00']];
  const EX = [['21:00', '21:30'], ['23:00', '23:30'], ['14:00', '14:45'], ['16:00', '17:00'], ['01:00', '02:00'], ['04:30', '05:30'], ['20:00', '21:00'], ['09:00', '11:00'], ['10:00', '18:00'], ['00:30', '03:00'], ['12:00', '13:00'], ['06:00', '07:00'], ['18:00', '23:50'], ['08:00', null], ['15:00', null], [null, null], [null, null]];
  const gen = () => {
    const n = 5 + Math.floor(rnd() * 6), duties = {}, free = [];
    for (let i = 0; i < n; i++) {
      const r = rnd();
      if (r < 0.28) { free.push(i); continue; }
      if (r < 0.4) { const [k, a, b] = pick(GR); duties[isoN(i)] = { kind: k, report_time: a, block_on: b, signOff: b, sectors: 0, flight_minutes: 0, route: '' }; continue; }
      const [a, b, route, sec] = pick(FL);
      duties[isoN(i)] = { kind: 'flight', report_time: a, block_on: b, route, sectors: sec, flight_minutes: 240 };
    }
    const unknown = {}, nc = 2 + Math.floor(rnd() * 3), codes = [], days = Object.keys(duties).sort();
    const put = (d, code, a, b) => { (unknown[d] = unknown[d] || []).push({ code, title: code, start: a, end: b }); codes.push(`${d}/${code}`); };
    for (let k = 0; k < nc; k++) {
      const code = 'K' + k, r = rnd();
      if (r < 0.4 && days.length) {          // logo depois de um serviço
        const d = pick(days), s = duties[d], end = mm(s.block_on) + (s.kind === 'flight' ? 30 : 0) + (mm(s.block_on) < mm(s.report_time) ? 1440 : 0);
        const st = end + pick([0, 30, 150, 240]), du = pick([30, 45, 60, 120]);
        put(dayAdd(d, Math.floor(st / 1440)), code, hh(st), rnd() < 0.15 ? null : hh(st + du));
      } else if (r < 0.6 && days.length) {   // colado antes de um serviço
        const d = pick(days), s = duties[d], st = mm(s.report_time) - pick([60, 90, 180, 300, 480, 660]), du = pick([30, 60, 120, 240]);
        put(dayAdd(d, Math.floor(st / 1440)), code, hh(st), hh(st + Math.min(du, mm(s.report_time) - st)));
      } else if (r < 0.8 && days.length) { const [a, b] = pick(EX); put(dayAdd(pick(days), -1 - Math.floor(rnd() * 2)), code, a, b); }   // um ou dois dias antes
      else { const di = rnd() < 0.5 && free.length ? pick(free) : Math.floor(rnd() * (n + 2)) - 1, [a, b] = pick(EX); put(isoN(di), code, a, b); }
    }
    return { duties, unknown, codes };
  };
  const sub = (u, keys) => { const o = {}; for (const k of keys) { const [d, c] = k.split('/'); const x = (u[d] || []).filter((e) => e.code === c); if (x.length) o[d] = [...(o[d] || []), ...x]; } return o; };
  const view = (duties, unknown) => {
    const ctx = { ...C, unknown }, out = { v: new Map(), need: new Map(), ar: new Map() };
    // (um repouso até um CÓDIGO, ou sem serviço conhecido a seguir, muda de par com o subconjunto: não entra)
    for (const v of restVerdicts(duties, ctx)) if (v.nextIso && duties[v.nextIso]) out.v.set(v.nextIso, v);
    for (const d of Object.keys(duties)) {
      const r = restUntilAfter(duties, d, ctx);
      if (r) out.need.set(d, [r.uncertain ? r.requiredLoMin : r.requiredMin, r.uncertain ? (r.requiredHiMin == null ? Infinity : r.requiredHiMin) : r.requiredMin]);
      const a = restAround(duties, (s, i2) => i2 === d && s === duties[d], ctx);
      if (a) out.ar.set(d, a);
    }
    return out;
  };
  const sure = (s) => s === 'ok' || s === 'bad';
  let rosters = 0, views = 0, bad = [];
  const note = (t, msg) => { if (bad.length < 6) bad.push(`escala ${t}: ${msg}`); else bad.length++; };
  for (let t = 0; t < 200; t++) {
    const g = gen(), full = view(g.duties, g.unknown);
    rosters++;
    for (let m = 0; m < (1 << g.codes.length) - 1; m++) {
      const keys = g.codes.filter((_, i) => m & (1 << i)), s = view(g.duties, sub(g.unknown, keys)), nm = keys.map((k) => k.slice(5)).join('+') || 'sem códigos';
      views++;
      for (const [d, vf] of full.v) { const vs = s.v.get(d); if (sure(vf.status) && (!vs || vs.status !== vf.status)) note(t, `antes de ${d}: com todos ${vf.status}, com {${nm}} ${vs ? vs.status : 'nada'}`); }
      for (const [d, vs] of s.v) if (!full.v.has(d) && vs.status === 'unc') note(t, `antes de ${d}: com todos nada, com {${nm}} incerto`);
      for (const [d, nf] of full.need) { const ns = s.need.get(d); if (ns && (nf[0] > ns[0] || nf[1] < ns[1])) note(t, `"Repouso até" de ${d}: com todos ${nf[0]}..${nf[1]}, com {${nm}} ${ns[0]}..${ns[1]}`); }
      for (const [d, af] of full.ar) {
        const as = s.ar.get(d); if (!as) continue;
        for (const side of ['before', 'after']) {
          const f = af[side], x = as[side];
          if (f && sure(f.status) && x && x.status !== f.status) note(t, `${side} de ${d}: com todos ${f.status}, com {${nm}} ${x.status}`);
          if (!f && x && x.status === 'unc' && x.kind === 'unknownCode') note(t, `${side} de ${d}: com todos nada, com {${nm}} incerto`);
        }
      }
    }
  }
  for (const b of bad.slice(0, 6)) console.log('   ', b);
  eq('subconjuntos: nenhum "certo" se perde nem aparece ao juntar códigos', bad.length, 0);
  eq('subconjuntos: quantas escalas e leituras', [rosters, views > 1200], [200, true]);
  console.log(`    conferidor dos subconjuntos: ${rosters} escalas · ${views} leituras · ${bad.length} incoerências`);
}

// ── 12 · A SOMA DOS PERÍODOS COM UM CÓDIGO (2026-12-27; ORO.FTL.105(11) e 210; ftl-golden "soma: …") ──
// O máximo é o que se contaria se o código fosse um serviço: também as esperas de menos de 3 h entre ele e os serviços à volta (e, se for um voo do
// mesmo dia, o intervalo todo: CS FTL.1.220). O que já conta sem ele não se soma outra vez. As contas estão feitas à mão.
{
  const Z2 = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`, D6 = '2026-07-06', D7 = '2026-07-07';
  const V = (a, b) => { const [h, m] = b.split(':').map(Number), x = (h * 60 + m + 1410) % 1440; return { kind: 'flight', report_time: a, block_off: null, block_on: `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`, route: 'LIS-FNC-LIS', sectors: 2, flight_minutes: 60 }; };   // `b` = o fim, com o pós-voo
  const G = (kind, a, b) => ({ kind, report_time: a, block_on: b, signOff: b, sectors: 0, flight_minutes: 0 });
  const day = (...l) => ({ ...l[0], extra: l.slice(1) });
  const mx = (e) => (typeof e.servicoMaxMin === 'number' ? e.servicoMaxMin : e.servicoMin);
  const tot = (d, u) => { const l = Object.values(reconcileDayLog(d, {}, { ...C, unknown: u })); return [Z2(l.reduce((s, e) => s + e.servicoMin, 0)), Z2(l.reduce((s, e) => s + mx(e), 0))]; };
  const c = (a, b) => [U('XYZ', a, b)];
  eq('soma: o código entre dois serviços que já são o mesmo período não acresce nada (através da meia-noite)', tot({ [D6]: V('13:30', '23:25'), [D7]: G('positioning', '00:10', '03:15') }, { [D6]: c('23:30', '00:05') }), ['13:45', '13:45']);
  eq('soma: … nem no mesmo dia, em terra', tot({ [D6]: day(G('office', '08:00', '10:00'), G('training', '12:00', '14:00')) }, { [D6]: c('10:15', '11:45') }), ['6:00', '6:00']);
  eq('soma: … nem entre dois voos', tot({ [D6]: day(V('06:00', '10:00'), V('12:00', '16:00')) }, { [D6]: c('10:15', '11:45') }), ['10:00', '10:00']);
  eq('soma: … nem no intervalo de um repartido (6 h entre os dois voos)', tot({ [D6]: day(V('06:00', '10:00'), V('16:00', '20:00')) }, { [D6]: c('12:00', '14:00') }), ['14:00', '14:00']);
  eq('soma: o código 1 h depois do voo: até 6 h, com a espera (dizia 5 h)', tot({ [D6]: V('06:00', '10:00') }, { [D6]: c('11:00', '12:00') }), ['4:00', '6:00']);
  eq('soma: … depois da meia-noite: até 12 h 30 (dizia 11 h 25)', tot({ [D6]: V('13:30', '23:25') }, { [D7]: c('00:30', '02:00') }), ['9:55', '12:30']);
  { const l = reconcileDayLog({ [D6]: V('13:30', '23:25') }, {}, { ...C, unknown: { [D7]: c('00:30', '02:00') } });
    eq('soma: … cada dia local com a sua parte da espera', [mx(l[D6]), mx(l[D7]), l[D6].unkCodes, l[D7].unkCodes], [630, 120, ['XYZ'], ['XYZ']]); }
  eq('soma: … a 3 h do voo, no dia seguinte: a espera é tempo livre', tot({ [D6]: V('13:30', '23:25') }, { [D7]: c('02:25', '05:25') }), ['9:55', '12:55']);
  eq('soma: o código entre dois escritórios faz deles um período: até 11 h', tot({ [D6]: day(G('office', '06:00', '10:00'), G('office', '15:00', '17:00')) }, { [D6]: c('12:00', '13:00') }), ['6:00', '11:00']);
  eq('soma: o código 5 h depois do voo pode ser o segundo voo de um repartido: até 11 h', tot({ [D6]: V('06:00', '10:00') }, { [D6]: c('15:00', '17:00') }), ['4:00', '11:00']);
  eq('soma: … depois de um repouso já não: 4 h e 2 h', tot({ [D6]: V('06:00', '10:00') }, { [D6]: c('22:00', '24:00'.replace('24', '00')) }), ['4:00', '6:00']);
  eq('soma: um escritório sem hora de fim não é um voo: o intervalo de 4 h é tempo livre', tot({ [D6]: day(G('office', '08:00', '10:00'), G('office', '14:00', null), G('training', '18:00', '20:00')) }, null), ['4:00', '8:00']);
  // Uma assistência no aeroporto com alojamento não é PSV (ORO.FTL.225(c)): só se liga ao código a menos de 3 h.
  eq('soma: no aeroporto com alojamento 09:00–17:00 e o código às 21:00: 8 h e as 2 h dele', tot({ [D6]: { ...G('standby_airport', '09:00', '17:00'), accommodation: true } }, { [D6]: c('21:00', '23:00') }), ['8:00', '10:00']);
  // … e em casa: o código pode ser o voo da chamada, e a assistência conta até à apresentação dele (25 %, CS FTL.1.225(b)(3)).
  eq('soma: em casa 06:00–14:00 e o código às 18:00: 2 h, e até 5 h (2 h dele e 1 h da espera a 25 %)', tot({ [D6]: G('standby_home', '06:00', '14:00') }, { [D6]: c('18:00', '20:00') }), ['2:00', '5:00']);
  eq('soma: … com um escritório pelo meio, a apresentação é a do escritório (o PSV começa aí): 1 h, 8 min e 3 h', tot({ [D6]: day(G('standby_home', '00:30', '04:30'), G('office', '05:00', '06:00')) }, { [D6]: c('07:00', '08:00') }), ['2:00', '4:08']);
  eq('soma: … e com um voo pelo meio a chamada é a do voo, que o motor já conta: só acrescem a espera e o código', tot({ [D6]: day(G('standby_home', '00:30', '02:30'), V('05:00', '07:00')) }, { [D6]: c('08:00', '09:00') }), ['2:30', '5:08']);
  // (2.ª revisão independente, 2026-12-27.) O voo é às 13:00, 15 h depois da assistência da véspera: houve um repouso, e o motor não a leva até lá. Mas o
  // código das 09:00 pode ser um serviço do mesmo PSV, e às 09:00 só passaram 11 h: 25 % delas (2 h 45), a espera de 1 h e as 3 h dele.
  { const D5 = '2026-07-05', d = { [D5]: G('standby_home', '14:00', '22:00'), [D6]: V('13:00', '20:00') };
    eq('soma: em casa até às 22:00, código 09:00–12:00 e voo às 13:00: 9 h, até 15 h 45 (dizia 13 h)', tot(d, { [D6]: c('09:00', '12:00') }), ['9:00', '15:45']);
    const d2 = { [D5]: d[D5], [D6]: V('09:30', '16:00') }, base = tot(d2, null), m = (t) => { const [h, x] = t.split(':').map(Number); return h * 60 + x; };
    eq('soma: … com o voo às 09:30 a assistência até lá já é do motor: o código só acresce 1 h e a espera de 30 min', m(tot(d2, { [D6]: c('08:00', '09:00') })[1]) - m(base[1]), 90); }
  // O caso da revisão independente: 7 dias com 57 h 55 certas. O código à 00:30 pode levar a 60 h 30, e a app dizia "dentro".
  { const d = { [D6]: V('13:30', '23:25'), '2026-07-05': G('office', '09:00', '13:00') };
    for (const k of [1, 2, 3, 4]) d[`2026-07-0${k}`] = V('08:00', '19:00');
    const w = limitsAround(reconcileDayLog(d, {}, { ...C, unknown: { [D7]: c('00:30', '02:00') } }), D7).find((x) => x.key === 'servico' && x.id === '7d');
    eq('soma: 7 dias com 57 h 55 e um código que pode levar a 60 h 30 → incerto (dizia "dentro")', [Z2(w.doneMin), !!w.over, !!w.uncertain, w.doneMaxMin && Z2(w.doneMaxMin)], ['57:55', false, true, '60:30']); }
}

console.log(`\ncódigos novos (camada 2) — ${ok} passou, ${fail} falhou (${ok + fail} asserções)`);
if (fail) process.exit(1);
