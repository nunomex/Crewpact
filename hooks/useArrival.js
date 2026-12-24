import { useCallback, useContext, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '../data/secureStorage';
import { AppContext, isoDay } from '../data/appContext';
import { arrivalBoard } from '../data/arrivalBoard';
import { getShares } from '../data/arrivalShares';
import { shareCardFor } from '../data/shareLeg';
import { select } from '../data/haptics';

// A chegada ao vivo na Família e no Perfil: o quadro (data/arrivalBoard.js) com os links guardados e o atraso que o Início já sabe
// (`cp_livehold_<uid>`), e o que a folha de enviar precisa. As horas andam: relê ao voltar ao ecrã e à app, e de 30 em 30 s.
export default function useArrival() {
  const { user, duties, codesByDay, lang } = useContext(AppContext);
  const uid = user?.id;
  const [data, setData] = useState({ shares: [], hold: null });
  const [card, setCard] = useState(null);
  const [, tick] = useState(0);
  const reload = useCallback(async () => {
    const shares = await getShares(uid);
    let hold = null;
    try { const raw = uid ? await AsyncStorage.getItem(`cp_livehold_${uid}`) : null; hold = raw ? JSON.parse(raw) : null; } catch { /* sem atraso guardado */ }
    setData({ shares, hold });
  }, [uid]);
  useFocusEffect(useCallback(() => {
    reload();
    const id = setInterval(() => tick((n) => n + 1), 30000);
    const sub = AppState.addEventListener('change', (a) => { if (a === 'active') reload(); });
    return () => { clearInterval(id); sub.remove(); };
  }, [reload]));

  const board = arrivalBoard({ duties, shares: data.shares, hold: data.hold, codes: (codesByDay || {})[isoDay()] || [], nowMs: Date.now(), todayISO: isoDay(), lang });
  const send = (f) => { select(); setCard(shareCardFor(f.lg, f.date, { todayISO: isoDay(), offMs: f.offMs, landMs: f.landMs, lateMin: f.lateMin })); };
  // Reenviar leva sempre o mesmo link; se o voo ainda está no quadro, com a hora de agora.
  const resend = (r) => {
    select();
    const f = [board.main, ...board.others].find((x) => x && x.id === `${r.date}|${r.flightNo}|${r.dep}`);
    const lg = f ? f.lg : { flightNo: r.flightNo, dep: r.dep, arr: r.arr, off: r.depTime, on: r.arrTime };
    setCard(shareCardFor(lg, r.date, { todayISO: isoDay(), ...(f ? { offMs: f.offMs, landMs: f.landMs, lateMin: f.lateMin } : {}), link: r }));
  };
  return { board, send, resend, sheet: { card, onClose: () => setCard(null), onSent: reload } };
}
