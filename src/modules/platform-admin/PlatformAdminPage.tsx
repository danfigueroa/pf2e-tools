import { useCallback, useEffect, useState } from 'react';
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Skeleton, Stack, TextField, Typography,
} from '@mui/material';
import { Refresh as RefreshIcon } from '@mui/icons-material';
import { useRole } from '../../services/auth';
import {
  fetchPlatformAccounts, fetchPlatformStats, setLifetime,
  type AccountKind, type PlatformAccount, type PlatformStats, type Plan, type Revenue,
} from '../../services/platformAdmin';
import { displayFont, greenInk, ink, rule } from '../../theme';
import { locale, tr } from '../../i18n';

const n = (value: number | null | undefined) => (value ?? 0).toLocaleString(locale);
const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(locale) : '—');
const ago = (iso: string | null) => {
  if (!iso) return tr('nunca', 'never');
  const days = Math.floor((Date.now() - Date.parse(iso)) / 86_400_000);
  return days <= 0 ? tr('hoje', 'today') : tr(`há ${days} dia${days > 1 ? 's' : ''}`, `${days} day${days > 1 ? 's' : ''} ago`);
};
/** Valor da Stripe (unidade mínima) na moeda certa: o próprio Intl sabe quantas casas a moeda tem. */
function money(minor: number, currency: string) {
  const format = new Intl.NumberFormat(locale, { style: 'currency', currency: currency.toUpperCase() });
  return format.format(minor / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2));
}

const KIND_LABEL: Record<AccountKind, string> = {
  lifetime: tr('Vitalício', 'Lifetime'),
  paying: tr('Assinante', 'Subscriber'),
  trial: tr('Em teste', 'On trial'),
  expired: tr('Vencido', 'Expired'),
};
const KIND_COLOR: Record<AccountKind, 'success' | 'info' | 'warning' | 'default'> = {
  lifetime: 'success', paying: 'info', trial: 'warning', expired: 'default',
};
const PLAN_LABEL: Record<Plan, string> = {
  monthly: tr('Mensal', 'Monthly'), quarterly: tr('Trimestral', 'Quarterly'), annual: tr('Anual', 'Annual'),
};

const Section = ({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) => (
  <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2.5 }, mb: 2.5 }}>
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1.5, flexWrap: 'wrap' }}>
      <Typography component="h2" sx={{ fontFamily: displayFont, fontWeight: 700, fontSize: '1.1rem' }}>{title}</Typography>
      {action}
    </Box>
    {children}
  </Paper>
);

const Tile = ({ label, value, hint }: { label: string; value: string; hint?: string }) => (
  <Box sx={{ p: 1.5, border: 1, borderColor: 'divider', borderRadius: 1, minWidth: 0 }}>
    <Typography variant="caption" color="text.secondary" component="p" noWrap>{label}</Typography>
    <Typography sx={{ fontFamily: displayFont, fontWeight: 700, fontSize: '1.6rem', lineHeight: 1.2 }}>{value}</Typography>
    {hint && <Typography variant="caption" color="text.secondary" component="p">{hint}</Typography>}
  </Box>
);

const tiles = { display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' } as const;

/** Cadastros por dia: uma série só, então sem legenda; o título dá o nome e cada barra tem a sua dica. */
function SignupChart({ days }: { days: PlatformStats['signups'] }) {
  const max = Math.max(1, ...days.map((d) => d.n));
  const total = days.reduce((sum, d) => sum + d.n, 0);
  const short = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString(locale, { day: '2-digit', month: 'short' });
  const label = (d: { day: string; n: number }) => `${short(d.day)}: ${n(d.n)}`;
  return (
    <Box>
      <Box
        role="img"
        aria-label={tr(`${n(total)} contas novas nos últimos 30 dias`, `${n(total)} new accounts in the last 30 days`)}
        sx={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: 120, borderBottom: 1, borderColor: rule }}
      >
        {days.map((d) => (
          <Box key={d.day} title={label(d)} sx={{ flex: 1, height: 1, display: 'flex', alignItems: 'flex-end', minWidth: 0 }}>
            <Box sx={{
              width: 1, height: d.n ? `${Math.max(4, (d.n / max) * 100)}%` : '1px',
              bgcolor: d.n ? greenInk.mid : rule, borderRadius: '4px 4px 0 0',
            }} />
          </Box>
        ))}
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
        <Typography variant="caption" color="text.secondary">{days[0] && short(days[0].day)}</Typography>
        <Typography variant="caption" color="text.secondary">{tr('hoje', 'today')}</Typography>
      </Box>
    </Box>
  );
}

