import { useCallback, useEffect, useState } from 'react';
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, InputAdornment, Skeleton, TextField, Typography,
} from '@mui/material';
import {
  AutoStories as WikiIcon, Casino as RollIcon, Description as SheetIcon, Groups as PeopleIcon, Refresh as RefreshIcon,
  Search as SearchIcon, TableRestaurant as TableIcon,
} from '@mui/icons-material';
import { useRole } from '../../services/auth';
import {
  fetchPlatformAccounts, fetchPlatformStats, resetPlatformPassword, setLifetime,
  type AccountKind, type PlatformAccount, type PlatformStats, type Plan, type Revenue,
} from '../../services/platformAdmin';
import { timeAgo } from '../../layouts/format';
import { BackstageDialogTitle, BackstageHeader, Figure, Figures, Hero, Initials, Ledger, Panel, Row } from '../../components/Backstage';
import { ACCOUNT_MIX, chrome, displayFont, gold, greenInk, ink, parchment, rule } from '../../theme';
import { locale, tr } from '../../i18n';

const n = (value: number | null | undefined) => (value ?? 0).toLocaleString(locale);
const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(locale) : '—');
const seen = (iso: string | null) => (iso ? timeAgo(Date.parse(iso)) : tr('nunca', 'never'));
/** Valor da Stripe (unidade mínima) na moeda certa: o próprio Intl sabe quantas casas a moeda tem. */
function money(minor: number, currency: string) {
  const format = new Intl.NumberFormat(locale, { style: 'currency', currency: currency.toUpperCase() });
  return format.format(minor / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2));
}

const KIND_LABEL: Record<AccountKind, string> = {
  lifetime: tr('Vitalícia', 'Lifetime'),
  paying: tr('Assinante', 'Subscriber'),
  trial: tr('Em teste', 'On trial'),
  expired: tr('Vencida', 'Expired'),
};
const PLAN_LABEL: Record<Plan, string> = {
  monthly: tr('Mensal', 'Monthly'), quarterly: tr('Trimestral', 'Quarterly'), annual: tr('Anual', 'Annual'),
};

/** A marca da situação: o mesmo tom da barra da faixa (vencida = contorno, como o trilho vazio). */
const KindMark = ({ kind }: { kind: AccountKind }) => (
  <Box component="span" aria-hidden sx={{
    display: 'inline-block', width: 10, height: 10, borderRadius: '3px', flexShrink: 0,
    ...(kind === 'expired' ? { border: `1.5px solid ${ink.disabled}` } : { bgcolor: ACCOUNT_MIX[kind] }),
  }} />
);

/**
 * A faixa: quantas contas, de que tipo (uma barra só, na ordem fixa) e a receita ao lado. Os números também estão na
 * legenda, então a cor nunca é a única pista.
 */
