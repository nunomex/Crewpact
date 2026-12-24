// CrewPact · AS VALIDADES ARRUMADAS POR DATA (a opção A de design/validades-3.html, escolhida pelo Nuno a 2026-12-23).
// Módulo PURO (sem React Native), golden em scripts/validities.test.js, parte 3 (npm run test:validities). As contas dos prazos são
// as de data/validities.js (como diz a lei); aqui só se decide o que vai para onde e o que o formulário pede:
//   · o topo: o documento mais perto de caducar, com os dias em grande, o último dia e o que vem a seguir;
//   · o que caduca em 30 dias (ou já caducou): um cartão de cor por data; o resto: um cartão neutro por data. O que caduca no mesmo
//     dia fica junto, na ordem do catálogo; o ano escreve-se quando muda;
//   · sem data: à parte, com o que falta (sem a data a app não avisa); o que não expira no fim, com o número;
//   · um dado já escrito no topo não se repete no cartão: o do topo diz de onde vem a data, os outros dizem os dias.
import {
  validityCatalog, validityStatus, validityLabel, isNoExpiryType, fieldsForType, computeExpiry, isRealISODate, ruleForType,
} from './validities';

const L = (lang) => (pt, en) => (lang === 'en' ? en : pt);
const MON = {
  pt: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};
const YEAR_DAYS = 366;   // "98 dias" ajuda até um ano; daí para a frente diz mais a data

// '2027-01-10' → "10 jan 2027" (ou "10 jan", sem o ano).
export const shortDate = (iso, lang = 'pt', withYear = true) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  if (!m) return '';
  return `${+m[3]} ${MON[lang === 'en' ? 'en' : 'pt'][+m[2] - 1]}${withYear ? ` ${m[1]}` : ''}`;
};
const daysTxt = (n, l) => (n === 1 ? l('1 dia', '1 day') : l(`${n} dias`, `${n} days`));
// O nome sem o "(nº)" do catálogo (o número tem o seu sítio) e, no topo, só o princípio ("SEP", "Módulos trienais").
export const docName = (v, isPilot, lang = 'pt') => validityLabel(v.type, isPilot, lang, v.program || null).replace(/ \((nº|no\.)\)$/, '');
const headName = (name) => name.split(' · ')[0].replace(/ \(.*\)$/, '');
// Não expira: a licença, o atestado de cabine e o inglês de nível 6 (FCL.055 c)).
export const neverExpires = (v) => isNoExpiryType(v.type) || (v.type === 'lang' && v.level === 6);

// De onde vem a data: as regras do catálogo (data/validities.js) dizem em que papel ela está escrita.
const PAPER = {
  typeRating: ['a data que está na licença', 'the date on your licence'],
  ir: ['a data que está na licença', 'the date on your licence'],
  lang: ['a data que está na licença', 'the date on your licence'],
  passport: ['a data que está no passaporte', 'the date on your passport'],
  instructor: ['a data que está no certificado', 'the date on the certificate'],
  dg: ['a data do certificado', 'the date on the certificate'],
};
const paperOf = (type, isPilot) => PAPER[type] || (type === 'medical'
  ? (isPilot ? ['a data que está no certificado médico', 'the date on your medical certificate'] : ['a data que está no relatório médico', 'the date on your medical report'])
  : ['a data que o operador marca', 'the date your operator sets']);
const sourceOf = (v, isPilot, lang, many) => {
  const l = L(lang);
  if (v.doneDate) return many ? l(`feitos a ${shortDate(v.doneDate, 'pt')}`, `done on ${shortDate(v.doneDate, 'en')}`) : l(`feito a ${shortDate(v.doneDate, 'pt')}`, `done on ${shortDate(v.doneDate, 'en')}`);
  if (ruleForType(v.type, isPilot, v.program || null).calc === 'done') return l('a data que escreveste', 'the date you entered');
  return l(...paperOf(v.type, isPilot));
};
const missingOf = (v, isPilot, lang) => {
  const l = L(lang);
  if (v.needsProgram || ruleForType(v.type, isPilot, v.program || null).calc === 'program') return l('falta dizer o programa do operador', 'the operator programme is missing');
  if (ruleForType(v.type, isPilot, v.program || null).calc === 'done') return l('falta a data em que o fizeste', 'the date you did it is missing');
  return l(`escreve ${paperOf(v.type, isPilot)[0]}`, `enter ${paperOf(v.type, isPilot)[1]}`);
};

