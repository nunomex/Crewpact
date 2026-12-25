/*
 * Golden da RECUPERAÇÃO COM AS LEITURAS DE CADA CÓDIGO (sessão Fable 5.2, 2026-12-24) — ORO.FTL.235(d) · CS FTL.1.235(a) · CS FTL.1.200(b).
 * Cada código que a app não conhece pode ser, por si, nada, um serviço em terra ou um PSV — e um não decide o outro. Antes lia-se a
 * escala com os códigos TODOS da mesma maneira (todos nada, todos em terra, todos voo): com dois códigos em dias diferentes perdia-se
 * o aviso que só aparece quando um é serviço e o outro não. Agora:
 *   · o motor anda LINHA A LINHA (`recoveryStart`/`recoveryStep`/`recoveryEnd`), e dá o mesmo que antes;
 *   · cada código tem as suas leituras (`unknownReadings`), e as que chegam ao mesmo estado juntam-se: possível = alguma leitura o
 *     dá; certo = todas o dão;
 *   · um código INTEIRO dentro de um serviço conhecido não muda nada;
 *   · um código SEM AS DUAS HORAS pode ter ocupado qualquer parte do seu teto: o que ele pode mudar nunca é certo, e o troço da
 *     escala em que está leva o aviso próprio `recoveryUnread` ("não se consegue conferir").
 * No fim, o ORÁCULO: escalas ao acaso, lidas de todas as maneiras possíveis, uma a uma.
 * Executar:  node scripts/recovery-readings.test.js   (ou: npm run test:unknown)
 */
process.env.TZ = 'Europe/Lisbon';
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

const RC = require(path.resolve('ftl/calculators/recoveryCalculator.js'));
const UC = require(path.resolve('ftl/unknownCodes.js'));
const { recoveryIssues, recoveryStatus } = require(path.resolve('data/today.js'));
const { restItem } = require(path.resolve('data/hojeItems.js'));
const { issueText, simulateDuty } = require(path.resolve('data/simulation.js'));
const { verifyCandidates } = require(path.resolve('data/rosterImport.js'));
const RR = require(path.resolve('data/recoveryReadings.js'));

let ok = 0, fail = 0;
const eq = (label, got, exp) => {
  const g = JSON.stringify(got), e = JSON.stringify(exp);
  if (g === e) { ok++; } else { fail++; console.log(`✗ ${label}: ${g} ≠ ${e}`); }
};
const fn = (f) => (typeof f === 'function' ? f : () => { throw new Error('falta a função'); });
const safe = (label, f) => { try { f(); } catch (e) { fail++; console.log(`✗ ${label}: ${String(e && e.message).slice(0, 160)}`); } };

// Um serviço com a apresentação e o FIM (o sign-off) — as horas dos cenários são "apresentação–fim".
const S = (rep, end, extra = {}) => ({ kind: 'flight', report_time: rep, block_on: end, signOff: end, route: 'LIS-FNC-LIS', sectors: 2, flight_minutes: 200, ...extra });
const U = (code, start, end, more = {}) => ({ code, title: code, start, end, ...more });
const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const days = (y, m, list, rep, end, extra) => Object.fromEntries(list.map((d) => [iso(y, m, d), S(rep, end, extra)]));
const range = (a, b, skip = []) => { const o = []; for (let i = a; i <= b; i++) if (!skip.includes(i)) o.push(i); return o; };
const C = { base: 'LIS', postFlightMin: 30, baseAt: () => 'LIS', disruptiveType: null };
const keyOf = (x) => `${x.type}|${x.date || ''}|${x.month || ''}`;
// Um aviso, resumido: [tipo, data ou mês, incerto?, motivo, códigos de que depende].
const brief = (xs) => xs.map((x) => [x.type, x.type === 'recoveryDays' ? x.month : x.date, !!x.uncertain, x.why || null, x.unkCodes || null]);
const rec = (duties, unknown, ctx = C) => recoveryIssues(duties, { ...ctx, ...(unknown ? { unknown } : {}) });

// ── 1 · O motor linha a linha dá o mesmo que o motor de uma vez ──
safe('motor em passos', () => {
  const { computeRecovery, recoveryRows, recoveryStart, recoveryStep, recoveryEnd } = RC;
  const duties = { '2026-06-28': S('08:00', '16:00'), ...days(2026, 7, [...range(1, 5), ...range(7, 16), 20], '08:00', '16:00'), '2026-07-21': S('05:30', '13:00'), '2026-07-22': S('05:30', '13:00'), '2026-07-23': S('05:30', '13:00'), '2026-07-24': S('05:30', '13:00'), '2026-07-26': S('20:00', '23:50'), '2026-07-27': S('05:30', '12:00'), '2026-09-02': S('08:00', '12:00') };
  const opts = { postFlightMin: 30, base: 'LIS', baseAt: (d) => (d >= '2026-07-27' ? 'OPO' : 'LIS'), type: 'early', acclim: 'lo' };
  const whole = computeRecovery(duties, opts);
  // (A passagem do tardio de 26/7 para o matinal de 27/7 não dá aviso: nesse dia a base já é o Porto e o voo parte de Lisboa — fora da base a regra não se aplica.)
  // (2026-12-25, golden mudado de propósito.) Agosto não tem serviço nenhum — o repouso de 27/7 a 2/9 cobre-o inteiro. Antes dava
  // "0 recuperações de 2 dias locais em agosto", certo; um mês parado não tem nenhuma recuperação curta para aumentar: não dá aviso (parte 12).
  // (2026-12-25, revisão independente — golden mudado de propósito.) JULHO passa a ter aviso, incerto pela conta: tem uma recuperação
  // certa de 2 dias locais (17 a 19/7), duas curtas (6/7 e 25/7) e o repouso de 28/7 a 1/9, que passa para agosto e setembro. Se cada
  // repouso conta uma vez e pertence ao mês em que acaba, falta uma a julho; antes a conta estreita dava-o a julho de certeza.
  eq('o motor de uma vez: os avisos deste exemplo (168 h, 60 h, julho incerto pela conta, mudança de base; o mês sem serviços não dá aviso)',
    whole.issues.map((x) => [x.type, x.date, ...(x.type === 'recoveryDays' ? [!!x.byCount, x.countLo, x.countHi] : [])]), [['recovery168', '2026-07-14'], ['recovery60', '2026-07-26'], ['recoveryDays', '2026-07-31', true, 1, 19], ['baseChange', '2026-07-27']]);
  // … e a noite local antes do matinal (CS FTL.1.235(a)(1)), na base: acaba às 00:30 e apresenta-se às 05:30.
  const tn = { '2026-07-02': S('16:00', '00:30'), '2026-07-03': S('05:30', '12:00') };
  eq('o motor de uma vez: a noite local que falta', computeRecovery(tn, opts).issues.map((x) => [x.type, x.date]), [['transitionNight', '2026-07-03']]);
  { const out2 = []; let s2 = fn(recoveryStart)(); for (const b of fn(recoveryRows)(tn, opts).rows) s2 = fn(recoveryStep)(s2, b, (x) => out2.push(x), {}); fn(recoveryEnd)(s2, (x) => out2.push(x)); eq('linha a linha: a mesma noite local', out2, computeRecovery(tn, opts).issues); }
  const { rows, twoReads } = fn(recoveryRows)(duties, opts);
  const out = [], recs = [];
  let st = fn(recoveryStart)();
  for (const b of rows) { const frozen = JSON.stringify(st); st = fn(recoveryStep)(st, b, (x) => out.push(x), { baseOf: (d) => String(opts.baseAt(d)).toUpperCase(), onRecovery: (g) => recs.push(g) }); if (JSON.stringify(recoveryStart()) === frozen && rows[0] !== b) throw new Error('o estado voltou ao início'); }
  fn(recoveryEnd)(st, (x) => out.push(x));
  const order = ['recovery168', 'recovery60', 'transitionNight', 'recoveryDays', 'baseChange'];
  eq('linha a linha: os mesmos avisos (pela ordem das regras)', order.flatMap((t) => out.filter((x) => x.type === t)), whole.issues);
  eq('linha a linha: as mesmas recuperações', recs.map((g) => [+g.start, +g.end]), whole.recoveries.map((r) => [+r.start, +r.end]));
  eq('linha a linha: as mesmas linhas', [rows.length, twoReads, rows.map((r) => r.date).join()], [whole.duties.length, whole.twoReads, whole.duties.map((r) => r.date).join()]);
  // Um passo não mexe no estado que recebe (o varrimento parte de um estado para várias leituras).
  const s0 = recoveryStart(), s1 = recoveryStep(s0, rows[0], () => {}, {}), before = JSON.stringify(s1);
  recoveryStep(s1, rows[1], () => {}, {});
  eq('um passo devolve um estado novo e deixa o antigo como estava', [JSON.stringify(s0) === JSON.stringify(recoveryStart()), JSON.stringify(s1) === before], [true, true]);
});

// ── 2 · As leituras de cada código ──
safe('unknownReadings', () => {
  const { unknownReadings, withReading } = UC;
  const duties = { '2026-07-01': S('08:00', '14:00'), '2026-07-07': S('09:00', '20:30'), '2026-07-08': { kind: 'standby_home', report_time: '06:00', block_on: '14:00', signOff: '14:00', sectors: 0 } };
  const rd = (unknown, d = duties) => fn(unknownReadings)(unknown, d, { postFlightMin: 30 }).map((e) => [e.iso, e.code, e.loose || null, e.variants.map((v) => `${v.kind}${v.noTimes ? ':' + v.noTimes : ''} ${v.rows.map((r) => `${r.iso.slice(8)} ${r.s.report_time}-${r.s.signOff}`).join(' + ')}`)]);
  eq('com as duas horas: em terra ou voo, uma linha', rd({ '2026-07-03': [U('SBYX', '06:00', '14:00')] }), [['2026-07-03', 'SBYX', null, ['office 03 06:00-14:00', 'flight 03 06:00-14:00']]]);
  eq('sem horas: o dia inteiro (terra e voo), cedo, tarde e de madrugada', rd({ '2026-07-03': [U('ZZ', null, null)] }),
    [['2026-07-03', 'ZZ', 'noTimes', ['office 03 00:00-23:59', 'flight 03 00:00-23:59', 'flight:early 03 05:00-00:00', 'flight:late 03 23:59-23:58', 'flight:dawn 03 00:00-05:00']]]);
  // "Cedo" é o início matinal mais cedo que CABE: às 05:00 ainda decorre o voo da noite (acaba às 05:10) → começa quando ele acaba.
  eq('sem horas: o "cedo" começa quando acaba o serviço que ainda decorre às 05:00', rd({ '2026-07-03': [U('ZZ', null, null)] }, { '2026-07-02': S('21:30', '05:10'), '2026-07-04': S('09:00', '15:00') })[0][3][2], 'flight:early 03 05:10-00:00');
  eq('… e fica nas 05:00 se o serviço só acaba depois das 06:59 (já não há início matinal nesse dia)', rd({ '2026-07-03': [U('ZZ', null, null)] }, { '2026-07-02': S('23:00', '07:30'), '2026-07-04': S('09:00', '15:00') })[0][3][2], 'flight:early 03 05:00-00:00');
  eq('… e uma assistência em casa não o empurra (o código pode ser o voo da chamada)', rd({ '2026-07-03': [U('ZZ', null, null)] }, { '2026-07-03': { kind: 'standby_home', report_time: '04:00', block_on: '12:00', signOff: '12:00', sectors: 0 } })[0][3][2], 'flight:early 03 05:00-00:00');
  eq('só com o início: até ao serviço seguinte ou 24 h', rd({ '2026-07-03': [U('QQ', '10:00', null)], '2026-07-06': [U('RR', '20:00', null)] }),
    [['2026-07-03', 'QQ', 'noEnd', ['office 03 10:00-09:59', 'flight 03 10:00-09:59']], ['2026-07-06', 'RR', 'noEnd', ['office 06 20:00-09:00', 'flight 06 20:00-09:00']]]);
  eq('um evento de vários dias: UMA escolha, uma linha por dia', rd({ '2026-07-10': [U('TRN4', '08:00', '17:00', { endISO: '2026-07-12' })] }),
    [['2026-07-10', 'TRN4', null, ['office 10 08:00-00:00 + 11 00:00-23:59 + 12 00:00-17:00', 'flight 10 08:00-00:00 + 11 00:00-23:59 + 12 00:00-17:00']]]);
  eq('inteiro dentro de um serviço conhecido: não é uma leitura (não muda nada)', rd({ '2026-07-07': [U('MEAL', '12:00', '12:30')] }), []);
  eq('… a sair do serviço já é', rd({ '2026-07-07': [U('LATE', '20:00', '22:00')] }).map((e) => e[3][0]), ['office 07 20:00-22:00']);
  eq('… e por cima de uma assistência em casa também (pode ser a chamada)', rd({ '2026-07-08': [U('CALL', '08:00', '09:00')] }).map((e) => e[3][0]), ['office 08 08:00-09:00']);
  // … e no aeroporto: o voo dado a meio da assistência acaba-a (CS FTL.1.225(a)(2)) — o código pode ser esse voo.
  const ap = { ...duties, '2026-07-09': { kind: 'standby_airport', report_time: '10:00', block_on: '20:30', signOff: '20:30', sectors: 0 } };
  eq('… e por cima de uma assistência no aeroporto (pode ser o voo da chamada)', rd({ '2026-07-09': [U('XQT', '12:00', '14:00')] }, ap).map((e) => e[3]), [['office 09 12:00-14:00', 'flight 09 12:00-14:00']]);
  // Dois códigos só com o início, seguidos: o teto de cada um vem da escala CONHECIDA (um não encurta o outro).
  eq('o teto de um código não depende do outro', rd({ '2026-12-18': [U('QQ1', '20:00', null)], '2026-12-19': [U('QQ2', '06:00', null)] }, {}).map((e) => e[3][0]), ['office 18 20:00-19:59', 'office 19 06:00-05:59']);
  // Escrever uma leitura na escala (o que o oráculo faz, uma combinação de cada vez).
  const [ev] = unknownReadings({ '2026-07-07': [U('LATE', '20:00', '22:00')] }, duties, { postFlightMin: 30 });
  const w = fn(withReading)(duties, ev.variants[1].rows);
  eq('withReading: junta a linha ao dia, sem mexer na escala', [w['2026-07-07'].extra.length, w['2026-07-07'].extra[0].kind, w['2026-07-07'].extra[0].unknownCode, duties['2026-07-07'].extra === undefined, w['2026-07-01'] === duties['2026-07-01']], [1, 'flight', 'LATE', true, true]);
  eq('withReading: num dia livre, a linha é o serviço do dia', withReading(duties, unknownReadings({ '2026-07-03': [U('SBYX', '06:00', '14:00')] }, duties, {})[0].variants[0].rows)['2026-07-03'].kind, 'office');
});

