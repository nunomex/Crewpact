/*
 * A FAMÍLIA: A CHEGADA AO VIVO (data/arrivalBoard.js) — PURO. A opção A de design/familia-3.html: um envio, sem lista de pessoas.
 *   Parte 1 — que voos se podem enviar hoje: os de hoje e o de ontem que ainda não aterrou; saem 1 h depois da chegada prevista.
 *   Parte 2 — o atraso que o Início já sabe entra na hora (nunca duas horas diferentes na mesma app).
 *   Parte 3 — os links a funcionar: 24 horas; o mesmo voo leva o mesmo link; sem nomes de ninguém.
 *   Parte 4 — o cartão do Perfil e a frase que segue com o link.
 * Executar:  node scripts/arrival.test.js   (ou: npm run test:arrival)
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
const A = require(path.resolve('data/arrivalBoard.js'));
const { shareCardFor } = require(path.resolve('data/shareLeg.js'));

let ok = 0, fail = 0;
const eq = (label, got, exp) => { const g = JSON.stringify(got), e = JSON.stringify(exp); if (g === e) ok++; else { fail++; console.log(`✗ ${label}: ${g} ≠ ${e}`); } };

// Dados inventados. Em dezembro, Lisboa e o Funchal estão em UTC.
const leg = (flightNo, dep, arr, off, on, x = {}) => ({ flightNo, dep, arr, off, on, ...x });
const svc = (iso, report, legs, x = {}) => ({ duty_date: iso, kind: 'flight', report_time: report, legs, ...x });
const T = '2026-12-23';
const day = svc(T, '09:05', [leg('EZY9905', 'LIS', 'FNC', '10:05', '11:55'), leg('EZY9906', 'FNC', 'LIS', '12:35', '14:15')]);
const sat = svc('2026-12-26', '07:00', [leg('EZY9909', 'LIS', 'OPO', '08:00', '09:00')]);
const z = (iso, hh) => Date.parse(`${iso}T${hh}:00Z`);
const B = (duties, hh = '09:41', x = {}) => A.arrivalBoard({ duties, shares: [], nowMs: z(x.iso || T, hh), todayISO: x.iso || T, lang: 'pt', ...x });
const D = (...l) => Object.fromEntries(l.map((d) => [d.duty_date, d]));

// ── Parte 1 — os voos de hoje ──
const a = B(D(day, sat));
eq('o topo é o último voo do dia', a.top, { what: 'Lisboa · aterras hoje às', giant: { l1: '14:15', unit: null }, facts: [{ v: '12:35', l: 'partida' }, { v: '1 h 40', l: 'de voo' }] });
eq('o voo grande', [a.main.hh, a.main.city, a.main.line, a.main.date, a.main.lg.flightNo], ['14:15', 'Lisboa', 'EZY9906 · FNC → LIS', T, 'EZY9906']);
eq('os outros voos de hoje', a.others.map((f) => [f.hh, f.city, f.line]), [['11:55', 'Funchal', 'EZY9905 · LIS → FNC']]);
eq('com voo não há frase nem próximo', [a.lead, a.next], [null, null]);
eq('em inglês', [B(D(day), '09:41', { lang: 'en' }).top.what, B(D(day), '09:41', { lang: 'en' }).main.city], ['Lisbon · you land today at', 'Lisbon']);
eq('12:54: o primeiro voo ainda se pode enviar', B(D(day), '12:54').others.length, 1);
eq('12:55, 1 h depois de chegar: o primeiro voo sai', B(D(day), '12:55').others.length, 0);
eq('14:15, à hora prevista: deixa de prometer', B(D(day), '14:15').top.what, 'Lisboa · chegada prevista às');
eq('15:14: ainda se pode enviar', !!B(D(day), '15:14').main, true);
const done = B(D(day, sat), '15:15');
eq('15:15: o dia acabou, fica o próximo', [done.main, done.top, done.lead], [null, null, 'Os voos de hoje já acabaram.']);
eq('o próximo voo', done.next, { day: '26', mon: 'dez', city: 'Porto', sub: 'EZY9909 · LIS → OPO · chegas às 09:00', when: 'sáb 26 dez às 09:00' });

const off = B(D(sat));
eq('sem voo hoje', [off.main, off.lead, off.next.city], [null, 'Hoje não tens voo. No dia, envias a chegada daqui.', 'Porto']);
// um código que a app não conhece (2026-12-24): pode ser um voo, por isso não se diz "hoje não tens voo"
const cod = (codes, d = {}, x = {}) => B(d, '09:41', { codes: codes.map((code) => ({ code })), ...x }).lead;
eq('hoje só com um código: não se diz que não há voo', [cod(['SBYX'], D(sat)), cod(['SBYX', 'ADX'], {}, { lang: 'en' })], ['A escala de hoje tem um código que a app não conhece (SBYX). Se for um voo, a app não consegue enviar a chegada.', 'Today’s roster has codes the app doesn’t know (SBYX, ADX). If one is a flight, the app can’t send the arrival.']);
eq('com um voo hoje, o código não muda nada', B(D(day), '09:41', { codes: [{ code: 'SBYX' }] }).lead, null);
eq('sem voos na escala', [B({}).lead, B({}).next], ['Quando a escala tiver um voo, envias a chegada daqui.', null]);
eq('uma folga ou um curso não é voo', B(D({ duty_date: T, kind: 'off' }, sat)).lead, 'Hoje não tens voo. No dia, envias a chegada daqui.');
eq('um dia apagado não conta', B(D({ ...day, deleted: true })).main, null);
eq('sem o número do voo não há chegada ao vivo, e diz-se porquê', B(D(svc(T, '09:05', [leg('', 'LIS', 'FNC', '10:05', '11:55')]))).lead, 'Falta na escala o número ou a hora de chegada do voo de hoje. Sem isso não há chegada ao vivo.');
eq('sem a hora de chegada, o mesmo', !!B(D(svc(T, '09:05', [leg('EZY1', 'LIS', 'FNC', '10:05', '')]))).lead.startsWith('Falta na escala'), true);
eq('sem pernas: o número e a rota do serviço', B(D({ duty_date: T, kind: 'flight', report_time: '09:05', flightNo: 'EZY 9905', route: 'LIS-FNC', block_off: '10:05', block_on: '11:55' })).main.line, 'EZY9905 · LIS → FNC');
eq('um aeroporto sem nome em português: o código', B(D(svc(T, '09:05', [leg('EZY1', 'LIS', 'GOT', '10:05', '15:00')]))).main.city, 'GOT');

// Dois serviços no mesmo dia: primeiro o que ainda não acabou.
const two = { ...svc(T, '06:00', [leg('EZY1', 'LIS', 'OPO', '07:00', '08:00'), leg('EZY2', 'OPO', 'LIS', '08:40', '09:35')]), extra: [svc(T, '19:00', [leg('EZY3', 'LIS', 'FNC', '20:00', '21:50')])] };
eq('de manhã manda o primeiro serviço', [B(D(two), '08:10').main.lg.flightNo, B(D(two), '08:10').others.map((f) => f.lg.flightNo)], ['EZY2', ['EZY1', 'EZY3']]);
eq('à tarde manda o segundo', [B(D(two), '15:00').main.lg.flightNo, B(D(two), '15:00').others.length], ['EZY3', 0]);

// Depois da meia-noite.
const late = svc('2026-12-22', '20:00', [leg('EZY7', 'LIS', 'FNC', '20:50', '22:40'), leg('EZY8', 'FNC', 'LIS', '23:20', '01:00')]);
eq('na véspera à noite: aterras amanhã', B(D(late), '22:00', { iso: '2026-12-22' }).top.what, 'Lisboa · aterras amanhã às');
eq('00:20: o voo de ontem ainda é o que se envia', [B(D(late, day), '00:20').top.what, B(D(late, day), '00:20').main.date, B(D(late, day), '00:20').others.map((f) => f.lg.flightNo)], ['Lisboa · aterras hoje às', '2026-12-22', ['EZY9905', 'EZY9906']]);
eq('02:00: já é o de hoje', B(D(late, day), '02:00').main.lg.flightNo, 'EZY9906');
// Fusos: a hora é a do destino, a duração é a real.
const gva = B(D(svc(T, '09:05', [leg('EZY5', 'LIS', 'GVA', '10:05', '13:35')])));
eq('Lisboa–Genebra: 2 h 30 de voo, chega às 13:35 de lá', [gva.top.giant.l1, gva.top.facts[1].v], ['13:35', '2 h 30']);
eq('13:34 em Genebra são 12:34 em Lisboa: ainda não aterrou', B(D(svc(T, '09:05', [leg('EZY5', 'LIS', 'GVA', '10:05', '13:35')])), '12:34').top.what, 'Genebra · aterras hoje às');

// ── Parte 2 — o atraso ──
const hold = { iso: T, endMs: z(T, '14:15'), lateMin: 65 };
const h = B(D(day), '09:41', { hold });
eq('com atraso: a hora nova, e a que estava', h.top, { what: 'Lisboa · com o atraso, hoje às', giant: { l1: '15:20', unit: null }, facts: [{ v: '14:15', l: 'previsto', tone: 'was' }, { v: '12:35', l: 'partida' }] });
eq('o cartão também', [h.main.hh, h.main.lateMin, h.others[0].hh, h.others[0].lateMin], ['15:20', 65, '11:55', 0]);
eq('16:19: ainda se pode enviar', !!B(D(day), '16:19', { hold }).main, true);
eq('16:20: acabou', B(D(day), '16:20', { hold }).main, null);
eq('o atraso de outro dia não conta', B(D(day), '09:41', { hold: { ...hold, iso: '2026-12-22' } }).main.hh, '14:15');
eq('a escala já trouxe a hora real: o atraso guardado não conta', B(D(day), '09:41', { hold: { ...hold, endMs: z(T, '14:40') } }).main.hh, '14:15');
eq('o atraso passa a meia-noite', B(D(svc(T, '20:00', [leg('EZY7', 'FNC', 'LIS', '21:50', '23:30')])), '21:00', { hold: { iso: T, endMs: z(T, '23:30'), lateMin: 50 } }).top.what, 'Lisboa · com o atraso, amanhã às');
const c = shareCardFor(day.legs[1], T, { todayISO: T, nowMin: 600, lateMin: 65, lang: 'pt' });
eq('a imagem leva a hora nova e a que estava', [c.arrTime, c.lateFrom, c.duration], ['15:20', '14:15', '1 h 40']);
eq('sem atraso, a da escala', [shareCardFor(day.legs[1], T, { todayISO: T, nowMin: 600 }).arrTime, shareCardFor(day.legs[1], T, { todayISO: T, nowMin: 600 }).lateFrom], ['14:15', null]);

// A pílula da imagem diz só o que se sabe: o voo que passa a meia-noite não "aterrou" ainda no ar.
const st = (fl, now, x = {}) => { const k = shareCardFor(fl.lg, fl.date, { todayISO: T, nowMs: now, offMs: fl.offMs, landMs: fl.landMs, lateMin: fl.lateMin, ...x }).status; return k && k.kind; };
const nf = B(D(late, day), '00:20').main;
eq('00:20, o voo de ontem: no ar', st(nf, z(T, '00:20')), 'air');
eq('01:01, passou a hora prevista e não se sabe: nada', st(nf, z(T, '01:01')), null);
eq('com a chegada confirmada: aterrou', st(nf, z(T, '01:01'), { landed: true }), 'landed');
eq('hoje, antes de partir', st(a.main, z(T, '12:34')), 'today');
eq('hoje, depois de partir', st(a.main, z(T, '12:35')), 'air');
eq('com atraso, passada a hora de partir: não se sabe se já partiu', st(h.main, z(T, '12:40')), null);
eq('com atraso, antes da hora de partir', st(h.main, z(T, '12:30')), 'today');
eq('uma perna sem instantes conhecidos usa o relógio, como antes', [shareCardFor(day.legs[1], T, { todayISO: T, nowMin: 700 }).status.kind, shareCardFor(day.legs[1], T, { todayISO: '2026-12-24' }).status.kind], ['today', 'landed']);

// O que se lê na imagem (o par 1 de design/chegada-3.html): a hora grande, e a perna com o horário por baixo.
const img = (fl, now, x = {}, lang = 'pt') => A.imageText(shareCardFor(fl.lg, fl.date, { todayISO: T, nowMs: now, offMs: fl.offMs, landMs: fl.landMs, lateMin: fl.lateMin, ...x }), lang);
eq('a imagem', img(a.main, z(T, '09:41')), { city: 'Lisboa', date: '23 dez 2026', label: 'chegada prevista às', hh: '14:15', dep: { hh: '12:35', code: 'FNC' }, arr: { hh: '14:15', code: 'LIS' }, mid: '1 h 40', done: false, note: 'EZY9906 · a hora ao vivo está no link' });
eq('com atraso: a hora nova em grande, o horário por baixo', (({ label, hh, arr, mid }) => [label, hh, arr.hh, mid])(img(h.main, z(T, '09:41'))), ['com o atraso, chegada às', '15:20', '14:15', 'horário']);
eq('já aterrou: a hora é a da escala, não a real; sem prometer a hora ao vivo', (({ label, done, note }) => [label, done, note])(img(a.main, z(T, '14:40'), { landed: true })), ['já aterrou · horário', true, 'EZY9906']);
eq('já aterrou, em inglês', img(a.main, z(T, '14:40'), { landed: true }, 'en').label, 'landed · scheduled');
eq('aterra no dia seguinte: diz o dia', img(nf, z(T, '00:20')).label, 'chegada prevista a 23 dez, às');
eq('a imagem em inglês', (({ city, date, label, note }) => [city, date, label, note])(img(a.main, z(T, '09:41'), {}, 'en')), ['Lisbon', '23 Dec 2026', 'expected to land at', 'EZY9906 · live time in the link']);
eq('aterra no dia seguinte, em inglês', img(nf, z(T, '00:20'), {}, 'en').label, 'expected to land on 23 Dec, at');
eq('sem hora de partida', (({ dep, mid }) => [dep.hh, mid])(A.imageText({ ...shareCardFor(day.legs[1], T, { todayISO: T, nowMin: 600 }), depTime: '', duration: '' }, 'pt')), ['—', '']);

// ── Parte 3 — os links ──
const loc = (d, hh, mi) => new Date(2026, 11, d, hh, mi).getTime();
const NOW = loc(23, 9, 41);
const H24 = 24 * 3600000;
const rec = (x = {}) => ({ id: 's1', flightNo: 'EZY9906', dep: 'FNC', arr: 'LIS', depTime: '12:35', arrTime: '14:15', date: T, url: 'https://exemplo.pt/c/um', sharedAt: loc(23, 9, 12), expiresAt: loc(24, 9, 12), ...x });
const L = (shares, x = {}) => A.arrivalBoard({ duties: {}, shares, nowMs: NOW, todayISO: T, lang: 'pt', ...x }).links;
eq('um link a funcionar', L([rec()]).map((k) => [k.title, k.sub]), [['Lisboa · EZY9906', 'enviado às 09:12 · até amanhã às 09:12']]);
eq('em inglês', L([rec()], { lang: 'en' })[0].sub, 'sent at 09:12 · until tomorrow at 09:12');
eq('enviado na véspera', L([rec({ sharedAt: loc(22, 20, 5), expiresAt: loc(23, 20, 5) })])[0].sub, 'enviado ontem às 20:05 · até hoje às 20:05');
eq('acabado: não aparece', L([rec({ expiresAt: NOW })]).length, 0);
eq('sem a validade do servidor: 24 horas desde o envio', [L([rec({ expiresAt: null })]).length, L([rec({ expiresAt: null, sharedAt: NOW - H24 })]).length], [1, 0]);
eq('o mesmo voo enviado duas vezes: uma linha, a mais recente', L([rec(), rec({ id: 's2', sharedAt: loc(23, 9, 30) })]).map((k) => k.id), ['s2']);
eq('o mais recente primeiro', L([rec(), rec({ id: 's3', flightNo: 'EZY9905', dep: 'LIS', arr: 'FNC', sharedAt: loc(23, 9, 40) })]).map((k) => k.id), ['s3', 's1']);
// O registo de antes tinha o nome da pessoa e não tinha o link.
const old = { id: 'v', personId: 'p1', personLabel: 'Mãe', flightNo: 'EZY9906', dep: 'FNC', arr: 'LIS', date: T, sharedAt: loc(23, 9, 0) };
eq('limpar: sai o que acabou, o que não tem link, e os nomes', A.cleanShares([rec({ personId: 'p1', personLabel: 'Mãe' }), old, rec({ id: 'x', expiresAt: NOW - 1 })], NOW), [rec()]);
eq('limpar o que não é lista', A.cleanShares(null, NOW), []);
eq('o registo de um envio não leva nomes', A.shareRecord({ flightNo: 'EZY9906', dep: 'FNC', arr: 'LIS', depTime: '12:35', arrTime: '14:15', date: T, personLabel: 'Mãe' }, { url: 'u', expiresAt: new Date(loc(24, 9, 41)).toISOString() }, NOW),
  { id: `s${NOW.toString(36)}`, flightNo: 'EZY9906', dep: 'FNC', arr: 'LIS', depTime: '12:35', arrTime: '14:15', date: T, url: 'u', sharedAt: NOW, expiresAt: loc(24, 9, 41) });
// O mesmo voo leva o mesmo link, se ainda chegar à aterragem.
const f = { flightNo: 'EZY9906', dep: 'FNC', date: T };
eq('reenviar: o mesmo link', (A.linkFor([rec()], f, { nowMs: NOW, landMs: NOW + 5 * 3600000 }) || {}).url, 'https://exemplo.pt/c/um');
eq('outro voo: link novo', A.linkFor([rec()], { ...f, flightNo: 'EZY9905', dep: 'LIS' }, { nowMs: NOW, landMs: NOW }), null);
eq('o link acaba antes de aterrar: link novo', A.linkFor([rec({ expiresAt: NOW + 3600000 })], f, { nowMs: NOW, landMs: NOW + 5 * 3600000 }), null);
eq('tem de durar 1 h depois de aterrar', [59, 60].map((m) => !!A.linkFor([rec({ expiresAt: NOW + (300 + m) * 60000 })], f, { nowMs: NOW, landMs: NOW + 300 * 60000 })), [false, true]);
eq('já aterrou há muito: serve o que ainda funciona', !!A.linkFor([rec({ expiresAt: NOW + 60000 })], f, { nowMs: NOW, landMs: NOW - 5 * 3600000 }), true);

// ── Parte 4 — o Perfil e a frase ──
const card = (x) => A.arrivalCard(x, 'pt');
eq('o Perfil, com voo', card(a), { title: 'Lisboa, hoje às 14:15', send: true });
eq('o Perfil, de noite', card(B(D(late), '22:00', { iso: '2026-12-22' })).title, 'Lisboa, amanhã às 01:00');
eq('o Perfil, com atraso', card(h).title, 'Lisboa, com o atraso às 15:20');
eq('o Perfil, sem voo hoje', card(off), { title: 'Porto, sáb 26 dez às 09:00', send: false });
eq('o Perfil, sem voos, ou com voos sem número na escala: nunca "sem voos", que podia ser falso', card(B({})), { title: 'Envia-se no dia do voo', send: false });
eq('a frase de hoje', A.shareCaption({ dep: 'FNC', arr: 'LIS', date: T }, { todayISO: T, lang: 'pt' }), 'O meu voo de hoje, FNC → LIS. A chegada ao vivo:');
eq('a frase da véspera não diz hoje', A.shareCaption({ dep: 'LIS', arr: 'OPO', date: '2026-12-26' }, { todayISO: '2026-12-25', lang: 'pt' }), 'O meu voo de 26 dez, LIS → OPO. A chegada ao vivo:');
eq('já aterrou', A.shareCaption({ dep: 'FNC', arr: 'LIS', date: T, status: { kind: 'landed' } }, { todayISO: T, lang: 'pt' }), 'O meu voo de hoje, FNC → LIS. A chegada:');
eq('em inglês', A.shareCaption({ dep: 'LIS', arr: 'OPO', date: '2026-12-26' }, { todayISO: '2026-12-25', lang: 'en' }), 'My flight on 26 Dec, LIS → OPO. Live arrival:');
eq('a data da imagem, com meses fixos', [A.cardDate(T, 'pt'), A.cardDate(T, 'en'), A.cardDate('', 'pt')], ['23 dez 2026', '23 Dec 2026', '']);

console.log(fail ? `✗ família: ${fail} falharam (${ok} ok)` : `✓ família: ${ok} verificações`);
process.exit(fail ? 1 : 0);