// Os quatro refrescamentos anuais da cabine (ORO.CC.140 a) e e) 1)): costumam fazer-se no mesmo dia.
export const ANNUAL = ['sep', 'crm', 'faid', 'asec'];

export function validityBoard(items, { isPilot = false, lang = 'pt', ref = new Date() } = {}) {
  const l = L(lang);
  const list = (Array.isArray(items) ? items : []).filter((v) => v && v.type);
  const cat = validityCatalog(isPilot, { instructorRated: true }).map((d) => d.id);
  const order = (v) => { const i = cat.indexOf(v.type); return i < 0 ? cat.length : i; };
  const rows = list.map((v, i) => {
    const st = neverExpires(v) ? { band: 'reference', days: null } : validityStatus(v.expiry, ref);
    const detail = [v.type === 'lang' && v.level ? l(`nível ${v.level}`, `level ${v.level}`) : null, v.aircraft, v.instrKind, ...(v.limitations || [])].filter(Boolean).join(' · ');
    return { id: v.id, type: v.type, name: docName(v, isPilot, lang), detail: detail || null, number: v.number || null, v, i, band: st.band, days: st.days };
  });
  const line = ({ id, type, name, detail, number, band, days }) => ({ id, type, name, detail, number, band, days });
  const byCat = (a, b) => order(a.v) - order(b.v) || a.i - b.i;
  const dated = rows.filter((r) => r.days != null).sort((a, b) => a.days - b.days || byCat(a, b));
  const undated = rows.filter((r) => r.band === 'none').sort(byCat).map((r) => ({ ...line(r), missing: missingOf(r.v, isPilot, lang) }));
  const refs = rows.filter((r) => r.band === 'reference').sort(byCat).map(line);

  const dates = [];   // um grupo por data, do mais perto para o mais longe
  for (const r of dated) { const g = dates[dates.length - 1]; if (g && g.iso === r.v.expiry) g.rows.push(r); else dates.push({ iso: r.v.expiry, rows: [r] }); }
  const near = dates[0] || null, next = dates[1] || null;

  let top = null;
  if (near) {
    const n = near.rows.length, d = near.rows[0].days, who = n > 1 ? l(`${n} documentos`, `${n} documents`) : headName(near.rows[0].name);
    const what = d < 0 ? (n > 1 ? l('caducaram há', 'overdue by') : l('caducou há', 'overdue by'))
      : d === 0 ? (n > 1 ? l('caducam', 'expire') : l('caduca', 'expires'))
      : (n > 1 ? l('caducam daqui a', 'expire in') : l('caduca daqui a', 'expires in'));
    const abs = Math.abs(d);
    top = {
      what: `${who} · ${what}`,
      giant: d === 0 ? { l1: l('hoje', 'today'), unit: null } : { l1: String(abs), unit: abs === 1 ? l('dia', 'day') : l('dias', 'days') },
      facts: [
        { v: shortDate(near.iso, lang), l: l('último dia', 'last day') },
        ...(next ? [{ v: shortDate(next.iso, lang, next.iso.slice(0, 4) !== near.iso.slice(0, 4)), l: `${l('a seguir', 'next')}${next.rows.length > 1 ? ` · ${l(`${next.rows.length} documentos`, `${next.rows.length} documents`)}` : ''}` }] : []),
      ],
    };
  }

  const base = (g) => ({ iso: g.iso, day: String(+g.iso.slice(8, 10)), mon: MON[lang === 'en' ? 'en' : 'pt'][+g.iso.slice(5, 7) - 1], items: g.rows.map(line) });
  const hot = dates.filter((g) => g.rows[0].band !== 'valid').map((g) => {
    const d = g.rows[0].days, abs = Math.abs(d);
    const src = [...new Set(g.rows.map((r) => sourceOf(r.v, isPilot, lang, g.rows.length > 1)))];
    const note = g === near ? (src.length === 1 ? src[0] : null)
      : d < 0 ? l(`${g.rows.length > 1 ? 'caducaram' : 'caducou'} há ${daysTxt(abs, l)}`, `overdue by ${daysTxt(abs, l)}`)
      : d === 0 ? l(g.rows.length > 1 ? 'caducam hoje' : 'caduca hoje', g.rows.length > 1 ? 'expire today' : 'expires today')
      : l(`daqui a ${daysTxt(abs, l)}`, `in ${daysTxt(abs, l)}`);
    return { ...base(g), band: g.rows[0].band, note, annual: !isPilot && ANNUAL.every((ty) => g.rows.some((r) => r.type === ty)) };
  });
  let y = hot.length ? near.iso.slice(0, 4) : null;   // o ano do topo já está escrito
  const groups = dates.filter((g) => g.rows[0].band === 'valid').map((g) => {
    const gy = g.iso.slice(0, 4), year = gy !== y ? gy : null;
    y = gy;
    return { ...base(g), year, days: g.rows[0].days < YEAR_DAYS ? daysTxt(g.rows[0].days, l) : null };
  });

  const lead = top || !rows.length ? null
    : undated.length === 1 ? l('Falta a data num documento: sem ela, a app não avisa.', 'One document has no date: without it, the app cannot warn you.')
    : undated.length ? l(`Falta a data em ${undated.length} documentos: sem ela, a app não avisa.`, `${undated.length} documents have no date: without it, the app cannot warn you.`)
    : l('O que tens não expira. Junta o que caduca, e a app avisa antes.', 'What you have does not expire. Add what does, and the app warns you before.');
  return { total: rows.length, top, lead, hot, undated, groups, refs };
}

