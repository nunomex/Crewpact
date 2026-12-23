// CrewPact · OS HOTÉIS, A PRÓXIMA PERNOITA PRIMEIRO (a opção A de design/hoteis-3.html, escolhida pelo Nuno a 2026-12-23).
// Módulo PURO (sem React Native), golden em scripts/hotels.test.js (npm run test:hotels). As estadias saem da escala e o catálogo é
// o de data/hotels.js; aqui só se decide o que vai para onde:
//   · o topo: a próxima pernoita, com os dias que faltam em grande, a data, as noites e a que vem a seguir;
//   · um cartão por aeroporto com pernoita marcada, por data; sem hotel guardado, o cartão pede-o;
//   · os outros aeroportos: a última estadia mais recente primeiro.
// As estadias são do AEROPORTO, não do hotel: a escala diz onde se dormiu, não em que cama.
import { staysByStation, stayRuns, hotelAt, hotelCount } from './hotels';
import { cityName } from './airports';

const L = (lang) => (pt, en) => (lang === 'en' ? en : pt);
const MON = {
  pt: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};
const WDS = { pt: ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] };
const NOON = '12:00';
const PAST_MAX = 8;

// A data e a hora do telemóvel (locais), como o motor as lê.
export const nowParts = (d = new Date()) => {
  const p = (n) => String(n).padStart(2, '0');
  return { iso: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, hhmm: `${p(d.getHours())}:${p(d.getMinutes())}` };
};
// As datas curtas da app, com os meses fixos (o Intl varia de motor para motor). A Família (data/arrivalBoard.js) usa as mesmas.
export const dayNo = (iso) => Math.round(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86400000);
export const dayOf = (iso) => String(+iso.slice(8, 10));
export const monOf = (iso, lang) => MON[lang === 'en' ? 'en' : 'pt'][+iso.slice(5, 7) - 1];
export const dm = (iso, lang) => `${dayOf(iso)} ${monOf(iso, lang)}`;
export const wd = (iso, lang) => WDS[lang === 'en' ? 'en' : 'pt'][(dayNo(iso) + 4) % 7];   // 1970-01-01 foi quinta

// "26 dez" · "26–27 dez" · "31 dez – 1 jan"; com `today`, o ano quando não é o corrente.
const runDates = (r, lang, today = null) => {
  const yr = today && r.end.slice(0, 4) !== today.slice(0, 4) ? ` ${r.end.slice(0, 4)}` : '';
  if (r.start === r.end) return `${dm(r.start, lang)}${yr}`;
  if (r.start.slice(0, 7) === r.end.slice(0, 7)) return `${dayOf(r.start)}–${dm(r.end, lang)}${yr}`;
  return `${dm(r.start, lang)} – ${dm(r.end, lang)}${yr}`;
};
const runTitle = (r, lang) => (r.start === r.end ? `${wd(r.start, lang)} ${dm(r.start, lang)}` : runDates(r, lang));
const nights = (n, l) => (n === 1 ? l('1 noite', '1 night') : l(`${n} noites`, `${n} nights`));

// Onde está esta estadia em relação a agora: 'next' (por vir) · 'today' (começa hoje) · 'now' (já lá está) · 'past'.
// A noite de ontem ainda é de agora até ao report do dia seguinte: quem aterra tarde chega ao hotel depois da meia-noite, e é aí
// que precisa do telefone. Sem serviço nesse dia, até ao meio-dia (convenção da app: a escala não diz a hora a que se sai do hotel).
const stateOf = (r, duties, now) => {
  if (r.start > now.iso) return 'next';
  if (r.end >= now.iso) return r.start === now.iso ? 'today' : 'now';
  if (dayNo(now.iso) - dayNo(r.end) !== 1) return 'past';
  const d = (duties || {})[now.iso];
  const out = d && !d.deleted && d.report_time ? String(d.report_time).slice(0, 5) : NOON;
  return String(now.hhmm || '') < out ? 'now' : 'past';
};

const placeOf = (st, lang) => { const c = cityName(st, lang); return { city: c, place: c ? `${st} · ${c}` : st }; };
const runsOf = (duties, base) => { const by = staysByStation(duties, base); const out = {}; for (const st in by) out[st] = stayRuns(by[st]); return out; };

