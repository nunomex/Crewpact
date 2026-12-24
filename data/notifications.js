// Notificações da app — DOUTRINA (2026-07-11, mockup mental "à Apple"): uma notificação
// é um EVENTO (aconteceu) · PESSOAL (a tua escala) · ACIONÁVEL (toca → resolve) ·
// OPORTUNO. O sino é o ARQUIVO dos sinais que já vivem em contexto (banda do Início,
// ponto âmbar da Escala) — nunca uma segunda fonte. Referência estática (lei que não
// muda) NÃO entra — vive na Biblioteca; as 2 entradas fixas antigas morreram aqui
// (uma até apontava para a "aba Cálculos", que já nem existe).
//
// Cada evento nasce de um CRUZAMENTO DE ESTADO com id determinístico (o padrão do
// aviso de escala): o id muda quando o CONJUNTO muda → re-avisa sem repetir. Módulo
// PURO — o caller (NotificationsBell) passa os dados já calculados do contexto.
//
// `level` (2026-11-13, a janela C1 — golden scripts/notifications.test.js): a cor do quadradinho pelo mapa das cores B
// (design-system §14) — 'alert' (olhar) · 'stop' (parar) · null (informação). Vem dos dados, nunca do texto.
import { validityStatus, validityLabel } from './validities';
import { computeFlightTime, computeDutyTime } from '../ftl';
import { codeHours, codesSay } from './codeText';
import { longDay, oncePerEvent } from './reminderPlan';
import { durHM } from './duration';

// Termos/privacidade: quando o founder PUBLICAR uma revisão, põe aqui a data ISO
// ('2026-08-01') → nasce a notificação legal (obrigação de comunicar). null = nada.
export const LEGAL_UPDATED = null;

const r0 = (n) => Math.round(Number(n) || 0);

