/*
 * Golden das NOTIFICAÇÕES (data/notifications.js) — PURO, sem rede nem React.
 * A janela C1 (design/janelas-c.html, 2026-11-13) pinta o quadradinho de cada notificação pelo mapa das cores B (design-system §14):
 *   level 'alert' (laranja "!", olhar) · 'stop' (vermelho "✕", parar) · null (neutro, informação).
 * Regras trancadas: a escala mudou = olhar · um documento caducado = parar, a caducar = informação (a data está no texto; não
 * impede ninguém de voar hoje) · um limite FTL ultrapassado = parar, a aproximar-se = olhar · o mês fechado e o acordo = informação.
 * O nível vem dos DADOS (nunca de procurar palavras no texto, que muda com a língua).
 * Executar:  node scripts/notifications.test.js   (ou: npm run test:notifications)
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
const { buildNotifications, notifRoute } = require(path.resolve('data/notifications.js'));

let ok = 0, fail = 0;
const eq = (label, got, exp) => {
  const g = JSON.stringify(got), e = JSON.stringify(exp);
  if (g === e) ok++; else { fail++; console.log(`✗ ${label}\n    tem:    ${g}\n    devia:  ${e}`); }
};
const isoIn = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const levelOf = (list, prefix) => { const n = list.find((x) => x.id.startsWith(prefix)); return n ? n.level : 'em falta'; };

// ── a escala mudou → olhar ──
const rc = { counts: { total: 2, changed: 1, added: 1 }, changed: [{ date: '2026-11-14', before: { route: 'LIS-OPO' }, after: { route: 'LIS-LGW' } }], added: [{ date: '2026-11-18', after: { route: 'LIS-OPO-LIS', sectors: 2 } }] };
for (const lang of ['pt', 'en']) {
  const L = buildNotifications({}, lang, { rosterChanges: rc });
  eq(`${lang}: a escala mudou = olhar`, levelOf(L, 'roster:'), 'alert');
  eq(`${lang}: os dias da escala vêm por ordem`, L[0].days.map((d) => [d.date, d.status]), [['2026-11-14', 'changed'], ['2026-11-18', 'added']]);
}

// ── validades: caducado → parar; a caducar → informação; tudo válido → nada ──
for (const lang of ['pt', 'en']) {
  eq(`${lang}: documento caducado = parar`, levelOf(buildNotifications({}, lang, { validities: [{ type: 'medical', expiry: isoIn(-3) }] }), 'docs:'), 'stop');
  eq(`${lang}: documento a caducar = informação`, levelOf(buildNotifications({}, lang, { validities: [{ type: 'medical', expiry: isoIn(6) }] }), 'docs:'), null);
  eq(`${lang}: um caducado e um a caducar = parar (o pior)`, levelOf(buildNotifications({}, lang, { validities: [{ type: 'medical', expiry: isoIn(6) }, { type: 'sep', expiry: isoIn(-1) }] }), 'docs:'), 'stop');
  eq(`${lang}: tudo válido = sem notificação`, buildNotifications({}, lang, { validities: [{ type: 'medical', expiry: isoIn(200) }] }).length, 0);
}

// ── o mês fechado e o acordo atualizado → informação ──
eq('mês fechado = informação', levelOf(buildNotifications({}, 'pt', { monthSummary: { ym: '2026-10', label: 'Outubro 2026', flightHm: '62:10', totalEur: '1234,56 €' } }), 'month:'), null);
eq('acordo atualizado = informação', levelOf(buildNotifications({}, 'pt', { aeInfo: { aeId: 'ezy-spac', lastFrom: isoIn(-10) } }), 'ae:'), null);

// ── um código que a app não conhece (2026-12-24): o sino di-lo, com as palavras do Início; é incerto, por isso neutro ──
const C1 = [{ iso: '2026-12-25', iso0: '2026-12-25', code: 'SBYX', start: '06:00', end: '14:00' }];
const C3 = [...C1, { iso: '2026-12-27', iso0: '2026-12-27', code: 'QQ', start: null, end: null }, { iso: '2026-12-28', iso0: '2026-12-28', code: 'ADX', start: '10:00', end: '12:00' }, { iso: '2026-12-30', iso0: '2026-12-30', code: 'ZZT', start: '10:00', end: '12:00' }];
const pick = (list, p) => { const n = list.find((x) => x.id.startsWith(p)); return n ? [n.id, n.level, n.action, n.iso || null, n.title, n.body] : null; };
eq('um código: o dia e as horas, e toca-se para o ver', pick(buildNotifications({}, 'pt', { codes: C1 }), 'codes:'),
  ['codes:SBYX@2026-12-25', null, 'codes', '2026-12-25', 'Código novo · SBYX', '25 de dezembro · 06:00–14:00. Pode ser um serviço. Toca para ver o dia.']);
eq('vários: os três primeiros e quantos mais', pick(buildNotifications({}, 'pt', { codes: C3 }), 'codes:').slice(3),
  ['2026-12-25', '4 códigos novos', 'SBYX a 25 de dezembro · QQ a 27 de dezembro · ADX a 28 de dezembro · e mais 1. Podem ser serviços. Toca para ver o primeiro.']);
eq('em inglês', pick(buildNotifications({}, 'en', { codes: C1 }), 'codes:').slice(4), ['New code · SBYX', '25 December · 06:00–14:00. It may be a duty. Tap to see the day.']);
eq('um evento de três dias é um só', pick(buildNotifications({}, 'pt', { codes: ['25', '26', '27'].map((x) => ({ iso: `2026-12-${x}`, iso0: '2026-12-25', code: 'SBYX', start: '00:00', end: '00:00' })) }), 'codes:').slice(0, 1), ['codes:SBYX@2026-12-25']);
eq('um código que já não se conhece por novo não repete: o id só muda com o conjunto', [buildNotifications({}, 'pt', { codes: C1 })[0].id === buildNotifications({}, 'en', { codes: C1 })[0].id, buildNotifications({}, 'pt', { codes: [] }).length], [true, 0]);
eq('vem a seguir à escala que mudou', buildNotifications({}, 'pt', { rosterChanges: rc, codes: C1 }).map((n) => n.id.split(':')[0]), ['roster', 'codes']);
// o mês fechado não se dá por completo com um código por conhecer
const MS = { ym: '2026-11', label: 'Novembro 2026', flightHm: '62 h 10', totalEur: '1234,56 €' };
eq('mês fechado com um código: diz que pode faltar', buildNotifications({}, 'pt', { monthSummary: { ...MS, codes: [{ code: 'SBYX', days: ['2026-11-12'] }] } })[0].body,
  '62 h 10 de voo · 1234,56 €. A 12 de novembro a escala tem um código que a app não conhece (SBYX). Se for um serviço, falta aqui. Toca para ver o ano.');
eq('mês fechado sem códigos: como antes', buildNotifications({}, 'pt', { monthSummary: MS })[0].body, '62 h 10 de voo · 1234,56 €. Toca para ver o ano.');
// um limite que só passa com o que a escala não diz: incerto, nunca calado
{
  const W = (x) => ({ key: 'servico', id: '7d', days: 7, limit: 60, done: 50, doneMin: 3000, limitMin: 3600, over: false, ...x });
  const lim = (w, lang = 'pt') => pick(buildNotifications({}, lang, { windows: [w] }), 'ftl');
  eq('50 h certas, até 62 h com o código: limite incerto, neutro', lim(W({ uncertain: true, doneMaxMin: 3720, unkCodes: ['SBYX'] })),
    ['ftlunc:servico:7d:SBYX', null, 'stats', null, 'Limite incerto', 'Serviço 7d: 50/60 h, até 62 h se SBYX for um serviço. Toca para ver os números.']);
  eq('sem ser por um código: só até onde pode chegar', lim(W({ uncertain: true, doneMaxMin: 3720, unkCodes: [] }))[5], 'Serviço 7d: 50/60 h, até 62 h com o que a escala não diz. Toca para ver os números.');
  eq('56 h certas e incerto: um só aviso, o dos 90%, com o máximo', buildNotifications({}, 'pt', { windows: [W({ done: 56, doneMin: 3360, uncertain: true, doneMaxMin: 3720, unkCodes: ['SBYX'] })] }).map((n) => [n.id.split(':')[0], n.level, n.body]),
    [['ftl90', 'alert', 'Serviço 7d: 56/60 h, até 62 h se SBYX for um serviço. Toca para ver os números.']]);
  eq('abaixo dos 90% e certo: nada', lim(W({})), null);
}

// ═══ OS LEMBRETES (data/reminderPlan.js, 2026-12-24) ═══ o que se marca, e quando: véspera às 20:00; no próprio dia, 3 h antes
{
  const { dutyReminders, newCodesNotice } = require(path.resolve('data/reminderPlan.js'));
  const NOW1 = new Date(2026, 11, 23, 12, 0), today = '2026-12-23';
  const D = { '2026-12-25': { kind: 'flight', report_time: '14:00', block_on: '20:00', route: 'LIS-FNC-LIS' } };
  const at = (w) => `${String(w.getDate()).padStart(2, '0')}/${String(w.getMonth() + 1).padStart(2, '0')} ${String(w.getHours()).padStart(2, '0')}:${String(w.getMinutes()).padStart(2, '0')}`;
  const plan = (duties, codes, x = {}) => dutyReminders({ duties, codes, todayISO: today, now: NOW1, lang: 'pt', ...x }).map((r) => [at(r.when), r.title, r.body, r.data]);
  eq('um serviço: como antes', plan(D, []), [['24/12 20:00', 'Próximo serviço', 'Report 14:00 · LIS-FNC-LIS (25 dez).', { kind: 'report', iso: '2026-12-25' }]]);
  eq('um código antes do report: o lembrete di-lo', plan(D, C1)[0].slice(1, 3), ['Próximo serviço', 'Report 14:00 · LIS-FNC-LIS (25 dez). Antes disso, às 06:00, há um código que a app não conhece (SBYX).']);
  eq('um código depois', plan(D, [{ ...C1[0], start: '21:00', end: '23:00' }])[0][2], 'Report 14:00 · LIS-FNC-LIS (25 dez). Às 21:00 há também um código que a app não conhece (SBYX).');
  eq('um código sem horas no mesmo dia', plan(D, [{ ...C1[0], start: null, end: null }])[0][2], 'Report 14:00 · LIS-FNC-LIS (25 dez). Nesse dia há também um código que a app não conhece (SBYX).');
  eq('um dia só com um código tem o seu lembrete, e abre nesse dia', plan({}, C1), [['24/12 20:00', 'Código novo amanhã', 'SBYX · 06:00–14:00 (25 dez). A app não o conhece: vê na tua escala se é um serviço.', { kind: 'code', iso: '2026-12-25' }]]);
  eq('hoje, 3 h antes da hora do código', dutyReminders({ duties: {}, codes: [{ iso: today, iso0: today, code: 'SBYX', start: '18:00', end: '22:00' }], todayISO: today, now: NOW1 }).map((r) => [at(r.when), r.title]), [['23/12 15:00', 'Código novo hoje']]);
  eq('hoje, sem horas: não há hora para avisar', plan({}, [{ iso: today, iso0: today, code: 'QQ', start: null, end: null }]), []);
  eq('um evento de três dias: um lembrete, no primeiro', plan({}, ['25', '26', '27'].map((x) => ({ iso: `2026-12-${x}`, iso0: '2026-12-25', code: 'SBYX', start: '00:00', end: '00:00' }))).map((r) => r.slice(0, 3)), [['24/12 20:00', 'Código novo amanhã', 'SBYX · o dia todo (25 dez). A app não o conhece: vê na tua escala se é um serviço.']]);
  eq('dois códigos no mesmo dia: um só lembrete', plan({}, [C1[0], { ...C1[0], code: 'QQ', start: '16:00', end: '18:00' }]).map((r) => r.slice(1, 3)), [['2 códigos novos amanhã', 'SBYX · 06:00–14:00, QQ · 16:00–18:00 (25 dez). A app não os conhece: vê na tua escala se são serviços.']]);
  eq('o que já passou não se marca', plan({ [today]: { report_time: '13:00', route: 'LIS-OPO' } }, []), []);
  eq('por ordem, e no máximo 10 dias', (() => { const o = {}; for (let i = 24; i <= 31; i++) o[`2026-12-${i}`] = { report_time: '08:00', route: 'LIS-OPO' }; for (let i = 1; i <= 5; i++) o[`2027-01-0${i}`] = { report_time: '08:00' }; const r = plan(o, C1); return [r.length, r[0][0], r[9][0]]; })(), [10, '23/12 20:00', '01/01 20:00']);
  // a véspera é um dia do calendário: na noite em que a hora muda (28 para 29 de março de 2026), 24 horas antes caía dois dias antes
  eq('a véspera na noite da mudança da hora', dutyReminders({ duties: { '2026-03-30': { report_time: '00:30', route: 'LIS-FNC' } }, codes: [], todayISO: '2026-03-27', now: new Date(2026, 2, 27, 12) }).map((r) => at(r.when)), ['29/03 20:00']);
  eq('serviço apagado ou sem apresentação: sem lembrete', plan({ '2026-12-25': { report_time: '14:00', deleted: true }, '2026-12-26': { report_time: null, block_on: '12:00' } }, []), []);
  eq('em inglês', dutyReminders({ duties: D, codes: C1, todayISO: today, now: NOW1, lang: 'en' })[0].body, 'Report 14:00 · LIS-FNC-LIS (25 Dec). Before that, at 06:00, there is a code the app doesn’t know (SBYX).');
  // o aviso do momento em que um código aparece
  eq('apareceu um código', newCodesNotice(C1, 'pt'), { title: 'Código novo na escala', body: 'SBYX, a 25 de dezembro · 06:00–14:00. A app não o conhece: pode ser um serviço. Toca para ver.', data: { kind: 'code', iso: '2026-12-25' } });
  eq('apareceram vários', [newCodesNotice(C3, 'pt').title, newCodesNotice(C3, 'pt').body], ['4 códigos novos na escala', 'SBYX, QQ, ADX e mais 1. A app não os conhece: podem ser serviços. Toca para ver.']);
  eq('não apareceu nenhum', newCodesNotice([], 'pt'), null);
}

// ── sem nada → lista vazia (a janela diz "Não há notificações.") ──
eq('sem dados = lista vazia', buildNotifications({}, 'pt', {}).length, 0);

// ── tocar numa notificação do telemóvel leva ao sítio dela (o mapa da app, achado 1, 2026-11-16: "Escala alterada · Toca para
// rever" abria a app onde estava). O `data.kind` vem de data/reminders.js. ──
const NOW = 1763300000000;
eq('toque · a escala mudou → a revisão na Escala', notifRoute({ kind: 'roster' }, NOW), { root: 'Escala', screen: 'EscalaMain', params: { review: NOW } });
eq('toque · sincroniza a escala → a Escala', notifRoute({ kind: 'livesync' }, NOW), { root: 'Escala', screen: 'EscalaMain', params: null });
eq('toque · validade a expirar → as Validades (com o Perfil por baixo)', notifRoute({ kind: 'validity', type: 'medical' }, NOW), { root: 'Perfil', screen: 'Validades', params: null, initial: false });
eq('toque · próximo serviço → o Início', notifRoute({ kind: 'report', iso: '2026-11-20' }, NOW), { root: 'Início', screen: null, params: null });
eq('toque · acordar → o Início', notifRoute({ kind: 'wake', iso: '2026-11-20' }, NOW), { root: 'Início', screen: null, params: null });
eq('toque · um código novo → a Escala, nesse dia', notifRoute({ kind: 'code', iso: '2026-12-25' }, NOW), { root: 'Escala', screen: 'EscalaMain', params: { flashDuty: '2026-12-25', flashTs: NOW } });
eq('toque · um código sem dia → a Escala', notifRoute({ kind: 'code' }, NOW), { root: 'Escala', screen: 'EscalaMain', params: null });
eq('toque · desconhecida ou sem dados → fica onde está', [notifRoute({ kind: 'outra' }, NOW), notifRoute(null, NOW)], [null, null]);

// ═══ MARCAR E DESMARCAR (data/reminders.js, com um iPhone a fingir) ═══ a escala e os códigos mudam quase ao mesmo tempo: duas marcações seguidas
// não podem deixar avisos em duplicado, e desligar os lembretes a meio não pode deixar nenhum.
(async () => {
  const box = new Map(); let id = 0; const slow = () => new Promise((r) => setTimeout(r, 1));
  const fake = { setNotificationHandler() {}, cancelAllScheduledNotificationsAsync: async () => { await slow(); box.clear(); }, getAllScheduledNotificationsAsync: async () => { await slow(); return [...box.values()]; },
    cancelScheduledNotificationAsync: async (k) => { await slow(); box.delete(k); }, scheduleNotificationAsync: async (x) => { await slow(); const k = x.identifier || `n${++id}`; box.set(k, { identifier: k, ...x }); return k; } };
  const load = Module._load;
  Module._load = function (req, ...r) {
    if (req === 'react-native') return { Platform: { OS: 'ios' } };
    if (req === 'expo-constants') return { __esModule: true, default: { executionEnvironment: 'bare' } };
    if (req === 'expo-notifications') return fake;
    if (req === './secureStorage') return { __esModule: true, default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } };
    if (req === './ownPrompt') return { ownPrompt: (f) => f() };
    return load.call(this, req, ...r);
  };
  const { syncReminders, cancelAllReminders, notifyNewCodes } = require(path.resolve('data/reminders.js'));
  const day = isoIn(5), duties = { [isoIn(3)]: { report_time: '08:00', route: 'LIS-OPO' }, [day]: { report_time: '09:00', route: 'LIS-FNC' } };
  const codes = [{ iso: day, iso0: day, code: 'SBYX', start: '06:00', end: '08:00' }], bodies = () => [...box.values()].map((x) => x.content.body.replace(/ \(.*?\)\./, '')).sort();
  await Promise.all([syncReminders({ duties, codes: [], todayISO: isoIn(0) }), syncReminders({ duties, codes, todayISO: isoIn(0) })]);
  eq('duas marcações seguidas: ficam só as da última', bodies(), ['Report 08:00 · LIS-OPO', 'Report 09:00 · LIS-FNC Antes disso, às 06:00, há um código que a app não conhece (SBYX).']);
  await Promise.all([syncReminders({ duties, codes, todayISO: isoIn(0) }), cancelAllReminders()]);
  eq('desligar a meio não deixa nenhum', bodies(), []);
  await notifyNewCodes(codes, 'pt'); await notifyNewCodes([], 'pt');
  eq('um código novo avisa já, uma vez', [...box.values()].map((x) => [x.content.title, x.trigger, x.content.data.kind]), [['Código novo na escala', null, 'code']]);

console.log(`${fail ? '✗' : '✓'} notificações: ${ok} certos${fail ? `, ${fail} errados` : ''}`);
process.exit(fail ? 1 : 0);
})();
