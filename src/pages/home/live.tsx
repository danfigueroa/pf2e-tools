import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Box, ButtonBase, Skeleton, Typography } from '@mui/material';
import {
  ArrowForward as ArrowIcon,
  Book as JournalIcon,
  ChevronRight as ChevronIcon,
  EmojiEvents as TrophyIcon,
  FormatListNumbered as InitiativeIcon,
  History as HistoryIcon,
  Map as MapIcon,
  PersonAdd as InviteIcon,
  PhoneIphone as ViewerIcon,
  Transform as TransformIcon,
  Whatshot as ScalerIcon,
} from '@mui/icons-material';
import { Link } from 'react-router-dom';
import { useRole } from '../../services/auth';
import { listBuilds } from '../../services/builds';
import { useTableRolls } from '../../services/rolls';
import { useCombatStatus, type CombatEntry } from '../../services/combatStatus';
import { useMapData } from '../../services/maps';
import { fetchDiarySummary } from '../../services/diary';
import { BASE_ACTIONS } from '../../modules/character-viewer/actions';
import { mergePeople, type DaySummary } from '../../modules/session-diary/stats';
import { computeAwards, shortDay } from '../../modules/session-diary/awards';
import { TokenBadge } from '../../modules/battle-map/components/TokenBadge';
import { rollHeadline, timeAgo } from '../../layouts/format';
import { initialsOf } from '../../layouts/navigation';
import {
  chrome, displayFont, gold, green, HP_COLOR, ink, ONLINE_BADGE, parchment, rule, status, TOKEN_NPC, TOKEN_PC,
} from '../../theme';
import { FirstSteps, SessionPanel } from './SessionPanel';
import { panelAction, panelGrid, panelLabel, panelSecondary } from './panelStyles';
import { useArmed } from '../../motion/motion';
import { useParty, type PartyMember } from './party';
import { levelOf, useTrophySummary } from '../../services/trophies';
import { useInView } from '../../motion/useInView';
import { useAnimatedNumber } from '../../motion/useAnimatedNumber';
import { TrophyMedal } from '../../modules/trophies/TrophyMedal';
import { LevelRing } from '../../modules/trophies/LevelRing';
import { EASE_BACK, shine } from '../../modules/trophies/motion';
import { locale, tr } from '../../i18n';

// As partes VIVAS da Início, num chunk à parte (o estado da mesa, o mapa, o histórico e os
// helpers da ficha não entram no bundle principal). Cada parte tem o seu estado vazio honesto.

const card = { borderRadius: 3, bgcolor: parchment.paper, border: `1px solid ${rule}` };
const eyebrow = { fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.14em', color: gold.deep, textTransform: 'uppercase' as const };

const sheetLink = (slug: string) => `/ficha-virtual?ficha=${encodeURIComponent(slug)}`;
const firstName = (name: string) => name.split(/[\s,]/)[0];

const hpColor = (ratio: number) => (ratio > 0.5 ? status.success : HP_COLOR);

const HpBar = ({ current, max, height = 6, track = parchment.sunken }: { current: number; max: number; height?: number; track?: string }) => {
  const armed = useArmed();
  const ratio = max > 0 ? Math.max(0, Math.min(1, current / max)) : 0;
  return (
    <Box sx={{ height, borderRadius: 99, bgcolor: track, overflow: 'hidden' }} aria-hidden>
      <Box sx={{ width: `${ratio * 100}%`, height: '100%', bgcolor: track === chrome.lineStrong ? (ratio > .5 ? chrome.online : chrome.linkMissing) : hpColor(ratio), borderRadius: 99,
        '@media (prefers-reduced-motion: no-preference)': { transition: armed ? 'width 360ms ease-out, background-color 240ms' : 'none' } }} />
    </Box>
  );
};

const Dot = ({ on, ring = parchment.paper }: { on: boolean; ring?: string }) => (
  <Box sx={{
    position: 'absolute', right: -1, bottom: -1, width: 12, height: 12, borderRadius: '50%',
    bgcolor: on ? ONLINE_BADGE.dot : ink.disabled, border: `2px solid ${ring}`,
  }} />
);

const OnlineBadge = ({ online, total }: { online: number; total: number }) => (
  <Box component="span" sx={{
    display: 'flex', alignItems: 'center', gap: 1, fontSize: '0.8125rem', fontWeight: 600, px: 1.5, py: 0.625,
    borderRadius: 99, bgcolor: online > 0 ? ONLINE_BADGE.bg : parchment.sunken, color: online > 0 ? ONLINE_BADGE.text : ink.secondary, whiteSpace: 'nowrap',
  }}>
    <Box component="span" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: online > 0 ? ONLINE_BADGE.dot : ink.disabled }} />
    {online} {tr(' de ', ' of ')}{total} online
  </Box>
);

// --- O último dia de jogo (uma leitura só, compartilhada pelas partes) ----------------------

interface LastSession { day: string; rows: DaySummary[] }
let lastSessionRead: Promise<LastSession | null> | null = null;

function readLastSession(): Promise<LastSession | null> {
  lastSessionRead ??= fetchDiarySummary().then((all) => {
    if (!all || all.length === 0) return null;
    const day = all.reduce((max, r) => (r.day > max ? r.day : max), all[0].day);
    return { day, rows: all.filter((r) => r.day === day) };
  });
  return lastSessionRead;
}

/** `undefined` = lendo; `null` = nenhuma rolagem guardada. */
function useLastSession(): LastSession | null | undefined {
  const [state, setState] = useState<LastSession | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    void readLastSession().then((s) => { if (alive) setState(s); });
    return () => { alive = false; };
  }, []);
  return state;
}

// --- Subtítulos vivos --------------------------------------------------------------------

