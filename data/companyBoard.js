// CrewPact · A COMPANHIA — "a tua linha do tempo" (a B de design/mudar-companhia-3.html, escolhida pelo Nuno a 2026-12-23): um cartão por
// companhia e função, com as datas; juntar acrescenta uma, tocar num cartão corrige só essa. Módulo PURO (sem React Native), golden em
// scripts/company.test.js (npm run test:company). As contas dos períodos vivem em data/crewHistory.js (jobsOf/addJob/fixJob/removeJob).
//   · as linhas contam ao MÊS: um mês é todo de uma companhia, a que tens nesse mês;
//   · diz-se antes de gravar que meses mudam, e o que acontece à antiguidade;
//   · a antiguidade é da COMPANHIA: passar de cabine a piloto na mesma não a recomeça. Nos pilotos da easyJet conta "a data do contrato de
//     trabalho em Portugal" (Art. 21.º, BTE 29/2026) — a app não sabe se houve contrato novo, e diz onde se muda.
import { profileShape, isRealMonth, hasDay } from './firstRun';
import { jobsOf, addJob, fixJob, removeJob, resolveCrew, currentCrew, resolveCompany, resolveBase, companySpanAt } from './crewHistory';
import { MONS } from './changesBoard';
import { shortDate } from './validityBoard';
import { baseCityName } from './countries';
import { tidyLabel } from './profileCards';
import { getAe } from '../ae';

