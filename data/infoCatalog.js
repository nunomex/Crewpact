// O catálogo da TAP para a Biblioteca, em português (fórmula, valor e cláusula), dos PDF oficiais (BTE 29/2023 pilotos, BTE 7/2024 cabine).
// Item = { v, u, name, art, f (fórmula), ex, long }; `u: '·'` = um valor de texto. A lei e os acordos da easyJet saíram daqui a 2026-12-24:
// vivem em data/libraryBoard.js, com os valores da categoria de quem lê; a TAP passa para lá quando chegar a vez dela.

// ── TAP (2026-07-11 — BTE 29/2023 pilotos · BTE 7/2024 cabine, lidos na fonte) ──
export const AE_TAP_PILOT = { groups: [
  { name: 'Base', items: [
    { v: '8 125', u: '€', name: 'Vencimento base · CTE', art: 'Tabela A-3.1', f: 'VB MENSAL (valores-base 2023): CTE 8.125 · OP3C 6.500 · OP3 6.050 · OP2 5.200 · OP1 4.420. O AE atualiza +2% fixo +1% KPI por ano (estimado).', long: 'Vencimento base (2023 + regra anual)' },
    { v: '2', u: '%', name: 'Vencimento de exercício', art: 'RRRGS Cl. 4.ª', f: '2% do VB por cada anuidade técnica: a 1.ª no 1 de janeiro depois de 1 ano de casa, depois uma por ano, até 32 (com o exercício efetivo da função).' },
    { v: '1,5', u: '%', name: 'Vencimento de senioridade', art: 'RRRGS Cl. 5.ª', f: '1,5% do VB por cada ano de companhia — todos os pilotos; vence no mês do aniversário.' },
  ] },
  { name: 'Por dia', items: [
    { v: '202,50', u: '€', name: 'Per diem A · dia de voo', art: 'Tabela A-3.2', f: 'POR DIA de calendário com voo, dead-head, assistência no aeroporto ou simulador como aluno: CTE 300 (WB/LC) · 270 (MC) — OP 225 · 202,50. WB cobra sempre WB; no NB, médio ou longo curso pela área do RUPT (Cl. 32.ª e 37.ª).', long: 'Per diem A (OP · MC)' },
    { v: '135', u: '€', name: 'Per diem B · estadia', art: 'Tabela A-3.2', f: 'Dia de estadia fora, refrescamento (presencial ou e-learning) ou inspeção médica: CTE 180 · OP 135 (+ hotel pago).' },
    { v: '200', u: '€', name: 'Comando em cruzeiro', art: 'RRRGS Cl. 11.ª', f: 'Por setor com mais de 3 h a exercer comando em cruzeiro.' },
  ] },
  { name: 'Horas', items: [
    { v: '3', u: '%', name: 'Hora de voo · Limite 1', art: 'Tabela A-3.3', f: '3% do VB por hora acima do plafond.' },
    { v: '6', u: '%', name: 'Hora de voo · Limite 2', art: 'Tabela A-3.3', f: '6% do VB por hora no segundo limite.' },
  ] },
  { name: 'Subsídios & férias', items: [
    { v: 'RB', u: '·', name: 'Subsídios de férias e Natal', art: 'RRRGS Cl. 7.ª/8.ª', f: 'Cada um = a remuneração base (VB + VE + VS). Natal em dezembro; férias no mês antes do 1.º período de férias.', long: 'Subsídios de férias e Natal' },
    { v: '42', u: 'dias', name: 'Férias', art: 'RUPT Cl. 45.ª', f: '42 dias de CALENDÁRIO por ano civil. As ausências longas reduzem-nos, até um mínimo de 30 dias (RUPT Cl. 45.ª, n.º 6); trocar faltas injustificadas por férias nunca as deixa abaixo de 38 dias (AE Cl. 33.ª, n.º 2).' },
  ] },
] };

