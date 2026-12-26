// CrewPact · A ENTRADA no aspeto do Início (2026-12-23) — a opção B de design/primeira-vez.html com o desenho da "ideia" de
// design/opiniao-cartoes.html (secção 3), escolhidas pelo Nuno: o mesmo fundo, a mesma letra e os mesmos campos da app, no lugar da
// placa de tinta (components/Porta.js, que fica para o bloqueio, o Face ID, a reativação e "Mudar de companhia" até à vez deles).
//
//   fila de cima: "CrewPact", ‹ ou uma ação escrita à esquerda · uma pílula de contorno à direita ("Exemplo", "3 de 3")
//   título 34 (o do estado no Início) e uma explicação, sobre o fundo · a folha branca de raio 32 com o passo · UMA ação no fundo
//   Com o teclado aberto o título encolhe e a ação sobe.
//
//   <Entrada onBack={…} pill="3 de 3" title="Confirma quem és" sub="…" footer={o botão largo} stepKey="who" slide={slide}>…</Entrada>
//   slide  = o estilo da passagem entre passos (useSlide), igual no título e na folha.
import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, Keyboard, ScrollView, Animated, Easing, AccessibilityInfo } from 'react-native';
import { Text } from './Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import IconButton from './IconButton';
import { CARD, TXT3, SPACE, RADIUS } from '../data/constants';
import useReduceMotion from '../hooks/useReduceMotion';

const C = CARD.auto;
const MAX = 1.3;
// O VoiceOver não dá por um passo que troca nem por um aviso que aparece: diz-se em voz alta, à vez.
export const say = (text) => { if (AccessibilityInfo.announceForAccessibilityWithOptions) AccessibilityInfo.announceForAccessibilityWithOptions(text, { queue: true }); else AccessibilityInfo.announceForAccessibility?.(text); };

export default function Entrada({ left = null, onBack, backLabel = 'Voltar', pill = null, title, sub = null, footer = null, stepKey, slide = null, children }) {
  const insets = useSafeAreaInsets();
  const kb = useKeyboardOpen();
  const scrollRef = useRef(null);
  const shownStep = useRef(stepKey);
  useEffect(() => {
    if (shownStep.current === stepKey) return;
    shownStep.current = stepKey;
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    say(title);
  }, [stepKey]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar style="auto" />
      <View style={s.head}>
        {onBack ? <IconButton icon="back" onPress={onBack} label={backLabel} style={s.back} />
          : left || <Text style={s.brand} allowFontScaling={false} accessibilityLabel="CrewPact">CrewPact</Text>}
        {pill ? <View style={s.pill}><Text style={[TXT3.pill, { color: C.ink }]} allowFontScaling={false}>{pill}</Text></View> : null}
      </View>
      <Animated.View style={[s.top, kb ? s.topKb : null, slide]}>
        <Text style={[kb ? TXT3.month : TXT3.stateTitle, { color: C.ink }]} maxFontSizeMultiplier={1.15} accessibilityRole="header">{title}</Text>
        {sub ? <Text style={[TXT3.line, { color: C.soft }]} maxFontSizeMultiplier={MAX}>{sub}</Text> : null}
      </Animated.View>
      <KeyboardAvoidingView style={s.sheet} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scrollRef} style={s.flex} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" showsVerticalScrollIndicator={false}>
          <Animated.View style={slide}>{children}</Animated.View>
        </ScrollView>
        {footer ? <View style={[s.footer, { paddingBottom: kb ? SPACE.md : Math.max(insets.bottom, SPACE.md) }]}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </View>
  );
}

export function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const a = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setOpen(true));
    const b = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setOpen(false));
    return () => { a.remove(); b.remove(); };
  }, []);
  return open;
}

