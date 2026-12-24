import { Box } from '@mui/material'
import { chrome, gold, green } from '../../../theme'

// Símbolos da ficha em traços de gravura. O anel externo se move separado do desenho.
const marks = {
    armor: <>
        <path d="M32 7Q42 14 53 14V29Q52 45 32 57Q12 45 11 29V14Q22 14 32 7Z" />
        <path d="M32 13Q41 19 47 19V29Q46 42 32 50Q18 42 17 29V19Q23 19 32 13Z" fill="currentColor" fillOpacity=".15" />
        <path d="M32 17L35 27L43 30L35 33L32 44L29 33L21 30L29 27Z" fill="currentColor" />
    </>,
    perception: <>
        <path d="M5 32Q32 2 59 32Q32 62 5 32ZM32 6V12M14 12L18 17M50 12L46 17M32 52V58M15 51L18 47M49 51L46 47" />
        <circle cx="32" cy="32" r="12" fill="currentColor" fillOpacity=".13" />
        <path d="M32 22L35 29L41 32L35 35L32 42L29 35L23 32L29 29Z" fill="currentColor" />
    </>,
    speed: <>
        <path d="M10 46Q35 10 56 8Q56 16 49 21L39 24L49 25L42 33L31 34L39 38Q31 45 20 43L14 51L8 54Z" fill="currentColor" fillOpacity=".15" />
        <path d="M9 54L44 19M19 19H7M21 27H3M11 35H5M26 51H41M29 57H36" />
    </>,
    fortitude: <>
        <path d="M13 51V28L9 23V12H17V18H24V12H30V18H36V12H43V18H50V12H55V23L51 28V51M9 52H55M13 27H51M25 52V41Q32 28 39 41V52M19 33V37M45 33V37" />
        <path d="M14 22H50" opacity=".5" />
    </>,
    reflex: <>
        <path d="M35 5L13 36H29L23 58L52 25H35L45 5Z" fill="currentColor" fillOpacity=".28" />
        <path d="M22 12L9 29M44 48L55 34M38 16L25 31H39L31 42" />
    </>,
    will: <>
        <path d="M32 53Q15 39 32 9Q49 39 32 53ZM32 53Q11 51 8 21Q20 25 23 32M32 53Q53 51 56 21Q44 25 41 32M32 53V32M24 56H40" />
        <circle cx="32" cy="5" r="1" fill="currentColor" />
    </>,
    heart: <>
        <path d="M32 55Q8 38 8 22Q8 10 19 10Q28 10 32 19Q36 10 45 10Q56 10 56 22Q56 38 32 55Z" fill="currentColor" fillOpacity=".18" />
        <path d="M14 31H24L28 23L34 40L38 31H50" />
    </>,
    turn: <>
        <path d="M22 12L38 32L22 52L6 32Z" fill="currentColor" fillOpacity=".25" />
        <path d="M34 14L48 32L34 50M46 18L58 32L46 46" />
    </>,
    condition: <>
        <path d="M32 33Q35 28 38 33Q39 41 30 41Q20 39 22 28Q26 17 38 20Q50 25 47 39Q42 52 28 51Q11 47 11 31Q13 13 31 10" />
        <path d="M42 8L45 13M54 20L49 22M56 44L51 42" />
    </>,
    mythic: <>
        <path d="M32 5L38 24L57 18L43 32L57 46L38 40L32 59L26 40L7 46L21 32L7 18L26 24Z" fill="currentColor" fillOpacity=".2" />
        <path d="M32 24L35 29L40 32L35 35L32 40L29 35L24 32L29 29Z" fill="currentColor" />
    </>,
    flame: <>
        <path d="M33 6Q37 18 46 25Q55 34 50 46Q44 57 32 57Q19 57 14 45Q11 34 21 25Q22 33 27 34Q25 18 33 6Z" fill="currentColor" fillOpacity=".18" />
        <path d="M33 34Q42 42 38 50Q32 55 26 49Q23 42 33 34Z" fill="currentColor" />
    </>,
    cascade: <>
        <path d="M8 22Q20 8 32 22T56 22M8 34Q20 20 32 34T56 34M8 46Q20 32 32 46T56 46" />
        <path d="M32 3L34 9L40 11L34 13L32 19L30 13L24 11L30 9Z" fill="currentColor" />
    </>,
    spellstrike: <>
        <path d="M53 7L50 20L26 44L20 38L44 14Z" fill="currentColor" fillOpacity=".25" />
        <path d="M14 34L30 50M21 43L9 55M18 8L20 15L27 17L20 19L18 26L16 19L9 17L16 15ZM48 40V52M42 46H54" />
    </>,
    destiny: <>
        <path d="M16 8H48M16 56H48M20 8Q20 24 32 32Q44 24 44 8M20 56Q20 40 32 32Q44 40 44 56" />
        <path d="M25 18H39Q36 25 32 28Q28 25 25 18ZM24 52Q26 44 32 42Q38 44 40 52Z" fill="currentColor" />
    </>,
    mark: <>
        <circle cx="32" cy="32" r="20" /><circle cx="32" cy="32" r="10" />
        <path d="M32 5V18M32 46V59M5 32H18M46 32H59" />
        <circle cx="32" cy="32" r="3" fill="currentColor" />
    </>,
    lens: <>
        <circle cx="27" cy="26" r="17" fill="currentColor" fillOpacity=".15" />
        <path d="M39 39L56 56M17 26Q18 17 27 16" />
    </>,
    mind: <>
        <path d="M32 7V57M32 14Q24 5 18 14Q9 15 12 25Q5 32 12 39Q11 50 21 50Q26 58 32 50M32 14Q40 5 46 14Q55 15 52 25Q59 32 52 39Q53 50 43 50Q38 58 32 50" />
        <path d="M21 25Q26 26 25 32M43 25Q38 26 39 32M20 40Q25 41 27 37M44 40Q39 41 37 37" />
    </>,
    energy: <>
        <path d="M20 54V12M9 23L20 10L31 23M44 10V52M33 41L44 54L55 41" />
    </>,
}

