// As condições que uma magia de JOGADOR põe em cada grau de salvaguarda (Slow, Fear, Enfeeble), lidas do texto em inglês da
// AON pela mesma leitura das magias de monstro. Vão na rolagem (`versus.effects`) e o servidor aplica.
import type { SpellDescription } from '../../pathbuilder/types'
import type { VerdictDegree, Versus } from '../../dice/verdict'
import { monsterSpellEffect } from './monsterCast'
import { settleOutcomes } from './monsterEffects'
import { conditionLabel } from './monsterOutcomes'

export function playerSpellEffects(name: string, rank: number, english: SpellDescription, actions: number | null = null): Versus['effects'] {
    const read = monsterSpellEffect({ name, rank, dc: 1, attack: null }, english, english.description, actions, english.heightenedEntries)
    if (!read.save || !read.outcomes) return undefined
    const settled = settleOutcomes(read.outcomes)
    const out: NonNullable<Versus['effects']> = {}
    for (const degree of ['critSuccess', 'success', 'fail', 'critFail'] as VerdictDegree[]) {
        const list = settled[degree]?.conditions.map((c) => ({ id: c.id, value: c.value, label: conditionLabel(c),
            ...(c.lasts ? { lasts: { ...c.lasts, turns: Number(c.lasts.turns) } } : {}) }))
        if (list?.length) out[degree] = list
    }
    return Object.keys(out).length ? out : undefined
}
