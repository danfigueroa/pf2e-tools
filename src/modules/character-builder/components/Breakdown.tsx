import { useState, type ReactNode } from 'react';
import { Box, ButtonBase, Popover, type SxProps, type Theme } from '@mui/material';
import { chrome, gold, green } from '../../../theme';
import { tr } from '../../../i18n';
import type { BreakdownPart } from '../engine/types';
import { signed } from './uiTokens';

/** A conta de um número (as `parts` do motor), no balão verde da moldura. */
export function BreakdownPopover({ anchor, onClose, title, parts, note }: {
  anchor: HTMLElement | null;
  onClose: () => void;
  title: ReactNode;
  parts: BreakdownPart[];
  note?: ReactNode;
}) {
  return (
    <Popover open={!!anchor} anchorEl={anchor} onClose={onClose} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      transformOrigin={{ vertical: 'top', horizontal: 'center' }}
      slotProps={{ paper: { sx: { bgcolor: green.deepest, color: chrome.text, border: `1px solid ${gold.main}`, borderRadius: '6px', p: 1.5, maxWidth: 320 } } }}>
      <Box sx={{ fontWeight: 700, mb: 0.75 }}>{title}</Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '3px 16px', color: chrome.textSoft, fontSize: 13 }}>
        {parts.map((p, i) => (
          <Box key={i} sx={{ display: 'contents' }}>
            <span>{p.label}</span>
            <Box component="b" sx={{ color: chrome.text, fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}>{signed(p.value)}</Box>
          </Box>
        ))}
      </Box>
      {note && <Box sx={{ mt: 0.75, fontSize: 12, color: chrome.textSoft }}>{note}</Box>}
    </Popover>
  );
}

/**
 * Um número que abre a conta ao toque (no celular não há hover: `title` não serve). Sem `parts`, é só o número.
 * Use fora de linhas clicáveis (botão dentro de botão).
 */
export function Breakdown({ value, label, parts, note, sx }: {
  value: ReactNode;
  /** O nome do número, no título do balão e no rótulo acessível ("Atletismo"). */
  label: string;
  parts: BreakdownPart[];
  note?: ReactNode;
  sx?: SxProps<Theme>;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  if (!parts.length) return <Box component="b" sx={sx}>{value}</Box>;
  return (
    <>
      <ButtonBase onClick={(e) => { e.stopPropagation(); setAnchor(e.currentTarget); }} data-view=""
        aria-label={tr(`${label} ${String(value)}, ver a conta`, `${label} ${String(value)}, see the math`)}
        sx={[{ font: 'inherit', fontWeight: 700, color: 'inherit', borderRadius: '4px', px: '2px', textDecoration: 'underline dotted', textUnderlineOffset: '3px',
          textDecorationThickness: '1px', fontVariantNumeric: 'tabular-nums',
          // Alvo de toque ≥ 40 px sem mexer na linha da tabela: a área de clique cresce por um pseudo-elemento invisível.
          '@media (pointer: coarse)': { position: 'relative', '&::after': { content: '""', position: 'absolute', inset: '-9px -10px' } } },
          ...(Array.isArray(sx) ? sx : sx ? [sx] : [])]}>{value}</ButtonBase>
      <BreakdownPopover anchor={anchor} onClose={() => setAnchor(null)} title={`${label} ${String(value)}`} parts={parts} note={note} />
    </>
  );
}
