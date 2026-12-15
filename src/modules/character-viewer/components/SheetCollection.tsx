import { Box } from '@mui/material'
import { AutoAwesome, Backpack, EmojiEvents, HistoryEdu, Pets, LocalFireDepartment, Shield, MenuBook } from '@mui/icons-material'
import { chrome, displayFont, gold, green } from '../../../theme'

const crests = { feat: EmojiEvents, ability: AutoAwesome, bag: Backpack, journal: HistoryEdu, pet: Pets, strike: LocalFireDepartment, armor: Shield, spell: MenuBook }

export function CollectionTitle({ mark, children, count }: {
    mark: keyof typeof crests
    children: React.ReactNode
    count?: number
}) {
    const Icon = crests[mark]
    return (
        <Box component="h3" sx={{ m: 0, display: 'flex', alignItems: 'center', gap: 1.5, px: 2, py: 1.25,
            fontFamily: displayFont, fontSize: '1rem', fontWeight: 700, color: chrome.text, overflowWrap: 'anywhere',
            background: `linear-gradient(105deg, ${green.mid}, ${green.deepest})`,
            '&:after': { content: '""', height: '1px', flex: 1, background: `linear-gradient(90deg, ${gold.bright}99, transparent)` } }}>
            <Icon sx={{ color: gold.bright }} />
            {children}
            {count != null && <Box component="span" sx={{ color: chrome.text, bgcolor: chrome.active,
                borderRadius: 5, px: 1.25, fontSize: '.875rem', border: `1px solid ${gold.bright}66` }}>{count}</Box>}
        </Box>
    )
}
