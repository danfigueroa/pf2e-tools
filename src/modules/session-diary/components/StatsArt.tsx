import { Box } from '@mui/material'
import { useImageUrl } from '../../../services/images'
import atlas from '../../../assets/table-awards.webp'

// Posição das gravuras, independente da ordem dos prêmios na página.
const subjects = [
    'blessed', 'cursed', 'hot', 'cold',
    'legend', 'stumble', 'smash', 'engine',
    'gunner', 'mythic', 'glory', 'doom',
]
const metrics: Record<string, string> = {
    nat20: 'blessed', nat1: 'cursed', avg: 'hot', damage: 'engine', rolls: 'gunner',
}

export function StatsArt({ subject }: { subject: string }) {
    const url = useImageUrl(atlas)
    const index = subjects.indexOf(metrics[subject] ?? subject)
    if (!url || index < 0) return null
    return (
        <Box aria-hidden className="stats-art" sx={{
            width: 1, aspectRatio: '1', backgroundImage: `url("${url}")`, backgroundSize: '400% 300%',
            backgroundPosition: `${index % 4 * 100 / 3}% ${Math.floor(index / 4) * 50}%`,
        }} />
    )
}