export function hotelBoard({ hotels, duties, base, now, lang = 'pt' }) {
  const l = L(lang);
  const cat = hotels || {};
  const runs = runsOf(duties, base);
  const all = [...new Set([...Object.keys(cat), ...Object.keys(runs)])].map((st) => {
    const live = (runs[st] || []).filter((r) => stateOf(r, duties, now) !== 'past');
    const past = (runs[st] || []).filter((r) => stateOf(r, duties, now) === 'past');
    return { st, ...placeOf(st, lang), h: cat[st] || null, live, last: past.length ? past[past.length - 1] : null };
  });

  const marked = all.filter((x) => x.live.length).sort((a, b) => (a.live[0].start < b.live[0].start ? -1 : 1));
  const up = marked.map((x) => {
    const r = x.live[0], state = stateOf(r, duties, now);
    return { st: x.st, city: x.city, place: x.place, iso: r.start, day: dayOf(r.start), mon: monOf(r.start, lang), state, nights: r.nights,
      when: `${l('dormes lá', 'you sleep there')} ${runTitle(r, lang)}`, hotel: hotelAt(x.h, 0), more: Math.max(0, hotelCount(x.h) - 1) };
  });
  const rest = all.filter((x) => x.h && !x.live.length)
    .sort((a, b) => (a.last && b.last ? (a.last.end > b.last.end ? -1 : 1) : a.last ? -1 : b.last ? 1 : a.st.localeCompare(b.st)))
    .map((x) => ({ st: x.st, city: x.city, name: x.h.name, more: Math.max(0, hotelCount(x.h) - 1),
      sub: [x.city, x.last ? l(`última estadia ${runDates(x.last, 'pt', now.iso)}`, `last stay ${runDates(x.last, 'en', now.iso)}`) : l('ainda sem estadias na escala', 'no stays in your roster yet')].filter(Boolean).join(' · ') }));

  const total = all.reduce((t, x) => t + hotelCount(x.h), 0);
  const airports = all.filter((x) => x.h).length;
  let top = null;
  if (total && up.length) {
    const n = up[0], r = marked[0].live[0], d = dayNo(n.iso) - dayNo(now.iso), who = n.city || n.st;
    // A seguir: a próxima estadia, seja onde for (pode ser outra vez no mesmo aeroporto).
    const then = marked.flatMap((x) => x.live.map((run) => ({ x, run }))).filter((o) => o.run !== r).sort((a, b) => (a.run.start < b.run.start ? -1 : 1))[0] || null;
    top = {
      what: `${who} · ${n.state === 'now' ? l('a pernoita é', 'your night stop is') : n.state === 'today' ? l('dormes lá', 'you sleep there') : l('dormes lá daqui a', 'you sleep there in')}`,
      giant: n.state === 'now' ? { l1: l('agora', 'now'), unit: null } : n.state === 'today' ? { l1: l('hoje', 'today'), unit: null } : { l1: String(d), unit: d === 1 ? l('dia', 'day') : l('dias', 'days') },
      facts: [
        { v: runTitle(r, lang), l: nights(r.nights, l) },
        ...(then ? [{ v: `${then.x.st} · ${dm(then.run.start, lang)}`, l: then.x.h ? l('a seguir', 'next') : l('a seguir, sem hotel', 'next, no hotel') }] : []),
      ],
    };
  }
  const lead = top ? null
    : !total ? l('Guardas o hotel uma vez; a app mostra-o sempre que lá dormires.', 'Save the hotel once; the app shows it every time you sleep there.')
    : `${total === 1 ? l('1 hotel', '1 hotel') : l(`${total} hotéis`, `${total} hotels`)} ${airports === 1 ? l('num aeroporto', 'at one airport') : l(`em ${airports} aeroportos`, `at ${airports} airports`)} · ${l('nenhuma pernoita marcada', 'no night stop coming up')}`;
  return { total, airports, missing: up.filter((x) => !x.hotel).length, top, lead, up, rest };
}

// A FOLHA DO HOTEL: um hotel (`idx` 0 = o atual) com o que a escala diz do aeroporto dele. null = já não existe.
export function hotelCard({ hotels, duties, base, now, lang = 'pt' }, station, idx = 0) {
  const l = L(lang);
  const st = String(station || '').toUpperCase();
  const reg = (hotels || {})[st] || null, h = hotelAt(reg, idx), count = hotelCount(reg);
  if (!h) return null;
  // A escala diz o aeroporto, não o hotel: "dormes lá" e as estadias só se escrevem no atual.
  const runs = idx === 0 ? runsOf(duties, base)[st] || [] : [];
  const live = runs.filter((r) => stateOf(r, duties, now) !== 'past'), past = runs.filter((r) => stateOf(r, duties, now) === 'past').reverse();
  const year = past.filter((r) => r.end.slice(0, 4) === now.iso.slice(0, 4));
  const more = year.length - PAST_MAX;
  const [first, ...later] = live;
  return {
    st, idx, name: h.name, phone: h.phone || null, note: h.note || null, ...placeOf(st, lang),
    current: count > 1 ? idx === 0 : null,   // "o atual" só se diz quando há escolha
    next: first ? { value: `${runTitle(first, lang)} · ${nights(first.nights, l)}`,
      then: later.length ? `${l('depois', 'then')}, ${later.slice(0, 3).map((r) => runDates(r, lang)).join(' · ')}` : null } : null,
    stays: year.length ? { year: true, value: [...year.slice(0, PAST_MAX).map((r) => runDates(r, lang)), more > 0 ? l(`mais ${more}`, `${more} more`) : null].filter(Boolean).join(' · ') }
      : past.length ? { year: false, value: runDates(past[0], lang, now.iso) } : null,
    others: Array.from({ length: count }, (_, i) => i).filter((i) => i !== idx).map((i) => ({ idx: i, name: hotelAt(reg, i).name })),
  };
}