// ── 3 · Dois códigos em dias diferentes: a leitura mista ──
const novDays = (free) => ({ '2026-10-30': S('08:00', '14:00'), '2026-10-31': S('08:00', '14:00'), ...days(2026, 11, range(1, 30, free), '08:00', '14:00'), '2026-12-01': S('08:00', '14:00'), '2026-12-02': S('08:00', '14:00') });
safe('leituras mistas', () => {
  // (a) 168 h, com história. Recuperações de 28/6 a 1/7, de 5 a 7/7, de 11 a 13/7 e de 16 a 20/7. Com o X a 6/7 e o Y a 12/7 como serviços, a de
  // 5–7/7 e a de 11–13/7 desaparecem: aviso a 8/7. Só o Y serviço: âncora a 7/7 08:00, limite a 14/7 08:00, e a seguinte só começa a 16/7: aviso a 14/7.
  const d1 = { '2026-06-28': S('08:00', '16:00'), ...days(2026, 7, [...range(1, 5), ...range(7, 11), ...range(13, 16), 20], '08:00', '16:00') };
  const u1 = { '2026-07-06': [U('X', '10:00', '14:00')], '2026-07-12': [U('Y', '10:00', '14:00')] };
  eq('168 h: sem códigos não há aviso', rec(d1), []);
  eq('168 h: o aviso que só a leitura mista dá (o X nada, o Y serviço) — a 14/7', brief(rec(d1, u1)),
    [['recovery168', '2026-07-08', true, 'unknown', ['X']], ['recovery168', '2026-07-14', true, 'unknown', ['X', 'Y']]]);
  eq('168 h: com um só código fica como estava', [brief(rec(d1, { '2026-07-06': u1['2026-07-06'] })), brief(rec(d1, { '2026-07-12': u1['2026-07-12'] }))],
    [[['recovery168', '2026-07-08', true, 'unknown', ['X']]], [['recovery168', '2026-07-14', true, 'unknown', ['Y']]]]);
  const st = recoveryStatus(d1, '2026-07-12', { ...C, unknown: u1 });
  eq('168 h: o Início de 12/7 deixa de dizer "ok" (o aviso de 8/7 já saiu da janela; o de 14/7 não)', [st.status, st.issues.map((x) => x.date)], ['warn', ['2026-07-14']]);

  // (b) 60 h: o X a 7/7 é o 4.º matinal e o Y a 8/7 parte a recuperação. X serviço e Y nada: 4 matinais e 43 h (7/7 13:00 → 9/7 08:00).
  const d2 = { ...days(2026, 7, [1, 9, 10], '08:00', '14:00'), ...days(2026, 7, [4, 5, 6], '05:30', '13:00') };
  const u2 = { '2026-07-07': [U('X', '05:30', '13:00')], '2026-07-08': [U('Y', '10:00', '14:00')] };
  const r2 = rec(d2, u2);
  eq('60 h: o 4.º irregular é um código e o outro não pode partir a recuperação', [brief(r2), r2.map((x) => [x.hours, x.disruptive])], [[['recovery60', '2026-07-09', true, 'unknown', ['X', 'Y']]], [[43, 4]]]);

  // (c) A noite local antes do matinal (CS FTL.1.235(a)(1)): o X é o tardio (16:00–01:30) e o Y fica entre ele e o matinal de 7/11.
  const d3 = { '2026-11-03': S('08:00', '14:00'), '2026-11-07': S('05:30', '12:00') };
  eq('noite local: um código de dia não esconde a passagem do outro para o matinal', brief(rec(d3, { '2026-11-05': [U('X', '16:00', '01:30')], '2026-11-06': [U('Y', '10:00', '14:00')] })),
    [['transitionNight', '2026-11-07', true, 'unknown', ['X', 'Y']]]);
  eq('noite local: … nem quando o matinal é o próprio código', brief(rec({ '2026-11-01': S('16:00', '00:30') }, { '2026-11-02': [U('C0', '10:00', '12:00')], '2026-11-03': [U('C1', '05:30', '12:00')] })),
    [['transitionNight', '2026-11-03', true, 'unknown', ['C0', 'C1']]]);

  // (d) Os 2 dias locais 2 × por mês (ORO.FTL.235(d)). (2026-12-25, goldens mudados de propósito: as duas contas — ver a parte 12.)
  // Novembro com os livres 4, 10–15, 21 e 27: um só repouso com 2 dias locais, de 6 dias. Sem códigos já é INCERTO: 1 (um repouso) a 3
  // (três blocos de 2 dias), conforme se conte. O X a 12/11 e o Y a 14/11: o X serviço e o Y nada dá 10–11 e 13–15 (2, sem aviso); os dois
  // serviço dá 10–11, 13 e 15 (1, e nem a conta larga chega). O motivo continua a ser a conta, e juntam-se os códigos.
  const d5 = novDays([4, 10, 11, 12, 13, 14, 15, 21, 27]);
  const r5 = rec(d5, { '2026-11-12': [U('X', '10:00', '14:00')], '2026-11-14': [U('Y', '10:00', '14:00')] });
  eq('2 dias locais: um repouso de 6 dias, sem códigos — incerto pela conta (1 a 3)', rec(d5).map((x) => [x.type, x.month, x.uncertain, x.why, x.count, x.countLo, x.countHi]), [['recoveryDays', '2026-11', true, 'count', 1, 1, 3]]);
  eq('2 dias locais: com os dois códigos — a conta e os códigos', [brief(r5), r5.map((x) => [x.count, x.countLo, x.countHi])], [[['recoveryDays', '2026-11', true, 'count', ['X', 'Y']]], [[1, 1, 3]]]);
  // A falta CERTA fica certa com códigos em dias livres: mais um serviço só tira dias (livres 4, 10–12, 19 e 26: nem a conta larga chega a 2).
  const r5b = rec(novDays([4, 10, 11, 12, 19, 26]), { '2026-11-11': [U('X', '10:00', '14:00')] });
  eq('2 dias locais: a falta certa não deixa de o ser com um código num dia livre (0 a 1)', [brief(r5b), r5b.map((x) => [x.count, x.countLo, x.countHi])], [[['recoveryDays', '2026-11', false, null, null]], [[1, 0, 1]]]);
  // … e o contrário: livres 4–5, 11, 16–20 e 27. Todos nada: 2 (4–5 e 16–20). Todos serviço: 2 (16–17 e 19–20). O X (a 4/11) serviço e o Y nada: 1
  // pela conta estreita e 2 pela larga (o repouso de 16 a 20 vale por dois) — INCERTO PELA CONTA, não uma falta certa.
  // (Golden mudado de propósito, revisão independente, 2026-12-25: o motivo era "depende de um código"; nenhuma leitura dá a falta certa —
  // mesmo sabendo os códigos, o mês continuava incerto pela conta. O motivo é a conta, e os códigos juntam-se a ela.)
  const r6 = rec(novDays([4, 5, 11, 16, 17, 18, 19, 20, 27]), { '2026-11-04': [U('X', '10:00', '14:00')], '2026-11-18': [U('Y', '10:00', '14:00')] });
  eq('2 dias locais: o aviso que só a leitura mista dá (incerto pela conta, com os códigos)', [brief(r6), r6.map((x) => [x.count, x.countLo, x.countHi])], [[['recoveryDays', '2026-11', true, 'count', ['X', 'Y']]], [[1, 1, 3]]]);
  // O código que decide diz-se; um que não pode mudar a conta (num dia já com serviço, longe de uma recuperação de 2 dias) não.
  eq('2 dias locais: só se nomeia o código que pode mudar a conta', brief(rec(d5, { '2026-11-12': [U('X', '10:00', '14:00')], '2026-11-29': [U('W', '18:00', '20:00')] })), [['recoveryDays', '2026-11', true, 'count', ['X']]]);

  // (e) Os números de um aviso CERTO que dependem do código: dão-se as duas pontas (55 h se não for nada, 48 h se for um serviço).
  const r15 = rec({ '2026-07-01': S('08:00', '14:00'), ...days(2026, 7, [4, 5, 6, 7], '05:30', '13:00'), '2026-07-09': S('20:00', '23:00') }, { '2026-07-07': [U('X', '14:00', '20:00')] });
  eq('60 h certo, com as horas entre 48 e 55', r15.map((x) => [x.type, x.date, x.uncertain, x.hours, x.hoursLo, x.hoursHi]), [['recovery60', '2026-07-09', false, 55, 48, 55]]);
});

// ── 4 · Um código inteiro dentro de um serviço conhecido não muda nada ──
safe('código dentro de um serviço', () => {
  // 7/7: voo das 10:00 às 20:30. O MEAL (12:00–12:30) está lá dentro. Antes, lido como serviço, o repouso contava das 12:30: aparecia uma
  // "recuperação" de 42 h que não houve, e o aviso CERTO das 168 h a 9/7 passava a incerto.
  const d = { '2026-06-27': S('08:00', '12:00'), ...days(2026, 7, range(1, 6), '06:00', '14:00'), '2026-07-07': S('10:00', '20:30'), '2026-07-09': S('06:30', '12:00') };
  eq('sem o código: 168 h, certo', brief(rec(d)), [['recovery168', '2026-07-09', false, null, null]]);
  eq('com o código dentro do voo: igual (certo, e sem a recuperação inventada)', brief(rec(d, { '2026-07-07': [U('MEAL', '12:00', '12:30')] })), [['recovery168', '2026-07-09', false, null, null]]);
});

// ── 5 · Vários códigos, e um só com o início (o calendário de teste de dezembro) ──
safe('quatro códigos', () => {
  const d = { '2026-12-17': S('14:00', '17:20'), '2026-12-20': S('09:00', '12:20'), '2026-12-21': S('06:00', '14:30'), '2026-12-24': S('05:45', '15:10'), '2026-12-26': S('14:00', '18:30'), '2026-12-27': S('10:40', '15:30'), '2026-12-28': S('08:00', '12:30') };
  const u = { '2026-12-18': [U('XGND', '10:00', null)], '2026-12-19': [U('YGND', '00:30', '06:00')], '2026-12-22': [U('WGND', '18:00', '23:00')], '2026-12-25': [U('SBYX', '06:00', '14:00')] };
  // A leitura que falha: XGND e YGND nada, WGND e SBYX serviços — âncora a 20/12 09:00, limite a 27/12 09:00, e nem 21–24/12 nem 24–26/12 dão recuperação.
  const r = rec(d, u);
  eq('quatro códigos: as 168 h a 27/12 (só numa leitura mista)', brief(r.filter((x) => x.type === 'recovery168')), [['recovery168', '2026-12-27', true, 'unknown', ['XGND', 'YGND', 'WGND', 'SBYX']]]);
  // O XGND só tem a hora de início: o troço onde está (da 1.ª linha da escala até à recuperação seguinte que nenhum código toca) não se consegue conferir.
  eq('quatro códigos: … e o troço do código sem hora de fim leva o aviso próprio', r.filter((x) => x.type === 'recoveryUnread').map((x) => [x.date, x.from, x.to, x.uncertain, x.why, x.unkCodes]), [['2026-12-18', '2026-12-17', '2026-12-28', true, 'unknown', ['XGND']]]);
  eq('quatro códigos: nada é certo', r.filter((x) => !x.uncertain).length, 0);
  // Só com o SBYX (com as duas horas) fica como estava: sem avisos.
  eq('só o SBYX: sem avisos', rec(d, { '2026-12-25': u['2026-12-25'] }), []);
});

// ── 6 · Um código sem as duas horas ──
safe('códigos sem as duas horas', () => {
  // (a) Sem horas, a 9/7. Dia inteiro, cedo e tarde não dão aviso; um serviço das 10:00 às 14:00 dava (47 h com 2 noites depois de 4 matinais: as 60 h).
  // A app não lê todas as horas possíveis: diz que não consegue conferir, de 4/7 (o fim da última recuperação que o código não toca) a 13/7.
  const d9 = { '2026-07-01': S('08:00', '14:00'), ...days(2026, 7, [4, 5, 6], '05:30', '13:00'), '2026-07-07': S('05:30', '11:00'), '2026-07-13': S('08:00', '14:00') };
  eq('sem horas: nenhuma das leituras dá aviso, mas a recuperação não se dá por conferida', rec(d9, { '2026-07-09': [U('ZZ', null, null)] }).map((x) => [x.type, x.date, x.from, x.to, x.uncertain, x.why, x.unkCodes]),
    [['recoveryUnread', '2026-07-09', '2026-07-04', '2026-07-13', true, 'unknown', ['ZZ']]]);
  eq('… com as duas horas (10:00–14:00) é exato: as 60 h, incerto', brief(rec(d9, { '2026-07-09': [U('ZZ', '10:00', '14:00')] })), [['recovery60', '2026-07-09', true, 'unknown', ['ZZ']]]);
  // (b) Só com o início (20:00 de 3/7): o teto de 24 h apaga a recuperação; se acabou às 21:00 ficam 57 h depois de 4 matinais.
  const dq = { '2026-06-27': S('08:00', '12:30'), '2026-06-30': S('05:30', '13:30'), ...days(2026, 7, [1, 2, 3], '05:30', '13:30'), '2026-07-06': S('06:00', '12:30'), '2026-07-09': S('08:00', '12:30') };
  eq('só com o início: o mesmo aviso próprio', rec(dq, { '2026-07-03': [U('QQ', '20:00', null)] }).map((x) => [x.type, x.date, x.from, x.to, x.unkCodes]), [['recoveryUnread', '2026-07-03', '2026-06-30', '2026-07-06', ['QQ']]]);
  // (c) Um aviso que todas as leituras escritas dão não é certo se o código sem horas o pode mudar. (2026-12-25: com as duas contas, o
  // exemplo antigo — livres 4, 10–14, 21 e 27 — já é incerto sem código nenhum, pela conta; fica, e junta-se o código.)
  const r8 = rec(novDays([4, 10, 11, 12, 13, 14, 21, 27]), { '2026-11-12': [U('QQ', '10:00', null)] });
  eq('só com o início: o mês já incerto pela conta fica com o código', r8.filter((x) => x.type === 'recoveryDays').map((x) => [x.month, x.uncertain, x.why, x.unkCodes]), [['2026-11', true, 'count', ['QQ']]]);
  // … mas a falta CERTA (livres 4, 10–12, 19 e 26: nem a conta larga chega a 2) continua certa com um código sem a hora de fim num desses
  // dias: um código dentro de um repouso só o pode encurtar ou partir, e isso nunca sobe a conta larga. (Revisão independente, 2026-12-25:
  // dava-se por incerta — corridas todas as horas de fim, a falta é sempre certa.) Só um código que pode ser a chamada de uma assistência
  // dá dias livres (o repouso passa a contar do fim dele): esse ainda a põe em dúvida — o golden está na parte 12.
  const r8b = rec(novDays([4, 10, 11, 12, 19, 26]), { '2026-11-11': [U('QQ', '10:00', null)] });
  eq('só com o início: a falta certa dos "2 dias locais" continua certa (0 a 1)', r8b.filter((x) => x.type === 'recoveryDays').map((x) => [x.month, x.uncertain, x.why || null, x.unkCodes || null, x.countLo, x.countHi]), [['2026-11', false, null, null, 0, 1]]);
  // (d) … mas um código sem horas longe do aviso não lhe toca: a noite local de 3/7 continua certa com um código a 10/7.
  const dn = { '2026-07-01': S('08:00', '14:00'), '2026-07-02': S('16:00', '00:30'), '2026-07-03': S('05:30', '12:00'), '2026-07-06': S('08:00', '14:00'), '2026-07-14': S('08:00', '14:00') };
  eq('sem horas, longe: a noite local que falta a 3/7 continua certa', brief(rec(dn, { '2026-07-10': [U('ZZ', null, null)] }).filter((x) => x.type === 'transitionNight')), [['transitionNight', '2026-07-03', false, null, null]]);
});

// ── 7 · O que os ecrãs dizem ──
safe('textos', () => {
  const rOk = { status: 'ok', actualMin: 1510, requiredMin: 720 };
  const two = { type: 'recovery168', date: '2026-07-14', uncertain: true, why: 'unknown', unkCode: 'Y', unkCodes: ['X', 'Y'] };
  const it = restItem(rOk, { status: 'warn', issues: [two] }, 'pt');
  eq('Início: dois códigos — a resposta', it.answer, 'Incerto · sem recuperação de 36 h (com 2 noites) até 14/07');
  eq('Início: dois códigos — a dica diz os dois', it.suggestion.startsWith('Depende de códigos que a app não conhece (X, Y): se forem serviços, mudam os repousos de recuperação (ORO.FTL.235(d), CS FTL.1.235(a)). Quem acrescenta os códigos é a CrewPact: avisa na Escala.'), true);
  eq('Início: dois códigos (EN)', restItem(rOk, { status: 'warn', issues: [two] }, 'en').suggestion.startsWith('It depends on codes the app does not know (X, Y): if they are duties, the recovery rests change (ORO.FTL.235(d), CS FTL.1.235(a)). CrewPact adds the codes: report them in the Roster.'), true);
  eq('Início: um só código — a dica de sempre', restItem(rOk, { status: 'warn', issues: [{ ...two, unkCodes: ['Y'] }] }, 'pt').suggestion.startsWith('Depende de um código que a app não conhece (Y): se for um serviço, muda os repousos de recuperação'), true);
  // As duas pontas dos números.
  const r60 = { type: 'recovery60', date: '2026-07-09', uncertain: false, hours: 55, hoursLo: 48, hoursHi: 55, disruptive: 4 };
  const i60 = restItem(rOk, { status: 'bad', issues: [r60] }, 'pt');
  eq('Início: as 60 h com as duas pontas', [i60.answer, i60.rows[0].v], ['Não · a recuperação antes de 09/07 tem 48 a 55 h; depois de 4 serviços irregulares tinha de ter 60 h', '48 a 55 h de 60']);
  const rd = { type: 'recoveryDays', month: '2026-11', date: '2026-11-30', count: 1, countLo: 1, countHi: 3, uncertain: true, why: 'unknown', unkCode: 'X', unkCodes: ['X', 'Y'] };
  eq('Início: os 2 dias locais com as duas pontas', restItem(rOk, { status: 'warn', issues: [rd] }, 'pt').answer, 'Incerto · em 11/2026, 1 a 3 recuperações com 2 dias locais livres — a lei pede 2 por mês');
  // O aviso próprio: não se consegue conferir.
  const un = { type: 'recoveryUnread', date: '2026-07-09', from: '2026-07-04', to: '2026-07-13', uncertain: true, why: 'unknown', unkCode: 'ZZ', unkCodes: ['ZZ'] };
  const iu = restItem(rOk, { status: 'warn', issues: [un] }, 'pt');
  eq('Início: não se consegue conferir — a resposta', iu.answer, 'Incerto · entre 04/07 e 13/07 não se consegue conferir a recuperação: faltam horas ao código ZZ');
  eq('Início: não se consegue conferir — a dica', iu.suggestion.startsWith('A escala tem um código que a app não conhece e a que faltam horas (ZZ). Se for um serviço, a recuperação depende das horas a que começou e acabou, e a app não as sabe (ORO.FTL.235(d), CS FTL.1.235(a)). Quem acrescenta o código é a CrewPact: avisa na Escala.'), true);
  eq('Início: não se consegue conferir — a linha', iu.rows, [{ k: 'Recuperação entre 04/07 e 13/07', v: 'incerto', tone: 'warn' }]);
  eq('Início: não se consegue conferir (EN)', restItem(rOk, { status: 'warn', issues: [un] }, 'en').answer, 'Uncertain · between 04/07 and 13/07 the recovery rest cannot be checked: code ZZ is missing times');
  // Havendo outro aviso, é ele que se diz: o "não se consegue conferir" só fala quando está sozinho.
  eq('Início: com outro aviso na janela, diz-se o outro', restItem(rOk, { status: 'warn', issues: [un, two] }, 'pt').answer, 'Incerto · sem recuperação de 36 h (com 2 noites) até 14/07');
  // A janela do Início ([hoje − 1, hoje + 14]): o aviso próprio conta pelo troço, não só pelo dia do código.
  const d9 = { '2026-07-01': S('08:00', '14:00'), ...days(2026, 7, [4, 5, 6], '05:30', '13:00'), '2026-07-07': S('05:30', '11:00'), '2026-07-13': S('08:00', '14:00') };
  const win = (today) => { const s = recoveryStatus(d9, today, { ...C, unknown: { '2026-07-09': [U('ZZ', null, null)] } }); return [s.status, s.issues.map((x) => x.type)]; };
  eq('janela: o código foi há 3 dias e o troço ainda não acabou → incerto', win('2026-07-12'), ['warn', ['recoveryUnread']]);
  eq('janela: depois do troço → ok', win('2026-07-15'), ['ok', []]);
  // A Simulação.
  eq('Simulação: dois códigos', issueText({ type: 'recovery', kind: 'recovery168', uncertain: true, why: 'unknown', unkCode: 'Y', unkCodes: ['X', 'Y'] }, 'pt'), 'mais de 168 h sem repouso de recuperação (depende do que forem os códigos X e Y, que a app não conhece)');   // com dois códigos o aviso pode só existir quando UM é serviço e o outro não: não se diz "se forem serviços"
  eq('Simulação: dois códigos (EN)', issueText({ type: 'recovery', kind: 'recovery168', uncertain: true, why: 'unknown', unkCode: 'Y', unkCodes: ['X', 'Y'] }, 'en'), 'over 168 h without recovery rest (depends on what codes X and Y are; the app does not know them)');
  eq('Simulação: um só código — como estava', issueText({ type: 'recovery', kind: 'recovery168', uncertain: true, why: 'unknown', unkCode: 'Y', unkCodes: ['Y'] }, 'pt'), 'mais de 168 h sem repouso de recuperação (depende do código Y que a app não conhece: se for um serviço, conta)');
  eq('Simulação: não se consegue conferir', [issueText({ type: 'recovery', kind: 'recoveryUnread', uncertain: true, why: 'unknown', unkCode: 'ZZ', unkCodes: ['ZZ'], from: '2026-07-04', to: '2026-07-13' }, 'pt'), issueText({ type: 'recovery', kind: 'recoveryUnread', uncertain: true, why: 'unknown', unkCodes: ['ZZ', 'QQ'] }, 'en')],
    ['a recuperação não se consegue conferir: faltam horas ao código ZZ', 'the recovery cannot be checked: codes ZZ and QQ are missing times']);
});

