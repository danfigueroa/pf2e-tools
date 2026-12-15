import { useMemo, useState } from 'react'
import {
    Box,
    Button,
    ButtonBase,
    Chip,
    CircularProgress,
    IconButton,
    InputAdornment,
    Stack,
    TextField,
    Typography,
} from '@mui/material'
import { Add as AddIcon, Search as SearchIcon, Favorite, Shield, Visibility, Close, Tune } from '@mui/icons-material'
import { gold, ink, parchment, RARITY_COLORS, rule, green, chrome, MAP_BACKDROP, TOKEN_PC, TOKEN_NPC, SHIELD_COLOR, HP_COLOR, MAGUS_COLOR, greenInk } from '../../../theme'
import { translateRarity, translateSize, translateTrait } from '../../transformation-statblock/i18n'
import type { AonCreature } from '../../../services/creatures'
import { levelInput, useCreatureSearch } from '../../../hooks/useCreatureSearch'
import { damageTypeLabel } from '../defenses'
import { npcFromCreature } from '../importCharacter'
import type { NpcCombatant } from '../types'
import { tr } from '../../../i18n'

interface Props {
    onAdd?: (npcs: NpcCombatant[]) => void
    /**
     * A criatura da AON e quantas, no lugar dos combatentes prontos — o planejador de encontros
     * do Diário de Campanha guarda a criatura e só monta os combatentes ao enviar para a Iniciativa.
     */
    onPick?: (creature: AonCreature, count: number) => void
}

/** A raridade vem da AON como texto livre; o mapa do tema só cobre as quatro conhecidas. */
const rarityColor = (rarity: string): string =>
    (RARITY_COLORS as Record<string, string>)[rarity] ?? ink.secondary

