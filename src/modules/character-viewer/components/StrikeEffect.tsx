import { Box, ButtonBase, Select, type SelectProps, Typography } from '@mui/material'
import {
    TrendingUp, Build, Casino, ChevronRight, Search, MenuBook, Groups, Visibility, SportsMartialArts, Reply, Extension,
    Speed, Timer, Verified, AutoFixHigh, Whatshot, FlashOn, Undo, LocalHospital, Stars, Add, Check, Bolt, Favorite, Shield,
    Psychology, WbSunny, Nightlight, AutoAwesome, GraphicEq, Science, LocalFireDepartment, AcUnit, WaterDrop, ArrowDownward, DirectionsRun, RemoveModerator,
} from '@mui/icons-material'
import { tr } from '../../../i18n'
import { chrome, gold, green, greenInk, ink, parchment, rule, TROPHY_TIERS } from '../../../theme'

const metal = TROPHY_TIERS.ouro
const silver = TROPHY_TIERS.prata
const icons: Record<string, typeof Bolt> = {
    stratagem: Extension, investigation: Search, knowledge: MenuBook, shared: Groups, shadow: Visibility,
    reaction: Reply, dice: Casino, discard: Undo, flurry: SportsMartialArts, stun: FlashOn, dragon: Whatshot,
    gravity: TrendingUp, skill: Build, initiative: Speed, medicine: LocalHospital, time: Timer, assurance: Verified, fortune: Stars, amp: AutoFixHigh,
    healing: Favorite, tempHp: Shield, mental: Psychology, vitality: WbSunny, void: Nightlight,
    force: AutoAwesome, spirit: AutoAwesome, sonic: GraphicEq, acid: Science, fire: LocalFireDepartment, cold: AcUnit, bleed: WaterDrop, weaken: ArrowDownward, slow: DirectionsRun, offGuard: RemoveModerator,
}

export function StrikeSeal({ kind }: { kind: string }) {
    const Icon = icons[kind] ?? Bolt
    return <Box component="span" aria-hidden sx={{ flexShrink: 0, width: 46, height: 46, borderRadius: '50%', display: 'grid', placeItems: 'center',
        background: `radial-gradient(circle at 35% 25%, ${green.mid}, ${green.deepest} 76%)`,
        border: '2px solid ' + gold.main, boxShadow: 'inset 0 0 0 2px ' + green.deepest, color: kind === 'fire' ? chrome.linkMissing : kind === 'healing' ? chrome.online : metal.hi }}>
        {kind === 'precision' || kind === 'poison' || kind === 'critical' ?
            <svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke={metal.hi} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
                {kind === 'precision' ? <>
                    <circle cx="21" cy="27" r="15" fill={metal.lo} />
                    <circle cx="21" cy="27" r="10" fill={green.main} />
                    <circle cx="21" cy="27" r="4.5" fill={chrome.linkMissing} />
                    <path d="M21 27 39 9" stroke={green.deepest} strokeWidth="5" />
                    <path d="M21 27 39 9" strokeWidth="2.5" />
                    <path d="M32 16V9l7-6v6h6l-6 7z" fill={gold.bright} />
                </> : kind === 'poison' ? <>
                    <path d="M19 10V5h10v5" fill={metal.lo} />
                    <path d="M18 10h12v4h-2v4a13 13 0 1 1-8 0v-4h-2z" fill={green.deepest} />
                    <path d="M13 27q6-4 11-1t11-1a11.4 11.4 0 1 1-22 2" fill={chrome.online} stroke="none" />
                    <path d="M18 14h12M15 24l3-3" />
                    <path d="M21 37v-3a5.5 5.5 0 1 1 6 0v3z" fill={green.deepest} stroke="none" />
                    <path d="M22 30v1m4-1v1" stroke={chrome.online} strokeWidth="2" />
                    <circle cx="34" cy="16" r="1.6" stroke={chrome.online} />
                </> : <>
                    <path d="m14 29 19-21 9-2-2 9-21 19z" fill={silver.hi} />
                    <path d="M17 31 41 7l-2 8-20 18" fill={silver.medal} stroke="none" />
                    <path d="m7 40 9-9" strokeWidth="5" stroke={gold.bright} />
                    <path d="m8 25 15 15" strokeWidth="4" />
                    <path d="m14 5 2 7 7 2-7 2-2 7-2-7-7-2 7-2zM35 26l1 5 5 1-5 1-1 5-1-5-5-1 5-1z" fill={gold.bright} />
                </>}
            </svg> : <Icon />}
    </Box>
}

