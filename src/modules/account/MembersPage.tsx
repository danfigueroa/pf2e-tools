import { useCallback, useEffect, useState } from 'react';
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, IconButton, ListItemIcon, ListItemText, Menu, MenuItem,
  Select, TextField, Typography,
} from '@mui/material';
import {
  Add as AddIcon, ContentCopy as CopyIcon, Delete as DeleteIcon, DriveFileRenameOutline as RenameIcon, Key as KeyIcon,
  MoreVert as MoreIcon, Undo as WithdrawIcon,
} from '@mui/icons-material';
import { currentMesa, isUserMesa, publicAccounts } from '../../services/mesa';
import { USER_DOMAIN, useMesaInfo, useRole, type Role } from '../../services/auth';
import {
  assignSheet, createInvite, fetchMembers, inviteLink, removeMember, resetPassword, revokeInvite, setMemberName, setMemberRole,
  type InviteRow, type MemberRow, type MembersData,
} from '../../services/members';
import { WithdrawSheetDialog } from '../character-viewer/components/WithdrawSheetDialog';
import { timeAgo } from '../../layouts/format';
import { ArtChoice, BackstageDialogTitle, BackstageHeader, Hero, HeroButton, HeroTitle, Initials, Ledger, Panel, Row } from '../../components/Backstage';
import { chrome, displayFont, gold, ink, parchment, status } from '../../theme';
import { locale, tr } from '../../i18n';

const label = (m: { displayName: string | null; username: string | null; email: string | null }) =>
  m.displayName ?? m.username ?? m.email ?? tr('Sem nome', 'Unnamed');
const roleName = (role: Role) => (role === 'gm' ? 'GM' : tr('Jogador', 'Player'));

/** Gerar convite: papel, quantos usos e por quantos dias. O de GM avisa o que concede. */
function InviteDialog({ open, onClose, onCreate }: { open: boolean; onClose: () => void; onCreate: (role: Role, uses: number, days: number) => Promise<void> }) {
  const [role, setRole] = useState<Role>('player');
  const [uses, setUses] = useState(1);
  const [days, setDays] = useState(7);
  const [busy, setBusy] = useState(false);
  const create = async () => {
    setBusy(true);
    await onCreate(role, uses, days);
    setBusy(false);
  };
  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="xs">
      <BackstageDialogTitle art="culture">{tr('Novo convite', 'New invite')}</BackstageDialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2.25, pt: '8px !important' }}>
        <Box>
          <Typography variant="body2" sx={{ mb: 1, color: ink.secondary }}>{tr('Quem usar entra como', 'Whoever uses it joins as')}</Typography>
          <ArtChoice<Role>
            label={tr('Quem usar entra como', 'Whoever uses it joins as')} value={role} onChange={setRole}
            options={[
              { value: 'player', art: 'npc', title: tr('Jogador', 'Player'), hint: tr('Joga e cuida da própria ficha', 'Plays and keeps their own sheet') },
              { value: 'gm', art: 'deity', title: 'GM', hint: tr('Conduz o jogo', 'Runs the game') },
            ]}
          />
          {role === 'gm' && (
            <Typography variant="body2" sx={{ mt: 1, color: gold.deep }}>
              {tr('Quem usar este convite vira GM: vê os segredos e administra a mesa.', 'Whoever uses this invite becomes a GM: sees the secrets and runs the table.')}
            </Typography>
          )}
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
          <TextField
            size="small" type="number" label={tr('Usos', 'Uses')} value={uses}
            onChange={(e) => setUses(Math.min(50, Math.max(1, Number(e.target.value) || 1)))}
          />
          <TextField
            size="small" type="number" label={tr('Validade (dias)', 'Valid for (days)')} value={days}
            onChange={(e) => setDays(Math.min(30, Math.max(1, Number(e.target.value) || 1)))}
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>{tr('Cancelar', 'Cancel')}</Button>
        <Button variant="contained" disabled={busy} onClick={() => void create()}>{tr('Gerar convite', 'Generate invite')}</Button>
      </DialogActions>
    </Dialog>
  );
}