/** Busca criaturas na AON por nome, por faixa de nível, ou pelos dois. */
export const AonCreatureSearch = ({ onAdd, onPick }: Props) => {
    const {
        query, setQuery, minLevel, setMinLevel, maxLevel, setMaxLevel,
        results, total, hasMore, loading, loadingMore, searched, loadMore,
    } = useCreatureSearch()
    const [filters, setFilters] = useState(Boolean(onPick))
    const [quantity, setQuantity] = useState('1')

    const count = useMemo(() => Math.min(20, Math.max(1, parseInt(quantity, 10) || 1)), [quantity])

    const handleAdd = (creature: AonCreature) => {
        if (onPick) onPick(creature, count)
        onAdd?.(Array.from({ length: count }, (_, i) => npcFromCreature(creature, count > 1 ? i : 0)))
    }

    return (
        <Box>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 2, borderRadius: 3, p: .75,
                background: 'linear-gradient(110deg,' + green.mid + ',' + green.deepest + ')' }}>
                <TextField autoFocus fullWidth size="small" placeholder={tr('Nome da criatura (em inglês)', 'Creature name')}
                    value={query} onChange={e => setQuery(e.target.value)}
                    inputProps={{ 'aria-label': tr('Nome da criatura', 'Creature name') }}
                    InputProps={{
                        startAdornment: <InputAdornment position="start">{loading ? <CircularProgress size={18} /> : <SearchIcon />}</InputAdornment>,
                        endAdornment: query && <IconButton size="small" aria-label={tr('Limpar busca', 'Clear search')} onClick={() => setQuery('')}><Close /></IconButton>,
                    }}
                    sx={{ '& .MuiInputBase-root': { borderRadius: 2, bgcolor: parchment.paper } }} />
                <IconButton aria-expanded={filters} aria-label={tr('Filtrar por nível', 'Filter by level')}
                    onClick={() => setFilters(!filters)} sx={{ color: filters ? gold.bright : chrome.text }}><Tune /></IconButton>
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 1, mb: 2 }}>
                {filters && <>
                <TextField
                    size="small"
                    label={tr("Nível mín.", 'Min level')}
                    value={minLevel}
                    onChange={(e) => setMinLevel(levelInput(e.target.value))}
                    inputProps={{ inputMode: 'numeric' }}
                />
                <TextField
                    size="small"
                    label={tr("Nível máx.", 'Max level')}
                    value={maxLevel}
                    onChange={(e) => setMaxLevel(levelInput(e.target.value))}
                    inputProps={{ inputMode: 'numeric' }}
                />
                </>}
                <Box sx={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                    <Button size="small" onClick={() => setFilters(!filters)} sx={{ mr: 'auto', color: greenInk.main }}>
                        {minLevel || maxLevel ? tr(`Nível ${minLevel || '…'} a ${maxLevel || '…'}`, `Level ${minLevel || '…'} to ${maxLevel || '…'}`)
                            : filters ? tr('Ocultar filtros', 'Hide filters') : tr('Todos os níveis', 'All levels')}
                    </Button>
                    <TextField size="small" label={tr('Qtd.', 'Qty.')} sx={{ width: 84 }} value={quantity}
                        onBlur={() => setQuantity(String(count))} onChange={e => setQuantity(e.target.value.replace(/\D/g, ''))}
                        inputProps={{ inputMode: 'numeric' }} />
                </Box>
            </Box>
            {!searched && !loading && onAdd && <>
                <Typography variant="overline">{tr('Explorar o bestiário', 'Explore the bestiary')}</Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 1, mt: 1, mb: 1 }}>
                    {[
                        { query: 'Goblin', label: tr('Goblin', 'Goblin'), tint: TOKEN_PC, path: 'M3 19 20 25Q32 8 44 25L61 19 50 36 45 36 40 50 24 50 19 36 14 36ZM20 29 24 36 30 34ZM44 29 40 36 34 34ZM24 41 27 46 37 46 40 41Z' },
                        { query: 'Skeleton', label: tr('Esqueleto', 'Skeleton'), tint: SHIELD_COLOR, path: 'M14 29a18 18 0 1 1 36 0L48 39 42 42 41 51 36 51 36 45 34 45 34 51 30 51 30 45 28 45 28 51 23 51 22 42 16 39ZM20 32a5 5 0 1 0 10 0 5 5 0 1 0-10 0M34 32a5 5 0 1 0 10 0 5 5 0 1 0-10 0M32 36 29 42H35Z' },
                        { query: 'Dragon', label: tr('Dragão', 'Dragon'), tint: TOKEN_NPC, path: 'M4 8 27 16 18 5 42 19 47 29 59 36 56 44 49 45 31 37Q25 48 43 54H10L18 38 5 42 18 28 6 27 17 22ZM31 25 40 27 39 30Z' },
                    ].map(item => <ButtonBase key={item.query} onClick={() => setQuery(item.query)}
                        sx={{ py: 2, flexDirection: 'column', borderRadius: 3, fontWeight: 700, fontSize: { xs: 14, sm: 17 }, color: chrome.text,
                            background: 'radial-gradient(ellipse at top,' + item.tint + ',' + MAP_BACKDROP + ' 95%)',
                            '&.Mui-focusVisible': { outline: '3px solid ' + gold.main },
                            '@media (prefers-reduced-motion: no-preference)': { '& svg': { transition: 'transform 240ms' }, '&:hover svg': { transform: 'translateY(-4px) scale(1.08)' } } }}>
                        <svg viewBox="0 0 64 64" width="65%" style={{ maxWidth: 84 }} fill={chrome.text} aria-hidden="true">
                            <circle cx="32" cy="32" r="30" stroke={gold.bright} fill="none" strokeDasharray="42 5"/>
                            <path fillRule="evenodd" d={item.path}/>
                        </svg>
                        <Box sx={{ mt: 1 }}>{item.label}</Box>
                    </ButtonBase>)}
                </Box>
            </>}

            {searched && results.length === 0 && !loading && (
                <Typography variant="body2" sx={{ color: ink.secondary, fontStyle: 'italic' }}>
                    {tr('Nenhuma criatura encontrada. O índice da AON está em inglês — tente "goblin", "skeleton", "dragon", ou busque só pela faixa de nível.', 'No creature found. AON\'s index is in English — try "goblin", "skeleton", "dragon", or search only by level range.')}</Typography>
            )}

            {searched && results.length > 0 && (
                <Typography variant="caption" sx={{ color: ink.secondary, display: 'block', mb: 1 }}>
                    {hasMore
                        ? tr(`Mostrando ${results.length} de ~${total}.`, `Showing ${results.length} of ~${total}.`)
                        : `${results.length} ${results.length === 1 ? tr('criatura', 'creature') : tr('criaturas', 'creatures')}.`}
                </Typography>
            )}

            <Stack spacing={1}>
                {results.map((creature) => (
                    <Box
                        key={creature.url}
                        sx={{
                            p: 1.25,
                            borderRadius: 3,
                            border: `1px solid ${rule}`,
                            backgroundColor: parchment.paper, borderLeft: `4px solid ${gold.main}`,
                        }}
                    >
                        <Stack direction="row" alignItems="flex-start" spacing={1}>
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                <Stack direction="row" alignItems="center" spacing={0.75} sx={{ flexWrap: 'wrap' }}>
                                    <Typography sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{creature.name}</Typography>
                                    <Chip
                                        size="small"
                                        label={tr(`Nível ${creature.level}`, `Level ${creature.level}`)}
                                        sx={{ height: 18, fontSize: '0.65rem', backgroundColor: gold.main + '33' }}
                                    />
                                    {creature.rarity && creature.rarity !== 'common' && (
                                        <Chip
                                            size="small"
                                            label={translateRarity(creature.rarity)}
                                            sx={{
                                                height: 18,
                                                fontSize: '0.65rem',
                                                color: rarityColor(creature.rarity),
                                            }}
                                            variant="outlined"
                                        />
                                    )}
                                </Stack>

                                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25, mt: .75, fontWeight: 700,
                                    '& span': { display: 'inline-flex', alignItems: 'center', gap: .5 }, '& svg': { fontSize: 17 } }}>
                                    <span title={tr('PV', 'HP')}><Favorite sx={{ color: HP_COLOR }} aria-label={tr('PV', 'HP')} />{creature.hp}</span>
                                    <span title={tr('CA', 'AC')}><Shield sx={{ color: MAGUS_COLOR }} aria-label={tr('CA', 'AC')} />{creature.ac}</span>
                                    <span title={tr('Percepção', 'Perception')}><Visibility sx={{ color: gold.deep }} aria-label={tr('Percepção', 'Perception')} />{creature.perception >= 0 ? '+' : ''}{creature.perception}</span>
                                </Box>
                                <Typography variant="caption" sx={{ color: ink.secondary }}>
                                    {[creature.size && translateSize(creature.size), creature.source].filter(Boolean).join(' · ')}
                                </Typography>

                                <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                                    {creature.traits.slice(0, 5).map((t) => (
                                        <Chip
                                            key={t}
                                            size="small"
                                            label={translateTrait(t)}
                                            sx={{ height: 17, fontSize: '0.62rem' }}
                                        />
                                    ))}
                                    {Object.entries(creature.resistances).map(([type, v]) => (
                                        <Chip
                                            key={`r-${type}`}
                                            size="small"
                                            variant="outlined"
                                            label={`res. ${damageTypeLabel(type).toLowerCase()} ${v}`}
                                            sx={{ height: 17, fontSize: '0.62rem' }}
                                        />
                                    ))}
                                    {Object.entries(creature.weaknesses).map(([type, v]) => (
                                        <Chip
                                            key={`w-${type}`}
                                            size="small"
                                            variant="outlined"
                                            label={tr(`fraq. ${damageTypeLabel(type).toLowerCase()} ${v}`, `weak. ${damageTypeLabel(type).toLowerCase()} ${v}`)}
                                            sx={{ height: 17, fontSize: '0.62rem' }}
                                        />
                                    ))}
                                </Stack>
                            </Box>

                            <Button
                                size="small"
                                variant="contained"
                                startIcon={count === 1 ? <AddIcon /> : undefined}
                                onClick={() => handleAdd(creature)}
                                sx={{ whiteSpace: 'nowrap' }}
                            >
                                {count > 1 ? `+${count}` : tr('Adicionar', 'Add')}
                            </Button>
                        </Stack>
                    </Box>
                ))}
            </Stack>

            {searched && hasMore && (
                <Button
                    fullWidth
                    variant="outlined"
                    onClick={loadMore}
                    disabled={loadingMore}
                    startIcon={loadingMore ? <CircularProgress size={16} /> : undefined}
                    sx={{ mt: 1.5 }}
                >
                    {loadingMore ? tr('Carregando…', 'Loading…') : tr('Carregar mais', 'Load more')}
                </Button>
            )}
        </Box>
    )
}
