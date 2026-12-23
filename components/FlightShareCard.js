import React, { useRef, useContext, useState, useEffect } from 'react';
import * as FileSystem from 'expo-file-system/legacy';   // apagar a captura temporária (auditoria 2026-09-03)
import { View, Text, StyleSheet, ScrollView, Alert, Share, Platform, useWindowDimensions } from 'react-native';
import ViewShot, { captureRef } from 'react-native-view-shot';
import Icon from './Icon';
import PeleSheet from './PeleSheet';
import SheetHeader from './SheetHeader';
import { WideButton } from './PillButton';
import { PELE_FONT, BRAND, CARD, TXT3, SPACE, RADIUS } from '../data/constants';
import { t } from '../data/i18n';
import { success } from '../data/haptics';
import { AppContext, isoDay } from '../data/appContext';
import { createDayShare } from '../data/shareDay';
import { arrivalPlace, cardDate, linkFor, shareCaption, whenHm } from '../data/arrivalBoard';
import { getShares, addShare } from '../data/arrivalShares';
import { fetchStationWx, wxDigest, wxIcon } from '../data/weather';

// ENVIAR A CHEGADA (a folha de design/familia-3.html, igual no Início, na Família e no Perfil): a imagem que segue e um botão. Ao enviar:
//   1) o link ao vivo de 24 horas (createDayShare) — o mesmo voo leva o mesmo link, se ainda chegar à aterragem
//   2) a imagem em PNG (view-shot)
//   3) a folha de partilha do iPhone, onde se escolhe para quem
//   4) só depois de enviar é que o link fica nos "Links a funcionar"; cancelar não conta como enviado e a folha fica aberta.
// `card` = data/shareLeg.js · shareCardFor (null fecha).
// SINTONIA v2 (design/partilha-sintonia.html, iterado com o founder): a composição
// ORIGINAL vestida com a pele — dia = PAPER · noite = NAVY NOTURNO da app (#0D131C;
// cream e teal mortos) · fantasma = o DESTINO gigante a sangrar na borda · marca+data
// no sussurro · PÍLULA de estado (aterrou/no ar/hoje — só quando o chamador a sabe) ·
// cidade em ink puro · rota com o nº · células CENTRADAS com o ícone METEO da casa.
// Lições do poster do ano: SEM adjustsFontSizeToFit (tamanho determinístico pelo
// comprimento), lineHeight = fontSize, âncoras fixas. Cores FIXAS — a imagem é igual
// para todos; sem tripulação, sem escala, sem URL.

