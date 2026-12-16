// Escalar Monstro: pega uma ficha da AON e adapta para outro nível.
//
// Não é assistente de passos como o módulo de transformação. O GM fica
// iterando — troca o nível, troca um degrau, relê o bloco —, então controles e
// resultado ficam lado a lado no desktop e empilhados no celular.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
    Alert,
    Slider,
    keyframes,
    Box,
    Button,
    CircularProgress,
    Container,
    IconButton,
    Paper,
    TextField,
    Typography,
} from '@mui/material'
import { Add as AddIcon, Remove as RemoveIcon } from '@mui/icons-material'
import { CreatureArt } from './components/CreatureArt'
import { Hero, HeroButton, Ledger } from '../../components/Backstage'
import { chrome, displayFont, gold, greenInk, ink, parchment, rule } from '../../theme'
import type { AonCreature } from '../../services/creatures'
import { fetchMonster } from '../../services/monster'
import { appendCombatants } from '../initiative-tracker/encounterStorage'
import { MonsterSearch } from './components/MonsterSearch'
import { MonsterStatBlock } from './components/MonsterStatBlock'
import { MonsterExport } from './components/MonsterExport'
import { ScaleAdjustPanel } from './components/ScaleAdjustPanel'
import { SpellEditorDialog } from './components/SpellEditorDialog'
import { MAX_LEVEL, MIN_LEVEL } from './data/creatureTables'
import { clampLevel, scaleMonster } from './scaling'
import { npcFromScaled } from './toCombatant'
import type { BenchColumn, MonsterDetail, SpellEdits } from './types'
import { tr } from '../../i18n'

const appear = keyframes`
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
`

