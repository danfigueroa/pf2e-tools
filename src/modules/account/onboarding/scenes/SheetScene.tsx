import { Box } from '@mui/material';
import { Bolt as ConditionIcon, Favorite as HpIcon } from '@mui/icons-material';
import { CONDITION_COLOR, chrome, HP_COLOR, displayFont, gold, green, greenInk, ink, onSolid, rule, status } from '../../../../theme';
import { floatUp, pop, pulseAnimation, useReducedMotion } from '../../../../motion/motion';
import { useAnimatedNumber } from '../../../../motion/useAnimatedNumber';
import { useSceneClock } from '../useSceneClock';
import { MiniCard, Portrait, Tap } from '../parts';
import { hpColor } from '../hp';
import { tr } from '../../../../i18n';

// Os cartões do topo da Ficha Virtual (cabeçalho, Condições, Ações, Pontos de Vida), em miniatura.
// O mestre aplica 14 de dano → ela fica Amedrontada → conjura Heal (2 ações) → os PV sobem.
const STEPS = [1100, 1500, 1400, 1300, 1900] as const;
const MAX = 92;
const hpAt = (step: number) => (step === 0 ? 92 : step < 4 ? 78 : 89);

const Pip = ({ spent, glyph = '◆', color }: { spent: boolean; glyph?: string; color: string }) => (
  <Box
    sx={{
      width: 20,
      height: 20,
      borderRadius: '50%',
      display: 'grid',
      placeItems: 'center',
      fontSize: '0.55rem',
      fontWeight: 700,
      border: `2px solid ${color}`,
      bgcolor: spent ? 'transparent' : color,
      color: spent ? color : onSolid,
      transition: 'background-color 200ms, color 200ms',
    }}
  >
    {glyph}
  </Box>
);

export const SheetScene = () => {
  const step = useSceneClock(STEPS);
  const reduced = useReducedMotion();
  const hp = hpAt(step);
  const shown = useAnimatedNumber(hp);
  const frightened = step >= 2;
  const spent = step >= 3 ? 2 : 0;
  const barColor = hpColor(hp, MAX);
  const pulse = step === 1 ? pulseAnimation({ kind: 'hurt', id: 1 }) : step === 4 ? pulseAnimation({ kind: 'heal', id: 2 }) : undefined;

  return (
    <Box sx={{ p: { xs: 1.25, sm: 1.5 }, display: 'grid', gap: 0.75, color: ink.primary }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, px: 1.25, py: 0.6, borderRadius: '6px', border: `1px solid ${gold.main}`, borderTop: `3px solid ${green.main}`, bgcolor: `${gold.main}18` }}>
        <Portrait text="SE" color={green.light} size={34} />
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Box sx={{ fontFamily: displayFont, fontWeight: 700, fontSize: '0.95rem', lineHeight: 1.2 }}>Seraphine</Box>
          <Box sx={{ fontSize: '0.72rem', color: ink.secondary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {tr('Humana · Clériga', 'Human · Cleric')}
          </Box>
        </Box>
        <Box sx={{ px: 1, py: 0.2, borderRadius: 4, fontSize: '0.68rem', fontWeight: 700, bgcolor: green.main, color: chrome.text }}>{tr('Nível 7', 'Level 7')}</Box>
      </Box>

      <MiniCard sx={{ px: 1.25, py: 0.75, display: 'flex', alignItems: 'center', gap: 0.75, minHeight: 38, borderColor: frightened ? `${CONDITION_COLOR}80` : rule, transition: 'border-color 300ms' }}>
        <ConditionIcon sx={{ fontSize: 18, color: CONDITION_COLOR }} />
        <Box sx={{ fontWeight: 700, fontSize: '0.82rem' }}>{tr('Condições', 'Conditions')}</Box>
        {frightened ? (
          <Box sx={{ ml: 0.5, px: 1, py: 0.1, borderRadius: 4, border: `1px solid ${CONDITION_COLOR}`, bgcolor: `${CONDITION_COLOR}1A`, color: CONDITION_COLOR, fontWeight: 700, fontSize: '0.72rem', whiteSpace: 'nowrap', animation: `${pop} 280ms ease-out` }}>
            {tr('Amedrontado 1', 'Frightened 1')}
          </Box>
        ) : (
          <Box sx={{ ml: 0.5, fontSize: '0.72rem', color: ink.secondary, fontStyle: 'italic' }}>{tr('Nenhuma ativa.', 'None active.')}</Box>
        )}
      </MiniCard>

      <MiniCard sx={{ position: 'relative', px: 1.25, py: 0.75, display: 'flex', alignItems: 'center', gap: 0.75, minHeight: 38 }}>
        <Box sx={{ fontWeight: 700, fontSize: '0.82rem', mr: 0.25 }}>{tr('Ações', 'Actions')}</Box>
        {[0, 1, 2].map((i) => <Pip key={i} spent={i < spent} color={greenInk.main} />)}
        <Pip spent={false} glyph="⤾" color={gold.main} />
        <Box sx={{ ml: 0.5, fontSize: '0.72rem', color: ink.secondary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {step >= 3 ? tr('Heal · 2 ações', 'Heal · 2 actions') : ''}
        </Box>
        {step === 3 && <Tap id="heal" left="84px" />}
      </MiniCard>

      <MiniCard sx={{ position: 'relative', px: 1.25, py: 1, borderColor: `${HP_COLOR}60`, animation: pulse }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.5 }}>
          <HpIcon sx={{ fontSize: 18, color: HP_COLOR }} />
          <Box sx={{ fontWeight: 700, fontSize: '0.88rem' }}>{tr('Pontos de Vida', 'Hit Points')}</Box>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.75, mb: 0.75 }}>
          <Box sx={{ fontSize: '1.5rem', fontWeight: 800, lineHeight: 1, color: barColor, fontVariantNumeric: 'tabular-nums', transition: 'color 300ms' }}>{shown}</Box>
          <Box sx={{ fontSize: '0.95rem', fontWeight: 600, color: ink.secondary }}>/ {MAX}</Box>
          {!reduced && (step === 1 || step === 4) && (
            <Box key={step} aria-hidden sx={{ fontWeight: 800, fontSize: '0.9rem', color: step === 1 ? HP_COLOR : status.success, animation: `${floatUp} 1200ms ease-out forwards` }}>
              {step === 1 ? '−14' : '+11'}
            </Box>
          )}
        </Box>
        <Box sx={{ height: 8, borderRadius: 4, bgcolor: `${ink.primary}12`, overflow: 'hidden' }}>
          <Box sx={{ height: '100%', borderRadius: 4, bgcolor: barColor, transformOrigin: 'left', transform: `scaleX(${hp / MAX})`, transition: 'transform 600ms cubic-bezier(.2,.8,.2,1), background-color 600ms' }} />
        </Box>
      </MiniCard>
    </Box>
  );
};
