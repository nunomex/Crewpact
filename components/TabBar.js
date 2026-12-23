// O MENU — peças soltas por cima da página: a B de design/menu-dobra-4.html, escolhida pelo Nuno a 2026-12-23 a partir do vídeo dele
// ("adoro o menu assim, com este motion"). Referências: o vídeo; as imagens 3412 (os círculos soltos) e 3416 (um só botão redondo de
// ação); no Mobbin, a cápsula com um círculo ao lado da Wabi e da Ladder. Substitui a barra N2 (2026-11-15; no git até 551e3c2).
//   • NAS ABAS: a cápsula com as quatro (a aberta numa pastilha da cor da secretária) e, à direita, o círculo de tinta do Simular;
//   • NUMA PÁGINA: a cápsula das abas encolhe até ser um círculo com o ícone da aba (tocar volta a ela) e, ao mesmo tempo, abre-se a da
//     página, com o ícone, o nome e uma linha; o círculo de tinta passa a ser a AÇÃO DESSE SÍTIO, com o nome escrito;
//   • NUMA PÁGINA SEM NADA PARA FAZER (as definições, a Família sem voos): o círculo sai e a cápsula do nome toma-lhe o lugar, até à
//     margem. Uma coisa por página: a ideia 1 de design/botao-menu-3.html, escolhida pelo Nuno a 2026-12-23.
// O que vai para onde, as medidas e os tempos: data/menuDock.js (golden test:menu). O que cada página diz de si: hooks/useMenuPage.js.
// Porque falharam as duas cápsulas de novembro (uma lia-se como mais um cartão, a outra estava apertada) e o que muda aqui: as peças são
// brancas com sombra, levantadas de um esbatimento da folha, e cada aba tem 72 pontos (o Simular saiu para um círculo à parte).
//
// O movimento (Reanimated, para não parar enquanto a página nova se monta): duas medidas da mesma dobra. `f` leva a curva das folhas do
// iPhone e manda nas larguras, nas posições e no que é das abas; `q` anda por igual no tempo e manda no que é da página. 300 ms a abrir, 240 a
// voltar; tocar a meio inverte a partir de onde está. Com os movimentos reduzidos as peças mudam logo de sítio e só a letra se esbate.
// Sem o desfoque do vídeo: na Expo Go não é garantido.
import React, { useContext, useEffect, useRef } from 'react';
import { View, Text, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withDelay, interpolate, Extrapolation, Easing, ReduceMotion } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from './Icon';
import { AppContext } from '../data/appContext';
import { PELE, CARD, TXT3, SPACE, RADIUS, SHADOW } from '../data/constants';
import { DOCK, MOVE, FADE, TAB_ROOT, dock, menuBottom, menuOf } from '../data/menuDock';
import { t } from '../data/i18n';
import { select, tap } from '../data/haptics';
import { useMenuPages } from '../hooks/useMenuPage';
import useReduceMotion from '../hooks/useReduceMotion';
import useDark from '../hooks/useDark';

const ICON = { 'Início': 'home', 'Escala': 'cal', 'Estatísticas': 'stats', 'Perfil': 'user' };
const H = DOCK.h;
const TAB_H = H - 2 * DOCK.pad;
const ICON_DROP = 8;      // o ícone da aba desce para o centro do círculo quando o nome sai (metade do nome e da folga)
const MAX = 1.2;          // a letra do sistema cresce até aqui: a peça tem altura fixa
const CLAMP = Extrapolation.CLAMP;
const go = (sv, to, ms, easing) => { sv.value = withTiming(to, { duration: ms, easing, reduceMotion: ReduceMotion.Never }); };
const SHEET = Easing.bezier(0.32, 0.72, 0, 1);

// Uma peça: por fora a sombra (que não pode ser cortada), por dentro a cápsula que corta o que lá vai.
function Piece({ bg, edge, move, press, children, ...rest }) {
  const st = useAnimatedStyle(() => ({ transform: [{ scale: press ? press.value : 1 }] }));
  return (
    <Animated.View style={[s.piece, SHADOW.sm, { backgroundColor: bg }, move, st]} {...rest}>
      <View style={[s.clip, edge]}>{children}</View>
    </Animated.View>
  );
}

