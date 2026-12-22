// Impossible Magic pp. 63–77 e Guns & Gears (Remastered) pp. 17, 32–33.
import { tr } from '../../../i18n'
import type { SpecialCompanionResult } from '../../../pathbuilder/companionBlock'
import type { BuildState, CompanionChoice } from '../types'
import type { Compiled, CompileContext } from './types'
import { companionValues, type CompanionRequirement } from './companions'
import { computeConstruct, constructStage, type ConstructModificationTier } from './construct'
import { localizeCompanion } from './companionText'
import { compileEidolon } from './eidolon'
import { ARCHETYPE_LINKS, dedicationEidolon, EIDOLON_FEATS, ownStudies, rangedCombatantKey } from './summoner'
import { abpAt, abpSkillBonus } from './abp'
import { variantFlags } from './slots'

type Snapshot = Pick<Compiled, 'classFeatures' | 'taken' | 'skills' | 'skillSlots' | 'automaticSkills' | 'equipment' | 'pending' | 'warnings' | 'proficiency'>

function eidolonBlock(state: BuildState, choice: CompanionChoice, ctx: CompileContext, snapshot: Snapshot, feats: string[]) {
    const { equipment } = snapshot
    const abp = variantFlags(state, ctx.mesaRules).abp ? abpAt(state.level) : undefined
    const order = state.choices['abp-skills']
    // Impossible Magic p. 65: uma arma mágica pode ser investida para transmitir as runas enquanto empunhada.
    const weapons = equipment.items.filter((it) => it.base?.item?.weapon && (it.inv.runes?.potency || it.inv.runes?.striking ||
        it.inv.runes?.property?.length || it.entry?.traits?.some((t) => /^(magical|arcane|primal|divine|occult)$/i.test(t))))
    const picked = choice.choices['invest-weapon']
    const weapon = weapons.find((it) => picked && 'value' in picked && picked.value === it.key)
    const wraps = equipment.items.find((it) => it.inv.invested && /handwraps of mighty blows/i.test(it.entry?.name ?? it.name))
    const source = weapon ? (weapon.inv.equipped ? weapon : undefined) : wraps
    const sourceName = source?.entry?.name ?? ''
    const potency = source?.inv.runes?.potency ?? Number(sourceName.match(/\+(\d)/)?.[1] ?? 0)
    const striking = source?.inv.runes?.striking ?? (/major striking/i.test(sourceName) ? 3 : /greater striking/i.test(sourceName) ? 2 : /striking/i.test(sourceName) ? 1 : 0)
    const skills: Record<string, number> = { ...snapshot.skills.rank, ...Object.fromEntries(snapshot.skills.lores.map((lore) => [lore.name + ' Lore', lore.rank])) }
    for (const skill of ownStudies(snapshot, state.choices)) skills[skill] = 0
    const bonuses: Record<string, number> = abp && order && 'skills' in order ? abpSkillBonus(order.skills, abp.skillSlots) : {}
    for (const adjustment of state.manual.adjustments ?? []) {
        const { kind, target, value } = adjustment.effect
        if (kind === 'itemBonus' && target && typeof value === 'number') {
            const key = target.toLowerCase().replace(/^skill:/, '')
            bonuses[key] = Math.max(bonuses[key] ?? 0, value)
        }
    }
    const { perception, fortitude, reflex, will } = snapshot.proficiency
    const ranks = { perception, fortitude, reflex, will }
    const answer = (key: string) => { const c = state.choices[key]; return c && 'value' in c ? c.value : undefined }
    const result = compileEidolon({ type: choice.type, typeName: ctx.rules.get(choice.type)?.name, level: state.level, choices: choice.choices, skills, feats,
        ...(dedicationEidolon(snapshot.taken) ? { links: snapshot.taken.filter((t) => t.level <= state.level && ARCHETYPE_LINKS.has(t.entry.name)).map((t) => t.entry.name),
            // "Shares your proficiency rank for Perception, saving throws, and skill checks" (Impossible Magic pg. 91).
            archetype: { ...ranks, unarmored: snapshot.proficiency.defenses.unarmored ?? 0,
                weaponSpecialization: snapshot.classFeatures.some((f) => f.level <= state.level && /weapon specialization/i.test(f.name)) } } : {}),
        defaults: { tradition: answer('spell-tradition') ?? answer('spell-tradition-summoner'), 'ranged-damage': answer(rangedCombatantKey(snapshot.taken)) },
        attackPotency: abp?.attack ?? potency, strikingDice: abp?.dice ?? 1 + striking,
        defensePotency: abp?.defense ?? equipment.armor?.potency, resilient: abp?.save ?? equipment.armor?.resilient,
        perceptionItemBonus: Math.max(bonuses.perception ?? 0, abp?.perception ?? 0), skillItemBonuses: bonuses })
    if (weapons.length) result.options.push({ key: 'invest-weapon', label: tr('Arma investida para o eidolon', 'Weapon invested for the eidolon'),
        values: weapons.map((it) => ({ value: it.key, label: it.name })) })
    if (weapon && !weapon.inv.invested) {
        equipment.invested++
        if (equipment.invested === 11) snapshot.warnings.push({ ref: 'equipment', code: 'INVESTED_LIMIT', level: 'warn',
            message: tr('A arma do eidolon excede o limite de 10 itens investidos.', 'The eidolon weapon exceeds the limit of 10 invested items.') })
    }
    if (result.block && source?.inv.runes?.property?.length) {
        result.block.propertyRunes = source.inv.runes.property.map((id) => ctx.rules.get(id)?.name ?? id)
    }
    return result
}

