import { useState } from 'react';
import { ArrowForward, GroupsOutlined, MailOutline, PlayCircleOutline, StyleOutlined } from '@mui/icons-material';
import { Box, Button, Typography, useMediaQuery } from '@mui/material';
import { publicAccounts } from '../../services/mesa';
import { tr } from '../../i18n';
import { chrome, gold, green, greenInk, onFrame, parchment } from '../../theme';
import { LanguageToggle } from '../../components/LanguageToggle';
import { ThemeToggle } from '../../components/ThemeToggle';
import { LairLogo } from '../../components/LairLogo';
import { TryRoll } from './onboarding/TryRoll';
import { Landscape } from '../../components/Landscape';
import { LegalLinks } from '../../components/LegalLinks';
import { Showcase } from './onboarding/Showcase';

const container = { maxWidth: 1280, mx: 'auto', px: { xs: 2.5, sm: 5, lg: 8 } };
const steps = [
  ...(publicAccounts ? [
  [MailOutline, tr('Confirme seu e-mail', 'Verify your email'), tr('Cadastre e-mail e senha e abra o link que enviamos.', 'Sign up with email and password, then open the link we send you.')],
  [GroupsOutlined, tr('Escolha sua mesa', 'Choose your table'), tr('Crie uma campanha como mestre ou use um convite para jogar com seu grupo.', 'Start your own campaign as a GM or join your group with an invite.')],
  ] as const : [
    [MailOutline, tr('Receba um convite', 'Get an invite'), tr('Peça ao GM da mesa o link ou o código do convite.', 'Ask your GM for the invitation link or code.')],
    [GroupsOutlined, tr('Entre na mesa', 'Join the table'), tr('Abra o convite e escolha um usuário e uma senha ou entre com sua conta.', 'Open the invite and choose a username and password or sign in with your account.')],
  ] as const),
  [StyleOutlined, tr('Prepare a sessão', 'Get ready to play'), tr('Monte um personagem. Se for mestrar, prepare o primeiro encontro.', 'Build a character. As GM, prepare the first encounter.')],
] as const;