/** Um convite ativo na faixa: o código grande (é ele que a pessoa digita) e as ações. */
function InviteLine({ invite, copied, onCopy, onRevoke }: { invite: InviteRow; copied: boolean; onCopy: () => void; onRevoke: () => void }) {
  const until = new Date(invite.expiresAt).toLocaleDateString(locale, { day: '2-digit', month: '2-digit' });
  return (
    <Box sx={{
      display: 'flex', alignItems: 'center', gap: { xs: 1.25, sm: 2 }, flexWrap: 'wrap', mt: 1.25, p: { xs: 1.5, sm: 2 },
      borderRadius: 2, bgcolor: `${chrome.raised}E6`, border: `1px dashed ${invite.role === 'gm' ? gold.bright : chrome.lineStrong}`,
      borderLeft: `4px solid ${invite.role === 'gm' ? gold.bright : chrome.lineStrong}`,
    }}>
      <Box sx={{ minWidth: 0, flex: '1 1 220px' }}>
        <Typography sx={{ fontFamily: displayFont, fontWeight: 700, fontSize: { xs: '1.25rem', sm: '1.5rem' }, letterSpacing: '0.12em', color: chrome.text, overflowWrap: 'anywhere' }}>
          {invite.code}
        </Typography>
        <Typography variant="body2" sx={{ color: chrome.textSoft }}>
          <Box component="span" sx={{ color: invite.role === 'gm' ? gold.bright : chrome.text, fontWeight: 700 }}>{roleName(invite.role)}</Box>
          {tr(`, ${invite.uses} de ${invite.maxUses} usos, vale até ${until}`, `, ${invite.uses} of ${invite.maxUses} uses, valid until ${until}`)}
        </Typography>
      </Box>
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <HeroButton tone="secondary" startIcon={<CopyIcon />} onClick={onCopy}>
          {copied ? tr('Link copiado', 'Link copied') : tr('Copiar link', 'Copy link')}
        </HeroButton>
        <HeroButton tone="secondary" onClick={onRevoke}>{tr('Revogar', 'Revoke')}</HeroButton>
      </Box>
    </Box>
  );
}

/** Uma pessoa da mesa: rosto, nome, quando foi vista, papel e o menu do resto. */
function MemberLine({ m, me, onAct, onReset }: {
  m: MemberRow; me: boolean;
  onAct: (run: () => Promise<{ ok: boolean } & Record<string, unknown>>) => Promise<void>;
  onReset: (m: MemberRow) => void;
}) {
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const seen = m.lastSeen ? timeAgo(Date.parse(m.lastSeen)) : null;
  const sub = [m.displayName ? (m.username ?? m.email) : null, seen && tr(`visto ${seen}`, `seen ${seen}`)].filter(Boolean).join(', ');
  return (
    <Row accent={m.role === 'gm' ? gold.main : undefined} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>
      <Initials name={label(m)} gm={m.role === 'gm'} />
      <Box sx={{ flex: '1 1 160px', minWidth: 0 }}>
        <Typography sx={{ fontWeight: 600 }} noWrap>{label(m)}{me ? tr(' (você)', ' (you)') : ''}</Typography>
        {sub && <Typography variant="body2" sx={{ color: ink.secondary, overflowWrap: 'anywhere' }}>{sub}</Typography>}
      </Box>
      <Select
        size="small" value={m.role} aria-label={tr(`Papel de ${label(m)}`, `${label(m)}'s role`)}
        onChange={(e) => void onAct(() => setMemberRole(m.userId, e.target.value as Role))}
        sx={{ minWidth: 0, ml: { xs: 6.5, sm: 0 }, bgcolor: parchment.paper }}
      >
        <MenuItem value="player">{tr('Jogador', 'Player')}</MenuItem>
        <MenuItem value="gm">GM</MenuItem>
      </Select>
      <IconButton aria-label={tr(`Mais ações para ${label(m)}`, `More actions for ${label(m)}`)} onClick={(e) => setMenu(e.currentTarget)}>
        <MoreIcon />
      </IconButton>
      <Menu anchorEl={menu} open={!!menu} onClose={() => setMenu(null)}>
        <MenuItem onClick={() => {
          setMenu(null);
          const name = window.prompt(tr('Nome na mesa', 'Name at the table'), m.displayName ?? '');
          if (name?.trim()) void onAct(() => setMemberName(name.trim(), m.userId));
        }}>
          <ListItemIcon><RenameIcon fontSize="small" /></ListItemIcon>
          <ListItemText primary={tr('Renomear na mesa', 'Rename at the table')} />
        </MenuItem>
        {/* Conta com e-mail recupera a senha sozinha; o servidor também recusa. */}
        {!publicAccounts && !isUserMesa(currentMesa.id) && (!m.email || m.email.endsWith(`@${USER_DOMAIN}`)) && (
          <MenuItem onClick={() => { setMenu(null); onReset(m); }}>
            <ListItemIcon><KeyIcon fontSize="small" /></ListItemIcon>
            <ListItemText primary={tr('Gerar senha nova', 'Generate new password')} secondary={tr('Para quem esqueceu a senha', 'For whoever forgot their password')} />
          </MenuItem>
        )}
        <MenuItem onClick={() => {
          setMenu(null);
          if (window.confirm(tr(`Tirar ${label(m)} da mesa?`, `Remove ${label(m)} from the table?`))) void onAct(() => removeMember(m.userId));
        }} sx={{ color: status.error }}>
          <ListItemIcon sx={{ color: 'inherit' }}><DeleteIcon fontSize="small" /></ListItemIcon>
          <ListItemText primary={tr('Tirar da mesa', 'Remove from the table')} />
        </MenuItem>
      </Menu>
    </Row>
  );
}