// ── JUNTAR: a lista da função, por grupos ──
const GROUPS = {
  cabin: [
    ['docs', ['Documentos', 'Documents'], ['medical', 'cca', 'passport']],
    ['annual', ['Refrescamento anual', 'Annual recurrent'], ['sep', 'crm', 'faid', 'asec']],
    ['other', ['Outros prazos', 'Other periods'], ['triennial', 'dg']],
  ],
  pilot: [
    ['docs', ['Documentos', 'Documents'], ['medical', 'licence', 'passport']],
    ['quals', ['Qualificações', 'Ratings'], ['typeRating', 'ir', 'lang', 'instructor']],
    ['checks', ['Controlos do operador', 'Operator checks'], ['opc', 'lineCheck', 'sep']],
    ['training', ['Formação', 'Training'], ['crm', 'dg', 'asec', 'faid']],
  ],
};
// Destes pode haver mais do que um (dois passaportes, dois tipos de avião, dois certificados); dos outros, tocar abre o que já há.
export const MANY = new Set(['passport', 'typeRating', 'instructor']);
export function validityPicker(items, { isPilot = false, instructorRated = false, lang = 'pt' } = {}) {
  const l = L(lang);
  const cat = new Set(validityCatalog(isPilot, { instructorRated }).map((d) => d.id));
  const have = new Map();
  for (const v of (Array.isArray(items) ? items : [])) if (v && v.type && !have.has(v.type)) have.set(v.type, v.id);
  return GROUPS[isPilot ? 'pilot' : 'cabin'].map(([key, title, ids]) => ({
    key, title: l(...title),
    items: ids.filter((id) => cat.has(id)).map((type) => ({ type, name: docName({ type }, isPilot, lang), has: have.has(type), openId: have.has(type) && !MANY.has(type) ? have.get(type) : null })),
  })).filter((g) => g.items.length);
}

