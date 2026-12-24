// O QUE A ESCALA NÃO DIZ, NO MOTOR — módulo PURO (sessão Fable 5.2, 2026-11-17/18). Dois casos, a mesma regra:
//   · OS CÓDIGOS QUE A APP NÃO CONHECE (camada 2, ponto 9; golden scripts/unknown-codes.test.js). A camada 1 guarda-os por dia:
//     `unknown` = { 'AAAA-MM-DD': [{ code, title, start: 'HH:MM', end: 'HH:MM', endISO? }] } — um evento com horas e com a forma
//     de um código da escala que a app não sabe ler (data/calendarParse.js `unknownOf`). Pode ser um serviço (um PSV, uma
//     assistência, uma formação, um posicionamento) ou não ser nada.
//   · OS SERVIÇOS A QUE FALTAM HORAS (ponto 3; golden scripts/incomplete.test.js): um serviço da escala sem hora de fim, sem
//     hora de início, ou sem horas nenhumas. Sabe-se o que é; não se sabe quanto tempo ocupou.
// A lei conta cada leitura de maneira diferente e a app não escolhe ("a lei é que manda"): em cada conta dão-se as duas pontas —
//   · ORO.FTL.210 (serviço em 7, 14 e 28 dias; voo em 28 dias, no ano civil e em 12 meses): no mínimo nada (o que se sabe); no
//     máximo o tempo que o evento pode ter ocupado, menos o que já conta como serviço (um código DENTRO de um voo não acrescenta
//     nada). Se puder ser um voo, esse tempo é também o máximo de tempo de voo (revisão independente, achado 10).
//   · ORO.FTL.235 (repouso): data/today.js — curto só se o for em todas as leituras, certo só se o for em todas.
//   · Recuperação e noites seguidas (só os códigos): as três leituras (nada · um serviço em terra · um PSV).
// CONVENÇÕES (a lei não dá um teto ao período de serviço — dizem-se no ecrã): um serviço sem fim conta, no máximo, até ao
// serviço seguinte da escala ou 24 h depois de começar; um serviço sem início, desde as 00:00 do seu dia (e, se o fim é até ao
// meio-dia, pode ser o da madrugada seguinte: conta até lá); sem horas, o dia todo.
import { isFdpDuty } from './rules/fdpRules';