// ── 8 · O ORÁCULO: escalas ao acaso, lidas de TODAS as maneiras, uma combinação de cada vez ──
let seed = 20261224;
const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const pick = (xs) => xs[Math.floor(rnd() * xs.length)];
const dayAt = (i) => { const d = new Date(2026, 4, 20 + i, 12); return iso(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
const SHAPES = [['05:30', '11:30'], ['09:00', '15:00'], ['15:00', '23:20'], ['21:00', '04:30'], ['06:40', '13:00'], ['12:00', '20:00'], ['18:00', '01:30']];
const EXACT = [['06:00', '14:00'], ['14:00', '22:00'], ['20:00', '02:00'], ['09:00', '12:00'], ['05:00', '09:00'], ['16:00', '23:40'], ['10:30', '11:30'], ['02:00', '04:00']];
// (O oráculo alargado, 2026-12-24.) Por opção (`o`) entram as ASSISTÊNCIAS em casa e no aeroporto (`pSb`; 1 em 5 com o voo da chamada lá
// dentro, e os códigos caem de preferência nesses dias), o LONGO CURSO (`pLong`: ida, dias fora, volta — fora da faixa da base), outro
// mês de início (`start`: março e outubro apanham a mudança da hora) e DOIS CÓDIGOS NO MESMO DIA (`twoPerDay`). Sem opções, o gerador dá
// as mesmas escalas de sempre.
const SBS = [['06:00', '22:00'], ['10:00', '22:00'], ['14:00', '22:00'], ['20:00', '04:00'], ['05:30', '13:30'], ['04:00', '12:00'], ['12:00', '23:30']];
const LONG = [
  { out: { report_time: '21:15', block_on: '05:30', legs: [{ dep: 'LIS', arr: 'GRU', off: '22:30', on: '05:30' }], fm: 600 }, back: { report_time: '19:00', block_on: '09:30', legs: [{ dep: 'GRU', arr: 'LIS', off: '20:30', on: '09:30' }], fm: 600 } },
  { out: { report_time: '10:00', block_on: '14:30', legs: [{ dep: 'LIS', arr: 'JFK', off: '11:15', on: '14:30' }], fm: 495 }, back: { report_time: '17:30', block_on: '06:30', legs: [{ dep: 'JFK', arr: 'LIS', off: '18:45', on: '06:30' }], fm: 405 } },
  { out: { report_time: '13:00', block_on: '00:30', legs: [{ dep: 'LIS', arr: 'DXB', off: '14:15', on: '00:30' }], fm: 435 }, back: { report_time: '01:30', block_on: '07:30', legs: [{ dep: 'DXB', arr: 'LIS', off: '02:45', on: '07:30' }], fm: 465 } },
  { out: { report_time: '05:30', block_on: '13:40', legs: [{ dep: 'LIS', arr: 'IST', off: '06:45', on: '13:40' }], fm: 295 }, back: { report_time: '04:40', block_on: '08:10', legs: [{ dep: 'IST', arr: 'LIS', off: '05:55', on: '08:10' }], fm: 315 } },
];
const fl = (x) => ({ kind: 'flight', report_time: x.report_time, block_off: x.legs[0].off, block_on: x.block_on, sectors: x.legs.length, flight_minutes: x.fm, route: x.legs.map((l) => l.dep).concat(x.legs[x.legs.length - 1].arr).join('-'), legs: x.legs.map((l) => ({ ...l })) });
const hh = (x) => String(x).padStart(2, '0');
const uniq = (xs) => [...new Set(xs)];
const gen = (nDays, maxCodes, pLoose, o = {}) => {
  const day = o.start ? (i) => { const dd = new Date(o.start[0], o.start[1] - 1, o.start[2] + i, 12); return iso(dd.getFullYear(), dd.getMonth() + 1, dd.getDate()); } : dayAt;
  const duties = {}, sbDays = []; let skip = 0, run = 0;
  const pOff = 0.18 + rnd() * 0.3;
  for (let i = 0; i < nDays; i++) {
    const d = day(i), r = rnd();
    if (skip > 0) { skip--; run = 0; continue; }
    if (o.pLong && rnd() < o.pLong && i + 6 < nDays) {
      const L = pick(LONG), away = 1 + Math.floor(rnd() * 3), over = L.out.block_on < L.out.report_time ? 1 : 0;
      duties[d] = fl(L.out);
      for (let a = 1; a < away; a++) if (rnd() < 0.25) { const x = { kind: pick(['office', 'training']), report_time: pick(['09:00', '06:00', '15:00']), block_on: pick(['17:00', '18:30', '23:30']), sectors: 0, flight_minutes: 0 }; x.signOff = x.block_on; duties[day(i + a)] = x; }
      duties[day(i + away + over)] = fl(L.back);
      i += away + 1 + over; skip = Math.floor(rnd() * 3); run = 0; continue;
    }
    if (run >= 3 + Math.floor(rnd() * 4)) { skip = Math.floor(rnd() * 3); run = 0; continue; }
    if (r < pOff) { run = 0; if (rnd() < 0.5) skip = 1; continue; }
    if (o.pSb && r >= pOff + 0.07 && r < pOff + 0.07 + o.pSb) {
      const [a, b] = pick(SBS);
      duties[d] = { kind: rnd() < 0.7 ? 'standby_home' : 'standby_airport', report_time: a, block_on: b, signOff: b, sectors: 0, flight_minutes: 0, route: '' };
      if (rnd() < 0.2 && b > a) { const h = Number(a.slice(0, 2)) + 1 + Math.floor(rnd() * 3); duties[d].extra = [{ kind: 'flight', route: 'LIS-FNC-LIS', report_time: `${hh(h)}:00`, block_off: `${hh(h)}:00`, block_on: `${hh(Math.min(23, h + 4))}:30`, sectors: 2, flight_minutes: 200 }]; }
      sbDays.push(i); if (b < a) skip = Math.max(skip, 1); run++; continue;
    }
    if (r < pOff + 0.07) { duties[d] = { kind: 'office', report_time: pick(['09:00', '06:00']), block_on: pick(['17:00', '13:00']), sectors: 0, flight_minutes: 0 }; duties[d].signOff = duties[d].block_on; run++; continue; }
    const [rep, on] = pick(SHAPES);
    duties[d] = { kind: 'flight', route: 'LIS-FNC-LIS', report_time: rep, block_off: rep, block_on: on, sectors: 2, flight_minutes: 200 };
    if (rnd() < 0.06 && on > rep && on < '18:00') duties[d].extra = [{ kind: 'office', report_time: '19:00', block_on: '21:00', signOff: '21:00', sectors: 0, flight_minutes: 0 }];
    if (on < rep) skip = Math.max(skip, 1);
    run++;
  }
  const unknown = {}, n = 1 + Math.floor(rnd() * maxCodes);
  for (let k = 0; k < n; k++) {
    const onSb = sbDays.length && rnd() < 0.6;
    const di = onSb ? pick(sbDays) : Math.floor(rnd() * (nDays + 6)) - 3, d = day(di); if (unknown[d]) continue;
    const f = rnd();
    const [s, e] = f < pLoose * 0.6 ? [null, null] : f < pLoose ? [pick(['10:00', '05:10', '16:00', '21:30']), null] : pick(onSb ? [...EXACT, ['07:00', '10:00'], ['11:00', '13:00'], ['20:30', '23:30']] : EXACT);
    const u = U('X' + k, s, e);
    if (s && e && rnd() < 0.08) u.endISO = day(di + 2);
    unknown[d] = [u];
    if (o.twoPerDay && rnd() < o.twoPerDay) unknown[d].push(rnd() < pLoose * 0.6 ? U('Z' + k, null, null) : U('Z' + k, pick(['01:00', '12:30', '22:15']), pick(['03:00', '13:45', '23:50'])));
  }
  return { duties, unknown };
};
// Uma combinação de cada vez: todas as leituras escritas de cada código (e "nada").
// Com `deep` guarda-se também o resultado de cada combinação (para saber de que códigos cada aviso depende) e, corrida a corrida
// (tipo de horário × aclimatação), as pontas dos serviços irregulares (para os números).
const exhaustive = (duties, events, ctx, deep = false) => {
  const opts = events.map((e) => [null, ...e.variants]), idx = opts.map(() => 0), all = new Map(), table = [], perRun = new Map(); let n = 0;
  for (;;) {
    let full = duties;
    idx.forEach((j, i) => { if (j > 0) full = UC.withReading(full, opts[i][j].rows); });
    n++;
    const res = new Map();
    for (const x of recoveryIssues(full, ctx)) {
      const k = keyOf(x), o = all.get(k) || { n: 0, sure: 0, hLo: Infinity, hHi: -Infinity };
      o.n++; if (!x.uncertain) o.sure++;
      if (x.hours != null) { o.hLo = Math.min(o.hLo, x.hours); o.hHi = Math.max(o.hHi, x.hours); }
      all.set(k, o); res.set(k, x.uncertain ? 'u' : 's');
    }
    if (deep) {
      table.push({ idx: idx.slice(), res });
      fn(RR.recoveryRuns)(full, ctx).forEach((r, ri) => { for (const x of r.issues) if (x.disruptive != null) { const k = `${ri}#${keyOf(x)}`, v = perRun.get(k) || [Infinity, -Infinity]; v[0] = Math.min(v[0], x.disruptive); v[1] = Math.max(v[1], x.disruptive); perRun.set(k, v); } });
    }
    let i = 0; while (i < idx.length && ++idx[i] >= opts[i].length) idx[i++] = 0;
    if (i >= idx.length) break;
  }
  return { all, n, table, perRun };
};
// AS AMOSTRAS APONTADAS: cada código sem as duas horas, um de cada vez, às horas que mais pesam — a madrugada, o início matinal, o fim
// tardio, e coladas ao princípio e ao fim de cada serviço conhecido. (Ao acaso, estas horas quase nunca saem: foi assim que escapou a
// noite local do código de madrugada.) Devolve [amostras, perdidos, certos a mais].
const mins = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const hm2 = (m) => { const x = ((m % 1440) + 1440) % 1440; return `${hh(Math.floor(x / 60))}:${hh(x % 60)}`; };
const edgesOf = (duties, isoDay, post) => {      // os minutos (desde as 00:00 do dia) em que começa ou acaba um serviço conhecido, da véspera ao dia seguinte
  const out = [], d0 = new Date(`${isoDay}T00:00:00`);
  for (const k of [-1, 0, 1]) {
    const dd = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + k), x = duties[iso(dd.getFullYear(), dd.getMonth() + 1, dd.getDate())];
    if (!x) continue;
    for (const q of [x, ...(x.extra || [])]) {
      if (!q.report_time || !(q.signOff || q.block_on)) continue;
      const a = mins(q.report_time) + k * 1440; let b = mins(q.signOff || q.block_on) + k * 1440 + ((q.kind || 'flight') === 'flight' && !q.signOff ? post : 0);
      if (b <= a) b += 1440;
      out.push(a, b);
    }
  }
  return out;
};
const pointed = (duties, unknown, events, ctx, A, marks, onLost, onSure) => {
  let n = 0;
  events.forEach((e, i) => {
    if (!e.loose) return;
    const u = unknown[e.iso].find((q) => q.code === e.code), ed = edgesOf(duties, e.iso, ctx.postFlightMin || 0), inDay = (m) => m >= 0 && m < 1440;
    const hiMin = Math.round((e.hi - +new Date(`${e.iso}T00:00:00`)) / 60000);
    const starts = e.loose === 'noEnd' ? [mins(u.start)] : uniq([0, 240, 299, 300, 359, 400, 1380, 1439, ...ed.filter(inDay), ...ed.map((m) => m + 1).filter(inDay)]);
    for (const S of starts) {
      const ends = uniq([S + 30, S + 240, 1439, 1440 + 119, 1440 + 299, hiMin, ...ed, ...ed.map((m) => m - 1)]).filter((E) => E > S && E <= Math.max(hiMin, S + 30) && E - S <= 1440);
      for (const E of ends) {
        const [asExact] = UC.unknownReadings({ [e.iso]: [U(e.code, hm2(S), hm2(E))] }, duties, ctx);
        const v = asExact && asExact.variants[rnd() < 0.25 ? 0 : 1];      // quase sempre como PSV (é o que a noite local pede), às vezes em terra
        if (!v) continue;
        let full = UC.withReading(duties, v.rows);
        // Os outros códigos: quase sempre fora; às vezes numa leitura escrita, ou (sem horas) também eles a uma hora apontada — dois
        // códigos sem horas no mesmo dia podem ser um o noturno da madrugada e o outro o matinal.
        if (rnd() < 0.3) events.forEach((x, j) => {
          if (j === i || rnd() < 0.4) return;
          if (x.loose !== 'noTimes' || rnd() < 0.5) { full = UC.withReading(full, pick(x.variants).rows); return; }
          const [a, b] = pick([[0, 270], [300, 540], [1320, 1410], [240, 300]]), [ex] = UC.unknownReadings({ [x.iso]: [U(x.code, hm2(a), hm2(b))] }, duties, ctx);
          if (ex && ex.variants[1]) full = UC.withReading(full, ex.variants[1].rows);
        });
        n++;
        const got = recoveryIssues(full, ctx), gk = new Map(got.map((y) => [keyOf(y), y]));
        for (const y of got) if (!A.has(keyOf(y)) && !covered(marks, y)) onLost(keyOf(y), `${e.code}@${e.iso} ${hm2(S)}-${hm2(E)} ${v.kind}`);
        for (const [k, x] of A) if (!x.uncertain) { const y = gk.get(k); if (!y || y.uncertain) onSure(k, `${e.code}@${e.iso} ${hm2(S)}-${hm2(E)} ${v.kind}`); }
      }
    }
  });
  return n;
};
const covered = (marks, y) => marks.some((m) => m.from <= y.date && y.date <= m.to);
safe('oráculo', () => {
  const tally = { exact: 0, loose: 0, reads: 0, lost: 0, extra: 0, falseSure: 0, falseUnc: 0, looseLost: 0, looseSure: 0, sampled: 0, withIssues: 0, skipped: 0, deep: 0, unnamed: 0, badNum: 0, pointed: 0, pLost: 0, pSure: 0, sb: 0, long: 0 };
  const shown = [], noted = new Set();
  const note = (what, t, k, more) => { const id = `${what}|${t}|${k}`; if (noted.has(id)) return; noted.add(id); if (shown.length < 6) shown.push(`${what} · escala ${t} · ${k}${more ? ' · ' + more : ''}`); };
  const round = (N, nDays, maxCodes, pLoose, ctx, tag, o = {}) => {
    for (let t = 0; t < N; t++) {
      const { duties, unknown } = gen(nDays, maxCodes, pLoose, o);
      const events = UC.unknownReadings(unknown, duties, ctx);
      // (Só nas rondas novas.) Combinações a mais para ler uma a uma: salta-se a escala — e conta-se.
      if (o.cap && events.reduce((a, e) => a * (e.variants.length + 1), 1) > o.cap) { tally.skipped++; continue; }
      const hasLoose = events.some((e) => e.loose);
      if (Object.values(duties).some((x) => /^standby_/.test(x.kind))) tally.sb++;
      if (Object.values(duties).some((x) => Array.isArray(x.legs))) tally.long++;
      const out = recoveryIssues(duties, { ...ctx, unknown });
      const marks = out.filter((x) => x.type === 'recoveryUnread'), A = new Map(out.filter((x) => x.type !== 'recoveryUnread').map((x) => [keyOf(x), x]));
      const { all, n, table, perRun } = exhaustive(duties, events, ctx, !!o.deep && !hasLoose);
      tally.reads += n; if (all.size) tally.withIssues++;
      if (hasLoose) tally.loose++; else tally.exact++;
      // Possível = alguma leitura o dá (nem mais, nem menos).
      for (const [k] of all) if (!A.has(k)) { tally.lost++; note('PERDIDO', `${tag}${t}`, k); }
      for (const [k, x] of A) {
        const o = all.get(k);
        if (!o) { tally.extra++; note('A MAIS', `${tag}${t}`, k); continue; }
        // Certo = todas o dão, certas. Com um código sem as duas horas pode ser MENOS certo do que as leituras escritas dizem, nunca mais.
        if (!x.uncertain && o.sure < n) { tally.falseSure++; note('CERTO A MAIS', `${tag}${t}`, k, `${o.sure}/${n}`); }
        if (x.uncertain && o.sure === n && !hasLoose) { tally.falseUnc++; note('INCERTO A MAIS', `${tag}${t}`, k); }
      }
      if (!hasLoose && marks.length) { tally.extra++; note('AVISO PRÓPRIO SEM CÓDIGO SEM HORAS', `${tag}${t}`, marks[0].date); }
      if (o.deep && !hasLoose) {
        tally.deep++;
        for (const [k, x] of A) {
          // OS NOMES: um código que, nalguma combinação dos outros, faz o aviso aparecer, desaparecer ou mudar de certeza tem de estar em
          // `unkCodes` (a mais pode estar: o nome diz de que códigos o aviso PODE depender).
          events.forEach((e, i) => {
            const groups = new Map();
            for (const row of table) { const g = row.idx.map((v, j) => (j === i ? '*' : v)).join(','); (groups.get(g) || groups.set(g, new Set()).get(g)).add(row.res.get(k) || '-'); }
            if ([...groups.values()].some((st) => st.size > 1) && !(Array.isArray(x.unkCodes) && x.unkCodes.includes(e.code))) { tally.unnamed++; note('CÓDIGO QUE DECIDE SEM NOME', `${tag}${t}`, k, `${e.code}@${e.iso}`); }
          });
          // OS NÚMEROS: as horas levam as duas pontas quando mudam com a leitura; os irregulares só quando, dentro de alguma corrida, mudam.
          const o2 = all.get(k);
          if (o2 && o2.hLo !== Infinity) {
            const want = o2.hLo < o2.hHi ? [o2.hLo, o2.hHi] : [null, null], got = [x.hoursLo == null ? null : x.hoursLo, x.hoursHi == null ? null : x.hoursHi];
            if (JSON.stringify(want) !== JSON.stringify(got)) { tally.badNum++; note('HORAS', `${tag}${t}`, k, `quer ${want} · tem ${got}`); }
          }
          let dVar = false, dLo = Infinity, dHi = -Infinity;
          for (const [rk, v] of perRun) if (rk.slice(rk.indexOf('#') + 1) === k) { if (v[0] < v[1]) dVar = true; dLo = Math.min(dLo, v[0]); dHi = Math.max(dHi, v[1]); }
          if (dLo !== Infinity) {
            const want = dVar ? [dLo, dHi] : [null, null], got = [x.disruptiveLo == null ? null : x.disruptiveLo, x.disruptiveHi == null ? null : x.disruptiveHi];
            if (JSON.stringify(want) !== JSON.stringify(got)) { tally.badNum++; note('IRREGULARES', `${tag}${t}`, k, `quer ${want} · tem ${got}`); }
          }
        }
      }
      if (!hasLoose) continue;
      if (o.pointed) tally.pointed += pointed(duties, unknown, events, ctx, A, marks, (k, more) => { tally.pLost++; note('APONTADA: PERDIDO', `${tag}${t}`, k, more); }, (k, more) => { tally.pSure++; note('APONTADA: CERTO A MAIS', `${tag}${t}`, k, more); });
      // Os códigos sem as duas horas, lidos a horas QUAISQUER dentro do teto: o que der tem de estar nos avisos ou no troço do aviso próprio,
      // e o que a app dá por certo tem de o ser também aí.
      for (let s = 0; s < 12; s++) {
        let full = duties;
        for (const e of events) {
          if (rnd() < 0.25) continue;
          if (!e.loose) { full = UC.withReading(full, pick(e.variants).rows); continue; }
          const u = unknown[e.iso].find((q) => q.code === e.code), startMin = e.loose === 'noEnd' ? Number(u.start.slice(0, 2)) * 60 + Number(u.start.slice(3)) : Math.floor(rnd() * 1440);
          const cap = e.loose === 'noEnd' ? Math.max(30, Math.round((e.hi - e.lo) / 60000)) : 16 * 60;
          const dur = 30 + Math.floor(rnd() * Math.max(1, Math.min(cap, 16 * 60) - 30)), endMin = (startMin + dur) % 1440;
          const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
          // "Se tivesse sido destas horas": lê-se como a app lê um código com as duas horas — o que fica inteiro dentro de um serviço conhecido
          // não muda nada (esse tempo já é serviço). Escrito à força, encurtava o serviço conhecido e inventava uma recuperação.
          const [asExact] = UC.unknownReadings({ [e.iso]: [U(e.code, hm(startMin), hm(endMin))] }, duties, ctx);
          if (asExact) full = UC.withReading(full, pick(asExact.variants).rows);
        }
        tally.sampled++;
        const got = recoveryIssues(full, ctx), gk = new Map(got.map((y) => [keyOf(y), y]));
        for (const y of got) if (!A.has(keyOf(y)) && !covered(marks, y)) { tally.looseLost++; note('SEM HORAS: PERDIDO', `${tag}${t}`, keyOf(y)); }
        for (const [k, x] of A) if (!x.uncertain) { const y = gk.get(k); if (!y || y.uncertain) { tally.looseSure++; note('SEM HORAS: CERTO A MAIS', `${tag}${t}`, k); } }
      }
    }
  };
  round(70, 45, 3, 0, C, 'a', { deep: true });                                                  // só códigos com as duas horas: tem de ser EXATO
  round(40, 40, 4, 0.4, C, 'b');                                                                // com códigos sem as duas horas
  const changeAt = dayAt(42);
  round(40, 50, 3, 0.25, { ...C, baseAt: (d) => (d >= changeAt ? 'OPO' : 'LIS') }, 'c');        // com uma mudança de base a meio
  round(25, 45, 3, 0.2, { ...C, disruptiveType: 'early' }, 'd');                                // com o tipo de horário conhecido
  // As rondas do oráculo alargado (2026-12-24).
  round(50, 45, 3, 0, C, 'e', { pSb: 0.18, twoPerDay: 0.15, deep: true, cap: 700 });                                   // com assistências (e o voo da chamada): exato, com os nomes e os números
  round(24, 45, 3, 0.6, C, 'f', { pSb: 0.25, twoPerDay: 0.15, pointed: true, cap: 700 });                              // assistências e códigos sem horas, com as amostras apontadas
  round(16, 45, 3, 0.3, C, 'g', { pSb: 0.1, pLong: 0.1, start: [2026, 3, 10], twoPerDay: 0.15, deep: true, cap: 700 });   // longo curso, com a mudança da hora de março
  round(16, 45, 3, 0.3, C, 'h', { pSb: 0.1, pLong: 0.1, start: [2026, 10, 5], twoPerDay: 0.15, pointed: true, cap: 700 }); // … e a de outubro
  round(12, 30, 2, 1, C, 'i', { pSb: 0.15, twoPerDay: 0.6, pointed: true, cap: 1500 });                                // dois códigos sem horas no mesmo dia
  for (const s of shown) console.log('  ' + s);
  console.log(`  oráculo: ${tally.exact + tally.loose} escalas (${tally.loose} com códigos sem horas · ${tally.sb} com assistências · ${tally.long} com longo curso · ${tally.skipped} saltadas) · ${tally.reads} leituras · ${tally.sampled} amostras ao acaso · ${tally.pointed} apontadas · ${tally.deep} a fundo`);
  eq('oráculo: nenhum aviso perdido, nenhum a mais, nenhum certo ou incerto a mais (com as duas horas é exato)', [tally.lost, tally.extra, tally.falseSure, tally.falseUnc], [0, 0, 0, 0]);
  eq('oráculo: códigos sem as duas horas, lidos a horas quaisquer — nada perdido fora do aviso próprio, nenhum certo a mais', [tally.looseLost, tally.looseSure], [0, 0]);
  eq('oráculo: correu (escalas com e sem códigos sem horas, leituras e amostras)', [tally.exact > 60, tally.loose > 30, tally.reads > 2500, tally.sampled > 300, tally.withIssues > 60], [true, true, true, true, true]);
  eq('oráculo: cada aviso nomeia os códigos de que depende, e os números batem certo corrida a corrida', [tally.unnamed, tally.badNum], [0, 0]);
  eq('oráculo: amostras apontadas (madrugada, matinal, tardio, coladas aos serviços) — nada perdido, nenhum certo a mais', [tally.pLost, tally.pSure], [0, 0]);
  eq('oráculo: as rondas novas correram (com assistências, com longo curso, a fundo, apontadas; poucas escalas saltadas)', [tally.sb > 60, tally.long > 10, tally.deep > 100, tally.pointed > 2000, tally.skipped < 12], [true, true, true, true, true]);
});

// ── 9 · Escala: um ano com um código em cada folga ──
safe('um ano de códigos', () => {
  // Serviços de 2.ª a 6.ª das 06:00 às 14:00 (+30 de pós-voo) e um código XGND em cada sábado, das 10:00 às 20:00. A única recuperação de cada
  // semana (6.ª 14:30 → 2.ª 06:00, 63 h 30) tem sempre um código dentro: se for um serviço, não houve recuperação nessa semana.
  const duties = {}, unknown = {};
  for (let i = 0; i < 364; i++) {
    const t = new Date(2026, 0, 5 + i, 12), d = iso(t.getFullYear(), t.getMonth() + 1, t.getDate()), wd = t.getDay();
    if (wd >= 1 && wd <= 5) duties[d] = { kind: 'flight', route: 'LIS-FNC-LIS', report_time: '06:00', block_off: '07:00', block_on: '14:00', sectors: 2, flight_minutes: 200 };
    if (wd === 6) unknown[d] = [U('XGND', '10:00', '20:00')];
  }
  const t0 = Date.now(), out = rec(duties, unknown), ms = Date.now() - t0;
  const r168 = out.filter((x) => x.type === 'recovery168');
  eq('um ano, 52 códigos: nada é certo, nada fica por ler', [out.filter((x) => !x.uncertain).length, out.filter((x) => x.type === 'recoveryUnread').length], [0, 0]);
  // Cada 2.ª feira depois de um sábado com código: se esse sábado foi um serviço, passaram 168 h desde a 2.ª feira anterior. As duas primeiras não
  // têm âncora (a 1.ª recuperação possível é a de 9–12/1), e a escala acaba no sábado 2/1/2027: de 19/1 a 28/12 são 50 segundas-feiras.
  eq('um ano, 52 códigos: as 168 h em cada 2.ª feira (50), cada uma com os códigos de que depende', [r168.length, r168[0].date, r168[0].unkCodes, r168[r168.length - 1].date], [50, '2026-01-19', ['XGND'], '2026-12-28']);
  eq('um ano, 52 códigos: em tempo de ecrã', ms < 4000, true);
  // Com o teto de estados forçado para baixo, a app não inventa: tudo incerto, e o aviso próprio no ano inteiro.
  const capped = recoveryIssues(duties, { ...C, unknown, maxStates: 1 });
  eq('teto de leituras: nada certo, e o aviso próprio diz que há códigos a mais', [capped.filter((x) => !x.uncertain).length, capped.filter((x) => x.type === 'recoveryUnread').map((x) => [x.many, x.from, x.to])], [0, [[true, '2026-01-05', '2027-01-02']]]);
});

// ── 10 · A revisão independente (2026-12-24): o que as leituras escritas não mostravam ──
const SB = (rep, end, kind = 'standby_home') => ({ kind, report_time: rep, block_on: end, signOff: end, sectors: 0, flight_minutes: 0, route: '' });
const unread = (xs) => xs.filter((x) => x.type === 'recoveryUnread').map((x) => [x.date, x.from, x.to, x.unkCodes]);
safe('a chamada corta a assistência', () => {
  // (A) Um código POR CIMA de uma assistência em casa pode ser a chamada: a assistência acaba aí (CS FTL.1.225(b)(5)) e o repouso conta do
  // fim do código — NASCE uma recuperação que a escala como está não tem. Sem as duas horas, as leituras escritas (até 24 h) não a mostram:
  // o aviso que todas dão não é certo.
  // M1: recuperações de 1 a 5/6 e de 13 a 20/6; da assistência de 8/6 (06:00–22:00) a 10/6 06:00 vão 32 h. O QQ começa às 07:00 de 8/6.
  const m1 = { '2026-06-01': S('08:00', '16:00'), ...days(2026, 6, [5, 6, 7], '09:00', '17:00'), '2026-06-08': SB('06:00', '22:00'), '2026-06-10': S('06:00', '14:00'), ...days(2026, 6, [11, 12, 13, 20], '09:00', '17:00') };
  eq('M1: sem o código, as 168 h a 12/6 são certas', brief(rec(m1)), [['recovery168', '2026-06-12', false, null, null]]);
  eq('M1: o código só com o início por cima da assistência — se acabou às 10:00 há recuperação: não é certo',
    brief(rec(m1, { '2026-06-08': [U('QQ', '07:00', null)] })), [['recovery168', '2026-06-12', true, 'unknown', ['QQ']], ['recoveryUnread', '2026-06-08', true, 'unknown', ['QQ']]]);
  eq('M1: … com as duas horas (07:00–10:00) é exato: incerto', brief(rec(m1, { '2026-06-08': [U('QQ', '07:00', '10:00')] })), [['recovery168', '2026-06-12', true, 'unknown', ['QQ']]]);
  // V1: a recuperação de 27/6 a 2/7; a assistência de 7/7 (14:00–22:00) e 35 h até 9/7 09:00. O QQ às 14:30, sem fim.
  const v1 = { '2026-06-27': S('08:00', '12:00'), ...days(2026, 7, range(2, 6), '08:00', '14:00'), '2026-07-07': SB('14:00', '22:00'), '2026-07-09': S('09:00', '15:00') };
  eq('V1: sem o código, certo', brief(rec(v1)), [['recovery168', '2026-07-09', false, null, null]]);
  eq('V1: o código sem fim por cima da assistência → incerto', brief(rec(v1, { '2026-07-07': [U('QQ', '14:30', null)] })), [['recovery168', '2026-07-09', true, 'unknown', ['QQ']], ['recoveryUnread', '2026-07-07', true, 'unknown', ['QQ']]]);
  // V2: com as duas horas a conta já era exata, mas o nome do código que decide (o C, a chamada) faltava: só se dizia o X.
  const v2 = rec(v1, { '2026-06-29': [U('X', '10:00', '14:00')], '2026-07-07': [U('C', '14:30', '15:30')] });
  eq('V2: diz-se o código que corta a assistência', [brief(v2), v2.map((x) => x.unkCode)], [[['recovery168', '2026-07-09', true, 'unknown', ['X', 'C']]], ['C']]);
  // L1: o código SEM HORAS no dia da assistência (4/7, 10:00–22:00): das 11:00 às 13:00 dava a recuperação de 4 a 6/7.
  const l1 = { '2026-06-28': S('08:00', '14:00'), ...days(2026, 7, [1, 2, 3, 6, 7, 8, 9], '08:00', '14:00'), '2026-07-04': SB('10:00', '22:00') };
  eq('L1: sem o código, as 168 h a 8/7 são certas', brief(rec(l1)), [['recovery168', '2026-07-08', false, null, null]]);
  eq('L1: o código sem horas no dia da assistência → incerto', brief(rec(l1, { '2026-07-04': [U('ZZ', null, null)] })), [['recovery168', '2026-07-08', true, 'unknown', ['ZZ']], ['recoveryUnread', '2026-07-04', true, 'unknown', ['ZZ']]]);
  eq('L3: dois códigos com horas — os dois avisos dizem os dois', brief(rec(l1, { '2026-06-30': [U('X', '10:00', '12:00')], '2026-07-04': [U('Y', '11:00', '13:00')] })),
    [['recovery168', '2026-07-08', true, 'unknown', ['X', 'Y']], ['recovery168', '2026-07-07', true, 'unknown', ['X', 'Y']]]);
  // L2: os "2 dias locais". A assistência de 20/11 (20:00–04:00) deixa 1 dia local inteiro até 23/11; cortada às 23:30 de 20/11 deixa 2.
  // (2026-12-25: o repouso comprido passou de 10–14 para 12–14 — com 5 dias a conta já era incerta sem código, parte 12.)
  const l2 = novDays([12, 13, 14, 20, 21, 22]); l2['2026-11-20'] = SB('20:00', '04:00');
  eq('L2: sem o código, novembro tem 1 de 2, certo', rec(l2).filter((x) => x.type === 'recoveryDays').map((x) => [x.month, x.uncertain, x.count]), [['2026-11', false, 1]]);
  eq('L2: o código sem fim por cima da assistência → os 2 dias locais deixam de ser certos', rec(l2, { '2026-11-20': [U('QQ', '20:30', null)] }).filter((x) => x.type === 'recoveryDays').map((x) => [x.month, x.uncertain, x.why, x.unkCodes]), [['2026-11', true, 'unknown', ['QQ']]]);

  // (T-1) … e por cima de uma assistência NO AEROPORTO também (o voo da chamada acaba-a): antes o código ficava de fora, como se já fosse serviço.
  const t1 = { '2026-06-27': S('08:00', '12:00'), ...days(2026, 7, range(1, 6), '06:00', '14:00'), '2026-07-07': SB('10:00', '20:30', 'standby_airport'), '2026-07-09': S('06:30', '12:00') };
  eq('T-1: sem o código, certo', brief(rec(t1)), [['recovery168', '2026-07-09', false, null, null]]);
  eq('T-1: o código dentro da assistência no aeroporto pode ser o voo da chamada → incerto (e as 60 h, se for)', brief(rec(t1, { '2026-07-07': [U('XQT', '12:00', '14:00')] })),
    [['recovery168', '2026-07-09', true, 'unknown', ['XQT']], ['recovery60', '2026-07-09', true, 'unknown', ['XQT']]]);

  // (T-2) O MOTOR: o repouso conta do fim MAIS TARDIO dos serviços que uma chamada não corta. Uma formação das 10:00 às 20:30 com uma parte
  // dela escrita à parte (12:00–12:30) não acaba às 12:30: antes nascia uma "recuperação" de 42 h, e o aviso das 168 h sumia-se.
  const tr = { kind: 'training', report_time: '10:00', block_on: '20:30', signOff: '20:30', sectors: 0, flight_minutes: 0, route: '' };
  const t2 = { ...t1, '2026-07-07': { ...tr, extra: [{ ...tr, report_time: '12:00', block_on: '12:30', signOff: '12:30' }] } };
  eq('T-2: a formação sozinha', brief(rec({ ...t1, '2026-07-07': tr })), [['recovery168', '2026-07-09', false, null, null]]);
  eq('T-2: … e com uma parte dela escrita à parte: igual', brief(rec(t2)), [['recovery168', '2026-07-09', false, null, null]]);
  // … mas a chamada continua a cortar a assistência (T-6, T-7): em casa, com o voo das 08:00 às 12:00, o repouso conta das 12:00.
  const t7 = (d7) => ({ '2026-07-01': S('08:00', '14:00'), ...days(2026, 7, [4, 5, 6], '05:30', '13:00'), '2026-07-07': d7, '2026-07-09': S('08:00', '14:00') });
  eq('T-7: o 4.º matinal é um voo: 44 h depois de 4 irregulares → as 60 h', brief(rec(t7(S('05:30', '12:00')))), [['recovery60', '2026-07-09', false, null, null]]);
  eq('T-7: a assistência em casa das 05:30 cortada pela chamada não conta como o 4.º irregular (acabava às 23:00, depois de a recuperação começar)', brief(rec(t7({ ...SB('05:30', '23:00'), extra: [S('08:00', '12:00')] }))), []);

  // (T-10) As fronteiras: 36 h, 60 h e 168 h exatas.
  const b36 = (rep) => ({ '2026-06-27': S('08:00', '12:00'), ...days(2026, 7, range(1, 6), '06:00', '14:00'), '2026-07-07': S('14:00', '22:00'), '2026-07-09': S(rep, '16:00') });
  eq('fronteira: 36 h 00 com 2 noites é uma recuperação; 35 h 59 não', [brief(rec(b36('10:00'))).filter((x) => x[0] === 'recovery168'), brief(rec(b36('09:59'))).filter((x) => x[0] === 'recovery168')], [[], [['recovery168', '2026-07-09', false, null, null]]]);
  const b60 = (end) => ({ '2026-07-01': S('08:00', '14:00'), ...days(2026, 7, [4, 5, 6], '05:30', '13:00'), '2026-07-07': S('05:30', end), '2026-07-10': S('08:00', '14:00') });
  eq('fronteira: 60 h 00 chegam; 59 h 59 não', [rec(b60('20:00')).map((x) => [x.type, x.hours]), rec(b60('20:01')).map((x) => [x.type, x.date, x.uncertain, x.hours])], [[], [['recovery60', '2026-07-10', false, 59]]]);
  const b168 = (end) => ({ '2026-06-30': S('08:00', '14:00'), '2026-07-04': S('06:00', '12:00'), ...days(2026, 7, range(5, 9), '08:00', '14:00'), '2026-07-10': S('21:00', end), '2026-07-14': S('08:00', '14:00') });
  eq('fronteira: 168 h 00 entre o fim de uma e o início da seguinte chegam; 168 h 01 não', [brief(rec(b168('06:00'))), brief(rec(b168('06:01')))], [[], [['recovery168', '2026-07-10', false, null, null]]]);
});

safe('os números e os troços', () => {
  // (V3) As pontas de um número só se dão quando ele MUDA com a leitura dos códigos. Aqui os irregulares são 4 num tipo de horário e 5 no
  // outro (as 06:30 de 8/7), com ou sem o código — que está depois de tudo e não mexe em nada.
  const v3 = { '2026-07-01': S('08:00', '14:00'), ...days(2026, 7, [4, 5, 6, 7], '05:30', '13:00'), '2026-07-08': S('06:30', '13:00'), '2026-07-10': S('08:00', '14:00'), '2026-07-13': S('08:00', '14:00') };
  const n3 = (xs) => xs.map((x) => [x.type, x.date, x.uncertain, x.disruptive, x.disruptiveLo == null ? null : x.disruptiveLo, x.disruptiveHi == null ? null : x.disruptiveHi]);
  eq('V3: sem código', n3(rec(v3)), [['recovery60', '2026-07-10', false, 4, null, null]]);
  eq('V3: com um código que não mexe em nada, o aviso diz o mesmo', n3(rec(v3, { '2026-07-13': [U('W', '18:00', '20:00')] })), [['recovery60', '2026-07-10', false, 4, null, null]]);

  // (L2) O TROÇO do "não se consegue conferir" acaba na recuperação que existe SEJA O QUE FOR cada código: a de fim de semana com um código
  // de 6.ª feira das 13:30 às 15:30 ainda fica com 64 h 30. Antes, um código a tocar-lhe chegava para o troço ir até ao fim da escala.
  const wk = {}, deb = {};
  for (let i = 0; i < 40; i++) { const t = new Date(2026, 5, 29 + i, 12), d = iso(t.getFullYear(), t.getMonth() + 1, t.getDate()), wd = t.getDay(); if (wd >= 1 && wd <= 5) wk[d] = S('08:00', '14:00'); if (wd === 5) deb[d] = [U('DEB', '13:30', '15:30')]; }
  eq('L2: o troço vai de 06/07 a 17/07 — não a escala inteira', unread(rec(wk, { ...deb, '2026-07-11': [U('QQ', '10:00', null)] })), [['2026-07-11', '2026-07-06', '2026-07-17', ['QQ']]]);

  // (L3) Os 2 dias locais: o troço só vai ao fim do mês se o mês puder ficar com menos de 2. Novembro tem 11–12 e 18–19 em que nenhum código toca.
  eq('L3: o troço acaba a 10/11 — não a 30/11', rec(novDays([3, 4, 5, 11, 12, 18, 19, 25]), { '2026-11-04': [U('ZZ', null, null)] }).map((x) => [x.type, x.date, x.from, x.to, x.unkCodes]), [['recoveryUnread', '2026-11-04', '2026-10-30', '2026-11-10', ['ZZ']]]);

  // (L4) O aviso próprio só existe se o código puder CRIAR um aviso. A meio da semana, entre dois fins de semana de 66 h, não pode:
  // não toca em nenhuma recuperação, e mais um irregular não chega (a recuperação seguinte tem 60 h ou mais).
  const w3 = {}; for (let i = 0; i < 19; i++) { const t = new Date(2026, 5, 29 + i, 12), d = iso(t.getFullYear(), t.getMonth() + 1, t.getDate()), wd = t.getDay(); if (wd >= 1 && wd <= 5) w3[d] = S('08:00', '14:00'); }
  eq('L4: um código sem fim que não pode criar aviso nenhum → nada', rec(w3, { '2026-07-08': [U('QQ', '15:00', null)] }), []);
  // … mas pode, se for o 4.º irregular antes de uma recuperação com menos de 60 h (38 h de 7 a 9/7):
  const c60 = (d6) => ({ '2026-07-01': S('08:00', '14:00'), ...days(2026, 7, [4, 5], '05:30', '13:00'), '2026-07-06': d6, '2026-07-07': S('12:00', '18:00'), '2026-07-09': S('08:00', '14:00') });
  eq('L4: o 4.º irregular possível antes de uma recuperação curta → o aviso próprio, de 04/07 a 09/07', unread(rec(c60(S('05:30', '13:00')), { '2026-07-07': [U('QQ', '04:00', null)] })), [['2026-07-07', '2026-07-04', '2026-07-09', ['QQ']]]);
  eq('L4: … com 2 irregulares antes, nem com o código chegam a 4 → nada', unread(rec(c60(S('08:00', '14:00')), { '2026-07-07': [U('QQ', '04:00', null)] })), []);

  // (L7) O aviso próprio diz o que falta: as horas todas, ou só a de fim.
  const d9 = { '2026-07-01': S('08:00', '14:00'), ...days(2026, 7, [4, 5, 6], '05:30', '13:00'), '2026-07-07': S('05:30', '11:00'), '2026-07-13': S('08:00', '14:00') };
  eq('L7: o que falta ao código', [rec(d9, { '2026-07-09': [U('ZZ', null, null)] }).map((x) => x.loose), rec(d9, { '2026-07-09': [U('QQ', '10:00', null)] }).filter((x) => x.type === 'recoveryUnread').map((x) => x.loose)], [['noTimes'], ['noEnd']]);

  // (L9) Um aviso que já era incerto pelo tipo de horário e que um código sem horas também pode mudar: o motivo fica, e diz-se o código.
  const l9 = rec({ '2026-07-02': S('16:00', '00:30'), '2026-07-03': S('06:30', '12:00') }, { '2026-07-02': [U('ZZ', null, null)] });
  eq('L9: a noite local incerta pelo tipo de horário, com o código sem horas ao lado', brief(l9.filter((x) => x.type === 'transitionNight')), [['transitionNight', '2026-07-03', true, 'type', ['ZZ']]]);
  // … e com as duas horas, o mesmo (as 60 h que só um tipo de horário dá e que o código pode desfazer).
  eq('L9: as 60 h incertas pelo tipo de horário, com um código que as pode desfazer', brief(rec({ '2026-07-01': S('08:00', '14:00'), ...days(2026, 7, [4, 5, 6, 7], '06:30', '13:00'), '2026-07-09': S('20:00', '23:00') }, { '2026-07-08': [U('X', '10:00', '14:00')] })),
    [['recovery60', '2026-07-09', true, 'type', ['X']]]);

  // (L10) Quando um código sem as duas horas conta para o aviso, os números não se dão por exatos (`open`).
  const r8 = rec(novDays([4, 10, 11, 12, 13, 14, 21, 27]), { '2026-11-12': [U('QQ', '10:00', null)] }).filter((x) => x.type === 'recoveryDays');
  eq('L10: os 2 dias locais com um código sem fim: o número fica em aberto', r8.map((x) => [x.month, x.uncertain, !!x.unkOpen]), [['2026-11', true, true]]);
  eq('L10: … e com as duas horas não', rec(novDays([4, 10, 11, 12, 13, 14, 15, 21, 27]), { '2026-11-12': [U('X', '10:00', '14:00')], '2026-11-14': [U('Y', '10:00', '14:00')] }).map((x) => !!x.unkOpen), [false]);

  // (L8) A mudança de base: LIS até 9/7 e OPO desde 10/7. As 90 h de 6 a 10/7 chegam; com um dos códigos como serviço, não.
  eq('L8: a mudança de base incerta pelos dois códigos', brief(rec({ '2026-07-06': S('08:00', '14:00'), '2026-07-10': S('08:00', '14:00') }, { '2026-07-08': [U('X', '10:00', '14:00')], '2026-07-09': [U('Y', '10:00', '14:00')] }, { ...C, baseAt: (d) => (d >= '2026-07-10' ? 'OPO' : 'LIS') }).filter((x) => x.type === 'baseChange')),
    [['baseChange', '2026-07-10', true, 'unknown', ['X', 'Y']]]);
});

safe('os textos da revisão', () => {
  const rOk = { status: 'ok', actualMin: 1510, requiredMin: 720 };
  const un = { type: 'recoveryUnread', date: '2026-07-09', from: '2026-07-04', to: '2026-07-13', uncertain: true, why: 'unknown', unkCode: 'ZZ', unkCodes: ['ZZ'], loose: 'noTimes' };
  const say = (issues, lang = 'pt', status = 'warn') => restItem(rOk, { status, issues }, lang);
  // (L5) É um TROÇO da escala, não "a recuperação de X a Y".
  eq('L5: o troço', [say([un]).answer, say([un]).rows, say([un], 'en').answer, say([un], 'en').rows[0].k],
    ['Incerto · entre 04/07 e 13/07 não se consegue conferir a recuperação: faltam horas ao código ZZ', [{ k: 'Recuperação entre 04/07 e 13/07', v: 'incerto', tone: 'warn' }], 'Uncertain · between 04/07 and 13/07 the recovery rest cannot be checked: code ZZ is missing times', 'Recovery rest between 04/07 and 13/07']);
  // (L6) Um só dia, e de um ano para o outro.
  eq('L6: um só dia', [say([{ ...un, from: '2026-07-06', to: '2026-07-06' }]).answer, say([{ ...un, from: '2026-07-06', to: '2026-07-06' }]).rows[0].k, say([{ ...un, from: '2026-07-06', to: '2026-07-06' }], 'en').answer],
    ['Incerto · a 06/07 não se consegue conferir a recuperação: faltam horas ao código ZZ', 'Recuperação a 06/07', 'Uncertain · on 06/07 the recovery rest cannot be checked: code ZZ is missing times']);
  eq('L6: de um ano para o outro, com o ano', [say([{ ...un, from: '2026-12-28', to: '2027-01-04' }]).answer, say([{ ...un, from: '2026-12-28', to: '2027-01-04' }]).rows[0].k],
    ['Incerto · entre 28/12/2026 e 04/01/2027 não se consegue conferir a recuperação: faltam horas ao código ZZ', 'Recuperação entre 28/12/2026 e 04/01/2027']);
  // (L7) Só falta a hora de fim.
  const ne = { ...un, unkCode: 'QQ', unkCodes: ['QQ'], loose: 'noEnd' };
  eq('L7: só falta a hora de fim', [say([ne]).answer, say([ne]).suggestion, say([ne], 'en').answer, say([{ ...ne, unkCodes: ['QQ', 'RR'] }]).answer],
    ['Incerto · entre 04/07 e 13/07 não se consegue conferir a recuperação: falta a hora de fim ao código QQ',
      'A escala tem um código que a app não conhece e a que falta a hora de fim (QQ). Se for um serviço, a recuperação depende da hora a que acabou, e a app não a sabe (ORO.FTL.235(d), CS FTL.1.235(a)). Quem acrescenta o código é a CrewPact: avisa na Escala.',
      'Uncertain · between 04/07 and 13/07 the recovery rest cannot be checked: code QQ is missing its end time',
      'Incerto · entre 04/07 e 13/07 não se consegue conferir a recuperação: falta a hora de fim aos códigos QQ e RR']);
  eq('L7: na Simulação', [issueText({ type: 'recovery', kind: 'recoveryUnread', uncertain: true, why: 'unknown', unkCodes: ['QQ'], loose: 'noEnd' }, 'pt'), issueText({ type: 'recovery', kind: 'recoveryUnread', uncertain: true, why: 'unknown', unkCodes: ['QQ'], loose: 'noEnd' }, 'en')],
    ['a recuperação não se consegue conferir: falta a hora de fim ao código QQ', 'the recovery cannot be checked: code QQ is missing its end time']);
  // (L8) Na mudança de base o artigo é o dela.
  const bc = { type: 'baseChange', date: '2026-07-10', from: 'LIS', to: 'OPO', uncertain: true, why: 'unknown', unkCode: 'Y', unkCodes: ['X', 'Y'] };
  eq('L8: a dica cita a CS FTL.1.200(b)', [say([bc]).suggestion, say([bc], 'en').suggestion],
    ['Depende de códigos que a app não conhece (X, Y): se forem serviços, mudam os repousos de recuperação (CS FTL.1.200(b)). Quem acrescenta os códigos é a CrewPact: avisa na Escala.',
      'It depends on codes the app does not know (X, Y): if they are duties, the recovery rests change (CS FTL.1.200(b)). CrewPact adds the codes: report them in the Roster.']);
  // (L9) O motivo que já lá estava e o código: dizem-se os dois.
  const ty = { type: 'recovery60', date: '2026-07-09', uncertain: true, why: 'type', hours: 55, disruptive: 4, unkCode: 'X', unkCodes: ['X'] };
  eq('L9: o tipo de horário e o código (Início)', say([ty]).suggestion, 'Depende do tipo de horário irregular (matinal ou tardio) que a autoridade deu à tua companhia (ORO.FTL.105(8)). Confirma com a companhia. Depende também de um código que a app não conhece (X): se for um serviço, muda os repousos de recuperação. Quem acrescenta o código é a CrewPact: avisa na Escala.');
  eq('L9: o tipo de horário e o código (Início, EN)', say([ty], 'en').suggestion, 'It depends on the disruptive-schedule type (early or late) your company was given by the authority (ORO.FTL.105(8)). Confirm with the company. It also depends on a code the app does not know (X): if it is a duty, the recovery rests change. CrewPact adds the code: report it in the Roster.');
  eq('L9: o tipo de horário e o código (Simulação)', [issueText({ ...ty, type: 'recovery', kind: 'recovery60' }, 'pt'), issueText({ ...ty, type: 'recovery', kind: 'recovery60' }, 'en'), issueText({ ...ty, type: 'recovery', kind: 'recovery60', unkCodes: null, unkCode: null }, 'pt')],
    ['a recuperação tem de ter 60 h (depende do tipo de horário e do código X que a app não conhece)', 'the recovery rest must be 60 h (depends on the schedule type and on code X, which the app does not know)', 'a recuperação tem de ter 60 h (depende do tipo de horário)']);
  // (L10) Com um código sem as duas horas a contar, os números não se dizem como exatos.
  const rdO = { type: 'recoveryDays', month: '2026-11', date: '2026-11-30', count: 1, uncertain: true, why: 'unknown', unkCode: 'QQ', unkCodes: ['QQ'], unkOpen: true };
  eq('L10: os 2 dias locais em aberto', [say([rdO]).answer, say([rdO], 'en').answer],
    ['Incerto · em 11/2026 pode haver menos de 2 recuperações com 2 dias locais livres — a lei pede 2 por mês', 'Uncertain · in 11/2026 there may be fewer than 2 recovery periods with 2 free local days — the law asks for 2 a month']);
  const r60o = { type: 'recovery60', date: '2026-07-09', uncertain: true, why: 'unknown', hours: 55, disruptive: 4, unkCode: 'QQ', unkCodes: ['QQ'], unkOpen: true };
  eq('L10: as 60 h em aberto', [say([r60o]).answer, say([r60o], 'en').answer],
    ['Incerto · a recuperação antes de 09/07 pode ter menos de 60 h depois de 4 ou mais serviços irregulares', 'Uncertain · the recovery before 09/07 may be under 60 h after 4 or more disruptive duties']);
  // (L11) Havendo outro aviso, é ele que se diz — mas o troço que não se consegue conferir não se cala: vai na dica e numa 2.ª linha.
  const tn = { type: 'transitionNight', date: '2026-07-21', uncertain: false };
  const both = say([un, tn], 'pt', 'bad');
  eq('L11: a resposta é a da regra certa', both.answer, 'Não · falta uma noite local antes do matinal de 21/07');
  eq('L11: … a dica acaba com o troço por conferir', both.suggestion.endsWith('Além disso, entre 04/07 e 13/07 não se consegue conferir a recuperação: faltam horas ao código ZZ.'), true);
  eq('L11: … e há uma 2.ª linha', both.rows, [{ k: 'Noite local antes do matinal', v: 'falta', tone: 'bad' }, { k: 'Recuperação entre 04/07 e 13/07', v: 'incerto', tone: 'warn' }]);
  eq('L11: (EN)', say([un, tn], 'en', 'bad').suggestion.endsWith('Also, between 04/07 and 13/07 the recovery rest cannot be checked: code ZZ is missing times.'), true);
});

safe('a Simulação e a importação', () => {
  const PIL = { postFlightMin: 30, isPilot: true, base: 'LIS', baseAt: () => 'LIS', disruptiveType: null };
  const kinds = (r) => [r.verdict, r.issues.map((i) => `${i.level}:${i.type}${i.kind ? ':' + i.kind : ''}${i.type === 'recovery' && i.date ? '@' + i.date.slice(5) : ''}${i.unkCodes ? '[' + i.unkCodes + ']' : ''}`)];
  const sim = (duties, unknown, date, rep, end) => simulateDuty({ duty_date: date, ...S(rep, end) }, { duties, dayLog: {}, ...PIL, unknown });
  // (C1) O dia simulado cai DENTRO de um troço que não se consegue conferir: diz-se, mesmo que o troço já lá estivesse sem ele.
  const c1 = { '2026-07-01': S('08:00', '14:00'), ...days(2026, 7, [4, 5, 6], '05:30', '13:00'), '2026-07-13': S('08:00', '14:00') };
  // (Com a leitura "de madrugada": o código de 8/7 pode ser o 4.º serviço irregular — um noturno das 00:30 às 04:30 — e o voo simulado de
  // 10/7 deixa a recuperação antes dele em 51 h, abaixo das 60 h. A Simulação diz esse aviso, incerto, e o troço por conferir.)
  eq('C1: simular um dia dentro do troço por conferir → incerto', kinds(sim(c1, { '2026-07-08': [U('ZZ', null, null)] }, '2026-07-10', '08:00', '14:00')), ['unc', ['unc:recovery:recovery60@07-10[ZZ]', 'unc:recovery:recoveryUnread@07-08[ZZ]']]);
  // (C2) … e diz-se o troço do DIA: com dois códigos sem horas, o de 3/7 (o troço dele vai de 1 a 5/7), não o de 10/7.
  const c2 = { '2026-07-01': S('08:00', '14:00'), '2026-07-08': S('08:00', '14:00'), '2026-07-12': S('08:00', '14:00') };
  eq('C2: o troço que cobre o dia simulado', kinds(sim(c2, { '2026-07-03': [U('L1', null, null)], '2026-07-10': [U('L2', null, null)] }, '2026-07-05', '08:00', '14:00')), ['unc', ['unc:recovery:recoveryUnread@07-03[L1]']]);
  // (SIM-1) Um aviso que o serviço simulado faz passar de INCERTO a CERTO também se diz: com o voo de 9/12 já não há recuperação de 7 a 10/12,
  // seja o código o que for.
  const s1 = days(2026, 12, [1, 5, 6, 7, 10, 11, 12, 13], '08:00', '16:00'), u1 = { '2026-12-08': [U('SBYX', '14:00', '22:00')] };
  eq('SIM-1: antes, as 168 h a 12/12 dependem do código', brief(rec(s1, u1)), [['recovery168', '2026-12-12', true, 'unknown', ['SBYX']]]);
  const r1 = sim(s1, u1, '2026-12-09', '04:00', '12:00');
  eq('SIM-1: com o voo simulado passam a certas — e a Simulação di-lo', [r1.verdict, r1.issues.filter((i) => i.type === 'recovery').map((i) => `${i.level}:${i.kind}@${i.date.slice(5)}`)], ['bad', ['bad:recovery168@12-12']]);

  // (C3) A importação: o troço por conferir vai num candidato (o mais perto do código, dentro do troço) — uma vez.
  const cand = (date, rep, on) => ({ duty: { duty_date: date, kind: 'flight', report_time: rep, block_off: rep, block_on: on, signOff: on, sectors: 2, flight_minutes: 200, route: 'LIS-FNC-LIS' }, kind: 'flight', status: 'new', exists: false, diff: [], prospect: null, selected: true, action: 'save' });
  const IMP = { postFlightMin: 30, isPilot: true, base: 'LIS' };
  const c3 = verifyCandidates([cand('2026-07-01', '08:00', '14:00'), cand('2026-07-04', '05:30', '13:00'), cand('2026-07-05', '05:30', '13:00'), cand('2026-07-06', '05:30', '13:00'), cand('2026-07-10', '08:00', '14:00'), cand('2026-07-13', '08:00', '14:00')],
    { duties: {}, dayLog: {}, ...IMP, unknown: { '2026-07-08': [U('ZZ', null, null)] } });
  eq('C3: importar uma escala com um código sem horas — o troço por conferir vai num candidato', c3.map((c) => [c.duty.duty_date.slice(5), c.prospect.verdict, c.prospect.issues.map((i) => `${i.level}:${i.type}${i.kind ? ':' + i.kind : ''}`)]),
    [['07-01', 'ok', []], ['07-04', 'ok', []], ['07-05', 'ok', []], ['07-06', 'unc', ['unc:recovery:recoveryUnread']], ['07-10', 'unc', ['unc:recovery:recovery60']], ['07-13', 'ok', []]]);
  // (IMP-1) … e o aviso que a leitura faz passar de incerto a certo, num dia que ela não traz, vai no serviço novo.
  const st = {}; for (const k of Object.keys(s1)) st[k] = { ...s1[k], source: 'calendar' };
  const i1 = verifyCandidates([cand('2026-12-09', '04:00', '12:00')], { duties: st, dayLog: {}, ...IMP, unknown: u1 });
  eq('IMP-1: de incerto a certo num dia guardado → no serviço novo', [i1[0].status, i1[0].prospect.verdict, i1[0].prospect.issues.filter((i) => i.type === 'recovery').map((i) => `${i.level}:${i.kind}@${i.date.slice(5)}`)], ['warn', 'bad', ['bad:recovery168@12-12']]);
});

// ── 11 · A NOITE LOCAL e os códigos sem horas (o oráculo com amostras apontadas, 2026-12-24) ──
// CS FTL.1.235(a)(1): depois de um serviço tardio ou noturno, o matinal seguinte na base pede uma noite local no repouso entre os dois.
// Um código sem horas pode ser o serviço noturno DA MADRUGADA do seu dia (antes do matinal conhecido desse dia) ou o matinal logo a
// seguir a um voo da noite que acaba de manhã. Nenhuma das leituras escritas dava estes dois casos, e o aviso próprio também não
// aparecia: o aviso perdia-se. Agora há a leitura "de madrugada" (00:00–05:00) e o "cedo" começa quando acaba o serviço que decorre.
safe('a noite local e os códigos sem horas', () => {
  const Z = { '2026-07-07': [U('ZZ', null, null)] };
  // (a) O matinal conhecido no dia do código: 06/07 12:00–20:00 · 07/07 05:30–12:00 · 08/07 09:00–15:00. Sem o código não há aviso.
  const a = { '2026-07-06': S('12:00', '20:00'), '2026-07-07': S('05:30', '12:00'), '2026-07-08': S('09:00', '15:00') };
  eq('madrugada: sem o código, nada', brief(rec(a)), []);
  eq('madrugada: o código pode ser o noturno antes do matinal do mesmo dia → a noite local, incerta', brief(rec(a, Z)), [['transitionNight', '2026-07-07', true, 'unknown', ['ZZ']]]);
  // (b) O mesmo antes de uma assistência no aeroporto às 05:30 (conta como matinal: é serviço de voo desde a apresentação).
  const b = { ...a, '2026-07-07': { kind: 'standby_airport', report_time: '05:30', block_on: '13:30', signOff: '13:30', sectors: 0, flight_minutes: 0, route: '' } };
  eq('madrugada: antes de uma assistência no aeroporto matinal', brief(rec(b, Z)), [['transitionNight', '2026-07-07', true, 'unknown', ['ZZ']]]);
  // (c) O matinal é o código: o voo da noite de 06/07 acaba às 05:10 de 07/07; o código pode começar logo a seguir, ainda de manhã cedo.
  const c = { '2026-07-05': S('09:00', '15:00'), '2026-07-06': S('21:30', '05:10'), '2026-07-08': S('09:00', '15:00') };
  eq('matinal a seguir ao voo da noite: sem o código, nada', brief(rec(c)), []);
  eq('matinal a seguir ao voo da noite: o código pode ser o matinal → a noite local, incerta', brief(rec(c, Z)), [['transitionNight', '2026-07-07', true, 'unknown', ['ZZ']]]);
  // (d) Dois códigos sem horas no mesmo dia: um pode ser o noturno da madrugada e o outro o matinal.
  const d = { '2026-07-06': S('14:00', '22:30'), '2026-07-08': S('08:00', '15:00') };
  eq('dois códigos no mesmo dia: um de madrugada, o outro matinal', brief(rec(d, { '2026-07-07': [U('AA', null, null), U('BB', null, null)] })), [['transitionNight', '2026-07-07', true, 'unknown', ['AA', 'BB']]]);
  // (e) Com as duas horas não muda nada: às 10:00–12:00 o código não é noturno nem matinal.
  eq('com as duas horas, a meio do dia: nada', brief(rec(a, { '2026-07-06': [U('MM', '09:00', '11:00')] })), []);
  // (f) O código por cima de uma assistência que tem lá dentro o voo matinal da chamada (04:00–12:00, voo às 06:00). Se o código for
  // um serviço noturno começado JÁ na assistência (04:00–04:30), é ele a chamada e o voo das 06:00 passa a ser outro período de
  // serviço, matinal, sem noite local; começado antes dela, não. Depende da hora a que começa, que não se leu: fica por conferir.
  const sbCall = { kind: 'standby_airport', report_time: '04:00', block_on: '12:00', signOff: '12:00', sectors: 0, flight_minutes: 0, route: '',
    extra: [{ kind: 'flight', route: 'LIS-FNC-LIS', report_time: '06:00', block_off: '06:00', block_on: '10:30', sectors: 2, flight_minutes: 200 }] };
  const f = { ...a, '2026-07-07': sbCall };
  const rf = rec(f, Z);
  eq('assistência com o voo matinal da chamada: o troço fica por conferir', brief(rf), [['recoveryUnread', '2026-07-07', true, 'unknown', ['ZZ']]]);
  eq('… e o troço cobre o dia', rf.map((x) => x.from <= '2026-07-07' && '2026-07-07' <= x.to), [true]);
  eq('… com o código lido às 04:00–04:30 como voo, a noite local falta mesmo (é isto que não se pode calar)', brief(rec(f, { '2026-07-07': [U('ZZ', '04:00', '04:30')] })).map((x) => [x[0], x[1], x[4]]), [['transitionNight', '2026-07-07', ['ZZ']]]);
  eq('… sem o voo da chamada lá dentro, nada', brief(rec({ ...a, '2026-07-07': { ...sbCall, extra: undefined } }, Z)), []);
});

// ── 12 · Os 2 dias locais 2 × por mês: as duas contas (2026-12-25) ──
// ORO.FTL.235(d): "The recurrent extended recovery rest period shall be increased to 2 local days twice every month." A lei não diz se um
// repouso comprido conta uma vez ou uma por cada 2 dias, nem a que mês pertence um que passa de um mês para o outro — e a EASA também
// não (fontes/easa/faq-235d.txt). A app conta das duas maneiras, por mês do calendário:
//   · a ESTREITA (`countLo`): os repousos de recuperação com 2 dias locais inteiros, TODOS dentro do mês, um por repouso (um repouso a
//     cavalo de dois meses pode ser do outro: não é certo de nenhum);
//   · a LARGA (`countHi`): um repouso de N dias inteiros vale N/2 (por defeito) no mês em que começa e no mês em que acaba (pode pertencer
//     por inteiro a qualquer um dos dois); num mês do meio contam os blocos de 2 dias que lá cabem.
// Nem a larga chega a 2 → a falta é CERTA. A estreita chega a 2 → nada. No meio → INCERTO (`why: 'count'`) — menos quando não há nenhuma
// recuperação curta (de 1 dia local) que se pudesse aumentar, no mês ou colada a ele, nem um troço acima das 168 h: um mês de férias ou
// parado não dá aviso.
// (Revisão independente, 2026-12-25: a estreita contava o mesmo repouso em dois meses; a larga não era a mais larga; as 168 h não se viam
// sem recuperação conhecida antes; uma recuperação curta no último dia de um mês não marcava o seguinte; e a noite da mudança da hora.)
const dz = (xs) => xs.filter((x) => x.type === 'recoveryDays').map((x) => [x.month, !!x.uncertain, x.why || null, x.count, x.countLo == null ? null : x.countLo, x.countHi == null ? null : x.countHi]);
const span = (a, b, free = []) => {
  const o = {};
  for (let t = new Date(a[0], a[1] - 1, a[2], 12); +t <= +new Date(b[0], b[1] - 1, b[2], 12); t = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1, 12)) {
    const k = iso(t.getFullYear(), t.getMonth() + 1, t.getDate());
    if (!free.includes(k)) o[k] = S('08:00', '14:00');
  }
  return o;
};
const jan27 = span([2027, 1, 2], [2027, 1, 28], ['2027-01-09', '2027-01-10', '2027-01-16', '2027-01-17', '2027-01-23', '2027-01-24']);
const mar27 = span([2027, 3, 3], [2027, 3, 30], ['2027-03-08', '2027-03-09', '2027-03-15', '2027-03-16', '2027-03-22', '2027-03-23']);
const apr27 = span([2027, 4, 3], [2027, 4, 30], ['2027-04-10', '2027-04-11', '2027-04-17', '2027-04-18', '2027-04-24', '2027-04-25']);
const leave24 = { ...apr27, ...span([2027, 5, 25], [2027, 6, 4], ['2027-06-01', '2027-06-02']) };      // férias de 1 a 24/5, uma semana de trabalho, folga a 1 e 2/6
safe('2 dias locais: as duas contas', () => {
  // (a) As duas contas de um mês.
  eq('só dias soltos: 0, certo', dz(rec(novDays([6, 13, 20, 27]))), [['2026-11', false, null, 0, null, null]]);
  eq('duas folgas de 2 dias: nada', dz(rec(novDays([6, 7, 20, 21]))), []);
  eq('uma folga de 2 dias e dias soltos: 1, certo', dz(rec(novDays([4, 11, 12, 21, 27]))), [['2026-11', false, null, 1, null, null]]);
  eq('um repouso de 3 dias e dias soltos: 1, certo (3 dias não dão dois blocos)', brief(rec(novDays([4, 10, 11, 12, 19, 26]))), [['recoveryDays', '2026-11', false, null, null]]);
  eq('um repouso de 4 dias e dias soltos: 1 a 2, incerto pela conta', dz(rec(novDays([4, 10, 11, 12, 13, 21, 27]))), [['2026-11', true, 'count', 1, 1, 2]]);
  eq('um repouso de 6 dias e dias soltos: 1 a 3, incerto pela conta', dz(rec(novDays([4, 10, 11, 12, 13, 14, 15, 21, 27]))), [['2026-11', true, 'count', 1, 1, 3]]);
  // (b) A mudança de mês. Uma folga de 2 dias a cavalo (31/10 e 1/11): pela conta estreita não é de nenhum dos meses; pela larga é dos dois.
  const oct = ['2026-10-06', '2026-10-13', '2026-10-14', '2026-10-20', '2026-10-27'], nov = ['2026-11-08', '2026-11-14', '2026-11-15', '2026-11-22', '2026-11-28'];
  eq('a folga de 2 dias a cavalo do mês, com mais uma em cada mês: os dois meses ficam incertos (1 a 2)',
    dz(rec(span([2026, 9, 29], [2026, 12, 2], [...oct, '2026-10-31', '2026-11-01', ...nov]))), [['2026-10', true, 'count', 1, 1, 2], ['2026-11', true, 'count', 1, 1, 2]]);
  eq('… sem mais nenhuma em novembro: aí nem a conta larga chega (0 a 1, certo)',
    dz(rec(span([2026, 9, 29], [2026, 12, 2], [...oct, '2026-10-31', '2026-11-01', '2026-11-08', '2026-11-15', '2026-11-22', '2026-11-28']))), [['2026-10', true, 'count', 1, 1, 2], ['2026-11', false, null, 0, 0, 1]]);
  // (Golden mudado de propósito, revisão independente, 2026-12-25.) Um repouso de 4 dias com 2 em cada mês (30/10 a 2/11) NÃO é certo de
  // nenhum dos dois: se cada repouso conta uma vez e pertence ao mês em que começa, falta a novembro; se pertence ao mês em que acaba,
  // falta a outubro. Dava "nada" nos dois (a conta estreita contava-o duas vezes); os mesmos 4 dias dentro de novembro já davam "incerto".
  eq('o repouso de 4 dias com 2 em cada mês não é certo de nenhum: os dois ficam incertos (1 a 3)',
    dz(rec(span([2026, 9, 29], [2026, 12, 2], [...oct, '2026-10-30', '2026-10-31', '2026-11-01', '2026-11-02', ...nov]))), [['2026-10', true, 'count', 1, 1, 3], ['2026-11', true, 'count', 1, 1, 3]]);
  // … e com 3 dias (31/10 a 2/11): novembro tinha "nada"; fica incerto também.
  eq('o repouso de 3 dias com 2 em novembro: novembro também fica incerto (1 a 2)',
    dz(rec(span([2026, 9, 29], [2026, 12, 2], [...oct, '2026-10-31', '2026-11-01', '2026-11-02', ...nov]))), [['2026-10', true, 'count', 1, 1, 2], ['2026-11', true, 'count', 1, 1, 2]]);
  // O repouso de 4 dias que começa no último dia do mês (31/10 a 3/11), outubro só com dias soltos: se o repouso pertence ao mês em que
  // começa e vale um por cada 2 dias, outubro tem 2 → a falta não é certa (dava "0 a 1", certo).
  const late4 = ['2026-10-05', '2026-10-12', '2026-10-18', '2026-10-24', '2026-10-31', '2026-11-01', '2026-11-02', '2026-11-03', '2026-11-10', '2026-11-16', '2026-11-17', '2026-11-23', '2026-11-29'];
  eq('o repouso de 4 dias que começa a 31/10, outubro só com dias soltos: incerto (0 a 2)',
    dz(rec(span([2026, 9, 29], [2026, 12, 2], late4))), [['2026-10', true, 'count', 0, 0, 2], ['2026-11', true, 'count', 1, 1, 3]]);
  // … e a folga de 2 dias a cavalo (31/10 e 1/11) continua a valer 1 no máximo: com outubro só com dias soltos, a falta é certa.
  eq('a folga de 2 dias a cavalo, outubro só com dias soltos: 0 a 1, certo',
    dz(rec(span([2026, 9, 29], [2026, 12, 2], ['2026-10-05', '2026-10-12', '2026-10-18', '2026-10-24', '2026-10-31', '2026-11-01', ...nov]))), [['2026-10', false, null, 0, 0, 1], ['2026-11', true, 'count', 1, 1, 2]]);
  // (c) O mês sem serviços. Janeiro até 28/1 e março desde 3/3: fevereiro fica inteiro dentro de um só repouso.
  eq('fevereiro sem serviços: nada (antes: "0 de 2", certo)', brief(rec({ ...jan27, ...mar27 })), []);
  eq('… e o Início não diz "Não" a meio de fevereiro nem a 1 de março', ['2027-02-10', '2027-02-20', '2027-03-01'].map((d) => recoveryStatus({ ...jan27, ...mar27 }, d, C).status), ['ok', 'ok', 'ok']);
  eq('fevereiro com um só serviço, no dia 1: nada', brief(rec({ ...jan27, '2027-02-01': S('08:00', '14:00'), ...mar27 })), []);
  eq('fevereiro com um só serviço, a meio: nada', brief(rec({ ...jan27, '2027-02-15': S('08:00', '14:00'), ...mar27 })), []);
  // (d) Férias de 1 a 24/5 e uma semana de trabalho seguida: nenhuma recuperação curta no mês, nenhum troço acima das 168 h → nada.
  eq('férias até 24/5 e uma semana de trabalho: nada', brief(rec(leave24)), []);
  // … mas férias até 20/5 e trabalho com um dia solto (26/5): essa recuperação curta podia ter sido aumentada → incerto (1 a 10).
  eq('férias até 20/5 e trabalho com um dia solto: incerto pela conta', dz(rec({ ...apr27, ...span([2027, 5, 21], [2027, 6, 2], ['2027-05-26']) })), [['2027-05', true, 'count', 1, 1, 10]]);
  // (e) O repouso de 4 dias sem nenhuma recuperação curta ao lado, mas com 19 dias seguidos de trabalho depois: as 168 h passam (aviso
  // próprio, certo) e os 2 dias locais ficam incertos — faltou ali uma recuperação, que podia ter sido de 2 dias.
  const e1 = rec(novDays([10, 11, 12, 13]));
  eq('um repouso de 4 dias e um troço acima das 168 h: as 168 h certas, os 2 dias locais incertos', [brief(e1.filter((x) => x.type === 'recovery168')), dz(e1)], [[['recovery168', '2026-11-21', false, null, null]], [['2026-11', true, 'count', 1, 1, 2]]]);
  // (e2) A escala começa com 16 dias seguidos de serviço (28/10 a 12/11). Sem recuperação conhecida antes não se avisa das 168 h (fora da
  // escala não se sabe quando acabou a última), mas a própria escala prova que passaram: faltou ali uma recuperação, que podia ter sido de
  // 2 dias → novembro fica incerto. (Revisão independente, 2026-12-25: dava "nada".)
  const nov13 = range(13, 23).map((d) => iso(2026, 11, d));
  eq('a escala começa com 16 dias seguidos: novembro fica incerto pela conta (1 a 5)',
    dz(rec(span([2026, 10, 28], [2026, 12, 5], [...nov13, '2026-12-01', '2026-12-02']))), [['2026-11', true, 'count', 1, 1, 5]]);
  eq('… com 7 dias seguidos no início (livre a 4/11 e 5/11): as 168 h não passam, nada',
    dz(rec(span([2026, 10, 28], [2026, 12, 5], ['2026-11-04', '2026-11-05', ...nov13, '2026-12-01', '2026-12-02']))), []);
  // (e3) Uma recuperação curta COLADA ao mês também o marca: a folga solta de 31/10 podia ter sido aumentada para 31/10–1/11, que pela
  // conta larga conta para novembro (dava "nada"; com a folga solta a 1/11 já dava "incerto").
  const nov8 = range(8, 23).map((d) => iso(2026, 11, d));
  eq('a folga solta a 31/10 marca novembro: incerto (1 a 8)',
    dz(rec(span([2026, 10, 20], [2026, 12, 5], ['2026-10-24', '2026-10-25', '2026-10-31', ...nov8, '2026-12-01', '2026-12-02']))), [['2026-11', true, 'count', 1, 1, 8]]);
  eq('a folga solta a 1/12 marca novembro: incerto (1 a 8)',
    dz(rec(span([2026, 10, 20], [2027, 1, 4], ['2026-10-24', '2026-10-25', '2026-10-30', '2026-10-31', ...nov8, '2026-12-01', '2026-12-07', '2026-12-08', '2026-12-14', '2026-12-15', '2026-12-21', '2026-12-22', '2026-12-28', '2026-12-29'])).filter((x) => x.month === '2026-11')), [['2026-11', true, 'count', 1, 1, 8]]);
  eq('a folga solta a 30/10 (não está colada a novembro): nada',
    dz(rec(span([2026, 10, 20], [2026, 12, 5], ['2026-10-24', '2026-10-25', '2026-10-30', '2026-11-07', ...nov8, '2026-12-01', '2026-12-02']))), []);
  // (e4) O troço acima das 168 h marca os meses dos seus SERVIÇOS: 10 dias seguidos de 22 a 31/10 e livre de 1 a 23/11. Se o serviço de
  // 31/10 acaba às 14:00, novembro não tem aviso; se acaba à 01:30 de 1/11, também não (dava "incerto, 1 a 11" por 1 h 30).
  const e4 = ['2026-10-01', '2026-10-07', '2026-10-08', '2026-10-14', '2026-10-15', '2026-10-21', ...range(1, 23).map((d) => iso(2026, 11, d)), '2026-12-01', '2026-12-02'];
  eq('10 dias seguidos até 31/10 às 14:00 e novembro livre até 23: nada em novembro', dz(rec(span([2026, 9, 25], [2026, 12, 5], e4))), []);
  eq('… o mesmo com o serviço de 31/10 a acabar à 01:30 de 1/11: nada em novembro', dz(rec({ ...span([2026, 9, 25], [2026, 12, 5], e4), '2026-10-31': S('17:00', '01:30') })), []);
  // (e5) A NOITE DA MUDANÇA DA HORA (erro antigo). O fim de um serviço que passa a meia-noite é a hora do relógio do dia seguinte, não
  // "24 h depois": a 25/10/2026 (dia de 25 h) um serviço das 17:00 às 00:30 lia-se acabado às 23:30, e a folga de 26 e 27 contava com 2
  // dias inteiros (só 27 o é) — outubro passava com 2 e tem 1. A 28/3/2027 (dia de 23 h) um serviço das 16:00 às 00:00 lia-se acabado à
  // 01:00, e a folga de 29 e 30 ficava com 1 dia — março dava "1 de 2", certo, e tem 2.
  const dst1 = { ...span([2026, 9, 28], [2026, 11, 5], ['2026-10-03', '2026-10-09', '2026-10-10', '2026-10-16', '2026-10-22', '2026-10-26', '2026-10-27']), '2026-10-25': S('17:00', '00:30') };
  eq('mudança da hora (outono): o fim às 00:30 de 26/10 — a folga de 26 e 27 só tem 1 dia inteiro: 1 de 2, certo', dz(rec(dst1)), [['2026-10', false, null, 1, null, null]]);
  eq('… o fim lido', fn(RC.recoveryRows)(dst1, { postFlightMin: 30, base: 'LIS' }).rows.filter((r) => r.date === '2026-10-25').map((r) => [r.end.getDate(), r.end.getHours(), r.end.getMinutes()]), [[26, 0, 30]]);
  const dst2 = { ...span([2027, 2, 22], [2027, 4, 5], ['2027-02-28', '2027-03-06', '2027-03-07', '2027-03-13', '2027-03-19', '2027-03-24', '2027-03-29', '2027-03-30']), '2027-03-28': S('16:00', '00:00') };
  eq('mudança da hora (primavera): o fim às 00:00 de 29/3 — a folga de 29 e 30 tem 2 dias inteiros: nada', dz(rec(dst2)), []);
  // (f) O motor linha a linha dá o mesmo, com a marca da conta em aberto (`byCount`) e as duas pontas.
  const { computeRecovery, recoveryRows, recoveryStart, recoveryStep, recoveryEnd } = RC;
  const opts = { postFlightMin: 30, base: 'LIS', type: 'early', acclim: 'lo' };
  for (const free of [[6, 13, 20, 27], [4, 10, 11, 12, 13, 21, 27], [10, 11, 12, 13]]) {
    const d = novDays(free), out = []; let st = recoveryStart();
    for (const b of recoveryRows(d, opts).rows) st = recoveryStep(st, b, (x) => out.push(x), {});
    recoveryEnd(st, (x) => out.push(x));
    eq(`linha a linha: os mesmos avisos (livres ${free.join(', ')})`, ['recovery168', 'recovery60', 'transitionNight', 'recoveryDays', 'baseChange'].flatMap((t) => out.filter((x) => x.type === t)), computeRecovery(d, opts).issues);
  }
  eq('o motor marca a conta em aberto e dá as duas pontas', computeRecovery(novDays([4, 10, 11, 12, 13, 21, 27]), opts).issues.filter((x) => x.type === 'recoveryDays').map((x) => [x.month, x.count, x.countLo, x.countHi, x.byCount, x.date]), [['2026-11', 1, 1, 2, true, '2026-11-30']]);
});

