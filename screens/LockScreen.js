// A PORTA DA APP (2026-12-24) — a A "a app tapada" de design/bloqueio-3.html, escolhida pelo Nuno: o desenho do Início com os cartões
// fechados num monte, sempre igual (não diz nada da escala). O círculo do menu passa a "Abrir", no sítio onde o polegar já carrega, e ao
// abrir os cartões vão para os seus lugares. Imagens do Nuno: 3412 (os círculos soltos) e 3416 (um só botão redondo). Substitui a
// placa de tinta de novembro. UMA capa para três momentos, por cima de tudo (App.js decide qual, com data/lockDoor.js · doorOf):
//   • 'locked'  — pede o Face ID logo ao aparecer; cancelar não é falhar; por baixo não há nada da app montado;
//   • 'opening' — a app já está por baixo a montar-se; quando está pronta (`ready`) os cartões abrem-se e a capa sai;
//   • 'cover'   — a app no multitarefas: o mesmo desenho, sem se poder tocar. Uma folha aberta (Modal) fica por cima do que a app desenha:
//                 no iPhone, para a tapar também, a capa vai para a própria janela (FullWindowOverlay). Nos outros dois não há folhas.
// É uma fechadura LOCAL sobre a sessão (não faz login no servidor). A outra forma de abrir é components/LockProof.js.
//
// O movimento (Reanimated: a app monta-se por baixo ao mesmo tempo): os cartões andam 260 ms com a curva das folhas do iPhone; o título
// sai logo, e o fundo e o menu esbatem-se a partir de meio. Quem tira a capa é um relógio, não o fim da animação: se ela não correr, a app
// abre na mesma. Com os movimentos reduzidos, só se esbate.
import React, { useContext, useEffect, useRef, useState } from 'react';
import { View, Pressable, StyleSheet, AppState, Platform, useWindowDimensions } from 'react-native';
import { Text } from '../components/Text';
import { FullWindowOverlay } from 'react-native-screens';
import Animated, { useSharedValue, useAnimatedStyle, withDelay, withTiming, Easing, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '../components/Icon';
import LockProof from '../components/LockProof';
import { say } from '../components/Entrada';
import { Piece, Face, PageFace, MenuVeil, usePress, useShake, run, SHEET, POP } from '../components/MenuPieces';
import { AppContext } from '../data/appContext';
import { askOwner, readSensor, lastSensor } from '../data/biometrics';
import { lockWords, pile, OPEN } from '../data/lockDoor';
import { DOCK, dock, menuBottom } from '../data/menuDock';
import { CARD, TXT3, SPACE, RADIUS } from '../data/constants';
import { t } from '../data/i18n';
import { success, tap, warning } from '../data/haptics';
import useReduceMotion from '../hooks/useReduceMotion';
import useDark, { cardsFor } from '../hooks/useDark';

const TOP = 267;              // onde começa a folha do Início num dia de voo
const TINT = [0.26, 0.13, 0]; // o de trás é o mais escuro
const SWAP = 60;              // as palavras trocam-se a meio de um piscar de 120 ms
const SLOW = 500;             // a partir daqui diz-se que está a abrir

export default function LockScreen({ mode, ...rest }) {
  if (!mode) return null;
  const door = <Door mode={mode} {...rest} />;
  return mode === 'cover' && Platform.OS === 'ios' ? <FullWindowOverlay unstable_accessibilityContainerViewIsModal={false}>{door}</FullWindowOverlay> : door;
}

function PileCard({ c, i, open, bg }) {
  const move = useAnimatedStyle(() => ({ transform: [{ translateY: c.move * open.value }] }), [c.move]);
  return (
    <Animated.View style={[s.card, { top: c.top, height: c.h, backgroundColor: bg }, move]}>
      <View style={[s.fill, s.tint, { backgroundColor: `rgba(127,127,122,${TINT[i]})` }]} />
    </Animated.View>
  );
}

// A página da outra forma entra da direita, por cima da porta, e sai mais depressa do que entrou.
function Side({ on, reduce, onGone, children }) {
  const v = useSharedValue(0);
  useEffect(() => {
    run(v, on ? 1 : 0, on ? 260 : 180, POP);
    if (on) return undefined;
    const id = setTimeout(onGone, 200);
    return () => clearTimeout(id);
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
  const st = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ translateX: reduce ? 0 : 28 * (1 - v.value) }] }), [reduce]);
  return <Animated.View style={[s.fill, st]} pointerEvents={on ? 'auto' : 'none'} accessibilityViewIsModal={on}>{children}</Animated.View>;
}