const L = (lang) => (pt, en) => (lang === 'en' ? en : pt);
const NEVER = '2000-01';   // o começo que a app põe quando não se sabe a data (migrateCompany)
const ymNow = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const ymOf = (v) => String(v || '').slice(0, 7);
const before = (ym) => { const [y, m] = ym.split('-').map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`; };
const month = (ym, lang) => (MONS[lang] || MONS.pt)[+ym.slice(5, 7) - 1];
const long = (ym, lang) => (lang === 'en' ? `${month(ym, lang)} ${ym.slice(0, 4)}` : `${month(ym, lang)} de ${ym.slice(0, 4)}`);
const brief = (ym, lang) => shortDate(`${ym}-01`, lang).replace(/^\S+ /, '');   // "1 abr 2019" → "abr 2019"

const linesOf = (p = {}) => ({ crewHistory: p.crewHistory || [], companyHistory: p.companyHistory || [], baseHistory: p.baseHistory || [] });
const airlineOf = (id, airlines = []) => airlines.find((a) => a.id === id || a.slug === id) || null;
const nameOf = (id, airlines) => airlineOf(id, airlines)?.name || '—';
const roleOf = (type, lang) => (type === 'pilot' ? L(lang)('piloto', 'pilot') : L(lang)('tripulante de cabine', 'cabin crew'));

// ── a lista ── a de agora primeiro. [{ index, name, now, sub, when, company, crewType }]
export function companyBoard(profile, { airlines = [], bases = [] } = {}, lang = 'pt', todayYm = ymNow()) {
  const l = L(lang), lines = linesOf(profile);
  const jobs = jobsOf(lines);
  return jobs.map((j, index) => {
    const now = !j.until, last = now ? null : before(j.until);
    const ae = getAe(airlineOf(j.company, airlines) || j.company, j.crewType);
    const cat = ae ? (now ? currentCrew(lines.crewHistory) : resolveCrew(lines.crewHistory, last)).category : null;
    const code = now ? resolveBase(lines.baseHistory, todayYm > j.from ? todayYm : j.from) : resolveBase(lines.baseHistory, last);
    const city = code ? baseCityName(code, (bases.find((b) => b.airline_id === j.company && b.code === code) || bases.find((b) => b.code === code) || {}).city, lang) : null;
    const exact = now && profile.serviceStartExact && ymOf(profile.serviceStart) === j.from;
    const from = j.from > NEVER ? brief(j.from, lang) : null;
    return {
      index, company: j.company, crewType: j.crewType, now, name: nameOf(j.company, airlines),
      sub: [cat ? categoryText(ae, cat, lang) : cap(roleOf(j.crewType, lang)), city].filter(Boolean).join(', '),
      when: now ? (from ? l(`desde ${exact ? shortDate(profile.serviceStart, lang) : from}`, `since ${exact ? shortDate(profile.serviceStart, lang) : from}`) : l('falta a data de entrada', 'joining date missing'))
        : !from ? l(`até ${brief(last, lang)}`, `until ${brief(last, lang)}`) : j.from === last ? from : l(`${from} a ${brief(last, lang)}`, `${from} to ${brief(last, lang)}`),
    };
  }).reverse();
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// "Tripulante (CAB 3)" → "Tripulante de cabine, CAB 3": numa linha com a cidade, o parêntesis lia-se mal.
function categoryText(ae, cat, lang) {
  const raw = ae.categoryLabel(cat, lang);
  const m = /^(.*?) \((.+)\)$/.exec(raw);
  const base = m ? m[1] : raw;
  const word = lang === 'en' ? base : base === 'Tripulante' ? 'Tripulante de cabine' : tidyLabel(base);
  return m ? `${word}, ${m[2]}` : word;
}

// ── o rascunho da folha ── o que um período tem hoje (no fim dele, se já acabou).
export function draftOf(profile, index, cat = {}) {
  const lines = linesOf(profile), j = jobsOf(lines)[index];
  if (!j) return null;
  const last = j.until ? before(j.until) : null;
  const c = last ? resolveCrew(lines.crewHistory, last) : currentCrew(lines.crewHistory);
  const shape = profileShape({ company: j.company, crewType: j.crewType }, cat);
  const exact = !j.until && profile.serviceStartExact && ymOf(profile.serviceStart) === j.from;
  return {
    company: j.company, crewType: j.crewType,
    crewCategory: shape.hasCategory ? c.category : null, crewContract: shape.hasContract ? c.contract : null, crewFleet: shape.hasFleet ? c.fleet || null : null,
    base: resolveBase(lines.baseHistory, last || (ymNow() > j.from ? ymNow() : j.from)),
    serviceStart: exact ? profile.serviceStart : j.from > NEVER ? j.from : null,
  };
}
export const blankJob = () => ({ company: null, crewType: null, crewCategory: null, crewContract: null, crewFleet: null, base: null, serviceStart: null });

// O perfil que se grava: as três linhas novas e o espelho do período de AGORA.
const KEYS = ['company', 'crewType', 'crewCategory', 'crewContract', 'crewFleet', 'base', 'employment', 'serviceStart', 'serviceStartExact', 'crewHistory', 'companyHistory', 'baseHistory'];
export const snapshotOf = (profile = {}) => Object.fromEntries(KEYS.map((k) => [k, profile[k] === undefined ? null : profile[k]]));   // para o "Desfazer"
function patchOf(profile, lines, start, cat) {
  const jobs = jobsOf(lines), cur = jobs[jobs.length - 1];
  const shape = profileShape({ company: cur.company, crewType: cur.crewType }, cat);
  const c = currentCrew(lines.crewHistory), at = ymNow() > cur.from ? ymNow() : cur.from;
  return {
    company: cur.company, crewType: cur.crewType,
    crewCategory: shape.hasCategory ? c.category : null, crewContract: shape.hasContract ? c.contract : null, crewFleet: shape.hasFleet ? c.fleet || null : null,
    base: resolveBase(lines.baseHistory, at),
    employment: resolveCompany(lines.companyHistory, at).employment || profile.employment || 'employee',
    ...start, ...lines,
  };
}
const keepStart = (p) => ({ serviceStart: p.serviceStart || null, serviceStartExact: !!(p.serviceStart && p.serviceStartExact) });
const startFrom = (v) => ({ serviceStart: hasDay(v) ? v : `${ymOf(v)}-01`, serviceStartExact: hasDay(v) });
const startAt = (ym) => (ym > NEVER ? { serviceStart: `${ym}-01`, serviceStartExact: false } : { serviceStart: null, serviceStartExact: false });

// ── a folha ── mode 'add' | 'fix'. Devolve { shape, fields, missing, error, errorOn, note, changed, calendar, patch }:
//   fields = o que se pergunta · missing = o que falta responder · error = porque não se pode gravar (errorOn = 'serviceStart' quando é a
//   data que não serve; null quando o motivo é outro) · note = que meses mudam ·
//   calendar = a companhia de agora mudou (a escala pode estar noutro calendário) · patch = o perfil a gravar (null se não se pode).
export function companyForm({ mode, index = null, draft = {}, profile = {}, airlines = [], bases = [], lang = 'pt' }) {
  const l = L(lang), cat = { airlines, bases }, lines = linesOf(profile), jobs = jobsOf(lines);
  const add = mode === 'add', job = add ? null : jobs[index], cur = jobs[jobs.length - 1] || null;
  const shape = profileShape(draft, cat);
  if (!add && !job) return { shape, fields: [], missing: [], error: null, errorOn: null, note: null, changed: false, calendar: false, patch: null };
  const coNew = !!job && draft.company !== job.company, jobNew = coNew || (!!job && draft.crewType !== job.crewType);
  const both = !!(draft.company && draft.crewType);
  // Com um só período, juntar outra vez a mesma companhia e função não dá com data nenhuma: diz-se logo, e não se pede o resto.
  const dead = add && both && jobs.length === 1 && cur.company === draft.company && cur.crewType === draft.crewType;
  const asks = (k) => add || (k === 'base' ? coNew : ['crewCategory', 'crewContract', 'crewFleet'].includes(k) ? jobNew : true);
  const fields = !both || dead ? ['company', 'crewType'] : [...shape.fields.filter((k) => k !== 'serviceStart' && asks(k)), 'serviceStart'];
  const missing = fields.filter((k) => (k === 'serviceStart' ? !isRealMonth(draft.serviceStart) : !draft[k]));
  const was = job ? draftOf(profile, index, cat) : null;
  const changed = add || fields.some((k) => (draft[k] || null) !== (was[k] || null));
  const out = { shape, fields, missing, error: null, errorOn: null, note: null, changed, calendar: false, patch: null };
  if (!both) return out;
  if (dead) return { ...out, error: twice(true) };

  const m = ymOf(draft.serviceStart), okMonth = isRealMonth(draft.serviceStart);
  const entry = { company: draft.company, crewType: draft.crewType, from: m,
    category: shape.hasCategory ? draft.crewCategory : null, contract: shape.hasContract ? draft.crewContract : null, fleet: shape.hasFleet ? draft.crewFleet : null };
  if (!okMonth) return { ...out, note: job ? only() : null };
  const r = add
    ? addJob(lines, { ...entry, employment: profile.employment || 'employee', base: draft.base })
    : fixJob(lines, index, { company: draft.company, crewType: draft.crewType, from: m, ...(jobNew ? { category: entry.category, contract: entry.contract, fleet: entry.fleet } : {}), ...(coNew ? { base: draft.base } : {}) });
  if (r.error) return { ...out, error: why(r.error), errorOn: r.error === 'same-job' ? null : 'serviceStart' };

  const next = jobsOf(r.lines), now = next[next.length - 1], me = next[r.index], isNow = r.index === next.length - 1;
  const span = companySpanAt(r.lines.companyHistory, now.from);
  const oldStart = ymOf(profile.serviceStart);
  let start = keepStart(profile);
  if (add) { if (isNow && !(cur && cur.company === draft.company)) start = startFrom(draft.serviceStart); }
  else if (changed && me.company === now.company && (me.from === span.from ? isNow || oldStart === job.from : isNow && oldStart === job.from)) start = startFrom(draft.serviceStart);
  const patch = missing.length || !changed ? null : patchOf(profile, r.lines, start, cat);
  return { ...out, note: note(), calendar: now.company !== (cur && cur.company), patch };

  // "easyJet", ou "easyJet como piloto" quando a outra ponta é a mesma companhia
  function label(j) { return `${nameOf(j.company, airlines)}${j.company === draft.company ? l(` como ${j.crewType === 'pilot' ? 'piloto' : 'cabine'}`, ` as ${j.crewType === 'pilot' ? 'pilot' : 'cabin crew'}`) : ''}`; }
  function twice(isCur) {
    const n = nameOf(draft.company, airlines), role = roleOf(draft.crewType, lang);
    return isCur ? l(`Já estás na ${n} como ${role}. Para acertar a data, toca nela na lista.`, `You are already at ${n} as ${role}. To fix the date, tap it in the list.`)
      : l(`Já tens a ${n} como ${role} nessa altura. Para acertar a data, toca nela na lista.`, `You already have ${n} as ${role} at that time. To fix the date, tap it in the list.`);
  }
  function why(code) {
    const same = jobs.find((j) => j.from === m && j !== job), prev = jobs[index - 1], after = jobs[index + 1];
    if (code === 'same-month' && same) return l(`A ${label(same)} também começa em ${long(m, lang)}. Escolhe outro mês.`, `${label(same)} also starts in ${long(m, lang)}. Pick another month.`);
    if (code === 'before-prev') return m === prev.from ? l(`A ${label(prev)} também começa em ${long(m, lang)}. Escolhe um mês depois.`, `${label(prev)} also starts in ${long(m, lang)}. Pick a later month.`)
      : l(`Em ${long(m, lang)} ainda não tinhas começado na ${label(prev)} (${long(prev.from, lang)}). Escolhe um mês depois.`, `In ${long(m, lang)} you had not yet started at ${label(prev)} (${long(prev.from, lang)}). Pick a later month.`);
    if (code === 'after-next') return l(`Em ${long(m, lang)} já estavas na ${label(after)}. Escolhe um mês antes.`, `In ${long(m, lang)} you were already at ${label(after)}. Pick an earlier month.`);
    if (code === 'same-job') return add ? twice(!!cur && cur.company === draft.company && cur.crewType === draft.crewType)
      : l('Fica igual ao período ao lado. Se foi sempre o mesmo, tira este da lista.', 'It matches the period next to it. If it was always the same, remove this one from the list.');
    return l('Não dá para gravar assim.', 'This cannot be saved.');
  }
  function note() {
    const n = nameOf(draft.company, airlines), kind = (t) => (t === 'pilot' ? l('piloto', 'pilot') : l('cabine', 'cabin crew'));
    if (add) {
      const prev = next[r.index - 1], after = next[r.index + 1];
      const since = oldStart && oldStart > NEVER ? l(` desde ${long(oldStart, lang)}`, ` from ${long(oldStart, lang)}`) : '';
      if (!prev && !after) return null;
      if (after) {
        const until = before(after.from), same = after.company === draft.company;
        const range = until === m ? l(`Em ${long(m, lang)}`, `In ${long(m, lang)}`) : l(`De ${long(m, lang)} a ${long(until, lang)}`, `From ${long(m, lang)} to ${long(until, lang)}`);
        return same && after === now
          ? l(`${range} contas como ${kind(draft.crewType)}. A antiguidade continua a contar${since}; se é outra, muda-a em “O teu trabalho”.`, `${range} you count as ${kind(draft.crewType)}. Your seniority still counts${since}; if it is different, change it in “Your job”.`)
          : l(`${range} os meses contam com a ${n}. O resto fica como está.`, `${range} the months count with ${n}. The rest stays as it is.`);
      }
      const end = long(before(m), lang);
      if (prev.company === draft.company) {
        return l(`Até ${end} contas como ${kind(prev.crewType)}, e de ${month(m, lang)} em diante como ${kind(draft.crewType)}. A antiguidade continua a contar${since}; se assinaste um contrato novo, muda-a em “O teu trabalho”.`,
          `Until ${end} you count as ${kind(prev.crewType)}, and from ${month(m, lang)} on as ${kind(draft.crewType)}. Your seniority still counts${since}; if you signed a new contract, change it in “Your job”.`);
      }
      return l(`Até ${end} os meses contam com a ${nameOf(prev.company, airlines)}. De ${month(m, lang)} em diante, com a ${n}.`, `Until ${end} the months count with ${nameOf(prev.company, airlines)}. From ${month(m, lang)} on, with ${n}.`);
    }
    const prev = jobs[index - 1];
    if (m !== job.from && prev) return l(`A ${label(prev)} passa a acabar em ${long(before(m), lang)}. O resto fica como está.`, `${label(prev)} now ends in ${long(before(m), lang)}. The rest stays as it is.`);
    return only();
  }
  // No período de agora diz-se onde se muda o que a folha não pergunta (a categoria, o contrato e a base têm a linha do tempo delas).
  function only() {
    if (job.until || jobNew) return l('Só muda este período. O resto fica como está.', 'Only this period changes. The rest stays as it is.');
    const what = [shape.hasCategory && l('a categoria', 'rank'), shape.hasContract && l('o contrato', 'contract'), shape.hasFleet && l('a frota', 'fleet'), shape.companyBases.length && l('a base', 'base')].filter(Boolean);
    if (!what.length) return l('Só muda este período.', 'Only this period changes.');
    const list = what.length === 1 ? what[0] : `${what.slice(0, -1).join(', ')} ${l('e', 'and')} ${what[what.length - 1]}`, many = what.length > 1;
    return l(`Só muda este período. ${cap(list)} ${many ? 'mudam-se' : 'muda-se'} em “O teu trabalho”.`, `Only this period changes. The ${list} ${many ? 'are' : 'is'} changed in “Your job”.`);
  }
}

// ── tirar um período ── null quando é o único.
export function removePatch(profile, index, cat = {}) {
  const lines = linesOf(profile), jobs = jobsOf(lines), gone = jobs[index], cur = jobs[jobs.length - 1];
  const r = removeJob(lines, index);
  if (r.error) return null;
  const next = jobsOf(r.lines), now = next[next.length - 1];
  const span = companySpanAt(r.lines.companyHistory, now.from);
  // A antiguidade só muda se era a do período que saiu (ou se a companhia de agora passou a ser outra).
  const lost = now.company !== cur.company || (gone.company === now.company && ymOf(profile.serviceStart) === gone.from);
  return patchOf(profile, r.lines, lost ? startAt(span.from) : keepStart(profile), cat);
}
// Com quem ficam os meses de um período que se tira: o anterior estende-se até lá; antes do primeiro não há companhia. null quando é o único.
export function removeNote(profile, index, { airlines = [] } = {}, lang = 'pt') {
  const l = L(lang), jobs = jobsOf(linesOf(profile)), gone = jobs[index], prev = jobs[index - 1], next = jobs[index + 1];
  if (!gone || jobs.length < 2) return null;
  if (!prev) return l(`Os meses antes de ${long(next.from, lang)} ficam sem companhia.`, `The months before ${long(next.from, lang)} have no airline.`);
  const same = prev.company === gone.company;
  if (next) {
    const a = long(gone.from, lang), b = long(before(next.from), lang);
    const range = a === b ? l(`Em ${a}`, `In ${a}`) : l(`De ${a} a ${b}`, `From ${a} to ${b}`);
    return same ? l(`${range} contas como ${prev.crewType === 'pilot' ? 'piloto' : 'cabine'}.`, `${range} you count as ${prev.crewType === 'pilot' ? 'pilot' : 'cabin crew'}.`)
      : l(`${range} os meses contam com a ${nameOf(prev.company, airlines)}.`, `${range} the months count with ${nameOf(prev.company, airlines)}.`);
  }
  return same ? l(`De ${long(gone.from, lang)} em diante contas como ${prev.crewType === 'pilot' ? 'piloto' : 'cabine'}.`, `From ${long(gone.from, lang)} on you count as ${prev.crewType === 'pilot' ? 'pilot' : 'cabin crew'}.`)
    : l(`De ${long(gone.from, lang)} em diante, os meses contam com a ${nameOf(prev.company, airlines)}.`, `From ${long(gone.from, lang)} on, the months count with ${nameOf(prev.company, airlines)}.`);
}
