import React, { useRef, useContext, useState, useEffect } from 'react';
import * as FileSystem from 'expo-file-system/legacy';   // apagar a captura temporária (auditoria 2026-09-03)
import { View, StyleSheet, ScrollView, Alert, Share, Platform, useWindowDimensions } from 'react-native';
import { Text } from './Text';
import ViewShot, { captureRef } from 'react-native-view-shot';
import ArrivalImage from './ArrivalImage';
import PeleSheet from './PeleSheet';
import SheetHeader from './SheetHeader';
import { WideButton } from './PillButton';
import { CARD, TXT3, SPACE, RADIUS } from '../data/constants';
import { t } from '../data/i18n';
import { success } from '../data/haptics';
import { AppContext, isoDay } from '../data/appContext';
import { createDayShare } from '../data/shareDay';
import { arrivalPlace, imageText, linkFor, shareCaption, whenHm } from '../data/arrivalBoard';
import { getShares, addShare } from '../data/arrivalShares';

// ENVIAR A CHEGADA (a folha de design/familia-3.html, igual no Início, na Família e no Perfil): a imagem que segue e um botão. Ao enviar:
//   1) o link ao vivo de 24 horas (createDayShare) — o mesmo voo leva o mesmo link, se ainda chegar à aterragem
//   2) a imagem em PNG (view-shot)
//   3) a folha de partilha do iPhone, onde se escolhe para quem
//   4) só depois de enviar é que o link fica nos "Links a funcionar"; cancelar não conta como enviado e a folha fica aberta.
// `card` = data/shareLeg.js · shareCardFor (null fecha).
// A imagem é a components/ArrivalImage.js (o par 1 de design/chegada-3.html); aqui só se captura e se envia.

export default function FlightShareCard({ card, onClose, onSent }) {
  const { lang, user } = useContext(AppContext);
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const { width: winW, height: winH } = useWindowDimensions();
  const shotRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState(null);   // o link que já existe para este voo
  const last = useRef(null);
  if (card) last.current = card;   // enquanto a folha desce, o que lá estava
  const visible = !!card;
  const c = card || last.current || {};
  const { arr, arrTime, flightNo, date, legs } = c;
  const city = arrivalPlace(arr, lang);

  useEffect(() => {
    let alive = true;
    setLink((card && card.link) || null); setBusy(false);
    if (card && !card.link && user?.id) getShares(user.id).then((ls) => { if (alive) setLink(linkFor(ls, card, { nowMs: Date.now(), landMs: card.landMs })); });
    return () => { alive = false; };
  }, [card]); // eslint-disable-line react-hooks/exhaustive-deps

  // A largura da imagem é FIXA (a captura tem de sair sempre igual): a da folha, com 22 de cada lado, até 360.
  const CW = Math.min(winW - 44, 360);
  const img = card || last.current ? imageText(c, lang) : null;

  const send = async () => {
    if (busy) return;
    setBusy(true);
    // A CIDADE do destino vai na última perna: a página mostra-a e a Edge não tem catálogo de nomes.
    const legsOut = (Array.isArray(legs) ? legs : []).map((lg, i, a) => (i === a.length - 1 ? { ...lg, city } : lg));
    const res = link || await createDayShare({ date, legs: legsOut });
    if (!res || !res.url) {
      setBusy(false);
      Alert.alert(l('Sem ligação', 'No connection'), l('Não consegui criar o link ao vivo agora. Tenta com rede.', 'Could not create the live link now. Try when you are online.'));
      return;
    }
    let tmp = null, sent = false;   // captura temporária — apagada no fim (auditoria 2026-09-03)
    try {
      const uri = await captureRef(shotRef, { format: 'png', quality: 1, result: 'tmpfile' });
      tmp = uri;
      const message = `${shareCaption(c, { todayISO: isoDay(), lang })} ${res.url}`;
      const r = await Share.share({ url: uri.startsWith('file') ? uri : `file://${uri}`, message });
      sent = !(r && r.action === Share.dismissedAction);
      if (sent) {
        success();
        if (!link || !link.id) await addShare(user?.id, c, res);
        if (onSent) onSent();
      } else setLink((cur) => cur || res);   // cancelado: se tentar outra vez, vai este link e não outro
    } catch {
      Alert.alert(l('Não consegui enviar', 'Could not send'), l('A imagem não ficou pronta. Tenta outra vez.', 'The image was not ready. Try again.'));
    }
    if (tmp) { try { await FileSystem.deleteAsync(tmp, { idempotent: true }); } catch { /* a cache limpa-se sozinha */ } }
    // escudo Android: o toque que fecha a folha de partilha não pode aterrar por baixo
    if (Platform.OS === 'android') await new Promise((r) => setTimeout(r, 600));
    setBusy(false);
    if (sent && onClose) onClose();
  };

  return (
    <PeleSheet visible={visible} onClose={onClose} bg={CARD.auto.sheet}>
      <SheetHeader card title={l('Enviar a chegada', 'Send the arrival')} sub={[city, flightNo, arrTime].filter(Boolean).join(' · ')} onClose={onClose} closeLabel={t('common.close', lang)} style={s.head} />
      <ScrollView style={{ maxHeight: Math.round(winH * 0.62) }} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          {/* A imagem, capturada tal e qual e com cantos retos; o redondo é só desta moldura, que fica fora da captura. */}
          <View style={s.mask} accessible accessibilityRole="image"
            accessibilityLabel={img ? `${l('A imagem que segue', 'The image that goes')}: ${img.city}, ${img.label} ${img.hh}. ${img.note}` : undefined}>
            <ViewShot ref={shotRef} options={{ format: 'png', quality: 1 }}>
              {img ? <ArrivalImage t={img} width={CW} /> : null}
            </ViewShot>
          </View>

          <Text style={[TXT3.cardSub, s.hint]} maxFontSizeMultiplier={1.3}>{link && link.expiresAt
            ? l(`Vai a imagem e o mesmo link, que funciona até ${whenHm(link.expiresAt, Date.now(), 'pt')}. A seguir escolhes para quem.`, `The image goes with the same link, which works until ${whenHm(link.expiresAt, Date.now(), 'en')}. Then you choose who gets it.`)
            : l('Vai a imagem e o link ao vivo, que funciona 24 horas. A seguir escolhes para quem.', 'The image goes with the live link, which works for 24 hours. Then you choose who gets it.')}</Text>
      </ScrollView>
      <WideButton label={l('Enviar', 'Send')} glyph="share" onPress={send} loading={busy} style={s.go} />
    </PeleSheet>
  );
}

const s = StyleSheet.create({
  head: { paddingHorizontal: 0 },
  scroll: { alignItems: 'center', gap: SPACE.md, paddingBottom: SPACE.xs },
  hint: { color: CARD.auto.tabSub, alignSelf: 'stretch' },
  go: { marginTop: SPACE.md },

  mask: { borderRadius: RADIUS.xl, overflow: 'hidden' },
});
