// DISRUPÇÃO DE ESCALA (SNC/RDP) — motor PURO sobre o ARQUIVO de alterações confirmadas.
// A app é a "testemunha com memória": o eCrew reescreve a história, o arquivo não.
//
// Fontes (lidas no BTE, 2026-07-10 — nenhum número sem fonte):
//  · AE easyJet×SNPVAC (BTE 8/2024) — Cl. 66.ª SNC · Cl. 67.ª RDP · Anexo I nº10/11
//  · AE easyJet×SPAC   (BTE 29/2026: Art. 65.º SNC · Anexo I n.º 11; BTE 40/2023: Art. 63.º · Anexo I n.º 12) — pilotos NÃO têm RDP
//
// Entrada do arquivo (criada ao CONFIRMAR alterações no import — deteta→confirma→grava):
//   { id, dutyDate:'YYYY-MM-DD', detectedAt:'YYYY-MM-DDTHH:mm' (LOCAL — o momento em que a
//     app viu a mudança na sincronização, não a publicação da empresa), source, route,
//     before:{report,end,sectors,kind}, after:{report,end,sectors,kind} }
//
// HONESTIDADE: o motor devolve CANDIDATOS com a cláusula e os factos — nunca "vais receber".
// As exclusões que a app não pode saber (códigos LATE/NSO/…, chamado de assistência além do
// kind) são declaradas pelo tripulante na revisão. A aprovação é da empresa (RDF, Cl. 67.ª/7).
import { esc } from './ftlRecord';

import { BRAND } from './constants';
import { rdpBarredBy } from './aeEvents';
export const POST_BLOCK_MIN = 30;   // fim do tempo de serviço = calços dentro + 30 min (Cl. 67.ª/1)

const hm2min = (s) => { const m = /^(\d{1,2}):([0-5]\d)$/.exec(String(s || '')); return m ? (+m[1]) * 60 + (+m[2]) : null; };
const dutyEndMin = (v) => { const e = hm2min(v && v.end); return e == null ? null : e + POST_BLOCK_MIN; };
const fmtDelta = (min) => { const a = Math.abs(min); const h = Math.floor(a / 60), m = a % 60; return `${min < 0 ? '−' : '+'}${h ? `${h}h` : ''}${String(m).padStart(h ? 2 : 1, '0')}${h ? '' : ' min'}`; };

