// O MENU — peças soltas por cima da página: a B de design/menu-dobra-4.html, escolhida pelo Nuno a 2026-12-23 a partir do vídeo dele
// ("adoro o menu assim, com este motion"). Referências: o vídeo; as imagens 3412 (os círculos soltos) e 3416 (um só botão redondo de
// ação); no Mobbin, a cápsula com um círculo ao lado da Wabi e da Ladder. Substitui a barra N2 (2026-11-15; no git até 551e3c2).
//   • NAS ABAS: a cápsula com as quatro (a aberta numa pastilha da cor da secretária) e, à direita, o círculo de tinta do Simular;
//   • NUMA PÁGINA: a cápsula das abas encolhe até ser um círculo com o ícone da aba (tocar volta a ela) e, ao mesmo tempo, abre-se a da
//     página, com o ícone, o nome e uma linha; o círculo de tinta passa a ser a AÇÃO DESSE SÍTIO, com o nome escrito;
//   • NUMA PÁGINA SEM NADA PARA FAZER (as definições, a Família sem voos): o círculo sai e a cápsula do nome toma-lhe o lugar, até à
//     margem. Uma coisa por página: a ideia 1 de design/botao-menu-3.html, escolhida pelo Nuno a 2026-12-23;
//   • ONDE HÁ COISAS DIFERENTES PARA FAZER (os três papéis dos Relatórios): do círculo sobe uma lista que as diz pelo nome, a página
//     escurece e o círculo passa a "Fechar" (a ideia 2 do mesmo esboço; no Mobbin, a lista que sobe do botão redondo na Ladder).
// O que vai para onde, as medidas e os tempos: data/menuDock.js (golden test:menu). O que cada página diz de si: hooks/useMenuPage.js.
// Porque falharam as duas cápsulas de novembro (uma lia-se como mais um cartão, a outra estava apertada) e o que muda aqui: as peças são
// brancas com sombra, levantadas de um esbatimento da folha, e cada aba tem 72 pontos (o Simular saiu para um círculo à parte).
//
// O movimento (Reanimated, para não parar enquanto a página nova se monta): duas medidas da mesma dobra. `f` leva a curva das folhas do
// iPhone e manda nas larguras, nas posições e no que é das abas; `q` anda por igual no tempo e manda no que é da página. 300 ms a abrir, 240 a
// voltar; tocar a meio inverte a partir de onde está. Com os movimentos reduzidos as peças mudam logo de sítio e só a letra se esbate.
// Sem o desfoque do vídeo: na Expo Go não é garantido. A lista nasce do centro do círculo (90 % → 100 %, 220 ms, a sair em 144).
import React, { useContext, useEffect, useRef, useState } from 'react';
import { View, Pressable, StyleSheet, useWindowDimensions, AccessibilityInfo } from 'react-native';
import { Text } from './Text';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withDelay, interpolate, Extrapolation, Easing, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from './Icon';
import { MENU_MAX as MAX, SHEET, POP, run as go, Piece, Face, PageFace, MenuVeil, usePress } from './MenuPieces';
import { AppContext } from '../data/appContext';
import { PELE, CARD, TXT3, SPACE, RADIUS, SHADOW } from '../data/constants';
import { DOCK, MOVE, FADE, LIST, LIST_MOVE, TAB_ROOT, dock, listBox, menuBottom, menuOf } from '../data/menuDock';
import { t } from '../data/i18n';
import { select, tap } from '../data/haptics';
import { useMenuPages } from '../hooks/useMenuPage';
import useReduceMotion from '../hooks/useReduceMotion';
import useDark from '../hooks/useDark';

const ICON = { 'Início': 'home', 'Escala': 'cal', 'Estatísticas': 'stats', 'Perfil': 'user' };
const H = DOCK.h;
const TAB_H = H - 2 * DOCK.pad;
const ICON_DROP = 8;      // o ícone da aba desce para o centro do círculo quando o nome sai (metade do nome e da folga)
const MAX_LIST = 1.3;     // a lista não: as linhas crescem com a letra
const CLAMP = Extrapolation.CLAMP;
const DIM = 'rgba(10,10,8,0.42)';   // o mesmo das folhas (components/PeleSheet.js)
// O VoiceOver vai para onde a coisa apareceu (e volta ao botão quando a lista se fecha sem escolher).
const focusOn = (ref) => AccessibilityInfo.isScreenReaderEnabled().then((on) => { if (on && ref.current) AccessibilityInfo.sendAccessibilityEvent(ref.current, 'focus'); }).catch(() => {});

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

