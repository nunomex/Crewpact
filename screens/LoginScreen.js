// ENTRAR (2026-12-23) — no aspeto do Início (components/Entrada): a opção B de design/primeira-vez.html com o desenho de
// design/opiniao-cartoes.html, escolhidas pelo Nuno. O 1.º ecrã mostra um dia de exemplo, desenhado pelo motor do Início, por cima do
// e-mail. UM caminho para entrar e para criar conta: e-mail → código de 6 dígitos, que entra sozinho ao último dígito → a sessão; o
// arranque (App.js) decide se é a primeira vez. O nome já não se pede aqui: escreve-se no Perfil, se a pessoa quiser.
// A palavra-passe continua como alternativa. A lógica auditada (anti-duplo-submit, contagem do reenviar, preenchimento automático,
// abanar, a passagem entre vistas) está intacta.
import React, { useContext, useState, useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, Animated, ActivityIndicator, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';   // só os logótipos Google/Apple do login social (dev build)
import StrengthBar from '../components/StrengthBar';
import OTPInput from '../components/OTPInput';
import Icon from '../components/Icon';
import Entrada, { Folds, StepNote, entradaTxt as E, useKeyboardOpen, useSlide } from '../components/Entrada';
import { FieldInput } from '../components/Field';
import { WideButton } from '../components/PillButton';
import { HomeCards } from '../components/HomeCards';
import useDark, { cardsFor } from '../hooks/useDark';
import { CARD, TXT3, SPACE, RADIUS } from '../data/constants';
import {
  login, requestEmailCode, verifyEmailCode,
  requestPasswordReset, verifyResetCode, resetPassword,
  validateEmail, validatePassword,
  loginWithApple, loginWithGoogle, appleAvailable,
} from '../data/auth';
import { exampleCard } from '../data/firstRun';
import { t } from '../data/i18n';
import { success, warning } from '../data/haptics';
import { AppContext } from '../data/appContext';

const C = CARD.auto;

// A palavra-passe: o campo da app com o olho à direita.
const PwInput = React.forwardRef(function PwInput({ lang, ...props }, ref) {
  const [show, setShow] = useState(false);
  return (
    <FieldInput ref={ref} {...props} secureTextEntry={!show} autoCapitalize="none" autoCorrect={false}
      right={(
        <TouchableOpacity onPress={() => setShow((v) => !v)} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} accessibilityRole="button"
          accessibilityLabel={show ? (lang === 'en' ? 'Hide password' : 'Esconder a palavra-passe') : (lang === 'en' ? 'Show password' : 'Mostrar a palavra-passe')}>
          <Icon name="eye" size={20} color={show ? C.ink : C.tabSub} />
        </TouchableOpacity>
      )} />
  );
});

