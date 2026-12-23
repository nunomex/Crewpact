/*
 * MUDAR DE COMPANHIA — a tua linha do tempo (a B de design/mudar-companhia-3.html, escolhida pelo Nuno a 2026-12-23).
 *   Parte 1 — os períodos: companhia + função; uma mudança de vínculo não parte um período em dois.
 *   Parte 2 — juntar: a nova fica com os meses a partir da entrada; juntar uma antiga não toca na de agora.
 *   Parte 3 — corrigir um período só mexe nesse período.
 *   Parte 4 — tirar um período.
 *   Parte 5 — a antiguidade: a data de entrada e os meses de cada função (três erros de dinheiro corrigidos).
 *   Parte 6 — o que a página e a folha dizem, e o perfil que se grava (data/companyBoard.js).
 * Executar:  node scripts/company.test.js   (ou: npm run test:company)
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
const H = require(path.resolve('data/crewHistory.js'));
const B = require(path.resolve('data/companyBoard.js'));

let ok = 0, fail = 0;
// as três linhas comparam-se pela mesma ordem
const ord = (v) => (v && v.companyHistory && !v.company ? { crewHistory: v.crewHistory, companyHistory: v.companyHistory, baseHistory: v.baseHistory } : v);
const eq = (label, got, exp) => { const g = JSON.stringify(ord(got)), e = JSON.stringify(ord(exp)); if (g === e) ok++; else { fail++; console.log(`✗ ${label}:\n    ${g}\n  ≠ ${e}`); } };
const yes = (label, cond, extra = '') => { if (cond) ok++; else { fail++; console.log(`✗ ${label} ${extra}`); } };

// TAP cabine desde abr 2019 (promovida em jan 2022) → easyJet cabine desde mar 2024 (chefe em jan 2026, Porto em jun 2025)
const co = (company, crewType, from, employment) => ({ company, crewType, ...(employment ? { employment } : {}), from });
const cr = (category, from, contract = '12/12') => ({ category, contract, from });
const ba = (base, from) => ({ base, from });
const TWO = {
  companyHistory: [co('tap', 'cabin', '2019-04'), co('ezy', 'cabin', '2024-03')],
  crewHistory: [cr('CAB0', '2019-04'), cr('CAB3', '2022-01'), cr('FA', '2024-03'), cr('CM', '2026-01')],
  baseHistory: [ba('OPO', '2019-04'), ba('LIS', '2024-03'), ba('OPO', '2025-06')],
};
const ONE = { companyHistory: [co('ezy', 'cabin', '2019-04')], crewHistory: [cr('FA', '2019-04'), cr('CM', '2023-01')], baseHistory: [ba('LIS', '2019-04')] };
const at = (lines, ym) => { const c = H.resolveCompany(lines.companyHistory, ym); return [c.company, c.crewType, H.resolveCrew(lines.crewHistory, ym).category, H.resolveBase(lines.baseHistory, ym)].join(' '); };
const names = (lines) => H.jobsOf(lines).map((j) => `${j.company} ${j.crewType} ${j.from}→${j.until || ''}`);

// ═══ 1 · OS PERÍODOS ═══
eq('duas companhias, dois períodos', names(TWO), ['tap cabin 2019-04→2024-03', 'ezy cabin 2024-03→']);
eq('uma mudança de vínculo é o mesmo período', names({ ...ONE, companyHistory: [co('ezy', 'cabin', '2019-04', 'agency'), co('ezy', 'cabin', '2021-01', 'employee')] }), ['ezy cabin 2019-04→']);
eq('de cabine a piloto na mesma companhia são dois', names({ ...ONE, companyHistory: [co('ezy', 'cabin', '2019-04'), co('ezy', 'pilot', '2026-02')] }), ['ezy cabin 2019-04→2026-02', 'ezy pilot 2026-02→']);
eq('sem linha não há períodos', H.jobsOf({}), []);

// ═══ 2 · JUNTAR ═══
const PIL = { company: 'ezy', crewType: 'pilot', category: 'SO', contract: '12/12', base: 'LIS', from: '2026-12' };
{ const r = H.addJob(ONE, PIL);
  eq('a nova: os períodos', names(r.lines), ['ezy cabin 2019-04→2026-12', 'ezy pilot 2026-12→']);
  eq('… os meses antigos ficam como estavam, com as promoções', ['2020-05', '2023-01', '2026-11'].map((m) => at(r.lines, m)), ['ezy cabin FA LIS', 'ezy cabin CM LIS', 'ezy cabin CM LIS']);
  eq('… e daí em diante conta a nova', at(r.lines, '2026-12'), 'ezy pilot SO LIS'); eq('diz qual ficou', r.index, 1); }
{ const r = H.addJob(TWO, { company: 'hifly', crewType: 'cabin', category: null, base: 'LIS', from: '2026-10' });
  eq('uma companhia sem acordo modelado', at(r.lines, '2026-10'), 'hifly cabin CM LIS');   // a categoria antiga não entra em contas: não há acordo
  eq('… e a anterior não muda', at(r.lines, '2026-09'), 'ezy cabin CM OPO'); }
// JUNTAR UMA ANTIGA (antes apagava a companhia de agora)
{ const r = H.addJob(ONE, { company: 'tap', crewType: 'cabin', category: 'CAB0', contract: '12/12', base: 'OPO', from: '2015-06' });
  eq('uma companhia de antes', names(r.lines), ['tap cabin 2015-06→2019-04', 'ezy cabin 2019-04→']);
  eq('… a de agora fica igual', ['2019-04', '2023-01', '2026-12'].map((m) => at(r.lines, m)), ['ezy cabin FA LIS', 'ezy cabin CM LIS', 'ezy cabin CM LIS']);
  eq('… e os meses dela contam com ela', at(r.lines, '2018-01'), 'tap cabin CAB0 OPO'); eq('… fica em primeiro', r.index, 0); }
{ const r = H.addJob(TWO, { company: 'ryr', crewType: 'cabin', category: null, base: 'FAO', from: '2022-06' });
  eq('uma no meio: fica até à seguinte', names(r.lines), ['tap cabin 2019-04→2022-06', 'ryr cabin 2022-06→2024-03', 'ezy cabin 2024-03→']);
  eq('… sem estragar as duas pontas', [at(r.lines, '2022-05'), at(r.lines, '2024-03'), at(r.lines, '2026-01')], ['tap cabin CAB3 OPO', 'ezy cabin FA LIS', 'ezy cabin CM OPO']); }
eq('no mesmo mês de outra: não deixa', H.addJob(TWO, { ...PIL, from: '2024-03' }).error, 'same-month');
eq('a mesma companhia e função: não deixa', H.addJob(ONE, { company: 'ezy', crewType: 'cabin', category: 'FA', base: 'LIS', from: '2026-05' }).error, 'same-job');
eq('… nem encostada antes', H.addJob(ONE, { company: 'ezy', crewType: 'cabin', category: 'FA', base: 'LIS', from: '2015-05' }).error, 'same-job');
eq('sem mês: não deixa', H.addJob(ONE, { ...PIL, from: '' }).error, 'no-month');
{ const FO = { companyHistory: [co('tap', 'pilot', '2019-04')], crewHistory: [cr('FO', '2019-04')], baseHistory: [ba('LIS', '2019-04')] };
  const r = H.addJob(FO, { company: 'ezy', crewType: 'pilot', category: 'FO', contract: '12/12', base: 'LIS', from: '2024-03' });
  const f = H.fixJob(r.lines, 0, { company: 'ryr', category: null, base: 'OPO' });
  eq('o mesmo código nas duas: corrigir a antiga não muda a de agora', [at(f.lines, '2020-01').split(' ')[0], at(f.lines, '2024-03')], ['ryr', 'ezy pilot FO LIS']); }

// ═══ 3 · CORRIGIR UM SÓ PERÍODO ═══
// (antes, "Estou a corrigir" refazia tudo com um período: perdia a TAP e as promoções)
{ const r = H.fixJob(TWO, 1, { from: '2024-01' });
  eq('a data de agora, para antes', names(r.lines), ['tap cabin 2019-04→2024-01', 'ezy cabin 2024-01→']);
  eq('… as promoções e as transferências ficam', ['2021-01', '2023-12', '2024-01', '2025-06', '2026-01'].map((m) => at(r.lines, m)), ['tap cabin CAB0 OPO', 'tap cabin CAB3 OPO', 'ezy cabin FA LIS', 'ezy cabin FA OPO', 'ezy cabin CM OPO']); }
{ const r = H.fixJob(TWO, 1, { from: '2025-09' });
  eq('para depois: a antiga estica, e o que valia nesse mês fica', [at(r.lines, '2025-08'), at(r.lines, '2025-09'), at(r.lines, '2026-01')], ['tap cabin CAB3 OPO', 'ezy cabin FA OPO', 'ezy cabin CM OPO']); }
{ const r = H.fixJob(TWO, 1, { crewType: 'pilot', category: 'FO', contract: '12/12' });
  eq('a função de agora: a categoria é a respondida, a base não muda', ['2024-03', '2025-06', '2026-01'].map((m) => at(r.lines, m)), ['ezy pilot FO LIS', 'ezy pilot FO OPO', 'ezy pilot FO OPO']);
  eq('… e a TAP fica como estava', ['2019-04', '2022-01', '2024-02'].map((m) => at(r.lines, m)), ['tap cabin CAB0 OPO', 'tap cabin CAB3 OPO', 'tap cabin CAB3 OPO']); }
{ const r = H.fixJob(TWO, 0, { from: '2018-01' });
  eq('a data de uma antiga', [names(r.lines)[0], at(r.lines, '2018-02'), at(r.lines, '2026-01')], ['tap cabin 2018-01→2024-03', 'tap cabin CAB0 OPO', 'ezy cabin CM OPO']); }
{ const r = H.fixJob(TWO, 0, { company: 'hifly', category: null, base: 'LIS' });
  eq('a companhia de uma antiga: a de agora fica igual', ['2024-03', '2025-06', '2026-01'].map((m) => at(r.lines, m)), ['ezy cabin FA LIS', 'ezy cabin FA OPO', 'ezy cabin CM OPO']);
  eq('… e só essa muda', at(r.lines, '2020-01').split(' ')[0], 'hifly'); }
eq('não passa por cima da anterior', H.fixJob(TWO, 1, { from: '2019-04' }).error, 'before-prev');
eq('nem da seguinte', H.fixJob(TWO, 0, { from: '2024-03' }).error, 'after-next');
{ const V = { ...ONE, companyHistory: [co('ezy', 'cabin', '2019-04', 'agency'), co('ezy', 'cabin', '2021-01', 'employee')] };
  eq('o vínculo antigo fica ao corrigir a data', H.fixJob(V, 0, { from: '2018-09' }).lines.companyHistory, [co('ezy', 'cabin', '2018-09', 'agency'), co('ezy', 'cabin', '2021-01', 'employee')]); }
eq('sem mudar nada, nada muda', H.fixJob(TWO, 1, {}).lines, TWO);

// ═══ 4 · TIRAR ═══
{ const r = H.removeJob(TWO, 1);
  eq('tirar a de agora: volta a valer a anterior', [names(r.lines), at(r.lines, '2026-12')], [['tap cabin 2019-04→'], 'tap cabin CAB3 OPO']); }
{ const r = H.removeJob(TWO, 0);
  eq('tirar a primeira: a de agora fica igual', [names(r.lines), at(r.lines, '2024-03'), at(r.lines, '2026-01')], [['ezy cabin 2024-03→'], 'ezy cabin FA LIS', 'ezy cabin CM OPO']); }
eq('a única não se tira', H.removeJob(ONE, 0).error, 'only-one');

// ═══ 5 · A ANTIGUIDADE ═══
// 5a · Uma só companhia, a entrada corrigida para antes: os meses do meio ficavam "antes da admissão" e sem salário.
{ const L = H.moveEmploymentStart(ONE, '2017-02');
  eq('os meses do meio passam a ter contrato', [H.startsAfter(L.companyHistory, '2018-06'), H.startsAfter(L.companyHistory, '2017-01')], [false, true]);
  eq('… sem reescrever a categoria nem a base', [L.crewHistory, L.baseHistory], [ONE.crewHistory, ONE.baseHistory]); }
eq('para depois: antes da entrada não há contrato', H.startsAfter(H.moveEmploymentStart(ONE, '2020-01').companyHistory, '2019-06'), true);
// 5b · Com uma mudança de vínculo, a entrada na companhia é a do 1.º período, não a do último vínculo.
{ const V = [co('ezy', 'cabin', '2018-05', 'agency'), co('ezy', 'cabin', '2025-01', 'employee')];
  eq('a entrada na companhia', H.companyStartYm(V), '2018-05');
  eq('corrigi-la não apaga o vínculo antigo', H.moveEmploymentStart({ companyHistory: V, crewHistory: [], baseHistory: [] }, '2018-03').companyHistory, [co('ezy', 'cabin', '2018-03', 'agency'), co('ezy', 'cabin', '2025-01', 'employee')]); }
// 5c · De cabine a piloto na mesma companhia. Para os pilotos conta "a data do contrato de trabalho em Portugal" (Art. 21.º, BTE 29/2026);
// a app não sabe se houve contrato novo: a antiguidade continua, e quem assinou outro muda-a em "O teu trabalho".
const CP = [co('ezy', 'cabin', '2019-04'), co('ezy', 'pilot', '2026-02')];
eq('a mesma antiguidade nos meses de cabine', H.tenureAt(CP, '2024-06', '2019-04-01', true), { serviceStart: '2019-04-01', startExact: true, serviceEnd: null });
eq('com contrato novo: os meses de cabine contam com a entrada de então, e acabam nele', H.tenureAt(CP, '2024-06', '2026-02-01', false), { serviceStart: '2019-04-01', startExact: true, serviceEnd: '2026-02' });
eq('… e os de piloto com a nova', H.tenureAt(CP, '2026-03', '2026-02-01', false), { serviceStart: '2026-02-01', startExact: false, serviceEnd: null });
eq('o começo da função', H.companyStartYm(CP), '2026-02');
{ const L = { companyHistory: CP, crewHistory: [cr('CM', '2019-04'), cr('SO', '2026-02')], baseHistory: [ba('LIS', '2019-04')] };
  eq('"Na companhia desde" mexe no começo dela, não no de piloto', H.moveEmploymentStart(L, '2018-10').companyHistory, [co('ezy', 'cabin', '2018-10'), co('ezy', 'pilot', '2026-02')]);
  eq('um contrato novo não apaga os meses de cabine', H.moveEmploymentStart(L, '2026-02'), L); }
eq('a companhia anterior nunca se apaga ao corrigir a data', H.moveEmploymentStart(TWO, '2019-04'), TWO);
// Quem corrigiu a entrada antes desta versão ficou com a linha no mês antigo: ao abrir a app, a linha acompanha a data do perfil.
eq('um perfil já gravado: a linha acompanha a entrada', H.migrateCompany({ companyHistory: ONE.companyHistory, company: 'ezy', crewType: 'cabin', serviceStart: '2017-02-01' }), [co('ezy', 'cabin', '2017-02')]);
eq('… nunca para depois', H.migrateCompany({ companyHistory: ONE.companyHistory, serviceStart: '2021-02-01' }), ONE.companyHistory);
eq('… nem com outra companhia antes', H.migrateCompany({ companyHistory: TWO.companyHistory, serviceStart: '2017-02-01' }), TWO.companyHistory);
// A entrada na companhia não pode ser antes do começo da companhia anterior (nem no mesmo mês).
eq('o limite da data de entrada', [H.entryFloor(TWO.companyHistory), H.entryFloor(ONE.companyHistory), H.entryFloor(CP), H.entryFloor([])], ['2019-04', null, null, null]);
const { getAe } = require(path.resolve('ae/index.js'));
{ const ae = getAe({ slug: 'easyjet', name: 'easyJet' }, 'cabin');
  const sub = (t) => ae.annualItems('FA', { ym: '2024-06', contract: '12/12', ...t }).map((x) => x.id || x.kind || x.k);
  eq('o subsídio de férias de junho de 2024 não desaparece', [sub(H.tenureAt(CP, '2024-06', '2019-04-01', true)), sub(H.tenureAt(CP, '2024-06', '2026-02-01', false))], [['ferias'], ['ferias']]); }

// ═══ 6 · O QUE SE DIZ E O QUE SE GRAVA ═══
const airlines = [{ id: 'ezy', slug: 'easyjet', name: 'easyJet', requires_category: true, requires_contract: true }, { id: 'tap', slug: 'tap', name: 'TAP Air Portugal', requires_category: true, requires_contract: true }, { id: 'hifly', slug: 'hifly', name: 'Hi Fly' }, { id: 'ryr', slug: 'ryanair', name: 'Ryanair' }];
// a tabela `bases` guarda as cidades em inglês
const bases = [['ezy', 'LIS', 'Lisbon'], ['ezy', 'OPO', 'Porto'], ['tap', 'OPO', 'Porto'], ['tap', 'LIS', 'Lisbon'], ['hifly', 'LIS', 'Lisbon']].map(([airline_id, code, city]) => ({ airline_id, code, city, country_code: 'PT' }));
const cat = { airlines, bases };
const P2 = { company: 'ezy', crewType: 'cabin', employment: 'employee', serviceStart: '2024-03-15', serviceStartExact: true, ...TWO };
const P1 = { company: 'ezy', crewType: 'cabin', employment: 'employee', serviceStart: '2019-04-01', serviceStartExact: false, ...ONE };
{ const b = B.companyBoard(P2, cat, 'pt');
  eq('a de agora primeiro', b.map((j) => [j.name, j.now, j.sub, j.when]), [['easyJet', true, 'Chefe de cabine, Porto', 'desde 15 mar 2024'], ['TAP Air Portugal', false, 'Tripulante de cabine, CAB 3, Porto', 'abr 2019 a fev 2024']]);
  eq('o índice de cada uma na linha', b.map((j) => j.index), [1, 0]); }
eq('sem o dia: só o mês', B.companyBoard(P1, cat, 'pt')[0].when, 'desde abr 2019');
eq('a cidade na língua da app, como no Perfil', [B.companyBoard(P1, cat, 'pt')[0].sub, B.companyBoard(P1, cat, 'en')[0].sub], ['Chefe de cabine, Lisboa', 'Cabin Manager, Lisbon']);
eq('em inglês', B.companyBoard(P2, cat, 'en').map((j) => [j.sub, j.when]), [['Cabin Manager, Porto', 'since 15 Mar 2024'], ['Cabin crew, CAB 3, Porto', 'Apr 2019 to Feb 2024']]);
eq('sem se saber a data', B.companyBoard({ ...P1, serviceStart: null, companyHistory: [co('ezy', 'cabin', '2000-01')] }, cat, 'pt')[0].when, 'falta a data de entrada');

// a folha: juntar
const NEW = { company: 'ezy', crewType: 'pilot', crewCategory: 'SO', crewContract: '12/12', crewFleet: null, base: 'LIS', serviceStart: '2026-12' };
{ const f = B.companyForm({ mode: 'add', draft: NEW, profile: P1, ...cat, lang: 'pt' });
  eq('juntar pede tudo', f.fields, ['company', 'crewType', 'crewCategory', 'crewContract', 'base', 'serviceStart']); eq('… e está completo', [f.missing, f.error], [[], null]);
  eq('diz que meses mudam e o que se passa com a antiguidade', f.note, 'Até novembro de 2026 contas como cabine, e de dezembro em diante como piloto. A antiguidade continua a contar desde abril de 2019; se assinaste um contrato novo, muda-a em “O teu trabalho”.');
  eq('o que se grava', f.patch, { company: 'ezy', crewType: 'pilot', crewCategory: 'SO', crewContract: '12/12', crewFleet: null, base: 'LIS', employment: 'employee', serviceStart: '2019-04-01', serviceStartExact: false,
    crewHistory: [cr('FA', '2019-04'), cr('CM', '2023-01'), cr('SO', '2026-12')], companyHistory: [co('ezy', 'cabin', '2019-04'), co('ezy', 'pilot', '2026-12', 'employee')], baseHistory: [ba('LIS', '2019-04')] });
  eq('na mesma companhia o calendário é o mesmo', f.calendar, false); }
{ const f = B.companyForm({ mode: 'add', draft: { ...NEW, company: 'tap', crewType: 'cabin', crewCategory: 'CAB0', serviceStart: '2026-12-01' }, profile: P1, ...cat, lang: 'pt' });
  eq('outra companhia: a nota', f.note, 'Até novembro de 2026 os meses contam com a easyJet. De dezembro em diante, com a TAP Air Portugal.');
  eq('… a antiguidade é a da nova, com o dia', [f.patch.serviceStart, f.patch.serviceStartExact, f.patch.company, f.patch.crewCategory], ['2026-12-01', true, 'tap', 'CAB0']);
  eq('… e o calendário pode ser outro', f.calendar, true); }
{ const f = B.companyForm({ mode: 'add', draft: { ...NEW, company: 'tap', crewType: 'cabin', crewCategory: 'CAB0', serviceStart: '2015-06-10' }, profile: P1, ...cat, lang: 'pt' });
  eq('uma antiga: a nota diz até quando', f.note, 'De junho de 2015 a março de 2019 os meses contam com a TAP Air Portugal. O resto fica como está.');
  eq('… e o perfil de agora não muda', [f.patch.company, f.patch.crewCategory, f.patch.base, f.patch.serviceStart], ['ezy', 'CM', 'LIS', '2019-04-01']); eq('… nem o calendário', f.calendar, false); }
{ const f = B.companyForm({ mode: 'add', draft: { ...NEW, crewType: 'cabin', crewCategory: 'FA' }, profile: P1, ...cat, lang: 'pt' });
  eq('a mesma de agora: diz onde se corrige', f.error, 'Já estás na easyJet como tripulante de cabine. Para acertar a data, toca nela na lista.'); eq('… e não grava', f.patch, null);
  eq('… nem pede o resto: com um só período nenhuma data serve, e o engano não é da data', [f.fields, f.missing, f.errorOn], [['company', 'crewType'], [], null]); }
{ const f = B.companyForm({ mode: 'add', draft: { company: 'ezy', crewType: 'cabin' }, profile: P1, ...cat, lang: 'pt' }); eq('… e diz logo, sem esperar pela data', [f.error, f.fields.length], ['Já estás na easyJet como tripulante de cabine. Para acertar a data, toca nela na lista.', 2]); }
{ const f = B.companyForm({ mode: 'add', draft: { company: 'ezy', crewType: 'cabin' }, profile: P2, ...cat, lang: 'pt' });
  eq('com mais períodos pode ser uma passagem antiga: pede a data', [f.error, f.fields.includes('serviceStart')], [null, true]); }
{ const f = B.companyForm({ mode: 'add', draft: { ...NEW, serviceStart: '2024-03' }, profile: P2, ...cat, lang: 'pt' });
  eq('no mês em que outra começou', [f.error, f.errorOn], ['A easyJet como cabine também começa em março de 2024. Escolhe outro mês.', 'serviceStart']); }
{ const f = B.companyForm({ mode: 'add', draft: { company: null, crewType: null }, profile: P1, ...cat, lang: 'pt' }); eq('por preencher: só companhia e função', [f.fields, f.missing, f.patch, f.note], [['company', 'crewType'], ['company', 'crewType'], null, null]); }

// a folha: corrigir
const cur = (p, i) => B.draftOf(p, i, cat);
eq('corrigir abre com o que lá está', cur(P2, 1), { company: 'ezy', crewType: 'cabin', crewCategory: 'CM', crewContract: '12/12', crewFleet: null, base: 'OPO', serviceStart: '2024-03-15' });
eq('… uma antiga, só com o mês', cur(P2, 0).serviceStart, '2019-04');
{ const f = B.companyForm({ mode: 'fix', index: 1, draft: cur(P2, 1), profile: P2, ...cat, lang: 'pt' });
  eq('corrigir só pede a companhia, a função e a data', f.fields, ['company', 'crewType', 'serviceStart']); eq('sem mudar nada não há o que gravar', [f.changed, f.patch], [false, null]);
  eq('… e diz onde se muda o resto', f.note, 'Só muda este período. A categoria, o contrato e a base mudam-se em “O teu trabalho”.'); }
eq('… sem acordo só há a base', B.companyForm({ mode: 'fix', index: 0, draft: cur({ ...P1, company: 'hifly', companyHistory: [co('hifly', 'cabin', '2019-04')] }, 0), profile: { ...P1, company: 'hifly', companyHistory: [co('hifly', 'cabin', '2019-04')] }, ...cat, lang: 'pt' }).note, 'Só muda este período. A base muda-se em “O teu trabalho”.');
eq('… em inglês', B.companyForm({ mode: 'fix', index: 1, draft: cur(P2, 1), profile: P2, ...cat, lang: 'en' }).note, 'Only this period changes. The rank, contract and base are changed in “Your job”.');
{ const f = B.companyForm({ mode: 'fix', index: 1, draft: { ...cur(P2, 1), serviceStart: '2024-01' }, profile: P2, ...cat, lang: 'pt' });
  eq('a data: a nota', f.note, 'A TAP Air Portugal passa a acabar em dezembro de 2023. O resto fica como está.');
  eq('… a antiguidade acompanha', [f.patch.serviceStart, f.patch.serviceStartExact, f.patch.crewCategory], ['2024-01-01', false, 'CM']); }
{ const f = B.companyForm({ mode: 'fix', index: 1, draft: { ...cur(P2, 1), crewType: 'pilot', crewCategory: null, crewContract: null }, profile: P2, ...cat, lang: 'pt' });
  eq('a função mudou: pede a categoria e o contrato, a base não', [f.fields, f.missing], [['company', 'crewType', 'crewCategory', 'crewContract', 'serviceStart'], ['crewCategory', 'crewContract']]); }
{ const f = B.companyForm({ mode: 'fix', index: 1, draft: { ...cur(P2, 1), serviceStart: '2019-01' }, profile: P2, ...cat, lang: 'pt' });
  eq('antes da anterior: diz porquê, e é na data', [f.error, f.errorOn], ['Em janeiro de 2019 ainda não tinhas começado na TAP Air Portugal (abril de 2019). Escolhe um mês depois.', 'serviceStart']); }
{ const f = B.companyForm({ mode: 'fix', index: 0, draft: { ...cur(P2, 0), serviceStart: '2018-02' }, profile: P2, ...cat, lang: 'pt' });
  eq('uma antiga: o perfil de agora fica', [f.patch.company, f.patch.serviceStart, f.patch.serviceStartExact, f.patch.crewCategory], ['ezy', '2024-03-15', true, 'CM']);
  eq('… e a nota', f.note, 'Só muda este período. O resto fica como está.'); }
// a antiguidade em cada caso: cabine desde abr 2019, piloto desde fev 2026, na mesma companhia
const CPP = { company: 'ezy', crewType: 'pilot', employment: 'employee', serviceStart: '2019-04-01', serviceStartExact: false, companyHistory: CP, crewHistory: [cr('CM', '2019-04'), cr('SO', '2026-02')], baseHistory: [ba('LIS', '2019-04')] };
const st = (p) => p && [p.serviceStart, p.serviceStartExact];
const fix = (p, i, d) => B.companyForm({ mode: 'fix', index: i, draft: { ...cur(p, i), ...d }, profile: p, ...cat, lang: 'pt' });
eq('a data da função nova não mexe na entrada na companhia', st(fix(CPP, 1, { serviceStart: '2026-01' }).patch), ['2019-04-01', false]);
eq('… e diz até quando fica a de antes', fix(CPP, 1, { serviceStart: '2026-01' }).note, 'A easyJet como cabine passa a acabar em dezembro de 2025. O resto fica como está.');
eq('… com contrato novo nesse mês, a entrada acompanha', st(fix({ ...CPP, serviceStart: '2026-02-01' }, 1, { serviceStart: '2026-01-12' }).patch), ['2026-01-12', true]);
eq('a data da cabine é a da entrada na companhia', st(fix(CPP, 0, { serviceStart: '2018-10' }).patch), ['2018-10-01', false]);
eq('… mas não quando há um contrato novo', st(fix({ ...CPP, serviceStart: '2026-02-01' }, 0, { serviceStart: '2018-10' }).patch), ['2026-02-01', false]);
eq('a companhia de agora corrigida: a entrada passa a ser a desse período', st(fix(CPP, 1, { company: 'tap', crewCategory: 'OP3C', crewContract: '12/12', crewFleet: 'NB', base: 'LIS' }).patch), ['2026-02-01', false]);
eq('tirar a função nova: volta a cabine, com a mesma entrada', [B.removePatch(CPP, 1, cat).crewType, st(B.removePatch(CPP, 1, cat))], ['cabin', ['2019-04-01', false]]);
eq('tirar a de cabine: a entrada passa a ser a de piloto', st(B.removePatch(CPP, 0, cat)), ['2026-02-01', false]);
{ const f = B.companyForm({ mode: 'add', draft: { company: 'ezy', crewType: 'cabin', crewCategory: 'FA', crewContract: '12/12', base: 'LIS', serviceStart: '2017-01' }, profile: { ...CPP, serviceStart: '2024-03-01', companyHistory: [co('ezy', 'pilot', '2024-03')], crewHistory: [cr('SO', '2024-03')], baseHistory: [ba('LIS', '2024-03')] }, ...cat, lang: 'pt' });
  eq('a cabine de antes, na mesma companhia: a antiguidade não muda sozinha', [f.note, st(f.patch)], ['De janeiro de 2017 a fevereiro de 2024 contas como cabine. A antiguidade continua a contar desde março de 2024; se é outra, muda-a em “O teu trabalho”.', ['2024-03-01', false]]); }
eq('depois da seguinte: diz porquê', fix(P2, 0, { serviceStart: '2024-05' }).error, 'Em maio de 2024 já estavas na easyJet. Escolhe um mês antes.');
eq('igual ao do lado: manda tirar', fix(CPP, 1, { crewType: 'cabin', crewCategory: 'CM' }).error, 'Fica igual ao período ao lado. Se foi sempre o mesmo, tira este da lista.');
eq('corrigir a companhia de agora: o calendário pode ser outro', fix(P2, 1, { company: 'hifly', base: 'LIS' }).calendar, true);
eq('desfazer: o perfil de antes, inteiro', B.snapshotOf(P2), { company: 'ezy', crewType: 'cabin', crewCategory: null, crewContract: null, crewFleet: null, base: null, employment: 'employee', serviceStart: '2024-03-15', serviceStartExact: true, crewHistory: TWO.crewHistory, companyHistory: TWO.companyHistory, baseHistory: TWO.baseHistory });
{ const f = B.companyForm({ mode: 'fix', index: 7, draft: cur(P2, 1), profile: P2, ...cat, lang: 'pt' }); eq('um período que já não existe não rebenta nem grava', [f.patch, f.error, f.changed], [null, null, false]); }
// tirar
{ const p = B.removePatch(P2, 1, cat);
  eq('tirar a de agora: o perfil volta ao que era', [p.company, p.crewType, p.crewCategory, p.base, p.serviceStart, p.serviceStartExact], ['tap', 'cabin', 'CAB3', 'OPO', '2019-04-01', false]); }
eq('tirar a única: não', B.removePatch(P1, 0, cat), null);
eq('tirar uma antiga: o de agora não muda', [B.removePatch(P2, 0, cat).company, B.removePatch(P2, 0, cat).serviceStart], ['ezy', '2024-03-15']);
// ao tirar também se diz com quem ficam esses meses
eq('tirar a de agora: diz com quem contam os meses', B.removeNote(P2, 1, cat, 'pt'), 'De março de 2024 em diante, os meses contam com a TAP Air Portugal.');
eq('… em inglês', B.removeNote(P2, 1, cat, 'en'), 'From March 2024 on, the months count with TAP Air Portugal.');
eq('tirar a primeira: antes da outra não há companhia', B.removeNote(P2, 0, cat, 'pt'), 'Os meses antes de março de 2024 ficam sem companhia.');
eq('tirar a função nova, na mesma companhia', B.removeNote(CPP, 1, cat, 'pt'), 'De fevereiro de 2026 em diante contas como cabine.');
{ const P3 = { ...P2, companyHistory: [co('tap', 'cabin', '2015-01'), co('hifly', 'cabin', '2019-04'), co('ezy', 'cabin', '2024-03')] };
  eq('tirar uma do meio: vai para a anterior', B.removeNote(P3, 1, cat, 'pt'), 'De abril de 2019 a fevereiro de 2024 os meses contam com a TAP Air Portugal.'); }
eq('a única não tem frase', B.removeNote(P1, 0, cat, 'pt'), null);

console.log(`${fail ? '✗' : '✓'} companhia: ${ok} certos, ${fail} errados`);
process.exit(fail ? 1 : 0);
