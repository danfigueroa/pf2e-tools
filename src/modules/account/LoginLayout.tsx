import type { ReactNode } from 'react';
import { Box, Link, Typography } from '@mui/material';
import { ArrowDownward } from '@mui/icons-material';
import { chrome, displayFont, gold, green, isDark, parchment } from '../../theme';
import logoHorizontal from '../../assets/dice-lair-logo-horizontal-fundo-escuro.svg';
import logoStackedLight from '../../assets/dice-lair-logo-empilhado-fundo-claro.svg';
import logoStackedDark from '../../assets/dice-lair-logo-empilhado-fundo-escuro.svg';
import { Showcase } from './onboarding/Showcase';
import { LanguageToggle } from '../../components/LanguageToggle';
import { ThemeToggle } from '../../components/ThemeToggle';
import { tr } from '../../i18n';

// Pontinhos de latão bem apagados sobre o verde — textura sem imagem.
const DOTS = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='22'%3E%3Ccircle cx='1.5' cy='1.5' r='1' fill='%23C8A951' fill-opacity='0.09'/%3E%3C/svg%3E")`;

/**
 * A tela de entrada: vitrine à esquerda e o formulário num painel de pergaminho à direita;
 * no celular, a apresentação, o formulário e, abaixo, "Conheça o Dice Lair". Uma ordem só no
 * DOM — as áreas do grid é que mudam de lugar.
 */
/** Tema e idioma: antes do login valem só neste aparelho; ao entrar, a conta herda a escolha. */
const Toggles = () => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
    <ThemeToggle />
    <LanguageToggle />
  </Box>
);

export const LoginLayout = ({ children }: { children: ReactNode }) => {
  return (
    <Box
      sx={{
        minHeight: '100dvh',
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) minmax(380px, 460px)' },
        gridTemplateRows: { md: 'auto 1fr auto' },
        gridTemplateAreas: {
          xs: '"intro" "form" "show" "foot"',
          md: '"intro form" "show form" "foot form"',
        },
        backgroundColor: green.main,
        backgroundImage: `${DOTS}, radial-gradient(900px 520px at 15% -10%, ${green.mid}AA, transparent), radial-gradient(700px 520px at 70% 110%, ${green.deepest}, transparent)`,
      }}
    >
      <Box sx={{ gridArea: 'intro', px: { xs: 2, sm: 4, lg: 8 }, pt: { xs: 3, md: 7 }, pb: { xs: 3, md: 4 } }}>
        {/* No desktop o logo e os seletores vão para o painel do formulário, que tem espaço sobrando. */}
        {/* No celular estreito os seletores sobem para uma linha própria e o logo fica com a largura. */}
        <Box sx={{ display: { xs: 'flex', md: 'none' }, flexDirection: { xs: 'column-reverse', sm: 'row' }, alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between', gap: 2 }}>
          <Box component="img" src={logoHorizontal} alt="Dice Lair" sx={{ height: 60, maxWidth: '100%' }} />
          <Box sx={{ alignSelf: { xs: 'flex-end', sm: 'center' } }}><Toggles /></Box>
        </Box>
        <Typography
          component="h1"
          sx={{
            mt: { xs: 3.5, md: 0 },
            fontFamily: displayFont,
            fontWeight: 700,
            lineHeight: 1.08,
            letterSpacing: '-0.01em',
            fontSize: { xs: '2rem', sm: '2.6rem', lg: '3.4rem' },
            color: chrome.text,
            maxWidth: { xs: 560, lg: 760 },
            textWrap: 'balance',
          }}
        >
          {tr('Sua mesa de Pathfinder, ao vivo', 'Your Pathfinder table, live')}
        </Typography>
        <Typography sx={{ mt: { xs: 1.5, lg: 2 }, color: chrome.textSoft, maxWidth: 560, lineHeight: 1.55, fontSize: { xs: '1rem', lg: '1.15rem' } }}>
          {tr(
            'Crie seu personagem de Pathfinder 2e Remaster, abra a ficha e role os dados com o grupo.',
            'Build your Pathfinder 2e Remaster character, open your sheet and roll with your group.',
          )}
        </Typography>
        <Link href="#conheca-o-covil" sx={{ display: { xs: 'inline-flex', md: 'none' }, alignItems: 'center', gap: 0.6, minHeight: 40, mt: 0.75, color: chrome.text, fontSize: '0.85rem' }}>
          {tr('Conheça as ferramentas', 'Explore the tools')} <ArrowDownward sx={{ fontSize: 16 }} />
        </Link>
      </Box>

      <Box
        sx={{
          gridArea: 'form',
          display: 'grid',
          alignItems: { xs: 'center', md: 'stretch' },
          px: { xs: 2, md: 0 },
        }}
      >
        <Box
          sx={{
            position: 'relative',
            height: { md: '100%' },
            display: 'grid',
            alignItems: 'center',
            backgroundColor: parchment.paper,
            borderRadius: { xs: 2.5, md: 0 },
            borderLeft: { md: `1px solid ${gold.main}66` },
            boxShadow: { xs: `0 20px 40px -20px #000000AA`, md: `-24px 0 48px -32px #00000099` },
            px: { xs: 2.5, sm: 4, md: 5 },
            py: { xs: 3, md: 6 },
          }}
        >
          <Box sx={{ display: { xs: 'none', md: 'block' }, position: 'absolute', top: 24, right: 24 }}>
            <Toggles />
          </Box>
          <Box sx={{ width: '100%', maxWidth: 380, mx: 'auto' }}>
            <Box
              component="img"
              src={isDark ? logoStackedDark : logoStackedLight}
              alt="Dice Lair"
              sx={{ display: { xs: 'none', md: 'block' }, height: { md: 160, lg: 200 }, mx: 'auto', mb: { md: 4, lg: 5 } }}
            />
            {children}
          </Box>
        </Box>
      </Box>

      <Box sx={{ gridArea: 'show', minWidth: 0, px: { xs: 2, sm: 4, lg: 8 }, pt: { xs: 5, md: 0 }, pb: 4, display: 'grid', alignContent: 'start' }}>
        <Showcase />
      </Box>

      <Box
        component="footer"
        sx={{
          gridArea: 'foot',
          px: { xs: 2, sm: 4, lg: 8 },
          pb: 3,
          pt: 1,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 1.5,
          alignItems: 'center',
          justifyContent: { xs: 'center', md: 'space-between' },
        }}
      >
        <Typography sx={{ fontSize: '0.72rem', color: chrome.textMuted, textAlign: 'center' }}>
          {tr(
            'Ferramenta de fã, não oficial. Pathfinder é marca registrada da Paizo Inc.',
            'Unofficial fan tool. Pathfinder is a registered trademark of Paizo Inc.',
          )}
        </Typography>
      </Box>
    </Box>
  );
};