function RevenueSection({ revenue, stats }: { revenue: Revenue; stats: PlatformStats }) {
  const currencies = Object.entries(revenue.currencies ?? {});
  return (
    <Section
      title={tr('Assinaturas e receita', 'Subscriptions and revenue')}
      action={revenue.mode === 'test' ? <Chip size="small" color="warning" label={tr('Sandbox da Stripe', 'Stripe sandbox')} /> : undefined}
    >
      {!stats.billingTest && (
        <Alert severity="info" sx={{ mb: 2 }}>
          {tr('Cobrança desligada: todas as contas têm acesso (piloto gratuito). O teste de 7 dias é registrado, mas não bloqueia.',
            'Billing is off: every account has access (free pilot). The 7-day trial is recorded but does not block anyone.')}
        </Alert>
      )}
      <Box sx={{ ...tiles, mb: 2 }}>
        {(['monthly', 'quarterly', 'annual'] as const).map((plan) => (
          <Tile key={plan} label={PLAN_LABEL[plan]} value={n(stats.plans[plan])} hint={tr('assinantes ativos', 'active subscribers')} />
        ))}
      </Box>
      {!revenue.available ? (
        <Typography variant="body2" color="text.secondary">
          {revenue.error
            ? tr('Não foi possível ler a Stripe agora.', 'Could not read Stripe right now.')
            : tr('Receita indisponível: a Stripe não está configurada neste ambiente.', 'Revenue unavailable: Stripe is not configured in this environment.')}
        </Typography>
      ) : currencies.length === 0 ? (
        <Typography variant="body2" color="text.secondary">{tr('Nenhuma fatura paga ainda.', 'No paid invoices yet.')}</Typography>
      ) : (
        <Stack spacing={1.5}>
          {currencies.map(([currency, c]) => (
            <Box key={currency} sx={tiles}>
              <Tile label={tr(`Receita mensal recorrente (${currency.toUpperCase()})`, `Monthly recurring revenue (${currency.toUpperCase()})`)} value={money(c.mrr, currency)} />
              <Tile label={tr('Últimos 30 dias', 'Last 30 days')} value={money(c.last30, currency)} />
              <Tile label={tr('Total arrecadado', 'Total collected')} value={money(c.total, currency)} hint={tr(`${n(c.invoices)} faturas pagas`, `${n(c.invoices)} paid invoices`)} />
            </Box>
          ))}
          <Typography variant="caption" color="text.secondary">
            {tr(`${n(revenue.activeSubscriptions)} assinaturas ativas na Stripe.`, `${n(revenue.activeSubscriptions)} active subscriptions in Stripe.`)}
            {revenue.truncated ? tr(' Contagem limitada às 2.000 mais recentes.', ' Count limited to the latest 2,000.') : ''}
          </Typography>
        </Stack>
      )}
    </Section>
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
      <DialogTitle>{revoking ? tr('Retirar acesso vitalício', 'Remove lifetime access') : tr('Conceder acesso vitalício', 'Grant lifetime access')}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 2 }}>
          {accountName(account)}
          {revoking && ` · ${tr('motivo atual', 'current reason')}: ${account.lifetimeReason}`}
        </Typography>
        {revoking ? (
          <Typography variant="body2" color="text.secondary">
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
          {revoking ? tr('Retirar', 'Remove') : tr('Conceder', 'Grant')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

const accountName = (a: PlatformAccount) => a.displayName ?? a.username ?? a.email ?? `#${a.id.slice(0, 8)}`;

function AccountRow({ account, onLifetime }: { account: PlatformAccount; onLifetime: () => void }) {
  const detail = [
    account.username && account.displayName ? account.username : null,
    account.email,
  ].filter(Boolean).join(' · ');
  const status = account.kind === 'lifetime' ? account.lifetimeReason
    : account.kind === 'paying' ? `${account.plan ? PLAN_LABEL[account.plan] : ''} ${tr('até', 'until')} ${date(account.paidUntil)}`
    : account.kind === 'trial' ? `${tr('até', 'until')} ${date(account.trialUntil)}`
    : `${tr('desde', 'since')} ${date(account.paidUntil ?? account.trialUntil)}`;
  return (
    <Box sx={{ py: 1.25, borderTop: 1, borderColor: 'divider', display: 'grid', gap: 0.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', minWidth: 0 }}>
        <Typography sx={{ fontWeight: 600, minWidth: 0, overflowWrap: 'anywhere' }}>{accountName(account)}</Typography>
        <Chip size="small" color={KIND_COLOR[account.kind]} label={KIND_LABEL[account.kind]} />
        {account.admin && <Chip size="small" variant="outlined" label="Admin" />}
        <Box sx={{ flex: 1 }} />
        <Button size="small" onClick={onLifetime}>
          {account.kind === 'lifetime' ? tr('Retirar vitalício', 'Remove lifetime') : tr('Dar vitalício', 'Grant lifetime')}
        </Button>
      </Box>
      {detail && <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{detail}</Typography>}
      <Typography variant="caption" color="text.secondary" component="p">
        {status} · {tr('criada em', 'created')} {date(account.createdAt)} · {tr('visto', 'seen')} {ago(account.lastSeen)}
      </Typography>
      {account.tables.length > 0 && (
        <Typography variant="caption" sx={{ color: ink.secondary, overflowWrap: 'anywhere' }} component="p">
          {account.tables.map((t) => `${t.name}${t.role === 'gm' ? ' (GM)' : ''}`).join(' · ')}
        </Typography>
      )}
    </Box>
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
    <Section title={total === null ? tr('Contas', 'Accounts') : tr(`Contas (${n(total)})`, `Accounts (${n(total)})`)}>
      <TextField
        fullWidth size="small" sx={{ mb: 1.5 }}
        label={tr('Buscar por usuário, e-mail ou id', 'Search by username, email or id')}
        value={query} onChange={(e) => setQuery(e.target.value.slice(0, 80))}
      />
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1.5 }}>
        {kinds.map((k) => (
          <Chip
            key={k} clickable color={kind === k ? 'primary' : 'default'} variant={kind === k ? 'filled' : 'outlined'}
            label={k === 'all' ? tr('Todas', 'All') : KIND_LABEL[k]} onClick={() => setKind(k)}
          />
        ))}
      </Box>
      {error && <Alert severity="error" sx={{ mb: 1.5 }}>{error}</Alert>}
      {rows.map((a) => <AccountRow key={a.id} account={a} onLifetime={() => setEditing(a)} />)}
      {total !== null && rows.length === 0 && !busy && (
        <Typography variant="body2" color="text.secondary">{tr('Nenhuma conta encontrada.', 'No accounts found.')}</Typography>
      )}
      {total !== null && rows.length < total && (
        <Button sx={{ mt: 1 }} disabled={busy} onClick={() => void load(rows.length)}>{tr('Carregar mais', 'Load more')}</Button>
      )}
      <LifetimeDialog account={editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); void load(0); }} />
    </Section>
  );
}

const PlatformAdminPage = () => {
  const role = useRole();
  const [data, setData] = useState<{ stats: PlatformStats; revenue: Revenue } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const result = await fetchPlatformStats();
    setLoading(false);
    if (!result.ok) return setError(result.error);
    setError(null);
    setData(result.value);
  }, []);
  useEffect(() => { if (role.isPlatformAdmin) void load(); }, [load, role.isPlatformAdmin]);

  if (!role.isPlatformAdmin) {
    return <Alert severity="warning">{tr('Só o admin da plataforma vê este painel.', 'Only the platform admin can see this dashboard.')}</Alert>;
  }
  const s = data?.stats;
  const a = s?.accounts;
  return (
    <Box sx={{ maxWidth: 960, mx: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 2, flexWrap: 'wrap' }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography component="h1" variant="h4" sx={{ mb: 0.5 }}>{tr('Painel da plataforma', 'Platform dashboard')}</Typography>
          <Typography variant="body2" color="text.secondary">
            {tr('Contas, mesas, assinaturas e uso de todo o Covil.', 'Accounts, tables, subscriptions and usage across the whole Covil.')}
          </Typography>
        </Box>
        <Button startIcon={<RefreshIcon />} disabled={loading} onClick={() => void load()}>{tr('Atualizar', 'Refresh')}</Button>
      </Box>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {!s || !a ? (
        !error && <Skeleton variant="rounded" height={240} sx={{ mb: 2.5 }} />
      ) : (
        <>
          <Section title={tr('Contas', 'Accounts')}>
            <Box sx={{ ...tiles, mb: 2.5 }}>
              <Tile label={tr('Contas', 'Accounts')} value={n(a.total)} hint={tr(`+${n(a.new7)} em 7 dias`, `+${n(a.new7)} in 7 days`)} />
              <Tile label={tr('Vitalícias', 'Lifetime')} value={n(a.lifetime)} hint={tr(`${n(a.founders)} fundadores`, `${n(a.founders)} founders`)} />
              <Tile label={tr('Assinantes', 'Subscribers')} value={n(a.paying)} />
              <Tile label={tr('Em teste', 'On trial')} value={n(a.trial)} />
              <Tile label={tr('Vencidas', 'Expired')} value={n(a.expired)} />
              <Tile label={tr('Ativas em 7 dias', 'Active in 7 days')} value={n(a.active7)} hint={tr(`${n(a.active30)} em 30 dias`, `${n(a.active30)} in 30 days`)} />
            </Box>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>{tr('Contas novas por dia (30 dias)', 'New accounts per day (30 days)')}</Typography>
            <SignupChart days={s.signups} />
            {(a.unconfirmed > 0 || a.anonymous > 0) && (
              <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1.5 }}>
                {tr(`Fora da contagem: ${n(a.unconfirmed)} sem e-mail confirmado e ${n(a.anonymous)} sessões anônimas antigas.`,
                  `Not counted: ${n(a.unconfirmed)} with unconfirmed email and ${n(a.anonymous)} old anonymous sessions.`)}
              </Typography>
            )}
            {Object.keys(s.lifetimeReasons).length > 0 && (
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1.5 }}>
                {Object.entries(s.lifetimeReasons).map(([reason, count]) => (
                  <Chip key={reason} size="small" variant="outlined" label={`${reason}: ${n(count)}`} />
                ))}
              </Box>
            )}
          </Section>

          {data && <RevenueSection revenue={data.revenue} stats={s} />}

          <Section title={tr('Mesas e uso', 'Tables and usage')}>
            <Box sx={{ ...tiles, mb: 2 }}>
              <Tile label={tr('Mesas', 'Tables')} value={n(s.tables.total)} hint={tr(`${n(s.tables.created)} criadas por usuários`, `${n(s.tables.created)} created by users`)} />
              <Tile label={tr('Jogadores em mesas', 'Players at tables')} value={n(s.tables.members)} hint={tr(`${n(s.tables.gms)} mestram`, `${n(s.tables.gms)} run games`)} />
              <Tile label={tr('Rolagens em 30 dias', 'Rolls in 30 days')} value={n(s.activity.rolls30)} />
              <Tile label={tr('Sessões em 30 dias', 'Sessions in 30 days')} value={n(s.activity.sessions30)} />
              <Tile label={tr('Fichas publicadas', 'Published sheets')} value={n(s.activity.sheets)} hint={tr(`${n(s.activity.builds)} no Criador`, `${n(s.activity.builds)} in the Builder`)} />
              <Tile label={tr('Páginas da Wiki', 'Wiki pages')} value={n(s.activity.wikiPages)} hint={tr(`${n(s.activity.maps)} mapas`, `${n(s.activity.maps)} maps`)} />
            </Box>
            {s.perTable.map((t) => (
              <Box key={t.id} sx={{ py: 1, borderTop: 1, borderColor: 'divider', display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'baseline' }}>
                <Typography sx={{ fontWeight: 600, minWidth: 0, overflowWrap: 'anywhere' }}>{t.name}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {tr(`${n(t.members)} membros · ${n(t.gms)} GM · ${n(t.rolls30)} rolagens em 30 dias · visto ${ago(t.lastSeen)}`,
                    `${n(t.members)} members · ${n(t.gms)} GM · ${n(t.rolls30)} rolls in 30 days · seen ${ago(t.lastSeen)}`)}
                </Typography>
              </Box>
            ))}
          </Section>
        </>
      )}

      <AccountsSection />
    </Box>
  );
};

export default PlatformAdminPage;
