// OS CASOS ESPECIAIS DENTRO DO DIA DA SIMULAÇÃO — a 1 de design/calculadoras-3.html (escolhida pelo Nuno a 2026-12-26). Substitui as
// "Calculadoras da lei" (uma página à parte, com o desenho antigo): cada caso é um campo da folha do dia. Tocar abre-o ali mesmo, por
// baixo, e a escolha conta logo: o veredicto está pregado em cima da folha (components/SimDaySheet.js).
// Que casos aparecem, o que se lê e o que muda no serviço decide-o data/simCases.js (golden test:simsheet); esta peça desenha e escreve.
// `Chips` = as pílulas de escolher, também para as perguntas dos serviços em terra (components/SimDaySheet.js).
import React, { useEffect, useRef, useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Keyboard, LayoutAnimation } from 'react-native';
import { Text } from './Text';
import { FieldInput, FieldPick } from './Field';
import { CARD, TXT3, SPACE, RADIUS } from '../data/constants';
import { maskClock } from '../ftl';
import { isClock } from '../data/dutyComplete';
import { maskDur } from '../data/duration';
import { select } from '../data/haptics';
import useReduceMotion from '../hooks/useReduceMotion';

const C = CARD.auto;
const MAX_SCALE = 1.3;
const CHIP_SLOP = { top: 5, bottom: 5 };   // 34 de altura → 44 de toque, como os tipos da folha do dia
const OPEN_MS = 220;
const STEPS = [{ name: 'increment' }, { name: 'decrement' }];
// da hora certa para a hora certa: 7 h 30 → 8 h (+) ou 7 h (−)
const stepTo = (at, n, lo, hi) => Math.min(hi, Math.max(lo, (n > 0 ? Math.floor(at / 60) + 1 : Math.ceil(at / 60) - 1) * 60));

