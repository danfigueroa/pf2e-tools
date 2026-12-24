import { ItemPortrait } from '../../../components/item-portraits/ItemPortrait';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, ButtonBase, Dialog, Drawer, IconButton, MenuItem, TextField, useMediaQuery, useTheme } from '@mui/material';
import { chrome, displayFont, gold, green, greenInk, ink, parchment, rule, status } from '../../../theme';
import { locale, tr } from '../../../i18n';
import type { RuleEntry } from '../rules/types';
import type { MesaRules } from '../types';
import type { ResolvedItem } from '../engine/equipment';
import { allowedAtTable } from '../mesaRules';
import { useTraitLabels } from '../../character-viewer/components/useTraitLabels';
import { ActionGlyph, ContentBadge, Label, LevelBox, Pill } from './ui';
import { ABOVE_DIALOG, goldButtonSx, tint } from './uiTokens';
import { ItemGlyph, PlusButton, Segmented, Stepper, StrokeIcon } from './equipUi';
import { formatBulk, formatGp, ICON_PATH, itemFacts, itemTraits, itemKind } from './equipmentModel';
import {
  baseIndex, CATALOG_TABS, facetOptions, itemProfile, NATURE_LABEL, natureCounts, NATURES, passesFacets,
  type FacetOption, type FacetSelection, type Nature, type TabKey,
} from './itemFacets';
import { SearchField } from '../../../components/SearchField';
import { sources } from '../rules';
import { activeCount, activeFilters, compareBy, EMPTY_FILTERS, facetsOf, matchesSearch, passes, type PickerFilterState, type SortKey } from './filterModel';
import { SortControl } from './SortControl';
import { PickerFilters } from './PickerFilters';
import { descriptionRequest } from './descriptionRequest';
import { itemCategoryLabel, itemName, useItemNames } from './itemText';
import { TraitBadge } from './TraitBadge';

const DescriptionContent = lazy(() =>
  import('../../character-viewer/components/DescriptionContent').then((m) => ({ default: m.DescriptionContent })));

const PAGE = 120;
/** Faceta com mais valores que isto mostra os maiores e um "+ N". */
const MAX_PILLS = 8;
const SORT_KEYS: readonly SortKey[] = ['level', 'name', 'price', 'bulk', 'rarity'];

export interface BagLine {
  id: string;
  qty: number;
  acquired: 'bought' | 'given';
  container?: string;
}

/** O catálogo abre no nível do personagem, do menor para o maior nível. */
const startFilters = (level: number): PickerFilterState => ({ ...EMPTY_FILTERS, maxLevel: level, sort: { key: 'level', dir: 'asc' } });

/**
 * Catálogo com sacola: categorias, filtros por tipo, busca, "até o nível", "permitido na mesa",
 * "cabe no dinheiro" e ordem nos dois sentidos; o "+" põe na sacola e vira contador; a ficha do item tem quantidade, Comprar/Ganhei e onde guardar. A sacola
 * mostra o total e quanto sobra, e adiciona tudo de uma vez. Ficar sem dinheiro avisa, não trava.
 */
