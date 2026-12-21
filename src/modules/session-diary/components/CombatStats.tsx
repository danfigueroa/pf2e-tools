import { memo } from 'react'
import { Box, Typography } from '@mui/material'
import { gold, green, greenInk, parchment, rule } from '../../../theme'
import { locale, tr } from '../../../i18n'
import type { CombatDay } from '../../../services/diary'
import type { PersonStats } from '../stats'
import { PersonAvatar } from './ui'

interface Props {
    rows: CombatDay[]
    /** Dia de jogo da sessão aberta; `null` = todas as sessões. */
    day: string | null
    /** Para o nome, a cor e o retrato de quem rolou. */
    people: PersonStats[]
}

type Totals = Omit<CombatDay, 'day' | 'slug'>
const ZERO: Totals = { attacks: 0, hits: 0, crits: 0, saves: 0, saveFails: 0, damage: 0, hpLost: 0, tempLost: 0, overkill: 0 }

const pct = (part: number, whole: number) =>
    whole > 0 ? `${Math.round((part / whole) * 100).toLocaleString(locale)}%` : '—'

/**
 * O combate que o mestre APLICOU com alvos (não o dano rolado): acertos e críticos por ataque resolvido, salvaguardas
 * por alvo, dano aplicado, PV realmente perdidos, temporários consumidos e o que passou do zero. Desfeito não conta.
 */
export const CombatStats = memo(({ rows, day, people }: Props) => {
    const bySlug = new Map<string, Totals>()
    for (const r of rows) {
        if (day && r.day !== day) continue
        const t = bySlug.get(r.slug) ?? { ...ZERO }
        for (const k of Object.keys(ZERO) as (keyof Totals)[]) t[k] += r[k]
        bySlug.set(r.slug, t)
    }
    const list = [...bySlug].sort(([, a], [, b]) => b.damage - a.damage)
    if (!list.length) return (
        <Typography variant="body2" color="text.secondary">
            {tr('Nenhum golpe ou magia com alvo foi aplicado pelo mestre aqui ainda.', 'No targeted strike or spell has been applied by the GM here yet.')}
        </Typography>
    )
    return (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 1.5 }}>
            {list.map(([slug, t]) => {
                const person = people.find((p) => p.slug === slug || p.key === slug)
                const name = person?.name ?? slug
                const lines: Array<[string, string]> = [
                    ...(t.attacks ? [[tr('Ataques que acertaram', 'Attacks that hit'), `${t.hits}/${t.attacks} · ${pct(t.hits, t.attacks)}`] as [string, string]] : []),
                    ...(t.attacks ? [[tr('Críticos', 'Critical hits'), String(t.crits)] as [string, string]] : []),
                    ...(t.saves ? [[tr('Alvos que falharam na salvaguarda', 'Targets that failed the save'), `${t.saveFails}/${t.saves} · ${pct(t.saveFails, t.saves)}`] as [string, string]] : []),
                    [tr('Dano aplicado', 'Damage applied'), t.damage.toLocaleString(locale)],
                    [tr('PV que os alvos perderam', 'HP the targets lost'), t.hpLost.toLocaleString(locale)],
                    ...(t.tempLost ? [[tr('PV temporários consumidos', 'Temporary HP consumed'), t.tempLost.toLocaleString(locale)] as [string, string]] : []),
                    ...(t.overkill ? [[tr('Além do zero', 'Past zero'), t.overkill.toLocaleString(locale)] as [string, string]] : []),
                ]
                return (
                    <Box key={slug} sx={{ p: 1.5, borderRadius: 2, bgcolor: parchment.paper, border: `1px solid ${rule}` }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, minWidth: 0 }}>
                            <PersonAvatar slug={person?.slug ?? slug} name={name} color={person?.color ?? green.main} />
                            <Typography sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{name}</Typography>
                        </Box>
                        {lines.map(([label, value]) => (
                            <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, py: 0.25 }}>
                                <Typography variant="body2" sx={{ color: greenInk.main }}>{label}</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: label === tr('Críticos', 'Critical hits') ? gold.deep : undefined, whiteSpace: 'nowrap' }}>{value}</Typography>
                            </Box>
                        ))}
                    </Box>
                )
            })}
        </Box>
    )
})
