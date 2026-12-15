import { useId } from 'react';
import { keyframes } from '@emotion/react';
import { Box } from '@mui/material';
import { chrome, gold, green, onFrame } from '../theme';
import { useArmed, useReducedMotion } from '../motion/motion';

const flight = keyframes`
  0% { transform: translate(0, 0); }
  48% { transform: translate(22px, -10px); }
  100% { transform: translate(56px, -15px); }
`;

const glint = keyframes`
  0%, 100% { opacity: .35; }
  50% { opacity: 1; }
`;

// Uma gravura em camadas. Os pinheiros e as torres compartilham os mesmos
// moldes, com variações determinísticas para a paisagem ficar estável.
const pines = Array.from({ length: 55 }, (_, i) => {
  const x = i * 19;
  const slope = Math.abs(x - 544) / 500;
  const y = 494 - slope * 192 + Math.sin(x / 47) * 8;
  const height = (0.24 + slope * slope * 0.76) * (0.45 + ((i * 13) % 23) / 24);
  if (x > 510 && x < 820) return null;
  return `translate(${x} ${y}) scale(${height})`;
});

const meteor = keyframes`
  0% { opacity: 0; transform: translate(158px,-85px); }
  40% { opacity: 1; }
  100% { opacity: 0; transform: translate(-145px,78px); }
`;
const moonlight = keyframes`
  0% { opacity: 0; transform: scale(.7); }
  34% { opacity: .95; }
  100% { opacity: 0; transform: scale(1.65); }
`;

