import { useState } from 'react';
import { Alert, Box, Button, Stack, Typography } from '@mui/material';
import { acceptTerms } from '../../services/account';
import { refreshAuth, signOut } from '../../services/auth';
import { LegalLinks } from '../../components/LegalLinks';
import { tr } from '../../i18n';
import { AuthShell } from './AuthShell';

/** Quem ainda não aceitou a versão atual: conta antiga, conta do Google, ou texto que mudou. */
export const TermsGate = () => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const accept = async () => {
    setBusy(true);
    const problem = await acceptTerms();
    if (!problem) return refreshAuth();
    setBusy(false);
    setError(problem);
  };
  return (
    <AuthShell title={tr('Antes de continuar', 'Before you continue')}>
      <Stack spacing={2}>
        <Typography>
          {tr('Leia os Termos de Uso e a Política de Privacidade. Suas mesas e fichas continuam como estão.', 'Please read the Terms of Use and the Privacy Policy. Your tables and sheets stay as they are.')}
        </Typography>
        <Box><LegalLinks /></Box>
        {error && <Alert severity="error">{error}</Alert>}
        <Button variant="contained" size="large" disabled={busy} onClick={() => void accept()}>
          {tr('Tenho 13 anos ou mais e aceito', 'I am at least 13 and I accept')}
        </Button>
        <Button disabled={busy} onClick={() => void signOut()}>{tr('Sair', 'Sign out')}</Button>
      </Stack>
    </AuthShell>
  );
};
