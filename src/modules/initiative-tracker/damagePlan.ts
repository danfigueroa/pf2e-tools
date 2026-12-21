import type { CombatChange } from '../../services/combatApply'
import { sanitizeActions, spendBlockReaction } from '../character-viewer/actions'
import { isBroken, shieldBlock, type BlockResult } from '../character-viewer/shield'
import type { CombatantView } from './types'

// O "antes" e o "depois" de um dano confirmado na revisão, sem gravar nada (etapa 6).
// A mesma conta de `applyDamage`/`blockDamage` das views: temporários primeiro, PV com piso 0, bloqueio com Dureza,
// escudo quebrado deixa de estar erguido, reação gasta (Quick Shield Block antes da normal). O banco grava só se o
// "antes" ainda for o atual (`apply_combat_changes`).

export interface DamageEntry { view: CombatantView; amount: number; blockFrom?: number; destructive?: boolean
    /** PV devolvidos no lugar do dano (`amount` 0), já com o teto dos PV máximos. */
    heal?: number }

/** Fatias do personagem como estão gravadas (cruas): o banco as compara com o "antes". */
export interface PcStored { hp: unknown; shield: unknown; actions: unknown }

export interface PlannedDamage {
    changes: CombatChange[]
    /** O que chegou à criatura depois do bloqueio. */
    toCreature: number
    block: BlockResult | null
    /** Caiu a 0 PV agora (a sugestão de Morrendo/Derrotado continua com o GM). */
    downed: boolean
    /** Volta local imediata (o banco já guarda o inverso para o desfazer entre aparelhos). */
    lost: number
}

const nullable = (v: unknown) => (v === undefined ? null : v)

export function planDamage(entry: DamageEntry, pc: PcStored | null): PlannedDamage {
    const { view, blockFrom, destructive } = entry
    const { combatant, shield } = view
    let block: BlockResult | null = null
    let dmg = Math.max(0, Math.floor(entry.amount))
    if (blockFrom !== undefined) {
        dmg = Math.max(0, Math.floor(blockFrom))
        if (shield?.canBlock && dmg > 0) {
            block = shieldBlock(dmg, shield.stats, shield.hp, destructive)
            dmg = block.toCreature
        }
    }
    const absorbed = Math.min(view.temp, dmg)
    const current = entry.heal ? Math.max(view.current, Math.min(view.maxHp, view.current + Math.floor(entry.heal)))
        : Math.max(0, view.current - (dmg - absorbed))
    const temp = view.temp - absorbed
    const downed = view.current > 0 && current === 0
    const changes: CombatChange[] = []

    if (combatant.kind === 'npc') {
        const before: Record<string, unknown> = {}
        const after: Record<string, unknown> = {}
        if (current !== combatant.current || temp !== combatant.temp) {
            Object.assign(before, { current: combatant.current, temp: combatant.temp })
            Object.assign(after, { current, temp })
        }
        if (block && combatant.shield) {
            Object.assign(before, { shieldHp: combatant.shield.hp, shieldRaised: combatant.shield.raised, blockSpent: nullable(combatant.blockSpent) })
            Object.assign(after, { shieldHp: block.hpAfter, shieldRaised: !isBroken(block.hpAfter, shield!.stats), blockSpent: true })
        }
        if (Object.keys(after).length) changes.push({ kind: 'npc', id: combatant.id, before, after })
    } else if (pc) {
        const slug = combatant.slug
        if (current !== view.current || temp !== view.temp) {
            changes.push({ kind: 'pc', slug, field: 'hp', before: nullable(pc.hp), after: { current, temp },
                ...(pc.hp == null ? { restore: { current: view.current, temp: view.temp } } : {}) })
        }
        if (block) {
            changes.push({ kind: 'pc', slug, field: 'shield', before: nullable(pc.shield),
                after: { hp: block.hpAfter, raised: !isBroken(block.hpAfter, shield!.stats) },
                ...(pc.shield == null ? { restore: { hp: shield!.hp, raised: shield!.raised } } : {}) })
            const spent = spendBlockReaction(sanitizeActions(pc.actions), !!combatant.quickShieldBlock)
            if (spent.source !== 'none') changes.push({ kind: 'pc', slug, field: 'actions', before: nullable(pc.actions), after: spent.stored,
                ...(pc.actions == null ? { restore: sanitizeActions(pc.actions) } : {}) })
        }
    }
    return { changes, toCreature: dmg, block, downed, lost: view.current - current }
}

/** Chave da aplicação: o id da rolagem (ou do raio). Só caracteres que o banco aceita. */
export const applyKey = (id: string) => (/^[a-z0-9.-]{1,80}$/.test(id) ? id : null)
