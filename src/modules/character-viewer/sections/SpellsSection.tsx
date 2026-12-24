import { useFavorites } from '../components/favoriteContext'
import { SpellPortrait } from '../components/SpellPortrait'
import { ItemSpellsCard } from '../components/ItemSpellsCard'
import type { ItemSpell } from '../itemSpells'
import { Pin } from '../components/SheetFavorites'
import { collectionGrid, collectionTile } from '../components/sheetStyles'
import { CollectionTitle } from '../components/SheetCollection'
import { useCallback, useMemo, useState, memo } from 'react'
import { Alert, Box, Button, TextField, Card, CardContent, DialogActions, DialogContent, DialogContentText, DialogTitle, IconButton, Snackbar, Tooltip, Typography, Stack, Chip, Divider, LinearProgress } from '@mui/material'
import {
    CloudDownload as DownloadIcon,
    Restore as RestoreIcon,
    Bolt as SpendIcon,
    Casino as DiceIcon,
} from '@mui/icons-material'
import { isAnimistApparitionCaster, type BuildInfo, type SpellCaster } from '../../../pathbuilder/types'
import type { DescriptionRequest } from '../components/DescriptionDrawer'
import { actionSymbol, isMythicMagicCaster, MYTHIC_COLOR, signed, spellcasterStats, traditionColor, traditionLabel } from '../helpers'
import { castRankForSlot, damageAtRank } from '../heightening'
import { fixedInnateRank } from '../innateSpells'
import { getCachedSpell, prefetchSpellDescriptions, useDescriptionCacheVersion } from '../../../services/descriptions'
import { charSlug, legacyCharKey, slotsKeyFor, usesKeyFor } from '../charId'
import { clearSureStrike } from '../fortune'
import { useUses } from '../components/useUses'
import { slotKey, useSpellSlots, type SpellSlotsApi } from '../components/useSpellSlots'
import { SlotPips, SlotCount } from '../components/SlotPips'
import { gold, PSYCHE_COLOR } from '../../../theme'
import { psycheDamageBonus } from '../psyche'
import { signatureRanksFor } from '../signatureSpells'
import { characterSpellNames, collectFocusSpells, type FocusSpellEntry } from '../spellNames'
import { ConditionDelta } from '../components/ConditionDelta'
import type { ConditionModifiers } from '../conditions'
import type { MythicPointsApi } from '../components/useMythicPoints'
import type { RollRequest } from '../components/RollDialog'
import { casterAttack, focusAttack } from '../rolls'
import { EmbedDialog } from '../components/EmbedDialog'
import { castMessage, useSpellCast, type CastReport } from '../components/useSpellCast'
import { NO_RESOURCE, type CastResource } from '../spellCast'
import { hasPsychicArchetype } from '../psiAmps'
import { useSheetReadOnly, VIEW_OK } from '../sheetAccess'
import { SlotRecoverMenu, type RecoverOption } from '../components/SlotRecoverMenu'
import { tr } from '../../../i18n'

interface Props {
    query: string
    onQuery: (value: string) => void
    build: BuildInfo
    onSelect: (req: DescriptionRequest) => void
    onRoll: (req: RollRequest) => void
    mods: ConditionModifiers
    mythicPoints: MythicPointsApi
    /** Magias que os itens conjuram (`itemSpells.ts`). */
    itemSpells: ItemSpell[]
}

