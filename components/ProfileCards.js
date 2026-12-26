// CrewPact · As peças do PERFIL — a A "tudo em lista" de design/perfil-7.html, com os cartões pequenos da 1 de design/perfil-8.html
// (escolhas do Nuno, 2026-12-23). O que vai em cada linha decide-o data/profileCards.js · profileBoard (golden test:profilecards); aqui só
// o desenho, na linguagem do Início 3.0. Imagens do Nuno: 3447 e 3448 (as listas por grupos) · 3432 (o valor à direita da linha) · 3442 e
// 3426 (os interruptores). Mobbin: Messenger e Timeleft (grupos de uma a quatro linhas, com o valor à direita).
// Linhas de 48 a 54 (o mínimo do dedo é 44) e ícones sem círculo: a primeira A tinha um cartão de 368 pontos.
import React from 'react';
import { View, TouchableOpacity, StyleSheet, Switch } from 'react-native';
import { Text } from './Text';
import Icon from './Icon';
import { CARD, PELE, TXT3, SPACE, RADIUS } from '../data/constants';

const C = CARD.auto;
const MAX = 1.3;   // letra grande: as linhas crescem até 130 %

// O sinal do mapa B: "!" laranja (olhar) · "✕" vermelho (parar).
const Sign = ({ stop, bg }) => (
  <View style={[s.sign, { backgroundColor: bg }]}><Text style={[TXT3.badge, { color: CARD.onCard }]} allowFontScaling={false}>{stop ? '✕' : '!'}</Text></View>
);

// ── O QUE PEDE AÇÃO, por cima de tudo: um documento a caducar ou já caducado, dinheiro por reclamar ──
export function ProfileHot({ hot, onPress }) {
  return (
    <TouchableOpacity style={[s.hot, { backgroundColor: hot.tone === 'stop' ? C.stop : C.alert }]} onPress={onPress} activeOpacity={0.85}
      accessibilityRole="button" accessibilityLabel={`${hot.title}. ${hot.sub}`}>
      <Sign stop={hot.tone === 'stop'} bg={CARD.dur} />
      <View style={s.flex}>
        <Text style={[TXT3.slimTitle, { color: CARD.onCard }]} maxFontSizeMultiplier={MAX}>{hot.title}</Text>
        <Text style={[TXT3.slimSub, { color: CARD.onCardSub }]} maxFontSizeMultiplier={MAX}>{hot.sub}</Text>
      </View>
      <Icon name="chevron" size={13} color={CARD.onCard} />
    </TouchableOpacity>
  );
}

// ── UM GRUPO: um cartão neutro com fios entre as linhas ──
export function ProfileGroup({ children }) {
  return <View style={s.group}>{React.Children.toArray(children).map((c, i) => <View key={c.key || i} style={i ? s.rule : null}>{c}</View>)}</View>;
}

// ── UMA LINHA que abre um sítio ── `action` = um botão à direita com o seu próprio toque (fora do da linha, para o VoiceOver o encontrar).
export function ProfileRow({ row, onPress, action }) {
  return (
    <View style={s.line}>
      <TouchableOpacity style={[s.row, row.sub ? null : s.one]} onPress={onPress} activeOpacity={0.6} accessibilityRole="button"
        accessibilityLabel={[row.title, row.sub, row.val].filter(Boolean).join(', ')}>
        <View style={s.icon}><Icon name={row.icon} size={18} color={C.ink} /></View>
        <View style={s.flex}>
          <Text style={[TXT3.slimTitle, { color: C.ink }]} maxFontSizeMultiplier={MAX}>{row.title}</Text>
          {row.sub ? <Text style={[TXT3.slimSub, { color: C.neutralSub }]} numberOfLines={2} maxFontSizeMultiplier={MAX}>{row.sub}</Text> : null}
        </View>
        {row.sign ? <Sign bg={C.alert} /> : null}
        {row.val ? <Text style={[TXT3.lineVal, { color: C.ink }]} numberOfLines={1} maxFontSizeMultiplier={MAX}>{row.val}</Text> : null}
        {action ? null : <Icon name="chevron" size={13} color={C.tabSub} />}
      </TouchableOpacity>
      {action ? (
        <TouchableOpacity style={s.action} onPress={action.onPress} hitSlop={{ top: SPACE.sm, bottom: SPACE.sm, left: SPACE.xs, right: SPACE.sm }} activeOpacity={0.7}
          accessibilityRole="button" accessibilityLabel={action.a11y}>
          <Text style={[TXT3.act, { color: C.ink }]} numberOfLines={1} maxFontSizeMultiplier={MAX}>{action.label}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

// ── UMA DEFINIÇÃO DA APP: o interruptor ou as duas línguas ficam na linha ──
const SetRow = ({ icon, title, children }) => (
  <View style={[s.row, s.one]}>
    <View style={s.icon}><Icon name={icon} size={18} color={C.ink} /></View>
    <Text style={[TXT3.slimTitle, s.flex, { color: C.ink }]} accessible={false} maxFontSizeMultiplier={MAX}>{title}</Text>
    {children}
  </View>
);
const Toggle = ({ on, onChange, label }) => (
  <Switch value={!!on} onValueChange={onChange} trackColor={{ true: PELE.toggle, false: C.round }} thumbColor={CARD.chip} ios_backgroundColor={C.round} accessibilityLabel={label} />
);
export function AppSettings({ l, lang, lockOn, onLock, remindersOn, onReminders, onLang, onGuides }) {
  return (
    <ProfileGroup>
      <SetRow icon="faceid" title="Face ID"><Toggle on={lockOn} onChange={onLock} label={l('Pedir o Face ID ao abrir a app', 'Ask for Face ID when opening the app')} /></SetRow>
      <SetRow icon="bell" title={l('Lembretes', 'Reminders')}><Toggle on={remindersOn} onChange={onReminders} label={l('Lembretes antes do report', 'Reminders before report')} /></SetRow>
      <SetRow icon="globe" title={l('Idioma', 'Language')}>
        <View style={s.seg} accessibilityRole="tablist">
          {[['pt', 'PT'], ['en', 'EN']].map(([k, t]) => {
            const on = lang === k;
            return (
              <TouchableOpacity key={k} onPress={() => onLang && onLang(k)} style={[s.segB, on ? { backgroundColor: C.ink } : null]} hitSlop={{ top: SPACE.sm, bottom: SPACE.sm, left: SPACE.xxs, right: SPACE.xxs }}
                accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={k === 'pt' ? 'Português' : 'English'}>
                <Text style={[TXT3.badge, { color: on ? C.sheet : C.soft }]} allowFontScaling={false}>{t}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </SetRow>
      <ProfileRow row={{ icon: 'bulb', title: l('Guias da app', 'App guides') }} onPress={onGuides} />
    </ProfileGroup>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  hot: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, borderRadius: RADIUS.xl, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.md },
  group: { backgroundColor: C.neutral, borderRadius: RADIUS.xl, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.xs },
  rule: { borderTopWidth: 1, borderTopColor: C.round },
  line: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md },
  row: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: SPACE.md, minHeight: 54, paddingVertical: SPACE.s },
  one: { minHeight: 48 },
  icon: { width: 24, alignItems: 'center' },
  sign: { width: 24, height: 24, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
  action: { minHeight: 34, justifyContent: 'center', paddingHorizontal: SPACE.lg, paddingVertical: SPACE.s, borderRadius: RADIUS.pill, backgroundColor: C.round },
  seg: { flexDirection: 'row', backgroundColor: C.round, borderRadius: RADIUS.pill, padding: SPACE.xxs },
  segB: { width: 40, height: 30, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
});