function AccountsHero({ stats, revenue }: { stats: PlatformStats; revenue: Revenue }) {
  const a = stats.accounts;
  const parts = (['lifetime', 'paying', 'trial'] as const).map((k) => ({ k, v: a[k] }));
  const total = Math.max(1, a.total);
  const currencies = Object.entries(revenue.currencies ?? {});
  return (
    <Hero art="faction" label={tr('Resumo das contas', 'Accounts summary')} sx={{ display: 'flex', flexWrap: 'wrap', gap: { xs: 3, md: 5 } }}>
      <Box sx={{ flex: '3 1 340px', minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5, flexWrap: 'wrap' }}>
          <Typography sx={{ fontFamily: displayFont, fontWeight: 700, fontSize: { xs: '2.75rem', sm: '3.5rem' }, lineHeight: 1, color: chrome.text }}>
            {n(a.total)}
          </Typography>
          <Typography component="h2" sx={{ fontFamily: displayFont, fontWeight: 600, fontSize: { xs: '1.25rem', sm: '1.5rem' }, color: chrome.text }}>
            {a.total === 1 ? tr('conta', 'account') : tr('contas', 'accounts')}
          </Typography>
        </Box>
        <Typography sx={{ mt: 1 }}>
          {tr(`${n(a.new7)} novas nos últimos 7 dias, ${n(a.active7)} ativas na semana e ${n(a.active30)} no mês.`,
            `${n(a.new7)} new in the last 7 days, ${n(a.active7)} active this week and ${n(a.active30)} this month.`)}
        </Typography>
        <Box
          role="img"
          aria-label={tr(`${n(a.lifetime)} vitalícias, ${n(a.paying)} assinantes, ${n(a.trial)} em teste e ${n(a.expired)} vencidas`,
            `${n(a.lifetime)} lifetime, ${n(a.paying)} subscribers, ${n(a.trial)} on trial and ${n(a.expired)} expired`)}
          sx={{ display: 'flex', gap: '2px', height: 14, mt: 2.5, borderRadius: '4px', overflow: 'hidden', bgcolor: chrome.line }}
        >
          {parts.filter((p) => p.v > 0).map((p) => (
            <Box key={p.k} title={`${KIND_LABEL[p.k]}: ${n(p.v)}`} sx={{ width: `${(p.v / total) * 100}%`, bgcolor: ACCOUNT_MIX[p.k] }} />
          ))}
        </Box>
        <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, mt: 1.5, display: 'flex', flexWrap: 'wrap', columnGap: 2.5, rowGap: 0.75 }}>
          {(['lifetime', 'paying', 'trial', 'expired'] as const).map((k) => (
            <Box component="li" key={k} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <Box component="span" aria-hidden sx={{
                width: 10, height: 10, borderRadius: '3px',
                ...(k === 'expired' ? { border: `1.5px solid ${chrome.lineStrong}` } : { bgcolor: ACCOUNT_MIX[k] }),
              }} />
              <Typography component="span" sx={{ color: chrome.text, fontWeight: 700 }}>{n(a[k])}</Typography>
              <Typography component="span">{KIND_LABEL[k].toLowerCase()}</Typography>
            </Box>
          ))}
        </Box>
        {!stats.billingTest && (
          <Typography variant="body2" sx={{ mt: 2, color: chrome.textMuted }}>
            {tr('Cobrança desligada: todas as contas têm acesso (piloto gratuito). O teste de 7 dias é contado, mas não bloqueia.',
              'Billing is off: every account has access (free pilot). The 7-day trial is counted but does not block anyone.')}
          </Typography>
        )}
      </Box>

      <Box sx={{ flex: '2 1 240px', minWidth: 0, alignSelf: 'flex-start', p: 2, borderRadius: 2, bgcolor: `${chrome.raised}E6`, border: `1px solid ${chrome.lineStrong}`, borderTop: `3px solid ${gold.bright}` }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Typography sx={{ fontSize: '0.875rem', fontWeight: 700 }}>{tr('Receita mensal recorrente', 'Monthly recurring revenue')}</Typography>
          {revenue.mode === 'test' && (
            <Box component="span" sx={{ fontSize: '0.75rem', fontWeight: 700, px: 0.75, py: 0.125, borderRadius: 0.75, bgcolor: gold.bright, color: chrome.hero }}>
              {tr('Sandbox', 'Sandbox')}
            </Box>
          )}
        </Box>
        {revenue.available && currencies.length > 0 ? currencies.map(([currency, c]) => (
          <Box key={currency} sx={{ mt: 0.75 }}>
            <Typography sx={{ fontFamily: displayFont, fontWeight: 700, fontSize: { xs: '1.75rem', sm: '2rem' }, color: chrome.text, lineHeight: 1.2 }}>
              {money(c.mrr, currency)}
            </Typography>
            <Typography variant="body2">
              {tr(`${money(c.last30, currency)} nos últimos 30 dias`, `${money(c.last30, currency)} in the last 30 days`)}
            </Typography>
            <Typography variant="body2">
              {tr(`${money(c.total, currency)} no total, em ${n(c.invoices)} faturas`, `${money(c.total, currency)} in total, from ${n(c.invoices)} invoices`)}
            </Typography>
          </Box>
        )) : (
          <Typography sx={{ mt: 0.75 }}>
            {revenue.error
              ? tr('Não foi possível ler a Stripe agora. O resto do painel está em dia.', 'Could not read Stripe right now. The rest of the dashboard is up to date.')
              : revenue.available
                ? tr('Nenhuma fatura paga ainda.', 'No paid invoices yet.')
                : tr('A Stripe não está configurada neste ambiente. A receita aparece aqui quando a cobrança for ligada.', 'Stripe is not configured in this environment. Revenue shows up here once billing is on.')}
          </Typography>
        )}
      </Box>
    </Hero>
  );
}