const SpellsSectionView = ({ query, onQuery, build, onSelect, onRoll, mods, mythicPoints, itemSpells }: Props) => {
    const pins = useFavorites()
    const full = pins.mode === 'all'
    const needle = full ? query.trim().toLowerCase() : ''
    const matches = (name: string) => pins.show('spells', name) && name.toLowerCase().includes(needle)
    const hasCasters = build.spellCasters?.some(c => c.spells.some(l => l.list.length > 0))
    const focusSpells = useMemo(() => collectFocusSpells(build), [build])
    const rituals = [...new Set(build.rituals ?? [])]
    const shownRituals = rituals.filter(name => pins.show('spells', `ritual:${name}`) && name.toLowerCase().includes(needle))
    const focusRank = castRankForSlot(0, build.level)
    const focusMax = build.focusPoints ?? 0
    const slots = useSpellSlots(slotsKeyFor(build), focusMax, legacyCharKey(build))
    // As linhas leem o cache no render; magia aberta no drawer ou baixada pelo
    // "Carregar todas" precisa repintar a lista com o resumo novo.
    useDescriptionCacheVersion()

    const allNames = useMemo(() => characterSpellNames(build, focusSpells), [build, focusSpells])

    // Progresso do "Carregar todas"; cada atualização re-renderiza e as linhas
    // releem o cache — é assim que os resumos aparecem progressivamente.
    const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
    // "Novo dia" agora devolve os slots para a mesa inteira, não só para quem
    // clicou — deixou de ser um clique sem consequência.
    const [confirmNewDay, setConfirmNewDay] = useState(false)

    // Marcar o slot, o foco ou o Ponto Mítico na lista É conjurar: paga também as ações da magia
    // (e a reação, se for o caso). Quem já rolou a magia no diálogo não paga de novo.
    const spellCast = useSpellCast(build, mods, mythicPoints, slots)
    // O Novo dia devolve também as atividades de uso diário ("uma vez por dia").
    const uses = useUses(usesKeyFor(build))
    const [castNote, setCastNote] = useState<{ text: string; warn: boolean } | null>(null)
    const markCast = useCallback((name: string, resource: CastResource): CastReport => {
        const cached = getCachedSpell(name)
        const report = spellCast.cast({ name, actionsText: cached?.actions, resource, via: 'mark', traits: cached?.traits })
        setCastNote({ text: castMessage(name, report), warn: report.warnings.length > 0 })
        return report
    }, [spellCast])
    const allCached = allNames.every(n => getCachedSpell(n) != null)

    const loadAll = async () => {
        setProgress({ done: 0, total: allNames.length })
        await prefetchSpellDescriptions(allNames, (done, total) => setProgress({ done, total }))
        setProgress(null)
    }

    const shownItemSpells = itemSpells.filter(s => pins.show('spells', s.spell) && [s.spell, s.item].some(t => t.toLowerCase().includes(needle)))
    if (!hasCasters && focusSpells.length === 0 && !rituals.length && !itemSpells.length) {
        return (
            <Card>
                <CardContent>
                    <Typography color="text.secondary" sx={{ fontStyle: 'italic' }}>
                        {tr('Este personagem não conjura magias.', 'This character doesn\'t cast spells.')}</Typography>
                </CardContent>
            </Card>
        )
    }

    // Truques são à vontade: só há o que controlar a partir do nível 1 (ou no foco).
    // Mythic Magic não tem slot — o que ela gasta é Ponto Mítico, que o "Novo dia" não devolve.
    const hasTrackable =
        !!build.spellCasters?.some(c => !isMythicMagicCaster(c) && c.spells.some(l => l.spellLevel > 0 && l.list.length > 0)) ||
        (focusSpells.length > 0 && focusMax > 0)

    return (
        <Stack spacing={2}>
            {full && <TextField fullWidth size="small" type="search" label={tr('Buscar magia pelo nome', 'Find a spell by name')}
                value={query} onChange={event => onQuery(event.target.value)} />}
            {needle && !shownRituals.length && !shownItemSpells.length && !allNames.some(matches) && <Typography role="status">{tr('Nenhuma magia encontrada.', 'No spells found.')}</Typography>}
            <EmbedDialog open={confirmNewDay} onClose={() => setConfirmNewDay(false)}>
                <DialogTitle>{tr('Começar um novo dia?', 'Start a new day?')}</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        {tr('Todos os slots de magia, pontos de foco e usos diários (1×/dia) voltam a ficar disponíveis. Como a ficha é compartilhada, isso vale para todos os jogadores.', 'All spell slots, focus points and daily uses (1/day) become available again. Since the sheet is shared, this applies for every player.')}</DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button color="inherit" onClick={() => setConfirmNewDay(false)}>{tr('Cancelar', 'Cancel')}</Button>
                    <Button
                        variant="contained"
                        onClick={() => { slots.resetAll(); uses.resetAll(); clearSureStrike(charSlug(build)); setConfirmNewDay(false) }}
                    >
                        {tr('Novo dia', 'New day')}</Button>
                </DialogActions>
            </EmbedDialog>

            {pins.mode !== 'favorites' && <SlotsOverview build={build} slots={slots} focusMax={focusMax} hasFocusSpells={focusSpells.length > 0} mythicPoints={mythicPoints}
                newDay={full && hasTrackable && (
                    <Button size="small" variant="outlined" startIcon={<RestoreIcon />}
                        disabled={slots.spentCount === 0 && uses.count === 0}
                        onClick={() => setConfirmNewDay(true)} sx={{ flexShrink: 0 }}>
                        {tr('Novo dia', 'New day')}
                    </Button>
                )} />}

            {full && !allCached && (
                <Card>
                    <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                        {progress ? (
                            <Box>
                                <Typography variant="caption" color="text.secondary">
                                    {tr('Carregando magias… ', 'Loading spells… ')}{progress.done}/{progress.total}
                                </Typography>
                                <LinearProgress
                                    variant={progress.total > 0 ? 'determinate' : 'indeterminate'}
                                    value={progress.total > 0 ? (progress.done / progress.total) * 100 : 0}
                                    sx={{ mt: 0.75, borderRadius: 1 }}
                                />
                            </Box>
                        ) : (
                            <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="space-between">
                                <Typography variant="caption" color="text.secondary" sx={{ flex: 1 }}>
                                    {tr('Baixe todas as descrições de uma vez para consultar na mesa sem espera.', 'Download every description at once to look things up at the table without waiting.')}</Typography>
                                <Button size="small" variant="outlined" startIcon={<DownloadIcon />} onClick={loadAll} {...VIEW_OK}>
                                    {tr('Carregar todas', 'Load all')}</Button>
                            </Stack>
                        )}
                    </CardContent>
                </Card>
            )}

            {build.spellCasters
                ?.map((caster, idx) => ({ caster, idx }))
                .filter(({ caster }) => caster.spells.some(l => l.list.some(matches)))
                .map(({ caster, idx }) => (
                    <CasterCard
                        key={`${caster.name}-${idx}`}
                        caster={caster}
                        needle={needle}
                        casterIdx={idx}
                        build={build}
                        slots={slots}
                        mythicPoints={mythicPoints}
                        onSelect={onSelect}
                        onRoll={onRoll}
                        mods={mods}
                        markCast={markCast}
                    />
                ))}

            {focusSpells.some(s => matches(s.name)) && (
                <Card>
                    <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
                        <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                            <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="space-between">
                                <Typography variant="overline" sx={{ fontWeight: 700, color: 'primary.light' }}>
                                    {tr('Magias de Foco (nível ', 'Focus Spells (level ')}{focusRank})
                                </Typography>
                                {focusMax > 0 && (
                                    <Stack direction="row" spacing={1} alignItems="center">
                                        <Typography variant="caption" color="text.secondary">
                                            <SlotCount total={focusMax} used={slots.focusUsed} /> {tr('pontos', 'points')}</Typography>
                                        <SlotPips
                                            total={focusMax}
                                            used={slots.focusUsed}
                                            color={gold.main}
                                            onChange={slots.setFocusUsed}
                                            label={tr("Ponto de foco", 'Focus point')}
                                            size={16}
                                        />
                                    </Stack>
                                )}
                            </Stack>
                        </Box>
                        <Box sx={collectionGrid}>
                            {focusSpells.filter(s => matches(s.name)).map((s, idx) => (
                                <SpellRow
                                    key={`${s.name}-${idx}`}
                                    name={s.name}
                                    accent={traditionColor(s.tradition)}
                                    request={{
                                        type: 'spell',
                                        name: s.name,
                                        level: focusRank,
                                        autoHeightened: true,
                                        caster: focusCasterInfo(build, s, mods),
                                        // Truque de foco (psi cantrip) é truque: conjurar é de graça, o ponto só sai ao Amplificar (no diálogo).
                                        cast: focusMax > 0 && !s.cantrip ? { kind: 'focus' } : NO_RESOURCE,
                                    }}
                                    onSelect={onSelect}
                                    spend={focusMax > 0 ? {
                                        onSpend: () => { markCast(s.name, { kind: 'focus' }) },
                                        disabled: slots.focusUsed >= focusMax,
                                        tooltip: tr('Gastar 1 Ponto de Foco', 'Spend 1 Focus Point'),
                                    } : undefined}
                                    dimmed={focusMax > 0 && slots.focusUsed >= focusMax}
                                    psycheOn={!!mods.psyche}
                                />
                            ))}
                        </Box>
                        {focusMax > 0 && (
                            <Box sx={{ px: 2, py: 1, borderTop: '1px solid', borderColor: 'divider' }}>
                                <Typography variant="caption" color="text.secondary">
                                    {tr('Refocus (10 min) devolve 1 ponto — toque num ponto gasto para recuperá-lo.', 'Refocus (10 min) restores 1 point — tap a spent point to recover it.')}</Typography>
                            </Box>
                        )}
                    </CardContent>
                </Card>
            )}
            <ItemSpellsCard build={build} mods={mods} spells={shownItemSpells} onSelect={onSelect} onRoll={onRoll} />
            {shownRituals.length > 0 && (
                <Card>
                    <CollectionTitle mark="journal">{tr('Rituais', 'Rituals')}</CollectionTitle>
                    <Box sx={collectionGrid}>
                        {shownRituals.map(name => (
                            <SpellRow key={name} name={name} accent={gold.deep} onSelect={onSelect}
                                request={{ type: 'special', name: `${name} [ritual]` }} />
                        ))}
                    </Box>
                </Card>
            )}
            <Snackbar
                open={!!castNote}
                autoHideDuration={7000}
                onClose={(_, reason) => { if (reason !== 'clickaway') setCastNote(null) }}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            >
                {castNote ? (
                    <Alert severity={castNote.warn ? 'warning' : 'success'} onClose={() => setCastNote(null)}>
                        {castNote.text}
                    </Alert>
                ) : undefined}
            </Snackbar>
        </Stack>
    )
}

