import { useState, type ReactNode } from 'react';
import { Box, Button, TextField } from '@mui/material';
import { ink, status } from '../../../theme';
import { locale, tr } from '../../../i18n';
import { SearchField } from '../../../components/SearchField';
import { Label, Pill } from './ui';
import { SortControl } from './SortControl';
import {
  ACTION_LABEL, BULK_LABEL, EDITION_LABEL, EMPTY_FILTERS, RARITY_LABEL, type ActionKey, type Edition, type Eligible, type Facets, type PickerFilterState, type SortKey,
} from './filterModel';

const TRADITION: Record<string, string> = { arcane: tr('Arcana', 'Arcane'), divine: tr('Divina', 'Divine'), occult: tr('Oculta', 'Occult'), primal: tr('Primal', 'Primal') };
const ELIGIBLE: Record<Eligible, string> = { all: tr('Todos', 'All'), ok: tr('Só elegíveis', 'Eligible only'), maybe: tr('Elegíveis ou o GM confere', 'Eligible or GM checks') };
const CANTRIP = { all: tr('Todas', 'All'), only: tr('Só truques', 'Cantrips only'), none: tr('Sem truques', 'No cantrips') } as const;
const TRAITS_SHOWN = 24;
const SORT_KEYS: readonly SortKey[] = ['name', 'level', 'rarity'];

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

const Group = ({ label, children }: { label: string; children: ReactNode }) => (
  <Box role="group" aria-label={label} sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, minWidth: 0 }}>
    <Label>{label}</Label>
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>{children}</Box>
  </Box>
);

const Count = ({ of, value }: { of?: Map<string, number>; value: string }) => of
  ? <Box component="span" sx={{ fontSize: 11, opacity: 0.7 }}>{(of.get(value) ?? 0).toLocaleString(locale)}</Box> : null;

/** Lista suspensa nativa: abre por cima de diálogo e gaveta, e no celular usa o seletor do aparelho. */
const NativeSelect = ({ label, value, onChange, children }: { label: string; value: string | number; onChange: (v: string) => void; children: ReactNode }) => (
  <TextField select size="small" label={label} value={value} onChange={(e) => onChange(e.target.value)} slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}>{children}</TextField>
);

/** Número digitado: vazio ou inválido = sem limite. */
const limitOf = (raw: string) => { const n = Number(raw); return raw.trim() === '' || !Number.isFinite(n) ? null : Math.max(0, n); };

/**
 * O painel de filtros avançados do seletor: nível (faixa), ordenação, raridade, ações, elegibilidade, edição, tradição e
 * truque (magias), categoria e preço (itens) e traços (todos os marcados, com busca). Só aparece o que separa a lista.
 */
