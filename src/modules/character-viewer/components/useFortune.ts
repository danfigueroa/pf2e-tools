import { useMemo, useState } from 'react'
import type { BuildInfo } from '../../../pathbuilder/types'
import type { TableRoll } from '../../../dice/tableRoll'
import type { ConditionModifiers } from '../conditions'
import type { MythicPointsApi } from './useMythicPoints'
import { actionsKeyFor, charSlug, legacyCharKey, slotsKeyFor, usesKeyFor } from '../charId'
import { useActions } from './useActions'
import { useUses } from './useUses'
import { useSpellSlots } from './useSpellSlots'
import { useSpellCast } from './useSpellCast'
import { NO_RESOURCE } from '../spellCast'
import {
    fortuneSourcesFor, hasSureStrikeCast, sureStrikeResource, sureStrikeWarnings, takeSureStrikeCast, withFortune,
    WISH_FOR_LUCK_USE, type FortuneContext, type FortuneId, type FortuneSource,
} from '../fortune'
import { pendingTwice } from '../../../dice/twice'
import { useTableRolls } from '../../../services/rolls'
import { tr } from '../../../i18n'

/**
 * O chip de fortuna do diálogo de rolagem (Sure Strike nos ataques, Wish for Luck em ataque, salvaguarda e
 * perícia). Escolher não gasta nada; ROLAR paga — o Wish for Luck marca o 1×/dia, o Sure Strike conjura (1 ação +
 * a cópia preparada) se ainda não foi conjurado pelo "Conjurar" — e troca o d20 pelo maior de dois.
 * Sure Strike já conjurado neste turno vem com o chip LIGADO: a magia vale para o próximo ataque, e esquecer o chip
 * a desperdiçaria em silêncio; o Guide the Timeline de um aliado, pelo mesmo motivo, também. Fora do turno (`offTurn`, o Golpe de reação) ele não liga sozinho.
 */
export function useFortune(build: BuildInfo, mods: ConditionModifiers, mythicPoints: MythicPointsApi, ctx: FortuneContext | null, offTurn = false) {
    const slug = charSlug(build)
    const { turn } = useActions(actionsKeyFor(build), mods).stored
    const sureCast = ctx === 'attack' && hasSureStrikeCast(slug, turn)
    // O aliado que usou o Guide the Timeline neste personagem: vale para o próximo ataque ou teste de perícia.
    const { rolls } = useTableRolls()
    const guide = useMemo(() => pendingTwice(rolls, slug), [rolls, slug])
    const sources = useMemo(() => (ctx ? fortuneSourcesFor(build, ctx, sureCast, guide) : []), [build, ctx, sureCast, guide])
    const uses = useUses(usesKeyFor(build))
    const slots = useSpellSlots(slotsKeyFor(build), build.focusPoints ?? 0, legacyCharKey(build))
    const spellCast = useSpellCast(build, mods, mythicPoints, slots)
    // `undefined` = o jogador ainda não escolheu.
    const [choice, setPicked] = useState<FortuneId | null | undefined>(undefined)
    const picked = choice === undefined ? (sureCast && !offTurn ? 'sure-strike' : guide ? 'guide' : null) : choice
    const wishUsed = uses.usedOf(WISH_FOR_LUCK_USE) > 0
    const active: FortuneSource | null = sources.find((s) => s.id === picked && !(s.id === 'wish-for-luck' && wishUsed)) ?? null
    // Só para quem vai conjurar agora: já conjurada, a Fúria que veio depois não atrapalha.
    const warnings = active?.id === 'sure-strike' && !sureCast ? [
        ...sureStrikeWarnings(slug, mods),
        ...(sureStrikeResource(build, slots, active.label) ? [] : [tr('sem uso nem slot livre para Sure Strike', 'no use or slot left for Sure Strike')]),
    ] : []

    /** Paga e aplica. Chamar no clique de rolar, com a rolagem já montada. */
    const apply = (roll: TableRoll): TableRoll => {
        if (!active) return roll
        if (active.id === 'guide') return { ...withFortune(roll, active.note), twiceFrom: guide!.from }
        if (active.id === 'wish-for-luck') uses.mark(WISH_FOR_LUCK_USE)
        else if (!takeSureStrikeCast(slug, turn)) {
            const resource = sureStrikeResource(build, slots, active.label) ?? NO_RESOURCE
            spellCast.cast({ name: active.label, actionsText: 'Single Action', resource, via: 'roll' })
            // A conjuração acabou de deixar o crédito: consumido por este ataque.
            takeSureStrikeCast(slug, turn)
        }
        return withFortune(roll, active.note)
    }

    /** Devolve o uso do dia (marcado por engano, ou o dia virou sem o "Novo dia"). */
    const restoreWish = () => uses.unmark(WISH_FOR_LUCK_USE)

    return { sources, picked: active?.id ?? null, setPicked, active, wishUsed, sureCast, warnings, apply, restoreWish }
}

export type FortuneApi = ReturnType<typeof useFortune>
