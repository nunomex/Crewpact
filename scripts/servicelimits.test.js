/*
 * Golden do que A FOLHA DO SERVIÇO diz dos limites (data/serviceLimits.js, 2026-12-24). A folha e o Início têm de dizer o mesmo: um
 * código que a app não conhece nesse dia torna o limite incerto (nunca apaga um "acima do limite"), e o repouso a seguir é o do
 * restUntilAfter, com as duas pontas quando a lei não o fecha. Não há aqui contas novas: só se confere que a folha usa as que já há.
 * Executar:  node scripts/servicelimits.test.js   (ou: npm run test:unknown)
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

const { serviceLimits, servicePsv, serviceFatigue, limitLine } = require(path.resolve('data/serviceLimits.js'));
const { ftlForDuty, dayFtlFromDuties } = require(path.resolve('ftl/index.js'));
const { restUntilAfter } = require(path.resolve('data/today.js'));
const { unknownByDay } = require(path.resolve('ftl/unknownCodes.js'));

let ok = 0, fail = 0;
const nb = (x) => JSON.stringify(x === undefined ? null : x).replace(/\u00a0/g, ' ');
const eq = (label, got, exp) => { if (nb(got) === nb(exp)) ok++; else { fail++; console.log(`✗ ${label}: ${nb(got)} ≠ ${nb(exp)}`); } };

const F = (rep, on, route = 'LIS-FNC-LIS', x = {}) => ({ kind: 'flight', report_time: rep, block_off: rep, block_on: on, route, sectors: 2, flight_minutes: 240, ...x });
const U = (code, start, end) => ({ code, title: code, start, end });
const DAY = '2026-12-24';
const C = { baseAt: () => 'LIS', postFlightMin: 30, isPilot: false };
// ── O PSV É O DO PERÍODO INTEIRO (2026-12-24): a folha fazia a conta só do serviço aberto e dizia "Dentro do limite" com o dia acima. ──
{ const S = (kind, a, b, x = {}) => ({ kind, report_time: a, block_on: b, sectors: 0, flight_minutes: 0, ...x });
  const V = (duties, idx = 0, x = {}) => servicePsv({ duties, iso: DAY, idx, ctx: { ...C, cabinGapMin: 0, splitAdminMin: 0, ...x } });
  const p = (r) => (r ? [r.psv.result, r.psv.max, !!r.psv.over, r.why] : null);
  const ap = { [DAY]: { ...S('standby_airport', '05:00', '09:00'), extra: [F('09:00', '21:30')] } };
  eq('assistência no aeroporto e um voo: o PSV conta desde a assistência (ORO.FTL.225(d))', p(V(ap, 1)), ['16:30', '12:00', true, 'airport']);
  eq('… e a folha da assistência diz o mesmo', p(V(ap, 0)), ['16:30', '12:00', true, 'airport']);
  eq('… e diz a hora a que começou', V(ap, 1).psv.start, '05:00');
  const Fat = (duties, idx = 0, unknown = {}, iso = DAY) => { const svc = idx ? duties[iso].extra[idx - 1] : duties[iso], c = { ...C, cabinGapMin: 0, splitAdminMin: 0 };
    return serviceFatigue({ duties, iso, svc, ftl: ftlForDuty(svc, { postFlightMin: 30, isPilot: false, base: 'LIS', date: iso, cabinGapMin: 0, splitAdminMin: 0, duties }), joint: servicePsv({ duties, iso, idx, ctx: c }), unknown, ctx: c }); };
  const fat = (r) => r && [r.band, r.score], short = (r) => r && r.factors.shortRest;
  const ap9 = { [DAY]: { ...S('standby_airport', '05:00', '09:00'), extra: [F('09:00', '18:00')] } };
  eq('a fadiga é a do período inteiro, igual nas duas folhas (só com o voo dava "Baixo")', [fat(Fat(ap9, 0)), fat(Fat(ap9, 1))], [['moderate', 47], ['moderate', 47]]);
  // O repouso que entra na fadiga é o que houve antes do serviço, e só quando se sabe (2026-12-24; antes: o mínimo da lei a seguir, 10 pontos por noite fora).
  const eve = { '2026-12-23': F('14:00', '22:30', 'LIS-OPO', { sectors: 1, nightStop: true }) }, back = (a, b) => ({ ...eve, [DAY]: F(a, b, 'OPO-LIS', { sectors: 1 }) });
  eq('a fadiga · depois de 10 h de repouso, e depois de 20 h', [short(Fat(back('09:00', '14:00'))), short(Fat(back('19:00', '22:30')))], [10, 0]);
  eq('a fadiga · o serviço que acaba fora da base já não soma nada por isso', short(Fat(back('19:00', '22:30'), 0, {}, '2026-12-23')), 0);
  eq('a fadiga · com um código por conhecer pelo meio, o repouso não se sabe', short(Fat(back('09:00', '14:00'), 0, { [DAY]: [{ code: 'SBYX', title: 'SBYX', start: '01:00', end: '02:00' }] })), 0);
  eq('a fadiga · sem a viagem na escala, também não', short(Fat({ ...eve, [DAY]: F('09:00', '14:00') })), 0);
  const apEve = { '2026-12-23': F('08:00', '18:30'), [DAY]: { ...S('standby_airport', '05:00', '09:00'), extra: [F('13:00', '18:00')] } };
  eq('a fadiga · num período de dois serviços, o repouso é o de antes do primeiro, nas duas folhas', [short(Fat(apEve, 0)), short(Fat(apEve, 1))], [10, 10]);
  eq('a fadiga · um serviço sem PSV não tem estimativa', Fat({ [DAY]: S('standby_home', '08:00', '12:00') }), null);
  eq('um voo sozinho: o PSV é o dele', p(V({ [DAY]: F('06:00', '14:00') })), null);
  const split = { [DAY]: { ...F('06:00', '10:00'), extra: [F('14:00', '18:00')] } };
  eq('dois voos com 4 h em terra são um só PSV', p(V(split, 0)).slice(3), ['split']);
  eq('… visto do segundo, os números são os mesmos', V(split, 0).psv.result === V(split, 1).psv.result, true);
  const twoAp = { [DAY]: { ...S('standby_airport', '02:45', '09:55'), extra: [S('standby_airport', '09:55', '17:25')] } };   // o motor funde-as numa só
  eq('duas assistências seguidas no aeroporto: as duas folhas dizem o mesmo', [p(V(twoAp, 0)), p(V(twoAp, 1))].map((x) => x && [x[0], x[2], x[3]]), [['14:40', true, 'airport'], ['14:40', true, 'airport']]);
  eq('dois voos com um repouso no meio são dois PSV', p(V({ [DAY]: { ...F('00:30', '04:00'), extra: [F('18:00', '22:00')] } }, 1)), null);
  // UMA ASSISTÊNCIA NO INTERVALO DE UM VOO REPARTIDO não faz parte do PSV, mas esse tempo não é intervalo ("free of all tasks", ORO.FTL.105(6)): o
  // dia já o descontava, e a folha do voo, que o julgava sozinho, dizia "dentro" com o Início acima do limite (2026-12-27).
  const lg = (dep, arr, off, on) => ({ dep, arr, off, on });
  const meio = F('05:00', '18:15', 'LIS-OPO-LIS', { block_off: '06:00', legs: [lg('LIS', 'OPO', '06:00', '07:30'), lg('OPO', 'LIS', '14:00', '18:15')] });
  const dia = (...x) => ({ [DAY]: { ...meio, extra: x } });
  eq('um voo repartido sozinho: o PSV é o dele', p(V({ [DAY]: meio })), null);
  eq('… com uma assistência em casa no intervalo: o do dia, acima do limite, e porquê', p(V(dia(S('standby_home', '09:00', '13:00')))), ['13:15', '12:00', true, 'cut']);
  eq('… e com uma assistência no aeroporto com alojamento', p(V(dia(S('standby_airport', '09:00', '13:00', { accommodation: true })))), ['13:15', '12:00', true, 'cut']);
  eq('… com a assistência fora do intervalo nada muda', p(V(dia(S('standby_home', '20:00', '22:00')))), null);
  // UMA FORMAÇÃO DENTRO DA ASSISTÊNCIA no aeroporto não é a chamada dela: o dia já não a contava, e a folha do voo lia a assistência só até à formação
  // ("dentro, 10 h 30 de 12 h" com o dia acima do limite). São 7 h até ao voo, e as duas somadas têm de caber em 16 h (CS FTL.1.225(a)(2)(ii)).
  const comTreino = { ...S('standby_airport', '06:00', '14:00', { accommodation: true }), extra: [S('training', '10:00', '11:00'), F('13:00', '23:30', 'LIS-OPO-LIS')] };
  const X = { postFlightMin: 30, isPilot: false, base: 'LIS', date: DAY, cabinGapMin: 0, splitAdminMin: 0, duties: { [DAY]: comTreino } };
  const f13 = ftlForDuty(comTreino.extra[1], X).fdp, d13 = dayFtlFromDuties([{ ...comTreino, extra: null }, ...comTreino.extra], X).psv;
  eq('assistência 06:00–14:00 no aeroporto com uma formação lá dentro e voo às 13:00: a folha do voo diz o mesmo que o dia', [f13.actualFdpStr, f13.maxFdpStr, !!f13.over], [d13.result, d13.max, !!d13.over]);
  eq('… 10 h 30 de 9 h: excede', [d13.result, d13.max, !!d13.over], ['10:30', '09:00', true]);
  eq('um dia apagado, ou um serviço que não existe', [V({ [DAY]: { ...F('06:00', '14:00'), deleted: true } }), V({ [DAY]: F('06:00', '14:00') }, 3)], [null, null]);
}
// ── A FRASE DO LIMITE: diz o que se conferiu, e mais nada. ──
{ const L = (x, lang = 'pt') => { const r = limitLine({ hasEnd: true, isFdp: true, lang, ...x }); return r ? [r.tone, r.txt] : null; };
  eq('dentro: só o PSV se conferiu, e diz-se', [L({}), L({}, 'en')], [['ok', 'PSV dentro do limite'], ['ok', 'FDP within the limit']]);
  eq('sem PSV não há limite a dar por certo: a frase não aparece (a linha do PSV diz porquê)', L({ isFdp: false }), null);
  eq('acima', [L({ over: true }), L({ over: true, aeOver: true })], [['red', 'Excede o limite FTL'], ['red', 'Excede o limite do acordo']]);
  eq('assistência em casa acima de 16 h (CS FTL.1.225(b)(1)), com ou sem PSV', [L({ sbOver: true }), L({ sbOver: true, isFdp: false }, 'en')], [['red', 'Standby acima de 16 h'], ['red', 'Standby over 16 h']]);
  eq('o PSV acima vem antes da assistência; a assistência antes do incerto', [L({ over: true, sbOver: true })[1], L({ sbOver: true, doubt: { txt: 'Incerto · 1 código por conhecer' } })[1]], ['Excede o limite FTL', 'Standby acima de 16 h']);
  eq('incerto', [L({ doubt: { txt: 'Incerto · 1 código por conhecer' }, uncertain: true }), L({ uncertain: true, needs: 1 }), L({ uncertain: true, needs: 2 }), L({ uncertain: true })],
    [['unc', 'Incerto · 1 código por conhecer'], ['unc', 'Incerto · falta 1 dado'], ['unc', 'Incerto · faltam 2 dados'], ['unc', 'Incerto']]);
  eq('sem a hora de fim, nada se afirma', limitLine({ hasEnd: false, isFdp: true, over: true, lang: 'pt' }), { tone: 'neutral', txt: 'sem dados de fim' });
}
const at = (duties, unknown = {}, { iso = DAY, idx = 0, lang = 'pt' } = {}) => {
  const svc = idx ? duties[iso].extra[idx - 1] : duties[iso];
  const d = ftlForDuty(svc, { postFlightMin: 30, isPilot: false, base: 'LIS', date: iso, cabinGapMin: 0, splitAdminMin: 0, duties });
  return serviceLimits({ duties, iso, svc, ftl: d, codes: unknownByDay(unknown, duties, { postFlightMin: 30 })[iso] || [], unknown, over: !!(d && d.isFdp && d.fdp && d.fdp.over), ctx: C, lang });
};
const early = { [DAY]: F('05:45', '14:10') };
const sb = (a, b) => ({ [DAY]: [U('SBYX', a, b)] });

// ═══ 1 · O LIMITE ═══
eq('sem códigos não há dúvida', at(early).doubt, null);
eq('um código no mesmo dia: incerto, com o que falta', at(early, sb('18:00', '22:00')).doubt, { txt: 'Incerto · 1 código por conhecer', note: 'Falta saber o que é o código SBYX (a app não o conhece).', unless: 'O máximo e a hora dos calços só valem se o código não for serviço.' });
eq('um código sem horas também', at(early, { [DAY]: [U('QQ', null, null)] }).doubt.txt, 'Incerto · 1 código por conhecer');
eq('dois códigos', at(early, { [DAY]: [U('SBYX', '18:00', '19:00'), U('ADX', '20:00', '22:00')] }).doubt, { txt: 'Incerto · 2 códigos por conhecer', note: 'Falta saber o que são os códigos SBYX e ADX (a app não os conhece).', unless: 'O máximo e a hora dos calços só valem se os códigos não forem serviço.' });
eq('um código dentro do voo não conta (já está no serviço)', at(early, sb('08:00', '10:00')).doubt, null);
eq('um código noutro dia não mexe no limite deste', at(early, { '2026-12-27': [U('SBYX', '06:00', '14:00')] }).doubt, null);
eq('acima do limite continua acima: um código não o apaga', at({ [DAY]: F('05:00', '20:00') }, sb('21:00', '22:00')).doubt, null);
eq('um serviço em terra com um código ao lado também fica incerto', at({ [DAY]: { kind: 'office', report_time: '09:00', block_on: '17:00' } }, sb('18:00', '20:00')).doubt.txt, 'Incerto · 1 código por conhecer');
eq('em inglês', at(early, sb('18:00', '22:00'), { lang: 'en' }).doubt, { txt: 'Uncertain · 1 unknown code', note: 'Missing: what code SBYX is (the app doesn’t know it).', unless: 'The maximum and the on-blocks time only hold if the code is not a duty.' });

// ═══ 2 · O REPOUSO A SEGUIR ═══
eq('certo: o mínimo, sem nota', at(early).rest, { text: '12 h', note: null });
eq('um código a seguir, no mesmo dia: só a ponta de baixo; a nota do limite já o explica', at(early, sb('18:00', '22:00')).rest, { text: '12 h ou mais', note: null });
eq('um código colado antes: as duas pontas', at({ [DAY]: F('12:00', '20:00') }, sb('06:00', '11:30')).rest, { text: '12 h a 18 h 30', note: null });
eq('um código no dia seguinte: a folha diz qual', at({ [DAY]: F('14:00', '23:00') }, { '2026-12-25': [U('SBYX', '06:00', '14:00')] }).rest, { text: '12 h ou mais', note: 'A escala tem um código que a app não conhece (SBYX).' });
eq('… e o limite desse voo continua certo', at({ [DAY]: F('14:00', '23:00') }, { '2026-12-25': [U('SBYX', '06:00', '14:00')] }).doubt, null);
eq('um código três dias depois não mexe', at(early, { '2026-12-27': [U('SBYX', '06:00', '14:00')] }).rest, { text: '12 h', note: null });
const ns = { [DAY]: F('12:00', '20:00', 'LIS-LGW', { nightStop: true, sectors: 1 }) };
eq('fora da base: 10 h', at(ns).rest, { text: '10 h', note: null });
eq('fora da base com um código na manhã seguinte', at(ns, { '2026-12-25': [U('SBYX', '05:00', '09:00')] }).rest, { text: '10 h ou mais', note: 'A escala tem um código que a app não conhece (SBYX).' });
eq('um serviço a seguir sem hora de início', at({ ...early, '2026-12-25': { kind: 'flight', report_time: null, block_on: '15:00', route: 'LIS-OPO-LIS', sectors: 2 } }).rest, { text: '12 h ou mais', note: 'Há um serviço sem hora de início.' });
eq('a viagem que falta na escala', at({ ...early, '2026-12-25': F('12:00', '18:00', 'LGW-LIS') }).rest, { text: '10 h ou mais', note: 'Falta na escala a viagem de LIS para LGW.' });
eq('depois de um prolongamento leva as horas a mais, como no Início (golden "Repouso até": +4 h)', at({ [DAY]: F('07:00', '20:40') }).rest, { text: '18 h 10', note: null });
eq('em inglês, um intervalo', at({ [DAY]: F('12:00', '20:00') }, sb('06:00', '11:30'), { lang: 'en' }).rest, { text: '12 h to 18 h 30', note: null });
// Com dois serviços no dia, o repouso até ao dia seguinte é o do último; o do primeiro fica como o motor o dá.
const two = { [DAY]: { kind: 'standby_airport', report_time: '05:00', block_on: '09:00', extra: [F('10:00', '16:00')] } };
eq('o último serviço do dia', at(two, {}, { idx: 1 }).rest, { text: '12 h', note: null });
eq('um que não é o último: o do próprio serviço', at(two).rest, { text: '12 h', note: null });
eq('sem hora de fim não há repouso para dizer', at({ [DAY]: F('05:45', null) }).rest, null);

// ═══ 3 · A FOLHA E O INÍCIO NUNCA DISCORDAM ═══
{
  const hm = (n) => { const m = /^(\d+) h(?: (\d+))?/.exec(n.replace(/\u00a0/g, ' ')); return +m[1] * 60 + (+m[2] || 0); };
  const flights = [F('05:45', '14:10'), F('07:00', '20:40'), F('14:00', '23:00'), F('18:30', '02:10'), F('12:00', '20:00', 'LIS-LGW', { nightStop: true, sectors: 1 })];
  const codes = [{}, sb('18:00', '22:00'), sb('01:00', '05:00'), { '2026-12-25': [U('SBYX', '06:00', '14:00')] }, { '2026-12-23': [U('SBYX', '15:00', '23:30')] }];
  for (const [i, f] of flights.entries()) for (const [j, unknown] of codes.entries()) {
    const duties = { [DAY]: f }, ru = restUntilAfter(duties, DAY, { ...C, unknown }), r = at(duties, unknown).rest;
    eq(`voo ${i}, códigos ${j}: a ponta de baixo`, hm(r.text), ru.uncertain ? ru.requiredLoMin : ru.requiredMin);
    eq(`voo ${i}, códigos ${j}: "ou mais" ou as duas pontas só quando é incerto`, / ou mais| a /.test(r.text.replace(/\u00a0/g, ' ')), !!ru.uncertain);
  }
}

console.log(`\nA folha do serviço: ${ok} certos, ${fail} errados`);
if (fail) process.exit(1);
