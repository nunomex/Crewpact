// CrewPact · A PRIMEIRA VEZ (2026-12-23) — a opção B de design/primeira-vez.html, escolhida pelo Nuno: liga-se a escala antes das
// perguntas, e ela responde pela companhia e pela base; o resto pergunta-se numa só página. PURO (golden scripts/firstrun.test.js).
//
// Partilhado com "Mudar de companhia" (screens/OnboardingScreen.js): as perguntas que cada companhia pede (profileShape) e o perfil
// que se grava (profilePayload) são os mesmos nos dois sítios.
import { getAe } from '../ae';
import { ROSTER_CODES, isRosterPending } from './rosterCodes';
import { startEmployment } from './crewHistory';
import { homeCards } from './homeCards';

// ── 1 · O que a escala responde ──
// A APP NÃO ADIVINHA: os limiares são uma convenção da app (não são lei), escolhidos para errar para o lado de perguntar.
export const WHO = {
  daysBack: 90,        // só os serviços dos últimos 90 dias e os publicados: uma base antiga não responde pela de hoje
  minLegs: 2,          // voos com o número da companhia
  companyShare: 0.8,   // … e pelo menos 8 em cada 10 pernas em funções
  minEnds: 4,          // sítios onde os serviços começam e acabam (dois serviços, pelo menos)
  baseShare: 0.6,      // o mais usado tem de levar 6 em cada 10 …
  secondShare: 0.5,    // … e o segundo ficar abaixo de metade dele (LIS e LGW a par = por escolher)
};
const IATA = /^[A-Z]{3}$/;
const addDays = (iso, n) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// `flown` = as atividades lidas (data/calendarParse.js · buildDuties). Devolve { company: id|null, base: 'LIS'|null }.
export function whoFromRoster(flown = [], { airlines = [], bases = [], todayISO } = {}) {
  const from = addDays(todayISO, -WHO.daysBack);
  const acts = (flown || []).filter((a) => a && a.dateISO >= from);
  // o posicionamento pode ser noutra companhia: não conta
  const legs = acts.flatMap((a) => a.legs || []).filter((x) => x && !x.dh);
  let company = null;
  for (const a of airlines) {
    const re = ROSTER_CODES[String(a.slug || '').toLowerCase()]?.flightNo;
    if (!re || isRosterPending(a)) continue;
    const n = legs.filter((x) => x.flightNo && re.test(String(x.flightNo))).length;
    if (n >= WHO.minLegs && n / legs.length >= WHO.companyShare) { company = a.id; break; }
  }
  if (!company) return { company: null, base: null };
  const isBase = (code) => bases.some((b) => b.airline_id === company && b.code === code);
  // a base escrita nas notas do calendário, quando é sempre a mesma
  const noted = [...new Set(legs.map((x) => x.base).filter(Boolean))];
  if (noted.length === 1 && isBase(noted[0])) return { company, base: noted[0] };
  const count = {};
  let total = 0;
  for (const a of acts) for (const p of [a.startAirport, a.endAirport]) if (IATA.test(String(p || ''))) { count[p] = (count[p] || 0) + 1; total++; }
  const [top, second] = Object.entries(count).sort((x, y) => y[1] - x[1]);
  const sure = top && total >= WHO.minEnds && top[1] / total >= WHO.baseShare && (!second || second[1] < top[1] * WHO.secondShare);
  return { company, base: sure && isBase(top[0]) ? top[0] : null };
}

// ── 2 · As perguntas de cada companhia e tipo ──
// A BD comanda os passos do acordo (`airlines.requires_category`; sem ela, há categoria quando há acordo modelado).
export function profileShape(d = {}, { airlines = [], bases = [] } = {}) {
  const airline = airlines.find((a) => a.id === d.company || a.slug === d.company) || null;
  const ae = d.crewType ? getAe(airline || d.company, d.crewType) : null;
  const companyBases = airline ? bases.filter((b) => b.airline_id === airline.id) : [];
  const requiresCategory = airline?.requires_category ?? !!ae;
  const requiresContract = airline?.requires_contract ?? false;
  const hasFleet = !!ae && Array.isArray(ae.FLEETS) && ae.FLEETS.length > 1;
  const moved = d.changeKind === 'moved';   // "Mudei de companhia": a data de entrada, com ou sem acordo
  return {
    airline, ae, companyBases, hasCategory: !!ae && requiresCategory, hasContract: !!ae && requiresContract, hasFleet,
    fields: ['company', 'crewType', ...(requiresCategory ? ['crewCategory'] : []), ...(requiresContract ? ['crewContract'] : []),
      ...(hasFleet ? ['crewFleet'] : []), ...(companyBases.length ? ['base'] : []), ...(requiresCategory || moved ? ['serviceStart'] : [])],
  };
}