/** "Rodada 3 · vez de Eldarion", "Encontro pronto", "Nenhum combate agora". */
function useCombatLine(): string {
  const combat = useCombatStatus();
  if (!combat) return tr('Sem combate ativo', 'No active combat');
  if (combat.round <= 0) return tr('Encontro pronto', 'Encounter ready');
  const current = combat.order.find((c) => c.id === combat.activeId);
  return tr(`Rodada ${combat.round}${current ? ` · vez de ${firstName(current.name)}` : ''}`, `Round ${combat.round}${current ? ` · ${firstName(current.name)}'s turn` : ''}`);
}

/** O nome do mapa onde a mesa está, ou null. */
function useMapName(): string | null {
  const combat = useCombatStatus();
  const { data } = useMapData(combat?.mapId ?? null);
  if (!combat?.mapId) return null;
  return data?.meta.name || tr('Mapa da mesa', 'Table map');
}

// --- Topo do GM ---------------------------------------------------------------------------

/** "6 personagens no nível 10 · ninguém online agora". */
export function PartyLine() {
  const { members, ready } = useParty();
  if (!ready) return <Skeleton width="90%" sx={{ bgcolor: chrome.raised }} />;
  const levels = members.map((m) => m.level);
  const common = levels.sort((a, b) => levels.filter((l) => l === b).length - levels.filter((l) => l === a).length)[0];
  const online = members.filter((m) => m.online).length;
  const left = members.length === 0
    ? tr('Nenhuma ficha publicada ainda', 'No sheet published yet')
    : `${members.length} ${members.length === 1 ? tr('personagem', 'character') : tr('personagens', 'characters')}${levels.every((l) => l === common) ? tr(` no nível ${common}`, ` at level ${common}`) : ''}`;
  if (!members.length) return <>{left}</>;
  return <>{left} · {online === 0 ? tr('ninguém online agora', 'nobody online right now') : tr(`${online} online agora`, `${online} online now`)}</>;
}

const PrepareRow = ({ to, icon, title, text }: { to: string; icon: ReactNode; title: string; text: string }) => (
  <ButtonBase component={Link} to={to} sx={{
    display: 'flex', alignItems: 'center', gap: 1.5, px: 1.5, py: 1, minHeight: 52, flex: 1, borderRadius: 1.5,
    justifyContent: 'flex-start', textAlign: 'left', color: ink.secondary, '&:hover': { bgcolor: parchment.page },
    '& > svg:first-of-type': { color: gold.deep },
  }}>
    {icon}
    <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
      <Typography sx={{ fontWeight: 600, fontSize: '0.95rem', color: ink.primary }}>{title}</Typography>
      <Typography sx={{ fontSize: '0.8125rem', color: ink.secondary }}>{text}</Typography>
    </Box>
    <ChevronIcon sx={{ color: ink.secondary }} />
  </ButtonBase>
);

/** "Preparar a sessão": os três passos do GM, cada um com o estado de agora. */
export function PrepareList() {
  const combatLine = useCombatLine();
  const combat = useCombatStatus();
  const mapName = useMapName();
  return (
    <Box sx={{ ...card, minWidth: 0, p: 1, display: 'flex', flexDirection: 'column' }}>
      <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.14em', color: gold.deep, px: 1.5, pt: 1.5, pb: 1 }}>
        {tr('PREPARAR A SESSÃO', 'PREPARE THE SESSION')}</Typography>
      <PrepareRow
        to="/iniciativa" icon={<InitiativeIcon />} title={tr("Montar o encontro", 'Build the encounter')}
        text={combat ? tr(`Iniciativa · ${combatLine.toLowerCase()}`, `Initiative · ${combatLine.toLowerCase()}`) : tr('Definir a iniciativa', 'Set up initiative')}
      />
      <PrepareRow
        to={combat?.mapId ? `/mapa/${combat.mapId}` : '/mapa'} icon={<MapIcon />} title={tr("Escolher o mapa", 'Choose the map')}
        text={mapName ?? tr('Nenhum mapa ativo', 'No active map')}
      />
      <PrepareRow to="/diario-campanha" icon={<JournalIcon />} title={tr("Revisar o Diário", 'Review the Journal')} text={tr('Preparação e notas', 'Prep and notes')} />
    </Box>
  );
}

// --- Seu personagem (jogador) -------------------------------------------------------------

const Stat = ({ label, children }: { label: string; children: ReactNode }) => (
  <Box sx={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: .5 }}>
    <Typography sx={{ ...panelLabel, fontSize: '.6875rem', letterSpacing: '.06em', color: chrome.textSoft }}>{label}</Typography>
    {children}
  </Box>
);

