// CrewPact · AS MUDANÇAS DA ESCALA, UM BOTÃO DE CADA VEZ (a opção A de design/mudancas-3.html, escolhida pelo Nuno a 2026-12-23).
// Módulo PURO (sem React Native), golden em scripts/changes.test.js (npm run test:changes). Os casos vêm de data/disruption.js
// (`disruptionsByDuty`: um SNC e um RDP por serviço); aqui decide-se o que se faz com cada um:
//   por confirmar → (duas perguntas) → confirmado → prova feita → já no mês; ou não se aplica, e sai da lista.
// As respostas guardam-se no telemóvel (`cp_claims_<uid>`) e na conta (data/itemsSync.js), por tipo e dia do serviço, com a ASSINATURA da mudança: se a escala mudar
// outra vez, a resposta deixa de ser deste caso e pergunta-se de novo. Antes perdiam-se ao sair do ecrã, e o que já estava no mês
// continuava a contar no "até X €".
import { POST_BLOCK_MIN, pilotSncArt } from './disruption';
import { durHM } from './duration';
import { dm } from './hotelBoard';
import { wdCase } from './escalaDay';

const L = (lang) => (pt, en) => (lang === 'en' ? en : pt);
export const MONS = {
  pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const p2 = (n) => String(n).padStart(2, '0');
const isoOf = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const group = (n, sep) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
export const euros = (n, lang) => { const [i, d] = Number(n).toFixed(2).split('.'); return lang === 'en' ? `€${group(i, ',')}.${d}` : `${group(i, ' ')},${d} €`; };

// ── O estado de cada caso ──
// O valor de cada caso pelo acordo e pela categoria DO SEU mês, e se esse acordo o paga (Mudanças da escala, Relatórios e Perfil).
export const claimMoney = ({ aeAt, crewAt, crewCategory }) => ({
  eurOf: (c) => {
    const ym = String(c.dutyDate).slice(0, 7), ae = aeAt(ym);
    if (!ae) return null;
    if (c.type === 'snc') return (ae.snc ? ae.snc(ym) : ae.SNC_EUR) || null;
    return ae.rdp ? ae.rdp(crewAt(ym).category || crewCategory, ym) : null;
  },
  pays: (c) => { const ae = aeAt(String(c.dutyDate).slice(0, 7)); return !!(ae && (c.type === 'snc' ? ae.SNC_EUR != null : ae.rdp)); },
});
export const claimKey = (c) => `${c.type}|${c.dutyDate}`;
export const claimSig = (c) => {
  const s = (x) => [x.report || '', x.end || '', x.sectors == null ? '' : x.sectors].join('-');
  return `${s(c.before || {})}>${s(c.after || {})}${c.uncertain ? `?${c.why || ''}` : ''}`;
};
const own = (c, claims) => { const r = (claims || {})[claimKey(c)]; return r && r.sig === claimSig(c) ? r : null; };
const isLogged = (c, events) => (events || []).some((e) => e && e.type === c.type && e.date === c.dutyDate);
export function claimState(c, { claims, events } = {}) {
  if (isLogged(c, events)) return 'logged';
  const r = own(c, claims);
  if (!r) return 'todo';
  if (r.out) return 'out';
  if (r.doneAt) return 'done';
  return r.a === 'n' && r.b === 'n' ? 'ready' : 'todo';
}
// Já se tinha tratado deste caso e a escala mudou outra vez.
export const claimStale = (c, claims) => { const r = (claims || {})[claimKey(c)]; return !!(r && r.sig !== claimSig(c) && (r.doneAt || r.out || (r.a && r.b))); };
// Responder: `k` = 'a' | 'b', `v` = 'n' | 'y'. Mudar uma resposta traz o caso de volta à lista e apaga a prova (era outra declaração).
export function answer(claims, c, k, v) {
  const r = own(c, claims) || { sig: claimSig(c) };
  if (r[k] === v) return claims || {};
  const { out, doneAt, ...keep } = r;   // eslint-disable-line no-unused-vars
  return { ...(claims || {}), [claimKey(c)]: { ...keep, [k]: v } };
}
export const mark = (claims, c, x) => ({ ...(claims || {}), [claimKey(c)]: { ...(own(c, claims) || { sig: claimSig(c) }), ...x } });
export function readClaims(raw) {
  try {
    const o = JSON.parse(raw);
    if (!o || typeof o !== 'object' || Array.isArray(o)) return {};
    return Object.fromEntries(Object.entries(o).filter(([k, r]) => /^(snc|rdp)\|\d{4}-\d{2}-\d{2}$/.test(k) && r && typeof r === 'object'));
  } catch { return {}; }
}

// ── As palavras ──
const yearOf = (iso, now) => (now && iso.slice(0, 4) !== String(now.getFullYear()) ? ` ${iso.slice(0, 4)}` : '');
const nameOf = (c, lang, now) => `${c.type.toUpperCase()} ${lang === 'en' ? 'on' : 'de'} ${wdCase(c.dutyDate, lang)}, ${dm(c.dutyDate, lang)}${yearOf(c.dutyDate, now)}`;
const upTo = (n, lang) => (n ? L(lang)(`até ${euros(n, 'pt')}`, `up to ${euros(n, 'en')}`) : null);
const plus30 = (h) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(h || ''));
  if (!m) return '—';
  const t = (+m[1] * 60 + +m[2] + POST_BLOCK_MIN) % 1440;
  return `${p2(Math.floor(t / 60))}:${p2(t % 60)}`;
};
const lawOf = (c, lang) => { const s = String(c.clause || ''); return lang === 'en' ? s.replace(/\.[ªº]/g, '').replace('n.º', 'no.') : s; };
const theLaw = (c, lang) => `${lang === 'en' ? '' : /^Art/.test(String(c.clause)) ? 'o ' : 'a '}${lawOf(c, lang)}`;

