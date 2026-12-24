// OS EXTRAS POR PALAVRAS — de que é feita a parcela "Extras" do mês ou do ano, contado e com o nome que o tripulante usa.
// Puro: nenhum € nasce aqui. O que vem da escala chega já somado do cálculo (perdiem.monthlyAe → `extrasItems`) e os eventos do
// acordo (monthExtras → `items`). Usam-no a linha "Extras" dos Números, a folha dela (ExtrasSheet) e o fecho do mês no Início.
// Antes, tudo o que vinha da escala chamava-se "papéis e escritório", mesmo quando era uma folga trabalhada (DDO) ou uma
// assistência no aeroporto (2026-12-24). Golden: scripts/stats.test.js.

// id → [um, vários] em cada língua. As siglas da escala (DDO, SNC…) não têm plural.
const NAMES = {
  ddo: { pt: ['DDO', 'DDO'], en: ['DDO', 'DDO'] },
  ido: { pt: ['IDO', 'IDO'], en: ['IDO', 'IDO'] },
  wfly: { pt: ['WFLY', 'WFLY'], en: ['WFLY', 'WFLY'] },
  snc: { pt: ['SNC', 'SNC'], en: ['SNC', 'SNC'] },
  rdp: { pt: ['RDP', 'RDP'], en: ['RDP', 'RDP'] },
  vacDays: { pt: ['dia de férias', 'dias de férias'], en: ['leave day', 'leave days'] },
  sickDays: { pt: ['dia de doença', 'dias de doença'], en: ['sick day', 'sick days'] },
  role: { pt: ['serviço com função', 'serviços com função'], en: ['duty with a role', 'duties with a role'] },
  instructorDays: { pt: ['dia de instrutor', 'dias de instrutor'], en: ['instructor day', 'instructor days'] },
  office: { pt: ['dia de escritório', 'dias de escritório'], en: ['office day', 'office days'] },
  course: { pt: ['dia de formação', 'dias de formação'], en: ['training day', 'training days'] },
  adhocDays: { pt: ['dia ad-hoc', 'dias ad-hoc'], en: ['ad-hoc day', 'ad-hoc days'] },
  adty: { pt: ['assistência no aeroporto', 'assistências no aeroporto'], en: ['airport standby', 'airport standbys'] },
  turnaround: { pt: ['espera longa entre voos', 'esperas longas entre voos'], en: ['long turnaround', 'long turnarounds'] },
  socExpd: { pt: ['SOC/EXPD', 'SOC/EXPD'], en: ['SOC/EXPD', 'SOC/EXPD'] },
  // sem conta: um valor que junta vários dias
  prestCompl: { pt: ['prestação complementar'], en: ['complementary pay'] },
  compl: { pt: ['complementos da escala'], en: ['roster supplements'] },
  chefia: { pt: ['chefia'], en: ['lead pay'] },
  cash: { pt: ['abono para falhas'], en: ['cash-handling allowance'] },
};
const ORDER = Object.keys(NAMES);
const LINE_MAX = 3;   // na linha cabem três; os outros estão na folha

// O nome com a conta ("2 dias de férias"); o que não se conhece usa o rótulo do acordo ("2 × Comando em cruzeiro").
export const extraName = (id, n = null, { lang = 'pt', kinds = [] } = {}) => {
  const names = NAMES[id] && NAMES[id][lang === 'en' ? 'en' : 'pt'];
  if (names) return names.length > 1 && n ? `${n} ${n === 1 ? names[0] : names[1]}` : names[0];
  const k = (kinds || []).find((x) => x.id === id);
  const label = (k && k.label && (k.label[lang] || k.label.pt)) || id;
  return n ? `${n} × ${label}` : label;
};
// Um dia sozinho: "Dia de férias" (o rótulo do acordo é no plural, "Dias de férias").
export const dayName = (id, opts) => (/Days$/.test(id) && NAMES[id] ? extraNameCap(id, null, opts) : null);
export const extraNameCap = (id, n, opts) => { const t = extraName(id, n, opts); return t.charAt(0).toUpperCase() + t.slice(1); };

const at = (id) => { const i = ORDER.indexOf(id); return i < 0 ? ORDER.length : i; };
// Junta listas de { id, n, eur } (os meses do ano, ou a escala com os eventos): soma as contas e os €, sempre pela mesma ordem.
export const mergeExtras = (...lists) => {
  const by = new Map();
  for (const it of lists.flat()) {
    if (!it || !it.id) continue;
    const cur = by.get(it.id) || { id: it.id, n: null, eur: 0 };
    by.set(it.id, { id: it.id, n: it.n ? (cur.n || 0) + it.n : cur.n, eur: +(cur.eur + (it.eur || 0)).toFixed(2) });
  }
  return [...by.values()].sort((a, b) => at(a.id) - at(b.id));
};

// Os itens do acordo (monthExtras) na mesma forma. A base que sai nos dias de baixa ('sickAbsence') conta TODOS os dias de baixa;
// os dias pagos ('sickDays') podem ser menos. Para dizer quantos dias houve vale a primeira.
export const eventExtras = (items = []) => {
  const sick = (items || []).filter((it) => it.id === 'sickAbsence' || it.id === 'sickDays');
  const rest = (items || []).filter((it) => it.id !== 'sickAbsence' && it.id !== 'sickDays').map((it) => ({ id: it.id, n: it.n, eur: it.total || 0 }));
  if (!sick.length) return rest;
  return [...rest, { id: 'sickDays', n: Math.max(...sick.map((it) => it.n || 0)), eur: +sick.reduce((a, it) => a + (it.total || 0), 0).toFixed(2) }];
};

// A linha dos Números: "1 DDO · 2 dias de doença · 1 dia de escritório e mais 1" (o "e mais 1" não se parte entre linhas).
export const extrasLine = ({ items = [], cash = 0, lang = 'pt', kinds = [] } = {}) => {
  const all = mergeExtras(items, cash ? [{ id: 'cash', n: null, eur: cash }] : []);
  const names = all.map((it) => extraName(it.id, it.n, { lang, kinds }));
  if (names.length <= LINE_MAX) return names.join(' · ');
  const more = names.length - LINE_MAX;
  return `${names.slice(0, LINE_MAX).join(' · ')} ${(lang === 'en' ? `and ${more} more` : `e mais ${more}`).replace(/ /g, '\u00a0')}`;
};
