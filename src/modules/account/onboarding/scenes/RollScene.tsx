import { keyframes } from '@emotion/react';
import { Box } from '@mui/material';
import { D20 } from '../../../../motion/D20';
import { MAGUS_COLOR, RAGE_COLOR, gold, green, greenInk, ink, mapChrome, onFrame } from '../../../../theme';
import { Kicker, MiniCard, Portrait, Tap, Glint } from '../parts';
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

const slideIn = keyframes`
  0% { opacity: 0; transform: translateY(-16px) scale(0.96); }
  100% { opacity: 1; transform: none; }
`;

const answer = keyframes`
  from { opacity: 0; transform: scale(.82); }
  70% { opacity: 1; transform: scale(1.09); }
  to { opacity: 1; transform: none; }
`;
const received = keyframes`
  0% { opacity: .2; transform: translateY(6px); }
  70% { opacity: 1; transform: translateY(-3px); }
  100% { opacity: 1; transform: none; }
`;

export const RollScene = ({ step, playing }: { step: number; playing: boolean }) => {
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

      <Box sx={{ position: 'relative', mx: 'auto', maxWidth: 365, p: 1.25, borderRadius: 2,
        overflow: 'hidden', backgroundColor: mapChrome.label, border: `1px solid ${gold.main}`, color: onFrame.page }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: .75 }}>
          <Box sx={{ flex: 1, fontWeight: 700, fontSize: '.75rem', color: gold.bright }}>
            {tr('Rolagens da mesa', 'Table rolls')}
          </Box>
          {ROLLS.map((r, i) => (
            <Box key={`${step}-${r.who}`} sx={{ animation: roll ? `${received} 480ms ${950+i*125}ms ease-out both` : 'none' }}>
              <Portrait text={r.who.slice(0,2).toUpperCase()} color={r.color} ring={gold.bright} size={23} />
            </Box>
          ))}
        </Box>
        {roll ? (
          <Box key={step} sx={{ display: 'flex', gap: 1.5, pt: .5, alignItems: 'center', animation: `${slideIn} 360ms ease-out` }}>
            <Box sx={{ width: 78, height: 78, flexShrink: 0 }}>
              <D20 value={roll.d20} animate={playing} />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Box sx={{ fontSize: '.8rem', fontWeight: 700, lineHeight: 1.2 }}>{roll.who} · {roll.title}</Box>
              <Box sx={{ animation: `${answer} 340ms 850ms ease-out both`, transformOrigin: 'left center' }}>
                <Box sx={{ fontSize: '1rem', fontWeight: 700, lineHeight: 1.3 }}>
                  {roll.d20} + {total - roll.d20} = <Box component="span" sx={{ fontSize: '1.5rem', color: gold.bright }}>{total}</Box>
                </Box>
                <Box sx={{ fontSize: '.7rem', lineHeight: 1.2 }}>
                  {roll.d20 === 20 ? tr('20 natural!', 'Natural 20!') : roll.parts}
                </Box>
              </Box>
            </Box>
            {roll.d20 === 20 && <Glint />}
          </Box>
        ) : (
          <Box sx={{ display: 'flex', alignItems: 'center', height: 82, gap: 1.5 }}>
            <Portrait text="SE" color={green.light} size={46} ring={gold.bright} />
            <Box>
              <Box sx={{ fontWeight: 700 }}>Seraphine</Box>
              <Box sx={{ fontSize: '.8rem' }}>{tr('Salvaguarda de Vontade', 'Will save')} · +15</Box>
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
};
