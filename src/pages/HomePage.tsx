import { FirstSteps, SessionPanel } from './home/SessionPanel';
import { panelAction, panelGrid, panelLabel, panelSecondary } from './home/panelStyles';
import { lazy, Suspense, type ReactNode } from 'react';
import { useCombatStatus } from '../services/combatStatus';
import { Box, ButtonBase, Skeleton, Typography } from '@mui/material';
import { ArrowForward as ArrowIcon, Event as EventIcon, Search as SearchIcon } from '@mui/icons-material';
import { Link } from 'react-router-dom';
import { chrome, displayFont, gold, green, ink, parchment, rule } from '../theme';
import { useMesaInfo, useRole } from '../services/auth';
import { NotificationsButton } from '../components/NotificationsButton';
import { greeting, longDate, sessionAt, sessionDay, sessionTime, untilSession } from '../layouts/format';
import { openSearch } from '../layouts/navigation';
import { locale, tr } from '../i18n';

// A Início: a casca (topo, a próxima sessão) vai no bundle principal e pinta na hora; o que é
// VIVO (o grupo, o personagem, os atalhos com o estado da mesa, a última sessão) chega num chunk
// à parte (`home/live`), cada parte com o seu esqueleto.
const live = () => import('./home/live');
const PartyLine = lazy(() => live().then((m) => ({ default: m.PartyLine })));
const PrepareList = lazy(() => live().then((m) => ({ default: m.PrepareList })));
const PlayerCard = lazy(() => live().then((m) => ({ default: m.PlayerCard })));
const GmCombat = lazy(() => live().then((m) => ({ default: m.GmCombat })));
const PlayerCombat = lazy(() => live().then((m) => ({ default: m.PlayerCombat })));
const TrophyShowcase = lazy(() => live().then((m) => ({ default: m.TrophyShowcase })));
const QuickAccess = lazy(() => live().then((m) => ({ default: m.QuickAccess })));
const GroupSection = lazy(() => live().then((m) => ({ default: m.GroupSection })));
const LastSessionSection = lazy(() => live().then((m) => ({ default: m.LastSessionSection })));

const AddEmailNotice = lazy(() => import('../modules/account/AddEmailNotice').then((m) => ({ default: m.AddEmailNotice })));

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

const card = { borderRadius: 3, bgcolor: parchment.paper, border: `1px solid ${rule}` };

const Live = ({ children, height, dark }: { children: ReactNode; height: number; dark?: boolean }) => (
  <Suspense fallback={<Skeleton variant="rounded" height={height} sx={dark ? { bgcolor: chrome.raised } : { borderRadius: 3 }} />}>
    {children}
  </Suspense>
);

/** A sessão de agora: a em andamento, a próxima marcada em /mesa, ou o convite para marcar. */
function useSession() {
  const mesa = useMesaInfo();
  const next = mesa.nextSessionAt && Date.parse(mesa.nextSessionAt) > Date.now() ? mesa.nextSessionAt : null;
  return { mesa, liveAt: mesa.sessionStartedAt, next };
}

