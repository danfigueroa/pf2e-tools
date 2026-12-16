import React from 'react';
import {
  Card,
  CardContent,
  CardActionArea,
  Typography,

  Box,
  Alert
} from '@mui/material';
import type { TransformationSpell, TransformationForm } from '../../../types';
import { translateName, translateSize, translateAttackName, translateDamageString, translateTrait } from '../i18n';
import { CheckCircle, Air, DirectionsWalk, Waves, Terrain } from '@mui/icons-material';
import { chrome, displayFont, gold, parchment, rule } from '../../../theme';
import { tr } from '../../../i18n';

interface FormSelectorProps {
  selectedSpell: TransformationSpell | null;
  selectedForm: TransformationForm | null;
  onFormChange: (form: TransformationForm | null) => void;
}

export const FormSelector: React.FC<FormSelectorProps> = ({
  selectedSpell,
  selectedForm,
  onFormChange
}) => {
  if (!selectedSpell) {
    return (
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            {tr('Seleção de Forma', 'Form Selection')}</Typography>
          <Alert severity="info">
            {tr('Selecione uma magia primeiro para ver as formas disponíveis.', 'Select a spell first to see the available forms.')}</Alert>
        </CardContent>
      </Card>
    );
  }

  const formatSpeed = (speed: TransformationForm['speed']) => {
    const speeds = [];
    if (speed.land) speeds.push(tr(`${speed.land} pés`, `${speed.land} feet`));
    if (speed.fly) speeds.push(tr(`voo ${speed.fly} pés`, `fly ${speed.fly} feet`));
    if (speed.swim) speeds.push(tr(`natação ${speed.swim} pés`, `swim ${speed.swim} feet`));
    if (speed.climb) speeds.push(tr(`escalada ${speed.climb} pés`, `climb ${speed.climb} feet`));
    if (speed.burrow) speeds.push(tr(`escavação ${speed.burrow} pés`, `burrow ${speed.burrow} feet`));
    return speeds.join(', ');
  };

  const formatAttacks = (attacks: TransformationForm['attacks']) => {
    return attacks.map(attack => {
      const traits = attack.traits && attack.traits.length > 0
        ? ` (${attack.traits.map(translateTrait).join(', ')})`
        : '';
      return `${translateAttackName(attack.name)}${traits}: ${translateDamageString(attack.damage)}`;
    }).join('; ');
  };

  return (
    <Box>
      <Typography component="h2" variant="h4" sx={{ mb: 2 }}>{tr('Escolha a forma', 'Choose a form')}</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,320px),1fr))', gap: 2 }}>
          {selectedSpell.forms.map((form) => {
            const selected = selectedForm?.id === form.id;
            const Movement = form.speed.fly ? Air : form.speed.swim ? Waves : form.speed.climb || form.speed.burrow ? Terrain : DirectionsWalk;
            return (
              <Card key={form.id} variant="outlined" sx={{ display: 'flex', borderColor: selected ? gold.main : rule,
                borderTop: `3px solid ${selected ? gold.main : rule}`, bgcolor: selected ? parchment.sunken : parchment.paper }}>
                <CardActionArea aria-pressed={selected} onClick={() => onFormChange(selected ? null : form)} sx={{ alignSelf: 'stretch', display: 'flex', alignItems: 'start', textAlign: 'start',
                  '@media (prefers-reduced-motion: no-preference)': { '& svg': { transition: 'transform 220ms' }, '&:hover svg, &:focus-visible svg': { transform: 'translateY(-3px)' } } }}>
                  <CardContent sx={{ width: 1, minWidth: 0 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 2, m: -2, mb: 2,
                      bgcolor: selected ? chrome.hero : chrome.raised, color: chrome.text, borderBottom: `2px solid ${gold.main}` }}>
                      <Box sx={{ border: `1px solid ${gold.main}`, borderRadius: '50%', p: 1, display: 'grid', color: gold.bright }}>
                        {selected ? <CheckCircle /> : <Movement />}
                      </Box>
                      <Box>
                        <Typography sx={{ fontFamily: displayFont, fontWeight: 700, overflowWrap: 'anywhere' }}>{translateName(form.name)}</Typography>
                        <Typography variant="caption" sx={{ color: gold.bright }}>{translateSize(form.size)}</Typography>
                      </Box>
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      <strong>{tr('Velocidade:', 'Speed:')}</strong> {formatSpeed(form.speed)}
                    </Typography>

                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      <strong>{tr('Ataques:', 'Attacks:')}</strong> {formatAttacks(form.attacks)}
                    </Typography>

                    {form.senses && (
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                        <strong>{tr('Sentidos:', 'Senses:')}</strong>
                        {form.senses.lowLightVision && tr(' visão na penumbra', ' low-light vision')}
                        {form.senses.scent && tr(` olfato ${form.senses.scent} pés (impreciso)`, ` scent ${form.senses.scent} feet (imprecise)`)}
                        {form.senses.darkvision && tr(` visão no escuro ${form.senses.darkvision} pés`, ` darkvision ${form.senses.darkvision} feet`)}
                        {form.senses.tremorsense && tr(` sentido sísmico ${form.senses.tremorsense} pés`, ` tremorsense ${form.senses.tremorsense} feet`)}
                      </Typography>
                    )}

                  </CardContent>
                </CardActionArea>
              </Card>
            );
          })}
      </Box>
    </Box>
  );
};
