/*
 * Golden da PRIMEIRA VEZ (data/firstRun.js) — a opção B de design/primeira-vez.html, escolhida pelo Nuno a 2026-12-23: a escala vem
 * antes das perguntas e responde pela companhia e pela base. Regra: A APP NÃO ADIVINHA — com poucos dados, ou com dois sítios parecidos,
 * o campo fica por escolher. Os limiares são uma convenção da app (não são lei) e estão em WHO.
 * O perfil que se grava é o mesmo da configuração de sempre (a linha do tempo do contrato), por isso compara-se com o que ela gravava.
 * Executar:  node scripts/firstrun.test.js   (ou: npm run test:firstrun)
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
const { whoFromRoster, profileShape, missingFields, isRealMonth, profilePayload, readyCands, readSummary, exampleCard, sameAccount, basesByCountry } = require(path.resolve('data/firstRun.js'));

let ok = 0, fail = 0;
const eq = (label, got, exp) => { const g = JSON.stringify(got), e = JSON.stringify(exp); if (g === e) ok++; else { fail++; console.log(`✗ ${label}\n    tem:    ${g}\n    devia:  ${e}`); } };

// ── Os dados de teste: como o buildDuties devolve as atividades lidas (data/calendarParse.js) ──
const TODAY = '2026-12-23';
const EZY = { id: 'a1', slug: 'easyjet', name: 'easyJet', requires_category: true, requires_contract: true };
const RYR = { id: 'a2', slug: 'ryanair', name: 'Ryanair', requires_category: false };
const airlines = [EZY, RYR];
const bases = [{ airline_id: 'a1', code: 'LIS' }, { airline_id: 'a1', code: 'OPO' }, { airline_id: 'a1', code: 'FAO' }, { airline_id: 'a2', code: 'OPO' }];
const day = (n) => { const d = new Date(2026, 11, 23 + n); const p = (x) => String(x).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const act = (n, route, { no = 'EJU7601', dh = false, note = null } = {}) => {
  const st = route.split('-');
  return { dateISO: day(n), startAirport: st[0], endAirport: st[st.length - 1], legs: st.slice(1).map((a, i) => ({ depAirport: st[i], arrAirport: a, flightNo: no, base: note, ...(dh ? { dh: true } : {}) })) };
};
const who = (flown) => { const r = whoFromRoster(flown, { airlines, bases, todayISO: TODAY }); return [r.company, r.base]; };

// ═══ 1 · A companhia (os números de voo) e a base (onde os serviços começam e acabam) ═══
eq('idas e voltas a partir de Lisboa → easyJet, LIS', who([act(1, 'LIS-FNC-LIS'), act(2, 'LIS-LGW-LIS'), act(4, 'LIS-OPO-LIS')]), ['a1', 'LIS']);
eq('com uma pernoita fora, a base continua a ser LIS', who([act(1, 'LIS-FNC-LIS'), act(2, 'LIS-FNC-LIS-LGW'), act(3, 'LGW-LIS'), act(5, 'LIS-OPO-LIS')]), ['a1', 'LIS']);
eq('só uma ida e volta: a companhia lê-se nos números, a base fica por escolher', who([act(1, 'LIS-FNC-LIS')]), ['a1', null]);
eq('um só voo não chega para nada', who([act(1, 'LIS-FNC')]), [null, null]);
eq('dois sítios parecidos (LIS e LGW): a base fica por escolher', who([act(1, 'LIS-LGW'), act(2, 'LGW-LIS'), act(4, 'LIS-LGW'), act(5, 'LGW-LIS')]), ['a1', null]);
eq('o sítio mais usado não é base da companhia → por escolher', who([act(1, 'BCN-LGW-BCN'), act(2, 'BCN-LGW-BCN'), act(4, 'BCN-LIS-BCN')]), ['a1', null]);
eq('os números de voo não são da easyJet → a companhia e a base ficam por escolher', who([act(1, 'LIS-FNC-LIS', { no: null }), act(2, 'LIS-LGW-LIS', { no: null }), act(4, 'LIS-OPO-LIS', { no: null })]), [null, null]);
eq('uma perna noutra companhia (posicionamento) não estraga a leitura', who([act(1, 'LIS-FNC-LIS'), act(2, 'LIS-LGW-LIS'), act(4, 'LIS-OPO', { no: null, dh: true }), act(5, 'OPO-LIS')]), ['a1', 'LIS']);
eq('a base escrita nas notas do calendário manda', who([act(1, 'LIS-LGW', { note: 'OPO' }), act(2, 'LGW-LIS', { note: 'OPO' })]), ['a1', 'OPO']);
eq('duas bases escritas nas notas → conta onde começam e acabam', who([act(1, 'LIS-FNC-LIS', { note: 'OPO' }), act(2, 'LIS-LGW-LIS', { note: 'LIS' }), act(4, 'LIS-OPO-LIS')]), ['a1', 'LIS']);
eq('mudou de base há meio ano: só contam os últimos 90 dias e o que vem', who([act(-200, 'OPO-FNC-OPO'), act(-199, 'OPO-LGW-OPO'), act(-198, 'OPO-LGW-OPO'), act(-197, 'OPO-LGW-OPO'), act(1, 'LIS-FNC-LIS'), act(2, 'LIS-LGW-LIS')]), ['a1', 'LIS']);
eq('sem rota lida ("—") não conta como sítio', who([act(1, '—-—'), act(2, '—-—'), act(3, '—-—')]), ['a1', null]);
eq('escala vazia', who([]), [null, null]);

// ═══ 2 · As perguntas que a companhia e o tipo pedem ═══
const cat = { airlines, bases };
const D0 = { company: null, crewType: null, crewCategory: null, crewContract: null, crewFleet: null, base: null, serviceStart: '' };
const FULL = { ...D0, company: 'a1', crewType: 'cabin', crewCategory: 'FA', crewContract: '12/12', base: 'LIS', serviceStart: '2019-03' };
eq('no início falta a companhia e o tipo', missingFields(D0, profileShape(D0, cat)), ['company', 'crewType']);
{ const d = { ...D0, company: 'a1', base: 'LIS' }; eq('com a escala lida falta o tipo (e o resto depende dele)', missingFields(d, profileShape(d, cat)), ['crewType']); }
{ const d = { ...D0, company: 'a1', crewType: 'cabin' }; eq('easyJet cabine: categoria, contrato, base e data', missingFields(d, profileShape(d, cat)), ['crewCategory', 'crewContract', 'base', 'serviceStart']); }
eq('tudo respondido → nada em falta', missingFields(FULL, profileShape(FULL, cat)), []);
{ const d = { ...D0, company: 'a2', crewType: 'pilot', base: 'OPO' }; eq('sem acordo modelado: não pede categoria nem data', missingFields(d, profileShape(d, cat)), []); }
eq('a data nunca é no futuro', [isRealMonth('2019-03', new Date(2026, 11, 23)), isRealMonth('2027-01', new Date(2026, 11, 23)), isRealMonth('2026-12-24', new Date(2026, 11, 23)), isRealMonth('2026-12-23', new Date(2026, 11, 23)), isRealMonth('2019-02-30'), isRealMonth('')], [true, false, false, true, false, false]);

// ═══ 3 · O perfil gravado (o mesmo da configuração de sempre) ═══
eq('a 1.ª vez: um só período em cada linha do tempo', profilePayload(FULL, profileShape(FULL, cat)), {
  company: 'a1', crewType: 'cabin', crewCategory: 'FA', crewContract: '12/12', crewFleet: null, base: 'LIS', serviceStart: '2019-03-01', serviceStartExact: false,
  crewHistory: [{ category: 'FA', contract: '12/12', from: '2019-03' }], companyHistory: [{ company: 'a1', crewType: 'cabin', from: '2019-03' }], baseHistory: [{ base: 'LIS', from: '2019-03' }] });
{ const d = { ...FULL, serviceStart: '2019-03-18' }; const p = profilePayload(d, profileShape(d, cat)); eq('com o dia: a data inteira e a marca', [p.serviceStart, p.serviceStartExact], ['2019-03-18', true]); }
{ const d = { ...D0, company: 'a2', crewType: 'pilot', base: 'OPO', crewCategory: 'CPT' }; const p = profilePayload(d, profileShape(d, cat));
  eq('sem acordo: a categoria não se grava e o período começa em 2000-01', [p.crewCategory, p.crewHistory, p.companyHistory[0].from, p.serviceStart], [null, [], '2000-01', null]); }
{ const before = { company: 'a2', crewType: 'cabin', employment: 'agency', crewHistory: [], companyHistory: [{ company: 'a2', crewType: 'cabin', from: '2015-01' }], baseHistory: [{ base: 'OPO', from: '2015-01' }] };
  const fix = profilePayload({ ...FULL, changeKind: 'fix' }, profileShape(FULL, cat), before);
  eq('mudar de companhia · "estou a corrigir": substitui tudo e guarda o vínculo', fix.companyHistory, [{ company: 'a1', crewType: 'cabin', employment: 'agency', from: '2019-03' }]);
  const mv = profilePayload({ ...FULL, changeKind: 'moved' }, profileShape(FULL, cat), before);
  eq('mudar de companhia · "mudei": o período antigo fica', [mv.companyHistory.map((x) => [x.company, x.from]), mv.baseHistory.map((x) => [x.base, x.from])], [[['a2', '2015-01'], ['a1', '2019-03']], [['OPO', '2015-01'], ['LIS', '2019-03']]]); }

// ═══ 4 · O que entra e o que se diz ═══
const cand = (o) => ({ kind: 'flight', status: 'ok', action: 'save', duty: { duty_date: TODAY, report_time: '05:15', block_off: '06:15', block_on: '09:00', route: 'LIS-FNC', sectors: 1 }, ...o });
eq('entra o que é novo; não entram os iguais, os que apagam, as edições tuas nem a releitura sem horas', readyCands([cand(), cand({ status: 'same' }), cand({ action: 'delete' }), cand({ status: 'conflict' }), cand({ keep: true })]).length, 1);
const sum = (o, lang = 'pt') => readSummary({ n: 14, vac: 0, sick: 0, unc: 0, company: true, base: true, end: '31 de janeiro', ...o }, lang);
eq('resumo · a companhia e a base lidas', sum({}), 'Li 14 serviços até 31 de janeiro. A escala já respondeu a duas perguntas.');
eq('resumo · só a companhia', sum({ base: false }), 'Li 14 serviços até 31 de janeiro. A escala já respondeu a uma pergunta.');
eq('resumo · nenhuma', sum({ company: false, base: false, n: 1 }), 'Li 1 serviço até 31 de janeiro. Não chegou para saber a tua companhia nem a tua base.');
eq('resumo · com férias e doença (também entram)', sum({ vac: 5, sick: 1 }), 'Li 14 serviços, 5 dias de férias e 1 dia de doença até 31 de janeiro. A escala já respondeu a duas perguntas.');
eq('resumo · com incertos', sum({ unc: 2 }), 'Li 14 serviços até 31 de janeiro. A 2 falta uma hora ou a rota: entram incertos. A escala já respondeu a duas perguntas.');
eq('resumo · em inglês', sum({ n: 1, unc: 1, end: '31 January' }, 'en'), 'I read 1 duty up to 31 January. 1 is missing a time or the route: it goes in as uncertain. Your roster already answered two questions.');

// ═══ 5 · O cartão de exemplo da entrada: desenhado pelo motor do Início, sem toques ═══
const ex = exampleCard('pt');
eq('o exemplo é o cartão do dia de voo, dentro do limite', [ex.color, ex.title, ex.quiet.l, ex.quiet.sub, ex.quiet.r.v], ['flight', 'LIS → FNC → LIS → LGW', 'Dentro do limite', 'PSV 8 h 35 de 11 h 45', '3 h 10']);
eq('o exemplo não se toca (nem partilha, nem abre o dia)', [ex.open || null, ex.corner || null, ex.action || null], [null, null, null]);
{ // os números do exemplo são os do motor: 05:15 com 3 setores (CS FTL.1.205(b), quadro 2)
  const F = require(path.resolve('ftl/index.js'));
  const r = F.ftlForDuty({ kind: 'flight', report_time: '05:15', block_off: '06:15', block_on: '13:50', sectors: 3, route: 'LIS-FNC-LIS-LGW' }, {});
  eq('o PSV e o máximo do exemplo são os do motor FTL', [r.fdp.actualFdpMin, r.fdp.maxFdpMin], [8 * 60 + 35, 11 * 60 + 45]); }

// ═══ 6 · Gravar dados da mesma conta não é voltar a entrar (com o código verdadeiro do App.js) ═══
{ const app = fs.readFileSync(path.resolve('App.js'), 'utf8');
  const src = app.slice(app.indexOf('const handleSetUser = (u) => {'), app.indexOf('const logout = () => {')).trim();
  const run = (user, u, start) => {
    const st = { user, ...start };
    const mk = new Function('st', 'user', 'sameAccount', `
      const setUser = (v) => { st.user = v; }, setProfile = (v) => { st.profile = v; }, setOnboarded = (v) => { st.onboarded = v; };
      ${src}
      return handleSetUser;`);
    mk(st, user, sameAccount)(u);
    return [st.onboarded, st.profile];
  };
  const pilot = { company: 'a1', crewType: 'pilot' };
  eq('mudar o nome não apaga o perfil (um piloto continua piloto)', run({ id: 'x', company: 'a1' }, { id: 'x', company: 'a1', name: 'Novo' }, { onboarded: true, profile: pilot }), [true, pilot]);
  eq('gravar o perfil na 1.ª vez não salta o que falta', run({ id: 'x', company: null }, { id: 'x', company: 'a1' }, { onboarded: false, profile: { company: null } }), [false, { company: null }]);
  eq('entrar com uma conta que já tem companhia abre a app', run(null, { id: 'x', company: 'a1' }, { onboarded: false, profile: { company: null } }), [true, { company: 'a1' }]);
  eq('entrar com uma conta nova abre a 1.ª vez', run(null, { id: 'x', company: null }, { onboarded: true, profile: { company: null } }), [false, { company: null }]);
}

// ═══ 7 · As bases por país ═══
{ const list = [{ code: 'LGW', city: 'London Gatwick', country_code: 'GB' }, { code: 'OPO', city: 'Porto', country_code: 'PT' }, { code: 'LIS', city: 'Lisboa', country_code: 'PT' }, { code: 'GVA', city: 'Genève', country_code: 'CH' }];
  const names = (o) => basesByCountry(list, { deviceCC: 'PT', ...o }).map((g) => [g.cc, g.items.map((b) => b.code)]);
  eq('o país do telemóvel primeiro, as cidades por ordem', names({}), [['PT', ['LIS', 'OPO']], ['CH', ['GVA']], ['GB', ['LGW']]]);
  eq('procurar sem acentos', names({ query: 'geneve' }), [['CH', ['GVA']]]);
  eq('procurar pelo código', names({ query: 'lgw' }), [['GB', ['LGW']]]); }

console.log(`\nprimeira vez — ${ok} passou, ${fail} falhou (${ok + fail} asserções)`);
if (fail) process.exit(1);
