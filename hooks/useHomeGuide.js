// A guia do Início, um balão de cada vez: lê o que já se viu, espera 0,8 s com o ecrã livre e guarda o que se fechou.
// Que balão e quando decide-o data/homeGuide.js (golden). Conta como visto ao tocar em qualquer sítio, ao abrir outra coisa ou ao sair do
// Início; se o serviço começar com o balão à vista, ele sai sem contar.
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import AsyncStorage from '../data/secureStorage';
import { homeGuide, guideText, GUIDE_KEYS, GUIDE_DAY } from '../data/homeGuide';

const WAIT = 800;   // como na Escala: primeiro vê-se a página

// on = o Início à vista, carregado e sem nenhuma folha por cima · input = o que homeGuide pede (sem `seen`)
export default function useHomeGuide({ uid, on, input, l }) {
  const [seen, setSeen] = useState(null);
  const [shown, setShown] = useState(null);
  useEffect(() => {
    let live = true;
    if (!uid || !on) return () => { live = false; };
    const ks = Object.keys(GUIDE_KEYS);
    Promise.all([`cp_welcome_${uid}`, `${GUIDE_DAY}${uid}`, ...ks.map((k) => `${GUIDE_KEYS[k]}${uid}`)].map((k) => AsyncStorage.getItem(k)))
      .then(([welcome, day, ...vs]) => { if (live) setSeen(welcome === 'seen' ? { uid, day, ...Object.fromEntries(ks.map((k, i) => [k, !!vs[i]])) } : null); })
      .catch(() => {});
    return () => { live = false; };
  }, [uid, on]);

  const pick = seen && seen.uid === uid ? homeGuide({ ...input, seen }) : null;
  const key = pick ? `${pick.k}:${pick.id || ''}:${pick.above ? 1 : 0}` : null;
  const up = !!key && shown === key;
  useEffect(() => {
    if (!on || !key) return undefined;
    const id = setTimeout(() => setShown(key), WAIT);
    return () => clearTimeout(id);
  }, [on, key]);
  const text = up ? guideText(pick.k, l) : null;
  useEffect(() => { if (text) AccessibilityInfo.announceForAccessibility(text); }, [text]);

  const done = () => {
    if (!up) return;
    const { k } = pick;
    setShown(null); setSeen((p) => (p ? { ...p, [k]: true, day: input.today } : p));
    Promise.all([AsyncStorage.setItem(`${GUIDE_KEYS[k]}${uid}`, '1'), AsyncStorage.setItem(`${GUIDE_DAY}${uid}`, input.today)]).catch(() => {});
  };
  const doneRef = useRef(done); doneRef.current = done;
  useEffect(() => (on ? () => doneRef.current() : undefined), [on]);   // abriu-se outra coisa, ou saiu-se do Início
  return { show: up && on ? { ...pick, text } : null, done };
}
