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
}

export function SheetEmblem({ mark, color = green.main }: { mark: keyof typeof marks; color?: string }) {
    return (
        <Box className="seal" component="svg" aria-hidden viewBox="0 0 100 100" sx={{
            width: '72%', maxWidth: 84, display: 'block', mx: 'auto', color: chrome.text, overflow: 'visible',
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