const hm = (t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t == null ? '' : t)); return m ? (+m[1]) * 60 + (+m[2]) : null; };
const at = (iso, min, addDays = 0) => { const [y, m, d] = String(iso).split('-').map(Number); return new Date(y, m - 1, d + addDays, 0, min, 0, 0); };
const isoOf = (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
const pad = (n) => String(n).padStart(2, '0');
const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86400000;

export const hasUnknown = (unknown) => !!unknown && Object.keys(unknown).some((k) => Array.isArray(unknown[k]) && unknown[k].length);

// Os códigos com início e fim em INSTANTES (o relógio do dispositivo, como o repouso), por ordem. Um fim anterior ao início é
// do dia seguinte; um evento de vários dias acaba no dia `endISO`. Sem as duas horas, ou com o início igual ao fim (não se sabe
// quanto durou — não se inventam 24 h; revisão independente, achado 11), não se situa no tempo: fica só o aviso do dia (camada 1).
export const unknownSpans = (unknown) => {
  const out = [];
  if (!unknown) return out;
  for (const iso of Object.keys(unknown)) {
    if (!ISO_RE.test(iso) || !Array.isArray(unknown[iso])) continue;
    for (const u of unknown[iso]) {
      const s = hm(u && u.start), e = hm(u && u.end);
      if (s == null || e == null) continue;
      const start = at(iso, s);
      const far = u && ISO_RE.test(String(u.endISO || '')) && u.endISO > iso;
      let end = far ? at(u.endISO, e) : at(iso, e);
      if (!far && e < s) end = at(iso, e, 1);
      if (+end <= +start) continue;
      out.push({ iso, code: (u && u.code) || '?', start, end, fdp: true });
    }
  }
  return out.sort((a, b) => +a.start - +b.start);
};

// O que já conta como período de serviço à volta de um dia (da apresentação — sem ela, dos calços — ao fim; nos voos, o
// pós-voo). A assistência em casa fica de fora: só conta 25 % (CS FTL.1.225(b)(3)) e o código pode ser um serviço inteiro.
const knownIntervals = (duties, iso, postFlightMin) => {
  const out = [];
  for (const k of [-1, 0, 1]) {
    const day = isoOf(at(iso, 0, k)), x = duties && duties[day];
    if (!x || x.deleted) continue;
    for (const s of [x, ...(Array.isArray(x.extra) ? x.extra : [])]) {
      if (!s || s.kind === 'reserve' || s.kind === 'standby_home') continue;
      const st = hm(s.report_time) != null ? hm(s.report_time) : hm(s.block_off != null ? s.block_off : (Array.isArray(s.legs) && s.legs.length ? s.legs[0].off : null));
      const so = hm(s.signOff), on = hm(s.block_on);
      const en = so != null ? so : (on != null ? on + ((s.kind || 'flight') === 'flight' ? (postFlightMin || 0) : 0) : null);
      if (st == null || en == null) continue;
      const add = Math.floor(en / 1440), a = at(day, st); let b = at(day, en % 1440, add); if (+b <= +a) b = at(day, en % 1440, add + 1);   // o dia seguinte, também na noite da mudança da hora
      out.push([+a, +b]);
    }
  }
  return out;
};
// Os troços de [a, b] que não estão em nenhum dos intervalos.
const minus = (a, b, cuts) => {
  let parts = [[a, b]];
  for (const [c, d] of cuts) {
    const next = [];
    for (const [x, y] of parts) {
      if (d <= x || c >= y) { next.push([x, y]); continue; }
      if (c > x) next.push([x, c]);
      if (d < y) next.push([d, y]);
    }
    parts = next;
  }
  return parts;
};

// Um evento de mais de 24 h é um serviço POR DIA, como nos códigos que a app conhece (auditoria A-229, data/calendarParse.js
// mapNonFlightDays); até 24 h fica no dia em que começa, mesmo que passe a meia-noite.
const perDay = ({ iso, start, end }) => {
  if (+end - +start <= DAY_MS) return [{ iso, start, end }];
  const out = [];
  for (let a = start; +a < +end;) {
    const mid = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 1), b = +mid < +end ? mid : end;
    out.push({ iso: isoOf(a), start: a, end: b });
    a = b;
  }
  return out;
};
// OS CÓDIGOS QUE PODEM SER UM SERVIÇO EM FALTA, um por evento e por dia: { iso, code, start, end (null = não se sabe), iso0 (o dia em que o
// evento começa), u (como está guardado) }. Um que está inteiro
// dentro de um serviço conhecido não é um serviço que falta (a mesma regra do máximo do 210); um sem horas pode sê-lo.
export const unknownOutside = (unknown, duties = {}, { postFlightMin = 0 } = {}) => {
  const out = [];
  for (const iso of Object.keys(unknown || {}).sort()) {
    if (!ISO_RE.test(iso) || !Array.isArray(unknown[iso])) continue;
    for (const u of unknown[iso]) {
      if (!u) continue;
      const [span] = unknownSpans({ [iso]: [u] }), code = u.code || '?', src = { iso0: iso, u };
      if (!span) { out.push({ iso, code, start: null, end: null, ...src }); continue; }
      for (const p of perDay(span)) if (minus(+p.start, +p.end, knownIntervals(duties, p.iso, postFlightMin)).length) out.push({ iso: p.iso, code, start: p.start, end: p.end, ...src });
    }
  }
  return out;
};

// A ESCALA DE UMA TROCA (a Simulação, 2026-12-24): um dia de folga fica livre — os códigos desse dia saem, como saem os serviços (de um evento de
// vários dias sai só essa parte); e um código que estava dentro de um serviço que a troca tira sai com ele. `free` = os dias livres; `near` = os dias
// da troca. Sem nada a tirar devolve o mesmo objeto.
export const unknownWithout = (unknown, duties = {}, { free = [], near = [] } = {}, opts = {}) => {
  if (!hasUnknown(unknown) || !near.length) return unknown;
  const F = new Set(free), N = new Set(near.flatMap((d) => [-1, 0, 1].map((k) => isoOf(at(d, 0, k))))), left = unknownOutside(unknown, duties, opts), out = {};
  const put = (iso, u) => (out[iso] || (out[iso] = [])).push(u);
  let same = true;
  for (const iso of Object.keys(unknown)) {
    if (!Array.isArray(unknown[iso])) continue;
    for (const u of unknown[iso]) {
      const parts = left.filter((x) => x.u === u), keep = parts.filter((x) => !F.has(x.iso));
      if (parts.length ? keep.length === parts.length : !N.has(iso)) { put(iso, u); continue; }
      same = false;
      for (const x of keep) { const e = isoOf(x.end); put(x.iso, { code: x.code, title: u.title, start: clk(x.start), end: clk(x.end), ...(e > x.iso ? { endISO: e } : {}) }); }
    }
  }
  return same ? unknown : out;
};

