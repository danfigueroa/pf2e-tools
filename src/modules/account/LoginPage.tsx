import { useRef, useState } from 'react';
import { keyframes } from '@emotion/react';
import { Alert, Box, Button, ButtonBase, CircularProgress, TextField, Typography } from '@mui/material';
import { Check as CheckIcon } from '@mui/icons-material';
import { USERNAME_RE, cleanUsername, pendingInvite, register, signIn, validPassword } from '../../services/auth';
import { SHAKE, useReducedMotion } from '../../motion/motion';
import { gold, ink, parchment, rule, status, greenInk } from '../../theme';
import { accountEmail } from '../../services/account';
import { AccessHeader } from './AccessHeader';
import { Captcha } from './Captcha';
import { ForgotPassword } from './ForgotPassword';
import { PasswordField } from './PasswordField';
import { tr } from '../../i18n';

type Mode = 'login' | 'register';

/** Quanto o "Bem-vindo" fica na tela antes de a página recarregar já logada. */
const WELCOME_MS = 650;

const swap = keyframes`
  0% { opacity: 0; transform: translateY(8px); }
  100% { opacity: 1; transform: none; }
`;

/** "Entrar" / "Criar conta", com o indicador deslizando entre os dois. */
const ModeSwitch = ({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) => (
  <Box
    role="tablist"
    aria-label={tr("Entrar ou criar conta", 'Sign in or create an account')}
    sx={{ position: 'relative', display: 'grid', gridTemplateColumns: '1fr 1fr', p: 0.5, borderRadius: 2, backgroundColor: parchment.sunken, mb: 3 }}
  >
    <Box
      aria-hidden
      sx={{
        position: 'absolute',
        top: 4,
        bottom: 4,
        left: 4,
        width: 'calc(50% - 4px)',
        borderRadius: 1.5,
        backgroundColor: parchment.paper,
        boxShadow: `0 1px 3px ${ink.primary}33`,
        transform: mode === 'login' ? 'none' : 'translateX(100%)',
        transition: 'transform 320ms cubic-bezier(.2,.8,.2,1)',
      }}
    />
    {(['login', 'register'] as const).map((m) => (
      <ButtonBase
        key={m}
        role="tab"
        aria-selected={mode === m}
        onClick={() => onChange(m)}
        sx={{
          position: 'relative',
          minHeight: 40,
          borderRadius: 1.5,
          fontFamily: 'inherit',
          fontWeight: 700,
          fontSize: '0.9rem',
          color: mode === m ? ink.primary : ink.secondary,
          transition: 'color 200ms',
          '&.Mui-focusVisible': { outline: `2px solid ${gold.main}`, outlineOffset: 1 },
        }}
      >
        {m === 'login' ? tr('Entrar', 'Sign in') : tr('Criar conta', 'Create account')}
      </ButtonBase>
    ))}
  </Box>
);

/**
 * Entrar com usuário e senha, ou criar a conta com um convite — sem e-mail nenhum. Quem
 * chega pelo link do convite (`/convite/<código>`) já cai em "criar conta" com o código
 * preenchido; quem já tem conta entra, e o convite é resgatado sozinho depois (`initAuth`).
 */
export const InviteForm = ({ creating, close, busy, setBusy }: {
  creating: boolean;
  close: () => void;
  busy: boolean;
  setBusy: (value: boolean) => void;
}) => {
  const reduced = useReducedMotion();
  const invite = pendingInvite();
  const [mode, setMode] = useState<Mode>(creating ? 'register' : 'login');
  const [forgot, setForgot] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [code, setCode] = useState(invite ?? '');
  const [name, setName] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Cada erro troca o gêmeo do tremor, para dois erros seguidos tremerem duas vezes.
  const [failures, setFailures] = useState(0);
  const passwordRef = useRef<HTMLInputElement>(null);

  const switchTo = (next: Mode) => {
    if (next === mode) return;
    setMode(next);
    setError(null);
    setPassword('');
    setConfirm('');
  };

  // A página só recarrega depois de o "Bem-vindo" aparecer.
  const welcome = () => {
    setDone(true);
    return new Promise<void>((resolve) => window.setTimeout(resolve, reduced ? 0 : WELCOME_MS));
  };

  const run = async (action: () => Promise<string | null>) => {
    setBusy(true);
    setError(null);
    // Com sucesso a página recarrega; só volta aqui quando deu errado.
    const problem = await action();
    setBusy(false);
    if (!problem) return;
    setError(problem);
    setFailures((n) => n + 1);
    passwordRef.current?.focus();
    passwordRef.current?.select();
  };

  const validUser = USERNAME_RE.test(cleanUsername(username));
  const mismatch = confirm.length > 0 && confirm !== password;
  const ready = !busy && !done && (mode === 'login'
    ? username.trim().length > 0 && password.length > 0
    : code.trim().length >= 8 && validUser && validPassword(password) && confirm === password);

  const submit = () => {
    if (!ready) return;
    if (mode === 'login') void run(() => signIn(username, password, { beforeReload: welcome }));
    else void run(() => register({ code, username, password, name }, { beforeReload: welcome }));
  };

  if (forgot) return <ForgotPassword close={close} back={() => setForgot(false)} busy={busy} setBusy={setBusy} />;

  return (
    <>
      <AccessHeader busy={busy || done} close={close} animate={false}
        title={mode === 'login' ? tr('Bem-vindo de volta', 'Welcome back') : tr('Entre no Dice Lair', 'Enter the Dice Lair')} />
      <Box
        sx={{
          p: { xs: 2, sm: 3 },
          opacity: done ? 0.92 : 1,
          transition: 'opacity 300ms',
          animation: failures > 0 && !reduced ? `${SHAKE[failures % 2]} 420ms ease-in-out` : undefined,
        }}
      >
        <Typography variant="body2" sx={{ mt: 0.5, mb: 2.5, color: ink.secondary }}>
          {mode === 'login'
            ? tr('Entre com o usuário que você criou no convite da mesa.', 'Sign in with the username you created from the table\'s invite.')
            : tr('Use o convite que o GM mandou. Você escolhe um usuário e uma senha — não precisa de e-mail.', 'Use the invite the GM sent you. You choose a username and a password — no e-mail needed.')}
        </Typography>

        <ModeSwitch mode={mode} onChange={switchTo} />

        {invite && (
          <Alert severity="info" sx={{ mb: 2, borderLeft: `3px solid ${gold.main}` }}>
            {mode === 'login'
              ? tr('Você tem um convite. Entre na sua conta e ele vale sozinho — ou crie uma conta nova.', 'You have an invite. Sign in to your account and it applies by itself — or create a new account.')
              : tr('Convite da mesa já preenchido. Falta só escolher seu usuário e senha. Já tem conta? Toque em Entrar.', 'Table invite already filled in. All that\'s left is choosing your username and password. Already have an account? Tap Sign in.')}
          </Alert>
        )}

        <Box
          key={mode}
          component="form"
          noValidate
          onSubmit={(e) => { e.preventDefault(); submit(); }}
          sx={{ display: 'grid', gap: 2, animation: reduced ? undefined : `${swap} 320ms ease-out` }}
        >
          {mode === 'register' && (
            <>
              <TextField
                label={tr("Código do convite", 'Invite code')}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 32))}
                inputProps={{ style: { letterSpacing: '0.15em', fontFamily: 'monospace' } }}
              />
              <TextField
                label={tr("Seu nome na mesa", 'Your name at the table')}
                helperText={tr("Opcional — é como os outros veem você", 'Optional — it\'s how the others see you')}
                value={name}
                onChange={(e) => setName(e.target.value.slice(0, 40))}
              />
            </>
          )}
          <TextField
            label={mode === 'login' ? tr('Usuário ou e-mail', 'Username or email') : tr("Usuário", 'Username')}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoFocus={mode === 'login' || !!invite}
            value={username}
            onChange={(e) => setUsername(mode === 'register' ? e.target.value.slice(0, 30) : e.target.value)}
            error={mode === 'register' && username.length > 0 && !validUser}
            helperText={mode === 'register' ? tr('De 3 a 30: letras minúsculas, números, ponto, hífen ou sublinhado', '3 to 30: lowercase letters, numbers, dot, hyphen or underscore') : undefined}
          />
          <PasswordField
            label={tr("Senha", 'Password')}
            inputRef={passwordRef}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={mode === 'register' && password.length > 0 && !validPassword(password)}
            helperText={mode === 'register' ? tr('Pelo menos 8 caracteres', 'At least 8 characters') : undefined}
          />
          {mode === 'register' && (
            <PasswordField
              label={tr("Repita a senha", 'Repeat the password')}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              error={mismatch}
              helperText={mismatch ? tr('As senhas não são iguais', 'The passwords don\'t match') : ' '}
            />
          )}

          <Captcha />
          {error && <Alert severity="error">{error}</Alert>}

          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={!ready && !done}
            startIcon={done ? <CheckIcon /> : busy ? <CircularProgress size={18} color="inherit" /> : undefined}
            sx={{
              minHeight: 48,
              fontWeight: 700,
              ...(done && {
                pointerEvents: 'none',
                backgroundColor: status.success,
                '&:hover': { backgroundColor: status.success },
              }),
              transition: 'background-color 250ms',
            }}
          >
            {done ? tr('Bem-vindo!', 'Welcome!') : busy
              ? (mode === 'login' ? tr('Entrando…', 'Signing in…') : tr('Criando a conta…', 'Creating the account…'))
              : (mode === 'login' ? tr('Entrar', 'Sign in') : tr('Criar conta e entrar', 'Create account and sign in'))}
          </Button>
        </Box>

        <Box sx={{ mt: 3, pt: 2, borderTop: `1px solid ${rule}`, display: 'grid', gap: 0.5 }}>
          {mode === 'login' && accountEmail && (
            <Button type="button" disabled={busy || done} onClick={() => setForgot(true)} sx={{ justifySelf: 'start', ml: -1 }}>
              {tr('Esqueci a senha', 'Forgot password')}
            </Button>
          )}
          <Typography variant="caption" sx={{ color: ink.secondary }}>
            {mode === 'login' && accountEmail
              ? tr('Conta sem e-mail? Peça ao GM da mesa para gerar uma senha provisória.', 'No email on your account? Ask the table\'s GM to generate a temporary password.')
              : mode === 'login'
              ? tr('Esqueceu a senha? Peça ao GM da mesa para gerar uma provisória.', 'Forgot your password? Ask the table\'s GM to generate a temporary one.')
              : tr('Sem convite? Peça um link ao GM da sua mesa.', 'No invite? Ask your table\'s GM for a link.')}
          </Typography>
          <Typography variant="caption" sx={{ color: greenInk.light }}>
            {mode === 'login' ? tr('Primeira vez aqui? Toque em "Criar conta" com o convite.', 'First time here? Tap "Create account" with the invite.') : tr('Já tem conta? Toque em "Entrar".', 'Already have an account? Tap "Sign in".')}
          </Typography>
        </Box>
      </Box>
    </>
  );
};
