import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Box, ButtonBase, IconButton, Popover, Typography } from '@mui/material';
import {
  SearchRounded, ChevronLeftRounded as CollapseIcon, Casino as DiceIcon,
  EmojiEvents as TrophyIcon,
  Key as KeyIcon,
  Lock as LockIcon,
  Logout as LogoutIcon,
  UnfoldMore as UnfoldIcon,
} from '@mui/icons-material';
import { Link, useLocation } from 'react-router-dom';
import { chrome, displayFont, gold, green } from '../../theme';
import { signOut, useMesaInfo, useRole } from '../../services/auth';
import { usePresence } from '../../services/presence';
import { useTableRolls } from '../../services/rolls';
import { useCombatStatus } from '../../services/combatStatus';
import { levelOf, useTrophySummary } from '../../services/trophies';
import { useAnimatedNumber } from '../../motion/useAnimatedNumber';
import { floatUp, pop } from '../../motion/motion';
import { MesaMenu } from '../../components/MesaSwitcher';
import { LanguageToggle } from '../../components/LanguageToggle';
import { ThemeToggle } from '../../components/ThemeToggle';
import { UserAvatar } from '../../components/UserAvatar';
import { initialsOf, isCurrent, openSearch, SECTION_LABEL, visibleNav, type NavItem, type NavSection } from '../navigation';
import { rollHeadline, sessionDate, sessionSince, timeAgo } from '../format';
import { LairLogo } from '../../components/LairLogo';
import { publicAccounts } from '../../services/mesa';
import { LegalLinks } from '../../components/LegalLinks';
import { tr } from '../../i18n';

// A lista detalhada de quem está na mesa (com o nome do aparelho editável): só baixa ao abrir.
const PresenceList = lazy(() => import('../../components/PresenceList').then((m) => ({ default: m.PresenceList })));

const sectionLabelSx = {
  fontSize: '0.6875rem',
  fontWeight: 700,
  letterSpacing: '0.14em',
  textTransform: 'uppercase' as const,
  color: chrome.label,
};

/** Círculo com a imagem da conta (`userId`) ou, sem ela, com as iniciais. */
export const Initials = ({ name, size = 28, bg = chrome.line, color = chrome.text, ring, userId }: {
  name: string; size?: number; bg?: string; color?: string; ring?: boolean; userId?: string | null;
}) => (
  <UserAvatar
    userId={userId} name={name} size={size} bg={bg} color={color}
    sx={{ boxShadow: ring ? `0 0 0 2px ${green.deepest}, 0 0 0 4px ${gold.bright}` : undefined }}
  />
);

interface SidebarProps {
  collapsed: boolean;
  /** Ausente: sem botão de recolher (gaveta do celular e do mapa). */
  onToggleCollapse?: () => void;
  /** Escolher um destino (fecha a gaveta temporária). */
  onNavigate: () => void;
  onOpenHistory: () => void;
  onOpenAccount: () => void;
  onOpenPhoto: () => void;
}

/**
 * A moldura verde: marca, cartão da mesa (sessão e quem está nela), navegação em seções, as
 * últimas rolagens e a conta. Recolhida, vira um trilho só de ícones com dica.
 */