/** Cadastros por dia: uma série só, então sem legenda; o título dá o nome e cada barra tem a sua dica. */
function SignupChart({ days }: { days: PlatformStats['signups'] }) {
  const max = Math.max(1, ...days.map((d) => d.n));
  const total = days.reduce((sum, d) => sum + d.n, 0);
  const short = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString(locale, { day: '2-digit', month: 'short' });
  return (
    <Box>
      <Box
        role="img"
        aria-label={tr(`${n(total)} contas novas nos últimos 30 dias`, `${n(total)} new accounts in the last 30 days`)}
        sx={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: 140, borderBottom: `1px solid ${rule}` }}
      >
        {days.map((d) => (
          <Box key={d.day} title={`${short(d.day)}: ${n(d.n)}`} sx={{ flex: 1, height: 1, display: 'flex', alignItems: 'flex-end', minWidth: 0 }}>
            <Box sx={{ width: 1, height: d.n ? `${Math.max(4, (d.n / max) * 100)}%` : '1px', bgcolor: d.n ? greenInk.mid : rule, borderRadius: '4px 4px 0 0', borderTop: d.n ? `2px solid ${gold.main}` : 'none' }} />
          </Box>
        ))}
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
        <Typography variant="caption" sx={{ color: ink.secondary }}>{days[0] && short(days[0].day)}</Typography>
        <Typography variant="caption" sx={{ color: ink.secondary }}>{tr('hoje', 'today')}</Typography>
      </Box>
    </Box>
  );
}

function LifetimeDialog({ account, onClose, onDone }: { account: PlatformAccount | null; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { setReason(''); setError(null); }, [account]);
  if (!account) return null;
  const revoking = account.kind === 'lifetime';
  const save = async () => {
    setBusy(true);
    const result = await setLifetime(account.id, revoking ? null : reason.trim());
    setBusy(false);
    if (!result.ok) return setError(result.error);
    onDone();
  };
  return (
    <Dialog open onClose={busy ? undefined : onClose} fullWidth maxWidth="xs">
      <BackstageDialogTitle art="deity">{revoking ? tr('Retirar acesso vitalício', 'Remove lifetime access') : tr('Dar acesso vitalício', 'Grant lifetime access')}</BackstageDialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 2 }}>
          {accountName(account)}
          {revoking && tr(`, hoje vitalícia por "${account.lifetimeReason}".`, `, lifetime today for "${account.lifetimeReason}".`)}
        </Typography>
        {revoking ? (
          <Typography variant="body2" sx={{ color: ink.secondary }}>
            {tr('A conta volta a depender do teste ou da assinatura. Mesas e fichas continuam com ela.',
              'The account goes back to its trial or subscription. Its tables and sheets stay with it.')}
          </Typography>
        ) : (
          <TextField
            autoFocus fullWidth label={tr('Motivo (ex.: parceria com criador)', 'Reason (e.g. creator partnership)')}
            value={reason} onChange={(e) => setReason(e.target.value.slice(0, 240))}
          />
        )}
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>{tr('Cancelar', 'Cancel')}</Button>
        <Button variant="contained" color={revoking ? 'error' : 'primary'} disabled={busy || (!revoking && !reason.trim())} onClick={() => void save()}>
          {revoking ? tr('Retirar vitalício', 'Remove lifetime') : tr('Dar vitalício', 'Grant lifetime')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

const accountName = (a: PlatformAccount) => a.displayName ?? a.username ?? a.email ?? `#${a.id.slice(0, 8)}`;

/** Conta antiga sem e-mail que perdeu a senha: o admin confere quem é por um canal conhecido e passa a provisória. */
function ResetDialog({ account, onClose }: { account: PlatformAccount; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [password, setPassword] = useState<string | null>(null);
  const run = async () => {
    setBusy(true);
    const result = await resetPlatformPassword(account.id);
    setBusy(false);
    if (result.ok) setPassword(result.value.password);
    else setError(result.error);
  };
  return (
    <Dialog open onClose={busy ? undefined : onClose} fullWidth maxWidth="xs">
      <BackstageDialogTitle art="npc">{tr('Senha provisória', 'Temporary password')}</BackstageDialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 1.5 }}>{accountName(account)}</Typography>
        {password ? <>
          <Typography sx={{ fontFamily: 'monospace', fontSize: '1.35rem', fontWeight: 700, userSelect: 'all' }}>{password}</Typography>
          <Typography variant="body2" sx={{ color: ink.secondary, mt: 1 }}>
            {tr('Ela só aparece agora. Passe à pessoa e peça para trocar em "Conta e segurança".', 'It is only shown now. Pass it on and ask them to change it under "Account and security".')}
          </Typography>
        </> : (
          <Typography variant="body2" sx={{ color: ink.secondary }}>
            {tr('Confirme antes, por um canal conhecido, que o pedido é mesmo do dono da conta. A senha atual deixa de valer e os aparelhos dele saem da conta.',
              'First confirm through a known channel that the request really comes from the account owner. The current password stops working and their devices are signed out.')}
          </Typography>
        )}
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>{password ? tr('Fechar', 'Close') : tr('Cancelar', 'Cancel')}</Button>
        {!password && <Button variant="contained" disabled={busy} onClick={() => void run()}>{tr('Gerar senha', 'Generate password')}</Button>}
      </DialogActions>
    </Dialog>
  );
}