export function PickerFilters({ facets, value, onChange, traitText, hasPrereq, shownCount, onDone, hideSort, stacked, cleared = EMPTY_FILTERS, sourceName, sortKeys = SORT_KEYS }: {
  facets: Facets;
  value: PickerFilterState;
  onChange: (next: PickerFilterState) => void;
  traitText: (t: string) => string;
  hasPrereq: boolean;
  shownCount: number;
  /** Celular: fecha a gaveta ("Ver N resultados"). */
  onDone?: () => void;
  /** Sem "Ordenar por", para a tela que já tem a própria ordem (o catálogo da mochila ordena por preço). */
  hideSort?: boolean;
  /** Uma coluna só, para caber ao lado da lista. */
  stacked?: boolean;
  /** Para onde o "Limpar filtros" volta. */
  cleared?: PickerFilterState;
  /** O nome do livro; sem ele, o painel não oferece o filtro de livro. */
  sourceName?: (id: string) => string;
  sortKeys?: readonly SortKey[];
}) {
  const [traitQ, setTraitQ] = useState('');
  const [allTraits, setAllTraits] = useState(false);
  const set = (patch: Partial<PickerFilterState>) => onChange({ ...value, ...patch });
  const levels = Array.from({ length: facets.maxLevel - facets.minLevel + 1 }, (_, i) => facets.minLevel + i);
  const term = traitQ.trim().toLowerCase();
  const traitList = facets.traits.filter((t) => !term || t.name.toLowerCase().includes(term) || traitText(t.name).toLowerCase().includes(term));
  const traits = [
    ...[...value.traits, ...value.noTraits].map((name) => ({ name, count: facets.traits.find((t) => t.name === name)?.count ?? 0 })),
    ...traitList.filter((t) => !value.traits.includes(t.name) && !value.noTraits.includes(t.name)),
  ].slice(0, allTraits || term ? 200 : TRAITS_SHOWN + value.traits.length + value.noTraits.length);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: stacked ? 'minmax(0, 1fr)' : { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2 }}>
        {facets.spells && facets.maxLevel > facets.minLevel && (
          <Group label={tr('Rank · os marcados', 'Rank · any selected')}>
            {levels.map((n) => (
              <Pill key={n} look={value.ranks.includes(n) ? 'sel' : 'default'} onClick={() => set({ ranks: toggle(value.ranks, n) })} sx={{ minWidth: 40 }}>
                {n === 0 ? tr('Truque', 'Cantrip') : n}
              </Pill>
            ))}
          </Group>
        )}
        {!facets.spells && facets.maxLevel > facets.minLevel && (
          <Box role="group" aria-label={tr('Nível', 'Level')} sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            <Label>{tr('Nível', 'Level')}</Label>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
              <NativeSelect label={tr('De', 'From')} value={value.minLevel ?? ''} onChange={(v) => { const min = limitOf(v); set({ minLevel: min, ...(min !== null && value.maxLevel !== null && value.maxLevel < min ? { maxLevel: null } : {}) }); }}>
                <option value="">{tr('Qualquer', 'Any')}</option>
                {levels.map((n) => <option key={n} value={n}>{n}</option>)}
              </NativeSelect>
              <NativeSelect label={tr('Até', 'To')} value={value.maxLevel ?? ''} onChange={(v) => { const max = limitOf(v); set({ maxLevel: max, ...(max !== null && value.minLevel !== null && value.minLevel > max ? { minLevel: null } : {}) }); }}>
                <option value="">{tr('Qualquer', 'Any')}</option>
                {[...new Set([...levels, ...(value.maxLevel !== null ? [value.maxLevel] : [])])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{n}</option>)}
              </NativeSelect>
            </Box>
          </Box>
        )}
        {!hideSort && (
          <Group label={tr('Ordenar por', 'Sort by')}>
            <SortControl value={value.sort} keys={sortKeys} onChange={(sort) => set({ sort })} />
          </Group>
        )}
        {hasPrereq && (
          <Group label={tr('Pré-requisitos', 'Prerequisites')}>
            {(Object.keys(ELIGIBLE) as Eligible[]).map((k) => <Pill key={k} look={value.eligible === k ? 'sel' : 'default'} onClick={() => set({ eligible: k })}>{ELIGIBLE[k]}</Pill>)}
          </Group>
        )}
        {facets.rarities.length > 1 && (
          <Group label={tr('Raridade', 'Rarity')}>
            {facets.rarities.map((r) => <Pill key={r} look={value.rarities.includes(r) ? 'sel' : 'default'} onClick={() => set({ rarities: toggle(value.rarities, r) })}>{RARITY_LABEL[r] ?? r}<Count of={facets.counts?.rarities} value={r} /></Pill>)}
          </Group>
        )}
        {facets.actions.length > 1 && (
          <Group label={tr('Ações', 'Actions')}>
            {facets.actions.map((a) => (
              <Pill key={a} look={value.actions.includes(a) ? 'sel' : 'default'} onClick={() => set({ actions: toggle(value.actions, a as ActionKey) })}>{ACTION_LABEL[a]}<Count of={facets.counts?.actions} value={a} /></Pill>
            ))}
          </Group>
        )}
        {facets.editions.length > 1 && (
          <Group label={tr('Edição', 'Edition')}>
            {facets.editions.map((ed) => (
              <Pill key={ed} look={value.editions.includes(ed) ? 'sel' : 'default'} onClick={() => set({ editions: toggle(value.editions, ed as Edition) })}>{EDITION_LABEL[ed]}<Count of={facets.counts?.editions} value={ed} /></Pill>
            ))}
          </Group>
        )}
        {facets.traditions.length > 1 && (
          <Group label={tr('Tradição', 'Tradition')}>
            {facets.traditions.map((t) => <Pill key={t} look={value.traditions.includes(t) ? 'sel' : 'default'} onClick={() => set({ traditions: toggle(value.traditions, t) })}>{TRADITION[t] ?? t}</Pill>)}
          </Group>
        )}
        {facets.spells && (
          <Group label={tr('Truques', 'Cantrips')}>
            {(Object.keys(CANTRIP) as (keyof typeof CANTRIP)[]).map((k) => <Pill key={k} look={value.cantrip === k ? 'sel' : 'default'} onClick={() => set({ cantrip: k })}>{CANTRIP[k]}</Pill>)}
          </Group>
        )}
        {facets.categories.length > 1 && (
          <Group label={tr('Categoria', 'Category')}>
            {facets.categories.map((c) => <Pill key={c} look={value.categories.includes(c) ? 'sel' : 'default'} onClick={() => set({ categories: toggle(value.categories, c) })}>{c}</Pill>)}
          </Group>
        )}
        {facets.prices && (
          <Box role="group" aria-label={tr('Preço', 'Price')} sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            <Label>{tr('Preço', 'Price')}</Label>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
              {([['minPrice', tr('Mínimo', 'Min')], ['maxPrice', tr('Máximo', 'Max')]] as const).map(([key, label]) => (
                <TextField key={key} size="small" type="number" label={label} placeholder={tr('qualquer', 'any')} value={value[key] ?? ''} onChange={(e) => set({ [key]: limitOf(e.target.value) })}
                  slotProps={{ inputLabel: { shrink: true }, input: { endAdornment: <Box component="span" sx={{ color: ink.secondary, fontSize: 13 }}>{tr('po', 'gp')}</Box> }, htmlInput: { min: 0, step: 'any', inputMode: 'decimal' } }} />
              ))}
            </Box>
          </Box>
        )}
        {facets.bulks.length > 1 && (
          <Group label={tr('Volume', 'Bulk')}>
            {facets.bulks.map((b) => <Pill key={b} look={value.bulks.includes(b) ? 'sel' : 'default'} onClick={() => set({ bulks: toggle(value.bulks, b) })}>{BULK_LABEL[b]}<Count of={facets.counts?.bulks} value={b} /></Pill>)}
          </Group>
        )}
        {sourceName && facets.sources.length > 1 && (
          <Box role="group" aria-label={tr('Livro', 'Book')} sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            <Label>{tr('Livro', 'Book')}</Label>
            <NativeSelect label={tr('Fonte', 'Source')} value={value.source} onChange={(source) => set({ source })}>
              <option value="">{tr('Qualquer', 'Any')}</option>
              {facets.sources.map((id) => ({ id, name: sourceName(id), n: facets.counts?.source.get(id) ?? 0 })).filter((x) => x.n > 0 || x.id === value.source || !facets.counts)
                .sort((a, b) => a.name.localeCompare(b.name, locale)).map((x) => <option key={x.id} value={x.id}>{facets.counts ? `${x.name} (${x.n.toLocaleString(locale)})` : x.name}</option>)}
            </NativeSelect>
          </Box>
        )}
      </Box>

      {facets.traits.length > 0 && (
        <Box role="group" aria-label={tr('Traços', 'Traits')} sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Label>{tr('Traços', 'Traits')}</Label>
            {(['all', 'any'] as const).map((m) => (
              <Pill key={m} look={value.traitMode === m ? 'sel' : 'default'} onClick={() => set({ traitMode: m })} sx={{ minHeight: { xs: 36, sm: 28 }, fontSize: 13 }}>
                {m === 'all' ? tr('Todos os marcados', 'All selected') : tr('Qualquer um', 'Any selected')}</Pill>
            ))}
            <SearchField height={36} fontSize={14} value={traitQ} onChange={setTraitQ} label={tr('Buscar traço', 'Search trait')} placeholder={tr('Buscar traço', 'Search trait')} sx={stacked ? { width: 1 } : { ml: { sm: 'auto' }, width: { xs: 1, sm: 220 } }} />
          </Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
            {traits.map((t) => (
              <Pill key={t.name} look={value.traits.includes(t.name) ? 'sel' : 'default'} onClick={() => set(value.noTraits.includes(t.name) ? { noTraits: value.noTraits.filter((x) => x !== t.name) }
                : value.traits.includes(t.name) ? { traits: value.traits.filter((x) => x !== t.name), noTraits: [...value.noTraits, t.name] } : { traits: [...value.traits, t.name] })}
                sx={{ minHeight: { xs: 36, sm: 30 }, ...(value.noTraits.includes(t.name) && { textDecoration: 'line-through', borderColor: status.error, color: status.error }) }}>
                {traitText(t.name)}<Box component="span" sx={{ fontSize: 11, opacity: 0.7 }}>{t.count.toLocaleString(locale)}</Box>
              </Pill>
            ))}
            {!term && !allTraits && facets.traits.length > TRAITS_SHOWN && (
              <Pill look="add" onClick={() => setAllTraits(true)}>{tr(`+ ${facets.traits.length - TRAITS_SHOWN} traços`, `+ ${facets.traits.length - TRAITS_SHOWN} traits`)}</Pill>
            )}
          </Box>
        </Box>
      )}

      {facets.traits.length > 0 && <Box sx={{ fontSize: 13, color: ink.secondary, mt: -1 }}>{tr('Toque uma vez para exigir o traço, duas para excluir, três para tirar.', 'Tap once to require a trait, twice to exclude it, three times to clear it.')}</Box>}

      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
        <Button onClick={() => onChange({ ...cleared, sort: value.sort })}>{tr('Limpar filtros', 'Clear filters')}</Button>
        {onDone && <Button variant="contained" onClick={onDone}>{tr(`Ver ${shownCount.toLocaleString(locale)} resultado${shownCount === 1 ? '' : 's'}`, `Show ${shownCount.toLocaleString(locale)} result${shownCount === 1 ? '' : 's'}`)}</Button>}
      </Box>
    </Box>
  );
}
