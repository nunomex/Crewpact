// CrewPact · AS FOLHAS DA CONTA (a 1 de design/conta-3.html, escolhida pelo Nuno a 2026-12-26): mudar a palavra-passe, mudar o e-mail e
// apagar a conta. A REGRA DAS FOLHAS (design-system §11): campos, "Fechar" escrito e UMA ação larga no fundo, que sobe com o teclado.
// Antes eram janelas ao centro (CenterDialog), com outra letra e outros campos. O que cada uma exige: data/accountForms.js (golden).
//   · Todas pedem que confirmes que és tu (ProofField): quem pega num telemóvel desbloqueado não tranca o dono fora da conta. Confirmado
//     uma vez, a folha não volta a pedi-lo: um código por e-mail só serve uma vez.
//   · A meio de um pedido a folha não se fecha. Ao sair, o que se escreveu perde-se: a folha desmonta.
import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, TouchableOpacity, StyleSheet, Keyboard, Linking, Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './Text';
import PeleSheet from './PeleSheet';
import SheetHeader from './SheetHeader';
import OTPInput from './OTPInput';
import ProofField, { codeSpent } from './ProofField';
import { Field, FieldInput, FieldAction, PasswordInput } from './Field';
import { StepNote, entradaTxt as E, say } from './Entrada';
import { WideButton } from './PillButton';
import useKeyboardHeight from '../hooks/useKeyboardHeight';
import useReduceMotion from '../hooks/useReduceMotion';
import { CARD, TXT3, SPACE } from '../data/constants';
import { PROOF0, proofMiss, newPasswordMiss, deletePlan, deleteWord, deleteReady } from '../data/accountForms';
import { proveOwnership, changePassword, validatePassword, validateEmail, requestEmailChange, verifyEmailChange } from '../data/auth';
import { success, warning } from '../data/haptics';

const W = CARD.auto;
const FRAME = 18 + 16 + 30;   // a pega e as margens da PeleSheet, em cima e em baixo
const AGAIN = 60;             // o Supabase só aceita um código por minuto

// A folha: não se fecha enquanto um pedido corre (`busy.current`). O formulário só existe com ela aberta, e começa sempre vazio.
function Sheet({ visible, onClose, form }) {
  const busy = useRef(false);
  const close = () => { if (busy.current) return; Keyboard.dismiss(); onClose(); };
  return <PeleSheet visible={visible} onClose={close} bg={W.sheet}>{form(close, busy)}</PeleSheet>;
}

// Um pedido de cada vez; o que falhar sem resposta diz-se em `fail`.
function useAsk(busyRef, fail) {
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; busyRef.current = false; }; }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const ask = async (fn) => {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true);
    try { await fn(); } catch { if (alive.current) fail(); }
    busyRef.current = false;
    if (alive.current) setBusy(false);
  };
  return [busy, ask];
}

// O corpo desliza e encolhe com o teclado; o campo onde se escreve vem para cima.
function useReveal() {
  const reduce = useReduceMotion();
  const sc = useRef(null), ys = useRef({});
  return {
    sc,
    spot: (k) => ({ onLayout: (e) => { ys.current[k] = e.nativeEvent.layout.y; } }),
    show: (k) => setTimeout(() => { if (sc.current) sc.current.scrollTo({ y: Math.max(0, (ys.current[k] || 0) - SPACE.sm), animated: !reduce }); }, 280),
  };
}

