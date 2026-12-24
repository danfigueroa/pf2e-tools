import { Box, Card, Typography } from '@mui/material'
import { gold } from '../../../theme'
import type { BuildInfo } from '../../../pathbuilder/types'
import { usesKeyFor } from '../charId'
import type { ConditionModifiers } from '../conditions'
import { itemCasterInfo, usesText, type ItemSpell } from '../itemSpells'
import type { DescriptionRequest } from './DescriptionDrawer'
import { ItemCastButton } from './ItemCastButton'
import type { RollRequest } from './RollDialog'
import { CollectionTitle } from './SheetCollection'
import { collectionGrid, collectionTile } from './sheetStyles'
import { SpellPortrait } from './SpellPortrait'
import { useUses } from './useUses'
import { tr } from '../../../i18n'

/** Aba Magias: o que os itens conjuram, sempre dizendo de qual item vem. */
export const ItemSpellsCard = ({ build, mods, spells, onSelect, onRoll }: {
    build: BuildInfo
    mods: ConditionModifiers
    spells: ItemSpell[]
    onSelect: (req: DescriptionRequest) => void
    onRoll: (req: RollRequest) => void
}) => {
    const uses = useUses(usesKeyFor(build))
    if (spells.length === 0) return null
    return (
        <Card sx={{ borderRadius: 3 }}>
            <CollectionTitle mark="bag" count={spells.length}>{tr('Magias de itens mágicos', 'Magic Item Spells')}</CollectionTitle>
            <Box sx={collectionGrid}>
                {spells.map((s) => {
                    const caster = itemCasterInfo(build, s, mods)
                    const open = () => onSelect({ type: 'spell', name: s.spell, level: s.rank, autoHeightened: s.cast.cantrip, caster: caster.dc ? caster : undefined, cast: s.resource })
                    return (
                        <Box key={s.id} className="spell-card" onClick={open} sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 1.5 }, p: 0.75, cursor: 'pointer', flexWrap: 'wrap', ...collectionTile }}>
                            <SpellPortrait name={s.spell} size={56} />
                            <Box role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open() } }} sx={{ flex: '1 1 120px', minWidth: 0 }}>
                                <Typography sx={{ fontWeight: 700, lineHeight: 1.35 }}>{s.spell}</Typography>
                                <Typography variant="body2" sx={{ color: gold.deep, fontWeight: 600, overflowWrap: 'anywhere' }}>{tr(`de ${s.item}`, `from ${s.item}`)}</Typography>
                                <Typography variant="caption" color="text.secondary">
                                    {[`rank ${s.rank}`, usesText(s, uses.usedOf(s.resource.key)), caster.dc ? tr(`CD ${caster.dc}`, `DC ${caster.dc}`) : null].filter(Boolean).join(' · ')}
                                </Typography>
                            </Box>
                            <ItemCastButton build={build} mods={mods} spell={s} onRoll={onRoll} />
                        </Box>
                    )
                })}
            </Box>
        </Card>
    )
}