export function PlayerCard() {
  const { members, ready } = useParty();
  const { userId } = useRole();
  const { rolls } = useTableRolls();
  const mine = members.find((m) => userId && m.ownerId === userId);
  const last = mine && rolls.find((r) => r.slug === mine.slug);
  const total = last ? rollHeadline(last) : null;

  if (!ready) return <Skeleton variant="rounded" height={260} sx={{ borderRadius: 3 }} />;
  if (!mine) return <NoSheetCard userId={userId} />;

  return (
    <SessionPanel labelledBy="home-personagem">
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, pl: .5 }}>
        <Box sx={{ borderRadius: '50%', boxShadow: `0 0 0 3px ${chrome.hero}, 0 0 0 5px ${gold.bright}`, flexShrink: 0 }}>
          <TokenBadge slug={mine.slug} name={mine.name} size={58} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={panelLabel}>{tr('Seu personagem', 'Your character')}</Typography>
          <Typography id="home-personagem" variant="h2" sx={{ color: chrome.text, textShadow: `0 1px 4px ${chrome.hero}` }}>{mine.name}</Typography>
          <Typography>{mine.className} · {tr('Nível', 'Level')} {mine.level}</Typography>
        </Box>
      </Box>
      <Box sx={{
        display: 'grid', gap: 1.75, gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        '@container (min-width: 465px)': { gridTemplateColumns: '1.15fr 1fr 1.15fr', '& > :first-of-type': { gridColumn: 'auto' } },
        '& > :first-of-type': { gridColumn: '1 / -1' }, color: chrome.text, fontVariantNumeric: 'tabular-nums',
      }}>
        <Stat label={tr('Pontos de vida', 'Hit points')}>
          {mine.hp ? <>
            <Typography sx={{ fontWeight: 600 }}>{mine.hp.current}{mine.hp.temp > 0 ? ` +${mine.hp.temp}` : ''} / {mine.hp.max}</Typography>
            <HpBar current={mine.hp.current} max={mine.hp.max} track={chrome.lineStrong} />
          </> : <Skeleton height={32} sx={{ bgcolor: chrome.lineStrong }} />}
        </Stat>
        <Stat label={tr('Condições', 'Conditions')}>
          <Typography sx={{ fontWeight: 600 }}>
            {mine.conditions.length ? mine.conditions.slice(0, 2).join(', ') : tr('Nenhuma', 'None')}
            {mine.conditions.length > 2 && ` +${mine.conditions.length - 2}`}
          </Typography>
        </Stat>
        <Stat label={tr('Última rolagem', 'Last roll')}>
          {last && total !== null ? <>
            <Typography noWrap title={last.title} sx={{ fontWeight: 600 }}>{total} · {last.title}</Typography>
            <Typography sx={{ color: chrome.textSoft, fontSize: '.8125rem' }}>{timeAgo(last.at)}</Typography>
          </> : <Typography>{tr('Nenhuma ainda', 'None yet')}</Typography>}
        </Stat>
      </Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        <ButtonBase component={Link} to={sheetLink(mine.slug)} sx={{ ...panelAction, flexGrow: { xs: 1, sm: 0 } }}>
          {tr('Abrir minha ficha', 'Open my sheet')}<ArrowIcon fontSize="small" />
        </ButtonBase>
        <ButtonBase component={Link} to={`/personagens?importar=${encodeURIComponent(mine.slug)}`} sx={{ ...panelSecondary, flexGrow: { xs: 1, sm: 0 } }}>
          {tr('Editar no Criador', 'Edit in the Builder')}
        </ButtonBase>
      </Box>
    </SessionPanel>
  );
}

// --- Acesso rápido ------------------------------------------------------------------------

interface QuickItem { to: string; icon: ReactNode; title: string; text: string; gm?: boolean; live?: boolean }

/** Os atalhos, cada um com uma linha viva. O GM ganha Fichas, Diário, Escalar Monstro e o convite. */
export function QuickAccess({ gm, members: memberCount }: { gm: boolean; members: number | null }) {
  const { members, ready } = useParty();
  const combat = useCombatStatus();
  const combatLine = useCombatLine();
  const mapName = useMapName();
  const session = useLastSession();
  const { data: mapData } = useMapData(combat?.mapId ?? null);
  const inCombat = !!combat && combat.round > 0;
  const tokens = mapData ? Object.keys(mapData.tokens).length : null;

  const items: QuickItem[] = [
    ...(gm ? [{ to: '/ficha-virtual', icon: <ViewerIcon />, title: tr('Fichas', 'Sheets'), text: !ready ? tr('Carregando…', 'Loading…') : `${members.length} ${members.length === 1 ? tr('personagem', 'character') : tr('personagens', 'characters')}` }] : []),
    { to: '/iniciativa', icon: <InitiativeIcon />, title: tr('Iniciativa', 'Initiative'), text: combatLine, live: inCombat },
    { to: combat?.mapId ? `/mapa/${combat.mapId}` : '/mapa', icon: <MapIcon />, title: tr('Mapa de Combate', 'Battle Map'), text: mapName ? `${mapName}${inCombat && tokens ? ` · ${tokens} tokens` : ''}` : tr('Nenhum mapa ativo', 'No active map'), live: inCombat && !!mapName },
    { to: '/historico', icon: <HistoryIcon />, title: tr('Estatísticas', 'Stats'), text: session ? tr(`Última sessão · ${shortDay(session.day)}`, `Last session · ${shortDay(session.day)}`) : tr('Estatísticas da mesa', 'Table stats') },
    { to: '/transformation', icon: <TransformIcon />, title: tr('Transformações', 'Transformations'), text: tr('Formas de batalha', 'Battle forms') },
    ...(gm ? [
      { to: '/diario-campanha', icon: <JournalIcon />, title: tr('Diário', 'Journal'), text: tr('Notas da campanha', 'Campaign notes'), gm: true },
      { to: '/escalar-monstro', icon: <ScalerIcon />, title: tr('Escalar Monstro', 'Scale Monster'), text: tr('Criaturas da AON', 'AON creatures'), gm: true },
      { to: '/membros', icon: <InviteIcon />, title: tr('Convidar jogador', 'Invite a player'), text: memberCount !== null ? tr(`${memberCount} ${memberCount === 1 ? 'membro' : 'membros'} na mesa`, `${memberCount} ${memberCount === 1 ? 'member' : 'members'} at the table`) : tr('Membros e convites', 'Members and invites'), gm: true },
    ] : []),
  ];

  return (
    <Box component="section" aria-labelledby="home-atalhos" sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <Typography id="home-atalhos" component="h2" sx={{ ...eyebrow, fontSize: '0.8125rem' }}>{tr('Acesso rápido', 'Quick access')}</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: { xs: 1, sm: 1.5 },
        '@container (min-width: 795px)': { gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' } }}>
        {items.map((it) => (
          <ButtonBase key={it.to} component={Link} to={it.to} sx={{
            ...card, borderRadius: 2, p: { xs: 1.25, sm: 1.625 }, gap: 1.25, alignItems: 'center', minWidth: 0,
            justifyContent: 'flex-start', textAlign: 'left', color: ink.primary,
            '@container (max-width: 435px)': { flexDirection: 'column', alignItems: 'flex-start', gap: .75 },
            '&:hover, &:focus-visible': { borderColor: gold.main, boxShadow: `0 4px 12px ${ink.primary}12` },
            '@media (prefers-reduced-motion: no-preference)': {
              transition: 'transform 180ms, box-shadow 180ms, border-color 180ms',
              '& svg': { transition: 'transform 200ms' },
              '&:hover, &:focus-visible': { transform: 'translateY(-2px)', '& svg': { transform: 'rotate(-8deg) scale(1.1)' } },
            },
          }}>
            <Box sx={{ width: 36, height: 36, borderRadius: 1.25, flexShrink: 0, display: 'grid', placeItems: 'center',
              bgcolor: it.gm ? parchment.sunken : green.main, color: it.gm ? gold.deep : gold.bright }}>
              {it.icon}
            </Box>
            <Box sx={{ minWidth: 0, maxWidth: '100%' }}>
              <Typography sx={{ fontWeight: 700, fontSize: '.9375rem', lineHeight: 1.25, mb: .375 }}>
                {it.title}
                {it.live && <Box component="span" sx={{ display: 'inline-block', ml: .5, fontSize: '.625rem', letterSpacing: '.04em', px: .75, py: .25, borderRadius: .75, bgcolor: ONLINE_BADGE.bg, color: ONLINE_BADGE.text }}>{tr('AO VIVO', 'LIVE')}</Box>}
              </Typography>
              <Typography title={it.text} sx={{ fontSize: '.8125rem', lineHeight: 1.25, color: ink.secondary }}>{it.text}</Typography>
            </Box>
          </ButtonBase>
        ))}
      </Box>
    </Box>
  );
}

// --- O grupo ------------------------------------------------------------------------------

const MemberRow = ({ member: m, playing }: { member: PartyMember; playing?: boolean }) => (
  <ButtonBase component={Link} to={sheetLink(m.slug)} sx={{
    display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 1.75 }, py: 1.25, minHeight: 56, '&:hover, &:focus-visible': { bgcolor: parchment.page }, textAlign: 'left', justifyContent: 'flex-start',
    borderTop: `1px solid ${parchment.sunken}`, color: 'inherit', width: '100%',
  }}>
    <Box sx={{ position: 'relative', flexShrink: 0 }}>
      <TokenBadge slug={m.slug} name={m.name} size={40} />
      <Dot on={m.online} />
    </Box>
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Typography sx={{ fontWeight: 600, lineHeight: 1.25, fontSize: '0.95rem' }}>{m.name}</Typography>
      <Typography noWrap sx={{ fontSize: '0.8125rem', color: ink.secondary }}>
        {[m.className, playing ? tr('jogando agora', 'playing now') : tr(`Nível ${m.level}`, `Level ${m.level}`), ...m.conditions.slice(0, 2)].filter(Boolean).join(' · ')}
      </Typography>
    </Box>
    <Box sx={{ width: { xs: 78, sm: 140 }, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 0.625, alignItems: 'flex-end' }}>
      {m.hp ? (
        <>
          <Typography sx={{ fontSize: '0.8125rem', fontVariantNumeric: 'tabular-nums', color: m.hp.current / m.hp.max <= 0.5 ? status.error : ink.secondary }}>
            {m.hp.current}{m.hp.temp > 0 ? ` +${m.hp.temp}` : ''} / {m.hp.max} {tr('PV', 'HP')}</Typography>
          <Box sx={{ width: '100%' }}><HpBar current={m.hp.current} max={m.hp.max} /></Box>
        </>
      ) : <Skeleton width="100%" height={20} />}
    </Box>
  </ButtonBase>
);

