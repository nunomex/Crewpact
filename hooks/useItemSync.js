// CrewPact · Liga data/itemsSync.js à app: acompanha as cinco listas (mudanças da escala, casos, validades, hotéis, eventos do mês), e junta-as
// com a conta ao abrir, ao voltar à app, quando a rede volta e pouco depois de cada mudança. Offline-first: os ecrãs gravam como sempre no
// telemóvel; isto corre por trás e nunca os faz esperar nem mostra erros.
//
// `readyUid` = a conta cujos dados JÁ foram lidos deste telemóvel. Enquanto não for a de quem entrou não se faz nada: comparar as listas de uma
// pessoa com a memória de outra seria apagar-lhe a conta.
import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '../data/secureStorage';
import { KINDS, toItems, track, readMeta, writeMeta, applyDelta, pendingAll, syncOnce } from '../data/itemsSync';
import { readUserItems, writeUserItems } from '../data/userItems';

const KEY = 'cp_itemsync_';     // acaba em _<uid>: sai com as outras quando a conta é apagada (data/accountPurge.js)
const SOON_MS = 1500;           // junta várias mudanças seguidas num só envio

export default function useItemSync({ uid, readyUid, online, state, set }) {
  const mem = useRef({ uid: null, meta: {}, seen: {}, items: {} });
  const now = useRef({ uid, state, set });
  now.current = { uid, state, set };
  const busy = useRef(false), again = useRef(false), timer = useRef(null);

  const keep = (meta) => { const m = mem.current; if (m.meta === meta) return; m.meta = meta; AsyncStorage.setItem(`${KEY}${m.uid}`, writeMeta(meta)).catch(() => {}); };
  // Pôr a memória a par do que está no ecrã. Só as listas que mudaram.
  const settle = useCallback(() => {
    const m = mem.current, at = new Date().toISOString(); let meta = m.meta;
    for (const k of KINDS) {
      const cur = now.current.state[k];
      if (k in m.seen && m.seen[k] === cur) continue;
      const items = toItems(k, cur), was = meta[k] || {}, next = track(k, k in m.seen ? m.items[k] : null, items, was, at);
      if (next !== was) meta = { ...meta, [k]: next };
      m.seen[k] = cur; m.items[k] = items;
    }
    keep(meta);
  }, []);

  const run = useCallback(async () => {
    const id = mem.current.uid;
    if (!id || id !== now.current.uid) return;
    if (busy.current) { again.current = true; return; }
    busy.current = true;
    try {
      await syncOnce({
        read: () => readUserItems(id), write: (list) => writeUserItems(id, list),
        alive: () => mem.current.uid === id && now.current.uid === id,
        local: () => { settle(); return { items: { ...mem.current.items }, meta: mem.current.meta }; },
        commit: ({ meta, deltas = {} }) => { keep(meta(mem.current.meta)); for (const k of Object.keys(deltas)) now.current.set[k]((prev) => applyDelta(k, prev, deltas[k])); },
      });
    } catch { /* fica por enviar; tenta-se na próxima */ } finally {
      busy.current = false;
      if (again.current) { again.current = false; setTimeout(run, 300); }
    }
  }, [settle]);

  // Entrar: ler a memória desta conta e juntar.
  useEffect(() => {
    mem.current = { uid: null, meta: {}, seen: {}, items: {} };
    clearTimeout(timer.current);
    if (!uid || readyUid !== uid) return undefined;
    let off = false;
    AsyncStorage.getItem(`${KEY}${uid}`).catch(() => null).then((raw) => {
      if (off || now.current.uid !== uid) return;
      mem.current = { uid, meta: readMeta(raw), seen: {}, items: {} };
      settle(); run();
    });
    return () => { off = true; };
  }, [uid, readyUid, settle, run]);

  // Cada mudança: acompanha-se logo (é o que sabe o que se apagou) e envia-se daqui a pouco.
  useEffect(() => {
    if (!mem.current.uid || mem.current.uid !== uid) return;
    settle();
    if (!pendingAll(mem.current.items, mem.current.meta, '').length) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(run, SOON_MS);
  }, [uid, state.rosterlog, state.claim, state.validity, state.hotel, state.ae_event, settle, run]);

  useEffect(() => { if (online) run(); }, [online, run]);
  useEffect(() => { const sub = AppState.addEventListener('change', (s) => { if (s === 'active') run(); }); return () => { sub.remove(); clearTimeout(timer.current); }; }, [run]);
}
