/*
 * AS MUDANÇAS DA ESCALA (data/changesBoard.js) — PURO. A opção A de design/mudancas-3.html: um botão de cada vez.
 *   Parte 1 — o estado de cada caso: por confirmar · confirmado · prova feita · não se aplica · já no mês; e o que o muda.
 *   Parte 2 — as perguntas de cada cláusula e o que cada resposta quer dizer (BTE 8/2024, Cl. 66.ª e 67.ª; BTE 29/2026, Art. 65.º).
 *   Parte 3 — o antes e o depois, com os 30 min pós-calços da lei.
 *   Parte 4 — o quadro: o topo, o caso aberto, os outros, os antigos, os que não se aplicam e os que já estão no mês.
 *   Parte 5 — onde se entrega: o RDF é só do RDP.
 * Executar:  node scripts/changes.test.js   (ou: npm run test:changes)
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
const B = require(path.resolve('data/changesBoard.js'));
const { disruptionsByDuty } = require(path.resolve('data/disruption.js'));

let ok = 0, fail = 0;
const eq = (label, got, exp) => { const g = JSON.stringify(got), e = JSON.stringify(exp); if (g === e) ok++; else { fail++; console.log(`✗ ${label}:\n    ${g}\n  ≠ ${e}`); } };
const yes = (label, c) => eq(label, !!c, true);

// Uma escala inventada: um SNC de véspera a 9 de dezembro, um RDP no próprio dia a 18, e um SNC de novembro.
const L = (dutyDate, detectedAt, route, r0, e0, r1, e1, x = {}) => ({ id: `m${dutyDate}`, dutyDate, detectedAt, source: 'sync', route,
  before: { report: r0, end: e0, sectors: 2, kind: 'flight' }, after: { report: r1, end: e1, sectors: 2, kind: 'flight', ...x } });
const sncL = L('2026-12-09', '2026-12-08T10:00', 'LIS-OPO-LIS', '09:00', '13:00', '09:00', '17:00');
const rdpL = L('2026-12-18', '2026-12-18T16:40', 'LIS-LGW-LIS', '14:05', '21:20', '14:05', '23:35');
const oldL = L('2026-11-23', '2026-11-21T19:12', 'LIS-GVA-LIS', '12:10', '19:05', '06:40', '13:35');
const lateL = L('2026-12-14', '2026-12-15T10:00', 'LIS-MAD-LIS', '07:00', '12:00', '07:00', '15:00');   // as horas reais, vistas no dia seguinte: incerto
const augL = L('2026-08-05', '2026-08-04T10:00', 'LIS-ORY-LIS', '09:00', '13:00', '09:00', '16:00');
const cs = (log, o = {}) => disruptionsByDuty(log, { isPilot: false, ...o });
const [snc] = cs([sncL]), [rdp] = cs([rdpL]), [old] = cs([oldL]), [late] = cs([lateL]);
const now = new Date(2026, 11, 23, 10, 0);
const eurOf = (c) => (c.type === 'snc' ? 20 : 21);

// ── Parte 1 — o estado ──
const N = { a: 'n', b: 'n' };
const rec = (c, x) => ({ [B.claimKey(c)]: { sig: B.claimSig(c), ...x } });
const st = (c, claims = {}, events = []) => B.claimState(c, { claims, events });
eq('a chave: o tipo e o dia do serviço', B.claimKey(rdp), 'rdp|2026-12-18');
eq('sem respostas', st(rdp), 'todo');
eq('com uma resposta só', st(rdp, rec(rdp, { a: 'n' })), 'todo');
eq('dois "não": confirmado', st(rdp, rec(rdp, N)), 'ready');
eq('um "sim" sem tirar da lista continua por confirmar', st(rdp, rec(rdp, { a: 'y' })), 'todo');
eq('tirado da lista', st(rdp, rec(rdp, { a: 'y', out: true })), 'out');
eq('a prova feita', st(rdp, rec(rdp, { ...N, doneAt: '2026-12-23T10:00' })), 'done');
eq('já no mês ganha a tudo', st(rdp, rec(rdp, { ...N, doneAt: 'x' }), [{ type: 'rdp', date: '2026-12-18', id: 'e' }]), 'logged');
eq('o SNC no mês não é o RDP do mesmo dia', st(rdp, {}, [{ type: 'snc', date: '2026-12-18' }]), 'todo');
const rdp2 = cs([{ ...rdpL, after: { ...rdpL.after, end: '23:59' } }])[0];
eq('a escala mudou outra vez: a prova deixou de ser deste caso', st(rdp2, rec(rdp, { ...N, doneAt: 'x' })), 'todo');
eq('… e diz-se', [B.claimStale(rdp2, rec(rdp, { ...N, doneAt: 'x' })), B.claimStale(rdp, rec(rdp, { ...N, doneAt: 'x' })), B.claimStale(rdp2, rec(rdp, { a: 'n' })), B.claimStale(rdp, {})], [true, false, false, false]);
eq('o que não se aplicava volta a perguntar-se se a escala mudar', st(rdp2, rec(rdp, { a: 'y', out: true })), 'todo');
eq('passar a incerto também muda o caso', B.claimSig(rdp) === B.claimSig({ ...rdp, uncertain: true, why: 'realBelow' }), false);
eq('responder', B.answer({}, rdp, 'a', 'n'), rec(rdp, { a: 'n' }));
eq('mudar a resposta traz de volta à lista e apaga a prova', B.answer(rec(rdp, { a: 'y', out: true }), rdp, 'a', 'n'), rec(rdp, { a: 'n' }));
eq('responder a um caso que mudou começa do princípio', B.answer(rec(rdp, { ...N, doneAt: 'x' }), rdp2, 'a', 'y'), rec(rdp2, { a: 'y' }));
eq('responder o mesmo não apaga a prova', B.answer(rec(rdp, { ...N, doneAt: 'x' }), rdp, 'a', 'n'), rec(rdp, { ...N, doneAt: 'x' }));
eq('marcar', B.mark(rec(rdp, N), rdp, { doneAt: 't' }), rec(rdp, { ...N, doneAt: 't' }));
yes('não mexe no que recebe', (() => { const c = rec(rdp, { a: 'n' }), s = JSON.stringify(c); B.answer(c, rdp, 'a', 'y'); B.mark(c, rdp, { out: true }); return JSON.stringify(c) === s; })());
eq('lê-se só o que faz sentido', [B.readClaims(null), B.readClaims('{'), B.readClaims('[1]'), B.readClaims('{"rdp|2026-12-18":{"a":"n"},"x":1}')], [{}, {}, {}, { 'rdp|2026-12-18': { a: 'n' } }]);

// ── Parte 2 — as perguntas ──
const Q = (c, claims = {}, lang = 'pt') => B.claimSheet(c, { claims, events: [], eurOf, lang, who: 'easyJet' });
eq('RDP: assistência e códigos (Cl. 67.ª, n.os 2 e 3)', Q(rdp).qs.map((q) => [q.k, q.t]), [['a', 'Foste chamado de assistência?'], ['b', 'Tinhas algum destes códigos na escala?']]);
yes('RDP: a exceção do n.º 3 diz-se', /voaste 2 h depois da apresentação confirmada, responde não/.test(Q(rdp).qs[0].s));
eq('RDP: os seis códigos da cláusula', Q(rdp).qs[1].s, 'LATE, NSO, RCON, UNCT, DECL ou RFSD.');
eq('SNC: assistência e perturbação (Cl. 66.ª, n.os 3 e 4)', Q(snc).qs.map((q) => q.t), ['Foste chamado de assistência?', 'Foi por um aeroporto parado ou uma greve de fora?']);
yes('SNC: a greve é de entidade externa ou subcontratado, nas 12 h, e só se atrasou o avião ou o tripulante', ['externa', 'subcontratad', '12 h', 'avião', 'não da easyJet'].every((w) => Q(snc).qs[1].s.includes(w)));
eq('SNC: a exceção das 2 h não existe nesta cláusula', /2 h depois/.test(Q(snc).qs[0].s), false);
eq('sem resposta, o botão está lá mas apagado (a folha não salta quando se responde)', [Q(rdp).cta, Q(rdp).verdict], [{ act: 'proof', label: 'Fazer a prova', off: true }, 'Responde às duas. Vão na prova como declaração tua.']);
eq('dois "não"', (({ cta, verdict }) => [cta, verdict])(Q(rdp, rec(rdp, N))), [{ act: 'proof', label: 'Fazer a prova' }, 'Dois "não": podes reclamar (Cl. 67.ª). Vão na prova como declaração tua.']);
eq('chamado de assistência', (({ cta, verdict }) => [cta, verdict])(Q(snc, rec(snc, { a: 'y' }))), [{ act: 'out', label: 'Tirar da lista' }, 'Chamado de assistência, a Cl. 66.ª não paga. Se te enganaste, muda a resposta.']);
eq('a outra pergunta do SNC', Q(snc, rec(snc, { a: 'n', b: 'y' })).verdict, 'Por essa causa, a Cl. 66.ª não paga. Se te enganaste, muda a resposta.');
eq('a outra pergunta do RDP', Q(rdp, rec(rdp, { b: 'y' })).verdict, 'Com um destes códigos, a Cl. 67.ª não paga. Se te enganaste, muda a resposta.');
eq('já fora da lista: só se volta atrás mudando a resposta', (({ cta, verdict }) => [cta, verdict])(Q(snc, rec(snc, { a: 'y', out: true }))), [null, 'Fora da lista: chamado de assistência, a Cl. 66.ª não paga. Se te enganaste, muda a resposta.']);
eq('a prova outra vez', Q(rdp, rec(rdp, { ...N, doneAt: 'x' })).cta, { act: 'proof', label: 'Fazer a prova outra vez' });
eq('o título e a linha', (({ title, sub }) => [title, sub])(Q(rdp)), ['RDP de sexta, 18 dez', 'LIS-LGW-LIS · até 21,00 €']);
eq('o incerto não diz dinheiro, diz porquê', (({ sub, note }) => [sub, note])(Q(late)), ['LIS-MAD-LIS · incerto', 'A app só viu as horas novas a 15 dez, depois do dia do serviço. Conta se mudaram no próprio dia; a app não soma este valor.']);
eq('o incerto cujo fim real ficou abaixo', Q({ ...rdp, uncertain: true, why: 'realBelow', realEnd: '22:30', realSeenAt: '2026-12-19T09:00' }).note, 'O fim real ficou às 23:00, a menos de 119 min do programado. A easyJet pode recusar; a app não soma este valor.');
eq('a escala mudou depois da prova', Q(rdp2, rec(rdp, { ...N, doneAt: 'x' })).note, 'A escala mudou depois da tua resposta. Confirma outra vez.');
const evs = [{ id: 'e1', type: 'rdp', date: '2026-12-18' }];
const QL = (claims) => B.claimSheet(rdp, { claims, events: evs, eurOf, lang: 'pt', who: 'easyJet', now });
eq('já no mês: a prova ainda se faz, e pode-se tirar', (({ sub, cta, verdict, unlog }) => [sub, cta, verdict, unlog])(QL({})), ['LIS-LGW-LIS · 21,00 €', { act: 'proof', label: 'Fazer a prova', off: true }, 'Já está no mês. Para fazeres a prova, responde às duas.', 'Tirar do mês']);
eq('… com dois "não"', (({ cta, unlog }) => [cta.act, unlog])(QL(rec(rdp, N))), ['proof', 'Tirar do mês']);
eq('… e se afinal não se aplica, o botão tira-o do mês', (({ cta, verdict, unlog }) => [cta, verdict, unlog])(QL(rec(rdp, { a: 'y' }))), [{ act: 'unlog', label: 'Tirar do mês' }, 'Chamado de assistência, a Cl. 67.ª não paga. Tira-o do mês ou muda a resposta.', null]);
const pil = cs([oldL], { isPilot: true })[0], pil23 = cs([L('2026-05-10', '2026-05-09T10:00', 'LIS-ORY-LIS', '09:00', '13:00', '09:00', '16:00')], { isPilot: true })[0];
eq('os pilotos: o artigo do acordo em vigor nesse dia', [Q(pil, rec(pil, N)).verdict, Q(pil23, rec(pil23, { a: 'y' })).verdict], ['Dois "não": podes reclamar (Art. 65.º). Vão na prova como declaração tua.', 'Chamado de assistência, o Art. 63.º não paga. Se te enganaste, muda a resposta.']);
eq('em inglês', (({ title, sub, cta, verdict }) => [title, sub, cta.label, verdict])(Q(rdp, rec(rdp, N), 'en')), ['RDP on Fri, 18 Dec', 'LIS-LGW-LIS · up to €21.00', 'Make the proof', 'Two “no”s: you can claim (Cl. 67). They go in the proof as your statement.']);

// ── Parte 3 — o antes e o depois ──
const C = (c, lang = 'pt') => B.changeOf(c, lang);
eq('RDP: o fim do serviço, com os 30 min (Cl. 67.ª, n.º 1)', C(rdp), { from: '21:50', to: '00:05', what: 'Fim do serviço', by: '2 h 15 mais tarde' });
eq('SNC: o fim adiado', C(snc), { from: '13:30', to: '17:30', what: 'Fim do serviço', by: '4 h mais tarde' });
eq('SNC: a apresentação antecipada, sem os 30 min', C(old), { from: '12:10', to: '06:40', what: 'Apresentação', by: '5 h 30 mais cedo' });
eq('RDP: o fim adiantado', C(cs([L('2026-12-18', '2026-12-18T08:00', 'x', '07:00', '15:00', '07:00', '12:30')])[0]).by, '2 h 30 mais cedo');
eq('RDP: só os setores', C(cs([L('2026-12-18', '2026-12-18T08:00', 'x', '07:00', '15:00', '07:00', '15:10', { sectors: 4 })])[0]), { from: '2', to: '4', what: 'Setores', by: 'mais 2 setores' });
eq('… um a menos', C({ ...rdp, dEndMin: 5, sectorsChanged: true, before: { ...rdp.before, sectors: 2 }, after: { ...rdp.after, sectors: 1 } }).by, 'menos 1 setor');
eq('em inglês, "duty"', C(rdp, 'en'), { from: '21:50', to: '00:05', what: 'End of duty', by: '2 h 15 later' });

// ── Parte 4 — o quadro ──
const board = (log, x = {}) => B.changesBoard({ cands: cs(log), claims: {}, events: [], eurOf, now, lang: 'pt', who: 'easyJet', ...x });
const keys = (b) => ({ done: b.done.map((r) => r.key), open: b.open && b.open.key, rest: b.rest.map((r) => r.key), older: b.older.map((r) => r.key), logged: b.logged.map((r) => r.key), out: b.out.map((r) => r.key) });
const inMonth = [{ id: 'e1', type: 'snc', date: '2026-11-23' }];
const b1 = board([sncL, rdpL, oldL], { events: inMonth });
eq('o mais recente aberto, os outros numa linha, e o que já está no mês', keys(b1), { done: [], open: 'rdp|2026-12-18', rest: ['snc|2026-12-09'], older: [], logged: ['snc|2026-11-23'], out: [] });
eq('o topo: o que falta reclamar, sem o que já está no mês', b1.top, { what: 'Por reclamar, até', giant: { l1: '41', unit: ',00 €' }, facts: [{ v: '21,00 €', l: 'RDP, 18 dez' }, { v: '20,00 €', l: 'SNC, 9 dez' }] });
eq('o caso aberto: a rota e o que falta (o botão é o do menu)', (({ title, sub, val, change }) => ({ title, sub, val, by: change.by }))(b1.open), { title: 'RDP de sexta, 18 dez', sub: 'LIS-LGW-LIS · falta confirmares', val: 'até 21,00 €', by: '2 h 15 mais tarde' });
eq('sem rota guardada, só o que falta', board([{ ...rdpL, route: null }]).open.sub, 'falta confirmares');
eq('a linha dos outros', (({ title, sub, val }) => [title, sub, val])(b1.rest[0]), ['SNC de quarta, 9 dez', '4 h mais tarde', 'até 20,00 €']);
eq('já no mês', (({ title, sub, id }) => [title, sub, id])(b1.logged[0]), ['SNC de segunda, 23 nov', '20,00 € em novembro', 'e1']);
eq('o menu: quantos faltam', b1.sub, '2 por confirmar');
const b2 = board([sncL, rdpL], { claims: rec(rdp, N) });
eq('confirmado mas sem prova: diz o passo', [b2.open.sub, b2.sub], ['LIS-LGW-LIS · prova por fazer', '1 por confirmar']);
const b3 = board([sncL, rdpL], { claims: rec(rdp, { ...N, doneAt: '2026-12-23T09:00' }) });
eq('com a prova feita, o seguinte abre', keys(b3), { done: ['rdp|2026-12-18'], open: 'snc|2026-12-09', rest: [], older: [], logged: [], out: [] });
eq('o passo a seguir à prova', (({ title, sub, val, text, log }) => ({ title, sub, val, text, log }))(b3.done[0]), { title: 'RDP de sexta, 18 dez', sub: 'prova feita hoje', val: '21,00 €', text: 'Preenche o RDF no portal de tripulações, em Links, e junta o PDF. A base é que aprova.', log: 'Pôr 21,00 € no mês' });
eq('continua por reclamar até estar no mês', b3.top.giant.l1, '41');
eq('a data da prova de outro dia', board([rdpL], { claims: rec(rdp, { ...N, doneAt: '2026-12-20T09:00' }) }).done[0].sub, 'prova feita a 20 dez');
eq('só com provas feitas: o menu di-lo', board([rdpL], { claims: rec(rdp, { ...N, doneAt: '2026-12-20T09:00' }) }).sub, 'prova feita');
const b4 = board([sncL, rdpL], { claims: rec(snc, { a: 'y', out: true }) });
eq('o que não se aplica sai da lista e do topo', [keys(b4), b4.top.giant.l1, b4.out[0].sub], [{ done: [], open: 'rdp|2026-12-18', rest: [], older: [], logged: [], out: ['snc|2026-12-09'] }, '21', 'chamado de assistência']);
eq('fora da lista pela outra pergunta', [board([sncL], { claims: rec(snc, { b: 'y', out: true }) }).out[0].sub, board([rdpL], { claims: rec(rdp, { b: 'y', out: true }) }).out[0].sub], ['aeroporto parado ou greve de fora', 'um dos códigos da cláusula']);
const b5 = board([rdpL, lateL]);
eq('o incerto aparece e não entra no topo', [b5.top.giant.l1, b5.top.facts, b5.rest[0].val], ['21', [{ v: '21,00 €', l: 'RDP, 18 dez' }, { v: '1 RDP', l: 'incerto' }], 'incerto']);
eq('dois certos e um incerto: o topo diz os dois certos', board([sncL, rdpL, lateL]).top.facts.map((f) => f.l), ['RDP, 18 dez', 'SNC, 9 dez']);
const b6 = board([lateL], { claims: rec(late, { ...N, doneAt: '2026-12-23T09:00' }) });
eq('o incerto com prova não se põe no mês', [b6.top, b6.lead, b6.done[0].log, b6.done[0].val], [null, 'Um caso incerto: a app mostra-o, mas não soma o valor.', null, 'incerto']);
const b7 = board([augL, sncL]);
eq('os antigos ficam sem cor e fora do topo', [keys(b7).open, keys(b7).older, b7.top.giant.l1], ['snc|2026-12-09', ['snc|2026-08-05'], '20']);
const b8 = board([augL, sncL], { from: '2026-08' });
eq('vindo de um mês, esse caso abre', [keys(b8).open, keys(b8).rest, keys(b8).older, b8.top.giant.l1], ['snc|2026-08-05', ['snc|2026-12-09'], [], '40']);
eq('de outro ano, com o ano', board([L('2025-02-05', '2025-02-04T10:00', 'x', '09:00', '13:00', '09:00', '16:00')]).older[0].title, 'SNC de quarta, 5 fev 2025');
const b9 = board([augL]);
eq('só antigos', [b9.top, b9.lead, b9.sub, b9.next], [null, 'Nada por reclamar neste mês nem no anterior.', 'nada por reclamar', null]);
const b0 = board([], { events: inMonth });
eq('nada', [b0.top, b0.lead, b0.logged.length, b0.sub, b0.next], [null, 'Nada por reclamar. A app compara a escala sempre que lê o calendário.', 1, 'nada por reclamar', null]);
eq('um extra do mês sem a mudança guardada não se abre', [b0.logged[0].cand, b0.logged[0].title], [null, 'SNC de segunda, 23 nov']);
eq('três casos: o topo conta por tipo', board([sncL, rdpL, L('2026-12-11', '2026-12-10T10:00', 'x', '09:00', '13:00', '09:00', '17:00')]).top.facts, [{ v: '40,00 €', l: '2 SNC' }, { v: '21,00 €', l: '1 RDP' }]);
eq('o círculo do menu leva ao caso aberto', b1.next, 'rdp|2026-12-18');
eq('um acordo que não paga este tipo fica de fora', keys(board([sncL, rdpL], { pays: (c) => c.type === 'snc' })).open, 'snc|2026-12-09');
eq('sem valor no acordo: sem dinheiro inventado', (({ top, lead, open }) => [top, lead, open.val])(board([sncL], { eurOf: () => null })), [null, 'Falta confirmares 1 caso.', null]);
eq('o rodapé', b1.foot, 'A app só mostra o que viu mudar. Quem aprova o pagamento é a easyJet.');
eq('o que conta: a cabine', b0.rules.map((r) => r.t), ['SNC', 'RDP']);
const bp = board([], { isPilot: true });
eq('o que conta: os pilotos só têm SNC, pelo artigo deles', [bp.rules.map((r) => r.t), /Art\.\s65\.º/.test(bp.rules[0].s), /20,00 €/.test(b0.rules[0].s)], [['SNC'], true, true]);
yes('o RDP diz os 119 min e os setores', /119 min/.test(b0.rules[1].s) && /setores/.test(b0.rules[1].s) && /Cl\.\s67\.ª/.test(b0.rules[1].s));
const en = board([sncL, rdpL, oldL], { events: inMonth, lang: 'en' });
eq('em inglês', [en.top.what, en.top.giant, en.top.facts[0], en.open.title, en.open.val, en.open.sub, en.logged[0].sub, en.sub], ['To claim, up to', { l1: '€41', unit: '.00' }, { v: '€21.00', l: 'RDP, 18 Dec' }, 'RDP on Fri, 18 Dec', 'up to €21.00', 'LIS-LGW-LIS · to be confirmed', '€20.00 in November', '2 to confirm']);

// ── Parte 5 — onde se entrega ──
eq('RDP: o RDF (Cl. 67.ª, n.º 7)', /RDF/.test(B.deliver(rdp, 'pt', 'easyJet')), true);
eq('SNC da cabine: o acordo não diz por onde', B.deliver(snc, 'pt', 'easyJet'), 'O acordo não diz por onde se pede. Pergunta na tua base e leva o PDF.');
eq('SNC dos pilotos: também não', B.deliver(pil, 'pt', 'easyJet'), 'O acordo não diz por onde se pede. Pergunta na tua base e leva o PDF.');
// a fonte: no texto dos acordos, "portal" só aparece no n.º 7 da Cl. 67.ª
const src = (f) => fs.readFileSync(path.resolve('fontes/ae-easyjet', f), 'utf8');
eq('a fonte: só a cabine fala de um portal, uma vez, e é o RDF', ['easyjet-snpvac-2024.txt', 'easyjet-spac-2026.txt', 'easyjet-spac-2023.txt'].map((f) => (src(f).match(/crew portal/gi) || []).length), [1, 0, 0]);
yes('… na linha do RDF', /\(RDF\) está disponível no portal de tripulações/.test(src('easyjet-snpvac-2024.txt')));

console.log(`\nmudanças da escala — ${ok} passou, ${fail} falhou (${ok + fail} asserções)`);
if (fail) process.exit(1);
console.log('✓ Um botão de cada vez: o que está no mês ou não se aplica deixa de contar, e o RDF é só do RDP.');