// OS MESMOS, COMO OS ECRÃS OS MOSTRAM (2026-12-24): { 'AAAA-MM-DD': [{ code, title, start, end ('HH:MM' ou null), iso0 }] }, pela hora. Um dia que
// só tem um código não é uma folga — a app não sabe o que é. A Escala, os Números e o Início leem todos daqui.
const clk = (t) => `${pad(t.getHours())}:${pad(t.getMinutes())}`;
const asDay = ({ code, start, end, iso0, u }) => ({ code, title: u.title || code, start: start ? clk(start) : (hm(u.start) != null ? u.start : null), end: end ? clk(end) : null, iso0 });
const byHour = (a, b) => (a.start || '99').localeCompare(b.start || '99');
export const unknownByDay = (unknown, duties = {}, opts = {}) => {
  const out = {};
  for (const x of unknownOutside(unknown, duties, opts).sort((a, b) => (a.iso < b.iso ? -1 : a.iso > b.iso ? 1 : 0))) (out[x.iso] || (out[x.iso] = [])).push(asDay(x));
  for (const k of Object.keys(out)) out[k].sort(byHour);
  return out;
};
// OS QUE AINDA NÃO ACABARAM, por ordem: { iso, code, title, start, end, iso0, live (já começou) }. Um sem horas conta até ao fim do seu dia.
export const unknownAhead = (unknown, duties = {}, now = new Date(), opts = {}) => unknownOutside(unknown, duties, opts)
  .filter((x) => +(x.end || at(x.iso, 0, 1)) > +now)
  .map((x) => ({ iso: x.iso, ...asDay(x), live: !!x.start && +x.start <= +now }))
  .sort((a, b) => (a.iso < b.iso ? -1 : a.iso > b.iso ? 1 : byHour(a, b)));

// O QUE CADA LEITURA DO CALENDÁRIO GUARDA. `list` = o que a leitura trouxe ({ dateISO, code, title, start, end, endISO? }). De hoje em diante a
// escala manda: os da janela são substituídos. Nos dias que já passaram só se acrescenta: os calendários das companhias apagam os
// eventos antigos, e um código não deixa de ter existido por isso. Sem mudanças devolve o mesmo objeto.
const sig = (c) => [c.code, c.start || '', c.end || '', c.endISO || ''].join('|');
export const mergeUnknown = (prev, list, { start, end, today }) => {
  const o = {};
  for (const k of Object.keys(prev || {})) if (k < today || k < start || k > end) o[k] = prev[k];
  for (const u of list || []) {
    if (!u || !ISO_RE.test(String(u.dateISO || ''))) continue;
    const c = { code: u.code, title: u.title, start: u.start || null, end: u.end || null, ...(u.endISO ? { endISO: u.endISO } : {}) };
    const day = o[u.dateISO] || [];
    if (!day.some((x) => sig(x) === sig(c))) o[u.dateISO] = [...day, c];
  }
  const text = (m) => JSON.stringify(Object.keys(m).sort().map((k) => [k, m[k].map(sig).sort()]));
  if (prev && text(prev) === text(o)) return prev;
  return Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
};
// Os códigos que uma leitura trouxe e que não estavam nesse dia, de `from` em diante (uma hora que mudou não é um código novo).
export const freshUnknown = (prev, next, from) => Object.keys(next || {}).filter((k) => k >= from).sort()
  .flatMap((iso) => next[iso].filter((c) => !((prev && prev[iso]) || []).some((x) => x.code === c.code)).map((c) => ({ iso, code: c.code })));

