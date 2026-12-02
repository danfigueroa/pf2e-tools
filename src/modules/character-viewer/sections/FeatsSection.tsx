import { Box, Card, CardContent, Stack, Typography, Chip } from '@mui/material'
import { ChevronRight as ChevronIcon } from '@mui/icons-material'
import { useMemo, memo } from 'react'
import { parseFeatEntry, type BuildInfo, type HomebrewFeatRef } from '../../../pathbuilder/types'
import type { DescriptionRequest } from '../components/DescriptionDrawer'
import type { ConditionModifiers } from '../conditions'
import type { MythicPointsApi } from '../components/useMythicPoints'
import { ActivityButton } from '../components/ActivityButton'
import type { RollRequest } from '../components/RollDialog'
import type { AttackNamesApi } from '../components/useAttackNames'
import { getCachedFeat, useDescriptionCacheVersion } from '../../../services/descriptions'
import { sheetHomebrewFeats } from '../homebrewFeats'
import { featTypeLabel } from '../featGroups'
import { tr } from '../../../i18n'

interface Props {
    build: BuildInfo
    onSelect: (req: DescriptionRequest) => void
    mods: ConditionModifiers
    mythicPoints: MythicPointsApi
    /** Abre o Golpe (talentos que o Golpe cobra, como o Hunter's Aim). */
    onRoll: (req: RollRequest) => void
    attackNames: AttackNamesApi
}

const FeatsSectionView = ({ build, onSelect, mods, mythicPoints, onRoll, attackNames }: Props) => {
    // As linhas leem o cache no render (o custo do talento vem da descrição): baixar uma repinta.
    useDescriptionCacheVersion()
    const grouped = useMemo(() => {
        const map: Record<string, Array<{ name: string; level: number; homebrew?: HomebrewFeatRef }>> = Object.create(null)
        const homebrew = sheetHomebrewFeats(build)
        for (const [index, entry] of (build.feats ?? []).entries()) {
            const { name, type, level } = parseFeatEntry(entry)
            if (!map[type]) map[type] = []
            map[type].push({ name, level, homebrew: homebrew.get(index) })
        }
        return map
    }, [build])

    if (Object.keys(grouped).length === 0) {
        return (
            <Card>
                <CardContent>
                    <Typography color="text.secondary" sx={{ fontStyle: 'italic' }}>
                        {tr('Sem talentos registrados.', 'No feats recorded.')}</Typography>
                </CardContent>
            </Card>
        )
    }

    return (
        <Stack spacing={2}>
            {Object.entries(grouped).map(([type, feats]) => (
                <Card key={type}>
                    <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
                        <Box sx={{
                            px: 2, py: 1.25,
                            borderBottom: '1px solid',
                            borderColor: 'divider',
                            backgroundColor: 'background.paper',
                        }}>
                            <Typography variant="overline" sx={{ fontWeight: 700, letterSpacing: '0.06em', color: 'primary.light' }}>
                                {featTypeLabel(type)}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                                ({feats.length})
                            </Typography>
                        </Box>
                        {feats.map((f, idx) => (
                            <FeatRow
                                key={`${f.name}-${idx}`}
                                name={f.name}
                                level={f.level}
                                onClick={() => onSelect({ type: 'feat', name: f.name, level: f.level, homebrew: f.homebrew })}
                                action={!f.homebrew && <ActivityButton build={build} mods={mods} mythicPoints={mythicPoints} name={f.name} desc={getCachedFeat(f.name)} onRoll={onRoll} attackNames={attackNames} />}
                            />
                        ))}
                    </CardContent>
                </Card>
            ))}
        </Stack>
    )
}

const FeatRow = ({ name, level, onClick, action }: { name: string; level: number; onClick: () => void; action?: React.ReactNode }) => (
    <Box
        role="button"
        tabIndex={0}
        onClick={onClick}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onClick() }}
        sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            px: 2,
            py: 1.5,
            cursor: 'pointer',
            borderBottom: '1px solid',
            borderColor: 'divider',
            transition: 'background-color 0.15s',
            '&:last-of-type': { borderBottom: 'none' },
            '&:hover': { backgroundColor: 'action.hover' },
            '&:focus-visible': { backgroundColor: 'action.focus', outline: 'none' },
        }}
    >
        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ flex: 1, minWidth: 0 }}>
            {/* Cortar com reticências escondia justamente o fim do nome do
                talento no celular; melhor deixar quebrar em duas linhas. */}
            <Typography sx={{ fontWeight: 500, minWidth: 0 }}>
                {name}
            </Typography>
            <Chip label={`Nv ${level}`} size="small" variant="outlined" sx={{ height: 20, fontSize: '0.7rem', flexShrink: 0 }} />
        </Stack>
        {action && <Box sx={{ ml: 1, display: 'flex', flexShrink: 0 }}>{action}</Box>}
        <ChevronIcon fontSize="small" sx={{ color: 'text.secondary', ml: 1, flexShrink: 0 }} />
    </Box>
)

export const FeatsSection = memo(FeatsSectionView)
