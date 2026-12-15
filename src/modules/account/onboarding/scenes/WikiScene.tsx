import type { ReactNode } from 'react';
import { keyframes } from '@emotion/react';
import { Box } from '@mui/material';
import { ArrowBackIosNew as BackIcon, Person as NpcIcon, Place as LocationIcon } from '@mui/icons-material';
import { WIKI_KIND_COLORS, bodySerif, chrome, onFrame, displayFont, gold, green, greenInk, ink, parchment, rule } from '../../../../theme';
import { tr } from '../../../../i18n';
import { Harbor } from '../Harbor';
import { Tap } from '../parts';

// Uma página da Wiki da Mesa no celular: o bloco verde com o tipo e o título, o texto com o link de
// outra página (sublinhado em ouro) e "Páginas ligadas". A torre → toque em Mirela → a página dela,
// que leva de volta à torre.
const pageIn = keyframes`
  0% { opacity: 0; transform: translateX(14px); }
  100% { opacity: 1; transform: none; }
`;
const tower = tr('A Torre Afogada', 'The Drowned Tower');
const captain = tr('Capitã Mirela', 'Captain Mirela');

const Link = ({ children, tap }: { children: ReactNode; tap: boolean }) => (
  <Box component="span" sx={{
    position: 'relative', fontWeight: 700, color: gold.deep, textDecoration: 'underline', textDecorationColor: gold.bright,
    textDecorationThickness: '2px', textUnderlineOffset: '3px', bgcolor: tap ? `${gold.bright}33` : 'transparent', transition: 'background-color 200ms',
  }}>
    {children}
    {tap && <Tap id="link" />}
  </Box>
);

const PAGES = [
  {
    kind: tr('Locais', 'Places'), role: tr('Farol em ruínas', 'Ruined lighthouse'), title: tower,
    body: (tap: boolean) => <>{tr('Na maré baixa, os sinos voltam a tocar. Só ', 'At low tide the bells ring again. Only ')}<Link tap={tap}>{captain}</Link>{tr(' tem a chave.', ' has the key.')}</>,
    linked: { title: captain, Icon: NpcIcon, color: WIKI_KIND_COLORS.npc, why: tr('NPC · citada aqui', 'NPC · mentioned here') },
  },
  {
    kind: 'NPCs', role: tr('Guardiã do cais', 'Keeper of the quay'), title: captain,
    body: (tap: boolean) => <>{tr('Guarda a chave da ', 'Keeps the key to ')}<Link tap={tap}>{tower}</Link>{tr('. Nas noites de neblina, leva uma lanterna até o cais.', '. On foggy nights she carries a lantern to the quay.')}</>,
    linked: { title: tower, Icon: LocationIcon, color: WIKI_KIND_COLORS.location, why: tr(`Local · cita ${captain}`, `Place · mentions ${captain}`) },
  },
];

export function WikiScene({ step }: { step: number }) {
  const page = PAGES[step === 2 ? 1 : 0];
  const { Icon } = page.linked;
  return (
    <Box key={page.title} sx={{ p: { xs: 1.25, sm: 1.5 }, color: ink.primary, animation: `${pageIn} 320ms ease-out` }}>
      <Box sx={{ position: 'relative', overflow: 'hidden', isolation: 'isolate', bgcolor: green.deepest, color: chrome.text, borderRadius: '12px', px: 1.5, pt: 0.75, pb: 1.25 }}>
        <Box sx={{ position: 'absolute', inset: 0, zIndex: -1, maskImage: 'linear-gradient(90deg, transparent 38%, black 92%)' }}>
          <Harbor />
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', fontSize: '0.66rem' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4, fontWeight: 600 }}><BackIcon sx={{ fontSize: 10 }} />{tr('Wiki', 'Wiki')}</Box>
          <Box sx={{ flex: 1, textAlign: 'center', color: onFrame.paper, pr: 3 }}>{page.kind}</Box>
        </Box>
        <Box sx={{ mt: 0.5, fontFamily: displayFont, fontWeight: 700, fontSize: { xs: '1.1rem', sm: '1.3rem' }, lineHeight: 1.15 }}>{page.title}</Box>
        <Box sx={{ mt: 0.25, fontSize: '0.58rem', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: gold.bright }}>{page.role}</Box>
      </Box>

      <Box sx={{ mt: 1, px: 0.25, fontFamily: bodySerif, fontSize: { xs: '0.88rem', sm: '0.95rem' }, lineHeight: 1.45, minHeight: 44 }}>
        {page.body(step === 1)}
      </Box>

      <Box sx={{ mt: 1, pt: 0.75, borderTop: `1px solid ${rule}` }}>
        <Box sx={{ fontSize: '0.58rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: gold.deep, mb: 0.6 }}>{tr('Páginas ligadas', 'Linked pages')}</Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 0.9, maxWidth: 300, bgcolor: parchment.paper, border: `1px solid ${rule}`, borderRadius: '8px' }}>
          <Box aria-hidden sx={{ width: 30, height: 30, flex: 'none', borderRadius: '8px', bgcolor: page.linked.color, display: 'grid', placeItems: 'center' }}>
            <Icon sx={{ fontSize: 16, color: chrome.onAccent }} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Box sx={{ fontWeight: 700, fontSize: '0.8rem', color: greenInk.main, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{page.linked.title}</Box>
            <Box sx={{ fontSize: '0.66rem', color: ink.secondary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{page.linked.why}</Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
