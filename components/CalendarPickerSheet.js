import React, { useState, useEffect, useContext } from 'react';
import { View, StyleSheet, ScrollView, Modal, Platform } from 'react-native';
import { Text } from './Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CARD, TXT3, SPACE } from '../data/constants';
import { AppContext } from '../data/appContext';
import { success } from '../data/haptics';
import SheetHeader from './SheetHeader';
import { WideButton } from './PillButton';
import MarkRow from './MarkRow';
import CalendarList from './CalendarList';

// Folha de seleção do calendário do TELEMÓVEL: lista os calendários (listCalendars) e o
// utilizador escolhe qual tem a escala. O id escolhido é guardado no App e passamos a ler
// SÓ esse. A permissão já foi concedida antes de abrir esta folha (botão "Ligar").
// Desenho C1 (2026-11-14, design/janela-sincronizar.html): "Fechar" escrito · folha branca · cada calendário numa linha com a
// cor dele no quadradinho e o visto a tinta no escolhido · a dica numa linha neutra · "Usar este calendário" largo no fundo.
export default function CalendarPickerSheet({ visible, onClose, onSelect, currentId = null }) {
  const { lang } = useContext(AppContext);
  const insets = useSafeAreaInsets();
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const [cals, setCals] = useState([]);
  const [sel, setSel] = useState(currentId);

  useEffect(() => { if (visible) { setSel(currentId); setCals([]); } }, [visible, currentId]);

  const confirm = () => { if (!sel) return; success(); const c = cals.find((x) => x.id === sel); onSelect && onSelect(sel, c ? c.title : null); onClose && onClose(); };

  const W = CARD.auto;
  return (
    // Superfície LEVE (uma escolha): pageSheet no iOS (gesto de arrasto do sistema).
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}>
      <View style={[s.page, { paddingTop: Platform.OS === 'ios' ? SPACE.lg : Math.max(insets.top, SPACE.md), paddingBottom: Math.max(insets.bottom, SPACE.lg) }]}>
        <SheetHeader card title={l('Escolher calendário', 'Choose calendar')} onClose={onClose} closeLabel={l('Fechar', 'Close')} />
        <ScrollView style={s.flex} contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
          <Text read style={[TXT3.cardSub, s.lead]}>{l('Escolhe o calendário do telemóvel onde tens a escala. A app passa a ler só esse; os outros ficam de fora.', 'Choose the phone calendar that holds your roster. The app reads only that one; the others stay out.')}</Text>
          {visible ? <CalendarList selected={sel} onPick={(c) => setSel(c.id)} onLoad={setCals} lang={lang} /> : null}
          {cals.length ? (
            <MarkRow mark={{ icon: 'bulb' }} title={l('Dica', 'Tip')}
              sub={l('Se a escala partilha o calendário com eventos pessoais (aniversários, jantares…), subscreve o feed do eCrew como um calendário próprio e escolhe esse: assim só entram serviços.', 'If your roster shares a calendar with personal events (birthdays, dinners…), subscribe the eCrew feed as its own calendar and pick that one: then only duties get in.')} />
          ) : null}
        </ScrollView>
        <View style={s.foot}>
          <WideButton onPress={confirm} disabled={!sel} label={l('Usar este calendário', 'Use this calendar')} />
        </View>
      </View>
    </Modal>
  );
}

// C1 (2026-11-14): a folha branca da 3.0, as linhas com o quadradinho (MarkRow) e o botão largo no fundo (WideButton).
const s = StyleSheet.create({
  flex: { flex: 1 },
  page: { flex: 1, backgroundColor: CARD.auto.sheet },
  body: { paddingHorizontal: SPACE.lgPlus, paddingBottom: SPACE.xl },
  lead: { color: CARD.auto.tabSub, paddingBottom: SPACE.sm },
  foot: { paddingHorizontal: SPACE.lgPlus, paddingTop: SPACE.sm },
});