export type EmblemMark = keyof typeof marks

export function SheetEmblem({ mark, color = green.main, size }: {
    mark: EmblemMark
    color?: string
    /** Largura fixa em px; sem ela, o emblema segue a coluna. */
    size?: number
}) {
    return (
        <Box className="seal" component="svg" aria-hidden viewBox="0 0 100 100" sx={{
            ...(size ? { width: size, flex: 'none' } : { width: '72%', maxWidth: 84, mx: 'auto' }), display: 'block', color: chrome.text, overflow: 'visible',
            filter: `drop-shadow(0 3px 4px ${green.deepest}38)`,
        }}>
            <circle cx="50" cy="50" r="43" fill={green.deepest} stroke={gold.bright} strokeWidth="1.5" />
            <circle cx="50" cy="50" r="37" fill={color} stroke={gold.main} />
            <path d="M19 30A37 37 0 0 1 82 31L23 75Q6 54 19 30" fill={chrome.text} opacity=".075" />
            <g className="orbit" fill={gold.bright} style={{ transformOrigin: '50px 50px' }}>
                <circle cx="50" cy="50" r="40" fill="none" stroke={gold.bright} strokeDasharray="1 5.28" strokeWidth="2" />
                {[0,90,180,270].map(angle => <path key={angle} transform={`rotate(${angle} 50 50)`} d="M50 0L55 7L50 14L45 7Z" stroke={green.deepest} />)}
            </g>
            <g transform="translate(18 18)" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
                {marks[mark]}
            </g>
            <path className="glint" fill={chrome.text} opacity=".4" d="M78 10L80 20L90 22L80 24L78 34L76 24L66 22L76 20Z" />
        </Box>
    )
}
