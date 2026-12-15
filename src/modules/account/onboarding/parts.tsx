import type { ReactNode } from 'react';
import { keyframes } from '@emotion/react';
import { Box, type SxProps, type Theme } from '@mui/material';
import { chrome, displayFont, gold, ink, parchment, rule, status } from '../../../theme';

// Peças das cenas copiadas da aparência das telas de verdade, em tamanho de miniatura. Só a aparência:
// os componentes reais puxariam serviços, rede e chunks pesados para a tela de entrada.

/** O `Card` do tema: papel, filete e o raio de 6 px. */
export const MiniCard = ({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) => (
  <Box sx={[{ bgcolor: parchment.paper, border: `1px solid ${rule}`, borderRadius: '6px', minWidth: 0 }, ...(Array.isArray(sx) ? sx : [sx])]}>
    {children}
  </Box>
);

/** Título de página das ferramentas ("INICIATIVA"): Cinzel com o filete dourado embaixo. */
export const PageTitle = ({ children }: { children: ReactNode }) => (
  <Box sx={{ display: 'inline-block', fontFamily: displayFont, fontWeight: 700, fontSize: '0.95rem', color: ink.primary, pb: 0.4, borderBottom: `2px solid ${gold.main}` }}>
    {children}
  </Box>
);

/** Rótulo pequeno em versalete ("SALVAGUARDAS", "CAMPAIGN SHEETS"). */
export const Kicker = ({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) => (
  <Box sx={[{ fontFamily: displayFont, fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.08em', color: ink.secondary, textTransform: 'uppercase' }, ...(Array.isArray(sx) ? sx : [sx])]}>
    {children}
  </Box>
);

/** Retrato redondo com o anel verde das fichas; sem imagem, as iniciais sobre a cor do personagem. */
export const Portrait = ({ text, color, size = 36, ring = status.success }: { text: string; color: string; size?: number; ring?: string }) => (
  <Box
    aria-hidden
    sx={{
      width: size,
      height: size,
      flex: '0 0 auto',
      borderRadius: '50%',
      display: 'grid',
      placeItems: 'center',
      backgroundColor: color,
      color: chrome.onAccent,
      fontWeight: 700,
      fontSize: size * 0.36,
      border: `${size >= 40 ? 3 : 2}px solid ${ring}`,
    }}
  >
    {text}
  </Box>
);

const tapRing = keyframes`
  0% { transform: translate(-50%, -50%) scale(0.3); opacity: 0.9; }
  70% { opacity: 0.5; }
  100% { transform: translate(-50%, -50%) scale(1.4); opacity: 0; }
`;

/**
 * O toque de quem usa a tela, sobre o botão que a cena aperta. Fica dentro do elemento (que precisa de
 * `position: relative`); `id` muda a cada toque para o anel nascer de novo.
 */
export const Tap = ({ id, top = '50%', left = '50%' }: { id: string | number; top?: string; left?: string }) => (
  <Box
    key={id}
    aria-hidden
    sx={{
      position: 'absolute',
      top,
      left,
      width: 34,
      height: 34,
      borderRadius: '50%',
      border: `2px solid ${gold.bright}`,
      backgroundColor: `${gold.bright}33`,
      pointerEvents: 'none',
      opacity: 0,
      animation: `${tapRing} 650ms ease-out`,
      zIndex: 3,
    }}
  />
);

const sweep = keyframes`
  from { transform: translateX(-110%); }
  to { transform: translateX(110%); }
`;

/** Reflexo curto no elemento que acabou de receber o resultado. */
export function Glint() {
  return <Box component="span" aria-hidden sx={{
    position: 'absolute', inset: 0, pointerEvents: 'none', transform: 'translateX(110%)',
    background: `linear-gradient(115deg, transparent 32%, ${gold.bright}66 49%, transparent 64%)`,
    animation: `${sweep} 840ms 160ms ease-out both`,
  }} />;
}