function Body({ title, sub, onBack, onClose, lang, foot, sc, children }) {
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const kb = useKeyboardHeight();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [headH, setHeadH] = useState(56), [footH, setFootH] = useState(70);
  const max = Math.max(140, height - kb - insets.top - SPACE.md - FRAME - headH - footH);
  return (
    <>
      <View onLayout={(e) => setHeadH(Math.ceil(e.nativeEvent.layout.height))}>
        <SheetHeader card title={title} sub={sub} onClose={onClose} onBack={onBack} closeLabel={l('Fechar', 'Close')} backLabel={l('Voltar', 'Back')} style={s.head} />
      </View>
      <ScrollView ref={sc} style={{ maxHeight: max }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      <View style={[s.foot, kb ? s.footKb : null]} onLayout={(e) => setFootH(Math.ceil(e.nativeEvent.layout.height))}>{foot}</View>
    </>
  );
}

// "És tu?", uma vez por folha.
function useProof(email, lang, reveal) {
  const [proof, setProof] = useState(PROOF0), [err, setErr] = useState(''), [proven, setProven] = useState(false);
  const wrong = (e) => { setErr(e); reveal.show('proof'); };
  return {
    proof, proven,
    miss: () => { const e = proven ? null : proofMiss(proof, lang); if (e) wrong(e); return e; },
    prove: async () => {
      if (proven) return true;
      const r = await proveOwnership(email, proof, lang);
      if (r.ok) { codeSpent(); setProven(true); return true; }
      if (proof.mode === 'code') setProof({ ...proof, code: '' });
      wrong(r.error); warning(); if (proof.mode !== 'code') say(r.error);   // com o código, a nota já se lê sozinha (StepNote)
      return false;
    },
    field: (disabled, after) => (   // `after` = o campo que vem a seguir (o cursor passa para lá sozinho)
      <View {...reveal.spot('proof')}>
        {proven ? <Text read style={[TXT3.cardSub, s.done]}>{lang === 'en' ? 'You have already confirmed it is you.' : 'Já confirmaste que és tu.'}</Text>
          : <ProofField email={email} value={proof} onChange={(v) => { setErr(''); setProof(v); }} error={err} lang={lang} disabled={disabled}
            onFocus={() => reveal.show('proof')} onReveal={() => reveal.show('proof')} onDone={() => { if (after.current) after.current.focus(); }} />}
      </View>
    ),
  };
}

const oops = (lang) => (lang === 'en' ? 'That did not work. Try again.' : 'Não deu. Tenta outra vez.');

// ── Mudar a palavra-passe ──
function PasswordForm({ email, lang, onClose, busyRef, onDone }) {
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const reveal = useReveal(), me = useProof(email, lang, reveal);
  const [next, setNext] = useState(''), [err, setErr] = useState(''), nextRef = useRef(null);
  const [busy, ask] = useAsk(busyRef, () => setErr(oops(lang)));
  const save = () => {
    const a = me.miss(), b = newPasswordMiss(next, me.proof, (p) => validatePassword(p, true, lang), lang);
    setErr(b || '');
    if (a || b) { warning(); say(a || b); if (!a) reveal.show('next'); return; }
    ask(async () => {
      if (!(await me.prove())) return;
      const r = await changePassword(next, lang);
      if (!r.ok) { setErr(r.error); warning(); say(r.error); reveal.show('next'); return; }
      busyRef.current = false; success(); onDone();
    });
  };
  return (
    <Body title={l('Palavra-passe', 'Password')} onClose={onClose} lang={lang} sc={reveal.sc}
      foot={<WideButton label={l('Guardar', 'Save')} onPress={save} loading={busy} />}>
      {me.field(busy, nextRef)}
      <View {...reveal.spot('next')}>
        <PasswordInput ref={nextRef} lang={lang} label={l('Palavra-passe nova', 'New password')} value={next} onChangeText={(v) => { setNext(v); setErr(''); }} error={err || null}
          editable={!busy} textContentType="newPassword" autoComplete="new-password" returnKeyType="done" onSubmitEditing={save} onFocus={() => reveal.show('next')} />
        <Text read style={[TXT3.cardSub, s.help]}>{l('8 ou mais caracteres, com maiúsculas, minúsculas e um número. O olho mostra o que escreveste.', '8 or more characters, with upper and lower case and a number. The eye shows what you typed.')}</Text>
      </View>
    </Body>
  );
}

// ── Mudar o e-mail: és tu + o e-mail novo → o código que lá chega ──
function EmailForm({ email, lang, onClose, busyRef, onDone }) {
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const reveal = useReveal(), me = useProof(email, lang, reveal);
  const [step, setStep] = useState('ask');   // 'ask' | 'code'
  const [next, setNext] = useState(''), [code, setCode] = useState(''), [err, setErr] = useState('');
  const [left, setLeft] = useState(0);
  const sentTo = useRef(null), nextRef = useRef(null);
  const [busy, ask] = useAsk(busyRef, () => setErr(oops(lang)));
  useEffect(() => {
    if (left <= 0) return undefined;
    const id = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  const clean = next.trim().toLowerCase();
  const bad = (e) => { setErr(e); warning(); if (step === 'ask') say(e); };   // no passo do código, a nota já se lê sozinha (StepNote)
  const toCode = () => { setCode(''); setErr(''); setStep('code'); };
  const send = async () => {
    const r = await requestEmailChange(clean, email, lang);
    if (!r.ok) { bad(r.error); return false; }
    sentTo.current = clean; setLeft(AGAIN); success();
    return true;
  };
  const start = () => {
    const a = me.miss();
    const b = !clean ? l('Escreve o e-mail novo.', 'Enter the new email.') : validateEmail(clean, lang) || (clean === String(email || '').trim().toLowerCase() ? l('Esse já é o teu e-mail.', 'That is already your email.') : null);
    setErr(b || '');
    if (a || b) { warning(); say(a || b); if (!a) reveal.show('next'); return; }
    if (me.proven && sentTo.current === clean && left > 0) { toCode(); return; }   // voltou atrás: o código que já foi ainda serve
    ask(async () => { if (!(await me.prove())) return; if (await send()) toCode(); else reveal.show('next'); });
  };
  const verify = (v) => ask(async () => {
    const r = await verifyEmailChange(sentTo.current, v, lang);
    if (!r.ok) { setCode(''); bad(r.error); return; }
    busyRef.current = false; success(); onDone(r.user, sentTo.current);
  });
  if (step === 'code') {
    return (
      <Body title={l('Vê o teu e-mail', 'Check your email')} onBack={() => { if (!busy) { setErr(''); setStep('ask'); } }} onClose={onClose} lang={lang} sc={reveal.sc}
        foot={Platform.OS === 'ios' ? <WideButton outline glyph="mail" label={l('Abrir o Mail', 'Open Mail')} onPress={() => Linking.openURL('message://').catch(() => {})} /> : null}>
        <Text read style={[TXT3.line, s.soft]}>{l('Enviámos um código de 6 dígitos para ', 'We sent a 6-digit code to ')}<Text style={E.strong}>{sentTo.current}</Text></Text>
        <OTPInput value={code} onChange={(v) => { if (busy) return; setErr(''); setCode(v); if (v.length === 6) verify(v); }} />
        {err ? <StepNote tone="stop">{err}</StepNote> : null}
        {busy || left > 0 ? <Text style={[E.note, s.wait]} maxFontSizeMultiplier={1.3}>{busy ? l('A confirmar…', 'Checking…') : l(`Reenviar em ${left} s`, `Resend in ${left} s`)}</Text> : (
          <TouchableOpacity style={s.link} onPress={() => ask(async () => { if (await send()) say(l('Código reenviado', 'Code resent')); })} accessibilityRole="button">
            <Text style={E.link} maxFontSizeMultiplier={1.3}>{l('Reenviar o código', 'Resend the code')}</Text>
          </TouchableOpacity>
        )}
      </Body>
    );
  }
  return (
    <Body title={l('E-mail', 'Email')} sub={l(`agora, ${email || '—'}`, `now, ${email || '—'}`)} onClose={onClose} lang={lang} sc={reveal.sc}
      foot={<WideButton label={l('Enviar código', 'Send code')} onPress={start} loading={busy} />}>
      {me.field(busy, nextRef)}
      <View {...reveal.spot('next')}>
        <FieldInput ref={nextRef} label={l('E-mail novo', 'New email')} value={next} onChangeText={(v) => { setNext(v); setErr(''); }} error={err || null} editable={!busy} placeholder={l('nome@exemplo.pt', 'name@example.com')}
          keyboardType="email-address" autoCapitalize="none" autoCorrect={false} textContentType="emailAddress" autoComplete="email" returnKeyType="send" onSubmitEditing={start} onFocus={() => reveal.show('next')} />
      </View>
    </Body>
  );
}

// ── Apagar a conta: o que acontece e quando, uma cópia, e só depois o que confirma ──
function DeleteForm({ email, lang, onClose, busyRef, onExport, onDelete }) {
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const reveal = useReveal(), me = useProof(email, lang, reveal);
  const [word, setWord] = useState(''), [err, setErr] = useState(''), wordRef = useRef(null);
  const [plan] = useState(() => deletePlan(new Date(), lang));
  const [busy, ask] = useAsk(busyRef, () => setErr(oops(lang)));
  const ready = deleteReady({ word, proof: me.proof, proven: me.proven, lang }), W0 = deleteWord(lang);
  const go = () => {
    if (!ready) return;
    setErr('');
    ask(async () => {
      if (!(await me.prove())) return;
      const r = await onDelete();
      if (!r.ok) { setErr(r.error); warning(); }
    });
  };
  return (
    <Body title={l('Apagar a conta', 'Delete the account')} onClose={onClose} lang={lang} sc={reveal.sc}
      foot={(
        <>
          {err ? <StepNote tone="stop">{err}</StepNote> : null}
          <WideButton label={l('Apagar a conta', 'Delete the account')} bg={W.stop} fg={CARD.onCard} onPress={go} disabled={!ready} loading={busy}
            hint={ready ? undefined : l(`Confirma que és tu e escreve ${W0}`, `Confirm it is you and type ${W0}`)} />
        </>
      )}>
      {plan.map((p) => <Field key={p.k} label={p.k} text={p.t} />)}
      <FieldAction small label={l('Queres uma cópia?', 'Want a copy?')} value={l('Exportar os teus dados', 'Export your data')} glyph="share" onPress={onExport} />
      {me.field(busy, wordRef)}
      <View {...reveal.spot('word')}>
        <FieldInput ref={wordRef} label={l(`Escreve “${W0}” para confirmar`, `Type “${W0}” to confirm`)} value={word} onChangeText={(v) => { setWord(v); setErr(''); }} editable={!busy}
          autoCapitalize="characters" autoCorrect={false} returnKeyType="done" onFocus={() => reveal.show('word')} />
      </View>
    </Body>
  );
}

export const PasswordSheet = ({ visible, onClose, ...p }) => <Sheet visible={visible} onClose={onClose} form={(close, busy) => <PasswordForm {...p} onClose={close} busyRef={busy} />} />;
export const EmailSheet = ({ visible, onClose, ...p }) => <Sheet visible={visible} onClose={onClose} form={(close, busy) => <EmailForm {...p} onClose={close} busyRef={busy} />} />;
export const DeleteSheet = ({ visible, onClose, ...p }) => <Sheet visible={visible} onClose={onClose} form={(close, busy) => <DeleteForm {...p} onClose={close} busyRef={busy} />} />;

const s = StyleSheet.create({
  head: { paddingHorizontal: 0, paddingTop: 0 },
  foot: { paddingTop: SPACE.lg },
  footKb: { marginBottom: -SPACE.md },   // com o teclado aberto, a margem do fundo da folha é a mais
  help: { color: W.tabSub, marginTop: SPACE.xs },
  done: { color: W.tabSub, paddingVertical: SPACE.sm },
  soft: { color: W.soft },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  wait: { minHeight: 44, paddingVertical: SPACE.md },
});
