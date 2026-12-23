import React, { useContext, useRef } from 'react';
import { Alert } from 'react-native';
import { AppContext } from '../data/appContext';
import { doneMessage } from '../data/rosterImport';
import { sncToRegister } from '../data/disruption';
import { claimState } from '../data/changesBoard';
import { success } from '../data/haptics';
import RosterImportSheet from './RosterImportSheet';

// REVER A ESCALA, por cima de onde se está (a opção 1 de design/rever-mudanca.html, escolhida pelo Nuno a 2026-12-23): a mesma
// janela no Início e na Escala, com o que vem depois de confirmar — a mensagem, a pergunta da SNC e a releitura das alterações.
// Antes isto vivia só na Escala, e rever a partir do Início mudava de aba e deixava lá quem a abriu.
export default function RosterReview({ visible, source = 'calendar', onConnect, onClose }) {
  const { lang, ae: aeNow, isPilot, rosterLog, aeEvents, addAeEvents, claims, notify, checkRosterChanges } = useContext(AppContext);
  const l = (pt, en) => (lang === 'en' ? en : pt);
  // sempre o arquivo mais recente: a pergunta da SNC faz-se depois de gravar, já noutro desenho do ecrã
  const src = useRef({ log: [], events: [] });
  src.current = { log: rosterLog || [], events: aeEvents || [] };
  const done = (r) => {
    const m = doneMessage(r, lang);
    if (m && notify) notify(m.title, m.sub, 'imported');
    if (!r.saved) return;
    // SNC (deteta→confirma): PROPÕE somar aos Extras, nunca soma sozinho. Regra do AE (Art. 63.º SPAC · Cl. 66.ª
    // SNPVAC, lidos no BTE 2026-11-04): no máximo UM por serviço — o novo serviço vs o planeado 48 h antes, ≥ 2 h;
    // sem assistência; sem os dias que já têm SNC (data/disruption.js sncToRegister, golden test:disruption).
    // Antes: um SNC por CADA mudança nos 7 dias seguintes, sem 48 h nem 2 h (3 SNC num só serviço de teste).
    const hasSnc = !!(aeNow && Array.isArray(aeNow.EXTRA_KINDS) && aeNow.EXTRA_KINDS.some((k) => k.id === 'snc'));
    if (!hasSnc || !addAeEvents) return;
    setTimeout(() => {
      const list = sncToRegister(src.current.log, { isPilot: !!isPilot, events: src.current.events, skip: (c) => claimState(c, { claims }) === 'out' });
      const cand = { total: list.length, dates: list.map((x) => x.date) };
      if (!cand.total) return;
      Alert.alert(
        l('Alterações de última hora', 'Short-notice changes'),
        l(`${cand.total === 1 ? '1 serviço mudou' : `${cand.total} serviços mudaram`} 2 h ou mais nas 48 h antes (${isPilot ? 'Art. 65.º' : 'Cl. 66.ª'}). Não é devido se foste chamado de assistência, nem se a alteração veio, nas 12 h seguintes, de um aeroporto inoperacional ou de uma greve de uma agência externa ou de um subcontratante (${isPilot ? 'n.os 4 e 5' : 'n.os 3 e 4'}). Registar ${cand.total === 1 ? 'o SNC' : 'os SNC'} nos Extras do mês (um por serviço)? Se caiu num dia de folga publicada, marca DDO/WFLY/IDO no próprio serviço.`,
          `${cand.total} dut${cand.total === 1 ? 'y' : 'ies'} moved 2 h or more within 48 h (${isPilot ? 'Art. 65' : 'Cl. 66'}). Not due if you were called from standby, or if the change came, within 12 h, from an inoperative airport or a strike by an external agency or subcontractor (${isPilot ? 'nos. 4 and 5' : 'nos. 3 and 4'}). Log the SNC in the month's extras (one per duty)? If it fell on a published day off, mark DDO/WFLY/IDO on the duty itself.`),
        [
          { text: l('Agora não', 'Not now'), style: 'cancel' },
          { text: l(`Registar +${cand.total} SNC`, `Log +${cand.total} SNC`), onPress: () => {
            addAeEvents(cand.dates.map((dt) => ({ date: dt, type: 'snc' })));
            success();
          } },
        ],
      );
    }, 600);
  };
  return (
    <RosterImportSheet visible={visible} initialSource={source} onConnect={onConnect} onDone={done}
      onClose={() => { onClose(); checkRosterChanges && checkRosterChanges(); }} />
  );
}
