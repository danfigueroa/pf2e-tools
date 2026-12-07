import { Box } from '@mui/material';
import { Favorite as HpIcon, NavigateNext as NextIcon, Shield as AcIcon } from '@mui/icons-material';
import { HP_COLOR, gold, green, greenInk, ink, onFrame, parchment, rule } from '../../../../theme';
import { floatUp, pop, pulseAnimation, useReducedMotion } from '../../../../motion/motion';
import { useAnimatedNumber } from '../../../../motion/useAnimatedNumber';
import { useSceneClock } from '../useSceneClock';
import { Tap } from '../parts';
import { hpColor } from '../hp';
import { tr } from '../../../../i18n';

// A barra do encontro (rodada, quem joga, "Próximo turno") e os cartões de combatente da Iniciativa.
const COMBATANTS = [
  { name: 'Seraphine', sub: tr('Clériga 7', 'Cleric 7'), init: 24, ac: 23, max: 92 },
  { name: tr('Goblin Guerreiro', 'Goblin Warrior'), sub: tr('Nível 1', 'Level 1'), init: 21, ac: 16, max: 18 },
  { name: 'Bruma', sub: tr('Magus 7', 'Magus 7'), init: 18, ac: 25, max: 85 },
  { name: tr('Goblin Arqueiro', 'Goblin Archer'), sub: tr('Nível 1', 'Level 1'), init: 12, ac: 17, max: 16 },
] as const;
// Um passo por turno, duas rodadas. Na vez da Bruma o guerreiro toma o golpe; no começo da
// rodada seguinte a Seraphine o derruba, e o turno dele passa direto.
const TURNS = [0, 1, 2, 3, 0, 2, 3] as const;
const STEPS = [1300, 1300, 1600, 1300, 1700, 1300, 1300] as const;
const HP = [92, 18, 61, 16] as const;
const goblinHp = (step: number) => (step < 2 ? 18 : step < 4 ? 7 : 0);

const Row = ({ i, step }: { i: number; step: number }) => {
  const reduced = useReducedMotion();
  const c = COMBATANTS[i];
  const active = TURNS[step] === i;
  const hp = i === 1 ? goblinHp(step) : HP[i];
  const shown = useAnimatedNumber(hp);
  const defeated = i === 1 && step >= 4;
  const hit = i === 1 && (step === 2 || step === 4);
  return (
    <Box
      sx={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        px: 1,
        py: 0.4,
        borderRadius: '6px',
        border: `1px solid ${active ? gold.main : rule}`,
        borderLeft: `4px solid ${active ? greenInk.main : 'transparent'}`,
        backgroundColor: active ? `${gold.main}18` : parchment.paper,
        opacity: defeated ? 0.6 : 1,
        transition: 'background-color 300ms, border-color 300ms, opacity 300ms',
        animation: hit ? pulseAnimation({ kind: 'hurt', id: step }) : active ? pulseAnimation({ kind: 'turn', id: step }) : undefined,
      }}
    >
      <Box sx={{ width: 30, py: 0.2, flex: '0 0 auto', textAlign: 'center', fontWeight: 700, fontSize: '0.78rem', borderRadius: '4px', border: `1px solid ${rule}`, fontVariantNumeric: 'tabular-nums' }}>
        {c.init}
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ fontWeight: 700, fontSize: '0.8rem', lineHeight: 1.25, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', textDecoration: defeated ? 'line-through' : 'none' }}>
          {c.name}
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, fontSize: '0.66rem', color: ink.secondary }}>
          {c.sub}
          <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.25 }}><AcIcon sx={{ fontSize: '0.7rem' }} />{c.ac}</Box>
        </Box>
      </Box>
      <Box sx={{ position: 'relative', width: { xs: 74, sm: 110 }, flex: '0 0 auto' }}>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.4, fontSize: '0.75rem' }}>
          <HpIcon sx={{ fontSize: '0.75rem', color: HP_COLOR, alignSelf: 'center' }} />
          <Box component="span" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{shown}</Box>
          <Box component="span" sx={{ color: ink.secondary, fontSize: '0.68rem' }}>/ {c.max}</Box>
          {hit && !reduced && (
            <Box key={step} aria-hidden sx={{ position: 'absolute', right: 0, top: -2, fontWeight: 800, color: HP_COLOR, animation: `${floatUp} 1100ms ease-out forwards` }}>
              {step === 2 ? '−11' : '−7'}
            </Box>
          )}
        </Box>
        <Box sx={{ mt: 0.4, height: 6, borderRadius: 3, bgcolor: `${HP_COLOR}22`, overflow: 'hidden' }}>
          <Box sx={{ height: '100%', bgcolor: hpColor(hp, c.max), transformOrigin: 'left', transform: `scaleX(${hp / c.max})`, transition: 'transform 600ms cubic-bezier(.2,.8,.2,1), background-color 600ms' }} />
        </Box>
      </Box>
    </Box>
  );
};

export const InitiativeScene = () => {
  const step = useSceneClock(STEPS);
  const round = step < 4 ? 2 : 3;
  const active = COMBATANTS[TURNS[step]];

  return (
    <Box sx={{ p: { xs: 1.25, sm: 1.5 }, display: 'grid', gap: 0.6, color: ink.primary }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1.5, py: 0.75, mb: 0.25, borderRadius: '6px', bgcolor: green.main, color: onFrame.page, borderBottom: `2px solid ${gold.main}` }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box key={`r${round}`} sx={{ fontFamily: '"Cinzel", Georgia, serif', fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.12em', color: gold.bright, textTransform: 'uppercase', transformOrigin: 'left center', animation: `${pop} 320ms ease-out` }}>
            {tr('Rodada ', 'Round ')}{round}
          </Box>
          <Box key={step} sx={{ fontWeight: 700, fontSize: '1rem', lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', transformOrigin: 'left center', animation: `${pop} 320ms ease-out` }}>
            {active.name}
          </Box>
        </Box>
        <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 0.25, px: 1.25, py: 0.6, borderRadius: '6px', bgcolor: gold.bright, color: green.deepest, fontWeight: 700, fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
          {tr('Próximo turno', 'Next turn')}<NextIcon sx={{ fontSize: 16 }} />
          {step > 0 && <Tap id={step} />}
        </Box>
      </Box>
      {COMBATANTS.map((c, i) => <Row key={c.init} i={i} step={step} />)}
    </Box>
  );
};
