// As telas de bastidor (Membros e convites, Configurações da mesa, Painel da plataforma, Base de regras) falam a língua
// da Wiki e do Diário: título em Cinzel com o contexto em ouro, UMA faixa escura gravada com a ação principal da tela, e
// o resto em cartões de pergaminho com cabeçalho escuro e a placa gravada do assunto. Listas moram num painel dentro do
// cartão, com linhas separadas por filete.
import type { ReactNode } from 'react';
import { Box, Button, Typography, type ButtonProps, type SxProps, type Theme } from '@mui/material';
import { Engraving, EngravedDialogTitle } from './CampaignCover';
import { useImageUrl } from '../services/images';
import { chrome, displayFont, gold, green, ink, parchment, rule } from '../theme';
import atlas from '../assets/campaign-atlas.webp';
import journal from '../assets/campaign-journal.webp';
import creature from '../assets/wiki/creature.webp';
import culture from '../assets/wiki/culture.webp';
import deity from '../assets/wiki/deity.webp';
import event from '../assets/wiki/event.webp';
import faction from '../assets/wiki/faction.webp';
import hazard from '../assets/wiki/hazard.webp';
import item from '../assets/wiki/item.webp';
import location from '../assets/wiki/location.webp';
import lore from '../assets/wiki/lore.webp';
import npc from '../assets/wiki/npc.webp';
import other from '../assets/wiki/other.webp';

/** As gravuras do Dice Lair (as mesmas da Wiki e do Diário), pelo assunto. */
const ART = { atlas, journal, creature, culture, deity, event, faction, hazard, item, location, lore, npc, other };
export type BackstageArt = keyof typeof ART;

const merge = (base: SxProps<Theme>, sx?: SxProps<Theme>) => [base, ...(Array.isArray(sx) ? sx : [sx])] as SxProps<Theme>;

/** Cabeçalho da página: contexto em ouro em cima (a mesa, a plataforma), título, e as ações à direita. */
export const BackstageHeader = ({ title, context, actions, art }: { title: string; context?: ReactNode; actions?: ReactNode; art?: BackstageArt }) => (
  <Box component="header" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 2, mb: { xs: 2.5, md: 3.5 } }}>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.75, minWidth: 0 }}>
      {art && <Plate art={art} size={56} round />}
      <Box sx={{ minWidth: 0 }}>
        {context && <Typography variant="overline" component="p" sx={{ color: gold.deep, lineHeight: 1.6, overflowWrap: 'anywhere' }}>{context}</Typography>}
        <Typography component="h1" variant="h2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{title}</Typography>
      </Box>
    </Box>
    {actions && <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>{actions}</Box>}
  </Box>
);

/** A gravura num quadro pequeno (ou medalhão, com `round`), com o filete de ouro. */
export const Plate = ({ art, size, round = false }: { art: BackstageArt; size: number; round?: boolean }) => {
  const url = useImageUrl(ART[art]);
  return (
    <Box component="img" src={url ?? undefined} alt="" aria-hidden sx={{
      display: 'block', width: size, height: size, flex: 'none', objectFit: 'cover', bgcolor: chrome.hero,
      borderRadius: round ? '50%' : '10px', boxShadow: `0 0 0 2px ${gold.main}`,
    }} />
  );
};

/** A faixa escura gravada: o que a tela existe para fazer. Uma por página. */
export const Hero = ({ children, label, sx, art }: { children: ReactNode; label: string; sx?: SxProps<Theme>; art?: BackstageArt }) => (
  <Box
    component="section" aria-label={label}
    sx={merge({
      position: 'relative', isolation: 'isolate', overflow: 'hidden',
      borderRadius: 3, bgcolor: chrome.hero, color: chrome.textSoft, border: `1px solid ${chrome.lineStrong}`,
      borderBottom: `3px solid ${gold.main}`, p: { xs: 2.25, sm: 3.5 }, mb: { xs: 3, md: 4 },
    }, sx)}
  >
    {/* Por trás do texto, então fica discreta: a faixa tem listas e números que precisam ser lidos. */}
    {art && <Engraving src={ART[art]} sx={{ opacity: { xs: 0.22, sm: 0.4 }, width: { xs: '80%', sm: '50%' } }} />}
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
      tone !== 'primary' && { color: chrome.text, borderColor: chrome.lineStrong, bgcolor: `${chrome.hero}B3`, '&:hover': { borderColor: chrome.text, bgcolor: chrome.raised } },
      { '&.Mui-disabled': { color: chrome.textMuted, borderColor: chrome.line, bgcolor: tone === 'primary' ? chrome.raised : 'transparent' } },
      { '&:focus-visible': { outline: `2px solid ${chrome.text}`, outlineOffset: 2 } },
      ...(Array.isArray(sx) ? sx : [sx]),
    ]}
  />
);

/**
 * Uma seção do bastidor: cartão de pergaminho com o cabeçalho escuro (título e a placa gravada do assunto), uma frase de
 * contexto opcional e a ação dela no corpo, à direita da frase.
 */