// O antes e o depois. No fim do serviço contam os 30 min depois dos calços, como na lei ("calços mais 30 (trinta) minutos", Cl. 67.ª, n.º 1).
export function changeOf(c, lang = 'pt') {
  const l = L(lang), b = c.before || {}, a = c.after || {};
  const late = l('mais tarde', 'later'), early = l('mais cedo', 'earlier');
  if (c.type === 'rdp' && c.sectorsChanged && !(c.dEndMin != null && Math.abs(c.dEndMin) >= 119)) {
    const d = a.sectors - b.sectors, n = Math.abs(d);
    return { from: String(b.sectors), to: String(a.sectors), what: l('Setores', 'Sectors'), by: `${d > 0 ? l('mais', 'plus') : l('menos', 'minus')} ${n} ${n === 1 ? l('setor', 'sector') : l('setores', 'sectors')}` };
  }
  if (c.type === 'snc' && c.dStartMin != null && c.dStartMin <= -120) return { from: b.report, to: a.report, what: l('Apresentação', 'Report'), by: `${durHM(c.dStartMin)} ${early}` };
  return { from: plus30(b.end), to: plus30(a.end), what: l('Fim do serviço', 'End of duty'), by: `${durHM(c.dEndMin)} ${c.dEndMin < 0 ? early : late}` };
}

// Onde se entrega. Só a Cl. 67.ª, n.º 7 (RDP) diz por onde: o formulário RDF, no crew portal, secção Links, que a direção da base verifica.
// O SNC (Cl. 66.ª da cabine, Art. 65.º dos pilotos) dá direito ao pagamento sem dizer como se pede.
export const deliver = (c, lang = 'pt') => (c.type === 'rdp'
  ? L(lang)('Preenche o RDF no portal de tripulações, em Links, e junta o PDF. A base é que aprova.', 'Fill in the RDF on the crew portal, under Links, and attach the PDF. The base approves it.')
  : L(lang)('O acordo não diz por onde se pede. Pergunta na tua base e leva o PDF.', 'The agreement doesn’t say how to claim it. Ask at your base and bring the PDF.'));