// OS SERVIÇOS A QUE FALTAM HORAS: o tempo que cada um pode ter ocupado (ver as convenções no topo).
//   `why`: 'noEnd' (tem início — a apresentação ou, sem ela, os calços — e não tem fim) · 'noStart' (tem fim e não tem início)
//          · 'noTimes' (não tem horas).
//   `c210`: conta para o serviço do ORO.FTL.210 por aqui (um voo sem apresentação já é contado pelo registo do voo — ftl/index.js
//           noReportEntry: o pós-voo e o tempo de voo, mais 24 h no máximo — e não se conta duas vezes).
//   `voo`:  pode ser tempo de voo que a escala não diz (um PSV sem `flight_minutes`).
//   `rest`: entra na linha do repouso como "tempo que pode ser serviço" (data/today.js `svcs.unk`). Um serviço com apresentação e
//           sem fim já está na linha (o repouso a seguir a ele fica incerto, 'noEnd'): não entra duas vezes.
//   `fdp`:  pode ser um PSV (ORO.FTL.235: o mínimo é "antes de um PSV").
export const incompleteSpans = (duties = {}, { postFlightMin = 0 } = {}) => {
  const out = [];
  for (const iso of Object.keys(duties || {}).sort()) {
    const x = duties[iso];
    if (!ISO_RE.test(iso) || !x || x.deleted) continue;
    for (const s of [x, ...(Array.isArray(x.extra) ? x.extra : [])]) {
      if (!s || s.kind === 'reserve') continue;
      const kind = s.kind || 'flight', isFl = kind === 'flight';
      const R = hm(s.report_time), off = hm(s.block_off != null ? s.block_off : (Array.isArray(s.legs) && s.legs.length ? s.legs[0].off : null));
      const on = hm(s.block_on), so = hm(s.signOff);
      const endC = so != null ? so : (on != null ? on + (isFl ? (postFlightMin || 0) : 0) : null);
      const vooMin = Math.round(s.flight_minutes || 0);
      const fdp = isFdpDuty(s);
      const base = { iso, code: null, kind, fdp, voo: fdp && !vooMin };
      const st = R != null ? R : off;
      if (st != null && endC == null) {
        const start = at(iso, st), cap = +start + DAY_MS;
        const nexts = knownIntervals(duties, iso, postFlightMin).map((p) => p[0]).filter((t) => t > +start);
        const end = new Date(Math.min(cap, ...nexts));
        out.push({ ...base, why: 'noEnd', start, end, c210: true, rest: R == null });
      } else if (st == null) {
        // O registo do voo (noReportEntry) já conta um voo sem apresentação quando há tempo de voo ou pós-voo.
        const counted = vooMin > 0 || (isFl && so == null && (postFlightMin || 0) > 0);
        if (endC != null) {
          // (2.ª revisão independente, achado 4.) Sem o início não se sabe se o fim é do próprio dia ou da madrugada seguinte (um
          // serviço que se apresenta à noite): um fim até ao meio-dia conta até ao dia seguinte (`amb`; `endLo` = o fim no próprio dia).
          const start = at(iso, 0), endLo = at(iso, endC % 1440, Math.floor(endC / 1440));
          const amb = endC <= 720;
          const end = amb ? at(iso, endC % 1440, Math.floor(endC / 1440) + 1) : endLo;
          if (+end > +start) out.push({ ...base, why: 'noStart', start, end, endLo, amb, c210: !counted, rest: true });
        } else out.push({ ...base, why: 'noTimes', start: at(iso, 0), end: at(iso, 0, 1), c210: !counted, rest: true });
      }
    }
  }
  return out.sort((a, b) => +a.start - +b.start);
};

// O MÁXIMO que os códigos novos e os serviços a que faltam horas podem acrescentar a cada DIA LOCAL (ORO.FTL.105(15): das 00:00
// às 24:00): { 'AAAA-MM-DD': { min (serviço), codes, voo? (tempo de voo), miss? (serviços a que faltam horas), spill? } } — só os
// dias com alguma coisa. Um evento que passa a meia-noite reparte-se pelos dois dias (`spill` no 1.º: o resto está no seguinte).
export const unknownDayMax = (unknown, duties = {}, { postFlightMin = 0 } = {}) => {
  const acc = {};
  const add = (u, serv, voo, miss) => {
    const seen = new Set();
    for (const [a, b] of minus(+u.start, +u.end, knownIntervals(duties, u.iso, postFlightMin))) {
      let t = a;
      while (t < b) {
        const d = new Date(t), mid = +new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
        const stop = Math.min(b, mid), min = Math.round((stop - t) / 60000);
        if (min > 0) {
          const k = isoOf(d), o = acc[k] || (acc[k] = { min: 0, codes: [], voo: 0, miss: 0, spill: false });
          if (serv) o.min += min;
          if (voo) o.voo += min;
          if (u.code && !o.codes.includes(u.code)) o.codes.push(u.code);
          if (miss && serv && !seen.has(k)) { o.miss += 1; seen.add(k); }
          if (stop < b && (serv || voo)) o.spill = true;
        }
        t = stop;
      }
    }
  };
  for (const u of unknownSpans(unknown)) add(u, true, true, false);
  for (const u of incompleteSpans(duties, { postFlightMin })) if (u.c210 || u.voo) add(u, u.c210, u.voo, true);
  const out = {};
  for (const k of Object.keys(acc).sort()) {
    const o = acc[k];
    if (!o.min && !o.voo) continue;
    out[k] = { min: o.min, codes: o.codes, ...(o.voo ? { voo: o.voo } : {}), ...(o.miss ? { miss: o.miss } : {}), ...(o.spill ? { spill: true } : {}) };
  }
  return out;
};

// A escala com os códigos novos LIDOS COMO SERVIÇOS de um tipo (`kind`: 'office' — um serviço em terra; 'flight' — um PSV), para
// as contas que se fazem com as três leituras (recuperação, noites seguidas). Não se guarda: é só para comparar.
export const withUnknownAs = (duties = {}, unknown, kind = 'office') => {
  const spans = unknownSpans(unknown);
  if (!spans.length) return duties;
  const out = { ...duties };
  for (const u of spans) {
    const s = { kind, report_time: clk(u.start), block_on: clk(u.end), signOff: clk(u.end), sectors: 0, flight_minutes: 0, unknownCode: u.code };
    const cur = out[u.iso];
    out[u.iso] = cur && !cur.deleted ? { ...cur, extra: [...(Array.isArray(cur.extra) ? cur.extra : []), s] } : { ...s };
  }
  return out;
};
