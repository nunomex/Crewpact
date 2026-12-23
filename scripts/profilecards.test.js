/*
 * Golden do PERFIL (data/profileCards.js) — PURO, sem rede nem React. O que vai para onde na página da aba Perfil: a A "tudo em lista"
 * de design/perfil-7.html com os cartões pequenos da 1 de design/perfil-8.html (escolhas do Nuno, 2026-12-23):
 *   · o topo diz quem és numa linha: o nome, a categoria e a companhia "desde", o galão com a cidade da base, e o contrato;
 *   · os sítios em grupos de três, cada linha já com a resposta (o prazo mais perto, a próxima pernoita, a chegada de hoje…);
 *   · o LARANJA só com alguma coisa para tratar: um documento a 30 dias (validityStatus) e o que está por reclamar; o vermelho só
 *     no que já caducou. Com o aviso em cima, a linha das Validades não repete o prazo: diz quantos documentos há;
 *   · nada inventado: sem documentos, sem pernoitas, sem voos ou sem serviços feitos, a linha di-lo;
 *   · as companhias "em breve" = as que a app ainda não sabe ler (data/rosterCodes · isRosterPending), como na entrada.
 * Executar:  node scripts/profilecards.test.js   (ou: npm run test:profilecards)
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
const { profileTop, nearestValidity, profileBoard, soonAirlinesText } = require(path.resolve('data/profileCards.js'));
const { topGiant, commonGiant } = require(path.resolve('data/homeCards.js'));

let ok = 0, fail = 0;
const eq = (label, got, exp) => {
  const g = JSON.stringify(got), e = JSON.stringify(exp);
  if (g === e) ok++; else { fail++; console.log(`✗ ${label}\n    tem:    ${g}\n    devia:  ${e}`); }
};
const yes = (label, cond, extra = '') => { if (cond) ok++; else { fail++; console.log(`✗ ${label}${extra ? ` — ${extra}` : ''}`); } };
const TODAY = new Date('2026-11-14T12:00:00');

// ═══ O TOPO — quem és, numa linha ═══
const TOP = profileTop({ lang: 'pt', crewType: 'pilot', name: 'Rita Almeida', category: 'FO', categoryLabel: 'Oficial-piloto', base: 'LIS', baseCity: 'Lisboa', companyName: 'easyJet', startISO: '2019-03-01', contract: '12/12' });
eq('topo · o título é o nome, sem pílulas (pareciam filtros)', [TOP.title, TOP.pill, TOP.pill2], ['Rita Almeida', null, null]);
eq('topo · a frase: a categoria, a companhia e desde quando', TOP.what, 'Oficial-piloto na easyJet desde 2019');
eq('topo · o galão com a cidade da base ao lado', TOP.giant, { l1: 'FO', unit: 'Lisboa' });
eq('topo · um só facto: o contrato (o código)', TOP.facts, [{ v: '12/12', l: 'contrato', tone: null }]);
eq('topo · a categoria sem maiúsculas a meio', profileTop({ crewType: 'cabin', category: 'FA', categoryLabel: 'Tripulante de Cabine', companyName: 'easyJet' }).what, 'Tripulante de cabine na easyJet');
eq('topo · as siglas ficam', profileTop({ crewType: 'cabin', category: 'SC1', categoryLabel: 'Supervisor (S/C 1)', companyName: 'TAP Air Portugal' }).what, 'Supervisor (S/C 1) na TAP Air Portugal');
eq('topo · a frase não cabe: sai o "desde", nunca se corta a meio', [335, 200].map((width) => profileTop({ crewType: 'cabin', category: 'FA', categoryLabel: 'Tripulante de Cabine', companyName: 'easyJet', startISO: '2019-03-01', width }).what), ['Tripulante de cabine na easyJet desde 2019', 'Tripulante de cabine na easyJet']);
eq('topo · sem categoria: a função; sem companhia, só ela', [profileTop({ crewType: 'pilot', companyName: 'easyJet' }).what, profileTop({ crewType: 'cabin' }).what], ['Piloto na easyJet', 'Tripulante de cabine']);
eq('topo · um nome que não cabe ao lado das Notificações: o primeiro e o último, nunca cortado', [400, 230, 90].map((nameWidth) => profileTop({ crewType: 'cabin', name: ' Maria Francisca  Albuquerque Vasconcelos', nameWidth }).title), ['Maria Vasconcelos', 'Maria Vasconcelos', 'Maria']);
eq('topo · com espaço, o nome inteiro', profileTop({ crewType: 'cabin', name: ' Maria Francisca  Albuquerque Vasconcelos', nameWidth: 900 }).title, 'Maria Francisca Albuquerque Vasconcelos');
eq('topo · sem nome: "O teu perfil"', profileTop({ crewType: 'pilot' }).title, 'O teu perfil');
eq('topo · sem categoria: um traço, nunca vazio; sem cidade, o código da base; sem base, nada', [profileTop({ crewType: 'pilot', base: 'XYZ' }).giant, profileTop({ crewType: 'pilot' }).giant], [{ l1: '—', unit: 'XYZ' }, { l1: '—', unit: null }]);
eq('topo · sem contrato: sem factos (nada inventado)', profileTop({ crewType: 'pilot', category: 'FO', base: 'LIS' }).facts, []);
eq('topo · em inglês', (({ what, facts }) => [what, facts[0].l])(profileTop({ lang: 'en', crewType: 'pilot', category: 'FO', categoryLabel: 'First Officer', companyName: 'easyJet', startISO: '2019-03-01', contract: '12/12' })), ['First Officer at easyJet since 2019', 'contract']);
for (const [k, t] of [['FO/Lisboa', TOP],
  ['SFO/Faro PPY 9/12', profileTop({ crewType: 'pilot', category: 'SFO', base: 'FAO', baseCity: 'Faro', contract: 'PPY 9/12' })],
  ['CMP/Porto', profileTop({ crewType: 'cabin', category: 'CMP', base: 'OPO', baseCity: 'Porto', contract: '14-14' })],
  ['CPT/Lisboa', profileTop({ crewType: 'pilot', category: 'CPT', base: 'LIS', baseCity: 'Lisboa', contract: '12/12' })]]) {
  const a = topGiant(t, 350), b = topGiant(t, 335);
  yes(`topo · ${k} · cabe numa linha com o contrato ao lado (390 e 375)`, a.fits && b.fits, `${a.size}/${b.size}`);
}

// ═══ A VALIDADE MAIS PERTO — o "a expirar" da app (30 dias); a barra só com o prazo da lei ═══
const VS = [
  { id: 'v1', type: 'medical', expiry: '2026-12-27' },                                                         // "válido até" escrito
  { id: 'v2', type: 'opc', program: 'geral', doneDate: '2026-06-10', expiry: '2026-12-31', expiryFrom: 'done' },                 // data feita → a lei dá o prazo
  { id: 'v3', type: 'passport', expiry: '2031-04-02' },
  { id: 'v4', type: 'licence' },                                                                                 // referência: não expira
];
const nv = nearestValidity(VS, { isPilot: true, today: TODAY, lang: 'pt' });
eq('validade · a mais perto (43 dias), sem "a expirar" (a janela é de 30)', [nv.item.id, nv.item.days, nv.item.band], ['v1', 43, 'valid']);
eq('validade · o certificado médico não tem barra (só o "válido até")', nv.bar, null);
eq('validade · um ponto por documento, do mais perto ao mais longe (a licença não conta)', nv.dots, ['valid', 'valid', 'valid']);
eq('validade · "N documentos" conta todos os guardados, como o ecrã das Validades (a licença também)', nv.saved, 4);
eq('validade · as contagens', nv.counts, { total: 3, valid: 3, expiring: 0, expired: 0, none: 0 });
const nv2 = nearestValidity([{ id: 'o', type: 'opc', program: 'geral', doneDate: '2026-06-10', expiry: '2026-12-31', expiryFrom: 'done' }], { isPilot: true, today: TODAY });
yes('validade · o OPC tem barra: o tempo gasto desde a data feita (a lei dá 6 meses)', nv2.bar != null && nv2.bar > 0.7 && nv2.bar < 0.8, String(nv2.bar));
const nv3 = nearestValidity([{ id: 'a', type: 'medical', expiry: '2026-11-30' }, { id: 'b', type: 'passport', expiry: '2026-11-01' }, { id: 'c', type: 'medical' }], { isPilot: true, today: TODAY });
eq('validade · o caducado vem primeiro; o sem data no fim', [nv3.item.id, nv3.item.band, nv3.dots], ['b', 'expired', ['expired', 'expiring', 'none']]);
eq('validade · a 16 dias está "a expirar"', nearestValidity([{ id: 'a', type: 'medical', expiry: '2026-11-30' }], { isPilot: true, today: TODAY }).item.band, 'expiring');
eq('validade · o inglês nível 6 não expira: não conta como sem data', nearestValidity([{ id: 'l', type: 'lang', level: 6, expiry: null }], { isPilot: true, today: TODAY }), null);
eq('validade · sem documentos: nada', nearestValidity([], { isPilot: true, today: TODAY }), null);
eq('validade · só sem data: os pontos, sem "a mais perto"', nearestValidity([{ id: 'a', type: 'medical' }], { isPilot: true, today: TODAY }).item, null);

// ═══ AS LINHAS — os sítios, cada um já com a resposta ═══
const NOW = '2026-11-14';
const UP = (x) => ({ total: 2, up: [{ st: 'LGW', city: 'Londres Gatwick', iso: '2026-11-17', state: 'next', hotel: { name: 'X' }, ...x }] });
const ARR = { title: 'Lisboa, hoje às 14:15', send: true };
const B = (x = {}) => profileBoard({ nv, hotels: UP(), arrival: ARR, report: 'outubro, 14 serviços', claims: [], changes: 'nada por reclamar', now: NOW, lang: 'pt', ...x });
const row = (b, k) => b.groups.flat().find((r) => r.k === k);
const said = (r) => [r.title, r.sub, r.val];
eq('linhas · os grupos: o dia a dia, os papéis, tu', B().groups.map((g) => g.map((r) => r.k)), [['validades', 'hoteis', 'familia'], ['relatorios', 'mudancas', 'biblioteca'], ['trabalho', 'conta']]);
eq('linhas · nada para tratar: sem avisos', B().hots, []);
eq('linhas · as validades: o documento mais perto e os dias', said(row(B(), 'validades')), ['Validades', 'Médico Classe 1, até 27 dez 2026', '43 dias']);
eq('linhas · os hotéis: a próxima pernoita e daqui a quantos dias', said(row(B(), 'hoteis')), ['Hotéis', 'Londres Gatwick, ter 17 nov', '3 dias']);
eq('linhas · a família: a chegada de hoje, com "Enviar"', [row(B(), 'familia').sub, row(B(), 'familia').send], ['Lisboa, hoje às 14:15', true]);
eq('linhas · os relatórios, as mudanças e a biblioteca', ['relatorios', 'mudancas', 'biblioteca'].map((k) => row(B(), k).sub), ['outubro, 14 serviços', 'nada por reclamar', 'a lei e os acordos']);
eq('linhas · o trabalho e a conta só com o nome', ['trabalho', 'conta'].map((k) => said(row(B(), k))), [['O teu trabalho', null, null], ['A tua conta', null, null]]);
// o que muda
eq('hotéis · amanhã é 1 dia; hoje e agora dizem-se assim', [said(row(B({ hotels: UP({ iso: '2026-11-15' }) }), 'hoteis'))[2], said(row(B({ hotels: UP({ iso: NOW, state: 'today' }) }), 'hoteis'))[2], said(row(B({ hotels: UP({ iso: '2026-11-13', state: 'now' }) }), 'hoteis'))[2]], ['1 dia', 'hoje', 'agora']);
eq('hotéis · falta o hotel da próxima pernoita', row(B({ hotels: UP({ hotel: null }) }), 'hoteis').sub, 'Londres Gatwick, falta o hotel');
eq('hotéis · um aeroporto sem nome no catálogo: o código', row(B({ hotels: UP({ city: null }) }), 'hoteis').sub, 'LGW, ter 17 nov');
eq('hotéis · sem pernoitas: quantos guardaste', [1, 3, 0].map((total) => said(row(B({ hotels: { total, up: [] } }), 'hoteis')).slice(1)), [['1 hotel guardado', null], ['3 hotéis guardados', null], ['guarda-o uma vez, a app lembra-se', null]]);
eq('família · sem voo hoje: o próximo, sem "Enviar"', [row(B({ arrival: { title: 'Porto, sáb 26 dez', send: false } }), 'familia').send, row(B({ arrival: { title: 'Envia-se no dia do voo', send: false } }), 'familia').sub], [false, 'envia-se no dia do voo']);
eq('relatórios · ainda sem serviços feitos', row(B({ report: null }), 'relatorios').sub, 'ainda sem serviços feitos');
eq('mudanças · só quando o acordo as paga', B({ changes: null }).groups[1].map((r) => r.k), ['relatorios', 'biblioteca']);
eq('trabalho · o que falta confirmar leva o sinal', [1, 2].map((toConfirm) => { const r = row(B({ toConfirm }), 'trabalho'); return [r.sub, r.val, r.sign]; }), [['1 por confirmar', null, true], ['2 por confirmar', null, true]]);
eq('trabalho · nada por confirmar: sem sinal', row(B(), 'trabalho').sign, undefined);
// os avisos
const V = (list) => nearestValidity(list, { isPilot: true, today: TODAY });
const med = (expiry, id = 'a') => ({ id, type: 'medical', expiry });
const hot1 = B({ nv: V([med('2026-11-26'), { id: 'p', type: 'passport', expiry: '2031-04-02' }]) });
eq('aviso · a 12 dias: laranja, e leva às validades', hot1.hots, [{ k: 'validades', tone: 'alert', title: 'Médico Classe 1 · caduca em 12 dias', sub: 'até 26 nov 2026' }]);
eq('aviso · a linha não repete o prazo: diz quantos documentos há', said(row(hot1, 'validades')), ['Validades', '2 documentos', null]);
eq('aviso · hoje e amanhã', ['2026-11-14', '2026-11-15'].map((d) => B({ nv: V([med(d)]) }).hots[0].title), ['Médico Classe 1 · caduca hoje', 'Médico Classe 1 · caduca amanhã']);
eq('aviso · já caducou: vermelho', B({ nv: V([med('2026-11-11')]) }).hots, [{ k: 'validades', tone: 'stop', title: 'Médico Classe 1 · caducou há 3 dias', sub: 'era válido até 11 nov 2026' }]);
eq('aviso · caducou ontem', B({ nv: V([med('2026-11-13')]) }).hots[0].title, 'Médico Classe 1 · caducou ontem');
eq('aviso · mais do que um: um só cartão', B({ nv: V([med('2026-11-26'), { id: 'p', type: 'passport', expiry: '2026-12-01' }]) }).hots.map((h) => h.sub), ['até 26 nov 2026 · e mais 1']);
const CL = { ym: '2026-11', title: 'Até 20,00 € por reclamar', sub: 'SNC de quarta, 9 nov · falta confirmares' };
eq('aviso · por reclamar: laranja, e leva ao mês', B({ claims: [CL], changes: '1 por confirmar' }).hots, [{ k: 'mudancas', tone: 'alert', title: CL.title, sub: CL.sub, ym: '2026-11' }]);
eq('aviso · com a prova feita não há aviso: a linha di-lo', (({ hots, groups }) => [hots, groups[1][1].sub])(B({ claims: [{ ...CL, done: true }], changes: 'prova feita' })), [[], 'prova feita']);
eq('aviso · os dois: primeiro o documento', B({ nv: V([med('2026-11-26')]), claims: [CL] }).hots.map((h) => h.k), ['validades', 'mudancas']);
eq('os nomes compridos só com o princípio, na linha e no aviso', (() => { const N = (d) => nearestValidity([{ id: 't', type: 'triennial', expiry: d }], { today: TODAY }); return [row(B({ nv: N('2027-01-10') }), 'validades').sub, B({ nv: N('2026-11-20') }).hots[0].title]; })(), ['Módulos trienais, até 10 jan 2027', 'Módulos trienais · caduca em 6 dias']);
// sem documentos
eq('validades · sem documentos: para que serve', said(row(B({ nv: null }), 'validades')), ['Validades', 'guarda as datas, a app avisa antes', null]);
eq('validades · só sem data: falta a data', row(B({ nv: V([{ id: 'a', type: 'medical' }]) }), 'validades').sub, '1 documento, falta a data');
eq('validades · 1 dia não se conta como aviso a mais: longe, o ano diz mais do que os dias', said(row(B({ nv: V([{ id: 'p', type: 'passport', expiry: '2031-04-02' }]) }), 'validades')), ['Validades', 'Passaporte, até 2 abr 2031', null]);
eq('em inglês', (() => { const b = profileBoard({ nv: nearestValidity([med('2026-11-26')], { isPilot: true, today: TODAY, lang: 'en' }), hotels: UP(), arrival: { title: 'Lisbon, today at 14:15', send: true }, report: 'October, 14 duties', claims: [], changes: 'nothing to claim', toConfirm: 1, now: NOW, lang: 'en' });
  return [b.hots[0].title, b.hots[0].sub, ...b.groups.flat().map((r) => [r.title, r.sub, r.val].filter(Boolean).join(' | '))]; })(),
['Class 1 Medical · expires in 12 days', 'until 26 Nov 2026', 'Currency | 1 document', 'Hotels | Londres Gatwick, Tue 17 Nov | 3 days', 'Family | Lisbon, today at 14:15', 'Reports | October, 14 duties', 'Roster changes | nothing to claim', 'Library | the law and the agreements', 'Your job | 1 to confirm', 'Your account']);

// ═══ AS COMPANHIAS "EM BREVE" — as que a app ainda não sabe ler (como na entrada) ═══
const AIR = [{ id: 'e', name: 'easyJet', slug: 'easyjet' }, { id: 't', name: 'TAP Air Portugal', slug: 'tap' }, { id: 'r', name: 'Ryanair', slug: 'ryanair' }];
eq('companhias · todas menos a easyJet', soonAirlinesText(AIR, 'e', 'pt'), 'Em breve: TAP Air Portugal e Ryanair');
eq('companhias · em inglês', soonAirlinesText(AIR, 'e', 'en'), 'Coming soon: TAP Air Portugal and Ryanair');
eq('companhias · a atual nunca entra', soonAirlinesText(AIR, 't', 'pt'), 'Em breve: Ryanair');
eq('companhias · só a easyJet: nada a dizer', soonAirlinesText([AIR[0]], null, 'pt'), null);
eq('companhias · sem catálogo', soonAirlinesText([], 'e', 'pt'), null);

console.log(`profilecards: ${ok} ok, ${fail} falhou`);
if (require.main === module) process.exit(fail ? 1 : 0);
