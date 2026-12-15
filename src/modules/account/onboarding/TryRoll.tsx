import { useEffect, useRef, useState } from 'react';
import { keyframes } from '@emotion/react';
import { Box, ButtonBase } from '@mui/material';
import { ReplayRounded } from '@mui/icons-material';
import { tr } from '../../../i18n';
import { chrome, gold, green, onFrame } from '../../../theme';
import { useArmed, useReducedMotion } from '../../../motion/motion';
import { D20 } from '../../../motion/D20';

const toss = keyframes`
  0%, 100% { transform: none; }
  39% { transform: translate(10px,-36px) scale(1.28); }
  68% { transform: translateY(1px); }
  81% { transform: translateY(-8px); }
`;
const reveal = keyframes`
  from { opacity: 0; transform: translateY(5px); }
  to { opacity: 1; transform: none; }
`;
const spark = keyframes`
  from { opacity: 1; transform: rotate(var(--angle)) translateY(-24px); }
  to { opacity: 0; transform: rotate(var(--angle)) translateY(-78px) scale(.2); }
`;

// A primeira jogada apresenta um exemplo. Cada novo toque sorteia um d20
// só para esta página, sem criar uma sessão ou publicar no feed da mesa.
export function TryRoll({ covered, onRoll }: { covered: boolean; onRoll: () => void }) {
  const reduced = useReducedMotion();
  const armed = useArmed(1150);
  const button = useRef<HTMLButtonElement>(null);
  const [visible, setVisible] = useState(false);
  const [roll, setRoll] = useState({ id: 0, face: 20 });
  const [rolling, setRolling] = useState(false);
  useEffect(() => {
    const el = button.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (armed && visible && !covered && !reduced && !roll.id) {
      setRoll({ id: 1, face: 20 });
      setRolling(true);
    }
  }, [armed, visible, covered, reduced, roll.id]);
  useEffect(() => {
    if (!rolling) return;
    const timer = window.setTimeout(() => setRolling(false), reduced ? 0 : 900);
    return () => window.clearTimeout(timer);
  }, [rolling, reduced]);
  const play = () => {
    if (rolling) return;
    setRoll({ id: roll.id + 1, face: 1 + Math.floor(Math.random()*20) });
    setRolling(!reduced);
    if (!reduced) onRoll();
  };
  const total = roll.face + 15;
  const action = tr('Rolar d20', 'Roll d20');
  return (
    <Box sx={{ position: 'absolute', bottom: { xs: 20, md: 44 }, left: { xs: '50%', md: '73%' }, transform: 'translateX(-50%)',
      width: { xs: 'calc(100% - 32px)', md: '44%' }, maxWidth: { xs: 352, md: 394 } }}>
      <ButtonBase ref={button} onClick={play} aria-label={tr('Rolar d20 de Vontade na demonstração', 'Roll a Will save in the demo')} aria-disabled={rolling}
        sx={{ display: 'flex', width: '100%', textAlign: 'left', gap: 1, pl: { xs: 1, sm: 2 }, pr: 1.5, py: 1.5, borderRadius: 3,
          border: `1px solid ${gold.bright}BB`, background: `linear-gradient(120deg, ${green.mid}F5, ${green.deepest}FA 55%)`,
          boxShadow: `0 10px 32px ${green.deepest}AA, inset 0 0 0 3px ${green.deepest}88`,
          '&:hover': { borderColor: chrome.text, '& .roll-action': { bgcolor: chrome.text } },
        }}>
        <Box key={roll.id} sx={{ position: 'relative', width: { xs: 54, sm: 74 }, height: { xs: 54, sm: 74 }, flexShrink: 0, mt: -2.5,
          filter: `drop-shadow(0 5px 6px ${green.deepest})`, animation: rolling && !reduced ? `${toss} 900ms ease-out` : 'none' }}>
          <D20 value={roll.face} animate={rolling} />
          {!!roll.id && !reduced && Array.from({ length: 14 }, (_, i) =>
            <Box key={i} sx={{ position: 'absolute', top: '50%', left: '50%', width: 3, height: i%2 ? 5 : 9, borderRadius: 2,
              bgcolor: i%2 ? onFrame.paper : gold.bright, '--angle': `${360*i/14}deg`, opacity: 0,
              animation: `${spark} 620ms 800ms ease-out` }} />)}
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ color: chrome.textSoft, fontSize: { xs: '.74rem', sm: '.86rem' }, fontWeight: 600 }}>
            <Box component="span" sx={{ '@media(max-width:349px)': { display: 'none' } }}>Seraphine · </Box>{tr('Vontade', 'Will')}
          </Box>
          <Box key={rolling ? 'rolling' : roll.id} sx={{ fontSize: { xs: '1rem', sm: '1.18rem' }, fontWeight: 700, color: onFrame.paper,
            fontVariantNumeric: 'tabular-nums', animation: roll.id && !rolling && !reduced ? `${reveal} 240ms ease-out` : 'none' }}>
            {rolling ? tr('Rolando…', 'Rolling…') : <>{roll.face} + 15 = <Box component="span" sx={{ color: gold.bright }}>{total}</Box></>}
          </Box>
        </Box>
        <Box className="roll-action" sx={{ display: 'flex', gap: .5, alignItems: 'center', justifyContent: 'center', px: { xs: 1, sm: 1.5 },
          minHeight: 40, borderRadius: 1.5, bgcolor: gold.bright, color: green.deepest, fontWeight: 700, fontSize: '.88rem' }}>
          <ReplayRounded sx={{ fontSize: 17, display: { xs: 'none', sm: 'block' } }} />{action}
        </Box>
      </ButtonBase>
      <Box role="status" sx={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clipPath: 'inset(50%)' }}>
        {roll.id > 0 && !rolling && tr(`Vontade. ${roll.face} mais 15, total ${total}.`, `Will. ${roll.face} plus 15, total ${total}.`)}
      </Box>
    </Box>
  );
}