export const Ledger = ({ title, hint, action, art, children, sx }: {
  title: string; hint?: ReactNode; action?: ReactNode; art?: BackstageArt; children: ReactNode; sx?: SxProps<Theme>;
}) => (
  <Box component="section" sx={merge({
    minWidth: 0, mb: { xs: 2.5, md: 3 }, borderRadius: 3, overflow: 'hidden', bgcolor: parchment.paper, border: `1px solid ${rule}`,
  }, sx)}>
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5, minHeight: { xs: 56, sm: 64 }, pl: { xs: 1.75, sm: 2.25 }, bgcolor: chrome.raised, color: chrome.text, borderBottom: `2px solid ${gold.main}` }}>
      <Typography component="h2" variant="h4" sx={{ fontFamily: displayFont, color: chrome.text, minWidth: 0, overflowWrap: 'anywhere', py: 1 }}>{title}</Typography>
      {art && (
        <Box aria-hidden sx={{ alignSelf: 'stretch', position: 'relative', overflow: 'hidden', width: { xs: 88, sm: 150 }, flex: 'none', maskImage: 'linear-gradient(90deg, transparent, black 60%)' }}>
          <LedgerArt art={art} />
        </Box>
      )}
    </Box>
    <Box sx={{ p: { xs: 1.75, sm: 2.25 } }}>
      {(hint || action) && (
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1.5, flexWrap: 'wrap', mb: 2 }}>
          {hint && <Typography variant="body2" sx={{ color: ink.secondary, maxWidth: '68ch', flex: '1 1 260px' }}>{hint}</Typography>}
          {action}
        </Box>
      )}
      {children}
    </Box>
  </Box>
);

const LedgerArt = ({ art }: { art: BackstageArt }) => {
  const url = useImageUrl(ART[art]);
  return <Box component="img" src={url ?? undefined} alt="" sx={{ position: 'absolute', inset: 0, display: 'block', width: 1, height: 1, objectFit: 'cover', objectPosition: 'center 35%' }} />;
};

/** O painel que segura uma lista (linhas com `Row`), um tom abaixo do cartão. */
export const Panel = ({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) => (
  <Box sx={merge({ borderRadius: 2, bgcolor: parchment.page, border: `1px solid ${rule}`, overflow: 'hidden' }, sx)}>
    {children}
  </Box>
);

/** Uma linha do painel. `accent` pinta a faixa da esquerda (situação, papel), no lugar do pontinho de planilha. */
export const Row = ({ children, sx, accent }: { children: ReactNode; sx?: SxProps<Theme>; accent?: string }) => (
  <Box sx={merge({
    px: { xs: 1.75, sm: 2.25 }, py: 1.5, '& + &': { borderTop: `1px solid ${rule}` },
    ...(accent ? { borderLeft: `3px solid ${accent}`, pl: { xs: 1.5, sm: 2 } } : {}),
  }, sx)}>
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
      boxShadow: `0 0 0 2px ${gm ? gold.main : rule}`,
    }}>
      {letters}
    </Box>
  );
};

/** Número com rótulo, num ladrilho com o filete de ouro em cima e o ícone do assunto. */
export const Figure = ({ value, label, hint, icon }: { value: string; label: string; hint?: string; icon?: ReactNode }) => (
  <Box sx={{ minWidth: 0, p: 1.75, borderRadius: 2, bgcolor: parchment.page, border: `1px solid ${rule}`, borderTop: `3px solid ${gold.main}` }}>
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
      <Typography sx={{ fontFamily: displayFont, fontWeight: 700, fontSize: '1.5rem', lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}>{value}</Typography>
      {icon && <Box aria-hidden sx={{ color: gold.deep, display: 'flex' }}>{icon}</Box>}
    </Box>
    <Typography variant="body2" sx={{ color: ink.secondary }}>{label}</Typography>
    {hint && <Typography variant="caption" sx={{ color: ink.secondary }} component="p">{hint}</Typography>}
  </Box>
);

/** Uma fileira de `Figure` que se ajusta à largura (do celular ao desktop). */
export const Figures = ({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) => (
  <Box sx={merge({ display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))' }, sx)}>
    {children}
  </Box>
);

/** Título de diálogo do bastidor: a faixa escura com a gravura do assunto. */
export const BackstageDialogTitle = ({ art, children }: { art: BackstageArt; children: ReactNode }) => (
  <EngravedDialogTitle src={ART[art]}>{children}</EngravedDialogTitle>
);

/** Escolha entre poucas opções em cartões com a gravura (no lugar do botão de alternar). */
export const ArtChoice = <T extends string>({ value, options, onChange, label }: {
  value: T; label: string; onChange: (v: T) => void;
  options: { value: T; art: BackstageArt; title: string; hint?: string }[];
}) => (
  <Box role="radiogroup" aria-label={label} sx={{ display: 'grid', gap: 1, gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
    {options.map((o) => {
      const on = o.value === value;
      return (
        <Box
          key={o.value} component="button" type="button" role="radio" aria-checked={on} onClick={() => onChange(o.value)}
          sx={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.75, p: 1.25, minWidth: 0, cursor: 'pointer', font: 'inherit',
            borderRadius: 2, textAlign: 'center', color: on ? chrome.text : ink.primary,
            bgcolor: on ? chrome.hero : parchment.page, border: `1px solid ${on ? gold.main : rule}`,
            boxShadow: on ? `0 0 0 1px ${gold.main}` : 'none',
            '&:focus-visible': { outline: `2px solid ${gold.main}`, outlineOffset: 2 },
            '@media (prefers-reduced-motion: no-preference)': { transition: 'background-color 160ms ease, border-color 160ms ease' },
          }}
        >
          <Plate art={o.art} size={52} round />
          <Typography sx={{ fontWeight: 700, color: 'inherit' }}>{o.title}</Typography>
          {o.hint && <Typography variant="caption" sx={{ color: on ? chrome.textSoft : ink.secondary }}>{o.hint}</Typography>}
        </Box>
      );
    })}
  </Box>
);