function AccountRow({ account, onLifetime, onReset }: { account: PlatformAccount; onLifetime: () => void; onReset: () => void }) {
  const name = accountName(account);
  const who = [account.username && account.displayName ? account.username : null, account.email].filter((x) => x && x !== name).join(', ');
  const state = account.kind === 'lifetime' ? tr(`Vitalícia: ${account.lifetimeReason}`, `Lifetime: ${account.lifetimeReason}`)
    : account.kind === 'paying' ? tr(`${account.plan ? PLAN_LABEL[account.plan] : 'Assinatura'} até ${date(account.paidUntil)}`, `${account.plan ? PLAN_LABEL[account.plan] : 'Subscription'} until ${date(account.paidUntil)}`)
    : account.kind === 'trial' ? tr(`Em teste até ${date(account.trialUntil)}`, `On trial until ${date(account.trialUntil)}`)
    : tr(`Vencida desde ${date(account.paidUntil ?? account.trialUntil)}`, `Expired since ${date(account.paidUntil ?? account.trialUntil)}`);
  return (
    <Row accent={account.kind === 'expired' ? rule : ACCOUNT_MIX[account.kind]} sx={{ display: 'grid', gridTemplateColumns: { xs: '40px minmax(0, 1fr)', sm: '40px minmax(0, 1fr) auto' }, alignItems: 'start', columnGap: 1.5, rowGap: 0.5 }}>
      <Initials name={name} gm={account.admin} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Typography sx={{ fontWeight: 600, minWidth: 0, overflowWrap: 'anywhere' }}>{name}</Typography>
          {account.admin && <Chip size="small" variant="outlined" label="Admin" />}
        </Box>
        {who && <Typography variant="body2" sx={{ color: ink.secondary, overflowWrap: 'anywhere' }}>{who}</Typography>}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.5 }}>
          <KindMark kind={account.kind} />
          <Typography variant="body2">{state}</Typography>
        </Box>
        <Typography variant="body2" sx={{ color: ink.secondary }}>
          {tr(`Criada em ${date(account.createdAt)}, vista ${seen(account.lastSeen)}`, `Created ${date(account.createdAt)}, seen ${seen(account.lastSeen)}`)}
          {account.tables.length > 0 && `. ${account.tables.map((t) => `${t.name}${t.role === 'gm' ? ' (GM)' : ''}`).join(', ')}`}
        </Typography>
      </Box>
      <Box sx={{ gridColumn: { xs: 2, sm: 'auto' }, display: 'flex', flexWrap: 'wrap', justifySelf: 'start', ml: { xs: -1, sm: 0 } }}>
        {!account.email && account.username && <Button size="small" onClick={onReset}>{tr('Senha provisória', 'Temporary password')}</Button>}
        <Button size="small" onClick={onLifetime}>
          {account.kind === 'lifetime' ? tr('Retirar vitalício', 'Remove lifetime') : tr('Dar vitalício', 'Grant lifetime')}
        </Button>
      </Box>
    </Row>
  );
}

