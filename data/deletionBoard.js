// CrewPact · A CONTA POR APAGAR — PURO (golden: test:lock). A A "os dias em grande" de design/bloqueio-3.html (escolhida pelo Nuno a
// 2026-12-23): quem pediu para apagar a conta e voltou a entrar vê quantos dias ainda tem, como nas Validades, e o que acontece em cada caso.
// O servidor marca o pedido + 7 dias, recusa a mudança de ideias depois dessa hora e apaga na noite seguinte. Aqui contam-se DIAS DO
// CALENDÁRIO (os blocos de 24 horas davam 6 dias com a data a 5) e, no último dia, diz-se a hora. O desenho: screens/ReactivateScreen.js.
import { nowParts, dayNo, dayOf, monOf, dm } from './hotelBoard';
import { wdLong } from './escalaDay';
import { MONS } from './changesBoard';

export function deletionBoard({ deletionAt, now = new Date(), lang = 'pt', expired = false }) {
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const end = new Date(deletionAt || NaN), known = !Number.isNaN(end.getTime());
  const { iso, hhmm } = known ? nowParts(end) : { iso: null, hhmm: null };
  const days = known ? dayNo(iso) - dayNo(nowParts(now).iso) : null;
  const phase = expired || (known && now >= end) ? 'over' : !known ? 'unknown' : days > 0 ? 'days' : 'today';

  if (phase === 'over') {
    return {
      phase, keep: false, act: null, exit: l('Sair', 'Sign out'), note: null,
      top: known ? { what: l('O prazo para manter a conta acabou a', 'The deadline to keep your account was'), giant: { l1: dayOf(iso), unit: monOf(iso, lang) }, facts: [{ v: hhmm, l: wdLong(iso, lang) }] }
        : { what: l('O prazo para manter a conta', 'The deadline to keep your account'), giant: { l1: l('acabou', 'is over') }, facts: [] },
      cards: [{ tone: 'stop', glyph: '✕', title: l('A conta vai ser apagada', 'Your account will be deleted'), sub: l('Já não é possível voltar atrás.', 'This can no longer be undone.') }],
    };
  }
  const day = known ? l(`${dayOf(iso)} de ${MONS.pt[+iso.slice(5, 7) - 1]}`, `${dayOf(iso)} ${MONS.en[+iso.slice(5, 7) - 1]}`) : null;
  const facts = known ? [{ v: dm(iso, lang), l: wdLong(iso, lang) }] : [];
  const top = {
    days: { what: l('A tua conta apaga-se daqui a', 'Your account will be deleted in'), giant: { l1: String(days), unit: days === 1 ? l('dia', 'day') : l('dias', 'days') }, facts },
    today: { what: l('Podes manter a conta hoje até às', 'You can keep your account today until'), giant: { l1: hhmm }, facts },
    unknown: { what: l('A tua conta vai ser apagada', 'Your account will be deleted'), giant: { l1: l('em breve', 'soon') }, facts },
  }[phase];
  const lost = {
    days: l(`A ${day} apaga-se tudo, sem volta atrás.`, `On ${day} everything is deleted, with no way back.`),
    today: l('Depois dessa hora apaga-se tudo, sem volta atrás.', 'After that time everything is deleted, with no way back.'),
    unknown: l('Apaga-se tudo, sem volta atrás.', 'Everything is deleted, with no way back.'),
  }[phase];
  return {
    phase, keep: true, top,
    cards: [
      { tone: 'alert', glyph: '!', title: l('Se não fizeres nada', 'If you do nothing'), sub: lost },
      { tone: 'calm', glyph: '✓', title: l('Se a mantiveres', 'If you keep it'), sub: l('A escala, os registos e as validades ficam como estavam.', 'Your roster, records and documents stay as they were.') },
    ],
    note: l('Não foste tu a pedir? Mantém a conta e muda a palavra-passe.', 'Was it not you? Keep the account and change your password.'),
    act: l('Manter a minha conta', 'Keep my account'), exit: l('Sair e deixar apagar', 'Sign out and let it be deleted'),
  };
}