/** Listas longas de magia ou veneno. O selo faz parte do alvo de toque do Select. */
export function StrikeSelect({ kind, ...props }: SelectProps<string> & { kind: string }) {
    return <Select<string> {...props} fullWidth size="small"
        startAdornment={<Box component="span" sx={{ position: 'absolute', left: 8, pointerEvents: 'none' }}>
            <StrikeSeal kind={kind} />
        </Box>}
        sx={{
            minHeight: 64, borderRadius: 2, pl: 0, color: greenInk.main, fontWeight: 700,
            background: props.value ? `linear-gradient(110deg, ${gold.bright}26, ${greenInk.main}0B)` : parchment.paper,
            '&& .MuiSelect-select.MuiInputBase-input': {
                pl: '62px', whiteSpace: 'normal', overflowWrap: 'anywhere', lineHeight: 1.25, height: 'auto',
            },
            '& fieldset': { borderColor: props.value ? gold.main : rule },
            '&:hover fieldset': { borderColor: gold.main },
            '@media (prefers-reduced-motion: no-preference)': {
                '& > span': { transition: 'transform 180ms ease-out' },
                '&:hover > span': { transform: 'rotate(-8deg) scale(1.07)' },
            },
        }} />
}

type EffectProps = {
    kind: string
    title: string
    hint?: string
    tooltip?: string
    disabled?: boolean
} & (
    | { active: boolean; onToggle?: () => void; onAction?: never }
    | { onAction: () => void; active?: never; onToggle?: never }
)

export function StrikeEffect({ kind, title, hint, tooltip, active, onToggle, onAction, disabled }: EffectProps) {
    const content = <>
        <StrikeSeal kind={kind} />
        <Box component="span" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
            <Typography component="span" sx={{ display: 'block', color: greenInk.main, fontWeight: 700, lineHeight: 1.25 }}>{title}</Typography>
            {hint && <Typography component="span" variant="body2" sx={{ display: 'block', mt: .25, color: ink.secondary, lineHeight: 1.3 }}>{hint}</Typography>}
        </Box>
        {onAction && <ChevronRight aria-hidden sx={{ color: greenInk.main }} />}
        {onToggle && <Box component="span" aria-hidden sx={{ display: 'grid', placeItems: 'center', flexShrink: 0, borderRadius: '50%', width: 26, height: 26,
            bgcolor: active ? green.main : parchment.paper, border: '1px solid ' + (active ? gold.main : rule), color: active ? chrome.text : greenInk.main }}>
            {active ? <Check fontSize="small" /> : <Add fontSize="small" />}
        </Box>}
    </>
    const sx = {
        display: 'flex', gap: 1, p: 1, alignItems: 'center', width: '100%', borderRadius: 2, textAlign: 'left',
        '&.Mui-disabled': { opacity: .75 },
        '&:hover': { borderColor: gold.main },
        border: '1px solid ' + (active || onAction ? gold.main : rule),
        background: active || onAction ? `linear-gradient(110deg, ${gold.bright}26, ${greenInk.main}0B)` : parchment.paper,
        '&.Mui-focusVisible': { outline: '2px solid ' + greenInk.main },
        '@media (prefers-reduced-motion: no-preference)': {
            '& > :first-child, & > :last-child': { transition: 'transform 180ms ease-out' },
            '&:hover > :first-child': { transform: 'rotate(-8deg) scale(1.07)' },
            '&:active > :last-child': { transform: 'scale(.8)' },
        },
    } as const
    const click = onAction ?? onToggle
    const instruction = active ? tr('Desativar', 'Turn off') : tr('Ativar', 'Turn on')
    return click ? <ButtonBase disabled={disabled} sx={sx} onClick={click} aria-pressed={active}
        title={tooltip ?? (onToggle ? instruction : undefined)}>
        {content}
    </ButtonBase> : <Box sx={sx}>{content}</Box>
}

/** O alvo pode estar desprevenido só para quem ataca (flanco, Finta): cada um liga no próprio ataque. */
export const OffGuardToggle = ({ active, onToggle, name }: { active: boolean; onToggle: () => void; /** Com mais de um alvo. */ name?: string }) =>
    <StrikeEffect kind="offGuard" active={active} onToggle={onToggle}
        title={(name ? `${name} · ` : '') + tr('Alvo desprevenido', 'Off-guard target')}
        hint={tr('−2 na CA deste ataque. Não soma se ele já tem a condição.', '−2 AC against this attack. Doesn\'t stack if it already has the condition.')} />