interface CasterProps {
    needle: string
    caster: SpellCaster
    casterIdx: number
    build: BuildInfo
    slots: SpellSlotsApi
    mythicPoints: MythicPointsApi
    onSelect: Props['onSelect']
    onRoll: Props['onRoll']
    mods: ConditionModifiers
    markCast: (name: string, resource: CastResource) => CastReport
}

const CasterCard = ({ needle, caster, casterIdx, build, slots, mythicPoints, onSelect, onRoll, mods, markCast }: CasterProps) => {
    const base = spellcasterStats(build, caster)
    // A conta do ataque de magia, para a rolagem (mesmo total do "Atq" abaixo).
    const attackInfo = casterAttack(build, caster, mods)
    // Estupefato pesa em CD e ataque de magia (testes de INT/SAB/CAR).
    const pins = useFavorites()
    const dc = base.dc + mods.total.spellDc
    const attack = base.attack + mods.total.attackSpell
    const accent = traditionColor(caster.magicTradition)
    // Espontâneo: os slots do nível são intercambiáveis (repertório à parte).
    // Preparado/inato: cada cópia preparada é o próprio slot.
    const isSpontaneous = caster.spellcastingType === 'spontaneous'
    // Mythic Magic: os "slots" que o Pathbuilder exporta não existem; cada
    // conjuração sai do pool de Pontos Míticos da barra do topo.
    const isMythicMagic = isMythicMagicCaster(caster)
    const readOnly = useSheetReadOnly()
    const [recoverMenu, setRecoverMenu] = useState<{ anchor: HTMLElement; rank: number; options: RecoverOption[] } | null>(null)

    const levels = useMemo(() => {
        const known = new Map(caster.spells.filter((l) => l.list.length).map((l) => [l.spellLevel, l.list]))
        const signatures = signatureRanksFor(build, caster)
        const ranks = new Set([...known.keys(), ...signatures.flatMap((s) => s.ranks)])
        return [...ranks].sort((a, b) => a - b).map((spellLevel) => {
            const entries: Array<{ name: string; count: number; signature?: 'base' | 'raised' }> =
                dedupe(known.get(spellLevel) ?? []).map((e) => ({
                    ...e,
                    signature: signatures.some((s) => s.name === e.name && s.learnedRank === spellLevel) ? 'base' : undefined,
                }))
            for (const s of signatures) {
                if (s.ranks.includes(spellLevel) && !entries.some((e) => e.name === s.name)) {
                    entries.push({ name: s.name, count: 1, signature: 'raised' })
                }
            }
            return { spellLevel, entries }
        })
    }, [build, caster])

    const levelKey = (spellLevel: number, name?: string) => slotKey(casterIdx, caster.name, spellLevel, name)

    /** Total/gastos do nível — truques (nível 0) são à vontade, não têm slot. */
    const levelSummary = (spellLevel: number, entries: Array<{ name: string; count: number }>) => {
        if (spellLevel === 0 || isMythicMagic) return null
        if (isSpontaneous) {
            const total = caster.perDay?.[spellLevel] ?? 0
            return total > 0 ? { total, used: Math.min(total, slots.usedOf(levelKey(spellLevel))) } : null
        }
        let total = 0
        let used = 0
        for (const e of entries) {
            total += e.count
            used += Math.min(e.count, slots.usedOf(levelKey(spellLevel, e.name)))
        }
        return { total, used }
    }

    return (
        <Card sx={{ borderRadius: 3 }}>
            <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
                <CollectionTitle mark="spell">{isAnimistApparitionCaster(build, caster) ? tr('Aparições do Animist', 'Animist Apparitions') : caster.name}</CollectionTitle>
                {pins.mode === 'all' && <>
                {isAnimistApparitionCaster(build, caster) && (caster.perDay[10] ?? 0) > 0 && (
                    <Typography variant="body2" sx={{ px: 2, py: 1 }}>
                        {tr('Supreme Incarnation: ao conjurar Avatar, use a forma da aparição primária indicada na descrição dela.',
                            'Supreme Incarnation: when you cast Avatar, use the form listed in your primary apparition’s description.')}
                    </Typography>
                )}
                <Box sx={{ px: 2, py: 0.75, background: `linear-gradient(120deg, ${accent}15, transparent)` }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.5, mt: 0.75 }}>
                                <Chip
                                    label={traditionLabel(caster.magicTradition)}
                                    size="small"
                                    sx={{
                                        backgroundColor: accent + '22',
                                        color: accent,
                                        border: `1px solid ${accent}55`,
                                        fontWeight: 600,
                                    }}
                                />
                                <Chip
                                    label={isMythicMagic
                                        ? tr('Ponto Mítico', 'Mythic Point')
                                        : caster.spellcastingType === 'prepared' ? tr('Preparado', 'Prepared') : tr('Espontâneo', 'Spontaneous')}
                                    size="small"
                                    variant="outlined"
                                    sx={isMythicMagic ? { color: MYTHIC_COLOR, borderColor: MYTHIC_COLOR } : undefined}
                                />
                            </Stack>
                        </Box>
                        <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                                {tr('CD ', 'DC ')}{dc}
                            </Typography>
                            <ConditionDelta delta={mods.total.spellDc} base={base.dc} align="right" />
                            <Button
                                size="small"
                                startIcon={<DiceIcon />}
                                onClick={() => onRoll({ kind: 'spell', name: tr(`Ataque de magia — ${caster.name}`, `Spell attack — ${caster.name}`), attack: attackInfo })}
                                aria-label={tr(`Rolar ataque de magia de ${caster.name}`, `Roll ${caster.name}'s spell attack`)}
                                sx={{ mt: 0.25, minHeight: 32, px: 1 }}
                            >
                                Atq {signed(attack)}
                            </Button>
                        </Box>
                    </Stack>
                    {isMythicMagic && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                            {tr('Sem slots: cada conjuração gasta ', 'No slots: each casting spends ')}<strong>{tr('1 Ponto Mítico', '1 Mythic Point')}</strong>{tr(', com proficiência mítica no ataque e na CD. Disponíveis agora: ', ', with mythic proficiency in attack and DC. Available now: ')}{mythicPoints.available} {tr('de ', 'of ')}{mythicPoints.max}.
                        </Typography>
                    )}
                </Box>

                {/* Resumo dos slots do dia (disponíveis/total por nível). */}
                {levels.some(l => levelSummary(l.spellLevel, l.entries) != null) && (
                    <Box sx={{ px: 2, pb: 1.5 }}>
                        <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
                            {levels.map((l) => {
                                const s = levelSummary(l.spellLevel, l.entries)
                                if (!s) return null
                                const empty = s.used >= s.total
                                const canRecover = !readOnly && s.used > 0
                                return (
                                    <Chip
                                        key={l.spellLevel}
                                        size="small"
                                        label={<>Nv {l.spellLevel}: <SlotCount total={s.total} used={s.used} /></>}
                                        icon={canRecover ? <RestoreIcon sx={{ fontSize: '0.85rem !important' }} /> : undefined}
                                        onClick={canRecover ? (e) => setRecoverMenu({
                                            anchor: e.currentTarget, rank: l.spellLevel,
                                            options: recoverOptions(slots, casterIdx, caster, l.spellLevel, l.entries),
                                        }) : undefined}
                                        aria-label={canRecover ? tr(`Recuperar slot de ${l.spellLevel}º rank`, `Recover a rank ${l.spellLevel} slot`) : undefined}
                                        sx={{
                                            height: 22,
                                            fontSize: '0.7rem',
                                            opacity: empty ? 0.5 : 1,
                                            textDecoration: empty ? 'line-through' : 'none',
                                        }}
                                    />
                                )
                            })}
                        </Stack>
                        {recoverMenu && (
                            <SlotRecoverMenu
                                anchor={recoverMenu.anchor}
                                title={tr(`${caster.name} · ${recoverMenu.rank}º rank`, `${caster.name} · rank ${recoverMenu.rank}`)}
                                options={recoverMenu.options}
                                onClose={() => setRecoverMenu(null)}
                            />
                        )}
                    </Box>
                )}

                <Divider />
                </>}

                {levels.map(({ spellLevel, entries }) => {
                    // Filtre apenas as linhas. A contagem dos slots continua usando o rank inteiro.
                    const shown = entries.filter(entry => pins.show('spells', entry.name) && entry.name.toLowerCase().includes(needle))
                    if ((needle || pins.mode !== 'all') && !shown.length) return null
                    // Arcane Sense: o rank é o do texto do talento (1º, ou 3º/4º com Arcanismo mestre/lendário), não o automático do truque.
                    const fixedRank = spellLevel === 0 ? fixedInnateRank(build, caster) : null
                    const castRank = fixedRank ?? castRankForSlot(spellLevel, build.level)
                    const summary = levelSummary(spellLevel, entries)
                    const key = levelKey(spellLevel)
                    return (
                        <Box key={spellLevel}>
                            <Box sx={{
                                px: 2, pt: 1.25, color: accent,
                                '&::after': { content: '""', flex: 1, height: '1px', background: `linear-gradient(90deg, ${accent}70, transparent)` },
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 1,
                            }}>
                                <Typography variant="caption" sx={{ fontWeight: 700, letterSpacing: '0.06em' }}>
                                    {spellLevel === 0 ? tr(`TRUQUES (NÍVEL ${castRank})`, `CANTRIPS (RANK ${castRank})`) : tr(`NÍVEL ${spellLevel}`, `RANK ${spellLevel}`)}
                                </Typography>
                                {/* Espontâneo: os slots ficam no cabeçalho, não na magia. */}
                                {isSpontaneous && summary && (
                                    <SlotPips
                                        total={summary.total}
                                        used={summary.used}
                                        color={accent}
                                        onChange={(next) => slots.setUsed(key, next, summary.total)}
                                        label={tr(`Slot de nível ${spellLevel}`, `Rank ${spellLevel} slot`)}
                                    />
                                )}
                            </Box>
                            <Box sx={collectionGrid}>
                            {shown.map(({ name, count, signature: sig }) => {
                                const rowKey = levelKey(spellLevel, name)
                                const used = Math.min(count, slots.usedOf(rowKey))
                                const tracked = spellLevel > 0 && !isSpontaneous && !isMythicMagic
                                // O que conjurar esta linha gasta: o diálogo da magia e a marcação à mão usam o mesmo.
                                const resource: CastResource = isMythicMagic ? { kind: 'mythic' }
                                    : spellLevel === 0 ? NO_RESOURCE
                                        : isSpontaneous ? (summary ? { kind: 'spontaneous', key, total: summary.total } : NO_RESOURCE)
                                            : tracked ? { kind: 'slot', key: rowKey, total: count } : NO_RESOURCE
                                const spontaneousSpend = isMythicMagic
                                    ? {
                                        onSpend: () => { markCast(name, resource) },
                                        disabled: mythicPoints.available === 0,
                                        tooltip: tr('Gastar 1 Ponto Mítico', 'Spend 1 Mythic Point'),
                                        emptyTooltip: tr('Sem Pontos Míticos disponíveis', 'No Mythic Points available'),
                                    }
                                    : isSpontaneous && summary
                                    ? {
                                        onSpend: () => { markCast(name, resource) },
                                        disabled: summary.used >= summary.total,
                                        tooltip: tr(`Gastar 1 slot de nível ${spellLevel}`, `Spend 1 rank ${spellLevel} slot`),
                                    }
                                    : undefined
                                return (
                                    <SpellRow
                                        key={name}
                                        name={name}
                                        count={count}
                                        accent={accent}
                                        request={{
                                            type: 'spell',
                                            name,
                                            level: castRank,
                                            autoHeightened: spellLevel === 0 && fixedRank == null,
                                            caster: { name: caster.name, dc, attack, tradition: caster.magicTradition, attackInfo, psychic: isPsychicCaster(build, caster) },
                                            cast: resource,
                                        }}
                                        onSelect={onSelect}
                                        pips={tracked ? {
                                            total: count,
                                            used,
                                            onChange: (next: number) => {
                                                // Gastar um slot é conjurar (paga as ações); recuperar é só desfazer.
                                                if (next > used && markCast(name, resource).paired) return
                                                slots.setUsed(rowKey, next, count)
                                            },
                                            label: tr(`Slot de ${name}`, `${name} slot`),
                                        } : undefined}
                                        spend={spontaneousSpend}
                                        dimmed={tracked ? used >= count : false}
                                        psycheOn={!!mods.psyche}
                                        signature={sig}
                                    />
                                )
                            })}
                            </Box>
                        </Box>
                    )
                })}
            </CardContent>
        </Card>
    )
}

