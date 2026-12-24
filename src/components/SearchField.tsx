import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { Box, ButtonBase, InputBase, type SxProps, type Theme } from '@mui/material';
import { Close as ClearIcon, Search as SearchIcon } from '@mui/icons-material';
import { greenInk, ink, parchment, rule } from '../theme';
import { tr } from '../i18n';

/**
 * O campo de busca do site. A barra inteira é um `label`: clicar no ícone ou na margem já foca. Com foco, borda verde
 * grossa, halo, lupa verde e cursor grosso dizem que dá para digitar; com texto, a borda segue verde e o × limpa.
 */
export function SearchField({ value, onChange, placeholder, label, height = 44, fontSize = 15, autoFocus, onKeyDown, end, sx }: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Nome acessível do campo. */
  label: string;
  height?: number;
  fontSize?: number;
  autoFocus?: boolean;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  /** À direita do texto (contagem de resultados). */
  end?: ReactNode;
  sx?: SxProps<Theme>;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <Box component="label" sx={[{
      display: 'flex', alignItems: 'center', gap: 1, height, minWidth: 0, px: 1.25, boxSizing: 'border-box', borderRadius: '10px', cursor: 'text',
      border: `1px solid ${value ? greenInk.mid : rule}`, bgcolor: parchment.paper, color: value ? greenInk.mid : ink.secondary,
      '@media (prefers-reduced-motion: no-preference)': { transition: 'border-color 120ms, box-shadow 120ms' },
      '&:hover': { borderColor: greenInk.mid },
      '&:focus-within': { borderColor: greenInk.main, boxShadow: `0 0 0 1px ${greenInk.main}, 0 0 0 4px ${greenInk.main}33`, color: greenInk.main },
      '&:focus-within input::placeholder': { opacity: 0.45 },
    }, ...(Array.isArray(sx) ? sx : [sx])]}>
      <SearchIcon aria-hidden sx={{ fontSize: 20, flex: 'none' }} />
      <InputBase inputRef={input} fullWidth autoFocus={autoFocus} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={onKeyDown} placeholder={placeholder}
        inputProps={{ 'aria-label': label, enterKeyHint: 'search' }}
        sx={{ flex: 1, minWidth: 0, fontSize, color: ink.primary, '& input': { caretColor: greenInk.main } }} />
      {end}
      {value && (
        <ButtonBase aria-label={tr('Limpar busca', 'Clear search')} onClick={(e) => { e.preventDefault(); onChange(''); input.current?.focus(); }}
          sx={{ flex: 'none', width: 30, height: 30, mr: -0.5, borderRadius: '50%', color: ink.secondary, '&:hover': { bgcolor: parchment.sunken } }}>
          <ClearIcon sx={{ fontSize: 18 }} />
        </ButtonBase>
      )}
    </Box>
  );
}