export function Chips({ label, options, value, onPick, name, onLayout }) {
  return (
    <View onLayout={onLayout} style={[s.choice, label ? s.choiceLbl : null]}>
      {label ? <Text style={[TXT3.kind, s.lbl]} maxFontSizeMultiplier={MAX_SCALE}>{label}</Text> : null}
      <View style={s.chips}>
        {options.map((o) => {
          const on = value === o.id;
          return (
            <TouchableOpacity key={String(o.id)} onPress={() => { select(); onPick(o.id); }} activeOpacity={0.8} hitSlop={CHIP_SLOP} style={[s.chip, on ? s.chipOn : null]}
              accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${label || name}: ${o.label}`}>
              <Text style={[TXT3.pill, { color: on ? C.sheet : C.ink }]} numberOfLines={1} maxFontSizeMultiplier={MAX_SCALE}>{o.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export default function SimCases({ rows, lang, kbOpen, onCase, onReveal }) {
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const reduce = useReduceMotion();
  const [open, setOpen] = useState(null);
  const [draft, setDraft] = useState({});       // o que ainda não se pode gravar (uma hora a meio)
  const ys = useRef({});                        // onde está cada campo, dentro desta peça
  const writing = useRef(null);                 // o campo onde se escreve: com o teclado aberto, é ele que tem de se ver

  const showWriting = () => { const w = writing.current; if (w) onReveal((ys.current[`${w.id}/panel`] || 0) + (ys.current[`${w.id}/${w.key}`] || 0)); };
  useEffect(() => {
    if (!kbOpen) return undefined;
    const id = setTimeout(showWriting, 60);
    return () => clearTimeout(id);
  }, [kbOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (id) => {
    select();
    Keyboard.dismiss();
    writing.current = null;
    if (!reduce) LayoutAnimation.configureNext(LayoutAnimation.create(OPEN_MS, LayoutAnimation.Types.easeInEaseOut, LayoutAnimation.Properties.opacity));
    setDraft({});
    setOpen((o) => (o === id ? null : id));
  };
  const valuesOf = (row) => ({ ...Object.fromEntries(row.fields.map((q) => [q.key, q.value])), ...draft });
  const set = (row, key, value) => {
    const next = { ...draft, [key]: value };
    const v = { ...valuesOf(row), [key]: value };
    if (!row.valid(v, key)) { setDraft(next); return; }
    onCase(row.apply(v, key));
    // no standby, as horas e o início saem uma da outra: gravado, volta-se a ler o que ficou
    setDraft(row.live ? {} : next);
  };
  // saiu do campo com a hora a meio: volta à que está gravada (se houver)
  const leave = (row, q) => { if (writing.current && writing.current.id === row.id && writing.current.key === q.key) writing.current = null; if (q.type === 'dur') return; if (q.value && draft[q.key] != null && !isClock(draft[q.key])) setDraft(({ [q.key]: _x, ...rest }) => rest); };

  // aberto um caso — e cada vez que ele cresce (a escolha traz as horas e o motivo) — a folha desliza até ele: os casos ficam no fim
  const openRow = rows.find((r) => r.id === open) || null;
  const openV = openRow ? valuesOf(openRow) : null;
  const size = openRow ? `${openRow.id}/${openRow.fields.filter((q) => !q.showIf || q.showIf(openV)).length}/${openRow.note ? 1 : 0}` : '';
  useEffect(() => {
    if (!size) return undefined;
    const id = setTimeout(() => (writing.current ? showWriting() : onReveal(ys.current[open] || 0)), 60);
    return () => clearTimeout(id);
  }, [size]); // eslint-disable-line react-hooks/exhaustive-deps

  const field = (row, q, v, style) => {
    const place = (e) => { ys.current[`${row.id}/${q.key}`] = e.nativeEvent.layout.y; };
    if (q.type === 'choice') return <Chips key={q.key} onLayout={place} label={q.label} name={row.label} options={q.options} value={v[q.key]} onPick={(id) => set(row, q.key, id)} />;
    if (q.type === 'step') {
      const can = { [-1]: q.at > q.min, 1: q.at < q.max };
      const go = (n) => { if (!can[n]) return; select(); set(row, q.key, stepTo(q.at, n, q.min, q.max)); };
      return (
        <View key={q.key} style={[s.field, s.fieldRow, style]} accessible accessibilityRole="adjustable" accessibilityLabel={q.label} accessibilityValue={{ text: q.value }}
          accessibilityActions={STEPS} onAccessibilityAction={(e) => go(e.nativeEvent.actionName === 'increment' ? 1 : -1)}>
          <View style={s.grow}>
            <Text style={[TXT3.kind, s.lbl]} maxFontSizeMultiplier={MAX_SCALE}>{q.label}</Text>
            <Text style={[TXT3.fact, { color: C.ink }]} numberOfLines={1} maxFontSizeMultiplier={MAX_SCALE}>{q.value}</Text>
          </View>
          {[-1, 1].map((n) => (
            <TouchableOpacity key={n} style={[s.round, can[n] ? null : s.off]} disabled={!can[n]} hitSlop={2} onPress={() => go(n)}
              accessibilityRole="button" accessibilityLabel={n < 0 ? l('Menos uma hora', 'One hour less') : l('Mais uma hora', 'One more hour')}>
              <Text style={[TXT3.fact, { color: C.ink }]} maxFontSizeMultiplier={1}>{n < 0 ? '−' : '+'}</Text>
            </TouchableOpacity>
          ))}
        </View>
      );
    }
    const dur = q.type === 'dur';
    return (
      <View key={q.key} onLayout={style ? undefined : place} style={style}>
        <FieldInput label={q.label} value={v[q.key] || ''} placeholder={dur ? '0 h 00' : 'HH:MM'} keyboardType="number-pad" maxLength={dur ? 8 : 5}
          onChangeText={(x) => { const m = dur ? maskDur(x) : maskClock(x); if (m != null) set(row, q.key, m); }}
          onFocus={() => { writing.current = { id: row.id, key: q.key }; setTimeout(showWriting, 60); }} onBlur={() => leave(row, q)} />
      </View>
    );
  };

  const panel = (row) => {
    const v = valuesOf(row);
    const shown = row.fields.filter((q) => !q.showIf || q.showIf(v));
    const out = [];
    for (let i = 0; i < shown.length; i += 1) {
      const q = shown[i], nx = shown[i + 1];
      if (q.group) out.push(<Text key={`${q.key}-g`} style={[TXT3.cardSub, s.group]}>{q.group}</Text>);
      if (q.half && nx && nx.half) {
        const at = (e) => { const { y } = e.nativeEvent.layout; ys.current[`${row.id}/${q.key}`] = y; ys.current[`${row.id}/${nx.key}`] = y; };
        out.push(<View key={q.key} style={s.two} onLayout={at}>{field(row, q, v, s.grow)}{field(row, nx, v, s.grow)}</View>);
        i += 1;
      } else out.push(field(row, q, v));
    }
    return (
      <View key={`${row.id}-panel`} style={s.panel} onLayout={(e) => { ys.current[`${row.id}/panel`] = e.nativeEvent.layout.y; }}>
        {out}
        {row.note ? <Text read style={[TXT3.cardSub, s.note]}>{row.note}</Text> : null}
      </View>
    );
  };
  const pick = (row, style) => (
    <FieldPick key={row.id} style={style} label={row.label} value={row.value} open={open === row.id} onPress={() => toggle(row.id)} />
  );
  const first = rows.filter((r) => r.first), pair = rows.filter((r) => r.half), rest = rows.filter((r) => !r.half && !r.first);
  const openPair = pair.find((r) => r.id === open);

  const full = (r) => (
    <React.Fragment key={r.id}>
      <View onLayout={(e) => { ys.current[r.id] = e.nativeEvent.layout.y; }}>{pick(r)}</View>
      {open === r.id ? panel(r) : null}
    </React.Fragment>
  );

  return (
    <View>
      {first.map(full)}
      <View style={s.two} onLayout={(e) => { pair.forEach((r) => { ys.current[r.id] = e.nativeEvent.layout.y; }); }}>{pair.map((r) => pick(r, s.grow))}</View>
      {openPair ? panel(openPair) : null}
      {rest.map(full)}
    </View>
  );
}

// As medidas da folha do dia: os campos com fio (Field), as pílulas dos tipos (34, com 44 de toque), o − + de 40.
const s = StyleSheet.create({
  grow: { flex: 1, minWidth: 0 },
  two: { flexDirection: 'row', gap: SPACE.lg },
  lbl: { color: C.tabSub },
  panel: { paddingTop: SPACE.md, paddingBottom: SPACE.sm, gap: SPACE.xs },
  choice: { gap: SPACE.s, paddingBottom: SPACE.xs },
  choiceLbl: { paddingTop: SPACE.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.s, rowGap: SPACE.md },
  chip: { minHeight: 34, paddingHorizontal: SPACE.md, paddingVertical: SPACE.xs, borderRadius: RADIUS.pill, borderWidth: 1.5, borderColor: C.ink, justifyContent: 'center' },
  chipOn: { backgroundColor: C.ink },
  field: { paddingTop: SPACE.sm, paddingBottom: SPACE.md, borderBottomWidth: 1.5, borderBottomColor: CARD.rule, gap: SPACE.xxs },
  fieldRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  round: { width: 40, height: 40, borderRadius: RADIUS.pill, borderWidth: 1.5, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.4 },
  group: { color: C.tabSub, paddingTop: SPACE.sm },
  note: { color: C.tabSub, paddingTop: SPACE.sm },
});