const GmHero = () => {
  const { mesa, liveAt, next } = useSession();
  const newTable = !liveAt && !next && mesa.members === 1;
  const schedule = liveAt ? tr('Encerrar sessão', 'End session') : next ? tr('Editar data', 'Edit date') : tr('Marcar sessão', 'Schedule session');
  return (
    <Box sx={panelGrid}>
      <SessionPanel labelledBy="home-proxima">
        <Box>
          <Typography sx={{ ...panelLabel, color: liveAt ? chrome.online : gold.bright }}>
            {liveAt ? tr('Sessão em andamento', 'Session in progress') : next ? tr(`Próxima sessão · ${untilSession(next)}`, `Next session · ${untilSession(next)}`) : tr('Próxima sessão · sem data', 'Next session · not scheduled')}
          </Typography>
          <Typography id="home-proxima" variant="h2" sx={{ color: chrome.text, maxWidth: '21ch', my: 1 }}>
            {liveAt ? tr(`Começou ${sessionAt(liveAt)}`, `Started ${sessionAt(liveAt)}`) : next ? sessionDay(next) : mesa.name}
          </Typography>
          {next && !liveAt && <Typography sx={{ color: chrome.text, fontSize: '1.25rem', fontWeight: 600 }}>{sessionTime(next)}</Typography>}
        </Box>
        {newTable ? (
          <FirstSteps>{tr('Convide o grupo, confira as regras de criação de personagem e marque a primeira sessão. A data aparece na Início de todos.', 'Invite your group, check the character creation rules and schedule the first session. Everyone will see the date on their home page.')}</FirstSteps>
        ) : (
          <Box><Suspense fallback={<Skeleton sx={{ bgcolor: chrome.raised }} />}><PartyLine /></Suspense></Box>
        )}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {newTable && <ButtonBase component={Link} to="/membros" sx={panelAction}>{tr('Convidar jogadores', 'Invite players')}<ArrowIcon fontSize="small" /></ButtonBase>}
          {newTable && <ButtonBase component={Link} to="/mesa#criacao" sx={panelSecondary}>{tr('Regras de criação', 'Creation rules')}</ButtonBase>}
          {!liveAt && !next && <ButtonBase component={Link} to="/mesa" sx={newTable ? panelSecondary : panelAction}><EventIcon fontSize="small" />{schedule}</ButtonBase>}
          {!newTable && <ButtonBase component={Link} to="/iniciativa" sx={liveAt || next ? panelAction : panelSecondary}>
            {tr('Começar combate', 'Start combat')}<ArrowIcon fontSize="small" />
          </ButtonBase>}
          {(liveAt || next) && <ButtonBase component={Link} to="/mesa" sx={panelSecondary}>{schedule}</ButtonBase>}
        </Box>
      </SessionPanel>
      <Live height={250}><PrepareList /></Live>
    </Box>
  );
};

const PlayerSession = () => {
  const { liveAt, next } = useSession();
  const when = liveAt || next;
  const date = when && new Date(when);
  return (
    <Box component="section" aria-labelledby="home-session" sx={{
      ...card, minWidth: 0, p: { xs: 2, sm: 2.75 }, display: 'flex', flexDirection: 'column', gap: 1.75, justifyContent: 'space-between',
    }}>
      <Typography id="home-session" component="h2" sx={{ ...panelLabel, color: gold.deep }}>
        {liveAt ? tr('Sessão em andamento', 'Session in progress') : tr('Próxima sessão', 'Next session')}
        {next && !liveAt && ` · ${untilSession(next)}`}
      </Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Box sx={{
          width: 62, flexShrink: 0, borderRadius: 1.5, overflow: 'hidden', textAlign: 'center',
          bgcolor: parchment.page, color: ink.primary, border: `1px solid ${rule}`,
        }}>
          {date ? <>
            <Box sx={{ bgcolor: green.main, color: chrome.text, fontSize: '0.75rem', fontWeight: 700, letterSpacing: '.1em', py: .35 }}>
              {date.toLocaleDateString(locale, { month: 'short' }).replace('.', '').toUpperCase()}
            </Box>
            <Box sx={{ fontFamily: displayFont, fontSize: '1.75rem', fontWeight: 700 }}>{date.getDate()}</Box>
          </> : <EventIcon sx={{ my: 1.5, display: 'block', mx: 'auto' }} />}
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h3" component="p" sx={{ textTransform: 'capitalize' }}>
            {date ? date.toLocaleDateString(locale, { weekday: 'long' }) : tr('Data a definir', 'Date to be set')}
          </Typography>
          <Typography sx={{ color: ink.secondary }}>
            {liveAt ? tr(`Começou ${sessionAt(liveAt)}`, `Started ${sessionAt(liveAt)}`) : next ? sessionTime(next) : tr('O GM ainda vai marcar a sessão.', 'The GM hasn’t scheduled the session yet.')}
          </Typography>
        </Box>
      </Box>
      <ButtonBase component={Link} to={liveAt ? '/historico' : '/wiki'} sx={{
        borderTop: `1px solid ${rule}`, pt: 1, minHeight: 42, gap: 1, justifyContent: 'space-between', color: gold.deep, fontWeight: 600, textAlign: 'left',
      }}>
        {liveAt ? tr('Ver estatísticas da mesa', 'View table stats') : tr('Abrir Wiki da Mesa', 'Open Table Wiki')}<ArrowIcon fontSize="small"/>
      </ButtonBase>
    </Box>
  );
};