safe('2 dias locais: as duas contas com códigos', () => {
  // O mês parado com um código a meio: seja o que for, fevereiro continua sem aviso (se for um serviço, fica com dois repousos compridos).
  eq('o mês parado com um código a meio: nada', brief(rec({ ...jan27, ...mar27 }, { '2027-02-15': [U('X', '10:00', '14:00')] })), []);
  // Férias de 1 a 24/5 e uma semana de trabalho. Um código a 22/5: se for um serviço, as férias ficam em 1–21 e 23–24 (dois repousos com 2 dias) → nada.
  eq('férias com um código a 22/5: nada', brief(rec(leave24, { '2027-05-22': [U('X', '10:00', '14:00')] })), []);
  // Um código a 23/5: se for um serviço, sobra o dia 24 solto — uma recuperação curta, que podia ter sido aumentada → incerto.
  // (Golden mudado de propósito, revisão independente, 2026-12-25.) NENHUMA leitura dá a falta certa: com o código lido como serviço o mês
  // continua incerto, pela conta. O motivo é a conta, e o código junta-se a ela (dizia-se só "depende de um código": quem lesse pensava
  // que bastava saber o código).
  const r23 = rec(leave24, { '2027-05-23': [U('X', '10:00', '14:00')] });
  eq('férias com um código a 23/5: incerto pela conta, com o código', [brief(r23), dz(r23)], [[['recoveryDays', '2027-05', true, 'count', ['X']]], [['2027-05', true, 'count', 1, 1, 12]]]);
  // … e quando alguma leitura dá a falta CERTA, o motivo é o código: livres 4, 10–13, 19 e 26/11 (incerto pela conta, 1 a 2) com um código
  // de 11/11 20:00 a 12/11 02:00 — se for um serviço, parte o repouso em dois dias soltos e a falta é certa (0).
  const rCut = rec(novDays([4, 10, 11, 12, 13, 19, 26]), { '2026-11-11': [U('X', '20:00', '02:00')] });
  eq('o repouso de 4 dias com um código que o pode partir: a conta já lá estava (fica), com o código — 0 a 2', [brief(rCut), dz(rCut)], [[['recoveryDays', '2026-11', true, 'count', ['X']]], [['2026-11', true, 'count', 1, 0, 2]]]);
  // OS NOMES. (a) O código que decide pode estar longe do mês: X a 29/10 tira a recuperação desse dia, o troço de 23/10 a 5/11 passa as
  // 168 h e marca novembro; Y a 22/11 não decide nada. Com os dois, o aviso de novembro dizia só Y (X está fora dos dias à volta do mês).
  const farFree = ['2026-10-02', '2026-10-08', '2026-10-09', '2026-10-15', '2026-10-16', '2026-10-22', '2026-10-29', ...range(6, 22).map((d) => iso(2026, 11, d)), '2026-11-30', '2026-12-01', '2026-12-07', '2026-12-08', '2026-12-14', '2026-12-15', '2026-12-20', '2026-12-27'];
  const far = span([2026, 9, 25], [2027, 1, 3], farFree), fX = { '2026-10-29': [U('X', '10:00', '14:00')] }, fY = { '2026-11-22': [U('Y', '18:00', '20:00')] };
  const novOnly = (xs) => brief(xs.filter((x) => x.type === 'recoveryDays' && x.month === '2026-11'));
  eq('o código longe do mês: sem códigos e só com Y, novembro não tem aviso', [novOnly(rec(far)), novOnly(rec(far, fY))], [[], []]);
  eq('… só com X: incerto pela conta, com X', novOnly(rec(far, fX)), [['recoveryDays', '2026-11', true, 'count', ['X']]]);
  eq('… com X e Y: o X, que decide, está no aviso', novOnly(rec(far, { ...fX, ...fY })).map((x) => [x[2], x[3], (x[4] || []).includes('X')]), [[true, 'count', true]]);
  // (b) O código que faz o mês ficar COBERTO pela escala: a escala acaba a 30/11 (novembro não se avalia: não há serviços depois). B a 5/12,
  // se for um serviço, cobre novembro, que tem 1 de 2 — é B que decide, e o aviso dizia só A (um código a 17/11, que não muda nada).
  const cov = span([2026, 10, 20], [2026, 11, 30], ['2026-10-24', '2026-10-25', '2026-10-31', '2026-11-04', '2026-11-10', '2026-11-11', '2026-11-17', '2026-11-23', '2026-11-29']);
  const cA = { '2026-11-17': [U('A', '10:00', '14:00')] }, cB = { '2026-12-05': [U('B', '10:00', '14:00')] };
  eq('o código que cobre o mês: sem ele, nada; com ele, incerto por ele', [novOnly(rec(cov)), novOnly(rec(cov, cA)), novOnly(rec(cov, cB))], [[], [], [['recoveryDays', '2026-11', true, 'unknown', ['B']]]]);
  eq('… com A e B: o B, que decide, está no aviso', novOnly(rec(cov, { ...cA, ...cB })).map((x) => [x[2], x[3], (x[4] || []).includes('B')]), [[true, 'unknown', true]]);
  // (c) O código que pode ser a CHAMADA de uma assistência dá dias livres: a falta certa deixa de o ser. Assistência em casa de 13/11 20:00
  // a 14/11 04:00 e livre a 15/11: a folga só tem 1 dia inteiro (15) → novembro tem 1 de 2, certo. Um código a 13/11 das 21:00 às 23:00, se
  // for o serviço da chamada, acaba a assistência às 21:00: o repouso conta das 23:00 e passa a ter 2 dias inteiros (14 e 15) → 2.
  const sbHome = { kind: 'standby_home', report_time: '20:00', block_on: '04:00', signOff: '04:00', sectors: 0, flight_minutes: 0, route: '' };
  const call = { ...novDays([4, 10, 11, 14, 15, 21, 27]), '2026-11-13': sbHome };
  eq('a assistência que acaba às 04:00 de 14/11: a folga de 14 e 15 só tem 1 dia inteiro — 1 de 2, certo', dz(rec(call)), [['2026-11', false, null, 1, null, null]]);
  eq('… com um código que pode ser a chamada (13/11 21:00–23:00): deixa de ser certo, pelo código', brief(rec(call, { '2026-11-13': [U('K', '21:00', '23:00')] }).filter((x) => x.type === 'recoveryDays')), [['recoveryDays', '2026-11', true, 'unknown', ['K']]]);
  // O contrário: o mês incerto pela conta (um repouso de 6 dias) em que um código a meio o resolve — se for um serviço, são dois repousos de 2 dias.
  const r6d = rec(novDays([4, 10, 11, 12, 13, 14, 15, 21, 27]), { '2026-11-13': [U('X', '10:00', '14:00')] });
  eq('o repouso de 6 dias com um código a meio: continua incerto pela conta, e diz o código', [brief(r6d), dz(r6d)], [[['recoveryDays', '2026-11', true, 'count', ['X']]], [['2026-11', true, 'count', 1, 1, 3]]]);
  // Um código longe dos repousos do mês não entra no aviso.
  eq('o repouso de 6 dias com um código longe: a conta, sem código', brief(rec(novDays([4, 10, 11, 12, 13, 14, 15, 21, 27]), { '2026-11-29': [U('W', '18:00', '20:00')] })), [['recoveryDays', '2026-11', true, 'count', null]]);
});

