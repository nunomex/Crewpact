// CrewPact · OS RELATÓRIOS, O MÊS EM CIMA (a opção A de design/relatorios-3.html, escolhida pelo Nuno a 2026-12-23). Módulo PURO (sem
// React Native), golden em scripts/reports.test.js (npm run test:reports). Decide:
//   · o período: abre no último mês completo (é o que se assina); a folha lista só os meses com serviços feitos;
//   · o topo: que papel é (o Registo, que o círculo do menu faz) e o que lá vai. Os serviços são os do Registo e da tabela
//     (data/ftlRecord.js · doneServices): o ecrã e o PDF não podem dizer números diferentes;
//   · o que está por reclamar (SNC/RDP), um cartão por mês;
//   · a carreira, que não depende do mês.
import { doneServices } from './ftlRecord';
import { durHM } from './duration';
import { dm, monOf } from './hotelBoard';
import { wdCase } from './escalaDay';
import { claimState, euros } from './changesBoard';

const L = (lang) => (pt, en) => (lang === 'en' ? en : pt);
const MONS = {
  pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const p2 = (n) => String(n).padStart(2, '0');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const monthOf = (id, lang) => MONS[lang === 'en' ? 'en' : 'pt'][+id.slice(5, 7) - 1];
const ymOf = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}`;
const prevYm = (d) => ymOf(new Date(d.getFullYear(), d.getMonth() - 1, 1));
const isYear = (id) => String(id).length === 4;
const plural = (n, l) => `${n} ${n === 1 ? l('serviço', 'duty') : l('serviços', 'duties')}`;
const hours = (min) => (min ? durHM(min) : '0 h');
const group = (n, sep) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep);

// "2026-12" ou "2026" em datas: do 1.º dia (dentro) ao dia a seguir ao último (fora).
export const periodRange = (id) => {
  const y = +id.slice(0, 4);
  if (isYear(id)) return { start: `${y}-01-01`, end: `${y + 1}-01-01` };
  const m = +id.slice(5, 7);
  return { start: `${id}-01`, end: m === 12 ? `${y + 1}-01-01` : `${y}-${p2(m + 1)}-01` };
};

export const csvName = (id, lang = 'pt') => {
  const when = isYear(id) ? id : `${monthOf(id, lang).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()}-${id.slice(0, 4)}`;
  return `CrewPact-${lang === 'en' ? 'roster' : 'escala'}-${when}.csv`;
};

// Os serviços feitos (e os que faltam) de cada mês e de cada ano.
const tally = ({ duties, now, postFlightMin = 0, isPilot = false, baseAt = null }) => {
  const by = {};
  const add = (id, k, v) => { by[id] = by[id] || { n: 0, flight: 0, sectors: 0, ahead: 0 }; by[id][k] += v; };
  for (const { date, sv } of doneServices({ duties, asOf: now, postFlightMin, isPilot, baseAt }).list) {
    for (const id of [date.slice(0, 7), date.slice(0, 4)]) { add(id, 'n', 1); add(id, 'flight', sv.flight_minutes || 0); add(id, 'sectors', sv.sectors || 0); }
  }
  for (const id of new Set([ymOf(now), String(now.getFullYear())])) add(id, 'ahead', doneServices({ duties, ...periodRange(id), asOf: now, postFlightMin, isPilot, baseAt }).ahead);
  return by;
};

// O mês passado; sem serviços nele, o que corre; senão, o mais recente que os tenha.
const openingPeriod = (by, now) => [prevYm(now), ymOf(now)].find((id) => by[id] && by[id].n)
  || Object.keys(by).filter((id) => !isYear(id) && by[id].n).sort().pop() || null;

// "novembro" · "novembro de 2025" (outro ano) · "dezembro, até hoje" · "2026, até hoje" · "2025".
const sayPeriod = (id, now, lang) => {
  const l = L(lang), y = id.slice(0, 4), thisYear = y === String(now.getFullYear());
  if (isYear(id)) return thisYear ? l(`${y}, até hoje`, `${y} so far`) : y;
  if (id === ymOf(now)) return l(`${monthOf(id, 'pt')}, até hoje`, `${monthOf(id, 'en')} so far`);
  return thisYear ? monthOf(id, lang) : l(`${monthOf(id, 'pt')} de ${y}`, `${monthOf(id, 'en')} ${y}`);
};
const running = (id, now) => id === ymOf(now) || id === String(now.getFullYear());

// A folha "Que período?": os meses de um ano com serviços feitos, o ano inteiro, e os outros anos que os têm.
export function reportPeriods({ year, period, lang = 'pt', now, ...data }) {
  const l = L(lang), by = tally({ now, ...data });
  const row = (id, title) => ({ id, title, sub: plural(by[id].n, l), on: id === period });
  const ids = Object.keys(by).filter((id) => by[id].n).sort().reverse();
  return {
    year,
    rows: [...ids.filter((id) => !isYear(id) && id.slice(0, 4) === year).map((id) => row(id, cap(id === ymOf(now) ? sayPeriod(id, now, lang) : monthOf(id, lang)))),
      ...(by[year] && by[year].n ? [row(year, running(year, now) ? sayPeriod(year, now, lang) : l(`${year} inteiro`, `All of ${year}`))] : [])],
    years: ids.filter((id) => isYear(id) && id !== year).map((id) => ({ year: id, sub: plural(by[id].n, l) })),
  };
}

export function reportBoard({ duties, now, lang = 'pt', period = null, postFlightMin = 0, isPilot = false, baseAt = null, serviceStart = null }) {
  const l = L(lang), data = { duties, now, postFlightMin, isPilot, baseAt };
  const by = tally(data);
  const id = period && by[period] && by[period].n ? period : openingPeriod(by, now);
  // A carreira: todos os serviços feitos, desde o início de serviço ou, sem ele, desde o primeiro.
  const years = Object.keys(by).filter((k) => isYear(k) && by[k].n);
  const first = Object.keys(by).filter((k) => !isYear(k) && by[k].n).sort()[0];
  const from = String(serviceStart || first || '').slice(0, 7);
  const h = Math.floor(years.reduce((t, k) => t + by[k].flight, 0) / 60);
  const career = years.length ? l(`desde ${monthOf(from, 'pt')} de ${from.slice(0, 4)} · ${group(h, ' ')} h registadas`, `since ${monthOf(from, 'en')} ${from.slice(0, 4)} · ${group(h, ',')} h logged`) : null;
  if (!id) return { period: null, top: null, can: false, lead: l('Os papéis fazem-se com os serviços que já fizeste.', 'Documents are made from the duties you have done.'), pill: null, note: null, line: null, short: null, career };
  const t = by[id], say = sayPeriod(id, now, lang), thisYear = id.slice(0, 4) === String(now.getFullYear());
  return {
    period: id, can: true, lead: null, career,
    top: {
      what: l(`Registo de tempos de ${say}`, `Times record for ${say}`),   // o papel que o círculo do menu faz
      giant: { l1: String(t.n), unit: t.n === 1 ? l('serviço', 'duty') : l('serviços', 'duties') },
      facts: [{ v: hours(t.flight), l: l('de voo', 'flying') }, { v: String(t.sectors), l: t.sectors === 1 ? l('setor', 'sector') : l('setores', 'sectors') }],
    },
    pill: isYear(id) ? id : thisYear ? cap(monthOf(id, lang)) : `${cap(monOf(`${id}-01`, lang))} ${id.slice(0, 4)}`,
    note: !t.ahead ? null : t.ahead === 1 ? l('O serviço que ainda não fizeste entra quando o fizeres.', 'The duty you haven’t done yet joins once you do it.')
      : l(`Os ${t.ahead} serviços que ainda não fizeste entram quando os fizeres.`, `The ${t.ahead} duties you haven’t done yet join once you do them.`),
    line: `${say} · ${plural(t.n, l)} · ${hours(t.flight)} ${l('de voo', 'flying')}`,
    short: id === ymOf(now) ? `${monthOf(id, lang)}, ${plural(t.n, l)} ${l('até hoje', 'so far')}` : `${say}, ${plural(t.n, l)}`,   // a linha do Perfil
  };
}

// Os meses que se mostram: o corrente e o anterior (a mudança reclama-se perto do mês em causa — convenção da app, como o ecrã da
// Disrupção) e o período que se está a ver. Sem isto, um caso antigo ficava a laranja para sempre.
const inView = (now, period) => (ym) => ym === ymOf(now) || ym === prevYm(now) || (!!period && ym.startsWith(period));

// POR RECLAMAR — um cartão por mês com SNC/RDP que ainda não estão registados no mês (a mesma conta da Auditoria, data/audit.js).
// `cands` = data/disruption.js · disruptionsByDuty; `eurOf(c)` = o valor pelo acordo desse mês. O incerto não é dinheiro certo.
// `claims` = o que o tripulante respondeu nas Mudanças da escala (data/changesBoard.js): o que não se aplica sai; com a prova de todos os
// casos do mês feita, o cartão fica sem cor (`done`).
export function claimCards({ cands, events, claims = null, eurOf, now, period, lang = 'pt' }) {
  const l = L(lang), seen = inView(now, period);
  const st = (c) => claimState(c, { claims, events });
  const months = new Map();
  for (const c of cands || []) {
    const ym = String(c.dutyDate).slice(0, 7);
    if (!seen(ym) || ['logged', 'out'].includes(st(c))) continue;
    months.set(ym, [...(months.get(ym) || []), c]);
  }
  return [...months.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([ym, list]) => {
    const sure = list.filter((c) => !c.uncertain), eur = sure.reduce((t, c) => t + (Number(eurOf(c)) || 0), 0);
    const count = ['snc', 'rdp'].map((k) => [k.toUpperCase(), list.filter((c) => c.type === k).length]).filter(([, n]) => n).map(([k, n]) => `${n} ${k}`).join(l(' e ', ' and '));
    const one = list.length === 1 ? list[0] : null, y = ym.slice(0, 4) === String(now.getFullYear()) ? '' : ym.slice(0, 4);
    const who = one ? `${one.type.toUpperCase()} ${l('de', 'on')} ${wdCase(one.dutyDate, lang)}, ${dm(one.dutyDate, lang)}${y ? ` ${y}` : ''}`
      : l(`${count} em ${monthOf(ym, 'pt')}${y ? ` de ${y}` : ''}`, `${count} in ${monthOf(ym, 'en')}${y ? ` ${y}` : ''}`);
    const done = list.every((c) => st(c) === 'done');
    return {
      ym,
      title: eur ? l(`Até ${euros(eur, 'pt')} por reclamar`, `Up to ${euros(eur, 'en')} to claim`) : sure.length ? l(`${count} por reclamar`, `${count} to claim`) : l(`${count} por confirmar`, `${count} to confirm`),
      sub: `${who} · ${done ? l('prova feita', 'proof made') : sure.length ? l('falta confirmares', 'to be confirmed') : l('incerto', 'uncertain')}`,
      ...(done ? { done } : {}),
    };
  });
}

// Os sinais da estabilidade do planeamento (TAP; conformidade, não dinheiro) nos mesmos meses.
export const signalCount = ({ cands, now, period }) => (cands || []).filter((c) => inView(now, period)(String(c.dutyDate).slice(0, 7))).length;
