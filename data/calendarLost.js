// O CALENDÁRIO PERDIDO (achado 1 de docs/auditoria-percurso.md; A2 de design/calendario-perdido.html, escolhida pelo Nuno a 2026-12-23).
// A app vive do calendário: se deixa de o conseguir ler, tudo o que mostra pode já ter mudado — e não o dizia. Módulo PURO (golden:
// scripts/homecards.test.js, "o calendário perdido"); quem lê o calendário é data/calendar.js, quem desenha é components/HomeCards.js.
import { fmt } from './homeCards';

// Porque é que a app não lê a escala, ou null se está tudo bem (ou se nunca houve calendário a perder).
//   'denied' = a permissão está desligada · 'gone' = o calendário escolhido já não existe no telemóvel (apagado, ou recriado com outro
//   id) — os dois vêm da leitura (data/calendar.js `why`) · 'new' = neste telemóvel nunca se ligou, mas a conta tem serviços por vir que
//   vieram de um calendário. Quem só importa PDF, ou escolheu não ligar, não tem nada a perder: nunca é avisado.
export function calendarLostWhy({ calendarId = null, readWhy = null, duties = {}, todayISO = '' } = {}) {
  if (calendarId) return readWhy === 'denied' || readWhy === 'gone' ? readWhy : null;
  const ahead = Object.keys(duties || {}).some((iso) => iso >= todayISO && duties[iso] && !duties[iso].deleted && duties[iso].source === 'calendar');
  return ahead ? 'new' : null;
}

// Quando foi a última leitura, por extenso: "hoje às 08:14" · "ontem às 08:14" · "segunda 9, às 08:14" (até 6 dias) · "9 nov, às 08:14".
export function lastReadText(ms, todayISO, lang = 'pt') {
  if (!ms || !/^\d{4}-\d{2}-\d{2}$/.test(String(todayISO || ''))) return null;
  const F = fmt(lang), { l } = F;
  const d = new Date(ms);
  if (isNaN(+d)) return null;
  const p = (n) => String(n).padStart(2, '0');
  const iso = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, hm = `${p(d.getHours())}:${p(d.getMinutes())}`;
  const days = Math.round((Date.parse(`${todayISO}T00:00:00Z`) - Date.parse(`${iso}T00:00:00Z`)) / 86400000);
  if (days <= 0) return l(`hoje às ${hm}`, `today at ${hm}`);
  if (days === 1) return l(`ontem às ${hm}`, `yesterday at ${hm}`);
  return `${days <= 6 ? F.wd(iso) : F.dm(iso)}${l(`, às ${hm}`, ` at ${hm}`)}`;
}

// O aviso, na forma dos outros do Início (H.warns). `title`/`sub` = a linha dos dias de serviço; `lost` = o cartão da folga, com o botão
// certo para cada caso; `lost.ask` = a pergunta ao tocar na linha (nunca se salta para as Definições sem explicar — achado 4).
export function calendarLostWarn({ why, lastReadMs = null, todayISO = '', name = null } = {}, lang = 'pt') {
  if (!why) return null;
  const { l } = fmt(lang);
  const when = lastReadText(lastReadMs, todayISO, lang);
  const what = when ? l(`O que vês é de ${when}.`, `What you see is from ${when}.`) : l('O que vês pode já ter mudado.', 'What you see may have changed.');
  const later = l('Se a companhia mudou alguma coisa depois, ainda não está aqui.', 'If your airline changed anything since, it is not here yet.');
  const V = {
    denied: { t: l('A app já não lê a tua escala', 'The app can no longer read your roster'), s: when ? `${what} ${later}` : `${l('O acesso ao calendário está desligado.', 'Calendar access is off.')} ${what}`,
      slim: l('sem acesso ao calendário', 'no calendar access'), a: l('Abrir as Definições', 'Open Settings'), to: 'settings',
      ask: l('Liga o acesso ao calendário nas Definições do iPhone.', 'Turn on calendar access in iPhone Settings.') },
    gone: { t: l('O calendário da escala desapareceu', 'Your roster calendar is gone'),
      s: `${name ? l(`O «${name}» já não está neste telemóvel.`, `“${name}” is no longer on this phone.`) : l('O calendário que escolheste já não está neste telemóvel.', 'The calendar you picked is no longer on this phone.')} ${what}`,
      slim: l('o calendário já não está no telemóvel', 'the calendar is no longer on this phone'), a: l('Escolher o calendário', 'Choose the calendar'), to: 'connect', ask: null },
    new: { t: l('Liga a escala neste telemóvel', 'Connect your roster on this phone'),
      s: l('O que vês veio da tua conta. As mudanças da companhia só entram com o calendário ligado.', 'What you see came from your account. Your airline’s changes only come in with the calendar connected.'),
      slim: null, a: l('Ligar ao calendário', 'Connect the calendar'), to: 'connect', ask: null },
  }[why];
  if (!V) return null;
  const isNew = why === 'new';
  return { id: 'cal', first: true, open: { to: 'calLost' },
    title: isNew ? V.t : l('A escala parou de atualizar', 'Your roster stopped updating'),
    sub: isNew ? l('as mudanças da companhia ainda não entram', 'your airline’s changes do not come in yet') : when ? l(`última leitura: ${when}`, `last read: ${when}`) : V.slim,
    lost: { title: V.t, sub: V.s, ask: [V.s, V.ask].filter(Boolean).join(' '), action: { label: V.a, open: { to: V.to } } } };
}
