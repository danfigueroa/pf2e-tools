import React, { useState } from 'react';
import {
  Box,
  ButtonBase,
  keyframes,
  Typography,
  TextField,
  Stack,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Chip
} from '@mui/material';
import type { PlayerCharacter, TransformationSpell } from '../../../types';
import { transformationSpells } from '../data/spells';
import { playerCharacterFromJson } from '../data/from-pathbuilder';
import { loadPresetJson, presetKey, type CharacterPreset } from '../../character-viewer/campaignPresets';
import { usePublishedSheets } from '../../character-viewer/usePublishedSheets';
import { translateName, translateSpellMeta, translateTrait } from '../i18n';
import { ArrowForward, CheckCircle, Edit, UploadFile } from '@mui/icons-material';
import { TokenBadge } from '../../battle-map/components/TokenBadge';
import { charSlugFromName } from '../../character-viewer/charId';
import { SpellArt } from './SpellArt';
import { chrome, displayFont, gold, greenInk, parchment, rule } from '../../../theme';
import { tr } from '../../../i18n';

/** Colunas que se dobram sozinhas: uma no celular, quantas couberem depois. */
const FIELD_GRID = { xs: '1fr', sm: 'repeat(auto-fit, minmax(180px, 1fr))' };

const glint = keyframes`
  from { transform: translateX(-110%); }
  to { transform: translateX(110%); }
`;

const abilityNames: Record<string, string> = {
  strength: tr('Força', 'Strength'), dexterity: tr('Destreza', 'Dexterity'),
  constitution: tr('Constituição', 'Constitution'), intelligence: tr('Inteligência', 'Intelligence'),
  wisdom: tr('Sabedoria', 'Wisdom'), charisma: tr('Carisma', 'Charisma'),
};

interface CharacterInputProps {
  onCharacterInput: (character: PlayerCharacter, spell: TransformationSpell) => void;
  character?: PlayerCharacter;
  selectedSpell?: TransformationSpell | null;
}

