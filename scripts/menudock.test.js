/*
 * O MENU EM PEÇAS SOLTAS (data/menuDock.js) — PURO. A B de design/menu-dobra-4.html, escolhida pelo Nuno a 2026-12-23: o círculo preto
 * é sempre a ação do sítio onde se está.
 *   Parte 1 — as medidas: as peças nunca se tocam, enchem a largura e cada toque tem 44 ou mais.
 *   Parte 2 — onde se está: a página aberta dentro de uma aba, ou a raiz dela (com as quatro abas à vista).
 *   Parte 3 — nenhuma página fica sem nome no menu: lê as rotas de App.js e as linhas de "O teu trabalho".
 *   Parte 4 — a ação de cada sítio, uma por página (a ideia 1 de design/botao-menu-3.html): nas abas é o Simular; numa página sem nada
 *             para fazer o botão sai, e o nome dela ocupa a largura.
 *   Parte 5 — a linha por baixo do nome.
 *   Parte 6 — o movimento: a meio da dobra há sempre alguma coisa escrita nas cápsulas.
 *   Parte 7 — a lista que sobe do círculo, onde há coisas DIFERENTES para fazer (a ideia 2 do mesmo esboço, só nos Relatórios).
 * Executar:  node scripts/menudock.test.js   (ou: npm run test:menu)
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
const M = require(path.resolve('data/menuDock.js'));

let ok = 0, fail = 0;
const eq = (label, got, exp) => { const g = JSON.stringify(got), e = JSON.stringify(exp); if (g === e) ok++; else { fail++; console.log(`✗ ${label}: ${g} ≠ ${e}`); } };
const yes = (label, cond, extra = '') => { if (cond) ok++; else { fail++; console.log(`✗ ${label} ${extra}`); } };

// ═══ 1 · AS MEDIDAS ═══
eq('390 · as do esboço', M.dock(390), { tabs: { left: 12, width: 296 }, act: { left: 316, width: 62 }, page: { left: 82, width: 226 }, solo: { left: 82, width: 296 }, tab: 72 });
for (const w of [320, 375, 390, 393, 402, 430, 440]) {
  const d = M.dock(w);
  yes(`${w} · abertas: 8 entre a cápsula das abas e o círculo`, d.act.left - (d.tabs.left + d.tabs.width) === 8);
  yes(`${w} · dobradas: 8 entre o círculo da aba e a página`, d.page.left - (d.tabs.left + M.DOCK.h) === 8);
  yes(`${w} · dobradas: 8 entre a página e o círculo da ação`, d.act.left - (d.page.left + d.page.width) === 8);
  yes(`${w} · acabam a 12 da margem`, w - (d.act.left + d.act.width) === 12);
  yes(`${w} · sem botão, o nome da página começa no mesmo sítio e vai até à margem`, d.solo.left === d.page.left && w - (d.solo.left + d.solo.width) === 12);
  yes(`${w} · cada aba tem 44 ou mais`, d.tab >= 44, String(d.tab));
  yes(`${w} · as quatro abas cabem na cápsula`, d.tab * 4 + 2 * M.DOCK.pad <= d.tabs.width + 0.01);
}
eq('o fundo: com a linha do iPhone', M.menuBottom(34), 22);
eq('o fundo: num iPhone com botão', M.menuBottom(0), 12);

// ═══ 2 · ONDE SE ESTÁ ═══
const root = (n) => ({ key: `${n}-1`, name: n });
const st = (index, tabs) => ({ index, routes: tabs });
const perfil = (...rs) => ({ key: 'Perfil-1', name: 'Perfil', state: { index: rs.length - 1, routes: rs } });
const four = (p) => [root('Início'), root('Escala'), root('Estatísticas'), p];
eq('numa aba acabada de abrir (sem estado) não há página', M.focusedPage(st(0, four(root('Perfil')))), null);
eq('na raiz do Perfil também não', M.focusedPage(st(3, four(perfil(root('PerfilMain'))))), null);
eq('nas Validades, dentro do Perfil', M.focusedPage(st(3, four(perfil(root('PerfilMain'), root('Validades'))))), { key: 'Validades-1', name: 'Validades', params: null });
eq('uma página aberta noutra aba não conta', M.focusedPage(st(0, four(perfil(root('PerfilMain'), root('Validades'))))), null);
eq('duas páginas por cima: conta a última', M.focusedPage(st(3, four(perfil(root('PerfilMain'), root('PerfilTrabalho'), { key: 'pp', name: 'PerfilPagina', params: { kind: 'base' } })))), { key: 'pp', name: 'PerfilPagina', params: { kind: 'base' } });
eq('aberta de fora, antes de a aba existir: já se sabe a página', M.focusedPage(st(3, four({ ...root('Perfil'), params: { screen: 'Biblioteca' } }))), { key: null, name: 'Biblioteca', params: null });
eq('uma raiz pedida de fora não é página', M.focusedPage(st(1, [root('Início'), { ...root('Escala'), params: { screen: 'EscalaMain' } }])), null);
eq('a raiz de cada aba', M.TAB_ROOT, { 'Início': 'Home', Escala: 'EscalaMain', Perfil: 'PerfilMain' });

// ═══ 3 · NENHUMA PÁGINA SEM NOME ═══
const app = fs.readFileSync('App.js', 'utf8');
const rotas = [...new Set([...app.matchAll(/<Stack\.Screen\s+name="([^"]+)"/g)].map((x) => x[1]))].filter((n) => n !== 'Tabs' && !Object.values(M.TAB_ROOT).includes(n));
yes('App.js tem páginas', rotas.length >= 9, String(rotas.length));
for (const n of rotas) yes(`a página "${n}" tem nome no menu`, !!M.MENU_PAGES[n]);
for (const n of Object.keys(M.MENU_PAGES)) yes(`"${n}" existe em App.js`, rotas.includes(n));
const job = fs.readFileSync('screens/TrabalhoScreen.js', 'utf8');
const kinds = [...new Set([...job.matchAll(/\{ k: '([a-z]+)', label:/g)].map((x) => x[1]))];
yes('"O teu trabalho" tem linhas', kinds.length >= 10, String(kinds.length));
for (const k of kinds) yes(`a definição "${k}" tem nome no menu`, !!M.MENU_KINDS[k]);
const icons = fs.readFileSync('components/Icon.js', 'utf8');
const temIcone = (n) => new RegExp(`^\\s{2}'?${n}'?:`, 'm').test(icons);
for (const [n, d] of [...Object.entries(M.MENU_PAGES), ...Object.entries(M.MENU_KINDS)]) {
  yes(`"${n}" tem um ícone que existe`, temIcone(d.icon), d.icon);
  // a cápsula tem 141 pontos para o nome a 375, a 17: ~16 letras
  for (const lg of ['pt', 'en']) yes(`"${n}" (${lg}) cabe na cápsula`, d[lg] && d[lg].length <= 16, d[lg]);
}

// ═══ 4 · A AÇÃO DE CADA SÍTIO ═══
const at = (name, reg, lang = 'pt', params) => M.menuOf({ state: st(3, four(perfil(root('PerfilMain'), { key: 'k', name, ...(params ? { params } : {}) }))), pages: reg ? new Map([['k', reg]]) : new Map(), lang });
const press = () => {};
eq('Validades · Juntar', (({ icon, label, hint }) => ({ icon, label, hint }))(at('Validades', { press }).action), { icon: 'plus', label: 'Juntar', hint: 'Juntar um documento' });
eq('Companhia · Juntar', (({ icon, label, hint }) => ({ icon, label, hint }))(at('Companhia', { press }).action), { icon: 'plus', label: 'Juntar', hint: 'Juntar uma companhia ou uma função' });
eq('Companhia · o nome', (({ title, sub, icon }) => ({ title, sub, icon }))(at('Companhia', { sub: 'easyJet', press }).page), { title: 'Companhia', sub: 'easyJet', icon: 'plane' });
eq('as palavras', ['Validades', 'Hoteis', 'Familia', 'Relatorios', 'Disrupcao', 'Estabilidade', 'Biblioteca'].map((n) => at(n, { press }).action.label), ['Juntar', 'Juntar', 'Enviar', 'Fazer', 'Prova', 'Prova', 'Procurar']);
eq('em inglês', ['Validades', 'Familia', 'Disrupcao', 'Biblioteca'].map((n) => at(n, { press }, 'en').action.label), ['Add', 'Send', 'Proof', 'Search']);
yes('o toque é o da página', at('Validades', { press }).action.press === press);
// Dentro de uma página o Simular nunca aparece: ou é a ação dela, ou o botão sai.
const btn = (m) => (m.action ? m.action.label : m.solo ? 'sem botão' : 'por dizer');
eq('sem nada para enviar, o botão sai', btn(at('Familia', { press: null })), 'sem botão');
eq('Relatórios sem serviços feitos, Mudanças sem casos', ['Relatorios', 'Disrupcao', 'Estabilidade'].map((n) => btn(at(n, { press: null }))), ['sem botão', 'sem botão', 'sem botão']);
eq('uma página sem ação própria: sem botão, mesmo antes de se registar', ['PerfilTrabalho', 'PerfilPagina'].flatMap((n) => [btn(at(n, { press })), btn(at(n, null))]), ['sem botão', 'sem botão', 'sem botão', 'sem botão']);
eq('antes de a página dizer o que faz, o botão não se tira (senão piscava)', btn(at('Validades', null)), 'por dizer');
eq('com ação, há botão', ['Validades', 'Hoteis', 'Companhia', 'Biblioteca'].map((n) => at(n, { press }).solo), [false, false, false, false]);
eq('nas abas não há página nem ação: o botão é o Simular', M.menuOf({ state: st(0, four(root('Perfil'))), pages: new Map(), lang: 'pt' }), { page: null, action: null, solo: false });
for (const [n, a] of Object.entries(M.MENU_ACTIONS)) { yes(`a ação de "${n}" tem ícone`, temIcone(a.icon), a.icon); for (const lg of ['pt', 'en']) yes(`a ação de "${n}" (${lg}) cabe no círculo`, a[lg].length <= 8, a[lg]); }

// ═══ 5 · O NOME E A LINHA POR BAIXO ═══
eq('Validades · o nome e a linha da página', (({ title, sub, icon }) => ({ title, sub, icon }))(at('Validades', { sub: '9 documentos', press }).page), { title: 'Validades', sub: '9 documentos', icon: 'shield' });
eq('uma definição diz o seu nome', (({ title, sub }) => ({ title, sub }))(at('PerfilPagina', null, 'pt', { kind: 'base' }).page), { title: 'Base', sub: 'O teu trabalho' });
eq('uma definição que não se conhece: a casa dela', at('PerfilPagina', null, 'pt', { kind: 'xpto' }).page.title, 'O teu trabalho');
eq('a linha de cada página', [M.subs.docs(9, 'pt'), M.subs.docs(1, 'pt'), M.subs.docs(0, 'pt')], ['9 documentos', '1 documento', 'nenhum documento']);
eq('hotéis', [M.subs.hotels(4, 'pt'), M.subs.hotels(1, 'pt'), M.subs.hotels(0, 'en')], ['4 guardados', '1 guardado', 'none saved']);
eq('links', [M.subs.links(2, 'pt'), M.subs.links(1, 'pt'), M.subs.links(0, 'pt')], ['2 links ativos', '1 link ativo', 'nenhum link ativo']);
eq('a prova: quantos estão confirmados', [M.subs.proof(2, 1, 'pt'), M.subs.proof(2, 0, 'pt'), M.subs.proof(0, 0, 'pt'), M.subs.proof(3, 2, 'en')], ['1 de 2 confirmado', '2 por confirmar', 'nada este mês', '2 of 3 confirmed']);   // a Estabilidade
eq('as mudanças da escala: no menu, o nome curto', [at('Disrupcao', { press }).page.title, at('Disrupcao', { press }, 'en').page.title], ['Mudanças', 'Changes']);
eq('a prova: mais do que um confirmado', M.subs.proof(3, 2, 'pt'), '2 de 3 confirmados');

// ═══ 6 · O MOVIMENTO ═══
const lin = (q, [a, b], [x, y]) => (q <= a ? x : q >= b ? y : x + ((q - a) / (b - a)) * (y - x));
// A forma anda com a curva das folhas do iPhone e o tempo por igual: aos 15 % do tempo a forma já vai a mais de metade. Por isso o que
// é das abas (os nomes, a pastilha) sai com a FORMA: medido no ensaio, a sair com o tempo atropelavam-se uns aos outros.
const curve = (x) => { let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const u = (lo + hi) / 2, X = 3 * (1 - u) * (1 - u) * u * 0.32 + 0; if (X + u * u * u < x) lo = u; else hi = u; } const u = (lo + hi) / 2; return 3 * (1 - u) * (1 - u) * u * 0.72 + 3 * (1 - u) * u * u + u * u * u; };
yes('a curva começa em 0 e acaba em 1', curve(0) < 0.001 && curve(1) > 0.999);
for (const [dir, name] of [[1, 'abrir'], [-1, 'voltar']]) for (let x = 0; x <= 1.0001; x += 0.05) {
  const q = dir > 0 ? x : 1 - x, f = dir > 0 ? curve(x) : 1 - curve(x);
  const tabs = lin(f, M.FADE.tabs, [1, 0]), page = lin(q, M.FADE.page, [0, 1]);
  yes(`${name}, a ${Math.round(x * 100)} %: há letra à vista`, Math.max(tabs, page) >= 0.3, `abas ${tabs.toFixed(2)} · página ${page.toFixed(2)}`);
  // As abas aproximam-se à medida que a cápsula fecha: quando o passo entre elas é menor do que um nome (a palavra "Números" a 11), já não se leem.
  const step = M.dock(390).tab * (1 - 0.65 * f);
  if (tabs > 0.02) yes(`${name}, a ${Math.round(x * 100)} %: a pastilha tapa as que ainda se veem`, lin(f, M.FADE.mark, [1, 0]) === 1);
  if (step < 46) yes(`${name}, a ${Math.round(x * 100)} %: os nomes não se atropelam`, tabs <= 0.2, `passo ${step.toFixed(0)} · abas ${tabs.toFixed(2)}`);
}
yes('no círculo, a palavra nova só entra depois de a outra sair', M.FADE.into[0] >= M.FADE.out[1]);
// Sem botão: o círculo sai no princípio, com a palavra que tinha, e a cápsula do nome toma-lhe o lugar; ao voltar, entra quando ela já encolheu.
{ const d = M.dock(390), right = (f) => d.act.left + (d.solo.left - d.act.left) * f + M.DOCK.h + (d.solo.width - M.DOCK.h) * f, wide = (f) => M.DOCK.h + (d.solo.width - M.DOCK.h) * f;
  yes('sem botão, a cápsula nasce no lugar do círculo e a ponta direita não mexe', [0, 0.25, 0.5, 0.75, 1].every((f) => Math.abs(right(f) - 378) < 0.01));
  for (let x = 0; x <= 1.0001; x += 0.05) yes(`sem botão, a abrir, a ${Math.round(x * 100)} %: nunca há um buraco no canto`, Math.max(lin(x, M.FADE.gone, [1, 0]), lin(x, M.FADE.shell, [0, 1])) >= 0.5);
  yes('… e ao fechar o círculo só volta com a cápsula já no lugar dele', wide(1 - curve(M.FADE.back[0])) <= M.DOCK.h + 24, wide(1 - curve(M.FADE.back[0])).toFixed(0));
  yes('… e acaba de entrar antes de ela desaparecer', M.FADE.back[1] <= 1 - M.FADE.shell[0]); }
eq('abrir 300, voltar 240, movimentos reduzidos 150', [M.MOVE.open, M.MOVE.close, M.MOVE.calm], [300, 240, 150]);
yes('voltar é mais rápido do que abrir', M.MOVE.close < M.MOVE.open);

// ═══ 7 · A LISTA ═══
// Escolhida pelo Nuno a 2026-12-23 só para os Relatórios: há três papéis diferentes e "PDF" não dizia qual. No resto, um toque faz logo.
const it = (key, fn = press) => ({ key, icon: 'doc', title: `papel ${key}`, sub: null, press: fn });
const papeis = [it('a'), it('b'), it('c')], rel = (reg) => at('Relatorios', reg);
eq('três papéis: o círculo abre a lista, não faz nada sozinho', (({ label, hint, list, press: p2 }) => [label, hint, list.map((x) => x.title), p2])(rel({ list: papeis }).action), ['Fazer', 'Fazer um papel', ['papel a', 'papel b', 'papel c'], null]);
yes('um só: faz logo, sem lista', (({ list, press: p2 }) => list === null && p2 === press)(rel({ list: [it('a')] }).action));
eq('nenhum: o botão sai', [btn(rel({ list: [] })), btn(rel({ list: null })), btn(rel({}))], ['sem botão', 'sem botão', 'sem botão']);
eq('sem lista, a ação é a da página', at('Validades', { press }).action.list, null);
eq('enquanto se faz um papel, o círculo fica à espera', [rel({ list: papeis, busy: true }).action.busy, rel({ list: papeis }).action.busy, at('Validades', { press }).action.busy], [true, false, false]);
{ // a lista só onde há coisas diferentes para escolher: outra página que a queira passa por aqui (e por uma escolha do Nuno)
  const usa = fs.readdirSync('screens').filter((x) => /useMenuPage\(\{[^;]*[,{]\s*list\s*[:,}]/.test(fs.readFileSync(`screens/${x}`, 'utf8')));
  eq('só os Relatórios têm lista', usa, ['RelatoriosScreen.js']); }
for (const w of [320, 375, 390, 430]) for (const inset of [0, 34]) {
  const b = M.listBox(w, M.menuBottom(inset), 3), d = M.dock(w), c = d.act.left + M.DOCK.h / 2;   // c = o centro do círculo
  yes(`${w}/${inset} · cabe, com 12 de margem de cada lado`, b.right === 12 && w - b.right - b.width >= 12, String(b.width));
  yes(`${w}/${inset} · acaba 8 acima do círculo`, b.bottom - (M.menuBottom(inset) + M.DOCK.h) === 8);
  yes(`${w}/${inset} · cresce a partir do centro do círculo`, Math.abs((w - b.right - b.width / 2) + b.dx - c) < 0.01 && Math.abs(b.dy - (b.height / 2 + 8 + M.DOCK.h / 2)) < 0.01);
}
eq('três linhas de 56, com 6 à volta', [M.listBox(390, 22, 3).height, M.listBox(390, 22, 3).width], [180, 292]);
yes('cada linha tem 44 ou mais', M.LIST.row >= 44);
yes('a lista sai mais depressa do que entra, e abre em menos de 300', M.LIST_MOVE.shrink < M.LIST_MOVE.grow && M.LIST_MOVE.hide < M.LIST_MOVE.show && M.LIST_MOVE.grow < 300);

console.log(`${fail ? '✗' : '✓'} menu: ${ok} certos, ${fail} errados`);
process.exit(fail ? 1 : 0);
