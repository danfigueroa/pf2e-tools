import { lazy, Suspense, useState, type ReactNode } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import { ExpandMore } from '@mui/icons-material';
import { chrome } from '../../theme';
import { mesaKey } from '../../services/mesa';
import { useRole } from '../../services/auth';
import { tr } from '../../i18n';

const Landscape = lazy(() => import('../../components/Landscape').then(m => ({ default: m.Landscape })));

const backdrop = `linear-gradient(90deg, ${chrome.hero} 4%, ${chrome.hero}99 48%, transparent 89%), linear-gradient(transparent 20px, ${chrome.hero}CA 124px, ${chrome.hero} 235px)`; // i18n-ok

export const SessionPanel = ({ children, labelledBy }: { children: ReactNode; labelledBy: string }) => (
  <Box component="section" aria-labelledby={labelledBy} sx={{
    isolation: 'isolate', position: 'relative', overflow: 'hidden', borderRadius: 3, bgcolor: chrome.hero,
    color: chrome.textSoft, minWidth: 0, p: { xs: 2, sm: 3 }, gap: 2.25,
    display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
  }}>
    <Box aria-hidden sx={{ position: 'absolute', inset: 0, zIndex: -1, pointerEvents: 'none' }}>
      <Suspense fallback={null}><Landscape compact /></Suspense>
      <Box sx={{ position: 'absolute', inset: 0, background: labelledBy === 'home-proxima' ? `linear-gradient(90deg, ${chrome.hero} 25%, ${chrome.hero}AA 54%, transparent 92%)` : backdrop }} />
    </Box>
    {children}
  </Box>
);

// O guia pode ser recolhido sem esconder as ações que dão acesso à mesa.
export function FirstSteps({ children }: { children: ReactNode }) {
  const { userId, isGm } = useRole();
  const key = mesaKey(`pf2e:home-guide:${userId ?? 'local'}:${isGm ? 'gm' : 'player'}`);
  const [open, setOpen] = useState(() => {
    try { return localStorage.getItem(key) !== 'hidden'; } catch { return true; }
  });
  return (
    <Box>
      <ButtonBase aria-expanded={open} onClick={() => {
        setOpen(!open);
        try { localStorage.setItem(key, open ? 'hidden' : 'shown'); } catch { /* Preferência só nesta visita. */ }
      }} sx={{ minHeight: 40, gap: 1, fontWeight: 600, color: chrome.text }}>
        {tr('Primeiros passos', 'Getting started')}
        <ExpandMore sx={{ transform: open ? 'rotate(180deg)' : 'none', '@media (prefers-reduced-motion: no-preference)': { transition: 'transform 180ms' } }} />
      </ButtonBase>
      {open && <Typography sx={{ maxWidth: '49ch', lineHeight: 1.45 }}>{children}</Typography>}
    </Box>
  );
}
