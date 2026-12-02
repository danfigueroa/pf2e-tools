import { useMemo, useState } from 'react'
import { Button, Menu, MenuItem, ListItemText } from '@mui/material'
import type { BuildInfo, Weapon } from '../../../pathbuilder/types'
import { useGear } from '../../../services/gear'
import { homebrewGear } from '../homebrewGear'
import { weaponStrike, unarmedStrike, type Strike } from '../strikes'
import { unarmedAttacks, type UnarmedAttack } from '../unarmed'
import { itemDisplayName } from '../customRunes'
import { unarmedNameKey, weaponNameKey } from '../attackNames'
import type { AttackNamesApi } from './useAttackNames'
import type { RollRequest, StrikePreset } from './RollDialog'
import type { StrikeRouteInfo } from '../strikeRoutes'
import { tr } from '../../../i18n'

interface Props {
    build: BuildInfo
    route: StrikeRouteInfo
    onRoll: (req: RollRequest) => void
    attackNames?: AttackNamesApi
    fullWidth?: boolean
    /** Chamado antes de abrir o Golpe (o drawer se fecha). */
    onOpen?: () => void
}

interface Candidate {
    key: string
    label: string
    detail?: string
    request: RollRequest
}

/**
 * "Usar · 2 ações" de um talento que o Golpe cobra (Hunter's Aim, Flurry…): escolhe o ataque e abre o diálogo
 * do Golpe com o talento ligado. Não gasta nada aqui — o Golpe gasta ao rolar.
 */
export const StrikeRouteButton = ({ build, route, onRoll, attackNames, fullWidth, onOpen }: Props) => {
    const [anchor, setAnchor] = useState<HTMLElement | null>(null)
    const weapons = useMemo(() => build.weapons ?? [], [build.weapons])
    const gear = useGear(useMemo(() => weapons.filter((w) => !homebrewGear(build, w.name)).map((w) => w.name), [weapons, build]))

    const candidates = useMemo<Candidate[]>(() => {
        // Traços ainda não baixados: a arma entra, e o diálogo diz se o talento vale nela.
        const fits = (s: Strike) => !route.applies || !s.traits.known || route.applies(build, s)
        const presetFor = (s: Strike): StrikePreset => ({
            feat: route.feat,
            extrasOn: route.preset ? { [route.preset]: true } : undefined,
            // Hunter's Aim com arma de arremesso corpo a corpo: o Golpe já abre arremessando.
            mode: route.preset && !s.traits.ranged && s.traits.thrown ? 'thrown' : undefined,
        })
        const out: Candidate[] = []
        weapons.forEach((w: Weapon, idx) => {
            const g = homebrewGear(build, w.name) ?? gear[w.name]
            const s = weaponStrike(build, w, g && g.kind === 'weapon' ? g : null)
            if (!fits(s)) return
            const technical = itemDisplayName(build, w, 'weapon')
            const nickname = attackNames?.names[weaponNameKey(build, w)]
            out.push({ key: `w:${idx}`, label: nickname ?? technical, detail: nickname ? technical : undefined, request: { kind: 'weapon', weapon: w, nickname, preset: presetFor(s) } })
        })
        if (!route.weaponsOnly) {
            unarmedAttacks(build).forEach((u: UnarmedAttack) => {
                const s = unarmedStrike(build, u)
                if (!fits(s)) return
                const nickname = attackNames?.names[unarmedNameKey(u.id)]
                out.push({ key: `u:${u.id}`, label: nickname ?? u.name, detail: nickname ? u.name : undefined, request: { kind: 'unarmed', attack: u, nickname, preset: presetFor(s) } })
            })
        }
        return out
    }, [build, weapons, gear, route, attackNames])

    const open = (req: RollRequest) => {
        setAnchor(null)
        onOpen?.()
        onRoll(req)
    }
    const n = route.time.n
    const cost = `${n} ${n === 1 ? tr('ação', 'action') : tr('ações', 'actions')}`
    const none = candidates.length === 0

    return (
        <>
            <Button
                size="small"
                variant="contained"
                disabled={none}
                onClick={(e) => {
                    // A linha inteira abre a descrição: o botão não pode abri-la junto.
                    e.stopPropagation()
                    if (candidates.length === 1) open(candidates[0].request)
                    else setAnchor(e.currentTarget)
                }}
                onKeyDown={(e) => e.stopPropagation()}
                aria-label={tr(`Usar ${route.feat}: escolher o Golpe`, `Use ${route.feat}: choose the Strike`)}
                aria-haspopup={candidates.length > 1 ? 'menu' : undefined}
                title={none
                    ? tr('Nenhum ataque da ficha serve para este talento.', 'No attack on the sheet works with this feat.')
                    : tr('Abre o Golpe com o talento ligado; as ações saem ao rolar.', 'Opens the Strike with the feat on; the actions are spent when you roll.')}
                fullWidth={fullWidth}
                sx={{
                    flexShrink: 0,
                    fontWeight: 700,
                    ...(fullWidth ? { mb: 2, minHeight: 40 } : { minHeight: 30, px: 1.25, fontSize: '0.75rem' }),
                }}
            >
                {tr(`Usar · ${cost}`, `Use · ${cost}`)}
            </Button>
            <Menu
                anchorEl={anchor}
                open={!!anchor}
                onClose={() => setAnchor(null)}
                onClick={(e) => e.stopPropagation()}
            >
                {candidates.map((c) => (
                    <MenuItem key={c.key} onClick={() => open(c.request)}>
                        <ListItemText primary={c.label} secondary={c.detail} />
                    </MenuItem>
                ))}
            </Menu>
        </>
    )
}
