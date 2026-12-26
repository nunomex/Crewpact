// CrewPact · A FAMÍLIA (a opção A de design/familia-3.html, escolhida pelo Nuno a 2026-12-23: um envio, sem lista de pessoas; antes, uma
// lista de nomes e quatro toques até enviar). O topo é o das abas (components/HomeCards.js · HomeTop): onde aterras e a que horas. Na folha
// branca, o último voo do serviço num cartão azul (envia-se com o círculo do menu, "Enviar"; o cartão não repete o botão — a ideia 1 de
// design/botao-menu-3.html), os outros voos de hoje, cada um com o seu, e os links que ainda funcionam. Num dia sem voo, o próximo num
// tracejado, e sem botão. Para quem vai escolhe-se no iPhone; a app não guarda nomes. Imagens do Nuno: 3418 (o voo num cartão) · 3417 (o
// botão redondo dentro do cartão). O que vai para onde decide-o data/arrivalBoard.js (puro, golden test:arrival).
import React, { useContext } from 'react';
import { View, TouchableOpacity, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { Text } from '../components/Text';
import Lead from '../components/Lead';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Icon from '../components/Icon';
import IconButton from '../components/IconButton';
import FlightShareCard from '../components/FlightShareCard';
import { HomeTop } from '../components/HomeCards';
import { topGiant } from '../data/homeCards';
import { CARD, TXT3, SPACE, RADIUS } from '../data/constants';
import useTabBarSpace from '../hooks/useTabBarSpace';
import useMenuPage from '../hooks/useMenuPage';
import { subs } from '../data/menuDock';
import useArrival from '../hooks/useArrival';
import { AppContext } from '../data/appContext';

const C = CARD.auto;
const MAX = 1.3;

export default function FamiliaScreen({ navigation }) {
  const { lang } = useContext(AppContext);
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const { width: winW } = useWindowDimensions();
  const tabSpace = useTabBarSpace();
  const { board: b, send, resend, sheet } = useArrival();
  const sendLbl = l('Enviar a chegada', 'Send the arrival');
  // O círculo do menu é "Enviar", para o voo do primeiro cartão; sem nada para enviar hoje, o botão sai.
  useMenuPage({ sub: subs.links(b.links.length, lang), press: b.main ? () => send(b.main) : null });

  const hour = (hh) => (
    <View style={s.hour}>
      <Text style={[TXT3.fact, { color: C.onFill }]} allowFontScaling={false}>{hh}</Text>
      <Text style={[TXT3.kind, { color: C.onFillSub }]} allowFontScaling={false}>{l('chegas', 'you land')}</Text>
    </View>
  );
  const names = (f) => (
    <View style={s.flex}>
      <Text style={[TXT3.slimTitle, { color: C.onFill }]} maxFontSizeMultiplier={MAX}>{f.city}</Text>
      <Text style={[TXT3.slimSub, { color: C.onFillSub }]} maxFontSizeMultiplier={MAX}>{f.line}</Text>
    </View>
  );
  const said = (f) => `${f.city}, ${l('chegas às', 'you land at')} ${f.hh}, ${f.line}`;
  const round = (label, bg, ink, onPress) => (
    <TouchableOpacity style={[s.round, { backgroundColor: bg }]} onPress={onPress} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={label}>
      <Icon name="share" size={17} color={ink} />
    </TouchableOpacity>
  );

  const back = <IconButton icon="back" onPress={() => navigation.goBack()} label={l('Voltar', 'Back')} style={{ backgroundColor: C.round }} />;
  return (
    <SafeAreaView style={[s.safe, { backgroundColor: C.desk }]} edges={['top']}>
      <StatusBar style="auto" />
      {b.top ? (
        <HomeTop top={b.top} C={C} size={topGiant(b.top, winW - 2 * SPACE.lgPlus).size} l={l} left={back} right={null} rightW={0} />
      ) : (
        <View style={s.top}>
          <View style={s.topRow}>{back}<Text style={[TXT3.month, s.flex, { color: C.ink }]} accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={MAX}>{l('Família', 'Family')}</Text></View>
          <Lead text={b.lead} />
        </View>
      )}
      <View style={[s.sheet, { backgroundColor: C.sheet }]}>
        <ScrollView style={s.flex} contentContainerStyle={[s.sheetIn, { paddingBottom: tabSpace + SPACE.lg }]} showsVerticalScrollIndicator={false}>
          <Lead sheet text={b.top ? null : b.lead} />
          {b.main ? (
            // este envia-se com o círculo do menu; os outros têm cada um o seu botão
            <View style={[s.card, s.row, s.flight, { backgroundColor: C.flightFill }]}>
              <View style={[s.row, s.flex]} accessible accessibilityLabel={said(b.main)}>{hour(b.main.hh)}{names(b.main)}</View>
            </View>
          ) : null}
          {b.others.map((f) => (
            <View key={f.id} style={[s.card, s.row, { backgroundColor: C.flightFill }]}>
              <View style={[s.row, s.flex]} accessible accessibilityLabel={said(f)}>{hour(f.hh)}{names(f)}</View>
              {round(`${sendLbl}, ${f.city}`, C.onFillGo, C.onFill, () => send(f))}
            </View>
          ))}
          {b.next ? (
            <View style={[s.card, s.row, s.dashed]} accessible accessibilityLabel={`${l('Próximo voo', 'Next flight')}: ${b.next.city}, ${b.next.when}. ${l('Envia-se no próprio dia', 'You send it on the day')}`}>
              <View style={s.date}>
                <Text style={[TXT3.fact, { color: C.ink }]} allowFontScaling={false}>{b.next.day}</Text>
                <Text style={[TXT3.kind, { color: C.neutralKind }]} allowFontScaling={false}>{b.next.mon}</Text>
              </View>
              <View style={s.flex}>
                <Text style={[TXT3.slimTitle, { color: C.ink }]} maxFontSizeMultiplier={MAX}>{b.next.city}</Text>
                <Text style={[TXT3.slimSub, { color: C.neutralSub }]} maxFontSizeMultiplier={MAX}>{b.next.sub}</Text>
                <Text style={[TXT3.slimSub, { color: C.neutralSub }]} maxFontSizeMultiplier={MAX}>{l('Envia-se no próprio dia', 'You send it on the day')}</Text>
              </View>
            </View>
          ) : null}
          {b.links.length ? <Text style={[TXT3.pill, s.heading]} accessibilityRole="header" maxFontSizeMultiplier={MAX}>{l('Links a funcionar', 'Links working')}</Text> : null}
          {b.links.map((k) => (
            <View key={k.id} style={[s.card, s.row, { backgroundColor: C.neutral }]}>
              <View style={s.flex} accessible accessibilityLabel={`${k.title}, ${k.sub}`}>
                <Text style={[TXT3.lineVal, { color: C.ink }]} maxFontSizeMultiplier={MAX}>{k.title}</Text>
                <Text style={[TXT3.slimSub, { color: C.neutralSub }]} maxFontSizeMultiplier={MAX}>{k.sub}</Text>
              </View>
              {round(l(`Enviar outra vez o link de ${k.title}`, `Send the ${k.title} link again`), C.round, C.ink, () => resend(k.rec))}
            </View>
          ))}
          <Text read style={[TXT3.cardSub, s.foot]}>{l('Quem tem o link vê o voo, a hora a que aterras e o tempo no destino. Não vê a tua escala nem a tripulação.', 'Whoever has the link sees the flight, when you land and the weather there. They do not see your roster or the crew.')}</Text>
        </ScrollView>
      </View>
      <FlightShareCard {...sheet} />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1, minWidth: 0 },
  top: { paddingHorizontal: SPACE.lgPlus, paddingBottom: SPACE.xxl },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingTop: SPACE.sm, paddingBottom: SPACE.md, minHeight: 64 },
  sheet: { flex: 1, marginTop: -SPACE.lg, borderTopLeftRadius: RADIUS.sheet, borderTopRightRadius: RADIUS.sheet, overflow: 'hidden' },
  sheetIn: { paddingHorizontal: SPACE.md, paddingTop: SPACE.md, gap: SPACE.sm },
  card: { borderRadius: RADIUS.xl, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.md, gap: SPACE.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md },
  flight: { minHeight: 68 },   // com e sem botão, a mesma altura
  hour: { width: 60, alignItems: 'flex-start' },
  date: { width: 36, alignItems: 'center' },
  round: { width: 44, height: 44, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
  dashed: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.tabSub },
  heading: { color: C.tabSub, paddingHorizontal: SPACE.lg, paddingTop: SPACE.sm },
  foot: { color: C.tabSub, paddingHorizontal: SPACE.lg, paddingTop: SPACE.xs },
});
