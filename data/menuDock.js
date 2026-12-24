// CrewPact · O MENU EM PEÇAS SOLTAS (a B de design/menu-dobra-4.html, escolhida pelo Nuno a 2026-12-23) — PURO (golden: test:menu).
// Não há barra: há peças por cima da página. Nas abas, a cápsula das quatro e o círculo preto do Simular. Dentro de uma página, a
// cápsula das abas encolhe até ser um círculo (volta à aba), abre-se a da página (ícone, nome e uma linha) e o círculo preto passa a
// ser a AÇÃO DESSE SÍTIO, com o nome escrito. Uma coisa por página (a ideia 1 de design/botao-menu-3.html, 2026-12-23):
//   • o círculo faz logo o principal, e a página não o repete; o resto fica nas linhas dela;
//   • onde há coisas DIFERENTES para fazer, uma palavra não chega: sobe uma lista curta que as diz pelo nome (a ideia 2, escolhida pelo
//     Nuno só para os Relatórios, que têm três papéis);
//   • nunca faz nada definitivo ao primeiro toque: abre uma folha ou a lista (ou põe o cursor na procura);
//   • sem nada para fazer lá, o botão sai e o nome da página ocupa a largura. O Simular é só das quatro abas.
// O desenho é components/TabBar.js; a página diz a sua linha e o seu toque com hooks/useMenuPage.js.

export const DOCK = { h: 62, side: 12, gap: 8, pad: 4 };
export const MOVE = { open: 300, close: 240, calm: 150 };
export const LIST = { w: 292, row: 56, pad: 6, from: 0.9 };
export const LIST_MOVE = { grow: 220, show: 135, shrink: 144, hide: 120 };

// As medidas das peças para uma largura de ecrã.
export function dock(w) {
  const { h, side, gap, pad } = DOCK;
  const act = { left: w - side - h, width: h };
  const tabs = { left: side, width: act.left - gap - side };
  const page = { left: side + h + gap, width: act.left - gap - (side + h + gap) };
  const solo = { left: page.left, width: w - side - page.left };   // sem botão: o nome vai até à margem
  return { tabs, act, page, solo, tab: (tabs.width - 2 * pad) / 4 };
}
// A distância ao fundo: 22 com a linha do iPhone (34), 12 nos que têm botão.
export const menuBottom = (inset) => Math.max((inset || 0) - 12, 12);

// A lista por cima do círculo. Nasce do centro dele: `dx` e `dy` são a distância do centro da lista até lá (encolhida a s, anda (1 − s)
// dessa distância, e o ponto de onde nasce não se mexe).
export function listBox(w, bottom, n) {
  const { h, side, gap } = DOCK, width = Math.min(LIST.w, w - 2 * side), height = n * LIST.row + 2 * LIST.pad;
  return { right: side, bottom: bottom + h + gap, width, height, dx: width / 2 - h / 2, dy: height / 2 + gap + h / 2 };
}

// Que parte da dobra (0 = abas, 1 = página) leva cada letra a aparecer ou a sair. O que é das abas segue a FORMA (que anda depressa no
// princípio): os nomes, a pastilha e o nome da aberta. O que é da página e do círculo segue o TEMPO. A pastilha da aba aberta fica
// inteira enquanto as outras se veem: passa por cima delas e tapa-as, em vez de as letras se cruzarem. Nunca há uma cápsula vazia.
// `gone` e `back`: o círculo, quando a página não tem botão (sai no princípio de abrir; volta quando a cápsula já encolheu até ao lugar dele).
export const FADE = { tabs: [0.1, 0.6], label: [0, 0.4], mark: [0.65, 1], shell: [0.02, 0.16], page: [0, 0.38], out: [0, 0.4], into: [0.4, 0.8], gone: [0, 0.35], back: [0.45, 0.85] };

export const TAB_ROOT = { 'Início': 'Home', Escala: 'EscalaMain', Perfil: 'PerfilMain' };

