import { Box, Button, MenuItem, TextField } from '@mui/material';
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
  const hint = choice.options.find((o) => o.value === choice.chosen)?.hint;
  return (
    <Box data-builder-slot={choice.key} sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, minWidth: 0, mt: 0.75 }}>
      <TextField select size="small" fullWidth label={choice.label} value={choice.chosen ?? ''} disabled={!canEdit} error={!choice.chosen && !planned}
        slotProps={{ select: { renderValue: (v) => choice.options.find((o) => o.value === v)?.label ?? '' } }}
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
      </TextField>
      {hint && <Box sx={{ fontSize: 13, color: ink.secondary }}>{hint}</Box>}
      <Button size="small" sx={{ alignSelf: 'flex-start' }} onClick={() => onRead(choice.read)}>
        {tr(`O que cada opção faz: ler ${choice.read.name}`, `What each option does: read ${choice.read.name}`)}
      </Button>
    </Box>
  );
}
