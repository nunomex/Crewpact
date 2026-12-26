import { Alert } from 'react-native';
import { warning } from './haptics';

// Confirmação de DESCARTE partilhada (dirty-check dos forms). Alert NATIVO de propósito:
// fica por cima de um Modal fullScreen nos 2 SO — é a convenção: toda a pergunta de sim ou não é o Alert
// nativo (docs/design-system.md §4; a janela da app para isto saiu a 2026-12-26). Sair da conta: data/confirmSignOut.js.
// Uma só cópia do texto → o mesmo fraseado em todos os forms.
export function confirmDiscard(lang, onDiscard, { title, sub, discardLabel } = {}) {
  const l = (pt, en) => (lang === 'en' ? en : pt);
  warning();
  Alert.alert(
    title || l('Descartar alterações?', 'Discard changes?'),
    sub || l('O que preencheste ainda não foi guardado.', 'What you entered has not been saved yet.'),
    [
      { text: l('Continuar a editar', 'Keep editing'), style: 'cancel' },
      { text: discardLabel || l('Descartar', 'Discard'), style: 'destructive', onPress: onDiscard },
    ],
  );
}