export const MonsterScalerPage = () => {
    const navigate = useNavigate()
    const [monster, setMonster] = useState<MonsterDetail | null>(null)
    const [loading, setLoading] = useState(false)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [level, setLevel] = useState(1)
    const [overrides, setOverrides] = useState<Record<string, BenchColumn>>({})
    // A lista de magias montada à mão, ancorada no nível em que foi montada:
    // trocar o nível-alvo desloca a lista editada, não a da AON.
    const [spellEdits, setSpellEdits] = useState<SpellEdits | null>(null)
    const [spellsOpen, setSpellsOpen] = useState(false)
    // Uma busca por faixa devolve vinte resultados, e deixá-los abertos empurra
    // o nível-alvo e o ajuste fino para fora da tela justo quando passam a ser
    // o que o GM quer mexer. Escolher uma criatura recolhe a lista.
    const [searchOpen, setSearchOpen] = useState(true)
    const statBlockRef = useRef<HTMLDivElement>(null)

    const [params, setParams] = useSearchParams()

    const request = useRef(0)
    const [animateSelection, setAnimateSelection] = useState(false)
    const handleSelect = useCallback((creature: Pick<AonCreature, 'name'>, fromLink = false) => {
        const current = ++request.current
        setLoading(true)
        setLoadError(null)
        void fetchMonster(creature.name).then((found) => {
            if (request.current !== current) return
            setLoading(false)
            if (!found) {
                setLoadError(tr(`Não deu para carregar a ficha de "${creature.name}".`, `Couldn't load "${creature.name}"'s sheet.`))
                return
            }
            window.scrollTo({ top: 0, behavior: 'instant' })
            setAnimateSelection(!fromLink)
            setMonster(found)
            setSearchOpen(false)
            // Um monstro novo começa no próprio nível: o GM decide para onde ir,
            // e o nível do monstro anterior não diz nada sobre este.
            setLevel(clampLevel(found.level))
            setOverrides({})
            setSpellEdits(null)
        })
    }, [])

    // `?criatura=<nome>`: quem chega de outra página (a Wiki da Mesa) já abre com a criatura. Sai da URL.
    const linked = params.get('criatura') // i18n-ok: parâmetro da URL
    useEffect(() => {
        if (!linked) return
        handleSelect({ name: linked }, true)
        setParams((p) => { p.delete('criatura'); return p }, { replace: true }) // i18n-ok: parâmetro da URL
    }, [linked, handleSelect, setParams])

    // Trocar de monstro invalida qualquer degrau — e qualquer magia — escolhido à mão.
    useEffect(() => { setOverrides({}); setSpellEdits(null) }, [monster])

    const scaled = useMemo(
        () => (monster ? scaleMonster(monster, level, overrides, spellEdits) : null),
        [monster, level, overrides, spellEdits],
    )

    const handleSendToInitiative = () => {
        if (!scaled) return
        appendCombatants([npcFromScaled(scaled, 0, overrides, spellEdits)])
        navigate('/iniciativa')
    }

    const step = (delta: number) => setLevel((l) => clampLevel(l + delta))

    return (
        <Container maxWidth="lg" disableGutters>
            <Hero label={tr('Escalar Monstro', 'Scale Monster')} sx={{ mb: 2.5, minHeight: { sm: 168 } }}>
                <Box sx={{ position: 'absolute', top: '50%', right: 0, transform: 'translateY(-50%)',
                    width: { xs: 210, sm: 290 }, opacity: { xs: .3, sm: 1 },
                    maskImage: 'linear-gradient(90deg, transparent, black 44%)' }}>
                    <CreatureArt name={monster?.name ?? 'goblin'} />
                </Box>
                <Box sx={{ position: 'relative', maxWidth: { sm: '62%' }, overflowWrap: 'anywhere' }}>
                    <Typography variant="h2" component="h1" sx={{ color: chrome.text, fontFamily: displayFont }}>
                        {tr('Escalar Monstro', 'Scale Monster')}
                    </Typography>
                    {monster && !searchOpen ? (
                        <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, mt: 2 }}>
                            <Typography sx={{ color: gold.bright, fontWeight: 700 }}>
                                {monster.name} · {tr('Nível', 'Level')} {monster.level} → {level}
                            </Typography>
                            <HeroButton tone="secondary" onClick={() => setSearchOpen(true)}>
                                {tr('Trocar criatura', 'Change creature')}
                            </HeroButton>
                        </Box>
                    ) : (
                        <Typography sx={{ mt: 1.5 }}>
                            {tr('Busque uma criatura pelo nome em inglês ou por nível e adapte a ficha da AON com as tabelas do GM Core.', 'Search by English name or level and adjust the AON stat block using the GM Core tables.')}
                        </Typography>
                    )}
                </Box>
            </Hero>

            {searchOpen && (
                <Box sx={{ mb: 2 }}>
                    {monster && <Button sx={{ mb: 1 }} onClick={() => {
                        request.current++
                        setLoading(false)
                        setLoadError(null)
                        setSearchOpen(false)
                    }}>{tr('Voltar à ficha', 'Back to stat block')}</Button>}
                    <MonsterSearch onSelect={handleSelect} selectedName={monster?.name ?? null} />
                </Box>
            )}
            {loading && (
                <Paper sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CircularProgress size={18} />
                    <Typography variant="body2">{tr('Carregando a ficha…', 'Loading the sheet…')}</Typography>
                </Paper>
            )}

            {loadError && <Alert severity="error">{loadError}</Alert>}

            {scaled && !searchOpen && (
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', md: 'minmax(0,370px) minmax(0,1fr)' },
                    gap: 2, alignItems: 'start', '@media (prefers-reduced-motion: no-preference)': {
                        animation: animateSelection ? `${appear} 320ms ease-out` : undefined,
                    } }}>
                    <Box sx={{ minWidth: 0 }}>
                        <Ledger title={tr('Nível-alvo', 'Target level')} art="hazard" sx={{ mb: 2 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, justifyContent: 'center', flexWrap: 'wrap' }}>
                                <IconButton
                                    onClick={() => step(-1)}
                                    disabled={level <= MIN_LEVEL}
                                    aria-label={tr("Diminuir o nível-alvo", 'Lower the target level')}
                                    sx={{ border: `1px solid ${rule}` }}
                                >
                                    <RemoveIcon />
                                </IconButton>
                                <TextField
                                    size="small"
                                    value={level}
                                    onChange={(e) => {
                                        const raw = e.target.value.replace(/[^\d-]/g, '')
                                        const n = parseInt(raw, 10)
                                        if (Number.isFinite(n)) setLevel(clampLevel(n))
                                    }}
                                    inputProps={{ inputMode: 'numeric', style: { textAlign: 'center' }, 'aria-label': tr('Nível-alvo', 'Target level') }}
                                    sx={{ width: 88, '& input': { fontSize: '1.5rem', fontWeight: 800, color: greenInk.main } }}
                                />
                                <IconButton
                                    onClick={() => step(1)}
                                    disabled={level >= MAX_LEVEL}
                                    aria-label={tr("Aumentar o nível-alvo", 'Raise the target level')}
                                    sx={{ border: `1px solid ${rule}` }}
                                >
                                    <AddIcon />
                                </IconButton>
                            </Box>
                            <Box sx={{ textAlign: 'center', minHeight: 40 }}>
                                {level !== scaled.source.level && (
                                    <Button size="small" onClick={() => setLevel(clampLevel(scaled.source.level))}>
                                        {tr('Voltar ao original (', 'Back to the original (')}{scaled.source.level})
                                    </Button>
                                )}
                            </Box>
                            <Box sx={{ px: 1.5, mt: 1 }}>
                                <Slider min={MIN_LEVEL} max={MAX_LEVEL} value={level}
                                    aria-label={tr('Ajustar nível', 'Adjust level')}
                                    marks={[MIN_LEVEL, 5, 10, 15, 20, MAX_LEVEL].map(value => ({ value, label: value }))}
                                    onChange={(_, value) => { if (typeof value === 'number') setLevel(value) }} />
                            </Box>
                            <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>
                                {tr('Original → Nível-alvo', 'Original → Target level')}
                            </Typography>
                            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 1 }}>
                                {scaled.rows.filter(row => row.key === 'ac' || row.key === 'hp').map(row => (
                                    <Box key={row.key} sx={{ p: 1.5, borderRadius: 2, bgcolor: parchment.sunken }}>
                                        <Typography variant="overline" sx={{ color: ink.secondary }}>{row.label}</Typography>
                                        <Typography sx={{ fontWeight: 700, fontSize: '1.25rem', color: greenInk.main }}>
                                            {row.from} → {row.to}
                                        </Typography>
                                        <Box aria-hidden sx={{ display: 'grid', gap: '3px', mt: 1 }}>
                                            {[row.from, row.to].map((value, index) => (
                                                <Box key={index} sx={{ height: 4, borderRadius: 1,
                                                    bgcolor: index === 0 ? gold.main : greenInk.main, transformOrigin: 'left',
                                                    transform: `scaleX(${value / Math.max(1, row.from, row.to)})`,
                                                    '@media (prefers-reduced-motion: no-preference)': { transition: 'transform 260ms ease' } }} />
                                            ))}
                                        </Box>
                                    </Box>
                                ))}
                            </Box>
                        </Ledger>

                        {scaled.spellcasting.length > 0 && (
                            <Ledger title={tr('Magias', 'Spells')} art="lore" sx={{ mb: 2 }}>
                                <Typography variant="body2" sx={{ color: ink.secondary, mb: 1 }}>
                                    {tr('O nível novo abre ranks e slots; as magias que entram neles são escolha sua.', 'The new level opens ranks and slots; the spells that go in them are your choice.')}</Typography>
                                <Button size="small" variant="outlined" onClick={() => setSpellsOpen(true)}>
                                    {tr('Editar magias', 'Edit spells')}</Button>
                            </Ledger>
                        )}

                        <Box component="details" sx={{ bgcolor: parchment.paper, border: `1px solid ${rule}`, borderRadius: 3, p: 2 }}>
                            <Typography component="summary" sx={{ cursor: 'pointer', fontFamily: displayFont, fontWeight: 700, color: greenInk.main }}>
                                {tr('Ajuste fino', 'Fine-tuning')}
                            </Typography>
                            <ScaleAdjustPanel
                                rows={scaled.rows}
                                overrides={overrides}
                                onOverride={(key, column) =>
                                    setOverrides((prev) => ({ ...prev, [key]: column }))
                                }
                                onReset={() => setOverrides({})}
                            />
                        </Box>
                    </Box>
                    <Box sx={{ display: 'grid', gap: 2, minWidth: 0, gridTemplateColumns: 'minmax(0,1fr)' }}>
                        {/* O ref fica no wrapper, não no Card: a moldura entra no PNG. */}
                        <Box ref={statBlockRef} sx={{ backgroundColor: '#ffffff', p: { xs: 1, sm: 2 } }}>
                            <MonsterStatBlock monster={scaled} />
                        </Box>

                        <MonsterExport
                            target={statBlockRef}
                            monster={scaled}
                            onSendToInitiative={handleSendToInitiative}
                        />

                        {scaled.warnings.length > 0 && (
                            <Alert severity="warning">
                                <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                                    {tr('O que a ferramenta não ajustou', 'What the tool didn\'t adjust')}</Typography>
                                <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                                    {scaled.warnings.map((w, i) => (
                                        <li key={i}>
                                            <Typography variant="body2">{w}</Typography>
                                        </li>
                                    ))}
                                </Box>
                            </Alert>
                        )}
                    </Box>
                </Box>
            )}

            {scaled && (
                <SpellEditorDialog
                    open={spellsOpen}
                    blocks={scaled.spellcasting}
                    level={level}
                    edited={spellEdits !== null}
                    onChange={setSpellEdits}
                    onReset={() => setSpellEdits(null)}
                    onClose={() => setSpellsOpen(false)}
                />
            )}
        </Container>
    )
}