export const Sidebar = ({ collapsed, onToggleCollapse, onNavigate, onOpenHistory, onOpenAccount, onOpenPhoto }: SidebarProps) => {
  const role = useRole();
  const items = visibleNav(role.isGm, role.isPlatformAdmin);
  const sections = (['jogo', 'gm', 'mesa'] as NavSection[])
    .map((s) => ({ section: s, items: items.filter((i) => i.section === s) }))
    .filter((s) => s.items.length > 0);

  return (
    <Box
      sx={{
        height: '100%', display: 'flex', flexDirection: 'column', gap: 1.75,
        px: collapsed ? 1.25 : 1.5, pt: 2, pb: 2.5, overflowY: 'auto', overflowX: 'hidden',
        // A do GM passa da altura da tela: barra fina, para não comer a largura dos textos.
        scrollbarWidth: 'thin', scrollbarColor: `${chrome.line} transparent`,
        bgcolor: green.deepest, color: chrome.text,
        backgroundImage: `radial-gradient(ellipse 120% 340px at 0 0, ${green.mid}99, transparent)`,
        // A coluna rola quando não cabe: sem isto os itens encolhem no lugar de rolar, e o cartão
        // da mesa (com `overflow: hidden`) sumia, espremido a zero de altura.
        '& > *': { flexShrink: 0 },
      }}
    >
      <Brand collapsed={collapsed} onToggleCollapse={onToggleCollapse} onNavigate={onNavigate} />
      <MesaCard collapsed={collapsed} />
      {onToggleCollapse && <ButtonBase onClick={openSearch} title={tr('Buscar página', 'Find a page')} aria-label={tr('Buscar página', 'Find a page')}
        sx={{ minHeight: 40, px: collapsed ? 0 : 1.5, gap: 1, color: chrome.textSoft, borderRadius: 2, border: `1px solid ${chrome.line}`,
          fontSize: '.875rem', '&:hover, &:focus-visible': { bgcolor: chrome.raised, borderColor: gold.bright } }}>
        <SearchRounded fontSize="small" />
        {!collapsed && <><Box sx={{ flex: 1, textAlign: 'left' }}>{tr('Buscar página', 'Find a page')}</Box>
          <Box component="kbd" sx={{ color: chrome.textMuted, font: 'inherit', fontSize: '.75rem' }}>{/Mac/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</Box></>}
      </ButtonBase>}

      <Box component="nav" aria-label={tr("Navegação principal", 'Main navigation')} sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
        {sections.map(({ section, items: list }, i) => (
          <Box key={section} sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
            {collapsed ? (
              i > 0 && <Box sx={{ height: '1px', bgcolor: chrome.line, mx: 1.5, my: 1.25 }} />
            ) : (
              <Typography sx={{ ...sectionLabelSx, color: gold.bright, px: 1.5, pt: i > 0 ? 1.75 : 0.5,
                '&:after': { content: '""', flex: 1, height: '1px', bgcolor: chrome.line }, pb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                {SECTION_LABEL[section]}
                {section === 'gm' && <LockIcon sx={{ fontSize: 12 }} />}
              </Typography>
            )}
            {list.map((item) => <NavLink key={item.path} item={item} collapsed={collapsed} onNavigate={onNavigate} />)}
          </Box>
        ))}
      </Box>

      {collapsed ? (
        <IconButton aria-label={tr("Últimas rolagens", 'Latest rolls')} title={tr("Últimas rolagens", 'Latest rolls')} onClick={onOpenHistory} sx={{ alignSelf: 'center', color: chrome.textMuted }}>
          <DiceIcon />
        </IconButton>
      ) : (
        <RecentRolls onOpenHistory={onOpenHistory} />
      )}

      <Profile collapsed={collapsed} onOpenAccount={onOpenAccount} onOpenPhoto={onOpenPhoto} />
    </Box>
  );
};

const Brand = ({ collapsed, onToggleCollapse, onNavigate }: { onNavigate: () => void; collapsed: boolean; onToggleCollapse?: () => void }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'space-between', gap: 1.5, pl: collapsed ? 0 : 1, pr: collapsed ? 0 : 0.5, flexDirection: collapsed ? 'column' : 'row' }}>
    <Box component={Link} to="/" onClick={onNavigate} sx={{ borderRadius: 1, '&:focus-visible': { outline: `2px solid ${gold.bright}` } }}>
      <LairLogo symbol={collapsed} width={collapsed ? 39 : 166} />
    </Box>
    {onToggleCollapse && (
      <IconButton
        aria-label={collapsed ? tr('Abrir menu', 'Open menu') : tr('Recolher menu', 'Collapse menu')}
        title={collapsed ? tr('Abrir menu', 'Open menu') : tr('Recolher menu', 'Collapse menu')}
        onClick={onToggleCollapse}
        sx={{
          width: 40, height: 40, borderRadius: '50%', border: `1px solid ${chrome.line}`, color: chrome.textMuted,
          transform: collapsed ? 'scaleX(-1)' : undefined,
        }}
      >
        <CollapseIcon fontSize="small" />
      </IconButton>
    )}
  </Box>
);

/** O cartão da mesa: troca de mesa, sessão (ou a próxima) e quem está nela agora. */
const MesaCard = ({ collapsed }: { collapsed: boolean }) => {
  const mesa = useMesaInfo();
  const role = useRole();
  const peers = usePresence();
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const [people, setPeople] = useState<HTMLElement | null>(null);

  const who = role.isGm ? tr('você é o GM', 'you are the GM') : tr('você joga', 'you play');
  const subtitle = mesa.members ? `${mesa.members} ${mesa.members === 1 ? 'membro' : tr('membros', 'members')} · ${who}` : who;
  const session = mesa.sessionStartedAt
    ? { live: true, title: tr('Sessão em andamento', 'Session in progress'), detail: sessionSince(mesa.sessionStartedAt) }
    : mesa.nextSessionAt && Date.parse(mesa.nextSessionAt) > Date.now()
      ? { live: false, title: tr('Próxima sessão', 'Next session'), detail: sessionDate(mesa.nextSessionAt) }
      : null;
  const here = peers.length;

  const badge = (
    <Box sx={{
      width: 40, height: 40, clipPath: 'polygon(50% 0,97% 21%,97% 76%,50% 100%,3% 76%,3% 21%)', bgcolor: gold.bright, color: green.deepest, flexShrink: 0,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: displayFont, fontWeight: 700, fontSize: '0.95rem',
    }}>
      {initialsOf(mesa.name)}
    </Box>
  );

  if (collapsed) {
    return (
      <>
        <ButtonBase
          aria-label={tr(`Mesa: ${mesa.name}. Trocar de mesa`, `Table: ${mesa.name}. Switch table`)}
          title={tr(`${mesa.name} · trocar de mesa`, `${mesa.name} · switch table`)}
          aria-haspopup="menu"
          onClick={(e) => setMenu(e.currentTarget)}
          sx={{ alignSelf: 'center', borderRadius: 1.5, position: 'relative' }}
        >
          {badge}
          {session?.live && (
            <Box sx={{ position: 'absolute', right: -2, bottom: -2, width: 12, height: 12, borderRadius: '50%', bgcolor: chrome.online, border: `2px solid ${green.deepest}` }} />
          )}
        </ButtonBase>
        <MesaMenu anchor={menu} onClose={() => setMenu(null)} />
      </>
    );
  }

  return (
    <Box sx={{ borderRadius: 2.5, bgcolor: chrome.raised, background: `linear-gradient(110deg,${green.mid},${chrome.raised})`, border: `1px solid ${chrome.line}`, overflow: 'hidden' }}>
      <ButtonBase
        onClick={(e) => setMenu(e.currentTarget)}
        aria-haspopup="menu"
        aria-label={tr(`Mesa: ${mesa.name}. Trocar de mesa`, `Table: ${mesa.name}. Switch table`)}
        sx={{ width: '100%', display: 'flex', alignItems: 'center', gap: 1.5, p: 1.75, minHeight: 64, textAlign: 'left', justifyContent: 'flex-start' }}
      >
        {badge}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography noWrap sx={{ fontSize: '0.95rem', fontWeight: 600, color: chrome.text }}>{mesa.name}</Typography>
          <Typography sx={{ fontSize: '0.75rem', lineHeight: 1.35, color: chrome.textMuted }}>{subtitle}</Typography>
        </Box>
        <UnfoldIcon sx={{ color: chrome.textMuted, fontSize: 20 }} />
      </ButtonBase>
      {(session || here > 0) && (
        <ButtonBase
          onClick={(e) => { if (here > 0) setPeople(e.currentTarget); }}
          disabled={here === 0}
          aria-label={here > 0 ? tr(`Quem está na mesa agora: ${here}`, `Who is at the table now: ${here}`) : undefined}
          sx={{
            width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.25,
            px: 1.75, py: 1.5, borderTop: `1px solid ${chrome.line}`, bgcolor: chrome.raisedDeep, textAlign: 'left',
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            {session && (
              <Typography noWrap sx={{ display: 'flex', alignItems: 'center', gap: 0.875, fontSize: '0.8125rem', fontWeight: 600, color: chrome.textSoft }}>
                {session.live && <Box component="span" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: chrome.online, boxShadow: `0 0 0 3px ${chrome.online}33`, flexShrink: 0 }} />}
                {session.title}
              </Typography>
            )}
            <Typography noWrap sx={{ fontSize: '0.75rem', color: chrome.textMuted }}>
              {[session?.detail, here > 0 ? tr(`${here} na mesa agora`, `${here} at the table now`) : null].filter(Boolean).join(' · ')}
            </Typography>
          </Box>
          {here > 0 && (
            <Box sx={{ display: 'flex', flexShrink: 0 }} aria-hidden>
              {peers.slice(0, 4).map((p, i) => (
                <Box key={p.id} sx={{ ml: i ? -1 : 0, borderRadius: '50%', border: `2px solid ${chrome.raisedDeep}` }}>
                  <Initials userId={p.id} name={p.who || p.name || p.character || '?'} size={26} bg={p.self ? gold.bright : chrome.line} color={p.self ? green.deepest : chrome.text} />
                </Box>
              ))}
            </Box>
          )}
        </ButtonBase>
      )}
      <MesaMenu anchor={menu} onClose={() => setMenu(null)} />
      <Popover
        open={!!people}
        anchorEl={people}
        onClose={() => setPeople(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { sx: { bgcolor: green.deepest, border: `1px solid ${chrome.line}`, pt: 1.5, width: 260 } } }}
      >
        <Suspense fallback={null}><PresenceList /></Suspense>
      </Popover>
    </Box>
  );
};

const NavLink = ({ item, collapsed, onNavigate }: { item: NavItem; collapsed: boolean; onNavigate: () => void }) => {
  const { pathname } = useLocation();
  const active = isCurrent(pathname, item.path);
  const combat = useCombatStatus();
  const { rulesNews } = useRole();
  const round = item.path === '/iniciativa' && combat && combat.round > 0 ? combat.round : null;
  // Livros novos ou erratas na AON (verificação semanal): o selo da Base de regras, só para admin.
  const news = item.path === '/plataforma/regras' && rulesNews > 0 ? rulesNews : null;
  const badge = round ? tr(`Rodada ${round}`, `Round ${round}`) : news ? tr(`${news} novidade${news > 1 ? 's' : ''}`, `${news} new`) : null;

  const link = (
    <ButtonBase
      component={Link}
      to={item.path}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      aria-label={collapsed ? item.text : undefined}
      title={collapsed ? (badge ? `${item.text} · ${badge}` : item.text) : undefined}
      sx={{
        display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'flex-start', gap: 1.5,
        minHeight: 43, pl: collapsed ? 0 : 0.75, pr: collapsed ? 0 : 1.5, borderRadius: 1.75,
        bgcolor: active ? chrome.active : 'transparent',
        backgroundImage: active ? `linear-gradient(105deg,${gold.bright}24,transparent)` : undefined,
        boxShadow: active ? `inset 3px 0 ${gold.bright}` : undefined,
        '@media (prefers-reduced-motion: no-preference)': {
          transition: 'background-color 180ms',
          '& svg': { transition: 'transform 220ms' },
          '&:hover svg, &:focus-visible svg': { transform: 'translateY(-1px) scale(1.14)' },
        },
        color: active ? chrome.text : chrome.textSoft,
        fontSize: '0.95rem', fontWeight: active ? 600 : 400,
        '&:hover': { bgcolor: active ? chrome.active : `${chrome.active}99` },
        '&.Mui-focusVisible': { outline: `2px solid ${gold.bright}`, outlineOffset: -2 },
      }}
    >
      <Box sx={{
        width: 32, height: 32, borderRadius: 1.5, flexShrink: 0, position: 'relative',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        bgcolor: active ? gold.bright : chrome.raised, color: active ? green.deepest : chrome.textSoft,
        '& svg': { fontSize: 20 },
      }}>
        {item.icon}
        {collapsed && badge && (
          <Box sx={{ position: 'absolute', top: 2, right: 2, width: 8, height: 8, borderRadius: '50%', bgcolor: gold.bright, border: `2px solid ${green.deepest}` }} />
        )}
      </Box>
      {!collapsed && (
        <>
          <Box component="span" sx={{ flex: 1, minWidth: 0, textAlign: 'left' }}>{item.text}</Box>
          {badge && (
            <Box component="span" sx={{
              display: 'flex', alignItems: 'center', gap: 0.75, fontSize: '0.75rem', fontWeight: 700,
              px: 1.125, py: 0.375, borderRadius: 99, bgcolor: `${gold.bright}29`, color: chrome.text, whiteSpace: 'nowrap',
            }}>
              <Box component="span" sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: gold.bright }} />
              {badge}
            </Box>
          )}
        </>
      )}
    </ButtonBase>
  );

  return link;
};

