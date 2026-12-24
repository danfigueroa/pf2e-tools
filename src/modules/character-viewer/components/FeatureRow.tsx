import type { ReactNode } from 'react'
import { Box } from '@mui/material'
import { EMBLEM_ENAMEL, displayFont, greenInk } from '../../../theme'
import { collectionTile } from './sheetStyles'
import { SheetEmblem, type EmblemMark } from './SheetEmblem'

const { magus, mythic, rage, ranger, monk, investigator } = EMBLEM_ENAMEL

/** Emblema de cada habilidade com faixa; a que não está aqui usa a estrela mítica. */
const marks: Record<string, [EmblemMark, string]> = {
    'Arcane Cascade': ['cascade', magus], Spellstrike: ['spellstrike', magus],
    'Divert Destiny': ['destiny', mythic], 'Correct the Story': ['destiny', mythic], Godspeed: ['speed', mythic], 'Fiery Rebirth': ['flame', rage],
    'Hunt Prey': ['mark', ranger], 'Gravity Weapon': ['spellstrike', ranger], 'Monastic Archer Stance': ['will', monk],
    'Pursue a Lead': ['lens', investigator], 'Clue In': ['perception', investigator], 'Expeditious Inspection': ['lens', investigator],
}

/** Uma habilidade da faixa de classe. `accent` = ligada agora; `mark` para título que não é nome de habilidade. */
export const FeatureRow = ({ title, children, accent, mark, wide }: {
    title: string
    children: ReactNode
    accent?: string
    mark?: [EmblemMark, string]
    /** Mais largo na fileira: a que tem controles não cresce em altura e não estica as vizinhas. */
    wide?: boolean
}) => {
    const [icon, enamel] = mark ?? marks[title] ?? ['mythic', mythic]
    return (
        <Box sx={{ ...collectionTile, display: 'flex', alignItems: 'center', gap: 1.5, px: 1.5, py: 1.25,
            ...(wide && { '&&': { flexBasis: 'min(100%, 440px)' } }),
            ...(accent && { borderColor: accent, boxShadow: `inset 0 0 0 1px ${accent}` }) }}>
            <SheetEmblem mark={icon} color={enamel} size={46} />
            <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: .75 }}>
                <Box component="h4" sx={{ m: 0, fontFamily: displayFont, fontWeight: 700, fontSize: '1rem', lineHeight: 1.25, color: greenInk.main }}>
                    {title}</Box>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1,
                    '& > .MuiTypography-root': { minWidth: 0, flex: '1 1 150px', lineHeight: 1.35 },
                    '& > .MuiButton-root:first-of-type': { ml: 'auto' } }}>
                    {children}
                </Box>
            </Box>
        </Box>
    )
}