// A lista por cima do círculo: um disco com o ícone, o nome e uma linha. A de todos os dias fica em baixo, mais perto do polegar.
function MenuList({ box, items, C, disc, AL, grow, show, firstRef, onPick }) {
  const move = useAnimatedStyle(() => {
    const k = (1 - LIST.from) * (1 - grow.value);
    return { opacity: show.value, transform: [{ translateX: box.dx * k }, { translateY: box.dy * k }, { scale: 1 - k }] };
  }, [box.dx, box.dy]);
  return (
    <Animated.View style={[s.list, SHADOW.md, { right: box.right, bottom: box.bottom, width: box.width, backgroundColor: C.raised }, move]}>
      {items.map((x, i) => (
        <Pressable key={x.key} ref={i ? undefined : firstRef} onPress={() => onPick(x)} style={({ pressed }) => [s.item, pressed ? [s.itemOn, { backgroundColor: disc }] : null]}
          accessibilityRole="button" accessibilityLanguage={AL} accessibilityLabel={[x.title, x.sub].filter(Boolean).join(', ')}>
          <View style={[s.disc, { backgroundColor: disc }]}><Icon name={x.icon} size={20} color={C.ink} /></View>
          <View style={s.words}>
            <Text numberOfLines={1} maxFontSizeMultiplier={MAX_LIST} adjustsFontSizeToFit minimumFontScale={0.8} style={[TXT3.menu, { color: C.ink }]}>{x.title}</Text>
            {x.sub ? <Text maxFontSizeMultiplier={MAX_LIST} style={[TXT3.cardSub, { color: C.tabSub }]}>{x.sub}</Text> : null}
          </View>
        </Pressable>
      ))}
    </Animated.View>
  );
}