// O ORÁCULO DOS MESES: escalas ao acaso de dois meses e meio, com repousos de 1 a 36 dias (a passar de um mês para o outro), troços de
// 8 a 10 dias seguidos (as 168 h) e 1 a 3 códigos com as duas horas — lidas de TODAS as maneiras, uma combinação de cada vez. Em cada
// mês: o aviso existe se alguma leitura o dá; é certo só se todas o dão, certas; fica pela conta se todas o deixam em aberto; senão
// depende dos códigos (e a conta que já lá estava não se apaga). As pontas dos números são as de todas as leituras que cobrem o mês, e
// o código que decide está no aviso.
safe('2 dias locais: o oráculo dos meses', () => {
  let sd = 20261225;
  const r = () => { sd = (sd * 1664525 + 1013904223) % 4294967296; return sd / 4294967296; };
  const one = (xs) => xs[Math.floor(r() * xs.length)];
  const SH = [['08:00', '14:00'], ['08:00', '14:00'], ['08:00', '14:00'], ['05:30', '11:30'], ['15:00', '23:20'], ['18:00', '01:30'], ['12:00', '20:00']];
  const EX = [['10:00', '14:00'], ['06:00', '14:00'], ['14:00', '22:00'], ['20:00', '02:00'], ['00:00', '06:00'], ['09:00', '12:00']];
  const opts0 = { postFlightMin: 30, base: 'LIS', type: 'early', acclim: 'lo' };
  const tally = { rosters: 0, reads: 0, months: 0, bad: 0, open: 0, mixed: 0, none: 0, wrong: 0 };
  const shown = [];
  const wrong = (t, ym, what, got, exp) => { tally.wrong++; if (shown.length < 6) shown.push(`${what} · escala ${t} · ${ym} · ${JSON.stringify(got)} ≠ ${JSON.stringify(exp)}`); };
  for (let t = 0; t < 160; t++) {
    const d0 = 22 + Math.floor(r() * 6), nDays = 70 + Math.floor(r() * 12);
    const day = (i) => { const d = new Date(2027, 0, d0 + i, 12); return iso(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
    const duties = {}, free = [];
    for (let i = 0; i < nDays;) {
      const w = r() < 0.12 ? 8 + Math.floor(r() * 3) : 2 + Math.floor(r() * 5);
      for (let k = 0; k < w && i < nDays; k++, i++) { const [a, b] = one(SH); duties[day(i)] = S(a, b); }
      const q = r(), f = q < 0.5 ? 1 : q < 0.68 ? 2 : q < 0.82 ? 3 + Math.floor(r() * 2) : q < 0.93 ? 5 + Math.floor(r() * 6) : 12 + Math.floor(r() * 25);
      for (let k = 0; k < f && i < nDays - 2; k++, i++) free.push(i);
    }
    const unknown = {}, nc = 1 + Math.floor(r() * 3);
    for (let k = 0; k < nc; k++) {
      const d = day(r() < 0.85 && free.length ? one(free) : Math.floor(r() * nDays));
      if (!unknown[d]) { const [a, b] = one(EX); unknown[d] = [U('X' + k, a, b)]; }
    }
    const events = UC.unknownReadings(unknown, duties, C);
    const A = new Map(recoveryIssues(duties, { ...C, unknown }).filter((x) => x.type === 'recoveryDays').map((x) => [x.month, x]));
    const choices = events.map((e) => [null, ...e.variants]), idx = choices.map(() => 0), per = new Map(), counts = new Map(), table = [];
    let n = 0, asIs = null;
    for (;;) {
      let full = duties;
      idx.forEach((j, i) => { if (j > 0) full = UC.withReading(full, choices[i][j].rows); });
      n++;
      const got = recoveryIssues(full, C).filter((x) => x.type === 'recoveryDays'), res = new Map();
      if (idx.every((j) => j === 0)) asIs = new Map(got.map((x) => [x.month, x]));
      for (const x of got) { const o = per.get(x.month) || { n: 0, sure: 0, cnt: 0 }; o.n++; if (!x.uncertain) o.sure++; else if (x.why === 'count') o.cnt++; per.set(x.month, o); res.set(x.month, x.uncertain ? 'c' : 's'); }
      table.push({ idx: idx.slice(), res });
      // As duas contas de cada mês nesta combinação (o motor linha a linha), só nos meses que ela cobre por inteiro.
      let st = RC.recoveryStart();
      for (const b of RC.recoveryRows(full, opts0).rows) st = RC.recoveryStep(st, b, () => {}, {});
      const [m0, m1] = RC.recoveryMonths(st);
      for (let m = m0; m <= m1; m++) { const ym = RC.recoveryMonthStr(m), e = st.months[ym] || [0, 0], c = counts.get(ym) || { lo: Infinity, hi: -Infinity }; c.lo = Math.min(c.lo, e[0]); c.hi = Math.max(c.hi, e[1]); counts.set(ym, c); }
      let i = 0; while (i < idx.length && ++idx[i] >= choices[i].length) idx[i++] = 0;
      if (i >= idx.length) break;
    }
    tally.rosters++; tally.reads += n;
    for (const ym of uniq([...per.keys(), ...A.keys(), ...counts.keys()])) {
      const o = per.get(ym), x = A.get(ym);
      tally.months++;
      if (!o) { if (x) wrong(t, ym, 'A MAIS', [x.uncertain, x.why], null); else tally.none++; continue; }
      if (!x) { wrong(t, ym, 'PERDIDO', null, o); continue; }
      const bad = o.sure > 0, open = o.cnt > 0, okSome = o.n < n, c = counts.get(ym), was = asIs.get(ym);
      if (o.sure + o.cnt !== o.n) wrong(t, ym, 'MOTIVO ESTRANHO NUMA LEITURA', o, null);
      const single = bad + open + okSome === 1;
      if (single && bad) tally.bad++; else if (single) tally.open++; else tally.mixed++;
      // O motivo: com um só veredicto, o dele; misturado SEM nenhuma leitura com a falta certa é a conta (o código junta-se); senão o código
      // (e a conta que já lá estava não se apaga).
      const exp = [!(single && bad), single ? (bad ? null : 'count') : (!bad || (was && was.uncertain) ? 'count' : 'unknown'), was ? was.count : c.lo, c.lo < c.hi ? c.lo : null, c.lo < c.hi ? c.hi : null];
      const got = [!!x.uncertain, x.why || null, x.count, x.countLo == null ? null : x.countLo, x.countHi == null ? null : x.countHi];
      if (JSON.stringify(got) !== JSON.stringify(exp)) wrong(t, ym, 'CERTEZA, MOTIVO OU NÚMEROS', got, exp);
      // O código que decide (muda o resultado do mês para alguma leitura dos outros) tem de estar no aviso; com um só veredicto, nenhum.
      if (single && x.unkCodes) wrong(t, ym, 'CÓDIGO A MAIS', x.unkCodes, null);
      events.forEach((e, i) => {
        const groups = new Map();
        for (const row of table) { const g = row.idx.map((v, j) => (j === i ? '*' : v)).join(','); (groups.get(g) || groups.set(g, new Set()).get(g)).add(row.res.get(ym) || '-'); }
        if ([...groups.values()].some((s) => s.size > 1) && !(Array.isArray(x.unkCodes) && x.unkCodes.includes(e.code))) wrong(t, ym, 'CÓDIGO QUE DECIDE SEM NOME', x.unkCodes || null, `${e.code}@${e.iso}`);
      });
    }
  }
  for (const s of shown) console.log(`  ${s}`);
  console.log(`  oráculo dos meses: ${tally.rosters} escalas · ${tally.reads} leituras · ${tally.months} meses (${tally.none} sem aviso · ${tally.bad} com a falta certa · ${tally.open} pela conta · ${tally.mixed} a depender dos códigos)`);
  eq('oráculo dos meses: nada perdido, nada a mais, a certeza, o motivo, os números e os códigos certos', tally.wrong, 0);
  eq('oráculo dos meses: há meses de todos os géneros', [tally.none > 20, tally.bad > 5, tally.open > 20, tally.mixed > 20], [true, true, true, true]);
});

safe('2 dias locais: os textos da conta', () => {
  const rOk = { status: 'ok', actualMin: 1510, requiredMin: 720 };
  const say = (issues, lang = 'pt', status = 'warn') => restItem(rOk, { status, issues }, lang);
  const c = { type: 'recoveryDays', month: '2026-11', date: '2026-11-30', count: 1, countLo: 1, countHi: 3, uncertain: true, why: 'count' };
  const PT = 'A recuperação aumenta para 2 dias locais (de 24 h, a partir das 00:00) duas vezes por mês (ORO.FTL.235(d)). A lei não diz se um repouso comprido conta uma vez ou mais, nem a que mês pertence um que passa de um mês para o outro: fica para as regras da companhia (o manual de operações). A app conta por mês do calendário. Confirma com a companhia.';
  const EN = 'The recovery rest is increased to 2 local days (24 h from 00:00) twice every month (ORO.FTL.235(d)). The law does not say whether one long rest counts once or more, nor which month a rest that crosses into another month belongs to: that is left to the company\'s rules (the operations manual). The app counts by calendar month. Confirm with the company.';
  eq('Início: a conta em aberto — a resposta', [say([c]).answer, say([c], 'en').answer],
    ['Incerto · em 11/2026, 1 a 3 recuperações com 2 dias locais livres, conforme se conte — a lei pede 2 por mês', 'Uncertain · in 11/2026, 1 to 3 recovery periods with 2 free local days, depending on how they are counted — the law asks for 2 a month']);
  eq('Início: a conta em aberto — a dica', [say([c]).suggestion, say([c], 'en').suggestion], [PT, EN]);
  eq('Início: a conta em aberto — a linha', say([c]).rows, [{ k: 'Recuperações com 2 dias locais · 11/2026', v: 'incerto', tone: 'warn' }]);
  eq('Início: a conta e um código — a dica junta o código', say([{ ...c, unkCode: 'X', unkCodes: ['X'] }]).suggestion, `${PT} Depende também de um código que a app não conhece (X): se for um serviço, muda os repousos de recuperação. Quem acrescenta o código é a CrewPact: avisa na Escala.`);
  const b = { type: 'recoveryDays', month: '2026-11', date: '2026-11-30', count: 0, countLo: 0, countHi: 1, uncertain: false };
  eq('Início: a falta certa com as duas pontas', [say([b], 'pt', 'bad').answer, say([b], 'pt', 'bad').rows[0].v], ['Não · em 11/2026, 0 a 1 recuperações com 2 dias locais livres — a lei pede 2 por mês', '0 a 1 de 2']);
  // (Revisão independente, 2026-12-25.) A falta certa diz que a app conta por mês do calendário (a lei diz só "month": é a leitura da app) e,
  // com as duas pontas, que nenhuma maneira de contar chega a 2.
  eq('Início: a falta certa com as duas pontas — a dica', [say([b], 'pt', 'bad').suggestion, say([b], 'en', 'bad').suggestion],
    ['A recuperação aumenta para 2 dias locais (de 24 h, a partir das 00:00) duas vezes por mês (ORO.FTL.235(d); dia local, ORO.FTL.105(15)). Há mais de uma maneira de contar um repouso comprido, ou um que passa de um mês para o outro: aqui nenhuma chega a 2. A app conta por mês do calendário; a lei diz só "mês". Confirma com a companhia.',
      'The recovery rest is increased to 2 local days (24 h from 00:00) twice every month (ORO.FTL.235(d); local day, ORO.FTL.105(15)). There is more than one way to count a long rest, or one that crosses into another month: here none reaches 2. The app counts by calendar month; the law only says "month". Confirm with the company.']);
  eq('Início: a falta certa com um só número — a dica', say([{ ...b, count: 1, countLo: undefined, countHi: undefined }], 'pt', 'bad').suggestion,
    'A recuperação aumenta para 2 dias locais (de 24 h, a partir das 00:00) duas vezes por mês (ORO.FTL.235(d); dia local, ORO.FTL.105(15)). A app conta por mês do calendário; a lei diz só "mês". Confirma com a companhia.');
  // A conta e um código: as duas pontas vêm das duas coisas, e a resposta di-lo.
  eq('Início: a conta e um código — a resposta diz as duas coisas', [say([{ ...c, countLo: 0, unkCode: 'X', unkCodes: ['X'] }]).answer, say([{ ...c, countLo: 0, unkCode: 'X', unkCodes: ['X', 'Y'] }], 'en').answer],
    ['Incerto · em 11/2026, 0 a 3 recuperações com 2 dias locais livres, conforme se conte e o que for o código — a lei pede 2 por mês', 'Uncertain · in 11/2026, 0 to 3 recovery periods with 2 free local days, depending on how they are counted and on what the codes are — the law asks for 2 a month']);
  const s = { type: 'recovery', kind: 'recoveryDays', month: '2026-11', uncertain: true, why: 'count' };
  eq('Simulação: a conta em aberto', [issueText(s, 'pt'), issueText(s, 'en'), issueText({ ...s, unkCode: 'X', unkCodes: ['X'] }, 'pt'), issueText({ ...s, unkCode: 'X', unkCodes: ['X', 'Y'] }, 'en')],
    ['menos de 2 folgas de 2 dias em novembro (depende de como se conta um repouso comprido, ou um que passa de um mês para o outro)',
      'fewer than 2 two-day recoveries in November (depends on how a long rest, or one that crosses into another month, is counted)',
      'menos de 2 folgas de 2 dias em novembro (depende de como se conta um repouso comprido, ou um que passa de um mês para o outro, e do código X que a app não conhece)',
      'fewer than 2 two-day recoveries in November (depends on how a long rest, or one that crosses into another month, is counted, and on codes X and Y, which the app does not know)']);
});

console.log(`\nrecuperação com as leituras de cada código — ${ok} passou, ${fail} falhou (${ok + fail} asserções)`);
if (fail) process.exit(1);
