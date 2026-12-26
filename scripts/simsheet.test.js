/*
 * Golden da FOLHA DA SIMULAÇÃO (data/simSheet.js) — S1 de design/simulacao-3.html, escolhida pelo Nuno a 2026-11-15:
 * "o cartão constrói-se enquanto escreves". O que se escreve (o formulário curto) vira o serviço que o motor simula
 * (simDutyOf); o resultado do motor (simulateDuty, golden test:simulation) vira os cartões do Início: em cima o veredicto e o
 * cartão do dia; em baixo, "O resultado" — os avisos (sem repetir o de cima), quanto recebes, o repouso, os limites à volta, as
 * validades e a fadiga. Sem um dado, o cartão diz qual falta (nunca um veredicto adivinhado).
 * Executar:  node scripts/simsheet.test.js   (ou: npm run test:simsheet)
 */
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

const { simDutyOf, simMissing, simCards, simFlightRange } = require(path.resolve('data/simSheet.js'));
const { simulateDuty, issueText } = require(path.resolve('data/simulation.js'));

let ok = 0, fail = 0;
const eq = (label, got, exp) => {
  const g = JSON.stringify(got), e = JSON.stringify(exp);
  if (g === e) ok++; else { fail++; console.log(`✗ ${label}\n    tem:    ${g}\n    devia:  ${e}`); }
};
const CTX = { postFlightMin: 30, isPilot: true, base: 'LIS', mode: 'replace' };
const run = (duties, duty) => simulateDuty(duty, { ...CTX, duties, dayLog: {} });

// ── 1 · o que se escreve → o serviço que o motor simula ──
const FORM = { date: '2026-11-19', kind: 'flight', report: '06:00', dep: '07:00', on: '11:20', end: '', sectors: 2, route: 'lis fnc lis' };
const D1 = simDutyOf(FORM, { base: 'LIS' });
eq('voo: o serviço do motor', D1, { duty_date: '2026-11-19', kind: 'flight', report_time: '06:00', block_off: '07:00', block_on: '11:20', sectors: 2,
  flight_minutes: 260, route: 'LIS-FNC-LIS', nightStop: false, signOff: null, legs: null, special: null, accommodation: false });
eq('a rota manda nos setores (3 aeroportos → 2 setores; 4 → 3)', [simDutyOf({ ...FORM, sectors: 1 }, { base: 'LIS' }).sectors, simDutyOf({ ...FORM, route: 'LIS OPO LIS FNC' }, { base: 'LIS' }).sectors], [2, 3]);
eq('acaba fora da base → pernoita', simDutyOf({ ...FORM, route: 'LIS-LGW' }, { base: 'LIS' }).nightStop, true);
// o tempo de voo deste serviço sem as horas das pernas é o MÁXIMO possível (da partida ao último calço — com o tempo no solo, que
// não é voo: ORO.FTL.105(13)); sem a partida, do report. A Simulação faz a conta com as duas pontas (simFlightRange, caso 10).
eq('sem a partida: o máximo vai do report ao último calço', simDutyOf({ ...FORM, dep: '' }, { base: 'LIS' }).flight_minutes, 320);
eq('a passar a meia-noite', simDutyOf({ ...FORM, report: '22:00', dep: '23:00', on: '01:30' }, { base: 'LIS' }).flight_minutes, 150);
eq('standby em casa: início e fim', simDutyOf({ date: '2026-11-19', kind: 'standby_home', report: '06:00', end: '14:00', dep: '', on: '', sectors: 0, route: '' }, { base: 'LIS' }),
  { duty_date: '2026-11-19', kind: 'standby_home', report_time: '06:00', block_off: null, block_on: '14:00', sectors: 0, flight_minutes: 0, route: null, nightStop: false, signOff: null, legs: null, special: null, accommodation: false });
// as pernas escritas uma a uma (a app já não as pergunta: servem aqui de prova da conta) mandam no que se tira das horas
eq('as pernas escritas mandam', simDutyOf({ ...FORM, extra: { legs: [{ off: '07:00', on: '08:40' }], flight_minutes: 100 } }, { base: 'LIS' }).flight_minutes, 100);

// ── 2 · o que falta (o cartão diz qual) ──
eq('voo sem o último calço', simMissing({ ...FORM, on: '' }), ['o último calço']);
eq('voo sem nada', simMissing({ ...FORM, report: '', on: '' }), ['a hora do report', 'o último calço']);
eq('em terra sem o fim', simMissing({ date: '2026-11-19', kind: 'office', report: '09:00', end: '' }), ['a hora do fim']);
eq('sem o dia', simMissing({ ...FORM, date: '' }), ['o dia']);
eq('em inglês', simMissing({ ...FORM, on: '' }, 'en'), ['the last on-block']);

// ── 3 · tudo dentro: o cartão do dia do Início, com a linha do limite ──
const PREV = { '2026-11-18': { report_time: '08:00', block_on: '16:30', sectors: 2, flight_minutes: 300, route: 'LIS-OPO-LIS', kind: 'flight' } };
const okSim = run(PREV, D1);
const okC = simCards(okSim, D1, { lang: 'pt', missing: [], postFlightMin: 30, money: { total: 154.51, label: 'Per diem da rota · piloto' }, validity: null, replacing: null });
eq('dentro: em cima só o cartão do dia', okC.lead.map((c) => [c.t, c.id]), [['card', 'day']]);
eq('dentro: a linha do limite (o PSV de 5 h 20 em 13 h — ORO.FTL.205(b), tabela 2)', [okC.lead[0].quiet.l, okC.lead[0].quiet.sub, okC.lead[0].quiet.r], ['Dentro do limite', 'PSV 5 h 20 de 13 h', { k: 'margem', v: '7 h 40', l: 'de margem' }]);
eq('dentro: sem partilhar nem abrir (é simulado); o dinheiro não se repete no cartão', [okC.lead[0].corner, okC.lead[0].open, okC.lead[0].gain], [null, null, null]);
eq('o resultado: o título e as peças, por esta ordem', okC.result.map((c) => c.id), ['resHdr', 'money', 'rest', 'lim', 'fatigue']);
eq('quanto recebes (com os cêntimos)', [okC.result[1].title, okC.result[1].value, okC.result[1].gain], ['Quanto recebes', '+154,51 €', true]);
eq('o repouso: antes (do fim de quarta, 17:00) e o mínimo a seguir com a hora', okC.result[2].rows,
  [{ k: 'Antes · acima do mínimo', v: '13 h' }, { k: 'Depois · até às 23:50', v: 'mín. 12 h' }]);
eq('a fadiga: estimativa, sem cor', [okC.result[4].color, okC.result[4].title], ['neutral', 'Fadiga estimada']);

// ── 4 · acima do limite: o "✕" em cima com o 1.º motivo; o resto dos avisos em baixo, sem repetir ──
const SHORT = { '2026-11-18': { report_time: '12:00', block_on: '21:30', sectors: 2, flight_minutes: 300, route: 'LIS-OPO-LIS', kind: 'flight' } };
const badSim = run(SHORT, D1);
const badC = simCards(badSim, D1, { lang: 'pt', missing: [], postFlightMin: 30, money: null, validity: null, replacing: null });
const firstBad = [...badSim.issues.filter((i) => i.level === 'bad'), ...badSim.issues.filter((i) => i.level !== 'bad')][0];
eq('acima: o veredicto do motor', badSim.verdict, 'bad');
eq('acima: em cima o aviso vermelho com o "✕" e o 1.º motivo, depois o cartão do dia', [badC.lead[0].t, badC.lead[0].color, badC.lead[0].mark, badC.lead[0].title, badC.lead[0].sub, badC.lead[1].id],
  ['slim', 'stop', '✕', 'Acima do limite', issueText(firstBad, 'pt', '2026-11-19'), 'day']);
eq('acima: o cartão do dia sem a linha do limite (não está dentro)', badC.lead[1].quiet, null);
eq('acima: os avisos em baixo não repetem o de cima', badC.result.filter((c) => /^is/.test(c.id)).length, Math.max(0, badSim.issues.length - 1));
eq('acima: o repouso antes diz o mínimo que falta', badC.result.find((c) => c.id === 'rest').rows[0].k.startsWith('Antes · abaixo do mínimo de'), true);

// ── 5 · falta um dado: o cartão diz qual, sem veredicto nem resultado ──
const missC = simCards(run(PREV, simDutyOf({ ...FORM, on: '' }, { base: 'LIS' })), simDutyOf({ ...FORM, on: '' }, { base: 'LIS' }), { lang: 'pt', missing: ['o último calço'], postFlightMin: 30 });
eq('falta: o cartão do veredicto diz o que falta', missC.lead, [{ t: 'text', id: 'need', color: 'neutral', kind: 'O veredicto', text: 'Falta o último calço — o veredicto aparece aqui.' }]);
eq('falta: sem resultado', missC.result, []);
eq('falta dois: "e"', simCards(okSim, D1, { lang: 'pt', missing: ['a hora do report', 'o último calço'] }).lead[0].text, 'Falta a hora do report e o último calço — o veredicto aparece aqui.');
eq('em inglês', simCards(okSim, D1, { lang: 'en', missing: ['the last on-block'] }).lead[0], { t: 'text', id: 'need', color: 'neutral', kind: 'The verdict', text: 'Missing the last on-block — the verdict shows up here.' });

// ── 6 · nesse dia já há um serviço (o simulado fica no lugar dele); as validades no dia ──
const repC = simCards(okSim, D1, { lang: 'pt', missing: [], postFlightMin: 30, replacing: 'LIS-OPO-LIS', validity: { band: 'expiring', text: 'Médico · 5 d' } });
eq('substitui: diz qual', repC.result.find((c) => c.id === 'replace'), { t: 'text', id: 'replace', color: 'neutral', kind: 'Nesse dia', text: 'O simulado fica no lugar do serviço que tens (LIS-OPO-LIS).' });
eq('validades a caducar: âmbar com "!"', (({ color, mark, title, sub }) => ({ color, mark, title, sub }))(repC.result.find((c) => c.id === 'valid')),
  { color: 'alert', mark: '!', title: 'Validades no dia', sub: 'Médico · 5 d' });
eq('validades caducadas: vermelho com "✕"', simCards(okSim, D1, { lang: 'pt', missing: [], validity: { band: 'expired', text: 'Médico expirado' } }).result.find((c) => c.id === 'valid').color, 'stop');

// ── 7 · em terra (standby em casa): o cartão de serviço em terra ──
const SB = simDutyOf({ date: '2026-11-19', kind: 'standby_home', report: '06:00', end: '14:00' }, { base: 'LIS' });
const sbC = simCards(run(PREV, SB), SB, { lang: 'pt', missing: [], postFlightMin: 30 });
eq('em terra: o cartão do dia é o de serviço em terra', [sbC.lead[sbC.lead.length - 1].id, sbC.lead[sbC.lead.length - 1].kind, sbC.lead[sbC.lead.length - 1].color], ['day', 'Serviço em terra', 'ground']);

// ── 8 · os títulos do cartão: o voo sem rota diz "Voo"; em terra, o nome do tipo; o posicionamento diz-se ──
const T = (form) => { const d = simDutyOf(form, { base: 'LIS' }); const c = simCards(run(PREV, d), d, { lang: 'pt', missing: [], postFlightMin: 30 }); return c.lead[c.lead.length - 1]; };
const B = { date: '2026-11-19', report: '06:00', dep: '', on: '11:20', end: '14:00', sectors: 2, route: '' };
eq('voo sem rota: "Voo"', T({ ...B, kind: 'flight' }).title, 'Voo');
eq('formação: o nome do tipo', T({ ...B, kind: 'training' }).title, 'Formação');
eq('standby no aeroporto: o nome do tipo', T({ ...B, kind: 'standby_airport' }).title, 'Standby Aeroporto');
eq('posicionamento: o tipo diz-se em cima, a rota no título', [T({ ...B, kind: 'positioning', route: 'LIS OPO' }).kind, T({ ...B, kind: 'positioning', route: 'LIS OPO' }).title], ['Posicionamento', 'LIS → OPO']);

