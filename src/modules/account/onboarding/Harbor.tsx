import { keyframes } from '@emotion/react';
import { Box } from '@mui/material';
import { chrome, gold, green, onFrame } from '../../../theme';

const beam = keyframes`
  0% { transform: scaleX(-.9); opacity: .15; }
  50% { opacity: .8; }
  100% { transform: scaleX(1); opacity: .32; }
`;
const tide = keyframes`
  from { transform: translateX(-12px); }
  to { transform: translateX(8px); }
`;

/** Mesmo farol no trecho que o mestre revela e na capa da página da Wiki. */
export function Harbor() {
  return (
    <Box component="svg" aria-hidden viewBox="0 0 480 124" preserveAspectRatio="xMaxYMid slice" sx={{
      display: 'block', width: '100%', height: '100%', bgcolor: green.mid,
      '& .lamp': { animation: `${beam} 2400ms ease-in-out infinite alternate`, transformOrigin: '400px 35px' },
      '& .water': { animation: `${tide} 2200ms ease-in-out infinite alternate` },
    }}>
      <circle cx="366" cy="47" r="31" fill={chrome.text} />
      <path fill={chrome.textSoft} opacity=".5" d="M103 43l77 -3 54 -7 26 5 55 4Z M315 55l45 -5 31 4 20 1Z" />
      <path fill={green.light} d="M0 40L60 24 180 72 233 49 290 63 334 52 358 81 480 56V111H0Z" />
      <path fill={green.main} d="M0 90L100 70 205 89 260 75 323 91 480 70V124H0Z" />
      <path className="water" d="M206 94h122m-90 12h31m20 -6h51m-19 16h86m-60 -7h26m-137 9h65m110 -5h73" fill="none" stroke={gold.bright} strokeWidth="2" opacity=".55" />
      <path fill={green.deepest} d="M314 100l41 -21 29 -5 4 -32 -4 -1v-3h31v3l-4 1 5 33 39 2 25 28Z M386 29l14 -13 14 13Z M400 20v-9l11 3 -10 2Z" />
      <path d="M395 42l-4 32 -4 2 4 -34Z" fill={green.light} />
      <path d="M398 52v6m7 6v6" stroke={gold.bright} strokeWidth="4" />
      <path className="lamp" d="M400 33L188 0v71l212 -35Z" opacity=".32" fill={gold.bright} />
      <path d="M389 34h21" stroke={onFrame.paper} strokeWidth="6" />
      <path d="M0 85l106 11 54 16 90 12H0ZM438 124l42 -19v19Z" fill={green.deepest} />
    </Box>
  );
}