interface SpellRowProps {
    name: string
    count?: number
    accent: string
    request: DescriptionRequest
    onSelect: Props['onSelect']
    /** Slots da própria magia (conjurador preparado). */
    pips?: { total: number; used: number; onChange: (next: number) => void; label: string }
    /** Botão de gastar um slot compartilhado (espontâneo), ponto de foco ou Ponto Mítico. */
    spend?: { onSpend: () => void; disabled: boolean; tooltip: string; emptyTooltip?: string }
    dimmed?: boolean
    /** Psique liberada: a linha mostra o bônus de dano da conjuração de Psíquico. */
    psycheOn?: boolean
    /** Magia de assinatura: `base` no rank do repertório, `raised` repetida num rank acima. */
    signature?: 'base' | 'raised'
}

const SpellRow = ({ name, count, accent, request, onSelect, pips, spend, dimmed, psycheOn, signature }: SpellRowProps) => {
    const ritual = request.type === 'special'
    const cached = ritual ? undefined : getCachedSpell(name)
    // Dano já no nível do slot (request.level = rank efetivo de conjuração).
    const castRank = request.type === 'spell' ? request.level : undefined
    // Já traz o tipo ("10d6 fogo", "3d8 contundente + 3d8 frio").
    const dmg = cached && castRank != null
        ? damageAtRank(cached, castRank)
        : cached?.damage ? `${cached.damage}${cached.damageType ? ` ${cached.damageType}` : ''}` : null
    // Elevada: o rank do slot (ou o automático do truque/foco) passa do rank base.
    const raisedTo = cached?.level != null && castRank != null && castRank > cached.level ? castRank : null
    const summary = cached
        ? [
            dmg,
            cached.range || cached.area || null,
            cached.defense || cached.duration || null,
        ]
            .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
            .join(' · ')
        : ''
    const actions = cached?.actions ? actionSymbol(cached.actions) : ''
    const psycheBonus = psycheOn && request.type === 'spell' && request.caster?.psychic && castRank != null
        && cached && dmg && !(cached.duration ?? '').trim()
        ? psycheDamageBonus(castRank) : 0

    return (
        <Box
            className="spell-card"
            onClick={() => onSelect(request)}
            sx={{
                display: 'flex', alignItems: 'center',
                gap: { xs: 1, sm: 1.5 }, p: 0.75, cursor: 'pointer',
                ...collectionTile,
                background: `linear-gradient(105deg, ${accent}20, ${accent}05 70%, transparent)`,
                '&:focus-within': { outline: `2px solid ${accent}` },
            }}
        >
            <SpellPortrait name={name} ritual={ritual} dimmed={dimmed} />
            <Box role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(request) } }}
                sx={{ flex: 1, minWidth: 0, opacity: dimmed ? 0.5 : 1 }}>
                <Typography sx={{ fontWeight: 700, lineHeight: 1.35, textDecoration: dimmed ? 'line-through' : 'none' }}>
                    {name}
                    {actions && (
                        <Typography component="span" sx={{ ml: 0.75, color: accent, fontSize: '0.85em' }}>
                            {actions}
                        </Typography>
                    )}
                    {raisedTo != null && (
                        <Tooltip title={tr(`Elevada: rank base ${cached?.level}, conjurada no ${raisedTo}º — os números já estão no rank conjurado`, `Heightened: base rank ${cached?.level}, cast at ${raisedTo} — the numbers are already at the cast rank`)}>
                            <Typography
                                component="span"
                                variant="caption"
                                sx={{
                                    ml: 0.75,
                                    px: 0.5,
                                    borderRadius: 0.75,
                                    border: `1px solid ${accent}66`,
                                    color: accent,
                                    fontWeight: 700,
                                    whiteSpace: 'nowrap',
                                }}
                            >
                                ↑ {raisedTo}º
                            </Typography>
                        </Tooltip>
                    )}
                    {signature && (
                        <Tooltip title={tr("Magia de assinatura: pode ser conjurada em qualquer slot de rank igual ou maior, sem aprender de novo.", 'Signature spell: can be cast in any slot of equal or higher rank, without learning it again.')}>
                            <Typography
                                component="span"
                                variant="caption"
                                sx={{ ml: 0.75, px: 0.5, borderRadius: 0.75, border: `1px solid ${accent}66`, color: accent, fontWeight: 700, whiteSpace: 'nowrap' }}
                            >
                                {tr('assinatura', 'signature')}</Typography>
                        </Tooltip>
                    )}
                    {psycheBonus > 0 && (
                        <Tooltip title={tr("Unleash Psyche: bônus de status no dano inicial (o dobro do rank). Já entra na rolagem.", 'Unleash Psyche: status bonus to the initial damage (twice the rank). Already in the roll.')}>
                            <Typography
                                component="span"
                                variant="caption"
                                sx={{ ml: 0.75, px: 0.5, borderRadius: 0.75, border: `1px solid ${PSYCHE_COLOR}66`, color: PSYCHE_COLOR, fontWeight: 700, whiteSpace: 'nowrap' }}
                            >
                                +{psycheBonus} {tr('psique', 'psyche')}</Typography>
                        </Tooltip>
                    )}
                    {count && count > 1 && !pips && (
                        <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 0.5 }}>
                            ×{count}
                        </Typography>
                    )}
                </Typography>
                {summary && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
                        {summary}
                    </Typography>
                )}
            </Box>
            <Stack alignItems="center" justifyContent="space-between" sx={{ alignSelf: 'stretch', maxWidth: 48 }}>
                <Pin group="spells" id={ritual ? `ritual:${name}` : name} />
                {pips && (
                    <SlotPips
                        total={pips.total}
                        used={pips.used}
                        color={accent}
                        onChange={pips.onChange}
                        label={pips.label}
                    />
                )}
                {spend && (
                    <Tooltip title={spend.disabled ? (spend.emptyTooltip ?? tr('Sem slots disponíveis', 'No slots available')) : spend.tooltip}>
                        <span>
                            <IconButton
                                size="small"
                                aria-label={spend.tooltip}
                                disabled={spend.disabled}
                                onClick={(e) => { e.stopPropagation(); spend.onSpend() }}
                                sx={{ color: accent, bgcolor: accent + '14', width: 34, height: 34,
                                    '@media (pointer: coarse)': { width: 40, height: 40 } }}
                            >
                                <SpendIcon fontSize="small" />
                            </IconButton>
                        </span>
                    </Tooltip>
                )}
            </Stack>
        </Box>
    )
}

