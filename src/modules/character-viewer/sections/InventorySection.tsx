import { ItemPortrait } from '../../../components/item-portraits/ItemPortrait'
import { useFavorites } from '../components/favoriteContext'
import { Pin } from '../components/SheetFavorites'
import { collectionGrid, collectionTile } from '../components/sheetStyles'
import { CollectionTitle } from '../components/SheetCollection'
import { useContext, useCallback, useEffect, useMemo, useRef, useState, memo } from 'react'
import { Box, Button, TextField, Card, CardContent, Typography, Stack, Chip, IconButton, Snackbar, Tooltip } from '@mui/material'
import {
    Add as AddIcon,
    Send as SendIcon,
    ChevronRight as ChevronIcon,
    LocalDrink as DrinkIcon,
    TouchApp as UseIcon,
} from '@mui/icons-material'
import { HP_COLOR, onSolid } from '../../../theme/palette'
import { gold } from '../../../theme'
import type { BuildInfo } from '../../../pathbuilder/types'
import type { DescriptionRequest } from '../components/DescriptionDrawer'
import type { ConditionModifiers } from '../conditions'
import { characterMaxHp } from '../helpers'
import type { ItemRow } from '../inventory'
import { conditionsKeyFor, consumedKeyFor, hpKeyFor, legacyCharKey, moneyKeyFor, usesKeyFor } from '../charId'
import { ItemArtContext } from '../components/itemArtContext'
import { ItemArt } from '../components/ItemArt'
import { useConsumables } from '../components/useConsumables'
import { CompanionsCard } from '../components/CompanionsCard'
import { RelicsCard } from '../components/RelicsCard'
import { MoneyCard } from '../components/MoneyCard'
import { useMoney } from '../components/useMoney'
import { purseTotal } from '../money'
import { useSheetReadOnly } from '../sheetAccess'
import { ActivityBody } from '../components/ActivityButton'
import { HealActivityButton } from '../components/HealActivityButton'
import { hasFeat } from '../fighter'
import { itemHeal } from '../healActivities'
import { itemActivityOf } from '../itemActivities'
import type { ItemSpell } from '../itemSpells'
import { ItemCastButton } from '../components/ItemCastButton'
import type { RollRequest } from '../components/RollDialog'
import { HEROISM_KEY, spellEffectOf } from '../spellEffects'
import { useConditions } from '../components/useConditions'
import { useUses } from '../components/useUses'
import { relicsOf } from '../relics'
import type { MythicPointsApi } from '../components/useMythicPoints'
import { GiveItemDialog } from '../components/GiveItemDialog'
import { useGifts } from '../components/useGifts'
import { useRoster } from '../useRoster'
import { charSlug } from '../charId'
import { useHpTracker } from '../components/useHpTracker'
import { fetchItemTraits, isConsumable, type ItemTraits } from '../../../services/itemTraits'
import { rollFormulaDetailed, rollMemorial } from '../../initiative-tracker/dice'
import { PotionOverlay, type DrinkEvent } from '../components/PotionOverlay'
import { pop, useArmed } from '../../../motion/motion'
import { actionsKeyFor } from '../charId'
import { castTimeOf } from '../spellCast'
import { useActions } from '../components/useActions'
import { payTime } from '../components/useSpellCast'
import { tr } from '../../../i18n'

interface Props {
    query: string
    onQuery: (value: string) => void
    build: BuildInfo
    onSelect: (req: DescriptionRequest) => void
    mods: ConditionModifiers
    mythicPoints: MythicPointsApi
    onRoll: (req: RollRequest) => void
    /** Magias que os itens conjuram (`itemSpells.ts`). */
    itemSpells: ItemSpell[]
}

/** O aviso do último uso, com o que é preciso para desfazê-lo. */
interface UseNotice {
    text: string
    name: string
    /** A quantidade da ficha: a chave do contador de uso. */
    qty: number
    /** PV que a cura de fato devolveu — o Desfazer tira exatamente isso. */
    healed: number
    /** Ações gerais que o uso gastou — o Desfazer devolve. */
    actionsSpent: number
    /** Tira o efeito que o uso ligou (Invisível). */
    undoEffect?: () => void
}

