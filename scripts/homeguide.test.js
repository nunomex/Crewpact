// GOLDEN da guia do Início, um balão de cada vez (a 2 de design/guia-inicio-3.html, escolhida pelo Nuno a 2026-12-26).
// Tranca QUE balão aparece e QUANDO; o desenho é components/GuideBubble.js. Corre dentro de `npm run test:homecards`.
const path = require('path');
const { S } = require('./homecards.test.js');   // primeiro: é ele que ensina o node a ler os ficheiros da app
const { homeGuide, guideText, GUIDE_KEYS, GUIDE_DAY } = require(path.resolve('data/homeGuide.js'));
const { homeCards } = require(path.resolve('data/homeCards.js'));

let ok = 0, fail = 0;
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { fail++; console.log(`✗ ${n}\n   deu  ${JSON.stringify(a)}\n   era  ${JSON.stringify(b)}`); } };
const yes = (n, v) => eq(n, !!v, true);

const T = '2026-12-26', NEW = {}, ALL = { num: true, dash: true, sim: true };
const why = { facts: [{ prova: 'x' }], giant: null };
const day = { t: 'card', id: 'day', color: 'flight' }, next = { t: 'slim', id: 'next', color: 'flight', open: {} };
const dash = { t: 'slim', id: 'restDoubt', color: 'neutral', dashed: true, open: { to: 'item' } };
const hot = { t: 'slim', id: 'x', color: 'alert', open: {} }, stop = { t: 'card', id: 'y', color: 'stop' };
const g = (o) => homeGuide({ state: 'vespera', why, cards: [day], seen: NEW, today: T, ...o });
const k = (o) => { const r = g(o); return r ? r.k : null; };

// ── a ordem: o número na 1.ª visita, o tracejado quando aparece, o Simular na 1.ª folga ──
eq('1.ª visita · o número sublinhado, mesmo com uma linha tracejada', k({ cards: [dash, day] }), 'num');
eq('1.ª visita numa folga · o número primeiro', k({ state: 'folga', cards: [dash, next] }), 'num');
eq('o número já visto · a linha tracejada', g({ seen: { num: true }, cards: [dash, day] }), { k: 'dash', id: 'restDoubt', above: false });
eq('sem linha tracejada fora da folga · nada', k({ seen: { num: true } }), null);
eq('na 1.ª folga · o Simular', k({ state: 'folga', seen: { num: true }, cards: [next] }), 'sim');
eq('na folga com uma linha tracejada por explicar · ela primeiro, que é mais rara', k({ state: 'folga', seen: { num: true }, cards: [dash, next] }), 'dash');
eq('o tracejado explica-se mesmo que o Simular já tenha sido visto', k({ seen: { num: true, sim: true }, cards: [dash, day] }), 'dash');
eq('um topo sem números com porquê · passa ao seguinte', k({ state: 'folga', why: null, cards: [next] }), 'sim');
eq('tudo visto · nada', k({ state: 'folga', seen: ALL, cards: [dash, next] }), null);

// ── nunca dois no mesmo dia ──
eq('já houve um hoje · nada', k({ state: 'folga', seen: { num: true, day: T }, cards: [dash, next] }), null);
eq('no dia seguinte · o próximo', k({ state: 'folga', seen: { num: true, day: '2026-12-25' }, cards: [next] }), 'sim');

// ── nunca durante um serviço, sem dados, num exemplo, num atraso ou na baixa ──
eq('em serviço · nada', k({ state: 'hoje', busy: true }), null);
eq('antes do report · sim', k({ state: 'hoje' }), 'num');
eq('sem escala, com o voo atrasado ou de baixa · nada', ['setup', 'disrupcao', 'doenca'].map((state) => k({ state, cards: [dash, day] })), [null, null, null]);
eq('no exemplo · nada', k({ demo: true }), null);
eq('sem saber ainda o que já se viu · nada', [homeGuide({ state: 'folga', why, cards: [next], seen: null, today: T }), homeGuide()], [null, null]);

// ── nunca por cima de um aviso ──
eq('o 1.º cartão é um aviso · o número espera', [k({ cards: [hot, day] }), k({ cards: [stop, day] })], [null, null]);
eq('o Simular aponta para o menu · um aviso em cima não o trava', k({ state: 'folga', seen: { num: true }, cards: [hot, next] }), 'sim');
eq('por baixo do tracejado há um aviso · espera', k({ seen: { num: true }, cards: [dash, hot, day] }), null);
eq('a linha tracejada é a última · o balão fica por cima dela', g({ seen: { num: true }, cards: [day, dash] }), { k: 'dash', id: 'restDoubt', above: true });
eq('a última, com um aviso logo por cima · espera', k({ seen: { num: true }, cards: [hot, dash] }), null);
eq('só há a linha tracejada · por baixo, onde há espaço', g({ seen: { num: true }, cards: [dash] }), { k: 'dash', id: 'restDoubt', above: false });
eq('uma linha tracejada que não se toca não serve', k({ seen: { num: true }, cards: [{ ...dash, open: null }, day] }), null);
eq('cartões vazios no meio não contam', k({ cards: [null, hot] }), null);

// ── do ecrã verdadeiro: com todos os estados do Início, nunca rebenta e só aponta para o que lá está ──
for (const [name, v] of Object.entries(S)) {
  const out = homeCards({ ...v, lang: 'pt' });
  for (const seen of [NEW, { num: true }, { num: true, dash: true }]) {
    const r = homeGuide({ state: v.state, why: out.why, cards: out.cards, seen, today: T });
    yes(`${name} · ${JSON.stringify(seen)}`, r === null || (r.k === 'num' ? out.why : r.k === 'dash' ? out.cards.some((c) => c && c.id === r.id && c.dashed && c.open) : v.state === 'folga'));
  }
}

// ── os textos ──
const pt = (a) => a, en = (a, b) => b;
eq('os textos, em português', ['num', 'dash', 'sim'].map((x) => guideText(x, pt)), ['Toca num número sublinhado para veres a conta e a lei.',
  'Tracejado quer dizer que a app não tem a certeza. Toca para veres porquê.', 'Propuseram-te uma troca? Vê aqui se cumpre os limites e quanto recebes.']);
eq('em inglês', ['num', 'dash', 'sim'].map((x) => guideText(x, en)), ['Tap an underlined number to see the sum and the law.',
  'Dashed means the app is not sure. Tap to see why.', 'Offered a swap? See here if it is within limits and what it pays.']);
// Quem já viu as dicas antigas (a do Simular e a dos números) não as volta a ver: as marcas são as mesmas.
eq('as marcas', [GUIDE_KEYS, GUIDE_DAY], [{ num: 'cp_tour_porque_', dash: 'cp_tour_tracejado_', sim: 'cp_tip_plus_' }, 'cp_tour_dia_']);

console.log(`homeguide: ${ok} ok, ${fail} falhou`);
process.exit(fail ? 1 : 0);
