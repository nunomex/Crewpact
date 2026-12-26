// CrewPact · A FAIXA "SEM LIGAÇÃO". Só aparece sem rede: o que se escreve fica no telemóvel e segue quando ela volta (flushDuties no App, pelo NetInfo).
//
// ENVOLVE os ecrãs e dá-lhes lugar (2026-12-24). Antes era uma camada por cima: tapava o topo de cada ecrã e pintava de escuro a zona do relógio do
// iPhone, que de dia também é escuro. Agora fica por baixo do relógio e o conteúdo desce a altura dela. Cada ecrã já traz a sua margem do topo
// (insets.top); por isso o corpo sobe essa margem, e o que se lê começa mesmo por baixo da faixa, seja qual for o tamanho da letra.
import React, { useContext } from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from './Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CARD, PELE as P, TXT3, SPACE, RADIUS } from '../data/constants';
import Icon from './Icon';
import { AppContext } from '../data/appContext';
import { t } from '../data/i18n';

export default function OfflineBanner({ children }) {
  const ctx = useContext(AppContext);
  const insets = useSafeAreaInsets();
  const off = !!ctx && ctx.online === false;
  return (
    <View style={[s.root, { backgroundColor: CARD.auto.desk }]}>
      {off ? (
        <View pointerEvents="none" style={[s.wrap, { paddingTop: insets.top }]}>
          <View style={[s.pill, { backgroundColor: P.slab }]}>
            <Icon name="cloud" size={13} color={P.onSlab} />
            <Text style={[TXT3.cardSub, s.txt, { color: P.onSlab }]}>{t('common.offline', ctx.lang)}</Text>
          </View>
        </View>
      ) : null}
      <View style={[s.body, off && { marginTop: -insets.top }]}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  body: { flex: 1 },
  wrap: { zIndex: 1, alignItems: 'center', paddingHorizontal: SPACE.lg },   // acima do corpo, que lhe passa por baixo na margem do topo
  pill: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, borderRadius: RADIUS.pill, paddingHorizontal: SPACE.md, paddingVertical: SPACE.xs },
  txt: { flexShrink: 1, textAlign: 'center' },
});
