// CrewPact · A FOLHA DO HOTEL DA PERNOITA (o catálogo pessoal, só no telemóvel; data/hotels.js).
//   Ver      — design/hoteis-3.html, a folha igual nas três opções (Nuno, 2026-12-23): o telefone que liga, o mapa, a nota, quando se
//              dorme lá, as estadias e os outros hotéis do aeroporto; "Caminho para o aeroporto" largo no fundo. O que diz decide-o
//              data/hotelBoard.js (hotelCard). Substitui os ecrãs do aeroporto e da ficha (os níveis 2 e 3 de julho).
//   Escrever — F2 (design/hotel-form.html, 2026-11-14): o aeroporto no quadradinho do repouso (vem da escala; sem ela, procura-se), o
//              nome, o telefone e a nota; "Guardar" largo no fundo.
// A regra das folhas: campos com o rótulo pequeno, o valor grande e o fio (a imagem 3417 do Nuno). Os dois estados são a MESMA folha:
// "Editar" e "Juntar outro" passam a escrever, e o ‹ volta ao hotel.
//   `view` = abre a ver, se o aeroporto já tem hotel (os Hotéis e o Início); sem ele, a escrever (a Escala e o Detalhe).
import React, { useState, useEffect, useContext, useMemo, useRef } from 'react';
import { View, TouchableOpacity, ScrollView, StyleSheet, Linking, Platform, useWindowDimensions } from 'react-native';
import { Text } from './Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PeleSheet from './PeleSheet';
import SheetHeader from './SheetHeader';
import { Field, FieldAction, FieldInput } from './Field';
import PillButton, { WideButton } from './PillButton';
import Icon from './Icon';
import useKeyboardHeight from '../hooks/useKeyboardHeight';
import { CARD, TXT, TXT3, SPACE, RADIUS } from '../data/constants';
import { t } from '../data/i18n';
import { select, success, warning } from '../data/haptics';
import { confirmDiscard } from '../data/confirmDiscard';
import { AppContext } from '../data/appContext';
import { searchAirports, airportInfo, cityName } from '../data/airports';
import { hotelAt, hotelMapsUrl, hotelDirectionsUrl, hotelTelUrl, savesAsAnother } from '../data/hotels';
import { hotelCard, nowParts } from '../data/hotelBoard';

const W = CARD.auto;
const CHROME = 250;   // o que a folha tem além do corpo (a pega, o título em duas linhas, o botão largo e as margens)

