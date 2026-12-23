import { useRollerIdentity } from '../playerDice'
import { useState } from 'react'
import { Alert, Button, Snackbar } from '@mui/material'
import { gold } from '../../../theme'
import type { BuildInfo, FeatDescription } from '../../../pathbuilder/types'
import type { ConditionModifiers } from '../conditions'
import { activityOf, costLabel, type ActivityInfo } from '../activities'
import { featHeal } from '../healActivities'
import { HealActivityButton } from './HealActivityButton'
import { ORC_FEROCITY, OrcFerocityButton } from './OrcFerocityButton'
import { GuideTimelineButton } from './GuideTimelineButton'
import { GUIDE_TIMELINE } from '../../../dice/twice'
import { useActivity } from './useActivity'
import { StrikeRouteButton } from './StrikeRouteButton'
import { strikeRouteOf } from '../strikeRoutes'
import type { RollRequest } from './RollDialog'
import type { AttackNamesApi } from './useAttackNames'
import type { MythicPointsApi } from './useMythicPoints'
import { postRoll } from '../../../services/rolls'
import { powerUseRoll } from '../rolls'
import { tr } from '../../../i18n'

interface Props {
    build: BuildInfo
    mods: ConditionModifiers
    mythicPoints: MythicPointsApi
    name: string
    /** A descrição em cache; sem ela (ainda não baixada) não há custo para cobrar. */
    desc: FeatDescription | null | undefined
    /** Botão largo, como o "Rolar" do drawer de descrição. */
    fullWidth?: boolean
    /** Abre o Golpe: talento que o Golpe cobra (Hunter's Aim…) leva até ele. Sem isto, nada para esses. */
    onRoll?: (req: RollRequest) => void
    attackNames?: AttackNamesApi
    /** Antes de abrir o Golpe (o drawer se fecha). */
    onOpenRoll?: () => void
}

/**
 * O botão para uma atividade cujo custo já é conhecido — a relíquia (`relics.ts`) declara o
 * dela à mão. `usedKey` é a chave do contador "uma vez por dia" (`uses`); por padrão, o nome.
 */
export const ActivityBody = ({ build, mods, mythicPoints, name, info, fullWidth, usedKey = name, announce }: Omit<Props, 'desc' | 'onRoll' | 'attackNames' | 'onOpenRoll'> & {
    info: ActivityInfo
    usedKey?: string
    /** Posta um cartão na mesa ao usar (dádiva de relíquia): `title` é o poder, `sub` de onde vem. */
    announce?: { title: string; sub?: string; /** A regra do poder: texto pronto ou busca (cache/AON). */ describe?: () => Promise<string | null> | string | null }
}) => {
    const who = useRollerIdentity(build)
    const { activate, uses } = useActivity(build, mods, mythicPoints)
    const [note, setNote] = useState<{ text: string; warn: boolean } | null>(null)
    const usedToday = info.daily && uses.usedOf(usedKey) > 0

    const click = async (e: React.MouseEvent) => {
        // A linha inteira abre a descrição: o botão não pode abri-la junto.
        e.stopPropagation()
        if (usedToday) { uses.unmark(usedKey); return }
        const r = activate(usedKey, info)
        const spent = r.spent.length ? tr(`gastou ${r.spent.join(' e ')}`, `spent ${r.spent.join(' and ')}`) : tr('nada a gastar', 'nothing to spend')
        if (announce) {
            const detail = [r.spent.length ? tr(`Gastou ${r.spent.join(' e ')}`, `Spent ${r.spent.join(' and ')}`) : '', info.trigger ? tr(`Gatilho: ${info.trigger}`, `Trigger: ${info.trigger}`) : '', ...r.warnings.map((w) => tr(`Atenção: ${w}`, `Warning: ${w}`))]
            let desc: string | null = null
            try {
                // Nunca segura o cartão por mais de 4 s: sem a regra, ele sai do mesmo jeito.
                desc = await Promise.race([Promise.resolve(announce.describe?.() ?? null), new Promise<null>((res) => setTimeout(() => res(null), 4000))])
            } catch { desc = null }
            void postRoll(powerUseRoll(who, announce.title.slice(0, 60), tr(`Usou · ${costLabel(info)}`, `Used · ${costLabel(info)}`), announce.sub, detail.filter(Boolean).join(' · ').slice(0, 290), desc?.trim() || undefined))
        }
        setNote({ text: `${name}: ${spent}${r.warnings.length ? tr(` — atenção: ${r.warnings.join('; ')}`, ` — warning: ${r.warnings.join('; ')}`) : ''}.`, warn: r.warnings.length > 0 })
    }

    return (
        <>
            <Button
                size="small"
                variant={usedToday ? 'outlined' : 'contained'}
                onClick={click}
                onKeyDown={(e) => e.stopPropagation()}
                aria-label={usedToday ? tr(`${name} já usada hoje — devolver`, `${name} already used today — give it back`) : tr(`Usar ${name}`, `Use ${name}`)}
                title={info.trigger ? tr(`Gatilho: ${info.trigger}`, `Trigger: ${info.trigger}`) : usedToday ? tr('Já usada hoje — toque para devolver', 'Already used today — tap to give it back') : undefined}
                fullWidth={fullWidth}
                sx={{
                    flexShrink: 0,
                    fontWeight: 700,
                    ...(fullWidth ? { mb: 2, minHeight: 40 } : { minHeight: 30, px: 1.25, fontSize: '0.75rem' }),
                    ...(usedToday ? { color: gold.deep, borderColor: gold.main } : {}),
                }}
            >
                {usedToday ? tr('Usada hoje ↺', 'Used today ↺') : tr(`Usar · ${costLabel(info)}`, `Use · ${costLabel(info)}`)}
            </Button>
            <Snackbar
                open={!!note}
                autoHideDuration={7000}
                onClose={(_, reason) => { if (reason !== 'clickaway') setNote(null) }}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            >
                {note ? <Alert severity={note.warn ? 'warning' : 'success'} onClose={() => setNote(null)}>{note.text}</Alert> : undefined}
            </Snackbar>
        </>
    )
}

/** O botão "Usar" de um talento/habilidade com custo no turno; nada quando é passivo ou tem caminho próprio. */
export const ActivityButton = ({ desc, onRoll, attackNames, onOpenRoll, ...rest }: Props) => {
    // Talento que o Golpe cobra (está em `DEDICATED`): o botão abre o Golpe com ele ligado, sem cobrar aqui.
    const route = strikeRouteOf(rest.name, desc)
    if (route) return onRoll ? <StrikeRouteButton build={rest.build} route={route} onRoll={onRoll} attackNames={attackNames} fullWidth={rest.fullWidth} onOpen={onOpenRoll} /> : null
    // Searing Restoration: cura com dado próprio (e o teste do Unstable), não só a cobrança da ação.
    if (rest.name.trim().toLowerCase() === ORC_FEROCITY.toLowerCase()) return <OrcFerocityButton build={rest.build} mods={rest.mods} fullWidth={rest.fullWidth} />
    if (rest.name.trim().toLowerCase() === GUIDE_TIMELINE.toLowerCase()) return <GuideTimelineButton build={rest.build} mods={rest.mods} fullWidth={rest.fullWidth} />
    const heal = featHeal(rest.build, rest.name)
    if (heal) return <HealActivityButton build={rest.build} mods={rest.mods} activity={heal} fullWidth={rest.fullWidth} />
    const info = activityOf(rest.name, desc)
    if (!info) return null
    return <ActivityBody {...rest} info={info} />
}