// Mês e ano, com o dia opcional ('AAAA-MM' ou 'AAAA-MM-DD'): nunca no futuro.
export function isRealMonth(v, now = new Date()) {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(String(v || '').trim());
  if (!m) return false;
  const y = +m[1], mo = +m[2], d = m[3] ? +m[3] : null;
  if (y < now.getFullYear() - 100 || mo < 1 || mo > 12) return false;
  if (d != null && (d < 1 || d > new Date(y, mo, 0).getDate())) return false;
  const thisYm = y === now.getFullYear() && mo === now.getMonth() + 1;
  if (d != null && thisYm && d > now.getDate()) return false;
  return y < now.getFullYear() || (y === now.getFullYear() && mo <= now.getMonth() + 1);
}
export const hasDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '').trim());

// O que falta responder, pela ordem da página. Sem a companhia e o tipo não se sabe o resto: diz-se só o que falta deles.
export function missingFields(d = {}, shape) {
  const empty = (k) => (k === 'serviceStart' ? !isRealMonth(d.serviceStart) : !d[k]);
  const first = ['company', 'crewType'].filter(empty);
  return first.length ? first : shape.fields.filter(empty);
}

// ── 3 · O perfil que se grava ──
// `before` = o perfil de antes, só em "Mudar de companhia". LINHA DO TEMPO DO CONTRATO (2026-11-03): categoria/contrato ·
// companhia+tipo · base.
// · "MUDEI": períodos novos a partir do mês de entrada na nova — os meses antigos ficam com a companhia, o acordo e a base antigos.
// · 1.ª vez ou "ESTOU A CORRIGIR": linhas NOVAS com um só período (sem isto, o histórico da antiga continuava a mandar).
export function profilePayload(d = {}, shape, before = null) {
  const real = isRealMonth(d.serviceStart);
  const payload = {
    company: d.company,
    crewType: d.crewType,
    crewCategory: shape.hasCategory ? d.crewCategory : null,
    crewContract: shape.hasContract ? d.crewContract : null,
    crewFleet: shape.hasFleet ? d.crewFleet : null,
    base: d.base || null,
    // Com o dia → a data inteira e a marca (o mês da entrada paga-se pelos dias); sem ele → dia 01 por convenção.
    serviceStart: real ? (hasDay(d.serviceStart) ? d.serviceStart : `${d.serviceStart}-01`) : null,
    serviceStartExact: real && hasDay(d.serviceStart),
  };
  const startYm = payload.serviceStart ? payload.serviceStart.slice(0, 7) : null;
  if (before && d.changeKind === 'moved' && startYm) {
    // O vínculo continua o de antes (muda-se no Perfil, com data); a frota é a respondida agora.
    return { ...payload, ...startEmployment(
      { crewHistory: before.crewHistory, companyHistory: before.companyHistory, baseHistory: before.baseHistory },
      { company: d.company, crewType: d.crewType, category: payload.crewCategory, contract: payload.crewContract, fleet: payload.crewFleet, employment: before.employment, base: payload.base, from: startYm },
    ) };
  }
  const from = startYm || '2000-01';
  return {
    ...payload,
    crewHistory: payload.crewCategory ? [{ category: payload.crewCategory, contract: payload.crewContract || '12/12', ...(payload.crewFleet ? { fleet: payload.crewFleet } : {}), from }] : [],
    companyHistory: [{ company: d.company, crewType: d.crewType === 'pilot' ? 'pilot' : 'cabin', ...(before && before.employment ? { employment: before.employment } : {}), from }],
    baseHistory: payload.base ? [{ base: payload.base, from }] : [],
  };
}