export default function HotelSheet({ visible, onClose, station = null, idx = 0, view = false }) {
  const { lang, hotels, duties, base, homeBaseAt, saveHotel, saveHotelAt, addHotelAlt, makeHotelCurrent, removeHotelAt, restoreHotels, notify } = useContext(AppContext);
  const { height: winH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const kb = useKeyboardHeight();
  const l = (pt, en) => (lang === 'en' ? en : pt);

  const [mode, setMode] = useState('form');   // 'card' a ver · 'form' a escrever · 'other' a juntar outro no mesmo aeroporto
  const [at, setAt] = useState(0);            // que hotel do aeroporto (0 = o atual)
  const [st, setSt] = useState('');
  const [stQuery, setStQuery] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [attempted, setAttempted] = useState(false);
  const snap = useRef('');
  const scRef = useRef(null);
  const fromCard = useRef(false);
  const lastCard = useRef(null);
  const ys = useRef({});

  const top = () => { if (scRef.current) scRef.current.scrollTo({ y: 0, animated: false }); };
  const fill = (code, i, other = false) => {
    const cur = (!other && code && hotels && hotelAt(hotels[code], i)) || {};
    const v = [cur.name || '', cur.phone || '', cur.note || ''];
    setName(v[0]); setPhone(v[1]); setNote(v[2]); setStQuery(''); setAttempted(false);
    snap.current = JSON.stringify(v);
  };
  useEffect(() => {
    if (!visible) return;
    const code = String(station || '').toUpperCase();
    const card = !!(view && code && hotels && hotelAt(hotels[code], idx));
    fromCard.current = card;
    setSt(code); setAt(idx); setMode(card ? 'card' : 'form'); fill(code, idx); top();
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const live = mode === 'card' ? hotelCard({ hotels, duties, base: homeBaseAt || base, now: nowParts(), lang }, st, at) : null;
  if (live) lastCard.current = live;
  const card = mode === 'card' ? live || lastCard.current : null;   // apagado: o que lá estava, enquanto a folha desce
  const writing = mode !== 'card';
  const dirty = writing && JSON.stringify([name, phone, note]) !== snap.current;
  const close = () => { if (dirty) { confirmDiscard(lang, onClose); return; } onClose && onClose(); };
  const toCard = (i = at) => { setAt(i); setMode('card'); setAttempted(false); top(); };
  const back = () => { if (dirty) { confirmDiscard(lang, () => toCard()); return; } select(); toCard(); };
  const write = (m) => { select(); fill(st, at, m === 'other'); setMode(m); top(); };

  // ── a ver ──
  const open = (url) => { select(); Linking.openURL(url).catch(() => {}); };
  const makeCurrent = () => { success(); makeHotelCurrent(st, at); toCard(0); };
  // DESFAZER em vez de confirmar (design/desfazer.html): apaga já e o aviso traz "Desfazer"; repõe-se o registo inteiro do aeroporto.
  const del = () => {
    const kept = (hotels || {})[st], heir = at === 0 && card.others.length ? card.others[0].name : null;
    warning(); removeHotelAt(st, at); onClose && onClose();
    if (notify) notify(l('Hotel apagado', 'Hotel deleted'), heir ? l(`O atual passa a ser ${heir}`, `${heir} is now the current one`) : card.name, 'del',
      { label: l('Desfazer', 'Undo'), onPress: () => { success(); restoreHotels(st, kept); } });
  };

  // ── a escrever ──
  // Estação manual = escolhida do CATÁLOGO real (data/airports.js, como a rota) — mata o erro silencioso do typo ("FCN") que gravava
  // um hotel numa estação que nunca batia certo. A derivada da escala passa como vem (a fonte manda).
  const sugg = useMemo(() => (!station && !st && stQuery.trim().length >= 2 ? searchAirports(stQuery, 6) : []), [station, st, stQuery]);
  // Encadeamento do teclado (como o criar-conta): estação→Nome→Telefone→Nota; o "done" da Nota grava. SEM autofocus na abertura da
  // folha — Modal+teclado no iOS (lição do OTP).
  const nameRef = useRef(null);
  const phoneRef = useRef(null);
  const noteRef = useRef(null);
  const pickSt = (iata) => { select(); setSt(iata); setStQuery(''); setTimeout(() => nameRef.current && nameRef.current.focus(), 100); };
  const clearSt = () => { select(); setSt(''); };
  const stOk = station ? /^[A-Z]{3}$/.test(st) : !!airportInfo(st);
  const another = savesAsAnother(hotels, st, { fixed: !!station, other: mode === 'other' });
  const save = () => {
    if (!stOk || !name.trim()) { setAttempted(true); warning(); return; }
    const data = { name: name.trim(), phone: phone.trim() || null, note: note.trim() || null };
    if (another) addHotelAlt(st, data);
    else if (at) saveHotelAt(st, at, data);
    else saveHotel(st, data);
    success();
    if (fromCard.current) toCard(another ? 0 : at); else onClose && onClose();
  };

  // Ao tocar num campo, ele sobe para ficar à vista por cima do teclado (o corpo da folha encolhe).
  const field = (key) => ({ onFocus: () => setTimeout(() => { if (scRef.current) scRef.current.scrollTo({ y: Math.max(0, (ys.current[key] || 0) - SPACE.sm), animated: true }); }, 280) });
  const place = (key) => (e) => { ys.current[key] = e.nativeEvent.layout.y; };

  const fixing = mode === 'form' && fromCard.current;
  const city = cityName(st, lang) || st;
  const cur = (hotels || {})[st];
  const bodyMax = Math.max(180, Math.min(Math.round(winH * 0.64), winH - kb - insets.top - CHROME));
  return (
    <PeleSheet visible={visible} onClose={close} bg={W.sheet}>
      {card ? (
        <SheetHeader card title={card.name} titleLines={4} sub={[card.place, card.current == null ? null : card.current ? l('o atual', 'the current one') : l('não é o atual', 'not the current one')].filter(Boolean).join(' · ')}
          onClose={close} closeLabel={t('common.close', lang)} style={s.head} />
      ) : (
        <SheetHeader card title={another ? l('Outro hotel', 'Another hotel') : fixing ? l('Editar o hotel', 'Edit the hotel') : l('Hotel da pernoita', 'Night-stop hotel')} onClose={close} closeLabel={t('common.close', lang)}
          onBack={fromCard.current ? back : null} backLabel={l('Voltar ao hotel', 'Back to the hotel')} style={s.head} />
      )}
      {/* keyboardShouldPersistTaps: as sugestões do aeroporto tocam-se COM o teclado aberto. */}
      <ScrollView ref={scRef} style={{ maxHeight: bodyMax }} contentContainerStyle={card ? s.bodyCard : s.body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {card ? (
          <>
            {card.phone
              ? <FieldAction label={l('Telefone', 'Phone')} value={card.phone} glyph="phone" onPress={() => open(hotelTelUrl(card.phone))} hint={l('Liga ao hotel', 'Calls the hotel')} />
              : <FieldAction label={l('Telefone', 'Phone')} empty={l('Juntar o telefone', 'Add the phone')} glyph="plus" onPress={() => write('form')} />}
            <FieldAction label={l('Mapa', 'Map')} value={l('Ver onde fica', 'See where it is')} glyph="pin" onPress={() => open(hotelMapsUrl(card.name, st, Platform.OS))} hint={l('Abre os Mapas', 'Opens Maps')} />
            {card.note ? <Field label={l('Nota', 'Note')} text={card.note} />
              : <FieldAction label={l('Nota', 'Note')} empty={l('Juntar uma nota', 'Add a note')} glyph="plus" onPress={() => write('form')} />}
            {card.next ? (
              <Field label={l('Dormes lá', 'You sleep there')} value={card.next.value} sub={card.next.then} />
            ) : null}
            {card.stays ? <Field label={card.stays.year ? l(`Estadias em ${st} este ano`, `Stays at ${st} this year`) : l(`Última estadia em ${st}`, `Last stay at ${st}`)} text={card.stays.value} /> : null}
            {card.others.map((o) => (
              <FieldAction key={o.idx} small label={o.idx === 0 ? l(`O atual em ${st}`, `The current one at ${st}`) : l(`Outro hotel em ${st}`, `Another hotel at ${st}`)} value={o.name} glyph="chevron" onPress={() => { select(); toCard(o.idx); }} hint={l('Abre esse hotel', 'Opens that hotel')} />
            ))}
            <View style={s.acts}>
              <PillButton label={l('Editar', 'Edit')} onPress={() => write('form')} />
              {card.current === false
                ? <PillButton label={l('Tornar o atual', 'Make current')} onPress={makeCurrent} hint={l('O Início, a Escala e os Mapas passam a usar este', 'Home, Roster and Maps switch to this one')} />
                : <PillButton label={l('Juntar outro', 'Add another')} onPress={() => write('other')} a11yLabel={l(`Juntar outro hotel em ${st}`, `Add another hotel at ${st}`)} />}
              <TouchableOpacity onPress={del} activeOpacity={0.7} style={s.del} accessibilityRole="button" accessibilityLabel={l(`Apagar ${card.name}`, `Delete ${card.name}`)}>
                <Icon name="trash" size={16} color={W.ink} />
                <Text style={[TXT3.act, { color: W.ink }]} allowFontScaling={false}>{l('Apagar', 'Delete')}</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <>
            {stOk ? (
              // O aeroporto da pernoita no quadradinho da cor do repouso (vem da escala; escolhido à mão, troca-se).
              <View style={s.stn}>
                <View style={[s.stq, { backgroundColor: W.rest }]}><Text style={[TXT3.pill, { color: CARD.onCard }]} allowFontScaling={false}>{st}</Text></View>
                <View style={s.flex}>
                  <Text style={[TXT3.slimTitle, { color: W.ink }]} numberOfLines={1}>{city}</Text>
                  <Text style={[TXT3.slimSub, { color: W.tabSub }]} numberOfLines={1}>{l('o aeroporto da pernoita', 'the night-stop airport')}</Text>
                </View>
                {!station ? (
                  <TouchableOpacity onPress={clearSt} hitSlop={14} accessibilityRole="button" accessibilityLabel={l('Trocar aeroporto', 'Change airport')}>
                    <Text style={[TXT3.act, { color: W.ink }]}>{l('Trocar', 'Change')}</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : (
              <>
                <FieldInput label={l('Aeroporto da pernoita', 'Night-stop airport')} value={stQuery} onChangeText={setStQuery}
                  placeholder={l('ex. Funchal ou FNC', 'e.g. Funchal or FNC')} autoCapitalize="words" autoCorrect={false}
                  error={attempted && !stOk ? l('Escolhe o aeroporto na lista.', 'Pick the airport from the list.') : null} />
                {sugg.length > 0 ? (
                  <View style={s.drop}>
                    {sugg.map((r, i) => {
                      const c = cityName(r.iata, lang) || r.city || r.name;
                      return (
                        <TouchableOpacity key={r.iata} style={[s.dOpt, i > 0 && s.dOptRule]} activeOpacity={0.7} onPress={() => pickSt(r.iata)} accessibilityRole="button" accessibilityLabel={`${r.iata} · ${c}`}>
                          <View style={[s.stq, s.stqSm, { backgroundColor: W.rest }]}><Text style={[TXT3.dur, { color: CARD.onCard }]} allowFontScaling={false}>{r.iata}</Text></View>
                          <View style={s.flex}>
                            <Text style={[TXT3.lineVal, { color: W.ink }]} numberOfLines={1}>{c}</Text>
                            <Text style={[TXT3.slimSub, { color: W.tabSub }]} numberOfLines={1}>{[r.name, r.cc].filter(Boolean).join(' · ')}</Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ) : null}
              </>
            )}

            {/* O nome é a CHAVE dos Mapas (não temos coordenadas) — ensina-se aqui, uma vez. */}
            <Text read style={[TXT3.cardSub, s.expl]}>{another && cur
              ? l(`Passa a ser o atual em ${city}. ${cur.name} fica guardado como outro hotel.`, `It becomes the current one for ${city}. ${cur.name} stays saved as another hotel.`)
              : fixing ? l('O Maps procura por este nome: escreve-o como está na porta do hotel.', 'Maps searches by this name: write it as it is on the hotel door.')
              : l('Guarda-se por aeroporto: na próxima pernoita já cá está. O Maps procura por este nome, por isso escreve-o como está na porta do hotel.', 'Saved per airport: it will be here for your next night stop. Maps searches by this name, so write it as it is on the hotel door.')}</Text>

            <View onLayout={place('name')}><FieldInput ref={nameRef} label={l('Nome do hotel', 'Hotel name')} value={name} onChangeText={setName} {...field('name')}
              placeholder={l('ex. Hotel Girassol', 'e.g. Hotel Girassol')} autoCorrect={false} maxLength={60}
              returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => phoneRef.current && phoneRef.current.focus()}
              error={attempted && !name.trim() ? l('Falta o nome.', 'Name missing.') : null} /></View>
            {/* phone-pad não tem "next" no iOS — o encadeamento vale no Android; no iOS toca-se na Nota. */}
            <View onLayout={place('phone')}><FieldInput ref={phoneRef} label={l('Telefone · opcional', 'Phone · optional')} value={phone} onChangeText={setPhone} {...field('phone')}
              placeholder="+351 …" keyboardType="phone-pad" maxLength={24}
              returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => noteRef.current && noteRef.current.focus()} /></View>
            {/* O exemplo ensina a nota — "a 15 min" é conhecimento do próprio, ganho na 1.ª estadia (a app não inventa minutos; o
                tempo do caminho é o dos Mapas). */}
            <View onLayout={place('note')}><FieldInput ref={noteRef} label={l('Nota · opcional', 'Note · optional')} value={note} onChangeText={setNote} {...field('note')}
              placeholder={l('ex. a 15 min do aeroporto', 'e.g. 15 min from the airport')}
              maxLength={120} multiline returnKeyType="done" blurOnSubmit onSubmitEditing={save} /></View>
          </>
        )}
      </ScrollView>
      {card ? (
        <WideButton label={l('Caminho para o aeroporto', 'Directions to the airport')} onPress={() => open(hotelDirectionsUrl(card.name, st, Platform.OS, cityName(st, 'en') || ''))}
          hint={l('Abre os Mapas, com o tempo e o trânsito', 'Opens Maps, with time and traffic')} style={s.wide} />
      ) : (
        <>
          <View style={s.priv}><Icon name="lock" size={13} color={W.tabSub} /><Text style={[TXT.caption, { color: W.tabSub }]}>{l('Guardado na tua conta', 'Saved to your account')}</Text></View>
          <WideButton label={t('common.save', lang)} onPress={save} />
        </>
      )}
    </PeleSheet>
  );
}

const s = StyleSheet.create({
  head: { paddingHorizontal: 0, paddingTop: 0 },
  body: { gap: SPACE.sm, paddingBottom: SPACE.sm },
  bodyCard: { paddingBottom: SPACE.sm },
  flex: { flex: 1, minWidth: 0 },
  acts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: SPACE.sm, paddingTop: SPACE.lg },
  del: { flexDirection: 'row', alignItems: 'center', gap: SPACE.s, minHeight: 44, marginLeft: 'auto', paddingLeft: SPACE.sm },
  wide: { marginTop: SPACE.sm },
  stn: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md },
  stq: { width: 44, height: 44, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' },
  stqSm: { width: 36, height: 36, borderRadius: RADIUS.sm },
  expl: { color: W.tabSub },
  drop: { borderRadius: RADIUS.lg, backgroundColor: W.neutral, paddingHorizontal: SPACE.md },
  dOpt: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingVertical: SPACE.sm },
  dOptRule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: CARD.rule },
  priv: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACE.s, paddingVertical: SPACE.sm },
});
