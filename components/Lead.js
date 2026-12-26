// CrewPact · A FRASE QUE EXPLICA UMA PÁGINA, por baixo do título. O topo não desliza: com a letra muito grande do iPhone (acima de
// 1,4×, onde o texto de leitura continua a crescer até 2×), a frase enchia o ecrã e tapava o conteúdo. Aí passa para o princípio da
// folha, que desliza. Cada página põe-na nos dois sítios, e só um a mostra:
//   <Lead text style />   no topo        <Lead sheet text style />   a primeira coisa dentro do ScrollView
import React from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { Text, FONT_MAX } from './Text';
import { CARD, TXT3, SPACE } from '../data/constants';

export default function Lead({ text, sheet = false, style = TXT3.what }) {
  const big = useWindowDimensions().fontScale > FONT_MAX;
  if (!text || big !== sheet) return null;
  return <Text read style={[style, s.ink, sheet && s.sheet]}>{text}</Text>;
}

const s = StyleSheet.create({
  ink: { color: CARD.auto.soft },
  sheet: { paddingHorizontal: SPACE.lg },
});