export default function TabBar({ state, navigation }) {
  const insets = useSafeAreaInsets();
  const { width: winW, height: winH } = useWindowDimensions();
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

  // A lista: 'up' aberta, 'out' a sair, null fora. Tocar a meio inverte a partir de onde está.
  const [phase, setPhase] = useState(null);
  const up = phase === 'up';
  const grow = useSharedValue(0), show = useSharedValue(0);
  const firstRef = useRef(null), roundRef = useRef(null), items = useRef([]);
  if (m.action && m.action.list) items.current = m.action.list;
  const listed = !!(m.action && m.action.list), pageId = m.page ? m.page.id : null;
  useEffect(() => {
    if (!phase) return undefined;
    const ms = up ? [LIST_MOVE.grow, LIST_MOVE.show] : [LIST_MOVE.shrink, LIST_MOVE.hide];
    go(grow, up || reduce ? 1 : 0, reduce ? 0 : ms[0], POP);
    go(show, up ? 1 : 0, reduce ? MOVE.calm : ms[1], Easing.linear);
    const id = setTimeout(() => { if (up) focusOn(firstRef); else setPhase(null); }, (reduce ? MOVE.calm : ms[0]) + 20);
    return () => clearTimeout(id);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setPhase((x) => (x === 'up' ? 'out' : x)); }, [pageId, listed]);   // a página mudou por baixo dela (uma notificação)
  const shut = () => { tap(); setPhase('out'); focusOn(roundRef); };
  const pick = (x) => { tap(); setPhase('out'); x.press(); };
  const dim = useAnimatedStyle(() => ({ opacity: show.value }));
  const pageIn = useAnimatedStyle(() => ({ opacity: interpolate(q.value, FADE.page, [0, 1], CLAMP) }));
  const face1 = useAnimatedStyle(() => ({ opacity: interpolate(own.value, FADE.out, [1, 0], CLAMP) }));
  const face2 = useAnimatedStyle(() => ({ opacity: interpolate(own.value, FADE.into, [0, 1], CLAMP) * interpolate(show.value, FADE.out, [1, 0], CLAMP) }));
  const face3 = useAnimatedStyle(() => ({ opacity: interpolate(show.value, FADE.into, [0, 1], CLAMP) }));

  const pL = usePress(reduce), pR = usePress(reduce);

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
  const run = () => {
    if (up) { shut(); return; }
    if (!m.action) { if (!folded && openSimulation) { tap(); openSimulation(); } return; }
    if (m.action.busy) return;
    tap();
    if (m.action.list) setPhase('up'); else m.action.press();
  };

  const bottom = menuBottom(insets.bottom), rest = bottom + H + SPACE.lg;
  const disc = night ? C.tabOn : C.neutral;
  const actLbl = up ? l('Fechar', 'Close') : m.action ? m.action.hint : l('Simular', 'Simulate');
  // Com a lista aberta o menu ocupa o ecrã todo: tocar fora fecha, e o VoiceOver só vê a lista e o "Fechar".
  return (
    <View style={[s.dock, { height: phase ? winH : rest }]} pointerEvents="box-none" accessibilityViewIsModal={up} onAccessibilityEscape={up ? shut : undefined}>
      <MenuVeil C={C} height={rest} />
      <Piece bg={C.raised} edge={edge} move={[{ bottom }, s.over, tabsMove]} press={pL.sv} accessibilityRole={folded ? undefined : 'tablist'} accessibilityElementsHidden={up}>
        {state.routes.map((r, i) => {
          const on = state.index === i, lbl = lblFor(r.name);
          return (
            <TabItem key={r.key} i={i} on={on} w={g.tab} f={f} C={C} thumb={thumb} lbl={lbl} back={l(`Voltar: ${lbl}`, `Back: ${lbl}`)} ic={ICON[r.name]}
              badge={r.name === 'Escala' && escPending} folded={folded} AL={AL} onPress={() => press(r, on)} onPressIn={pL.down} onPressOut={pL.up} />
          );
        })}
      </Piece>
      <Piece bg={C.raised} edge={edge} move={[{ bottom }, pageMove]} pointerEvents={folded ? 'auto' : 'none'} accessibilityElementsHidden={!folded || up} importantForAccessibility={folded && !up ? 'auto' : 'no-hide-descendants'}>
        {page ? (
          <Animated.View style={[s.page, { width: broad ? so.width : pg.width }, pageIn]} accessible accessibilityRole="header" accessibilityLanguage={AL} accessibilityLabel={[page.title, page.sub].filter(Boolean).join(', ')}>
            <PageFace icon={page.icon} title={page.title} sub={page.sub} C={C} disc={disc} />
          </Animated.View>
        ) : null}
      </Piece>
      {phase ? (
        <>
          <Animated.View style={[s.dim, { height: winH }, dim]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Pressable style={s.round} onPress={shut} /></Animated.View>
          <MenuList box={listBox(winW, bottom, items.current.length)} items={items.current} C={C} disc={disc} AL={AL} grow={grow} show={show} firstRef={firstRef} onPick={pick} />
        </>
      ) : null}
      <Piece bg={C.ink} move={[{ bottom, left: act.left, width: H }, s.front, actMove]} press={pR.sv} pointerEvents={solo ? 'none' : 'auto'} accessibilityElementsHidden={solo} importantForAccessibility={solo ? 'no-hide-descendants' : 'auto'}>
        <Pressable ref={roundRef} style={s.round} onPress={run} onPressIn={pR.down} onPressOut={pR.up}
          accessibilityRole="button" accessibilityLanguage={AL} accessibilityLabel={actLbl} accessibilityHint={m.action ? undefined : l('Abre a simulação', 'Opens the simulation')}
          accessibilityState={m.action ? { busy: m.action.busy, ...(listed ? { expanded: up } : {}) } : undefined}>
          <Face icon="gauge" label={l('Simular', 'Simulate')} ink={C.sheet} anim={face1} />
          {action ? <Face icon={action.icon} label={action.label} ink={C.sheet} anim={face2} /> : null}
          {phase ? <Face icon="close" label={l('Fechar', 'Close')} ink={C.sheet} anim={face3} /> : null}
        </Pressable>
      </Piece>
    </View>
  );
}

const s = StyleSheet.create({
  // Por cima da página (não em layout): o conteúdo desliza por baixo e acaba acima das peças (hooks/useTabBarSpace.js).
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  over: { zIndex: 1 },   // a cápsula das abas passa por cima da que nasce; a aba aberta, por cima das outras
  dim: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 2, backgroundColor: DIM },   // tapa a página e as cápsulas, não a lista nem o círculo
  front: { zIndex: 3 },
  list: { position: 'absolute', zIndex: 3, borderRadius: RADIUS.sheet, padding: LIST.pad },
  item: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, minHeight: LIST.row, paddingLeft: SPACE.s, paddingRight: SPACE.md, paddingVertical: SPACE.xs, borderRadius: RADIUS.xxl },
  itemOn: { transform: [{ scale: 0.98 }] },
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
});