export function PublicLanding({ open, show }: { open: boolean; show: (creating: boolean) => void }) {
  const [rollCount, setRollCount] = useState(0);
  const compact = useMediaQuery('(max-width:599px)');
  const create = (
    <Button variant="contained" size="large" onClick={() => show(true)} endIcon={<ArrowForward />}
      sx={{ bgcolor: gold.bright, color: green.deepest, minHeight: 50, px: 3, fontWeight: 700, borderRadius: 1.5,
        '&:hover': { bgcolor: chrome.text }, '@media (prefers-reduced-motion: no-preference)': {
          '& .MuiButton-endIcon': { transition: 'transform 180ms' }, '&:hover .MuiButton-endIcon': { transform: 'translateX(4px)' },
        } }}>
      {tr('Criar conta', 'Create account')}
    </Button>
  );
  return (
    <Box sx={{ bgcolor: green.main, color: onFrame.paper, '& .Mui-focusVisible': { outline: `2px solid ${gold.bright}`, outlineOffset: 3 } }}>
      <Box component="header" sx={{ borderBottom: `1px solid ${gold.bright}44` }}>
        <Box sx={{ ...container, px: { ...container.px, xs: 1.5 }, display: 'flex', alignItems: 'center', gap: { xs: .5, sm: 1.5, lg: 3 }, py: { xs: 1.5, sm: 2 } }}>
          <LairLogo />
          <Box component="nav" sx={{ display: { xs: 'none', md: 'flex' }, gap: 2, mr: 2 }}>
            <Button href="#conheca-o-covil" color="inherit">{tr('Ferramentas', 'Tools')}</Button>
            <Button href="#primeiros-passos" color="inherit">{tr('Como começar', 'Getting started')}</Button>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: .5, sm: 1 }, '& button': { minHeight: { xs: 40, sm: 32 } } }}>
            <ThemeToggle compact={compact} />
            <LanguageToggle compact={compact} />
          </Box>
          <Button variant="outlined" onClick={() => show(false)}
            sx={{ color: onFrame.paper, minHeight: 40, px: { xs: .75, sm: 3 }, borderColor: gold.bright, '&:hover': { borderColor: chrome.text, bgcolor: chrome.active } }}>
            {tr('Entrar', 'Sign in')}
          </Button>
        </Box>
      </Box>
      <Box component="main">
        <Box sx={{ position: 'relative', overflow: 'hidden', borderBottom: `2px solid ${gold.main}` }}>
          <Landscape rollCount={rollCount} />
          <Box sx={{ ...container, position: 'relative', pt: { xs: 4, sm: 6, md: 9, lg: 11 }, pb: { xs: '282px', sm: '330px', md: 9, lg: 11 } }}>
            <Box sx={{ maxWidth: { xs: 520, md: '49%' }, mx: { xs: 'auto', md: 0 }, textAlign: { xs: 'center', md: 'left' } }}>
              <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', justifyContent: { xs: 'center', md: 'start' }, color: gold.bright,
                fontSize: '.8rem', fontWeight: 700, letterSpacing: '.16em', textTransform: 'uppercase' }}>
                <Box aria-hidden sx={{ height: '1px', width: 32, bgcolor: gold.bright }} />
                Pathfinder 2e Remaster {/* i18n-ok */}
              </Box>
              <Typography variant="h1" sx={{ my: 2, textWrap: 'balance' }}>
                {tr('Sua mesa de RPG', 'Your RPG table')}<br />
                <Box component="span" sx={{ color: gold.bright }}>{tr('em tempo real', 'in real time')}</Box>
              </Typography>
              <Typography sx={{ maxWidth: 465, mx: { xs: 'auto', md: 0 }, fontSize: { sm: '1.15rem' }, color: chrome.textSoft, textWrap: 'pretty' }}>
                {tr('Crie personagens, role dados com o grupo e acompanhe o combate no mapa. As fichas se atualizam a cada jogada.', 'Build characters, roll dice together and track combat on the map. Everyone’s sheet updates as you play.')}
              </Typography>
              <Box sx={{ mt: 3.5, display: 'flex', gap: 1.5, flexWrap: 'wrap', justifyContent: { xs: 'center', md: 'start' }, '& > a, & > button': { width: { xs: '100%', sm: 'auto' } } }}>
                {create}
                <Button href="#conheca-o-covil" size="large" startIcon={<PlayCircleOutline />} sx={{ color: onFrame.paper, minHeight: 48 }}>
                  {tr('Ver demonstração', 'View demo')}
                </Button>
              </Box>
            </Box>
            <TryRoll covered={open} onRoll={() => setRollCount(n => n + 1)} />
          </Box>
        </Box>
        <Box sx={{ bgcolor: parchment.paper, color: greenInk.main }}>
          <Box sx={{ ...container, py: { xs: 4, md: 7 } }}>
            <Showcase guided covered={open} />
          </Box>
        </Box>
        <Box component="section" id="primeiros-passos" sx={{ ...container, py: { xs: 5, md: 8 }, textAlign: 'center' }}>
          <Typography variant="h2">{tr('Como começar', 'Getting started')}</Typography>
          <Box component="ol" sx={{ display: 'grid', gridTemplateColumns: { md: 'repeat(3, 1fr)' }, gap: 4, my: 4, p: 0, listStyle: 'none' }}>
            {steps.map(([Icon, label, text]) => (
              <Box component="li" key={label}>
                <Icon sx={{ color: gold.bright, fontSize: 32 }} />
                <Typography variant="h4" component="h3" sx={{ my: 1 }}>{label}</Typography>
                <Typography sx={{ color: chrome.textSoft, maxWidth: 320, mx: 'auto' }}>{text}</Typography>
              </Box>
            ))}
          </Box>
          {create}
        </Box>
      </Box>
      <Box component="footer" sx={{ py: 2.5, px: 2, textAlign: 'center', bgcolor: green.deepest, color: chrome.textMuted, fontSize: '.85rem' }}>
        {tr('Ferramenta de fã, não oficial. Pathfinder é marca registrada da Paizo Inc.', 'Unofficial fan tool. Pathfinder is a registered trademark of Paizo Inc.')}
        {publicAccounts && <LegalLinks sx={{ mt: 1 }} />}
      </Box>
    </Box>
  );
}
