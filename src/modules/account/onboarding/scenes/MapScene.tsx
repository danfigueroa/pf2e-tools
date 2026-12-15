import { useId, type CSSProperties } from 'react';
import { keyframes } from '@emotion/react';
import { Box } from '@mui/material';
import { BackHand as MoveIcon, RadioButtonChecked as AreaIcon, Straighten as RulerIcon } from '@mui/icons-material';
import { DRAW_COLORS, MAGUS_COLOR, MAP_BACKDROP, TOKEN_NPC, TOKEN_PC, chrome, gold, green, mapChrome, onFrame, status } from '../../../../theme';
import { tr } from '../../../../i18n';
import { hpColor } from '../hp';

// A barra de ferramentas, o painel de Turnos e os tokens do Mapa de Combate (anel na cor do lado, a barra
// de PV com os números em cima e o nome embaixo). Tudo em quadrados de 5 pés, como o mapa de verdade.
const COLS = 12;
const ROWS = 7;
const FIRE = DRAW_COLORS.find((c) => c.id === 'fire')!.hex;
// Parado → a Seraphine mede o caminho → o token anda 3 quadrados → explosão de 10 pés → ping no goblin.
const TOOL = ['move', 'ruler', 'move', 'area', 'move'] as const;

// Explosão de 10 pés num cruzamento do grid: 4×4 sem os cantos (12 quadrados, o molde do livro).
const BURST = Array.from({ length: 16 }, (_, i) => ({ x: 7 + (i % 4), y: 1 + Math.floor(i / 4) }))
  .filter(({ x, y }) => !((x === 7 || x === 10) && (y === 1 || y === 4)));
// Lajes do piso: um tom por quadrado, sempre o mesmo (sem aleatório, para não piscar a cada render).
const SLABS = Array.from({ length: COLS * ROWS }, (_, i) => ({ x: i % COLS, y: Math.floor(i / COLS), o: ((i * 37) % 7) / 60 }));

const ping = keyframes`
  0% { transform: scale(0.2); opacity: 1; }
  100% { transform: scale(1.8); opacity: 0; }
`;
const fadeIn = keyframes`
  0% { opacity: 0; }
  100% { opacity: 1; }
`;

const stream = keyframes`
  to { stroke-dashoffset: -2; }
`;
const route = keyframes`
  from { stroke-dashoffset: 3; }
  to { stroke-dashoffset: 0; }
`;
const light = keyframes`
  from { opacity: .58; transform: scale(.78); }
  to { opacity: 1; transform: scale(1.14); }
`;
const flare = keyframes`
  from { opacity: 1; transform: translate(0,0) scale(1); }
  to { opacity: 0; transform: translate(var(--dx),var(--dy)) scale(.3); }
`;