// Avalia UMA entrada do arquivo → { type:'rdp'|'snc', clause, dStartMin, dEndMin,
// sectorsChanged } ou null. `isPilot` decide o regime (RDP é só cabine).
// O artigo do SNC dos pilotos pela DATA do serviço: Art. 63.º no BTE 40/2023; Art. 65.º no BTE 29/2026 (em vigor desde 26 de junho
// de 2026). Os números (1 a 10) e o texto são os mesmos; o acordo novo acrescenta o regime reforçado (n.os 11 a 13: 240 € de abril
// a outubro, alterações nas 120 horas antes, se a estabilidade de escala não passar de 76,7 %) — a app não sabe a estabilidade de
// escala e este detetor continua a olhar só para as 48 horas do n.º 1.
export const pilotSncArt = (dutyDate) => (String(dutyDate || '') >= '2026-06-26' ? 'Art. 65.º' : 'Art. 63.º');
export const evaluateDisruption = (entry, { isPilot = false, sncEnhanced } = {}) => {
  if (!entry || !entry.before || !entry.after || !entry.dutyDate || !entry.detectedAt) return null;
  const b = entry.before, a = entry.after;
  const bStart = hm2min(b.report), aStart = hm2min(a.report);
  // O fim do serviço medido desde a apresentação (um fim antes da apresentação é no dia seguinte): calços 22:00 → 00:30 é um
  // atraso de 2 h 30, não −21 h 30 (auditoria A-067, bloco 6). Pilotos Art. 63.º, n.º 1 · cabine Cl. 66.ª e 67.ª.
  const endAbs = (v, start) => { const e = dutyEndMin(v); if (e == null) return null; return start != null && e - POST_BLOCK_MIN < start ? e + 1440 : e; };
  const bEnd = endAbs(b, bStart), aEnd = endAbs(a, aStart != null ? aStart : bStart);
  const dStart = bStart != null && aStart != null ? aStart - bStart : null;
  const dEnd = bEnd != null && aEnd != null ? aEnd - bEnd : null;
  const sectorsChanged = b.sectors != null && a.sectors != null && b.sectors !== a.sectors;
  const det = new Date(String(entry.detectedAt));
  if (isNaN(det)) return null;
  // Chamado/alterado a partir de ASSISTÊNCIA → não devido (Cl. 67.ª/2 · 66.ª/3 · Art. 63.º/4) — salvo, nos PILOTOS, o Art. 63.º,
  // n.º 10 (auditoria A-054/A-066/A-215, bloco 6): a) "Quando uma assistência consta na escala e, nas 48 horas seguintes à sua
  // hora de início, esta for antecipada por qualquer periodo de tempo" → SNC; b) na assistência em casa, "a hora de comunicação
  // mais cedo atribuída a uma mudança de serviço é 90 minutos após o início do serviço de assistência original. A marcação uma
  // hora de apresentação mais cedo será considerada como uma alteração de escala com curta antecedência". A chamada DURANTE a
  // assistência (n.º 4) fica de fora: só contam as mudanças vistas antes do início. A cabine (Cl. 66.ª) não tem esta regra.
  if (/standby/i.test(String(b.kind || ''))) {
    if (!isPilot || bStart == null || aStart == null) return null;
    const startMs = new Date(`${entry.dutyDate}T00:00:00`).getTime() + bStart * 60000;
    const within48 = det.getTime() <= startMs && startMs - det.getTime() <= 48 * 3600000;
    if (!within48) return null;
    const toStandby = /standby/i.test(String(a.kind || ''));
    if (aStart < bStart || (b.kind === 'standby_home' && !toStandby && aStart < bStart + 90)) {
      return { type: 'snc', clause: `${pilotSncArt(entry.dutyDate)}, n.º 10`, dStartMin: dStart, dEndMin: dEnd, sectorsChanged };
    }
    return null;
  }

  // RDP (SÓ cabine, Cl. 67.ª/1): alteração NO DIA DA OPERAÇÃO com |Δ fim do tempo de
  // serviço| ≥ 119 min — "e também incluirá perda ou ganho de setores".
  // A CORREÇÃO DAS HORAS REAIS (sessão Fable 5.2, ponto 4, 2026-11-17; a cláusula relida no BTE 8/2024, p. 304). O n.º 1 mede
  // "o término do tempo de serviço (calços mais 30 (trinta) minutos …)" contra "a escala de serviço programada": é o fim REAL,
  // e nada o limita às mudanças avisadas antes do voo (o n.º 3 fala de "atraso"). A companhia corrige as horas no calendário
  // depois do voo — essa correção, vista no dia da operação (ou enquanto o serviço ainda corre, se passa a meia-noite), é um
  // candidato como qualquer outra mudança do dia. Vista só em dia posterior, os factos são os mesmos mas a app não viu QUANDO
  // as horas mudaram ("alterado, no dia da operação"): fica o candidato, INCERTO (`uncertain`, `why` 'seenLater') — antes
  // perdia-se em silêncio. Quem decide é a empresa (RDF, n.º 7).
  const detDate = String(entry.detectedAt).slice(0, 10);
  // (2.ª revisão independente, achado 1.) Sem horas do lado de depois (um serviço a que faltam horas) a entrada não prova nada.
  if (!isPilot && aStart != null && aEnd != null && ((dEnd != null && Math.abs(dEnd) >= 119) || sectorsChanged)) {
    const day0 = new Date(`${entry.dutyDate}T00:00:00`).getTime();
    const running = aEnd != null && det.getTime() <= day0 + aEnd * 60000;   // o serviço ainda corre (o fim real, calços + 30)
    if (detDate === entry.dutyDate || (detDate > entry.dutyDate && running)) return { type: 'rdp', clause: 'Cl. 67.ª', dStartMin: dStart, dEndMin: dEnd, sectorsChanged };
    if (detDate > entry.dutyDate) return { type: 'rdp', clause: 'Cl. 67.ª', uncertain: true, why: 'seenLater', dStartMin: dStart, dEndMin: dEnd, sectorsChanged };
  }

  // SNC (Cl. 66.ª cabine · Art. 63.º pilotos): alteração NAS 48h ANTES do início planeado
  // que ANTECIPA o início ≥2h OU ATRASA o fim ≥2h.
  if (bStart != null) {
    const startMs = new Date(`${entry.dutyDate}T00:00:00`).getTime() + bStart * 60000;
    const within48 = det.getTime() <= startMs && startMs - det.getTime() <= 48 * 3600000;
    if (within48 && ((dStart != null && dStart <= -120) || (dEnd != null && dEnd >= 120))) {
      return { type: 'snc', clause: isPilot ? pilotSncArt(entry.dutyDate) : 'Cl. 66.ª', dStartMin: dStart, dEndMin: dEnd, sectorsChanged };
    }
    // Pilotos, BTE 29/2026, Art. 65.º, n.º 11: com o regime reforçado ATIVO (`sncEnhanced === true` — o facto é da easyJet e só o
    // piloto o pode dizer), "entre 1 de abril e 31 de outubro (...) uma alteração de escala qualificada comunicada dentro das 120
    // horas anteriores ao serviço" paga os 240 €. "Qualificada" lê-se pelo n.º 1: início 2 h ou mais cedo, ou fim 2 h ou mais
    // tarde. Sem o facto, ou com o regime não ativo, entre as 48 e as 120 horas não há SNC.
    const mo = Number(String(entry.dutyDate).slice(5, 7));
    const within120 = det.getTime() <= startMs && startMs - det.getTime() <= 120 * 3600000;
    if (isPilot && sncEnhanced === true && String(entry.dutyDate) >= '2026-06-26' && mo >= 4 && mo <= 10 && within120
      && ((dStart != null && dStart <= -120) || (dEnd != null && dEnd >= 120))) {
      return { type: 'snc', clause: 'Art. 65.º, n.º 11', enhanced: true, dStartMin: dStart, dEndMin: dEnd, sectorsChanged };
    }
  }
  return null;
};