export const AE_TAP_CABIN = { groups: [
  { name: 'Base', items: [
    { v: '2 020,73', u: '€', name: 'Vencimento base · CAB 3', art: 'RRRGS Cl. 3.ª (2026)', f: 'Tabela 2026 publicada: CAB 0 = RMMG 920 · CAB 1 1.214,68 … CAB 5 2.357,32 · S/C 1-7 até 3.287,57. Com os 2 % adicionais (KPI), que dependem do resultado de 2025 e do RCT (RRRGS Cl. 3.ª, n.º 3), o CAB 3 vai até 2.061,14 — a app mostra os dois valores; confirma no recibo.', long: 'Vencimento base (coluna 2026)' },
  ] },
  { name: 'Por dia', items: [
    { v: '150', u: '€', name: 'Ajuda de custo · dia de voo (AC1)', art: 'RRRGS Cl. 7.ª', f: 'POR DIA de calendário com serviço de voo/DHC (não por setor).' },
    { v: '80', u: '€', name: 'Estadia / pernoita (AC2)', art: 'RRRGS Cl. 7.ª', f: 'Por dia de estadia fora ou cancelamento tardio (+ hotel pago).' },
    { v: '40', u: '€', name: 'Complemento extraordinário', art: 'RRRGS Cl. 8.ª', f: 'Por dia sem voo: assistência em casa, formação presencial, deslocação às instalações = 40 · assistência no aeroporto não acionada = 2 × (80).' },
  ] },
  { name: 'Horas & funções', items: [
    { v: '2,5', u: '%', name: 'Vencimento horário', art: 'RRRGS Cl. 14.ª', f: '2,5% do VB por hora acima dos plafonds.' },
    { v: '8', u: '%', name: 'Adicional de chefia', art: 'RRRGS Cl. 11.ª', f: '8% das AC1 + AC2 do mês, pago no mês seguinte (supervisor de cabine).' },
    { v: '1', u: '%', name: 'Senioridade', art: 'RRRGS Cl. 5.ª', f: '1% do VB por cada anuidade.' },
  ] },
  { name: 'Férias & subsídios', items: [
    { v: '42', u: 'dias', name: 'Férias', art: 'AE Cl. 23.ª', f: '42 dias de CALENDÁRIO por ano (já incluem 12 de compensação de feriados). 1.º ano: 3 dias/mês, máx. 26.' },
    { v: 'VB+VS', u: '·', name: 'Subsídios férias/Natal', art: 'RRRGS Cl. 17.ª/18.ª', f: 'Natal = VB + VS, em dezembro · férias = VB + VS + 675 €, no mês antes das férias.', long: 'Subsídios de férias e Natal' },
    { v: '83,3', u: '%', name: 'Tempo parcial', art: 'RTTP Cl. 7.ª', f: 'Vencimento e subsídios: 10 meses 83,3% · 9 meses 75% · 8 meses 66,7% · 7 meses 58,3% · 6 meses 50%.' },
  ] },
] };

// O valor horário em € da TUA categoria, acrescentado à explicação do item (a linha e a percentagem ficam). Com o VB do ano em
// intervalo (TAP: a atualização por confirmar), "de X a Y €", nunca um valor só quando a lei não o decide. Só com a tua categoria: "para
// ti" não pode ser o exemplo de outra.
const eur = (n) => (n == null ? null : (+n).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/, ' '));
const eurRange = (r) => (!r || r.min == null ? null : r.max != null && r.max > r.min ? `de ${eur(r.min)} a ${eur(r.max)} €` : `${eur(r.min)} €`);
const withNote = (data, notes) => data.groups.map((g) => ({ ...g, items: g.items.map((it) => (notes[it.name] ? { ...it, f: `${it.f} ${notes[it.name]}` } : it)) }));
export function tapGroups({ ae, crewCategory = null, ym }) {
  const cat = (ae.CATEGORIES || []).includes(crewCategory) ? crewCategory : null, note = (v) => `Para ti (${cat}, ${ym.slice(0, 4)}): ${v} por hora.`;
  if (ae.AE_ID === 'tap-spac') {
    const h = (n) => (cat ? eurRange(ae.hourlyRange(cat, n, ym)) : null), h1 = h(1), h2 = h(2);   // Tabela A-3.3
    return withNote(AE_TAP_PILOT, { ...(h1 ? { 'Hora de voo · Limite 1': note(h1) } : {}), ...(h2 ? { 'Hora de voo · Limite 2': note(h2) } : {}) });
  }
  // RRRGS Cl. 14.ª; em 2026 com o KPI por confirmar (Cl. 3.ª, n.º 3).
  const lo = cat ? ae.vh(cat, 1, ym) : null, v = eurRange(lo == null ? null : { min: lo, max: ae.vh(cat, 1, ym, true) });
  return withNote(AE_TAP_CABIN, v ? { 'Vencimento horário': note(v) } : {});
}