/* ─── Main ───────────────────────────────────────────────────────────────── */
export default function LoginScreen() {
  const { setUser, lang, suppressAuth } = useContext(AppContext);
  // views: 'entry' | 'emailCode' | 'login' | 'forgot' | 'code' | 'reset'
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const [view, setView] = useState('entry');
  const [eEmail, setEEmail] = useState('');
  const [eErr, setEErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [globalErr, setGlobalErr] = useState('');

  // Login social: Apple só onde o sistema o dá (iOS 13+); Google em todo o lado.
  const [appleOk, setAppleOk] = useState(false);
  const [socialBusy, setSocialBusy] = useState(null);   // 'apple' | 'google' | null
  useEffect(() => { appleAvailable().then(setAppleOk); }, []);

  const kb = useKeyboardOpen();                 // com o teclado aberto, o exemplo recolhe-se
  const dark = useDark();

  // Login
  const [lEmail, setLEmail]     = useState('');
  const [lPw, setLPw]           = useState('');
  const [lErrEmail, setLErrEmail] = useState('');
  const [lErrPw, setLErrPw]     = useState('');

  // Forgot / code / reset
  const [fInput, setFInput]       = useState('');
  const [fErr, setFErr]           = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [code, setCode]           = useState('');
  const [codeErr, setCodeErr]     = useState('');
  const [resendLeft, setResendLeft] = useState(0);   // cooldown do "reenviar" (s) → bloqueia novo pedido
  const [resentOk, setResentOk]   = useState(false);
  // Cooldown do "Reenviar código": conta para baixo até 0 (mantém o botão bloqueado). TEM de vir
  // DEPOIS do useState acima — se vier antes, a dependência lê `undefined` e o timer nunca arranca.
  useEffect(() => {
    if (resendLeft <= 0) return;
    const id = setTimeout(() => setResendLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [resendLeft]);
  const [newPw, setNewPw]         = useState('');
  const [newPw2, setNewPw2]       = useState('');
  const [newPwErr, setNewPwErr]   = useState('');
  const [newPw2Err, setNewPw2Err] = useState('');

  const [scEmail, setScEmail] = useState('');      // e-mail a que o código de entrada foi enviado
  const [scCode, setScCode]   = useState('');
  const [scErr, setScErr]     = useState('');
  const [scResent, setScResent] = useState(false);
  const [scLeft, setScLeft]   = useState(0);       // cooldown do reenviar (o Supabase só aceita 1 código / 60 s)
  useEffect(() => {
    if (scLeft <= 0) return;
    const id = setTimeout(() => setScLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [scLeft]);

  const example = React.useMemo(() => [exampleCard(lang)], [lang]);   // o dia de exemplo, do mesmo motor do Início
  const lPwRef    = useRef();
  const newPw2Ref = useRef();
  const inFlight  = useRef(false);   // guarda anti-duplo-submit: ignora toques enquanto há pedido a decorrer

  // Shake for validation errors
  const shake = useRef(new Animated.Value(0)).current;
  const doShake = () => {
    warning();
    if (reduce) return;   // movimentos reduzidos: só a vibração (como no bloqueio)
    Animated.sequence([
      Animated.timing(shake, { toValue: 8,  duration: 55, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -8, duration: 55, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 5,  duration: 45, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0,  duration: 40, useNativeDriver: true }),
    ]).start();
  };

  // A passagem entre vistas (components/Entrada · useSlide)
  const { slide, go, reduce } = useSlide();
  const navigateTo = (nextView, forward = true) => { setGlobalErr(''); go(() => setView(nextView), forward); };

  /* ── Handlers ── */
  const handleLogin = async () => {
    if (inFlight.current) return;
    setGlobalErr('');
    const eE = validateEmail(lEmail, lang);
    const ePw = validatePassword(lPw, false, lang);
    setLErrEmail(eE || ''); setLErrPw(ePw || '');
    if (eE || ePw) { doShake(); return; }
    inFlight.current = true; setLoading(true);
    try {
      const res = await login(lEmail, lPw, lang);
      if (!res.ok) { setGlobalErr(res.error); doShake(); return; }
      setUser(res.user);
    } finally { inFlight.current = false; setLoading(false); }
  };

  // Social: mesmo desfecho do login por email — setUser e o gate decide (funil se for novo).
  // Cancelar a folha/browser não é erro: volta em silêncio.
  const handleSocial = async (provider) => {
    if (inFlight.current || socialBusy) return;
    setGlobalErr('');
    inFlight.current = true; setSocialBusy(provider);
    try {
      const res = provider === 'apple' ? await loginWithApple(lang) : await loginWithGoogle(lang);
      if (!res.ok) { if (!res.canceled) { setGlobalErr(res.error); doShake(); } return; }
      success();
      setUser(res.user);
    } finally { inFlight.current = false; setSocialBusy(null); }
  };

  const handleRequestReset = async () => {
    if (inFlight.current) return;
    setFErr('');
    const eE = validateEmail(fInput, lang);
    if (eE) { setFErr(eE); doShake(); return; }
    inFlight.current = true; setLoading(true);
    try {
      const res = await requestPasswordReset(fInput, lang);
      if (!res.ok) { setFErr(res.error); doShake(); return; }
      setResetEmail(res.email);
      setCode(''); setResentOk(false); setResendLeft(30);   // arranca o cooldown ao entrar no ecrã do código
      navigateTo('code');
    } finally { inFlight.current = false; setLoading(false); }
  };

  // Reenviar o código (mesmo email) — bloqueado durante o cooldown; feedback "reenviado" ou erro.
  const handleResendCode = async () => {
    if (inFlight.current || resendLeft > 0) return;
    inFlight.current = true;
    try {
      const res = await requestPasswordReset(resetEmail, lang);
      if (res.ok) { setResentOk(true); setCodeErr(''); setResendLeft(30); success(); }
      else { setResentOk(false); setCodeErr(res.error); doShake(); }
    } finally { inFlight.current = false; }
  };

  // Chamado SOZINHO ao 6.º dígito (sem botão — Vivid/TikTok). Código errado → abana e limpa as
  // caixas, pronto para escrever ou colar outra vez.
  const handleVerifyCode = async (typed = code) => {
    if (inFlight.current) return;
    setCodeErr('');
    if (typed.length < 6) { setCodeErr(t('login.codeIncomplete', lang)); doShake(); return; }
    inFlight.current = true; setLoading(true);
    try {
      const res = await verifyResetCode(resetEmail, typed, lang);
      if (!res.ok) { setCodeErr(res.error); setCode(''); doShake(); return; }
      setNewPw(''); setNewPw2('');
      navigateTo('reset');
    } finally { inFlight.current = false; setLoading(false); }
  };


  // ── ENTRADA POR CÓDIGO ──
  // Envia SEMPRE o código (cria a conta se o e-mail for novo) — a UI nunca diz se o e-mail existe.
  const handleEntry = async () => {
    if (inFlight.current) return;
    setEErr(''); setGlobalErr('');
    const eE = validateEmail(eEmail, lang);
    if (eE) { setEErr(eE); doShake(); return; }
    inFlight.current = true; setLoading(true);
    try {
      const res = await requestEmailCode(eEmail, lang);
      if (!res.ok) { setEErr(res.error); doShake(); return; }
      setScEmail(res.email); setScCode(''); setScErr(''); setScResent(false); setScLeft(60);
      navigateTo('emailCode');
    } finally { inFlight.current = false; setLoading(false); }
  };

  // Código certo → entra; o arranque decide entre a primeira vez e a app. Chamado SOZINHO ao 6.º dígito (sem botão). Código errado →
  // abana e limpa as caixas.
  const handleVerifyEmailCode = async (typed = scCode) => {
    if (inFlight.current) return;
    setScErr('');
    if (typed.length < 6) { setScErr(t('login.codeIncomplete', lang)); doShake(); return; }
    inFlight.current = true; setLoading(true);
    try {
      const res = await verifyEmailCode(scEmail, typed, lang);
      if (!res.ok) { setScErr(res.error); setScCode(''); doShake(); return; }
      success();
      setUser(res.user);
    } finally { inFlight.current = false; setLoading(false); }
  };

  const handleResendEmailCode = async () => {
    if (inFlight.current || scLeft > 0) return;
    inFlight.current = true;
    try {
      const res = await requestEmailCode(scEmail, lang);
      if (res.ok) { setScResent(true); setScErr(''); setScLeft(60); success(); }
      else { setScResent(false); setScErr(res.error); doShake(); }
    } finally { inFlight.current = false; }
  };

  // Da palavra-passe para o código, levando o e-mail já escrito.
  const goEntry = () => { if (lEmail && !eEmail) setEEmail(lEmail); setEErr(''); navigateTo('entry', false); };
  // Do código para a palavra-passe, levando o e-mail.
  const goPassword = (email) => { if (email && !lEmail) setLEmail(email); setGlobalErr(''); navigateTo('login'); };

  const handleResetPassword = async () => {
    if (inFlight.current) return;
    setNewPwErr(''); setNewPw2Err('');
    const ePw  = validatePassword(newPw, true, lang);
    const ePw2 = newPw !== newPw2 ? t('login.pwMismatch', lang) : null;
    setNewPwErr(ePw || ''); setNewPw2Err(ePw2 || '');
    if (ePw || ePw2) { doShake(); return; }
    inFlight.current = true; setLoading(true);
    try {
      const res = await resetPassword(resetEmail, code, newPw, lang);
      if (!res.ok) { setNewPwErr(res.error); doShake(); return; }
      setFInput(''); setCode(''); setNewPw(''); setNewPw2('');
      navigateTo('login', false);
    } finally { inFlight.current = false; setLoading(false); }
  };

  // Login social (Apple/Google): cria a conta E entra num passo; o gate `onboarded` manda os novos
  // para a primeira vez. DESLIGADO até ao dev build (2026-07-10) e escondido desde 2026-11-02 (botões
  // "brevemente" eram controlos mortos). Ligar = SOCIAL_ENABLED true + config do dashboard + dev build;
  // aparece por baixo do "Entrar com palavra-passe", na folha da entrada.
  const SOCIAL_ENABLED = false;
  const renderSocial = () => (
    <View style={s.social}>
      <View style={s.orRow}>
        <View style={s.orLine} /><Text style={s.orTxt}>{t('login.or', lang)}</Text><View style={s.orLine} />
      </View>
      <View style={s.socialRow}>
        <TouchableOpacity style={s.socialCircle} activeOpacity={0.85} disabled={!!socialBusy} onPress={() => handleSocial('google')}
          accessibilityRole="button" accessibilityLabel={t('login.withGoogle', lang)}>
          {socialBusy === 'google' ? <ActivityIndicator size="small" color={C.ink} /> : <Ionicons name="logo-google" size={20} color={C.ink} />}
        </TouchableOpacity>
        {appleOk ? (
          <TouchableOpacity style={s.socialCircle} activeOpacity={0.85} disabled={!!socialBusy} onPress={() => handleSocial('apple')}
            accessibilityRole="button" accessibilityLabel={t('login.withApple', lang)}>
            {socialBusy === 'apple' ? <ActivityIndicator size="small" color={C.ink} /> : <Ionicons name="logo-apple" size={22} color={C.ink} />}
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );

  // ── peças repetidas ──
  const entryValid = !validateEmail(eEmail, lang);   // o botão só acende com um e-mail certo (Flighty)
  const mailButton = Platform.OS === 'ios'
    ? <WideButton outline glyph="mail" label={l('Abrir o Mail', 'Open Mail')} onPress={() => Linking.openURL('message://').catch(() => {})} />
    : null;
  const link = (label, onPress, style) => (
    <TouchableOpacity style={[s.linkRow, style]} hitSlop={{ top: 10, bottom: 10, left: 0, right: 10 }} onPress={onPress} accessibilityRole="button">
      <Text style={E.link}>{label}</Text>
    </TouchableOpacity>
  );
  const pwLink = (email) => link(l('Entrar com palavra-passe', 'Sign in with password'), () => goPassword(email));
  const shaking = (children) => <Animated.View style={{ transform: [{ translateX: shake }] }}>{children}</Animated.View>;
  // Por baixo das caixas do código: "A verificar…" enquanto confirma; senão o reenviar com a contagem.
  const codeStatus = (left, resent, onResend) => (loading
    ? <Text style={[E.note, s.status]} accessibilityLiveRegion="polite">{l('A verificar…', 'Checking…')}</Text>
    : left > 0
      ? <Text style={[E.note, s.status]}>{resent ? l(`Código reenviado. Pedir outro em ${left} s`, `Code resent. Ask again in ${left} s`) : l(`Reenviar em ${left} s`, `Resend in ${left} s`)}</Text>
      : link(l('Reenviar código', 'Resend code'), onResend, s.status));
  const sentTo = (email) => <>{l('Enviámos um código de 6 dígitos para ', 'We sent a 6-digit code to ')}<Text style={E.strong}>{email}</Text></>;

  // ‹ só onde há para onde voltar (design-system §10). A palavra-passe nova não tem.
  const back = {
    emailCode: () => { setScCode(''); setScErr(''); navigateTo('entry', false); },
    login:     goEntry,
    forgot:    () => navigateTo('login', false),
    code:      () => { setCode(''); setCodeErr(''); setResentOk(false); navigateTo('forgot', false); },
  }[view];

  // O título de cada vista, sobre o fundo.
  const head = {
    entry:     { title: l('Quanto podes voar e quanto vais ganhar', 'How much you can fly and how much you will earn'), pill: kb ? null : l('Exemplo', 'Example') },
    emailCode: { title: l('Vê o teu e-mail', 'Check your email'), sub: sentTo(scEmail) },
    login:     { title: l('Entrar com palavra-passe', 'Sign in with password') },
    forgot:    { title: l('Recuperar a palavra-passe', 'Reset your password'), sub: l('Enviamos um código para o teu e-mail. Depois crias uma palavra-passe nova.', 'We send a code to your email. Then you create a new password.') },
    code:      { title: l('Vê o teu e-mail', 'Check your email'), sub: sentTo(resetEmail) },
    reset:     { title: l('Palavra-passe nova', 'New password'), sub: l('Escolhe uma que não uses noutros sítios.', 'Pick one you do not use anywhere else.') },
  }[view];

  // UMA ação larga no fundo, a subir com o teclado (§10). Nos códigos não há botão: entram sozinhos.
  const footer = {
    entry: (
      <>
        {/* Os TERMOS no ponto legalmente relevante: a conta pode nascer AQUI. */}
        <Text style={E.note} maxFontSizeMultiplier={1.3}>
          {l('Ao continuar aceitas os ', 'By continuing you accept the ')}
          <Text style={s.legalLink} accessibilityRole="link" onPress={() => Linking.openURL('https://crewpact.app/termos').catch(() => {})}>{l('Termos', 'Terms')}</Text>
          {l(' e a ', ' and the ')}
          <Text style={s.legalLink} accessibilityRole="link" onPress={() => Linking.openURL('https://crewpact.app/privacidade').catch(() => {})}>{l('Política de Privacidade', 'Privacy Policy')}</Text>.
        </Text>
        <WideButton label={l('Continuar', 'Continue')} onPress={handleEntry} loading={loading} disabled={!entryValid} />
      </>
    ),
    emailCode: mailButton,
    login:  <WideButton label={l('Entrar', 'Sign in')} onPress={handleLogin} loading={loading} />,
    forgot: <WideButton label={l('Enviar código', 'Send code')} onPress={handleRequestReset} loading={loading} />,
    code:   mailButton,
    reset:  <WideButton label={l('Guardar palavra-passe', 'Save password')} onPress={handleResetPassword} loading={loading} />,
  }[view];

  const body = {
    // ── ENTRADA (e-mail → código) — o caminho principal ──
    entry: () => shaking(
      <>
        <Folds open={!kb} style={s.example}>
          <View style={s.exampleIn}><HomeCards cards={example} C={cardsFor(dark)} onOpen={() => {}} l={l} /></View>
        </Folds>
        <FieldInput label={l('O teu e-mail', 'Your email')} value={eEmail} onChangeText={(v) => { setEEmail(v); setEErr(''); }} error={eErr || null}
          placeholder={l('nome@exemplo.pt', 'name@example.com')} keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
          textContentType="username" autoComplete="email" returnKeyType="go" onSubmitEditing={() => { if (entryValid) handleEntry(); }} />
        <Text style={[E.note, s.after]} maxFontSizeMultiplier={1.3}>{l('Entras ou crias conta. Sem palavra-passe.', 'Sign in or create an account. No password.')}</Text>
        {pwLink(eEmail)}
        {SOCIAL_ENABLED ? renderSocial() : null}
      </>,
    ),
    // ── CÓDIGO DE ENTRADA — entra sozinho ao 6.º dígito ──
    emailCode: () => shaking(
      <>
        <OTPInput value={scCode} onChange={(v) => { setScCode(v); setScErr(''); if (v.length === 6) handleVerifyEmailCode(v); }} />
        {scErr ? <StepNote tone="stop">{scErr}</StepNote> : null}
        {codeStatus(scLeft, scResent, handleResendEmailCode)}
        {pwLink(scEmail)}
      </>,
    ),
    // ── ENTRAR COM PALAVRA-PASSE (alternativa) — com o preenchimento automático do gestor de palavras-passe ──
    login: () => shaking(
      <>
        <FieldInput label={l('E-mail', 'Email')} value={lEmail} onChangeText={(v) => { setLEmail(v); setLErrEmail(''); }} error={lErrEmail || null}
          placeholder={l('nome@exemplo.pt', 'name@example.com')} keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
          textContentType="username" autoComplete="email" returnKeyType="next" onSubmitEditing={() => lPwRef.current?.focus()} />
        <PwInput ref={lPwRef} lang={lang} label={l('Palavra-passe', 'Password')} value={lPw} onChangeText={(v) => { setLPw(v); setLErrPw(''); }} error={lErrPw || null}
          placeholder={l('a tua palavra-passe', 'your password')} textContentType="password" autoComplete="current-password" returnKeyType="done" onSubmitEditing={handleLogin} />
        {link(l('Esqueci-me da palavra-passe', 'I forgot my password'), () => { setFInput(lEmail || ''); setFErr(''); navigateTo('forgot'); })}
        {/* A mensagem é genérica de propósito (não revela se o e-mail existe) e dá o caminho do código. */}
        {globalErr ? (
          <>
            <StepNote tone="stop" style={s.after}>{globalErr}</StepNote>
            {link(l('Sem conta ou sem palavra-passe? Entrar com um código', 'No account or no password? Sign in with a code'), goEntry)}
          </>
        ) : null}
      </>,
    ),
    // ── ESQUECI-ME: pedir o código · o código · a palavra-passe nova ──
    forgot: () => shaking(
      <FieldInput label={l('E-mail', 'Email')} value={fInput} onChangeText={(v) => { setFInput(v); setFErr(''); }} error={fErr || null}
        placeholder={l('nome@exemplo.pt', 'name@example.com')} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoFocus returnKeyType="done"
        textContentType="username" autoComplete="email" onSubmitEditing={handleRequestReset} />,
    ),
    code: () => shaking(
      <>
        <OTPInput value={code} onChange={(v) => { setCode(v); setCodeErr(''); if (v.length === 6) handleVerifyCode(v); }} />
        {codeErr ? <StepNote tone="stop">{codeErr}</StepNote> : null}
        {codeStatus(resendLeft, resentOk, handleResendCode)}
      </>,
    ),
    reset: () => shaking(
      <>
        <PwInput lang={lang} label={l('Nova', 'New')} value={newPw} onChangeText={(v) => { setNewPw(v); setNewPwErr(''); }} error={newPwErr || null} autoFocus
          placeholder={l('nova palavra-passe', 'new password')} textContentType="newPassword" autoComplete="new-password" returnKeyType="next" onSubmitEditing={() => newPw2Ref.current?.focus()} />
        <View style={s.after}><StrengthBar password={newPw} lang={lang} /></View>
        <PwInput ref={newPw2Ref} lang={lang} label={l('Repete', 'Repeat')} value={newPw2} onChangeText={(v) => { setNewPw2(v); setNewPw2Err(''); }} error={newPw2Err || null}
          placeholder={l('repete a nova', 'repeat the new one')} textContentType="newPassword" autoComplete="new-password" returnKeyType="done" onSubmitEditing={handleResetPassword} />
      </>,
    ),
  }[view];

  return (
    <Entrada onBack={back} backLabel={l('Voltar', 'Back')} pill={head.pill} title={head.title} sub={head.sub} footer={footer} stepKey={view} slide={slide}>
      {body()}
    </Entrada>
  );
}

const s = StyleSheet.create({
  // o cartão com a margem dos do Início (12), 8 para fora da margem dos campos
  example:   { marginHorizontal: -SPACE.sm },
  exampleIn: { paddingBottom: SPACE.sm },
  after:     { marginTop: SPACE.sm },
  linkRow:   { alignSelf: 'flex-start', marginTop: SPACE.md, paddingVertical: SPACE.xs },
  status:    { alignSelf: 'flex-start', marginTop: 0, paddingVertical: SPACE.xs },
  legalLink: { color: C.ink, textDecorationLine: 'underline' },

  // Login social (dev build): divisória "ou" + círculos G/ (folha + fio, alvo ≥ 44).
  social:       { marginTop: SPACE.xxl },
  orRow:        { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, marginBottom: SPACE.lgPlus },
  orLine:       { flex: 1, height: 1, backgroundColor: CARD.rule },
  orTxt:        { ...TXT3.pill, color: C.tabSub },
  socialRow:    { flexDirection: 'row', justifyContent: 'center', gap: SPACE.lg },
  socialCircle: { width: 54, height: 54, borderRadius: RADIUS.pill, backgroundColor: C.sheet, borderWidth: 1.5, borderColor: CARD.rule, alignItems: 'center', justifyContent: 'center' },
});
