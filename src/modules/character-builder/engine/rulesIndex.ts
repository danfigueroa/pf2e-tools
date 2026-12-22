/* i18n-ignore-file */
// Índice do catálogo para o motor: por id e por nome (o GrantItem do Foundry e o talento do background vêm por nome).
import type { RuleElement, RuleEntry } from '../rules/types'
import type { RulesIndex } from './types'

export function buildRulesIndex(lists: RuleEntry[][], languages: RuleEntry[]): RulesIndex {
    const byId = new Map<string, RuleEntry>()
    const byName = new Map<string, RuleEntry[]>()
    for (const list of lists) {
        for (const entry of list) {
            if (byId.has(entry.id)) continue
            byId.set(entry.id, entry)
            for (const name of [entry.name, ...(entry.legacyNames ?? [])]) {
                const key = name.toLowerCase()
                byName.set(key, [...(byName.get(key) ?? []), entry])
            }
        }
    }
    // O texto da AON às vezes aponta para o id legado (a Seer Elf cita o detect magic `spell-66`): a entrada Remaster que o
    // substitui (`replaces`) responde por ele. A legada continua no catálogo só para ler fichas antigas; quem a cita recebe
    // o sucessor, porque o Remaster vale quando existe. Entrada Remaster com aquele id nunca é trocada.
    for (const entry of [...byId.values()]) {
        if (!entry.replaces || !entry.remaster) continue
        const legacy = `${entry.id.split(':')[0]}:${entry.replaces}`
        const old = byId.get(legacy)
        if (!old || (!old.remaster && old.type === entry.type)) byId.set(legacy, entry)
    }
    return {
        get: (id) => (id ? byId.get(id) : undefined),
        byName: (name, type) => {
            const all = (byName.get(name.toLowerCase()) ?? []).filter((e) => !type || e.type === type)
            return all.find((e) => e.remaster) ?? all[0]
        },
        named: (name) => byName.get(name.toLowerCase()) ?? [],
        languages,
    }
}

/**
 * O talento de um `GrantItem` do Foundry: pelo `grantId` que o pacote resolveu na publicação e, sem ele (catálogo
 * antigo) ou fora das listas carregadas, pelo nome. O id que não achou vai para `missing`: editor e servidor buscam a
 * lista dele pelo `core/locations` e compilam de novo.
 */
export function grantedFeat(rule: { key: string; uuid?: unknown; grantId?: unknown }, rules: RulesIndex, missing?: Set<string>): RuleEntry | undefined {
    if (rule.key !== 'GrantItem' || typeof rule.uuid !== 'string') return undefined
    const id = typeof rule.grantId === 'string' ? rule.grantId : undefined
    const byId = id ? rules.get(id) : undefined
    if (byId) return byId
    // Só o compêndio de talentos: o Fighter concede a AÇÃO Reactive Strike (`actionspf2e`), e um talento homônimo de
    // outras classes entraria na ficha (a Pathbuilder lista a ação como característica, não como talento).
    const name = /^Compendium\.pf2e\.feats-srd\.Item\.(.+)$/.exec(rule.uuid)?.[1]
    const byName = name ? rules.byName(name, 'feat') : undefined
    if (!byName && id) missing?.add(id)
    return byName
}

/** Ação concedida diretamente pelo compêndio do Foundry. Predicados exigem avaliação própria. */
export function grantedActionName(rule: RuleElement): string | undefined {
    if (rule.key !== 'GrantItem' || rule.situational || typeof rule.uuid !== 'string') return undefined
    if (rule.predicate && !(Array.isArray(rule.predicate) && rule.predicate.length === 0)) return undefined
    return /^Compendium\.pf2e\.actionspf2e\.Item\.(.+)$/.exec(rule.uuid)?.[1]
}

/**
 * Ações concedidas que outros talentos pedem no pré-requisito: Spellstrike (Spellstriker, Impossible Magic pg. 88) e Intercept
 * Attack (Guardian's Techniques e Guardian's Intercept, Battlecry! pp. 37 e 53).
 */
export const PREREQ_ACTIONS: ReadonlySet<string> = new Set(['spellstrike', 'intercept attack'])
