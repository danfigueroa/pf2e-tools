import { useState } from 'react';
import { Box, ButtonBase } from '@mui/material';
import { ChevronRight as OpenIcon } from '@mui/icons-material';
import { ink, rule } from '../../../theme';
import { tr } from '../../../i18n';
import type { SkillKey } from '../engine/types';
import { RuleDialog, type Reading } from './RuleDialog';
import { LORE_ACTIONS, SKILL_ACTIONS, SKILL_INTRO, type SkillAction } from './skillRules';
import { ActionGlyph, Label } from './ui';

const LORE_INTRO = tr('Conhecimento especializado num tema estreito. Cada Lore conta como uma perícia à parte (Player Core pg. 248).',
  'Specialized knowledge of a narrow topic. Each Lore counts as its own skill (Player Core p. 248).');

/**
 * O que uma perícia faz e as ações dela (sem treino e treinado, como o Player Core), cada uma abrindo a descrição
 * traduzida da AON por cima. `skill: 'lore'` para os Lores.
 */
export function SkillReference({ skill, name, rank, onClose }: { skill: SkillKey | 'lore' | null; name: string; rank: number; onClose: () => void }) {
  const [action, setAction] = useState<Reading | null>(null);
  if (!skill) return null;
  const list = skill === 'lore' ? LORE_ACTIONS : SKILL_ACTIONS[skill];
  const intro = skill === 'lore' ? LORE_INTRO : SKILL_INTRO[skill].text;
  const group = (title: string, items: SkillAction[], locked: boolean) => items.length > 0 && (
    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
      <Label sx={{ mb: 0.5 }}>{title}</Label>
      {items.map((a, i) => (
        <ButtonBase key={a.id} data-view="" onClick={() => setAction({ title: a.name, request: { type: 'special', name: `${a.name} [${a.id}]` } })}
          sx={{ display: 'flex', gap: 1, alignItems: 'center', justifyContent: 'flex-start', minHeight: 44, textAlign: 'left',
            borderTop: i ? `1px solid ${rule}` : 0, color: locked ? ink.secondary : 'inherit' }}>
          <ActionGlyph actions={a.actions} size={14} />
          <Box component="span" sx={{ flex: 1, fontWeight: 600 }}>{a.name}</Box>
          <OpenIcon fontSize="small" sx={{ color: ink.secondary }} />
        </ButtonBase>
      ))}
    </Box>
  );
  const extra = (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      {group(tr('Qualquer um pode', 'Anyone can'), list.untrained, false)}
      {group(rank ? tr('Treinado (você é)', 'Trained (you are)') : tr('Só treinado (você ainda não é)', 'Trained only (you are not yet)'), list.trained, !rank)}
      <Box sx={{ fontSize: 12, color: ink.secondary }}>{tr('Toque numa ação para ler a regra completa.', 'Tap an action to read the full rule.')}</Box>
    </Box>
  );
  return (
    <>
      <RuleDialog reading={{ title: name, text: intro, extra }} onClose={onClose} />
      <RuleDialog reading={action} onClose={() => setAction(null)} />
    </>
  );
}
