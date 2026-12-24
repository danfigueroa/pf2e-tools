import { useState } from 'react';
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, FormControlLabel, MenuItem, Switch, TextField, Typography,
} from '@mui/material';
import { Check as DoneIcon, ContentCopy as CopyIcon, IosShare as ShareIcon } from '@mui/icons-material';
import { createTable } from '../../services/auth';
import { createInvite, inviteLink } from '../../services/members';
import { saveMesaRules } from '../../services/builds';
import { switchMesa } from '../../services/mesa';
import { DEFAULT_MESA_RULES } from '../character-builder/mesaRules';
import { BackstageDialogTitle } from '../../components/Backstage';
import { gold, ink, parchment, rule } from '../../theme';
import { tr } from '../../i18n';

const LEVELS = Array.from({ length: 20 }, (_, i) => i + 1);
/** O convite que já sai pronto: um grupo inteiro usa o mesmo link. */
const INVITE_USES = 10;
const INVITE_DAYS = 30;

/** Um interruptor com a explicação embaixo. */
const Choice = ({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint: string }) => (
  <Box>
    <FormControlLabel control={<Switch checked={on} onChange={(e) => onChange(e.target.checked)} />} label={label} />
    <Typography variant="caption" component="p" sx={{ ml: 5.75, mt: -0.5, color: ink.secondary }}>{hint}</Typography>
  </Box>
);

/**
 * Criar a própria mesa: o nome e as três regras que mais mudam uma campanha (o resto fica em Configurações da mesa, com
 * o padrão do Remaster). Ao criar, o convite dos jogadores já sai pronto para mandar no grupo.
 */