// RDP pelo VOO AO VIVO (Cl. 67.ª/1 — lida no BTE 8/2024 p. 304–305, `fontes/ae-easyjet/`, 2026-11-04): "o término do
// tempo de serviço (calços mais 30 minutos)" a ≥ 119 min do programado, no dia da operação — o ATRASO operacional
// conta (o n.º 3 fala de "atraso"; as exclusões do n.º 2 são a assistência e códigos do tripulante LATE/NSO/RCON/UNCT/
// DECL/RFSD). O +30 é igual dos dois lados → mede-o o atraso à CHEGADA do último setor; "antes ou depois" → também
// adiantado. Perda/ganho de setores (desvio) também. Só cabine. É um CANDIDATO: reclama-se no RDF e a base aprova
// (n.º 7) — leitura da app, no pacote "vamos ao advogado" (a empresa pode ler "alterado" como mudança de escala).
export const liveRdp = ({ isPilot = false, kind = 'flight', fromStandby = false, arrDelayMin = null, sectorsChanged = false } = {}) => {
  if (isPilot) return null;                                            // pilotos não têm RDP
  if (fromStandby || /standby/i.test(String(kind || ''))) return null;   // chamado de assistência (n.º 2)
  if (sectorsChanged) return { type: 'rdp', clause: 'Cl. 67.ª', reason: 'sectors' };
  if (arrDelayMin == null || Math.abs(arrDelayMin) < 119) return null;
  return { type: 'rdp', clause: 'Cl. 67.ª', reason: 'end', dEndMin: arrDelayMin };
};

// SNC e RDP POR SERVIÇO (auditoria A-024/A-076, bloco 5) — o ecrã Disrupção, os Relatórios e a Auditoria do mês contavam
// um candidato por CADA alteração. A lei compara o serviço final com UM plano:
//  · SNC (Art. 63.º, n.º 4 pilotos · Cl. 66.ª, n.º 3 cabine): "comparando o novo serviço com o planeado em escala nas 48
//    horas antecedentes" → as alterações feitas nas 48 h: o "antes" da 1.ª contra o "depois" da última; um por serviço.
//  · RDP (Cl. 67.ª, n.º 1, só cabine): o fim "de acordo com a escala de serviço programada" no dia da operação → as
//    alterações desse dia: o "antes" da 1.ª contra o "depois" da última; um por serviço.
// Na cabine, as alterações do próprio dia são do RDP (não entram na conta do SNC). Devolve candidatos com a forma do
// disruptionCandidates (entrada + veredicto), ordenados por data.
const inWindow48 = (e) => {
  const st = hm2min(e.before && e.before.report); const det = new Date(String(e.detectedAt));
  if (st == null || isNaN(det)) return false;
  const startMs = new Date(`${e.dutyDate}T00:00:00`).getTime() + st * 60000;
  return det.getTime() <= startMs && startMs - det.getTime() <= 48 * 3600000;
};
// `duties` (a escala): o RDP de um serviço que já recebe o DDO, ou de um WFLY que entrou na folga, não se sugere (Cl. 67.ª, n.os 4
// e 5 — aeEvents.rdpBarredBy). Sem a escala, como antes.
export const disruptionsByDuty = (log = [], { isPilot = false, duties = null } = {}) => {
  const byDuty = new Map();
  for (const e of log || []) {
    if (!e || !e.dutyDate || !e.before || !e.after || !e.detectedAt) continue;
    if (!byDuty.has(e.dutyDate)) byDuty.set(e.dutyDate, []);
    byDuty.get(e.dutyDate).push(e);
  }
  const out = [];
  const merge = (list) => ({ ...list[list.length - 1], before: list[0].before, id: `${list[0].id || list[0].detectedAt}+${list.length}` });
  for (const [date, raw] of byDuty) {
    const list = raw.slice().sort((a, b) => String(a.detectedAt).localeCompare(String(b.detectedAt)));
    const sameDay = (e) => String(e.detectedAt).slice(0, 10) === date;
    const sncList = list.filter((e) => inWindow48(e) && (isPilot || !sameDay(e)));
    if (sncList.length) {
      const m = merge(sncList);
      const v = evaluateDisruption(m, { isPilot });
      if (v && v.type === 'snc') out.push({ ...m, ...v });
    }
    if (!isPilot) {
      const rdpList = list.filter(sameDay);
      // As correções vistas DEPOIS do dia (as horas reais, ver evaluateDisruption): o plano contra o fim real.
      const laterList = list.filter((e) => sameDay(e) || String(e.detectedAt).slice(0, 10) > date);
      const fin = laterList.length > rdpList.length ? merge(laterList) : null;
      const vf = fin ? evaluateDisruption(fin, { isPilot }) : null;
      let gotRdp = false;
      if (rdpList.length) {
        const m = merge(rdpList);
        const v = evaluateDisruption(m, { isPilot });
        if (v && v.type === 'rdp') {
          gotRdp = true;
          if (!(duties && rdpBarredBy(duties[date]))) {
            // (2.ª revisão independente, achado 8.) A cláusula pede as duas coisas: alterado no dia em 119 min ou mais, E o
            // término a mais de 119 min do programado. Se a correção vista depois põe o fim REAL abaixo disso, o candidato do
            // dia deixa de ser certo → incerto ('realBelow'), com o fim real.
            out.push(fin && !(vf && vf.type === 'rdp') ? { ...m, ...v, uncertain: true, why: 'realBelow', realEnd: fin.after.end || null, realSeenAt: fin.detectedAt } : { ...m, ...v });
          }
        } else if (v && v.type === 'snc' && !out.some((c) => c.dutyDate === date && c.type === 'snc')) out.push({ ...m, ...v });   // antecipação ≥ 2 h no próprio dia (dentro das 48 h)
      }
      // … se as mudanças do dia não chegam sozinhas aos 119 min, junta-se-lhes o que se viu depois; o candidato sai incerto ('seenLater').
      if (!gotRdp && fin && vf && vf.type === 'rdp' && !(duties && rdpBarredBy(duties[date]))) out.push({ ...fin, ...vf });
    }
  }
  return out.sort((a, b) => String(a.dutyDate).localeCompare(String(b.dutyDate)));
};

