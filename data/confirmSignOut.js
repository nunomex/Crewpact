// "Sair da conta?" — a mesma pergunta no Perfil e no bloqueio (a A de design/conta-3.html, 2026-12-26): o aviso do iPhone, que toda a
// gente conhece e que fica por cima de uma folha aberta. Diz o que se perde: para voltar a entrar é preciso internet.
import { Alert } from 'react-native';

export default function confirmSignOut(lang, onYes) {
  const l = (pt, en) => (lang === 'en' ? en : pt);
  Alert.alert(l('Sair da conta?', 'Sign out?'), l('Para voltares a entrar precisas de internet.', 'You need internet to sign in again.'), [
    { text: l('Cancelar', 'Cancel'), style: 'cancel' },
    { text: l('Sair', 'Sign out'), style: 'destructive', onPress: onYes },
  ]);
}
