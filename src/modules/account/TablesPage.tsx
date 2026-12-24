import { useState } from 'react';
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, IconButton, ListItemIcon, ListItemText, Menu, MenuItem, TextField, Typography,
} from '@mui/material';
import {
  Add as AddIcon, DeleteOutline as DeleteIcon, GroupAdd as InviteIcon, Logout as LeaveIcon, MoreVert as MoreIcon, Tune as SettingsIcon,
} from '@mui/icons-material';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { acceptInvite, deleteTable, leaveTable, refreshAuth, useAuth, type Membership } from '../../services/auth';
import { currentMesa, switchMesa } from '../../services/mesa';
import { BackstageDialogTitle, BackstageHeader, Hero, HeroButton, HeroTitle, Initials, Ledger, Panel, Row } from '../../components/Backstage';
import { sessionDate } from '../../layouts/format';
import { gold, ink, parchment, status } from '../../theme';
import { tr } from '../../i18n';
import { CreateTableDialog } from './CreateTableDialog';

/** Vai à página de uma mesa: na aberta, navega; nas outras, troca (recarrega). */
const useOpenIn = () => {
  const navigate = useNavigate();
  return (mesa: string, path: string) => { if (mesa === currentMesa.id) navigate(path); else switchMesa(mesa, path); };
};

function TableLine({ table, onLeave, onDelete }: { table: Membership; onLeave: () => void; onDelete: () => void }) {
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const openIn = useOpenIn();
  const gm = table.role === 'gm';
  const here = table.id === currentMesa.id;
  const next = table.nextSessionAt && Date.parse(table.nextSessionAt) > Date.now() ? table.nextSessionAt : null;
  const sub = [
    gm ? tr('Você é o GM', 'You are the GM') : tr('Você joga', 'You play'),
    table.members ? `${table.members} ${table.members === 1 ? tr('pessoa', 'person') : tr('pessoas', 'people')}` : null,
    next && tr(`próxima sessão ${sessionDate(next)}`, `next session ${sessionDate(next)}`),
  ].filter(Boolean).join(' · ');
  const act = (run: () => void) => () => { setMenu(null); run(); };

  return (
    <Row accent={here ? gold.main : undefined} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
      <Box sx={{ display: { xs: 'none', sm: 'block' } }}><Initials name={table.name} gm={gm} /></Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{table.name}</Typography>
        <Typography variant="body2" sx={{ color: ink.secondary }}>{sub}</Typography>
      </Box>
      {here
        ? <Typography variant="body2" sx={{ color: gold.deep, fontWeight: 700 }}>{tr('Aberta', 'Open now')}</Typography>
        : <Button variant="outlined" onClick={() => switchMesa(table.id, '/')}>{tr('Abrir', 'Open')}</Button>}
      <IconButton aria-label={tr(`Mais ações para ${table.name}`, `More actions for ${table.name}`)} onClick={(e) => setMenu(e.currentTarget)}><MoreIcon /></IconButton>
      <Menu anchorEl={menu} open={!!menu} onClose={() => setMenu(null)}>
        {gm && (
          <MenuItem onClick={act(() => openIn(table.id, '/membros'))}>
            <ListItemIcon><InviteIcon fontSize="small" /></ListItemIcon><ListItemText primary={tr('Convidar jogadores', 'Invite players')} />
          </MenuItem>
        )}
        {gm && (
          <MenuItem onClick={act(() => openIn(table.id, '/mesa'))}>
            <ListItemIcon><SettingsIcon fontSize="small" /></ListItemIcon><ListItemText primary={tr('Configurações da mesa', 'Table settings')} />
          </MenuItem>
        )}
        <MenuItem onClick={act(onLeave)}>
          <ListItemIcon><LeaveIcon fontSize="small" /></ListItemIcon><ListItemText primary={tr('Sair da mesa', 'Leave the table')} />
        </MenuItem>
        {table.deletable && (
          <MenuItem onClick={act(onDelete)} sx={{ color: status.error }}>
            <ListItemIcon sx={{ color: 'inherit' }}><DeleteIcon fontSize="small" /></ListItemIcon><ListItemText primary={tr('Excluir mesa', 'Delete table')} />
          </MenuItem>
        )}
      </Menu>
    </Row>
  );
}

