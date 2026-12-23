import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { requestCalendarAccess, ensureCalendarPermission, listCalendars } from '../data/calendar';
import { countUpcomingDuties } from '../data/rosterRead';

// LIGAR O CALENDÁRIO ANTES DE ESTAR NA APP (2026-12-23): o pedido ao iPhone, a lista dos calendários com o "sugerido" e a volta das
// Definições ou do eCrew. É da primeira vez (screens/FirstRunScreen.js); já dentro da app, quem pede o acesso é components/askCalendar.js.
//   stage: 'link' (ainda por ligar) · 'pick' (a escolher o calendário) · null (fora destes passos)
//   slug:  a companhia, quando já se sabe (null lê com os códigos da easyJet, ver data/rosterCodes.js · codesFor)
//   onLinked(): há permissão e a lista está lida
export default function useCalendarLink({ stage = null, slug = null, onLinked }) {
  const [busy, setBusy] = useState(false);
  // 'ask' = recusou mas o iPhone ainda deixa perguntar · 'settings' = só nas Definições (no iPhone, logo à 1.ª recusa)
  const [refused, setRefused] = useState(null);
  const [cals, setCals] = useState([]);
  const [sel, setSel] = useState(null);
  const busyRef = useRef(false);
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);

  // Conta os serviços de cada calendário daqui até ao fim do mês seguinte: o que tem mais vem primeiro e já marcado. A escolha que já
  // lá estava fica, se o calendário ainda existir.
  const load = useCallback(async () => {
    const list = await listCalendars();
    const counted = await Promise.all(list.map(async (c) => ({ ...c, n: await countUpcomingDuties(c.id, slug) })));
    counted.sort((a, b) => (b.n - a.n) || String(a.title).localeCompare(String(b.title)));
    if (!alive.current) return;
    setCals(counted);
    setSel((cur) => (cur && counted.find((c) => c.id === cur.id)) || (counted[0] && counted[0].n > 0 ? counted[0] : null));
  }, [slug]);

  const connect = async () => {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true);
    try {
      const res = await requestCalendarAccess().catch(() => null);
      if (!alive.current) return;
      if (!res?.granted) { setRefused(res && res.canAskAgain === false ? 'settings' : 'ask'); return; }
      setRefused(null);
      await load();
      if (alive.current && onLinked) onLinked();
    } finally { busyRef.current = false; if (alive.current) setBusy(false); }
  };

  // De volta à app: a lista relê-se sozinha; quem ligou o calendário nas Definições continua daí. Nunca volta a perguntar.
  const back = async () => {
    if (busyRef.current || !(await ensureCalendarPermission().catch(() => false))) return;
    if (stage === 'pick') await load().catch(() => {});
    else if (stage === 'link' && refused) connect();
  };
  const backRef = useRef(back); backRef.current = back;
  useEffect(() => {
    if (!stage) return undefined;
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') backRef.current(); });
    return () => sub.remove();
  }, [stage]);

  return { busy, refused, cals, sel, setSel, connect };
}
