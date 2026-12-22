import { useState } from 'react';
import { Alert, Button, Stack, TextField, Typography } from '@mui/material';
import { ArrowBackRounded } from '@mui/icons-material';
import { sendLink } from '../../services/account';
import { ink } from '../../theme';
import { tr } from '../../i18n';
import { AccessHeader } from './AccessHeader';
import { Captcha } from './Captcha';
import { ResendLink } from './ResendLink';

const EMAIL = /^\S+@\S+\.\S+$/;

/** Senha esquecida: manda o link. A resposta não diz se o endereço tem conta. */
export const ForgotPassword = ({ close, back, busy, setBusy, initial = '' }: {
  close: () => void;
  back: () => void;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  initial?: string;
}) => {
  const [email, setEmail] = useState(initial.includes('@') ? initial : '');
  const [sentAt, setSentAt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const address = email.trim().toLowerCase();

  const send = async () => {
    if (!EMAIL.test(address)) return setError(tr('Confira o endereço de e-mail.', 'Check the email address.'));
    setBusy(true);
    setError(null);
    const problem = await sendLink('recovery', address);
    setBusy(false);
    if (problem) setError(problem);
    else setSentAt(Date.now());
  };

  return (
    <>
      <AccessHeader title={sentAt ? tr('Confira seu e-mail', 'Check your email') : tr('Esqueci a senha', 'Forgot password')}
        sent={!!sentAt} busy={busy} close={close} animate={false} />
      <Stack component="form" noValidate spacing={2} sx={{ p: { xs: 2.25, sm: 3.5 } }}
        onSubmit={(e) => { e.preventDefault(); if (!busy && !sentAt) void send(); }}>
        {sentAt ? (
          <Typography role="status" sx={{ overflowWrap: 'anywhere' }}>
            {tr(`Se ${address} tiver uma conta, o link para criar uma senha nova chega em instantes. Confira também o spam.`,
              `If ${address} has an account, a link to set a new password will arrive shortly. Check your spam folder too.`)}
          </Typography>
        ) : <>
          <Typography sx={{ color: ink.secondary }}>
            {tr('Informe o e-mail da conta para receber um link e criar uma senha nova.', 'Enter your account email to get a link and set a new password.')}
          </Typography>
          <TextField autoFocus required type="email" label={tr('E-mail', 'Email')} autoComplete="email" autoCapitalize="none"
            value={email} onChange={(e) => { setEmail(e.target.value); setError(null); }} />
          <Typography variant="body2" sx={{ color: ink.secondary }}>
            {tr('Entra com nome de usuário e nunca adicionou um e-mail? Fale com o GM da sua mesa.', 'Do you sign in with a username and never added an email? Talk to your table\'s GM.')}
          </Typography>
        </>}
        <Captcha />
        {error && <Alert severity="error">{error}</Alert>}
        {sentAt ? <ResendLink key={sentAt} since={sentAt} busy={busy} onClick={() => void send()} /> : (
          <Button type="submit" variant="contained" size="large" disabled={busy} sx={{ minHeight: 48 }}>
            {busy ? tr('Enviando…', 'Sending…') : tr('Enviar link', 'Send link')}
          </Button>
        )}
        <Button type="button" startIcon={<ArrowBackRounded />} disabled={busy} onClick={back}>{tr('Voltar para entrar', 'Back to sign in')}</Button>
      </Stack>
    </>
  );
};
