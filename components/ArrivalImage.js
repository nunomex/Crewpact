// A IMAGEM DA CHEGADA — o que segue no WhatsApp com o link ao vivo (o par 1 de design/chegada-3.html, "o cartão do voo", escolhido pelo
// Nuno a 2026-12-23; a página que o link abre, web/chegada/index.html, tem o mesmo desenho). A hora em grande, porque no chat a imagem
// vê-se em pequeno; por baixo, a perna. Azul = voo; salva = já em terra (o mapa das cores B).
// CORES SEMPRE DE DIA: é um ficheiro que se envia, igual para todos — não segue o modo noite de quem o manda (como o poster do ano).
// CANTOS RETOS: um PNG com cantos transparentes vira JPEG no WhatsApp, com os cantos pretos. O redondo põe-no quem a mostra.
// Os textos: data/arrivalBoard.js · imageText (golden test:arrival). Sem nomes, sem escala, sem o endereço do link.
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from './Text';
import Icon from './Icon';
import { CARD, PELE_FONT } from '../data/constants';

const D = CARD.day;
const BASE = 380;                        // a largura do esboço; tudo cresce e encolhe com ela
export const IMAGE_RATIO = 1.25;         // 4:5

// O tamanho da cidade decide-se pelo comprimento (nunca auto-encolher: a captura saía com reticências). Medido com os 8372 nomes do
// catálogo: só 6, de aeroportos remotos, não cabem numa linha — e esses passam a duas.
const cityFs = (city) => Math.max(24, Math.min(46, Math.floor(332 / (Math.max(1, city.length) * 0.6))));

function End({ hh, code, right, k }) {
  return (
    <View style={right ? s.right : null}>
      <Text style={[s.bold, { fontSize: 20 * k, lineHeight: 24 * k }]} allowFontScaling={false}>{hh}</Text>
      <Text style={[s.soft, { fontSize: 15 * k, lineHeight: 19 * k }]} allowFontScaling={false}>{code}</Text>
    </View>
  );
}

// `t` = imageText(card, lang); `width` em pontos.
export default function ArrivalImage({ t, width }) {
  const k = width / BASE, px = (n) => n * k, cf = cityFs(t.city), plane = px(22);
  return (
    <View style={{ width, height: Math.round(width * IMAGE_RATIO), padding: px(24), backgroundColor: t.done ? D.rest : D.flight }}>
      <View style={s.row}>
        <Text style={[s.heavy, { fontSize: px(18), lineHeight: px(24) }]} allowFontScaling={false}>CrewPact</Text>
        <Text style={[s.soft, { fontSize: px(15), lineHeight: px(20) }]} allowFontScaling={false}>{t.date}</Text>
      </View>
      <View style={s.hero}>
        <Text style={[s.heavy, { fontSize: px(cf), lineHeight: px(cf * 1.12), letterSpacing: -px(cf * 0.03) }]} numberOfLines={2} allowFontScaling={false}>{t.city}</Text>
        <Text style={[s.soft, { fontSize: px(17), lineHeight: px(22), marginTop: px(6) }]} numberOfLines={1} allowFontScaling={false}>{t.label}</Text>
        <Text style={[s.heavy, { fontSize: px(122), lineHeight: px(124), letterSpacing: -px(6), marginLeft: -px(6) }]} numberOfLines={1} allowFontScaling={false}>{t.hh}</Text>
      </View>
      <View style={[s.leg, { borderRadius: px(20), paddingVertical: px(14), paddingHorizontal: px(18), gap: px(14) }]}>
        <End hh={t.dep.hh} code={t.dep.code} k={k} />
        <View style={s.mid}>
          <Text style={[s.soft, { fontSize: px(15), lineHeight: px(19) }]} numberOfLines={1} allowFontScaling={false}>{t.mid || ' '}</Text>
          <View style={[s.track, { height: px(3), borderRadius: px(2), marginTop: px(11), marginBottom: px(10), marginHorizontal: px(10) }]}>
            {t.done ? <View style={[s.done, { borderRadius: px(2) }]} /> : null}
            <View style={{ position: 'absolute', top: px(1.5) - plane / 2, left: t.done ? '100%' : 0, marginLeft: -plane / 2 }}>
              <Icon name="plane" size={plane} color={D.onFill} rot={90} />
            </View>
          </View>
        </View>
        <End hh={t.arr.hh} code={t.arr.code} right k={k} />
      </View>
      <Text style={[s.soft, { fontSize: px(15), lineHeight: px(20), marginTop: px(12) }]} numberOfLines={1} allowFontScaling={false}>{t.note}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hero: { flex: 1, justifyContent: 'center' },
  leg: { flexDirection: 'row', alignItems: 'center', backgroundColor: D.onFillAct },
  mid: { flex: 1, alignItems: 'center' },
  right: { alignItems: 'flex-end' },
  track: { alignSelf: 'stretch', backgroundColor: D.onFillTrack },
  done: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: D.onFill },   // o RN 0.88 já não tem o absoluteFillObject
  heavy: { fontFamily: PELE_FONT.bodyHeavy, color: D.onFill, includeFontPadding: false },
  bold: { fontFamily: PELE_FONT.bodyBold, color: D.onFill, includeFontPadding: false },
  soft: { fontFamily: PELE_FONT.bodyMed, color: D.onFillSub, includeFontPadding: false },
});