export function GroupSection({ gm }: { gm: boolean }) {
  const { members, ready } = useParty();
  const combat = useCombatStatus();
  const activeSlug = combat && combat.round > 0 ? combat.order.find((c) => c.id === combat.activeId)?.slug ?? null : null;
  const online = members.filter((m) => m.online).length;
  return (
    <Box component="section" aria-labelledby="home-grupo" sx={{ ...card, borderRadius: 2.75, flex: '3 1 440px', minWidth: 0, p: { xs: 2, sm: 3 }, pb: 1.5, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1, pb: 1 }}>
        <Typography id="home-grupo" component="h2" sx={{ fontFamily: displayFont, fontWeight: 600, fontSize: '1.25rem' }}>{tr('O grupo', 'The group')}</Typography>
        {members.length > 0 && <OnlineBadge online={online} total={members.length} />}
      </Box>
      {!ready && [0, 1, 2].map((i) => <Skeleton key={i} height={56} />)}
      {ready && members.length === 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
          {tr('Nenhuma ficha publicada nesta mesa ainda. Cada jogador publica a sua pela Ficha Virtual.', 'No sheet published at this table yet. Each player publishes theirs through the Virtual Sheet.')}</Typography>
      )}
      {members.map((m) => <MemberRow key={m.slug} member={m} playing={m.slug === activeSlug} />)}
      {!gm && members.length > 1 && <Typography sx={{ fontSize: '.8125rem', color: ink.secondary, pt: .5 }}>{tr('As fichas dos outros jogadores abrem em modo de leitura.', 'Other players’ sheets open in read-only mode.')}</Typography>}
    </Box>
  );
}

// --- A última sessão ----------------------------------------------------------------------