function Door({ mode, lockOn, seen, ready, onOpen, onGone }) {
  const insets = useSafeAreaInsets();
  const { width: winW, height: winH } = useWindowDimensions();
  const { lang, user, logout } = useContext(AppContext);
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const AL = l('pt-PT', 'en-GB');
  const reduce = useReduceMotion();
  const night = useDark(), C = cardsFor(night);
  const locked = mode === 'locked', opening = mode === 'opening';
  const solid = locked || (opening && !ready);   // por baixo ainda não há nada: é a porta que se toca e que o VoiceOver lê

  const [sensor, setSensor] = useState(() => lastSensor(lang));
  useEffect(() => { let on = true; readSensor(lang).then((x) => { if (on) setSensor(x); }); return () => { on = false; }; }, [lang]);

  // ── Pedir o Face ID ──
  const [said, setSaid] = useState(null);      // o que a última tentativa disse (data/lockDoor.js · verdict)
  const [alt, setAlt] = useState(null);        // a página da outra forma: 'in' · 'out' · null
  const { style: shaken, shake } = useShake(reduce);
  const busy = useRef(false), back = useRef(false), again = useRef(false), alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);
  const ask = async () => {
    if (busy.current) return;
    if (AppState.currentState === 'background') { back.current = true; return; }   // pede-se quando a app voltar à frente
    busy.current = true; setSaid(null);
    const v = await askOwner(t('lock.prompt', lang), lang);
    busy.current = false;
    if (!alive.current || v === 'cancel') return;
    if (v === 'away') {   // não estava à frente: pede-se outra vez quando estiver (e, se já está, uma vez só, para não andar às voltas)
      if (AppState.currentState !== 'active') back.current = true;
      else if (!again.current) { again.current = true; setTimeout(() => { if (alive.current) latest.current(); }, 300); }
      return;
    }
    if (v === 'ok') { success(); onOpen(); return; }
    setSaid(v);
    const w = lockWords({ lockOn, said: v, sensor, lang });
    say(`${w.title}. ${w.sub}`);
    if (v !== 'none') { warning(); shake(); }
  };
  const latest = useRef(ask); latest.current = ask;
  const proving = useRef(false); proving.current = !!alt;
  useEffect(() => { if (locked && seen) latest.current(); }, [locked, seen]);   // só depois de o arranque sair da frente
  // Saiu da app com a porta fechada e voltou: pede outra vez (o pedido anterior morreu com a saída).
  useEffect(() => {
    if (!locked) return undefined;
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'background') { back.current = true; again.current = false; }
      else if (st === 'active' && back.current) { back.current = false; if (!proving.current) latest.current(); }
    });
    return () => sub.remove();
  }, [locked]);

  // Já desbloqueada, mas a app por baixo ainda não está pronta: ao fim de meio segundo diz-se (e fica dito até a capa sair).
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!opening) { setSlow(false); return undefined; }
    if (ready) return undefined;
    const id = setTimeout(() => { setSlow(true); const w = lockWords({ lockOn, sensor, lang, slow: true }); say(`${w.title}. ${w.sub}`); }, SLOW);
    return () => clearTimeout(id);
  }, [opening, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── As palavras: trocam-se com um piscar ──
  const words = lockWords({ lockOn, said, sensor, lang, slow });
  const [shown, setShown] = useState(words);
  const vis = useSharedValue(1);
  const text = `${words.title}|${words.sub}`;
  useEffect(() => {
    if (`${shown.title}|${shown.sub}` === text) return undefined;
    run(vis, 0, SWAP);
    const id = setTimeout(() => { setShown(words); run(vis, 1, SWAP); }, SWAP);
    return () => clearTimeout(id);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Abrir ──
  const open = useSharedValue(0), lay = useSharedValue(1), top = useSharedValue(1);
  const leaving = opening && ready;
  useEffect(() => {
    if (!leaving) { open.value = 0; lay.value = 1; top.value = 1; return undefined; }   // fechada, ou voltou a tapar a meio: inteira
    const wait = reduce ? SWAP : OPEN.wait, fade = reduce ? OPEN.calm : OPEN.fade;   // as palavras saem primeiro, para os dois títulos não se lerem um por cima do outro
    if (!reduce) run(open, 1, OPEN.move, SHEET);
    run(top, 0, reduce ? SWAP : OPEN.words);
    lay.value = withDelay(wait, withTiming(0, { duration: fade, easing: Easing.linear, reduceMotion: ReduceMotion.Never }), ReduceMotion.Never);
    const id = setTimeout(onGone, wait + fade + 40);
    return () => clearTimeout(id);
  }, [leaving]); // eslint-disable-line react-hooks/exhaustive-deps

  const layAt = useAnimatedStyle(() => ({ opacity: lay.value }));
  const topAt = useAnimatedStyle(() => ({ opacity: top.value * vis.value }));
  const inkAt = useAnimatedStyle(() => ({ opacity: top.value }));   // o cadeado e o que está escrito no menu saem logo, com o título
  const pL = usePress(reduce), pR = usePress(reduce);
  const g = dock(winW), bottom = menuBottom(insets.bottom);
  const edge = { borderWidth: StyleSheet.hairlineWidth, borderColor: CARD.rule };
  // já aberta, à espera da app: não se pede o Face ID outra vez
  const other = () => { if (!locked) return; tap(); setAlt('in'); };
  const round = () => { if (!locked) return; tap(); if (said === 'none') setAlt('in'); else latest.current(); };

  return (
    <View style={[s.fill, s.over]} pointerEvents={solid ? 'auto' : 'none'} accessibilityViewIsModal={solid}
      accessibilityElementsHidden={!solid} importantForAccessibility={solid ? 'yes' : 'no-hide-descendants'}>
      <Animated.View style={[s.fill, { backgroundColor: C.desk, paddingTop: insets.top }, layAt]}>
        <View style={s.top}>
          <Animated.View style={topAt}>
            <Animated.View style={[s.titleRow, shaken]}>
              <Text style={[TXT3.stateTitle, { color: C.ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={1.15}
                accessibilityRole="header" accessibilityLanguage={AL}>{shown.title}</Text>
            </Animated.View>
            <Text style={[TXT3.what, { color: C.soft }]} maxFontSizeMultiplier={1.3} accessibilityLanguage={AL}>{shown.sub}</Text>
          </Animated.View>
          <Animated.View style={[s.lock, { backgroundColor: C.round }, inkAt]}><Icon name="lock" size={34} color={C.ink} /></Animated.View>
        </View>
        <View style={[s.sheet, { backgroundColor: C.sheet }]}>
          {pile(winH - insets.top - TOP).map((c, i) => <PileCard key={i} c={c} i={i} open={open} bg={C.neutral} />)}
        </View>
      </Animated.View>
      {lockOn ? (
        <Animated.View style={[s.fill, layAt]} pointerEvents="box-none">
          <MenuVeil C={C} height={bottom + DOCK.h + SPACE.lg} />
          <Piece bg={C.raised} edge={edge} move={{ bottom, left: g.tabs.left, width: g.tabs.width }} press={pL.sv}>
            <Pressable style={s.flex} onPress={other} onPressIn={pL.down} onPressOut={pL.up} accessibilityRole="button" accessibilityLanguage={AL} accessibilityLabel={`${words.other.title}: ${words.other.sub}`}>
              <Animated.View style={[s.wayIn, inkAt]}><PageFace icon="mail" title={words.other.title} sub={words.other.sub} C={C} disc={night ? C.tabOn : C.neutral} /></Animated.View>
            </Pressable>
          </Piece>
          <Animated.View style={[s.fill, shaken]} pointerEvents="box-none">
            <Piece bg={C.ink} move={{ bottom, left: g.act.left, width: DOCK.h }} press={pR.sv}>
              <Pressable style={s.flex} onPress={round} onPressIn={pR.down} onPressOut={pR.up} accessibilityRole="button" accessibilityLanguage={AL} accessibilityLabel={words.say} accessibilityState={{ busy: slow }}>
                <Face icon={said === 'none' ? 'lock' : sensor.icon} label={words.act} ink={C.sheet} busy={slow} anim={inkAt} />
              </Pressable>
            </Piece>
          </Animated.View>
        </Animated.View>
      ) : null}
      {alt ? (
        <Side on={alt === 'in' && locked} reduce={reduce} onGone={() => setAlt(null)}>
          <LockProof email={user && user.email} lang={lang} onBack={() => setAlt('out')} onOpen={() => { success(); onOpen(); }} onLogout={logout} />
        </Side>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  fill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  over: { zIndex: 300 },   // acima da faixa "sem ligação" (200) e do aviso (100): ser o último a desenhar-se não chega
  flex: { flex: 1 },
  top: { height: TOP, paddingHorizontal: SPACE.lgPlus },
  // o título no mesmo sítio, ao ponto, do estado no Início (components/HomeCards.js · pills)
  titleRow: { flexDirection: 'row', alignItems: 'center', paddingTop: SPACE.sm, paddingBottom: SPACE.lg, minHeight: 44 + SPACE.sm + SPACE.lg },
  lock: { width: 76, height: 76, borderRadius: RADIUS.pill, marginTop: SPACE.lgPlus, alignItems: 'center', justifyContent: 'center' },
  sheet: { flex: 1, borderTopLeftRadius: RADIUS.sheet, borderTopRightRadius: RADIUS.sheet, overflow: 'hidden' },
  card: { position: 'absolute', left: SPACE.md, right: SPACE.md, borderRadius: RADIUS.xxl },
  tint: { borderRadius: RADIUS.xxl },
  wayIn: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, paddingLeft: SPACE.sm, paddingRight: SPACE.md },
});
