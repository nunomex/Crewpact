// O RELÓGIO DE CADA HORA DA ESCALA — módulo PURO (2026-12-27; golden ftl-golden "fuso: …").
// A escala escreve cada hora no relógio do seu sítio (LIS 07:00 → PDL 17:35 são 11 h 35, e não 10 h 35) — ou todas no do telemóvel, com a hora
// universal ao lado. Do fim de um serviço ao início do seguinte o tripulante está no mesmo sítio, e a diferença no relógio é o tempo que
// passou (salvo na noite em que a hora muda, num sítio que não a muda com o telemóvel — data/today.js · restMins); um PERÍODO DE SERVIÇO que
// acaba noutro fuso, não. Esse é tempo que passou, da apresentação até ficar "free of all duties, including post-flight duty"
// (ORO.FTL.105(11)), e é por ele que se mede o repouso a seguir (ORO.FTL.235(a)(1) e (b)).
//
// Um DEGRAU é [t, z]: perto da hora `t` (tal como a app a lê) a hora verdadeira é t + z minutos. Cada voo com as horas das pernas dá dois: um
// na apresentação (`z0`, o relógio da partida) e outro no fim (`c1`, o da última chegada) — ftl/index.js · dutyClock. Os outros serviços (um
// escritório, uma assistência, um voo só com a rota) não dizem em que relógio estão: ficam com o do degrau mais perto, que é o do sítio
// onde o tripulante está. `t` pode vir em ms ou em minutos: só se comparam distâncias.
//
// clockSteps(linhas): [{ from, to, clk: { z0, c1, guess } | null }] → os degraus por ordem; um só se estão todos no mesmo relógio (nada muda);
// null se nenhum serviço diz o seu. `guess` = um voo sem hora de chegada que não diz em que relógio está: o que vem a seguir está no da partida
// seguinte, que o diz; sem nenhuma, fica o `c1` dele (ftl/index.js · dutyClock).
export const clockSteps = (rows) => {
  const own = (rows || []).filter((r) => r.clk && r.from != null), out = [];
  for (const { from, to, clk } of own) {
    out.push([+from, clk.z0]);
    const next = clk.guess ? own.reduce((m, r) => (+r.from > +from && (!m || +r.from < +m.from || (+r.from === +m.from && r.clk.z0 < m.clk.z0)) ? r : m), null) : null;
    // (Sem hora de fim não se sabe quando chegou, mas o que vem a seguir já está no relógio de lá: vale logo depois do início.)
    out.push([to != null ? +to : +from + 0.5, next ? next.clk.z0 : clk.c1]);
  }
  if (!out.length) return null;
  if (!out.some((s) => s[1] !== out[0][1])) return [out[0]];
  // (Com a mesma hora, pelo valor: a resposta não depende da ordem em que os serviços vêm escritos.)
  return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
};
// O 1.º degrau com a hora `t` ou depois (a lista está por ordem: procura-se a meio) e o 1.º dos que têm a mesma hora que o de índice `i`.
const firstFrom = (steps, t) => { let lo = 0, hi = steps.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (steps[mid][0] < t) lo = mid + 1; else hi = mid; } return lo; };
const firstSame = (steps, i) => { while (i > 0 && steps[i - 1][0] === steps[i][0]) i--; return steps[i]; };
// O acerto na hora `t`: o do degrau mais perto (à mesma distância, o de antes; 0 sem degraus).
export const shiftAt = (steps, t) => {
  if (!steps) return 0;
  const i = firstFrom(steps, t);
  if (i === 0) return steps[0][1];
  const l = firstSame(steps, i - 1);
  return i < steps.length && steps[i][0] - t < t - l[0] ? steps[i][1] : l[1];
};
// Os acertos do início e do fim de um serviço que não diz o seu relógio: [no início, no fim]. Sem nenhum degrau pelo meio o relógio não muda
// durante ele: os dois são o do degrau mais perto de uma das pontas.
export const shiftsOver = (steps, a, b) => {
  if (!steps) return [0, 0];
  if (b == null || b <= a) return [shiftAt(steps, a), shiftAt(steps, a)];
  let i = firstFrom(steps, a);
  while (i < steps.length && steps[i][0] === a) i++;
  if (i < steps.length && steps[i][0] < b) return [shiftAt(steps, a), shiftAt(steps, b)];
  const l = i > 0 ? firstSame(steps, i - 1) : null, r = i < steps.length ? steps[i] : null;
  const z = !l || (r && r[0] - b < a - l[0]) ? r[1] : l[1];
  return [z, z];
};