// ── 9 · a reserva: o motor não tem limites a verificar — a folha diz porquê (CS FTL.1.230(a) e (b), conferido em fontes/ftl/) ──
const RS = simDutyOf({ ...B, kind: 'reserve' }, { base: 'LIS' });
const rsSim = run(PREV, RS);
const rsC = simCards(rsSim, RS, { lang: 'pt', missing: [], postFlightMin: 30 });
eq('reserva: o motor não dá veredicto', rsSim.verdict, 'none');
eq('reserva: o resultado diz o que a lei diz', rsC.result.find((c) => c.id === 'none'), { t: 'text', id: 'none', color: 'neutral', kind: 'O que a lei diz',
  text: 'As horas de reserva não contam como serviço para os limites nem para o repouso (CS FTL.1.230(b)). Se te atribuírem um voo, o PSV conta desde a apresentação (CS FTL.1.230(a)).' });

// ── 10 · o tempo de voo sem as horas das pernas: as DUAS PONTAS (ORO.FTL.105(13) — conta-se por setor, sem o tempo no solo;
// "o mais restritivo não é a lei": se a resposta muda entre as pontas, é incerto, com as duas e o motivo) ──
const isoD = (y, m, d) => { const t = new Date(y, m - 1, d, 12); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
const roster = (n, fm = 420) => { const R = {}; for (let k = 0; k < n; k++) R[isoD(2026, 10, 23 + 2 * k)] = { report_time: '06:00', block_on: '13:30', sectors: 4, flight_minutes: fm, route: 'LIS-OPO-LIS-OPO-LIS', kind: 'flight' }; return R; };
const range = (R) => simFlightRange(run(R, D1), run(R, { ...D1, flight_minutes: 0 }), { lang: 'pt' });
// 98 h de voo nos 27 dias antes (14 serviços de 7 h, dia sim, dia não): com o máximo (4 h 20) passa as 100 h; sem voo, não → incerto
const HV = range(roster(14));
eq('98 h antes: incerto (a resposta muda entre as pontas)', HV.verdict, 'unc');
const HVC = simCards(HV, D1, { lang: 'pt', missing: [], postFlightMin: 30 });
eq('98 h antes: em cima, neutro e tracejado, com as duas pontas e o motivo', (({ color, dashed, title, sub }) => ({ color, dashed, title, sub }))(HVC.lead[0]),
  { color: 'neutral', dashed: true, title: 'Incerto', sub: 'Voo em 28 dias: 98 h a 102 h 20 de 100 h — faltam as horas de voo' });
eq('98 h antes: a linha dos limites com as duas pontas', HVC.result.find((c) => c.id === 'lim').rows.find((r) => /^Voo/.test(r.k)), { k: 'Voo em 28 dias', v: '98 h a 102 h 20 de 100 h' });
eq('… e a nota diz porquê', HVC.result.find((c) => c.id === 'lim').note, 'O voo deste serviço vai até 4 h 20 (da partida ao último calço, com o tempo em terra). Escreve as horas de voo na folha do dia para a conta certa.');
// 105 h antes (os mesmos 14 serviços com 7 h 30): passa mesmo sem voo deste serviço → acima (certo)
const OV = range(roster(14, 450));
eq('105 h antes: acima com as duas pontas (certo)', [OV.verdict, OV.issues.some((i) => i.level === 'bad' && i.type === 'limit' && i.key === 'voo')], ['bad', true]);
// a escala leve: dentro nas duas pontas → certo; a linha mostra as duas
const LT = range(PREV);
eq('escala leve: dentro (certo)', LT.verdict, 'ok');
eq('escala leve: a linha dos limites com as duas pontas', simCards(LT, D1, { lang: 'pt', missing: [], postFlightMin: 30 }).result.find((c) => c.id === 'lim').rows.find((r) => /^Voo/.test(r.k)).v, '5 h a 9 h 20 de 100 h');

// ── 11 · o que o VoiceOver ouve quando o veredicto muda (2026-11-16, da revisão das skills: o veredicto mudava só à vista) ──
// A frase vem dos cartões — o mesmo texto, sem nada novo; o "·" lê-se mal em voz alta e passa a vírgula. A folha anuncia-a quando
// muda (components/SimulationSheet.js), nunca a cada tecla.
eq('voz · dentro: a linha do limite', okC.voice, 'Dentro do limite. PSV 5 h 20 de 13 h, margem 7 h 40.');
eq('voz · acima: o título e o 1.º motivo', badC.voice, `Acima do limite. ${issueText(firstBad, 'pt', '2026-11-19')}`);
eq('voz · incerto: o título e as duas pontas', HVC.voice, 'Incerto. Voo em 28 dias: 98 h a 102 h 20 de 100 h — faltam as horas de voo');
eq('voz · falta um dado: o que falta', missC.voice, 'Falta o último calço — o veredicto aparece aqui.');
eq('voz · reserva: o que a lei diz', rsC.voice, 'As horas de reserva não contam como serviço para os limites nem para o repouso (CS FTL.1.230(b)). Se te atribuírem um voo, o PSV conta desde a apresentação (CS FTL.1.230(a)).');
eq('voz · em terra, dentro e sem PSV: só o veredicto', [run(PREV, SB).verdict, sbC.voice], ['ok', 'Dentro do limite.']);
eq('voz · em inglês', simCards(okSim, D1, { lang: 'en', missing: [], postFlightMin: 30 }).voice, 'Within limits. FDP 5 h 20 of 13 h, margin 7 h 40.');

// ── 12 · o veredicto de cada dia num cartão só (a folha do dia, V3: fica no topo, por cima do teclado) ──
eq('veredicto · dentro: neutro, a linha do limite', okC.verdict, { t: 'slim', id: 'verdict', color: 'neutral', title: 'Dentro do limite', sub: 'PSV 5 h 20 de 13 h · margem 7 h 40' });
eq('veredicto · acima: o vermelho com "✕"', badC.verdict, badC.lead[0]);
eq('veredicto · falta um dado: o cartão que diz qual', missC.verdict, missC.lead[0]);
eq('veredicto · reserva: o que a lei diz', rsC.verdict, rsC.result.find((c) => c.id === 'none'));
eq('veredicto · em terra sem PSV: só "Dentro do limite"', [sbC.verdict.title, sbC.verdict.sub], ['Dentro do limite', null]);

// ── 13 · VÁRIAS SIMULAÇÕES SEGUIDAS — uma troca (V3 de design/simulacao-varias.html, escolhida pelo Nuno a 2026-11-16) ──
// Cada dia é verificado numa escala com OS OUTROS dias da troca já lá dentro (a folga tira o serviço desse dia; um serviço simulado
// fica no lugar do guardado) — o repouso entre eles e os limites acumulados contam com todos. Nada vai para a escala.
const { simSequence, seqCards, seqDayCards, seqMoney, nextFreeDate, FOLGA } = require(path.resolve('data/simSheet.js'));
const SWAP_R = {
  '2026-11-18': { report_time: '08:00', block_on: '16:30', sectors: 2, flight_minutes: 300, route: 'LIS-OPO-LIS', kind: 'flight' },   // quarta (fim 17:00)
  '2026-11-19': { report_time: '08:00', block_on: '16:30', sectors: 2, flight_minutes: 300, route: 'LIS-OPO-LIS', kind: 'flight' },   // quinta — a que dás
  '2026-11-20': { report_time: '14:00', block_on: '22:00', sectors: 2, flight_minutes: 300, route: 'LIS-FAO-LIS', kind: 'flight' },   // sexta — a tua, trocada
};
const E_QUI = { id: 'a', form: { date: '2026-11-19', kind: FOLGA } };
const E_SEX = { id: 'b', form: { date: '2026-11-20', kind: 'flight', report: '06:00', dep: '07:00', on: '11:20', end: '', sectors: 2, route: 'LIS FNC LIS' } };
const E_SAB = { id: 'c', form: { date: '2026-11-21', kind: 'flight', report: '05:15', dep: '06:15', on: '13:50', end: '', sectors: 2, route: 'LIS LGW LIS' } };
const SEQ_CTX = { duties: SWAP_R, dayLog: {}, ctx: { postFlightMin: 30, isPilot: true, base: 'LIS' }, base: 'LIS', lang: 'pt' };
const seq = (entries, o = {}) => simSequence(entries, { ...SEQ_CTX, ...o });
const SW = seq([E_SAB, E_QUI, E_SEX]);   // fora de ordem de propósito: a folha ordena pelo dia
const dOf = (S0, id) => S0.days.find((x) => x.id === id);
eq('troca · os dias por ordem', SW.days.map((x) => x.date), ['2026-11-19', '2026-11-20', '2026-11-21']);
eq('troca · a folga não simula nada; diz o que sai', [dOf(SW, 'a').folga, dOf(SW, 'a').sim, dOf(SW, 'a').had.route], [true, null, 'LIS-OPO-LIS']);
// sem a quinta (folga), o repouso antes da sexta conta desde quarta às 17:00: 37 h (com a quinta seriam 13 h)
eq('troca · a folga tira a quinta: repouso antes da sexta = 37 h', dOf(SW, 'b').sim.rest.before.actualMin, 37 * 60);
// o sábado conta com a sexta SIMULADA (fim 11:50), não com a tua (fim 22:30): 17 h 25 (com a tua seriam 6 h 45 — abaixo)
eq('troca · o sábado conta com a sexta simulada: 17 h 25', [dOf(SW, 'c').sim.rest.before.actualMin, dOf(SW, 'c').sim.rest.before.status], [17 * 60 + 25, 'ok']);
eq('troca · e a sexta vê o sábado a seguir', dOf(SW, 'b').sim.rest.after.actualMin, 17 * 60 + 25);
eq('troca · dentro nos três', [SW.verdict, dOf(SW, 'b').sim.verdict, dOf(SW, 'c').sim.verdict], ['ok', 'ok', 'ok']);
// o sábado com o último calço às 18:10: PSV 05:15–18:10 = 12 h 55 para 12 h 15 (ORO.FTL.205(b), tabela 2, 05:15–05:29, 1–2 setores;
// o PSV acaba no último calço, ORO.FTL.105(12))
const E_SAB_BAD = { ...E_SAB, form: { ...E_SAB.form, on: '18:10' } };
const SWB = seq([E_QUI, E_SEX, E_SAB_BAD]);
eq('troca · o sábado passa o PSV', [SWB.verdict, dOf(SWB, 'c').sim.verdict, dOf(SWB, 'c').sim.issues.some((i) => i.type === 'fdp' && i.level === 'bad')], ['bad', 'bad', true]);
// um dia por acabar: veredicto "falta"; os outros calculam-se com o que a escala tem nesse dia
const SWN = seq([E_QUI, E_SEX, { ...E_SAB, form: { ...E_SAB.form, on: '' } }]);
eq('troca · um dia por acabar: falta', [SWN.verdict, dOf(SWN, 'c').missing, dOf(SWN, 'c').sim], ['need', ['o último calço'], null]);
// a memória das contas é por dia e pelos outros dias: mudar um dia não pode deixar números velhos nos outros
const M = new Map();
seq([E_QUI, E_SEX, E_SAB], { memos: M });
const later = seq([E_QUI, E_SEX, { ...E_SAB, form: { ...E_SAB.form, report: '04:00', dep: '05:00' } }], { memos: M });
const fresh = seq([E_QUI, E_SEX, { ...E_SAB, form: { ...E_SAB.form, report: '04:00', dep: '05:00' } }]);
eq('troca · a memória não mistura dias', later.days.map((x) => x.sim && [x.sim.verdict, x.sim.rest.before && x.sim.rest.before.actualMin, x.sim.issues.length]),
  fresh.days.map((x) => x.sim && [x.sim.verdict, x.sim.rest.before && x.sim.rest.before.actualMin, x.sim.issues.length]));
// um só dia: o mesmo que a Simulação de um serviço (simCards)
const ONE = seq([{ id: 'x', form: FORM }], { duties: PREV });
eq('um só dia · o mesmo motor', [ONE.verdict, dOf(ONE, 'x').sim.psv && dOf(ONE, 'x').sim.psv.result], [okSim.verdict, okSim.psv && okSim.psv.result]);
eq('folga sozinha: sem serviço para verificar', seq([E_QUI]).verdict, 'none');

// ── 14 · o dia seguinte livre (juntar outro dia; mudar o dia sem cair noutro da troca) ──
const L3 = [E_QUI, E_SEX, E_SAB].map((e) => ({ id: e.id, date: e.form.date }));
eq('livre · depois do último', nextFreeDate(L3, '2026-11-21', 1), '2026-11-22');
eq('livre · a sexta para a frente salta o sábado', nextFreeDate(L3, '2026-11-20', 1, 'b'), '2026-11-22');
eq('livre · a sexta para trás salta a quinta', nextFreeDate(L3, '2026-11-20', -1, 'b'), '2026-11-18');

// ── 15 · o dinheiro da troca: o que ganhas nos dias novos menos o que perdes nos que dás (com os cêntimos) ──
const PAY = { 'LIS-OPO-LIS': 98.4, 'LIS-FNC-LIS': 154.51, 'LIS-LGW-LIS': 182.4, 'LIS-FAO-LIS': 120 };
const moneyOf = (d) => (d && PAY[d.route] != null ? PAY[d.route] : 0);
eq('dinheiro · por dia e o total', seqMoney(SW.days, moneyOf), { rows: [{ date: '2026-11-19', delta: -98.4 }, { date: '2026-11-20', delta: 34.51 }, { date: '2026-11-21', delta: 182.4 }], total: 118.51 });
eq('dinheiro · sem acordo (null) não se mostra meia conta', seqMoney(SW.days, (d) => (d && d.route === 'LIS-FAO-LIS' ? null : moneyOf(d))), null);

// ── 16 · a folha da troca: em cima o veredicto; a linha do tempo com o repouso entre os dias; em baixo o resultado ──
const SC = seqCards(SW, { lang: 'pt', postFlightMin: 30, money: seqMoney(SW.days, moneyOf) });
eq('folha · em cima: dentro, sem cor', SC.top, { t: 'slim', id: 'top', color: 'neutral', title: 'A troca fica dentro dos limites', sub: '3 dias · o repouso entre eles acima do mínimo' });
eq('folha · a linha do tempo: o dia, o cartão, o repouso antes', SC.rows.map((r) => [r.d, r.wd, r.gap, r.card.color, r.card.kind, r.card.title, r.card.sub]), [
  ['19', 'QUI', null, 'rest', 'Folga', 'No lugar de LIS → OPO → LIS', 'o serviço e o que ele paga saem da conta'],
  ['20', 'SEX', '37 h de repouso · mín. 12 h', 'flight', 'Voo · 2 setores', 'LIS → FNC → LIS', '06:00 → 11:50 · margem 7 h 40'],
  ['21', 'SÁB', '17 h 25 de repouso · mín. 12 h', 'flight', 'Voo · 2 setores', 'LIS → LGW → LIS', '05:15 → 14:20 · margem 3 h 40'],   // o PSV acaba no último calço (ORO.FTL.105(12)): 05:15–13:50 = 8 h 35 de 12 h 15
]);
eq('folha · o resultado, por esta ordem', SC.result.map((c) => c.id), ['replace', 'money', 'rest', 'lim', 'fatigue']);
eq('folha · os dias trocados dizem-se', SC.result[0].text, 'Na sexta, o simulado fica no lugar do serviço que tens (LIS-FAO-LIS).');
eq('folha · o dinheiro da troca', [SC.result[1].title, SC.result[1].sub, SC.result[1].value, SC.result[1].gain], ['Quanto recebes com a troca', 'qui\u00a0−98,40\u00a0€ · sex\u00a0+34,51\u00a0€ · sáb\u00a0+182,40\u00a0€', '+118,51 €', true]);
eq('folha · o repouso antes de cada dia e o mínimo depois do último', SC.result[2].rows, [
  { k: 'Antes de sex · acima do mínimo', v: '37 h' }, { k: 'Antes de sáb · acima do mínimo', v: '17 h 25' }, { k: 'Depois de sáb · até às 02:20 (+1)', v: 'mín. 12 h' }]);
eq('folha · a voz é a de cima', SC.voice, 'A troca fica dentro dos limites. 3 dias, o repouso entre eles acima do mínimo');
const SCB = seqCards(SWB, { lang: 'pt', postFlightMin: 30 });
const badSab = [...dOf(SWB, 'c').sim.issues.filter((i) => i.level === 'bad')][0];
eq('folha · acima: o vermelho com "✕" e o dia', SCB.top, { t: 'slim', id: 'top', color: 'stop', mark: '✕', title: 'A troca passa o limite no sábado', titleLines: 2, sub: issueText(badSab, 'pt', '2026-11-21'), subLines: 8 });
eq('folha · o dia que passa leva o "✕" e o motivo', [SCB.rows[2].card.mark, SCB.rows[2].card.sub], ['✕', `05:15 → 18:40 · ${issueText(badSab, 'pt', '2026-11-21')}`]);
eq('folha · falta: diz o quê e de que dia', seqCards(SWN, { lang: 'pt', postFlightMin: 30 }).top, { t: 'text', id: 'top', color: 'neutral', kind: 'O veredicto', text: 'Falta o último calço de sábado — o veredicto aparece aqui.' });
eq('folha · o dia por acabar diz o que falta', seqCards(SWN, { lang: 'pt', postFlightMin: 30 }).rows[2].card.sub, 'falta o último calço');
eq('folha · folga num dia sem serviço', seqCards(seq([{ id: 'z', form: { date: '2026-11-23', kind: FOLGA } }]), { lang: 'pt' }).rows[0].card.title, 'Sem serviço nesse dia');
// um só dia: a folha é a da Simulação de um serviço (o mesmo veredicto e o mesmo resultado, sem o título "O resultado")
const SC1 = seqCards(ONE, { lang: 'pt', postFlightMin: 30, single: { money: { total: 154.51, label: 'Per diem da rota · piloto' } } });
eq('um só dia · em cima o veredicto do dia', SC1.top, okC.verdict);
eq('um só dia · o resultado de sempre', SC1.result.map((c) => c.id), ['money', 'rest', 'lim', 'fatigue']);
// a folha de cada dia (o que abre ao tocar): o veredicto desse dia e a voz
eq('a folha do dia · o sábado acima', seqDayCards(dOf(SWB, 'c'), { lang: 'pt', postFlightMin: 30 }).verdict.title, 'Acima do limite');
eq('a folha do dia · a folga', seqDayCards(dOf(SW, 'a'), { lang: 'pt' }), { verdict: { t: 'slim', id: 'verdict', color: 'rest', title: 'Folga', sub: 'No lugar de LIS → OPO → LIS — o serviço e o que ele paga saem da conta' }, voice: 'Folga. No lugar de LIS → OPO → LIS — o serviço e o que ele paga saem da conta' });

// ── 17 · da revisão independente (2026-11-16): os casos de bordo da troca ──
// (1) a reserva não tem veredicto do motor — as duas pontas do voo (por causa de outro dia sem pernas) não a podem pôr "dentro"
const E_RES = { id: 'r', form: { date: '2026-11-22', kind: 'reserve', report: '06:00', dep: '', on: '', end: '14:00', sectors: 0, route: '' } };
const E_LEGLESS = { id: 'f', form: { date: '2026-11-24', kind: 'flight', report: '06:00', dep: '07:00', on: '11:20', end: '', sectors: 2, route: 'LIS FNC LIS' } };
const RS2 = seq([E_RES, E_LEGLESS], { duties: {} });
eq('bordo · a reserva fica sem veredicto com um voo sem pernas ao lado', [dOf(RS2, 'r').sim.verdict, seqCards(RS2, { lang: 'pt', postFlightMin: 30 }).rows[0].card.sub], ['none', '06:00 → 14:00 · reserva: sem limites a verificar']);
// (2) o mesmo dia duas vezes: não se verifica um sem o outro — diz-se e espera-se que mude
const DUP = seq([E_SEX, { id: 'b2', form: { ...E_SEX.form, report: '15:00', dep: '16:00', on: '20:00' } }]);
const DUPC = seqCards(DUP, { lang: 'pt', postFlightMin: 30 });
eq('bordo · o mesmo dia duas vezes: falta mudar o dia', [DUP.verdict, DUPC.top.text, DUPC.rows[1].card.sub], ['need', 'Sexta 20 nov está duas vezes na troca — muda o dia de um deles.', 'este dia já está na troca — muda o dia']);
eq('bordo · e não entra no dinheiro', seqMoney(DUP.days, moneyOf), { rows: [{ date: '2026-11-20', delta: 34.51 }], total: 34.51 });
// (3) folga num dia com mais de um serviço: saem todos (o FTL e o dinheiro); trocar o principal deixa os outros
const R_EXTRA = { ...SWAP_R, '2026-11-19': { ...SWAP_R['2026-11-19'], extra: [{ kind: 'positioning', report_time: '18:00', block_on: '19:10', route: 'OPO-LIS' }] } };
const PAY2 = { ...PAY, 'OPO-LIS': 40 };
const moneyOf2 = (d) => (d && PAY2[d.route] != null ? PAY2[d.route] : 0);
const SWX = seq([E_QUI, E_SEX], { duties: R_EXTRA });
eq('bordo · folga com dois serviços: o dinheiro tira os dois', seqMoney(SWX.days, moneyOf2).rows[0], { date: '2026-11-19', delta: -138.4 });
eq('bordo · e o cartão diz que sai mais um', seqCards(SWX, { lang: 'pt', postFlightMin: 30 }).rows[0].card.title, 'No lugar de LIS → OPO → LIS e mais 1 serviço');
// (4) o serviço que passa a meia-noite: o mínimo a seguir é no dia seguinte — "(+1)"
const NIGHT = simDutyOf({ ...FORM, report: '22:00', dep: '23:00', on: '05:00' }, { base: 'LIS' });
const nightRows = simCards(run(PREV, NIGHT), NIGHT, { lang: 'pt', missing: [], postFlightMin: 30 }).result.find((c) => c.id === 'rest').rows;
eq('bordo · a meia-noite: "até às" com o (+1)', /^Depois · até às \d\d:\d\d \(\+1\)$/.test(nightRows[nightRows.length - 1].k), true);
// (5) o repouso entre duas linhas só se diz quando vem da linha de cima (aqui há serviços teus pelo meio, de 18 a 20)
const GAPX = seq([{ id: 'g1', form: { ...E_SEX.form, date: '2026-11-17' } }, { id: 'g2', form: { ...E_SAB.form } }]);
eq('bordo · serviços teus pelo meio: sem o repouso entre as linhas', seqCards(GAPX, { lang: 'pt', postFlightMin: 30 }).rows[1].gap, null);
eq('bordo · a folga pelo meio: o repouso diz-se (vem de antes dela)', SC.rows[1].gap, '37 h de repouso · mín. 12 h');
// (6) um repouso curto entre dois dias simulados é UMA falha (o "depois" de um é o "antes" do outro)
const E_DOM = { id: 'd1', form: { date: '2026-11-22', kind: 'flight', report: '14:00', dep: '15:00', on: '21:30', end: '', sectors: 2, route: 'LIS FNC LIS' } };
const E_SEG = { id: 'd2', form: { date: '2026-11-23', kind: 'flight', report: '05:30', dep: '06:30', on: '10:00', end: '', sectors: 2, route: 'LIS OPO LIS' } };
const SHORT2 = seq([E_DOM, E_SEG], { duties: {} });
eq('bordo · um repouso curto entre dois dias conta uma vez', [SHORT2.verdict, seqCards(SHORT2, { lang: 'pt', postFlightMin: 30 }).top.title], ['bad', 'A troca passa o limite na segunda']);
// (7) "o repouso entre eles" só quando se mediu um repouso entre dois dias simulados
eq('bordo · uma folga e um serviço: sem "o repouso entre eles"', seqCards(seq([E_QUI, E_SEX]), { lang: 'pt', postFlightMin: 30 }).top.sub, '2 dias');
// (8) a folha sem nada não rebenta; dois dias da mesma semana com o mesmo nome levam o número
eq('bordo · sem troca não rebenta', seqCards(null, { lang: 'pt' }).rows, []);
const TWOFRI = seq([E_SEX, { id: 'b7', form: { ...E_SEX.form, date: '2026-11-27' } }], { duties: {} });
eq('bordo · duas sextas: o dinheiro diz o dia', seqMoney(TWOFRI.days, moneyOf) && seqCards(TWOFRI, { lang: 'pt', postFlightMin: 30, money: seqMoney(TWOFRI.days, moneyOf) }).result.find((c) => c.id === 'money').sub, 'sex\u00a020\u00a0+154,51\u00a0€ · sex\u00a027\u00a0+154,51\u00a0€');

// ── 18 · da 2.ª passagem da revisão (2026-11-16) ──
const DUPF = seqCards(seq([{ id: 'v', form: { ...E_SEX.form, date: '2026-11-19' } }, { id: 'w', form: { date: '2026-11-19', kind: FOLGA } }]), { lang: 'pt', postFlightMin: 30 });
eq('bordo · uma folga repetida diz "Folga", na cor do repouso', [DUPF.rows[1].card.color, DUPF.rows[1].card.kind, DUPF.rows[1].card.title, DUPF.rows[1].card.sub], ['rest', 'Folga', 'Folga', 'este dia já está na troca — muda o dia']);
const TWOSAT = seq([E_SAB, { id: 's2', form: { ...E_SAB.form, date: '2026-11-28', on: '' } }], { duties: {} });
eq('bordo · "falta" com dois sábados diz qual', seqCards(TWOSAT, { lang: 'pt', postFlightMin: 30 }).top.text, 'Falta o último calço de sábado 28 — o veredicto aparece aqui.');

// ── 19 · OS CÓDIGOS QUE A APP NÃO CONHECE numa troca (2026-12-24): a folga deixa o dia livre, e o código desse dia sai com ele — e diz-se ──
const UC = (unknown, o = {}) => ({ ...o, ctx: { ...SEQ_CTX.ctx, unknown } });
const SBYX = [{ code: 'SBYX', title: 'SBYX', start: '18:00', end: '22:00' }];
const cardsOf = (S0, lang = 'pt', o = {}) => seqCards(S0, { lang, postFlightMin: 30, ...o });
const FC = seq([E_QUI, E_SEX], UC({ '2026-11-19': SBYX }, { duties: {} }));
eq('códigos · folga num dia que só tem um código: nunca "sem serviço"', [cardsOf(FC).rows[0].card.title, cardsOf(FC).rows[0].card.sub], ['No lugar do código SBYX', 'a app não o conhece; se for um serviço, sai da conta']);
eq('códigos · e o dia livre não deixa a sexta incerta', [FC.verdict, dOf(FC, 'b').sim.verdict], ['ok', 'ok']);
eq('códigos · sem a folga, a sexta fica incerta', seq([E_SEX], UC({ '2026-11-19': SBYX }, { duties: {} })).verdict, 'unc');
const FS = seq([E_QUI, E_SEX], UC({ '2026-11-19': [...SBYX, { code: 'ADX', title: 'ADX', start: null, end: null }] }));
eq('códigos · folga num dia com serviço e dois códigos', [cardsOf(FS).rows[0].card.title, cardsOf(FS).rows[0].card.sub], ['No lugar de LIS → OPO → LIS', 'o serviço, o que ele paga e os códigos SBYX e ADX saem da conta']);
eq('códigos · em inglês', cardsOf(FS, 'en').rows[0].card.sub, 'the duty, its pay and codes SBYX and ADX come out');
eq('códigos · a folha do dia de folga', seqDayCards(dOf(FC, 'a'), { lang: 'pt' }).verdict.sub, 'No lugar do código SBYX — a app não o conhece; se for um serviço, sai da conta');
eq('códigos · o dinheiro diz o que não sabe', cardsOf(FC, 'pt', { money: seqMoney(FC.days, moneyOf) }).result.find((c) => c.id === 'money').sub, 'qui\u00a0+0,00\u00a0€ · sex\u00a0+154,51\u00a0€ · sem contar o que o código SBYX possa pagar');
const DC = seq([E_SEX], UC({ '2026-11-20': [{ code: 'ADX', title: 'ADX', start: null, end: null }] }, { duties: {} }));
eq('códigos · um voo num dia com um código: incerto, com o motivo', [cardsOf(DC).top.title, cardsOf(DC).top.dashed, cardsOf(DC).top.sub], ['Incerto', true, 'código por conhecer nesse dia (ADX, sem horas); se for um serviço, os limites mudam']);
eq('códigos · a fadiga não se estima num dia com um código', cardsOf(DC).result.some((c) => c.id === 'fatigue'), false);
eq('códigos · na linha do dia, curto', cardsOf(DC).rows[0].card.sub, '06:00 → 11:50 · incerto — 1 código por conhecer');
// o código de sábado deixa incerto o sábado e o mínimo a seguir à sexta: é UMA falha, e conta no sábado
const TW = seq([E_SEX, E_SAB], UC({ '2026-11-21': [{ code: 'SBYX', title: 'SBYX', start: '02:00', end: '04:00' }] }, { duties: {} }));
eq('códigos · uma falha, um dia', cardsOf(TW).top.title, 'Incerto no sábado');
eq('códigos · sem o sábado certo não se diz qual é o dia mais cansativo', cardsOf(TW).result.some((c) => c.id === 'fatigue'), false);

// (2.ª revisão independente, 2026-12-25, R19.) O mínimo incerto com as duas pontas iguais: o que não se sabe é a HORA de onde o repouso
// conta (um código durante a assistência em casa pode ser a chamada), não o mínimo — diz-se um número só, como na folha do serviço
// (data/serviceLimits.js). Saía "mín. 12 h–12 h".
{
  const sbh19 = { duty_date: '2026-07-01', kind: 'standby_home', report_time: '06:00', block_on: '18:00', signOff: '18:00', sectors: 0, flight_minutes: 0, route: '' };
  const roster19 = { '2026-07-03': { kind: 'flight', report_time: '08:00', block_on: '14:00', route: 'LIS-FNC-LIS', sectors: 2, flight_minutes: 240 } };
  const sim19 = simulateDuty(sbh19, { ...CTX, duties: roster19, dayLog: {}, unknown: { '2026-07-01': [{ code: 'K', title: 'K', start: '07:00', end: '08:00' }] } });
  const need19 = sim19.rest && sim19.rest.need;
  const row19 = (lang) => { const c = simCards(sim19, sbh19, { lang, missing: [], postFlightMin: 30 }); const r = (c.result.find((x) => x.id === 'rest') || { rows: [] }).rows; return (r.find((x) => /mínimo|minimum/.test(x.k)) || {}).v; };
  eq('R19: o caso — incerto, com as duas pontas do mínimo iguais', need19 && [need19.uncertain, need19.requiredLoMin, need19.requiredHiMin], [true, 720, 720]);
  eq('R19: o mínimo com as duas pontas iguais diz-se uma vez', row19('pt'), 'mín. 12 h');
  eq('R19: … em inglês', row19('en'), 'min 12 h');
}

// ═══ OS CASOS ESPECIAIS NA FOLHA DO DIA (data/simCases.js) — a 1 de design/calculadoras-3.html, escolhida pelo Nuno a 2026-12-26 ═══
// O exemplo do esboço: standby em casa desde as 07:00 e um voo às 15:00 (4 setores, 9 h 10 de PSV). CS FTL.1.225(b)(7): o máximo desce
// o que passa das 6 h de standby — de 11 h para 9 h.
const { simCases, caseSpecial } = require(path.resolve('data/simCases.js'));
const CF = (o, sp, more) => ({ date: '2026-12-24', kind: 'flight', report: '15:00', dep: '16:00', on: '00:10', end: '', sectors: 4, route: 'LIS OPO LIS FNC LIS', extra: sp || more ? { ...(more || {}), special: sp || null } : null, ...o });
const CCTX = { postFlightMin: 30, base: 'LIS' };
const day = (form, { isPilot = true, duties = {}, more = {} } = {}) => { const s = simSequence([{ id: 'c', form }], { duties, dayLog: {}, base: 'LIS', ctx: { ...CCTX, isPilot, ...more } }); return s.days[0]; };
const casesOf = (form, o = {}) => { const x = day(form, o); return simCases(x, { isPilot: o.isPilot !== false, lang: o.lang || 'pt', ctx: { ...CCTX, isPilot: o.isPilot !== false, date: form.date, duties: { ...(o.duties || {}), ...(x.duty ? { [form.date]: x.duty } : {}) } } }); };
const cs = (form, id, o) => casesOf(form, o).find((c) => c.id === id);
const HOME8 = { preStandby: { type: 'other', standbyH: 8 } };
eq('casos: num voo simples só a pausa, o standby e o report adiado, por dizer', casesOf(CF()).map((c) => [c.id, c.value, c.on]), [['pause', 'Não', false], ['preStandby', 'Não', false], ['delayed', 'Não', false]]);
eq('casos: a pausa primeiro; o standby e o report adiado lado a lado', casesOf(CF()).map((c) => [!!c.first, !!c.half]), [[true, false], [false, true], [false, true]]);
eq('casos: numa folga ou noutro tipo não há casos', [casesOf(CF({ kind: 'folga' })).length, casesOf(CF({ kind: 'standby_home', end: '23:00' })).length], [0, 0]);
eq('casos: sem as horas ainda se podem dizer', casesOf(CF({ report: '', on: '' })).map((c) => c.id), ['pause', 'preStandby', 'delayed']);
// as horas e a hora do início são o mesmo facto: o standby acaba no report (CS FTL.1.225(b)(5))
eq('standby: das horas sai a hora do início', caseSpecial(HOME8, '15:00').preStandby, { type: 'other', standbyH: 8, startMin: 420 });
eq('standby: da hora do início saem as horas (o report manda)', caseSpecial({ preStandby: { type: 'other', standbyH: 8, startMin: 420 } }, '16:30').preStandby, { type: 'other', standbyH: 9.5, startMin: 420 });
eq('standby: passa a meia-noite', caseSpecial({ preStandby: { type: 'other', standbyH: 1, startMin: 1320 } }, '05:00').preStandby.standbyH, 7);
eq('standby: sem report, fica o que se escreveu', caseSpecial(HOME8, '').preStandby, { type: 'other', standbyH: 8 });
eq('o serviço que o motor recebe leva as horas certas', simDutyOf(CF({ report: '16:30' }, { preStandby: { type: 'other', standbyH: 8, startMin: 420 } }), { base: 'LIS' }).special.preStandby.standbyH, 9.5);
eq('standby em casa de 8 h: o voo passa o limite', [day(CF({}, HOME8)).sim.verdict, day(CF({}, HOME8)).sim.psv.max, day(CF()).sim.psv.max], ['bad', '09:00', '11:00']);
eq('… o campo diz onde e quantas horas (a duração não parte ao meio)', cs(CF({}, HOME8), 'preStandby').value, 'Casa · 8\u00A0h');
eq('… e a frase diz a conta', cs(CF({}, HOME8), 'preStandby').note, 'O máximo desce de 11 h para 9 h: em casa contam as horas acima de 6 (CS FTL.1.225).');
eq('… em inglês', cs(CF({}, HOME8), 'preStandby', { lang: 'en' }).note, 'The maximum drops from 11 h to 9 h: at home the hours above 6 count (CS FTL.1.225).');
eq('6 h em casa: não desconta', cs(CF({}, { preStandby: { type: 'other', standbyH: 6 } }), 'preStandby').note, 'O máximo fica nas 11 h: até 6 h de standby, a lei não desconta (CS FTL.1.225).');
eq('5 h no aeroporto: conta a hora acima de 4', cs(CF({}, { preStandby: { type: 'airport', standbyH: 5 } }), 'preStandby').note, 'O máximo desce de 11 h para 10 h: no aeroporto contam as horas acima de 4 (CS FTL.1.225).');
eq('8 h no aeroporto com 2 setores: 16 h ao todo', cs(CF({ report: '08:00', dep: '09:00', on: '12:00', sectors: 2, route: 'LIS OPO LIS' }, { preStandby: { type: 'airport', standbyH: 8 } }), 'preStandby').note, 'O máximo desce de 13 h para 8 h: standby e voo juntos não passam 16 h (CS FTL.1.225).');
eq('começou de noite: as duas pontas, com o porquê', cs(CF({}, { preStandby: { type: 'other', standbyH: 10 } }), 'preStandby').note, 'O máximo fica entre 7 h e 9 h: entre as 23:00 e as 07:00, só conta depois de te chamarem (CS FTL.1.225).');
eq('mais de 16 h em casa: diz-se', /o standby fora do aeroporto não passa 16 h/.test(cs(CF({}, { preStandby: { type: 'other', standbyH: 8, startMin: 1200 } }), 'preStandby').note), true);
// escolher e mudar
const sb0 = cs(CF(), 'preStandby');
eq('escolher "Casa ou hotel" começa em 6 h (o que a lei não desconta)', sb0.apply({ type: 'other' }, 'type'), { special: { preStandby: { type: 'other', standbyH: 6 } } });
const STBD = { '2026-12-24': { kind: 'standby_home', report_time: '07:00', block_on: '15:00', sectors: 0 } };
eq('… ou na hora do standby que a escala tem nesse dia', cs(CF(), 'preStandby', { duties: STBD }).apply({ type: 'other' }, 'type'), { special: { preStandby: { type: 'other', standbyH: 8, startMin: 420 } } });
eq('… mas não se for de outro tipo', cs(CF(), 'preStandby', { duties: STBD }).apply({ type: 'airport' }, 'type'), { special: { preStandby: { type: 'airport', standbyH: 6 } } });
const sb8 = cs(CF({}, HOME8), 'preStandby');
eq('mais uma hora: o início recua', sb8.apply({ type: 'other', h: 540 }, 'h'), { special: { preStandby: { type: 'other', standbyH: 9, startMin: 360 } } });
eq('escrever a hora do início', sb8.apply({ type: 'other', start: '08:30' }, 'start').special.preStandby.startMin, 510);
eq('uma hora a meio não se grava', [sb8.valid({ start: '08:3' }, 'start'), sb8.valid({ start: '08:30' }, 'start')], [false, true]);
eq('"Não" tira o standby', sb8.apply({ type: 'none' }, 'type'), { special: null });
// report adiado (CS FTL.1.205(d)(1)(iii) e (iv))
eq('adiado 2 h 30: conta a hora original', cs(CF({}, { delayedFrom: '12:30' }), 'delayed').note, 'O máximo sobe de 11 h para 12 h: com menos de 4 h de atraso, conta a hora original (CS FTL.1.205(d)).');
eq('adiado 5 h: a mais limitativa', cs(CF({}, { delayedFrom: '10:00' }), 'delayed').note, 'O máximo fica nas 11 h: com 4 h ou mais de atraso, conta a hora mais limitativa (CS FTL.1.205(d)).');
eq('… o campo diz a hora original', cs(CF({}, { delayedFrom: '12:30' }), 'delayed').value, 'Era às 12:30');
eq('… sem a hora ainda não se grava', [cs(CF(), 'delayed').valid({ on: true, from: '' }), cs(CF(), 'delayed').valid({ on: true, from: '12:30' })], [false, true]);
eq('adiado 11 h: se não te incomodaram é repouso', /10 h ou mais/.test(cs(CF({}, { delayedFrom: '04:00' }), 'delayed').note), true);
// os outros só quando contam
eq('acima do limite aparecem o prolongamento e a discrição', casesOf(CF({}, HOME8)).map((c) => c.id), ['pause', 'preStandby', 'delayed', 'plannedExt', 'discretion']);
eq('a discrição usada fica à vista', cs(CF({}, { ...HOME8, discretion: true }), 'discretion').value, 'Usada');
eq('cabine: o report dos pilotos, por indicar', [cs(CF(), 'fcReport', { isPilot: false }).value, casesOf(CF(), { isPilot: false }).map((c) => c.id)], ['Por indicar', ['pause', 'preStandby', 'delayed', 'fcReport']]);
eq('… "Igual ao meu" acompanha o report', [cs(CF(), 'fcReport', { isPilot: false }).apply({ same: 'same' }), caseSpecial({ fcReport: 'same' }, '15:00').fcReport, caseSpecial({ fcReport: 'same' }, '16:00').fcReport], [{ special: { fcReport: 'same' } }, '15:00', '16:00']);
eq('… e mudar outro caso não o desfaz', cs(CF({}, { fcReport: 'same' }), 'delayed', { isPilot: false }).apply({ on: true, from: '12:30' }).special, { fcReport: 'same', delayedFrom: '12:30' });
eq('4 setores com 10 h no ar e em terra não são um voo longo', casesOf(CF({ report: '06:00', dep: '07:00', on: '19:30' })).some((c) => c.id === 'augmented'), false);
eq('2 setores longos, acima do limite: a tripulação reforçada', casesOf(CF({ report: '06:00', dep: '07:00', on: '19:30', sectors: 2, route: 'LIS GRU LIS' })).some((c) => c.id === 'augmented'), true);
// "Dentro do limite" graças à discrição tem de o dizer (ORO.FTL.205(f)): o PSV passa o máximo, o comandante é que pode prolongar
eq('com o prolongamento marcado, a frase do standby continua certa', cs(CF({}, { ...HOME8, plannedExt: true }), 'preStandby').note, 'O máximo desce de 11 h para 10 h (CS FTL.1.225).');
const DISC = simSequence([{ id: 'c', form: CF({}, { ...HOME8, discretion: true }) }], { duties: {}, dayLog: {}, base: 'LIS', ctx: { ...CCTX, isPilot: true } });
eq('com a discrição: dentro, e diz porquê', [seqDayCards(DISC.days[0], { postFlightMin: 30 }).verdict.title, seqDayCards(DISC.days[0], { postFlightMin: 30 }).verdict.sub], ['Dentro do limite', 'PSV 9 h 10 de 9 h · com a discrição do comandante']);
eq('… o VoiceOver também', seqDayCards(DISC.days[0], { postFlightMin: 30 }).voice, 'Dentro do limite. PSV 9 h 10 de 9 h, com a discrição do comandante.');
eq('… e na linha do dia', seqCards(DISC, { postFlightMin: 30 }).rows[0].card.sub, '15:00 → 00:40 (+1) · com a discrição');
eq('marcada sem fazer falta, não se diz', /discri/.test(seqDayCards(day(CF({}, { discretion: true })), { postFlightMin: 30 }).verdict.sub), false);
eq('o que ainda está em "Não" só diz quando vale', cs(CF({}, HOME8), 'plannedExt').note, 'Só vale se já vinha na escala publicada (ORO.FTL.205(d)).');
eq('… e "Sim" diz o que muda', /^O máximo sobe de 9 h para 10 h/.test(cs(CF({}, { ...HOME8, plannedExt: true }), 'plannedExt').note), true);
eq('cabine sem o report dos pilotos: só o motivo', cs(CF(), 'fcReport', { isPilot: false }).note, 'Sem essa hora, conta o máximo garantido (ORO.FTL.205(c)).');
// cabine: sem o report dos pilotos (cabinGapMin null = não se sabe) o máximo tem duas pontas (11 h a 11 h 44) — dentro nas duas, e a margem diz-se com as duas
eq('cabine, dentro: o PSV e a margem com as duas pontas', seqDayCards(day(CF(), { isPilot: false, more: { cabinGapMin: null } }), { postFlightMin: 30 }).verdict.sub, 'PSV 9 h 10 · margem 1 h 50 a 2 h 34');
eq('… em inglês', seqDayCards(day(CF(), { isPilot: false, more: { cabinGapMin: null } }), { postFlightMin: 30, lang: 'en' }).verdict.sub, 'FDP 9 h 10 · margin 1 h 50 to 2 h 34');
eq('a resposta repete a pílula', cs(CF({}, { fcReport: 'same' }), 'fcReport', { isPilot: false }).value, 'Igual ao meu');
// o que se escreveu e já não se vê não pode contar: os casos são do voo
const { simWithField, simWithCase } = require(path.resolve('data/simSheet.js'));
eq('outro tipo: os casos do voo não chegam ao motor', simDutyOf(CF({ kind: 'standby_home', end: '23:00' }, HOME8), { base: 'LIS' }).special, null);
eq('… mas voltar a voo traz-los de volta', simDutyOf(simWithField(simWithField(CF({}, HOME8), 'kind', 'folga'), 'kind', 'flight'), { base: 'LIS' }).special.preStandby.standbyH, 8);
eq('mudar o tipo tira o alojamento (o da pausa não é o do standby no aeroporto)', simWithField(CF({}, null, { accommodation: true }), 'kind', 'standby_airport').extra.accommodation, undefined);
eq('mudar uma hora fica com os casos', simWithField(CF({}, HOME8), 'report', '14:00').extra, { special: HOME8 });
eq('um caso junta-se ao que já lá está', simWithCase(CF({}, null, { signOff: '01:00' }), { special: HOME8 }).extra, { signOff: '01:00', special: HOME8 });
eq('… também quando ainda não há nada', simWithCase(CF(), { special: HOME8 }).extra, { special: HOME8 });
eq('o repouso a bordo escreve-se como se lê (2 h 30)', cs(CF({ report: '06:00', dep: '07:00', on: '19:30', sectors: 2, route: 'LIS GRU LIS' }, { augmented: { restClass: 'c1', additionalCrew: 1, fcRestClass: 'c1', cabinRestMin: 150 } }), 'augmented', { isPilot: false }).fields.find((q) => q.key === 'rest').value, '2 h 30');
// com um código por conhecer (ou outro serviço) no dia, o número do veredicto não é o deste voo sozinho: a frase não o inventa
eq('a frase só leva números quando são os do veredicto', simCases({ ...day(CF({}, HOME8)), sim: { psv: { max: '08:00', maxHi: null, over: true, unknowns: [] } } }, { isPilot: true, lang: 'pt', ctx: CCTX }).find((c) => c.id === 'preStandby').note, null);

// ═══ O FUSO (2026-12-26, pedido pelo Nuno): um voo simulado que acaba noutro fuso ═══
// O PSV e o serviço são tempo DECORRIDO (ORO.FTL.105(11) e (12)), e as horas da escala são as locais de cada aeroporto. Sem as horas
// das pernas, a conta fazia-se pelo relógio: LIS 15:00 → PDL 02:30 dava 11 h 30 e são 12 h 30 (nos Açores é 1 h a menos).
// Contas à mão, em UTC: 24/12 LIS +0 · PDL −1 · MAD +1.
{
  const { simZoneNote } = require(path.resolve('data/simSheet.js'));
  const Z = (o) => ({ date: '2026-12-24', kind: 'flight', report: '15:00', dep: '16:00', on: '02:30', end: '', sectors: 1, route: 'LIS PDL', ...o });
  const dz = (form, duties = {}) => simSequence([{ id: 'z', form }], { duties, dayLog: {}, base: 'LIS', ctx: { postFlightMin: 30, base: 'LIS', isPilot: true } }).days[0];
  const psv = (o) => { const x = dz(Z(o)); return [x.sim.verdict, x.sim.psv.result, x.sim.psv.max]; };
  eq('LIS → PDL 15:00–02:30: 12 h 30 de 12 h, acima (era 11 h 30, "dentro")', psv(), ['bad', '12:30', '12:00']);
  eq('… com dois setores também (só se sabem as pontas)', psv({ route: 'LIS OPO PDL' }), ['bad', '12:30', '12:00']);
  eq('… sem a hora da partida também', psv({ dep: '' }), ['bad', '12:30', '12:00']);
  eq('para leste conta a menos: LIS 06:00 → MAD 09:20 são 2 h 20', psv({ report: '06:00', dep: '07:00', on: '09:20', route: 'LIS MAD' })[1], '02:20');
  eq('a sair de fora: MAD 07:00 → LIS 08:20 são 2 h 20', psv({ report: '07:00', dep: '08:00', on: '08:20', route: 'MAD LIS' })[1], '02:20');
  eq('o tempo de voo também é o decorrido (105(13))', [simDutyOf(Z(), { base: 'LIS' }).flight_minutes, simDutyOf(Z({ dep: '07:00', on: '09:20', route: 'LIS MAD' }), { base: 'LIS' }).flight_minutes], [690, 80]);
  // o que não muda: a volta à base, o mesmo fuso, um aeroporto que a app não conhece, sem rota
  for (const [n, o] of [['volta à base', { route: 'LIS PDL LIS' }], ['mesmo fuso', { route: 'LIS LGW' }], ['aeroporto por conhecer', { route: 'LIS QQQ' }], ['sem rota', { route: '' }]]) {
    const d = simDutyOf(Z(o), { base: 'LIS' });
    eq(`${n}: fica pelo relógio, sem pernas`, [d.legs, d.flight_minutes, simZoneNote(Z(o))], [null, 630, null]);
  }
  // igual à perna escrita com as duas horas
  const full = { legs: [{ dep: 'LIS', arr: 'PDL', off: '16:00', on: '02:30' }], flight_minutes: 690 };
  const a = dz(Z()).sim, b = dz(Z({ extra: full })).sim;
  eq('o mesmo que com a perna escrita', [a.verdict, a.psv.result, a.psv.max, a.servico28, a.rest.need && a.rest.need.requiredMin], [b.verdict, b.psv.result, b.psv.max, b.servico28, b.rest.need && b.rest.need.requiredMin]);
  eq('as pernas escritas mandam', simDutyOf(Z({ extra: full }), { base: 'LIS' }).legs, full.legs);
  // o posicionamento: LIS 06:00 → PDL 08:30 são 3 h 30 de serviço
  const P = { kind: 'positioning', report: '06:00', dep: '', on: '', end: '08:30' };
  eq('posicionamento: 3 h 30 de serviço', dz(Z(P)).sim.servico28, 3.5);
  // a noite em que a hora muda (28/3/2027 adianta, 31/10/2027 atrasa): 19:00 → 02:30 são 6 h 30 e 8 h 30
  eq('a noite da mudança da hora', [psv({ date: '2027-03-27', report: '19:00', dep: '20:00', route: 'LIS OPO LIS' })[1], psv({ date: '2027-10-30', report: '19:00', dep: '20:00', route: 'LIS OPO LIS' })[1]], ['06:30', '08:30']);
  // o repouso entre dois dias da troca, em PDL: fim 19:00 (18:30 + 30 min), report 07:30 → 12 h 30
  const two = simSequence([{ id: '1', form: Z({ report: '16:00', dep: '17:00', on: '18:30' }) }, { id: '2', form: Z({ date: '2026-12-25', report: '07:30', dep: '08:30', on: '11:50', route: 'PDL LIS' }) }],
    { duties: {}, dayLog: {}, base: 'LIS', ctx: { postFlightMin: 30, base: 'LIS', isPilot: true } }).days;
  eq('dormir em PDL: 12 h 30 de repouso; ida 3 h 30, volta 3 h 20', [two[1].sim.rest.before.actualMin, two[0].sim.psv.result, two[1].sim.psv.result], [750, '03:30', '03:20']);
  // porque é que a conta não bate com os relógios: diz-se
  eq('diz o fuso (menos)', simZoneNote(Z()), 'O último calço é a hora de PDL: 1 h a menos do que em LIS.');
  eq('diz o fuso (mais)', simZoneNote(Z({ dep: '07:00', report: '06:00', on: '09:20', route: 'LIS MAD' })), 'O último calço é a hora de MAD: 1 h a mais do que em LIS.');
  eq('num posicionamento é o fim', simZoneNote(Z(P)), 'O fim é a hora de PDL: 1 h a menos do que em LIS.');
  eq('em inglês', simZoneNote(Z(), 'en'), 'Last on-block is PDL time: 1 h behind LIS.');
  eq('na noite da mudança da hora', simZoneNote(Z({ date: '2027-10-30', report: '19:00', dep: '20:00', route: 'LIS OPO LIS' })), 'A hora muda nesta noite: o serviço dura mais 1 h do que o relógio mostra.');
  eq('… também entre dois aeroportos do mesmo fuso (não é "a hora de OPO")', simZoneNote(Z({ date: '2027-03-27', report: '19:00', dep: '20:00', route: 'LIS OPO' })), 'A hora muda nesta noite: o serviço dura menos 1 h do que o relógio mostra.');
  eq('… e quando se junta ao fuso (LIS +1 → PDL −1)', simZoneNote(Z({ date: '2027-10-30', report: '19:00', dep: '20:00' })), 'A hora muda nesta noite: o serviço dura mais 2 h do que o relógio mostra.');
  eq('com as pernas escritas também se diz', simZoneNote(Z({ extra: full })), 'O último calço é a hora de PDL: 1 h a menos do que em LIS.');
  eq('sem o último calço não se diz nada', simZoneNote(Z({ on: '' })), null);
}

// ═══ SÓ A PAUSA — a 2 de design/pormenores-3.html, escolhida pelo Nuno a 2026-12-26 (com o sinal A) ═══
// Os "Pormenores" (as horas de cada perna) saíram da Simulação. O que elas diziam à lei são duas coisas, que se perguntam na folha do
// dia: a pausa longa em terra (CS FTL.1.220) e as horas de voo (ORO.FTL.105(13)). Mais o fim do serviço, e em terra o alojamento e a noite.
{
  const { simPause, simHours } = require(path.resolve('data/simSheet.js'));
  const { simGround, simSignal } = require(path.resolve('data/simCases.js'));
  // 07/12/2026: LIS 07:00 → LGW 09:45 … 16:45 → LIS 19:30 (LIS e LGW no mesmo fuso). Da partida ao último calço 12 h 30; pausa 7 h; voo 5 h 30.
  const P = (o, x) => ({ date: '2026-12-07', kind: 'flight', report: '06:00', dep: '07:00', on: '19:30', end: '', sectors: 2, route: 'LIS LGW LIS', extra: x || null, ...o });
  const PZ = (on, off, i = 1, ap = 'LGW') => ({ pause: { i, ap, on, off } });
  const P7 = PZ('09:45', '16:45');
  const OMA = { splitAdminMin: null };      // como na app: o tempo que o Manual de Operações desconta da pausa não se sabe
  const dp = (form, more = OMA, duties = {}, pil = true) => day(form, { more, duties, isPilot: pil });
  const vd = (x) => [x.sim.verdict, x.sim.psv.result, x.sim.psv.max, x.sim.psv.maxHi || null];

  // ── o que se escreveu ──
  eq('pausa: num voo de um setor, ou sem rota, não se pergunta', [simPause(P({ route: 'LIS LGW' })), simPause(P({ route: '' })), simPause(P({ kind: 'standby_airport' }))], [null, null, null]);
  eq('pausa: por dizer é "Não"', (({ state, at, spots }) => ({ state, at, spots }))(simPause(P())), { state: 'no', at: 1, spots: [{ i: 1, ap: 'LGW', label: 'LGW' }] });
  eq('pausa: 7 h em LGW', (({ state, min, ap }) => [state, min, ap])(simPause(P({}, P7))), ['ok', 420, 'LGW']);
  eq('pausa: falta uma hora', [simPause(P({}, PZ('09:45', ''))).state, simPause(P({}, PZ('', ''))).state, simPause(P({}, PZ('09:45', '16:4'))).state], ['todo', 'todo', 'todo']);
  eq('pausa: as horas não cabem no voo', [PZ('06:30', '12:00'), PZ('09:45', '20:00'), PZ('16:45', '09:45'), PZ('07:00', '12:00'), PZ('12:00', '19:30')].map((x) => simPause(P({}, x)).state), ['misfit', 'misfit', 'misfit', 'misfit', 'misfit']);
  eq('pausa: menos de 3 h, 3 h, 9 h 59 e 10 h', [PZ('09:45', '12:44'), PZ('09:45', '12:45'), PZ('08:30', '18:29'), PZ('08:30', '18:30')].map((x) => simPause(P({}, x)).state), ['short', 'ok', 'ok', 'rest']);
  eq('pausa: só há um sítio → é esse, mesmo que a rota mude de aeroporto', simPause(P({ route: 'LIS OPO LIS' }, P7)).ap, 'OPO');
  const R4 = { route: 'LIS OPO LIS OPO LIS', sectors: 4 };
  eq('pausa: com vários sítios pergunta-se onde, e o mesmo aeroporto duas vezes distingue-se', simPause(P(R4)).spots.map((z) => z.label), ['OPO', 'LIS', 'OPO (2.ª vez)']);
  eq('… em inglês', simPause(P(R4), 'en').spots.map((z) => z.label), ['OPO', 'LIS', 'OPO (2nd time)']);
  eq('… sem dizer onde, falta', [simPause(P(R4, PZ('09:45', '16:45', null, null))).state, simPause(P(R4, PZ('09:45', '16:45', 1, 'FNC'))).state, simPause(P(R4, PZ('09:45', '16:45', 3, 'OPO'))).state], ['todo', 'todo', 'ok']);
  eq('pausa: a passar a meia-noite', (({ state, min }) => [state, min])(simPause(P({ report: '20:00', dep: '21:00', on: '05:00' }, PZ('22:30', '02:30')))), ['ok', 240]);
  eq('pausa: as horas são as do aeroporto da pausa (MAD, 1 h a mais)', (({ state, min }) => [state, min])(simPause(P({ route: 'LIS MAD LIS' }, PZ('09:20', '16:20')))), ['ok', 420]);
  eq('… e o que não cabe vê-se nesse fuso (LIS 07:00 → MAD 07:50 não é antes)', [simPause(P({ route: 'LIS MAD LIS' }, PZ('07:50', '12:00'))).state, simPause(P({ route: 'LIS MAD LIS' }, PZ('09:20', '20:20'))).state, simPause(P({ route: 'LIS MAD LIS' }, PZ('09:20', '20:40'))).state], ['misfit', 'rest', 'misfit']);
  eq('pausa: um aeroporto que a app não conhece conta pelo relógio', [simPause(P({ route: 'LIS QQQ LIS' }, P7)).state, simPause(P({ route: 'LIS QQQ LIS' }, PZ('06:30', '12:00'))).state], ['ok', 'misfit']);

  // ── o serviço que o motor recebe: as pernas com o que se sabe ──
  const D7 = simDutyOf(P({}, { ...P7, accommodation: true }), { base: 'LIS' });
  eq('as pernas levam as quatro horas', D7.legs, [{ dep: 'LIS', arr: 'LGW', off: '07:00', on: '09:45' }, { dep: 'LGW', arr: 'LIS', off: '16:45', on: '19:30' }]);
  eq('… e o voo é o que sobra (105(13): sem o tempo em terra)', [D7.flight_minutes, D7.accommodation, 'pause' in D7], [330, true, false]);
  eq('com 4 setores as horas do meio ficam por saber', simDutyOf(P(R4, PZ('11:00', '15:00', 2, 'LIS')), { base: 'LIS' }).legs.map((g) => [g.off, g.on]), [['07:00', null], [null, '11:00'], ['15:00', null], [null, '19:30']]);
  eq('uma pausa por acabar, ou que não cabe, não chega ao motor', [simDutyOf(P({}, { ...PZ('09:45', ''), accommodation: true }), { base: 'LIS' }), simDutyOf(P({}, PZ('06:30', '12:00')), { base: 'LIS' })].map((d) => [d.legs, d.accommodation, d.flight_minutes]), [[null, false, 750], [null, false, 750]]);

  // ── o veredicto ──
  eq('sem pausa: acima (13 h 30 de 13 h)', vd(dp(P())), ['bad', '13:30', '13:00', null]);
  eq('pausa de 7 h com quarto: incerto, entre 13 h e 16 h 15 (falta o tempo do Manual de Operações)', vd(dp(P({}, { ...P7, accommodation: true }))), ['unc', '13:30', '13:00', '16:15']);
  eq('… sabendo-se esse tempo, dentro', dp(P({}, { ...P7, accommodation: true }), {}).sim.verdict, 'ok');
  eq('… sem alojamento, não prolonga: acima', vd(dp(P({}, { ...P7, accommodation: 'none' }))), ['bad', '13:30', '13:00', null]);
  eq('… por dizer o alojamento: incerto', dp(P({}, P7), {}).sim.verdict, 'unc');
  eq('menos de 3 h: o máximo não muda (220(a))', vd(dp(P({}, { ...PZ('09:45', '12:30'), accommodation: true }))), ['bad', '13:30', '13:00', null]);
  // igual às pernas escritas uma a uma (o que os Pormenores davam), nos dois lados e com o Manual conhecido ou não
  const legsOf = (d, fm) => ({ legs: d.legs, flight_minutes: fm });
  const res = (x) => [x.sim.verdict, x.sim.psv.result, x.sim.psv.max, x.sim.psv.maxHi || null, x.sim.servico28, x.sim.voo28, x.sim.issues.map((i) => [i.level, i.type]), x.sim.rest.need && x.sim.rest.need.requiredMin, x.sim.fatigue && x.sim.fatigue.score];
  for (const [n, more] of [['Manual por saber', OMA], ['Manual conhecido', {}]]) for (const pil of [true, false]) for (const acc of [true, 'basic', 'none', false]) {
    eq(`pausa = pernas escritas (${n}, ${pil ? 'piloto' : 'cabine'}, ${acc})`, res(dp(P({}, { ...P7, accommodation: acc }), more, {}, pil)), res(dp(P({}, { ...legsOf(D7, 330), accommodation: acc }), more, {}, pil)));
  }
  // 10 h ou mais em terra já podem ser um repouso (ORO.FTL.105(6)): o PSV fica incerto, e diz-se porquê — não são "as horas da escala"
  const R10 = dp(P({}, PZ('08:30', '18:30')));
  eq('10 h em terra: incerto', R10.sim.verdict, 'unc');
  const WHY10 = 'com 10 h ou mais em terra, a pausa pode ser um repouso entre dois serviços (ORO.FTL.105(6))';
  eq('… com o motivo certo, na folha', seqDayCards(R10, { postFlightMin: 30 }).verdict.sub, WHY10);
  eq('… e na linha do dia', seqCards(simSequence([{ id: 'c', form: P({}, PZ('08:30', '18:30')) }], { duties: {}, dayLog: {}, base: 'LIS', ctx: { ...CCTX, isPilot: true, ...OMA } }), { postFlightMin: 30 }).rows[0].card.sub, '06:00 → 20:00 · incerto: a pausa pode ser um repouso');

  // ── as horas de voo: o que se sabe, e o que se escreve ──
  const HV14 = roster(14);   // 98 h de voo nos 27 dias antes de 19/11
  const F = (o, x) => ({ ...FORM, extra: x || null, ...o });
  const dv = (form) => simSequence([{ id: 'v', form }], { duties: HV14, dayLog: {}, base: 'LIS', ctx: { ...CCTX, isPilot: true } }).days[0];
  eq('2 setores sem as horas de voo: incerto (98 h a 102 h 20 de 100 h)', dv(F()).sim.verdict, 'unc');
  eq('com 1 h 50 escritas: dentro, e é o que conta', [dv(F({}, { flight_minutes: 110 })).sim.verdict, dv(F({}, { flight_minutes: 110 })).duty.flight_minutes], ['ok', 110]);
  eq('com 2 h 10: acima (certo)', dv(F({}, { flight_minutes: 130 })).sim.verdict, 'bad');
  eq('um setor com a partida: sabe-se (1 h 30, da partida ao calço)', [dv(F({ route: 'LIS FNC', sectors: 1, on: '08:30' })).sim.verdict, dv(F({ route: 'LIS FNC', sectors: 1, on: '08:30' })).duty.flight_minutes], ['ok', 90]);
  eq('… sem a partida, não', dv(F({ route: 'LIS FNC', sectors: 1, on: '08:30', dep: '' })).sim.verdict, 'unc');
  eq('2 setores com a pausa: sabe-se (4 h 20 − 3 h)', [dv(F({}, PZ('07:40', '10:40', 1, 'FNC'))).sim.verdict, dv(F({}, PZ('07:40', '10:40', 1, 'FNC'))).duty.flight_minutes], ['ok', 80]);
  eq('mais voo do que cabe não conta', [dv(F({}, { flight_minutes: 300 })).duty.flight_minutes, dv(F({}, { flight_minutes: 300 })).sim.verdict], [260, 'unc']);
  const lim = (x) => seqCards({ days: [x], verdict: x.sim.verdict }, { postFlightMin: 30 }).result.find((c) => c.id === 'lim');
  eq('sem elas, a nota diz onde se escrevem', lim(dv(F())).note, 'O voo deste serviço vai até 4 h 20 (da partida ao último calço, com o tempo em terra). Escreve as horas de voo na folha do dia para a conta certa.');
  eq('… escritas, não há nota', lim(dv(F({}, { flight_minutes: 110 }))).note, undefined);

  // ── os dois campos na folha ──
  const hrs = (form, o) => simHours(form, { postFlightMin: 30, ...(o || {}) });
  eq('os campos só aparecem com o último calço', [hrs(P({ on: '' })), hrs(P({ kind: 'training', end: '18:00' }))], [{ fly: null, end: null }, { fly: null, end: null }]);
  eq('num setor só, basta o fim', hrs(P({ route: 'LIS LGW', on: '09:45' })), { fly: null, end: { value: '10:15', own: false, error: null } });
  eq('2 setores: as horas de voo por indicar e o fim pelo perfil', hrs(P()), { fly: { value: '', fixed: false, error: null }, end: { value: '20:00', own: false, error: null } });
  eq('… com a pausa já se sabem', hrs(P({}, P7)).fly, { value: '5 h 30', fixed: true, error: null });
  eq('… escritas', hrs(P({}, { flight_minutes: 330 })).fly, { value: '5 h 30', fixed: false, error: null });
  eq('… a mais: diz quanto cabe', hrs(P({}, { flight_minutes: 800 })).fly, { value: '13 h 20', fixed: false, error: 'Da partida ao último calço são 12 h 30.' });
  eq('… com uma pausa num voo de 4 setores', hrs(P(R4, { ...PZ('11:00', '15:00', 2, 'LIS'), flight_minutes: 600 })).fly.error, 'Da partida ao último calço, sem a pausa, são 8 h 30.');
  eq('… sem a hora da partida', hrs(P({ dep: '' }, { flight_minutes: 840 })).fly.error, 'Do report ao último calço são 13 h 30.');
  eq('… em inglês', hrs(P({}, { flight_minutes: 800 }), { lang: 'en' }).fly.error, 'From departure to last on-block is 12 h 30.');
  eq('o fim escrito', hrs(P({}, { signOff: '20:45' })).end, { value: '20:45', own: true, error: null });
  eq('… antes do último calço: não conta, e diz-se', hrs(P({}, { signOff: '19:00' })).end, { value: '19:00', own: true, error: 'Tem de ser depois do último calço (19:30).' });
  eq('… o motor recebe-o só se for possível', [simDutyOf(P({}, { signOff: '20:45' }), { base: 'LIS' }).signOff, simDutyOf(P({}, { signOff: '19:00' }), { base: 'LIS' }).signOff], ['20:45', null]);
  eq('… e o serviço acaba nessa hora (14 h 45 em vez de 14 h)', [dp(P()).sim.servico28, dp(P({}, { signOff: '20:45' })).sim.servico28], [14, 14.75]);
  eq('sem horas de fim no perfil, o fim é o último calço', simHours(P(), {}).end.value, '19:30');

  // ── o que se escreveu e já não vale ──
  const all = { ...P7, accommodation: true, flight_minutes: 330, signOff: '20:45', special: HOME8 };
  eq('mudar o último calço tira o fim escrito; o resto está à vista e fica', simWithField(P({}, all), 'on', '20:00').extra, (({ signOff, ...r }) => r)(all));
  eq('mudar o report, a partida ou a rota não tira nada', ['report', 'dep', 'route'].map((k) => simWithField(P({}, all), k, 'x').extra), [all, all, all]);
  eq('mudar o tipo tira tudo menos os casos do voo', simWithField(P({}, all), 'kind', 'standby_airport').extra, { special: HOME8 });

  // ── a pausa como caso da folha ──
  const pc = (form, o = {}) => { const x = dp(form, o.more || OMA, {}, o.isPilot !== false); return simCases(x, { isPilot: o.isPilot !== false, lang: o.lang || 'pt', ctx: { ...CCTX, ...(o.more || OMA), isPilot: o.isPilot !== false, date: form.date, duties: x.duty ? { [form.date]: x.duty } : {} } }).find((c) => c.id === 'pause'); };
  const shown = (c) => { const v = Object.fromEntries(c.fields.map((q) => [q.key, q.value])); return c.fields.filter((q) => !q.showIf || q.showIf(v)).map((q) => q.key); };
  eq('a pausa vem primeiro, e só com um sítio onde a fazer', [simCases(dp(P()), { isPilot: true, ctx: CCTX }).map((c) => c.id), casesOf(P({ route: '' })).map((c) => c.id)[0]], [['pause', 'preStandby', 'delayed', 'augmented', 'discretion'], 'preStandby']);
  eq('fechada em "Não": só a pergunta', [pc(P()).value, pc(P()).on, shown(pc(P()))], ['Não', false, ['yes']]);
  eq('"Sim" pede as horas e o alojamento', [pc(P()).apply({ yes: true }, 'yes'), shown(pc(P({}, PZ('', '')))), pc(P({}, PZ('', ''))).value], [{ pause: { i: 1, ap: 'LGW', on: '', off: '' } }, ['yes', 'on', 'off', 'acc'], 'Por indicar']);
  eq('… e com vários sítios, onde', [pc(P(R4)).apply({ yes: true }, 'yes'), shown(pc(P(R4, PZ('', '', null, null))))], [{ pause: { i: null, ap: null, on: '', off: '' } }, ['yes', 'where', 'on', 'off', 'acc']]);
  eq('escolher o sítio', pc(P(R4, PZ('11:00', '', null, null))).apply({ where: 2 }, 'where'), { pause: { i: 2, ap: 'LIS', on: '11:00', off: '' } });
  eq('escrever uma hora', [pc(P({}, PZ('', ''))).apply({ on: '09:45' }, 'on'), pc(P({}, PZ('', ''))).valid({ on: '09:4' }, 'on'), pc(P({}, PZ('', ''))).valid({ on: '09:45', off: '' }, 'on')], [{ pause: { i: 1, ap: 'LGW', on: '09:45', off: '' } }, false, true]);
  eq('o alojamento', pc(P({}, P7)).apply({ acc: 'basic' }, 'acc'), { accommodation: 'basic' });
  eq('"Não" tira a pausa e o alojamento', pc(P({}, { ...P7, accommodation: true })).apply({ yes: false }, 'yes'), { pause: null, accommodation: false });
  eq('fechada, lê-se a pausa e o alojamento', [pc(P({}, P7)).value, pc(P({}, { ...P7, accommodation: true })).value, pc(P({}, { ...P7, accommodation: 'basic' }), { lang: 'en' }).value], ['7 h em LGW', '7 h em LGW · quarto', '7 h in LGW · lounge']);
  eq('… e quando as horas não cabem', pc(P({}, PZ('06:30', '12:00'))).value, 'Por acertar');
  // as frases
  const note = (x, o) => pc(P({}, x), o).note;
  eq('frase: por indicar', note(PZ('', '')), 'Com quarto ou sala, uma pausa de 3 h ou mais pode subir o máximo (CS FTL.1.220).');
  eq('frase: falta o alojamento', note(P7), 'O máximo depende do alojamento que a companhia deu na pausa (CS FTL.1.220).');
  eq('frase: com quarto, as duas pontas e o que falta', note({ ...P7, accommodation: true }), 'O máximo fica entre 13 h e 16 h 15: falta o tempo que o Manual de Operações desconta da pausa (CS FTL.1.220).');
  eq('frase: sabendo-se o Manual', note({ ...P7, accommodation: true }, { more: {} }), 'O máximo sobe de 13 h para 16 h 15: conta metade da pausa, sem o tempo que o Manual de Operações desconta (CS FTL.1.220).');
  eq('frase: sem alojamento', note({ ...P7, accommodation: 'none' }), 'O máximo fica nas 13 h: sem alojamento, a pausa não o prolonga (CS FTL.1.220).');
  eq('frase: menos de 3 h', note(PZ('09:45', '12:30')), 'Com menos de 3 h em terra, a pausa não muda o máximo (CS FTL.1.220).');
  eq('frase: 10 h ou mais', note(PZ('08:30', '18:30')), 'Com 10 h ou mais em terra, a pausa pode ser um repouso entre dois serviços (ORO.FTL.105(6)).');
  eq('frase: não cabe', note(PZ('06:30', '12:00')), 'Estas horas não cabem entre a partida (07:00) e o último calço (19:30).');
  eq('frase: não cabe, noutro fuso', pc(P({ route: 'LIS MAD LIS' }, PZ('07:50', '12:00'))).note, 'Estas horas não cabem entre a partida (07:00) e o último calço (19:30). São as horas de MAD.');

  // ── em terra: o alojamento do standby no aeroporto e a noite fora ──
  const G = (kind, x) => ({ date: '2026-12-07', kind, report: '06:00', dep: '', on: '', end: '20:00', sectors: 0, route: '', extra: x || null });
  eq('em terra: que perguntas em cada tipo', ['standby_airport', 'positioning', 'training', 'standby_home', 'reserve', 'office', 'flight', 'folga'].map((k) => simGround(G(k)).map((q) => q.id)), [['room', 'away'], ['away'], ['away'], [], [], [], [], []]);
  eq('… o que se escreve', simGround(G('standby_airport')).map((q) => [q.value, q.apply(true)]), [[false, { accommodation: true }], [false, { nightStop: true }]]);
  eq('… chega ao motor (14 h de standby no aeroporto: sem quarto passa, com ele não)', [dp(G('standby_airport')).sim.verdict, dp(G('standby_airport', { accommodation: true })).sim.verdict, simDutyOf(G('training', { nightStop: true }), { base: 'LIS' }).nightStop], ['bad', 'ok', true]);
  eq('num voo a noite fora é a da rota', [simDutyOf(P({}, { nightStop: true }), { base: 'LIS' }).nightStop, simDutyOf(P({ route: 'LIS LGW' }), { base: 'LIS' }).nightStop], [false, true]);

  // ── O SINAL (A): uma frase no cartão do dia, com a folha fechada ──
  const sg = (form, lang) => simSignal(form, lang);
  eq('sinal: um dia simples não tem', [sg(P()), sg(CF()), sg(G('training')), sg(P({ kind: 'folga' }, all))], [null, null, null, null]);
  eq('sinal: standby', [sg(CF({}, HOME8)), sg(CF({}, { preStandby: { type: 'airport', standbyH: 5 } })), sg(CF({}, HOME8), 'en')], ['8 h de standby em casa antes', '5 h de standby no aeroporto antes', '8 h of standby at home before']);
  eq('sinal: a pausa', [sg(P({}, { ...P7, accommodation: true })), sg(P({}, { ...P7, accommodation: 'basic' })), sg(P({}, { ...P7, accommodation: 'none' })), sg(P({}, P7)), sg(P({}, { ...P7, accommodation: true }), 'en')], ['Pausa de 7 h em LGW, com quarto', 'Pausa de 7 h em LGW, com sala', 'Pausa de 7 h em LGW, sem alojamento', 'Pausa de 7 h em LGW', '7 h break in LGW, with a room']);
  eq('sinal: uma pausa por acabar ou de menos de 3 h não se diz', [sg(P({}, PZ('09:45', ''))), sg(P({}, PZ('06:30', '12:00'))), sg(P({}, PZ('09:45', '12:30')))], [null, null, null]);
  eq('sinal: vários', sg(CF({}, { ...HOME8, delayedFrom: '12:30', plannedExt: true, discretion: true })), '8 h de standby em casa antes · report adiado · prolongamento planeado · discrição do comandante');
  eq('sinal: a tripulação reforçada', sg(CF({}, { augmented: { restClass: 'c1', additionalCrew: 1 } })), 'Tripulação reforçada');
  eq('sinal: em terra', [sg(G('standby_airport', { accommodation: true, nightStop: true })), sg(G('training', { nightStop: true }), 'en')], ['Com quarto ou sala para descansar · dormes fora a seguir', 'You sleep away afterwards']);
  const rowOf = (form, lang = 'pt') => seqCards(simSequence([{ id: 'c', form }], { duties: {}, dayLog: {}, base: 'LIS', lang, ctx: { ...CCTX, isPilot: true, ...OMA } }), { postFlightMin: 30, lang }).rows[0].card;
  eq('no cartão do dia', [rowOf(CF({}, HOME8)).sign, rowOf(P()).sign, rowOf(P({ on: '' }, P7)).sign], ['8 h de standby em casa antes', null, null]);
  eq('a discrição que já se diz na linha do limite não se repete', [rowOf(CF({}, { ...HOME8, discretion: true })).sub, rowOf(CF({}, { ...HOME8, discretion: true })).sign], ['15:00 → 00:40 (+1) · com a discrição', '8 h de standby em casa antes']);

  // ── os textos que se cortavam ──
  const GAP = { '2026-12-09': { kind: 'flight', route: 'LIS-OPO-LIS', report: '08:00', dep: '09:00', arr: '12:00', signOff: '12:30', sectors: 2 } };
  const gapRow = (lang) => seqCards(simSequence([{ id: 'c', form: P({ route: 'LIS LGW', on: '09:45', sectors: 1 }) }], { duties: GAP, dayLog: {}, base: 'LIS', lang, ctx: { ...CCTX, isPilot: true, ...OMA } }), { postFlightMin: 30, lang });
  eq('na linha do dia, curto: acaba fora e o seguinte parte da base', [gapRow('pt').rows[0].card.sub, gapRow('en').rows[0].card.sub], ['06:00 → 10:15 · incerto: falta um posicionamento?', '06:00 → 10:15 · uncertain: a positioning missing?']);
  eq('um motivo sem forma curta tem espaço para se ler no cartão', [rowOf(P()).subLines, rowOf(P({ route: 'LIS OPO LIS OPO LIS', sectors: 4 })).subLines], [4, 4]);
  eq('em inglês, o sinal e o euro não se separam', seqCards(TWOFRI, { lang: 'en', postFlightMin: 30, money: seqMoney(TWOFRI.days, moneyOf) }).result.find((c) => c.id === 'money').sub, 'Fri\u00a020\u00a0+\u2060€154.51 · Fri\u00a027\u00a0+\u2060€154.51');
  eq('… por extenso em cima', /parte de LIS — falta um posicionamento na escala\?$/.test(gapRow('pt').top.sub), true);
  eq('o título de um dia com muitos setores lê-se todo', [rowOf(P({ route: 'LIS OPO LIS FNC LIS OPO LIS FNC LIS', sectors: 8 })).titleLines, rowOf(P()).titleLines], [3, undefined]);
  const U = dp(P({}, { ...P7, accommodation: true }));
  eq('o motivo do "Incerto" lê-se todo', [seqDayCards(U, { postFlightMin: 30 }).verdict.sub, seqDayCards(U, { postFlightMin: 30 }).verdict.subLines], ['falta saber o tempo de pré-voo, pós-voo e deslocação que o Manual de Operações desconta da pausa (CS FTL.1.220(b))', 8]);
  eq('na linha do dia, curto: as duas pontas do máximo', [rowOf(P({}, { ...P7, accommodation: true })).sub, rowOf(P({}, { ...P7, accommodation: true }), 'en').sub], ['06:00 → 20:00 · incerto: máximo entre 13 h e 16 h 15', '06:00 → 20:00 · uncertain: maximum between 13 h and 16 h 15']);
}

console.log(`folha da simulação — ${ok} passou, ${fail} falhou (${ok + fail} asserções)`);
if (fail) process.exit(1);