export default function FlightShareCard({ card, onClose, onSent }) {
  const { lang, user } = useContext(AppContext);
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const { width: winW, height: winH } = useWindowDimensions();
  const shotRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [wx, setWx] = useState(null);   // { c, icon } tempo AGORA no destino (ou null)
  const [link, setLink] = useState(null);   // o link que já existe para este voo
  const last = useRef(null);
  if (card) last.current = card;   // enquanto a folha desce, o que lá estava
  const visible = !!card;
  const c = card || last.current || {};
  const { dep, arr, depTime, arrTime, lateFrom, flightNo, duration, date, legs, status } = c;
  const city = arrivalPlace(arr, lang);

  useEffect(() => {
    let alive = true;
    setLink((card && card.link) || null); setBusy(false);
    if (card && !card.link && user?.id) getShares(user.id).then((ls) => { if (alive) setLink(linkFor(ls, card, { nowMs: Date.now(), landMs: card.landMs })); });
    return () => { alive = false; };
  }, [card]); // eslint-disable-line react-hooks/exhaustive-deps

  // Tempo AGORA no destino (assíncrono, cacheado 45 min na Edge). Só com a folha aberta.
  // ÍCONE da casa (wxIcon), não emoji — a mesma meteo do Início.
  useEffect(() => {
    let alive = true;
    setWx(null);
    if (!visible || !arr) return () => { alive = false; };
    (async () => {
      const raw = await fetchStationWx(arr);
      if (!alive || !raw) return;
      const dig = wxDigest(raw.series);
      if (dig && dig.nowC != null) setWx({ c: dig.nowC, icon: wxIcon(dig.nowSym) });
    })();
    return () => { alive = false; };
  }, [visible, arr]);

  // Tema pela hora de CHEGADA (07–19 → dia PAPER · resto → NOITE navy da app).
  const night = (() => { const h = parseInt(String(arrTime || '').split(':')[0], 10); return Number.isFinite(h) ? (h < 7 || h >= 20) : false; })();
  const TH = night
    ? { bg: '#0D131C', ink: '#F4F2ED', sub: 'rgba(244,242,237,0.55)', ghost: 'rgba(255,255,255,0.055)', line: 'rgba(244,242,237,0.14)', border: 'rgba(255,255,255,0.08)',
        okBg: 'rgba(70,201,138,0.16)', okFg: '#46C98A', airBg: 'rgba(240,138,60,0.16)', airFg: '#F08A3C', neuBg: 'rgba(244,242,237,0.10)', neuFg: 'rgba(244,242,237,0.55)' }
    : { bg: '#FFFFFF', ink: '#141414', sub: '#77776F', ghost: '#E2E1DC', line: 'rgba(20,20,20,0.14)', border: 'rgba(20,20,20,0.08)',
        okBg: 'rgba(17,138,85,0.12)', okFg: '#0E7A4B', airBg: 'rgba(255,184,0,0.18)', airFg: '#9A6B1E', neuBg: 'rgba(20,20,20,0.06)', neuFg: '#77776F' };

  // Dimensões FIXAS (4:5) — capturas fiáveis; métrica escalada do mockup (base 340).
  const CW = Math.min(winW - 44, 360);   // a folha tem 22 de cada lado
  const CH = Math.round(CW * 1.25);
  const k = CW / 340;
  // Fantasma = o DESTINO, gigante, a SANGRAR na borda (right/top negativos; o overflow
  // do cartão faz o corte deliberado). 3 letras SEMPRE → tamanho fixo, zero auto-shrink.
  const ghostFs = Math.round(CW * 0.82);
  // Cidade: tamanho DETERMINÍSTICO pelo comprimento (lição do Início — nunca auto-encolher).
  const cityFs = city.length <= 6 ? Math.round(CW * 0.26) : city.length <= 9 ? Math.round(CW * 0.2) : Math.round(CW * 0.155);

  // Pílula de estado — só quando o chamador SABE (Início: aterrou/no ar/hoje). Sem
  // status → sem pílula (a véspera, ou a hora prevista já passou e não se sabe).
  const pill = status ? (
    status.kind === 'landed' ? { bg: TH.okBg, fg: TH.okFg, txt: `${l('Aterrou', 'Landed')} · ${arrTime || ''}` }
      : status.kind === 'air' ? { bg: TH.airBg, fg: TH.airFg, txt: `${l('No ar · aterra', 'In the air · lands')} ~${arrTime || ''}` }
        : { bg: TH.neuBg, fg: TH.neuFg, txt: `${l('Hoje às', 'Today at')} ${depTime || ''}` }
  ) : null;

  // Tira = linha do tempo do voo (PARTIDA · CHEGADA · DURAÇÃO · TEMPO), centrada.
  const cells = [
    [l('Partida', 'Departure'), depTime || '—'],
    [l('Chegada', 'Arrival'), arrTime || '—'],
    lateFrom ? [l('Estava', 'Was'), lateFrom] : [l('Duração', 'Duration'), duration || '—'],   // com atraso, a hora que estava
  ];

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
          {/* O CARTÃO — capturado tal e qual (cores fixas, não segue o tema da app).
              CANTOS RETOS na captura (user 2026-07-16): PNG com cantos transparentes vira
              JPEG no WhatsApp → cantos PRETOS. O arredondado é cromo da app → vive na
              MOLDURA exterior (fora da captura); no chat, quem arredonda é a plataforma. */}
          <View style={s.mask}>
          <ViewShot ref={shotRef} options={{ format: 'png', quality: 1 }}
            style={[s.card, { width: CW, height: CH, backgroundColor: TH.bg, borderColor: TH.border }]}>
            {/* Fantasma = o DESTINO (esbatido atrás → nítido no herói: a viagem conta-se 2×) */}
            {/* Largura EXPLÍCITA (2×CW) + alinhado à direita e SEM numberOfLines (device 2026-09-03,
                RN 0.86/Fabric): um Text absoluto só-ancorado-à-direita era medido curto e saía
                "F…" com reticências gigantes. Um fantasma nunca pode ter reticências; o que
                transborda à esquerda é cortado pelo overflow do cartão. */}
            <Text style={[s.ghost, { fontSize: ghostFs, lineHeight: ghostFs, width: CW * 2, textAlign: 'right', right: -Math.round(CW * 0.04), top: -Math.round(CW * 0.055), letterSpacing: -Math.round(ghostFs * 0.035), color: TH.ghost }]}
              pointerEvents="none" allowFontScaling={false}>{arr || ''}</Text>
            <View>
              <View style={s.cTop}>
                <View style={s.brandRow}><View style={s.cDot} /><Text style={[s.cBrand, { color: TH.ink }]} allowFontScaling={false}>CrewPact</Text></View>
                <Text style={[s.cDate, { color: TH.sub }]} numberOfLines={1} allowFontScaling={false}>{cardDate(date, lang).toUpperCase()}</Text>
              </View>
              {pill ? (
                <View style={[s.pill, { backgroundColor: pill.bg }]}>
                  <View style={[s.pillDot, { backgroundColor: pill.fg }]} />
                  <Text style={[s.pillTxt, { color: pill.fg }]} numberOfLines={1} allowFontScaling={false}>{pill.txt}</Text>
                </View>
              ) : null}
            </View>
            <View style={s.cHero}>
              <Text style={[s.cCity, { fontSize: cityFs, lineHeight: cityFs, color: TH.ink }]} numberOfLines={1} allowFontScaling={false}>{city}</Text>
              <Text style={[s.cRt, { color: TH.sub }]} numberOfLines={1} allowFontScaling={false}>{dep} → {arr}{flightNo ? ` · ${flightNo}` : ''}</Text>
              <View style={[s.cStrip, { borderTopColor: TH.line }]}>
                {cells.map(([kk, v]) => (
                  <View key={kk} style={s.cCell}>
                    <Text style={[s.cK, { color: TH.sub }]} numberOfLines={1} allowFontScaling={false}>{kk.toUpperCase()}</Text>
                    <Text style={[s.cV, { color: TH.ink }]} numberOfLines={1} allowFontScaling={false}>{v}</Text>
                  </View>
                ))}
                <View style={s.cCell}>
                  <Text style={[s.cK, { color: TH.sub }]} numberOfLines={1} allowFontScaling={false}>{l('TEMPO', 'WEATHER')}</Text>
                  {wx ? (
                    <View style={s.cWx}>
                      <Text style={[s.cV, { color: TH.ink, marginTop: 0 }]} allowFontScaling={false}>{wx.c}°</Text>
                      <Icon name={wx.icon} size={Math.round(15 * k)} color={TH.ink} />
                    </View>
                  ) : <Text style={[s.cV, { color: TH.ink }]} allowFontScaling={false}>—</Text>}
                </View>
              </View>
            </View>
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

  // Cartão (dimensões/cores por inline — fixas na captura). SEM borderRadius: a captura
  // sai retangular pura (à prova do JPEG do WhatsApp); o redondo é da máscara exterior.
  mask: { borderRadius: RADIUS.xl, overflow: 'hidden' },
  card: { padding: 22, overflow: 'hidden', justifyContent: 'space-between', borderWidth: 1 },
  ghost: { position: 'absolute', fontFamily: PELE_FONT.displayHeavy, includeFontPadding: false, zIndex: 0 },
  cTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 2 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cDot: { width: 8, height: 8, borderRadius: 3, backgroundColor: BRAND.signal },
  cBrand: { fontFamily: PELE_FONT.display, fontSize: 17, letterSpacing: -0.2 },
  cDate: { fontFamily: PELE_FONT.bodyHeavy, fontSize: 9, letterSpacing: 1.5 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', marginTop: 16, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, zIndex: 2 },
  pillDot: { width: 7, height: 7, borderRadius: 99 },
  pillTxt: { fontFamily: PELE_FONT.bodyHeavy, fontSize: 10, letterSpacing: 1, textTransform: 'uppercase' },
  cHero: { zIndex: 2 },
  cCity: { fontFamily: PELE_FONT.displayHeavy, letterSpacing: -3, includeFontPadding: false },
  cRt: { fontFamily: PELE_FONT.bodyHeavy, fontSize: 10, letterSpacing: 2.6, marginTop: 10 },
  cStrip: { flexDirection: 'row', gap: 8, marginTop: 16, paddingTop: 12, borderTopWidth: 1 },
  cCell: { flex: 1, alignItems: 'center' },
  cK: { fontFamily: PELE_FONT.bodyHeavy, fontSize: 7.5, letterSpacing: 0.7 },
  cV: { fontFamily: PELE_FONT.display, fontSize: 20, letterSpacing: -0.3, marginTop: 3 },
  cWx: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
});
