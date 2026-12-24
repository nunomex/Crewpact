// CrewPact · A FAMÍLIA: A CHEGADA AO VIVO (a opção A de design/familia-3.html, escolhida pelo Nuno a 2026-12-23: um envio, sem lista de
// pessoas). Módulo PURO (sem React Native), golden em scripts/arrival.test.js (npm run test:arrival). Decide:
//   · que voos se podem enviar agora: os de hoje e o de ontem que ainda não aterrou; o grande é o último do serviço em curso (é por esse
//     que a família espera), os outros vêm a seguir;
//   · os links a funcionar (24 horas) e quando o mesmo voo leva o mesmo link;
//   · o que o Perfil mostra e a frase que segue com o link.
// A app não guarda a quem se enviou: escolhe-se o contacto no iPhone.
import { legsChainMs, legDay, airportOffsetMin } from './zulu';
import { cityName } from './airports';
import { durHM } from './duration';
import { legNo } from './flightDelay';
import { dayOf, monOf, dm, wd } from './hotelBoard';

const L = (lang) => (pt, en) => (lang === 'en' ? en : pt);
const MIN = 60000;
const AFTER_MIN = 60;            // um voo sai da lista 1 h depois da chegada prevista (convenção da app)
export const LINK_MS = 24 * 60 * MIN;   // quanto dura um link, quando o servidor não o diz

