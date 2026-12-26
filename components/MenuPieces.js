// CrewPact · AS PEÇAS DO MENU (2026-12-24) — a cápsula, a cara do círculo, o nome da página e o véu da folha. Uma só fonte para o menu
// (components/TabBar.js) e para a porta da app (screens/LockScreen.js), onde o mesmo círculo diz "Abrir": é por estarem no mesmo sítio
// ao ponto que a porta se abre sem nada saltar. As medidas são as de data/menuDock.js.
import React from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { Text } from './Text';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withSequence, Easing, ReduceMotion } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from './Icon';
import { DOCK } from '../data/menuDock';
import { TXT3, SPACE, RADIUS, SHADOW } from '../data/constants';

export const MENU_MAX = 1.2;          // a letra do sistema cresce até aqui: a peça tem altura fixa
export const SHEET = Easing.bezier(0.32, 0.72, 0, 1);   // a curva das folhas do iPhone
export const POP = Easing.bezier(0.23, 1, 0.32, 1);     // o que nasce de um toque
// Leva um valor até lá. Os movimentos reduzidos decide-os quem chama (muda o que se mexe, não só o tempo).
export const run = (sv, to, ms, easing = Easing.linear) => { sv.value = withTiming(to, { duration: ms, easing, reduceMotion: ReduceMotion.Never }); };

// Uma peça: por fora a sombra (que não pode ser cortada), por dentro a cápsula que corta o que lá vai.
export function Piece({ bg, edge, move, press, children, ...rest }) {
  const st = useAnimatedStyle(() => ({ transform: [{ scale: press ? press.value : 1 }] }));
  return (
    <Animated.View style={[s.piece, SHADOW.sm, { backgroundColor: bg }, move, st]} {...rest}>
      <View style={[s.clip, edge]}>{children}</View>
    </Animated.View>
  );
}

// Uma cara do círculo de tinta: o ícone e a palavra. `busy`: a roda no lugar do ícone.
export function Face({ icon, label, ink, anim, busy = false }) {
  return (
    <Animated.View style={[s.face, anim]} pointerEvents="none">
      {busy ? <ActivityIndicator size="small" color={ink} /> : <Icon name={icon} size={20} color={ink} />}
      <Text numberOfLines={1} maxFontSizeMultiplier={MENU_MAX} adjustsFontSizeToFit minimumFontScale={0.8} style={[TXT3.tab, s.lbl, { color: ink }]}>{label}</Text>
    </Animated.View>
  );
}

// O disco com o ícone, o nome e uma linha: o que está na cápsula de uma página.
export function PageFace({ icon, title, sub, C, disc }) {
  return (
    <>
      <View style={[s.disc, { backgroundColor: disc }]}><Icon name={icon} size={21} color={C.ink} /></View>
      <View style={s.words}>
        <Text numberOfLines={1} maxFontSizeMultiplier={MENU_MAX} adjustsFontSizeToFit minimumFontScale={0.8} style={[TXT3.menu, { color: C.ink }]}>{title}</Text>
        {sub ? <Text numberOfLines={1} maxFontSizeMultiplier={MENU_MAX} adjustsFontSizeToFit minimumFontScale={0.85} style={[TXT3.cardSub, { color: C.tabSub }]}>{sub}</Text> : null}
      </View>
    </>
  );
}

// A folha esbate-se por trás das peças.
export function MenuVeil({ C, height }) {
  return <LinearGradient colors={[`${C.sheet}00`, `${C.sheet}F5`, C.sheet]} locations={[0, 0.3, 0.5]} style={[s.veil, { height }]} pointerEvents="none" />;
}

// Os redondos encolhem um pouco ao toque.
export function usePress(reduce) {
  const sv = useSharedValue(1);
  return {
    sv,
    down: () => { if (!reduce) run(sv, 0.96, 120, Easing.out(Easing.cubic)); },
    up: () => { if (!reduce) run(sv, 1, 160, Easing.out(Easing.cubic)); },
  };
}

// Abanar: só quando algo falhou mesmo. Com os movimentos reduzidos não mexe (fica a vibração e a frase).
export function useShake(reduce) {
  const x = useSharedValue(0);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const step = (to, ms) => withTiming(to, { duration: ms, easing: Easing.inOut(Easing.quad), reduceMotion: ReduceMotion.Never });
  const shake = () => { if (!reduce) x.value = withSequence(ReduceMotion.Never, step(8, 55), step(-8, 55), step(5, 45), step(0, 40)); };
  return { style, shake };
}

const s = StyleSheet.create({
  piece: { position: 'absolute', height: DOCK.h, borderRadius: RADIUS.pill },
  clip: { flex: 1, borderRadius: RADIUS.pill, overflow: 'hidden' },
  veil: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  face: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  lbl: { alignSelf: 'stretch', textAlign: 'center', paddingHorizontal: SPACE.xs, marginTop: SPACE.xxs },
  disc: { width: 44, height: 44, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1, minWidth: 0 },
});
