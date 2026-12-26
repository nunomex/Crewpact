// CrewPact · Cabeçalho canónico de folhas e páginas modais (Design System 2.0, 2026-11-02).
//
// Rótulo (ponto + eyebrow) · título condensado · "Fechar" escrito à direita. Opcional: ‹ à esquerda (passos)
// e um nó extra antes do "Fechar" (`right`). O ✕ redondo passou a "Fechar" escrito em 2026-11-13 (esboço
// design/janelas-c.html, C1: o Nuno gostou do botão "Fechar assim escrito" — vai para todas as janelas da app). Substitui o cabeçalho que estava copiado à mão em 6 janelas
// (título 28/30/32, uma com a letra do corpo; ponto vermelho ou amarelo; ✕ 34 ou 36).
//
//   <SheetHeader eyebrow="Escala · Importar" title="Confirmar import" onClose={onClose}
//                closeLabel={t('common.close', lang)} />
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from './Text';
import IconButton from './IconButton';
import PillButton from './PillButton';
import Eyebrow from './Eyebrow';
import { PELE, TXT, TXT3, CARD, SPACE } from '../data/constants';

// O título cresce com a letra do sistema até 130 % (como os cartões) e parte em duas linhas; antes não crescia (allowFontScaling
// desligado desde as janelas C1) — a revisão da regra 9, 2026-11-16.
const MAX_SCALE = 1.3;

export default function SheetHeader({
  eyebrow, title, onClose, onBack,
  closeLabel = 'Fechar', backLabel = 'Voltar',
  dot = 'yellow',            // 'yellow' (marca) · 'red' (alerta) · null (sem ponto)
  right = null, style,
  sub = null,                // (card) uma linha por baixo do título: "até agora, 10 jan 2027" (as Validades, 2026-12-23)
  titleLines = 2,            // (card) o nome de um hotel pode precisar de três: é ele que se procura na porta (2026-12-23)
  card = false,              // janelas da direção 3.0 (C1, 2026-11-13): sem rótulo, título grande (TXT3.month) e a tinta da folha branca
}) {
  if (card) {
    return (
      <View style={[s.head, s.headCard, style]}>
        {onBack ? <IconButton icon="back" onPress={onBack} label={backLabel} style={[s.back, { backgroundColor: CARD.auto.round }]} /> : null}
        <View style={s.titleBox}>
          <Text style={[TXT3.month, s.titleCard]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={titleLines} accessibilityRole="header">{title}</Text>
          {sub ? <Text style={[TXT3.cardSub, s.subCard]} maxFontSizeMultiplier={MAX_SCALE}>{sub}</Text> : null}
        </View>
        {right}
        {onClose ? <PillButton label={closeLabel} onPress={onClose} ink={CARD.auto.ink} /> : null}
      </View>
    );
  }
  return (
    <View style={[s.head, style]}>
      {onBack ? <IconButton icon="back" onPress={onBack} label={backLabel} style={s.back} /> : null}
      <View style={s.mid}>
        {eyebrow ? (
          <View style={s.eyeRow}>
            {dot ? <View style={[s.dot, { backgroundColor: PELE[dot] }]} /> : null}
            <Eyebrow numberOfLines={1}>{eyebrow}</Eyebrow>
          </View>
        ) : null}
        {title ? <Text style={s.h1} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={2} accessibilityRole="header">{title}</Text> : null}
      </View>
      {right}
      {onClose ? <PillButton label={closeLabel} onPress={onClose} ink={PELE.ink} /> : null}
    </View>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACE.md, paddingHorizontal: SPACE.xl, paddingTop: SPACE.s, paddingBottom: SPACE.md },
  back: { marginRight: SPACE.xs },
  headCard: { alignItems: 'center', paddingHorizontal: SPACE.lgPlus, paddingTop: SPACE.sm, paddingBottom: SPACE.md },
  titleBox: { flex: 1, minWidth: 0 },
  titleCard: { color: CARD.auto.ink },
  subCard: { color: CARD.auto.tabSub },
  mid: { flex: 1, minHeight: 36, justifyContent: 'center' },
  eyeRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, marginBottom: SPACE.xs },
  dot: { width: 7, height: 7, borderRadius: 99 },
  h1: { ...TXT.titleLg, color: PELE.ink },
});
