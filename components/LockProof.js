// CrewPact · A OUTRA FORMA DE ABRIR (2026-12-24) — a página por cima da porta (screens/LockScreen.js) quando o Face ID não serve: a
// palavra-passe da conta ou um código por e-mail. Prova que és tu e abre A MESMA sessão, sem sair da conta. No aspeto da entrada
// (components/Entrada). Quem criou a conta com um código não tem palavra-passe: por isso as duas formas estão à vista e o teclado não
// se abre sozinho. "Sair da conta" vive aqui, e não na porta, e pergunta antes: para voltar a entrar é preciso internet.
import React, { useEffect, useRef, useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Platform, Keyboard, Linking, Alert } from 'react-native';
import { Text } from './Text';
import Animated from 'react-native-reanimated';
import Entrada, { StepNote, entradaTxt as E, useKeyboardOpen, useSlide, say } from './Entrada';
import OTPInput from './OTPInput';
import { PasswordInput } from './Field';
import { WideButton } from './PillButton';
import { useShake } from './MenuPieces';
import { SPACE } from '../data/constants';
import { proveOwnership, requestEmailCode } from '../data/auth';
import { warning, success } from '../data/haptics';

const AGAIN = 60;                    // o Supabase só aceita um código por minuto
const FRESH = 10 * 60;               // até aqui o último e-mail ainda serve: volta-se ao código sem pedir outro
// O último código pedido fica fora da página: ela sai (para ir ver o e-mail, por engano) e volta, e o código continua a valer.
let sent = { email: null, at: 0 };
const sentAgo = (email) => { const s = (Date.now() - sent.at) / 1000; return sent.email === email && s >= 0 ? s : Infinity; };

