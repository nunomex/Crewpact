// COMO A APP FALA DE UM CÓDIGO QUE NÃO CONHECE — módulo PURO (2026-12-24; golden scripts/escala.test.js). A Escala, os Números, o Início, os
// Relatórios e a revisão da escala dizem-no com as mesmas palavras. A forma dos dados é a de ftl/unknownCodes.js · unknownByDay.
const L = (lang) => (pt, en) => (lang === 'en' ? en : pt);
const MONS = {
  pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const num = (iso) => String(+iso.slice(8));
const mon = (iso, lang) => MONS[lang === 'en' ? 'en' : 'pt'][+iso.slice(5, 7) - 1];

// As horas de um código num dia. Um evento de vários dias começa ou acaba à meia-noite nos dias do meio.
export const codeHours = ({ start, end } = {}, lang = 'pt') => {
  const l = L(lang), s0 = start === '00:00', e0 = end === '00:00';
  if (!start && !end) return l('sem horas', 'no times');
  if (!end) return l(`às ${start}`, `at ${start}`);
  if (s0 && e0) return l('o dia todo', 'all day');
  if (e0) return l(`a partir das ${start}`, `from ${start}`);
  if (s0 || !start) return l(`até às ${end}`, `until ${end}`);
  return `${start}–${end}`;
};
export const codeCount = (n, lang = 'pt') => L(lang)(`${n} ${n === 1 ? 'código' : 'códigos'} por conhecer`, `${n} unknown ${n === 1 ? 'code' : 'codes'}`);

// O que um ou mais códigos podem fazer à conta, numa linha: "o código SBYX, de hoje, pode ser um serviço" (2026-12-26, o repouso incerto no
// Início). `marks` = [{ code, iso|null }]; `day(iso)` = o dia como se diz; `miss` = o que lhes falta ('noEnd' = só a hora de fim · 'times').
export const codesMay = (marks, { lang = 'pt', day = () => '', miss = null } = {}) => {
  const l = L(lang), n = marks.length, names = n > 1 ? `${marks.slice(0, -1).map((m) => m.code).join(', ')}${l(' e ', ' and ')}${marks[n - 1].code}` : (marks[0] || {}).code;
  const on = n === 1 && marks[0].iso ? `, ${day(marks[0].iso)}` : '', c = on ? ',' : '';
  if (miss) return miss === 'noEnd' ? l(`falta a hora de fim ${n > 1 ? 'aos códigos' : 'ao código'} ${names}${on}`, `${n > 1 ? 'codes' : 'code'} ${names}${on}${c} ${n > 1 ? 'have' : 'has'} no end time`)
    : l(`faltam horas ${n > 1 ? 'aos códigos' : 'ao código'} ${names}${on}`, `${n > 1 ? 'codes' : 'code'} ${names}${on}${c} ${n > 1 ? 'are' : 'is'} missing times`);
  return n > 1 ? l(`os códigos ${names} podem ser serviços`, `codes ${names} may be duties`) : l(`o código ${names}${on}${c} pode ser um serviço`, `code ${names}${on}${c} may be a duty`);
};

// Os códigos de um período ('AAAA' ou 'AAAA-MM'), um por nome com os seus dias: [{ code, days }], pela ordem em que aparecem.
export const codeGroups = (byDay, prefix = '') => {
  const by = new Map();
  for (const iso of Object.keys(byDay || {}).filter((k) => k.startsWith(prefix)).sort()) for (const c of byDay[iso]) by.set(c.code, [...(by.get(c.code) || []).filter((d) => d !== iso), iso]);
  return [...by].map(([code, days]) => ({ code, days }));
};
// "A 5 e 25 de novembro a escala tem um código que a app não conhece (SBYX)." Os dias todos, que é por eles que se procura na Escala (em
// vários meses, só até quatro), e até quatro códigos pelo nome.
export const codesSay = (list, lang = 'pt') => {
  if (!list || !list.length) return null;
  const l = L(lang), days = [...new Set(list.flatMap((c) => c.days))].sort(), [d] = days, inOne = days.every((x) => x.slice(0, 7) === d.slice(0, 7));
  const and = (xs) => [xs.slice(0, -1).join(', '), xs[xs.length - 1]].filter(Boolean).join(l(' e ', ' and '));
  const full = (x) => l(`${num(x)} de ${mon(x, 'pt')}`, `${num(x)} ${mon(x, 'en')}`);
  const when = inOne ? l(`A ${and(days.map(num))} de ${mon(d, 'pt')}`, `On ${and(days.map(num))} ${mon(d, 'en')}`)
    : days.length <= 4 ? l(`A ${and(days.map(full))}`, `On ${and(days.map(full))}`) : l(`Em ${days.length} dias`, `On ${days.length} days`);
  const more = list.length - 4, names = `${list.slice(0, 4).map((c) => c.code).join(', ')}${more > 0 ? l(` e mais ${more}`, ` and ${more} more`) : ''}`;
  return l(`${when} a escala tem ${list.length > 1 ? 'códigos' : 'um código'} que a app não conhece (${names}).`, `${when} the roster has ${list.length > 1 ? 'codes' : 'a code'} the app doesn’t know (${names}).`);
};