function AccountsSection() {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<AccountKind | 'all'>('all');
  const [rows, setRows] = useState<PlatformAccount[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<PlatformAccount | null>(null);
  const [resetting, setResetting] = useState<PlatformAccount | null>(null);

  const load = useCallback(async (offset: number) => {
    setBusy(true);
    const result = await fetchPlatformAccounts(query.trim(), kind, offset);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setError(null);
    setTotal(result.value.total);
    setRows((prev) => (offset === 0 ? result.value.accounts : [...prev, ...result.value.accounts]));
  }, [query, kind]);

  // Busca enquanto digita, com um respiro para não pedir a cada tecla.
  useEffect(() => {
    const t = window.setTimeout(() => void load(0), 300);
    return () => window.clearTimeout(t);
  }, [load]);

  const kinds: (AccountKind | 'all')[] = ['all', 'lifetime', 'paying', 'trial', 'expired'];
  return (
    <Ledger art="npc" title={total === null ? tr('Contas', 'Accounts') : tr(`Contas (${n(total)})`, `Accounts (${n(total)})`)}>
      <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) auto' }, alignItems: 'center', mb: 1.75 }}>
        <TextField
          fullWidth size="small"
          placeholder={tr('Buscar por usuário, e-mail ou id', 'Search by username, email or id')}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }, htmlInput: { 'aria-label': tr('Buscar por usuário, e-mail ou id', 'Search by username, email or id') } }}
          sx={{ '& .MuiInputBase-root': { bgcolor: parchment.page } }}
          value={query} onChange={(e) => setQuery(e.target.value.slice(0, 80))}
        />
        <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
          {kinds.map((k) => (
            <Chip
              key={k} clickable color={kind === k ? 'primary' : 'default'} variant={kind === k ? 'filled' : 'outlined'}
              icon={k === 'all' ? undefined : <Box component="span" sx={{ display: 'flex', pl: 0.75 }}><KindMark kind={k} /></Box>}
              label={k === 'all' ? tr('Todas', 'All') : KIND_LABEL[k]} onClick={() => setKind(k)}
            />
          ))}
        </Box>
      </Box>
      {error && <Alert severity="error" sx={{ mb: 1.5 }}>{error}</Alert>}
      {total !== null && rows.length === 0 && !busy ? (
        <Typography variant="body2" sx={{ color: ink.secondary }}>
          {query.trim() ? tr('Nenhuma conta com esse nome, e-mail ou id.', 'No account with that name, email or id.') : tr('Nenhuma conta nesta situação.', 'No accounts in this state.')}
        </Typography>
      ) : rows.length > 0 && (
        <Panel>{rows.map((a) => <AccountRow key={a.id} account={a} onLifetime={() => setEditing(a)} onReset={() => setResetting(a)} />)}</Panel>
      )}
      {total !== null && rows.length < total && (
        <Button sx={{ mt: 1 }} disabled={busy} onClick={() => void load(rows.length)}>{tr('Carregar mais', 'Load more')}</Button>
      )}
      {resetting && <ResetDialog account={resetting} onClose={() => setResetting(null)} />}
      <LifetimeDialog account={editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); void load(0); }} />
    </Ledger>
  );
}