export default function LockProof({ email, lang, onBack, onOpen, onLogout }) {
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const { slide, go, reduce } = useSlide();
  const { style: shaken, shake } = useShake(reduce);
  const kb = useKeyboardOpen();
  const [step, setStep] = useState('pw');      // 'pw' | 'code'
  const [pw, setPw] = useState(''), [code, setCode] = useState('');
  const [busy, setBusy] = useState(null);      // 'prove' | 'send'
  const [err, setErr] = useState('');
  const [left, setLeft] = useState(() => Math.max(0, Math.ceil(AGAIN - sentAgo(email)))), [again, setAgain] = useState(false);
  const flying = useRef(false), alive = useRef(true), typed = useRef('');
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    if (left <= 0) return undefined;
    const id = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);

  // Um pedido de cada vez; o que chega depois de a página sair não mexe em nada.
  const call = async (what, ask) => {
    if (flying.current) return null;
    flying.current = true; setBusy(what); setErr('');
    let r;
    try { r = await ask(); } catch { r = { ok: false, error: l('Não deu para confirmar. Tenta outra vez.', 'Could not confirm. Try again.') }; }
    flying.current = false;
    if (!alive.current) return null;
    setBusy(null);
    if (!r.ok) { setErr(r.error); warning(); shake(); }
    return r;
  };
  const write = (v) => { typed.current = v; setCode(v); };
  const prove = async (proof) => {
    const r = await call('prove', () => proveOwnership(email, proof, lang));
    if (!r) return;
    if (r.ok) { sent = { email: null, at: 0 }; Keyboard.dismiss(); onOpen(); } else if (proof.mode === 'code') write('');
  };
  const send = async () => {
    const more = step === 'code';
    const r = await call('send', () => requestEmailCode(email || '', lang));
    if (r && r.ok) {
      success(); sent = { email, at: Date.now() }; setLeft(AGAIN); setAgain(more);
      if (more) say(l('Código reenviado', 'Code resent')); else toCode();
    }
    // os seis dígitos escritos enquanto o pedido corria ainda não foram verificados
    if (more && alive.current && typed.current.length === 6) prove({ mode: 'code', code: typed.current });
  };
  const toCode = () => { Keyboard.dismiss(); setErr(''); go(() => { write(''); setStep('code'); }); };
  const askLeave = () => Alert.alert(l('Sair da conta?', 'Sign out?'), l('Para voltares a entrar precisas de internet.', 'You need internet to sign in again.'), [
    { text: l('Cancelar', 'Cancel'), style: 'cancel' },
    { text: l('Sair', 'Sign out'), style: 'destructive', onPress: () => { sent = { email: null, at: 0 }; onLogout(); } },
  ]);
  const back = () => { if (step === 'code') { setErr(''); go(() => setStep('pw'), false); } else onBack(); };

  const link = (label, onPress, style, off) => (
    <TouchableOpacity style={[s.link, style]} hitSlop={{ top: SPACE.sm, bottom: SPACE.sm, left: 0, right: SPACE.sm }} onPress={onPress} disabled={!!off} accessibilityRole="button" accessibilityState={{ disabled: !!off }}>
      <Text style={E.link} maxFontSizeMultiplier={1.3}>{label}</Text>
    </TouchableOpacity>
  );
  const note = (text, live) => <Text style={[E.note, s.after]} maxFontSizeMultiplier={1.3} accessibilityLiveRegion={live ? 'polite' : 'none'}>{text}</Text>;
  // com o teclado aberto só fica a ação: sair da conta não se carrega sem querer
  const leave = kb ? null : link(l('Sair da conta', 'Sign out'), askLeave, s.leave);
  const pwStep = step === 'pw', waiting = sentAgo(email) < FRESH;   // já há um código a caminho
  return (
    <Entrada onBack={back} backLabel={l('Voltar', 'Back')} stepKey={step} slide={slide}
      title={pwStep ? l('Confirma que és tu', 'Confirm it is you') : l('Vê o teu e-mail', 'Check your email')}
      sub={pwStep ? l('Escreve a palavra-passe da tua conta.', 'Enter your account password.')
        : <>{l('Enviámos um código de 6 dígitos para ', 'We sent a 6-digit code to ')}<Text style={E.strong}>{email}</Text></>}
      footer={(
        <>
          {pwStep ? <WideButton label={l('Abrir', 'Open')} onPress={() => prove({ mode: 'pw', pw })} loading={busy === 'prove'} disabled={!pw || busy === 'send'} />
            : Platform.OS === 'ios' ? <WideButton outline glyph="mail" label={l('Abrir o Mail', 'Open Mail')} onPress={() => Linking.openURL('message://').catch(() => {})} /> : null}
          {leave}
        </>
      )}>
      <Animated.View style={shaken}>
        {pwStep ? (
          <>
            <PasswordInput lang={lang} label={l('Palavra-passe', 'Password')} value={pw} onChangeText={(v) => { setPw(v); setErr(''); }}
              placeholder={l('a tua palavra-passe', 'your password')} textContentType="password" autoComplete="current-password" returnKeyType="done"
              onSubmitEditing={() => { if (pw) prove({ mode: 'pw', pw }); }} />
            {err ? <StepNote tone="stop">{err}</StepNote> : null}
            <View style={s.other}>
              <Text style={E.note} maxFontSizeMultiplier={1.3}>{l('Não tens palavra-passe?', 'No password?')}</Text>
              {waiting ? link(l('Escreve o código que te enviámos', 'Enter the code we sent you'), toCode, null, !!busy)
                : link(busy === 'send' ? l('A enviar o código…', 'Sending the code…') : l('Recebe um código por e-mail', 'Get a code by email'), send, null, !!busy)}
            </View>
          </>
        ) : (
          <>
            <OTPInput value={code} onChange={(v) => { write(v); setErr(''); if (v.length === 6) prove({ mode: 'code', code: v }); }} />
            {err ? <StepNote tone="stop">{err}</StepNote> : null}
            {busy === 'prove' ? note(l('A verificar…', 'Checking…'), true)
              : left > 0 ? note(again ? l(`Código reenviado. Pedir outro em ${left} s`, `Code resent. Ask again in ${left} s`) : l(`Reenviar em ${left} s`, `Resend in ${left} s`))
                : link(l('Reenviar código', 'Resend code'), send, s.after, !!busy)}
          </>
        )}
      </Animated.View>
    </Entrada>
  );
}

const s = StyleSheet.create({
  link: { alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' },
  other: { paddingTop: SPACE.lg },
  after: { marginTop: SPACE.sm },
  leave: { alignSelf: 'center' },
});