export function configureSpecialCompanions(state: BuildState, ctx: CompileContext, snapshot: Snapshot,
    requirements: CompanionRequirement[], active: CompanionChoice[]) {
    const taken = snapshot.taken.filter((f) => !f.limited && f.prereq.result !== 'fail' && f.level <= state.level)
    const classFeatures = snapshot.classFeatures.filter((f) => f.level <= state.level).map((f) => f.name)
    for (const r of requirements) {
        if (r.kind !== 'eidolon' && r.kind !== 'construct') continue
        const choice = active.find((c) => c.kind === r.kind && c.key === r.key) ?? active.find((c) => c.kind === r.kind)
        if (!choice) continue
        let result: SpecialCompanionResult
        if (r.kind === 'construct') {
            const tiers: ConstructModificationTier[] = []
            if (r.type) {
                tiers.push('initial')
                if (taken.some((f) => f.entry.name === 'Manifold Modifications')) tiers.push('manifold')
                if (classFeatures.includes('Breakthrough Innovation')) tiers.push('breakthrough')
                if (classFeatures.includes('Revolutionary Innovation')) tiers.push('revolutionary')
            }
            result = computeConstruct(state.level, constructStage(taken.map((f) => f.entry.name)), choice, tiers, !!r.type && classFeatures.includes('Offensive Boost'))
        } else {
            const feats = taken.filter((f) => EIDOLON_FEATS.has(f.entry.name) || f.entry.traits?.some((trait) => trait.toLowerCase() === 'evolution')).map((f) => f.entry.name)
            result = eidolonBlock(state, choice, ctx, snapshot, feats)
        }
        localizeCompanion(result)
        r.activeKey = choice.key
        r.special = result
        for (const option of result.options) {
            const missing = (option.count ?? 1) - companionValues(option, choice.choices[option.key]).length
            if (option.required && missing > 0) snapshot.pending.push({ key: `${r.key}/${option.key}`, label: option.label,
                level: state.level, missing })
        }
        for (const message of result.notes ?? []) snapshot.warnings.push({ code: 'COMPANION_CONFIGURATION', ref: r.key, level: 'info', message })
    }
}