// ── O FORMULÁRIO ── `date` e `prev` são o que a roda dá: 'AAAA-MM' (falta o dia) ou 'AAAA-MM-DD'; `start` = onde a roda abre.
export const blankForm = (type, { program = null } = {}) => ({
  mode: 'add', id: null, type, date: null, start: null, prev: null, program, number: '', oldNumber: null, note: '', aircraft: '', nationality: '',
  level: null, instrKind: null, limitations: [], oldDone: null, oldExpiry: null,
});
// Corrigir um documento guardado: abre com o que lá está.
export const formOf = (v, { isPilot = false } = {}) => ({
  ...blankForm(v.type, { program: v.program || null }), mode: 'edit', id: v.id,
  date: (fieldsForType(v.type, isPilot, v.program || null).done ? v.doneDate : v.expiry) || null, prev: v.prevExpiry || null,
  number: v.number || '', note: v.note || '', aircraft: v.aircraft || '', nationality: v.nationality || '', level: v.level || null,
  instrKind: v.instrKind || null, limitations: v.limitations || [], oldDone: v.doneDate || null, oldExpiry: v.expiry || null,
});
// "Já renovei": a data fica por escolher. Aqui a pessoa disse que é uma renovação → a validade que havia entra como a anterior
// (cabine: ORO.CC.140 e) 2), só conta se foi nos 3 últimos meses). O papel novo traz outro número: o antigo fica só à vista.
export const renewFormOf = (v, { isPilot = false } = {}) => {
  const ff = fieldsForType(v.type, isPilot, v.program || null);
  return { ...formOf(v, { isPilot }), mode: 'renew', date: null, start: ff.done ? null : v.expiry || null, prev: ff.prev ? v.expiry || null : null, number: '', oldNumber: v.number || null };
};

const fullDate = (s) => (isRealISODate(s) ? s : null);
// A lei por baixo do campo: "N meses, a contar do fim do mês (secção)" ou a nota da regra.
const lawOf = (rule, lang) => {
  const l = L(lang);
  if (!rule || !rule.law) return null;
  const secs = [...new Set(rule.law.map((q) => q.s))].join(' · ');
  const nt = rule.note ? (lang === 'en' ? rule.note.en : rule.note.pt) : null;
  if (rule.calc === 'done') {
    const span = rule.years ? l(`${rule.years} anos, até ao mesmo dia`, `${rule.years} years, to the same day`) : l(`${rule.months} meses, a contar do fim do mês`, `${rule.months} months, counted from the end of the month`);
    return `${span}${secs ? ` (${secs})` : ''}.${rule.window3 ? l(' Renovada nos 3 últimos meses da validade, conta a partir da anterior.', ' Renewed in the last 3 months of validity, it counts from the previous expiry.') : ''}${nt ? ` ${nt}` : ''}`;
  }
  return nt ? `${nt}${secs ? ` (${secs})` : ''}` : null;
};

export function validityForm(f, { isPilot = false, lang = 'pt' } = {}) {
  const l = L(lang);
  const ff = fieldsForType(f.type, isPilot, f.program || null);
  const rule = ruleForType(f.type, isPilot, f.program || null);
  const needsProgram = !!ff.program && !f.program;
  const needsLevel = !!ff.level && !f.level;
  const isRef = !!ff.reference || (!!ff.level && f.level === 6);
  const iso = fullDate(f.date), prev = ff.prev ? fullDate(f.prev) : null;
  const calc = ff.done && iso ? computeExpiry({ type: f.type, isPilot, program: f.program || null, doneISO: iso, prevExpiryISO: prev }) : null;
  const expiry = isRef ? null : ff.done ? (calc ? calc.expiry : null) : iso;
  // Ao corrigir, uma data feita mais tarde do que a guardada pode ser uma renovação: SUGERE-se a validade anterior, não se assume.
  const prevSuggest = ff.prev && f.mode === 'edit' && !f.prev && f.oldDone && f.oldExpiry && iso && iso > f.oldDone ? f.oldExpiry : null;
  let error = null;
  if (!isRef && !needsProgram) {
    const was = f.mode === 'renew' ? (ff.done ? f.oldDone : f.oldExpiry) : null;
    if (!f.date) error = l('Escolhe a data na roda.', 'Pick the date on the wheel.');
    else if (!iso) error = l('Falta o dia.', 'The day is missing.');
    else if (was && iso <= was) error = l(`Tem de ser depois de ${shortDate(was, 'pt')}.`, `It must be after ${shortDate(was, 'en')}.`);
  }
  const prevBad = !!ff.prev && !!f.prev && !prev;
  return { ff, rule, isRef, needsProgram, needsLevel, expiry, from: calc ? calc.from : null, prevSuggest, prevBad, error, law: lawOf(rule, lang), canSave: !error && !needsProgram && !needsLevel && !prevBad };
}