// As duas perguntas: o que a app não pode saber, pela cláusula de cada um.
//   RDP — Cl. 67.ª, n.º 2 (assistência, ou um dos seis códigos), salvo o n.º 3 (chamado de casa, com o voo 2 h depois da apresentação).
//   SNC — Cl. 66.ª, n.os 3 e 4 · Art. 65.º (63.º até 2026-06-25), n.os 4 e 5: assistência; ou consequência direta, nas 12 h seguintes, de um
//         aeroporto inoperacional para os voos da easyJet ou de ação industrial de uma agência externa ou de um subcontratante.
const questions = (c, lang, who) => {
  const l = L(lang), called = l('Foste chamado de assistência?', 'Were you called from standby?');
  if (c.type === 'rdp') return [
    { k: 'a', t: called, s: l('Em casa ou no aeroporto. Se foi de casa e voaste 2 h depois da apresentação confirmada, responde não.', 'At home or at the airport. If it was from home and you flew 2 h after the confirmed report time, answer no.') },
    { k: 'b', t: l('Tinhas algum destes códigos na escala?', 'Did you have any of these codes on your roster?'), s: l('LATE, NSO, RCON, UNCT, DECL ou RFSD.', 'LATE, NSO, RCON, UNCT, DECL or RFSD.') },
  ];
  return [
    { k: 'a', t: called, s: l('Em casa ou no aeroporto.', 'At home or at the airport.') },
    { k: 'b', t: l('Foi por um aeroporto parado ou uma greve de fora?', 'Was it a closed airport or an outside strike?'),
      s: l(`Greve de uma entidade externa ou subcontratada, não da ${who}. Só conta se a mudança veio nas 12 h seguintes e se atrasou o avião ou quem ia fazer o serviço.`,
        `A strike at an external agency or subcontractor, not at ${who}. It only counts if the change came within 12 h and it delayed the aircraft or the crew member first rostered.`) },
  ];
};
// O que tira o direito, pela resposta: [para a frase da folha, para a linha da lista].
const barred = (c, r, lang) => {
  const l = L(lang);
  if (!r) return null;
  if (r.a === 'y') return [l('Chamado de assistência', 'Called from standby'), l('chamado de assistência', 'called from standby')];
  if (r.b !== 'y') return null;
  return c.type === 'rdp' ? [l('Com um destes códigos', 'With one of these codes'), l('um dos códigos da cláusula', 'one of the clause’s codes')]
    : [l('Por essa causa', 'For that cause'), l('aeroporto parado ou greve de fora', 'closed airport or outside strike')];
};
const noteOf = (c, claims, lang, who) => {
  const l = L(lang);
  if (claimStale(c, claims)) return l('A escala mudou depois da tua resposta. Confirma outra vez.', 'The roster changed after your answer. Confirm it again.');
  if (!c.uncertain) return null;
  if (c.why === 'realBelow') return l(`O fim real ficou às ${plus30(c.realEnd)}, a menos de 119 min do programado. A ${who} pode recusar; a app não soma este valor.`, `The actual end was ${plus30(c.realEnd)}, less than 119 min from the programmed one. ${who} may refuse it; the app doesn’t add this amount.`);
  const seen = dm(String(c.detectedAt).slice(0, 10), lang);
  return l(`A app só viu as horas novas a ${seen}, depois do dia do serviço. Conta se mudaram no próprio dia; a app não soma este valor.`, `The app only saw the new times on ${seen}, after the day of the duty. It counts if they changed on the day; the app doesn’t add this amount.`);
};

// A folha de um caso: a mudança, as duas perguntas, o que as respostas querem dizer e o botão.
//   cta: { act: 'proof' | 'out' | 'unlog', label, off } — `off`: falta responder; null: já está fora da lista.
export function claimSheet(c, { claims, events, eurOf, lang = 'pt', who = 'easyJet', now = null } = {}) {
  const l = L(lang), st = claimState(c, { claims, events }), r = own(c, claims) || {}, bar = barred(c, r, lang), eur = eurOf(c);
  const both = r.a === 'n' && r.b === 'n', law = lawOf(c, lang), mis = l('Se te enganaste, muda a resposta.', 'If that’s a mistake, change the answer.');
  const no = bar ? l(`${bar[0]}, ${theLaw(c, 'pt')} não paga.`, `${bar[0]}, ${law} doesn’t pay.`) : null;
  const again = r.doneAt ? l('Fazer a prova outra vez', 'Make the proof again') : l('Fazer a prova', 'Make the proof');
  return {
    key: claimKey(c), state: st, title: nameOf(c, lang, now), change: changeOf(c, lang), note: noteOf(c, claims, lang, who),
    sub: [c.route, c.uncertain ? l('incerto', 'uncertain') : st === 'logged' ? (eur ? euros(eur, lang) : null) : upTo(eur, lang)].filter(Boolean).join(' · '),
    qs: questions(c, lang, who).map((q) => ({ ...q, v: r[q.k] || null })),
    verdict: bar ? (st === 'logged' ? `${no} ${l('Tira-o do mês ou muda a resposta.', 'Take it off the month or change the answer.')}`
      : st === 'out' ? `${l('Fora da lista', 'Off the list')}: ${bar[1]}, ${lang === 'en' ? `${law} doesn’t pay` : `${theLaw(c, 'pt')} não paga`}. ${mis}` : `${no} ${mis}`)
      : both ? l(`Dois "não": podes reclamar (${law}). Vão na prova como declaração tua.`, `Two “no”s: you can claim (${law}). They go in the proof as your statement.`)
        : st === 'logged' ? l('Já está no mês. Para fazeres a prova, responde às duas.', 'Already in the month. To make the proof, answer both.')
          : l('Responde às duas. Vão na prova como declaração tua.', 'Answer both. They go in the proof as your statement.'),
    cta: bar ? (st === 'logged' ? { act: 'unlog', label: l('Tirar do mês', 'Take off the month') } : st === 'out' ? null : { act: 'out', label: l('Tirar da lista', 'Take off the list') })
      : { act: 'proof', label: again, ...(both ? {} : { off: true }) },
    unlog: st === 'logged' && !bar ? l('Tirar do mês', 'Take off the month') : null,
  };
}