// Uma aba dentro da cápsula. Ao dobrar, as outras saem para a esquerda e a aberta passa por cima delas, com a pastilha a tapá-las, até
// ficar só com o ícone ao centro do círculo.
function TabItem({ i, on, w, f, C, thumb, lbl, back, ic, badge, folded, AL, onPress, onPressIn, onPressOut }) {
  const box = useAnimatedStyle(() => {
    const open = DOCK.pad + i * w;
    const shut = on ? (H - w) / 2 : open * 0.35;
    return { opacity: on ? 1 : interpolate(f.value, FADE.tabs, [1, 0], CLAMP), transform: [{ translateX: open + (shut - open) * f.value }] };
  }, [i, on, w]);
  const mark = useAnimatedStyle(() => ({ opacity: on ? interpolate(f.value, FADE.mark, [1, 0], CLAMP) : 0 }), [on]);
  const icon = useAnimatedStyle(() => ({ transform: [{ translateY: on ? ICON_DROP * f.value : 0 }] }), [on]);
  const name = useAnimatedStyle(() => ({ opacity: on ? interpolate(f.value, FADE.label, [1, 0], CLAMP) : 1 }), [on]);
  const fg = on ? C.ink : C.tabSub;
  const hidden = folded && !on;
  return (
    <Animated.View style={[s.tab, { width: w }, on && s.over, box]} pointerEvents={hidden ? 'none' : 'auto'} accessibilityElementsHidden={hidden} importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}>
      <Animated.View style={[s.mark, { backgroundColor: thumb }, mark]} />
      <Pressable style={s.tabIn} onPress={onPress} onPressIn={folded ? onPressIn : undefined} onPressOut={folded ? onPressOut : undefined}
        accessibilityRole={folded ? 'button' : 'tab'} accessibilityState={folded ? undefined : { selected: on }} accessibilityLanguage={AL} accessibilityLabel={folded ? back : lbl}>
        <Animated.View style={icon}>
          <Icon name={ic} size={23} color={fg} />
          {badge ? <View style={[s.badge, { borderColor: C.raised }]} /> : null}
        </Animated.View>
        <Animated.View style={[s.name, name]}>
          <Text numberOfLines={1} maxFontSizeMultiplier={MAX} adjustsFontSizeToFit minimumFontScale={0.8} style={[TXT3.tab, s.lbl, { color: fg }]}>{lbl}</Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

// Uma das duas caras do círculo de tinta: o ícone e a palavra.
function Face({ icon, label, ink, anim }) {
  return (
    <Animated.View style={[s.face, anim]} pointerEvents="none">
      <Icon name={icon} size={20} color={ink} />
      <Text numberOfLines={1} maxFontSizeMultiplier={MAX} adjustsFontSizeToFit minimumFontScale={0.8} style={[TXT3.tab, s.lbl, { color: ink }]}>{label}</Text>
    </Animated.View>
  );
}

export default function TabBar({ state, navigation }) {
  const insets = useSafeAreaInsets();
  const { width: winW } = useWindowDimensions();
  const { lang, rosterChanges, openSimulation } = useContext(AppContext);
  const reduce = useReduceMotion();
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const AL = l('pt-PT', 'en-GB');   // a língua do VoiceOver = a da app (na Expo Go o iOS usava a voz inglesa)
  const night = useDark();
  const C = night ? CARD.night : CARD.day;
  const thumb = night ? C.tabOn : C.desk;
  const edge = { borderWidth: StyleSheet.hairlineWidth, borderColor: CARD.rule };

  const m = menuOf({ state, pages: useMenuPages(), lang });
  const folded = !!m.page;
  const g = dock(winW);
  // Ao fechar, a cápsula e o círculo saem com o que tinham dentro. `told`: a página aberta já disse se tem botão (antes disso, um
  // instante, o círculo fica como estava). Sem botão, o círculo sai com a palavra que tinha.
  const last = useRef({ page: null, action: null, solo: m.solo, broad: m.solo, own: 0 });
  const told = !folded || m.solo || !!m.action;
  if (m.page) last.current.page = m.page;
  if (m.action) last.current.action = m.action;
  if (told) last.current.solo = m.solo;
  if (told && folded) last.current.broad = m.solo;
  if (told && !m.solo) last.current.own = m.action ? 1 : 0;
  const { page, action, solo, broad, own: word } = last.current;

  const f = useSharedValue(folded ? 1 : 0);        // a forma (com a curva)
  const q = useSharedValue(folded ? 1 : 0);        // o tempo (por igual)
  const own = useSharedValue(word);                // a palavra do círculo: 0 = Simular, 1 = a ação da página
  const gone = useSharedValue(solo ? 1 : 0);       // o círculo: 0 = está lá, 1 = saiu
  const wide = useSharedValue(broad ? 1 : 0);      // a cápsula da página: 0 = até ao círculo, 1 = até à margem
  useEffect(() => {
    const to = folded ? 1 : 0, ms = folded ? MOVE.open : MOVE.close;
    go(f, to, reduce ? 0 : ms, SHEET);
    go(q, to, reduce ? MOVE.calm : ms, Easing.linear);
  }, [folded, reduce]); // eslint-disable-line react-hooks/exhaustive-deps
  const away = useRef(solo), open = useRef(folded);
  useEffect(() => {
    if (away.current) own.value = word;            // estava fora: volta já com a palavra nova
    else go(own, word, reduce ? MOVE.calm : word ? MOVE.open : MOVE.close, Easing.linear);
  }, [word, reduce]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const ms = solo ? MOVE.open : MOVE.close, [a, b] = solo ? FADE.gone : FADE.back;
    away.current = solo;
    gone.value = withDelay(reduce ? 0 : a * ms, withTiming(solo ? 1 : 0, { duration: reduce ? MOVE.calm : (b - a) * ms, easing: Easing.linear, reduceMotion: ReduceMotion.Never }), ReduceMotion.Never);
  }, [solo, reduce]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!folded || !told) { open.current = folded && open.current; return; }
    if (!open.current || reduce) wide.value = broad ? 1 : 0;   // a abrir, a cápsula ainda é um círculo: a largura final não se nota
    else go(wide, broad ? 1 : 0, broad ? MOVE.open : MOVE.close, SHEET);
    open.current = true;
  }, [folded, told, broad, reduce]); // eslint-disable-line react-hooks/exhaustive-deps

  const { tabs, act, page: pg, solo: so } = g;
  const tabsMove = useAnimatedStyle(() => ({ left: tabs.left, width: tabs.width + (H - tabs.width) * f.value }), [tabs.left, tabs.width]);
  const pageMove = useAnimatedStyle(() => ({
    left: act.left + (pg.left - act.left) * f.value, width: H + (pg.width + (so.width - pg.width) * wide.value - H) * f.value,
    opacity: interpolate(q.value, FADE.shell, [0, 1], CLAMP),
  }), [act.left, pg.left, pg.width, so.width]);
  const actMove = useAnimatedStyle(() => ({ opacity: 1 - gone.value }));
  const pageIn = useAnimatedStyle(() => ({ opacity: interpolate(q.value, FADE.page, [0, 1], CLAMP) }));
  const face1 = useAnimatedStyle(() => ({ opacity: interpolate(own.value, FADE.out, [1, 0], CLAMP) }));
  const face2 = useAnimatedStyle(() => ({ opacity: interpolate(own.value, FADE.into, [0, 1], CLAMP) }));

  // Os redondos encolhem um pouco ao toque.
  const pressL = useSharedValue(1), pressR = useSharedValue(1);
  const down = (sv) => { if (!reduce) go(sv, 0.96, 120, Easing.out(Easing.cubic)); };
  const up = (sv) => { if (!reduce) go(sv, 1, 160, Easing.out(Easing.cubic)); };

  // Rótulos reais (a rota fica, o rótulo traduz): Estatísticas mostra Números.
  const lblFor = (name) => name === 'Estatísticas' ? l('Números', 'Numbers')
    : t(`tab.${name === 'Início' ? 'home' : name === 'Escala' ? 'schedule' : 'profile'}`, lang);
  const escPending = !!(rosterChanges && rosterChanges.counts && rosterChanges.counts.total);

  // Tocar na aba aberta volta à raiz dela (a pilha ouve o `tabPress`); é isso que o círculo faz. Se a página foi aberta de fora e está
  // sozinha na aba, não há para onde recuar: abre-se a raiz.
  const press = (route, on) => {
    const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (e.defaultPrevented) return;
    if (!on) { select(); navigation.navigate(route.name); return; }
    if (!folded) return;
    select();
    const st = route.state;
    if (!st || !st.index) navigation.navigate(route.name, { screen: TAB_ROOT[route.name] });
  };
  const run = () => { if (m.action) { tap(); m.action.press(); } else if (!folded && openSimulation) { tap(); openSimulation(); } };

  const bottom = menuBottom(insets.bottom);
  const actLbl = m.action ? m.action.hint : l('Simular', 'Simulate');
  return (
    <View style={[s.dock, { height: bottom + H + SPACE.lg }]} pointerEvents="box-none">
      <LinearGradient colors={[`${C.sheet}00`, `${C.sheet}F5`, C.sheet]} locations={[0, 0.3, 0.5]} style={s.veil} pointerEvents="none" />
      <Piece bg={C.raised} edge={edge} move={[{ bottom }, s.over, tabsMove]} press={pressL} accessibilityRole={folded ? undefined : 'tablist'}>
        {state.routes.map((r, i) => {
          const on = state.index === i, lbl = lblFor(r.name);
          return (
            <TabItem key={r.key} i={i} on={on} w={g.tab} f={f} C={C} thumb={thumb} lbl={lbl} back={l(`Voltar: ${lbl}`, `Back: ${lbl}`)} ic={ICON[r.name]}
              badge={r.name === 'Escala' && escPending} folded={folded} AL={AL} onPress={() => press(r, on)} onPressIn={() => down(pressL)} onPressOut={() => up(pressL)} />
          );
        })}
      </Piece>
      <Piece bg={C.raised} edge={edge} move={[{ bottom }, pageMove]} pointerEvents={folded ? 'auto' : 'none'} accessibilityElementsHidden={!folded} importantForAccessibility={folded ? 'auto' : 'no-hide-descendants'}>
        {page ? (
          <Animated.View style={[s.page, { width: broad ? so.width : pg.width }, pageIn]} accessible accessibilityRole="header" accessibilityLanguage={AL} accessibilityLabel={[page.title, page.sub].filter(Boolean).join(', ')}>
            <View style={[s.disc, { backgroundColor: night ? C.tabOn : C.neutral }]}><Icon name={page.icon} size={21} color={C.ink} /></View>
            <View style={s.words}>
              <Text numberOfLines={1} maxFontSizeMultiplier={MAX} adjustsFontSizeToFit minimumFontScale={0.8} style={[TXT3.menu, { color: C.ink }]}>{page.title}</Text>
              {page.sub ? <Text numberOfLines={1} maxFontSizeMultiplier={MAX} adjustsFontSizeToFit minimumFontScale={0.85} style={[TXT3.cardSub, { color: C.tabSub }]}>{page.sub}</Text> : null}
            </View>
          </Animated.View>
        ) : null}
      </Piece>
      <Piece bg={C.ink} move={[{ bottom, left: act.left, width: H }, actMove]} press={pressR} pointerEvents={solo ? 'none' : 'auto'} accessibilityElementsHidden={solo} importantForAccessibility={solo ? 'no-hide-descendants' : 'auto'}>
        <Pressable style={s.round} onPress={run} onPressIn={() => down(pressR)} onPressOut={() => up(pressR)}
          accessibilityRole="button" accessibilityLanguage={AL} accessibilityLabel={actLbl} accessibilityHint={m.action ? undefined : l('Abre a simulação', 'Opens the simulation')}>
          <Face icon="gauge" label={l('Simular', 'Simulate')} ink={C.sheet} anim={face1} />
          {action ? <Face icon={action.icon} label={action.label} ink={C.sheet} anim={face2} /> : null}
        </Pressable>
      </Piece>
    </View>
  );
}