interface OverviewProps {
    newDay: React.ReactNode
    build: BuildInfo
    slots: SpellSlotsApi
    focusMax: number
    hasFocusSpells: boolean
    mythicPoints: MythicPointsApi
}

/**
 * O que dá para recuperar num rank de um conjurador: no espontâneo, o slot do rank; no preparado, a cópia de cada
 * magia que tem alguma gasta (o slot é a cópia). O mesmo para o quadro "Recursos de hoje" e os chips do conjurador.
 */
function recoverOptions(
    slots: SpellSlotsApi, casterIdx: number, caster: SpellCaster, rank: number,
    entries: Array<{ name: string; count: number; signature?: 'base' | 'raised' }>,
): RecoverOption[] {
    if (caster.spellcastingType === 'spontaneous') {
        const total = caster.perDay?.[rank] ?? 0
        const key = slotKey(casterIdx, caster.name, rank)
        const used = Math.min(total, slots.usedOf(key))
        return used > 0
            ? [{ key, label: tr(`Recuperar 1 slot de ${rank}º rank`, `Recover 1 rank ${rank} slot`), onPick: () => slots.setUsed(key, used - 1, total) }]
            : []
    }
    return entries.flatMap((e) => {
        if (e.signature === 'raised') return []
        const key = slotKey(casterIdx, caster.name, rank, e.name)
        const used = Math.min(e.count, slots.usedOf(key))
        return used > 0 ? [{ key, label: e.name, onPick: () => slots.setUsed(key, used - 1, e.count) }] : []
    })
}

