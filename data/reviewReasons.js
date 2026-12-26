// "Rever a escala": OS MOTIVOS DE UM DIA (2026-12-26, o Nuno: "1 , C"; esboço design/rever-escala-3.html). Puro.
//
// A janela mostrava só o primeiro motivo, por extenso, e escondia os outros: a 27/12 do calendário de teste não se via que faltava um
// posicionamento. Agora cada dia tem uma frase curta por motivo, até dois ("e mais N"), e tocar abre-os por extenso, com o artigo.
//   A ordem: o que passa o limite → o que o tripulante pode verificar (o sítio, as horas dos voos) → o que só o calendário resolve.
//   Dois avisos com a mesma frase curta são UMA linha, com os dois textos por baixo.
// A C: as horas dos voos que não batem certo NÃO se corrigem à mão. Diz-se quais são, o dia entra incerto e espera-se pelo calendário.
// Os textos por extenso são os da Simulação (data/simulation.js · issueText). Golden: scripts/import.test.js.
import { issueText } from './simulation';
import { durHM } from './duration';
import { legsClash } from '../ftl';

const MAX_LINES = 2;
const cap = (x) => (x ? x.charAt(0).toUpperCase() + x.slice(1) : x);
const ddmm = (iso) => { const m = /^\d{4}-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? `${+m[2]}/${+m[1]}` : ''; };
const MONTHS = { pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
const isLegs = (it) => it.type === 'fdpUncertain' && (it.unknowns || []).includes('legTimes');
const isGap = (it) => it.type === 'placeGap' || ((it.type === 'restBefore' || it.type === 'restAfter') && it.kind === 'placeGap');
const rank = (it) => (it.level === 'bad' ? 0 : isGap(it) || isLegs(it) ? 1 : 2);

// De que códigos depende: " · código SBYX" · " · XGND e SBYX".
const codesTail = (it, l) => {
  const cs = Array.isArray(it.unkCodes) && it.unkCodes.length ? it.unkCodes : it.unkCode ? [it.unkCode] : [];
  return !cs.length ? '' : cs.length > 1 ? ` · ${cs.slice(0, -1).join(', ')} ${l('e', 'and')} ${cs[cs.length - 1]}` : ` · ${l('código', 'code')} ${cs[0]}`;
};

const restShort = (it, full, l) => {
  const who = it.type === 'restBefore' ? l('Repouso antes', 'Rest before') : l('Repouso a seguir', 'Rest after');
  const check = `${who} ${l('por conferir', 'to check')}`;
  const ofMin = `${durHM(it.actualMin || 0)} ${l('de', 'of')} ${durHM(it.requiredMin || 0)}`;
  const nights = `${it.nightsActual} ${l('de', 'of')} ${it.nightsRequired} ${l('noites locais', 'local nights')}`;
  if (it.status !== 'unc') return `${who}: ${it.actualMin < it.requiredMin ? ofMin : nights}`;
  switch (it.kind) {
    case 'unknownCode': return `${check}${it.unkWhy ? ` · ${l(`faltam horas a ${ddmm(it.unkIso)}`, `times missing on ${ddmm(it.unkIso)}`)}` : codesTail(it, l)}`;
    case 'standbyCall': return `${who}: ${ofMin}, ${l('se o voo já estava na escala', 'if the flight was already rostered')}`;
    case 'reducedRest': return `${who}: ${ofMin}, ${l('só como repouso reduzido', 'only as reduced rest')}`;
    case 'rotationNights': return `${who}: ${nights}, ${l('por conferir', 'to check')}`;
    case 'noReport': return l(`Falta a hora de apresentação de ${ddmm(it.estIso)}`, `Report time missing on ${ddmm(it.estIso)}`);
    case 'noEnd': return l(`Falta a hora de fim de ${ddmm(it.estIso)}`, `End time missing on ${ddmm(it.estIso)}`);
    case 'legTimes': return `${check} · ${l(`horas de ${ddmm(it.prevIso)}`, `times on ${ddmm(it.prevIso)}`)}`;
    case 'noPrevEnd': return full;   // "Falta o fim do serviço de 3/1": já é curta, e diz de que dia
    default: return !it.kind ? full : it.requiredMin && it.requiredHiMin
      ? `${who}: ${durHM(it.actualMin || 0)}, ${l(`para um mínimo de ${durHM(it.requiredMin)} a ${durHM(it.requiredHiMin)}`, `for a minimum of ${durHM(it.requiredMin)} to ${durHM(it.requiredHiMin)}`)}`
      : check;
  }
};

const recoveryShort = (it, l, lang) => {
  if (!it.uncertain) return null;   // certa: a frase por extenso já é curta
  const mi = Number(String(it.month || '').slice(5, 7)) - 1, mo = MONTHS[lang][mi] || '';
  const what = it.kind === 'recovery60' ? l('Recuperação de 60 h por conferir', '60 h recovery to check')
    : it.kind === 'transitionNight' ? l('Noite antes do matinal por conferir', 'Night before the early start to check')
    : it.kind === 'recoveryDays' ? l(`Folgas de 2 dias em ${mo} por conferir`, `Two-day recoveries in ${mo} to check`)
    : it.kind === 'baseChange' ? l('Mudança de base por conferir', 'Base change to check')
    : l('Recuperação por conferir', 'Recovery rest to check');
  return what + codesTail(it, l);
};

const shortOf = (it, full, l, lang) => {
  if (isGap(it)) {
    const [a, b] = it.type === 'placeGap' ? [it.next ? it.arr : it.from, it.dep] : [it.gapFrom, it.gapDep];
    return l(`Falta o posicionamento ${a} → ${b}?`, `Is ${/^[AEFHILMNORSX]/.test(a || '') ? 'an' : 'a'} ${a} → ${b} positioning missing?`);
  }
  switch (it.type) {
    case 'restBefore': case 'restAfter': return restShort(it, full, l);
    case 'recovery': return recoveryShort(it, l, lang) || full;
    case 'fdpUncertain': return l('Limite por conferir', 'Limit to check');
    case 'noReport': return l('Falta a hora de apresentação', 'Report time missing');
    case 'missingTimes': return it.why === 'noEnd' ? l('Falta a hora de fim', 'End time missing') : it.why === 'noStart' ? l('Falta a hora de início', 'Start time missing') : l('Faltam as horas', 'Times missing');
    case 'needUnc': return `${l('Repouso a seguir por conferir', 'Rest after to check')}${codesTail(it, l)}`;
    case 'nightSectors': return it.doubt ? `${l('Setores à noite por conferir', 'Night sectors to check')}${codesTail(it, l)}` : full;
    case 'limitUnc': return full.split(': ')[0];   // o número e o máximo; o porquê fica por extenso
    default: return full;
  }
};

// As horas que não batem certo: que voo parte antes de o anterior chegar, ou onde há 10 h ou mais em terra (duas leituras).
const legsReason = (duty, date, source, l) => {
  const list = duty ? [duty, ...(Array.isArray(duty.extra) ? duty.extra : [])] : [];
  const note = source === 'paste' ? l('Entra incerto, como vem no PDF.', 'Goes in as uncertain, as it is in the PDF.')
    : l('Entra incerto. Quando o calendário mudar, a app relê.', 'Goes in as uncertain. When the calendar changes, the app reads it again.');
  const wrong = l('As horas dos voos não batem certo: sem as certas, o limite e o repouso ficam por conferir · ORO.FTL.105', 'The flight times do not add up: without the correct ones, the limit and the rest cannot be checked · ORO.FTL.105');
  for (const s of list) {
    const legs = (s && s.legs || []).filter(Boolean), hit = legsClash(legs, { date: date || null, report: (s && s.report_time) || null });
    if (!hit) continue;
    const a = legs[hit.i], b = legs[hit.i + 1], t = (v, z) => v || (z ? `${z}Z` : '');
    if (hit.kind === 'rest') {
      return { note, short: l(`${durHM(hit.groundMin)} em terra${a.arr ? ` em ${a.arr}` : ''} entre dois voos: pode ser um repouso`, `${durHM(hit.groundMin)} on the ground${a.arr ? ` in ${a.arr}` : ''} between two flights: it may be a rest`),
        full: l('Com 10 h ou mais em terra, a lei admite um intervalo do mesmo serviço ou um repouso entre dois: o limite e o repouso ficam por conferir · ORO.FTL.105(6) · ORO.FTL.235', 'With 10 h or more on the ground, the law allows a break within one duty or a rest between two: the limit and the rest cannot be checked · ORO.FTL.105(6) · ORO.FTL.235') };
    }
    const who = b.dep && b.arr ? `${b.dep} → ${b.arr}` : l('Um voo', 'A flight');
    return { note, full: wrong, short: l(`${who} parte às ${t(b.off, b.offZ)}, mas o voo anterior só chega às ${t(a.on, a.onZ)}`, `${who} departs at ${t(b.off, b.offZ)}, but the previous flight only arrives at ${t(a.on, a.onZ)}`) };
  }
  return { note, full: wrong, short: l('As horas dos voos não batem certo', 'The flight times do not add up') };
};

// O texto por extenso sem o que a frase curta já disse (os dois pontos não contam): "PSV excede o máximo em 30 min" → "".
const beyond = (tx, short) => {
  let i = 0, k = 0;
  while (k < short.length) { if (short[k] === ':') k++; else if (tx[i] === ':') i++; else if (tx[i] === short[k]) { i++; k++; } else return tx; }
  return cap(tx.slice(i).replace(/^[\s:·—]+/, ''));
};
const withRule = (tx, rule) => (typeof rule !== 'string' || !rule || /FTL\.|\bArt\.|\bCl\./.test(tx) ? tx : [tx, rule].filter(Boolean).join(' · '));

// Os motivos de um dia (`issues` = os da verificação do candidato, data/rosterImport.js): { lines, more, all }.
//   Cada motivo: { short, full: [texto…], note, bad }. `lines` = os que se veem com a linha fechada; `more` = quantos ficam por dizer.
export const reviewReasons = ({ issues, duty = null, date = null, lang = 'pt', source = 'calendar' } = {}) => {
  const en = lang === 'en', lg = en ? 'en' : 'pt', l = (pt, e) => (en ? e : pt), all = [];
  const sorted = (issues || []).filter((it) => it && it.type).map((it, i) => ({ it, i })).sort((a, b) => rank(a.it) - rank(b.it) || a.i - b.i);
  for (const { it } of sorted) {
    let r;
    if (isLegs(it)) r = legsReason(duty, date, source, l);
    else {
      const tx = cap(String(issueText(it, lg, date) || '').replace(' — incerto: ', ': ').replace(' — uncertain: ', ': '));
      if (!tx) continue;
      const short = cap(shortOf(it, tx, l, lg));
      r = { short, full: withRule(beyond(tx, short), it.rule), note: null };
    }
    const same = all.find((x) => x.short === r.short);
    if (same) { if (r.full && !same.full.includes(r.full)) same.full.push(r.full); same.bad = same.bad || it.level === 'bad'; } else all.push({ short: r.short, full: r.full ? [r.full] : [], note: r.note, bad: it.level === 'bad' });
  }
  const lines = all.slice(0, MAX_LINES);
  return { lines, more: all.length - lines.length, all };
};
