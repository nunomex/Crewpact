// CrewPact · Pedir o calendário ao iPhone, dentro da app (a Escala e a página "Companhia"). Devolve true com acesso.
// No iPhone, a 1.ª recusa já traz canAskAgain = false: abrir logo as Definições atirava para fora da app quem acabou de dizer que não
// (a auditoria do percurso, 2026-12-23). Diz-se porquê e a pessoa escolhe.
import { Alert, Linking } from 'react-native';
import { requestCalendarAccess } from '../data/calendar';

export default async function askCalendar(l) {
  const res = await requestCalendarAccess().catch(() => null);
  if (res?.granted) return true;
  if (res && res.canAskAgain === false) {
    Alert.alert(l('Sem acesso ao calendário', 'No calendar access'),
      l('Sem ele, a app não consegue ler a tua escala. Podes ligá-lo nas Definições do iPhone.', 'Without it, the app cannot read your roster. You can turn it on in iPhone Settings.'),
      [{ text: l('Agora não', 'Not now'), style: 'cancel' }, { text: l('Abrir as Definições', 'Open Settings'), onPress: () => Linking.openSettings() }]);
  }
  return false;
}