/** As mesas, mais ativas primeiro. Tabela de verdade no desktop; no celular, cada linha empilha. */
function TablesList({ tables }: { tables: PlatformStats['perTable'] }) {
  const cols = { display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 2fr) repeat(3, minmax(64px, 1fr)) minmax(90px, 1fr)' }, gap: { xs: 0.5, sm: 2 }, alignItems: 'center' } as const;
  const num = { textAlign: { sm: 'right' }, fontVariantNumeric: 'tabular-nums' } as const;
  return (
    <Panel>
      <Row sx={{ ...cols, display: { xs: 'none', sm: 'grid' }, py: 1, color: ink.secondary, bgcolor: parchment.sunken, '& p': { fontWeight: 700, fontSize: '0.75rem', letterSpacing: 0.6, textTransform: 'uppercase' } }}>
        <Typography variant="body2">{tr('Mesa', 'Table')}</Typography>
        <Typography variant="body2" sx={num}>{tr('Membros', 'Members')}</Typography>
        <Typography variant="body2" sx={num}>GM</Typography>
        <Typography variant="body2" sx={num}>{tr('Rolagens 30 d', 'Rolls 30 d')}</Typography>
        <Typography variant="body2" sx={num}>{tr('Atividade', 'Activity')}</Typography>
      </Row>
      {tables.map((t) => (
        <Row key={t.id} sx={cols}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
            <Initials name={t.name} />
            <Typography sx={{ fontWeight: 600, minWidth: 0, overflowWrap: 'anywhere' }}>{t.name}</Typography>
          </Box>
          <Typography variant="body2" sx={{ display: { sm: 'none' }, color: ink.secondary }}>
            {tr(`${n(t.members)} membros, ${n(t.gms)} GM, ${n(t.rolls30)} rolagens em 30 dias. Atividade: ${seen(t.lastSeen)}`,
              `${n(t.members)} members, ${n(t.gms)} GM, ${n(t.rolls30)} rolls in 30 days. Activity: ${seen(t.lastSeen)}`)}
          </Typography>
          {[t.members, t.gms, t.rolls30].map((v, i) => (
            <Typography key={i} variant="body2" sx={{ ...num, display: { xs: 'none', sm: 'block' } }}>{n(v)}</Typography>
          ))}
          <Typography variant="body2" sx={{ ...num, display: { xs: 'none', sm: 'block' }, color: ink.secondary }}>{seen(t.lastSeen)}</Typography>
        </Row>
      ))}
    </Panel>
  );
}