export function ItemCatalog({ open, entries, level, remaining, mesaRules, containers, loading, startTab = 'catalog', onAdd, onAddCustom, onClose }: {
  open: boolean;
  /** Abre direto em "Item caseiro". */
  startTab?: 'catalog' | 'custom';
  /** Itens do catálogo (já sem os grupos sem preço). */
  entries: RuleEntry[];
  level: number;
  /** Dinheiro livre agora, em po. */
  remaining: number;
  mesaRules: MesaRules | null;
  containers: ResolvedItem[];
  loading?: boolean;
  onAdd: (lines: BagLine[]) => void;
  onAddCustom: (name: string, qty: number, acquired: 'bought' | 'given') => void;
  onClose: () => void;
}) {
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('md'));
  const ptNames = useItemNames();
  const nameOf = (e: RuleEntry) => itemName(e.name, e.homebrew);
  const [tab, setTab] = useState<'catalog' | 'custom'>(startTab);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState<TabKey>('all');
  const [nature, setNature] = useState<Nature | ''>('');
  const [facetSel, setFacetSel] = useState<FacetSelection>({});
  const [filters, setFilters] = useState<PickerFilterState>(() => startFilters(level));
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [affordable, setAffordable] = useState(false);
  const [openFacets, setOpenFacets] = useState<string[]>([]);
  const [books, setBooks] = useState<Map<string, string>>(() => new Map());
  const [tableOnly, setTableOnly] = useState(true);
  const [limit, setLimit] = useState(PAGE);
  const resultList = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [bag, setBag] = useState<BagLine[]>([]);
  const [draft, setDraft] = useState<{ qty: number; acquired: 'bought' | 'given'; container: string }>({ qty: 1, acquired: 'bought', container: '' });
  const [sheetOpen, setSheetOpen] = useState(false);
  const customName = useRef<HTMLInputElement>(null);
  const [customQty, setCustomQty] = useState(1);
  const [customAcq, setCustomAcq] = useState<'bought' | 'given'>('given');

  const byId = useMemo(() => new Map(entries.map((e) => [e.id, e])), [entries]);
  // Aba, natureza e facetas de cada item, uma vez por lista (a base da arma/armadura específica vem por `baseItem`).
  const profiles = useMemo(() => {
    const index = baseIndex(entries);
    return new Map(entries.map((e) => [e.id, itemProfile(e, index)]));
  }, [entries]);
  useEffect(() => {
    let alive = true;
    void sources().then((list) => { if (alive) setBooks(new Map(list.map((b) => [b.id, b.name]))); }).catch(() => {});
    return () => { alive = false; };
  }, []);
  const sourceName = (id: string) => books.get(id) ?? (id === 'mesa' ? tr('Conteúdo da mesa', 'Table content') : id);
  const inBag = useMemo(() => new Set(bag.map((l) => l.id)), [bag]);
  // Antes dos filtros do painel: é daqui que ele tira o que oferecer, para um filtro ligado não apagar os outros.
  const found = useMemo(() => entries.filter((e) => (
    (!tableOnly || allowedAtTable(e, mesaRules) !== false) &&
    (!affordable || inBag.has(e.id) || (e.item?.price !== undefined && e.item.price.gp <= remaining)) &&
    matchesSearch([itemName(e.name, e.homebrew), e.name, ...(e.previousNames ?? [])], q)
  // `ptNames`: a busca e a ordem usam o nome em português, que chega depois (`itemName` lê a lista carregada).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  )), [entries, tableOnly, mesaRules, affordable, inBag, remaining, q, ptNames]);
  const matched = useMemo(() => found.filter((e) => passes(e, filters)), [found, filters]);
  const inTab = useMemo(() => (category === 'all' ? matched : matched.filter((e) => profiles.get(e.id)?.tab === category)), [matched, category, profiles]);
  const tabProfiles = useMemo(() => inTab.map((e) => profiles.get(e.id)!), [inTab, profiles]);
  // As abas contam com a natureza escolhida: "Mágicos" mostra quantas armaduras mágicas há.
  const counts = useMemo(() => {
    const out = new Map<TabKey, number>(CATALOG_TABS.map((t) => [t.key, 0]));
    for (const e of matched) {
      const p = profiles.get(e.id)!;
      if (nature && p.nature !== nature) continue;
      out.set(p.tab, (out.get(p.tab) ?? 0) + 1);
      out.set('all', (out.get('all') ?? 0) + 1);
    }
    return out;
  }, [matched, profiles, nature]);
  const natures = useMemo(() => natureCounts(tabProfiles, facetSel), [tabProfiles, facetSel]);
  const facetRows = useMemo(() => facetOptions(category, tabProfiles, nature, facetSel), [category, tabProfiles, nature, facetSel]);
  const moreFacets = useMemo(() => {
    if (phone && !filtersOpen) return null;
    const list = found.filter((e) => { const p = profiles.get(e.id)!; return (category === 'all' || p.tab === category) && passesFacets(p, nature, facetSel); });
    return { ...facetsOf(list, filters), categories: [] };
  }, [phone, filtersOpen, found, profiles, category, nature, facetSel, filters]);
  const capped = filters.minLevel === null && filters.maxLevel === level;
  const nMore = activeCount(capped ? { ...filters, maxLevel: null } : filters);
  const traitText = useTraitLabels(useMemo(() => [...(moreFacets?.traits.map((t) => t.name) ?? []), ...filters.traits, ...filters.noTraits], [moreFacets, filters.traits, filters.noTraits]));
  const results = useMemo(() => {
    return inTab.filter((e) => passesFacets(profiles.get(e.id)!, nature, facetSel)).sort(compareBy(filters.sort, (e) => itemName(e.name, e.homebrew)));
  // `ptNames`: a busca e a ordem usam o nome em português, que chega depois (`itemName` lê a lista carregada).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inTab, profiles, nature, facetSel, filters.sort, ptNames]);

  const resetResults = () => {
    setLimit(PAGE);
    if (resultList.current) resultList.current.scrollTop = 0;
  };
  // A natureza fica ao trocar de aba (Mágicos em Armaduras → Armas segue Mágicos); as facetas são de cada aba e zeram.
  const changeCategory = (next: TabKey) => {
    if (next === category) return;
    setCategory(next);
    setFacetSel({});
    resetResults();
  };
  const pickNature = (next: Nature | '') => { setNature(next); resetResults(); };
  const pickFacet = (key: string, value: string) => { setFacetSel((prev) => { const on = prev[key] ?? []; return { ...prev, [key]: on.includes(value) ? on.filter((v) => v !== value) : [...on, value] }; }); resetResults(); };
  const changeFilters = (next: PickerFilterState) => { setFilters(next); resetResults(); };
  const nFacets = Object.values(facetSel).reduce((n, v) => n + v.length, 0);
  const anyFilter = !!nature || nFacets > 0 || nMore > 0 || affordable;
  const clearFilters = () => { setNature(''); setFacetSel({}); setAffordable(false); setFilters({ ...startFilters(level), sort: filters.sort }); resetResults(); };
  // Tudo o que está ligado, numa fileira só: cada etiqueta tira o próprio filtro.
  const chips = [
    ...facetRows.flatMap(({ def }) => (facetSel[def.key] ?? []).map((v) => ({ key: `${def.key}:${v}`, label: def.valueLabel(v), off: () => pickFacet(def.key, v) }))),
    ...activeFilters(filters, { trait: traitText, source: sourceName }).filter((f) => !(capped && f.key === 'level')).map((f) => ({ key: f.key, label: f.label, off: () => changeFilters({ ...filters, ...f.patch }) })),
  ];
  const tabLabel = CATALOG_TABS.find((t) => t.key === category)?.label ?? '';
  const scope = [tabLabel, nature ? NATURE_LABEL[nature] : ''].filter(Boolean).join(' · ');
  const natureOptions = NATURES.filter((n) => natures[n] > 0 || n === nature);
  /** As maiores (e as marcadas) à vista, na ordem da faceta; o resto atrás do "+ N". */
  const visibleOptions = (key: string, options: FacetOption[]) => {
    if (openFacets.includes(key)) return options;
    // O que não daria resultado nenhum também fica recolhido.
    const top = new Set(options.filter((o) => o.count > 0).sort((a, b) => b.count - a.count).slice(0, MAX_PILLS).map((o) => o.value));
    return options.filter((o) => top.has(o.value) || facetSel[key]?.includes(o.value));
  };
  // As facetas da aba: no desktop, acima da lista; no celular, na gaveta de filtros, para a lista não sumir da tela.
  const facetPanel = facetRows.length > 0 && (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      {facetRows.map(({ def, options }) => (
        <Box key={def.key} role="group" aria-label={def.label} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 0.75, minWidth: 0 }}>
          <Label sx={{ flex: 'none' }}>{def.label}</Label>
          <Box sx={{ display: 'flex', gap: 0.75, minWidth: 0, maxWidth: 1, flexWrap: 'wrap', py: '2px' }}>
            {visibleOptions(def.key, options).map((o) => (
              <Pill key={o.value} look={facetSel[def.key]?.includes(o.value) ? 'sel' : 'default'} onClick={() => pickFacet(def.key, o.value)}
                sx={{ flex: 'none', opacity: o.count || facetSel[def.key]?.includes(o.value) ? 1 : 0.5 }}>
                {o.label}<Box component="span" sx={{ fontSize: 11, opacity: 0.7 }}>{o.count.toLocaleString(locale)}</Box>
              </Pill>
            ))}
            {(openFacets.includes(def.key) || visibleOptions(def.key, options).length < options.length) && (
              <Pill look="add" onClick={() => setOpenFacets((prev) => (prev.includes(def.key) ? prev.filter((k) => k !== def.key) : [...prev, def.key]))} sx={{ flex: 'none' }}>
                {openFacets.includes(def.key) ? tr('Mostrar menos', 'Show less') : `+ ${options.length - visibleOptions(def.key, options).length}`}</Pill>
            )}
          </Box>
        </Box>
      ))}
    </Box>
  );

  const lineOf = (id: string) => bag.find((l) => l.id === id);
  const setLine = (id: string, patch: Partial<BagLine> | null) => setBag((prev) => {
    if (patch === null) return prev.filter((l) => l.id !== id);
    const cur = prev.find((l) => l.id === id);
    if (!cur) return [...prev, { id, qty: 1, acquired: 'bought', ...patch }];
    const next = { ...cur, ...patch };
    return next.qty <= 0 ? prev.filter((l) => l.id !== id) : prev.map((l) => (l.id === id ? next : l));
  });
  const cost = bag.reduce((s, l) => s + (l.acquired === 'bought' ? (byId.get(l.id)?.item?.price?.gp ?? 0) * l.qty : 0), 0);
  const missingPrice = bag.some((line) => line.acquired === 'bought' && !byId.get(line.id)?.item?.price);
  const after = Math.round((remaining - cost) * 100) / 100;
  const count = bag.reduce((s, l) => s + l.qty, 0);
  const sel = selected ? byId.get(selected) ?? null : null;

  const choose = (id: string) => {
    setSelected(id);
    const l = lineOf(id);
    setDraft({ qty: l?.qty ?? 1, acquired: l?.acquired ?? 'bought', container: l?.container ?? '' });
    if (phone) setSheetOpen(true);
  };
  const commitDraft = () => {
    if (!sel) return;
    setLine(sel.id, { qty: draft.qty, acquired: draft.acquired, container: draft.container || undefined });
    setSheetOpen(false);
  };
  const finish = () => {
    if (bag.length) onAdd(bag);
    setBag([]);
    onClose();
  };
  const close = () => { setBag([]); setSelected(null); onClose(); };
  const addCustom = () => {
    const name = customName.current?.value.trim();
    if (!name) return;
    onAddCustom(name, customQty, customAcq);
    if (customName.current) customName.current.value = '';
    setCustomQty(1);
  };

  const baseName = [sel?.item?.baseItem].flat()[0];
  const base = baseName ? entries.find((e) => e.name === baseName && (e.item?.weapon || e.item?.armor || e.item?.shield)) : undefined;
  const detail = sel && (
    <ItemDetail entry={sel} base={base} level={level} draft={draft} setDraft={setDraft} containers={containers} inBag={!!lineOf(sel.id)} onCommit={commitDraft} />
  );

  return (
    <Dialog open={open} onClose={close} fullScreen={phone} fullWidth maxWidth="lg"
      slotProps={{ paper: { sx: { bgcolor: parchment.paper, height: phone ? undefined : '92vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', borderTop: `3px solid ${gold.main}` } } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: { xs: 1.5, sm: 2.5 }, pt: 1.5, pb: 1.25, flexWrap: 'wrap' }}>
        <Box sx={{ flex: '1 1 200px', minWidth: 0 }}>
          <Box component="h2" sx={{ m: 0, font: `700 20px ${displayFont}` }}>{tr('Adicionar à mochila', 'Add to the pack')}</Box>
          <Box sx={{ fontSize: 13, color: remaining < 0 ? status.warning : ink.secondary, fontWeight: remaining < 0 ? 700 : 400 }}>
            {remaining < 0 ? tr(`Nível ${level} · ⚠ ${formatGp(-remaining)} acima do dinheiro`, `Level ${level} · ⚠ ${formatGp(-remaining)} over budget`)
              : tr(`Nível ${level} · ${formatGp(remaining)} livres`, `Level ${level} · ${formatGp(remaining)} free`)}</Box>
        </Box>
        <Box sx={{ flex: '0 1 280px', minWidth: 200, order: { xs: 3, sm: 0 }, width: { xs: 1, sm: 'auto' } }}>
          <Segmented label={tr('Origem do item', 'Item source')} value={tab} onChange={setTab}
            options={[{ value: 'catalog', label: tr('Catálogo', 'Catalog') }, { value: 'custom', label: tr('Item caseiro', 'Homebrew item') }]} />
        </Box>
        <IconButton aria-label={tr('Fechar', 'Close')} onClick={close}><StrokeIcon d={ICON_PATH.close} /></IconButton>
      </Box>

      {tab === 'custom' ? (
        <Box sx={{ flex: 1, overflowY: 'auto', p: { xs: 2, sm: 3 }, display: 'flex', flexDirection: 'column', gap: 2, maxWidth: 520 }}>
          <Box sx={{ fontSize: 14, color: ink.secondary }}>
            {tr('Para o que não está no catálogo (um presente da mesa, um item inventado). Entra no inventário e na Ficha, mas preço, volume e efeitos não entram nos números.',
              'For what is not in the catalog (a gift from the table, an invented item). It goes to the inventory and the Sheet, but price, bulk and effects are not in the numbers.')}
          </Box>
          <TextField inputRef={customName} label={tr('Nome do item', 'Item name')} slotProps={{ htmlInput: { maxLength: 80 } }}
            onKeyDown={(e) => { if (e.key === 'Enter') addCustom(); }} />
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Label sx={{ flex: 1 }}>{tr('Quantidade', 'Quantity')}</Label>
            <Stepper large label={tr('Quantidade', 'Quantity')} value={customQty} min={1} onChange={setCustomQty} />
          </Box>
          <Segmented label={tr('Como entra', 'How it comes')} value={customAcq} onChange={setCustomAcq}
            options={[{ value: 'given', label: tr('Ganhei', 'Given') }, { value: 'bought', label: tr('Comprei', 'Bought') }]} />
          <Button variant="contained" onClick={addCustom}>{tr('Adicionar item caseiro', 'Add homebrew item')}</Button>
        </Box>
      ) : (
        <>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', px: { xs: 1.5, sm: 2.5 }, pb: 1.25, borderBottom: `1px solid ${rule}`, flexWrap: 'wrap' }}>
            <SearchField autoFocus={!phone} value={q} onChange={(v) => { setQ(v); resetResults(); }} label={tr('Buscar item', 'Search items')}
              placeholder={tr('Buscar item (healing, longsword…)', 'Search items (healing, longsword…)')} sx={{ flex: '1 1 260px' }} />
            <SortControl value={filters.sort} keys={SORT_KEYS} onChange={(sort) => changeFilters({ ...filters, sort })} />
            <Box sx={{ display: 'flex', gap: 0.75, flexWrap: { xs: 'nowrap', sm: 'wrap' }, overflowX: { xs: 'auto', sm: 'visible' }, maxWidth: 1, '& > *': { flex: 'none' } }}>
              <Pill look={capped ? 'sel' : 'default'} onClick={() => changeFilters({ ...filters, minLevel: null, maxLevel: capped ? null : level })}>{tr(`Até o nível ${level}`, `Up to level ${level}`)}</Pill>
              <Pill look={tableOnly ? 'sel' : 'default'} onClick={() => { setTableOnly((v) => !v); resetResults(); }}>{tr('Permitido na mesa', 'Allowed at the table')}</Pill>
              <Pill look={affordable ? 'sel' : 'default'} onClick={() => { setAffordable((v) => !v); resetResults(); }}>{tr('Cabe no dinheiro', 'Affordable')}</Pill>
              {phone && <Pill look={nMore + nFacets > 0 ? 'sel' : 'default'} onClick={() => setFiltersOpen(true)} sx={{ order: -1 }}>
                {nMore + nFacets ? tr(`Filtros · ${nMore + nFacets}`, `Filters · ${nMore + nFacets}`) : tr('Filtros', 'Filters')}</Pill>}
            </Box>
          </Box>

          {phone && (
            <Box sx={{ display: 'flex', gap: 0.75, overflowX: 'auto', px: 1.5, py: 1, borderBottom: `1px solid ${rule}`, flex: 'none' }}>
              {CATALOG_TABS.filter((c) => c.key === category || c.key === 'all' || (counts.get(c.key) ?? 0) > 0).map((c) => (
                <Pill key={c.key} look={category === c.key ? 'sel' : 'default'} onClick={() => changeCategory(c.key)}>
                  {c.label}{c.key !== 'all' ? ` · ${counts.get(c.key) ?? 0}` : ''}</Pill>
              ))}
            </Box>
          )}

          <Box sx={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '236px minmax(0, 1fr) 300px', lg: '270px minmax(0, 1fr) 350px' } }}>
            {!phone && (
              <Box component="nav" aria-label={tr('Categorias', 'Categories')} sx={{ borderRight: `1px solid ${rule}`, p: 1, display: 'flex', flexDirection: 'column', gap: '2px', bgcolor: parchment.page, overflowY: 'auto' }}>
                {CATALOG_TABS.map((c) => {
                  const on = category === c.key;
                  const n = counts.get(c.key) ?? 0;
                  return (
                    <ButtonBase key={c.key} onClick={() => changeCategory(c.key)} aria-current={on ? 'true' : undefined} data-view="" sx={{
                      display: 'flex', alignItems: 'center', gap: 1, minHeight: 34, flex: 'none', px: 1.25, borderRadius: '6px', justifyContent: 'flex-start',
                      bgcolor: on ? greenInk.main : 'transparent', color: on ? parchment.paper : n ? ink.primary : ink.disabled, fontWeight: on ? 700 : 500, fontSize: 14,
                    }}>
                      <Box component="span" sx={{ flex: 1, textAlign: 'left' }}>{c.label}</Box>
                      <Box component="span" sx={{ fontSize: 12, opacity: 0.8, fontVariantNumeric: 'tabular-nums' }}>{n}</Box>
                    </ButtonBase>
                  );
                })}
                {/* Ao lado da lista, e não acima dela: cada filtro mostra o efeito na hora. */}
                <Box role="group" aria-label={tr('Filtros', 'Filters')} sx={{ display: 'flex', flexDirection: 'column', gap: 2, borderTop: `1px solid ${rule}`, mt: 1, pt: 2, px: 0.5, pb: 1 }}>
                  {facetPanel}
                  {moreFacets && <PickerFilters stacked facets={moreFacets} value={filters} onChange={changeFilters} traitText={traitText} hasPrereq={false} shownCount={results.length} hideSort
                    cleared={startFilters(level)} sourceName={sourceName} />}
                </Box>
              </Box>
            )}

            <Box ref={resultList} sx={{ minWidth: 0, overflowY: 'auto' }}>
              <Box sx={{ borderBottom: `1px solid ${rule}`, px: 1.5, pt: 1.5, pb: 1.25, display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Box sx={{ maxWidth: 460, '& [role=radio]': { fontSize: { xs: 13, sm: 14 }, px: { xs: 0.25, sm: 1 } } }}>
                  <Segmented label={tr('Natureza do item', 'Item nature')} value={nature} onChange={pickNature}
                    options={[{ value: '' as Nature | '', label: tr('Todos', 'All') }, ...natureOptions.map((n) => ({
                      value: n as Nature | '',
                      label: <>{NATURE_LABEL[n]}<Box component="span" sx={{ display: { xs: 'none', sm: 'inline' }, fontSize: 12, opacity: 0.7, ml: 0.5 }}>{natures[n].toLocaleString(locale)}</Box></>,
                    }))]} />
                </Box>
              </Box>
              {chips.length > 0 && (
                <Box role="group" aria-label={tr('Filtros ligados', 'Active filters')} sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', px: 1.5, pt: 1.25 }}>
                  {chips.map((c) => <Pill key={c.key} look="sel" title={tr('Tirar o filtro', 'Remove the filter')} onClick={c.off}>{c.label} ×</Pill>)}
                </Box>
              )}
              <Box sx={{ fontSize: 13, color: ink.secondary, px: 2, pt: 1.25, pb: 0.75 }}>
                {loading && !entries.length ? tr('Carregando o catálogo de itens…', 'Loading the item catalog…')
                  : <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                    {tr(`${scope} · ${results.length.toLocaleString(locale)} resultado${results.length === 1 ? '' : 's'}`,
                      `${scope} · ${results.length.toLocaleString(locale)} result${results.length === 1 ? '' : 's'}`)}
                    {anyFilter && <Button size="small" onClick={clearFilters} sx={{ minHeight: 0, py: 0 }}>{tr('Limpar filtros', 'Clear filters')}</Button>}
                  </Box>}
              </Box>
              {results.slice(0, limit).map((e) => {
                const line = lineOf(e.id);
                const on = e.id === selected;
                const high = (e.level ?? 0) > level;
                const kind = itemKind(e, e);
                return (
                  <Box key={e.id} sx={{
                    display: 'grid', gridTemplateColumns: '40px minmax(0, 1fr) auto', gap: 1.5, alignItems: 'center', pl: 2, pr: 1.5, py: 1, minHeight: 62,
                    border: `1px solid ${on ? greenInk.mid : rule}`, borderRadius: 3, m: .75, '&:hover': { borderColor: gold.main }, bgcolor: on ? tint.green : 'transparent', boxShadow: on ? `inset 3px 0 0 ${greenInk.mid}` : 'none',
                  }}>
                    <ButtonBase onClick={() => choose(e.id)} data-view="" tabIndex={-1} aria-label={nameOf(e)} sx={{ borderRadius: 1.5 }}>
                      <ItemGlyph kind={kind} name={e.name} id={e.aon?.id} />
                    </ButtonBase>
                    <ButtonBase onClick={() => choose(e.id)} data-view="" sx={{ minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left', py: 0.5 }}>
                      <Box sx={{ display: 'flex', gap: 0.75, alignItems: 'center', flexWrap: 'wrap' }}>
                        <Box component="span" sx={{ fontWeight: 600, fontSize: 15, lineHeight: 1.25 }}>{nameOf(e)}</Box>
                        {e.homebrew && <ContentBadge kind="mesa" />}
                        {allowedAtTable(e, mesaRules) === false && <ContentBadge kind="out" />}
                      </Box>
                      <Box component="span" sx={{ fontSize: 13, color: ink.secondary, display: 'flex', gap: '4px 8px', alignItems: 'center', flexWrap: 'wrap', mt: '2px' }}>
                        <LevelBox level={e.level ?? 0} rarity={e.rarity} />
                        {[e.item?.price ? formatGp(e.item.price.gp) : tr('sem preço', 'no price'), formatBulk(e.item?.bulk)].join(' · ')}
                        {high && <Box component="span" sx={{ color: status.warning, fontWeight: 700 }}>{tr(`⚠ acima do nível ${level}`, `⚠ above level ${level}`)}</Box>}
                      </Box>
                    </ButtonBase>
                    {line
                      ? <Stepper label={tr(`Quantidade de ${nameOf(e)} na sacola`, `${e.name} in the bag`)} value={line.qty} onChange={(n) => setLine(e.id, { qty: n })} />
                      : <PlusButton label={tr(`Pôr ${nameOf(e)} na sacola`, `Put ${e.name} in the bag`)} onClick={() => setLine(e.id, { qty: 1 })} />}
                  </Box>
                );
              })}
              {results.length > limit && (
                <Box sx={{ p: 1.5, textAlign: 'center' }}><Button onClick={() => setLimit((n) => n + PAGE)}>{tr(`Mostrar mais (${results.length - limit})`, `Show more (${results.length - limit})`)}</Button></Box>
              )}
              {!loading && results.length === 0 && (
                <Box sx={{ p: 3, textAlign: 'center', color: ink.secondary, fontSize: 14 }}>
                  {tr('Nenhum item encontrado. Experimente ajustar a busca ou os filtros.', 'No items found. Try adjusting your search or filters.')}
                  {anyFilter && <Box sx={{ mt: 1.5 }}><Button variant="outlined" onClick={clearFilters}>{tr('Limpar filtros', 'Clear filters')}</Button></Box>}</Box>
              )}
            </Box>

            {!phone && (
              <Box component="aside" sx={{ borderLeft: `1px solid ${rule}`, minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                {detail ?? <Box sx={{ color: ink.secondary, fontSize: 14, p: 2, pt: 6, textAlign: 'center' }}>{tr('Escolha um item para ver os detalhes.', 'Pick an item to see the details.')}</Box>}
              </Box>
            )}
          </Box>

          <Box sx={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 1.5, px: { xs: 1.5, sm: 2 }, py: 1.25, pb: 'calc(10px + env(safe-area-inset-bottom))', bgcolor: green.main, color: chrome.text, borderTop: `2px solid ${gold.main}` }}>
            <StrokeIcon d={ICON_PATH.bag} size={22} sx={{ color: gold.bright, display: { xs: 'none', sm: 'block' } }} />
            <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 0.75, overflow: 'hidden', flex: 1, minWidth: 0 }}>
              {bag.length === 0 && <Box component="span" sx={{ fontSize: 13, color: chrome.textSoft }}>{tr('A sacola está vazia: use o + para juntar vários itens.', 'The bag is empty: use + to gather several items.')}</Box>}
              {bag.map((l) => (
                <ButtonBase key={l.id} onClick={() => choose(l.id)} title={tr('Ver o item', 'See the item')} sx={{ display: 'inline-flex', gap: 0.5, alignItems: 'center', flex: 'none', height: 30, px: 1.25, borderRadius: 999, bgcolor: chrome.active, border: `1px solid ${chrome.lineStrong}`, color: chrome.text, fontSize: 13 }}>
                  {byId.has(l.id) && <ItemPortrait name={byId.get(l.id)!.name} id={byId.get(l.id)?.aon?.id} size={24} />}
                  <Box component="b" sx={{ color: gold.bright, fontVariantNumeric: 'tabular-nums' }}>{l.qty}×</Box>{byId.has(l.id) ? nameOf(byId.get(l.id)!) : l.id}
                  {l.acquired === 'given' && <Box component="span" sx={{ color: chrome.textSoft }}>{tr(' (ganho)', ' (given)')}</Box>}
                </ButtonBase>
              ))}
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', flex: { xs: 1, md: 'none' }, minWidth: 0, textAlign: { md: 'right' } }}>
              <Box component="b" sx={{ fontSize: 15, fontVariantNumeric: 'tabular-nums' }}>
                {phone ? tr(`Sacola · ${count} ite${count === 1 ? 'm' : 'ns'}`, `Bag · ${count} item${count === 1 ? '' : 's'}`) : `${cost ? '−' : ''}${formatGp(cost)}`}</Box>
              <Box component="span" sx={{ fontSize: 12, color: after < 0 ? status.warning : chrome.textSoft, fontWeight: after < 0 ? 700 : 400 }}>
                {missingPrice ? tr('Saldo parcial · há itens sem preço', 'Partial balance · unpriced items') : <>{phone ? `${cost ? '−' : ''}${formatGp(cost)} · ` : ''}{after < 0 ? tr(`⚠ passa em ${formatGp(-after)}`, `⚠ over by ${formatGp(-after)}`) : tr(`sobra ${formatGp(after)}`, `${formatGp(after)} left`)}</>}</Box>
            </Box>
            {bag.length > 0 && !phone && (
              <Button size="small" onClick={() => setBag([])} sx={{ color: chrome.text, borderColor: chrome.lineStrong }} variant="outlined">{tr('Esvaziar', 'Empty')}</Button>
            )}
            <Button disabled={!bag.length} onClick={finish} sx={[goldButtonSx, { minHeight: 44, px: 2, '&.Mui-disabled': { bgcolor: chrome.active, color: chrome.textMuted, borderColor: chrome.line } }]}>
              {count ? tr(`Adicionar ${count} ite${count === 1 ? 'm' : 'ns'}`, `Add ${count} item${count === 1 ? '' : 's'}`) : tr('Adicionar', 'Add')}</Button>
          </Box>
        </>
      )}

      {phone && (
        <Drawer anchor="bottom" open={filtersOpen} onClose={() => setFiltersOpen(false)} sx={ABOVE_DIALOG}
          slotProps={{ paper: { sx: { maxHeight: '88vh', bgcolor: parchment.paper, borderRadius: '16px 16px 0 0', borderTop: `2px solid ${gold.main}` } } }}>
          <Box aria-hidden sx={{ width: 40, height: 4, borderRadius: 2, bgcolor: rule, mx: 'auto', mt: 1, mb: 0.5, flex: 'none' }} />
          <Box sx={{ display: 'flex', alignItems: 'center', pl: 2.25, pr: 1 }}>
            <Box component="h3" sx={{ m: 0, flex: 1, font: `700 20px ${displayFont}` }}>{tr('Filtros', 'Filters')}</Box>
            <IconButton aria-label={tr('Fechar', 'Close')} onClick={() => setFiltersOpen(false)}><StrokeIcon d={ICON_PATH.close} /></IconButton>
          </Box>
          <Box sx={{ overflowY: 'auto', px: 2.25, pb: 'calc(16px + env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column', gap: 2 }}>
            {facetPanel && <Box sx={{ pb: 2, borderBottom: `1px solid ${rule}` }}><Label>{tabLabel}</Label><Box sx={{ mt: 1 }}>{facetPanel}</Box></Box>}
            {moreFacets && <PickerFilters facets={moreFacets} value={filters} onChange={changeFilters} traitText={traitText} hasPrereq={false} cleared={startFilters(level)} sourceName={sourceName}
              shownCount={results.length} hideSort onDone={() => setFiltersOpen(false)} />}
          </Box>
        </Drawer>
      )}
      {phone && (
        // Acima do diálogo: a gaveta é outro modal, e o padrão dela (`zIndex.drawer`) fica atrás do Dialog.
        <Drawer anchor="bottom" open={sheetOpen && !!sel} onClose={() => setSheetOpen(false)} sx={ABOVE_DIALOG}
          slotProps={{ paper: { sx: { maxHeight: '88vh', bgcolor: parchment.paper, borderRadius: '16px 16px 0 0', borderTop: `2px solid ${gold.main}`, pt: 2, pb: 'env(safe-area-inset-bottom)', display: 'flex', flexDirection: 'column' } } }}>
          <Box aria-hidden sx={{ width: 40, height: 4, borderRadius: 2, bgcolor: rule, mx: 'auto', mt: -1, mb: 1.5, flex: 'none' }} />
          {detail}
        </Drawer>
      )}
    </Dialog>
  );
}

function ItemDetail({ entry, base, level, draft, setDraft, containers, inBag, onCommit }: {
  entry: RuleEntry;
  base?: RuleEntry;
  level: number;
  draft: { qty: number; acquired: 'bought' | 'given'; container: string };
  setDraft: (d: { qty: number; acquired: 'bought' | 'given'; container: string }) => void;
  containers: ResolvedItem[];
  inBag: boolean;
  onCommit: () => void;
}) {
  const traits = itemTraits(entry, base);
  const traitText = useTraitLabels(traits);
  const price = entry.item?.price?.gp ?? 0;
  const high = (entry.level ?? 0) > level;
  const name = itemName(entry.name, entry.homebrew);
  return (
    // O corpo rola; quantidade, custo e o botão ficam fixos embaixo, para a descrição longa nunca escondê-los.
    <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <Box sx={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
          <ItemGlyph kind={itemKind(entry, entry)} name={entry.name} id={entry.aon?.id} size={64} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box component="h3" sx={{ m: 0, font: `700 19px/1.2 ${displayFont}`, overflowWrap: 'anywhere' }}>{name}</Box>
            {name !== entry.name && <Box sx={{ fontSize: 13, color: ink.secondary, overflowWrap: 'anywhere' }}>{entry.name}</Box>}
            <Box sx={{ fontSize: 13, color: ink.secondary }}>{[tr(`Item ${entry.level ?? 0}`, `Item ${entry.level ?? 0}`), itemCategoryLabel(entry.item?.category), itemCategoryLabel(entry.item?.subcategory)].filter(Boolean).join(' · ')}</Box>
          </Box>
        </Box>
        {high && <Box sx={{ fontSize: 13, color: status.warning, fontWeight: 700 }}>{tr(`⚠ Acima do nível ${level}: dá para adicionar, a mesa decide.`, `⚠ Above level ${level}: you can add it, the table decides.`)}</Box>}
        {traits.length > 0 && <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>{traits.map((t) => <TraitBadge key={t} trait={t} label={traitText(t)} />)}</Box>}
        <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: 'auto minmax(0, 1fr)', gap: '6px 14px', fontSize: 14 }}>
          {itemFacts(entry).map((f) => (
            <Box key={f.k} sx={{ display: 'contents' }}>
              <Box component="dt" sx={{ color: ink.secondary }}>{f.k}</Box>
              <Box component="dd" sx={{ m: 0, fontWeight: 600, overflowWrap: 'anywhere' }}>{f.v}</Box>
            </Box>
          ))}
          {entry.actions && (
            <Box sx={{ display: 'contents' }}>
              <Box component="dt" sx={{ color: ink.secondary }}>{tr('Ativar', 'Activate')}</Box>
              <Box component="dd" sx={{ m: 0 }}><ActionGlyph actions={entry.actions} /></Box>
            </Box>
          )}
        </Box>
        {/* A descrição completa, na língua da tela, do banco (a mesma da Ficha); o resumo do catálogo é só em inglês. */}
        {entry.homebrew ? (entry.summary && <Box sx={{ fontSize: 14, whiteSpace: 'pre-line' }}>{entry.summary}</Box>) : (
          <Suspense fallback={<Box sx={{ fontSize: 14, color: ink.secondary }}>{tr('Carregando…', 'Loading…')}</Box>}>
            <DescriptionContent key={entry.id} embedded request={descriptionRequest(entry)} onClose={() => {}} />
          </Suspense>
        )}
      </Box>
      <Box sx={{ flex: 'none', borderTop: `1px solid ${rule}`, p: 2, pt: 1.5, display: 'flex', flexDirection: 'column', gap: 1.5, bgcolor: parchment.paper }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'auto minmax(0, 1fr)', gap: '12px 14px', alignItems: 'center' }}>
          <Label>{tr('Quantidade', 'Quantity')}</Label>
          <Box><Stepper large label={tr('Quantidade', 'Quantity')} value={draft.qty} min={1} onChange={(n) => setDraft({ ...draft, qty: n })} /></Box>
          <Label>{tr('Como entra', 'How it comes')}</Label>
          <Segmented label={tr('Como entra', 'How it comes')} height={36} value={draft.acquired} onChange={(v) => setDraft({ ...draft, acquired: v })}
            options={[{ value: 'bought', label: tr('Comprar', 'Buy') }, { value: 'given', label: tr('Ganhei', 'Given') }]} />
          <Label>{tr('Custo', 'Cost')}</Label>
          <Box sx={{ fontSize: 15, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
            {draft.acquired === 'given' ? tr('grátis (ganho)', 'free (given)') : entry.item?.price ? formatGp(price * draft.qty) : tr('sem preço', 'no price')}</Box>
          {containers.length > 0 && (
            <>
              <Label>{tr('Guardar em', 'Store in')}</Label>
              <TextField select size="small" value={draft.container} onChange={(e) => setDraft({ ...draft, container: e.target.value })}
                slotProps={{ htmlInput: { 'aria-label': tr('Guardar em', 'Store in') } }}>
                <MenuItem value="">{tr('Carregado (solto)', 'Carried (loose)')}</MenuItem>
                {containers.map((c) => <MenuItem key={c.key} value={c.key} sx={{ gap: 1 }}><ItemPortrait name={c.entry?.name ?? c.name} size={24} />{itemName(c.name, c.entry?.homebrew)}</MenuItem>)}
              </TextField>
            </>
          )}
        </Box>
        <Button variant="contained" fullWidth onClick={onCommit}>
          {inBag ? tr(`Atualizar na sacola · ${draft.qty}×`, `Update in the bag · ${draft.qty}×`) : tr(`Pôr ${draft.qty} na sacola`, `Put ${draft.qty} in the bag`)}</Button>
      </Box>
    </Box>
  );
}
