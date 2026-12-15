import { AutoAwesome, Restore, Favorite, Bolt, History, LocalFireDepartment } from '@mui/icons-material'
import { gold, greenInk } from '../../../theme'
import { collectionTile } from './sheetStyles'
import { Stack, Typography } from '@mui/material'

const marks: Record<string, typeof AutoAwesome> = {
    'Summon Mythic Power': Restore, 'Divert Destiny': Favorite, Godspeed: Bolt,
    'Correct the Story': History, 'Fiery Rebirth': LocalFireDepartment,
}

export const FeatureRow = ({ title, children }: { title: string; children: React.ReactNode }) => {
    const Icon = marks[title] ?? AutoAwesome
    return (
        <Stack direction="row" alignItems="center" sx={{ ...collectionTile, flexWrap: 'wrap', gap: 1, px: 1.5, py: 1.25,
            '& > .MuiTypography-body2': { minWidth: 0, flex: '1 1 165px', lineHeight: 1.35 },
            '& > .MuiButton-root': { ml: 'auto' } }}>
            <Typography sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700, color: greenInk.main, width: '100%' }}>
                <Icon className="seal" sx={{ color: gold.deep, bgcolor: gold.main + '20', borderRadius: '50%', p: .5, fontSize: 28 }} />
                {title}
            </Typography>
            {children}
        </Stack>
    )
}