// O que conta, para o ecrã sem nada por reclamar.
const rulesOf = ({ isPilot, eurOf, now, lang }) => {
  const l = L(lang), today = isoOf(now), val = (type) => { const e = eurOf({ type, dutyDate: today }); return e ? ` ${euros(e, lang)}` : ''; };
  const snc = lawOf({ clause: isPilot ? pilotSncArt(today) : 'Cl. 66.ª' }, lang).replace(' ', '\u00a0');   // a cláusula não se parte em duas linhas
  return [
    { t: 'SNC', s: l(`Nas 48 h antes do serviço, a apresentação é antecipada 2 h ou mais, ou o fim é atrasado 2 h ou mais.${val('snc')} (${snc}).`, `Within 48 h of the duty, the report moves 2 h or more earlier, or the end 2 h or more later.${val('snc')} (${snc}).`) },
    isPilot ? null : { t: 'RDP', s: l(`No dia da operação, o fim do serviço muda 119 min ou mais, ou ganhas ou perdes setores.${val('rdp')} (Cl.\u00a067.ª).`, `On the day of operation, the end of the duty moves 119 min or more, or you gain or lose sectors.${val('rdp')} (Cl.\u00a067).`) },
  ].filter(Boolean);
};

// O QUADRO. `cands` = disruptionsByDuty; `eurOf(c)` = o valor pelo acordo do mês dele (null = sem valor); `pays(c)` = o acordo desse mês
// tem este crédito; `from` = o mês de onde se veio (a Escala, o Início ou os Relatórios).
// A cor fica nos casos do mês corrente, do anterior e do mês de onde se veio (convenção da app, a mesma dos Relatórios: a mudança reclama-se
// perto do mês em causa); os mais antigos ficam em linhas sem cor e fora do topo.
export function changesBoard({ cands, claims, events, eurOf, pays = () => true, isPilot = false, now, from = null, lang = 'pt', who = 'easyJet' }) {
  const l = L(lang), ym = isoOf(now).slice(0, 7), prev = isoOf(new Date(now.getFullYear(), now.getMonth() - 1, 1)).slice(0, 7);
  const recent = (c) => [ym, prev, from].includes(c.dutyDate.slice(0, 7));
  const all = (cands || []).filter(pays).map((c) => ({ c, st: claimState(c, { claims, events }), r: own(c, claims), eur: c.uncertain ? null : eurOf(c) || null }))
    .sort((a, b) => (a.c.dutyDate < b.c.dutyDate ? 1 : a.c.dutyDate > b.c.dutyDate ? -1 : 0));
  const live = all.filter((x) => !['logged', 'out'].includes(x.st));
  const now2 = live.filter((x) => recent(x.c)), done = now2.filter((x) => x.st === 'done');
  const inFrom = (x) => (from && x.c.dutyDate.slice(0, 7) === from ? 0 : 1);
  const todo = now2.filter((x) => x.st !== 'done').sort((a, b) => inFrom(a) - inFrom(b));

  const val = (x) => (x.c.uncertain ? l('incerto', 'uncertain') : upTo(x.eur, lang));
  const line = (x, sub) => ({ key: claimKey(x.c), title: nameOf(x.c, lang, now), sub: sub || changeOf(x.c, lang).by, val: val(x) });
  // O caso aberto diz a rota e o passo que falta; o botão é o círculo do menu ("Prova"), que o abre.
  const step = (x) => (x.st === 'ready' ? l('prova por fazer', 'proof to make') : l('falta confirmares', 'to be confirmed'));
  const open = todo[0] ? { ...line(todo[0], [todo[0].c.route, step(todo[0])].filter(Boolean).join(' · ')), change: changeOf(todo[0].c, lang) } : null;
  const when = (iso) => (String(iso).slice(0, 10) === isoOf(now) ? l('hoje', 'today') : l(`a ${dm(String(iso).slice(0, 10), 'pt')}`, `on ${dm(String(iso).slice(0, 10), 'en')}`));

  const sure = now2.filter((x) => x.eur), unsure = now2.filter((x) => x.c.uncertain), sum = sure.reduce((t, x) => t + x.eur, 0);
  const [i, d] = sum.toFixed(2).split('.');
  const facts = sure.length <= 2 ? sure.map((x) => ({ v: euros(x.eur, lang), l: `${x.c.type.toUpperCase()}, ${dm(x.c.dutyDate, lang)}` }))
    : ['snc', 'rdp'].map((k) => sure.filter((x) => x.c.type === k)).filter((a) => a.length).map((a) => ({ v: euros(a.reduce((t, x) => t + x.eur, 0), lang), l: `${a.length} ${a[0].c.type.toUpperCase()}` }));
  if (unsure.length) facts.push({ v: unsure.length === 1 ? `1 ${unsure[0].c.type.toUpperCase()}` : l(`${unsure.length} casos`, `${unsure.length} cases`), l: unsure.length === 1 ? l('incerto', 'uncertain') : l('incertos', 'uncertain') });
  const n = todo.filter((x) => x.st === 'todo').length;
  const older = live.filter((x) => !recent(x.c));

  const lead = sum ? null
    : unsure.length && unsure.length === now2.length ? (unsure.length === 1 ? l('Um caso incerto: a app mostra-o, mas não soma o valor.', 'One uncertain case: the app shows it but doesn’t add the amount.')
      : l(`${unsure.length} casos incertos: a app mostra-os, mas não soma os valores.`, `${unsure.length} uncertain cases: the app shows them but doesn’t add the amounts.`))
      : n ? l(`Falta confirmares ${n} ${n === 1 ? 'caso' : 'casos'}.`, `${n} ${n === 1 ? 'case' : 'cases'} left to confirm.`)
        : now2.length ? l('Falta entregares a prova.', 'The proof is still to be handed in.')
          : older.length ? l('Nada por reclamar neste mês nem no anterior.', 'Nothing to claim this month or last.')
            : l('Nada por reclamar. A app compara a escala sempre que lê o calendário.', 'Nothing to claim. The app compares the roster each time it reads the calendar.');
  return {
    top: sum ? { what: l('Por reclamar, até', 'To claim, up to'), giant: lang === 'en' ? { l1: `€${group(i, ',')}`, unit: `.${d}` } : { l1: group(i, ' '), unit: `,${d} €` }, facts: facts.slice(0, 2) } : null,
    lead,
    done: done.map((x) => ({ ...line(x, `${l('prova feita', 'proof made')} ${when(x.r.doneAt)}`), val: x.c.uncertain ? l('incerto', 'uncertain') : x.eur ? euros(x.eur, lang) : null, text: deliver(x.c, lang),
      log: x.eur ? l(`Pôr ${euros(x.eur, 'pt')} no mês`, `Add ${euros(x.eur, 'en')} to the month`) : null })),
    open, rest: todo.slice(1).map((x) => line(x)), next: open ? open.key : null,
    older: older.map((x) => line(x, x.st === 'done' ? `${l('prova feita', 'proof made')} ${when(x.r.doneAt)}` : null)),
    logged: (events || []).filter((e) => e && (e.type === 'snc' || e.type === 'rdp') && e.date).slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)).map((e) => {
      const c = { type: e.type, dutyDate: e.date }, cand = all.find((x) => claimKey(x.c) === claimKey(c)), eur = eurOf(c), m = +e.date.slice(5, 7) - 1, y = yearOf(e.date, now);
      return { key: claimKey(c), id: e.id, cand: cand ? claimKey(c) : null, title: nameOf(c, lang, now),
        sub: l(`${eur ? `${euros(eur, 'pt')} ` : ''}em ${MONS.pt[m]}${y ? ` de${y}` : ''}`, `${eur ? `${euros(eur, 'en')} ` : ''}in ${MONS.en[m]}${y}`) };
    }),
    out: all.filter((x) => x.st === 'out').map((x) => ({ ...line(x, (barred(x.c, x.r, lang) || [])[1]), val: null })),
    sub: n ? l(`${n} por confirmar`, `${n} to confirm`) : todo.length ? l('prova por fazer', 'proof to make') : done.length ? l('prova feita', 'proof made') : l('nada por reclamar', 'nothing to claim'),
    rules: rulesOf({ isPilot, eurOf, now, lang }),
    foot: l(`A app só mostra o que viu mudar. Quem aprova o pagamento é a ${who}.`, `The app only shows what it saw change. ${who} approves the payment.`),
  };
}
