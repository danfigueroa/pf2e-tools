import { FolioSelect } from './ui';
import { AutoAwesome, AutoStories } from '@mui/icons-material';
import { Box, Button, MenuItem } from '@mui/material';
import { tr } from '../../../i18n';
import { ink } from '../../../theme';
import type { FeatureChoice } from '../engine/featureChoices';

/** A escolha que uma característica de classe pede (bênção, modificação, portão…): as opções, o que a escolhida faz e o texto da regra. */
export function FeatureChoiceField({ choice, planned = false, canEdit, onChange, onRead }: {
  choice: FeatureChoice;
  /** Nível ainda não alcançado: vazio não é erro. */
  planned?: boolean;
  canEdit: boolean;
  onChange: (value: string | null) => void;
  onRead: (f: { name: string; id?: string }) => void;
}) {
  const selected = choice.options.find((o) => o.value === choice.chosen);
  return (
    <Box data-builder-slot={choice.key} sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, minWidth: 0, mt: 0.75 }}>
      <FolioSelect icon={<AutoAwesome />} label={choice.label} value={choice.chosen ?? ''} disabled={!canEdit} error={!choice.chosen && !planned}
        selectedName={selected?.label} meta={selected?.hint}
        onChange={(e) => onChange(e.target.value || null)}>
        <MenuItem value="">{tr('Escolher…', 'Choose…')}</MenuItem>
        {choice.options.map((o) => (
          <MenuItem key={o.value} value={o.value} sx={{ whiteSpace: 'normal' }}>
            <Box sx={{ maxWidth: 560 }}>
              <Box>{o.label}</Box>
              {o.hint && <Box sx={{ fontSize: 13, color: ink.secondary }}>{o.hint}</Box>}
            </Box>
          </MenuItem>
        ))}
      </FolioSelect>
      <Button size="small" startIcon={<AutoStories />} sx={{ alignSelf: 'flex-start', textAlign: 'left', overflowWrap: 'anywhere' }} onClick={() => onRead(choice.read)}>
        {tr(`O que cada opção faz: ler ${choice.read.name}`, `What each option does: read ${choice.read.name}`)}
      </Button>
    </Box>
  );
}
