import { useState, type ReactNode } from 'react';
import { ButtonBase } from '@mui/material';
import { RuleDialog } from './RuleDialog';
import type { RuleTerm } from './ruleTerms';

/**
 * Um termo de regra no texto (sentido, tamanho, regra variante): tocar abre a página do livro traduzida, pelo ID da
 * AON. Não use dentro de linha clicável (botão dentro de botão).
 */
export function TermLink({ term, children }: { term: RuleTerm; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ButtonBase data-view="" onClick={(e) => { e.stopPropagation(); setOpen(true); }}
        sx={{ font: 'inherit', color: 'inherit', verticalAlign: 'baseline', textDecoration: 'underline dotted', textUnderlineOffset: '3px', textDecorationThickness: '1px', borderRadius: '3px' }}>
        {children}
      </ButtonBase>
      <RuleDialog reading={open ? { title: typeof children === 'string' ? children : term.name, request: { type: 'special', name: `${term.name} [${term.id}]` } } : null}
        onClose={() => setOpen(false)} />
    </>
  );
}