// SNC A REGISTAR — no máximo UM por serviço (Art. 63.º SPAC n.º 4 · Cl. 66.ª SNPVAC n.º 3, lidos no BTE 2026-11-04,
// `fontes/ae-easyjet/`): "o pagamento será devido comparando o novo serviço com o planeado em escala nas 48 horas
// antecedentes" → junta as alterações do MESMO serviço feitas dentro das 48 h: o "antes" da 1.ª (o plano a 48 h) vs o
// "depois" da última; SNC se o líquido antecipa o início ≥ 2 h ou atrasa o fim ≥ 2 h (evaluateDisruption: assistência
// fora; na cabine, a mudança no próprio dia ≥ 119 min é RDP, não SNC). Tira os dias que já têm SNC registado.
// (Substitui o `shortNoticeCandidates` da Escala, que propunha um SNC por CADA mudança nos 7 dias, sem 48 h nem 2 h.)
// `skip(c)`: o que o tripulante já disse que não se aplica (data/changesBoard.js) não se volta a propor.
export const sncToRegister = (log = [], { isPilot = false, events = [], skip = null } = {}) => {
  // Bloco 8b: a MESMA conta do ecrã Disrupção, dos Relatórios e da Auditoria (`disruptionsByDuty`) — antes a Escala juntava as
  // mudanças do próprio dia ao SNC da cabine e os dois ecrãs davam respostas diferentes para o mesmo serviço. A leitura de
  // fundo (o SNC compara com o serviço final? acumula com o RDP?) está no pack do advogado (D2).
  const registered = new Set((events || []).filter((e) => e && e.type === 'snc').map((e) => String(e.date)));
  return disruptionsByDuty(log, { isPilot })
    .filter((c) => c.type === 'snc' && !registered.has(String(c.dutyDate)) && !(skip && skip(c)))
    .map((c) => ({ date: c.dutyDate, clause: c.clause, dStartMin: c.dStartMin, dEndMin: c.dEndMin }));
};

// Arquivo inteiro → candidatos (cada um = entrada + veredicto do motor).
export const disruptionCandidates = (log, opts) =>
  (log || []).map((e) => { const v = evaluateDisruption(e, opts); return v ? { ...e, ...v } : null; }).filter(Boolean);

