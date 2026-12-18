import { Box } from '@mui/material';
import { tr } from '../../../i18n';
import { ink } from '../../../theme';
import { TermLink } from './TermLink';
import type { RuleTerm } from './ruleTerms';

/** "Termos desta etapa": cada termo abre a página da regra (traduzida) por toque ou teclado, sem depender de hover. */
export function TermStrip({ terms }: { terms: { term: RuleTerm; label: string }[] }) {
  return (
    <Box component="nav" aria-label={tr('Termos desta etapa', 'Terms in this step')}
      sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 1.25, rowGap: 0.5, fontSize: 13, color: ink.secondary,
        '@media (pointer: coarse)': { alignItems: 'center', rowGap: 0, '& button': { minHeight: 40, px: 0.5 } } }}>
      <span>{tr('Termos desta etapa:', 'Terms in this step:')}</span>
      {terms.map(({ term, label }) => <TermLink key={term.id} term={term}>{label}</TermLink>)}
    </Box>
  );
}
