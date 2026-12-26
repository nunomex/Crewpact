// O texto da app: respeita a letra grande do iPhone e pára em 1,4×, para caber nos cartões e nos campos de altura fixa.
// `read` = um texto para LER (uma explicação, a lei, um aviso por extenso): vai até 2×, como pedem as regras de acessibilidade (WCAG 1.4.4;
// o Nuno, 2026-12-26). Só onde o texto tem o ecrã para ele: nunca num cartão, num número, num botão ou com `numberOfLines`.
// Um texto que precise de outro limite di-lo em `maxFontSizeMultiplier`. O limite não pode viver em `Text.defaultProps`: o React 19
// deixou de o ler (medido a 2026-12-26: 356 textos cresciam sem limite). O guardião (`test:design`) não deixa importar o do react-native.
import React, { createContext, useContext } from 'react';
import { say } from '../data/spoken';
import { Text as NativeText, TextInput as NativeInput, unstable_TextAncestorContext as RNInside } from 'react-native';

export const FONT_MAX = 1.4;
export const FONT_READ = 2;
const Inside = RNInside || createContext(false);   // o nome é "unstable": se um dia sair do RN, a app não rebenta

// Um texto DENTRO de outro não leva limite: herda o de fora (com o seu próprio, crescia mais do que a frase onde está).
export function Text({ read = false, ...props }) {
  const nested = useContext(Inside);
  if (nested) return <NativeText {...props} />;
  const { children, accessibilityLabel } = props;
  const spoken = accessibilityLabel == null && typeof children === 'string' && children.includes('→') ? { accessibilityLabel: say(children) } : null;
  return <NativeText maxFontSizeMultiplier={read ? FONT_READ : FONT_MAX} {...props} {...spoken} />;
}

export function TextInput(props) { return <NativeInput maxFontSizeMultiplier={FONT_MAX} {...props} />; }
