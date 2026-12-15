import { useFavorites } from '../components/favoriteContext'
import { Pin } from '../components/SheetFavorites'
import { collectionGrid, collectionTile } from '../components/sheetStyles'
import { memo } from 'react'
import { Box, Card, CardContent, Typography, Chip } from '@mui/material'
import { SportsGymnastics, AutoAwesome, FitnessCenter, Handyman, TheaterComedy, Forum, Whatshot, MedicalServices, Forest, Visibility, MusicNote, WbSunny, AccountBalance, VisibilityOff, Explore, Key } from '@mui/icons-material'
import { ABILITY_LABELS } from '../helpers'
import { ink, RANK_COLORS } from '../../../theme/palette'
import type { BuildInfo } from '../../../pathbuilder/types'
import {
    signed,
    proficiencyLabel,
    isMythicCharacter,
    MYTHIC_COLOR,
} from '../helpers'
import type { ConditionModifiers } from '../conditions'
import { loreCheck, skillCheck, SKILLS } from '../checks'
import { useArmorPenalty } from '../components/useArmorPenalty'
import type { RollRequest } from '../components/RollDialog'
import { RollTrigger } from '../components/RollTrigger'
import { ConditionDelta } from '../components/ConditionDelta'
import { MythicNote } from '../components/MythicNote'
import { tr } from '../../../i18n'

interface Props {
    build: BuildInfo
    mods: ConditionModifiers
    onRoll: (req: RollRequest) => void
}

const ARMOR_NOTE = tr('A penalidade de armadura não vale em ação com o traço ataque (Agarrar, Empurrar, Derrubar…) — tire no ajuste.', 'The armor check penalty doesn\'t apply to actions with the attack trait (Grapple, Shove, Trip…) — remove it in the adjustment.')

const RANK_COLOR: Record<number, string> = RANK_COLORS

const symbols = {
    acrobatics: SportsGymnastics, arcana: AutoAwesome, athletics: FitnessCenter, crafting: Handyman,
    deception: TheaterComedy, diplomacy: Forum, intimidation: Whatshot, medicine: MedicalServices,
    nature: Forest, occultism: Visibility, performance: MusicNote, religion: WbSunny,
    society: AccountBalance, stealth: VisibilityOff, survival: Explore, thievery: Key,
}

const SkillsSectionView = ({ build, mods, onRoll }: Props) => {
    const pins = useFavorites()
    const lores = build.lores?.filter(([name]) => pins.show('skills', 'lore:' + name))
    const mythic = isMythicCharacter(build)
    const armor = useArmorPenalty(build)
    return (
        <Card>
            <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
                <Box sx={{ ...collectionGrid, gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,250px),1fr))' }}>
                    {SKILLS.map((s) => {
                        if (!pins.show('skills', s.key)) return null
                        const SymbolIcon = symbols[s.key]
                        const check = skillCheck(build, s.key, mods, armor)
                        const { rank } = check
                        const color = rank ? RANK_COLOR[rank] ?? ink.primary : ink.secondary
                        const armorHit = check.parts.some((p) => p.kind === 'armor')
                        return (
                            <Box key={s.key} sx={{ display: 'flex', alignItems: 'center' }}>
                            <Pin group="skills" id={s.key} label={s.label} />
                            <RollTrigger
                                label={s.label}
                                onClick={() => onRoll({ kind: 'check', check, note: armorHit ? ARMOR_NOTE : undefined })}
                                sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    ...collectionTile, flex: 1, minWidth: 0, gap: 1.25, px: 1.5, py: 1.25,
                                }}
                            >
                                <Box className="seal" sx={{ display: 'grid', placeItems: 'center', color,
                                    width: 40, height: 40, borderRadius: '50%', border: `1px solid ${color}66`, bgcolor: color + '12' }}>
                                    <SymbolIcon />
                                </Box>
                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                    <Typography sx={{ fontWeight: 700 }}>{s.label}</Typography>
                                    <Typography sx={{ fontSize: '.8rem', color, fontWeight: 600 }}>
                                        {ABILITY_LABELS[s.ability]} · {proficiencyLabel(rank)}
                                    </Typography>
                                </Box>
                                <Box sx={{ minWidth: 44, textAlign: 'right' }}>
                                    <Typography variant="h6" sx={{ fontWeight: 700, color, lineHeight: 1.1 }}>
                                        {signed(check.total)}
                                    </Typography>
                                    <ConditionDelta delta={check.conditionDelta} base={check.base} align="right" />
                                    {mythic && (
                                        <Typography sx={{ fontSize: '0.68rem', fontWeight: 700, color: MYTHIC_COLOR, lineHeight: 1.1, whiteSpace: 'nowrap' }}>
                                            ✦ {signed(check.total + check.mythicDelta)}
                                        </Typography>
                                    )}
                                </Box>
                            </RollTrigger>
                            </Box>
                        )
                    })}
                </Box>
                {!!lores?.length && (
                    <Box sx={{ p: 2, borderTop: '1px solid', borderColor: 'divider' }}>
                        <Typography variant="overline" color="text.secondary" sx={{ fontWeight: 700, letterSpacing: '0.06em' }}>
                            {tr('Saberes (Lore)', 'Lore')}
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mt: 0.75 }}>
                            {lores.map((lore) => {
                                const [loreName] = lore
                                const check = loreCheck(build, lore, mods)
                                const loreTotal = check.total
                                const loreMythic = check.total + check.mythicDelta
                                return (
                                    <Box key={loreName} sx={{ display: 'flex', alignItems: 'center', maxWidth: '100%' }}>
                                    <Pin group="skills" id={'lore:' + loreName} label={loreName} />
                                    <Chip
                                        label={mythic
                                            ? `${loreName}: ${signed(loreTotal)} · ✦ ${signed(loreMythic)}`
                                            : `${loreName}: ${signed(loreTotal)}`}
                                        size="small"
                                        onClick={() => onRoll({ kind: 'check', check })}
                                        aria-label={tr(`Rolar ${check.label}`, `Roll ${check.label}`)}
                                        sx={{ minHeight: 32 }}
                                    />
                                    </Box>
                                )
                            })}
                        </Box>
                    </Box>
                )}
                {mythic && (
                    <Box sx={{ px: 2, py: 1.25, borderTop: '1px solid', borderColor: 'divider' }}>
                        <MythicNote />
                    </Box>
                )}
            </CardContent>
        </Card>
    )
}

export const SkillsSection = memo(SkillsSectionView)