const CharacterInput: React.FC<CharacterInputProps> = ({ onCharacterInput, character, selectedSpell }) => {
  const { levelOf, characters } = usePublishedSheets();
  const [formData, setFormData] = useState<Partial<PlayerCharacter>>(character ?? {
    name: tr('Aventureiro', 'Adventurer'),
    level: 5,
    class: 'Druida',
    abilityScores: {
      strength: 12,
      dexterity: 14,
      constitution: 14,
      intelligence: 12,
      wisdom: 18,
      charisma: 10
    },
    skills: {},
    proficiencyBonus: 3,
    classFeatures: ['Wild Shape', 'Druidcraft'],
    equipment: ['Leather Armor', 'Scimitar', 'Shield']
  });

  const [currentSpell, setCurrentSpell] = useState<TransformationSpell | null>(selectedSpell || null);

  const [errors, setErrors] = useState<string[]>([]);
  const [imported, setImported] = useState(!!character?.saves);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);

  const applyImportedCharacter = (json: unknown) => {
    try {
      const pc = playerCharacterFromJson(json);
      setFormData(pc);
      setImported(true);
      setErrors([]);
    } catch (e) {
      setErrors([e instanceof Error ? e.message : tr('Falha ao importar JSON', 'Failed to import JSON')]);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    const reader = new FileReader();
    reader.onloadend = () => setLoading(false);
    reader.onerror = () => setErrors([tr('Falha ao importar JSON', 'Failed to import JSON')]);
    reader.onload = () => {
      try {
        applyImportedCharacter(JSON.parse(String(reader.result)));
      } catch {
        setErrors([tr('Arquivo JSON inválido', 'Invalid JSON file')]);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handlePreset = async (preset: CharacterPreset) => {
    setLoading(true);
    try {
      // A versão publicada pela mesa, se houver (ver `loadPresetJson`).
      const { json } = await loadPresetJson(preset);
      applyImportedCharacter(json);
    } catch {
      setErrors([tr('Não foi possível carregar o personagem da mesa', 'Couldn\'t load the table character')]);
    } finally {
      setLoading(false);
    }
  };

  const clearImport = () => {
    setFormData({
      name: tr('Aventureiro', 'Adventurer'),
      level: 5,
      class: 'Druida',
      abilityScores: { strength: 12, dexterity: 14, constitution: 14, intelligence: 12, wisdom: 18, charisma: 10 },
      skills: {},
      proficiencyBonus: 3,
      classFeatures: [],
      equipment: [],
    });
    setImported(false);
    setErrors([]);
  };

  const validateForm = (): boolean => {
    const newErrors: string[] = [];
    
    if (!formData.name || formData.name.trim() === '') {
      newErrors.push(tr('Nome é obrigatório', 'Name is required'));
    }
    
    if (!formData.level || formData.level < 1 || formData.level > 20) {
      newErrors.push(tr('Nível deve estar entre 1 e 20', 'Level must be between 1 and 20'));
    }

    if (!currentSpell) {
      newErrors.push(tr('Selecione uma magia de transformação', 'Select a transformation spell'));
    }
    
    // Ability-score bounds only apply to manual entry; imported sheets carry
    // real scores that can exceed 20 at high levels.
    if (!imported) {
      if (!formData.abilityScores) {
        newErrors.push(tr('Atributos são obrigatórios', 'Attributes are required'));
      } else {
        Object.entries(formData.abilityScores).forEach(([attr, value]) => {
          if (value < 8 || value > 20) {
            newErrors.push(tr(`${attr} deve estar entre 8 e 20`, `${attr} must be between 8 and 20`));
          }
        });
      }
    }

    if (newErrors.length && !imported) {
      setEditing(true);
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    setErrors(newErrors);
    return newErrors.length === 0;
  };

  const handleSubmit = () => {
    if (validateForm() && currentSpell) {
      onCharacterInput(formData as PlayerCharacter, currentSpell);
    }
  };

  const handleAbilityChange = (ability: keyof PlayerCharacter['abilityScores'], value: number) => {
    setFormData(prev => ({
      ...prev,
      abilityScores: {
        ...prev.abilityScores!,
        [ability]: value
      }
    }));
  };

  const getModifier = (score: number) => {
    return Math.floor((score - 10) / 2);
  };

  const formatModifier = (modifier: number) => {
    return modifier >= 0 ? `+${modifier}` : `${modifier}`;
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap', mb: 1.5 }}>
        <Typography variant="h4" component="h2">{tr('Quem se transforma?', 'Who transforms?')}</Typography>
        <Button component="label" disabled={loading} startIcon={<UploadFile />}>
          {tr('Importar JSON', 'Import JSON')}<input hidden type="file" disabled={loading} accept="application/json,.json" onChange={handleFileUpload} />
        </Button>
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(3,minmax(0,1fr))', sm: 'repeat(auto-fit,minmax(min(100%,170px),1fr))' },
        gap: { xs: .75, sm: 1.25 }, mb: 2 }}>
        {characters.map(preset => {
          const active = imported && preset.sheetName === formData.name;
          return (
            <ButtonBase key={presetKey(preset)} disabled={loading} aria-pressed={active} onClick={() => handlePreset(preset)}
              sx={{ justifyContent: 'start', flexDirection: { xs: 'column', sm: 'row' }, p: { xs: .75, sm: 1.5 },
                gap: { xs: .5, sm: 1.5 }, borderRadius: 2.5, textAlign: { xs: 'center', sm: 'left' },
                bgcolor: active ? chrome.raised : parchment.paper, color: active ? chrome.text : greenInk.main,
                border: `1px solid ${active ? gold.main : rule}`, '&:hover, &:focus-visible': { outline: `2px solid ${gold.main}` },
                '@media (prefers-reduced-motion: no-preference)': { transition: 'transform 200ms', '&:hover': { transform: 'translateY(-3px)' } } }}>
              <TokenBadge slug={preset.slug ?? charSlugFromName(preset.sheetName)} name={preset.name} size={44} />
              <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                <Typography sx={{ fontWeight: 700, fontSize: { xs: 14, sm: 16 }, lineHeight: 1.2 }}>{preset.name}</Typography>
                <Typography variant="caption">{tr('Nível', 'Level')} {levelOf(preset)}</Typography>
              </Box>
            </ButtonBase>
          );
        })}
      </Box>
      <Box sx={{ bgcolor: parchment.paper, borderRadius: 2.5, border: `1px solid ${rule}`, p: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Typography sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
            {formData.name} · {tr('Nível', 'Level')} {formData.level}
          </Typography>
          <Button disabled={loading} startIcon={<Edit />} aria-expanded={!imported && editing}
            onClick={() => { if (imported) clearImport(); setEditing(imported || !editing); }}>
            {imported ? tr('Preencher à mão', 'Enter manually') : editing ? tr('Recolher', 'Collapse') : tr('Editar dados', 'Edit details')}
          </Button>
        </Box>
        <Stack spacing={2}>
            {/* Imported character summary (read-only) */}
            {imported && (
              <Box sx={{ p: 2, bgcolor: 'background.paper', borderRadius: 1, border: 1, borderColor: 'divider' }}>
                <Typography variant="subtitle1" gutterBottom>
                  {formData.name} — {formData.class} Nv {formData.level}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {formData.maxHP != null && <Chip size="small" label={`HP ${formData.maxHP}`} />}
                  {formData.perception != null && <Chip size="small" label={tr(`Perc ${formatModifier(formData.perception)}`, `Perc ${formatModifier(formData.perception)}`)} />}
                  {formData.saves && <Chip size="small" label={`Fort ${formatModifier(formData.saves.fortitude)}`} />}
                  {formData.saves && <Chip size="small" label={`Ref ${formatModifier(formData.saves.reflex)}`} />}
                  {formData.saves && <Chip size="small" label={`Will ${formatModifier(formData.saves.will)}`} />}
                  {formData.athletics != null && <Chip size="small" label={tr(`Atletismo ${formatModifier(formData.athletics)}`, `Athletics ${formatModifier(formData.athletics)}`)} />}
                  {formData.attackBonus != null && <Chip size="small" label={tr(`Ataque ${formatModifier(formData.attackBonus)}`, `Attack ${formatModifier(formData.attackBonus)}`)} />}
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                  {tr('Valores reais da ficha.', 'Real values from the sheet.')}</Typography>
              </Box>
            )}

            {/* Manual entry (fallback when no sheet is imported) */}
            {!imported && editing && (
              <>
                {/* `minWidth` fixo estourava a caixa num celular; a grade
                    empilha sozinha quando não cabe mais uma coluna. */}
                <Box sx={{ display: 'grid', gridTemplateColumns: FIELD_GRID, gap: 2 }}>
                  <TextField
                    label={tr("Nome", 'Name')}
                    value={formData.name || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  />

                  <TextField
                    label={tr("Nível", 'Level')}
                    type="number"
                    value={formData.level || 1}
                    onChange={(e) => setFormData(prev => ({ ...prev, level: parseInt(e.target.value) || 1 }))}
                    inputProps={{ min: 1, max: 20 }}
                  />

                  <TextField
                    label={tr('PV base', 'Base HP')}
                    type="number"
                    value={formData.baseHP || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, baseHP: parseInt(e.target.value) || undefined }))}
                    inputProps={{ min: 1 }}
                    helperText={tr("Pontos de vida base do personagem", 'Character\'s base Hit Points')}
                  />
                </Box>

                <Box sx={{ display: 'grid', gridTemplateColumns: FIELD_GRID, gap: 2 }}>
                  <FormControl>
                    <InputLabel>{tr('Classe', 'Class')}</InputLabel>
                    <Select
                      value={formData.class || ''}
                      label={tr("Classe", 'Class')}
                      onChange={(e) => setFormData(prev => ({ ...prev, class: e.target.value }))}
                    >
                      <MenuItem value="Druida">{tr('Druida', 'Druid')}</MenuItem>
                      <MenuItem value="Ranger">Ranger</MenuItem>
                      <MenuItem value="Mago">{tr('Mago', 'Wizard')}</MenuItem>
                      <MenuItem value="Feiticeiro">{tr('Feiticeiro', 'Sorcerer')}</MenuItem>
                      <MenuItem value={tr("Outro", 'Other')}>{tr('Outro', 'Other')}</MenuItem>
                    </Select>
                  </FormControl>
                </Box>
              </>
            )}

            {/* Ability Scores (manual entry only) */}
            {!imported && editing && (
              <Box>
                <Typography variant="h6" gutterBottom>
                  {tr('Atributos', 'Attributes')}</Typography>
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))',
                    gap: 2,
                  }}
                >
                  {formData.abilityScores && Object.entries(formData.abilityScores)
                    .filter(([ability]) => ability !== 'breakdown')
                    .map(([ability, score]) => (
                    <TextField
                      key={ability}
                      label={abilityNames[ability] ?? ability}
                      type="number"
                      value={score}
                      onChange={(e) => handleAbilityChange(
                        ability as keyof PlayerCharacter['abilityScores'],
                        parseInt(e.target.value) || 10
                      )}
                      inputProps={{ min: 8, max: 20 }}
                      helperText={formatModifier(getModifier(score))}
                    />
                  ))}
                </Box>
              </Box>
            )}

        </Stack>
        {!imported && <Typography variant="body2" color="text.secondary">
          {tr('Os dados manuais usam aproximações. Importe a ficha para usar os valores reais.', 'Manual values are estimates. Import a sheet to use its actual values.')}
        </Typography>}
      </Box>
      {errors.length > 0 && <Alert severity="error">{errors.join(' ')}</Alert>}
      <Typography variant="h4" component="h2" sx={{ mb: 2 }}>{tr('Escolha a magia', 'Choose a spell')}</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,190px),1fr))',
        '@media (max-width: 470px)': { gridTemplateColumns: 'repeat(2,minmax(0,1fr))' }, gap: { xs: 1.25, sm: 2 } }}>
        {transformationSpells.map(spell => {
          const selected = currentSpell?.id === spell.id;
          return (
            <ButtonBase key={spell.id} aria-pressed={selected} onClick={() => setCurrentSpell(spell)}
              sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'start', borderRadius: 3, overflow: 'hidden',
                bgcolor: chrome.hero, color: chrome.text, boxShadow: `0 0 0 ${selected ? 3 : 1}px ${selected ? gold.main : rule}`,
                '&:focus-visible': { outline: `3px solid ${gold.main}`, outlineOffset: 3 },
                '@media (prefers-reduced-motion: no-preference)': {
                  '& .spell-art': { transition: 'transform 500ms ease' },
                  '&:hover .spell-art, &:focus-visible .spell-art, &[aria-pressed=true] .spell-art': { transform: 'scale(1.09)' },
                  '&[aria-pressed=true]::after': { content: '""', position: 'absolute', inset: 0, pointerEvents: 'none',
                    background: `linear-gradient(110deg, transparent 32%, ${gold.bright}66, transparent 68%)`,
                    animation: `${glint} 620ms ease-out both` },
                } }}>
              <Box sx={{ width: 1, overflow: 'hidden', aspectRatio: '1.23', display: 'grid', alignItems: 'center' }}>
                <SpellArt id={spell.id} />
              </Box>
              <Box sx={{ position: 'absolute', top: 8, left: 8, borderRadius: 1.5, bgcolor: chrome.hero, color: gold.bright,
                px: 1, py: .25, fontWeight: 700, fontSize: '.8rem' }}>{tr('Nível', 'Rank')} {spell.level}</Box>
              {selected && <CheckCircle sx={{ position: 'absolute', top: 8, right: 8, color: gold.bright, bgcolor: chrome.hero, borderRadius: '50%' }} />}
              <Box sx={{ p: 1.25, my: 'auto', overflowWrap: 'anywhere', width: 1 }}>
                <Typography sx={{ fontFamily: displayFont, fontWeight: 700, lineHeight: 1.25 }}>{translateName(spell.name)}</Typography>
                <Typography variant="caption" sx={{ color: gold.bright }}>{spell.forms.length} {tr('formas', 'forms')}</Typography>
              </Box>
            </ButtonBase>
          );
        })}
      </Box>
      {currentSpell && <Box sx={{ position: 'sticky', bottom: 'var(--tabbar-h, 0px)', zIndex: 2, mt: 2, p: 1.5,
        borderRadius: 2, bgcolor: parchment.paper, borderTop: `3px solid ${gold.main}`, display: 'flex', gap: 1,
        alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <Box aria-live="polite">
          <Typography sx={{ fontWeight: 700 }}>{translateName(currentSpell.name)} · {currentSpell.traditions.map(translateTrait).join(', ')}</Typography>
          <Typography variant="body2">{[currentSpell.cast, currentSpell.range, currentSpell.duration].map(translateSpellMeta).join(' · ')}</Typography>
        </Box>
        <Button variant="contained" disabled={loading} endIcon={<ArrowForward />} onClick={handleSubmit}>
          {tr('Escolher forma', 'Choose form')}
        </Button>
      </Box>}
    </Box>
  );
};

export default CharacterInput;
