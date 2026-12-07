import { keyframes } from '@emotion/react';
import { Box } from '@mui/material';
import { DiceTray } from '../../../../motion/DiceTray';
import { MAGUS_COLOR, RAGE_COLOR, gold, green, greenInk, ink, mapChrome, onFrame } from '../../../../theme';
import { useSceneClock } from '../useSceneClock';
import { Kicker, MiniCard, Tap } from '../parts';
import { tr } from '../../../../i18n';

// O cartão "Salvaguardas" da ficha e, por cima, o cartão de rolagem que aparece na tela de toda a mesa
// (o `RollCard` do feed): quem rolou · o quê, a bandeja de dados e a conta embaixo.
const SAVES = [
  { label: tr('Fortitude', 'Fortitude'), mod: 14 },
  { label: tr('Reflexos', 'Reflex'), mod: 12 },
  { label: tr('Vontade', 'Will'), mod: 15 },
] as const;
const ROLLS = [
  { who: 'Seraphine', title: tr('Vontade', 'Will'), d20: 20, mod: 15, color: green.light, parts: tr('Ficha +15', 'Sheet +15') },
  { who: 'Bruma', title: tr('Golpe — Rapieira', 'Strike — Rapier'), d20: 14, mod: 17, color: MAGUS_COLOR, parts: tr('Ficha +17 · 2º ataque −5', 'Sheet +17 · 2nd attack −5') },
  { who: 'Korvak', title: tr('Atletismo', 'Athletics'), d20: 9, mod: 16, color: RAGE_COLOR, parts: tr('Ficha +16', 'Sheet +16') },
] as const;
// O toque na Vontade → a rolagem da Seraphine → a da Bruma, na tela de outro jogador → a do Korvak.
const STEPS = [800, 3000, 3000, 3000] as const;

const slideIn = keyframes`
  0% { opacity: 0; transform: translateY(-16px) scale(0.96); }
  100% { opacity: 1; transform: none; }
`;

export const RollScene = () => {
  const step = useSceneClock(STEPS);
  const roll = step > 0 ? ROLLS[step - 1] : null;
  const bruma = ROLLS[1];
  const total = roll ? roll.d20 + roll.mod - (roll === bruma ? 5 : 0) : 0;

  return (
    <Box sx={{ position: 'absolute', inset: 0, p: { xs: 1.25, sm: 1.5 }, color: ink.primary }}>
      <MiniCard sx={{ position: 'absolute', left: { xs: 10, sm: 12 }, right: { xs: 10, sm: 12 }, bottom: { xs: 10, sm: 12 }, px: 1.5, pt: 1.25, pb: 1.5 }}>
        <Kicker sx={{ mb: 1 }}>{tr('Salvaguardas', 'Saving throws')}</Kicker>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', textAlign: 'center' }}>
          {SAVES.map((s, i) => (
            <Box key={s.label} sx={{ position: 'relative', py: 0.25, borderRadius: 1, bgcolor: i === 2 && step === 0 ? `${gold.bright}33` : 'transparent', transition: 'background-color 200ms' }}>
              <Box sx={{ fontSize: '0.68rem', color: ink.secondary }}>{s.label}</Box>
              <Box sx={{ fontSize: '1.2rem', fontWeight: 700, color: greenInk.main, fontVariantNumeric: 'tabular-nums' }}>+{s.mod}</Box>
              {i === 2 && step === 0 && <Tap id="will" />}
            </Box>
          ))}
        </Box>
      </MiniCard>

      {roll && (
        <Box
          key={step}
          sx={{
            position: 'relative',
            zIndex: 2,
            mx: 'auto',
            width: 'min(300px, 100%)',
            px: 1.5,
            py: 1,
            borderRadius: 2,
            backgroundColor: `${mapChrome.label}F2`,
            border: `2px solid ${gold.main}`,
            boxShadow: '0 6px 24px #00000080',
            color: onFrame.page,
            textAlign: 'center',
            animation: `${slideIn} 380ms cubic-bezier(.2,.8,.2,1)`,
          }}
        >
          <Box sx={{ fontSize: '0.72rem', fontWeight: 700, color: gold.bright, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {roll.who} · {roll.title}
          </Box>
          <Box sx={{ mt: 0.5 }}>
            <DiceTray dice={[{ faces: 20, value: roll.d20 }]} flat={roll.mod - (roll === bruma ? 5 : 0)} total={total} color={roll.color} compact />
          </Box>
          <Box sx={{ fontSize: '0.68rem', color: `${onFrame.page}CC` }}>{roll.parts}</Box>
        </Box>
      )}

    </Box>
  );
};