export const CreateTableDialog = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  // Repetir o pedido (rede caiu na resposta) devolve a mesma mesa em vez de criar outra.
  const [requestId] = useState(() => crypto.randomUUID());
  const [name, setName] = useState('');
  const [level, setLevel] = useState(1);
  const [freeArchetype, setFreeArchetype] = useState(false);
  const [abp, setAbp] = useState(false);
  const [milestone, setMilestone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ mesa: string; code: string | null; rulesSaved: boolean } | null>(null);
  const [copied, setCopied] = useState(false);

  const trimmed = name.trim();
  const valid = trimmed.length >= 2;

  const create = async () => {
    if (!valid || busy) return;
    setBusy(true);
    setError(null);
    const made = await createTable(trimmed, requestId);
    if (!made.mesa) {
      setBusy(false);
      setError(made.error ?? null);
      return;
    }
    const custom = level !== 1 || freeArchetype || abp || milestone;
    const [rules, invite] = await Promise.all([
      custom ? saveMesaRules({
        ...DEFAULT_MESA_RULES, startingLevel: level, variants: { ...DEFAULT_MESA_RULES.variants, freeArchetype, abp },
        progression: { ...DEFAULT_MESA_RULES.progression, mode: milestone ? 'milestone' : 'xp' },
      }, made.mesa) : null,
      createInvite('player', INVITE_USES, INVITE_DAYS, made.mesa),
    ]);
    setBusy(false);
    setCreated({ mesa: made.mesa, code: invite.ok ? invite.data.invite.code : null, rulesSaved: rules?.ok !== false });
  };

  const link = created?.code ? inviteLink(created.code) : '';
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch { window.prompt(tr('Link do convite', 'Invite link'), link); }
  };
  const share = () => void navigator.share({
    title: trimmed, text: tr(`Entre na mesa ${trimmed} no Dice Lair:`, `Join the table ${trimmed} on Dice Lair:`), url: link,
  }).catch(() => { /* a pessoa fechou o menu de compartilhar */ });

  if (created) {
    // Criada: não fecha tocando fora, para o link não sumir antes de ser copiado.
    return (
      <Dialog open={open} fullWidth maxWidth="xs">
        <BackstageDialogTitle art="culture">{tr('Mesa criada', 'Table created')}</BackstageDialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: '8px !important' }}>
          {!created.rulesSaved && (
            <Alert severity="warning">{tr('As regras da casa não foram salvas. Ajuste em Configurações da mesa.', 'The house rules weren\'t saved. Set them in Table settings.')}</Alert>
          )}
          {link ? (
            <>
              <Typography>{tr(`Você é o GM de ${trimmed}. Mande este link ao grupo:`, `You're the GM of ${trimmed}. Send this link to your group:`)}</Typography>
              <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: parchment.page, border: `1px dashed ${gold.main}`, overflowWrap: 'anywhere', fontWeight: 600 }}>{link}</Box>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                <Button variant="outlined" startIcon={copied ? <DoneIcon /> : <CopyIcon />} onClick={() => void copy()}>
                  {copied ? tr('Link copiado', 'Link copied') : tr('Copiar link', 'Copy link')}</Button>
                {'share' in navigator && (
                  <Button variant="outlined" startIcon={<ShareIcon />} onClick={share}>{tr('Compartilhar', 'Share')}</Button>
                )}
              </Box>
              <Typography variant="body2" sx={{ color: ink.secondary }}>
                {tr(`Quem já usa o Dice Lair só abre o link e entra como jogador. Serve para ${INVITE_USES} pessoas, por ${INVITE_DAYS} dias. Outros convites ficam em Membros e convites.`,
                  `Anyone already on Dice Lair just opens the link and joins as a player. It works for ${INVITE_USES} people, for ${INVITE_DAYS} days. Other invites are in Members and invites.`)}
              </Typography>
            </>
          ) : (
            <Typography>{tr(`Você é o GM de ${trimmed}. Gere o convite do grupo em Membros e convites.`, `You're the GM of ${trimmed}. Generate your group's invite in Members and invites.`)}</Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button variant="contained" onClick={() => switchMesa(created.mesa, '/')}>{tr('Abrir a mesa', 'Open the table')}</Button>
        </DialogActions>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="xs">
      <Box component="form" onSubmit={(e) => { e.preventDefault(); void create(); }} sx={{ display: 'contents' }}>
        <BackstageDialogTitle art="location">{tr('Criar uma mesa', 'Create a table')}</BackstageDialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: '8px !important' }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField autoFocus label={tr('Nome da mesa', 'Table name')} value={name} onChange={(e) => setName(e.target.value.slice(0, 40))}
            helperText={tr('Você será o GM. Dá para mudar o nome depois.', 'You\'ll be the GM. You can change the name later.')} />
          <Box sx={{ borderTop: `1px solid ${rule}`, pt: 2, display: 'grid', gap: 1.25 }}>
            <Typography variant="subtitle2">{tr('Regras da casa', 'House rules')}</Typography>
            <TextField select size="small" label={tr('Nível inicial', 'Starting level')} value={level} onChange={(e) => setLevel(Number(e.target.value))}>
              {LEVELS.map((n) => <MenuItem key={n} value={n}>{n}</MenuItem>)}
            </TextField>
            <Choice on={freeArchetype} onChange={setFreeArchetype} label={tr('Arquétipo Livre', 'Free Archetype')}
              hint={tr('Um talento extra de arquétipo a cada nível par.', 'An extra archetype feat at every even level.')} />
            <Choice on={abp} onChange={setAbp} label={tr('Progressão Automática de Bônus', 'Automatic Bonus Progression')}
              hint={tr('Os bônus de potência vêm do nível, não de runas.', 'Potency bonuses come from level, not runes.')} />
            <Choice on={milestone} onChange={setMilestone} label={tr('Avanço por marcos', 'Milestone advancement')}
              hint={tr('O GM decide quando o grupo sobe de nível, sem contar XP.', 'The GM decides when the group levels up, with no XP.')} />
            <Typography variant="body2" sx={{ color: ink.secondary }}>
              {tr('Livros, raridade e outras variantes ficam em Configurações da mesa, e tudo pode mudar a qualquer hora.', 'Books, rarity and other variants are in Table settings, and everything can change at any time.')}
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={busy}>{tr('Cancelar', 'Cancel')}</Button>
          <Button type="submit" variant="contained" disabled={busy || !valid}>{busy ? tr('Criando…', 'Creating…') : tr('Criar mesa', 'Create table')}</Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
};
