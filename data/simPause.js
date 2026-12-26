// A PAUSA LONGA EM TERRA de um voo simulado — a 2 de design/pormenores-3.html, "só a pausa" (escolhida pelo Nuno a 2026-12-26). Substitui as
// horas de cada perna: para o máximo do PSV, delas só interessa a pausa de 3 h ou mais entre dois setores (CS FTL.1.220).
// PURA; golden test:simsheet. `form.extra.pause` = { i, ap, on, off }: depois de que setor (1 = o primeiro), em que aeroporto, a chegada
// e a saída (as horas desse aeroporto, como na escala).
//   simPause(form, lang) → null (não há onde: menos de dois setores na rota) ou { state, counts, min, at, ap, on, off, spots }
//     state: 'no' · 'todo' (falta o sítio ou uma hora) · 'misfit' (não cabe entre a partida e o último calço) · 'short' (menos de 3 h) ·
//            'ok' · 'rest' (10 h ou mais: já pode ser um repouso, ORO.FTL.105(6)). `counts` = chega ao motor (as três últimas).
//   legsWith(stations, off, on, { dh, pause }) → as pernas do serviço com o que se sabe; as outras horas ficam a null.
import { airportOffsetMin, legsChainMs } from './zulu';
import { SHORTEST_REST_MIN } from '../ftl';

const clk = (s) => { const m = /^(\d{1,2}):([0-5]\d)$/.exec(String(s == null ? '' : s).trim()); return m && +m[1] < 24 ? +m[1] * 60 + +m[2] : null; };
const hhmm = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const span = (a, b) => (((b - a) % 1440) + 1440) % 1440;
const stationsOf = (route) => String(route || '').toUpperCase().split(/[^A-Z]+/).filter((x) => x.length === 3);
export const SPLIT_MIN = 180;   // CS FTL.1.220(a): a pausa de um serviço repartido tem pelo menos 3 h seguidas

export const legsWith = (st, off, on, { dh = false, pause = null } = {}) => st.slice(1).map((arr, i, all) => ({
  dep: st[i], arr,
  off: i === 0 ? off : pause && i === pause.at ? pause.off : null,
  on: i === all.length - 1 ? on : pause && i === pause.at - 1 ? pause.on : null,
  ...(dh ? { dh: true } : {}),
}));

// Quanto dura, em tempo decorrido, e se cabe: a partida → a chegada à pausa → a saída → o último calço têm de somar o que o voo dura.
function measure(form, st, at, from, on, p) {
  const a = clk(p.on), b = clk(p.off), rep = clk(form.report), last = st.length - 1;
  const chain = (legs) => (form.date ? legsChainMs(form.date, legs, rep != null ? hhmm(rep) : hhmm(from)) : []);
  const [w] = chain([{ dep: st[0], arr: st[last], off: hhmm(from), on: hhmm(on) }]);
  if (w && w.offMs != null && w.onMs != null && airportOffsetMin(st[at], w.offMs) != null) {
    const [x, y] = chain([{ dep: st[0], arr: st[at], off: hhmm(from), on: hhmm(a) }, { dep: st[at], arr: st[last], off: hhmm(b), on: hhmm(on) }]);
    if ([x.offMs, x.onMs, y.offMs, y.onMs].some((v) => v == null)) return { min: null, fits: false };   // uma hora que só existia no dia seguinte
    return { min: Math.round((y.offMs - x.onMs) / 60000), fits: y.offMs >= x.onMs && y.onMs - x.offMs === w.onMs - w.offMs };
  }
  // sem o fuso de um dos aeroportos: pelo relógio
  const s1 = span(from, a), g = span(a, b), s2 = span(b, on);
  return { min: g, fits: s1 > 0 && s2 > 0 && s1 + g + s2 === span(from, on) };
}

export function simPause(form = {}, lang = 'pt') {
  const st = stationsOf(form.route);
  if ((form.kind || 'flight') !== 'flight' || st.length < 3) return null;
  const mids = st.slice(1, -1);
  const spots = mids.map((ap, k) => {
    const nth = mids.slice(0, k + 1).filter((z) => z === ap).length;
    return { i: k + 1, ap, label: nth > 1 ? (lang === 'en' ? `${ap} (${nth === 2 ? '2nd' : nth === 3 ? '3rd' : `${nth}th`} time)` : `${ap} (${nth}.ª vez)`) : ap };
  });
  const p = (form.extra && form.extra.pause) || null;
  const spot = spots.length === 1 ? spots[0] : p ? spots.find((z) => z.i === p.i && z.ap === p.ap) || null : null;   // a rota mudou: volta-se a perguntar onde
  const out = { state: 'no', counts: false, min: null, at: spot ? spot.i : null, ap: spot ? spot.ap : null, on: (p && p.on) || '', off: (p && p.off) || '', spots };
  if (!p) return out;
  if (!spot || clk(p.on) == null || clk(p.off) == null) return { ...out, state: 'todo' };
  const dep = clk(form.dep), rep = clk(form.report), on = clk(form.on), from = dep != null ? dep : rep;
  if (from == null || on == null) return { ...out, state: 'todo', min: span(clk(p.on), clk(p.off)) };   // ainda faltam as pontas do voo
  const m = measure(form, st, spot.i, from, on, p);
  if (!m.fits) return { ...out, state: 'misfit' };
  return { ...out, min: m.min, counts: true, state: m.min < SPLIT_MIN ? 'short' : m.min >= SHORTEST_REST_MIN ? 'rest' : 'ok' };
}
