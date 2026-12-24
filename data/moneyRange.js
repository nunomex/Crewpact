// O TOTAL DO MÊS ENTRE DOIS VALORES — a mesma conta no Início (data/homeCards.js) e nos Números (screens/StatsScreen.js).
// Módulo puro, sem dependências. Golden: scripts/dinheiro-menos.test.js e scripts/homecards.test.js.
//
// O total que a app mostra leva sempre a ponta CERTA de cada parcela ("nunca a mais"). Quando a base do mês é incerta (o mês da
// entrada sem o dia, um contrato sem as datas de atividade), o ecrã diz "o total fica entre X e Y". Esse Y tem de somar também o que
// as outras parcelas podem acrescer — as pernoitas que dependem de um código por conhecer, o posicionamento conforme a duração da
// viagem, os subsídios em duas pontas. Antes não somava: o "no máximo" ficava abaixo do que as próprias parcelas diziam, e o Início
// e os Números podiam dar máximos diferentes para o mesmo mês (revisão independente, 2026-12-24).
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const up = (max, eur) => (max != null && max > (eur || 0) ? max - (eur || 0) : 0);

// O que as parcelas podem acrescer ao total: `m` = o mês (monthlyAe / monthStats.aeMonth).
// (O per diem e os extras da TAP também têm máximo — `perDiemMax`, `extrasMax` — mas não entram aqui nem no Início: fica para a vez da TAP.)
export const monthUps = (m) => (!m ? 0 : r2(up(m.nightStopsMax, m.nightStops) + up(m.positioningMax, m.positioning) + (m.annualItems || []).reduce((a, it) => a + up(it && it.max, it && it.eur), 0)));

// As duas pontas do total: a base troca-se pelas pontas dela (`range` = { min, max }) e o máximo soma `more` (monthUps).
export const totalRange = (total, base, range, more = 0) => {
  const lo = total - (base || 0) + range.min, hi = total - (base || 0) + range.max;
  return { min: r2(Math.min(lo, hi)), max: r2(Math.max(lo, hi) + (more > 0 ? more : 0)) };
};