// ── 4 · O que entra e o que se diz ──
// Entra o que é NOVO (os incertos também: falta-lhes um dado, e a app diz qual). Os iguais, os que apagam, as edições tuas e a
// releitura sem horas ficam para "Rever a escala".
export const readyCands = (cands = []) => (cands || []).filter((c) => c.action !== 'delete' && c.status !== 'same' && c.status !== 'conflict' && !c.keep);

export function readSummary({ n = 0, vac = 0, sick = 0, unc = 0, company = false, base = false, end = '' } = {}, lang = 'pt') {
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const parts = [
    `${n} ${n === 1 ? l('serviço', 'duty') : l('serviços', 'duties')}`,
    vac ? `${vac} ${vac === 1 ? l('dia de férias', 'leave day') : l('dias de férias', 'leave days')}` : null,
    sick ? `${sick} ${sick === 1 ? l('dia de doença', 'sick day') : l('dias de doença', 'sick days')}` : null,
  ].filter(Boolean);
  const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} ${l('e', 'and')} ${parts[parts.length - 1]}`;
  const read = l(`Li ${list} até ${end}.`, `I read ${list} up to ${end}.`);
  const uncTxt = !unc ? null : unc === 1
    ? l('A 1 falta uma hora ou a rota: entra incerto.', '1 is missing a time or the route: it goes in as uncertain.')
    : l(`A ${unc} falta uma hora ou a rota: entram incertos.`, `${unc} are missing a time or the route: they go in as uncertain.`);
  const who = company && base ? l('A escala já respondeu a duas perguntas.', 'Your roster already answered two questions.')
    : company ? l('A escala já respondeu a uma pergunta.', 'Your roster already answered one question.')
      : l('Não chegou para saber a tua companhia nem a tua base.', 'It was not enough to tell your airline or your base.');
  return [read, uncTxt, who].filter(Boolean).join(' ');
}

// ── 5 · O exemplo da entrada ──
// Um dia de voo desenhado pelo MESMO motor do Início (nunca uma imagem): LIS → FNC → LIS → LGW, com a apresentação às 05:15. Sem
// toques: não há escala nenhuma por trás.
export function exampleCard(lang = 'pt') {
  const card = homeCards({
    lang, state: 'hoje', phase: 'pre',
    hero: { kind: 'flight', flightNo: 'EJU7601', stations: ['LIS', 'FNC', 'LIS', 'LGW'], sectors: 3, report: '05:15', dep: '06:15', lastArr: '13:50', end: '14:20', depStation: 'LIS',
      psv: { max: '11:45', plan: '08:35', latest: '17:00' }, legal: { status: 'ok' }, hasReg: true },
    live: { cdMin: 100 },
  }).cards[0];
  return { ...card, open: null, corner: null, action: null };
}

// ── 6 · A conta em memória ──
// A MESMA pessoa a gravar dados (o nome, o e-mail, o perfil) não volta a entrar: só mudam os dados da conta. Sem esta diferença, cada
// gravação apagava o perfil em memória (um piloto passava a cabine) e dava a entrada por feita antes do passo da escala (2026-12-23).
export const sameAccount = (prev, next) => !!(prev && next && prev.id && prev.id === next.id);

// ── 7 · As bases da companhia por país ──
// O país do telemóvel primeiro; a pesquisa vale para o código e a cidade, sem acentos. `nameOf(b)` e `countryOf(cc)` = os nomes na língua.
const plain = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function basesByCountry(list = [], { query = '', deviceCC = null, nameOf = (b) => b.city || b.code, countryOf = (cc) => cc } = {}) {
  const q = plain(String(query).trim());
  const by = {};
  for (const b of list) {
    const name = nameOf(b);
    if (q && ![b.code, name, b.city].some((v) => plain(v).includes(q))) continue;
    (by[b.country_code] = by[b.country_code] || []).push({ ...b, name });
  }
  return Object.keys(by)
    .sort((a, z) => (a === deviceCC ? -1 : z === deviceCC ? 1 : countryOf(a).localeCompare(countryOf(z))))
    .map((cc) => ({ cc, items: by[cc].sort((x, y) => x.name.localeCompare(y.name)) }));
}
