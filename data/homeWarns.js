// OS AVISOS DO INÍCIO QUE MANDAM AGIR (achado 6 de docs/auditoria-percurso.md, 2026-12-23): "Calendário", "O registo" e "Possível RDP"
// pediam uma ação e não abriam nada. Aqui diz-se o texto, o destino do toque e o que a leitura encontrou. Módulo PURO (golden:
// scripts/homecards.test.js, "os avisos que mandam agir"); quem decide quando aparecem é screens/HomeScreen.js.
import { fmt } from './homeCards';

// A LEITURA rebentou (≠ permissão desligada ou calendário apagado: esses têm o seu aviso — data/calendarLost.js).
export function calErrWarn(lang = 'pt') {
  const { l } = fmt(lang);
  return { id: 'cal', title: l('Não consegui ler a escala', 'Couldn’t read your roster'), sub: l('Toca para tentar outra vez.', 'Tap to try again.'), open: { to: 'sync' } };
}

// O voo já aterrou e a escala guardada ainda tem as horas planeadas (recordBehindLive). Se o calendário já trouxe a mudança desse dia
// (`changes` = o diff da escala), já não falta sincronizar: falta rever, e isso diz o cartão "A escala mudou" (só cabem dois avisos).
export function recordWarn({ changes = null, iso = null } = {}, lang = 'pt') {
  if (iso && changes && [...(changes.changed || []), ...(changes.conflict || [])].some((x) => x && x.date === iso)) return null;
  const { l } = fmt(lang);
  return { id: 'sync', first: true, title: l('Faltam as horas reais', 'Actual times missing'), sub: l('O registo tem o planeado. Sincroniza no eCrew e toca aqui.', 'Your record shows the plan. Sync in eCrew, then tap here.'), open: { to: 'sync', id: 'record' }, rowSub: l('Sincroniza no eCrew e toca aqui', 'Sync in eCrew, then tap here') };
}

// ── POSSÍVEL RDP (só cabine easyJet; `rdp` = liveRdp de data/disruption.js) — candidato, nunca "vais receber" ──
// `short`: na linha do aviso (o valor fica à direita e o texto só tem duas linhas; a folha diz "do programado").
const rdpWhy = (rdp, F, short = false) => (rdp.reason === 'sectors' ? F.l('Setores perdidos ou ganhos no dia', short ? 'Sectors lost or gained' : 'Sectors lost or gained on the day')
  : short ? F.l(`Fim ${F.dur(Math.abs(rdp.dEndMin))} mais ${rdp.dEndMin > 0 ? 'tarde' : 'cedo'}`, `Ends ${F.dur(Math.abs(rdp.dEndMin))} ${rdp.dEndMin > 0 ? 'later' : 'earlier'}`)
    : F.l(`Fim do serviço ${F.dur(Math.abs(rdp.dEndMin))} ${rdp.dEndMin > 0 ? 'depois' : 'antes'} do programado`, `Duty ends ${F.dur(Math.abs(rdp.dEndMin))} ${rdp.dEndMin > 0 ? 'later' : 'earlier'} than planned`));
const upTo = (value, F) => (value ? `${F.l('até', 'up to')} ${F.eur(value)}` : null);

// `rowSub` = a frase quando o aviso é uma linha do grupo do Atraso (A de design/atraso-e-letra.html); `landed` = o dia já acabou.
export function rdpWarn(rdp, value = null, lang = 'pt', landed = false) {
  if (!rdp) return null;
  const F = fmt(lang);
  return { id: 'rdp', first: true, title: F.l('Possível RDP', 'Possible RDP'), sub: `${rdpWhy(rdp, F, true)}. ${F.l('Vê como reclamar.', 'See how to claim it.')}`, value: upTo(value, F), open: { to: 'rdp' },
    rowSub: rdp.reason === 'sectors' ? rdpWhy(rdp, F) : F.l(`O dia ${landed ? 'acabou' : 'acaba'} ${F.dur(Math.abs(rdp.dEndMin))} mais ${rdp.dEndMin > 0 ? 'tarde' : 'cedo'}`, `The day ${landed ? 'ended' : 'ends'} ${F.dur(Math.abs(rdp.dEndMin))} ${rdp.dEndMin > 0 ? 'later' : 'earlier'}`) };
}

