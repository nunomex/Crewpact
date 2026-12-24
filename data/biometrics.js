// CrewPact · O FACE ID (ou o Touch ID, ou o código do telemóvel) — o único sítio que fala com o módulo do iPhone (trancado no test:lock).
// O que cada resposta quer dizer decide-o data/lockDoor.js. Na Expo Go não há Face ID: o iPhone pede logo o código.
import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { ownPrompt } from './ownPrompt';
import { verdict, sensorOf } from './lockDoor';
import { t } from './i18n';

// Pede para provar que és tu: 'ok' · 'cancel' · 'away' · 'fail' · 'none' · 'odd'. O código do telemóvel fica sempre como alternativa.
export async function askOwner(promptMessage, lang) {
  try { return verdict(await ownPrompt(() => LocalAuthentication.authenticateAsync({ promptMessage, cancelLabel: t('common.cancel', lang), disableDeviceFallback: false }))); }
  catch { return 'odd'; }
}

// O sensor lê-se uma vez por abertura da app; antes disso supõe-se o do iPhone de hoje, para o ícone não trocar à vista.
let types = Platform.OS === 'ios' ? [LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION] : [];
export const lastSensor = (lang) => sensorOf(types, Platform.OS, lang);
export async function readSensor(lang) {
  try { types = await LocalAuthentication.supportedAuthenticationTypesAsync(); } catch { types = []; }
  return lastSensor(lang);
}

// O telemóvel tem a cara ou o dedo registados? Sem resposta do iPhone, não se promete.
export async function hasBiometrics() {
  try {
    const [hw, enrolled] = await Promise.all([LocalAuthentication.hasHardwareAsync(), LocalAuthentication.isEnrolledAsync()]);
    return !!(hw && enrolled);
  } catch { return false; }
}
