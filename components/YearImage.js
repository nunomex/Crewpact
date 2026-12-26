// A IMAGEM DO ANO — o que segue quando se partilha (a 3 de design/ano-3.html, "as tuas rotas", escolhida pelo Nuno a 2026-12-26). O mapa
// dos sítios onde se foi, a linha mais grossa onde se foi mais vezes, e a base no ponto amarelo. Da família da imagem da chegada
// (components/ArrivalImage.js): azul do voo, o "CrewPact" em cima, cantos retos (um PNG com cantos transparentes vira JPEG com os cantos
// pretos). CORES SEMPRE DE DIA: é igual para todos os que a recebem. Os textos e as posições: data/yearCard.js (golden no test:stats).
import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Text } from './Text';
import { yearMap } from '../data/yearCard';
import { BRAND, CARD, PELE_FONT, SPACE } from '../data/constants';

const D = CARD.day;
export const IMAGE_W = 360;                               // desenha-se SEMPRE a este tamanho (a captura sai igual em qualquer telemóvel)
export const IMAGE_H = { post: 450, story: 640 };         // 4:5 e 9:16
const LAY = {                                             // na história, em cima e em baixo fica livre: a rede social põe lá os botões
  post: { padT: 24, padB: 24, gap: 12, title: 28, num: 60, top: 116, h: 220 },
  story: { padT: 72, padB: 80, gap: 24, title: 32, num: 78, top: 196, h: 272 },
};

function T({ f = 'bodyMed', fs, lh = 1.25, ls = 0, color = D.ink, style, children }) {
  return <Text style={[{ fontFamily: PELE_FONT[f], fontSize: fs, lineHeight: Math.round(fs * lh), letterSpacing: ls, color, includeFontPadding: false }, style]} numberOfLines={1} allowFontScaling={false}>{children}</Text>;
}

export default function YearImage({ card, fmt = 'post' }) {
  const H = IMAGE_H[fmt], G = LAY[fmt], t = card.t;
  const m = React.useMemo(() => yearMap(card, { W: IMAGE_W, H, top: G.top, h: G.h }), [card, fmt]);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={[s.img, { height: H }]}>
      {m ? (
        <Svg width={IMAGE_W} height={H} viewBox={`0 0 ${IMAGE_W} ${H}`} style={s.map}>
          <Path d={m.land} fill={CARD.map.land} />
          {m.lines.map((x, i) => <Path key={i} d={x.d} stroke={D.ink} strokeOpacity={x.o} strokeWidth={x.w} strokeLinecap="round" fill="none" />)}
          {m.dots.map((p, i) => <Circle key={i} cx={p.x} cy={p.y} r={p.r} fill={D.ink} />)}
          {m.bases.map((p, i) => <Circle key={i} cx={p.x} cy={p.y} r={p.r} fill={BRAND.signal} stroke={D.ink} strokeWidth={2.4} />)}
        </Svg>
      ) : null}
      {m ? m.labels.map((a) => (
        <View key={a.code} style={[s.lbl, { left: a.x, top: a.y, width: a.w }]}>
          <T f="bodyHeavy" fs={a.fs} lh={1.15} style={[s.halo, { textAlign: a.align }]}>{a.code}</T>
          <T f="bodyHeavy" fs={a.fs} lh={1.15} style={[s.over, { textAlign: a.align }]}>{a.code}</T>
        </View>
      )) : null}
      <View style={[s.body, { paddingTop: G.padT, paddingBottom: G.padB }]}>
        <View style={s.row}>
          <T f="bodyHeavy" fs={17}>CrewPact</T>
          <T fs={14} color={D.onFillSub} style={s.who}>{t.who}</T>
        </View>
        <T f="bodyHeavy" fs={G.title} lh={1.12} ls={-0.8} style={{ marginTop: G.gap }}>{t.title}</T>
        {t.range ? <T fs={14} color={D.onFillSub}>{t.range}</T> : null}
        <View style={s.grow} />
        <View style={s.foot}>
          <View>
            <View style={s.num}>
              <T f="bodyHeavy" fs={G.num} lh={1} ls={-3.2}>{t.hours}</T>
              <T f="bodyBold" fs={25} style={s.unit}>h</T>
            </View>
            <T fs={13} color={D.onFillSub}>{t.hoursLbl}</T>
          </View>
          {t.facts.map((f) => (
            <View key={f.l}>
              <T f="bodyHeavy" fs={23} lh={1.15} ls={-0.5}>{f.v}</T>
              <T fs={13} color={D.onFillSub}>{f.l}</T>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  img: { width: IMAGE_W, backgroundColor: D.flight, overflow: 'hidden' },
  map: { position: 'absolute', left: 0, top: 0 },
  lbl: { position: 'absolute' },
  halo: { textShadowColor: CARD.map.halo, textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 3 },
  over: { position: 'absolute', left: 0, right: 0, top: 0 },
  body: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, paddingHorizontal: SPACE.xl },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACE.md },
  who: { flexShrink: 1 },
  grow: { flex: 1 },
  foot: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  num: { flexDirection: 'row', alignItems: 'baseline' },
  unit: { marginLeft: SPACE.xs },
});
