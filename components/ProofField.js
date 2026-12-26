// CrewPact · "Confirma que és tu", dentro das folhas da conta (mudar a palavra-passe, mudar o e-mail, apagar a conta).
// 2026-11-02: com a entrada por código há contas SEM palavra-passe, e a Apple exige que se consiga apagar a conta dentro da app: vale a
// palavra-passe atual OU um código para o e-mail da conta. 2026-12-26 (a 1 de design/conta-3.html): um campo das folhas; tocar em "Não
// tens?" manda logo o código e troca o campo pelas seis caixas.
//
//   <ProofField email={user.email} value={proof} onChange={setProof} error={err} lang={lang} onDone={() => …o campo a seguir} />
//   proveOwnership(user.email, proof, lang)   (data/auth.js) → e, se passou, codeSpent()
import React, { useEffect, useRef, useState } from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Text } from './Text';
import OTPInput from './OTPInput';
import { PasswordInput } from './Field';
import { StepNote, entradaTxt as E, say } from './Entrada';
import { CARD, TXT3, SPACE } from '../data/constants';
import { PROOF0 } from '../data/accountForms';
import { requestEmailCode } from '../data/auth';
import { success, warning } from '../data/haptics';

const AGAIN = 60;                    // o Supabase só aceita um código por minuto e por e-mail
// O último código pedido fica fora da folha: quem a fecha para ir ver o e-mail e volta usa o mesmo, sem esperar nem pedir outro.
let sent = { email: null, at: 0 };
const sentAgo = (email) => { const t = (Date.now() - sent.at) / 1000; return sent.email === email && t >= 0 ? t : Infinity; };
export const codeSpent = () => { sent = { email: null, at: 0 }; };

export default function ProofField({ email, value, onChange, error, lang = 'pt', disabled = false, onFocus, onReveal, onDone }) {
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const v = value || PROOF0;
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [left, setLeft] = useState(() => Math.max(0, Math.ceil(AGAIN - sentAgo(email))));
  const alive = useRef(true), now = useRef(v);
  now.current = v;
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    if (left <= 0) return undefined;
    const id = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);

  const toCode = () => { onChange({ ...PROOF0, mode: 'code' }); if (onReveal) onReveal(); };
  const send = async () => {
    if (busy || disabled) return;
    setMsg('');
    if (left > 0) { if (v.mode !== 'code') toCode(); return; }   // já há um código a caminho
    setBusy(true);
    let r;
    try { r = await requestEmailCode(email || '', lang); } catch { r = { ok: false, error: l('Não deu para enviar o código. Tenta outra vez.', 'Could not send the code. Try again.') }; }
    if (!alive.current) return;
    setBusy(false);
    if (!r.ok) { setMsg(r.error); warning(); return; }
    sent = { email, at: Date.now() }; setLeft(AGAIN); success();
    if (now.current.mode === 'code') say(l('Código reenviado', 'Code resent')); else toCode();
  };
  const link = (label, onPress, off) => (
    <TouchableOpacity style={s.link} onPress={onPress} disabled={!!off} accessibilityRole="button" accessibilityState={{ disabled: !!off, busy }}>
      <Text style={E.link} maxFontSizeMultiplier={1.3}>{label}</Text>
    </TouchableOpacity>
  );

  if (v.mode !== 'code') {
    return (
      <View>
        <PasswordInput lang={lang} label={l('Palavra-passe atual', 'Current password')} value={v.pw} onChangeText={(pw) => { setMsg(''); onChange({ ...v, pw }); }}
          error={error || null} editable={!disabled} textContentType="password" autoComplete="current-password" onFocus={onFocus} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={onDone} />
        {msg ? <StepNote tone="stop">{msg}</StepNote> : null}
        {link(busy ? l('A enviar o código…', 'Sending the code…') : l('Não tens? Recebe um código por e-mail', 'Don’t have one? Get a code by email'), send, busy || disabled)}
      </View>
    );
  }
  return (
    <View style={s.code}>
      <Text read style={[TXT3.line, s.sent]}>{l('Enviámos um código de 6 dígitos para ', 'We sent a 6-digit code to ')}<Text style={E.strong}>{email}</Text></Text>
      <OTPInput value={v.code} onChange={(code) => { setMsg(''); onChange({ ...v, code }); if (code.length === 6 && onDone) onDone(); }} />
      {error || msg ? <StepNote tone="stop">{error || msg}</StepNote> : null}
      {left > 0 ? <Text style={[E.note, s.wait]} maxFontSizeMultiplier={1.3}>{l(`Reenviar em ${left} s`, `Resend in ${left} s`)}</Text>
        : link(busy ? l('A enviar o código…', 'Sending the code…') : l('Reenviar o código', 'Resend the code'), send, busy || disabled)}
      {link(l('Usar a palavra-passe', 'Use your password'), () => { setMsg(''); onChange(PROOF0); }, disabled)}
    </View>
  );
}

const s = StyleSheet.create({
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  code: { paddingTop: SPACE.sm },
  sent: { color: CARD.auto.soft },
  wait: { minHeight: 44, textAlignVertical: 'center', paddingVertical: SPACE.md },
});
