// OS LEMBRETES DO TELEMÓVEL: O QUE SE MARCA E QUANDO — módulo PURO (2026-12-24; golden scripts/notifications.test.js). Quem os entrega ao
// iPhone é data/reminders.js. Um dia: na véspera às 20:00; o próprio dia: 3 horas antes.
//   Um código que a app não conhece pode ser um serviço: um lembrete que só dissesse "Report 14:00" calava um código às 06:00 desse dia. Por isso o
//   lembrete do serviço di-lo, e um dia que só tem um código tem o seu.
// `codes` = os que ainda não acabaram (ftl/unknownCodes.js · unknownAhead).
import { codeHours } from './codeText';

const MON = { pt: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };
const MONTH = { pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
const short = (iso, lang) => `${+iso.slice(8)} ${MON[lang === 'en' ? 'en' : 'pt'][+iso.slice(5, 7) - 1]}`;
export const longDay = (iso, lang) => (lang === 'en' ? `${+iso.slice(8)} ${MONTH.en[+iso.slice(5, 7) - 1]}` : `${+iso.slice(8)} de ${MONTH.pt[+iso.slice(5, 7) - 1]}`);
const hm = (t) => { const m = /^(\d{1,2}):([0-5]\d)$/.exec(String(t || '')); return m ? +m[1] * 60 + +m[2] : null; };
const at = (iso, min, addDays = 0) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d + addDays, 0, min, 0, 0); };   // dias do calendário, também quando a hora muda
// Um evento de vários dias é um só: fica o primeiro.
export const oncePerEvent = (codes) => { const seen = new Set(); return (codes || []).filter((c) => { const k = `${c.code}@${c.iso0 || c.iso}`; if (seen.has(k)) return false; seen.add(k); return true; }); };

const DAYS_MAX = 10;   // o iPhone guarda até 64 avisos marcados, e as validades também contam

export function dutyReminders({ duties = {}, codes = [], todayISO, now = new Date(), lang = 'pt' } = {}) {
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const byDay = {};
  for (const c of oncePerEvent(codes)) if (c.iso >= todayISO) (byDay[c.iso] || (byDay[c.iso] = [])).push(c);
  const hasDuty = (iso) => { const d = duties[iso]; return !!(d && !d.deleted && hm(d.report_time) != null); };
  const days = [...new Set([...Object.keys(duties).filter((iso) => iso >= todayISO && hasDuty(iso)), ...Object.keys(byDay)])].sort().slice(0, DAYS_MAX);
  const out = [];
  for (const iso of days) {
    const cs = byDay[iso] || [], isToday = iso === todayISO, when0 = (min) => (isToday ? (min == null ? null : at(iso, min - 180)) : at(iso, 1200, -1));
    if (hasDuty(iso)) {
      const d = duties[iso], rep = hm(d.report_time);
      const names = cs.map((c) => c.code).join(', '), many = cs.length > 1, [c] = cs, st = c ? hm(c.start) : null;
      const what = many ? l(`há códigos que a app não conhece (${names})`, `there are codes the app doesn’t know (${names})`) : l(`há um código que a app não conhece (${names})`, `there is a code the app doesn’t know (${names})`);
      const also = many ? l(`há também códigos que a app não conhece (${names})`, `there are also codes the app doesn’t know (${names})`) : l(`há também um código que a app não conhece (${names})`, `there is also a code the app doesn’t know (${names})`);
      const extra = !c ? '' : st == null || c.start === '00:00' ? ` ${l('Nesse dia', 'That day')} ${also}.`
        : st < rep ? ` ${l(`Antes disso, às ${c.start}`, `Before that, at ${c.start}`)}, ${what}.` : ` ${l(`Às ${c.start}`, `At ${c.start}`)} ${also}.`;
      out.push({ when: when0(rep), title: l('Próximo serviço', 'Next duty'), body: `Report ${d.report_time} · ${d.route || l('serviço', 'duty')} (${short(iso, lang)}).${extra}`, data: { kind: 'report', iso } });
    } else {
      const many = cs.length > 1, timed = cs.map((c) => (c.start === '00:00' ? null : hm(c.start))).filter((x) => x != null), day = isToday ? l('hoje', 'today') : l('amanhã', 'tomorrow');
      out.push({ when: when0(timed.length ? Math.min(...timed) : null), title: many ? l(`${cs.length} códigos novos ${day}`, `${cs.length} new codes ${day}`) : l(`Código novo ${day}`, `New code ${day}`),
        body: `${cs.map((c) => `${c.code} · ${codeHours(c, lang)}`).join(', ')} (${short(iso, lang)}). ${many ? l('A app não os conhece: vê na tua escala se são serviços.', 'The app doesn’t know them: check your roster to see if they are duties.') : l('A app não o conhece: vê na tua escala se é um serviço.', 'The app doesn’t know it: check your roster to see if it is a duty.')}`,
        data: { kind: 'code', iso } });
    }
  }
  return out.filter((r) => r.when && +r.when > +now);
}

// O AVISO DO MOMENTO: uma leitura do calendário trouxe códigos que a app não conhece.
export function newCodesNotice(codes, lang = 'pt') {
  const l = (pt, en) => (lang === 'en' ? en : pt), list = oncePerEvent(codes);
  if (!list.length) return null;
  const [c] = list, n = list.length, more = n - 3;
  return n === 1
    ? { title: l('Código novo na escala', 'New code in your roster'), body: l(`${c.code}, a ${longDay(c.iso, 'pt')} · ${codeHours(c, 'pt')}. A app não o conhece: pode ser um serviço. Toca para ver.`, `${c.code}, ${longDay(c.iso, 'en')} · ${codeHours(c, 'en')}. The app doesn’t know it: it may be a duty. Tap to see.`), data: { kind: 'code', iso: c.iso } }
    : { title: l(`${n} códigos novos na escala`, `${n} new codes in your roster`), body: `${list.slice(0, 3).map((x) => x.code).join(', ')}${more > 0 ? l(` e mais ${more}`, ` and ${more} more`) : ''}. ${l('A app não os conhece: podem ser serviços. Toca para ver.', 'The app doesn’t know them: they may be duties. Tap to see.')}`, data: { kind: 'code', iso: c.iso } };
}
