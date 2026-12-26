// CrewPact · O JÁ VOADO E O QUE AINDA ESTÁ SÓ NA ESCALA (a 1 de design/horas-3.html, "uma barra, dois troços", escolhida pelo Nuno a
// 2026-12-26). Módulo PURO, golden em scripts/flown.test.js (dentro do test:stats).
//   · O total (o do ano, por dia local) é o do limite: as 900 h contam os setores ATRIBUÍDOS (ORO.FTL.210(b)), por isso já com a escala.
//     Quem o lê como "o que já voei" lia mal: os Números diziam 13,8 h com 5,3 h voadas (auditoria A-269).
//   · Já voado = o serviço acabou, pelo mesmo critério dos papéis que se assinam (data/ftlRecord.js · doneServices).
//   · já voado + por voar = o total, ao minuto. Sem nada por voar (um ano ou um mês que já acabou) não há dois números: `split` = false.
import { doneServices } from './ftlRecord';
import { entryMin, nextMin } from '../ftl/calculators/cumulativeCalculator';

const code = (c) => String(c || '').trim().toUpperCase();
const p2 = (n) => String(n).padStart(2, '0');
const isFlight = (sv) => (sv.kind || 'flight') === 'flight';

// Os voos de um serviço, de aeroporto a aeroporto. As pernas mandam (dizem o que foi posicionamento); sem elas, a rota.
export const hopsOf = (sv) => {
  const legs = Array.isArray(sv.legs) ? sv.legs.filter(Boolean) : [];
  if (legs.length && legs.every((x) => code(x.dep) && code(x.arr))) return legs.filter((x) => !x.dh).map((x) => [code(x.dep), code(x.arr)]);
  const r = String(sv.route || '').split('-').map(code).filter(Boolean);
  return r.slice(1).map((c, i) => [r[i], c]);
};

// Por onde se andou, a partir de uma lista de serviços ({ date, sv }): os destinos, do mais voado para o menos, as linhas e as bases. A base
// de cada dia não é um destino. Sem base conhecida, faz de base o aeroporto de onde mais se parte.
export const placesOf = (list, baseAt = null) => {
  const baseOn = (d) => code(typeof baseAt === 'function' ? baseAt(d) : baseAt);
  const hops = [];
  for (const { date, sv } of list) if (isFlight(sv)) for (const [a, b] of hopsOf(sv)) if (a !== b) hops.push({ date, a, b });
  const from = {}; for (const h of hops) from[h.a] = (from[h.a] || 0) + 1;
  const guess = Object.keys(from).sort((a, b) => from[b] - from[a] || (a < b ? -1 : 1))[0];
  const bases = new Set(), dest = {}, line = {};
  for (const { date, a, b } of hops) {
    const base = baseOn(date) || guess;
    if (a === base || b === base) bases.add(base);
    if (b !== base) dest[b] = (dest[b] || 0) + 1;
    const k = a < b ? `${a}-${b}` : `${b}-${a}`; line[k] = (line[k] || 0) + 1;
  }
  return {
    dests: Object.entries(dest).map(([c, n]) => ({ code: c, n })).sort((p, q) => q.n - p.n || (p.code < q.code ? -1 : 1)),
    lines: Object.entries(line).map(([k, n]) => ({ a: k.split('-')[0], b: k.split('-')[1], n })),
    bases: [...bases],
  };
};

// Um período ('AAAA' ou 'AAAA-MM') em dois: o já voado e o por voar. `totalMin` = a soma que o ecrã já mostra (no ano, a do limite).
// `bars` = os minutos já voados de cada mês do ano, ou de cada dia do mês, pelo dia do serviço (como as barras de data/stats.js).
export const flownSplit = ({ duties = {}, dayLog = {}, period, totalMin = 0, now = new Date(), postFlightMin = 0, isPilot = false, baseAt = null } = {}) => {
  const p = String(period), y = +p.slice(0, 4), m = p.length > 4 ? +p.slice(5, 7) : null;
  const start = m ? `${p}-01` : `${y}-01-01`, end = m ? (m === 12 ? `${y + 1}-01-01` : `${y}-${p2(m + 1)}-01`) : `${y + 1}-01-01`;
  const of = (asOf, from = start, to = end) => doneServices({ duties, start: from, end: to, asOf, postFlightMin, isPilot, baseAt }).list;
  const every = of(null), done = of(now), was = new Set(done.map((x) => x.sv)), ahead = every.filter((x) => !was.has(x.sv));
  const mins = (list) => list.reduce((a, x) => a + (isFlight(x.sv) ? x.sv.flight_minutes || 0 : 0), 0);
  let aheadMin = mins(ahead);
  if (!m) {
    // O ano conta por dia local: de um voo por fazer que passa a meia-noite de 31/12, a parte de 1/1 é do ano seguinte.
    const last = `${y}-12-31`, eve = `${y - 1}-12-31`, onLast = mins(ahead.filter((x) => x.date === last));
    if (onLast) aheadMin -= Math.min(onLast, nextMin(dayLog[last], 'voo'));
    if (mins(of(null, eve, start)) > mins(of(now, eve, start))) aheadMin += nextMin(dayLog[eve], 'voo');
  }
  aheadMin = Math.max(0, Math.min(totalMin, aheadMin));
  const flights = (list) => list.filter((x) => isFlight(x.sv)), sectors = (list) => flights(list).reduce((a, x) => a + (x.sv.sectors || 0), 0);
  const bars = Array.from({ length: m ? new Date(y, m, 0).getDate() : 12 }, () => 0), kinds = {};
  for (const { date, sv } of done) { const k = sv.kind || 'flight'; kinds[k] = (kinds[k] || 0) + 1; if (k === 'flight') bars[+date.slice(m ? 8 : 5, m ? 10 : 7) - 1] += sv.flight_minutes || 0; }
  const next = flights(ahead).map((x) => x.date).sort();
  return {
    split: next.length > 0, totalMin, aheadMin, flownMin: totalMin - aheadMin,
    flights: flights(done).length, sectors: sectors(done), aheadFlights: next.length, aheadSectors: sectors(ahead),
    lastISO: next[next.length - 1] || null, bars, kinds, dests: placesOf(done, baseAt).dests,
  };
};