const p2 = (n) => String(n).padStart(2, '0');
const shift = (iso, n) => { const t = new Date(`${iso}T12:00:00Z`); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const localIso = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
const localHm = (ms) => { const d = new Date(ms); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
export const addHm = (hhmm, min) => { const [h, m] = String(hhmm).split(':').map(Number); const t = (((h * 60 + m + min) % 1440) + 1440) % 1440; return `${p2(Math.floor(t / 60))}:${p2(t % 60)}`; };

export const arrivalPlace = (code, lang = 'pt') => cityName(code, lang) || String(code || '').toUpperCase() || '—';
export const cardDate = (iso, lang = 'pt') => (/^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? `${dm(iso, lang)} ${iso.slice(0, 4)}` : '');

// O dia, no destino, de um instante. Sem fuso conhecido, o dia da perna na escala.
const dayAt = (ms, code, fallback) => { const o = airportOffsetMin(code, ms); return o == null ? fallback : new Date(ms + o * MIN).toISOString().slice(0, 10); };

// Os voos de um dia, por serviço. `short` = voos a que falta o número ou a hora de chegada: sem isso não há chegada ao vivo.
function servicesOf(iso, duty) {
  if (!duty || duty.deleted) return { list: [], short: 0 };
  const list = []; let short = 0;
  for (const sv of [duty, ...(Array.isArray(duty.extra) ? duty.extra : [])]) {
    if (!sv || (sv.kind && sv.kind !== 'flight')) continue;
    const codes = String(sv.route || '').split('-').map((c) => c.trim().toUpperCase()).filter(Boolean);
    const legs = Array.isArray(sv.legs) && sv.legs.length ? sv.legs
      : codes.length >= 2 ? [{ flightNo: sv.flightNo || '', dep: codes[0], arr: codes[codes.length - 1], off: sv.block_off || '', on: sv.block_on || '' }] : [];
    const chain = legsChainMs(iso, legs, sv.report_time || null);
    const flights = [];
    legs.forEach((lg, i) => {
      if (!lg || (lg.dh && !legNo(lg))) return;   // um posicionamento por terra; num voo, a família espera na mesma
      if (!legNo(lg) || !lg.on || !lg.arr) { short++; return; }
      const c = chain[i] || {}, planDay = legDay(iso, lg, 'on', sv.report_time || null);
      const onMs = c.onMs != null ? c.onMs : new Date(`${planDay}T${lg.on}:00`).getTime();
      flights.push({ lg, date: iso, no: legNo(lg), offMs: c.offMs != null ? c.offMs : null, onMs, planDay, min: c.offMs != null && c.onMs != null ? Math.round((c.onMs - c.offMs) / MIN) : null });
    });
    if (flights.length) list.push(flights);
  }
  return { list, short };
}

// O atraso que o Início já sabe (data/flightDelay.js · delayHold) é o do fim do serviço: vale para o último voo desse dia, e só enquanto
// a escala tiver a hora planeada (quando traz a real, deixa de contar).
export const lateOf = (f, hold) => (hold && hold.iso === f.date && hold.lateMin > 0 && f.onMs != null && Math.abs(hold.endMs - f.onMs) < MIN ? hold.lateMin : 0);

function flightCard(f, hold, lang) {
  const lateMin = lateOf(f, hold), landMs = f.onMs + lateMin * MIN;
  const dep = String(f.lg.dep || '').toUpperCase(), arr = String(f.lg.arr || '').toUpperCase();
  return { id: `${f.date}|${f.no}|${dep}`, lg: f.lg, date: f.date, hh: lateMin ? addHm(f.lg.on, lateMin) : f.lg.on, lateMin, offMs: f.offMs, landMs,
    landIso: dayAt(landMs, arr, f.planDay), min: f.min, city: arrivalPlace(arr, lang), line: `${f.no} · ${dep} → ${arr}` };
}

// ── os links ──
const endOf = (r) => (r.expiresAt ? Number(r.expiresAt) : (r.sharedAt || 0) + LINK_MS);
const sameFlight = (r, f) => r.date === f.date && r.flightNo === f.flightNo && r.dep === f.dep;

// O que fica guardado no telemóvel: só links a funcionar, sem nomes (os registos antigos tinham a pessoa e não tinham o link).
export const cleanShares = (list, nowMs) => (Array.isArray(list) ? list : []).filter((r) => r && r.url && endOf(r) > nowMs)
  .map(({ personId: _p, personLabel: _l, ...r }) => r);

export function shareRecord(card, res, nowMs) {
  const exp = res.expiresAt == null ? null : typeof res.expiresAt === 'number' ? res.expiresAt : Date.parse(res.expiresAt);
  return { id: `s${nowMs.toString(36)}`, flightNo: card.flightNo, dep: card.dep, arr: card.arr, depTime: card.depTime, arrTime: card.arrTime, date: card.date,
    url: res.url, sharedAt: nowMs, expiresAt: Number.isFinite(exp) ? exp : nowMs + LINK_MS };
}

// O mesmo voo leva o mesmo link, desde que ainda funcione 1 h depois de aterrar (um link da véspera pode acabar antes).
export function linkFor(shares, f, { nowMs, landMs = null } = {}) {
  const until = landMs != null && landMs + AFTER_MIN * MIN > nowMs ? landMs + AFTER_MIN * MIN : nowMs + 1;
  return cleanShares(shares, nowMs).filter((r) => sameFlight(r, f) && endOf(r) >= until).sort((a, b) => b.sharedAt - a.sharedAt)[0] || null;
}

// "às 09:12" · "amanhã às 09:12" · "ontem às 20:05" · "26 dez às 09:12"
export function whenHm(ms, nowMs, lang = 'pt', { today = true } = {}) {
  const l = L(lang), d = localIso(ms), t0 = localIso(nowMs);
  const day = d === t0 ? (today ? l('hoje', 'today') : '') : d === shift(t0, 1) ? l('amanhã', 'tomorrow') : d === shift(t0, -1) ? l('ontem', 'yesterday') : dm(d, lang);
  return `${day ? `${day} ` : ''}${l('às', 'at')} ${localHm(ms)}`;
}

function linkRows(shares, nowMs, lang) {
  const l = L(lang), seen = [];
  for (const r of cleanShares(shares, nowMs).sort((a, b) => b.sharedAt - a.sharedAt)) if (!seen.some((x) => sameFlight(x, r))) seen.push(r);
  return seen.map((r) => ({ id: r.id, rec: r, title: `${arrivalPlace(r.arr, lang)} · ${r.flightNo}`,
    sub: `${l('enviado', 'sent')} ${whenHm(r.sharedAt, nowMs, lang, { today: false })} · ${l('até', 'until')} ${whenHm(endOf(r), nowMs, lang)}` }));
}

// ── a página ──
// `codes` = os códigos de hoje que a app não conhece ({ code }): um deles pode ser um voo, por isso não se diz "hoje não tens voo" (2026-12-24).
export function arrivalBoard({ duties, shares = [], hold = null, codes = [], nowMs, todayISO, lang = 'pt' }) {
  const l = L(lang), all = duties || {};
  const alive = (f) => f.onMs + (lateOf(f, hold) + AFTER_MIN) * MIN > nowMs;
  const today = servicesOf(todayISO, all[todayISO]);
  const open = [...servicesOf(shift(todayISO, -1), all[shift(todayISO, -1)]).list, ...today.list].map((fs) => fs.filter(alive)).filter((fs) => fs.length);
  const cards = open.map((fs) => fs.map((f) => flightCard(f, hold, lang)));
  const main = cards.length ? cards[0][cards[0].length - 1] : null;
  const others = cards.flat().filter((f) => f !== main).sort((a, b) => a.landMs - b.landMs);
  const links = linkRows(shares, nowMs, lang);

  let next = null;
  if (!main) for (const iso of Object.keys(all).filter((d) => d > todayISO).sort()) {
    const sv = servicesOf(iso, all[iso]).list[0];
    if (!sv) continue;
    const f = flightCard(sv[sv.length - 1], null, lang);
    next = { day: dayOf(iso), mon: monOf(iso, lang), city: f.city, sub: `${f.line} · ${l('chegas às', 'you land at')} ${f.hh}`, when: `${wd(iso, lang)} ${dm(iso, lang)} ${l('às', 'at')} ${f.hh}` };
    break;
  }

  let top = null, lead = null;
  if (main) {
    const dayW = main.landIso === todayISO ? l('hoje', 'today') : main.landIso === shift(todayISO, 1) ? l('amanhã', 'tomorrow') : dm(main.landIso, lang);
    main.when = main.lateMin ? l('com o atraso às', 'delayed, at') : `${dayW} ${l('às', 'at')}`;
    top = {
      what: `${main.city} · ${nowMs >= main.landMs ? l('chegada prevista às', 'expected arrival at') : main.lateMin ? l(`com o atraso, ${dayW} às`, `delayed, ${dayW} at`) : l(`aterras ${dayW} às`, `you land ${dayW} at`)}`,
      giant: { l1: main.hh, unit: null },
      facts: [
        main.lateMin ? { v: main.lg.on, l: l('previsto', 'scheduled'), tone: 'was' } : null,
        main.lg.off ? { v: main.lg.off, l: l('partida', 'departure') } : null,
        !main.lateMin && main.min ? { v: durHM(main.min), l: l('de voo', 'flight time') } : null,
      ].filter(Boolean),
    };
  } else if (today.list.length) lead = l('Os voos de hoje já acabaram.', 'Today’s flights are over.');
  else if (today.short) lead = l('Falta na escala o número ou a hora de chegada do voo de hoje. Sem isso não há chegada ao vivo.', 'Your roster is missing the number or the arrival time of today’s flight. Without it there is no live arrival.');
  else if (codes.length) {
    const cs = [...new Set(codes.map((c) => c.code))], many = cs.length > 1;
    lead = l(`A escala de hoje tem ${many ? 'códigos' : 'um código'} que a app não conhece (${cs.join(', ')}). ${many ? 'Se algum for' : 'Se for'} um voo, a app não consegue enviar a chegada.`,
      `Today’s roster has ${many ? 'codes' : 'a code'} the app doesn’t know (${cs.join(', ')}). ${many ? 'If one is' : 'If it is'} a flight, the app can’t send the arrival.`);
  } else lead = next ? l('Hoje não tens voo. No dia, envias a chegada daqui.', 'No flight today. On the day, you send the arrival from here.')
    : l('Quando a escala tiver um voo, envias a chegada daqui.', 'When your roster has a flight, you send the arrival from here.');
  return { top, lead, main, others, links, next };
}

// ── a linha do Perfil ── sem voo de hoje nem próximo que se possa enviar: a escala pode estar vazia, ou ter voos sem número. A frase serve
// para os dois; dizer "sem voos marcados" era falso no segundo.
export function arrivalCard(b, lang = 'pt') {
  const l = L(lang);
  if (b.main) return { title: `${b.main.city}, ${b.main.when} ${b.main.hh}`, send: true };
  return { title: b.next ? `${b.next.city}, ${b.next.when}` : l('Envia-se no dia do voo', 'You send it on the day of the flight'), send: false };
}

// ── o que se lê na imagem (o par 1 de design/chegada-3.html) ── a hora em grande; por baixo, a perna. Com atraso, a hora grande é a nova
// e a perna leva o horário. Aterrando noutro dia (no destino), diz o dia. Depois de aterrar, a app só
// sabe a hora da escala: diz "horário", nunca "aterrou às", e não promete a hora ao vivo.
export function imageText(c, lang = 'pt') {
  const l = L(lang), done = !!(c.status && c.status.kind === 'landed'), late = !done && !!c.lateFrom;
  const land = c.landMs != null ? dayAt(c.landMs, c.arr, c.date) : c.date;
  const on = land && land !== c.date ? dm(land, lang) : null;
  const label = done ? l('já aterrou · horário', 'landed · scheduled')
    : late ? (on ? l(`com o atraso, chegada a ${on}, às`, `delayed, landing on ${on}, at`) : l('com o atraso, chegada às', 'delayed, landing at'))
    : on ? l(`chegada prevista a ${on}, às`, `expected to land on ${on}, at`) : l('chegada prevista às', 'expected to land at');
  return { city: arrivalPlace(c.arr, lang), date: cardDate(c.date, lang), label, hh: c.arrTime || '—',
    dep: { hh: c.depTime || '—', code: c.dep }, arr: { hh: (late ? c.lateFrom : c.arrTime) || '—', code: c.arr },
    mid: late ? l('horário', 'scheduled') : c.duration || '', done,
    note: [c.flightNo, done ? null : l('a hora ao vivo está no link', 'live time in the link')].filter(Boolean).join(' · ') };
}

// ── a frase que segue com a imagem e o link ──
export function shareCaption({ dep, arr, date, status = null }, { todayISO, lang = 'pt' } = {}) {
  const l = L(lang);
  const which = date === todayISO ? l('O meu voo de hoje', 'My flight today') : l(`O meu voo de ${dm(date, 'pt')}`, `My flight on ${dm(date, 'en')}`);
  return `${which}, ${dep} → ${arr}. ${status && status.kind === 'landed' ? l('A chegada:', 'The arrival:') : l('A chegada ao vivo:', 'Live arrival:')}`;
}
