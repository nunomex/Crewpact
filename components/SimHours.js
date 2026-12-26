// AS HORAS DE VOO E O FIM DO SERVIÇO na folha do dia da Simulação — a 2 de design/pormenores-3.html (escolhida pelo Nuno a 2026-12-26). Os
// "Pormenores" pediam as horas de cada perna para isto. Dois campos lado a lado, por baixo da rota: o que se lê, quando aparecem e o que está
// errado decide-o data/simSheet.js (simHours, golden test:simsheet); esta peça desenha e escreve.
import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from './Text';
import { FieldInput } from './Field';
import { CARD, TXT3, SPACE } from '../data/constants';
import { maskClock } from '../ftl';
import { isClock } from '../data/dutyComplete';
import { maskDur, parseDur } from '../data/duration';
import { flyPatch } from '../data/simSheet';

const C = CARD.auto;
const MAX_SCALE = 1.3;

export default function SimHours({ hours, lang, kbOpen, onCase, onReveal }) {
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const [draft, setDraft] = useState({});   // o que se está a escrever, tal como se escreve
  const writing = useRef(false);
  useEffect(() => {
    if (!kbOpen) return undefined;
    const id = setTimeout(() => { if (writing.current) onReveal(0); }, 60);
    return () => clearTimeout(id);
  }, [kbOpen]); // eslint-disable-line react-hooks/exhaustive-deps
  const { fly, end } = hours;
  if (!end) return null;

  const onFly = (x) => {
    const m = maskDur(x), min = parseDur(m);
    setDraft((d) => ({ ...d, fly: m }));
    if (!m || (min && min <= 1440)) onCase(flyPatch(m));   // a meio de "530" passa-se por "53": não são 53 horas
  };
  const onEnd = (x) => {
    const m = maskClock(x);
    if (m == null) return;
    setDraft((d) => ({ ...d, end: m }));
    if (!m) onCase({ signOff: null }); else if (isClock(m)) onCase({ signOff: m });
  };
  const focus = () => { writing.current = true; setTimeout(() => { if (writing.current) onReveal(0); }, 60); };
  const leave = (k) => {
    writing.current = false;
    if (k === 'fly' && draft.fly && parseDur(draft.fly) > 1440) onCase(flyPatch(draft.fly));   // ficou mesmo assim: diz-se o que está errado
    setDraft(({ [k]: _x, ...rest }) => rest);
  };
  const errs = [fly && draft.fly == null ? fly.error : null, draft.end == null ? end.error : null].filter(Boolean);

  return (
    <View>
      <View style={s.two}>
        {!fly ? null : fly.fixed ? (
          <View style={[s.field, s.grow]} accessible accessibilityLabel={l(`Horas de voo: ${fly.value}, pela pausa`, `Flying time: ${fly.value}, from the break`)}>
            <Text style={[TXT3.kind, s.lbl]} maxFontSizeMultiplier={MAX_SCALE}>{l('Horas de voo', 'Flying time')}</Text>
            <View style={s.valRow}>
              <Text style={[TXT3.fact, s.val]} numberOfLines={1} maxFontSizeMultiplier={MAX_SCALE}>{fly.value}</Text>
              <Text style={[TXT3.cardSub, s.note]} numberOfLines={1} maxFontSizeMultiplier={MAX_SCALE}>{l('pela pausa', 'from break')}</Text>
            </View>
          </View>
        ) : (
          <FieldInput style={s.grow} label={l('Horas de voo', 'Flying time')} value={draft.fly != null ? draft.fly : fly.value} placeholder={l('Por indicar', 'Not set')}
            invalid={draft.fly == null && !!fly.error} accessibilityHint={fly.error || undefined} keyboardType="number-pad" maxLength={8} onChangeText={onFly} onFocus={focus} onBlur={() => leave('fly')} />
        )}
        <FieldInput style={s.grow} label={l('Fim do serviço', 'End of duty')} value={draft.end != null ? draft.end : end.value} placeholder="HH:MM"
          invalid={draft.end == null && !!end.error} accessibilityHint={end.error || undefined} keyboardType="number-pad" maxLength={5} onChangeText={onEnd} onFocus={focus} onBlur={() => leave('end')} />
      </View>
      {errs.map((e) => <Text key={e} style={[TXT3.cardSub, s.err]} accessibilityLiveRegion="polite">{e}</Text>)}
    </View>
  );
}

// As medidas da folha do dia (components/SimDaySheet.js).
const s = StyleSheet.create({
  two: { flexDirection: 'row', gap: SPACE.lg },
  grow: { flex: 1, minWidth: 0 },
  lbl: { color: C.tabSub },
  field: { paddingTop: SPACE.sm, paddingBottom: SPACE.md, borderBottomWidth: 1.5, borderBottomColor: CARD.rule, gap: SPACE.xxs },
  valRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACE.sm },
  val: { color: C.ink, lineHeight: 26, paddingVertical: SPACE.xxs },   // a altura de um campo de escrever: alinha com o do lado
  note: { color: C.tabSub, flexShrink: 1 },   // na linha do valor; com a letra maior, é a nota que encolhe
  err: { color: C.ink, paddingVertical: SPACE.xs },
});