const RollLine = ({ title, sub, value, color, avatar }: { title: string; sub: string; value: number | null; color?: string; avatar?: string }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1.25, borderTop: `1px solid ${parchment.sunken}` }}>
    {avatar && (
      <Box sx={{ width: 30, height: 30, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6875rem', fontWeight: 700, color: chrome.onAccent, bgcolor: color ?? green.mid }}>{avatar}</Box>
    )}
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Typography noWrap sx={{ fontSize: '0.875rem', fontWeight: 600 }}>{title}</Typography>
      <Typography noWrap sx={{ fontSize: '0.75rem', color: ink.secondary }}>{sub}</Typography>
    </Box>
    {value !== null && <Typography sx={{ fontFamily: displayFont, fontWeight: 700, fontSize: '1.375rem' }}>{value}</Typography>}
  </Box>
);

const HistoryLink = ({ children }: { children: ReactNode }) => (
  <ButtonBase component={Link} to="/historico" sx={{ height: 46, borderRadius: 1.5, border: `1px solid ${rule}`, fontWeight: 600, gap: 1, mt: 'auto' }}>
    {children}<ArrowIcon fontSize="small" />
  </ButtonBase>
);

/** A última sessão da mesa (GM) ou a do jogador: troféu, média do d20 e as rolagens mais recentes. */
export function LastSessionSection({ gm, inCombat = false }: { gm: boolean; inCombat?: boolean }) {
  const session = useLastSession();
  const { rolls } = useTableRolls();
  const { members } = useParty();
  const { userId } = useRole();
  const mine = members.find((m) => userId && m.ownerId === userId) ?? null;

  const view = useMemo(() => {
    if (!session) return null;
    const checks = session.rows.reduce((n, r) => n + r.checks, 0);
    const sum = session.rows.reduce((n, r) => n + r.d20Sum, 0);
    const awards = computeAwards(mergePeople(session.rows), 'session').filter((a) => a.winner);
    return { avg: checks ? sum / checks : null, awards };
  }, [session]);

  // O troféu: o da mesa (a máquina de dano, senão o primeiro) ou o que é DESTA pessoa.
  const trophy = useMemo(() => {
    if (!view) return null;
    if (gm) return view.awards.find((a) => a.id === 'engine') ?? view.awards[0] ?? null;
    return view.awards.find((a) => mine && a.winner?.person.slug === mine.slug) ?? null;
  }, [view, gm, mine]);

  const list = (gm ? rolls : rolls.filter((r) => mine && r.slug === mine.slug)).slice(0, inCombat ? 4 : 3);

  return (
    <Box component="section" aria-labelledby="home-ultima" sx={{ ...card, borderRadius: 2.75, flex: '2 1 320px', minWidth: 0, p: { xs: 2, sm: 3 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 1 }}>
        <Typography id="home-ultima" component="h2" sx={{ fontFamily: displayFont, fontWeight: 600, fontSize: '1.25rem' }}>
          {inCombat ? tr('Rolagens ao vivo', 'Live rolls') : gm ? tr('Última sessão', 'Last session') : tr('Sua última sessão', 'Your last session')}
        </Typography>
        {inCombat
          ? <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 0.75, fontSize: '0.8125rem', fontWeight: 600, color: ONLINE_BADGE.text }}><Box component="span" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: ONLINE_BADGE.dot }} />{tr('agora', 'now')}</Box>
          : session && <Typography sx={{ fontSize: '0.875rem', color: ink.secondary }}>{shortDay(session.day)}</Typography>}
      </Box>

      {!inCombat && session === undefined && <Skeleton variant="rounded" height={120} />}
      {!inCombat && session === null && (
        <Typography variant="body2" color="text.secondary">
          {tr('Nenhuma rolagem guardada ainda. Com a sessão iniciada, a primeira noite aparece aqui.', 'No rolls saved yet. With the session started, the first night shows up here.')}</Typography>
      )}

      {view && !inCombat && (
        <>
          {gm ? (
            <Box sx={{ display: 'flex', gap: 1.25 }}>
              <Box sx={{ flex: 1, borderRadius: 1.75, bgcolor: parchment.sunken, px: 1.75, py: 1.5, display: 'flex', flexDirection: 'column', gap: 0.25 }}>
                <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', color: ink.secondary }}>{tr('MÉDIA DO D20', 'D20 AVERAGE')}</Typography>
                <Typography sx={{ fontFamily: displayFont, fontWeight: 700, fontSize: '1.75rem' }}>
                  {view.avg !== null ? view.avg.toLocaleString(locale, { maximumFractionDigits: 0 }) : '—'}
                </Typography>
              </Box>
              {trophy?.winner && (
                <Box sx={{ flex: 1.4, minWidth: 0, borderRadius: 1.75, bgcolor: green.deepest, px: 1.75, py: 1.5, display: 'flex', flexDirection: 'column', gap: 0.25 }}>
                  <Typography noWrap sx={{ display: 'flex', alignItems: 'center', gap: 0.75, fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', color: gold.bright }}>
                    <TrophyIcon sx={{ fontSize: 15 }} />{trophy.title.toUpperCase()}
                  </Typography>
                  <Typography noWrap sx={{ fontWeight: 600, color: chrome.text }}>{firstName(trophy.winner.person.name)} · {trophy.winner.label}</Typography>
                </Box>
              )}
            </Box>
          ) : trophy?.winner && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.75, borderRadius: 2, bgcolor: green.deepest, px: 2, py: 1.5 }}>
              <Box sx={{ width: 44, height: 44, borderRadius: 1.5, bgcolor: chrome.active, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <TrophyIcon sx={{ color: gold.bright }} />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', color: gold.bright }}>{tr('VOCÊ LEVOU UM TROFÉU', 'YOU TOOK A TROPHY')}</Typography>
                <Typography noWrap sx={{ fontWeight: 600, color: chrome.text }}>{trophy.title} · {trophy.winner.label}</Typography>
              </Box>
            </Box>
          )}
        </>
      )}

      {(inCombat || !!session || list.length > 0) && <Box>
        {!inCombat && <Typography sx={{ ...eyebrow, fontSize: '0.75rem', pb: 0.75 }}>{gm ? tr('Últimas rolagens', 'Latest rolls') : tr('Suas rolagens', 'Your rolls')}</Typography>}
        {list.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ borderTop: `1px solid ${parchment.sunken}`, pt: 1.5 }}>
            {gm ? tr('Ninguém rolou ainda.', 'Nobody has rolled yet.') : mine ? tr('Você ainda não rolou nada.', 'You haven\'t rolled anything yet.') : tr('Publique uma ficha para rolar pela mesa.', 'Publish a sheet to roll for the table.')}
          </Typography>
        )}
        {list.map((r) => (
          <RollLine
            key={r.id} title={r.title} value={rollHeadline(r)} color={r.color}
            avatar={gm ? initialsOf(r.by) : undefined}
            sub={gm ? `${r.by} · ${timeAgo(r.at)}` : timeAgo(r.at)}
          />
        ))}
      </Box>}
      <HistoryLink>{inCombat ? tr('Ver todas de hoje', 'See all from today') : gm ? tr('Ver as estatísticas', 'See the stats') : tr('Ver as estatísticas da mesa', 'See the table stats')}</HistoryLink>
    </Box>
  );
}