interface CellProps {
    label: string
    total: number
    used: number
    color: string
    /** Abre o menu de recuperar; ausente = a célula só mostra. */
    onRecover?: (anchor: HTMLElement) => void
    recoverLabel?: string
}

const Cell = ({ label, total, used, color, onRecover, recoverLabel }: CellProps) => {
    const left = Math.max(0, total - used)
    const empty = left === 0
    const clickable = onRecover != null && used > 0
    return (
        <Box
            component={clickable ? 'button' : 'div'}
            type={clickable ? 'button' : undefined}
            onClick={clickable ? (e: React.MouseEvent<HTMLElement>) => onRecover(e.currentTarget) : undefined}
            aria-label={clickable ? recoverLabel : undefined}
            title={clickable ? recoverLabel : undefined}
            sx={{
                minWidth: 56, px: 1, py: 1, textAlign: 'center', borderRadius: 6,
                '&:after': { content: '""', position: 'absolute', inset: -1, borderRadius: 'inherit', pointerEvents: 'none',
                    border: `3px solid ${color}`, clipPath: `inset(${100 - 100 * left / Math.max(total, 1)}% 0 0 0)`,
                    '@media (prefers-reduced-motion: no-preference)': { transition: 'clip-path 400ms ease-out' } },
                 font: 'inherit', color: 'inherit',
                border: '1px solid', borderColor: empty ? 'divider' : color + '88',
                backgroundColor: empty ? 'action.hover' : color + '14',
                opacity: empty && !clickable ? 0.6 : 1,
                cursor: clickable ? 'pointer' : 'default',
                position: 'relative',
                ...(clickable ? { '&:hover, &:focus-visible': { borderColor: color, outline: 'none' } } : {}),
            }}
        >
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.2 }}>{label}</Typography>
            <Typography sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums', lineHeight: 1.3 }}>
                {left}<Box component="span" sx={{ fontWeight: 400, color: 'text.secondary' }}>/{total}</Box>
            </Typography>
            {clickable && (
                <RestoreIcon aria-hidden sx={{ position: 'absolute', top: 2, right: 2, fontSize: 12, color: 'text.secondary' }} />
            )}
        </Box>
    )
}

