// O TEU ANO, PARA PARTILHAR (a 3 de design/ano-3.html, escolhida pelo Nuno a 2026-12-26). Uma folha: o formato em cima, a imagem ao meio e
// "Partilhar" no fundo, sempre à vista. A imagem é components/YearImage.js; o que ela diz é data/yearCard.js (só o que já se voou).
// Privacidade: o papel e a companhia, nunca o nome; a imagem é feita no telemóvel e apaga-se depois de partilhada.
import React, { useContext, useRef, useState } from 'react';
import { Alert, Dimensions, PixelRatio, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';   // apagar a captura temporária (auditoria 2026-09-03)
import * as Sharing from 'expo-sharing';
import ViewShot, { captureRef } from 'react-native-view-shot';
import { Text } from './Text';
import PeleSheet from './PeleSheet';
import SheetHeader from './SheetHeader';
import { WideButton } from './PillButton';
import YearImage, { IMAGE_W, IMAGE_H } from './YearImage';
import { CARD, RADIUS, SPACE, TXT3 } from '../data/constants';
import { t } from '../data/i18n';
import { select, success } from '../data/haptics';
import { AppContext } from '../data/appContext';

const X = CARD.auto;
const PX = { post: [1080, 1350], story: [1080, 1920] };   // o tamanho que as redes sociais pedem

// `card` = yearCard(...) do ano escolhido, ou null.
export default function YearShareCard({ visible, onClose, card }) {
  const { lang } = useContext(AppContext);
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const shotRef = useRef(null), last = useRef(card);
  if (card) last.current = card;                           // a folha desliza para fora ainda com a imagem
  const [fmt, setFmt] = useState('post'), [busy, setBusy] = useState(false);
  const c = card || last.current;
  if (!c) return null;

  // A imagem desenha-se sempre a 360 de largo e só se ENCOLHE para caber (escala): a captura é da vista inteira, por isso sai nítida e
  // igual em qualquer telemóvel. A caixa tem a mesma altura nos dois formatos, para a folha não saltar ao trocar.
  const win = Dimensions.get('window'), room = Math.max(220, win.height - 372), H = IMAGE_H[fmt];
  const fit = (id) => Math.min((win.width - SPACE.xl * 2) / IMAGE_W, room / IMAGE_H[id], 1), k = fit(fmt);
  const boxH = Math.max(IMAGE_H.post * fit('post'), IMAGE_H.story * fit('story'));

  const share = async () => {
    if (busy) return;
    setBusy(true);
    let tmp = null;
    try {
      // No iOS o tamanho pede-se em pontos (desenha à escala do ecrã); no Android, em píxeis.
      const pr = Platform.OS === 'ios' ? (PixelRatio.get() || 1) : 1;
      tmp = await captureRef(shotRef, { format: 'png', quality: 1, result: 'tmpfile', width: PX[fmt][0] / pr, height: PX[fmt][1] / pr });
      if (!await Sharing.isAvailableAsync()) throw new Error('sem partilha');
      await Sharing.shareAsync(tmp.startsWith('file') ? tmp : `file://${tmp}`, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: c.t.title });
      success();
    } catch {
      Alert.alert(l('Não consegui partilhar', 'Could not share'), l('A imagem não ficou pronta. Tenta outra vez.', 'The image was not ready. Try again.'));
    }
    if (tmp) { try { await FileSystem.deleteAsync(tmp, { idempotent: true }); } catch { /* a cache limpa-se sozinha */ } }
    // escudo Android: o toque que fecha a folha de partilha não pode aterrar por baixo
    if (Platform.OS === 'android') await new Promise((r) => setTimeout(r, 600));
    setBusy(false);
  };

  return (
    <PeleSheet visible={visible} onClose={onClose} bg={X.sheet}>
      <SheetHeader card title={l('O teu ano', 'Your year')} onClose={onClose} closeLabel={t('common.close', lang)} style={s.head} />
      <View style={s.seg} accessibilityRole="tablist">
        {[['post', l('Publicação', 'Post')], ['story', l('História', 'Story')]].map(([id, label]) => (
          <TouchableOpacity key={id} onPress={() => { if (id !== fmt) { select(); setFmt(id); } }} activeOpacity={0.8} style={[s.segB, fmt === id && s.segOn]}
            accessibilityRole="tab" accessibilityState={{ selected: fmt === id }} accessibilityLabel={label}>
            <Text style={[TXT3.act, { color: fmt === id ? X.sheet : X.soft }]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <ScrollView style={{ maxHeight: win.height - 270 }} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false} alwaysBounceVertical={false}>
        <View style={[s.room, { height: boxH }]}>
          {/* O redondo é só desta moldura, que fica fora da captura (a imagem segue com cantos retos). */}
          <View style={[s.mask, { width: IMAGE_W * k, height: H * k }]} accessible accessibilityRole="image" accessibilityLabel={`${l('A imagem que segue', 'The image that goes')}: ${c.say}`}>
            <View style={[s.scale, { width: IMAGE_W, height: H, transform: [{ scale: k }] }]}>
              <ViewShot ref={shotRef} options={{ format: 'png', quality: 1 }}><YearImage card={c} fmt={fmt} /></ViewShot>
            </View>
          </View>
        </View>
        <Text read style={[TXT3.cardSub, s.hint]}>{l('Só o que já voaste e está na tua escala.\nA imagem é feita no telemóvel.', 'Only what you’ve flown and is in your roster.\nThe image is made on your phone.')}</Text>
      </ScrollView>
      <WideButton glyph="share" label={l('Partilhar', 'Share')} onPress={share} loading={busy} style={s.go} />
    </PeleSheet>
  );
}

const s = StyleSheet.create({
  head: { paddingHorizontal: 0, paddingTop: 0 },
  seg: { flexDirection: 'row', backgroundColor: X.round, borderRadius: RADIUS.pill },
  segB: { flex: 1, minHeight: 44, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: X.ink },
  scroll: { paddingTop: SPACE.lg },
  room: { alignItems: 'center', justifyContent: 'center' },
  mask: { borderRadius: RADIUS.xl, overflow: 'hidden' },
  scale: { transformOrigin: 'top left' },
  hint: { color: X.tabSub, textAlign: 'center', marginTop: SPACE.md },
  go: { marginTop: SPACE.md },
});