/** As três rolagens mais recentes da mesa; "Ver todas" abre as 30 do feed. */
const RecentRolls = ({ onOpenHistory }: { onOpenHistory: () => void }) => {
  const { rolls, ready } = useTableRolls();
  const recent = rolls.slice(0, 3);
  return (
    <Box sx={{ borderRadius: 2.5, bgcolor: chrome.raised, background: `linear-gradient(110deg,${green.mid},${chrome.raised})`, p: 1.75, display: 'flex', flexDirection: 'column', gap: 1.25, mt: 0.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
        <Typography noWrap sx={{ ...sectionLabelSx, display: 'flex', alignItems: 'center', gap: 1 }}>
          <DiceIcon sx={{ fontSize: 14, color: gold.bright }} /> {tr(' Últimas rolagens', ' Latest rolls')}</Typography>
        <ButtonBase onClick={onOpenHistory} sx={{ fontSize: '0.75rem', fontWeight: 600, color: gold.bright, px: 0.5, py: 0.5, borderRadius: 1, whiteSpace: 'nowrap', flexShrink: 0 }}>
          {tr('Ver todas', 'See all')}</ButtonBase>
      </Box>
      {recent.length === 0 ? (
        <Typography sx={{ fontSize: '0.8125rem', color: chrome.textMuted }}>
          {ready ? tr('Ninguém rolou nada ainda.', 'Nobody has rolled anything yet.') : tr('Carregando…', 'Loading…')}
        </Typography>
      ) : recent.map((roll) => {
        const total = rollHeadline(roll);
        const nat20 = roll.check?.d20 === 20;
        return (
          <Box key={roll.id} sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
            <Initials name={roll.by || '?'} size={26} bg={roll.color} color={chrome.onAccent} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography noWrap sx={{ fontSize: '0.8125rem', fontWeight: 600, color: chrome.text }}>{roll.title}</Typography>
              <Typography noWrap sx={{ fontSize: '0.75rem', color: chrome.textMuted }}>{roll.by || tr('Alguém', 'Someone')} · {timeAgo(roll.at)}</Typography>
            </Box>
            {nat20 && (
              <Box component="span" sx={{ fontSize: '0.625rem', fontWeight: 700, px: 0.75, py: 0.25, borderRadius: 0.75, bgcolor: gold.bright, color: green.deepest }}>
                20 NAT
              </Box>
            )}
            {total !== null && (
              <Typography sx={{ fontFamily: displayFont, fontWeight: 700, fontSize: '1.2rem', fontVariantNumeric: 'tabular-nums', color: nat20 ? gold.bright : chrome.text }}>
                {total}
              </Typography>
            )}
          </Box>
        );
      })}
    </Box>
  );
};

const Profile = ({ collapsed, onOpenAccount, onOpenPhoto }: { collapsed: boolean; onOpenAccount: () => void; onOpenPhoto: () => void }) => {
  const role = useRole();
  const name = role.displayName ?? role.username ?? tr('Sua conta', 'Your account');
  const roleText = role.isGm ? tr('Mestre da mesa', 'Game master') : tr('Jogador', 'Player');
  if (!role.userId) {
    // Sem conta (sem Supabase): o idioma e o tema continuam sendo escolhas deste aparelho.
    if (collapsed) return null;
    return (
      <Box sx={{ mt: 'auto', display: 'flex', flexDirection: 'column', gap: 1.75, pt: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <LanguageToggle />
          <ThemeToggle />
        </Box>
        <Disclaimer />
      </Box>
    );
  }
  if (collapsed) {
    return (
      <Box sx={{ mt: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, pt: 2, borderTop: `1px solid ${chrome.active}` }}>
        <ButtonBase title={tr('Trocar a foto da conta', 'Change account photo')} aria-label={tr('Trocar a foto da conta', 'Change account photo')} onClick={onOpenPhoto} sx={{ borderRadius: '50%' }}><Initials userId={role.userId} name={name} size={40} ring /></ButtonBase>
        <LanguageToggle compact />
        <ThemeToggle compact />
        <IconButton aria-label={tr("Sair da conta", 'Sign out')} title={tr("Sair da conta", 'Sign out')} onClick={() => void signOut()} sx={{ color: chrome.textMuted }}><LogoutIcon fontSize="small" /></IconButton>
      </Box>
    );
  }
  return (
    <Box sx={{ mt: 'auto', display: 'flex', flexDirection: 'column', gap: 1.75, pt: 2, borderTop: `1px solid ${chrome.active}` }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 0.5 }}>
        <ButtonBase title={tr('Trocar a foto da conta', 'Change account photo')} aria-label={tr('Trocar a foto da conta', 'Change account photo')} onClick={onOpenPhoto} sx={{ borderRadius: '50%', flexShrink: 0 }}>
          <Initials userId={role.userId} name={name} size={40} ring />
        </ButtonBase>
        <Box sx={{ flex: 1, minWidth: 0, pl: 1 }}>
          <Typography noWrap sx={{ fontSize: '0.95rem', fontWeight: 600, color: chrome.text }}>{name}</Typography>
          <Typography noWrap sx={{ fontSize: '0.75rem', color: chrome.textMuted }}>{roleText}</Typography>
          <TrophyLine />
        </Box>
        <IconButton size="small" aria-label={tr('Conta e segurança', 'Account and security')} title={tr('Conta e segurança', 'Account and security')} onClick={onOpenAccount} sx={{ color: chrome.textMuted }}><KeyIcon fontSize="small" /></IconButton>
        <IconButton size="small" aria-label={tr("Sair da conta", 'Sign out')} title={tr("Sair da conta", 'Sign out')} onClick={() => void signOut()} sx={{ color: chrome.textMuted }}><LogoutIcon fontSize="small" /></IconButton>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <LanguageToggle />
        <ThemeToggle />
      </Box>
      <Disclaimer />
    </Box>
  );
};

/** Nível e pontos dos Troféus: ao ganhar pontos, eles correm até o valor, o "+N" sobe e a linha pulsa. */
const TrophyLine = () => {
  const summary = useTrophySummary();
  const total = summary ? summary.points.player + summary.points.gm : 0;
  const shown = useAnimatedNumber(total, { duration: 900 });
  const level = levelOf(total).level;
  // A primeira leitura não é ganho: só o que muda depois dela anima.
  const last = useRef<{ total: number; level: number } | null>(null);
  const [gain, setGain] = useState<{ id: number; amount: number; leveled: boolean } | null>(null);
  const ready = !!summary;
  useEffect(() => {
    if (!ready) return;
    const before = last.current;
    last.current = { total, level };
    if (!before || total <= before.total) return;
    setGain({ id: Date.now(), amount: total - before.total, leveled: level > before.level });
    const timer = window.setTimeout(() => setGain(null), 2200);
    return () => clearTimeout(timer);
  }, [ready, total, level]);
  if (!summary) return null;
  const still = { '@media (prefers-reduced-motion: reduce)': { animation: 'none' } };
  return (
    <Box component={Link} to="/trofeus" sx={{
      position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 0.5, mt: 0.25, fontSize: '0.75rem', fontWeight: 600,
      color: gold.bright, textDecoration: 'none', fontVariantNumeric: 'tabular-nums', '&:hover': { textDecoration: 'underline' },
    }}>
      <TrophyIcon key={gain ? `i${gain.id}` : 'i'} sx={{ fontSize: 14, ...(gain ? { animation: `${pop} 520ms ease-out`, ...still } : {}) }} />
      <Box component="span" key={gain?.leveled ? `l${gain.id}` : 'l'} sx={{ display: 'inline-block', ...(gain?.leveled ? { animation: `${pop} 620ms ease-out 300ms both`, ...still } : {}) }}>
        {tr('Nível ', 'Level ')}{level}
      </Box>
      <span>· {shown} pts</span>
      {gain && (
        <Box component="span" key={gain.id} aria-hidden sx={{ position: 'absolute', left: '100%', top: 0, ml: 0.75, fontWeight: 800, whiteSpace: 'nowrap', animation: `${floatUp} 2000ms ease-out forwards`, ...still }}>
          +{gain.amount}
        </Box>
      )}
    </Box>
  );
};

const Disclaimer = () => (
  <Typography component="div" sx={{ px: 0.5, fontSize: '0.75rem', lineHeight: 1.5, color: chrome.label }}>
    {tr('Ferramenta de fã, não oficial. Pathfinder é marca registrada da Paizo Inc.', 'Unofficial fan tool. Pathfinder is a registered trademark of Paizo Inc.')}{' '}
    <Box component={Link} to="/creditos" sx={{ color: 'inherit', textDecoration: 'underline' }}>{tr('Créditos e licenças', 'Credits and licenses')}</Box>
    {publicAccounts && <LegalLinks />}</Typography>
);
