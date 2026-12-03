// As telas de bastidor (Membros e convites, Configurações da mesa, Painel da plataforma, Base de regras) falam a língua
// da Início: título em Cinzel com uma linha de contexto, UMA faixa escura com a ação principal da tela, e o resto em
// seções sem caixa (título e filete). Listas moram num único painel de pergaminho, com linhas separadas por filete.
import type { ReactNode } from 'react';
import { Box, Button, Typography, type ButtonProps, type SxProps, type Theme } from '@mui/material';
import { chrome, displayFont, gold, green, ink, parchment, rule } from '../theme';

/** Cabeçalho da página: contexto em cima (a mesa, a plataforma), título, e as ações à direita. */
export const BackstageHeader = ({ title, context, actions }: { title: string; context?: ReactNode; actions?: ReactNode }) => (
  <Box component="header" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 2, mb: { xs: 2.5, md: 3.5 } }}>
    <Box sx={{ minWidth: 0 }}>
      {context && <Typography sx={{ fontSize: '0.875rem', color: ink.secondary }}>{context}</Typography>}
      <Typography component="h1" variant="h2" sx={{ fontWeight: 600 }}>{title}</Typography>
    </Box>
    {actions && <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>{actions}</Box>}
  </Box>
);

/** A faixa escura: o que a tela existe para fazer. Uma por página. */
export const Hero = ({ children, label, sx }: { children: ReactNode; label: string; sx?: SxProps<Theme> }) => (
  <Box
    component="section" aria-label={label}
    sx={[{ borderRadius: 3, bgcolor: chrome.hero, color: chrome.textSoft, p: { xs: 2.25, sm: 3.5 }, mb: { xs: 3.5, md: 4.5 } }, ...(Array.isArray(sx) ? sx : [sx])]}
  >
    {children}
  </Box>
);

export const HeroTitle = ({ children, id }: { children: ReactNode; id?: string }) => (
  <Typography id={id} component="h2" sx={{ fontFamily: displayFont, fontWeight: 600, fontSize: { xs: '1.375rem', sm: '1.625rem' }, lineHeight: 1.2, color: chrome.text }}>
    {children}
  </Typography>
);

/** Botões sobre a faixa: o principal é o ouro da Início; o secundário, contorno claro. */
export const HeroButton = ({ tone = 'primary', sx, ...props }: ButtonProps & { tone?: 'primary' | 'secondary' | 'danger' }) => (
  <Button
    {...props}
    variant={tone === 'primary' ? 'contained' : 'outlined'}
    sx={[
      { minHeight: 44, px: 2.25, fontWeight: 700, borderRadius: 1.5, boxShadow: 'none' },
      tone === 'primary' && { bgcolor: gold.bright, color: green.deepest, '&:hover': { bgcolor: gold.main, boxShadow: 'none' } },
      tone !== 'primary' && { color: chrome.text, borderColor: chrome.lineStrong, '&:hover': { borderColor: chrome.text, bgcolor: chrome.raised } },
      { '&.Mui-disabled': { color: chrome.textMuted, borderColor: chrome.line, bgcolor: tone === 'primary' ? chrome.raised : 'transparent' } },
      { '&:focus-visible': { outline: `2px solid ${chrome.text}`, outlineOffset: 2 } },
      ...(Array.isArray(sx) ? sx : [sx]),
    ]}
  />
);

/** Uma seção do bastidor: título com filete, uma frase de contexto opcional e a ação dela à direita. */
export const Ledger = ({ title, hint, action, children }: { title: string; hint?: ReactNode; action?: ReactNode; children: ReactNode }) => (
  <Box component="section" sx={{ mb: { xs: 3.5, md: 4.5 } }}>
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5, flexWrap: 'wrap', pb: 1, mb: hint ? 1 : 1.75, borderBottom: `1px solid ${rule}` }}>
      <Typography component="h2" variant="h3" sx={{ minWidth: 0 }}>{title}</Typography>
      {action}
    </Box>
    {hint && <Typography variant="body2" sx={{ color: ink.secondary, mb: 2, maxWidth: '68ch' }}>{hint}</Typography>}
    {children}
  </Box>
);

/** O painel de pergaminho que segura uma lista (linhas com `Row`). */
export const Panel = ({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) => (
  <Box sx={[{ borderRadius: 3, bgcolor: parchment.paper, border: `1px solid ${rule}`, overflow: 'hidden' }, ...(Array.isArray(sx) ? sx : [sx])]}>
    {children}
  </Box>
);

export const Row = ({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) => (
  <Box sx={[{ px: { xs: 1.75, sm: 2.25 }, py: 1.5, '& + &': { borderTop: `1px solid ${rule}` } }, ...(Array.isArray(sx) ? sx : [sx])]}>
    {children}
  </Box>
);

/** Iniciais de uma pessoa, para a lista ter rosto. O GM ganha o ouro. */
export const Initials = ({ name, gm }: { name: string; gm?: boolean }) => {
  const letters = name.replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
  return (
    <Box aria-hidden sx={{
      width: 40, height: 40, flexShrink: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: displayFont, fontWeight: 700, fontSize: '0.95rem',
      bgcolor: gm ? gold.bright : parchment.sunken, color: gm ? green.deepest : ink.secondary,
    }}>
      {letters}
    </Box>
  );
};

/** Número com rótulo, sem caixa (sobre o pergaminho). */
export const Figure = ({ value, label, hint }: { value: string; label: string; hint?: string }) => (
  <Box sx={{ minWidth: 0 }}>
    <Typography sx={{ fontFamily: displayFont, fontWeight: 700, fontSize: '1.5rem', lineHeight: 1.15 }}>{value}</Typography>
    <Typography variant="body2" sx={{ color: ink.secondary }}>{label}</Typography>
    {hint && <Typography variant="caption" sx={{ color: ink.secondary }} component="p">{hint}</Typography>}
  </Box>
);

/** Uma fileira de `Figure` que se ajusta à largura (do celular ao desktop). */
export const Figures = ({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) => (
  <Box sx={[{ display: 'grid', gap: { xs: 2, sm: 3 }, gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))' }, ...(Array.isArray(sx) ? sx : [sx])]}>
    {children}
  </Box>
);
