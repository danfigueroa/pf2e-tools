import { Box } from '@mui/material';
import { CastleOutlined, Link as LinkIcon, PersonOutline } from '@mui/icons-material';
import { displayFont, gold, greenInk, ink, parchment, rule } from '../../../../theme';
import { tr } from '../../../../i18n';
import { useSceneClock } from '../useSceneClock';

const STEPS = [1900, 1400, 3700] as const;
const tower = tr('A Torre Afogada', 'The Drowned Tower');
const captain = tr('Capitã Mirela', 'Captain Mirela');

export function WikiScene() {
  const step = useSceneClock(STEPS);
  const linked = step === 2;
  const Icon = linked ? PersonOutline : CastleOutlined;
  return (
    <Box sx={{ height: '100%', display: 'grid', alignContent: 'center', px: { xs: 2, sm: 4 }, color: ink.primary }}>
      <Box sx={{ display: 'flex', gap: 0.75, alignItems: 'center', fontSize: '0.75rem', color: greenInk.main }}>
        <Icon fontSize="small" />{linked ? tr('Personagem', 'Character') : tr('Local', 'Location')}
      </Box>
      <Box sx={{ fontFamily: displayFont, fontSize: { xs: '1.2rem', sm: '1.5rem' }, fontWeight: 700, my: 0.6 }}>{linked ? captain : tower}</Box>
      <Box sx={{ minHeight: 52, fontSize: '0.88rem', lineHeight: 1.5 }}>
        {linked ? tr('Mirela guarda a chave da torre. Nas noites de neblina, leva uma lanterna até o cais.', 'Mirela keeps the tower key. On foggy nights she carries a lantern down to the quay.')
          : tr('Na maré baixa, os sinos da torre voltam a tocar. Só uma pessoa tem a chave.', 'At low tide the tower bells ring again. Only one person has the key.')}
      </Box>
      <Box sx={{
        mt: 1, p: 1.25, display: 'flex', alignItems: 'center', gap: 1, bgcolor: parchment.page,
        borderLeft: `3px solid ${step === 1 ? gold.main : rule}`, transition: 'border-color 350ms',
      }}>
        <LinkIcon sx={{ color: gold.deep }} />
        <Box>
          <Box sx={{ fontSize: '0.7rem', color: ink.secondary }}>{linked ? tr('Página que cita Mirela', 'Page mentioning Mirela') : tr('Página vinculada', 'Linked page')}</Box>
          <Box sx={{ fontSize: '0.88rem', fontWeight: 700, color: greenInk.main }}>{linked ? tower : captain}</Box>
        </Box>
      </Box>
    </Box>
  );
}
