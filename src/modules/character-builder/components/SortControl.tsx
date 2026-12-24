import { Box, ButtonBase } from '@mui/material';
import { ArrowDownward as DownIcon, ArrowUpward as UpIcon } from '@mui/icons-material';
import { greenInk, ink, parchment, rule } from '../../../theme';
import { tr } from '../../../i18n';
import { directionText, SORT_LABEL, type SortBy, type SortKey } from './filterModel';

/** "Ordenar por" com o critério e, ao lado, o botão que inverte entre crescente e decrescente. */
export function SortControl<K extends SortKey>({ value, keys, onChange }: { value: SortBy<K>; keys: readonly K[]; onChange: (next: SortBy<K>) => void }) {
  const text = directionText(value);
  return (
    <Box role="group" aria-label={tr('Ordenar', 'Sort')} sx={{
      display: 'inline-flex', alignItems: 'stretch', height: { xs: 40, sm: 34 }, border: `1px solid ${rule}`, borderRadius: '10px', overflow: 'hidden', bgcolor: parchment.paper, maxWidth: '100%',
      '&:focus-within': { borderColor: greenInk.main },
    }}>
      <Box component="select" aria-label={tr('Ordenar por', 'Sort by')} value={value.key} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => onChange({ ...value, key: e.target.value as K })}
        sx={{ border: 0, outline: 0, font: 'inherit', fontSize: 14, fontWeight: 600, color: ink.primary, bgcolor: parchment.paper, pl: 1.25, pr: 0.5, minWidth: 0, cursor: 'pointer' }}>
        {keys.map((k) => <option key={k} value={k}>{SORT_LABEL[k]}</option>)}
      </Box>
      <ButtonBase onClick={() => onChange({ ...value, dir: value.dir === 'asc' ? 'desc' : 'asc' })} title={tr('Inverter a ordem', 'Reverse the order')}
        aria-label={tr(`${text}. Inverter a ordem`, `${text}. Reverse the order`)} data-view=""
        sx={{ gap: 0.5, px: 1, fontSize: 13, color: greenInk.main, fontWeight: 600, borderLeft: `1px solid ${rule}`, whiteSpace: 'nowrap', '&:hover': { bgcolor: parchment.sunken } }}>
        {value.dir === 'asc' ? <UpIcon sx={{ fontSize: 17 }} /> : <DownIcon sx={{ fontSize: 17 }} />}{text}
      </ButtonBase>
    </Box>
  );
}
