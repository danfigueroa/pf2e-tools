import { tr } from '../../../i18n'
import type { Compiled, Stat } from '../engine/types'
import { featKindLabel } from '../engine/slots'
import { signed } from './uiTokens'

export interface DiffRow { label: string; from?: string; to: string; delta?: string; /** Por que mudou ("Treinado → Especialista · nível +1"). */ why?: string }

/**
 * O motivo de um número mudar, pelas `parts` dos dois lados: parcela de mesmo nome que mudou ("CON +1"), e o grau que
 * trocou de nome ("Treinado → Especialista").
 */
export function changeWhy(a: Stat | null | undefined, b: Stat | null | undefined): string | undefined {
    if (!a || !b) return undefined
    // "Classe × 3" e "Classe × 4" são a mesma parcela (PV por nível): o multiplicador sai do nome.
    const key = (label: string) => label.replace(/\s*×\s*\d+$/, '')
    const sum = (parts: Stat['parts']) => parts.reduce((m, p) => m.set(key(p.label), (m.get(key(p.label)) ?? 0) + p.value), new Map<string, number>())
    const before = sum(a.parts)
    const after = sum(b.parts)
    const out: string[] = []
    for (const [label, v] of after) if (before.has(label) && before.get(label) !== v) out.push(`${label} ${signed(v - before.get(label)!)}`)
    const gone = [...before.keys()].filter((l) => !after.has(l))
    const added = [...after.keys()].filter((l) => !before.has(l))
    if (gone.length && added.length) out.unshift(`${gone.join(' + ')} → ${added.join(' + ')}`)
    else for (const l of added) out.push(`${l} ${signed(after.get(l)!)}`)
    return out.join(' · ') || undefined
}

const ordinalRank = (r: number) => tr(`${r}º rank`, `rank ${r}`)

/**
 * O que muda sozinho de um compilado para outro (subir de nível, revisão): números com antes → depois e delta, só os que
 * mudaram. Os três salvamentos juntam numa linha quando sobem igual.
 */
export function statDiff(a: Compiled, b: Compiled): DiffRow[] {
    const rows: DiffRow[] = []
    const num = (label: string, x: number | undefined, y: number | undefined, sign = false, why?: string) => {
        if (x === undefined || y === undefined || x === y) return
        rows.push({ label, from: sign ? signed(x) : String(x), to: sign ? signed(y) : String(y), delta: signed(y - x), ...(why ? { why } : {}) })
    }
    const stat = (label: string, key: 'hp' | 'ac' | 'fortitude' | 'reflex' | 'will' | 'perception', sign = false) =>
        num(label, a.stats[key].total, b.stats[key].total, sign, changeWhy(a.stats[key], b.stats[key]))
    if (a.level !== b.level) num(tr('Nível', 'Level'), a.level, b.level)
    stat(tr('PV', 'HP'), 'hp')
    stat(tr('CA', 'AC'), 'ac')
    const saves = (['fortitude', 'reflex', 'will'] as const).map((k) => b.stats[k].total - a.stats[k].total)
    if (saves.every((d) => d !== 0 && d === saves[0])) {
        const why = changeWhy(a.stats.fortitude, b.stats.fortitude)
        rows.push({ label: tr('Fortitude / Reflexos / Vontade', 'Fortitude / Reflex / Will'), to: tr('todos', 'all'), delta: signed(saves[0]), ...(why ? { why } : {}) })
    } else {
        stat(tr('Fortitude', 'Fortitude'), 'fortitude', true)
        stat(tr('Reflexos', 'Reflex'), 'reflex', true)
        stat(tr('Vontade', 'Will'), 'will', true)
    }
    stat(tr('Percepção', 'Perception'), 'perception', true)
    num(tr('CD de classe', 'Class DC'), a.stats.classDC?.total, b.stats.classDC?.total, false, changeWhy(a.stats.classDC, b.stats.classDC))
    const ca = a.casters[0]
    const cb = b.casters.find((c) => c.key === ca?.key)
    if (ca && cb) num(tr('CD de magia', 'Spell DC'), ca.dc, cb.dc)
    const sa = a.equipment.strikes[0]
    const sb = b.equipment.strikes.find((s) => s.key === sa?.key)
    if (sa && sb) num(tr(`Golpe (${sa.name})`, `Strike (${sa.name})`), sa.attack, sb.attack, true, changeWhy({ total: sa.attack, parts: sa.attackParts }, { total: sb.attack, parts: sb.attackParts }))
    return rows
}

/** Espaços de magia novos por rank ("+1 espaço de 4º rank"). */
export function slotGains(a: Compiled, b: Compiled): string[] {
    const out: string[] = []
    for (const cb of b.casters) {
        const ca = a.casters.find((c) => c.key === cb.key)
        cb.perDay.forEach((n, r) => {
            const d = n - (ca?.perDay[r] ?? 0)
            if (r > 0 && d > 0) out.push(tr(`+${d} espaço${d > 1 ? 's' : ''} de ${ordinalRank(r)} (${cb.name})`, `+${d} ${ordinalRank(r)} slot${d > 1 ? 's' : ''} (${cb.name})`))
        })
    }
    return out
}

/** O que o nível `level` pede de escolha: os slots de talento dele e as escolhas de classe/salvaguarda/grupo. */
export function levelAsks(c: Compiled, level: number): { key: string; label: string }[] {
    return [
        ...c.featSlots.filter((s) => s.level === level).map((s) => ({ key: s.key, label: s.maxLevel ? `${s.label} (≤ ${s.maxLevel})` : featKindLabel(s.kind) })),
        ...c.classChoices.filter((s) => s.level === level && !s.fixed).map((s) => ({ key: s.key, label: s.label })),
        ...c.featureChoices.filter((s) => s.level === level).map((s) => ({ key: s.key, label: s.label })),
        ...c.saveChoices.filter((s) => s.level === level).map((s) => ({ key: s.key, label: s.label })),
        ...c.groupChoices.filter((s) => s.level === level).map((s) => ({ key: s.key, label: s.label })),
        ...c.skillSlots.filter((s) => s.level === level && s.count > 0 && level > 1).map((s) => ({ key: s.key, label: s.label })),
        ...c.boostGroups.filter((g) => g.level === level && level > 1).map((g) => ({ key: g.key, label: g.label })),
    ]
}