// A passagem entre passos: avançar sai para a esquerda, voltar para a direita (sai 130 ms, entra 200 ms). Pelo JS de propósito: com o
// driver nativo o conteúdo ficou preso fora do sítio (iPhone, 2026-11-02). Movimentos reduzidos: troca direta.
// Uma passagem pedida a meio de outra (a leitura do calendário acabou depressa) espera que ela acabe e troca logo: nunca se perde.
export function useSlide() {
  const reduce = useReduceMotion();
  const v = useRef(new Animated.Value(0)).current;
  const moving = useRef(false);
  const next = useRef(null);
  const slide = useRef({
    transform: [{ translateX: v.interpolate({ inputRange: [-1, 0, 1], outputRange: [-28, 0, 28] }) }],
    opacity: v.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] }),
  }).current;
  const go = (apply, forward = true) => {
    if (moving.current) { next.current = apply; return; }
    if (reduce) { apply(); return; }
    moving.current = true;
    Animated.timing(v, { toValue: forward ? -1 : 1, duration: 130, easing: Easing.in(Easing.cubic), useNativeDriver: false }).start(() => {
      apply();
      v.setValue(forward ? 1 : -1);
      Animated.timing(v, { toValue: 0, duration: 200, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(() => {
        v.setValue(0); moving.current = false;
        const late = next.current; next.current = null;
        if (late) late();
      });
    });
  };
  return { slide, go, reduce };
}

// O que se recolhe com o teclado aberto (o cartão de exemplo): a altura fecha com ele, em vez de saltar.
export function Folds({ open, style, children }) {
  const reduce = useReduceMotion();
  const [h, setH] = useState(0);
  const v = useRef(new Animated.Value(open ? 1 : 0)).current;
  useEffect(() => {
    if (reduce) { v.setValue(open ? 1 : 0); return; }
    Animated.timing(v, { toValue: open ? 1 : 0, duration: 250, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start();
  }, [open, reduce]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Animated.View style={[s.folds, style, h ? { height: v.interpolate({ inputRange: [0, 1], outputRange: [0, h] }), opacity: v } : null]}
      accessibilityElementsHidden={!open} importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}>
      <View style={s.foldsIn} onLayout={(e) => setH(Math.ceil(e.nativeEvent.layout.height))}>{children}</View>
    </Animated.View>
  );
}

// Os textos dos passos (uma só fonte): ligação sublinhada, nota, erro.
export const entradaTxt = StyleSheet.create({
  link: { ...TXT3.lineVal, color: C.ink, textDecorationLine: 'underline' },
  note: { ...TXT3.text, color: C.tabSub },
  strong: { fontFamily: TXT3.lineVal.fontFamily, color: C.ink },
  err: { ...TXT3.text, color: C.ink },
  section: { ...TXT3.slimTitle, color: C.ink, paddingTop: SPACE.lg, paddingBottom: SPACE.xs },
});

// Um erro ou um aviso dentro do passo: o ponto vermelho (falhou) ou laranja (olha) e a frase, lida logo pelo leitor de ecrã.
export function StepNote({ tone = 'alert', children, style }) {
  useEffect(() => { if (Platform.OS === 'ios' && typeof children === 'string') say(children); }, [children]);
  return (
    <View style={[s.noteRow, style]} accessible accessibilityLiveRegion="polite" accessibilityRole="alert">
      <View style={[s.noteMark, { backgroundColor: tone === 'stop' ? C.stop : C.alert }]}>
        <Text style={[TXT3.badge, { color: CARD.badgeFg }]} allowFontScaling={false}>{tone === 'stop' ? '✕' : '!'}</Text>
      </View>
      <Text style={[entradaTxt.err, s.flex]} maxFontSizeMultiplier={MAX}>{children}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.desk },
  flex: { flex: 1 },
  head: { minHeight: 52, paddingHorizontal: SPACE.lgPlus, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACE.md },
  back: { backgroundColor: C.round },
  brand: { ...TXT3.slimTitle, color: C.ink },
  pill: { height: 32, paddingHorizontal: SPACE.md, borderRadius: RADIUS.pill, borderWidth: 1.5, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  top: { paddingHorizontal: SPACE.lgPlus, paddingTop: SPACE.xs, paddingBottom: SPACE.lgPlus, gap: SPACE.sm },
  topKb: { paddingBottom: SPACE.md, gap: SPACE.xs },
  sheet: { flex: 1, backgroundColor: C.sheet, borderTopLeftRadius: RADIUS.sheet, borderTopRightRadius: RADIUS.sheet, overflow: 'hidden' },
  content: { flexGrow: 1, paddingHorizontal: SPACE.lgPlus, paddingTop: SPACE.lgPlus, paddingBottom: SPACE.lg },
  footer: { paddingHorizontal: SPACE.lgPlus, paddingTop: SPACE.sm, gap: SPACE.md, backgroundColor: C.sheet },
  folds: { overflow: 'hidden' },
  foldsIn: { flexShrink: 0 },
  noteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACE.sm, paddingVertical: SPACE.sm },
  noteMark: { width: 20, height: 20, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
});
