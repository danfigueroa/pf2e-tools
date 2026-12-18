import { useState } from 'react';
import { Box, Button } from '@mui/material';
import { displayFont, ink } from '../../../theme';
import { tr } from '../../../i18n';
import type { RuleEntry } from '../rules/types';
import { ClassCompare } from './ClassCompare';
import { Grimoire } from './Chapter';
import { cardSx } from './uiTokens';

/**
 * A entrada da criação guiada (3C): por conceito (compara classes e a pessoa escolhe) ou por escolha direta (vai para a
 * Origem ou direto para a Classe). Pular as sugestões é sempre possível, e a escolha vai para o mesmo rascunho do modo livre.
 */
export function EntryStart({ classes, className, canEdit, onPickClass, onOrigin, onClass }: {
  classes: RuleEntry[];
  className?: string;
  canEdit: boolean;
  onPickClass: (id: string) => void;
  onOrigin: () => void;
  onClass: () => void;
}) {
  const [concept, setConcept] = useState(false);
  if (concept) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Box><Button onClick={() => setConcept(false)}>{tr('Voltar', 'Back')}</Button></Box>
        <ClassCompare classes={classes} canEdit={canEdit} onPick={onPickClass} onSkip={onOrigin} />
      </Box>
    );
  }
  return (
    <Box sx={[cardSx, { p: 2, display: 'flex', flexDirection: 'column', gap: 1.25, alignItems: 'flex-start' }]}>
      <Grimoire size={84} />
      <Box component="h2" sx={{ m: 0, font: `700 18px ${displayFont}` }}>{tr('Como você quer começar?', 'How do you want to start?')}</Box>
      <Box sx={{ fontSize: 14, color: ink.secondary }}>
        {tr('Pelo conceito, compare as classes por papel, atributo-chave, complexidade e magia. Pela escolha direta, vá direto ao que já sabe. Dá para mudar tudo depois.',
          'By concept, compare classes by role, key attribute, complexity and magic. By direct choice, go straight to what you already know. You can change everything later.')}
      </Box>
      <Box sx={{ display: 'grid', gap: 1, width: 1, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))' }}>
        <Button variant="contained" onClick={() => setConcept(true)}>{tr('Tenho um conceito', 'I have a concept')}</Button>
        <Button variant="outlined" onClick={onClass}>{className ? tr(`Rever a classe (${className})`, `Review the class (${className})`) : tr('Já sei a classe', 'I know the class')}</Button>
        <Button variant="outlined" onClick={onOrigin}>{tr('Começar pela origem', 'Start with the origin')}</Button>
      </Box>
    </Box>
  );
}
