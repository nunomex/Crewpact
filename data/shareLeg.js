// O cartão "Enviar a chegada" de uma perna — o que o FlightShareCard recebe. Saiu do Início (openShareLeg) a 2026-11-13: uma só conta para
// o Início, a Família e o Perfil.
// A pílula de estado diz SÓ o que se sabe de certeza: um voo de um dia que já passou aterrou; um voo de outro dia (véspera) não leva
// pílula (o cartão já leva a data); hoje, antes da hora de saída = "hoje", depois = "no ar". Com os instantes (`offMs`, `landMs`, de
// data/arrivalBoard.js) o voo que passa a meia-noite não "aterra" antes de tempo e, passada a hora prevista, não se diz nada.
// `lateMin`: o atraso que a app já sabe — a hora de chegada é a nova e `lateFrom` a que estava (golden test:arrival, 2026-12-23).
import { legZulu, legsChainMs } from './zulu';
import { durHM } from './duration';
import { addHm } from './arrivalBoard';

const toMin = (z) => { const m = /^(\d{1,2}):(\d{2})$/.exec(z || ''); return m ? (+m[1] * 60 + +m[2]) : null; };

export function shareCardFor(lg, date, { todayISO, landed = false, nowMin = null, nowMs = Date.now(), offMs = null, landMs = null, lateMin = 0, link = null } = {}) {
  if (!lg || !date) return null;
  const dep = String(lg.dep || '').toUpperCase(), arr = String(lg.arr || '').toUpperCase();
  const fno = String(lg.flightNo || lg.flight || '').toUpperCase().replace(/\s+/g, '');
  const om = toMin(legZulu(date, lg, 'off')), nm = toMin(legZulu(date, lg, 'on'));
  const blockMin = (om != null && nm != null) ? ((nm - om + 1440) % 1440) : null;
  const nowM = nowMin != null ? nowMin : (() => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); })();
  const offM = toMin(lg.off);
  const status = landed ? { kind: 'landed' }
    : (offMs != null && landMs != null) ? (nowMs < offMs ? (todayISO && date > todayISO ? null : { kind: 'today' }) : nowMs < landMs && !lateMin ? { kind: 'air' } : null)
    : (todayISO && date < todayISO) ? { kind: 'landed' }
    : (todayISO && date > todayISO) ? null
    : (offM != null && nowM < offM) ? { kind: 'today' } : { kind: 'air' };
  const late = lateMin > 0 && !!lg.on;
  const chain = landMs != null ? null : legsChainMs(date, [lg])[0];
  return {
    dep, arr, depTime: lg.off || '', arrTime: late ? addHm(lg.on, lateMin) : (lg.on || ''), lateFrom: late ? lg.on : null, flightNo: fno, date, status, link,
    landMs: landMs != null ? landMs : chain && chain.onMs != null ? chain.onMs + lateMin * 60000 : null,
    duration: blockMin ? durHM(blockMin) : '',   // (D1, data/duration.js: as durações com "h"; os dois pontos só nas horas do relógio)
    legs: [{ flight: fno, dep, arr }],
  };
}