/** Sair (só confirmar) ou excluir (digitar o nome: some para todo mundo e não volta). */
function EndDialog({ table, erase, onClose }: { table: Membership; erase: boolean; onClose: () => void }) {
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const confirm = async () => {
    setBusy(true);
    setError(null);
    const problem = erase ? await deleteTable(table.id, typed.trim()) : await leaveTable(table.id);
    if (problem) {
      setBusy(false);
      setError(problem);
      return;
    }
    // Era a mesa aberta: recarrega, e o boot abre outra da pessoa (ou a tela de entrar numa mesa).
    if (table.id === currentMesa.id) window.location.assign('/');
    else { await refreshAuth(); onClose(); }
  };
  return (
    <Dialog open onClose={busy ? undefined : onClose} fullWidth maxWidth="xs">
      <BackstageDialogTitle art={erase ? 'hazard' : 'other'}>
        {erase ? tr(`Excluir ${table.name}?`, `Delete ${table.name}?`) : tr(`Sair de ${table.name}?`, `Leave ${table.name}?`)}</BackstageDialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2, pt: '8px !important' }}>
        {error && <Alert severity="error">{error}</Alert>}
        {erase ? (
          <>
            <Typography>{tr('Personagens, fichas, mapas, Wiki, Diário e rolagens da mesa são apagados para todos. Não dá para desfazer.', 'The table\'s characters, sheets, maps, Wiki, Journal and rolls are erased for everyone. This can\'t be undone.')}</Typography>
            <TextField autoFocus size="small" label={tr('Digite o nome da mesa', 'Type the table name')} value={typed} onChange={(e) => setTyped(e.target.value)} />
          </>
        ) : (
          <Typography>{tr('Seus personagens ficam na mesa, com o GM. Para voltar, é preciso um convite novo.', 'Your characters stay at the table, with the GM. To come back you need a new invite.')}</Typography>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>{tr('Cancelar', 'Cancel')}</Button>
        <Button variant="contained" color="error" onClick={() => void confirm()} disabled={busy || (erase && typed.trim() !== table.name)}>
          {erase ? tr('Excluir mesa', 'Delete table') : tr('Sair da mesa', 'Leave the table')}</Button>
      </DialogActions>
    </Dialog>
  );
}

/** Entrar com um código (quem recebeu o link só o abre). */
function JoinWithCode() {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const join = async () => {
    setBusy(true);
    setError(null);
    const result = await acceptInvite(code);
    if ('error' in result) {
      setBusy(false);
      setError(result.error);
    } else if (!switchMesa(result.mesa, '/')) window.location.assign('/');
  };
  return (
    <Box component="form" onSubmit={(e) => { e.preventDefault(); if (code.length >= 8 && !busy) void join(); }}>
      {error && <Alert severity="error" sx={{ mb: 1.5 }}>{error}</Alert>}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
        <TextField size="small" label={tr('Código do convite', 'Invite code')} value={code}
          onChange={(e) => setCode(e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 32))}
          sx={{ flex: '1 1 200px', maxWidth: { sm: 320 }, '& .MuiInputBase-root': { bgcolor: parchment.page } }} />
        <Button type="submit" variant="contained" disabled={code.length < 8 || busy}>{tr('Entrar na mesa', 'Join the table')}</Button>
      </Box>
    </Box>
  );
}

/** `/mesas`: todas as mesas da pessoa, criar a sua (`?nova=1` já abre) e entrar em outra. De qualquer papel. */
export const TablesPage = () => {
  const auth = useAuth();
  const [params, setParams] = useSearchParams();
  const [ending, setEnding] = useState<{ table: Membership; erase: boolean } | null>(null);
  const creating = params.get('nova') === '1'; // i18n-ok: chave da URL
  const setCreating = (on: boolean) => setParams((p) => { if (on) p.set('nova', '1'); else p.delete('nova'); return p; }, { replace: true }); // i18n-ok

  if (auth.status !== 'in') return <Navigate to="/" replace />;
  const tables = [...auth.mesas].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <Box sx={{ maxWidth: 880, mx: 'auto' }}>
      <BackstageHeader art="atlas" title={tr('Minhas mesas', 'My tables')} />
      <Hero art="location" label={tr('Criar uma mesa', 'Create a table')}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
          <Box sx={{ minWidth: 0, flex: '1 1 280px' }}>
            <HeroTitle>{tr('Mestre a sua própria campanha', 'Run your own campaign')}</HeroTitle>
            <Typography sx={{ mt: 0.5, maxWidth: '56ch' }}>
              {tr('Dê um nome, escolha as regras da casa e mande o convite ao grupo. Você pode ser jogador numa mesa e GM em outra.', 'Name it, choose the house rules and send the invite to your group. You can be a player at one table and the GM at another.')}
            </Typography>
          </Box>
          <HeroButton startIcon={<AddIcon />} onClick={() => setCreating(true)}>{tr('Criar mesa', 'Create table')}</HeroButton>
        </Box>
      </Hero>

      <Ledger art="faction" title={tr(`Suas mesas (${tables.length})`, `Your tables (${tables.length})`)}>
        <Panel>
          {tables.map((t) => (
            <TableLine key={t.id} table={t} onLeave={() => setEnding({ table: t, erase: false })} onDelete={() => setEnding({ table: t, erase: true })} />
          ))}
        </Panel>
      </Ledger>

      <Ledger art="culture" title={tr('Entrar em outra mesa', 'Join another table')} hint={tr('Recebeu um link? É só abri-lo. Se recebeu um código, digite aqui.', 'Got a link? Just open it. If you got a code, type it here.')}>
        <JoinWithCode />
      </Ledger>

      {creating && <CreateTableDialog open onClose={() => setCreating(false)} />}
      {ending && <EndDialog table={ending.table} erase={ending.erase} onClose={() => setEnding(null)} />}
    </Box>
  );
};