export function buildNotifications(profile, lang = 'pt', opts = {}) {
  const en = lang === 'en';
  const list = [];

  // ── 1 · Alterações de escala (calendário vs guardado) — o evento nº 1 ──
  const rc = opts.rosterChanges;
  if (rc && rc.counts && rc.counts.total) {
    const dates = [...(rc.changed || []), ...(rc.conflict || []), ...(rc.added || []), ...(rc.removed || [])].map((x) => x.date).sort();
    const changed = (rc.counts.changed || 0) + (rc.counts.conflict || 0);
    const parts = [
      changed ? `${changed} ${en ? 'changed' : 'alterada(s)'}` : null,
      rc.counts.added ? `${rc.counts.added} ${en ? 'new' : 'nova(s)'}` : null,
      rc.counts.removed ? `${rc.counts.removed} ${en ? 'cancelled' : 'cancelada(s)'}` : null,
    ].filter(Boolean).join(' · ');
    const days = [];
    const pushDay = (x, status) => {
      const after = x.after || null, before = x.before || null;
      const src = after || before || {};
      const beforeRoute = (status === 'changed' && before && after && before.route && before.route !== after.route) ? before.route : null;
      days.push({ date: x.date, status, route: src.route || null, kind: src.kind || 'flight', sectors: src.sectors || 0, beforeRoute });
    };
    (rc.changed || []).forEach((x) => pushDay(x, 'changed'));
    (rc.conflict || []).forEach((x) => pushDay(x, 'changed'));
    (rc.added || []).forEach((x) => pushDay(x, 'added'));
    (rc.removed || []).forEach((x) => pushDay(x, 'removed'));
    days.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    list.push({
      id: 'roster:' + dates.join(','),
      action: 'roster',
      level: 'alert',
      tag: en ? 'ROSTER' : 'ESCALA',
      time: en ? 'Calendar' : 'Calendário',
      title: en ? 'Roster changes' : 'Alterações na escala',
      body: en ? `${parts}. Tap to review.` : `${parts}. Toca para rever.`,
      days,
    });
  }

  // ── 1b · Códigos que a app não conhece (2026-12-24): apareceram na escala e podem ser serviços. Incerto = neutro (o mapa das cores); `codes` =
  //        os que ainda não acabaram. O toque abre a Escala nesse dia, onde se avisa a CrewPact.
  const cs = oncePerEvent(opts.codes);
  if (cs.length) {
    const [c] = cs, n = cs.length;
    list.push({
      id: 'codes:' + cs.map((x) => `${x.code}@${x.iso0 || x.iso}`).sort().join(','),
      action: 'codes',
      iso: c.iso,
      level: null,
      tag: en ? 'ROSTER' : 'ESCALA',
      time: en ? 'Calendar' : 'Calendário',
      title: n === 1 ? (en ? `New code · ${c.code}` : `Código novo · ${c.code}`) : (en ? `${n} new codes` : `${n} códigos novos`),
      body: n === 1 ? `${longDay(c.iso, lang)} · ${codeHours(c, lang)}. ${en ? 'It may be a duty. Tap to see the day.' : 'Pode ser um serviço. Toca para ver o dia.'}`
        : `${[...cs.slice(0, 3).map((x) => `${x.code} ${en ? 'on' : 'a'} ${longDay(x.iso, lang)}`), n > 3 ? (en ? `and ${n - 3} more` : `e mais ${n - 3}`) : null].filter(Boolean).join(' · ')}. ${en ? 'They may be duties. Tap to see the first.' : 'Podem ser serviços. Toca para ver o primeiro.'}`,
    });
  }

  // ── 2 · Validades a caducar/caducadas — entrar na janela de aviso é o evento ──
  const vits = (opts.validities || [])
    .map((v) => ({ v, st: validityStatus(v.expiry) }))
    .filter((x) => x.st && (x.st.band === 'expired' || x.st.band === 'expiring'))
    .sort((a, b) => (a.st.band === 'expired' ? -1 : 1));
  if (vits.length) {
    const sig = vits.map((x) => `${x.v.type}:${x.st.band}:${x.v.expiry}`).sort().join(',');
    const expired = vits.filter((x) => x.st.band === 'expired').length;
    const line = (x) => `${validityLabel(x.v.type, !!opts.isPilot, lang, x.v.program || null)} — ${x.st.band === 'expired' ? (en ? 'expired' : 'expirado') : (en ? `${x.st.days} d left` : `faltam ${x.st.days} d`)}`;
    list.push({
      id: 'docs:' + sig,
      action: 'validades',
      level: expired ? 'stop' : null,      // caducado = parar; a caducar = informação (a data está no texto)
      tag: 'DOC',
      time: en ? 'Documents' : 'Validades',
      title: expired ? (en ? 'Document expired' : 'Documento expirado') : (en ? 'Document expiring' : 'Validade a expirar'),
      body: vits.map(line).join(' · ') + (en ? '. Tap to open.' : '. Toca para abrir.'),
    });
  }

  // ── 3 · Limite FTL a aproximar-se — CRUZAR os 90% é o evento (id em degraus de
  //        5% para re-avisar quando piora, sem churn a cada voo) ──
  //        Um limite que só passa com o que a escala não diz (um código por conhecer, um serviço sem horas) é incerto: neutro, com até onde pode ir.
  if (opts.windows || (opts.dayLog && Object.keys(opts.dayLog).length)) {
    const now = opts.now || new Date();
    const all = (opts.windows || [...computeFlightTime(opts.dayLog, now), ...computeDutyTime(opts.dayLog, now)]).filter((w) => w.limit);
    const unc = (w) => !w.over && !!w.uncertain && w.doneMaxMin != null;
    const upTo = (w) => { const cs2 = w.unkCodes || [], many = cs2.length > 1, names = cs2.length > 1 ? `${cs2.slice(0, -1).join(', ')} ${en ? 'and' : 'e'} ${cs2[cs2.length - 1]}` : cs2[0];
      return `, ${en ? 'up to' : 'até'} ${durHM(w.doneMaxMin)} ${names ? (en ? `if ${names} ${many ? 'are duties' : 'is a duty'}` : `se ${names} ${many ? 'forem serviços' : 'for um serviço'}`) : (en ? 'with what the roster leaves unsaid' : 'com o que a escala não diz')}`; };
    const name = (w) => `${w.key === 'voo' ? (en ? 'Flight' : 'Voo') : (en ? 'Duty' : 'Serviço')} ${w.days}d: ${r0(w.done)}/${r0(w.limit)} h`;
    const wins = all.filter((w) => w.done / w.limit >= 0.9), maybe = all.filter((w) => unc(w) && !wins.includes(w));
    if (wins.length) {
      const sig = wins.map((w) => `${w.key}:${w.id}:${Math.floor((w.done / w.limit) * 20)}`).sort().join(',');
      const wLine = (w) => `${name(w)}${w.over ? (en ? ' — OVER' : ' — ACIMA') : unc(w) ? upTo(w) : ''}`;
      const over = wins.some((w) => w.over);
      list.push({
        id: 'ftl90:' + sig,
        action: 'stats',
        level: over ? 'stop' : 'alert',      // ultrapassado = parar; a aproximar-se = olhar
        tag: 'FTL',
        time: 'ORO.FTL.210',
        title: over ? (en ? 'Limit exceeded' : 'Limite ultrapassado') : (en ? 'Approaching a limit' : 'Limite a aproximar-se'),
        body: wins.map(wLine).join(' · ') + (en ? '. Tap for the numbers.' : '. Toca para ver os números.'),
      });
    }
    if (maybe.length) {
      list.push({
        id: 'ftlunc:' + maybe.map((w) => `${w.key}:${w.id}:${(w.unkCodes || []).join('+')}`).sort().join(','),
        action: 'stats',
        level: null,
        tag: 'FTL',
        time: 'ORO.FTL.210',
        title: en ? 'Uncertain limit' : 'Limite incerto',
        body: maybe.map((w) => `${name(w)}${upTo(w)}`).join(' · ') + (en ? '. Tap for the numbers.' : '. Toca para ver os números.'),
      });
    }
  }

  // ── 4 · Mês fechado — o resumo (caller calcula; só o mês anterior, só com atividade) ──
  const ms = opts.monthSummary;
  if (ms && ms.ym) {
    const many = (ms.codes || []).length > 1, gap = codesSay(ms.codes, lang);   // com um código por conhecer, o mês pode não estar completo
    list.push({
      id: 'month:' + ms.ym,
      action: 'stats',
      level: null,
      tag: en ? 'MONTH' : 'MÊS',
      time: ms.label || ms.ym,
      title: en ? 'Month closed' : 'Mês fechado',
      body: `${ms.flightHm || '0:00'} ${en ? 'flight' : 'de voo'}${ms.totalEur != null ? ` · ${ms.totalEur}` : ''}${gap ? `. ${gap} ${en ? (many ? 'If they are duties, they are missing here' : 'If it is a duty, it is missing here') : (many ? 'Se forem serviços, faltam aqui' : 'Se for um serviço, falta aqui')}` : ''}${en ? '. Tap for the year.' : '. Toca para ver o ano.'}`,
    });
  }

  // ── 5 · Acordo atualizado — uma entrada NOVA na linha do tempo das tabelas (só
  //        se recente: sem baseline persistido, uma tabela antiga não é "novidade") ──
  const ai = opts.aeInfo;
  if (ai && ai.lastFrom) {
    const ageDays = (Date.now() - +new Date(`${ai.lastFrom}T00:00:00`)) / 86400000;
    if (ageDays >= 0 && ageDays <= 90) {
      list.push({
        id: `ae:${ai.aeId || 'ae'}:${ai.lastFrom}`,
        action: 'library',
        level: null,
        tag: 'AE',
        time: ai.lastFrom,
        title: en ? 'Agreement updated' : 'Acordo atualizado',
        body: en ? 'New pay tables are in effect. Tap for the sources.' : 'Há tabelas novas em vigor. Toca para ver as fontes.',
      });
    }
  }

  // ── 6 · Termos/privacidade revistos (obrigação de comunicar; ver LEGAL_UPDATED) ──
  if (LEGAL_UPDATED) {
    list.push({
      id: 'legal:' + LEGAL_UPDATED,
      action: 'legal',
      level: null,
      tag: en ? 'LEGAL' : 'LEGAL',
      time: LEGAL_UPDATED,
      title: en ? 'Terms updated' : 'Termos atualizados',
      body: en ? 'We revised the Terms & Privacy. Tap to read.' : 'Revimos os Termos e a Privacidade. Toca para ler.',
    });
  }

  return list;
}

