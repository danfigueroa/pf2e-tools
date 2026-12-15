import { Box } from '@mui/material';
import { chrome, gold, green } from '../../../theme';
import type { ReactNode } from 'react';

/** Moldura heráldica do retrato. A imagem e a ação continuam a cargo de HeroPortrait. */
export function IdentityCrest({ children }: { children: ReactNode }) {
  return <Box sx={{
    position: 'relative', display: 'grid', placeItems: 'center', width: 150, height: 126, flex: 'none',
    '& > svg': { position: 'absolute', pointerEvents: 'none', overflow: 'visible' },
    '& .orbit': { transformOrigin: '75px 63px' },
    '@media (prefers-reduced-motion: no-preference)': {
      '& .orbit': { transition: 'transform 900ms cubic-bezier(.2,.7,.25,1)' },
      '& .wing': { transition: 'transform 430ms ease-out' },
      '&:hover .orbit, &:focus-within .orbit': { transform: 'rotate(90deg)' },
      '&:hover .wing, &:focus-within .wing': { transform: 'translate(-5px,-4px)' },
    },
  }}>
    <svg aria-hidden="true" width="150" height="126" viewBox="0 0 150 126" fill="none">
      <circle cx="75" cy="63" r="56" fill={green.deepest} stroke={gold.main}/>
      <g className="orbit" stroke={gold.bright}>
        <circle cx="75" cy="63" r="49" strokeDasharray="1 4"/>
        {Array.from({ length: 8 }, (_, i) => <path key={i} transform={`rotate(${i*45} 75 63)`} d="M75 4l4 7-4 6-4-6Z" fill={i%2 ? green.main : gold.bright}/>)}
      </g>
      {[1,-1].map(d => <g key={d} transform={`translate(75 0) scale(${d} 1) translate(-75 0)`}>
        <g className="wing" stroke={gold.bright} fill={green.main}>
          <path d="M29 78Q6 64 2 29L28 48Q20 58 29 78Z"/>
          <path d="M25 66 10 47 25 56M29 78 15 65 25 68"/>
          <path d="M13 85 Q14 93 19 94Q14 95 13 103Q12 95 7 94Q12 93 13 85Z" fill={chrome.text} stroke="none"/>
        </g>
      </g>)}
      <path d="M75 0 79 10 90 12 79 15 75 25 71 15 60 12 71 10Z" fill={chrome.text}/>
    </svg>
    <Box sx={{ position: 'relative', display: 'flex' }}>{children}</Box>
  </Box>;
}
