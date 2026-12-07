import { useState } from 'react';
import { ButtonBase, Popover } from '@mui/material';
import { tr } from '../../../i18n';
import { fetchTraitRule, type AonRule } from '../../../services/rules';
import { traitName } from '../../character-viewer/weaponTraits';
import { RuleBody } from '../../monster-scaler/components/RuleTip';
import { ContentBadge } from './ui';
import { ABOVE_DIALOG } from './uiTokens';

/**
 * Um traço que se lê ao tocar: a regra do termo puro ("Deadly d8" → Deadly), em português pelo servidor, a mesma da
 * Ficha. Popover e não tooltip, porque o Criador é usado no celular. Não use dentro de uma linha clicável (botão dentro
 * de botão): ali o traço fica só como selo.
 */
export function TraitBadge({ trait, label }: { trait: string; label: string }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [rule, setRule] = useState<AonRule | null>(null);
  const [loading, setLoading] = useState(false);
  const open = (el: HTMLElement) => {
    setAnchor(el);
    setRule(null);
    setLoading(true);
    void fetchTraitRule(traitName(trait)).then((found) => { setRule(found); setLoading(false); });
  };
  return (
    <>
      <ButtonBase onClick={(e) => open(e.currentTarget)} aria-haspopup="dialog"
        aria-label={tr(`Traço ${label}: ler a regra`, `Trait ${label}: read the rule`)} sx={{ borderRadius: '4px', '& > span': { borderStyle: 'dashed' } }}>
        <ContentBadge kind="trait">{label}</ContentBadge>
      </ButtonBase>
      <Popover open={!!anchor} anchorEl={anchor} onClose={() => setAnchor(null)} sx={ABOVE_DIALOG}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }} transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{ paper: { sx: { maxWidth: 'min(420px, calc(100vw - 24px))', p: 1.5, border: '1px solid', borderColor: 'divider' } } }}>
        <RuleBody rule={rule} loading={loading} />
      </Popover>
    </>
  );
}