// ── GUARDIÃO DA ESTABILIDADE (TAP) — a mesma fundação, OUTRA lei ──
// A TAP não paga disrupção: PROÍBE-A. O motor sinaliza CONFORMIDADE, não €:
//  · Cabine (RUPT no BTE 7/2024, Cl. 13.ª): com ≥48h a empresa pode renomear DENTRO de
//    limites — apresentação não mais cedo que 2h (13.ª/2a), chegada não mais de 3h depois
//    (13.ª/2b); fora do prazo de 48h (13.ª/1) carece de ACORDO PRÉVIO (13.ª/5), salvo
//    enquadramento nas Cl. 14.ª–16.ª (anulação/reserva/pós-apresentação).
//  · Pilotos (RUPT BTE 29/2023, Cl. 15.ª/3): o planeamento mensal SÓ se altera por comum
//    acordo (exceto assistência e faltas) — qualquer alteração de horas é sinalizada.
// Nota: a "chegada" da TAP é o calços dentro CRU (o +30 é gramática da Cl. 67.ª easyJet).
export const evaluateStability = (entry, { isPilot = false } = {}) => {
  if (!entry || !entry.before || !entry.after || !entry.dutyDate || !entry.detectedAt) return null;
  const b = entry.before, a = entry.after;
  if (/standby/i.test(String(b.kind || ''))) return null;   // assistência/reserva = a exceção legal
  const bStart = hm2min(b.report), aStart = hm2min(a.report);
  // Fim depois da meia-noite = dia seguinte (a mesma correção do SNC, A-067).
  const rawEnd = (v, start) => { const e = hm2min(v.end); return e == null ? null : (start != null && e < start ? e + 1440 : e); };
  const bEnd = rawEnd(b, bStart), aEnd = rawEnd(a, aStart != null ? aStart : bStart);
  const dStart = bStart != null && aStart != null ? aStart - bStart : null;
  const dEnd = bEnd != null && aEnd != null ? aEnd - bEnd : null;
  const sectorsChanged = b.sectors != null && a.sectors != null && b.sectors !== a.sectors;
  const det = new Date(String(entry.detectedAt));
  if (isNaN(det)) return null;

  if (isPilot) {
    // Cl. 15.ª/3: qualquer alteração de horas carece de comum acordo.
    if ((dStart != null && dStart !== 0) || (dEnd != null && dEnd !== 0) || sectorsChanged) {
      return { type: 'acordo', clause: 'Cl. 15.ª/3 (RUPT)', dStartMin: dStart, dEndMin: dEnd, sectorsChanged };
    }
    return null;
  }
  if (bStart == null) return null;
  const startMs = new Date(`${entry.dutyDate}T00:00:00`).getTime() + bStart * 60000;
  const hoursBefore = (startMs - det.getTime()) / 3600000;
  if (hoursBefore < 48) {
    // Fora do prazo da 13.ª/1 → carece de acordo prévio (13.ª/5), salvo Cl. 14.ª–16.ª.
    if ((dStart != null && dStart !== 0) || (dEnd != null && dEnd !== 0) || sectorsChanged) {
      return { type: 'prazo48h', clause: 'Cl. 13.ª/1 e /5 (RUPT)', dStartMin: dStart, dEndMin: dEnd, sectorsChanged };
    }
    return null;
  }
  // Com ≥48h: os limites da estabilidade (estritamente ALÉM de 2h/3h é que viola).
  if (dStart != null && dStart < -120) return { type: 'antecipacao2h', clause: 'Cl. 13.ª/2 a) (RUPT)', dStartMin: dStart, dEndMin: dEnd, sectorsChanged };
  if (dEnd != null && dEnd > 180) return { type: 'chegada3h', clause: 'Cl. 13.ª/2 b) (RUPT)', dStartMin: dStart, dEndMin: dEnd, sectorsChanged };
  return null;
};
export const stabilityCandidates = (log, opts) =>
  (log || []).map((e) => { const v = evaluateStability(e, opts); return v ? { ...e, ...v } : null; }).filter(Boolean);

// Descrição humana do sinal de estabilidade (revisão + PDF).
export const stabilityDelta = (c, lang = 'pt') => {
  const en = lang === 'en';
  if (c.type === 'antecipacao2h') return en ? `report ${c.before.report} → ${c.after.report} · brought forward beyond 2h` : `report ${c.before.report} → ${c.after.report} · antecipado além de 2h`;
  if (c.type === 'chegada3h') return en ? `arrival ${c.before.end} → ${c.after.end} · more than 3h later` : `chegada ${c.before.end} → ${c.after.end} · mais de 3h depois`;
  if (c.type === 'prazo48h') return en ? `change within 48h of report (${c.before.report} → ${c.after.report || c.before.report})` : `alteração a menos de 48h do início (${c.before.report} → ${c.after.report || c.before.report})`;
  return en ? `times changed (${c.before.report}–${c.before.end} → ${c.after.report}–${c.after.end})` : `horas alteradas (${c.before.report}–${c.before.end} → ${c.after.report}–${c.after.end})`;
};

