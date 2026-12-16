// Busca da criatura na AON. Diferente do AonCreatureSearch da Iniciativa, aqui
// se escolhe UMA ficha, não se adicionam várias ao encontro.

import { Box, ButtonBase, Button, Chip, CircularProgress, InputAdornment, TextField, Typography } from '@mui/material'
import { Search as SearchIcon } from '@mui/icons-material'
import { CreatureArt } from './CreatureArt'
import { examples } from './creatureExamples'
import { chrome, displayFont, gold, ink, parchment, RARITY_COLORS, rule } from '../../../theme'
import { levelInput, useCreatureSearch } from '../../../hooks/useCreatureSearch'
import { translateRarity, translateSize, translateTrait } from '../../transformation-statblock/i18n'
import type { AonCreature } from '../../../services/creatures'
import { LoadMoreButton } from './LoadMoreButton'
import { tr } from '../../../i18n'

interface Props {
    onSelect: (creature: AonCreature) => void
    selectedName?: string | null
}

/** A raridade vem da AON como texto livre; o mapa do tema só cobre as quatro conhecidas. */
const rarityColor = (rarity: string): string =>
    (RARITY_COLORS as Record<string, string>)[rarity] ?? ink.secondary

export function MonsterSearch({ onSelect, selectedName }: Props) {
    const {
        query, setQuery, minLevel, setMinLevel, maxLevel, setMaxLevel,
        results, total, hasMore, loading, loadingMore, searched, loadMore,
    } = useCreatureSearch()

    return (
        <Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', sm: 'minmax(0,1fr) 240px' },
                bgcolor: parchment.paper, border: `1px solid ${rule}`, borderRadius: 3, p: 2, gap: 2 }}>
                <TextField
                    type="search"
                    fullWidth
                    size="small"
                    label={tr("Nome da criatura (em inglês)", 'Creature name')}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    InputProps={{
                        startAdornment: (
                            <InputAdornment position="start">
                                {loading ? <CircularProgress size={16} /> : <SearchIcon fontSize="small" />}
                            </InputAdornment>
                        ),
                    }}
                />

                {/* Grid em vez de flex-wrap com minWidth fixo: a 320px o flex estoura. */}
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 1.5 }}>
                    <TextField
                        size="small" label={tr("Nível mín.", 'Min level')} value={minLevel}
                        onChange={(e) => setMinLevel(levelInput(e.target.value))}
                        inputProps={{ inputMode: 'numeric' }}
                    />
                    <TextField
                        size="small" label={tr("Nível máx.", 'Max level')} value={maxLevel}
                        onChange={(e) => setMaxLevel(levelInput(e.target.value))}
                        inputProps={{ inputMode: 'numeric' }}
                    />
                </Box>

            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap', alignItems: 'center', my: 2 }}>
                <Typography variant="h4" component="h2">{searched ? tr('Resultados', 'Results') : tr('Buscas rápidas', 'Quick searches')}</Typography>
                {(query || minLevel || maxLevel) && (
                    <Button onClick={() => { setQuery(''); setMinLevel(''); setMaxLevel('') }}>
                        {tr('Limpar busca', 'Clear search')}
                    </Button>
                )}
            </Box>
            {query.trim().length < 2 && !searched && (
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))',
                    '@media (min-width: 650px)': { gridTemplateColumns: 'repeat(4,minmax(0,1fr))' },
                    gap: { xs: 1.25, sm: 2 }, mb: 2 }}>
                    {examples.map(([term, label]) => (
                        <ButtonBase key={term} onClick={() => { setQuery(term); window.scrollTo({ top: 0, behavior: 'instant' }) }}
                            sx={{ display: 'flex', flexDirection: 'column', bgcolor: chrome.hero, color: chrome.text,
                                borderRadius: 3, overflow: 'hidden', borderBottom: `3px solid ${gold.main}`,
                                '&:focus-visible': { outline: `3px solid ${gold.main}`, outlineOffset: 2 },
                                '@media (prefers-reduced-motion: no-preference)': {
                                    '& .creature-art': { transition: 'transform 440ms ease' },
                                    '&:hover .creature-art, &:focus-visible .creature-art': { transform: 'scale(1.09)' },
                                } }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', width: 1, aspectRatio: '1.4', overflow: 'hidden' }}>
                                <CreatureArt name={term} />
                            </Box>
                            <Typography sx={{ py: 1.5, fontWeight: 700, fontFamily: displayFont }}>{label}</Typography>
                        </ButtonBase>
                    ))}
                </Box>
            )}
            {searched && !query && (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    {examples.map(([term, label]) => (
                        <Chip key={term} onClick={() => setQuery(term)} label={label} />
                    ))}
                </Box>
            )}
            {searched && !loading && (
                <Typography variant="caption" sx={{ display: 'block', mt: 1, color: ink.secondary }}>
                    {hasMore
                        ? tr(`Mostrando ${results.length} de ~${total}.`, `Showing ${results.length} of ~${total}.`)
                        : tr(`${results.length} criatura(s).`, `${results.length} creature(s).`)}
                </Typography>
            )}

            <Box sx={{ mt: 1, display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,310px),1fr))', gap: 1.5 }}>
                {results.map((creature) => {
                    const selected = creature.name === selectedName
                    return (
                        <ButtonBase key={creature.url} onClick={() => onSelect(creature)}
                            sx={{ display: 'block', textAlign: 'left', overflow: 'hidden', p: 1.5, borderRadius: 2.5,
                                bgcolor: parchment.paper, border: `1px solid ${selected ? gold.main : rule}`,
                                '&:hover, &:focus-visible': { outline: `2px solid ${gold.main}` },
                                '@media (prefers-reduced-motion: no-preference)': {
                                    transition: 'transform 220ms ease', '&:hover': { transform: 'translateY(-3px)' },
                                } }}>
                            <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', mb: 1.25 }}>
                                <Box sx={{ width: 62, flexShrink: 0, borderRadius: 2, overflow: 'hidden' }}>
                                    <CreatureArt name={creature.name} />
                                </Box>
                                <Typography sx={{ fontFamily: displayFont, fontWeight: 700, overflowWrap: 'anywhere' }}>{creature.name}</Typography>
                            </Box>
                            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 0.5 }}>
                                <Chip size="small" label={tr(`Nível ${creature.level}`, `Level ${creature.level}`)} sx={{ backgroundColor: gold.main + '33' }} />
                                {creature.rarity && creature.rarity !== 'common' && (
                                    <Chip
                                        size="small" variant="outlined"
                                        label={translateRarity(creature.rarity)}
                                        sx={{ color: rarityColor(creature.rarity), borderColor: rarityColor(creature.rarity) }}
                                    />
                                )}
                                {creature.traits.slice(0, 4).map((t) => (
                                    <Chip key={t} size="small" variant="outlined" label={translateTrait(t)} />
                                ))}
                            </Box>
                            <Typography variant="caption" sx={{ color: ink.secondary }}>
                                {creature.hp} {tr('PV · CA ', 'HP · AC ')}{creature.ac} {tr('· Percepção +', '· Perception +')}{creature.perception}
                                {creature.size ? ` · ${translateSize(creature.size)}` : ''}
                                {creature.source ? ` · ${creature.source}` : ''}
                            </Typography>
                        </ButtonBase>
                    )
                })}
            </Box>

            {searched && hasMore && (
                <LoadMoreButton loading={loadingMore} onClick={loadMore} />
            )}
        </Box>
    )
}