const s = StyleSheet.create({
  // Por cima da página (não em layout): o conteúdo desliza por baixo e acaba acima das peças (hooks/useTabBarSpace.js).
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  veil: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  piece: { position: 'absolute', height: H, borderRadius: RADIUS.pill },
  over: { zIndex: 1 },   // a cápsula das abas passa por cima da que nasce; a aba aberta, por cima das outras
  clip: { flex: 1, borderRadius: RADIUS.pill, overflow: 'hidden' },
  tab: { position: 'absolute', top: DOCK.pad, left: 0, height: TAB_H },
  mark: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: RADIUS.pill },
  tabIn: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  name: { alignSelf: 'stretch' },
  lbl: { alignSelf: 'stretch', textAlign: 'center', paddingHorizontal: SPACE.xs, marginTop: SPACE.xxs },
  badge: { position: 'absolute', top: -SPACE.xxs, right: -SPACE.s, width: 8, height: 8, borderRadius: RADIUS.pill, backgroundColor: PELE.warn, borderWidth: 1.5 },
  page: { position: 'absolute', left: 0, top: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, paddingLeft: SPACE.sm, paddingRight: SPACE.md },
  disc: { width: 44, height: 44, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1, minWidth: 0 },
  round: { flex: 1 },
  face: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
});
