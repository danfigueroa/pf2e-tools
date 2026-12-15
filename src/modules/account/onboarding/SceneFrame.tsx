import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Box } from '@mui/material';
import { chrome, gold, green, parchment } from '../../../theme';

/** Largura em que as cenas são desenhadas; acima dela a cena é ampliada, não esticada. */
const DESIGN_W = 560;
/** Altura do palco a partir do `sm` (no `xs`, 248). */
const DESIGN_H = 260;
const MAX_SCALE = 1.75;

/** Fator de ampliação: 1 até a largura de projeto; acima, a cena cresce inteira, como uma imagem. */
const useStageScale = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width;
      setScale(w > DESIGN_W ? Math.min(MAX_SCALE, w / DESIGN_W) : 1);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, scale };
};

/**
 * A "janela" de app onde cada cena é desenhada. `tabbed`: a partir do `lg` a barra de título dá lugar às
 * abas da vitrine (desenhadas fora daqui), e a janela perde os cantos de cima para encostar nelas.
 */
export const SceneFrame = ({ label, dark = false, tabbed = false, footer, children }: { label: string; dark?: boolean; tabbed?: boolean; footer?: ReactNode; children: ReactNode }) => {
  const { ref, scale } = useStageScale();
  return (
    <Box
      sx={{
        width: '100%',
        borderRadius: tabbed ? { xs: 2.5, lg: '0 0 14px 14px' } : 2.5,
        overflow: 'hidden',
        border: `1px solid ${gold.main}55`,
        borderTop: tabbed ? { lg: 'none' } : undefined,
        boxShadow: `0 32px 64px -28px #000000B3, 0 0 0 1px ${green.deepest}`,
        backgroundColor: dark ? chrome.raised : parchment.paper,
      }}
    >
      <Box
        aria-hidden
        sx={{
          display: tabbed ? { xs: 'flex', lg: 'none' } : 'flex',
          alignItems: 'center',
          gap: 0.75,
          px: 1.5,
          height: 28,
          backgroundColor: green.deepest,
          borderBottom: `1px solid ${gold.main}44`,
        }}
      >
        <Box sx={{ width: 7, height: 7, transform: 'rotate(45deg)', border: `1px solid ${gold.bright}` }} />
        <Box sx={{ ml: 0.5, fontSize: '0.75rem', color: chrome.textSoft }}>{label}</Box>
      </Box>
      <Box ref={ref} sx={{ position: 'relative', height: scale > 1 ? DESIGN_H * scale : { xs: 248, sm: DESIGN_H }, overflow: 'hidden' }}>
        {scale > 1 ? (
          <Box sx={{ position: 'absolute', top: 0, left: 0, width: DESIGN_W, height: DESIGN_H, transform: `scale(${scale})`, transformOrigin: '0 0' }}>
            {children}
          </Box>
        ) : children}
      </Box>
      {footer}
    </Box>
  );
};

/** Círculo com iniciais — token, avatar de quem rolou. */
export const Initials = ({ text, color, size = 28 }: { text: string; color: string; size?: number }) => (
  <Box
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
      fontSize: size * 0.4,
      boxShadow: `0 0 0 2px ${parchment.paper}`,
    }}
  >
    {text}
  </Box>
);