/**
 * Quadro-resumo do dia: slots disponíveis por rank de cada conjurador e os pontos de foco, num lugar só.
 * Gastar continua nos pips da lista (gastar é conjurar e paga ações); RECUPERAR dá para fazer daqui também — tocar
 * numa célula com gasto abre o menu. Mythic Magic não tem slot: entra como Pontos Míticos.
 */
const SlotsOverview = ({ newDay, build, slots, focusMax, hasFocusSpells, mythicPoints }: OverviewProps) => {
    const readOnly = useSheetReadOnly()
    const [menu, setMenu] = useState<{ anchor: HTMLElement; title: string; options: RecoverOption[] } | null>(null)
    const rows = (build.spellCasters ?? []).flatMap((caster, idx) => {
        if (isMythicMagicCaster(caster)) return []
        const spontaneous = caster.spellcastingType === 'spontaneous'
        const known = caster.spells.filter((l) => l.list.length)
        const knownRanks = new Set(known.map((l) => l.spellLevel))
        const signatureOnly = [...new Set(signatureRanksFor(build, caster).flatMap((s) => s.ranks))]
            .filter((rank) => !knownRanks.has(rank))
            .map((spellLevel) => ({ spellLevel, list: [] }))
        const ranks = [...known, ...signatureOnly]
            .filter((l) => l.spellLevel > 0)
            .map((l) => {
                const entries = dedupe(l.list)
                if (spontaneous) {
                    const total = caster.perDay?.[l.spellLevel] ?? 0
                    return { rank: l.spellLevel, total, used: Math.min(total, slots.usedOf(slotKey(idx, caster.name, l.spellLevel))), entries }
                }
                let total = 0
                let used = 0
                for (const e of entries) {
                    total += e.count
                    used += Math.min(e.count, slots.usedOf(slotKey(idx, caster.name, l.spellLevel, e.name)))
                }
                return { rank: l.spellLevel, total, used, entries }
            })
            .filter((r) => r.total > 0)
            .sort((a, b) => a.rank - b.rank)
        return ranks.length > 0 ? [{ caster, idx, ranks }] : []
    })
    const showFocus = hasFocusSpells && focusMax > 0
    const showMythic = (build.spellCasters ?? []).some(isMythicMagicCaster) && mythicPoints.max > 0
    if (rows.length === 0 && !showFocus && !showMythic && !newDay) return null

    // Sempre pelo menu, mesmo com uma opção só: um toque perdido no quadro não devolve nada sozinho.
    const open = readOnly ? undefined : (anchor: HTMLElement, title: string, options: RecoverOption[]) => setMenu({ anchor, title, options })
    const recoverHint = tr('Toque para recuperar', 'Tap to recover')

    return (
        <Card>
            <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ flexWrap: 'wrap', gap: 1 }}>
                    <Typography variant="overline" sx={{ fontWeight: 700, lineHeight: 1.6 }}>
                        {tr("Recursos de hoje", "Today's resources")}
                        {slots.spentCount > 0 && tr(` · Gastos: ${slots.spentCount}`, ` · Spent: ${slots.spentCount}`)}
                    </Typography>
                    {newDay}
                </Stack>
                <Stack sx={{ ...collectionGrid, p: 0, pt: 1, gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,275px),1fr))',
                    '& > div': { borderLeft: `2px solid ${gold.main}66`, pl: 1 },
                }}>
                    {rows.map(({ caster, idx, ranks }) => (
                        <Box key={`${caster.name}-${idx}`}>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                                {caster.name} · {caster.spellcastingType === 'prepared' ? tr('preparadas', 'prepared') : 'slots'}
                            </Typography>
                            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
                                {ranks.map((r) => (
                                    <Cell
                                        key={r.rank} label={`${r.rank}º`} total={r.total} used={r.used} color={traditionColor(caster.magicTradition)}
                                        recoverLabel={tr(`Recuperar slot de ${r.rank}º rank — ${caster.name}`, `Recover a rank ${r.rank} slot — ${caster.name}`)}
                                        onRecover={open && ((a) => open(a, tr(`${caster.name} · ${r.rank}º rank`, `${caster.name} · rank ${r.rank}`), recoverOptions(slots, idx, caster, r.rank, r.entries)))}
                                    />
                                ))}
                            </Stack>
                        </Box>
                    ))}
                    {showMythic && (
                        <Box>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                                {tr('Mythic Magic · cada conjuração gasta 1 ponto', 'Mythic Magic · each casting spends 1 point')}</Typography>
                            <Cell
                                label={tr("Míticos", 'Mythic')} total={mythicPoints.max} used={mythicPoints.used} color={MYTHIC_COLOR}
                                recoverLabel={tr('Recuperar Ponto Mítico', 'Recover a Mythic Point')}
                                onRecover={open && ((a) => open(a, tr('Pontos Míticos', 'Mythic Points'), [{
                                    key: 'mythic', label: tr('Recuperar 1 Ponto Mítico', 'Recover 1 Mythic Point'),
                                    onPick: () => mythicPoints.setUsed(mythicPoints.used - 1),
                                }]))}
                            />
                        </Box>
                    )}
                    {showFocus && (
                        <Box>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                                {tr('Pontos de foco', 'Focus points')}</Typography>
                            <Stack direction="row" spacing={1.5} alignItems="center">
                                <Cell
                                    label={tr("Foco", 'Focus')} total={focusMax} used={slots.focusUsed} color={gold.deep}
                                    recoverLabel={tr('Recuperar Ponto de Foco', 'Recover a Focus Point')}
                                    onRecover={open && ((a) => open(a, tr('Pontos de foco', 'Focus points'), [{
                                        key: 'focus', label: tr('Recuperar 1 Ponto de Foco', 'Recover 1 Focus Point'),
                                        onPick: () => slots.setFocusUsed(slots.focusUsed - 1),
                                    }]))}
                                />
                                <Typography variant="caption" color="text.secondary">{tr('Refocus (10 min) devolve 1.', 'Refocus (10 min) gives 1 back.')}</Typography>
                            </Stack>
                        </Box>
                    )}
                </Stack>
                {!readOnly && (rows.some((r) => r.ranks.some((x) => x.used > 0)) || slots.focusUsed > 0) && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>{recoverHint}{tr(' um slot gasto (só desfaz: não devolve ação).', ' a spent slot (it only undoes: no action back).')}</Typography>
                )}
                {menu && (
                    <SlotRecoverMenu anchor={menu.anchor} title={menu.title} options={menu.options} onClose={() => setMenu(null)} />
                )}
            </CardContent>
        </Card>
    )
}

