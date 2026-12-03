import { Box } from '@mui/material';
import { Check, EditOutlined, TaskAlt } from '@mui/icons-material';
import { chrome, displayFont, gold, green, greenInk, ink, parchment, rule } from '../../../../theme';
import { tr } from '../../../../i18n';
import { useSceneClock } from '../useSceneClock';

const STEPS = [1000, 1050, 1000, 1100, 3200] as const;
const CHOICES = [
  [tr('Ancestralidade', 'Ancestry'), tr('Humana', 'Human')],
  [tr('Background', 'Background'), tr('Acólita', 'Acolyte')],
  [tr('Classe', 'Class'), tr('Clériga', 'Cleric')],
];

// Ex-líbris do fólio: o sol sobe por trás da cordilheira conforme a ficha toma forma.
function SunEmblem({ step }: { step: number }) {
  return (
    <svg viewBox="0 0 100 136" width="100%" height="100%" aria-hidden="true">
      <g fill="none" stroke={gold.bright}>
        <path d="M5 5H95V99L50 130 5 99Z M10 10H90V96L50 123 10 96Z" />
        <g style={{ transform: `translateY(${(4 - step) * 4}px)`, transition: 'transform 850ms ease-out' }}>
          <circle cx="50" cy="51" r="14" fill={gold.bright} />
          {Array.from({ length: 16 }, (_, i) => <path key={i} d="M50 30v-7" transform={`rotate(${i * 22.5} 50 51)`} />)}
        </g>
        <path fill={green.deepest} d="M11 82 33 57 46 72 68 46 89 74V95L50 122 11 95Z" />
        <path d="m18 82 15-18 6 9m14-5 15-16 11 17M20 89l15-8 19 10 19-15 10 5M25 96l15-6 13 7 20-10M40 104l11 6 13-9" opacity=".65" />
      </g>
    </svg>
  );
}

export function BuilderScene() {
  const step = useSceneClock(STEPS);
  const published = step === 4;
  return (
    <Box sx={{ height: '100%', display: 'grid', gridTemplateColumns: '35% minmax(0, 1fr)', color: ink.primary }}>
      <Box sx={{
        display: 'grid', placeItems: 'center', px: { xs: 1, sm: 3 }, borderRight: `3px double ${gold.main}`,
        background: `radial-gradient(ellipse at center, ${green.mid}, ${green.deepest})`,
      }}>
        <Box sx={{ width: '100%', maxWidth: 120 }}><SunEmblem step={step} /></Box>
      </Box>
      <Box sx={{ display: 'grid', alignContent: 'center', px: { xs: 1.5, sm: 3.5 }, gap: 0.6 }}>
        <Box sx={{ fontSize: '0.75rem', color: gold.deep }}>{tr('Nível 1', 'Level 1')}</Box>
        <Box sx={{ fontFamily: displayFont, fontWeight: 700, fontSize: { xs: '1.2rem', sm: '1.6rem' }, lineHeight: 1.2 }}>Seraphine</Box>
        <Box component="dl" sx={{ m: 0, my: 0.35 }}>
          {CHOICES.map(([label, value], i) => (
            <Box key={label} sx={{ py: 0.6, borderBottom: `1px solid ${rule}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 0.5, flexWrap: 'wrap' }}>
              <Box component="dt" sx={{ fontSize: '0.72rem', color: ink.secondary }}>{label}</Box>
              <Box component="dd" sx={{ m: 0, display: 'flex', alignItems: 'center', gap: 0.35, fontWeight: 700, fontSize: '0.82rem' }}>
                {step >= i ? value : '—'}
                <Check sx={{ fontSize: 14, color: greenInk.main, opacity: step >= i ? 1 : 0, transition: 'opacity 300ms' }} />
              </Box>
            </Box>
          ))}
        </Box>
        <Box sx={{
          display: 'flex', gap: 0.7, alignItems: 'center', p: 0.7, fontSize: '0.74rem', lineHeight: 1.25, borderRadius: 1,
          bgcolor: published ? green.main : parchment.sunken, color: published ? chrome.text : ink.secondary,
          transition: 'background-color 350ms, color 350ms',
        }}>
          {published ? <TaskAlt fontSize="small" /> : <EditOutlined fontSize="small" />}
          {published ? tr('Ficha publicada na mesa', 'Sheet published to the table')
            : step === 3 ? tr('Aplicar na mesa', 'Apply to the table') : tr('Rascunho', 'Draft')}
        </Box>
      </Box>
    </Box>
  );
}
