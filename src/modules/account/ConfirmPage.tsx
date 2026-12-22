import { useState } from 'react';
import { Alert, Button, Stack, Typography } from '@mui/material';
import { confirmLink, readEmailLink, setNewPassword, type LinkKind } from '../../services/account';
import { validPassword } from '../../services/auth';
import { ink } from '../../theme';
import { tr } from '../../i18n';
import { AuthShell } from './AuthShell';
import { PasswordField } from './PasswordField';

const TEXT: Record<LinkKind, { title: string; body: string; button: string }> = {
  signup: {
    title: tr('Confirmar cadastro', 'Confirm your account'),
    body: tr('Falta um toque para abrir a sua conta.', 'One more tap to open your account.'),
    button: tr('Confirmar e entrar', 'Confirm and sign in'),
  },
  recovery: {
    title: tr('Criar senha nova', 'Set a new password'),
    body: tr('A senha antiga deixa de valer, e os outros aparelhos saem da conta.', 'Your old password stops working and your other devices are signed out.'),
    button: tr('Salvar senha e entrar', 'Save password and sign in'),
  },
  email_change: {
    title: tr('Confirmar e-mail', 'Confirm email'),
    body: tr('Confirme a troca do e-mail da sua conta.', 'Confirm the change of your account email.'),
    button: tr('Confirmar e-mail', 'Confirm email'),
  },
  account_email: {
    title: tr('Confirmar e-mail', 'Confirm email'),
    body: tr('Sua conta passa a ter este e-mail. O usuário e a senha continuam os mesmos.', 'Your account will use this email. Your username and password stay the same.'),
    button: tr('Confirmar e-mail', 'Confirm email'),
  },
};

const home = (hash = '') => window.location.replace(`/${hash}`);

/**
 * Destino dos links do e-mail. O token só é gasto no botão, nunca ao abrir a página: antivírus e prévias de e-mail
 * abrem o link antes da pessoa.
 */
export const ConfirmPage = () => {
  const [link] = useState(() => readEmailLink(window.location.search));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  // O link de senha já foi gasto e abriu a sessão; uma senha recusada pode ser trocada sem pedir outro e-mail.
  const [opened, setOpened] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  if (!link) {
    return (
      <AuthShell title={tr('Link incompleto', 'Incomplete link')}>
        <Stack spacing={2}>
          <Typography>{tr('Copie o endereço inteiro do e-mail ou peça outro link.', 'Copy the whole address from the email or request another link.')}</Typography>
          <Button variant="contained" onClick={() => home()}>{tr('Ir para o início', 'Go to the home page')}</Button>
        </Stack>
      </AuthShell>
    );
  }
  const text = TEXT[link.kind];
  const recovery = link.kind === 'recovery';
  const mismatch = confirm.length > 0 && confirm !== password;
  const ready = !busy && (!recovery || (validPassword(password) && confirm === password));

  const run = async () => {
    setBusy(true);
    setError(null);
    if (!opened) {
      const result = await confirmLink(link);
      if ('error' in result) {
        setBusy(false);
        return setError(result.error);
      }
      if (recovery) setOpened(true);
      else if (link.kind === 'signup') return home();
      else {
        setBusy(false);
        return setDone(result.half
          ? tr('Primeiro endereço confirmado. Abra também o link que enviamos ao outro e-mail.', 'First address confirmed. Now open the link we sent to the other email too.')
          : tr('E-mail confirmado. Agora você pode entrar com ele e recuperar a senha.', 'Email confirmed. You can now sign in with it and recover your password.'));
      }
    }
    const problem = await setNewPassword(password);
    if (!problem) return home();
    setBusy(false);
    setError(problem);
  };

  return (
    <AuthShell title={text.title}>
      <Stack component="form" noValidate spacing={2} onSubmit={(e) => { e.preventDefault(); if (ready && !done) void run(); }}>
        {done ? <Alert severity="success">{done}</Alert> : <Typography sx={{ color: ink.secondary }}>{text.body}</Typography>}
        {recovery && <>
          <PasswordField autoFocus label={tr('Senha nova', 'New password')} autoComplete="new-password" value={password}
            onChange={(e) => setPassword(e.target.value)} error={password.length > 0 && !validPassword(password)}
            helperText={tr('Pelo menos 8 caracteres', 'At least 8 characters')} />
          <PasswordField label={tr('Repita a senha nova', 'Repeat the new password')} autoComplete="new-password" value={confirm}
            onChange={(e) => setConfirm(e.target.value)} error={mismatch}
            helperText={mismatch ? tr('As senhas não são iguais', 'The passwords don\'t match') : undefined} />
        </>}
        {error && <Alert severity="error">{error}</Alert>}
        {done ? (
          <Button type="button" variant="contained" onClick={() => home()}>{tr('Continuar', 'Continue')}</Button>
        ) : (
          <Button type="submit" variant="contained" size="large" disabled={!ready} sx={{ minHeight: 48 }}>
            {busy ? tr('Aguarde…', 'Please wait…') : text.button}
          </Button>
        )}
        {error && !opened && recovery && <Button type="button" onClick={() => home('#esqueci-a-senha') /* i18n-ok */}>{tr('Pedir outro link', 'Request another link')}</Button>}
        {error && !recovery && <Button type="button" onClick={() => home()}>{tr('Ir para o início', 'Go to the home page')}</Button>}
      </Stack>
    </AuthShell>
  );
};
