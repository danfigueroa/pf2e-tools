import { useId } from 'react'
import { Box } from '@mui/material'
import { keyframes } from '@emotion/react'
import { chrome, gold, green } from '../../../theme'
import { tr } from '../../../i18n'

// Use o nome original da ficha para a ilustração, pois o apelido é livre.
const icons = {
    axe: { label: tr('Machado', 'Axe'), art: <>
        <path d="M46 10H54V84L50 90L46 84Z" />
        <path d="M13 10Q31 25 50 19Q69 25 87 10Q98 34 79 52Q67 34 50 36Q33 34 21 52Q2 34 13 10Z" />
        <path fill={chrome.text} d="M13 10Q12 33 26 46L21 52Q2 34 13 10M87 10Q88 33 74 46L79 52Q98 34 87 10" />
        <path d="M50 13L60 27L50 42L40 27Z" fill={gold.bright} />
        <path d="M50 20L54 27L50 34L46 27Z" fill={green.main} />
    </> },
    sword: { label: tr('Espada', 'Sword'), art: <>
        <path d="M46 62H54V88H46Z M50 79L58 88L50 96L42 88Z" />
        <path d="M50 1L60 22L57 64H43L40 22Z" />
        <path d="M50 1V63H43L40 22Z" fill={chrome.text} />
        <path d="M20 54L43 60L50 54L57 60L80 54L76 65L58 67L50 75L42 67L24 65Z" fill={gold.bright} />
        <path d="M50 59L55 64L50 69L45 64Z" fill={green.main} />
    </> },
    bow: { label: tr('Arco', 'Bow'), art: <>
        <path d="M12 15L22 81L87 88" stroke={chrome.text} fill="none" />
        <path d="M10 9Q14 20 31 18Q81 15 82 68Q80 83 92 91L76 85Q77 58 57 43Q42 23 15 25Z" />
        <path d="M17 82L75 24M11 90L27 74" stroke={chrome.text} strokeWidth="4" />
        <path d="M85 14L77 37L71 28L62 22ZM13 76L26 63L26 76L35 76L23 88L12 88Z" />
    </> },
    fist: { label: tr('Punho', 'Fist'), art: <>
        <path d="M22 42H78L76 61L64 76V88H34V78L20 62Z" />
        <rect x="14" y="27" width="18" height="31" rx="7" />
        <rect x="32" y="16" width="18" height="35" rx="7" />
        <rect x="50" y="12" width="18" height="36" rx="7" />
        <rect x="68" y="19" width="17" height="31" rx="7" />
        <path d="M71 70L83 55Q86 43 75 41L45 39Q37 47 48 54L60 56Q48 61 48 71" />
        <path d="M29 77L70 73V87L29 91Z" fill={gold.bright} />
    </> },
    hammer: { label: tr('Martelo', 'Hammer'), art: <>
        <path d="M45 30H55V90H45Z M11 15H89V46H11Z" />
        <path d="M6 11H24V50H6ZM76 11H94V50H76ZM50 6L67 30L50 55L33 30Z" />
        <path d="M50 17L58 30L50 43L42 30Z" fill={green.main} />
    </> },
    dagger: { label: tr('Adaga', 'Dagger'), art: <>
        <path d="M44 49Q33 19 63 5Q50 29 60 49L50 61Z M45 55H55V85H45Z" />
        <path d="M26 45Q50 56 74 45L70 59H30ZM50 75L60 85L50 95L40 85Z" />
    </> },
    claw: { label: tr('Garra', 'Claw'), art: <path d="M16 19Q43 23 22 81Q29 37 16 19M43 7Q76 22 44 93Q57 37 43 7M72 12Q98 26 66 78Q81 34 72 12" /> },
    spark: { label: tr('Golpe', 'Strike'), art: <path d="M56 6L15 57H42L32 93L85 38H57L71 6Z" /> },
    relic: { label: tr('Relíquia', 'Relic'), art: <path d="M50 4L84 40L50 96L16 40ZM16 40H84M50 4L35 40L50 96L65 40Z" /> },
}

function symbol(name: string) {
    if (/axe|machado/i.test(name)) return 'axe'
    if (/bow|arco/i.test(name)) return 'bow'
    if (/sword|blade|rapier|espada|sabre/i.test(name)) return 'sword'
    if (/hammer|martelo|maul/i.test(name)) return 'hammer'
    if (/dagger|adaga|knife/i.test(name)) return 'dagger'
    if (/claw|garra/i.test(name)) return 'claw'
    if (/fist|punho|special unarmed/i.test(name)) return 'fist'
    return 'spark'
}

const sweep = keyframes`from { transform: rotate(-45deg) } to { transform: rotate(45deg) }`
const impact = keyframes`40% { transform: translate(-3px,4px) rotate(-14deg) } 68% { transform: translate(3px,-3px) scale(1.13) }`

export function AttackEmblem({ name }: { name?: string }) {
    const id = useId()
    const key = name ? symbol(name) : 'relic'
    const { label, art } = icons[key]
    return (
        <Box component="svg" className="attack-emblem" viewBox="0 0 120 120" role="img" aria-label={label} sx={{
            width: 108, height: 108, flexShrink: 0, overflow: 'visible',
            '@container (max-width: 600px)': { width: 76, height: 76 },
            filter: `drop-shadow(0 4px 5px ${green.deepest}33)`,
            '@media (prefers-reduced-motion: no-preference)': {
                '& .orbit, & .motion': { transformOrigin: '60px 60px' },
                '.strike-entry:hover & .orbit, .strike-entry:focus-within & .orbit': { animation: `${sweep} 850ms ease-out` },
                '.strike-entry:hover & .motion, .strike-entry:focus-within & .motion': { animation: `${impact} 550ms ease-out` },
            },
        }}>
            <defs>
                <linearGradient id={id} x1="0" y1="0" x2=".65" y2="1">
                    <stop stopColor={chrome.text} /><stop offset=".45" stopColor={gold.bright} />
                    <stop offset=".75" stopColor={gold.main} /><stop offset="1" stopColor={chrome.text} />
                </linearGradient>
            </defs>
            <circle cx="60" cy="60" r="54" fill={green.deepest} stroke={gold.main} strokeWidth="2" />
            <circle cx="60" cy="60" r="46" fill={green.main} stroke={gold.bright} />
            <g className="orbit" fill={gold.bright}>
                <circle cx="60" cy="60" r="50" fill="none" stroke={gold.bright} strokeWidth="2" strokeDasharray="1 5.28" />
                {[0,90,180,270].map(angle => <path key={angle} transform={`rotate(${angle} 60 60)`} d="M60 0L66 10L60 18L54 10Z" stroke={green.deepest} />)}
            </g>
            <g className="motion">
                <g transform={`translate(60 60) rotate(${['fist','claw','bow','relic'].includes(key) ? 0 : 32}) scale(.84) translate(-50 -50)`}
                    stroke={green.deepest} strokeWidth="2" strokeLinejoin="round" fill={`url(#${id})`}>{art}</g>
            </g>
        </Box>
    )
}
