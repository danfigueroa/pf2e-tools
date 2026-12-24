import { lazy, Suspense, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Alert, Box, Button, Stack, TextField, Typography } from '@mui/material';
import { Event as EventIcon, PlayArrow as StartIcon, Stop as StopIcon } from '@mui/icons-material';
import { useMesaInfo, useRole } from '../../services/auth';
import { saveMesaSettings } from '../../services/members';
import { sessionDate, sessionDay, sessionSince, sessionTime, untilSession } from '../../layouts/format';
import { BackstageHeader, Hero, HeroButton, HeroTitle, Ledger } from '../../components/Backstage';
import { chrome, gold, ink, parchment } from '../../theme';
import { tr } from '../../i18n';

// Do Criador de Personagem, em chunk próprio (puxa o carregador do catálogo de regras).
const MesaRulesSection = lazy(() =>
  import('../character-builder/components/MesaRulesSection').then((m) => ({ default: m.MesaRulesSection })));
const HomebrewSection = lazy(() =>
  import('../character-builder/components/HomebrewSection').then((m) => ({ default: m.HomebrewSection })));

/** ISO → o valor do `<input type="datetime-local">` (hora local, sem fuso). */
function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** O ponto de "ao vivo" da sessão. Pulsa só sem movimento reduzido. */
const LiveDot = () => (
  <Box component="span" aria-hidden sx={{
    display: 'inline-block', width: 10, height: 10, borderRadius: '50%', bgcolor: chrome.online, mr: 1, verticalAlign: 'middle',
    '@media (prefers-reduced-motion: no-preference)': {
      animation: 'covilLive 2.4s ease-in-out infinite',
      '@keyframes covilLive': { '0%, 100%': { opacity: 1 }, '50%': { opacity: 0.35 } },
    },
  }} />
);

/**
 * Configurações da mesa (só o GM): a sessão (a faixa), a próxima sessão, o nome e as regras do Criador. Tudo aparece
 * na sidebar e na Início de todo mundo na hora (o banco avisa pelo canal de eventos).
 */
