import { keyframes } from '@emotion/react';
import { Box } from '@mui/material';
import { Close as CloseIcon, Share as ShareIcon } from '@mui/icons-material';
import { displayFont, gold, green, greenInk, ink, onFrame, parchment, rule } from '../../../../theme';
import { Harbor } from '../Harbor';
import { Tap } from '../parts';
import { tr } from '../../../../i18n';

// A preparação de uma sessão no Diário de Campanha (abas, texto com link da Wiki, o trecho "Para os
// jogadores" com "Mostrar à mesa") e o cartão que chega à tela dos jogadores (o `HandoutCard`).
// Lendo a preparação → toque em "Mostrar à mesa" → o cartão aparece para a mesa.
const TABS = [
  { label: tr('Preparação', 'Prep') },
  { label: tr('Cenas', 'Scenes'), count: '1/3' },
  { label: tr('Encontros', 'Encounters'), count: '2' },
  { label: tr('Elenco', 'Cast'), count: '4' },
];
const letter = tr('A carta do capitão', 'The captain\'s letter');
const letterText = tr('“Se a maré subir antes do sino, não abram o portão.”', '“If the tide rises before the bell, do not open the gate.”');

const rise = keyframes`
  0% { opacity: 0; transform: translateY(68px) scale(0.9); }
  100% { opacity: 1; transform: none; }
`;

export const JournalScene = ({ step }: { step: number }) => {
  const shown = step === 2;

  return (
    <Box sx={{ position: 'absolute', inset: 0, p: { xs: 1.25, sm: 1.5 }, color: ink.primary }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box sx={{ flex: 1, minWidth: 0, fontFamily: displayFont, fontWeight: 700, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {tr('12 · A Torre Afogada', '12 · The Drowned Tower')}
        </Box>
        <Box sx={{ px: 1, py: 0.2, borderRadius: 4, fontSize: '0.64rem', bgcolor: parchment.sunken, whiteSpace: 'nowrap' }}>{tr('Planejada', 'Planned')}</Box>
      </Box>

      <Box sx={{ display: 'flex', gap: 1.5, mt: 0.75, borderBottom: `1px solid ${rule}`, overflow: 'hidden' }}>
        {TABS.map((t, i) => (
          <Box key={t.label} sx={{ pb: 0.4, fontSize: '0.72rem', whiteSpace: 'nowrap', fontWeight: i === 0 ? 700 : 500, color: i === 0 ? greenInk.main : ink.secondary, borderBottom: `2px solid ${i === 0 ? gold.main : 'transparent'}` }}>
            {t.label}
            {t.count && <Box component="span" sx={{ ml: 0.5, color: gold.deep, fontWeight: 700, fontSize: '0.85em' }}>{t.count}</Box>}
          </Box>
        ))}
      </Box>

      <Box sx={{ mt: 1, fontSize: '0.78rem', lineHeight: 1.45 }}>
        {tr('Onde paramos: o grupo chegou ao cais ao anoitecer. ', 'Where we stopped: the party reached the quay at dusk. ')}
        <Box component="span" sx={{ fontWeight: 600, color: greenInk.mid, textDecoration: 'underline' }}>{tr('Capitã Mirela', 'Captain Mirela')}</Box>
        {tr(' espera com a lanterna.', ' waits with the lantern.')}
      </Box>

      <Box sx={{ mt: 1, border: `1px solid ${gold.main}`, borderLeft: `4px solid ${gold.main}`, borderRadius: '6px', bgcolor: parchment.page, overflow: 'hidden' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, px: 1, py: 0.4, borderBottom: `1px solid ${rule}`, bgcolor: parchment.sunken }}>
          <Box sx={{ fontSize: '0.58rem', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: gold.deep, whiteSpace: 'nowrap' }}>{tr('Para os jogadores', 'For the players')}</Box>
          <Box sx={{ display: { xs: 'none', sm: 'block' }, fontSize: '0.72rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{letter}</Box>
          <Box sx={{ position: 'relative', ml: 'auto', display: 'flex', alignItems: 'center', gap: 0.4, px: 0.75, py: 0.25, borderRadius: '4px', fontSize: '0.68rem', fontWeight: 600, whiteSpace: 'nowrap', color: greenInk.mid, bgcolor: step === 1 ? `${greenInk.mid}1A` : 'transparent', transition: 'background-color 200ms' }}>
            <ShareIcon sx={{ fontSize: 13 }} />{tr('Mostrar à mesa', 'Show the table')}
            {step === 1 && <Tap id="show" />}
          </Box>
        </Box>
        <Box sx={{ px: 1.25, py: 0.75, fontSize: '0.75rem', fontStyle: 'italic' }}>{letterText}</Box>
      </Box>

      {shown && (
        <Box sx={{ position: 'absolute', inset: 0, bgcolor: green.deepest, display: 'grid', alignContent: 'center',
          background: `radial-gradient(ellipse at top, ${green.mid}, ${green.deepest})` }}>
          <Box sx={{
            position: 'relative', mx: { xs: 1.5, sm: 4 }, overflow: 'hidden', borderRadius: 2,
            bgcolor: parchment.paper, border: `1px solid ${gold.main}`, boxShadow: `0 10px 28px ${green.deepest}99`, animation: `${rise} 420ms cubic-bezier(.2,.8,.2,1)`,
          }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: 1.25, pr: 0.75, py: 0.4, bgcolor: green.main, borderBottom: `2px solid ${gold.main}` }}>
              <Box sx={{ flex: 1, minWidth: 0, fontSize: '0.72rem', color: onFrame.paper }}>
                <Box component="strong" sx={{ color: gold.bright }}>{tr('O GM', 'The GM')}</Box>{tr(' mostrou à mesa', ' showed the table')}
              </Box>
              <CloseIcon sx={{ fontSize: 15, color: onFrame.paper }} />
            </Box>
            <Box sx={{ height: { xs: 74, sm: 94 } }}><Harbor /></Box>
            <Box sx={{ px: 1.5, py: 1.1 }}>
              <Box sx={{ fontFamily: displayFont, fontWeight: 700, fontSize: '0.9rem', color: greenInk.main, mb: 0.4 }}>{letter}</Box>
              <Box sx={{ fontSize: '0.75rem', fontStyle: 'italic' }}>{letterText}</Box>
            </Box>
          </Box>
        </Box>
      )}
    </Box>
  );
};