// --- Durante o combate --------------------------------------------------------------------

/** A ordem a partir de `fromId` (circular), incluindo ele. */
function rotated(order: CombatEntry[], fromId: string | null): CombatEntry[] {
  const i = Math.max(0, order.findIndex((c) => c.id === fromId));
  return [...order.slice(i), ...order.slice(0, i)];
}

const OrderRow = ({ entry, active, hp, tag }: { entry: CombatEntry; active?: boolean; hp: { current: number; max: number } | null; tag?: string }) => (
  <Box sx={{
    display: 'flex', alignItems: 'center', gap: 1.5, px: 1.5, py: 1.125, borderRadius: 1.5, minHeight: 48,
    bgcolor: active ? green.deepest : 'transparent', color: active ? chrome.text : ink.primary, opacity: entry.defeated ? 0.55 : 1,
    boxShadow: active ? `0 0 0 2px ${gold.bright}` : 'none',
  }}>
    <Box sx={{
      width: 30, height: 30, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: '0.6875rem', fontWeight: 700, color: chrome.onAccent, bgcolor: entry.kind === 'npc' ? TOKEN_NPC : TOKEN_PC,
    }}>{initialsOf(entry.name)}</Box>
    <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
      <Typography noWrap sx={{ fontWeight: 600, fontSize: '0.875rem', textDecoration: entry.defeated ? 'line-through' : 'none' }}>
        {entry.name}{tag && <Box component="span" sx={{ fontWeight: 400, color: active ? chrome.textMuted : ink.secondary }}> · {tag}</Box>}
      </Typography>
      {hp && !active && <Box sx={{ maxWidth: 160 }}><HpBar current={hp.current} max={hp.max} height={5} /></Box>}
    </Box>
    <Typography sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{entry.initiative}</Typography>
  </Box>
);

const Pips = ({ left }: { left: number }) => (
  <Box sx={{ display: 'flex', gap: 0.875, p: .5 }} role="img" aria-label={tr(`${left} de ${BASE_ACTIONS} ações restantes`, `${left} of ${BASE_ACTIONS} actions left`)}>
    {Array.from({ length: BASE_ACTIONS }, (_, i) => (
      <Box key={i} sx={{ width: 12, height: 12, transform: 'rotate(45deg)', boxSizing: 'border-box', bgcolor: i < left ? gold.bright : 'transparent', border: `2px solid ${gold.bright}` }} />
    ))}
  </Box>
);

/** O combate do GM: de quem é a vez, a ordem e os atalhos (o turno passa pela Iniciativa). */
export function GmCombat() {
  const combat = useCombatStatus();
  const { members } = useParty();
  if (!combat || combat.round <= 0) return null;
  const active = combat.order.find((c) => c.id === combat.activeId);
  const pc = active?.slug ? members.find((m) => m.slug === active.slug) : null;
  const hp = pc?.hp ?? active?.hp ?? null;
  const list = rotated(combat.order, combat.activeId);
  const index = Math.max(0, combat.order.findIndex((c) => c.id === combat.activeId)) + 1;
  const shown = list.slice(0, 6);
  const hpOf = (c: CombatEntry) => (c.slug ? members.find((m) => m.slug === c.slug)?.hp ?? null : c.hp);
  return (
    <Box sx={panelGrid}>
      <SessionPanel labelledBy="home-vez">
        <Typography id="home-vez" sx={panelLabel}>{tr('RODADA ', 'ROUND ')}{combat.round} {tr(' · TURNO ', ' · TURN ')}{index} {tr(' DE ', ' OF ')}{combat.order.length}</Typography>
        {active && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            <Box sx={{ width: 56, height: 56, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: displayFont, fontWeight: 700, fontSize: '1.125rem', color: chrome.onAccent, bgcolor: active.kind === 'npc' ? TOKEN_NPC : TOKEN_PC, boxShadow: `0 0 0 3px ${chrome.hero}, 0 0 0 5px ${gold.bright}` }}>
              {initialsOf(active.name)}
            </Box>
            <Box sx={{ minWidth: 0, flex: '1 1 145px' }}>
              <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.14em', color: chrome.textSoft }}>{tr('É A VEZ DE', 'IT\'S THE TURN OF')}</Typography>
              <Typography variant="h2" sx={{ color: chrome.text }}>{active.name}</Typography>
              {hp && <Typography sx={{ fontVariantNumeric: 'tabular-nums' }}>{hp.current} / {hp.max} {tr('PV', 'HP')}</Typography>}
            </Box>
            {pc?.actions && <Box sx={{ ml: 'auto', display: 'flex', flexDirection: { xs: 'row', sm: 'column' }, alignItems: 'center', gap: 0.75 }}>
              <Pips left={Math.max(0, BASE_ACTIONS - pc.actions.used)} />
              <Typography sx={{ fontSize: '0.75rem' }}>{Math.max(0, BASE_ACTIONS - pc.actions.used)} {tr(' ações', ' actions')}</Typography>
            </Box>}
          </Box>
        )}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25 }}>
          <ButtonBase component={Link} to="/iniciativa" sx={panelAction}>
            {tr('Abrir iniciativa', 'Open initiative')}<ArrowIcon fontSize="small" />
          </ButtonBase>
          <ButtonBase component={Link} to={combat.mapId ? `/mapa/${combat.mapId}` : '/mapa'} sx={panelSecondary}>
            {tr('Abrir mapa', 'Open map')}</ButtonBase>
        </Box>
      </SessionPanel>
      <Box sx={{ ...card, minWidth: 0, color: ink.primary, p: 1, display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', px: 1.5, pt: 1, pb: 0.75, fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', color: ink.secondary }}>
          <span>{tr('ORDEM', 'ORDER')}</span><span>{tr('INIC.', 'INIT.')}</span>
        </Box>
        {shown.map((c) => <OrderRow key={c.id} entry={c} active={c.id === combat.activeId} hp={hpOf(c)} tag={c.id === combat.activeId ? tr('agora', 'now') : undefined} />)}
        {list.length > shown.length && (
          <ButtonBase component={Link} to="/iniciativa" sx={{ minHeight: 44, fontWeight: 600, fontSize: '0.875rem', color: gold.deep }}>
            + {list.length - shown.length} {tr(' na fila · ver todos', ' in line · see all')}</ButtonBase>
        )}
      </Box>
    </Box>
  );
}