// Descrição humana da mudança que qualificou (para a revisão e para o PDF).
export const disruptionDelta = (c, lang = 'pt') => {
  const en = lang === 'en';
  if (c.type === 'rdp' && c.sectorsChanged && !(c.dEndMin != null && Math.abs(c.dEndMin) >= 119)) {
    return (en ? `sectors ${c.before.sectors} → ${c.after.sectors}` : `setores ${c.before.sectors} → ${c.after.sectors}`) + seenLaterNote(c, lang);
  }
  if (c.type === 'snc' && c.dStartMin != null && c.dStartMin <= -120) {
    return en ? `report ${c.before.report} → ${c.after.report} · brought forward ${fmtDelta(c.dStartMin).slice(1)}`
      : `report ${c.before.report} → ${c.after.report} · antecipado ${fmtDelta(c.dStartMin).slice(1)}`;
  }
  return (en ? `end of duty ${c.before.end}+30 → ${c.after.end}+30 · ${fmtDelta(c.dEndMin)}`
    : `fim do serviço ${c.before.end}+30 → ${c.after.end}+30 · ${fmtDelta(c.dEndMin)}`) + seenLaterNote(c, lang);
};
// O candidato incerto (a correção vista depois do dia do serviço, evaluateDisruption 'seenLater'): diz-se sempre.
const seenLaterNote = (c, lang) => {
  if (!c || !c.uncertain) return '';
  if (c.why === 'realBelow') {
    const r = String(c.realSeenAt || '').slice(0, 10), rd = r ? `${r.slice(8, 10)}/${r.slice(5, 7)}` : '';
    return lang === 'en' ? ` · the real end, seen on ${rd}, was ${c.realEnd}+30: less than 119 min from the programmed one` : ` · o fim real, visto a ${rd}, ficou às ${c.realEnd}+30: a menos de 119 min do programado`;
  }
  if (c.why !== 'seenLater') return '';
  const d = String(c.detectedAt || '').slice(0, 10), dd = d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : '';
  return lang === 'en' ? ` · seen on ${dd}, after the day of the duty: it counts if the times changed on the day of operation`
    : ` · vista a ${dd}, depois do dia do serviço: conta se as horas mudaram no dia da operação`;
};