const p = (icon, pt, en, sub) => ({ icon, pt, en, ...(sub ? { sub } : {}) });
const JOB = { pt: 'O teu trabalho', en: 'Your job' };
export const MENU_PAGES = {
  Validades: p('shield', 'Validades', 'Currency'),
  Hoteis: p('bed', 'Hotéis', 'Hotels'),
  Familia: p('fam', 'Família', 'Family'),
  Relatorios: p('doc', 'Relatórios', 'Reports', { pt: 'PDF e CSV', en: 'PDF and CSV' }),
  Disrupcao: p('sync', 'Mudanças', 'Changes'),   // o nome inteiro, "Mudanças da escala", não cabe no menu a 375
  Estabilidade: p('sync', 'Estabilidade', 'Stability'),
  Companhia: p('plane', 'Companhia', 'Airline'),
  Biblioteca: p('book', 'Biblioteca', 'Library', { pt: 'lei e acordos', en: 'law, agreements' }),
  PerfilTrabalho: p('rank', JOB.pt, JOB.en),
  PerfilPagina: p('rank', JOB.pt, JOB.en),
};
// As definições de "O teu trabalho": uma rota só (PerfilPagina), um nome por linha.
export const MENU_KINDS = {
  categoria: p('rank', 'Categoria', 'Rank'), contrato: p('doc', 'Contrato', 'Contract'), frota: p('plane', 'Frota', 'Fleet'),
  base: p('pin', 'Base', 'Base'), inicio: p('cal', 'Antiguidade', 'Seniority'), largada: p('departs', 'Largada', 'Line release'),
  posvoo: p('clock', 'Pós-voo', 'Post-flight'), ferias: p('sun', 'Férias', 'Leave'), ppy: p('cal', 'Tipo de PPY', 'PPY type'),
  instrutor: p('user', 'Instrutor', 'Instructor'), vinculo: p('user', 'Vínculo', 'Employment'), abrangido: p('doc', 'Abrangido', 'Coverage'),
};
// A ação de cada página: o que o círculo preto passa a fazer.
const a = (icon, pt, en, hintPt, hintEn) => ({ icon, pt, en, hint: { pt: hintPt, en: hintEn } });
export const MENU_ACTIONS = {
  Validades: a('plus', 'Juntar', 'Add', 'Juntar um documento', 'Add a document'),
  Hoteis: a('plus', 'Juntar', 'Add', 'Juntar um hotel', 'Add a hotel'),
  Companhia: a('plus', 'Juntar', 'Add', 'Juntar uma companhia ou uma função', 'Add an airline or a role'),
  Familia: a('share', 'Enviar', 'Send', 'Enviar a chegada', 'Send the arrival'),
  Relatorios: a('doc', 'Fazer', 'Make', 'Fazer um papel', 'Make a document'),
  Disrupcao: a('doc', 'Prova', 'Proof', 'Abrir o caso por confirmar', 'Open the case to confirm'),
  Estabilidade: a('doc', 'Prova', 'Proof', 'Gerar a prova em PDF', 'Generate the evidence as PDF'),
  Biblioteca: a('search', 'Procurar', 'Search', 'Procurar na lei e nos acordos', 'Search the law and agreements'),
};

// A página aberta na aba que se vê, ou null na raiz dela. Uma página aberta de fora (uma notificação) conhece-se antes de a aba existir.
export function focusedPage(state) {
  const tab = state && state.routes && state.routes[state.index];
  if (!tab) return null;
  if (tab.state && tab.state.routes) {
    const i = tab.state.index == null ? tab.state.routes.length - 1 : tab.state.index;
    const r = tab.state.routes[i];
    return r && MENU_PAGES[r.name] ? { key: r.key || null, name: r.name, params: r.params || null } : null;
  }
  const n = tab.params && tab.params.screen;
  return n && MENU_PAGES[n] ? { key: null, name: n, params: tab.params.params || null } : null;
}

// O que o menu mostra: a página (null: as quatro abas, com o Simular), a ação do círculo e se a página não tem botão (`solo`).
// `pages`: o que cada página aberta disse de si, por chave de rota: { sub, press, list, busy }. Com várias coisas em `list` o círculo
// abre a lista; com uma só, faz logo. Enquanto uma página com ação não se regista (um instante), nem há ação nem falta de botão: o menu
// fica como estava.
export function menuOf({ state, pages, lang }) {
  const f = focusedPage(state);
  if (!f) return { page: null, action: null, solo: false };
  const lg = lang === 'en' ? 'en' : 'pt';
  const kind = f.name === 'PerfilPagina' ? MENU_KINDS[f.params && f.params.kind] : null;
  const def = kind || MENU_PAGES[f.name];
  const said = f.key && pages && pages.get(f.key), reg = said || {};
  const sub = reg.sub || (def.sub && def.sub[lg]) || (kind ? JOB[lg] : null);
  const act = MENU_ACTIONS[f.name];
  const items = reg.list || [], list = items.length > 1 ? items : null, press = list ? null : items.length ? items[0].press : reg.press || null;
  const can = !!(list || press);
  return {
    page: { id: f.key || f.name, icon: def.icon, title: def[lg], sub },
    action: act && can ? { icon: act.icon, label: act[lg], hint: act.hint[lg], press, list, busy: !!reg.busy } : null,
    solo: !act || (!!said && !can),
  };
}

const n = (k, zero, one, many) => (k === 0 ? zero : k === 1 ? one : many);
export const subs = {
  docs: (k, lang) => (lang === 'en' ? n(k, 'no documents', '1 document', `${k} documents`) : n(k, 'nenhum documento', '1 documento', `${k} documentos`)),
  hotels: (k, lang) => (lang === 'en' ? n(k, 'none saved', '1 saved', `${k} saved`) : n(k, 'nenhum guardado', '1 guardado', `${k} guardados`)),
  links: (k, lang) => (lang === 'en' ? n(k, 'no active links', '1 active link', `${k} active links`) : n(k, 'nenhum link ativo', '1 link ativo', `${k} links ativos`)),
  proof: (all, done, lang) => {
    const en = lang === 'en';
    if (!all) return en ? 'nothing this month' : 'nada este mês';
    if (!done) return en ? `${all} to confirm` : `${all} por confirmar`;
    return en ? `${done} of ${all} confirmed` : `${done} de ${all} ${done === 1 ? 'confirmado' : 'confirmados'}`;
  },
};
