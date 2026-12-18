import { useState } from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Link, MenuItem, Stack, TextField } from '@mui/material';
import { tr } from '../../../i18n';
import type { RuleEntry } from '../rules/types';
import type { MesaRules } from '../types';
import { allowedAtTable } from '../mesaRules';
import { CLASS_KITS } from './classKits';
import { formatGp } from './equipmentModel';
import { itemName } from './itemText';
import { Stepper } from './equipUi';
import type { BagLine } from './ItemCatalog';

/** Kits publicados (Player Core pg. 268, Player Core 2 pg. 277): o preço publicado fica ao lado da soma dos itens,
 *  que pode diferir (o do Rogue já difere na fonte; o do Sorcerer inclui as opções). A prévia é editável. */
export function ClassKitDialog({ lookup, className, rules, remaining, onAdd, onClose }: {
  lookup: (id: string) => RuleEntry | undefined; className?: string; rules: MesaRules | null; remaining: number;
  onAdd: (lines: BagLine[]) => void; onClose: () => void;
}) {
  const kits = CLASS_KITS.filter((kit) => {
    const entry = lookup(kit.id);
    return entry && allowedAtTable(entry, rules) !== false;
  });
  const [selected, setSelected] = useState(() => kits.find((kit) => lookup(kit.id)?.name === className + ' Kit')?.id ?? kits[0]?.id);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const kit = kits.find((k) => k.id === selected);
  const page = kit ? lookup(kit.id)?.source?.page : undefined;
  const lines = (kit?.items ?? []).map(([id, qty]) => ({ id, qty: quantities[id] ?? qty, acquired: 'bought' as const }));
  const bought = lines.filter((line) => line.qty > 0);
  const complete = bought.every(({ id }) => lookup(id)?.item?.price != null);
  const total = bought.reduce((sum, line) => sum + (lookup(line.id)?.item?.price?.gp ?? 0) * line.qty, 0);
  return (
    <Dialog open fullWidth maxWidth="xs" onClose={onClose} aria-labelledby="kit-title">
      <DialogTitle id="kit-title">{tr('Kits de classe', 'Class kits')}</DialogTitle>
      <DialogContent dividers>
        {kit ? <Stack spacing={1.5}>
          <TextField select size="small" label={tr('Kit publicado', 'Published kit')} value={selected}
            onChange={(e) => { setSelected(e.target.value); setQuantities({}); }}>
            {kits.map((k) => <MenuItem key={k.id} value={k.id}>{lookup(k.id)?.name}</MenuItem>)}
          </TextField>
          <Box><Link href={'https://2e.aonprd.com' + lookup(kit.id)?.aon?.url} target="_blank" rel="noopener noreferrer">
            {lookup(kit.id)?.source?.id === 'source:source-216' ? 'Player Core' : 'Player Core 2'} · {page}
          </Link> · {tr('Preço publicado', 'Published price')} {formatGp(kit.price)}</Box>
          {lines.map(({ id, qty }) => {
            const entry = lookup(id);
            const label = entry ? itemName(entry.name) : id;
            const price = entry?.item?.price;
            return <Box key={id} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>{label}
                <Box sx={{ fontSize: 12 }}>{price ? formatGp(price.gp) : tr('Preço indisponível', 'Price unavailable')}</Box>
              </Box>
              <Stepper label={label} min={0} value={qty} onChange={(n) => setQuantities((prev) => ({ ...prev, [id]: n }))} />
            </Box>;
          })}
          <Box aria-live="polite">{complete
            ? tr(`Total dos itens: ${formatGp(total)} · saldo: ${formatGp(remaining - total)}`, `Item total: ${formatGp(total)} · balance: ${formatGp(remaining - total)}`)
            : tr('Há itens sem preço no catálogo. Zere a quantidade para excluí-los desta compra.', 'Some items have no catalog price. Set their quantity to zero to exclude them from this purchase.')}</Box>
        </Stack> : tr('Nenhum kit disponível no catálogo da mesa.', 'No kits are available in the table catalog.')}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{tr('Cancelar', 'Cancel')}</Button>
        <Button variant="contained" disabled={!complete || !bought.length} onClick={() => { onAdd(bought); onClose(); }}>{tr('Comprar itens', 'Buy items')}</Button>
      </DialogActions>
    </Dialog>
  );
}