// A folha que o aviso abre (QuestionDetailSheet). Cl. 67.ª do acordo easyJet × SNPVAC (BTE 8/2024, p. 304–305): n.º 1 (119 min; perda ou
// ganho de setores) · n.º 2 (o que tira o direito) · n.º 7 (o formulário RDF, verificado pela direção da base).
//   `archived` = a mudança deste serviço já está guardada como candidata (disruptionsByDuty). Só então há botão: a Disrupção só mostra
//   mudanças confirmadas, e no dia do atraso, antes de o calendário trazer as horas reais, abria vazia.
export function rdpDetail({ rdp, value = null, archived = false, ym = null } = {}, lang = 'pt') {
  if (!rdp) return null;
  const F = fmt(lang), { l } = F;
  const v = upTo(value, F);
  const not = l('Não é devido se foste chamado de assistência ou se tens LATE, NSO, RCON, UNCT, DECL ou RFSD na escala.', 'Not due if you were called from standby, or if you have LATE, NSO, RCON, UNCT, DECL or RFSD on your roster.');
  const when = l('A prova em PDF faz-se quando o calendário trouxer as horas reais e confirmares a mudança.', 'The PDF evidence can be made once the calendar brings the actual times and you confirm the change.');
  return { id: 'rdp', q: l('Possível RDP', 'Possible RDP'), status: 'warn', answer: rdpWhy(rdp, F),
    rows: [
      v ? { k: l('Se a base aprovar', 'If the base approves'), v } : null,
      { k: l('A regra', 'The rule'), v: rdp.reason === 'sectors' ? l('Cl. 67.ª · perda ou ganho de setores', 'Cl. 67 · sectors lost or gained') : l('Cl. 67.ª · 119 min ou mais', 'Cl. 67 · 119 min or more') },
      { k: l('Onde se reclama', 'Where to claim'), v: l('Formulário RDF, no crew portal', 'RDF form, on the crew portal') },
    ].filter(Boolean),
    suggestion: archived ? not : `${when} ${not}`,
    navTo: archived ? { screen: 'Disrupcao', params: { ym }, label: l('Fazer a prova em PDF', 'Make the PDF evidence') } : null,
    foot: l('Cl. 67.ª do acordo easyJet × SNPVAC (BTE 8/2024) · quem aprova é a empresa.', 'Cl. 67 of the easyJet × SNPVAC agreement (BTE 8/2024) · the company decides.') };
}

// O que a leitura encontrou, para o aviso do topo: `record` = veio do aviso do registo (sem mudanças, o calendário ainda está atrasado).
export function readResult({ ok, total = 0, kept = 0, record = false } = {}, lang = 'pt') {
  const { l } = fmt(lang);
  if (!ok) return { title: l('Não consegui ler o calendário', 'Couldn’t read the calendar'), sub: null, kind: 'alert' };
  if (total) return { title: l(`${total} ${total === 1 ? 'alteração' : 'alterações'} na escala`, `${total} roster change${total === 1 ? '' : 's'}`),
    sub: l('Por rever. Nada entra sem ti.', 'To review. Nothing lands without you.'), kind: 'changes' };
  if (record) return { title: l('O calendário ainda tem o planeado', 'The calendar still shows the plan'), sub: l('Sincroniza no eCrew e toca outra vez.', 'Sync in eCrew and tap again.'), kind: 'alert' };
  return { title: l('Escala em dia', 'Roster up to date'), sub: kept ? l(`${kept === 1 ? '1 dia veio' : `${kept} dias vieram`} sem horas: fica o que estava guardado`, `${kept === 1 ? '1 day came' : `${kept} days came`} without times: the saved duty stays`) : null, kind: 'ok' };
}