// O que se grava (os campos que o tipo não tem ficam a null).
export function formItem(f, { isPilot = false } = {}) {
  const { ff, expiry } = validityForm(f, { isPilot });
  const clean = (x) => ((x || '').trim() || null), up = (x) => { const c = clean(x); return c ? c.toUpperCase() : null; };
  return {
    type: f.type, expiry, doneDate: ff.done ? fullDate(f.date) : null,
    program: ff.program ? f.program || null : null, prevExpiry: ff.done && ff.prev ? fullDate(f.prev) : null,
    number: ff.number ? clean(f.number) : null, nationality: ff.nationality ? up(f.nationality) : null, aircraft: ff.aircraft ? up(f.aircraft) : null,
    level: ff.level ? f.level || null : null, instrKind: ff.instrKind ? f.instrKind || null : null,
    limitations: ff.limitations && f.limitations && f.limitations.length ? f.limitations : null, note: clean(f.note),
  };
}

// ── "FIZ OS QUATRO NO MESMO DIA" (cabine; aprovado pelo Nuno a 2026-12-23) ── Uma data para os quatro anuais. Cada um segue a sua
// conta: o que já estava guardado é uma renovação (a validade dele entra como a anterior, como em "Já renovei"), o que falta junta-se.
// O que já tem essa data não se mexe, e uma data nunca troca outra mais recente (isso é corrigir: toca-se no documento).
export function annualForm(date, items, { lang = 'pt' } = {}) {
  const l = L(lang), iso = fullDate(date);
  const docs = ANNUAL.map((type) => ({ type, name: docName({ type }, false, lang), old: (items || []).filter((v) => v && v.type === type).sort((a, b) => ((a.expiry || '') < (b.expiry || '') ? 1 : -1))[0] || null }));
  const newer = iso ? docs.find((d) => d.old && d.old.doneDate && d.old.doneDate > iso) : null;
  const out = { rows: [], saves: [], same: null, law: lawOf(ruleForType('sep', false), lang) };
  const fail = (error) => ({ ...out, error, canSave: false });
  if (!date) return fail(l('Escolhe a data na roda.', 'Pick the date on the wheel.'));
  if (!iso) return fail(l('Falta o dia.', 'The day is missing.'));
  if (newer) return fail(l(`${headName(newer.name)}: já está feito a ${shortDate(newer.old.doneDate, 'pt')}, depois dessa data.`, `${headName(newer.name)}: already done on ${shortDate(newer.old.doneDate, 'en')}, after that date.`));
  for (const d of docs) {
    if (d.old && d.old.doneDate === iso) { out.rows.push({ type: d.type, name: d.name, expiry: d.old.expiry, from: d.old.expiryFrom || 'done' }); continue; }
    const f = { ...(d.old ? renewFormOf(d.old) : blankForm(d.type)), date: iso };
    out.rows.push({ type: d.type, name: d.name, expiry: validityForm(f).expiry, from: validityForm(f).from });
    out.saves.push({ id: d.old ? d.old.id : null, item: formItem(f) });
  }
  if (!out.saves.length) return fail(l('Já estão os quatro com essa data.', 'All four already have that date.'));
  return { ...out, same: out.rows.every((r) => r.expiry === out.rows[0].expiry) ? out.rows[0].expiry : null, error: null, canSave: true };
}
