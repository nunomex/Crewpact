// A GUIA DO INÍCIO, UM BALÃO DE CADA VEZ (a 2 de design/guia-inicio-3.html, escolhida pelo Nuno a 2026-12-26; regras em docs/guias.md).
// Três sinais que não se adivinham, cada um explicado uma só vez e no momento em que serve:
//   num  — o número sublinhado, na primeira visita (o balão fica por baixo dele, no topo)
//   dash — a linha tracejada, na primeira vez que aparece uma no Início
//   sim  — o que faz o Simular, na primeira folga (o balão aponta para o círculo do menu)
// Nunca dois no mesmo dia; nunca durante um serviço, sem escala, num exemplo, com o voo atrasado ou de baixa; nunca por cima de um aviso.
// PURO: que balão e onde. O desenho é components/GuideBubble.js; o que já se viu guarda-o hooks/useHomeGuide.js. Golden: scripts/homeguide.test.js.

// As marcas do que já se viu, por utilizador (acabam no id: apagam-se com a conta). `num` e `sim` são as das dicas antigas.
export const GUIDE_KEYS = { num: 'cp_tour_porque_', dash: 'cp_tour_tracejado_', sim: 'cp_tip_plus_' };
export const GUIDE_DAY = 'cp_tour_dia_';   // o dia do último balão

const QUIET = ['setup', 'disrupcao', 'doenca'];
const warns = (c) => !!c && (c.color === 'alert' || c.color === 'stop');

// seen = { num, dash, sim, day } (null enquanto não se leu) · busy = em serviço · why e cards = a saída de homeCards
// → null | { k: 'num' } | { k: 'dash', id, above } | { k: 'sim' }. `above`: a linha é a última, o balão fica por cima dela.
export function homeGuide({ state, busy = false, demo = false, why = null, cards = [], seen = null, today } = {}) {
  if (!seen || seen.day === today || busy || demo || QUIET.includes(state)) return null;
  const list = (cards || []).filter(Boolean);
  if (!seen.num && why && !warns(list[0])) return { k: 'num' };
  const i = seen.dash ? -1 : list.findIndex((c) => c.t === 'slim' && c.dashed && c.open);
  if (i >= 0) {
    const above = i > 0 && i === list.length - 1;
    if (!warns(list[above ? i - 1 : i + 1])) return { k: 'dash', id: list[i].id, above };
  }
  return !seen.sim && state === 'folga' ? { k: 'sim' } : null;
}

// "não tem a certeza" e não "falta um dado na escala" (o esboço): um código novo também é tracejado, e nesse não falta nada na escala.
export const guideText = (k, l) => ({
  num: l('Toca num número sublinhado para veres a conta e a lei.', 'Tap an underlined number to see the sum and the law.'),
  dash: l('Tracejado quer dizer que a app não tem a certeza. Toca para veres porquê.', 'Dashed means the app is not sure. Tap to see why.'),
  sim: l('Propuseram-te uma troca? Vê aqui se cumpre os limites e quanto recebes.', 'Offered a swap? See here if it is within limits and what it pays.'),
}[k] || '');
