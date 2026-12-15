import { chrome, gold, green } from '../../theme';

export const panelGrid = {
  display: 'grid', gap: { xs: 1.5, sm: 2 },
  gridTemplateColumns: 'minmax(0, 1fr)',
  '@container (min-width: 760px)': { gridTemplateColumns: 'minmax(0, 1.55fr) minmax(290px, 1fr)' },
};

export const panelLabel = {
  color: gold.bright, fontWeight: 700, fontSize: '0.75rem', letterSpacing: '.11em', textTransform: 'uppercase',
};

export const panelAction = {
  minHeight: 46, px: 2, borderRadius: 1.5, gap: 1, fontWeight: 700, maxWidth: '100%',
  '@container (max-width: 355px)': { width: '100%' },
  bgcolor: gold.bright, color: green.deepest, lineHeight: 1.2, py: 1,
  '&:hover, &:focus-visible': { bgcolor: chrome.text },
  '@media (prefers-reduced-motion: no-preference)': {
    transition: 'background-color 180ms', '& svg': { transition: 'transform 180ms' },
    '&:hover svg, &:focus-visible svg': { transform: 'translateX(3px)' },
  },
};

export const panelSecondary = {
  ...panelAction, bgcolor: chrome.hero + 'AA', color: chrome.text, border: `1px solid ${chrome.lineStrong}`,
  '&:hover, &:focus-visible': { bgcolor: chrome.active },
};
