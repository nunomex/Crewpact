// O BALÃO DAS GUIAS — uma peça só para a app toda (regras aprovadas pelo Nuno a 2026-11-13; o piloto é a legenda da Escala,
// design/escala-legenda-3.html, J3). Um cartão escuro com uma seta que aponta para o sítio de que fala, o texto, "1 de 6",
// "Saltar" e "Seguinte" (no último, "Já percebi"; um balão sozinho não se numera). Quem o usa decide onde fica (position absolute: left + top ou bottom) e para
// onde aponta a seta (arrowX, a partir da esquerda do balão; above = o balão está por cima do sítio, a seta em baixo).
// Regras das guias: só onde há um sinal ou gesto que não se adivinha · no máximo 6 balões, sobre os dados verdadeiros · na 1.ª vez
// que o ecrã é usado com dados, um ecrã de cada vez · sempre "Saltar", e repete-se no próprio ecrã · o VoiceOver lê o balão
// (quem o usa anuncia o texto) · sem animação (nada a respeitar nos movimentos reduzidos) · os botões têm 44 de alvo, com 32 à vista.
// Tocar no balão não conta como tocar na página (o Início fecha-o ao primeiro toque fora dele).
import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Text } from './Text';
import { CARD, PELE, TXT, TXT3, SPACE, RADIUS, SHADOW } from '../data/constants';

// O balão é sempre escuro, de dia e de noite: a placa (`PELE.slab` — de dia a tinta, à noite um degrau acima da folha, para se
// destacar dela; N3, 2026-11-17), a letra branca, o botão branco com a tinta do dia.
const BG = PELE.slab, INK = CARD.day.ink, PAPER = CARD.day.sheet, SOFT = CARD.night.soft;
const ARROW = 14, HIT = 44, PILL = 32, MAX = 1.3;
export const GUIDE_W = 300;   // no Início; num ecrã estreito, a largura que houver
const stay = (e) => { if (e && e.stopPropagation) e.stopPropagation(); };

export default function GuideBubble({ text, step, total, onNext, onSkip, width, arrowX = SPACE.xl, above = false, style, l }) {
  const last = step >= total;
  return (
    <View style={[s.box, { width, backgroundColor: BG }, style]} accessibilityLiveRegion="polite" onTouchStart={stay}>
      <View style={[s.arrow, { left: Math.max(SPACE.md, Math.min(width - ARROW - SPACE.md, arrowX - ARROW / 2)), backgroundColor: BG }, above ? s.arrowDown : s.arrowUp]} pointerEvents="none" />
      <Text style={[TXT3.text, { color: PAPER }]} maxFontSizeMultiplier={MAX}>{text}</Text>
      <View style={s.bar}>
        <Text style={[TXT.caption, s.flex, { color: SOFT }]} allowFontScaling={false}>{total > 1 ? `${step} ${l('de', 'of')} ${total}` : ''}</Text>
        {!last ? (
          <TouchableOpacity onPress={onSkip} style={s.skip} accessibilityRole="button" accessibilityLabel={l('Saltar a guia', 'Skip the guide')}>
            <Text style={[TXT.label, { color: SOFT }]} maxFontSizeMultiplier={MAX}>{l('Saltar', 'Skip')}</Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity onPress={onNext} style={s.hit} activeOpacity={0.8} accessibilityRole="button">
          <View style={[s.next, { backgroundColor: PAPER }]}><Text style={[TXT.label, { color: INK }]} maxFontSizeMultiplier={MAX}>{last ? l('Já percebi', 'Got it') : l('Seguinte', 'Next')}</Text></View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  box: { position: 'absolute', borderRadius: RADIUS.lg, padding: SPACE.md, gap: SPACE.sm, zIndex: 10, ...SHADOW.md },
  arrow: { position: 'absolute', width: ARROW, height: ARROW, borderRadius: 2, transform: [{ rotate: '45deg' }] },
  arrowUp: { top: -ARROW / 2 + 1 },
  arrowDown: { bottom: -ARROW / 2 + 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: SPACE.xs, height: HIT, marginVertical: (PILL - HIT) / 2 },   // 44 de alvo sem mudar o desenho
  hit: { height: HIT, justifyContent: 'center' },
  skip: { height: HIT, minWidth: HIT, paddingHorizontal: SPACE.sm, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  next: { height: PILL, paddingHorizontal: SPACE.md, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
});