function Bridge() {
  const id = useId();
  return (
    <>
      <defs>
        <linearGradient id={`${id}-water`}>
          <stop stopColor={green.deepest} /><stop offset=".5" stopColor={TOKEN_PC} stopOpacity=".68" /><stop offset="1" stopColor={green.deepest} />
        </linearGradient>
        <radialGradient id={`${id}-flame`}>
          <stop stopColor={onFrame.paper} /><stop offset=".12" stopColor={gold.bright} />
          <stop offset=".36" stopColor={FIRE} stopOpacity=".48" /><stop offset="1" stopColor={FIRE} stopOpacity="0" />
        </radialGradient>
        <pattern id={`${id}-stone`} width="2" height="1" patternUnits="userSpaceOnUse">
          <rect width="2" height="1" fill={chrome.line} />
          <path d="M0 .02H2M0 .5H2M.4 0V.5M1.4 0V.5M.8 .5V1M1.8 .5V1" stroke={green.deepest} strokeWidth=".035" />
          <path d="M0 .06H2M0 .54H2" stroke={chrome.label} strokeOpacity=".38" strokeWidth=".025" />
        </pattern>
      </defs>
      <rect width="12" height="7" fill={`url(#${id}-stone)`} />
      <g stroke={gold.bright} strokeWidth=".025" opacity=".46" fill="none">
        {[1.35,1.55,1.65].map(r => <circle key={r} cx="9" cy="3" r={r} />)}
        <path d="M9 1.45 10.34 3.78H7.66ZM9 4.55 7.66 2.22H10.34Z" />
      </g>
      <path fill={`url(#${id}-water)`} d="M4 0H8L7.4 1.6 7.8 4 7.4 5.1 8 7H4L4.6 5 4.1 2Z" />
      {Array.from({ length: 14 }, (_, i) => {
        const x = 4.6 + i*.2;
        return <path key={i} d={`M${x} 0q-.45 1.5 0 3t0 4`} stroke={chrome.textSoft} strokeWidth=".04" fill="none"
          strokeDasharray=".35 1.65" opacity=".36" className="stream" style={{ animationDelay: `${-i*.39}s` }} />;
      })}
      {Array.from({ length: 14 }, (_, i) => (
        <rect key={i} x={3.92+i*.31} y={2.49+i%3*.03} width=".3" height="1.96" rx=".05"
          stroke={green.deepest} strokeWidth=".03" fill={i%3 ? gold.main : gold.bright} fillOpacity=".64" />
      ))}
      {[2.48,4.5].map(y => <path key={y} d={`M3.8 ${y}H8.3`} stroke={gold.bright} strokeWidth=".065" />)}
      {[[4.15,2.35],[4.15,4.65],[7.8,4.65],[7.8,2.35],[11.4,1.65],[1.1,5.75]].map(([x,y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <rect x="-.26" y="-.26" width=".52" height=".52" rx=".06" fill={green.deepest} stroke={gold.main} strokeWidth=".04" />
          <circle r=".19" fill={FIRE} stroke={gold.bright} strokeWidth=".04" />
          <circle className="flame" r="1.03" fill={`url(#${id}-flame)`} style={{ animationDelay: `${-x}s` }} />
        </g>
      ))}
    </>
  );
}

interface TokenProps { x: number; y: number; ring: string; text: string; name: string; hp: [number, number]; active?: boolean; glide?: boolean }

const Token = ({ x, y, ring, text, name, hp: [cur, max], active = false, glide = false }: TokenProps) => (
  <g style={{ transform: `translate(${x}px, ${y}px)`, transition: glide ? 'transform 700ms cubic-bezier(.3,.7,.2,1)' : undefined }}>
    <rect x={0.08} y={-0.24} width={0.84} height={0.2} rx={0.1} fill={mapChrome.track} stroke={mapChrome.outline} strokeWidth={0.02} />
    <rect x={0.09} y={-0.23} width={0.82 * (cur / max)} height={0.18} rx={0.09} fill={hpColor(cur, max)} style={{ transition: 'width 500ms ease-out' }} />
    <text x={0.5} y={-0.095} textAnchor="middle" fontSize={0.19} fontWeight={700} fill={mapChrome.text} stroke={mapChrome.outline} strokeWidth={0.03} paintOrder="stroke">{cur}/{max}</text>
    {active && <circle cx={0.5} cy={0.5} r={0.5} fill={gold.bright} opacity={0.35} />}
    <circle cx={0.5} cy={0.5} r={0.4} fill={MAP_BACKDROP} stroke={active ? gold.bright : ring} strokeWidth={0.08} />
    <text x={0.5} y={0.61} textAnchor="middle" fontSize={0.3} fontWeight={700} fill={onFrame.page}>{text}</text>
    <rect x={0.5 - name.length * 0.055 - 0.08} y={0.9} width={name.length * 0.11 + 0.16} height={0.24} rx={0.05} fill={mapChrome.label} fillOpacity={0.8} />
    <text x={0.5} y={1.07} textAnchor="middle" fontSize={0.21} fontWeight={600} fill={mapChrome.text}>{name}</text>
  </g>
);

const TOOLS = [
  { id: 'move', label: tr('Mover', 'Move'), Icon: MoveIcon },
  { id: 'ruler', label: tr('Régua', 'Ruler'), Icon: RulerIcon },
  { id: 'area', label: tr('Área', 'Area'), Icon: AreaIcon },
] as const;
const TURN_ORDER = ['Seraphine', tr('Goblin', 'Goblin'), 'Bruma', tr('Arqueiro', 'Archer')];

export const MapScene = ({ step }: { step: number }) => {
  const moved = step >= 2;
  const tool = TOOL[step];

  return (
    <Box sx={{ position: 'absolute', inset: 0, backgroundColor: MAP_BACKDROP,
      '& .stream': { animation: `${stream} 2.8s linear infinite` },
      '& .flame': { animation: `${light} 850ms ease-in-out infinite alternate` },
      '& .burst': { animation: `${fadeIn} 350ms ease-out both` },
      '& .spark': { animation: `${flare} 900ms ease-out forwards`, transformBox: 'fill-box', transformOrigin: 'center', opacity: 0 },
      '& .ping': { animation: `${ping} 760ms ease-out 2`, transformBox: 'fill-box', transformOrigin: 'center' },
      '& .path': { animation: `${route} 800ms ease-out both` },
    }}>
      <svg viewBox={`0 0 ${COLS} ${ROWS}`} width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden style={{ position: 'absolute', inset: 0 }}>
        <Bridge />
        {SLABS.map(({ x, y, o }) => <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={gold.main} fillOpacity={0.05 + o} />)}
        <g stroke={mapChrome.grid} strokeOpacity={0.45} strokeWidth={0.03}>
          {Array.from({ length: COLS + 1 }, (_, i) => <line key={`c${i}`} x1={i} y1={0} x2={i} y2={ROWS} />)}
          {Array.from({ length: ROWS + 1 }, (_, i) => <line key={`r${i}`} x1={0} y1={i} x2={COLS} y2={i} />)}
        </g>
        {step === 3 && (
          <g>
            {BURST.map(({ x, y }) => (
              <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} className="burst" style={{ animationDelay: Math.abs(x-8.5)+Math.abs(y-2.5)>1 ? '230ms' : '0s' }} fill={FIRE} fillOpacity={0.45} stroke={FIRE} strokeOpacity={0.6} strokeWidth={0.03} />
            ))}
            <circle cx={9} cy={3} r={1.1} stroke={gold.bright} strokeWidth=".05" fill="none" className="ping" />
            {Array.from({ length: 26 }, (_, i) => {
              const angle = i*Math.PI/13;
              const distance = 1.45+i%4*.36;
              return <circle className="spark" cx="9" cy="3" key={i} r=".065" fill={i%2 ? gold.bright : onFrame.paper}
                style={{ '--dx': `${Math.sin(angle)*distance}px`, '--dy': `${Math.cos(angle)*distance}px`, animationDelay: `${i%5*75}ms` } as CSSProperties} />;
            })}
            <circle cx={9} cy={3} r={0.09} fill={FIRE} />
          </g>
        )}

        {step === 1 && (
          <g className="burst">
            <line x1={3.5} y1={3.5} x2={6.5} y2={3.5} stroke={gold.bright} strokeWidth={0.07} strokeDasharray="3" className="path" />
            <circle cx={6.5} cy={3.5} r={0.42} fill="none" stroke={gold.bright} strokeWidth={0.05} strokeDasharray="0.15 0.1" />
          </g>
        )}

        <Token x={8} y={2.35} ring={TOKEN_NPC} text="GG" name={tr('Goblin', 'Goblin')} hp={step >= 4 ? [5, 18] : [11, 18]} />
        <Token x={9} y={3.35} ring={TOKEN_NPC} text="GA" name={tr('Arqueiro', 'Archer')} hp={[14, 16]} />
        <Token x={3} y={4.8} ring={MAGUS_COLOR} text="BR" name="Bruma" hp={[61, 85]} />
        <Token x={moved ? 6 : 3} y={3} ring={TOKEN_PC} text="SE" name="Seraphine" hp={[78, 92]} active glide />

        {step === 4 && (
          <circle cx={8.5} cy={2.85} r={0.7} fill="none" stroke={gold.bright} strokeWidth={0.08}
            className="ping" />
        )}
      </svg>

      <Box sx={{ position: 'absolute', left: 6, right: 6, top: 6, display: 'flex', gap: 0.5, p: 0.5, borderRadius: 1, bgcolor: green.main, borderBottom: `2px solid ${gold.main}` }}>
        {TOOLS.map(({ id, label, Icon }) => {
          const on = tool === id;
          return (
            <Box key={id} sx={{
              display: 'flex', alignItems: 'center', gap: 0.5, px: 1, py: 0.35, borderRadius: '4px', fontSize: '0.64rem', fontWeight: 700,
              letterSpacing: '0.04em', textTransform: 'uppercase', whiteSpace: 'nowrap',
              bgcolor: on ? gold.bright : 'transparent', color: on ? green.deepest : onFrame.page,
              border: `1px solid ${on ? gold.bright : `${onFrame.page}33`}`, transition: 'background-color 200ms, color 200ms',
            }}>
              <Icon sx={{ fontSize: 13 }} />{label}
            </Box>
          );
        })}
      </Box>

      <Box sx={{ display: { xs: 'none', sm: 'block' }, position: 'absolute', left: 6, top: 44, width: 112, bgcolor: green.main, color: onFrame.page, borderTop: `2px solid ${gold.main}` }}>
        <Box sx={{ px: 1, fontFamily: '"Cinzel", Georgia, serif', fontSize: '0.58rem', fontWeight: 700, letterSpacing: '0.12em', lineHeight: 2, color: gold.bright, textTransform: 'uppercase' }}>
          {tr('Turnos', 'Turns')}
        </Box>
        {TURN_ORDER.map((name, i) => (
          <Box key={name} sx={{ display: 'flex', alignItems: 'center', gap: 0.5, px: 0.75, py: 0.15, fontSize: '0.66rem', borderLeft: `3px solid ${i === 0 ? gold.bright : 'transparent'}`, bgcolor: i === 0 ? green.mid : 'transparent', fontWeight: i === 0 ? 700 : 400 }}>
            <Box component="span" sx={{ width: 10, textAlign: 'right', color: gold.bright }}>{i + 1}</Box>
            <Box component="span" sx={{ width: 5, height: 5, borderRadius: '50%', bgcolor: i % 2 ? TOKEN_NPC : status.success }} />
            {name}
          </Box>
        ))}
      </Box>

      {(step === 1 || step === 3) && (
        <Box
          key={step}
          sx={{
            position: 'absolute', left: '50%', bottom: 10, transform: 'translateX(-50%)', px: 1.25, py: 0.5, borderRadius: 1,
            fontSize: '0.72rem', fontWeight: 700, whiteSpace: 'nowrap', color: mapChrome.text, backgroundColor: mapChrome.label,
            border: `1px solid ${step === 3 ? FIRE : gold.main}`, animation: `${fadeIn} 200ms ease-out`,
          }}
        >
          {step === 1
            ? tr('15 ft · 4,5 m · 1 ação', '15 ft · 1 action')
            : tr('Explosão 10 ft · 2 criaturas', 'Burst 10 ft · 2 creatures')}
        </Box>
      )}
    </Box>
  );
};
