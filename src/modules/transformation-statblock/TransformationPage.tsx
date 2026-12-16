import { useRef, useState } from 'react';
import { Box, Button, Container, Typography, keyframes } from '@mui/material';
import { ArrowBack, ArrowForward } from '@mui/icons-material';
import type { TransformationConfig } from '../../types';
import { FormSelector } from './components/FormSelector';
import CharacterInput from './components/CharacterInput';
import ExportOptions from './components/ExportOptions';
import { SpellArt } from './components/SpellArt';
import { Hero } from '../../components/Backstage';
import { chrome, displayFont, gold } from '../../theme';
import { tr } from '../../i18n';
import { translateName } from './i18n';

const steps = [tr('Personagem e magia', 'Character and spell'), tr('Forma', 'Form'), tr('Prévia e exportação', 'Preview and export')];
const emerge = keyframes`
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
`;

export const TransformationPage = () => {
  const [step, setStep] = useState(0);
  const [config, setConfig] = useState<TransformationConfig>();
  const heading = useRef<HTMLHeadingElement>(null);
  const changeStep = (next: number) => {
    setStep(next);
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const title = tr('Transformações', 'Transformations');
  const spell = config?.spell;
  const form = config?.selectedForm;

  return (
    <Container maxWidth="lg" disableGutters>
      <Hero label={title} sx={{ mb: 2.5, minHeight: { sm: 160 }, display: 'grid', alignContent: 'center' }}>
        <Box sx={{ position: 'absolute', right: 0, top: '50%', transform: 'translateY(-50%)',
          width: { xs: 185, sm: 280 }, opacity: { xs: .35, sm: 1 }, maskImage: 'linear-gradient(90deg, transparent, black 40%)' }}>
          <SpellArt id={step && spell ? spell.id : 'dragon-form'} />
        </Box>
        <Box sx={{ position: 'relative', maxWidth: { sm: '68%' } }}>
          <Typography ref={heading} tabIndex={-1} variant="h2" component="h1"
            sx={{ color: chrome.text, fontFamily: displayFont, outline: 'none', overflowWrap: 'anywhere' }}>{title}</Typography>
          {step > 0 && config && <Typography sx={{ mt: 1, color: gold.bright, overflowWrap: 'anywhere' }}>
            {config.character.name} · {translateName(config.spell.name)}{step === 2 && form && ` · ${translateName(form.name)}`}
          </Typography>}
          <Box component="ol" sx={{ display: 'flex', flexWrap: 'wrap', m: 0, p: 0, gap: 1.5, mt: 2, listStyle: 'none' }}>
            {steps.map((label, i) => (
              <Box component="li" key={label} aria-current={i === step ? 'step' : undefined}
                sx={{ color: i === step ? gold.bright : chrome.textSoft, fontWeight: i === step ? 700 : 400,
                  display: { xs: i === step ? 'block' : 'none', sm: 'block' } }}>
                {i < step ? '✓' : i + 1} · {label}
              </Box>
            ))}
          </Box>
        </Box>
        <Box aria-hidden sx={{ position: 'absolute', bottom: 0, left: 0, width: 1, height: 4,
          bgcolor: gold.bright, transformOrigin: 'left', transform: `scaleX(${(step + 1) / steps.length})`,
          '@media (prefers-reduced-motion: no-preference)': { transition: 'transform 420ms ease' } }} />
      </Hero>
      <Box key={step} sx={{ '@media (prefers-reduced-motion: no-preference)': {
        animation: config ? `${emerge} 320ms ease-out` : undefined,
      } }}>
        {step === 0 && <CharacterInput character={config?.character} selectedSpell={spell}
          onCharacterInput={(character, nextSpell) => {
            setConfig({ character, spell: nextSpell, casterLevel: character.level,
              selectedForm: spell?.id === nextSpell.id ? form : undefined });
            changeStep(1);
          }} />}
        {step === 1 && config && <FormSelector selectedSpell={config.spell} selectedForm={form ?? null}
          onFormChange={choice => setConfig({ ...config, selectedForm: choice ?? undefined })} />}
        {step === 2 && config && <ExportOptions config={config} />}
      </Box>
      {step > 0 && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, justifyContent: 'space-between',
        position: 'sticky', bottom: 'var(--tabbar-h, 0px)', zIndex: 1, py: 1.5, bgcolor: 'background.default' }}>
        <Button variant="outlined" startIcon={<ArrowBack />} onClick={() => changeStep(step - 1)}>{tr('Voltar', 'Back')}</Button>
        {step === 1 && <Button variant="contained" disabled={!form} endIcon={<ArrowForward />} onClick={() => changeStep(2)}>
          {tr('Ver ficha', 'Preview')}
        </Button>}
      </Box>}
    </Container>
  );
};
