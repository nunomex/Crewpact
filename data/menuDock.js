// CrewPact · O MENU EM PEÇAS SOLTAS (a B de design/menu-dobra-4.html, escolhida pelo Nuno a 2026-12-23) — PURO (golden: test:menu).
// Não há barra: há peças por cima da página. Nas abas, a cápsula das quatro e o círculo preto do Simular. Dentro de uma página, a
// cápsula das abas encolhe até ser um círculo (volta à aba), abre-se a da página (ícone, nome e uma linha) e o círculo preto passa a
// ser a AÇÃO DESSE SÍTIO, com o nome escrito. Duas regras:
//   • o círculo nunca faz nada definitivo ao primeiro toque: abre uma folha (ou põe o cursor na procura);
//   • onde não há ação, é o Simular — o mesmo das abas.
// O desenho é components/TabBar.js; a página diz a sua linha e o seu toque com hooks/useMenuPage.js.

export const DOCK = { h: 62, side: 12, gap: 8, pad: 4 };
export const MOVE = { open: 300, close: 240, calm: 150 };

// As medidas das peças para uma largura de ecrã.
export function dock(w) {
  const { h, side, gap, pad } = DOCK;
  const act = { left: w - side - h, width: h };
  const tabs = { left: side, width: act.left - gap - side };
  const page = { left: side + h + gap, width: act.left - gap - (side + h + gap) };
  return { tabs, act, page, tab: (tabs.width - 2 * pad) / 4 };
}
// A distância ao fundo: 22 com a linha do iPhone (34), 12 nos que têm botão.
export const menuBottom = (inset) => Math.max((inset || 0) - 12, 12);

// Que parte da dobra (0 = abas, 1 = página) leva cada letra a aparecer ou a sair. O que é das abas segue a FORMA (que anda depressa no
// princípio): os nomes, a pastilha e o nome da aberta. O que é da página e do círculo segue o TEMPO. A pastilha da aba aberta fica
// inteira enquanto as outras se veem: passa por cima delas e tapa-as, em vez de as letras se cruzarem. Nunca há uma cápsula vazia.
export const FADE = { tabs: [0.1, 0.6], label: [0, 0.4], mark: [0.65, 1], shell: [0.02, 0.16], page: [0, 0.38], out: [0, 0.4], into: [0.4, 0.8] };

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
  Familia: a('share', 'Enviar', 'Send', 'Enviar a chegada', 'Send the arrival'),
  Relatorios: a('doc', 'PDF', 'PDF', 'Fazer o registo de tempos', 'Make the times record'),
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

// O que o menu mostra: a página (ou null: as quatro abas) e a ação do círculo (ou null: o Simular).
// `pages`: o que cada página aberta disse de si, por chave de rota: { sub, press }.
export function menuOf({ state, pages, lang }) {
  const f = focusedPage(state);
  if (!f) return { page: null, action: null };
  const lg = lang === 'en' ? 'en' : 'pt';
  const kind = f.name === 'PerfilPagina' ? MENU_KINDS[f.params && f.params.kind] : null;
  const def = kind || MENU_PAGES[f.name];
  const reg = (f.key && pages && pages.get(f.key)) || {};
  const sub = reg.sub || (def.sub && def.sub[lg]) || (kind ? JOB[lg] : null);
  const act = MENU_ACTIONS[f.name];
  return {
    page: { id: f.key || f.name, icon: def.icon, title: def[lg], sub },
    action: act && reg.press ? { icon: act.icon, label: act[lg], hint: act.hint[lg], press: reg.press } : null,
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
