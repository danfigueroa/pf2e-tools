import { lazy, Suspense, useState } from 'react';
import { Alert, Box, Button, List, ListItemButton, ListItemText, TextField, Typography } from '@mui/material';
import { acceptInvite, createTable, openSubscription, signOut, type AccountAccess, type Membership } from '../../services/auth';
import { currentMesa, publicAccounts, switchMesa } from '../../services/mesa';
import { AuthShell } from './AuthShell';
import { locale, tr } from '../../i18n';

const AccountDialog = lazy(() => import('./AccountDialog').then((m) => ({ default: m.AccountDialog })));

interface Props {
  account?: AccountAccess | null;
  username: string | null;
  mesas: Membership[];
  /** Por que o convite do link falhou, quando falhou. */
  notice: string | null;
}

/**
 * Logado, mas sem lugar nesta mesa. Entra-se por convite: o GM manda um link (que já
 * resgata sozinho ao abrir) ou um código, que a pessoa digita aqui. Quem faz parte de
 * outra mesa pode ir para ela.
 */
export const JoinPage = ({ username, mesas, notice, account }: Props) => {
  const [tableName, setTableName] = useState('');
  const [requestId] = useState(() => crypto.randomUUID());
  const [settings, setSettings] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(notice);

  const join = async () => {
    setBusy(true);
    setError(null);
    const result = await acceptInvite(code.trim().toUpperCase());
    if ('error' in result) {
      setBusy(false);
      return setError(result.error);
    }
    if (result.mesa === currentMesa.id) window.location.assign('/');
    else switchMesa(result.mesa, '/');
  };

  const create = async () => {
    setBusy(true);
    setError(null);
    const result = await createTable(tableName.trim(), requestId);
    if (result.mesa) switchMesa(result.mesa, '/');
    else { setBusy(false); setError(result.error ?? null); }
  };
  const billing = async (plan?: string) => {
    setBusy(true);
    setError(await openSubscription(plan));
    setBusy(false);
  };
  const others = mesas;
  const allowed = account?.active !== false;

  return (
    <AuthShell title={publicAccounts ? tr('Minha conta e mesas', 'My account and tables') : tr(`Você ainda não está na mesa ${currentMesa.nome}`, `You are not at the table ${currentMesa.nome} yet`)}>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {account && <Box sx={{ mb: 3, display: 'grid', gap: 1 }}>
        <Typography variant="subtitle2">{tr('Acesso à plataforma', 'Platform access')}</Typography>
        <Typography variant="body2">{account.lifetime ? tr('Vitalício', 'Lifetime') : !account.billingTest ? tr('Acesso gratuito durante o piloto', 'Free access during the pilot')
          : account.paidUntil && Date.parse(account.paidUntil) > Date.now() ? tr('Assinatura de teste ativa', 'Test subscription active')
          : allowed ? tr(`Teste gratuito até ${new Date(account.trialUntil).toLocaleString(locale)}`, `Free trial until ${new Date(account.trialUntil).toLocaleString(locale)}`)
          : tr('Seu período de teste terminou.', 'Your free trial has ended.')}</Typography>
        {account.billingTest && !allowed && <>{(['monthly','quarterly','annual'] as const).map((plan, i) =>
          <Button key={plan} disabled={busy} variant="outlined" onClick={() => void billing(plan)}>
            {[tr('Testar assinatura mensal', 'Test monthly subscription'),tr('Testar assinatura trimestral', 'Test quarterly subscription'),tr('Testar assinatura anual', 'Test annual subscription')][i]}
          </Button>)}</>}
        {account.billingTest && account.hasCustomer && <Button disabled={busy} onClick={() => void billing()}>{tr('Gerenciar na Stripe', 'Manage in Stripe')}</Button>}
      </Box>}
      {allowed && <>
      {publicAccounts && <Box component="form" onSubmit={e => { e.preventDefault(); if (!busy && tableName.trim().length >= 2) void create(); }}
        sx={{ display: 'grid', gap: 1.5, mb: 3 }}>
        <Typography variant="subtitle2">{tr('Mestrar uma campanha', 'Run a campaign')}</Typography>
        <TextField label={tr('Nome da nova mesa', 'New table name')} inputProps={{ maxLength: 40 }} value={tableName} onChange={e => setTableName(e.target.value)} />
        <Button type="submit" variant="contained" disabled={busy || tableName.trim().length < 2}>{tr('Criar mesa', 'Create table')}</Button>
      </Box>}
      <Box
        component="form"
        onSubmit={(e) => { e.preventDefault(); if (code.trim().length >= 8 && !busy) void join(); }}
        sx={{ display: 'grid', gap: 2 }}
      >
        <Typography variant="body2" color="text.secondary">
          {tr('Peça um convite ao GM da mesa. Se ele mandou um link, é só abri-lo; se mandou um código, digite abaixo.', 'Ask the table\'s GM for an invite. If they sent a link, just open it; if they sent a code, type it below.')}</Typography>
        <TextField
          label={tr("Código do convite", 'Invite code')}
          autoFocus
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 32))}
          inputProps={{ style: { letterSpacing: '0.15em', fontFamily: 'monospace' } }}
        />
        <Button type="submit" variant="contained" disabled={code.trim().length < 8 || busy}>
          {busy ? tr('Entrando…', 'Joining…') : tr('Entrar na mesa', 'Join the table')}
        </Button>
      </Box>

      {others.length > 0 && (
        <Box sx={{ mt: 3 }}>
          <Typography variant="subtitle2" sx={{ mb: 0.5 }}>{tr('Suas mesas', 'Your tables')}</Typography>
          <List dense disablePadding>
            {others.map((m) => (
              <ListItemButton key={m.id} onClick={() => m.id === currentMesa.id ? window.location.assign('/') : switchMesa(m.id, '/')}>
                <ListItemText primary={m.name} secondary={m.role === 'gm' ? 'GM' : tr('Jogador', 'Player')} />
              </ListItemButton>
            ))}
          </List>
        </Box>
      )}

      </>}
      <Box sx={{ mt: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <Typography variant="caption" color="text.secondary" sx={{ minWidth: 0 }} noWrap>{username}</Typography>
        <Button size="small" onClick={() => setSettings(true)}>{tr('Conta e segurança', 'Account and security')}</Button>
        <Button size="small" onClick={() => void signOut()}>{tr('Sair', 'Sign out')}</Button>
      </Box>
      {settings && <Suspense fallback={null}><AccountDialog open onClose={() => setSettings(false)} /></Suspense>}
    </AuthShell>
  );
};