export function Landscape({ rollCount = 0, compact = false }: { rollCount?: number; compact?: boolean }) {
  const id = useId();
  const armed = useArmed();
  const reduced = useReducedMotion();
  const ref = (name: string) => `url(#${id}-${name})`;
  return (
    <Box aria-hidden sx={{
      position: 'absolute', pointerEvents: 'none', bottom: 0,
      ...(compact ? {
        top: 0, right: 0, width: '54%', maxWidth: 390, maxHeight: 230,
        '@container (max-width: 465px)': { opacity: .42, maxHeight: 190 },
        maskImage: 'linear-gradient(90deg, transparent, rgba(0,0,0,.2) 32%, black 74%)',
      } : {
        height: { xs: 300, sm: 365, md: '100%' }, width: { xs: '100%', md: '72%' },
        maxWidth: { xs: 600, sm: 730, md: 820, lg: 899 },
        left: { xs: '50%', md: '67%' }, transform: 'translateX(-50%)',
        '@media (min-width:1450px)': { left: 'calc(50% + 246px)' },
        maskImage: { xs: 'linear-gradient(transparent, black 25%)', md: 'linear-gradient(90deg, transparent 5%, black 39%, black 86%, transparent)' },
        '@media (min-width:461px) and (max-width:899px)': {
          maskImage: 'linear-gradient(90deg, transparent, black 22%, black 78%, transparent), linear-gradient(transparent, black 25%)',
          maskComposite: 'intersect',
        },
      }),
      '& svg': { width: '100%', height: '100%', display: 'block' },
      ...(armed && !reduced && {
        '& .meteor': { animation: `${meteor} 960ms ease-out both` },
        '& .halo': { animation: `${moonlight} 1200ms ease-out 630ms both`, transformOrigin: '557px 224px' },
        '& .star': { animation: `${glint} 2.4s ease-in-out 2` },
        '& .birds': { animation: `${flight} 4.8s ease-out forwards` },
      }),
    }}>
      <svg viewBox="0 0 1000 500" preserveAspectRatio={compact ? 'xMidYMid slice' : 'xMidYMax slice'}>
        <defs>
          <radialGradient id={`${id}-sky`} cx="60%" cy="60%" r="56%">
            <stop stopColor={gold.bright} />
            <stop offset=".34" stopColor={green.light} />
            <stop offset=".74" stopColor={green.mid} />
            <stop offset="1" stopColor={green.main} />
          </radialGradient>
          <linearGradient id={`${id}-sun`} x2="0" y2="1">
            <stop stopColor={onFrame.paper} /><stop offset="1" stopColor={gold.bright} />
          </linearGradient>
          <linearGradient id={`${id}-mist`} x2="0" y2="1">
            <stop stopColor={green.mid} /><stop offset="1" stopColor={chrome.textSoft} />
          </linearGradient>
          <path id={`${id}-fir`} d="M0 -151 L-5 -123 -2 -125 -12 -102 -6 -105 -17 -85 -9 -88 -24 -60 -13 -64 -29 -37 -17 -40 -35 -13 -3 -20 -2 0 2 0 3 -20 32 -15 18 -41 28 -36 11 -66 21 -62 9 -91 17 -85 6 -108 11 -103 3 -127 6 -123Z" />
          <g id={`${id}-spire`}>
            <path d="M-13 0V-69L-16 -74V-85H16V-74L13 -69V0Z" />
            <path d="M-18 -84L-10 -96 0 -142 10 -96 18 -84Z" />
            <path d="M0 -142L-10 -96 -18 -84H-7Z M-13 -69H-7V0H-13Z" fill={green.light} opacity=".52" />
            <path d="M-8 -65v9m7 -9v9m-7 15v5" stroke={gold.bright} strokeWidth="2.6" />
          </g>
          <path id={`${id}-star`} d="M0 -8 1 -1 6 0 1 1 0 8 -1 1 -6 0 -1 -1Z" />
        </defs>
        <path fill={ref('sky')} d="M0 0H1000V500H0Z" />
        <g fill="none" stroke={gold.bright}>
          {[127, 135, 183].map(r => <circle key={r} cx="557" cy="224" r={r} opacity={r === 135 ? .6 : .3} />)}
          <circle cx="557" cy="224" r="142" strokeDasharray="1 7" strokeWidth="4" opacity=".55" />
          <path d="M557 13V99 M549 41l8 -14 8 14 -8 14Z" />
        </g>
        <circle cx="557" cy="224" r="111" fill={ref('sun')} />
        {armed && !reduced && (
          <g key={rollCount} fill={onFrame.paper}>
            {[[470,86],[670,60],[760,144]].map(([x,y],i) => (
              <g key={x} transform={`translate(${x} ${y})`}>
                <g className="meteor" style={{ animationDelay: `${i * 165}ms` }}>
                  <path d="M0 -2L106 -57 1 2Z" opacity=".62" />
                  <use href={`#${id}-star`} />
                </g>
              </g>
            ))}
            <g className="halo" fill="none" stroke={chrome.text}>
              <circle cx="557" cy="224" r="128" strokeWidth="2" />
              <circle cx="557" cy="224" r="139" strokeWidth="12" strokeDasharray="1 7" />
            </g>
          </g>
        )}
        <g fill={onFrame.paper}>
          {[[240,125],[338,66],[411,139],[716,92],[775,153],[915,43],[309,210],[465,41],[826,62]].map(([x,y],i) =>
            <use key={x} href={`#${id}-star`} transform={`translate(${x} ${y}) scale(${i % 2 ? 1 : .65})`}
              className="star" style={{ animationDelay: `${i * -0.5}s` }} />)}
        </g>
        <path fill={onFrame.paper} opacity=".38" d="M310 193l101 -4 30 -7 16 2 30 -1 20 6 53 3Z M627 209l78 -9 31 5 133 3Z M395 231l88 -7 16 2 99 5Z" />
        <path fill={ref('mist')} d="M0 280L145 148 234 235 319 172 346 217 359 214 408 267 456 247 520 294 691 216 721 244 805 146 823 175 844 160 953 265 1000 198V440H0Z" />
        <path fill={chrome.textSoft} opacity=".57" d="M275 209l44 -37 -3 27 -11 3 -14 23 2 -20Z M736 226l69 -80 -21 56 -6 -6 -33 49 13 -36Z M806 191l38 -31 17 18 -16 -7 -21 26 5 -15Z" />
        <path fill={green.mid} d="M0 190L100 212 238 316 334 248 367 272 393 260 457 321 566 334 721 264 737 273 794 223 855 277 1000 140V500H0Z" />
        <path fill={green.light} d="M240 316l94 -68 -22 33 1 15 -47 39Z M684 324l110 -101 -25 45 2 10 -73 61Z" />
        <g fill={green.deepest}>
          <path d="M492 319V238H531V201H570V232H592V177H620V221H656V257H686V319Z" />
          <use href={`#${id}-spire`} transform="translate(559 266) scale(.95 1.17)" />
          <path d="M559 101V72" stroke={green.deepest} strokeWidth="2" />
          <path fill={gold.bright} d="M560 72q14 -6 25 0t22 -1q-9 11 -20 10t-27 4Z" />
          {[[518,267,.61],[600,250,.85],[622,281,.57],[651,279,.8],[480,310,.57],[534,304,.52],[677,306,.47]].map(([x,y,k]) =>
            <use key={x} href={`#${id}-spire`} transform={`translate(${x} ${y}) scale(${k})`} />)}
          <path fill={green.main} d="M483 313V266H544V248H607V279H670V313Z" />
          <path d="M484 263H546V245H609V276H670" stroke={green.main} strokeWidth="10" strokeDasharray="6 5" fill="none" />
          <path d="M554 270v-13m10 13v-13m10 13v-13m10 13v-13m10 13v-13m-90 35v-8m8 8v-8m11 8v-8m111 12v-7m12 7v-7" stroke={gold.bright} strokeWidth="3" />
          <path d="M543 321v-46h62v46Z" />
          <path d="M565 317v-17q0 -10 9 -13 9 3 9 13v17Z" fill={ref('sun')} />
          <path d="M245 500L333 414 425 375 452 325 502 299 552 315 586 310 639 296 699 307 724 339 870 389 1000 401V500Z" />
          <path fill={green.mid} d="M333 414l92 -39 27 -50 50 -26 -20 27 -15 8 -36 62 4 -18Z M484 410l27 -70 32 -19 -25 34 3 10Z M648 300l51 7 25 32 -40 -22Z" />
          <path fill={gold.bright} d="M566 314 Q518 332 566 339 T584 371 Q480 401 546 417 L691 500H772L569 413Q524 400 598 376T569 335Q533 331 582 314Z" />
          <path className="birds" d="M375 168q10 -1 16 5 2 -9 15 -13 -10 6 -14 18Z M416 146q6 0 10 3 4 -7 11 -7 -7 4 -10 12Z M411 183q6 -1 9 2 4 -5 10 -5l-10 9Z" />
        </g>
        <g fill={chrome.hero}>
          <path d="M0 307Q201 317 396 423L630 500H0Z M797 500L816 378 1000 294V500Z" />
          {pines.map(transform => transform && <use key={transform} href={`#${id}-fir`} transform={transform} />)}
          <path d="M0 406Q323 390 579 484L657 500H0Z M790 500L850 428 1000 386V500Z" />
        </g>
      </svg>
    </Box>
  );
}