// ── PDF-PROVA (mockup design/disrupcao.html frame ③) — a mesma fábrica do 245 ──
// events: [{ dutyDate, route, type, clause, valueLabel, snapshotAt?, detectedAt,
//            beforeLine, afterLine, declared }] — tudo strings já resolvidas (crew-aware
// no ecrã; aqui só se compõe o documento). `fontsCss` como no recordHtml.
const MONW = {
  pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const WDW = {
  pt: ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};
const longDate = (iso, lang) => {
  const d = new Date(`${String(iso).slice(0, 10)}T12:00:00`);
  if (isNaN(d)) return String(iso);
  const W = WDW[lang] || WDW.pt, M = MONW[lang] || MONW.pt;
  return lang === 'en' ? `${W[d.getDay()]}, ${M[d.getMonth()]} ${d.getDate()} ${d.getFullYear()}`
    : `${W[d.getDay()]}, ${d.getDate()} ${M[d.getMonth()]} ${d.getFullYear()}`;
};
// A declaração do tripulante — o que a app não pode saber, pela regra de CADA acordo (auditoria A-081, bloco 7: o visto era o
// mesmo para todos, com os códigos LATE/NSO/… que só existem na Cl. 67.ª da cabine, e não dizia a exclusão das 12 h).
//   SNC pilotos — Art. 63.º, n.º 4 (não é devido se chamado de assistência) e n.º 5 (perturbação fora do controlo da empresa:
//     aeroporto inoperacional ou ação industrial externa, nas 12 h seguintes) · SNC cabine — Cl. 66.ª, n.os 3 e 4 (iguais).
//   RDP cabine — Cl. 67.ª, n.º 2: chamado de assistência (salvo o n.º 3) ou com LATE, NSO, RCON, UNCT, DECL, RFSD na escala.
export const declarationFor = (type, clause, lang = 'pt') => {
  const en = lang === 'en';
  if (type === 'rdp') return en
    ? 'Not called from home or airport standby (except a home-standby call-out flown 2 h after the confirmed report time, no. 3); no LATE, NSO, RCON, UNCT, DECL or RFSD on my roster (Cl. 67, no. 2).'
    : 'Não fui chamado de assistência em casa ou no aeroporto (salvo chamado de casa com o voo 2 h depois da apresentação confirmada, n.º 3) nem tinha LATE, NSO, RCON, UNCT, DECL ou RFSD na escala (Cl. 67.ª, n.º 2).';
  const pilot = /Art\./.test(String(clause || ''));
  const pArt = /Art\. 65/.test(String(clause || '')) ? '65' : '63';   // o artigo do acordo em vigor na data do serviço (pilotSncArt)
  const ref = pilot ? (en ? `Art. ${pArt}, nos. 4 and 5` : `Art. ${pArt}.º, n.os 4 e 5`) : (en ? 'Cl. 66, nos. 3 and 4' : 'Cl. 66.ª, n.os 3 e 4');
  return en
    ? `Not called from standby, and the change was not a direct consequence, within 12 h, of a disruption outside the company's control (airport inoperative for easyJet flights, or industrial action by an external agency or subcontractor) (${ref}).`
    : `Não fui chamado de assistência e a alteração não foi consequência direta, nas 12 h seguintes, de uma perturbação fora do controlo da empresa (aeroporto inoperacional para os voos da easyJet, ou ação industrial de uma agência externa ou subcontratante) (${ref}).`;
};
// O formulário RDF (Cl. 67.ª, n.º 7) só existe no RDP: a cláusula do SNC (66.ª da cabine, Art. 65.º dos pilotos) não diz por onde se pede.
// `regPlain` e `approvalPlain` = as mesmas linhas sem o RDF (2026-12-23; antes a prova de um SNC mandava para o RDF).
const DL = {
  pt: {
    reg: 'Irregularidade de escala — prova de apoio ao RDF', regPlain: 'Irregularidade de escala — prova de apoio', title: 'Relatório de Disrupção de Escala',
    crew: 'Tripulante', crewId: 'Nº', operator: 'Operador', generated: 'Gerado',
    published: 'Publicado (snapshot)', change: 'Alteração detetada', law: 'Base legal', decl: 'Declaração',
    declTxt: 'Não chamado de assistência; sem códigos LATE/NSO/RCON/UNCT/DECL/RFSD na escala (confirmado pelo tripulante).',
    value: 'Valor de referência do Anexo I:', approval: '— a aprovação do pagamento é da competência da empresa (formulário RDF, crew portal).', approvalPlain: '— a aprovação do pagamento é da competência da empresa.',
    method: 'Método e limitações:', methodTxt: 'Os horários "publicado" e "alteração" provêm do calendário da escala sincronizado com este dispositivo; os carimbos indicam o momento em que a alteração foi DETETADA pela aplicação (sincronização), não o momento de publicação pela empresa. Documento de apoio — não substitui os registos oficiais do operador.',
    signature: 'Assinatura', placeDate: 'Local e data', sync: 'sincronização do calendário',
  },
  en: {
    reg: 'Roster irregularity — RDF supporting evidence', regPlain: 'Roster irregularity — supporting evidence', title: 'Roster Disruption Report',
    crew: 'Crew member', crewId: 'ID', operator: 'Operator', generated: 'Generated',
    published: 'Published (snapshot)', change: 'Change detected', law: 'Legal basis', decl: 'Declaration',
    declTxt: 'Not called from standby; no LATE/NSO/RCON/UNCT/DECL/RFSD codes on the roster (confirmed by the crew member).',
    value: 'Annex I reference value:', approval: '— payment approval rests with the company (RDF form, crew portal).', approvalPlain: '— payment approval rests with the company.',
    method: 'Method and limitations:', methodTxt: 'The "published" and "change" times come from the roster calendar synced to this device; timestamps mark when the change was DETECTED by the app (sync), not when the company published it. Supporting document — it does not replace the operator’s official records.',
    signature: 'Signature', placeDate: 'Place and date', sync: 'calendar sync',
  },
};
export const disruptionHtml = ({ header = {}, events = [] } = {}, lang = 'pt', fontsCss = '', labelsOverride = null) => {
  const D = DL[lang] || DL.pt, rdf = events.every((e) => e.type === 'rdp');
  const L = { ...D, reg: rdf ? D.reg : D.regPlain, ...(labelsOverride || {}) };
  const mi = (k, v) => (v ? `<div class="mi"><div class="mk">${esc(L[k])}</div><div class="mv">${esc(v)}</div></div>` : '');
  const evBlocks = events.map((e) => `
  <div class="ev">
    <div class="eTop"><span class="eDay">${esc(longDate(e.dutyDate, lang))}${e.route ? ` · ${esc(e.route)}` : ''}</span><span class="eTag">${esc(e.tag || e.type.toUpperCase())} · ${esc(e.clause)}</span></div>
    <div class="tl">
      <div class="row"><div class="w">${esc(L.published)}</div><div class="v">${esc(e.beforeLine)}${e.snapshotAt ? ` — snapshot ${esc(e.snapshotAt)}` : ''}</div></div>
      <div class="row"><div class="w">${esc(L.change)}</div><div class="v"><b>${esc(e.detectedAt)}</b> (${esc(L.sync)}) · ${esc(e.afterLine)}</div></div>
      <div class="row"><div class="w">${esc(L.law)}</div><div class="v">${esc(e.lawLine)}</div></div>
      ${e.declared ? `<div class="row"><div class="w">${esc(L.decl)}</div><div class="v">${esc(labelsOverride && labelsOverride.declTxt ? L.declTxt : declarationFor(e.type, e.clause, lang))}</div></div>` : ''}
    </div>
    ${e.valueLabel
      ? `<div class="law">${esc(L.value)} <span class="eur">${esc(e.valueLabel)}</span> ${esc(e.type === 'rdp' ? L.approval : L.approvalPlain)}</div>`
      : e.note ? `<div class="law">${esc(e.note)}</div>` : ''}
  </div>`).join('');

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/>
<style>
  ${fontsCss}
  * { box-sizing: border-box; margin: 0; padding: 0; }
  :root { --ink:#141414; --ghost:#E2E1DC; --grey:#77776F; --line:#ECEAE4; --soft:#F4F2ED; --yellow:${BRAND.signal}; --warnSoft:#FBEAD2; }
  @page { margin: 34px 36px; }
  body { font-family: 'Hanken Grotesk', -apple-system, Helvetica, sans-serif; color: var(--ink); margin: 34px 36px; font-size: 11px; }
  .brand { display: flex; justify-content: space-between; align-items: baseline; }
  .wm { font-family: 'Barlow Condensed', 'Avenir Next Condensed', sans-serif; font-weight: 800; font-size: 16px; letter-spacing: 1px; }
  .wm i { font-style: normal; color: var(--yellow); }
  .reg { font-size: 8px; font-weight: 800; letter-spacing: 1.4px; text-transform: uppercase; color: var(--grey); }
  .perHero { position: relative; min-height: 74px; margin-top: 8px; }
  .perGho { position: absolute; right: -4px; top: -10px; font-family: 'Barlow Condensed', 'Avenir Next Condensed', sans-serif; font-weight: 800; font-size: 80px; line-height: 1; letter-spacing: -2px; color: var(--ghost); }
  .title { font-family: 'Barlow Condensed', 'Avenir Next Condensed', sans-serif; font-weight: 700; font-size: 26px; line-height: 1.02; padding-top: 26px; position: relative; max-width: 320px; }
  .meta { display: flex; gap: 26px; flex-wrap: wrap; margin-top: 12px; }
  .mi .mk { font-size: 7px; font-weight: 800; letter-spacing: 1.2px; text-transform: uppercase; color: var(--grey); }
  .mi .mv { font-size: 10px; font-weight: 800; margin-top: 2px; }
  .rule { height: 1.5px; background: var(--ink); margin-top: 12px; }
  .ev { border: 1px solid var(--line); border-radius: 10px; padding: 12px 13px; margin-top: 12px; page-break-inside: avoid; }
  .eTop { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
  .eDay { font-family: 'Barlow Condensed', 'Avenir Next Condensed', sans-serif; font-weight: 700; font-size: 15px; }
  .eTag { font-size: 7.5px; font-weight: 800; letter-spacing: 1.2px; text-transform: uppercase; color: #B07840; background: var(--warnSoft); border-radius: 5px; padding: 2px 6px; white-space: nowrap; }
  .tl { margin-top: 9px; }
  .tl .row { display: flex; gap: 10px; font-size: 9px; font-weight: 600; padding: 4px 0; border-bottom: 1px solid var(--line); }
  .tl .row:last-child { border-bottom: none; }
  .tl .w { width: 112px; font-weight: 800; letter-spacing: .4px; font-size: 7.5px; text-transform: uppercase; color: var(--grey); padding-top: 1px; }
  .tl .v { flex: 1; line-height: 1.5; }
  .ev .law { font-size: 8.5px; font-weight: 600; background: var(--soft); border-radius: 7px; padding: 7px 9px; margin-top: 9px; line-height: 1.55; }
  .ev .law .eur { background: var(--yellow); padding: 0 3px; font-weight: 800; }
  .method { font-size: 8px; font-weight: 500; color: var(--grey); line-height: 1.6; margin-top: 14px; border-top: 1px solid var(--line); padding-top: 9px; page-break-inside: avoid; }
  .method b { color: var(--ink); }
  .sig { display: flex; gap: 28px; margin-top: 26px; page-break-inside: avoid; }
  .sig > div { flex: 1; border-top: 1px solid var(--ink); padding-top: 4px; font-size: 7.5px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; color: var(--grey); }
</style></head><body>
  <div class="brand">
    <div class="wm">CREW<i>PACT</i></div>
    <div class="reg">${esc(L.reg)}</div>
  </div>
  <div class="perHero">
    <div class="perGho">${esc(header.ghost || '')}</div>
    <div class="title">${esc(L.title)}</div>
  </div>
  <div class="meta">
    ${mi('crew', header.name)}${mi('crewId', header.crewId)}${mi('operator', header.operator)}${mi('generated', header.generatedAt)}
  </div>
  <div class="rule"></div>
  ${evBlocks}
  <div class="method"><b>${esc(L.method)}</b> ${esc(L.methodTxt)}</div>
  <div class="sig">
    <div>${esc(L.signature)}${header.name ? ` — ${esc(header.name)}` : ''}</div>
    <div>${esc(L.placeDate)}</div>
  </div>
</body></html>`;
};

// PDF do GUARDIÃO (TAP) — a mesma fábrica, rótulos de CONFORMIDADE (sem €).
const SL = {
  pt: {
    reg: 'Estabilidade do planeamento — prova de conformidade', title: 'Relatório de Estabilidade do Planeamento',
    declTxt: 'Não dei acordo prévio a esta alteração (declarado pelo tripulante).',
  },
  en: {
    reg: 'Roster stability — compliance evidence', title: 'Roster Stability Report',
    declTxt: 'I did not give prior agreement to this change (declared by the crew member).',
  },
};
export const stabilityHtml = (model, lang = 'pt', fontsCss = '') =>
  disruptionHtml(model, lang, fontsCss, SL[lang] || SL.pt);