/**
 * A tela do GM: convites (a faixa), quem está na mesa e a quem pertence cada ficha. As fichas que já
 * estavam publicadas antes do login nascem SEM dono — só o GM mexe nelas até ele atribuir.
 */
export const MembersPage = () => {
  const { isGm, userId } = useRole();
  const mesa = useMesaInfo();
  const [data, setData] = useState<MembersData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  const [withdrawing, setWithdrawing] = useState<{ slug: string; name: string } | null>(null);
  // A senha provisória gerada agora: aparece uma vez, para o GM passar à pessoa.
  const [newPassword, setNewPassword] = useState<{ who: string; password: string } | null>(null);

  const load = useCallback(async () => {
    const result = await fetchMembers();
    if (result.ok) setData(result.data);
    else setError(result.error);
  }, []);

  useEffect(() => { if (isGm) void load(); }, [isGm, load]);

  if (!isGm) return <Alert severity="info">{tr('Só o GM da mesa vê esta página.', 'Only the table\'s GM sees this page.')}</Alert>;

  // Roda uma ação e relê a lista; o erro do servidor vira o aviso da página.
  const act = async (run: () => Promise<{ ok: boolean } & Record<string, unknown>>) => {
    setError(null);
    const result = await run();
    if (!result.ok) setError(String(result.error ?? tr('Não deu certo', 'That didn\'t work')));
    await load();
  };

  const copy = async (code: string) => {
    const link = inviteLink(code);
    try { await navigator.clipboard.writeText(link); } catch { window.prompt(tr('Link do convite', 'Invite link'), link); }
    setCopied(code);
    window.setTimeout(() => setCopied(null), 2000);
  };

  const reset = async (m: MemberRow) => {
    if (!window.confirm(tr(`Gerar uma senha nova para ${label(m)}? A atual deixa de valer.`, `Generate a new password for ${label(m)}? The current one stops working.`))) return;
    setError(null);
    const result = await resetPassword(m.userId);
    if (result.ok) setNewPassword({ who: label(m), password: result.data.password });
    else setError(result.error);
  };

  const activeInvites = data?.invites.filter((i) => !i.revoked && new Date(i.expiresAt) > new Date() && i.uses < i.maxUses) ?? [];
  // Os aparelhos do app antigo (sessão anônima) ainda estão em `mesa_members` até o cutover: sem
  // nome nem conta, eram ~100 linhas em branco na lista e no seletor de dono, acima das contas.
  const accounts = data?.members.filter((m) => !m.anonymous) ?? [];
  const legacyDevices = (data?.members.length ?? 0) - accounts.length;
  const unowned = data?.sheets.filter((s) => !s.ownerId).length ?? 0;

  return (
    <Box sx={{ maxWidth: 880, mx: 'auto' }}>
      <BackstageHeader art="npc" context={mesa.name} title={tr('Membros e convites', 'Members and invites')} />

      {error && <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>{error}</Alert>}
      {newPassword && (
        <Alert severity="success" onClose={() => setNewPassword(null)} sx={{ mb: 2 }}>
          {tr('Senha nova de ', 'New password for ')}<strong>{newPassword.who}</strong>:{' '}
          <Box component="span" sx={{ fontFamily: 'monospace', fontSize: '1.1rem', fontWeight: 700 }}>{newPassword.password}</Box>
          {' '}{tr('— passe para a pessoa. Ela pode trocar depois, no menu da conta. Esta senha não aparece de novo.', '— hand it to the person. They can change it later, in the account menu. This password won\'t be shown again.')}</Alert>
      )}

      <Hero art="culture" label={tr('Convites', 'Invites')}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap', mb: activeInvites.length ? 1 : 0 }}>
          <Box sx={{ minWidth: 0, flex: '1 1 280px' }}>
            <HeroTitle>{tr('Chame alguém para a mesa', 'Bring someone to the table')}</HeroTitle>
            <Typography sx={{ mt: 0.5, maxWidth: '56ch' }}>
              {activeInvites.length
                ? tr('Mande o link no grupo. Ele abre a criação de conta já com o convite; quem tem conta só entra.', 'Send the link to the group. It opens sign-up with the invite filled in; people with an account just sign in.')
                : tr('Nenhum convite ativo. Gere um e mande o link no grupo da mesa.', 'No active invite. Generate one and send the link to the table\'s group.')}
            </Typography>
          </Box>
          <HeroButton startIcon={<AddIcon />} onClick={() => setInviting(true)}>{tr('Gerar convite', 'Generate invite')}</HeroButton>
        </Box>
        {activeInvites.map((invite) => (
          <InviteLine
            key={invite.code} invite={invite} copied={copied === invite.code}
            onCopy={() => void copy(invite.code)} onRevoke={() => void act(() => revokeInvite(invite.code))}
          />
        ))}
      </Hero>
      <InviteDialog
        open={inviting} onClose={() => setInviting(false)}
        onCreate={async (role, uses, days) => { await act(() => createInvite(role, uses, days)); setInviting(false); }}
      />

      <Ledger art="faction" title={data ? tr(`Quem está na mesa (${accounts.length})`, `Who is at the table (${accounts.length})`) : tr('Quem está na mesa', 'Who is at the table')}>
        {!data ? <Typography sx={{ color: ink.secondary }}>{tr('Carregando…', 'Loading…')}</Typography> : (
          <Panel>
            {accounts.map((m) => <MemberLine key={m.userId} m={m} me={m.userId === userId} onAct={act} onReset={(x) => void reset(x)} />)}
          </Panel>
        )}
        {legacyDevices > 0 && (
          <Typography variant="caption" sx={{ display: 'block', mt: 1.25, color: ink.secondary }}>
            {tr('Mais ', 'Plus ')}{legacyDevices} {tr('aparelho', 'device')}{legacyDevices === 1 ? '' : 's'} {tr(' do app de antes do login, sem conta. Não entram em nada e somem quando o login passar a ser obrigatório.', ' from the app before sign-in, without an account. They don\'t get into anything and disappear once sign-in becomes mandatory.')}</Typography>
        )}
      </Ledger>

      <Ledger
        art="lore"
        title={tr('Fichas da mesa', 'Table sheets')}
        hint={unowned
          ? tr(`Só o dono e o GM alteram uma ficha ou a retiram da mesa. ${unowned} sem dono: só você mexe nelas até atribuir.`, `Only the owner and the GM change a sheet or take it off the table. ${unowned} without an owner: only you can change them until you assign one.`)
          : tr('Só o dono e o GM alteram uma ficha ou a retiram da mesa.', 'Only the owner and the GM change a sheet or take it off the table.')}
      >
        {!data ? null : data.sheets.length === 0 ? (
          <Typography variant="body2" sx={{ color: ink.secondary }}>{tr('Nenhuma ficha publicada.', 'No published sheet.')}</Typography>
        ) : (
          <Panel>
            {data.sheets.map((sheet) => (
              <Row key={sheet.slug} accent={sheet.ownerId ? undefined : gold.main} sx={{ display: 'grid', gridTemplateColumns: { xs: '40px minmax(0, 1fr) 40px', sm: '40px minmax(0, 1fr) 260px 40px' }, alignItems: 'center', columnGap: 1.5, rowGap: 1 }}>
                <Initials name={sheet.name} />
                <Typography sx={{ fontWeight: 600, minWidth: 0 }} noWrap>{sheet.name}</Typography>
                <Select
                  size="small" displayEmpty fullWidth
                  aria-label={tr(`Dono de ${sheet.name}`, `Owner of ${sheet.name}`)}
                  value={sheet.ownerId ?? ''}
                  onChange={(e) => void act(() => assignSheet(sheet.slug, e.target.value || null))}
                  sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' }, gridRow: { xs: 2, sm: 'auto' }, bgcolor: parchment.paper, ...(!sheet.ownerId ? { color: gold.deep } : {}) }}
                >
                  <MenuItem value=""><em>{tr('Sem dono (só o GM)', 'No owner (GM only)')}</em></MenuItem>
                  {accounts.map((m) => (
                    <MenuItem key={m.userId} value={m.userId}>
                      {label(m)}
                      {m.displayName && m.username && (
                        <Typography component="span" variant="caption" sx={{ ml: 1, color: ink.secondary }}>{m.username}</Typography>
                      )}
                    </MenuItem>
                  ))}
                </Select>
                <IconButton title={tr('Retirar da mesa', 'Take off the table')} aria-label={tr(`Retirar ${sheet.name} da mesa`, `Take ${sheet.name} off the table`)}
                  onClick={() => setWithdrawing(sheet)}>
                  <WithdrawIcon />
                </IconButton>
              </Row>
            ))}
          </Panel>
        )}
      </Ledger>
      <WithdrawSheetDialog open={!!withdrawing} slug={withdrawing?.slug ?? ''} name={withdrawing?.name ?? ''}
        onClose={() => setWithdrawing(null)} onDone={() => { setWithdrawing(null); void load(); }} />
    </Box>
  );
};
