import { Box } from '@mui/material'
import atlas from '../../../assets/bestiary.webp'
import engraving from '../../../assets/wiki/creature.webp'
import { useImageUrl } from '../../../services/images'
import { examples } from './creatureExamples'

export function CreatureArt({ name }: { name: string }) {
    const words = name.toLowerCase().split(/[^a-z]+/)
    const index = examples.findIndex(([term]) => words.includes(term))
    const url = useImageUrl(index < 0 ? engraving : atlas)
    return (
        <Box aria-hidden className="creature-art" sx={{
            width: 1, aspectRatio: '1', backgroundImage: url ? `url("${url}")` : undefined,
            backgroundSize: index < 0 ? 'cover' : '400% 200%',
            backgroundPosition: index < 0 ? 'center' : `${(index % 4) * 100 / 3}% ${Math.floor(index / 4) * 100}%`,
        }} />
    )
}
