import { useFavorites } from '../components/favoriteContext'
import { Pin } from '../components/SheetFavorites'
import { collectionGrid, collectionTile } from '../components/sheetStyles'
import { CollectionTitle } from '../components/SheetCollection'
import { memo, useMemo } from 'react'
import { Box, Card, CardContent, Stack, Typography } from '@mui/material'
import { ChevronRight as ChevronIcon } from '@mui/icons-material'
import type { BuildInfo } from '../../../pathbuilder/types'
import type { DescriptionRequest } from '../components/DescriptionDrawer'
import type { ConditionModifiers } from '../conditions'
import type { MythicPointsApi } from '../components/useMythicPoints'
import { ActivityButton } from '../components/ActivityButton'
import type { RollRequest } from '../components/RollDialog'
import type { AttackNamesApi } from '../components/useAttackNames'
import { getCachedSpecial, useDescriptionCacheVersion } from '../../../services/descriptions'
import { SPECIAL_GROUPS, specialGroup, type SpecialGroup } from '../featGroups'
import { specialLookupName } from '../sharedClassFeatures'
import { tr } from '../../../i18n'

interface Props {
    build: BuildInfo
    onSelect: (req: DescriptionRequest) => void
    mods: ConditionModifiers
    mythicPoints: MythicPointsApi
    /** Abre o Golpe (habilidades que o Golpe cobra, como Flurry of Blows e Spellstrike). */
    onRoll: (req: RollRequest) => void
    attackNames: AttackNamesApi
}

const SpecialsSectionView = ({ build, onSelect, mods, mythicPoints, onRoll, attackNames }: Props) => {
    // O grupo vem da descrição da AON (ver `featGroups.ts`): baixar uma repinta e a habilidade muda de grupo.
    const cacheVersion = useDescriptionCacheVersion()
    const pins = useFavorites()
    const specials = build.specials
    const groups = useMemo(() => {
        const by = new Map<SpecialGroup, string[]>()
        for (const s of specials ?? []) {
            const name = String(s)
            if (!pins.show('specials', name)) continue
            const id = specialGroup(name, getCachedSpecial(specialLookupName(build, name)))
            by.set(id, [...(by.get(id) ?? []), name])
        }
        return SPECIAL_GROUPS.flatMap((g) => (by.has(g.id) ? [{ ...g, names: by.get(g.id)! }] : []))
        // eslint-disable-next-line react-hooks/exhaustive-deps -- `cacheVersion` é o que invalida a leitura do cache
    }, [specials, build, cacheVersion, pins])

    if (!specials?.length) {
        return (
            <Card>
                <CardContent>
                    <Typography color="text.secondary" sx={{ fontStyle: 'italic' }}>
                        {tr('Sem habilidades especiais.', 'No special abilities.')}</Typography>
                </CardContent>
            </Card>
        )
    }

    return (
        <Stack spacing={2}>
            {groups.map((group) => (
                <Card key={group.id}>
                    <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
                        <CollectionTitle mark="ability" count={group.names.length}>{group.label}</CollectionTitle>
                        <Stack sx={collectionGrid}>
                            {group.names.map((name, idx) => (
                                <Box
                                    key={`${name}-${idx}`}
                                    onClick={() => onSelect({ type: 'special', name: specialLookupName(build, name) })}
                                    sx={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        px: 2,
                                        py: 1.5,
                                        cursor: 'pointer',
                                        ...collectionTile, gap: 1,
                                    }}
                                >
                                    <Pin group="specials" id={name} />
                                    <Typography role="button"
                                        tabIndex={0}
                                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect({ type: 'special', name: specialLookupName(build, name) }) } }}
                                        sx={{ flex: 1, fontWeight: 500, minWidth: 0, overflowWrap: 'anywhere' }}>{name}</Typography>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <ActivityButton build={build} mods={mods} mythicPoints={mythicPoints} name={name} desc={getCachedSpecial(specialLookupName(build, name))} onRoll={onRoll} attackNames={attackNames} />
                                        <ChevronIcon className="seal" fontSize="small" sx={{ color: 'text.secondary' }} />
                                    </Box>
                                </Box>
                            ))}
                        </Stack>
                    </CardContent>
                </Card>
            ))}
        </Stack>
    )
}

export const SpecialsSection = memo(SpecialsSectionView)
