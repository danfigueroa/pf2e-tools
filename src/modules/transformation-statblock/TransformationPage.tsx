import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Stepper,
  Step,
  StepLabel,
  Button,
  LinearProgress,
  Paper,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import type { TransformationConfig, PlayerCharacter, TransformationSpell } from '../../types';
import { FormSelector } from './components/FormSelector';
import StatBlockGenerator from './components/StatBlockGenerator';
import CharacterInput from './components/CharacterInput';
import ExportOptions from './components/ExportOptions';
import { tr } from '../../i18n';

// Temporary placeholder components for steps not yet implemented
interface StatBlockPreviewProps {
  config: TransformationConfig;
  onNext: () => void;
}

const StatBlockPreview: React.FC<StatBlockPreviewProps> = ({ config, onNext }) => (
  <Box>
    <StatBlockGenerator
      spell={config.spell}
      form={config.selectedForm!}
      casterLevel={config.casterLevel}
      character={config.character}
    />
    <Box sx={{ textAlign: 'center', mt: 3 }}>
      <Button variant="contained" onClick={onNext}>{tr('Continuar para Exportação', 'Continue to Export')}</Button>
    </Box>
  </Box>
);



const steps = [
  tr('Dados do Personagem', 'Character Data'),
  tr('Escolher Forma', 'Choose Form'),
  tr('Visualizar Stat Block', 'Preview Stat Block'),
  tr('Exportar', 'Export'),
];

export const TransformationPage: React.FC = () => {
  const [activeStep, setActiveStep] = useState(0);
  const [config, setConfig] = useState<Partial<TransformationConfig>>({});
  const theme = useTheme();
  // Quatro rótulos longos lado a lado não cabem num celular — abaixo de 600px
  // o passo a passo vira "Passo 2 de 4" com barra de progresso.
  const isPhone = useMediaQuery(theme.breakpoints.down('sm'));

  const handleNext = () => {
    setActiveStep((prevActiveStep) => prevActiveStep + 1);
  };

  const handleBack = () => {
    setActiveStep((prevActiveStep) => prevActiveStep - 1);
  };

  // Navigation handlers

  const handleCharacterInput = (character: PlayerCharacter, spell: TransformationSpell) => {
    setConfig((prev: Partial<TransformationConfig>) => ({ ...prev, character, spell }));
    handleNext();
  };

  const handleNextStep = () => {
    handleNext();
  };

  const isStepComplete = (step: number): boolean => {
    switch (step) {
      case 0:
        return !!config.character && !!config.spell;
      case 1:
        return !!config.selectedForm;
      case 2:
        return true; // Preview step is always "complete"
      case 3:
        return true; // Export step is always "complete"
      default:
        return false;
    }
  };

  const canProceed = isStepComplete(activeStep);

  const renderStepContent = (step: number) => {
    switch (step) {
      case 0:
        return (
          <CharacterInput
            onCharacterInput={handleCharacterInput}
            character={config.character}
            selectedSpell={config.spell}
          />
        );
      case 1:
        return (
          <FormSelector
            selectedSpell={config.spell!}
            selectedForm={config.selectedForm || null}
            onFormChange={(form) => setConfig((prev: Partial<TransformationConfig>) => ({ ...prev, selectedForm: form || undefined }))}
          />
        );
      case 2:
        return (
          <StatBlockPreview
            config={config as TransformationConfig}
            onNext={handleNextStep}
          />
        );
      case 3:
        return (
          <ExportOptions
            config={config as TransformationConfig}
          />
        );
      default:
        return <Typography>{tr('Passo desconhecido', 'Unknown step')}</Typography>;
    }
  };

  return (
    <Container maxWidth="lg" disableGutters>
      <Box sx={{ mb: 4 }}>
        <Typography
          variant="h3"
          component="h1"
          gutterBottom
          sx={{
            background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.secondary.dark})`,
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            fontWeight: 700,
            textAlign: 'center',
          }}
        >
          {tr('Gerador de Stat Block de Transformação', 'Transformation Stat Block Generator')}</Typography>
        
        <Typography
          variant="h6"
          color="text.secondary"
          sx={{ textAlign: 'center', mb: 4, fontWeight: 300, fontSize: { xs: '0.95rem', sm: '1.25rem' } }}
        >
          {tr('Crie stat blocks detalhados para magias de transformação do Pathfinder 2e Remaster', 'Create detailed stat blocks for Pathfinder 2e Remaster transformation spells')}</Typography>
      </Box>

      <Paper sx={{ p: { xs: 2, sm: 3 }, mb: 3 }}>
        {isPhone ? (
          <Box>
            <Typography variant="overline" color="text.secondary" sx={{ display: 'block' }}>
              {tr(`Passo ${activeStep + 1} de ${steps.length}`, `Step ${activeStep + 1} of ${steps.length}`)}
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
              {steps[activeStep]}
            </Typography>
            <LinearProgress
              variant="determinate"
              value={((activeStep + 1) / steps.length) * 100}
              sx={{ height: 6, borderRadius: 3 }}
            />
          </Box>
        ) : (
          <Stepper activeStep={activeStep} alternativeLabel>
            {steps.map((label, index) => (
              <Step key={label} completed={isStepComplete(index)}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>
        )}
      </Paper>

      <Paper sx={{ p: { xs: 1.5, sm: 3, md: 4 }, minHeight: { sm: 400 } }}>
        {renderStepContent(activeStep)}

        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mt: 4 }}>
          <Button
            disabled={activeStep === 0}
            onClick={handleBack}
            variant="outlined"
            sx={{ flex: { xs: 1, sm: '0 0 auto' } }}
          >
            {tr('Voltar', 'Back')}</Button>
          
          {activeStep < steps.length - 1 && (
            <Button
              variant="contained"
              onClick={handleNext}
              disabled={!canProceed}
              sx={{ flex: { xs: 1, sm: '0 0 auto' } }}
            >
              {tr('Próximo', 'Next')}</Button>
          )}
        </Box>
      </Paper>
    </Container>
  );
};