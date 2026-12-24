import { FolioSelect } from './ui';
import { Backpack } from '@mui/icons-material';
import { ItemPortrait } from '../../../components/item-portraits/ItemPortrait';
import { useState } from 'react';
import { Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Link, MenuItem, Radio, Stack } from '@mui/material';
import { tr } from '../../../i18n';
import type { RuleEntry } from '../rules/types';
import type { MesaRules } from '../types';
import { allowedAtTable } from '../mesaRules';
import { CLASS_KITS, type KitLine } from './classKits';
import { formatGp } from './equipmentModel';
import { itemName } from './itemText';
import { Stepper } from './equipUi';
import type { BagLine } from './ItemCatalog';

/** Kits publicados (Player Core pg. 268, Player Core 2 pg. 277): o preço publicado fica ao lado da soma dos itens,
 *  que pode diferir (o do Rogue já difere na fonte; o do Sorcerer inclui as opções). As opções da página ficam fora
 *  do preço publicado e entram marcadas uma a uma; a arma favorita vem da divindade escolhida. A prévia é editável. */
export function ClassKitDialog({ lookup, className, deityWeapons = [], rules, remaining, onAdd, onClose }: {
  lookup: (id: string) => RuleEntry | undefined; className?: string; deityWeapons?: RuleEntry[];
  rules: MesaRules | null; remaining: number; onAdd: (lines: BagLine[]) => void; onClose: () => void;
}) {
  const kits = CLASS_KITS.filter((kit) => {
    const entry = lookup(kit.id);
    return entry && allowedAtTable(entry, rules) !== false;
  });
  const [selected, setSelected] = useState(() => kits.find((kit) => lookup(kit.id)?.name === className + ' Kit')?.id ?? kits[0]?.id);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [picked, setPicked] = useState<number[]>([]);
  const kit = kits.find((k) => k.id === selected);
  const page = kit ? lookup(kit.id)?.source?.page : undefined;
  // Opções da página, depois uma por arma favorita da divindade escolhida.
  const pageOptions = kit?.options?.length ?? 0;
  const options: KitLine[][] = [...(kit?.options ?? []), ...(kit?.deityWeapon ? deityWeapons.map((w): KitLine[] => [[w.id, 1]]) : [])];
  const toggle = (i: number) => setPicked((prev) => kit?.alt && i < pageOptions
    ? (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev.filter((x) => x >= pageOptions), i])
    : (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));
  const defaults = new Map<string, number>();
  for (const [id, qty] of [...(kit?.items ?? []), ...picked.flatMap((i) => options[i] ?? [])]) defaults.set(id, (defaults.get(id) ?? 0) + qty);
  const lines = [...defaults].map(([id, qty]) => ({ id, qty: quantities[id] ?? qty, acquired: 'bought' as const }));
  const optionLabel = (option: KitLine[]) => option.map(([id, qty]) => `${qty > 1 ? qty + '× ' : ''}${itemName(lookup(id)?.name ?? id)}`).join(' + ');
  const optionPrice = (option: KitLine[]) => option.reduce((sum, [id, qty]) => sum + (lookup(id)?.item?.price?.gp ?? 0) * qty, 0);
  const bought = lines.filter((line) => line.qty > 0);
  const complete = bought.every(({ id }) => lookup(id)?.item?.price != null);
  const total = bought.reduce((sum, line) => sum + (lookup(line.id)?.item?.price?.gp ?? 0) * line.qty, 0);
  return (
    <Dialog open fullWidth maxWidth="xs" onClose={onClose} aria-labelledby="kit-title">
      <DialogTitle id="kit-title">{tr('Kits de classe', 'Class kits')}</DialogTitle>
      <DialogContent dividers>
        {kit ? <Stack spacing={1.5}>
          <FolioSelect icon={<Backpack />} label={tr('Kit publicado', 'Published kit')} value={selected}
            onChange={(e) => { setSelected(e.target.value); setQuantities({}); setPicked([]); }}>
            {kits.map((k) => <MenuItem key={k.id} value={k.id}>{lookup(k.id)?.name}</MenuItem>)}
          </FolioSelect>
          <Box><Link href={'https://2e.aonprd.com' + lookup(kit.id)?.aon?.url} target="_blank" rel="noopener noreferrer">
            {lookup(kit.id)?.source?.id === 'source:source-216' ? 'Player Core' : 'Player Core 2'} · {page}
          </Link> · {tr('Preço publicado', 'Published price')} {formatGp(kit.price)}</Box>
          {(options.length > 0 || kit.deityWeapon) && <Box component="fieldset" sx={{ border: 0, m: 0, p: 0 }}>
            <Box component="legend" sx={{ fontWeight: 700, p: 0 }}>{kit.alt
              ? tr('Opções (escolha uma; fora do preço publicado)', 'Options (pick one; not in the published price)')
              : tr('Opções (fora do preço publicado)', 'Options (not in the published price)')}</Box>
            {options.map((option, i) => {
              const isDeity = i >= pageOptions;
              const Control = kit.alt && !isDeity ? Radio : Checkbox;
              return <FormControlLabel key={i} sx={{ display: 'flex', mr: 0 }}
                control={<Control size="small" checked={picked.includes(i)} onChange={() => toggle(i)} />}
                label={(isDeity ? tr('Arma favorita: ', 'Favored weapon: ') : '') + `${optionLabel(option)} · ${formatGp(optionPrice(option))}`} />;
            })}
            {kit.deityWeapon && !deityWeapons.length && <Box sx={{ fontSize: 13 }}>{tr('A arma favorita aparece aqui quando a divindade escolhida tem uma arma que se compra.', "The favored weapon appears here once your chosen deity has one you can buy.")}</Box>}
          </Box>}
          {lines.map(({ id, qty }) => {
            const entry = lookup(id);
            const label = entry ? itemName(entry.name) : id;
            const price = entry?.item?.price;
            return <Box key={id} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              {entry && <ItemPortrait name={entry.name} id={entry.aon?.id} size={36} />}
              <Box sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{label}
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