/** O combate do jogador: "É a sua vez" (ou de quem é) com PV e ações, e quem age depois. */
export function PlayerCombat() {
  const combat = useCombatStatus();
  const { members } = useParty();
  const { userId } = useRole();
  if (!combat || combat.round <= 0) return null;
  const mine = members.find((m) => userId && m.ownerId === userId) ?? null;
  const active = combat.order.find((c) => c.id === combat.activeId);
  const myTurn = !!mine && active?.slug === mine.slug;
  const ownEntry = mine && combat.order.find((c) => c.slug === mine.slug);
  const from = ownEntry?.id ?? combat.activeId;
  const after = from ? rotated(combat.order, from).slice(1, 5) : combat.order.slice(0, 4);
  const hpOf = (c: CombatEntry) => (c.slug ? members.find((m) => m.slug === c.slug)?.hp ?? null : c.hp);
  const left = Math.max(0, BASE_ACTIONS - (mine?.actions?.used ?? 0));
  return (
    <Box sx={panelGrid}>
      <SessionPanel labelledBy="home-vez">
        <Typography id="home-vez" sx={panelLabel} aria-live="polite">
          {tr(`Rodada ${combat.round}`, `Round ${combat.round}`)}
          {myTurn ? tr(' · É a sua vez', ' · Your turn') : active ? tr(` · Vez de ${active.name}`, ` · ${active.name}’s turn`) : ''}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
          {mine && <Box sx={{ borderRadius: '50%', boxShadow: `0 0 0 3px ${chrome.hero}, 0 0 0 5px ${gold.bright}`, display: 'flex' }}><TokenBadge slug={mine.slug} name={mine.name} size={54} /></Box>}
          {mine && <Typography variant="h2" sx={{ flex: '1 1 140px', minWidth: 0, color: chrome.text }}>{mine.name}</Typography>}
          {myTurn && mine && (
            <Box sx={{ ml: 'auto', display: 'flex', flexDirection: { xs: 'row', sm: 'column' }, alignItems: 'center', gap: 0.75 }}>
              <Pips left={left} /><Typography sx={{ fontSize: '0.75rem' }}>{left} {tr(' ações', ' actions')}</Typography>
            </Box>
          )}
        </Box>
        {mine?.hp && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', fontWeight: 600 }}>
              <Box component="span" sx={{ color: chrome.textMuted }}>{tr('PONTOS DE VIDA', 'HIT POINTS')}</Box>
              <Box component="span" sx={{ color: chrome.text, fontVariantNumeric: 'tabular-nums' }}>{mine.hp.current} / {mine.hp.max}</Box>
            </Box>
            <HpBar current={mine.hp.current} max={mine.hp.max} height={8} track={chrome.lineStrong} />
          </Box>
        )}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          <ButtonBase component={Link} to={mine ? sheetLink(mine.slug) : '/iniciativa'} sx={panelAction}>
            {mine ? tr('Abrir minha ficha', 'Open my sheet') : tr('Abrir iniciativa', 'Open initiative')}<ArrowIcon fontSize="small" />
          </ButtonBase>
          {combat.mapId && <ButtonBase component={Link} to={`/mapa/${combat.mapId}`} sx={panelSecondary}>{tr('Abrir mapa', 'Open map')}</ButtonBase>}
        </Box>
      </SessionPanel>
      <Box component="section" aria-labelledby="home-depois" sx={{ ...card, minWidth: 0, borderRadius: 2.5, p: { xs: 1.75, sm: 2.5 }, pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', pb: 0.75 }}>
          <Typography id="home-depois" component="h2" sx={{ ...eyebrow }}>{ownEntry ? tr('Depois de você', 'After you') : tr('Próximos', 'Up next')}</Typography>
          <ButtonBase component={Link} to="/iniciativa" sx={{ minHeight: 40, fontSize: '0.8125rem', fontWeight: 600, color: gold.deep }}>{tr('Ver ordem completa', 'See full order')}</ButtonBase>
        </Box>
        {!after.length && <Typography variant="body2">{tr('Nenhum outro participante na ordem.', 'No other participants in the order.')}</Typography>}
        {after.map((c, i) => {
          const hp = hpOf(c);
          return (
            <Box key={c.id} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1.125, borderTop: `1px solid ${parchment.sunken}` }}>
              <Box sx={{ width: 30, height: 30, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6875rem', fontWeight: 700, color: chrome.onAccent, bgcolor: c.kind === 'npc' ? TOKEN_NPC : TOKEN_PC }}>{initialsOf(c.name)}</Box>
              <Typography noWrap sx={{ flex: 1, fontWeight: 600, fontSize: '0.875rem', textDecoration: c.defeated ? 'line-through' : 'none' }}>{c.name}</Typography>
              <Typography sx={{ fontSize: '0.8125rem', color: hp && hp.current / hp.max <= 0.35 ? status.error : ink.secondary, fontVariantNumeric: 'tabular-nums' }}>
                {i === 0 && !mine ? tr('próximo', 'next') : c.kind === 'pc' && hp ? `${hp.current}/${hp.max}` : c.kind === 'npc' ? 'NPC' : ''}
              </Typography>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

// --- Troféus ------------------------------------------------------------------------------

/** A vitrine dos troféus da pessoa: nível, pontos e os últimos ganhos, com a entrada animada. */
export function TrophyShowcase() {
  const summary = useTrophySummary();
  const [ref, shown] = useInView<HTMLAnchorElement>();
  const total = summary ? summary.points.player + summary.points.gm : 0;
  const lvl = levelOf(total);
  const points = useAnimatedNumber(shown ? total : 0, { duration: 1100 });
  if (!summary) return <Skeleton variant="rounded" height={96} sx={{ borderRadius: 3 }} />;
  return (
    <ButtonBase ref={ref} component={Link} to="/trofeus" aria-label={tr("Abrir os meus troféus", 'Open my trophies')} sx={{
      ...card, borderRadius: 2.75, width: '100%', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: { xs: 1.5, sm: 2.5 },
      p: { xs: 1.75, sm: 2.25 }, justifyContent: 'flex-start', textAlign: 'left', color: ink.primary,
    }}>
      <LevelRing level={lvl.level} fraction={lvl.into / lvl.next} shown={shown} size={56} track={parchment.sunken} />
      <Box sx={{ flex: '1 1 180px', minWidth: 0 }}>
        <Typography sx={eyebrow}>{tr('Troféus do Dice Lair', 'Dice Lair Trophies')}</Typography>
        <Typography sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
          {points} {tr(' pontos · ', ' points · ')}{summary.count} {tr(' de ', ' of ')}{summary.total} {tr(' troféus', ' trophies')}</Typography>
        <Box sx={{ mt: 0.75, height: 5, borderRadius: 99, bgcolor: parchment.sunken, overflow: 'hidden', maxWidth: 260 }} aria-hidden>
          <Box sx={{
            height: '100%', bgcolor: gold.main, borderRadius: 99, transformOrigin: 'left center',
            transform: `scaleX(${shown ? lvl.into / lvl.next : 0})`, transition: 'transform 900ms cubic-bezier(0.22, 1, 0.36, 1) 300ms',
          }} />
        </Box>
      </Box>
      <Box sx={{ display: 'flex', gap: 1.25, alignItems: 'center', flexWrap: 'wrap' }}>
        {summary.recent.length === 0 && (
          <Typography sx={{ fontSize: '0.875rem', color: ink.secondary, maxWidth: 300 }}>
            {tr('Nenhum troféu ainda. Escreva o background ou role numa sessão para ganhar o primeiro.', 'No trophies yet. Write your background or roll in a session to earn the first one.')}</Typography>
        )}
        {summary.recent.map((r, i) => (
          <Box key={r.id} title={r.title} sx={{
            display: 'flex', alignItems: 'center', gap: 1, maxWidth: { xs: '100%', sm: 200 },
            opacity: shown ? 1 : 0, transform: shown ? 'none' : 'translateY(10px) scale(0.8)',
            transition: `opacity 400ms ease, transform 600ms ${EASE_BACK}`, transitionDelay: `${250 + i * 110}ms`,
          }}>
            <Box sx={{ position: 'relative', flexShrink: 0 }}>
              <TrophyMedal tier={r.tier} category={r.category} size={i === 0 ? 44 : 36} />
              {/* O mais recente ganha um reflexo ao entrar. */}
              {i === 0 && shown && (
                <Box aria-hidden sx={{ position: 'absolute', inset: 0, clipPath: 'circle(34%)', overflow: 'hidden', '@media (prefers-reduced-motion: reduce)': { display: 'none' } }}>
                  <Box sx={{
                    position: 'absolute', top: 0, bottom: 0, left: 0, width: '45%', opacity: 0,
                    background: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,.85) 50%, rgba(255,255,255,0) 100%)',
                    animation: `${shine} 900ms ease-out 900ms both`,
                  }} />
                </Box>
              )}
            </Box>
            <Typography noWrap sx={{ fontSize: '0.8125rem', fontWeight: 600, display: { xs: i === 0 ? 'block' : 'none', md: 'block' } }}>{r.title}</Typography>
          </Box>
        ))}
      </Box>
      <ChevronIcon sx={{ color: gold.deep, display: { xs: 'none', sm: 'block' } }} />
    </ButtonBase>
  );
}

/**
 * Sem ficha na mesa (F8.1): o caminho é o Criador de Personagem; com rascunho, "Continuar rascunho". Trazer uma ficha
 * do Pathbuilder fica só como migração de quem já tem uma.
 */
function NoSheetCard({ userId }: { userId: string | null }) {
  const [draft, setDraft] = useState<{ id: string; name: string } | null>(null);
  useEffect(() => {
    let alive = true;
    void listBuilds().then((out) => {
      if (!alive || !out.ok) return;
      const own = out.value.filter((b) => !b.deletedAt && (userId ? b.ownerId === userId : b.canEdit) && b.publishedRev === null)
        .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))[0];
      if (own) setDraft({ id: own.id, name: own.name });
    });
    return () => { alive = false; };
  }, [userId]);
  return (
    <SessionPanel labelledBy="home-personagem">
      <Box>
        <Typography sx={panelLabel}>{tr('Seu personagem', 'Your character')}</Typography>
        <Typography id="home-personagem" variant="h2" sx={{ color: chrome.text, mt: .75, maxWidth: '21ch' }}>
          {draft ? draft.name : tr('Sua primeira ficha', 'Your first sheet')}
        </Typography>
      </Box>
      <FirstSteps>
        {draft
          ? tr('Retome seu rascunho no Criador. Quando terminar, aplique a ficha na mesa para jogar.', 'Resume your draft in the Builder. When you finish, apply the sheet to this table to play.')
          : tr('Crie um personagem e aplique a ficha na mesa. Se já usa o Pathbuilder, importe o arquivo JSON na Ficha Virtual.', 'Create a character and apply the sheet to this table. Already using Pathbuilder? Import the JSON file in Virtual Sheet.')}
      </FirstSteps>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        <ButtonBase component={Link} to={draft ? `/personagens/${draft.id}` : '/personagens'} sx={panelAction}>
          {draft ? tr('Continuar rascunho', 'Continue draft') : tr('Criar personagem', 'Create character')}<ArrowIcon fontSize="small" />
        </ButtonBase>
        <ButtonBase component={Link} to="/ficha-virtual" sx={panelSecondary}>
          {tr('Importar do Pathbuilder', 'Import from Pathbuilder')}
        </ButtonBase>
      </Box>
    </SessionPanel>
  );
}
