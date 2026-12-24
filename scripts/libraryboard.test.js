/*
 * A BIBLIOTECA POR ASSUNTO (data/libraryBoard.js) — PURO. A opção A de design/biblioteca-3.html, escolhida pelo Nuno a 2026-12-24.
 *   Parte 1 — a página: três grupos, cada linha diz o que lá está dentro.
 *   Parte 2 — a cabine da easyJet: os valores são os da TUA categoria e saem do motor do acordo (ae/easyjetSnpvac.js).
 *   Parte 3 — os pilotos da easyJet (ae/easyjetSpac.js, BTE 29/2026), com o contrato e os meses do SNC reforçado.
 *   Parte 4 — a lei, igual para todos.
 *   Parte 5 — o que cada regra tem de dizer (o valor, como se conta, onde está escrito) e o que não pode dizer (siglas por explicar).
 *   Parte 6 — a procura.
 *   Parte 7 — em inglês não sobra português.
 *   Parte 8 — sem acordo na app, com a TAP, sem categoria e com o acordo fora de prazo.
 * As citações conferem-se no texto oficial em scripts/citacoes-easyjet.test.js e scripts/citacoes-tap-ftl.test.js.
 * Executar:  node scripts/libraryboard.test.js   (ou: npm run test:library)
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
const { libraryBoard, searchLibrary } = require(path.resolve('data/libraryBoard.js'));
const { libraryFor, AE_DEEPLINKS, FTL_SOURCES } = require(path.resolve('data/library.js'));
const { getAe } = require(path.resolve('ae/index.js'));

let ok = 0, fail = 0;
const eq = (label, got, exp) => { const g = JSON.stringify(got), e = JSON.stringify(exp); if (g === e) ok++; else { fail++; console.log(`✗ ${label}: ${g} ≠ ${e}`); } };
const yes = (label, cond, extra = '') => { if (cond) ok++; else { fail++; console.log(`✗ ${label} ${extra}`); } };

const EZ = { slug: 'easyjet', name: 'easyJet' }, TAP = { slug: 'tap', name: 'TAP' };
const NOW = new Date(2026, 11, 24, 12);
const cabAe = getAe(EZ, 'cabin'), pilAe = getAe(EZ, 'pilot');
const cab = (o = {}) => libraryBoard({ company: EZ, isPilot: false, ae: cabAe, category: 'FA', now: NOW, lang: 'pt', ...o });
const pil = (o = {}) => libraryBoard({ company: EZ, isPilot: true, ae: pilAe, category: 'FO', now: NOW, lang: 'pt', ...o });
const sub = (b, id) => b.subjects.find((x) => x.id === id);
const rule = (b, id) => b.rules.find((x) => x.id === id);
const val = (b, id) => { const r = rule(b, id); return r ? r.value : null; };
const nb = (s) => String(s).replace(/\u00a0/g, ' ');

// ═══ 1 · A PÁGINA ═══
{
  const b = cab();
  eq('três grupos', b.groups.map((g) => g.title), ['A lei, igual para todos', 'O teu acordo, easyJet cabine', 'Os textos oficiais']);
  eq('a frase do topo', b.lead, 'A lei e o teu acordo. Cada número diz de onde vem.');
  eq('a lei', b.groups[0].rows.map((r) => [r.title, r.sub]), [['Horas de voo', '100 h em 28 dias, 900 h no ano'], ['Horas de serviço', '60 h em 7 dias, 190 h em 28'], ['PSV e repouso', 'quanto podes voar e descansar']]);
  eq('o acordo da cabine', b.groups[1].rows.map((r) => [r.title, r.sub]), [['Voar e dormir fora', 'per diem, pernoita, férias'], ['Mudanças e folgas', 'SNC, RDP, DDO, IDO, WFLY'], ['Aeroporto, terra e funções', 'assistência, trabalho em terra, instrução'], ['Base e subsídios', 'salário, doença, línguas']]);
  eq('os textos', b.groups[2].rows.map((r) => [r.key, r.title, r.sub]), [['agreement', 'O teu acordo de empresa', 'Diário da República, até 31 jan 2027'], ['texts', 'Todos os textos', '9 documentos']]);
  eq('o acordo abre o texto oficial', b.groups[2].rows[0].url, AE_DEEPLINKS.easyjet.cabin.url);
  eq('os documentos são os de data/library.js', b.texts.reduce((n, s) => n + s.items.length, 0), libraryFor({ companySlug: 'easyjet', isPilot: false }).reduce((n, s) => n + s.items.length, 0));
  yes('cada linha de assunto tem regras lá dentro', [...b.groups[0].rows, ...b.groups[1].rows].every((r) => sub(b, r.key) && sub(b, r.key).rules.length >= 3));
  const p = pil();
  eq('os pilotos', p.groups[1].title, 'O teu acordo, easyJet pilotos');
  eq('o acordo dos pilotos', p.groups[1].rows.map((r) => [r.title, r.sub]), [['Voar e dormir fora', 'per diem, pernoita, férias'], ['Mudanças e folgas', 'SNC, DDO, IDO, WFLY'], ['Aeroporto, terra e funções', 'ADTY, formação, escritório'], ['Base e subsídios', 'salário, doença, prémios']]);
  eq('o texto dos pilotos está no BTE', p.groups[2].rows[0].sub, 'Boletim do Trabalho e Emprego, até 31 jan 2029');
  // cada sigla prometida na linha existe lá dentro
  for (const [name, brd] of [['cabine', b], ['pilotos', p]]) for (const g of brd.groups.slice(0, 2)) for (const r of g.rows) for (const t of r.sub.match(/\b[A-Z]{3,4}\b/g) || []) yes(`${name} · ${r.title}: a sigla ${t} está na folha`, sub(brd, r.key).rules.some((x) => x.tag === t));
}

// ═══ 2 · A CABINE ═══
{
  const b = cab();
  const m = sub(b, 'mudancas');
  eq('a folha diz de quem são os valores', m.sub, 'valores da tua categoria, FA');
  eq('mudanças e folgas, FA', m.rules.map((r) => [r.name, nb(r.line), nb(r.value)]), [
    ['Alteração da escala', 'SNC, por mudança · Cl. 66.ª', '20,00 €'],
    ['Mudança no dia do voo', 'RDP, por caso · Cl. 67.ª', '21,00 €'],
    ['Entraste na folga', 'DDO, depois da meia-noite · Cl. 68.ª', '115,00 €'],
    ['Folga perdida', 'IDO, e a folga é devolvida · Cl. 68.ª', '140,00 €'],
    ['Voluntário em folga', 'WFLY, 1 % da base anual · Cl. 69.ª', '188,52 €'],
  ]);
  eq('voar e dormir fora, FA', sub(b, 'voar').rules.map((r) => [r.name, nb(r.value)]), [['Per diem', '16,80 a 52,50 €'], ['Pernoita', '46,00 €'], ['Dia de férias', '42,00 €'], ['Posicionamento', '16,00 a 30,00 €']]);
  eq('terra, FA', sub(b, 'terra').rules.map((r) => [r.id, nb(r.value)]), [['adty', '25,20 a 50,40 €'], ['ground', '63,00 €'], ['upranker', '16,27 €'], ['cti', '130,00 €']]);
  eq('base, FA', sub(b, 'base').rules.map((r) => [r.id, nb(r.value)]), [['base', '1346,57 €'.replace('1346', '1 346')], ['ns', '21,00 €'], ['cash', '78,55 €'], ['lang', '350,00 €'], ['benefits', '425,00 €'], ['sick', '20,20 €'], ['bonus', '725,08 €']]);
  // as quatro categorias: o valor é sempre o que o motor do acordo dá, nunca o de outra
  const E = (n) => `${n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/, ' ')} €`;
  for (const c of ['CM', 'CMP', 'FA', 'FA1']) {
    const x = cab({ category: c });
    eq(`${c}: pernoita`, nb(val(x, 'pernoita')), E(cabAe.nightStop(c)));
    eq(`${c}: férias`, nb(val(x, 'ferias')), E(cabAe.holidayDay(c)));
    eq(`${c}: RDP`, nb(val(x, 'rdp')), E(cabAe.rdp(c)));
    eq(`${c}: WFLY`, nb(val(x, 'wfly')), E(cabAe.wfly(c)));
    eq(`${c}: trabalho em terra`, nb(val(x, 'ground')), E(cabAe.office(c)));
    eq(`${c}: salário`, nb(val(x, 'base')), E(cabAe.monthlyBase(c, {})));
    eq(`${c}: setor nominal`, nb(val(x, 'ns')), E(cabAe.NOMINAL_SECTOR[c]));
    eq(`${c}: doença`, nb(val(x, 'sick')), E(cabAe.sickDay(c)));
    eq(`${c}: a folha diz a categoria`, sub(x, 'voar').sub, `valores da tua categoria, ${c}`);
  }
  yes('CM: vê o verificador de linha, não vê o upranker', !!rule(cab({ category: 'CM' }), 'cclt') && !rule(cab({ category: 'CM' }), 'upranker'));
  yes('FA: vê o upranker, não vê o verificador de linha', !!rule(b, 'upranker') && !rule(b, 'cclt'));
  yes('RDP do FA1: o mínimo de 18 € (o setor vale 13,45)', nb(val(cab({ category: 'FA1' }), 'rdp')) === '18,00 €' && /18,00/.test(rule(cab({ category: 'FA1' }), 'rdp').how));
  yes('RDP do FA: o setor, 21 €, e o mínimo dito', /18,00/.test(nb(rule(b, 'rdp').how)));
  // o contrato muda o que o acordo diz que muda, e só isso
  const pt = cab({ contract: '10/12' });
  eq('10/12: o salário é o do contrato', nb(val(pt, 'base')), E(cabAe.monthlyBase('FA', { contract: '10/12' })));
  eq('10/12: a doença também', nb(val(pt, 'sick')), E(cabAe.sickDay('FA', '2026-12', '10/12')));
  eq('10/12: o WFLY é o de tempo inteiro (Anexo I.14)', val(pt, 'wfly'), val(b, 'wfly'));
  eq('9/3: o mês não é sempre igual, dizem-se as duas pontas', nb(val(cab({ contract: '9/3' }), 'base')), `${E(cabAe.baseRange('FA', { contract: '9/3' }).min).replace(' €', '')} a ${E(cabAe.baseRange('FA', { contract: '9/3' }).max)}`);
  // o que a lei decide e o ecrã não pode esconder
  yes('SNC: a condição inteira (48 h, 2 h, a assistência)', /48 horas/.test(rule(b, 'snc').how) && /2 horas/.test(rule(b, 'snc').how) && /assistência/.test(rule(b, 'snc').how));
  yes('RDP: 119 minutos e é preciso reclamar', /119 minutos/.test(rule(b, 'rdp').how) && /reclam/.test(rule(b, 'rdp').how));
  yes('DDO: a folga não é devolvida', /não é devolvida/.test(rule(b, 'ddo').how));
  yes('IDO: pernoita não programada num dia de folga, e a folga volta', /pernoita não programada/.test(rule(b, 'ido').how) && /outro dia/.test(rule(b, 'ido').how));
  yes('posicionamento: o acordo não diz onde acaba cada duração', /não diz/.test(rule(b, 'pos').how));
  yes('assistência no aeroporto: com e sem chamada, às 4 horas', /[Ss]e te chamarem/.test(rule(b, 'adty').how) && /4 horas/.test(rule(b, 'adty').how) && /setor(es)? médio/.test(rule(b, 'adty').how));
  yes('bónus: diz que é estimativa', /estimativa/.test(rule(b, 'bonus').per) && /pode ser menos/.test(rule(b, 'bonus').how));
  eq('exemplo do per diem', nb(rule(b, 'perdiem').example), 'Lisboa a Madrid e volta: 2 × 16,80 € = 33,60 €');
  eq('exemplo da pernoita', nb(rule(b, 'pernoita').example), '2 noites: 92,00 €');
  yes('per diem: as quatro distâncias com o valor de cada uma', ['16,80', '25,20', '31,50', '52,50'].every((v) => rule(b, 'perdiem').how.includes(v)));
}

// ═══ 3 · OS PILOTOS ═══
{
  const p = pil();
  eq('voar, FO', sub(p, 'voar').rules.map((r) => [r.id, nb(r.value)]), [['perdiem', '36,48 a 114,00 €'], ['pernoita', '91,20 €'], ['ferias', '91,20 €'], ['pos', '36,48 a 114,00 €'], ['dom', '45,60 €'], ['turn', '22,80 a 68,40 €']]);
  eq('mudanças, FO', sub(p, 'mudancas').rules.map((r) => [r.id, nb(r.value)]), [['snc', '60,00 €'], ['ddo', '283,32 €'], ['ido', '566,64 €'], ['wfly', '708,30 €'], ['soc', '91,20 €']]);
  yes('os pilotos não têm RDP', !rule(p, 'rdp'));
  eq('terra, FO', sub(p, 'terra').rules.map((r) => [r.id, nb(r.value)]), [['adty', '45,60 a 91,20 €'], ['adhoc', '136,80 €'], ['ofc4', '68,40 €'], ['ofc8', '136,80 €']]);
  yes('instrutor: só para quem o é, ou CPT e SFO', !rule(p, 'instr') && !!rule(pil({ instructorRated: true }), 'instr') && !!rule(pil({ instructorRated: true }), 'ltc') && !!rule(pil({ category: 'CPT' }), 'instr'));
  eq('base, FO: sem permanência nem retenção', sub(p, 'base').rules.map((r) => r.id), ['base', 'ns', 'benefits', 'sick', 'pregnancy', 'bonus']);
  eq('SFO: a permanência', nb(val(pil({ category: 'SFO' }), 'loyalty')), '4 570,28 €');
  eq('CPT: a permanência, do 2.º ao 10.º ano', nb(val(pil({ category: 'CPT' }), 'loyalty')), '8 049,99 a 24 149,96 €');
  eq('PPY 8/12: a retenção de maio', nb(val(pil({ contract: 'PPY 8/12' }), 'retention')), '9 441,59 €');
  yes('PPY de estilo de vida: sem retenção', !rule(pil({ contract: 'PPY 8/12', lifestyle: true }), 'retention'));
  // SNC reforçado: de abril a outubro, as duas pontas
  eq('SNC em julho: 60 certos, até 240', nb(val(pil({ now: new Date(2027, 6, 10) }), 'snc')), '60,00 a 240,00 €');
  yes('SNC: diz quando pode valer 240', /240,00/.test(rule(p, 'snc').how) && /abril a outubro/.test(rule(p, 'snc').how));
  // DDO/IDO/WFLY a tempo parcial: o acordo tem duas leituras, o ecrã mostra as duas
  eq('PPY 8/12: o DDO tem duas pontas', nb(val(pil({ contract: 'PPY 8/12' }), 'ddo')), '188,88 a 283,32 €');
  yes('e diz porquê', /duas leituras/.test(rule(pil({ contract: 'PPY 8/12' }), 'ddo').how) && !/duas leituras/.test(rule(p, 'ddo').how));
  for (const [c, pct] of [['CPT', '10 %'], ['SFO', '10 %'], ['FO', '7,5 %'], ['SO', '5 %']]) yes(`bónus ${c}: ${pct} da base anual`, nb(rule(pil({ category: c }), 'bonus').how).includes(pct));
  yes('serviço no aeroporto: 3 h 59 e 4 horas, com e sem chamada', /3 h 59/.test(nb(rule(p, 'adty').how)) && /4 horas/.test(rule(p, 'adty').how) && /[Ss]e te chamarem/.test(rule(p, 'adty').how));
  yes('setor nominal: diz que sobe com o IPC', /IPC/.test(rule(p, 'ns').how));
}

// ═══ 4 · A LEI ═══
{
  const b = cab(), p = pil();
  eq('horas de voo', sub(b, 'voo').rules.map((r) => [r.name, nb(r.value), r.cite]), [['Em 28 dias', '100 h', 'ORO.FTL.210(b)(1)'], ['No ano civil', '900 h', 'ORO.FTL.210(b)(2)'], ['Em 12 meses', '1000 h', 'ORO.FTL.210(b)(3)']]);
  eq('horas de serviço', sub(b, 'servico').rules.map((r) => [r.name, nb(r.value), r.cite]), [['Em 7 dias', '60 h', 'ORO.FTL.210(a)(1)'], ['Em 14 dias', '110 h', 'ORO.FTL.210(a)(2)'], ['Em 28 dias', '190 h', 'ORO.FTL.210(a)(3)']]);
  eq('PSV e repouso', sub(b, 'psv').rules.map((r) => [r.name, nb(r.value), r.cite]), [['Num dia de voo', 'até 13 h', 'ORO.FTL.205(b)'], ['Repouso na base', 'desde 12 h', 'ORO.FTL.235(a)(1)'], ['Repouso fora da base', 'desde 10 h', 'ORO.FTL.235(b)']]);
  const law = (x) => ['voo', 'servico', 'psv'].map((k) => sub(x, k));
  eq('a lei é a mesma para piloto e cabine', law(b), law(p));
  eq('a folha da lei di-lo', sub(b, 'voo').sub, 'igual para piloto e cabine');
  yes('o repouso conta também o serviço anterior', ['restHome', 'restAway'].every((k) => /serviço anterior/.test(rule(b, k).how)));
  yes('a lei abre o regulamento', sub(b, 'voo').rules.every((r) => r.url === FTL_SOURCES[0].url));
}

// ═══ 5 · O QUE CADA REGRA DIZ ═══
const all = [['cabine', cab()], ['cabine CM', cab({ category: 'CM' })], ['cabine FA1 9/3', cab({ category: 'FA1', contract: '9/3' })], ['pilotos', pil()], ['CPT instrutor', pil({ category: 'CPT', instructorRated: true })], ['PPY', pil({ contract: 'PPY 8/12', category: 'SFO' })]];
for (const [who, b] of all) {
  const ids = b.rules.map((r) => r.id);
  eq(`${who}: nenhum id repetido`, ids.length, new Set(ids).size);
  for (const r of b.rules) {
    yes(`${who} · ${r.id}: valor, frase, citação e texto oficial`, !!(r.name && r.value && r.how && r.cite && r.where && /^https:\/\//.test(r.url)), JSON.stringify(r));
    // Com dois valores à direita sobra pouco espaço: a linha diz só a sigla (ou o "por quê") e a cláusula. A frase inteira fica na regra.
    if (/\d.*[\s\u00a0](a|to)[\s\u00a0].*\d/.test(r.value)) yes(`${who} · ${r.id}: a linha de um intervalo é curta`, r.line === `${r.tag || r.per.split(',')[0]} · ${r.cite}`, r.line);
    yes(`${who} · ${r.id}: sem NaN, null nem undefined`, !/NaN|null|undefined/.test(JSON.stringify([r.value, r.how, r.example || '', r.line, r.per || ''])));
    yes(`${who} · ${r.id}: sem as abreviaturas antigas`, !/×NS|÷|Σ|\bNS\b|€\d/.test([r.value, r.how, r.example, r.line].join(' ')), r.how);
    yes(`${who} · ${r.id}: o nome cabe numa linha`, r.name.length <= 28, r.name);
    yes(`${who} · ${r.id}: o € tem cêntimos`, (nb([r.value, r.how, r.example].join(' ')).match(/\d[\d ]*(,\d+)? ?€/g) || []).every((x) => /,\d{2} ?€$/.test(x)), r.how);
  }
  yes(`${who}: a citação do acordo diz de que acordo é`, b.rules.filter((r) => !/^ORO/.test(r.cite)).every((r) => /do acordo d(a cabine|os pilotos)$/.test(r.where)));
}
eq('por extenso: cláusula', rule(cab(), 'pernoita').where, 'Cláusula 56.ª do acordo da cabine');
eq('por extenso: artigo', rule(pil(), 'pernoita').where, 'Artigo 39.º do acordo dos pilotos');
eq('por extenso: anexo', rule(cab(), 'ns').where, 'Anexo I.2 do acordo da cabine');
eq('por extenso: a lei', rule(cab(), 'fl28').where, 'ORO.FTL.210(b)(1), a lei europeia');

// ═══ 6 · A PROCURA ═══
{
  const b = cab(), p = pil(), ids = (x, q) => searchLibrary(x, q).rules.map((r) => r.id);
  eq('folga', ids(b, 'folga'), ['ddo', 'ido', 'wfly']);
  eq('sem acentos nem maiúsculas', ids(b, 'FERIAS').slice(0, 1), ['ferias']);
  eq('pela sigla', ids(b, 'snc').slice(0, 1), ['snc']);
  eq('pela sigla em inglês, com o ecrã em português', ids(b, 'night stop').slice(0, 1), ['pernoita']);
  eq('paragem noturna = pernoita', ids(p, 'paragem noturna').slice(0, 1), ['pernoita']);
  eq('pela cláusula', ids(b, 'cl. 68'), ['ddo', 'ido']);
  eq('pelo artigo da lei', ids(b, '210(b)'), ['fl28', 'flYear', 'fl12']);
  yes('duas palavras, por qualquer ordem', ids(b, 'base repouso').includes('restHome'));
  yes('o nome vem antes de quem só o menciona', ids(b, 'posicionamento')[0] === 'pos' && ids(b, 'posicionamento').includes('ground'));
  eq('nada', [ids(b, 'xyz').length, searchLibrary(b, 'xyz').texts.length], [0, 0]);
  eq('vazio não procura', [ids(b, '  ').length, searchLibrary(b, '').texts.length], [0, 0]);
  eq('os textos também se procuram', searchLibrary(b, 'euratom').texts.map((t) => t.key), ['euratom']);
  eq('o total', searchLibrary(b, 'folga').total, 3);
}

// ═══ 7 · EM INGLÊS ═══
{
  const PT = /[ãõçáéíóúâêô]|\b(por|dia|dias|noite|escala|folga|voo|acordo|horas|cada|serviço|valores|da|os|ou|mais)\b/i;
  for (const [who, b] of [['cabin', cab({ lang: 'en' })], ['cabin CM 9/3', cab({ lang: 'en', category: 'CM', contract: '9/3' })], ['pilots', pil({ lang: 'en' })], ['CPT', pil({ lang: 'en', category: 'CPT', instructorRated: true })], ['PPY', pil({ lang: 'en', category: 'SFO', contract: 'PPY 8/12' })]]) {
    for (const g of b.groups) { yes(`${who}: ${g.title}`, !PT.test(g.title), g.title); for (const r of g.rows) yes(`${who}: ${r.title}`, !PT.test(`${r.title} ${r.sub}`.replace(/Diário da República|Boletim do Trabalho e Emprego/, '')), `${r.title} · ${r.sub}`); }
    yes(`${who}: a frase do topo`, !PT.test(b.lead), b.lead);
    for (const r of b.rules) yes(`${who} · ${r.id}`, !PT.test([r.name, r.line, r.value, r.how, r.example || '', r.where].join(' | ')), [r.name, r.line, r.value, r.how, r.example || '', r.where].join(' | '));
  }
  const b = cab({ lang: 'en' });
  eq('o dinheiro em inglês', [val(b, 'pernoita'), nb(val(b, 'perdiem')), val(b, 'base')], ['€46.00', '€16.80 to €52.50', '€1,346.57']);
  eq('a cláusula em inglês', [rule(b, 'pernoita').cite, rule(b, 'pernoita').where], ['Cl. 56', 'Clause 56 of the cabin agreement']);
  eq('as mesmas regras nas duas línguas', b.rules.map((r) => r.id), cab().rules.map((r) => r.id));
}

// ═══ 8 · OS OUTROS CASOS ═══
{
  const none = libraryBoard({ company: { slug: 'ryanair', name: 'Ryanair' }, isPilot: false, ae: null, category: null, now: NOW, lang: 'pt' });
  eq('sem acordo na app: a lei e os textos', none.groups.map((g) => g.key), ['law', 'texts']);
  eq('e a frase não promete o acordo', none.lead, 'A lei europeia. Cada número diz de onde vem.');
  eq('nem há linha do acordo', none.groups[1].rows.map((r) => r.key), ['texts']);
  yes('os portais do BTE continuam lá', none.texts.some((s) => s.items.some((x) => x.key === 'bte')));
  // sem categoria: um exemplo, dito
  const ex = cab({ category: null });
  eq('sem categoria: é um exemplo e di-lo', sub(ex, 'voar').sub, 'exemplo de FA: falta a tua categoria no Perfil');
  // a TAP continua a funcionar com o catálogo dela (a vez dela vem depois)
  const tp = libraryBoard({ company: TAP, isPilot: true, ae: getAe(TAP, 'pilot'), category: 'CTE', now: NOW, lang: 'pt' });
  yes('TAP: tem assuntos e regras', tp.groups[1].key === 'ae' && tp.groups[1].rows.length === 4 && tp.rules.some((r) => /Per diem A/.test(r.name)));
  yes('TAP: a percentagem em euros da tua categoria', tp.rules.some((r) => /Para ti \(CTE, 2026\)/.test(r.how)));
  yes('TAP: cada regra tem valor e texto oficial', tp.rules.every((r) => r.value && r.how && r.cite && /^https:/.test(r.url)));
  const tc = libraryBoard({ company: TAP, isPilot: false, ae: getAe(TAP, 'cabin'), category: 'CAB3', now: NOW, lang: 'pt' });
  yes('TAP cabine: idem', tc.groups[1].rows.length === 4 && tc.rules.every((r) => r.value && r.how && /^https:/.test(r.url)));
  // o acordo da cabine acaba a 31 de janeiro de 2027
  const late = cab({ now: new Date(2027, 1, 3) });
  eq('fora de prazo: di-lo', late.groups[2].rows[0].sub, 'Diário da República, acabou a 31 jan 2027');
  yes('e os valores passam a referência', /valores de referência/.test(sub(late, 'voar').sub));
  // FA1 num ano sem salário mínimo publicado: não se inventa
  const f27 = cab({ category: 'FA1', now: new Date(2027, 0, 10) });
  eq('FA1 em 2027: o salário mínimo por publicar', val(f27, 'base'), 'por publicar');
  yes('e o que depende dele sai', !rule(f27, 'cash') && !rule(f27, 'wfly') && !!rule(f27, 'pernoita'));
}

console.log(`\nBiblioteca por assunto — ${ok} certos, ${fail} errados`);
if (fail) process.exit(1);
