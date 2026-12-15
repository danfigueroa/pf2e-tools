import { Box } from '@mui/material';
import { keyframes } from '@emotion/react';
import { gold, chrome } from '../../theme';

const align = keyframes`
  from { opacity: 0; transform: scale(.4) rotate(-80deg); }
  to { opacity: 1; transform: scale(1) rotate(0); }
`;
const trace = keyframes`
  from { stroke-dashoffset: 480; }
  to { stroke-dashoffset: 0; }
`;
const spin = keyframes`to { transform: rotate(360deg) }`;

// A geometria cresce em torno do medalhão e se alinha no instante do impacto.
export function MedalOrbit({ color, ceremony = false }: { color: string; ceremony?: boolean }) {
  return (
    <Box component="svg" aria-hidden viewBox="0 0 200 200" sx={{
      position: 'absolute', width: '154%', height: '154%', top: '-27%', left: '-27%', pointerEvents: 'none',
      overflow: 'visible', color, opacity: ceremony ? .95 : .72,
      '@media (prefers-reduced-motion: no-preference)': ceremony ? {
        animation: `${align} 1100ms cubic-bezier(.19,1,.22,1) 350ms both`,
        '& .trace': { animation: `${trace} 1300ms ease-out 560ms both` },
        '& .orbit': { transformOrigin: '100px 100px', animation: `${spin} 42s linear infinite` },
      } : {},
    }}>
      <g fill="none" stroke="currentColor">
        <circle cx="100" cy="100" r="76" strokeDasharray="480" className="trace" />
        <circle cx="100" cy="100" r="84" opacity=".5" strokeWidth=".6" />
        <circle cx="100" cy="100" r="80" strokeDasharray="1 4.027" strokeWidth="3" />
      </g>
      <g className="orbit">
        {Array.from({ length: 12 }, (_, i) => (
          <g key={i} transform={`rotate(${i * 30} 100 100)`}>
            <path d="M100 10L104 20L100 30L96 20Z" fill={i % 3 ? gold.bright : chrome.text} />
            {i % 3 === 0 && <path d="M89 17L100 3L111 17" stroke="currentColor" fill="none" />}
          </g>
        ))}
      </g>
    </Box>
  );
}