// ── O TOQUE NUMA NOTIFICAÇÃO DO TELEMÓVEL (o mapa da app, achado 1, 2026-11-16) ──
// As notificações locais (data/reminders.js) levam um `data.kind`; tocar numa delas abre o sítio dela — antes a app abria onde
// estava (e a "Escala alterada" dizia "Toca para rever"). PURO; golden scripts/notifications.test.js. `now` só para os parâmetros
// que se repetem (a Escala abre a revisão de cada vez que o valor muda).
//   code     → a Escala, no dia do código novo
//   roster   → a revisão na Escala · livesync → a Escala (sincronizar pelo calendário) · validity → as Validades (o Perfil por baixo)
//   report · wake → o Início (o próximo serviço e o lembrete para acordar vivem lá) · outra → null (fica onde está)
export function notifRoute(data, now = Date.now()) {
  const kind = data && data.kind;
  if (kind === 'roster') return { root: 'Escala', screen: 'EscalaMain', params: { review: now } };
  if (kind === 'code') return { root: 'Escala', screen: 'EscalaMain', params: data.iso ? { flashDuty: data.iso, flashTs: now } : null };
  if (kind === 'livesync') return { root: 'Escala', screen: 'EscalaMain', params: null };
  if (kind === 'validity') return { root: 'Perfil', screen: 'Validades', params: null, initial: false };
  if (kind === 'report' || kind === 'wake') return { root: 'Início', screen: null, params: null };
  return null;
}