export const HomePage = () => {
  const role = useRole();
  const { mesa, next, liveAt } = useSession();
  const first = (role.displayName ?? role.username ?? '').split(' ')[0];
  const hello = first ? `${greeting()}, ${first}` : greeting();
  const combat = useCombatStatus();
  const inCombat = !!combat && combat.round > 0;

  return (
    <Box sx={{ maxWidth: 1180, mx: 'auto', containerType: 'inline-size', overflowWrap: 'anywhere',
      '& a:focus-visible, & button:focus-visible': { outline: `3px solid ${gold.main}`, outlineOffset: 2 }, display: 'flex', flexDirection: 'column', gap: { xs: 2, md: 2.75 } }}>
      {role.canAddEmail && role.userId && <Suspense fallback={null}><AddEmailNotice userId={role.userId} /></Suspense>}
      {/* Topo (desktop): no celular quem faz isso é o cabeçalho do layout. */}
      <Box component="header" sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
        <Box>
          <Typography sx={{ fontSize: '0.875rem', color: ink.secondary }}>{longDate()}{!role.isGm || next || liveAt || inCombat ? ` · ${mesa.name}` : ''}</Typography>
          <Typography component="h1" variant="h2">{inCombat ? tr('Combate em andamento', 'Combat in progress') : hello}</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
          <ButtonBase onClick={openSearch} aria-label={tr("Buscar uma página", 'Search for a page')} sx={{
            ...card, borderRadius: 1.75, height: 48, width: 285, maxWidth: '100%', px: 1.75, gap: 1.25, justifyContent: 'flex-start', color: ink.secondary,
          }}>
            <SearchIcon fontSize="small" />
            <Box component="span" sx={{ flex: 1, minWidth: 0, textAlign: 'left', fontSize: '0.95rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {tr('Ir para uma página…', 'Go to a page…')}</Box>
            <Box component="kbd" sx={{ fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 600, px: 0.875, py: 0.25, borderRadius: 0.75, border: `1px solid ${rule}` }}>
              {isMac ? '⌘K' : 'Ctrl K'}
            </Box>
          </ButtonBase>
          <NotificationsButton />
        </Box>
      </Box>
      <Typography component="h1" variant="h3" sx={{ display: { xs: 'block', md: 'none' }, mt: 0.5 }}>{inCombat ? tr('Combate em andamento', 'Combat in progress') : hello}</Typography>

      {inCombat ? (
        <Live height={300} dark>{role.isGm ? <GmCombat /> : <PlayerCombat />}</Live>
      ) : role.isGm ? (
        <GmHero />
      ) : (
        <Box sx={panelGrid}>
          <Live height={260}><PlayerCard /></Live>
          <PlayerSession />
        </Box>
      )}

      <Live height={200}><QuickAccess gm={role.isGm} members={mesa.members} /></Live>

      <Box sx={{ ...panelGrid, alignItems: 'start' }}>
        <Box sx={{ display: 'grid', gap: { xs: 1.5, sm: 2 }, minWidth: 0, gridTemplateColumns: 'minmax(0, 1fr)' }}>
          <Live height={300}><GroupSection gm={role.isGm} /></Live>
          {role.userId && <Live height={96}><TrophyShowcase /></Live>}
        </Box>
        <Live height={300}><LastSessionSection gm={role.isGm} inCombat={inCombat} /></Live>
      </Box>

      <Box component="footer" sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 1.5, pt: 2, borderTop: `1px solid ${rule}`, fontSize: '0.8125rem', color: ink.secondary }}>
        <span>{tr('Feito por fãs para a comunidade Pathfinder 2e', 'Made by fans for the Pathfinder 2e community')}</span>
        <span>{tr('Não oficial · Pathfinder é marca registrada da Paizo Inc.', 'Unofficial · Pathfinder is a registered trademark of Paizo Inc.')}</span>
      </Box>
    </Box>
  );
};