function dedupe(list: string[]): Array<{ name: string; count: number }> {
    const counts = new Map<string, number>()
    for (const s of list) counts.set(s, (counts.get(s) || 0) + 1)
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }))
}

/** O bloco é a conjuração de Psíquico (e não a de uma herança ou de um arquétipo). */
const isPsychicCaster = (build: BuildInfo, caster: SpellCaster) => build.class === 'Psychic' && caster.name === 'Psychic'

// CD/ataque de focus spells a partir de build.focus; omitido quando o JSON
// não traz proficiência/atributo para o grupo.
function focusCasterInfo(build: BuildInfo, entry: FocusSpellEntry, mods: ConditionModifiers) {
    const { proficiency, abilityBonus, itemBonus } = entry.group
    if (proficiency == null || abilityBonus == null) return undefined
    const base = build.level + proficiency + abilityBonus + (itemBonus ?? 0)
    const attack = base + mods.total.attackSpell
    return {
        name: tr('Magias de Foco', 'Focus Spells'),
        dc: 10 + base + mods.total.spellDc,
        attack,
        tradition: entry.tradition,
        attackInfo: focusAttack(build, entry.group, mods),
        // Os psi cantrips do Psíquico são conjuração de Psíquico — e os do arquétipo também ("occult psychic spells").
        psychic: build.class === 'Psychic' || (entry.cantrip && entry.tradition === 'occult' && hasPsychicArchetype(build)),
    }
}

export const SpellsSection = memo(SpellsSectionView)