const PlatformAdminPage = () => {
  const role = useRole();
  const [data, setData] = useState<{ stats: PlatformStats; revenue: Revenue } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [at, setAt] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const result = await fetchPlatformStats();
    setLoading(false);
    if (!result.ok) return setError(result.error);
    setError(null);
    setData(result.value);
    setAt(Date.now());
  }, []);
  useEffect(() => { if (role.isPlatformAdmin) void load(); }, [load, role.isPlatformAdmin]);

  if (!role.isPlatformAdmin) {
    return <Alert severity="warning">{tr('Só o admin da plataforma vê este painel.', 'Only the platform admin can see this dashboard.')}</Alert>;
  }
  const s = data?.stats;
  const plans = s ? (['monthly', 'quarterly', 'annual'] as const).map((p) => ({ p, v: s.plans[p] ?? 0 })) : [];
  const planMax = Math.max(1, ...plans.map((x) => x.v));
  return (
    <Box sx={{ maxWidth: 1080, mx: 'auto' }}>
      <BackstageHeader
        context={at ? tr(`Dice Lair, atualizado ${timeAgo(at)}`, `Dice Lair, updated ${timeAgo(at)}`) : 'Dice Lair'}
        title={tr('Painel da plataforma', 'Platform dashboard')}
        art="atlas"
        actions={<Button variant="outlined" startIcon={<RefreshIcon />} disabled={loading} onClick={() => void load()}>{tr('Atualizar', 'Refresh')}</Button>}
      />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {!s || !data ? (
        !error && <Skeleton variant="rounded" height={260} sx={{ mb: 4, borderRadius: 3 }} />
      ) : (
        <>
          <AccountsHero stats={s} revenue={data.revenue} />

          <Box sx={{ display: 'grid', columnGap: 3, gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 3fr) minmax(0, 2fr)' } }}>
            <Ledger art="event" title={tr('Contas novas por dia', 'New accounts per day')} hint={tr('Últimos 30 dias, pela data de criação da conta.', 'Last 30 days, by account creation date.')}>
              <SignupChart days={s.signups} />
              {(s.accounts.unconfirmed > 0 || s.accounts.anonymous > 0) && (
                <Typography variant="body2" sx={{ mt: 1.5, color: ink.secondary }}>
                  {tr(`Fora da contagem: ${n(s.accounts.unconfirmed)} sem e-mail confirmado e ${n(s.accounts.anonymous)} sessões anônimas antigas.`,
                    `Not counted: ${n(s.accounts.unconfirmed)} with unconfirmed email and ${n(s.accounts.anonymous)} old anonymous sessions.`)}
                </Typography>
              )}
            </Ledger>

            <Ledger art="item" title={tr('Assinaturas', 'Subscriptions')}>
              <Box component="dl" sx={{ m: 0, display: 'grid', gap: 1.25 }}>
                {plans.map(({ p, v }) => (
                  <Box key={p}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                      <Typography component="dt" variant="body2">{PLAN_LABEL[p]}</Typography>
                      <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{n(v)}</Typography>
                    </Box>
                    <Box aria-hidden sx={{ height: 6, mt: 0.5, borderRadius: '3px', bgcolor: rule, overflow: 'hidden' }}>
                      <Box sx={{ height: 1, width: `${(v / planMax) * 100}%`, bgcolor: greenInk.mid, borderRadius: '3px' }} />
                    </Box>
                  </Box>
                ))}
              </Box>
              {Object.keys(s.lifetimeReasons).length > 0 && (
                <>
                  <Typography variant="body2" sx={{ mt: 2.5, mb: 0.75, fontWeight: 700 }}>{tr('Vitalícias por motivo', 'Lifetime by reason')}</Typography>
                  {Object.entries(s.lifetimeReasons).map(([reason, count]) => (
                    <Box key={reason} sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, py: 0.25 }}>
                      <Typography variant="body2" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>{reason}</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{n(count)}</Typography>
                    </Box>
                  ))}
                </>
              )}
            </Ledger>
          </Box>

          <Ledger art="location" title={tr('Mesas e uso', 'Tables and usage')}>
            <Figures sx={{ mb: 2.5 }}>
              <Figure icon={<TableIcon />} value={n(s.tables.total)} label={tr('mesas', 'tables')} hint={tr(`${n(s.tables.created)} criadas por usuários`, `${n(s.tables.created)} created by users`)} />
              <Figure icon={<PeopleIcon />} value={n(s.tables.members)} label={tr('pessoas em mesas', 'people at tables')} hint={tr(`${n(s.tables.gms)} mestram`, `${n(s.tables.gms)} run games`)} />
              <Figure icon={<RollIcon />} value={n(s.activity.rolls30)} label={tr('rolagens em 30 dias', 'rolls in 30 days')} hint={tr(`${n(s.activity.sessions30)} sessões`, `${n(s.activity.sessions30)} sessions`)} />
              <Figure icon={<SheetIcon />} value={n(s.activity.sheets)} label={tr('fichas publicadas', 'published sheets')} hint={tr(`${n(s.activity.builds)} no Criador`, `${n(s.activity.builds)} in the Builder`)} />
              <Figure icon={<WikiIcon />} value={n(s.activity.wikiPages)} label={tr('páginas da Wiki', 'wiki pages')} hint={tr(`${n(s.activity.maps)} mapas`, `${n(s.activity.maps)} maps`)} />
            </Figures>
            <TablesList tables={s.perTable} />
          </Ledger>
        </>
      )}

      <AccountsSection />
    </Box>
  );
};

export default PlatformAdminPage;