export const MesaSettingsPage = () => {
  const { isGm } = useRole();
  const mesa = useMesaInfo();
  const [name, setName] = useState(mesa.name);
  const [next, setNext] = useState(toLocalInput(mesa.nextSessionAt));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  // `/mesa#criacao` (a Início de uma mesa nova) leva direto às regras de criação.
  const { hash } = useLocation();
  useEffect(() => {
    if (isGm && hash === '#criacao') document.getElementById('criacao')?.scrollIntoView();
  }, [hash, isGm]);

  if (!isGm) return <Alert severity="info">{tr('Só o GM da mesa vê esta página.', 'Only the table\'s GM sees this page.')}</Alert>;

  const run = async (patch: Parameters<typeof saveMesaSettings>[0], done: string) => {
    setBusy(true);
    setError(null);
    setSaved(null);
    const result = await saveMesaSettings(patch);
    setBusy(false);
    if (result.ok) setSaved(done);
    else setError(result.error);
  };

  const trimmed = name.trim();
  const live = mesa.sessionStartedAt;
  const upcoming = mesa.nextSessionAt && Date.parse(mesa.nextSessionAt) > Date.now() ? mesa.nextSessionAt : null;
  return (
    <Box sx={{ maxWidth: 880, mx: 'auto' }}>
      <BackstageHeader art="atlas" context={mesa.name} title={tr('Configurações da mesa', 'Table settings')} />

      {error && <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>{error}</Alert>}
      {saved && <Alert severity="success" onClose={() => setSaved(null)} sx={{ mb: 2 }}>{saved}</Alert>}

      <Hero art="journal" label={tr('Sessão', 'Session')} sx={{ display: 'flex', flexWrap: 'wrap', gap: { xs: 2.5, sm: 4 } }}>
        <Box sx={{ flex: '2 1 300px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
          <Typography sx={{ fontSize: '0.875rem', fontWeight: 700, color: live ? chrome.online : chrome.textSoft }}>
            {live ? <><LiveDot />{tr('Sessão em andamento', 'Session in progress')}</> : tr('Sessão', 'Session')}
          </Typography>
          <HeroTitle>{live ? tr(`Começou às ${sessionTime(live)}`, `Started at ${sessionTime(live)}`) : tr('Nenhuma sessão em andamento', 'No session in progress')}</HeroTitle>
          <Typography sx={{ maxWidth: '56ch' }}>
            {live
              ? tr('As rolagens de agora entram nas Estatísticas da Mesa e valem troféus. Encerre quando o grupo levantar da mesa.', 'Rolls made now go into the Table Stats and count for trophies. End it when the group leaves the table.')
              : tr('Inicie quando o grupo sentar à mesa: só as rolagens com a sessão iniciada entram nas Estatísticas da Mesa e nos troféus. Testes de ficha fora dela aparecem, mas não contam.', 'Start it when the group sits down: only rolls made with the session started go into the Table Stats and trophies. Sheet tests outside it show up, but don\'t count.')}
          </Typography>
          <Box sx={{ mt: 0.5 }}>
            {live ? (
              <HeroButton tone="secondary" startIcon={<StopIcon />} disabled={busy}
                onClick={() => void run({ session: 'end' }, tr('Sessão encerrada.', 'Session ended.'))}>
                {tr('Encerrar sessão', 'End session')}</HeroButton>
            ) : (
              <HeroButton startIcon={<StartIcon />} disabled={busy}
                onClick={() => void run({ session: 'start' }, tr('Sessão iniciada.', 'Session started.'))}>
                {tr('Iniciar sessão', 'Start session')}</HeroButton>
            )}
          </Box>
        </Box>
        <Box sx={{ flex: '1 1 200px', minWidth: 0, alignSelf: 'flex-start', p: 2, borderRadius: 2, bgcolor: `${chrome.raised}E6`, border: `1px solid ${chrome.lineStrong}`, borderTop: `3px solid ${gold.bright}` }}>
          <Typography sx={{ fontSize: '0.875rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.75, color: gold.bright }}><EventIcon fontSize="small" />{tr('Próxima sessão', 'Next session')}</Typography>
          {upcoming ? (
            <>
              <Typography sx={{ color: chrome.text, fontWeight: 600, fontSize: '1.125rem', mt: 0.5 }}>{sessionDay(upcoming)}</Typography>
              <Typography>{tr(`às ${sessionTime(upcoming)}, ${untilSession(upcoming)}`, `at ${sessionTime(upcoming)}, ${untilSession(upcoming)}`)}</Typography>
            </>
          ) : (
            <Typography sx={{ mt: 0.5 }}>{tr('Sem data marcada. Marque abaixo para aparecer na Início de todos.', 'No date set. Set one below so it shows on everyone\'s Home.')}</Typography>
          )}
          {live && <Typography variant="body2" sx={{ mt: 1.5, color: chrome.textMuted }}>{sessionSince(live)}</Typography>}
        </Box>
      </Hero>

      <Ledger art="event" title={tr('Marcar a próxima sessão', 'Schedule the next session')} hint={tr('Aparece para todos na Início e na sidebar enquanto não chega.', 'Shows up for everyone on Home and in the sidebar until it arrives.')}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
          <TextField
            type="datetime-local"
            label={tr('Data e hora', 'Date and time')}
            size="small"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            sx={{ minWidth: 0, flex: { sm: 1 }, maxWidth: { sm: 320 }, '& .MuiInputBase-root': { bgcolor: parchment.page } }}
          />
          <Button variant="contained" disabled={busy || !next}
            onClick={() => void run({ nextSessionAt: new Date(next).toISOString() }, tr(`Próxima sessão: ${sessionDate(new Date(next).toISOString())}.`, `Next session: ${sessionDate(new Date(next).toISOString())}.`))}>
            {tr('Salvar', 'Save')}</Button>
          <Button disabled={busy || !mesa.nextSessionAt}
            onClick={() => { setNext(''); void run({ nextSessionAt: null }, tr('Próxima sessão desmarcada.', 'Next session cleared.')); }}>
            {tr('Desmarcar', 'Clear')}</Button>
        </Stack>
      </Ledger>

      <Ledger art="location" title={tr('Nome da mesa', 'Table name')} hint={tr('Como a mesa aparece para todos: na sidebar, no seletor de mesas e na Início.', 'How the table shows up for everyone: in the sidebar, the table picker and Home.')}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'flex-start' }}>
          <TextField
            size="small"
            label={tr('Nome', 'Name')}
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 40))}
            error={trimmed.length > 0 && trimmed.length < 2}
            helperText={tr('De 2 a 40 caracteres', '2 to 40 characters')}
            sx={{ flex: { sm: 1 }, maxWidth: { sm: 420 }, '& .MuiInputBase-root': { bgcolor: parchment.page } }}
          />
          <Button variant="contained" disabled={busy || trimmed.length < 2 || trimmed === mesa.name}
            onClick={() => void run({ name: trimmed }, tr('Nome da mesa salvo.', 'Table name saved.'))}>
            {tr('Salvar nome', 'Save name')}</Button>
        </Stack>
      </Ledger>

      <Ledger art="lore" title={tr('Criador de Personagem', 'Character Builder')} hint={tr('Que livros e regras valem na criação de personagens desta mesa, e as criações da casa.', 'Which books and rules apply when creating characters at this table, and the house creations.')}>
        <Box id="criacao" sx={{ color: ink.primary, scrollMarginTop: 140 }}>
          <Suspense fallback={null}><MesaRulesSection /></Suspense>
          <Suspense fallback={null}><HomebrewSection /></Suspense>
        </Box>
      </Ledger>
    </Box>
  );
};