/** O aviso da última passagem, com o que é preciso para desfazê-la. */
interface GiveNotice {
    text: string
    to: string
    name: string
    n: number
}

const InventorySectionView = ({ query, onQuery, build, onSelect, mods, mythicPoints, onRoll, itemSpells }: Props) => {
    // As linhas já levam o que foi passado entre os personagens (`gifts.ts`).
    const gifts = useGifts(build)
    const rows = gifts.rows
    const roster = useRoster()
    const me = charSlug(build)
    const [giving, setGiving] = useState<{ name: string; max: number; sheetQty: number } | null>(null)
    const [giveNotice, setGiveNotice] = useState<GiveNotice | null>(null)
    // O dinheiro que vale: o da ficha, ou o acertado na mesa (campo `money`).
    const money = useMoney(moneyKeyFor(build), build.money)
    // Quem pode editar vê o cartão mesmo zerado (para lançar o primeiro ganho); a ficha de outro, só com dinheiro.
    const readOnly = useSheetReadOnly()
    const showMoney = purseTotal(money.purse) > 0 || money.edited || !readOnly
    const hasEquipment = rows.length > 0
    const hasRelics = relicsOf(build).length > 0

    const consumables = useConsumables(consumedKeyFor(build))
    // A imagem de cada item (campo `art` da mesa): miniatura na linha, grande ao tocar.
    const art = useContext(ItemArtContext)!
    // Usar/beber custa a ação que a AON diz (poção, elixir e veneno: 1 ação de Interagir).
    const actions = useActions(actionsKeyFor(build), mods)
    // Cura de poção vai no PV do próprio personagem (quem bebe). É a mesma fatia
    // da Visão Geral, e o `maxHp` sai do mesmo helper para o teto não divergir.
    const hp = useHpTracker(hpKeyFor(build), characterMaxHp(build, mods.hpMaxDelta), legacyCharKey(build))

    const [traits, setTraits] = useState<Record<string, ItemTraits | null>>({})
    const [notice, setNotice] = useState<UseNotice | null>(null)
    // A poção sendo bebida na tela. O aviso com "Desfazer" só aparece quando a
    // animação fecha — os dois juntos disputariam o olho de quem bebeu.
    const [drink, setDrink] = useState<{ event: DrinkEvent; notice: UseNotice } | null>(null)
    const drinkRef = useRef(drink)
    drinkRef.current = drink
    const closeDrink = useCallback(() => {
        if (drinkRef.current) setNotice(drinkRef.current.notice)
        setDrink(null)
    }, [])
    // Abrir a aba não é "usar um item": o estouro do contador só depois de montado.
    const armed = useArmed()

    const equipmentNames = useMemo(
        () => rows.filter((r) => r.equipment).map((r) => r.name).join('|'),
        [rows],
    )
    useEffect(() => {
        if (!equipmentNames) return
        let cancelled = false
        fetchItemTraits(equipmentNames.split('|')).then((found) => {
            if (!cancelled) setTraits(found)
        })
        return () => { cancelled = true }
    }, [equipmentNames])

    const [openCasts, setOpenCasts] = useState<string | null>(null)
    const uses = useUses(usesKeyFor(build))
    const { setCondition } = useConditions(conditionsKeyFor(build), build.level ?? 1, legacyCharKey(build))

    // Sem os dados do item, a poção seria gasta sem curar: busca antes de consumir.
    const [loading, setLoading] = useState<string | null>(null)
    const use = async (row: ItemRow) => {
        let info = traits[row.name]
        if (info === undefined) {
            setLoading(row.name)
            const found = await fetchItemTraits([row.name])
            setLoading(null)
            info = found[row.name]
            if (info === undefined) {
                setNotice({ text: tr(`Não deu para ler ${row.name} agora. Nada foi gasto; tente de novo.`, `Couldn't read ${row.name} right now. Nothing was spent; try again.`), name: '', qty: 0, healed: 0, actionsSpent: 0 })
                return
            }
            setTraits((t) => ({ ...t, ...found }))
        }
        consumables.consume(row.name, row.sheetQty, row.qty - row.sheetQty)
        const time = castTimeOf(info?.actions)
        const spentText: string[] = []
        const warnings: string[] = []
        payTime(actions, time, undefined, spentText, warnings)
        // Sem custo conhecido (item sem `actions`) não chuta: o aviso do `payTime` diz para gastar à mão.
        const costNote = [
            spentText.length ? tr(`gastou ${spentText.join(' e ')}`, `spent ${spentText.join(' and ')}`) : null,
            warnings.length ? tr(`atenção: ${warnings.join('; ')}`, `warning: ${warnings.join('; ')}`) : null,
        ].filter(Boolean).join(' · ')
        const actionsSpent = time.kind === 'actions' ? time.n : 0
        // Poção com o efeito de uma magia (Invisibility Potion): o efeito cai em quem bebe.
        const cast = info?.casts?.find((c) => c.self)
        const effect = cast ? spellEffectOf(cast.spell, cast.rank) : null
        if (effect?.kind === 'heroism') uses.add(HEROISM_KEY, 0, { [HEROISM_KEY]: effect.bonus })
        if (effect?.kind === 'condition') setCondition(effect.id, 1)
        if (effect?.kind === 'temp' && effect.amount > hp.temp) hp.setTemp(effect.amount)
        const undoEffect = effect?.kind === 'heroism' ? () => uses.add(HEROISM_KEY, -effect.bonus)
            : effect?.kind === 'condition' ? () => setCondition(effect.id, 0) : undefined
        const maxHp = characterMaxHp(build, mods.hpMaxDelta)
        const full = info?.healing === 'max'
        const formula = info?.healingFeat && hasFeat(build, info.healingFeat.feat) ? info.healingFeat.formula : info?.healing
        const missing = Math.max(0, maxHp - hp.current)
        const roll = full ? { total: missing, rolls: [], flat: missing } : formula ? rollFormulaDetailed(formula) : null
        // PV temporários não somam: fica o maior (Player Core pg. 410).
        const temp = info?.tempHp && info.tempHp > hp.temp ? info.tempHp : 0
        const tempBefore = hp.temp
        if (temp) hp.setTemp(temp)
        if (!formula || !roll) {
            const gives = [effect?.summary, temp ? tr(`${temp} PV temporários`, `${temp} temporary HP`) : null, costNote].filter(Boolean).map((t) => ` · ${t}`).join('')
            setNotice({ text: tr(`${row.name} usado${gives}.`, `${row.name} used${gives}.`), name: row.name, qty: row.sheetQty, healed: 0, actionsSpent, undoEffect: temp ? () => hp.setTemp(tempBefore) : undoEffect })
            return
        }
        const before = hp.current
        const healed = hp.applyHealing(roll.total)
        const capped = healed < roll.total ? tr(' (PV cheio)', ' (HP full)') : ''
        // Cura fixa não tem dado a mostrar.
        const memorial = roll.rolls.length ? `${formula} → ${rollMemorial(roll)} · ` : ''
        setNotice(null)
        setDrink({
            event: { name: row.name, formula: full ? tr('todos os PV', 'to full HP') : formula, roll, before, after: before + healed, max: maxHp },
            notice: {
                text: tr(`${row.name}: ${memorial}+${healed} PV${capped}${costNote ? ` · ${costNote}` : ''}`, `${row.name}: ${memorial}+${healed} HP${capped}${costNote ? ` · ${costNote}` : ''}`),
                name: row.name,
                qty: row.sheetQty,
                healed,
                actionsSpent,
            },
        })
    }

    // Desfaz só o que o uso fez: devolve o item e tira a cura que entrou, sobre
    // o PV de AGORA — se alguém mexeu no PV nesse meio-tempo, isso fica.
    const undo = (n: UseNotice) => {
        consumables.restore(n.name, n.qty)
        if (n.actionsSpent > 0) actions.setUsed(Math.max(0, actions.stored.used - n.actionsSpent))
        n.undoEffect?.()
        if (n.healed > 0) hp.restoreHp({ current: Math.max(0, hp.current - n.healed), temp: hp.temp })
    }

    const pins = useFavorites()
    const full = pins.mode === 'all'
    const needle = full ? query.trim().toLowerCase() : ''
    const matches = (row: typeof rows[number]) =>
        pins.mode === 'quick' ? row.equipment && isConsumable(row.name, traits[row.name])
        : pins.show('inventory', row.name) && [row.name, row.label, ...row.tags].some(label => label.toLowerCase().includes(needle))
    if (!showMoney && !hasEquipment && !hasRelics) {
        return (
            <Card>
                <CardContent>
                    <Typography color="text.secondary" sx={{ fontStyle: 'italic' }}>
                        {tr('Inventário vazio.', 'Empty inventory.')}</Typography>
                </CardContent>
            </Card>
        )
    }

    return (
        <Stack spacing={2}>
            {full && hasEquipment && <TextField size="small" type="search" label={tr('Buscar item por nome ou traço', 'Find an item by name or trait')}
                value={query} onChange={e => onQuery(e.target.value)} />}
            {full && showMoney && !needle && <MoneyCard money={money} />}

            {(hasEquipment || !full) && (
                <Card>
                    <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
                        <CollectionTitle mark="bag" count={rows.filter(matches).length}>{tr('Itens', 'Items')}</CollectionTitle>
                        <Stack sx={{ ...collectionGrid, gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,440px),1fr))' }}>
                            {!full && !rows.some(matches) && <Typography sx={{ p: 1.5 }}>{tr('Nenhum item disponível.', 'No items available.')}</Typography>}
                            {needle && !rows.some(matches) && <Typography role="status" sx={{ p: 2 }}>{tr('Nenhum item encontrado.', 'No items found.')}</Typography>}
                            {rows.map((row, idx) => {
                                if (!matches(row)) return null
                                const info = traits[row.name]
                                const consumable = row.equipment && isConsumable(row.name, info)
                                const remaining = consumable ? consumables.remaining(row.name, row.sheetQty, row.qty - row.sheetQty) : row.qty
                                const spent = consumable && remaining === 0
                                const healing = consumable && !!(info?.healing || info?.tempHp)
                                // O Pathbuilder exporta poção e veneno como "Invested",
                                // igual a um anel. Num consumível confirmado pelo AON, o
                                // chip só confundiria.
                                const tags = consumable && info ? row.tags.filter((t) => t !== 'Invested') : row.tags
                                const open = () => onSelect({ type: 'item', name: row.name })
                                // Ativações do item: cura com dado (Healer's Touch) ou só a ação e o uso do dia (Arachnid Harness).
                                const heal = row.equipment ? itemHeal(row.name) : null
                                const activation = !heal && !consumable ? itemActivityOf(row.name) : null
                                const casts = itemSpells.filter((s) => s.itemName === row.name)

                                return (
                                    // O botão de usar fica FORA da área clicável: dentro de um
                                    // `role="button"` ele seria controle aninhado, e o leitor de
                                    // tela leria "Beber" como parte do nome da linha.
                                    <Box
                                        key={`${row.name}-${idx}`}
                                        sx={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            ...collectionTile, flexWrap: 'wrap', py: 0.5,
                                        }}
                                    >
                                        <Pin group="inventory" id={row.name} label={row.label} />
                                        {full ? <ItemArt slug={me} name={row.art ?? row.name} base={row.name} label={row.label} art={art} />
                                            : <ItemPortrait name={row.art ?? row.name} base={row.name} size={40} />}
                                        <Box
                                            role="button"
                                            tabIndex={0}
                                            onClick={open}
                                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') open() }}
                                            sx={{
                                                flex: '1 1 136px',
                                                minWidth: 0,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                flexWrap: 'wrap',
                                                columnGap: 1,
                                                rowGap: 0.75,
                                                pl: 1.25, pr: 1, py: 1,
                                                cursor: 'pointer',
                                                '&:focus-visible': { backgroundColor: 'action.focus', outline: 'none' },
                                            }}
                                        >
                                            <Typography
                                                sx={{
                                                    fontWeight: 500,
                                                    minWidth: 0,
                                                    color: spent ? 'text.secondary' : undefined,
                                                    textDecoration: spent ? 'line-through' : undefined,
                                                }}
                                            >
                                                {row.label}
                                            </Typography>
                                            <Stack
                                                direction="row"
                                                alignItems="center"
                                                sx={{ flexWrap: 'wrap', gap: 0.75, ml: 'auto', justifyContent: 'flex-end' }}
                                            >
                                                {spent ? (
                                                    <Chip label={tr("Esgotado", 'Used up')} size="small" />
                                                ) : remaining < row.qty ? (
                                                    // A `key` pelo restante refaz o estouro a cada uso.
                                                    <Chip
                                                        key={remaining}
                                                        label={tr(`x${remaining} de ${row.qty}`, `x${remaining} of ${row.qty}`)}
                                                        size="small"
                                                        variant="outlined"
                                                        sx={{ animation: armed ? `${pop} 320ms ease-out` : 'none', '@media (prefers-reduced-motion: reduce)': { animation: 'none' } }}
                                                    />
                                                ) : row.qty > 1 ? (
                                                    <Chip label={`x${row.qty}`} size="small" variant="outlined" />
                                                ) : null}
                                                {tags.map((t) => (
                                                    <Chip key={t} label={t} size="small" />
                                                ))}
                                                <ChevronIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                                            </Stack>
                                        </Box>
                                        {casts.length > 0 && (
                                            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75, ml: 'auto', mr: 1, maxWidth: '100%', justifyContent: 'flex-end' }}>
                                                {(casts.length <= 3 || openCasts === row.name) && casts.map((s) => (
                                                    <ItemCastButton key={s.id} build={build} mods={mods} spell={s} onRoll={onRoll} named />
                                                ))}
                                                {casts.length > 3 && (
                                                    <Button size="small" variant="outlined" aria-expanded={openCasts === row.name}
                                                        onClick={() => setOpenCasts((o) => (o === row.name ? null : row.name))}>
                                                        {openCasts === row.name ? tr('Fechar magias', 'Close spells') : tr(`Conjurar (${casts.length} magias)`, `Cast (${casts.length} spells)`)}
                                                    </Button>
                                                )}
                                            </Stack>
                                        )}
                                        {(heal || activation) && (
                                            <Stack direction="row" alignItems="center" spacing={0.75} sx={{ flexWrap: 'wrap', ml: 'auto', mr: 1, maxWidth: '100%' }}>
                                                {heal && <HealActivityButton build={build} mods={mods} activity={heal} />}
                                                {activation && (
                                                    <ActivityBody build={build} mods={mods} mythicPoints={mythicPoints} name={row.name} info={activation} />
                                                )}
                                            </Stack>
                                        )}
                                        {consumable && (
                                            <Stack direction="row" alignItems="center" spacing={0.75} sx={{ flexWrap: 'wrap', ml: 'auto', mr: 1, maxWidth: '100%' }}>
                                                {/* Devolve 1 ao inventário — para a poção bebida sem querer, fora
                                                    da janela do "Desfazer". Só até a quantidade da ficha: acima
                                                    disso o item nunca existiu. Não mexe no PV. */}
                                                {remaining < row.qty && (
                                                    <Tooltip title={tr("Devolver 1 ao inventário", 'Give 1 back to the inventory')}>
                                                        <IconButton
                                                            size="small"
                                                            aria-label={tr(`Devolver 1 ${row.name}`, `Give back 1 ${row.name}`)}
                                                            onClick={() => consumables.restore(row.name, row.sheetQty)}
                                                            sx={{
                                                                border: '1px solid',
                                                                borderColor: 'divider',
                                                                '@media (pointer: coarse)': { width: 40, height: 40 },
                                                            }}
                                                        >
                                                            <AddIcon fontSize="small" />
                                                        </IconButton>
                                                    </Tooltip>
                                                )}
                                                {/* Passar a um colega: o item sai daqui e entra no inventário dele. */}
                                                {!spent && (
                                                    <Tooltip title={tr("Passar a um colega", 'Give to a teammate')}>
                                                        <IconButton
                                                            size="small"
                                                            aria-label={tr(`Passar ${row.name}`, `Give ${row.name}`)}
                                                            onClick={() => setGiving({ name: row.name, max: remaining, sheetQty: row.sheetQty })}
                                                            sx={{
                                                                border: '1px solid',
                                                                borderColor: 'divider',
                                                                '@media (pointer: coarse)': { width: 40, height: 40 },
                                                            }}
                                                        >
                                                            <SendIcon fontSize="small" />
                                                        </IconButton>
                                                    </Tooltip>
                                                )}
                                                {!spent && (
                                                    <Button
                                                        size="small"
                                                        variant="contained"
                                                        startIcon={healing ? <DrinkIcon /> : <UseIcon />}
                                                        aria-label={`${healing ? tr('Beber', 'Drink') : tr('Usar', 'Use')} ${row.name}`}
                                                        disabled={loading === row.name}
                                                        onClick={() => { void use(row) }}
                                                        sx={healing ? {
                                                            fontWeight: 700,
                                                            backgroundColor: HP_COLOR,
                                                            color: onSolid,
                                                            '&:hover': { backgroundColor: HP_COLOR, filter: 'brightness(0.88)' },
                                                        } : { fontWeight: 700 }}
                                                    >
                                                        {healing ? tr('Beber', 'Drink') : tr('Usar', 'Use')}
                                                    </Button>
                                                )}
                                            </Stack>
                                        )}
                                    </Box>
                                )
                            })}
                        </Stack>
                    </CardContent>
                </Card>
            )}

            <GiveItemDialog
                item={giving}
                roster={roster.filter((r) => r.slug !== me)}
                holders={giving ? gifts.holders(giving.name) : []}
                onClose={() => setGiving(null)}
                onConfirm={(target, n) => {
                    if (!giving) return
                    const ok = gifts.give(target.slug, giving.name, n)
                    setGiving(null)
                    setGiveNotice(ok
                        ? { text: tr(`${n}× ${giving.name} passou para ${target.label}.`, `${n}× ${giving.name} given to ${target.label}.`), to: target.slug, name: giving.name, n }
                        : { text: tr('Não deu para registrar: muitos itens passados a esse colega.', 'Couldn\'t record it: too many items given to that teammate.'), to: '', name: '', n: 0 })
                }}
            />
            <Snackbar
                open={!!giveNotice}
                autoHideDuration={10000}
                onClose={(_, reason) => { if (reason !== 'clickaway') setGiveNotice(null) }}
                message={giveNotice?.text}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
                action={giveNotice && giveNotice.n > 0 ? (
                    <Button
                        size="small"
                        sx={{ color: gold.bright }}
                        onClick={() => { gifts.give(giveNotice.to, giveNotice.name, -giveNotice.n); setGiveNotice(null) }}
                    >
                        {tr('Desfazer', 'Undo')}</Button>
                ) : undefined}
            />
            <PotionOverlay drink={drink?.event ?? null} onClose={closeDrink} />

            <Snackbar
                open={!!notice}
                autoHideDuration={10000}
                onClose={(_, reason) => { if (reason !== 'clickaway') setNotice(null) }}
                message={notice?.text}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
                action={notice?.name ? (
                    <Button
                        size="small"
                        sx={{ color: gold.bright }}
                        onClick={() => { undo(notice); setNotice(null) }}
                    >
                        {tr('Desfazer', 'Undo')}</Button>
                ) : undefined}
            />
            {/* A relíquia (se tiver) fica fora do retorno antecipado do inventário vazio. */}
            {full && <RelicsCard build={build} mods={mods} mythicPoints={mythicPoints} onSelect={onSelect} art={art} />}
            {/* Criaturas que entram no combate junto com o personagem (Animated Armor…). */}
            {full && <CompanionsCard build={build} />}
        </Stack>
    )
}

export const InventorySection = memo(InventorySectionView)
