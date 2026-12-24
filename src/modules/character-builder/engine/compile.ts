import { CIRCLE_OF_SPIRITS, PRIMARY_APPARITION, SECOND_PRIMARY_APPARITION, apparitionData, apparitionSpellId, attunedLores, primaryApparitions } from './animist'
// `compileBuild`: escolhas (BuildState) → números, pendências e avisos (MOTOR-DE-REGRAS §1). F3 cobre o nível 1 "de
// corpo": origem, atributos, proficiências iniciais da classe, perícias, idiomas e os derivados. Regras na AON, Remaster:
// - Proficiência: destreinado +0; treinado/perito/mestre/lendário = nível + 2/4/6/8 (Player Core pg. 11).
// - PV: os da ancestralidade + (os da classe + CON) por nível (Player Core pg. 91, "Hit Points").
// - CA = 10 + DES + proficiência (sem armadura: defesa sem armadura) + item + outros (Player Core pg. 271).
// - Salvaguardas: Fortitude CON, Reflexos DES, Vontade SAB (Player Core pg. 26). Percepção: SAB (Player Core pg. 25).
// - CD de classe = 10 + proficiência + atributo-chave (Player Core pg. 27); as 29 classes Remaster da AON começam
//   "Trained in <classe> class DC".
// O que o motor ainda não calcula (características de classe acima do 1º nível, talentos, itens) vira aviso, nunca número.
import { configureSpecialCompanions } from './specialCompanions'
import { eidolonAttackTraits, eidolonGrantedSkills, eidolonLanguages, MORTAL_LANGUAGE } from './eidolon'
import { compileCompanions } from './companions'
import { grantedActionName, grantedFeat, PREREQ_ACTIONS } from './rulesIndex'
import { tr } from '../../../i18n'
import type { BuildState, VariantKey } from '../types'
import type { RuleEntry } from '../rules/types'
import { attributeLabel, compileAttributes } from './attributes'
import { backgroundGrants, completeBackground } from './background'
import { backgroundLoreChoice, compileSkills, featLoreGrant, subclassSkill, type FeatTraining } from './skills'
import { adoptedAncestries, versatileParent } from './ancestryAccess'
import { DEADLY_SIMPLICITY, favoredCategory, favoredWeapons, isDeadlySimplicity, SIMPLICITY_GRANTS, simplicityApplies } from './favoredWeapon'
import { RED_MANTIS } from './optionChoices'
import { archetypeFamily, compileFeats, featHistory, numeric, ownedPredicate, rankTarget, rulesOf, skillPathFlag, skillPathOptions, slugOf, type TakenFeat } from './feats'
import { markStylishTricks, STYLISH_TRICKS, swashbucklerNotes, vivaciousSpeed } from './swashbuckler'
import { sanctifiedSoul } from './exemplar'
import { ADVANCED_SHOOTER, ADVANCED_SHOOTER_ID, isMunition, munitionNotes, waySkill } from './gunslinger'
import { armorResistances, damagingReflexNote, mightyBulwark, strongest } from './armorDefense'
import { ARMOR_SPEEDS, innovationGear, innovationNotes, MANIFOLD, PERSISTENT_BOOST, SUIT_KEY, SUIT_ROW, suitResistances, suitSpeed, UBIQUITOUS, UNDEAD_DEDICATION, VISUAL_FIDELITY } from './inventor'
import { ELDRITCH_TRICKSTER, SKILL_MASTERY, SWASHBUCKLERS_SPEED, TRICKSTER_DEDICATION } from './rogue'
import type { PrereqContext } from './prereqs'
import { deadSanctification, REINFORCED_SKELETON, thrallNote, UNDEAD_LORE, undeadLoreRank } from './necromancer'
import { ADEPT_KEY, dedicationImplement, ESOTERIC_LORE, esotericLoreRank, IMPLEMENT_INITIATE, investedLimit, isShieldImplement, laterAdepts, MAGICAL_KNOWLEDGE, PARAGON_KEY, thaumaturgeNotes, THAUMATURGE_SKILLS } from './thaumaturge'
import { mixedBloodline, RANGED_COMBATANT, dedicationEidolon } from './summoner'
import { bloodlineSkills, sorcererNotes, variableGiftNote } from './bloodlineGifts'
import { checkSpellChoices, compileArchetypeCasters, compileCasters, compileFocus, compileInnate, CLASS_FOCUS, focusGrants, focusPoolExtras, FOCUS_TRADITION_CHOICE, type FocusInfo } from './spells'
import { grantOf, isWardenSpell, MANUAL_FOCUS, OWN_DOMAIN_LIST } from './focusChoices'
import {
    ADVANCED_SCHOOL_SPELL, adjustedClass, namedFeatures, archetypeOfSubclass, AVENGER, BLOODRAGER, LIGHT_MORTAR, chosenSubclasses, DEITY_DEDICATIONS, DEITY_SUBCLASSES, subclassAdjustedClass, SUBCLASS_CLASS_DC, SUBCLASS_DEDICATIONS, SUBCLASS_GRANTS, VINDICATION, CLASS_ARCHETYPE, CLASS_ARCHETYPES, CURSED_WEAKNESS, CURSED_WEAKNESS_TYPES, DIEHARD, MANIFEST_WILL, PALATINE_DETECTIVE, SENESCHAL, WARRIOR_OF_LEGEND,
    QUICK_IDENTIFICATION, RUNELORD, selectedClassArchetype, WAR_MAGE,
} from './classArchetypes'
import { ALCHEMIST, ALCHEMIST_DEDICATION, alchemySummary, bombRange, bombSplash, CHIRURGEON, formulaBase, formulaMessage, TOXICOLOGIST, type AlchemyContext } from './alchemist'
import { ANIMAL_KEY, animalAttacks, INSTINCT_DETAIL, INSTINCT_KEY, rageSummary } from './barbarian'
import { armorClass, BULK_LIMIT_BONUS, compileEquipment, GROUP_FEATURES } from './equipment'
import { relinkCustomFeats, relinkCustomItems, withCustom } from './custom'
import { allowsBook } from '../mesaRules'
import { abpAt, abpSkillBonus } from './abp'
import { featSlots, flexibilitySlots, variantFlags } from './slots'
import { apotheosis, blastStrikes, hasAuraStance, KINETICIST_DEDICATION, kineticChildIssues, kineticElements, kineticNotes, skillJunction, type KineticContext } from './kineticist'
import { armorTraining } from './armorTraining'
import { commanderNotes, isOfficerTraining, officerLanguages, officerSkillAttribute, officerTraining, preparedTactics, tacticIssue } from './commander'
import { MARTIAL_PERFORMANCE, MULTIFARIOUS } from './bard'
import { cauldron, patronSkill, taughtByFeats } from './witch'
import { BLESSED_SHIELD_LEVELS, FEAT_NOTES } from './champion'
import { effectMessage, orphanMessage, silentEffect } from './warnText'
import { grantInventoryKey, itemMatches, itemSlug, weaponFits } from './itemPredicate'
import { incredibleMovement, MONK_MOVES, PERFECTIONS_PATH, stanceNote, STUDENT_OF_PERFECTION, weaponRules } from './monk'
import { DIVINE_ACCESS, DIVINE_ACCESS_SPELLS, divineAccessChoices, elementsAt, elementSlots, FEATURE_EFFECTS, featureChoices as featureChoicesOf, featureFeatSlots, JUNCTION_KEY } from './featureChoices'
import { MYSTERY_DOMAINS } from './domainSpells.gen'
import { mysteryLore, mysterySkill } from './oracle'
import { schoolBranchFocus, withSchoolBranch, wizardNotes } from './arcaneSchool'
import { classChoiceSlots, SAVE_CHOICE_FEATURES } from './classChoices'
import { runesmithNotes, runeSlots } from './runesmith'
import { SKILL_ATTRIBUTE, SKILL_KEYS, type CompileContext, type Compiled, type Pending, type Rank, type SkillKey, type Stat, type Warning } from './types'

/** As 29 classes Remaster da AON: "Trained in <classe> class DC" (conferido em 2026-11-25). */
const CLASS_DC_RANK: Rank = 1

const RANK_NAME: Record<Rank, string> = {
    0: tr('Destreinado', 'Untrained'), 1: tr('Treinado', 'Trained'), 2: tr('Perito', 'Expert'), 3: tr('Mestre', 'Master'), 4: tr('Lendário', 'Legendary'),
}
export const rankName = (rank: Rank) => RANK_NAME[rank]

/** Bônus de proficiência (Player Core pg. 11). */
/**
 * Penalidade de armadura nas perícias (Player Core pg. 271-272): perícias de FOR e DES, a não ser com a Força exigida.
 * Flexible a tira de Acrobacia e Atletismo; Noisy a mantém em Furtividade mesmo com a Força. Ação com o traço ataque
 * não a sofre (o motor não sabe a ação: a Ficha avisa).
 */
export function armorSkillPenalty(armor: { checkPenalty: number; rawCheckPenalty?: number; traits?: string[] } | null | undefined): Partial<Record<SkillKey, number>> {
    const out: Partial<Record<SkillKey, number>> = {}
    if (!armor) return out
    const traits = new Set((armor.traits ?? []).map((t) => t.toLowerCase()))
    for (const [skill, attr] of Object.entries(SKILL_ATTRIBUTE) as [SkillKey, string][]) {
        if (attr !== 'str' && attr !== 'dex') continue
        let penalty = armor.checkPenalty
        if (traits.has('flexible') && (skill === 'acrobatics' || skill === 'athletics')) penalty = 0
        if (traits.has('noisy') && skill === 'stealth') penalty = armor.rawCheckPenalty ?? armor.checkPenalty
        if (penalty < 0) out[skill] = penalty
    }
    return out
}

export const proficiencyBonus = (rank: Rank, level: number) => (rank > 0 ? level + 2 * rank : 0)

/** "You gain the Shield Block general feat": o catálogo só liga o talento em parte das classes (falta no Guardian, no Champion e no Druid). */
const SHIELD_BLOCK_GRANT = { key: 'GrantItem', uuid: 'Compendium.pf2e.feats-srd.Item.Shield Block', grantId: 'feat:feat-5212' }
const stat = (parts: { label: string; value: number }[], base = 0): Stat => ({
    total: base + parts.reduce((sum, p) => sum + p.value, 0),
    parts: base ? [{ label: tr('Base', 'Base'), value: base }, ...parts] : parts,
})

function sourceWarnings(entry: RuleEntry, ctx: CompileContext, ref: string, warnings: Warning[]) {
    const rules = ctx.mesaRules
    if (rules && entry.source.id !== 'mesa') {
        const allowed = allowsBook(entry, rules)
        const exception = rules.exceptions.some((e) => e.buildId === ctx.buildId && e.ids.includes(entry.id))
        if (entry.remaster && !allowed && !exception) {
            warnings.push({ code: 'SOURCE_NOT_ALLOWED', level: 'warn', ref, entryId: entry.id, message: tr(`${entry.name}: livro não liberado nesta mesa.`, `${entry.name}: book not allowed at this table.`) })
        }
        if (!entry.remaster && !allowed && !exception) {
            warnings.push({ code: 'LEGACY_NOT_ALLOWED', level: 'warn', ref, entryId: entry.id, message: tr(`${entry.name}: conteúdo pré-Remaster não liberado nesta mesa.`, `${entry.name}: pre-Remaster content not allowed at this table.`) })
        }
        const rarity = entry.rarity === 'uncommon' ? rules.rarity.uncommon : entry.rarity === 'rare' || entry.rarity === 'unique' ? rules.rarity.rare : 'allow'
        if (rarity !== 'allow' && !exception) {
            warnings.push({
                code: rarity === 'deny' ? 'RARITY_DENIED' : 'RARITY_ASK', level: 'warn', ref, entryId: entry.id,
                message: rarity === 'deny'
                    ? tr(`${entry.name}: raridade não permitida nesta mesa.`, `${entry.name}: rarity not allowed at this table.`)
                    : tr(`${entry.name}: ${entry.rarity === 'uncommon' ? 'incomum' : 'raro'} — combine com o GM.`, `${entry.name}: ${entry.rarity} — check with the GM.`),
            })
        }
    }
    for (const effect of mixedBloodline(entry) ? [] : entry.unsupported ?? []) {
        // Dons da linhagem pelo elemento ou pelo gênio: `BLOODLINE_VARIABLE` (bloodlineGifts.ts) os concede pela escolha.
        if (variableGiftNote(entry, effect)) continue
        // O Lore à escolha do background vira o slot `lore-background` (compileSkills).
        if (entry.background && backgroundLoreChoice(entry) && (/^Lore\b/i.test(effect.trim()) || /\bLore for\b/i.test(effect))) continue
        // Da classe, o que o Criador já resolve por escolha: o atributo-chave "other" (vem da subclasse e é escolhido na
        // aba Classe) e os treinos da subclasse (racket, instinto…), lidos das regras dela em `compileSkills`.
        if (entry.class && (/^attribute:/i.test(effect) || /skills? determined by your/i.test(effect))) continue
        // Armas de fogo e bestas do Gunslinger: o motor aplica pela MartialProficiency da classe (rank por grupo).
        if (entry.class && /\bfirearms and crossbows\b/i.test(effect) && (entry.rules ?? []).some((r) => r.key === 'MartialProficiency')) continue
        // Treino numa arma só (Alchemist: "Trained in alchemical bombs", Player Core 2 pg. 56): o motor aplica pela regra
        // `weapon-base-<arma>` da classe.
        if (entry.class && /^trained in alchemical bombs$/i.test(effect.trim()) && (entry.rules ?? []).some((r) => typeof r.path === 'string' && r.path.includes('.weapon-base-alchemical-bomb.'))) continue
        // Animist (Player Core 2 pg. 63–64): o preparado divino e o repertório das aparições são calculados em `spells.ts`.
        if (entry.class && effect === 'casting: mixed' && entry.name === 'Animist') continue
        // O tamanho à escolha (Awakened Animal) vira a decisão `ancestry-size`.
        if (entry.ancestry && effect === 'CreatureSize' && ancestrySizeOptions(entry).length) continue
        if (silentEffect(effect)) continue
        warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref, message: effectMessage(entry.name, effect) })
    }
}

/**
 * Destino mítico (War of Immortals pg. 77): no 12º, o talento mítico extra é a dedicação de um destino (traço Destiny);
 * "Characters can have only one mythic destiny".
 */
export const ANCESTRY_SIZE = 'ancestry-size'

/** Tamanhos que a ancestralidade deixa escolher, lidos do ChoiceSet `{ size, hitPoints }` do Foundry. */
export function ancestrySizeOptions(ancestry: RuleEntry | undefined): { size: string; label: string; hp: number }[] {
    for (const rule of ancestry?.rules ?? []) {
        if (rule.key !== 'ChoiceSet' || !Array.isArray(rule.choices)) continue
        const opts = (rule.choices as { value?: { size?: unknown; hitPoints?: unknown } }[])
            .filter((c) => typeof c.value?.size === 'string' && typeof c.value?.hitPoints === 'number')
            .map((c) => { const size = String(c.value!.size).toLowerCase(); return { size, label: size[0].toUpperCase() + size.slice(1), hp: c.value!.hitPoints as number } })
        if (opts.length) return opts
    }
    return []
}

function mythicDestinyWarnings(state: BuildState, taken: TakenFeat[], level: number, warnings: Warning[]) {
    const destiny = (t: TakenFeat) => (t.entry.traits ?? []).some((x) => /^destiny$/i.test(x))
    const at12 = taken.find((t) => t.slot === 'mythic-feat-12')
    if (level >= 12 && at12 && !destiny(at12)) {
        warnings.push({ code: 'MYTHIC_DESTINY', level: 'warn', ref: 'mythic-feat-12', message: tr(
            `${at12.entry.name}: no 12º, o talento mítico precisa ser a dedicação de um destino mítico (War of Immortals pg. 77).`,
            `${at12.entry.name}: at 12th level, the mythic feat must be a mythic destiny dedication (War of Immortals pg. 77).`) })
    } else if (level >= 12 && !at12 && !state.choices['mythic-feat-12']) {
        warnings.push({ code: 'MYTHIC_DESTINY', level: 'info', ref: 'mythic-feat-12', message: tr('Nível 12: o talento mítico precisa ser o de um destino mítico (War of Immortals pg. 77).', 'Level 12: the mythic feat must be a mythic destiny feat (War of Immortals pg. 77).') })
    }
    const destinies = new Set(taken.filter((t) => destiny(t) && /dedication$/i.test(t.entry.name)).map((t) => t.entry.name))
    if (destinies.size > 1) {
        warnings.push({ code: 'MYTHIC_DESTINY', level: 'warn', ref: 'mythic-feat-12', message: tr(
            `Só um destino mítico por personagem (War of Immortals pg. 77): ${[...destinies].join(', ')}.`,
            `Only one mythic destiny per character (War of Immortals pg. 77): ${[...destinies].join(', ')}.`) })
    }
}


/** Dedicações de arquétipo de classe por subclasse cujos ajustes o motor aplica (sem o aviso genérico). */
const MODELED_SUBCLASS_DEDICATIONS = new Set(['feat:feat-7232', 'feat:feat-7256', 'feat:feat-7505', 'feat:feat-3267', 'feat:feat-7958'])

/** Variantes oferecidas em MesaRules que o motor ainda não aplica. */
const UNCALCULATED_VARIANTS: [VariantKey, string, string][] = [
    ['pwl', 'Proficiency without Level', 'GM Core pg. 85'],
    ['dualClass', 'Dual-Class PCs', 'Gamemastery Guide pg. 192'],
    ['gradualBoosts', 'Gradual Ability Boosts', 'Gamemastery Guide pg. 182'],
]

/**
 * Fórmulas de armadilha dos talentos. Snare Crafting: quatro (Player Core 2 pg. 234). Snare Specialist: três, seis ou nove com Ofício
 * especialista, mestre ou lendário (Core Rulebook pg. 172).
 */
const snareFormulas = (has: ReadonlySet<string>, crafting: Rank) => (has.has('snare crafting') ? 4 : 0) + (has.has('snare specialist') ? 3 * Math.max(0, crafting - 1) : 0)

const ALCHEMICAL_SCIENCES = new Set(['methodology:methodology-5', 'methodology:methodology-1'])
const ALCHEMICAL_DISCOVERIES = 'feat:feat-5946'
/**
 * Fórmulas alquímicas fora da classe Alchemist: quatro do Alchemical Crafting (Player Core pg. 252); com Alchemical Sciences, mais
 * duas no 1º e uma por nível ganho (Player Core 2 pg. 103), ou duas depois do Alchemical Discoveries (pg. 108).
 */
const alchemicalFormulas = (has: ReadonlySet<string>, sciencesLevel: number, discoveriesAt?: number) => (has.has('alchemical crafting') ? 4 : 0)
    + (sciencesLevel ? 2 + (sciencesLevel - 1) + (discoveriesAt ? Math.max(0, sciencesLevel - discoveriesAt) : 0) : 0)

/**
 * Quem deixa o punho em 1d6, como a característica Powerful Fist: Monk Dedication (Player Core 2 pg. 179), Arcane Fists (Impossible
 * Magic pg. 16), Martial Artist (Player Core 2 pg. 206), Spirit Warrior (Tian Xia Character Guide pg. 92), Mummy e Hand of the Lich
 * (Book of the Dead pp. 51–52), Ferrousoul (Rage of Elements pg. 52), Warrior Automaton (Guns & Gears pg. 36) e Warrior Jotunborn
 * (Battlecry! pg. 12). Iron Fists e Zombie Dedication só tiram o não letal.
 */
const D6_FIST = new Set(['monk dedication', 'arcane fists', 'martial artist dedication', 'spirit warrior dedication', 'mummy dedication',
    'hand of the lich', 'ferrousoul', 'warrior automaton', 'warrior jotunborn'])
const BARDIC_LORE = new Set(['feat:feat-4573', 'feat:feat-179'])

/**
 * Treino fixo de subclasse que o Foundry não traz como regra. Ruffian (Player Core pg. 166): "You're trained in
 * Intimidation and medium armor"; o Foundry só tem a perícia e as subidas a expert e mestre.
 */
const SUBCLASS_PROFICIENCIES: Record<string, { target: string; rank: Rank }[]> = {
    'racket:racket-7': [{ target: 'medium', rank: 1 }],
    // War of Immortals pg. 58: "You're trained in … medium armor"; as subidas acompanham a armadura leve (abaixo).
    [AVENGER]: [{ target: 'medium', rank: 1 }],
}

/**
 * Degrau de doutrina que o leitor do catálogo deixa de fora por ser condicional. Warpriest (Player Core pg. 112): "At
 * 13th level, if you gain the divine defense class feature, you also gain expert proficiency in light and medium armor".
 */
const DOCTRINE_SUPPLEMENT: Record<string, { level: number; requires: string; proficiencies: { target: string; rank: Rank }[] }[]> = {
    'doctrine:doctrine-5': [{ level: 13, requires: 'divine defense', proficiencies: [{ target: 'light', rank: 2 }, { target: 'medium', rank: 2 }] }],
    // Battle Harbinger, Initial Creed: "At 13th level when you gain the Divine Defense class feature, you also gain expert
    // proficiency in light and medium armor" (Divine Mysteries pg. 272).
    'doctrine:doctrine-6': [{ level: 13, requires: 'divine defense', proficiencies: [{ target: 'light', rank: 2 }, { target: 'medium', rank: 2 }] }],
}

/**
 * Degraus da doutrina que o catálogo não estrutura (os passos da Battle Creed vêm vazios: o texto diz "creed"). Battle
 * Harbinger (Divine Mysteries pg. 272): Initial (1º), Lesser (5º), Greater (11º), Major (13º), True (15º) e Final (19º)
 * Creed; o Moderate (9º) dá o Reactive Strike, concedido abaixo.
 */
const DOCTRINE_STEPS: Record<string, { level: number; proficiencies: { target: string; rank: Rank }[] }[]> = {
    'doctrine:doctrine-6': [
        { level: 1, proficiencies: [{ target: 'light', rank: 1 }, { target: 'medium', rank: 1 }, { target: 'fortitude', rank: 2 }, { target: 'martial', rank: 1 }] },
        { level: 5, proficiencies: [{ target: 'deity-weapon', rank: 2 }, { target: 'martial', rank: 2 }, { target: 'simple', rank: 2 }, { target: 'unarmed', rank: 2 }, { target: 'classDC', rank: 2 }] },
        { level: 11, proficiencies: [{ target: 'spell', rank: 2 }] },
        { level: 13, proficiencies: [{ target: 'deity-weapon', rank: 3 }, { target: 'fortitude', rank: 3 }] },
        { level: 15, proficiencies: [{ target: 'classDC', rank: 3 }, { target: 'will', rank: 3 }] },
        { level: 19, proficiencies: [{ target: 'light', rank: 3 }, { target: 'medium', rank: 3 }, { target: 'unarmored', rank: 3 }, { target: 'classDC', rank: 4 }] },
    ],
}

/**
 * Subidas condicionais que o Foundry não traz, na forma da regra que ele usa na característica irmã. Masterful Hunter
 * (Player Core pg. 152): "If you have warden spells, your proficiency rank for spell attacks and spell DCs increases
 * to master", com o mesmo predicado do Ranger Expertise (warden spells = Initiate Warden ou Vindicator).
 */
const OWNED_SUPPLEMENT: Record<string, NonNullable<RuleEntry['rules']>> = {
    'class-feature:class-feature-736': [{ key: 'ActiveEffectLike', mode: 'upgrade', path: 'system.proficiencies.spellcasting.rank', value: 3,
        predicate: [{ or: ['feat:initiate-warden', 'feature:vindicator'] }] }],
}

/**
 * Nota de proficiência que uma categoria própria do Foundry já aplica: "simple and martial firearms and crossbows →
 * master" com `simple-firearms-crossbows` e `martial-firearms-crossbows` em 3 ou mais (Gunslinger Weapon Mastery e
 * Gunslinging Legend, Guns & Gears Remastered pg. 105). Só some o aviso quando cada categoria citada sobe ao degrau dito.
 */
const RANK_WORD: Record<string, number> = { trained: 1, expert: 2, master: 3, legendary: 4 }
function coveredByCustomUpgrade(note: string, upgrades: Record<string, number>): boolean {
    const m = /^\s*((?:simple|martial|advanced)(?:(?:,| and|, and) (?:simple|martial|advanced))*) (firearms and crossbows) → (trained|expert|master|legendary)\s*$/i.exec(note)
    if (!m) return false
    const cats = m[1].toLowerCase().match(/simple|martial|advanced/g) ?? []
    const rank = RANK_WORD[m[3].toLowerCase()]
    return cats.length > 0 && cats.every((c) => (upgrades[`${c}-firearms-crossbows`] ?? 0) >= rank)
}

/** Idiomas que talentos dão sem gastar vaga (nome do talento em minúsculas → idioma). */
const LANGUAGE_GRANTS: Record<string, string> = { 'druid dedication': 'Wildsong' }

export function compileBuild(input: BuildState, baseCtx: CompileContext): Compiled {
    const state = relinkCustomItems(relinkCustomFeats(input, baseCtx.rules), baseCtx.rules)
    const compiled = compileSnapshot(state, baseCtx)
    const featEligibility = featHistory(compiled.taken, compiled.featChildren, state, compiled.warnings,
        (at) => compileSnapshot({ ...at, inventory: [], formulas: [], companions: at.companions.filter((pet) => pet.kind === 'eidolon') }, baseCtx), archetypeFamily(baseCtx.rules))
    const companionConfig = compileCompanions(state, adjustedClass(baseCtx.rules.get(state.class.id),
        selectedClassArchetype(state.choices[CLASS_ARCHETYPE], baseCtx.rules.get(state.class.id))),
    compiled.taken, compiled.classChoices, baseCtx.rules, compiled.pending, compiled.warnings)
    configureSpecialCompanions(state, baseCtx, compiled, companionConfig.companionRequirements, companionConfig.companions)
    compiled.pending.sort((a, b) => a.level - b.level)
    return { ...compiled, ...companionConfig, featEligibility }
}

/** A conjuração de Witch, da classe ou da Witch Dedication. */
const witchCaster = (casters: Compiled['casters']) => casters.find((c) => c.key === 'class' && c.name === 'Witch') ?? casters.find((c) => c.key === 'archetype:witch')

/** Linhagem para os pré-requisitos: a da classe Sorcerer ou, sem ela, a da Sorcerer Dedication. */
function bloodlineOf(casters: Compiled['casters']): PrereqContext['bloodline'] {
    const own = casters.find((c) => c.key === 'class' && c.name === 'Sorcerer')
    const caster = own ?? casters.find((c) => c.key === 'archetype:sorcerer')
    return caster && { tradition: caster.tradition, own: !!own }
}

/** O eidolon para os pré-requisitos: da classe ou da Summoner Dedication. */
function eidolonOf(type: RuleEntry | undefined, casters: Compiled['casters'], state: BuildState, has: Set<string>): PrereqContext['eidolon'] {
    if (!type) return undefined
    const caster = casters.find((c) => c.key === 'class' && c.name === 'Summoner') ?? casters.find((c) => c.key === 'archetype:summoner')
    const own = state.companions.find((pet) => pet.kind === 'eidolon')?.choices
    return { tradition: caster?.tradition ?? null, phantom: / phantom$/i.test(type.name), attackTraits: own && eidolonAttackTraits(own, has.has('advanced weaponry')) }
}

function compileSnapshot(state: BuildState, baseCtx: CompileContext): Omit<Compiled, 'featEligibility' | 'companions' | 'companionRequirements'> {
    // Conteúdo caseiro do build (origem e talentos `custom:`) por cima do catálogo.
    const ctx: CompileContext = { ...baseCtx, rules: withCustom(baseCtx.rules, state) }
    const { rules } = ctx
    const level = Math.min(20, Math.max(1, state.level))
    const pending: Pending[] = []
    const warnings: Warning[] = []
    const used = new Set<string>()
    const missingRefs = new Set<string>()

    // 1. Coleta.
    const ancestry = rules.get(state.origin.ancestry)
    const heritage = rules.get(state.origin.heritage)
    const background = completeBackground(rules.get(state.origin.background))
    const baseClass = rules.get(state.class.id)
    const choice = state.choices[CLASS_ARCHETYPE]
    const archetypeId = selectedClassArchetype(choice, baseClass)
    const spec = archetypeId ? CLASS_ARCHETYPES[archetypeId] : undefined
    const archetype = rules.get(archetypeId)
    const subclassIds = chosenSubclasses(state.choices, baseClass?.name)
    const cls = subclassAdjustedClass(adjustedClass(namedFeatures(baseClass), archetypeId), subclassIds)
    if (archetypeId) {
        used.add(CLASS_ARCHETYPE)
        if (archetype) sourceWarnings(archetype, ctx, CLASS_ARCHETYPE, warnings)
    }
    const missing = (id: string | undefined, entry: RuleEntry | undefined, key: string, label: string) => {
        if (!id) pending.push({ key, label, level: 1, missing: 1 })
        else if (!entry) warnings.push({ code: 'ENTRY_NOT_FOUND', level: 'error', ref: key, message: tr(`${label}: não está no catálogo atual (${id}).`, `${label}: not in the current catalog (${id}).`) })
    }
    missing(state.origin.ancestry, ancestry, 'ancestry', tr('Ancestralidade', 'Ancestry'))
    missing(state.origin.heritage, heritage, 'heritage', tr('Herança', 'Heritage'))
    missing(state.origin.background, background, 'background', tr('Background', 'Background'))
    missing(state.class.id, cls, 'class', tr('Classe', 'Class'))
    for (const [entry, ref] of [[ancestry, 'ancestry'], [heritage, 'heritage'], [background, 'background'], [cls, 'class']] as const) {
        if (entry) sourceWarnings(entry, ctx, ref, warnings)
    }
    // Herança de outra ancestralidade (a versátil não tem ancestralidade e serve para todas).
    const heritageOf = heritage?.heritage?.ancestry
    if (heritage && ancestry && heritageOf && heritageOf.toLowerCase() !== ancestry.name.toLowerCase()) {
        warnings.push({ code: 'HERITAGE_MISMATCH', level: 'warn', ref: 'heritage', message: tr(`${heritage.name} é herança de ${heritageOf}, não de ${ancestry.name}.`, `${heritage.name} is a ${heritageOf} heritage, not ${ancestry.name}.`) })
    }

    // Ancestralidade que escolhe o tamanho, e com ele os PV (Awakened Animal, Howl of the Wild pg. 23): ChoiceSet do
    // Foundry com `{ size, hitPoints }`. Decisão de origem `ancestry-size`; sem ela, pendência e nada de número suposto.
    const sizeOptions = ancestrySizeOptions(ancestry)
    const sizeChoice = state.choices[ANCESTRY_SIZE]
    const chosenSize = sizeOptions.length && sizeChoice && 'value' in sizeChoice ? sizeOptions.find((o) => o.size === sizeChoice.value) : undefined
    if (sizeOptions.length) {
        if (chosenSize) used.add(ANCESTRY_SIZE)
        else pending.push({ key: ANCESTRY_SIZE, label: tr(`${ancestry!.name}: tamanho`, `${ancestry!.name}: size`), level: 1, missing: 1 })
    }
    const ancestryHp = chosenSize ? chosenSize.hp : ancestry?.ancestry?.hp
    const ancestrySize = chosenSize ? chosenSize.label : ancestry?.ancestry?.size ?? null
    if (ancestry && ancestryHp === undefined && !sizeOptions.length) {
        warnings.push({ code: 'ANCESTRY_HP_UNKNOWN', level: 'warn', ref: 'ancestry', message: tr(`${ancestry.name}: o catálogo não traz os PV da ancestralidade; o total sai sem eles.`, `${ancestry.name}: the catalog has no ancestry HP; the total leaves them out.`) })
    }

    // 3. Atributos.
    const attrs = compileAttributes(state, ancestry, background, cls, pending, warnings)
    for (const g of attrs.groups) if (g.key !== 'class-key') used.add(g.key)
    const mod = attrs.result.mod
    const keyAttribute = attrs.groups.find((g) => g.key === 'class-key')?.fixed[0] ?? attrs.groups.find((g) => g.key === 'class-key')?.chosen[0] ?? null
    const classDcAttribute = [...subclassIds].map((id) => SUBCLASS_CLASS_DC[id]).find(Boolean) ?? keyAttribute

    // 4. Proficiências iniciais da classe (características por nível entram na F4).
    const c = cls?.class
    const r = (v: number | undefined): Rank => (v ?? 0) as Rank
    const proficiency: Compiled['proficiency'] = {
        perception: r(c?.perception),
        fortitude: r(c?.saves?.fortitude),
        reflex: r(c?.saves?.reflex),
        will: r(c?.saves?.will),
        classDC: cls ? CLASS_DC_RANK : 0,
        spell: (c?.spellcasting ?? 0) as Rank,
        attacks: Object.fromEntries(Object.entries(c?.attacks ?? {}).filter(([k]) => k !== 'deity')) as Compiled['proficiency']['attacks'],
        defenses: { ...(c?.defenses ?? {}) } as Compiled['proficiency']['defenses'],
    }
    // 4b. Características de classe até o nível atual: proficiências lidas da AON (rank maior vence) e o que concedem.
    const has = new Set<string>()
    // O arquétipo de classe escolhido no 1º nível é o pré-requisito da dedicação ("Seneschal Witch", "Warrior of legend",
    // "runelord"): vale pelo nome do arquétipo e pelo nome seguido da classe.
    if (archetype && baseClass) for (const n of [archetype.name, `${archetype.name} ${baseClass.name}`]) has.add(n.toLowerCase())
    const awarded: { entry: RuleEntry; level: number; source: string; answered?: Record<string, string> }[] = []
    const features: Compiled['classFeatures'] = []
    const extraRanks: Record<string, Rank> = {}
    // Arma favorecida da divindade (Cleric, Player Core pg. 108): treinada no 1º nível; as doutrinas a sobem (pg. 112).
    let deityWeaponRank = (c?.attacks?.deity ?? 0) as Rank
    const upgrade = (target: string, rank: Rank) => {
        if (target === 'deity-weapon') {
            if (deityWeaponRank < rank) deityWeaponRank = rank
        } else if (target === 'perception' || target === 'fortitude' || target === 'reflex' || target === 'will' || target === 'classDC') {
            if (proficiency[target] < rank) proficiency[target] = rank
        } else if (['simple', 'martial', 'advanced', 'unarmed'].includes(target)) {
            const k = target as keyof Compiled['proficiency']['attacks']
            if ((proficiency.attacks[k] ?? 0) < rank) proficiency.attacks[k] = rank
        } else if (['light', 'medium', 'heavy', 'unarmored'].includes(target)) {
            const k = target as keyof Compiled['proficiency']['defenses']
            if ((proficiency.defenses[k] ?? 0) < rank) proficiency.defenses[k] = rank
        } else if (target === 'spell') {
            if (proficiency.spell < rank) proficiency.spell = rank
        } else extraRanks[target] = Math.max(extraRanks[target] ?? 0, rank) as Rank
    }
    const featureOwned: { path: string; value: unknown; predicate: unknown }[] = []
    const customDefs: NonNullable<RuleEntry['rules']> = [...(cls?.rules ?? []).filter((r) => r.key === 'MartialProficiency')]
    // Graduação de uma arma base dada pela própria classe no 1º nível (Alchemist: alchemical bombs).
    for (const r of cls?.rules ?? []) {
        const slug = r.key === 'ActiveEffectLike' && r.mode === 'upgrade' && !r.predicate && typeof r.path === 'string'
            ? /^system\.proficiencies\.attacks\.(weapon-base-[a-z-]+)\.rank$/.exec(r.path)?.[1] : undefined
        const v = typeof r.value === 'number' ? r.value : Number(r.value)
        if (slug && Number.isFinite(v)) upgrade(slug, v as Rank)
    }
    for (const ref of c?.features ?? []) {
        const entry = ref.id ? rules.get(ref.id) : undefined
        // O catálogo traz "(Choice) Greater Field Discovery" (Alchemist, Player Core 2 pg. 56): a escolha é a do campo de pesquisa.
        const name = ref.name.replace(/^\(Choice\) /, '')
        features.push({ level: ref.level, name, id: ref.id })
        if (ref.level > level) continue
        has.add(name.toLowerCase())
        if (!entry) continue
        for (const p of entry.classFeature?.proficiencies ?? []) upgrade(p.target, p.rank)
        // Grupo de arma e salvaguarda escolhida viram escolha calculada abaixo: o aviso de "não calculado" não vale para elas.
        // Upgrade que depende de ter um talento (Ranger Expertise, Player Core pg. 152: "If you have warden spells" =
        // predicado "feat:initiate-warden" do Foundry): avaliado depois dos talentos.
        const ownedRules = [...(entry.rules ?? []), ...(OWNED_SUPPLEMENT[entry.id] ?? [])].filter((r) => r.key === 'ActiveEffectLike' && r.mode === 'upgrade' && typeof r.path === 'string'
            && r.predicate && ownedPredicate(r.predicate, new Set()) !== null && rankTarget(r.path))
        for (const r of ownedRules) featureOwned.push({ path: r.path as string, value: r.value, predicate: r.predicate })
        // Categorias próprias do Foundry ("simple-firearms-crossbows" do Gunslinger): as definições e as subidas das
        // características (Gunslinger Weapon Mastery, Gunslinging Legend; Guns & Gears pg. 105-108).
        const customUpgrades: Record<string, number> = {}
        for (const r of entry.rules ?? []) {
            if (r.key === 'MartialProficiency') customDefs.push(r)
            else if (r.key === 'ActiveEffectLike' && r.mode === 'upgrade' && !r.predicate && typeof r.path === 'string') {
                const slug = /^system\.proficiencies\.attacks\.([a-z-]+)\.rank$/.exec(r.path)?.[1]
                const v = typeof r.value === 'number' ? r.value : Number(r.value)
                if (slug && !['simple', 'martial', 'advanced', 'unarmed'].includes(slug) && Number.isFinite(v)) {
                    upgrade(slug, v as Rank)
                    customUpgrades[slug] = Math.max(customUpgrades[slug] ?? 0, v)
                }
            }
        }
        const handled = GROUP_FEATURES.some((g) => g.name.test(ref.name)) || SAVE_CHOICE_FEATURES.some((f) => f.name.test(ref.name)) || ownedRules.length > 0
        for (const note of handled ? [] : (entry.unsupported ?? []).filter((u) => u.startsWith('proficiency:') && !coveredByCustomUpgrade(u.slice(12), customUpgrades)
            && !(/^\s*alchemical bombs → /i.test(u.slice(12)) && customUpgrades['weapon-base-alchemical-bomb']))) {
            warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: 'class', message: effectMessage(entry.name, note.slice(13)) })
        }
        for (const rule of entry.rules ?? (entry.name === 'Shield Block' ? [SHIELD_BLOCK_GRANT] : [])) {
            const feat = grantedFeat(rule, rules, missingRefs)
            if (feat) awarded.push({ entry: feat, level: ref.level, source: entry.name })
            const action = grantedActionName(rule)?.toLowerCase()
            if (action && PREREQ_ACTIONS.has(action)) has.add(action)
        }
    }
    if (archetypeId === WAR_MAGE) {
        // Battlecry! pg. 68: familiaridade marcial acompanha a proficiência simples da classe.
        upgrade('martial', proficiency.attacks.simple ?? 0)
        if (level >= 11) for (const target of ['light', 'medium', 'unarmored']) upgrade(target, 2)
        const shieldBlock = rules.get('feat:feat-5212')
        if (shieldBlock) awarded.push({ entry: shieldBlock, level: 1, source: 'War Magic' })
        else warnings.push({ code: 'ENTRY_NOT_FOUND', level: 'warn', ref: CLASS_ARCHETYPE, message: tr('Shield Block ainda não foi carregado.', 'Shield Block has not loaded yet.') })
    }
    const grant = (id: string, at: number, source: string) => {
        const entry = rules.get(id)
        if (entry) awarded.push({ entry, level: at, source })
        else warnings.push({ code: 'ENTRY_NOT_FOUND', level: 'warn', ref: CLASS_ARCHETYPE, message: tr(`${source}: talento concedido fora das listas carregadas (${id}).`, `${source}: granted feat not in the loaded lists (${id}).`) })
    }
    // Rival Academies pg. 114: "You gain Advanced School Spell as a bonus feat at 8th level".
    if (archetypeId === RUNELORD) grant(ADVANCED_SCHOOL_SPELL, 8, 'Runelord')
    // Divine Mysteries pg. 288 (Esoterica): "you gain the Quick Identification skill feat".
    if (archetypeId === PALATINE_DETECTIVE) grant(QUICK_IDENTIFICATION, 1, 'Esoterica')
    // War of Immortals pg. 66: "You gain Diehard as a bonus feat".
    if (archetypeId === WARRIOR_OF_LEGEND) grant(DIEHARD, 1, 'Warrior of Legend')
    for (const id of subclassIds) for (const g of SUBCLASS_GRANTS[id] ?? []) if (g.level <= level) grant(g.id, g.level, g.source)
    // "If your deity's weapon is a simple weapon or an unarmed attack, you gain the Deadly Simplicity cleric feat" (Warpriest,
    // Player Core pg. 112; Battle Creed, Divine Mysteries pg. 272; Vindicator, War of Immortals pg. 64).
    const favored = favoredWeapons(state, rules)
    const simplicity = [...subclassIds].map((id) => SIMPLICITY_GRANTS[id]).find((g) => g?.className === cls?.name)
    // Ficha que já o anotou como talento concedido à mão não o ganha de novo.
    const simplicityNoted = Object.entries(state.choices).some(([key, c]) => key.startsWith('extra-') && 'id' in c && isDeadlySimplicity(c.id))
    if (simplicity && favored.length && !simplicityNoted) {
        const applies = simplicityApplies(favored, rules, simplicity.smallUnarmed)
        if (applies === 'yes') grant(DEADLY_SIMPLICITY, 1, simplicity.source)
        else if (applies === 'unknown') warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: 'class-deity', message: tr(
            `${simplicity.source}: confira se a arma favorecida (${favored.join(', ')}) dá Deadly Simplicity; se der, anote-o como talento concedido.`,
            `${simplicity.source}: check whether the favored weapon (${favored.join(', ')}) grants Deadly Simplicity; if so, add it as a granted feat.`) })
    }
    // A subclasse entra como concessão, com efeitos e escolhas filhas.
    if (spec?.drops) used.add(`class-choice:${spec.drops}`)
    const classChoices: Compiled['classChoices'] = [...classChoiceSlots(cls, ctx.classOptions ?? []).filter((slot) => slot.type !== spec?.drops), ...elementSlots(cls, state.choices, ctx.classOptions ?? []),
        ...runeSlots(state.choices, ctx.classOptions ?? [], !!variantFlags(state, ctx.mesaRules).freeArchetype, state.origin.heritage)].map((slot) => {
        const raw = state.choices[slot.key]
        const fixed = spec?.subclass?.startsWith(slot.type + ':') ? spec.subclass : undefined
        const saved = raw && 'id' in raw ? raw.id : undefined
        const chosen = fixed ?? saved
        if (fixed && saved && fixed !== saved) {
            warnings.push({ code: 'REPLACED_SUBCLASS', level: 'info', ref: CLASS_ARCHETYPE,
                message: tr('A subclasse anterior fica guardada enquanto o arquétipo de classe estiver ativo.', 'Your previous subclass is saved while the class archetype is active.') })
        }
        if (slot.level <= level) {
            used.add(slot.key)
            if (!chosen) pending.push({ key: slot.key, label: slot.label, level: slot.level, missing: 1 })
            const entry = chosen ? rules.get(chosen) ?? slot.options.find((o) => o.id === chosen) : undefined
            // A subclasse de um arquétipo de classe só vale com ele (instinto Bloodrager, Esoterica, escola Thassilonian).
            const owner = archetypeOfSubclass(chosen)
            if (owner && archetypeId !== owner) {
                const ownerName = rules.get(owner)?.name ?? owner
                warnings.push({ code: 'CLASS_ARCHETYPE_REQUIRED', level: 'warn', ref: CLASS_ARCHETYPE,
                    message: tr(`Escolha ${ownerName} na aba Classe para aplicar os ajustes desta escolha.`, `Choose ${ownerName} on the Class tab to apply this choice’s adjustments.`) })
            }
            if (entry) {
                awarded.push({ entry, level: slot.level, source: slot.label })
                has.add(entry.name.toLowerCase())
                // Shield (Battlecry! pg. 73): "You gain the Shield Block general feat".
                if (isShieldImplement(entry)) grant('feat:feat-5212', slot.level, 'Shield')
                // O nome do arquétipo de classe, que a dedicação e o Ranger Expertise citam ("Vindicator").
                if (SUBCLASS_DEDICATIONS[entry.id]) has.add(SUBCLASS_DEDICATIONS[entry.id].archetype.toLowerCase())
                for (const p of SUBCLASS_PROFICIENCIES[entry.id] ?? []) upgrade(p.target, p.rank)
                if (slot.type === 'doctrine') {
                    // Degraus da doutrina até o nível atual (Player Core pg. 112); sem dados derivados, avisa.
                    const steps = DOCTRINE_STEPS[entry.id] ?? entry.doctrine?.steps
                    if (steps?.length) {
                        for (const stepDef of steps) if (stepDef.level <= level) for (const p of stepDef.proficiencies) upgrade(p.target, p.rank)
                        for (const extra of DOCTRINE_SUPPLEMENT[entry.id] ?? []) {
                            if (extra.level <= level && has.has(extra.requires)) for (const p of extra.proficiencies) upgrade(p.target, p.rank)
                        }
                    } else {
                        warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: slot.key, message: tr(`Efeito não calculado: a progressão da doutrina ${entry.name} (salvaguardas e armas por nível).`, `Effect not calculated: the ${entry.name} doctrine progression (saves and weapons by level).`) })
                    }
                }
            }
        }
        return { ...slot, chosen, fixed: !!fixed }
    })
    // Vagas contadas do mesmo tipo (ikons, táticas…): a opção já escolhida numa sai das outras.
    for (const slot of classChoices) {
        if (!slot.counted) continue
        const others = new Set(classChoices.filter((o) => o.type === slot.type && o.key !== slot.key && o.chosen).map((o) => o.chosen))
        slot.options = slot.options.filter((o) => !others.has(o.id))
        if (slot.chosen && others.has(slot.chosen)) warnings.push({ code: 'DUPLICATE_FEAT', level: 'warn', ref: slot.key, message: tr(`${slot.label}: a mesma opção foi escolhida duas vezes.`, `${slot.label}: the same option was chosen twice.`) })
    }
    // Escolhas que o texto de uma característica pede (bênção do Champion, modificações do Inventor, método do Necromancer…).
    const features20 = c?.features ?? []
    const featureCtx = { cls, choices: state.choices, classChoices, rules, inventory: state.inventory }
    const featureChoices = featureChoicesOf(featureCtx)
    // Divine Access (Player Core 2 pg. 128): uma divindade com um dos domínios do mistério e até três magias dela.
    const accessFeature = cls?.name === 'Oracle' ? features20.find((f) => /^divine access$/i.test(f.name)) : undefined
    let accessSpells: string[] = []
    let accessDeity: RuleEntry | undefined
    if (accessFeature) {
        const raw = state.choices[DIVINE_ACCESS]
        const chosen = raw && 'id' in raw ? raw.id : undefined
        const mystery = classChoices.find((x) => x.type === 'mystery')?.chosen
        const domains = MYSTERY_DOMAINS[mystery?.split(':')[1] ?? ''] ?? []
        classChoices.push({ key: DIVINE_ACCESS, type: 'divine-access', level: accessFeature.level, label: 'Divine Access', options: [], chosen, domains, counted: true })
        if (accessFeature.level <= level) {
            used.add(DIVINE_ACCESS)
            accessDeity = rules.get(chosen)
            if (!chosen) pending.push({ key: DIVINE_ACCESS, label: 'Divine Access', level: accessFeature.level, missing: 1 })
            else if (accessDeity && domains.length && ![...(accessDeity.deity?.domains ?? []), ...(accessDeity.deity?.alternateDomains ?? [])].some((d) => domains.includes(d.toLowerCase()))) {
                warnings.push({ code: 'DIVINE_ACCESS', level: 'warn', ref: DIVINE_ACCESS, message: tr(
                    `Divine Access: ${accessDeity.name} não concede nenhum domínio do seu mistério (Player Core 2 pg. 128).`, `Divine Access: ${accessDeity.name} grants none of your mystery's domains (Player Core 2 pg. 128).`) })
            }
        }
        const picks = divineAccessChoices(rules.get(chosen), accessFeature.level, state.choices)
        featureChoices.push(...picks)
        accessSpells = picks.length ? picks.flatMap((p) => p.options.find((o) => o.value === p.chosen)?.name ?? []) : (accessDeity?.deity?.clericSpells ?? []).slice(0, DIVINE_ACCESS_SPELLS)
    }
    for (const choice of featureChoices) {
        // Opção que saiu da lista (a inovação ou o elemento mudou) não vale mais: a vaga reabre.
        const option = choice.options.find((o) => o.value === choice.chosen)
        if (!option) choice.chosen = undefined
        if (choice.level > level) continue
        used.add(choice.key)
        if (!option) { pending.push({ key: choice.key, label: choice.label, level: choice.level, missing: 1 }); continue }
        has.add(option.name.toLowerCase())
        const effect = FEATURE_EFFECTS[`${choice.key}=${option.value}`]
        for (const p of effect?.proficiencies ?? []) if (p.level <= level) upgrade(p.target, p.rank)
        if (effect?.feat) grant(effect.feat, choice.level, choice.label)
        const junction = choice.key.startsWith(JUNCTION_KEY) ? skillJunction(option.value) : undefined
        // O background pode já dar o mesmo talento.
        if (junction && !(background?.background?.feats ?? []).includes(junction.feat.name)) grant(junction.feat.id, choice.level, option.name)
    }
    // Mítico (War of Immortals pg. 77): o chamado vem quando o personagem ganha o poder mítico; no 12º, o talento mítico
    // extra é obrigatoriamente o de destino.
    const mythicOn = variantFlags(state, ctx.mesaRules).mythic
    if (mythicOn) {
        const callingLevel = state.options.mythic?.startLevel ?? 1
        const options = (ctx.classOptions ?? []).filter((o) => o.type === 'mythic-calling')
        const key = 'class-choice:mythic-calling'
        const raw = state.choices[key]
        const chosen = raw && 'id' in raw ? raw.id : undefined
        if (options.length) classChoices.push({ key, type: 'mythic-calling', level: callingLevel, label: tr('Chamado mítico', 'Mythic calling'), options, chosen })
        if (options.length && callingLevel <= level) {
            used.add(key)
            if (!chosen) pending.push({ key, label: tr('Chamado mítico', 'Mythic calling'), level: callingLevel, missing: 1 })
            const entry = chosen ? options.find((o) => o.id === chosen) : undefined
            if (entry) {
                awarded.push({ entry, level: callingLevel, source: tr('Chamado mítico', 'Mythic calling') })
                has.add(entry.name.toLowerCase())
            }
        }
        // O talento do 12º é conferido depois dos talentos (mythicDestinyWarnings).
        // Mythic Trials (War of Immortals Alternate Mythic Rules pg. 3): o poder mítico avança por provação, não por nível.
        if (ctx.mesaRules?.variants.mythic.progression === 'trials') {
            warnings.push({ code: 'VARIANT_UNSUPPORTED', level: 'warn', ref: 'mythic-calling', message: tr(
                'Progressão mítica por provações (War of Immortals Alternate Mythic Rules pg. 3): o Criador abre os talentos míticos por nível; deixe vazios os das provações que ainda não vieram.',
                'Mythic progression by trials (War of Immortals Alternate Mythic Rules pg. 3): the Builder opens mythic feats by level; leave empty the ones for trials not yet completed.') })
        }
    }
    // Path to Perfection (Monk): salvaguarda escolhida por nível.
    const saveChoices: Compiled['saveChoices'] = []
    for (const ref of c?.features ?? []) {
        const spec = SAVE_CHOICE_FEATURES.find((f) => f.name.test(ref.name))
        if (!spec) continue
        const key = `class-choice:save-${ref.level}`
        const raw = state.choices[key]
        const chosen = raw && 'value' in raw ? raw.value : undefined
        saveChoices.push({ key, level: ref.level, label: ref.name, rank: spec.rank, chosen })
        if (ref.level > level) continue
        used.add(key)
        if (!chosen) pending.push({ key, label: ref.name, level: ref.level, missing: 1 })
        else if (chosen === 'fortitude' || chosen === 'reflex' || chosen === 'will') upgrade(chosen, spec.rank)
    }
    // Pela posição: com a do 7º em branco, a segunda e a terceira iguais não são repetição.
    const picked = saveChoices.filter((s) => s.level <= level)
    if (picked[1]?.chosen && picked[0].chosen === picked[1].chosen) {
        warnings.push({ code: 'SAVE_CHOICE_REPEAT', level: 'warn', ref: picked[1].key, message: tr(`${picked[1].label}: escolha uma salvaguarda diferente da primeira (Player Core 2 pg. 114).`, `${picked[1].label}: choose a different save than the first (Player Core 2 pg. 114).`) })
    }
    if (picked[2]?.chosen && picked.slice(0, 2).every((s) => s.chosen && s.chosen !== picked[2].chosen)) {
        warnings.push({ code: 'SAVE_CHOICE_REPEAT', level: 'warn', ref: picked[2].key, message: tr(`${picked[2].label}: precisa ser uma das duas já escolhidas (Player Core 2 pg. 114).`, `${picked[2].label}: must be one of the two already chosen (Player Core 2 pg. 114).`) })
    }

    // Ancestralidade e herança passam pelo caminho dos talentos: efeitos (sentidos, deslocamentos) e escolhas filhas
    // (o talento geral do Versatile Human, a perícia do Skilled Human).
    for (const entry of [ancestry, heritage]) if (entry?.rules?.length) awarded.push({ entry, level: 1, source: entry.name })

    // Talento de perícia do background (Player Core pg. 84: "Each background … grants … a skill feat").
    const origin = background && backgroundGrants(background, state.choices, (ancestry?.ancestry?.senses ?? []).some((s) => /low-light/i.test(s)))
    if (origin) warnings.push(...origin.warnings)
    for (const name of background?.background?.feats ?? []) {
        const feat = rules.byName(name, 'feat')
        if (feat) awarded.push({ entry: feat, level: 1, source: background!.name, answered: origin?.answers.get(name.toLowerCase()) })
        else warnings.push({ code: 'ENTRY_NOT_FOUND', level: 'info', ref: 'background', message: tr(`Talento do background fora das listas carregadas: ${name}.`, `Background feat not in the loaded lists: ${name}.`) })
    }
    // Escolhas, talentos, sentidos e magias que o background dá por regra (`background.ts`).
    if (origin?.entry) awarded.push({ entry: origin.entry, level: 1, source: background!.name })

    // Perícias e idiomas.
    /** A perícia da escolha cujo valor é o caminho do rank (`skillPathFlag`), e as opções dela. */
    const chosenPathSkill = (entry: RuleEntry, key: string) => {
        const flag = skillPathFlag(entry)
        const raw = flag ? state.choices[`${key}/choice:${flag}`] : undefined
        const options = flag ? skillPathOptions(entry.rules!.find((r) => r.flag === flag)!) : []
        const skill = raw && 'value' in raw ? options.find((o) => raw.value === `system.skills.${o}.rank`) : undefined
        return skill ? { skill, options } : undefined
    }
    /** Perícias do eidolon; a do Dragon segue a tradição escolhida nele ou, em ficha antiga, em `traditionKey`. */
    const eidolonSkills = (entry: RuleEntry, traditionKey: string) => eidolonGrantedSkills(entry.id,
        { tradition: state.choices[traditionKey], ...state.companions.find((pet) => pet.kind === 'eidolon')?.choices }, entry.name)
    const subclassTrained = classChoices.filter((c) => c.level === 1 && c.chosen).flatMap((c) => {
        const entry = rules.get(c.chosen) ?? c.options.find((o) => o.id === c.chosen)
        if (c.type === 'eidolon' && entry) {
            return eidolonSkills(entry, 'spell-tradition').map((skill) => ({ ref: `skill:${skill}`, source: entry.name }))
        }
        const blood = bloodlineSkills(entry, state.choices)
        if (blood) return blood.map((skill) => ({ ref: `skill:${skill}`, source: entry!.name }))
        const fixed = subclassSkill(entry) ?? waySkill(entry, state.choices, `awarded:${entry?.aon.id}`) ?? mysterySkill(entry)
        if (fixed) return [{ ref: `skill:${fixed}`, source: entry!.name }]
        // Mastermind (Player Core pg. 166): "trained in Society and one of the following skills of your choice".
        const pathSkill = entry && chosenPathSkill(entry, `awarded:${entry.aon.id}`)
        return (pathSkill ? [{ ref: `skill:${pathSkill.skill}`, source: entry.name }] : []).concat((entry?.rules ?? []).flatMap((r) => {
            const path = typeof r.path === 'string' ? /^system\.skills\.([a-z]+)\.rank$/.exec(r.path) : null
            return r.key === 'ActiveEffectLike' && r.mode === 'upgrade' && r.value === 1 && path && subclassTrainingApplies(r.predicate, cls?.name)
                ? [{ ref: `skill:${path[1]}`, source: entry!.name }] : []
        }))
    })
    // Divindade do Cleric e do Champion (Player Core pg. 108; Player Core 2 pg. 86): a característica "Deity" do 1º nível
    // pede a divindade e treina a perícia dela, como o treino da subclasse (repetida vira outra perícia à escolha).
    const deityFeature = (cls?.class?.features ?? []).some((f) => f.level <= level && /^deity\b/i.test(f.name))
        || [...subclassIds].some((id) => DEITY_SUBCLASSES.has(id))
    const deity = rules.get(state.origin.deity)
    // Divindade da mesa (`custom:`): a perícia divina e a arma favorita vêm do que a ficha diz dela.
    const customDeity = state.origin.deity?.startsWith('custom:') ? state.origin.custom?.deity : undefined
    if (state.origin.deity && !deity && !customDeity) warnings.push({ code: 'ENTRY_NOT_FOUND', level: 'error', ref: 'class-deity', message: tr(`Divindade: não está no catálogo atual (${state.origin.deity}).`, `Deity: not in the current catalog (${state.origin.deity}).`) })
    if (deityFeature) {
        if (!state.origin.deity) pending.push({ key: 'class-deity', label: tr('Divindade', 'Deity'), level: 1, missing: 1 })
        // O Vindicator só troca Natureza por Religião (War of Immortals pg. 64): a perícia da divindade não vem.
        const divineSkill = !subclassIds.has(VINDICATION)
        if (divineSkill && deity?.deity?.skill) subclassTrained.push({ ref: `skill:${deity.deity.skill}`, source: deity.name })
        if (divineSkill && customDeity?.skill) subclassTrained.push({ ref: `skill:${customDeity.skill}`, source: customDeity.name })
        if (customDeity) warnings.push({ code: 'CUSTOM_DEITY', level: 'info', ref: 'class-deity', message: tr(
            `${customDeity.name}: divindade da mesa. O Criador usa a perícia divina e a arma favorita informadas; a fonte divina, a santificação e os domínios ficam por conta da mesa.`,
            `${customDeity.name}: table deity. The Builder uses the divine skill and favored weapon given; the divine font, sanctification and domains are up to the table.`) })
    }
    const sanctification = deity?.deity?.sanctification
    if (deity && state.origin.sanctification && !(sanctification?.options ?? []).includes(state.origin.sanctification)) {
        warnings.push({ code: 'SANCTIFICATION', level: 'warn', ref: 'class-deity', message: tr(`${deity.name} não permite essa santificação.`, `${deity.name} doesn't allow that sanctification.`) })
    }
    // "If you 'must be' holy or unholy, you gain the trait automatically" (Player Core 2 pg. 86). Divindade só no legado, sem
    // esse dado, ou da mesa: não se sabe (`undefined`).
    const sanctified = sanctifiedSoul(state.choices, level) ?? (!deity || (deity.remaster === false && !sanctification) ? undefined
        : sanctification?.required && sanctification.options.length === 1 ? sanctification.options[0]
        : state.origin.sanctification && sanctification?.options.includes(state.origin.sanctification) ? state.origin.sanctification : null)
    // Talentos por nível: slots da classe e das variantes, concessões e efeitos.
    const flags = variantFlags(state, ctx.mesaRules)
    // Variantes que a mesa liga e o motor não calcula (a tela de regras da mesa promete o aviso).
    for (const [key, name, source] of UNCALCULATED_VARIANTS) {
        if (!(state.options.variants?.[key] ?? ctx.mesaRules?.variants[key])) continue
        warnings.push({ code: 'VARIANT_UNSUPPORTED', level: 'warn', ref: 'mesa', message: tr(
            `${name} (${source}) está ligada, mas o Criador não a calcula: os números saem sem ela.`,
            `${name} (${source}) is on, but the Builder doesn't calculate it: numbers come out without it.`) })
    }
    const slots = featSlots(cls, flags, [...featureFeatSlots(featureCtx), ...(cls?.name === 'Fighter' ? flexibilitySlots(state.choices) : [])])
    // "You can select an impulse feat only if it matches one of your kinetic elements" (Rage of Elements pg. 13).
    if (cls?.name === 'Kineticist') for (const slot of slots) {
        const own = slot.kind === 'class' && !slot.trait ? elementsAt(classChoices, rules, slot.level) : []
        if (own.length) slot.kinetic = own
    }
    if (cls?.class?.features?.some((f) => f.id === STYLISH_TRICKS)) markStylishTricks(slots, subclassTrained.map((t) => t.ref.replace(/^skill:/, '')))
    const dedicationSlot = slots.find((s) => s.key === 'class-feat-2')
    if (dedicationSlot && spec) {
        dedicationSlot.requiredFeat = spec.dedication
        const pick = state.choices[dedicationSlot.key]
        if (level >= 2 && pick && (!('id' in pick) || pick.id !== spec.dedication)) {
            warnings.push({ code: 'CLASS_DEDICATION', level: 'warn', ref: dedicationSlot.key,
                message: tr('O arquétipo exige sua dedicação no talento de classe do nível 2.', 'This archetype requires its dedication in the 2nd-level class feat slot.') })
        }
        dedicationSlot.label = rules.get(spec.dedication)?.name ?? tr('Dedicação do arquétipo de classe', 'Class archetype dedication')
    } else if (dedicationSlot) {
        // Arquétipo de classe escolhido pela subclasse dele: a dedicação vai no talento de classe do 2º nível.
        const chosen = new Set(classChoices.map((c) => c.chosen).filter(Boolean))
        const required = Object.entries(SUBCLASS_DEDICATIONS).find(([sub]) => chosen.has(sub))?.[1]
        if (required) {
            const want = rules.get(required.dedication)?.id ?? required.dedication
            dedicationSlot.requiredFeat = want
            dedicationSlot.label = rules.get(want)?.name ?? dedicationSlot.label
            const pick = state.choices[dedicationSlot.key]
            if (level >= 2 && pick && (!('id' in pick) || (rules.get(pick.id)?.id ?? pick.id) !== want)) {
                warnings.push({ code: 'CLASS_DEDICATION', level: 'warn', ref: dedicationSlot.key, message: tr(
                    `${rules.get(want)?.name ?? 'A dedicação'} precisa ser o talento de classe do nível 2 (${required.source}).`,
                    `${rules.get(want)?.name ?? 'The dedication'} must be your 2nd-level class feat (${required.source}).`) })
            }
        }
    }
    // Slots de talento extras à mão ("Talento concedido"), com aviso.
    for (const [i, extra] of (state.manual.extraFeatSlots ?? []).entries()) {
        slots.push({ key: `extra-${extra.kind}-feat-${extra.level}-${i + 1}`, kind: extra.kind, level: extra.level, label: tr('Talento concedido (ajuste)', 'Granted feat (adjustment)') })
        if (extra.level <= level) warnings.push({ code: 'MANUAL_FEAT_SLOT', level: 'info', ref: 'manual', message: tr(`Slot de talento extra à mão no nível ${extra.level}.`, `Extra feat slot by hand at level ${extra.level}.`) }) // i18n-ok: código do aviso
    }
    // Implement Initiate (Dark Archive Remastered pg. 49) dá o benefício de iniciado do implemento da dedicação.
    const initiateSlot = slots.find((s) => { const c = state.choices[s.key]; return s.level <= level && c && 'id' in c && c.id === IMPLEMENT_INITIATE })
    const initiate = initiateSlot && dedicationImplement(state.choices, rules)
    if (initiateSlot && isShieldImplement(initiate)) grant('feat:feat-5212', initiateSlot.level, 'Implement Initiate')
    const ownImplements = [...classChoices.filter((x) => x.type === 'implement' && x.level <= level).flatMap((x) => rules.get(x.chosen)?.name ?? []), ...(initiate ? [initiate.name] : [])]
    // Treinos fixos ou à escolha dos talentos escolhidos ("ActiveEffectLike upgrade system.skills.X.rank 1"), no nível do slot.
    // A herança e a ancestralidade entram também (Artisan Android, Ancestry Guide pg. 71: "trained in Crafting (or another
    // skill if you're already trained in Crafting)"), com a chave delas para as escolhas.
    // A dedicação do Eldritch Trickster vem no 1º nível, sem vaga de talento (Advanced Player's Guide pg. 134).
    const featKeys = [...(subclassIds.has(ELDRITCH_TRICKSTER) ? [{ key: TRICKSTER_DEDICATION, level: 1 }] : []), ...slots]
    const sources = [
        ...[['heritage', heritage], ['ancestry', ancestry]].flatMap(([key, e]) => (e && typeof e !== 'string' ? [{ key: key as string, level: 1, entry: e as RuleEntry }] : [])),
        ...(origin?.entry ? [{ key: `awarded:${origin.entry.aon.id}`, level: 1, entry: origin.entry }] : []),
        // O mistério da classe: a perícia dele já está nos treinos da classe (`subclassTrained`); aqui, só o Lore à escolha.
        ...classChoices.flatMap((c) => (c.type === 'mystery' && c.chosen ? [{ key: `awarded:${rules.get(c.chosen)?.aon.id}`, level: c.level, entry: rules.get(c.chosen) }] : [])),
        // Epíteto raiz do Exemplar: "If you are already trained in the granted skill, you become trained in a different skill" (War of Immortals pg. 28).
        ...classChoices.flatMap((c) => (c.type === 'epithet' && c.chosen ? [{ key: `awarded:${rules.get(c.chosen)?.aon.id}`, level: c.level, entry: rules.get(c.chosen) }] : [])),
        ...featKeys.map(({ key, level: at }) => { const c = state.choices[key]; return { key, level: at, entry: c && 'id' in c ? rules.get(c.id) : undefined } }),
        // A ordem que a Druid Dedication escolhe (filha do slot) treina a perícia dela. A de Order Explorer não: "You don't
        // gain any of the other benefits of the order you chose" (Player Core pg. 129). A linhagem também só treina pela Sorcerer
        // Dedication: o Crossblooded Evolution dá apenas a blood magic.
        ...featKeys.flatMap(({ key, level: at }) => Object.entries(state.choices).flatMap(([k, c]) => {
            const e = k.startsWith(`${key}/choice:`) && 'id' in c ? rules.get(c.id) : undefined
            const parent = state.choices[k.slice(0, k.lastIndexOf('/choice:'))]
            const dedication = parent && 'id' in parent && rules.get(parent.id)?.traits?.some((t) => /^dedication$/i.test(t))
            if (isOfficerTraining(e?.aon?.id)) return [{ key: k, level: at, entry: e }]
            // A dedicação que outro talento concede à escolha (Multitalented, Player Core pg. 65) treina como na vaga própria.
            if (e?.traits?.some((t) => /^dedication$/i.test(t))) return [{ key: k, level: at, entry: e }]
            return e && dedication && !SUBCLASS_DEDICATIONS[e.id] && (e.type === 'eidolon' || subclassSkill(e) || patronSkill(e) || mysterySkill(e) || waySkill(e, state.choices, k) || bloodlineSkills(e, state.choices, key)) ? [{ key: k, level: at, entry: e }] : []
        })),
    ]
    const featTrained = sources.flatMap(({ key, level: at, entry }): FeatTraining[] => {
        if (at > level || !entry) return []
        // "Occultism and one Lore skill of your choice" (mistério Lore, Player Core 2 pg. 137), na classe e na Oracle Dedication.
        if (isOfficerTraining(entry.aon?.id)) return officerTraining(entry.aon?.id, key, at, entry.name, (flag) => { const c = state.choices[`${key}/choice:${flag}`]; return c && 'value' in c ? c.value : undefined })
        const mystery = mysterySkill(entry)
        if (mystery) return [...(cls?.name === 'Oracle' ? [] : [{ ref: `skill:${mystery}`, level: at, source: entry.name, swapKey: `${key}/choice:swap-${mystery}` }]),
            ...(mysteryLore(entry) ? [{ ref: '', level: at, source: tr('Mistério Lore', 'Lore mystery'), loreKey: `${key}/choice:lore` }] : [])]
        // Additional Lore (Player Core pg. 252): um Lore à escolha, com aumentos próprios no 3º, 7º e 15º (FEAT_LORES).
        const featLore = entry ? featLoreGrant(entry) : undefined
        if (featLore) return [{ ref: '', level: at, source: entry!.name, loreKey: `${key}/choice:lore`, increases: featLore.increases }]
        // "You become trained in the bloodline's two skills; for each of these skills in which you were already trained, you
        // become trained in a skill of your choice" (Sorcerer Dedication, Player Core 2 pg. 181).
        const blood = bloodlineSkills(entry, state.choices, key.split('/')[0])
        if (blood) return blood.map((skill) => ({ ref: `skill:${skill}`, level: at, source: entry.name, swapKey: `${key}/choice:swap-${skill}` }))
        // "You become trained in your eidolon's listed skills. For each … already trained in, you become trained in a different
        // skill of your choice" (Summoner Dedication, Impossible Magic pg. 91).
        if (entry.type === 'eidolon') return eidolonSkills(entry, 'spell-tradition-summoner').map((skill) => ({ ref: `skill:${skill}`, level: at, source: entry.name, swapKey: `${key}/choice:swap-${skill}` }))
        // Caminho na Gunslinger Dedication: "if you were already trained in this skill, you become trained in a skill of your choice".
        const order = subclassSkill(entry) ?? patronSkill(entry) ?? waySkill(entry, state.choices, key)
        if (order) return [{ ref: `skill:${order}`, level: at, source: entry.name, swapKey: `${key}/choice:swap-${order}` }]
        if (SKILL_MASTERY.has(entry.aon?.id)) return [{ ref: '', level: at, source: entry.name, mastery: key,
            ...(entry.aon?.id === MAGICAL_KNOWLEDGE ? { masteryOptions: THAUMATURGE_SKILLS.map((s) => `skill:${s}`) } : {}) }]
        const path = chosenPathSkill(entry, key)
        const rogue = entry.aon?.id === 'feat-5092'
        if (path || rogue) {
            // Rogue Dedication (Player Core pg. 221): "trained in Stealth or Thievery plus one skill of your choice; if you are
            // already trained in both …, you become trained in an additional skill". Gildedsoul (Rage of Elements pg. 52), igual.
            const swaps = rogue || entry.aon?.id === 'feat-4325'
            return [...(path ? [{ ref: `skill:${path.skill}`, level: at, source: entry.name,
                ...(swaps ? { swapKey: `${key}/choice:swap-${path.skill}`, oneOf: path.options.map((o) => `skill:${o}`) } : {}) }] : []),
            ...(rogue ? [{ ref: '', level: at, source: entry.name, swapKey: `${key}/choice:swap-any`, free: true }] : [])]
        }
        const deitySkill = DEITY_DEDICATIONS.has(entry.id) ? deity?.deity?.skill ?? customDeity?.skill : undefined
        const fromDeity: FeatTraining[] = deitySkill ? [{ ref: `skill:${deitySkill}`, level: at, source: entry.name, swapKey: `${key}/choice:swap-${deitySkill}` }] : []
        const perfection = entry.id === STUDENT_OF_PERFECTION
        if (perfection) fromDeity.push({ ref: 'lore:warfare', level: at, source: entry.name, expertIfTrained: true })
        return fromDeity.concat(rulesOf(entry, level, { choices: state.choices, slot: key }).flatMap((r): FeatTraining[] => {
            if (r.key !== 'ActiveEffectLike' || r.mode !== 'upgrade' || r.predicate || r.situational || typeof r.path !== 'string') return []
            // "Trained in that skill, or expert if you were already trained" (Hedge Mage, Impossible Magic pg. 94): o rank vem
            // da mesma escolha ({ skill, rank }).
            const paired = /^system\.skills\.\{item\|flags\.system\.rulesSelections\.([A-Za-z]+)\.skill\}\.rank$/.exec(r.path)?.[1]
            if (paired && r.value === `{item|flags.system.rulesSelections.${paired}.rank}`) {
                const picked = state.choices[`${key}/choice:${paired}`]
                return picked && 'value' in picked ? [{ ref: `skill:${picked.value}`, level: at, source: entry!.name, expertIfTrained: true }] : []
            }
            // "You become an expert in Medicine" (Medic Dedication) e a subida por nível (Skilled Human, Acrobat Dedication) entram na
            // ordem dos níveis: aplicados só no fim, o aumento seguinte na mesma perícia repetiria o rank e se perderia.
            const steps = Array.from({ length: level - at + 1 }, (_, i) => ({ level: at + i, rank: numeric(r.value, at + i) ?? 0 }))
                .filter((x, i, all) => x.rank > (all[i - 1]?.rank ?? 0))
            if (r.value !== 1 && steps.length) {
                const flag = /^system\.skills\.\{item\|flags\.system\.rulesSelections\.([A-Za-z]+)\}\.rank$/.exec(r.path)?.[1]
                const picked = flag ? state.choices[`${key}/choice:${flag}`] : undefined
                const skill = /^system\.skills\.([a-z]+)\.rank$/.exec(r.path)?.[1] ?? (picked && 'value' in picked ? picked.value : undefined)
                return skill && SKILL_KEYS.includes(skill as SkillKey)
                    ? steps.map((x) => ({ ref: `skill:${skill}`, level: x.level, source: entry!.name, ...(x.rank > 1 ? { raiseTo: x.rank as Rank } : {}) })) : []
            }
            if (r.value !== 1) return []
            const lore = /^system\.skills\.([a-z-]+)-lore\.rank$/.exec(r.path)?.[1]
            if (lore) return [{ ref: `lore:${lore}`, level: at, source: entry!.name, ...(entry!.id === RED_MANTIS ? { expertIfTrained: true } : {}) }]
            const fixed = /^system\.skills\.([a-z]+)\.rank$/.exec(r.path)?.[1]
            const flag = /^system\.skills\.\{item\|flags\.system\.rulesSelections\.([A-Za-z]+)\}\.rank$/.exec(r.path)?.[1]
            const picked = flag ? state.choices[`${key}/choice:${flag}`] : undefined
            const skill = fixed ?? (picked && 'value' in picked ? picked.value : undefined)
            // Dedicação: "if you were already trained in X, you instead become trained in a skill of your choice"
            // (Wizard, Druid e Fighter Dedication, Player Core pp. 219, 216 e 217; Psychic, Dark Archive Remastered).
            const dedication = (entry!.traits ?? []).some((t) => t.toLowerCase() === 'dedication') || entry!.type === 'heritage' || entry!.type === 'ancestry' || entry!.type === 'epithet' || entry!.type === 'background'
            return skill ? [{ ref: `skill:${skill}`, level: at, source: entry!.name, ...(perfection || entry!.id === RED_MANTIS ? { expertIfTrained: true } : dedication ? { swapKey: `${key}/choice:swap-${skill}` } : {}) }] : []
        }))
    })
    // Junção de perícia (Rage of Elements pg. 13): "makes you trained in the listed skill and grants you the listed skill feat. If
    // you were already trained in the listed skill, you instead become trained in a skill of your choice".
    for (const choice of featureChoices) {
        const junction = choice.level <= level && choice.key.startsWith(JUNCTION_KEY) ? skillJunction(choice.chosen) : undefined
        if (junction) featTrained.push({ ref: `skill:${junction.skill}`, level: choice.level, source: `Skill Junction: ${junction.element}`, swapKey: `${choice.key}/choice:swap-${junction.skill}` })
    }
    const deityDedication = sources.find((x) => x.level <= level && x.entry && DEITY_DEDICATIONS.has(x.entry.id))
    if (deityDedication && !deityFeature && !state.origin.deity) {
        pending.push({ key: 'deity', label: tr(`Divindade (${deityDedication.entry!.name})`, `Deity (${deityDedication.entry!.name})`), level: deityDedication.level, missing: 1 })
    }
    const skills = compileSkills(state, background, cls, attrs.intAt1, attrs.intGains, cls?.class?.skillIncreaseLevels ?? [], pending, warnings, archetypeId, subclassTrained, featTrained)
    for (const s of skills.slots) used.add(s.key)
    // Esoteric Lore (Dark Archive Remastered pg. 31): sobe sozinho até o teto do nível, então nenhum aumento cabe nele.
    if (cls?.name === 'Thaumaturge') {
        const rank = esotericLoreRank(level)
        skills.result.lores = [...skills.result.lores.filter((l) => l.key !== ESOTERIC_LORE), { key: ESOTERIC_LORE, name: 'Esoteric', rank, attribute: 'cha' }]
        for (const s of skills.slots) if (s.kind === 'increase') s.blocked = [...(s.blocked ?? []), ESOTERIC_LORE]
    }
    // Undead Lore (Impossible Magic pg. 27): também sobe sozinho até o teto de cada nível.
    if (cls?.name === 'Necromancer') {
        skills.result.lores = [...skills.result.lores.filter((l) => l.key !== UNDEAD_LORE), { key: UNDEAD_LORE, name: 'Undead', rank: undeadLoreRank(level) }]
        for (const s of skills.slots) if (s.kind === 'increase') s.blocked = [...(s.blocked ?? []), UNDEAD_LORE]
    }

    // A herança versátil traz o traço da ancestralidade de origem (Aiuvarin: elfo) e o Adopted Ancestry, o da adotada:
    // os talentos delas cabem na vaga de ancestralidade (Player Core pp. 82–83 e 252).
    const ancestryTraits = [ancestry?.name, ...(heritage && !heritage.heritage?.ancestry ? [heritage.name, versatileParent(heritage.name)] : []),
        ...adoptedAncestries(state, (id) => { const e = rules.get(id); return e?.type === 'ancestry' ? e : undefined })].filter((t): t is string => !!t)
    const instinct = cls?.name === 'Barbarian' ? rules.get(classChoices.find((x) => x.key === INSTINCT_KEY)?.chosen) : undefined
    // Fonte, santificação e arma da divindade, para os pré-requisitos (Player Core pg. 108–109). A santificação obrigatória
    // e única vale sem escolha para quem segue a divindade como clérigo ou campeão.
    const cultContext = (): PrereqContext['cult'] => {
        const data = deity?.deity
        const sanctions = data ? sanctification?.options ?? [] : undefined
        const forced = sanctification?.required && sanctification.options.length === 1
            && (deityFeature || has.has('cleric dedication') || has.has('champion dedication')) ? sanctification.options[0] : undefined
        const chosenFont = state.choices['class-divine-font']
        const pickedFont = chosenFont && 'value' in chosenFont ? chosenFont.value : undefined
        // Divindade da mesa não tem dados de culto: vale a fonte que o jogador escolheu.
        const font = !has.has('divine font') ? undefined : !data?.font ? (customDeity ? pickedFont : undefined) : data.font.length === 1 ? data.font[0]
            : pickedFont && data.font.includes(pickedFont) ? pickedFont : undefined
        const simple = favored.length ? simplicityApplies(favored, rules) : 'unknown'
        const ranks = favored.map((w) => proficiency.attacks[favoredCategory(w, rules)?.category as 'simple'] ?? 0)
        return {
            sanctions, sanctification: forced ?? (state.origin.sanctification && sanctions?.includes(state.origin.sanctification) ? state.origin.sanctification : deadSanctification(has)),
            fonts: data?.font, font: font === 'heal' || font === 'harm' ? font : undefined,
            simpleWeapon: simple === 'unknown' ? undefined : simple === 'yes',
            weaponRank: favored.length ? Math.max(deityWeaponRank, ...ranks) as Rank : undefined,
            skill: (data?.skill ?? customDeity?.skill) as SkillKey | undefined,
        }
    }
    // Causa da classe ou da Champion Dedication ("Choose a cause as you would if you were a champion", Player Core 2 pg. 177).
    const causeSlot = [...classChoices.filter((x) => x.type === 'cause' && x.chosen).map((x) => ({ key: x.key, id: x.chosen! })),
        ...Object.entries(state.choices).flatMap(([key, v]) => (/^(?:class|archetype|extra-\w+)-feat-\d+(?:-\d+)?\/choice:cause$/.test(key) && 'id' in v ? [{ key, id: v.id }] : []))][0]
    const cause = causeSlot ? rules.get(causeSlot.id) : undefined
    // "Some causes are limited to certain sanctifications" (Player Core 2 pg. 86): o traço Holy ou Unholy da causa.
    const causeNeeds = (cause?.traits ?? []).map((t) => t.toLowerCase()).find((t) => t === 'holy' || t === 'unholy')
    if (causeNeeds && sanctified !== undefined && sanctified !== causeNeeds) {
        const allowed = !sanctification || sanctification.options.includes(causeNeeds as 'holy')
        warnings.push({ code: 'CAUSE_SANCTIFICATION', level: 'warn', ref: causeSlot!.key, message: allowed && sanctification
            ? tr(`${cause!.name} exige a santificação ${causeNeeds}: escolha-a junto da divindade.`, `${cause!.name} requires ${causeNeeds} sanctification: choose it with your deity.`)
            // Santificado sem divindade (Sanctified Soul do Exemplar, War of Immortals pg. 35).
            : !deity ? tr(`${cause!.name} exige a santificação ${causeNeeds}, e a sua é outra.`, `${cause!.name} requires ${causeNeeds} sanctification, and yours is different.`)
            : tr(`${cause!.name} exige a santificação ${causeNeeds}, que ${deity!.name} não dá.`, `${cause!.name} requires ${causeNeeds} sanctification, which ${deity!.name} doesn't grant.`) })
    }
    // The Hallowed Dead e The Unholy Dead (Impossible Magic pg. 32) dão o traço sem divindade.
    const holiness = () => sanctified ?? deadSanctification(has) ?? sanctified
    const prereqContext = (): PrereqContext => ({
            cult: cultContext(),
            level, className: cls?.name, ancestryName: ancestry?.name, heritageName: heritage?.name, has,
            known: (name) => !!rules.byName(name, 'feat') || !!rules.byName(name, 'epithet') || [...(c?.features ?? []), ...(baseClass?.class?.features ?? [])].some((f) => f.name.toLowerCase() === name),
            renamed: (name) => rules.named(name).flatMap((e) => (e.type === 'feat' ? [e.name.toLowerCase()] : [])),
            // Chirurgeon (Player Core 2 pg. 61): "You can use your proficiency rank in Crafting for anything that requires a
            // proficiency rank in Medicine (such as prerequisites)".
            skillRank: (s) => (s === 'medicine' && subclassIds.has(CHIRURGEON) ? Math.max(skills.result.rank.medicine, skills.result.rank.crafting) as Rank : skills.result.rank[s]), loreRank: (l) => skills.result.lores.find((x) => x.key === `lore:${l.replace(/\s+/g, '-')}`)?.rank ?? 0,
            stat: { perception: proficiency.perception, fortitude: proficiency.fortitude, reflex: proficiency.reflex, will: proficiency.will },
            implements: ownImplements,
            ...(cls?.name === 'Animist' ? { apparitionLores: attunedLores(state, rules.get) } : {}),
            attribute: mod, deity: state.origin.deity, instinct: instinct?.name.toLowerCase(), classHp: c?.hp,
            ...(holiness() !== undefined ? { sanctification: holiness() } : {}),
            ...(cause ? { cause: [cause.name, ...(cause.legacyNames ?? [])].map((n) => n.toLowerCase()) } : {}),
        })
    const feats = compileFeats(state, slots, rules, { level, className: cls?.name, ancestryTraits, awarded, has, archetypes: [...subclassIds].flatMap((id) => SUBCLASS_DEDICATIONS[id]?.archetype ?? []), missing: missingRefs,
        con: mod.con, skillRank: (s) => skills.result.rank[s] ?? 0 }, warnings)
    // Field Discovery do Toxicologist (Player Core 2 pg. 62): "poison resistance equal to half your level".
    const antidote = `poison ${Math.floor(level / 2)}`
    if (subclassIds.has(TOXICOLOGIST) && level >= 5 && !feats.mods.resistances.includes(antidote)) feats.mods.resistances.push(antidote)
    if (flags.mythic) mythicDestinyWarnings(state, feats.taken, level, warnings)
    // Dedicação de arquétipo de classe (traço Class): é o talento de classe do 2º nível, e só um arquétipo de classe
    // (Core Rulebook pg. 219: "you must take that archetype's dedication feat at 2nd level"; "never have more than one").
    const classDedications = feats.taken.filter((t) => t.kind !== 'granted' && ['class', 'dedication', 'archetype'].every((x) => (t.entry.traits ?? []).some((y) => y.toLowerCase() === x)))
    for (const t of classDedications.filter((t) => t.slot !== 'class-feat-2')) {
        warnings.push({ code: 'CLASS_ARCHETYPE_SLOT', level: 'warn', ref: t.slot, message: tr(
            `${t.entry.name}: dedicação de arquétipo de classe, vai no talento de classe do nível 2 (Core Rulebook pg. 219).`,
            `${t.entry.name}: class archetype dedication, it goes in the 2nd-level class feat (Core Rulebook pg. 219).`) })
    }
    for (const t of classDedications.filter((t) => !Object.values(CLASS_ARCHETYPES).some((a) => a.dedication === t.entry.id) && !MODELED_SUBCLASS_DEDICATIONS.has(t.entry.id))) {
        warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: t.slot, message: tr(
            `${t.entry.name}: o arquétipo de classe troca características da classe que o Criador não aplica; confira a página do arquétipo.`,
            `${t.entry.name}: the class archetype changes class features the Builder doesn't apply; check the archetype's page.`) })
    }
    if (new Set(classDedications.map((t) => t.entry.name)).size > 1) {
        warnings.push({ code: 'CLASS_ARCHETYPE_SLOT', level: 'warn', ref: classDedications[1].slot, message: tr(
            'Só um arquétipo de classe por personagem (Core Rulebook pg. 219).', 'Only one class archetype per character (Core Rulebook pg. 219).') })
    }
    for (const t of feats.taken) {
        const required = Object.entries(CLASS_ARCHETYPES).find(([, a]) => a.dedication === t.entry.id)
        if (required && archetypeId !== required[0]) {
            warnings.push({ code: 'CLASS_ARCHETYPE_REQUIRED', level: 'warn', ref: CLASS_ARCHETYPE,
                message: tr(`${t.entry.name} exige o arquétipo correspondente desde o nível 1.`, `${t.entry.name} requires its class archetype from 1st level.`) })
        }
    }
    for (const slot of slots) {
        if (slot.level > level) continue
        used.add(slot.key)
        const choice = state.choices[slot.key]
        if (!choice) pending.push({ key: slot.key, label: slot.label, level: slot.level, missing: 1 })
    }
    // Antecedente que nomeia uma arma (Student of Archery, Spore War Player's Guide pg. 14: "Choose a ranged weapon…
    // if your choice is a martial weapon, you treat it as a simple weapon"): a escolha é do antecedente, fora dos talentos.
    for (const rule of background?.rules ?? []) {
        const spec = rule.choices as { filter?: unknown; itemType?: unknown; slugsAsValues?: unknown } | undefined
        if (rule.key !== 'ChoiceSet' || typeof rule.flag !== 'string' || spec?.itemType !== 'weapon' || spec.slugsAsValues !== true || !Array.isArray(spec.filter)) continue
        const key = `background/choice:${rule.flag}`
        const raw = state.choices[key]
        feats.children.push({ key, parent: 'background', label: `${background!.name}: ${tr('arma', 'weapon')}`, level: 1, kind: 'item', grants: false,
            itemFilter: { itemType: 'weapon', terms: spec.filter }, chosen: raw && 'id' in raw ? raw.id : undefined })
    }
    for (const child of feats.children) {
        used.add(child.key)
        if (!child.chosen) pending.push({ key: child.key, label: child.label, level: child.level, missing: 1 })
        if (child.kind !== 'item' || !child.chosen || !child.itemFilter || child.level > level) continue
        // A arma ou o escudo da ikon (War of Immortals pg. 28: "a special item provided or created by your divinity") e
        // da Verdant Weapon entra no inventário como ganho; fora do filtro, avisa (a mesa decide).
        const item = rules.get(child.chosen)
        if (item && !itemMatches(item, child.itemFilter)) {
            warnings.push({ code: 'ITEM_CHOICE_FILTER', level: 'warn', ref: child.key, message: tr(
                `${child.label}: ${item.name} não está entre as opções da regra.`, `${child.label}: ${item.name} is not among the rule's options.`) })
        }
        // Shield (Battlecry! pg. 73): "You can choose only shields with a Bulk of 1 or less as an implement".
        const forImplement = feats.taken.some((t) => t.slot === child.parent && isShieldImplement(t.entry))
        if (item && forImplement && item.type === 'shield' && (Number(item.item?.bulk) || 0) > 1) {
            warnings.push({ code: 'ITEM_CHOICE_FILTER', level: 'warn', ref: child.key, message: tr(
                `${child.label}: ${item.name} tem Volume ${item.item?.bulk}; o implemento Shield só aceita escudo de Volume 1 ou menor (Battlecry! pg. 73).`,
                `${child.label}: ${item.name} has Bulk ${item.item?.bulk}; the Shield implement only takes shields of Bulk 1 or less (Battlecry! pg. 73).`) })
        }
        if (child.grants && !state.inventory.some((i) => i.key === grantInventoryKey(child.key))) {
            warnings.push({ code: 'ITEM_CHOICE_MISSING', level: 'info', ref: child.key, message: tr(
                `${child.label}: o item escolhido não está no Equipamento; escolha-o de novo para adicioná-lo.`,
                `${child.label}: the chosen item is not in Equipment; choose it again to add it.`) })
        }
    }
    // Item concedido cuja escolha saiu (outra origem, outra ikon): continua no inventário, mas não é mais da regra.
    const grantKeys = new Set(feats.children.filter((c) => c.kind === 'item' && c.grants && c.chosen).map((c) => grantInventoryKey(c.key)))
    if (featureChoices.some((f) => f.key === SUIT_KEY && f.chosen)) grantKeys.add(SUIT_ROW)
    for (const inv of state.inventory) {
        if (!inv.key.startsWith('grant:') || grantKeys.has(inv.key)) continue
        const name = inv.customName ?? rules.get(inv.item)?.name ?? inv.item
        warnings.push({ code: 'ITEM_CHOICE_ORPHAN', level: 'info', ref: inv.key, message: tr(
            `${name} foi concedido por uma escolha que não existe mais; apague-o no Equipamento se não for ficar.`,
            `${name} was granted by a choice that no longer exists; delete it in Equipment if it should go.`) })
    }
    if (cls?.name === 'Wizard') for (const n of wizardNotes(feats.taken.filter((t) => !t.limited).map((t) => ({ entry: t.entry, ref: t.slot })), level)) {
        warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ...n })
    }
    for (const n of sorcererNotes(feats.taken.map((t) => ({ entry: t.entry, ref: t.slot })), subclassIds)) warnings.push({ level: 'info', ...n })
    if (archetypeId === RUNELORD) {
        warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: CLASS_ARCHETYPE, message: tr(
            'Runelord: o vínculo arcano é uma polearm ou spear, e a personal rune (cajado com as magias do pecado) não entra nas magias; anote à parte.',
            'Runelord: your arcane bond is a polearm or spear, and the personal rune (a staff with your sin spells) is not in the spell lists; note it separately.') })
    }
    if (archetypeId === BLOODRAGER) {
        warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: CLASS_ARCHETYPE, message: tr(
            'Aplique na mesa os efeitos de fúria e de Harvest Blood que dependem do alvo.',
            'Apply the target-dependent rage and Harvest Blood effects at the table.') })
    }
    if (featureOwned.length) {
        const slugs = new Set([...has, ...feats.taken.map((t) => t.entry.name.toLowerCase())].map(slugOf))
        // Quem tem magia de warden por um talento legado conta como quem tem Initiate Warden ("if you have warden spells").
        if (feats.taken.some((t) => grantOf(t.entry.aon?.id ?? '')?.initial?.some(isWardenSpell))) slugs.add('initiate-warden')
        for (const o of featureOwned) {
            const target = rankTarget(o.path)
            const value = typeof o.value === 'number' ? o.value : Number(o.value)
            if (target && Number.isFinite(value) && ownedPredicate(o.predicate, slugs)) upgrade(target, value as Rank)
        }
    }
    for (const [key, rank] of armorTraining(feats.taken.map((t) => ({ aon: t.entry.aon?.id, level: t.level })), proficiency.defenses, level)) upgrade(key, rank)
    // Ranks concedidos por talentos e características (o maior vence).
    for (const [target, rank] of Object.entries({ ...extraRanks, ...feats.mods.ranks })) {
        const best = Math.max(rank, extraRanks[target] ?? 0, feats.mods.ranks[target] ?? 0) as Rank
        if (target.startsWith('skill:')) {
            const k = target.slice(6) as keyof typeof skills.result.rank
            if (k in skills.result.rank && skills.result.rank[k] < best) skills.result.rank[k] = best
        } else if (target.startsWith('lore:')) {
            const lore = skills.result.lores.find((l) => l.key === target)
            if (lore) lore.rank = Math.max(lore.rank, best) as Rank
            else skills.result.lores.push({ key: target, name: target.slice(5).split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' '), rank: best })
        } else if (target.startsWith('attack:')) upgrade(target.slice(7), best)
        else if (target.startsWith('defense:')) upgrade(target.slice(8), best)
        else upgrade(target, best)
    }
    // Perfection's Path (Player Core 2 pg. 179): a salvaguarda escolhida, em que já se é perito, vai a mestre.
    for (const t of feats.taken) if (t.entry.id === PERFECTIONS_PATH && t.level <= level) {
        const raw = Object.entries(state.choices).find(([k]) => k.startsWith(`${t.slot}/choice:`))?.[1]
        const save = raw && 'value' in raw ? (['fortitude', 'reflex', 'will'] as const).find((s) => s === raw.value) : undefined
        if (!save) continue
        if (proficiency[save] >= 2) upgrade(save, 3)
        else warnings.push({ code: 'SAVE_NOT_EXPERT', level: 'warn', ref: t.slot, message: tr("Perfection's Path: escolha uma salvaguarda em que você já é perito (Player Core 2 pg. 179).",
            "Perfection's Path: choose a saving throw in which you're already an expert (Player Core 2 pg. 179).") })
    }
    if (subclassIds.has(AVENGER) && cls?.name === 'Rogue') {
        // War of Immortals pg. 58: "When you gain light armor expertise, you also gain expert proficiency in medium armor"
        // (e mestre com a maestria); a arma favorecida é treinada e sobe com as armas simples e marciais.
        upgrade('medium', proficiency.defenses.light ?? 0)
        upgrade('deity-weapon', Math.max(1, proficiency.attacks.simple ?? 0, proficiency.attacks.martial ?? 0) as Rank)
    }
    // War of Immortals pg. 66: "The armor expertise and armor mastery class features only improve your proficiency rank for
    // light armor, medium armor, and unarmored defense."
    if (archetypeId === WARRIOR_OF_LEGEND) proficiency.defenses.heavy = 0
    if (subclassIds.has(VINDICATION) && cls?.name === 'Ranger') {
        // War of Immortals pg. 64: "You are trained in your deity's favored weapon … If your deity's favored weapon is an
        // advanced weapon, your proficiency with it is equal to your proficiency with martial weapons."
        upgrade('deity-weapon', Math.max(1, proficiency.attacks.martial ?? 0) as Rank)
    }
    // Rank que acompanha outro (Warpriest's Armor, Player Core pg. 116; Harbinger's Protection, Divine Mysteries pg. 274):
    // por último, com as graduações já fechadas.
    for (const { target, from } of feats.mods.rankRefs) {
        const best = Math.max(0, ...from.map((f) => (f.startsWith('attack:') ? proficiency.attacks[f.slice(7) as 'unarmed'] : proficiency.defenses[f.slice(8) as 'medium']) ?? 0)) as Rank
        if (target.startsWith('defense:')) upgrade(target.slice(8), best)
        else if ((feats.mods.ranks[target] ?? 0) < best) feats.mods.ranks[target] = best
    }

    // Fólio do Commander: as táticas da classe e as dos talentos são uma lista só (Battlecry! pg. 21).
    const featAons = feats.taken.flatMap((t) => (t.level <= level && !t.limited && t.entry.aon?.id ? [t.entry.aon.id] : []))
    const ownTactics = cls?.name === 'Commander'
    const folio = [...classChoices.filter((x) => x.type === 'tactic' && x.level <= level), ...feats.children.filter((x) => x.filter?.optionType === 'tactic')]
    for (const slot of folio) {
        const others = folio.flatMap((x) => (x !== slot && x.chosen ? [x.chosen] : []))
        const child = 'parent' in slot ? slot : undefined
        if (child) child.filter!.taken = others
        else if ('tier' in slot) slot.options = slot.options.filter((o) => !others.includes(o.id))
        const limit = child ? child.filter!.tier : 'tier' in slot ? slot.tier : undefined
        // A repetição entre duas vagas da classe já avisou.
        const issue = slot.chosen && limit ? tacticIssue(slot, rules.get(slot.chosen)?.name ?? slot.chosen, slot.chosen, limit, !!child && others.includes(slot.chosen)) : undefined
        if (issue) warnings.push({ code: 'TACTIC_CHOICE', level: 'warn', ref: slot.key, message: issue })
    }
    for (const message of commanderNotes({ own: ownTactics, level, aons: featAons, folio: folio.length, int: mod.int })) warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: 'class', message })

    const ancestryLanguages = ancestry?.ancestry?.languages ?? []
    const extraLanguages: string[] = [...(origin?.languages ?? [])]
    // Rival Academies pg. 114: "You learn the Thassilonian language."
    if (archetypeId === RUNELORD) extraLanguages.push('Thassilonian')
    // "You know the Wildsong … in addition to any languages you know through your ancestry" (Druid, Player Core pg. 122).
    if ((c?.features ?? []).some((f) => /^wildsong$/i.test(f.name) && f.level <= level)) extraLanguages.push('Wildsong')
    // Idioma que o talento dá, sem gastar vaga: "You learn the Wildsong language" (Druid Dedication, Player Core pg. 216).
    for (const t of feats.taken) { const l = LANGUAGE_GRANTS[t.entry.name.toLowerCase()]; if (l) extraLanguages.push(l) }
    // Idioma do eidolon: "You know this language, in addition to the other languages you know normally" (Impossible Magic pg. 69).
    const eidolonType = rules.get(classChoices.find((x) => x.type === 'eidolon')?.chosen) ?? dedicationEidolon(feats.taken)?.entry
    const eidolonSpeaks = eidolonType ? eidolonLanguages(eidolonType.id, state.companions.find((pet) => pet.kind === 'eidolon')?.choices ?? {}, eidolonType.name) : []
    extraLanguages.push(...eidolonSpeaks.filter((l) => l !== MORTAL_LANGUAGE))
    // O idioma da ancestralidade (Comum) e o que um talento dá não gastam vaga, mesmo guardados entre os escolhidos.
    const granted = new Set([...extraLanguages, ...ancestryLanguages].map((l) => l.toLowerCase()))
    const chosenLanguages = (state.origin.languages ?? []).map((id) => rules.get(id)?.name ?? id)
    const countedLanguages = chosenLanguages.filter((n) => !granted.has(n.toLowerCase()))
    // Humano: "Additional languages equal to 1 + your Intelligence modifier (if it's positive)" (Player Core, Human).
    // Multilingual (Player Core pg. 258): dois idiomas, mais um com Sociedade mestre e outro com lendária; repetível.
    const society = skills.result.rank.society
    const multilingual = feats.taken.filter((t) => t.entry.name.toLowerCase() === 'multilingual').length
    const languageSlots = skills.languageSlots + (origin?.languageSlots ?? 0) + (/^human$/i.test(ancestry?.name ?? '') ? 1 : 0)
        + officerLanguages(featAons) + (eidolonSpeaks.includes(MORTAL_LANGUAGE) ? 1 : 0) + multilingual * (2 + (society >= 3 ? 1 : 0) + (society >= 4 ? 1 : 0))
    if (ancestry) {
        if (countedLanguages.length < languageSlots) {
            pending.push({ key: 'languages', label: tr('Idiomas', 'Languages'), level: 1, missing: languageSlots - countedLanguages.length })
        } else if (countedLanguages.length > languageSlots) {
            warnings.push({ code: 'LANGUAGE_TOO_MANY', level: 'warn', ref: 'languages', message: tr(`Idiomas a mais: a regra dá ${languageSlots} (INT, ancestralidade e talentos; Player Core pg. 89).`, `Too many languages: the rules grant ${languageSlots} (INT, ancestry and feats; Player Core pg. 89).`) })
        }
    }
    for (const id of state.origin.languages ?? []) {
        const entry = rules.get(id)
        if (entry) sourceWarnings(entry, ctx, 'languages', warnings)
    }

    // 6. Equipamento: grupo de arma escolhido (Fighter Weapon Mastery e Weapon Legend, Player Core pg. 136), especialização
    // pelas características alcançadas, armadura, escudo e golpes.
    const groupRanks: Record<string, Partial<Record<'simple' | 'martial' | 'advanced' | 'unarmed', Rank>>> = {}
    // MartialProficiency dos talentos, com a arma escolhida no lugar de "{item|flags.system.rulesSelections.<flag>}"
    // (Surki Weapon Familiarity: a base da arma escolhida, pelo slug do nome).
    const martialSources = [...feats.taken.map((t) => ({ slot: t.slot, rules: t.entry.id === ADVANCED_SHOOTER_ID ? ADVANCED_SHOOTER : weaponRules(t.entry) })), { slot: 'background', rules: background?.rules ?? [] }]
    const martialDefs = martialSources.flatMap((t) => t.rules.filter((r) => r.key === 'MartialProficiency' && !r.predicate).map((r) => {
        const text = JSON.stringify(r)
        if (!text.includes('{item|flags.system.rulesSelections.')) return r
        return JSON.parse(text.replace(/\{item\|flags\.system\.rulesSelections\.([\w-]+)\}/g, (_, flag: string) => {
            const raw = state.choices[`${t.slot}/choice:${flag}`]
            const name = raw && 'id' in raw ? rules.get(raw.id)?.name : raw && 'value' in raw ? raw.value : undefined
            return name ? itemSlug(name) : `{${flag}}`
        })) as typeof r
    }))
    // MartialProficiency do Foundry com categoria e grupos fixos ("item:category:simple" + "item:group:firearm"): vira rank
    // por grupo, como o grupo escolhido do Fighter. Definição por traço vai no `traitRank`.
    // Com `sameAs` ("as if they were martial weapons of their weapon group", Advanced Weapon Training, Player Core pg. 144) o
    // rank é o da outra categoria naquele grupo; por isso roda depois do grupo escolhido.
    const applyGroupDef = (def: NonNullable<RuleEntry['rules']>[number]) => {
        const parts = Array.isArray(def.definition) ? def.definition : []
        const cats = parts.flatMap((p) => (typeof p === 'string' ? [/^item:category:(simple|martial|advanced|unarmed)$/.exec(p)?.[1]] : [])).filter(Boolean) as ('simple' | 'martial' | 'advanced' | 'unarmed')[]
        const groups: string[] = []
        let plain = cats.length === 1
        for (const p of parts) {
            if (typeof p === 'string') {
                if (/^item:category:/.test(p)) continue
                const g = /^item:group:([a-z-]+)$/.exec(p)?.[1]
                if (g) groups.push(g)
                else plain = false
            } else if (p && typeof p === 'object' && Array.isArray((p as { or?: unknown[] }).or)) {
                for (const q of (p as { or: unknown[] }).or) {
                    const g = typeof q === 'string' ? /^item:group:([a-z-]+)$/.exec(q)?.[1] : undefined
                    if (g) groups.push(g)
                    else plain = false
                }
            } else plain = false
        }
        const slug = typeof def.slug === 'string' ? def.slug : ''
        const base = typeof def.value === 'number' ? def.value : 0
        const rank = Math.max(base, feats.mods.ranks[`attack:${slug}`] ?? 0, extraRanks[slug] ?? 0) as Rank
        const same = ['simple', 'martial', 'advanced', 'unarmed'].includes(def.sameAs as string) ? def.sameAs as 'simple' | 'martial' | 'advanced' | 'unarmed' : undefined
        if (!plain || !groups.length || (!rank && !same)) return
        for (const g of groups) {
            const cur = groupRanks[g] ?? {}
            cur[cats[0]] = Math.max(cur[cats[0]] ?? 0, rank, same ? proficiency.attacks[same] ?? 0 : 0, same ? cur[same] ?? 0 : 0) as Rank
            groupRanks[g] = cur
        }
    }
    const groupChoices: Compiled['groupChoices'] = []
    for (const ref of c?.features ?? []) {
        const spec = GROUP_FEATURES.find((g) => g.name.test(ref.name))
        if (!spec) continue
        if (archetypeId === WARRIOR_OF_LEGEND) {
            // War of Immortals pg. 66: "Your fighter weapon mastery and weapon legend class features grant you increased
            // proficiency in both spears and polearms, but you can't choose any other weapon group".
            if (ref.level > level) continue
            for (const group of ['spear', 'polearm']) {
                const cur = groupRanks[group] ?? {}
                for (const [cat, r] of Object.entries(spec.ranks) as [keyof typeof spec.ranks, Rank][]) cur[cat] = Math.max(cur[cat] ?? 0, r) as Rank
                groupRanks[group] = cur
            }
            continue
        }
        const key = `class-choice:weapon-group-${ref.level}`
        const raw = state.choices[key]
        const chosen = raw && 'value' in raw ? raw.value.toLowerCase() : undefined
        groupChoices.push({ key, level: ref.level, label: ref.name, chosen })
        if (ref.level > level) continue
        used.add(key)
        if (!chosen) pending.push({ key, label: ref.name, level: ref.level, missing: 1 })
        else {
            const cur = groupRanks[chosen] ?? {}
            for (const [cat, r] of Object.entries(spec.ranks) as [keyof typeof spec.ranks, Rank][]) cur[cat] = Math.max(cur[cat] ?? 0, r) as Rank
            groupRanks[chosen] = cur
        }
    }
    // Rival Academies pg. 114: polearms e spears marciais treinados, subindo junto com as armas simples.
    if (archetypeId === RUNELORD && (proficiency.attacks.simple ?? 0) > 0) {
        for (const group of ['polearm', 'spear']) {
            const cur = groupRanks[group] ?? {}
            cur.martial = Math.max(cur.martial ?? 0, proficiency.attacks.simple ?? 0) as Rank
            groupRanks[group] = cur
        }
    }
    for (const def of [...customDefs, ...martialDefs]) applyGroupDef(def)
    const reached = (re: RegExp) => (c?.features ?? []).some((f) => f.level <= level && re.test(f.name))
    // A AON põe a classe ou o nível no nome de algumas: "Psychic Weapon Specialization", "Greater Weapon Specialization (Level 15)"
    // (Gunslinger, Inventor, Investigator, Monk) e "(Barbarian)". A do eidolon não é do Summoner.
    const specialization = reached(/^greater weapon specialization\b/i) ? 2 : reached(/^(psychic )?weapon specialization$/i) ? 1 : 0
    const runicOptimization = reached(/^greater runic optimization$/i) ? 2 : reached(/^runic optimization$/i) ? 1 : 0
    // Automatic Bonus Progression (GM Core pg. 83): potência pelo nível no lugar das runas e itens (menos a armadura).
    const abp = flags.abp ? abpAt(level) : null
    // Proficiências de ajuste à mão entram antes do equipamento (a arma usa o rank); `weapon:<nome>` é a proficiência de
    // uma arma só, como a `specificProficiencies` do Pathbuilder (arma da divindade, por exemplo).
    const weaponRanks: Record<string, Rank> = {}
    // A arma favorecida da divindade (Player Core pg. 108 e 112): todas as que a divindade lista, no rank da classe/doutrina.
    if (deityWeaponRank > 0) for (const w of favored) weaponRanks[w.toLowerCase()] = deityWeaponRank
    // MartialProficiency que nomeia armas ("item:base:longbow"): Monastic Archer Stance (Player Core 2 pg. 118, treinado em
    // longbow e shortbow e expert/mestre com Expert/Master Strikes) e as familiaridades (Elven Weapon Familiarity, Player
    // Core pg. 49: longbow, rapier e shortbow contam como simples). O Foundry põe `value` 1 quando a regra não diz.
    for (const def of [...customDefs, ...martialDefs]) {
        const bases: string[] = []
        const walk = (p: unknown) => {
            if (typeof p === 'string') { const b = /^item:base:([a-z-]+)$/.exec(p)?.[1]; if (b) bases.push(b.replace(/-/g, ' ')) }
            else if (Array.isArray(p)) p.forEach(walk)
            else if (p && typeof p === 'object') Object.values(p).forEach(walk)
        }
        walk(def.definition)
        if (!bases.length) continue
        const slug = typeof def.slug === 'string' ? def.slug : ''
        const same = typeof def.sameAs === 'string' && ['simple', 'martial', 'advanced', 'unarmed'].includes(def.sameAs)
            ? proficiency.attacks[def.sameAs as 'simple' | 'martial' | 'advanced' | 'unarmed'] ?? 0 : 0
        const rank = Math.max(same, def.sameAs ? 0 : typeof def.value === 'number' ? def.value : 1, feats.mods.ranks[`attack:${slug}`] ?? 0, extraRanks[slug] ?? 0) as Rank
        for (const b of bases) if (rank > (weaponRanks[b] ?? 0)) weaponRanks[b] = rank
    }
    // `weapon-base-<arma>` (Foundry): graduação de uma arma base, da classe, das características ou de talentos
    // (Alchemical Weapon Expertise e Mastery do Alchemist, Player Core 2 pg. 58 e 60).
    const baseRanks: [string, number][] = [
        ...Object.entries(extraRanks),
        ...Object.entries(feats.mods.ranks).filter(([k]) => k.startsWith('attack:')).map(([k, v]) => [k.slice(7), v] as [string, number]),
    ]
    for (const [slug, rank] of baseRanks) {
        const base = /^weapon-base-([a-z-]+)$/.exec(slug)?.[1]?.replace(/-/g, ' ')
        if (base && rank > (weaponRanks[base] ?? 0)) weaponRanks[base] = rank as Rank
    }
    for (const a of state.manual.adjustments ?? []) {
        const v = typeof a.effect.value === 'number' ? a.effect.value : Number(a.effect.value)
        const t = (a.effect.target ?? '').toLowerCase()
        if (a.effect.kind !== 'proficiency' || !t || !Number.isFinite(v)) continue
        const r = Math.max(0, Math.min(4, v)) as Rank
        if (t.startsWith('weapon:')) weaponRanks[t.slice(7)] = Math.max(weaponRanks[t.slice(7)] ?? 0, r) as Rank
        else upgrade(t, r)
    }
    // Características e subclasses que mudam o golpe (Sneak Attack, Thief, Hunter's Edge: Precision).
    const strikeFeatures = [
        ...(c?.features ?? []).filter((f) => f.level <= level).map((f) => f.name.toLowerCase()),
        ...classChoices.filter((x) => x.chosen && x.level <= level).map((x) => (rules.get(x.chosen)?.name ?? '').toLowerCase()),
        ...(feats.taken.some((t) => t.level <= level && !t.limited && D6_FIST.has(t.entry.name.toLowerCase())) ? ['powerful fist'] : []),
        ...(feats.taken.some((t) => t.level <= level && t.entry.aon?.id === 'feat-5094') ? ['sneak attacker'] : []),
        // Mudam o alcance do Precise Strike ou o dão a quem é de outra classe (Player Core 2 pp. 163 e 182).
        ...feats.taken.filter((t) => t.level <= level && /^(flying blade|finishing precision)$/i.test(t.entry.name)).map((t) => t.entry.name.toLowerCase()),
    ]
    if (Object.keys(weaponRanks).length) proficiency.weapons = { ...weaponRanks }
    // MartialProficiency por traço ("item:trait:monk" e simples ou marcial): Monastic Weaponry (Player Core 2 pg. 118) e as
    // familiaridades de ancestralidade, que põem as armas marciais do povo como simples (Player Core pg. 49).
    const traitDefs = martialDefs.filter((d) => JSON.stringify(d.definition ?? '').includes('"item:trait:'))
    const traitRank = (base: RuleEntry): Rank => Math.max(0, ...traitDefs.filter((d) => weaponFits(base, d.definition)).map((d) => {
        const same = d.sameAs as 'simple' | 'martial' | 'advanced' | 'unarmed' | undefined
        if (!same) return Math.max(typeof d.value === 'number' ? d.value : 1, feats.mods.ranks[`attack:${d.slug}`] ?? 0, extraRanks[String(d.slug)] ?? 0)
        const rank = Math.max(proficiency.attacks[same] ?? 0, groupRanks[base.item?.weapon?.group?.toLowerCase() ?? '']?.[same] ?? 0)
        return d.maxRank === 'master' ? Math.min(3, rank) : rank
    })) as Rank
    // Limites de Volume: o tamanho da ancestralidade e os aumentos (Robust do Centaur, Hefty Hauler…).
    const bulkBonuses = [
        ...(/^centaur$/i.test(ancestry?.name ?? '') ? [{ label: 'Robust', value: BULK_LIMIT_BONUS.robust }] : []),
        ...feats.taken.filter((t, i, all) => t.level <= level && BULK_LIMIT_BONUS[t.entry.name.toLowerCase()] && all.findIndex((x) => x.entry.id === t.entry.id) === i)
            .map((t) => ({ label: t.entry.name, value: BULK_LIMIT_BONUS[t.entry.name.toLowerCase()] })),
    ]
    const innovation = innovationGear({ innovation: cls?.name === 'Inventor' ? rules.get(classChoices.find((x) => x.type === 'innovation')?.chosen)?.name : undefined, featureChoices, level, choices: state.choices,
        manifold: feats.taken.some((t) => t.entry.id === MANIFOLD && !t.limited && t.level <= level), persistent: feats.taken.some((t) => t.entry.id === PERSISTENT_BOOST && t.level <= level) })
    // O animal da classe ou o da Instinct Ability do arquétipo, que não tem a Weapon Specialization do Barbarian.
    const animalPick = instinct ? (instinct.name === 'Animal' ? state.choices[ANIMAL_KEY] : undefined)
        : feats.taken.filter((t) => t.entry.aon?.id === 'feat-6194' && t.level <= level).map((t) => state.choices[`${t.slot}/choice:${INSTINCT_DETAIL}`])[0]
    const animals = animalAttacks(animalPick && 'value' in animalPick ? animalPick.value : undefined, !!instinct && specialization > 0)
    const ownAlchemy = cls?.id === ALCHEMIST
    const alchemyDc = proficiency.classDC > 0 ? 10 + level + 2 * proficiency.classDC + mod.int : 0
    const craftingRank = skills.result.rank.crafting
    const alchemy: AlchemyContext | null = ownAlchemy || feats.taken.some((t) => t.level <= level && t.entry.id === ALCHEMIST_DEDICATION) ? {
        level, int: mod.int, own: ownAlchemy, field: [...subclassIds].find((id) => id.startsWith('research-field:')),
        feats: feats.taken.filter((t) => t.level <= level).map((t) => ({ id: t.entry.id, level: t.level })), classDC: alchemyDc,
        crafting: (craftingRank ? level + 2 * craftingRank : 0) + mod.int + (feats.mods.skill.crafting ?? 0),
    } : null
    const equipment = compileEquipment(state, rules, { animalAttacks: animals, naturalAttacks: feats.attacks,
        alchemy: alchemy ? { splash: bombSplash(alchemy), range: bombRange(alchemy), poison: subclassIds.has(TOXICOLOGIST) } : undefined, level, mod, attacks: proficiency.attacks, groupRanks, specialization, runicOptimization, abp, features: strikeFeatures, weaponRanks, traitRank,
        dieStepWeapons: feats.taken.some((t) => t.level <= level && isDeadlySimplicity(t.entry.id)) ? favored : [], favoredWeapons: favored,
        shieldStep: feats.taken.some((t) => t.level <= level && t.entry.aon?.id === 'feat-7835'),
        size: ancestrySize, bulkBonuses, innovation, investedMax: investedLimit(new Set(feats.taken.filter((t) => t.level <= level).map((t) => t.entry.name.toLowerCase())), mod.cha) }, warnings)
    // Rajada elemental (Rage of Elements pg. 16), da classe ou da dedicação: um golpe por elemento, logo depois do punho.
    const ownGate = cls?.name === 'Kineticist'
    const kinetic: KineticContext | null = ownGate || feats.taken.some((t) => t.level <= level && t.entry.aon?.id === KINETICIST_DEDICATION) ? {
        level, mod, own: ownGate, classRank: proficiency.classDC, taken: feats.taken,
        invested: state.inventory.flatMap((i) => (i.invested ? rules.get(i.item) ?? [] : [])),
        junctions: featureChoices.flatMap((x) => (x.level <= level && x.key.startsWith(JUNCTION_KEY) && x.chosen ? [x.chosen] : [])),
    } : null
    if (kinetic) {
        const blasts = blastStrikes(kinetic, tr('Impulso', 'Impulse'))
        if (ownGate) equipment.strikes.splice(equipment.strikes.findIndex((s) => s.key === 'fist') + 1, 0, ...blasts)
        else equipment.strikes.push(...blasts)
        for (const message of kineticNotes(kinetic)) warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: 'class', message })
        for (const issue of kineticChildIssues(feats.taken, level)) warnings.push({ code: 'WRONG_SLOT', level: 'warn', ...issue })
    }
    const suited = innovation?.kind === 'armor' && equipment.armor?.item.key === SUIT_ROW
    if (cls?.name === 'Inventor') {
        const row = innovation && state.inventory.find((i) => i.key === innovation.key)
        const entry = row && rules.get(row.item)
        const has = new Set(feats.taken.filter((t) => t.level <= level).map((t) => t.entry.name.toLowerCase()))
        for (const n of innovationNotes({ innovation, suited, row, weapon: entry, has, crafting: skills.result.rank.crafting, choices: state.choices,
            ubiquitous: feats.taken.filter((t) => t.entry.id === UBIQUITOUS && t.level <= level).length,
            formulas: state.formulas.filter((id) => rules.get(id)?.traits?.includes('Gadget')).length })) warnings.push({ level: 'info', ...n })
    }
    if (abp && equipment.armor) {
        equipment.armor.potency = abp.defense
        equipment.armor.resilient = 0
    }
    const unarmed = equipment.strikes.filter((s) => s.category === 'unarmed')
    const unarmedRank = Math.max(proficiency.attacks.unarmed ?? 0, groupRanks.brawling?.unarmed ?? 0) as Rank
    for (const t of feats.taken) {
        const note = t.level <= level && stanceNote(t.entry, { level, mod, rank: unarmedRank, spec: unarmedRank < 2 ? 0 : unarmedRank * specialization,
            potency: abp?.attack ?? Math.max(0, ...unarmed.map((s) => s.potency)), dice: abp?.dice ?? Math.max(1, ...unarmed.map((s) => s.dice)) })
        if (note) warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: t.slot, message: note })
    }
    const abpOrder = (() => { const c = state.choices['abp-skills']; return c && 'skills' in c ? c.skills : [] })()
    if (abp) {
        used.add('abp-skills')
        if (abp.skillSlots.length > abpOrder.length) pending.push({ key: 'abp-skills', label: tr('Potência de perícia (ABP)', 'Skill potency (ABP)'), level, missing: abp.skillSlots.length - abpOrder.length })
        if (abp.apex) warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: 'abp', message: tr('Efeito não calculado: attribute apex da ABP (nível 17).', 'Effect not calculated: ABP attribute apex (level 17).') })
        for (const [skill, bonus] of Object.entries(abpSkillBonus(abpOrder, abp.skillSlots))) feats.mods.skill[skill as keyof typeof feats.mods.skill] = Math.max(feats.mods.skill[skill as keyof typeof feats.mods.skill] ?? 0, bonus ?? 0)
    }

    // Livro, legado e raridade também para talentos escolhidos e itens do inventário (sem repetir os efeitos não
    // calculados, que os talentos já avisam).
    const checkTable = (entry: RuleEntry, ref: string) => {
        const before = warnings.length
        sourceWarnings(entry, ctx, ref, warnings)
        for (let i = warnings.length - 1; i >= before; i--) if (warnings[i].code === 'UNSUPPORTED_EFFECT') warnings.splice(i, 1)
    }
    for (const t of feats.taken) if (t.kind !== 'granted') checkTable(t.entry, t.slot)
    for (const item of equipment.items) if (item.entry) checkTable(item.entry, 'equipment')
    const snares = snareFormulas(has, skills.result.rank.crafting)
    const knownSnares = state.formulas.filter((id) => rules.get(id)?.traits?.includes('Snare')).length
    if (knownSnares < snares) warnings.push({ code: 'SNARE_FORMULAS', level: 'info', ref: 'equipment', message: tr(
        `Livro de fórmulas: seus talentos dão ${snares} fórmulas de armadilha (snare), e há ${knownSnares}. Escolha as que faltam em Equipamento.`,
        `Formula book: your feats grant ${snares} snare formulas, and there are ${knownSnares}. Choose the missing ones under Equipment.`) })
    const knownFormulas = new Set(state.formulas.flatMap((id) => { const e = rules.get(id); return e?.traits?.includes('Snare') ? [] : [formulaBase(e?.name ?? id)] })).size
    if (alchemy) for (const message of alchemySummary(alchemy)) warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: 'class', message })
    if (alchemy && ownAlchemy) {
        const formulas = formulaMessage(alchemy, knownFormulas)
        if (formulas) warnings.push({ code: 'ALCHEMY_FORMULAS', level: 'info', ref: 'equipment', message: formulas })
    } else {
        const discoveries = feats.taken.find((t) => t.entry.id === ALCHEMICAL_DISCOVERIES)
        const sciences = [...subclassIds].some((id) => ALCHEMICAL_SCIENCES.has(id))
        // As quatro do Alchemical Crafting já estão na conta da dedicação.
        const wanted = alchemicalFormulas(alchemy ? new Set() : has, sciences ? level : 0, discoveries?.level)
        if (alchemy) {
            const formulas = formulaMessage(alchemy, knownFormulas, wanted)
            if (formulas) warnings.push({ code: 'ALCHEMY_FORMULAS', level: 'info', ref: 'equipment', message: formulas })
        } else if (knownFormulas < wanted) warnings.push({ code: 'ALCHEMICAL_FORMULAS', level: 'info', ref: 'equipment', message: tr(
            `Livro de fórmulas: seu personagem conhece ${wanted} fórmulas alquímicas, e há ${knownFormulas}. Escolha as que faltam em Equipamento.`,
            `Formula book: your character knows ${wanted} alchemical formulas, and there are ${knownFormulas}. Choose the missing ones under Equipment.`) })
        if (sciences) {
            const vials = Math.max(0, mod.int + (discoveries ? Math.max(0, skills.result.rank.crafting - 1) : 0))
            warnings.push({ code: 'VERSATILE_VIALS', level: 'info', ref: 'equipment', message: tr(
                `Alchemical Sciences: ${vials} versatile vials por dia (Player Core 2 pp. 103 e 108); cada um vira, com Quick Tincture, um elixir ou ferramenta do seu livro.`,
                `Alchemical Sciences: ${vials} versatile vials per day (Player Core 2 pp. 103 and 108); Quick Tincture turns each into an elixir or tool from your book.`) })
        }
    }
    const checkIds = (ids: Iterable<string | undefined>, ref: string) => {
        for (const id of new Set(ids)) {
            const entry = rules.get(id)
            if (entry) checkTable(entry, ref)
        }
    }
    for (const slot of classChoices) if (!slot.fixed && slot.level <= level) checkIds([slot.chosen], slot.key)
    checkIds([...state.formulas, ...state.inventory.flatMap((i) => [i.material?.id, ...(i.runes?.property ?? [])]),
        ...state.companions.flatMap((c) => [c.type, ...Object.values(c.choices).flatMap((v) => 'id' in v ? [v.id] : [])])], 'equipment')
    checkIds(Object.values(state.spellcasting).flatMap((c) => [
        ...(c.spellbook ?? []), ...(c.signature ?? []), ...Object.values(c.repertoire ?? {}).flat(), ...Object.values(c.prepared ?? {}).flat(),
    ]), 'spells')

    // 7. Magias: o conjurador da classe e o foco (as magias de foco são escolha do jogador: o Foundry quase nunca as concede
    // por regra). Guardadas em `spellcasting.focus.repertoire` — "0" truques de foco, "1" magias de foco.
    const subclasses = classChoices.filter((slot) => slot.chosen && slot.level <= level).map((slot) => rules.get(slot.chosen)).filter((e): e is RuleEntry => !!e)
        .map((e) => withSchoolBranch(e, state.choices))
    const spells = (id: string) => rules.get(id)
    const subclassSlots = Object.fromEntries(classChoices.flatMap((slot) => slot.chosen ? [[slot.chosen, slot.key]] : []))
    const casters = compileCasters(state, cls, {
        level, keyAttribute, mod, spellRank: proficiency.spell, table: ctx.tables?.spellSlots, subclasses, subclassSlots, divineAccess: accessDeity && accessSpells.length ? { deity: accessDeity.name, spells: accessSpells } : undefined,
        deity, spells, spellByName: (name) => rules.byName(name, 'spell'), taken: feats.taken.map((t) => t.entry), taught: cls?.name === 'Witch' ? taughtByFeats(feats.taken, state.choices) : [], classArchetype: archetypeId,
    }, pending, warnings, used)
    casters.push(...compileArchetypeCasters(state, feats.taken, {
        level, mod, keyAttribute, spellRank: proficiency.spell, classArchetype: archetypeId, table: ctx.tables?.spellSlots?.archetype, classCasts: casters.length > 0, classByName: (n) => rules.byName(n, 'class'),
        ownWitch: cls?.name === 'Witch', spells, deitySpells: deity?.deity?.clericSpells, spellByName: (name) => rules.byName(name, 'spell'), subclassFor: (slot) => feats.taken.find((t) => t.limited && t.slot.startsWith(`${slot}/`))?.entry,
    }, pending, warnings, used))
    // Concessões de outras tradições e opções restritas podem estar fora das listas carregadas.
    for (const caster of casters) for (const id of [
        ...(caster.granted ?? []).map((g) => g.id), ...(caster.accessible ?? []),
        ...Object.values(caster.restricted?.optionsByRank ?? {}).flat(),
    ]) if (!spells(id)) missingRefs.add(id)
    checkSpellChoices(state, casters, (id) => rules.get(id), pending, warnings, level)
    const brew = cauldron(feats.taken, level, Math.max(proficiency.spell, ...casters.map((x) => x.rank)) as Rank)
    if (brew) {
        const known = state.formulas.filter((id) => rules.get(id)?.traits?.some((t) => t === 'Oil' || t === 'Potion')).length
        warnings.push({ code: 'CAULDRON_FORMULAS', level: 'info', ref: 'equipment', message: tr(
            `Cauldron: ${brew.formulas} fórmulas comuns de óleo ou poção (há ${known} em Equipamento) e ${brew.daily} temporário(s) por dia, que o app não cria (Player Core pp. 186 e 189).`,
            `Cauldron: ${brew.formulas} common oil or potion formulas (${known} under Equipment) and ${brew.daily} temporary item(s) per day, which the app doesn't create (Player Core pp. 186 and 189).`) })
    }
    const animist = cls?.name === 'Animist'
    const attuned = [...new Map(subclasses.filter((e) => e.type === 'apparition').map((e) => [e.id, e])).values()]
    const dualInvocation = level >= 9 && subclasses.some((e) => e.type === 'practice' && e.name === 'Medium')
    const primary = animist ? primaryApparitions(state, attuned, dualInvocation) : []
    if (animist) {
        used.add(PRIMARY_APPARITION)
        used.add(SECOND_PRIMARY_APPARITION)
    }
    // Saberes das aparições sintonizadas (War of Immortals pg. 17) ou da única aparição da Animist Dedication (pg. 56): a mesma escala.
    const loreRank: Rank = level >= 16 ? 3 : level >= 8 ? 2 : 1
    for (const e of animist ? attuned : feats.taken.filter((t) => t.entry.type === 'apparition').map((t) => t.entry)) for (const name of apparitionData(e)?.lores ?? []) {
        const key = `lore:${slugOf(name)}`
        const lore = skills.result.lores.find((l) => l.key === key)
        if (lore) lore.rank = Math.max(loreRank, lore.rank) as Rank
        else skills.result.lores.push({ key, name, rank: loreRank })
    }
    const perfectionQi = (t: (typeof feats.taken)[number]) => t.slot.endsWith('/grant:feat-5981')
        && feats.taken.some((p) => p.entry.id === STUDENT_OF_PERFECTION && t.slot.startsWith(`${p.slot}/`))
    // A resposta que o Criador pedia antes continua no build: não é escolha sem dono.
    if (feats.taken.some(perfectionQi)) used.add('focus-choice:feat-5981')
    if (feats.taken.some((t) => t.entry.id === MARTIAL_PERFORMANCE)) used.add(`focus-choice:${MARTIAL_PERFORMANCE.split(':')[1]}`)
    // O mesmo no Multifarious Muse, quando a resposta é o talento que a musa já dá.
    for (const t of feats.taken) if (t.entry.id === RANGED_COMBATANT) used.add(`${t.slot}/choice:rangedCombatant`)
    for (const t of feats.taken) if (MULTIFARIOUS.has(t.entry.id)) {
        const answer = state.choices[`${t.slot}/choice:feat`]
        const id = answer && 'id' in answer ? rules.get(answer.id)?.id : undefined
        if (id && feats.taken.some((x) => x.entry.id === id && x.kind === 'granted')) used.add(`${t.slot}/choice:feat`)
    }
    // Foco: o que a classe, a subclasse e os talentos concedem (texto da AON) mais o que o jogador escolheu à mão.
    const focusSources = [
        // O id do catálogo é `tipo:aon_id`: a característica vale mesmo fora das listas carregadas.
        ...(c?.features ?? []).map((f) => ({ aon: f.id?.split(':')[1], name: f.name, level: f.level })),
        // O Seneschal perde o truque de maldição do patrono (War of Immortals pg. 62); o manifest will entra abaixo.
        ...classChoices.flatMap((slot) => slot.chosen && slot.type !== 'apparition' && !(archetypeId === SENESCHAL && slot.type === 'patron')
            // A opção legada vale pelo sucessor, como nas magias do repertório: o Psychic do Dark Archive ficava sem psi cantrips.
            ? [{ aon: rules.get(slot.chosen)?.aon?.id ?? slot.chosen.split(':')[1], name: rules.get(slot.chosen)?.name ?? slot.chosen, level: slot.level, subclass: true }] : []),
        // A subclasse da dedicação multiclasse e a ordem de Order Explorer não dão magia sozinhas (vão no contexto abaixo), e
        // o Domain Initiate de quem tem lista própria de domínios já conta pelo talento que o concede.
        // A linhagem do Crossblooded Evolution dá só a blood magic (Player Core 2 pg. 154).
        ...feats.taken.filter((t) => !(t.entry.type === 'bloodline' && t.kind === 'child') && t.entry.type !== 'apparition' && t.entry.type !== 'conscious-mind' && t.entry.type !== 'druidic-order' && !t.limited
            && !(t.slot.endsWith('/grant:feat-4644') && feats.taken.some((p) => t.slot.startsWith(`${p.slot}/`) && OWN_DOMAIN_LIST.has(p.entry.aon?.id ?? '')))
            && !(archetypeId === SENESCHAL && t.entry.type === 'patron') && !perfectionQi(t))
            .map((t) => ({ aon: t.entry.aon?.id, name: t.entry.name, level: t.level })),
    ]
    const grants = focusGrants(state, focusSources, level, (id) => rules.get(id), pending, used, missingRefs,
        feats.taken.find((t) => t.entry.type === 'conscious-mind')?.entry.aon?.id, {
            deity, dedication: feats.taken.flatMap((t) => t.limited && t.entry.aon?.id ? [t.entry.aon.id] : []),
            orders: feats.taken.flatMap((t) => t.entry.type === 'druidic-order' && !t.limited && /\/choice:/.test(t.slot) ? [t.entry.aon.id] : []),
        })
    for (const t of feats.taken) if (MANUAL_FOCUS.has(t.entry.aon?.id ?? '')) warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: 'spells:focus', message: tr(
        `${t.entry.name}: as magias de domínio deste talento mudam no jogo; ponha as suas em Magias de foco, "+ Escolher".`,
        `${t.entry.name}: this feat's domain spells change during play; add yours under Focus spells, "+ Choose".`) })
    for (const slot of classChoices) {
        const focus = slot.type === 'arcane-school' ? schoolBranchFocus(slot.chosen?.split(':')[1], state.choices) : undefined
        if (!focus) continue
        if (!rules.get(focus.id)) missingRefs.add(focus.id)
        grants.granted.push(focus)
    }
    if (archetypeId === SENESCHAL) {
        if (!rules.get(MANIFEST_WILL)) missingRefs.add(MANIFEST_WILL)
        grants.granted.push({ id: MANIFEST_WILL, from: 'Seneschal' })
    }
    for (const e of primary) {
        const vessel = apparitionData(e)?.vessel
        if (!vessel) continue
        const id = apparitionSpellId(vessel)
        if (!rules.get(id)) missingRefs.add(id)
        if (!grants.granted.some((g) => g.id === id)) grants.granted.push({ id, from: e.name })
    }
    const focusIds = [...grants.granted.map((g) => g.id), ...Object.values(state.spellcasting.focus?.repertoire ?? {}).flat()]
    const poolExtras = focusPoolExtras(c?.features ?? [], new Set(feats.taken.map((t) => t.entry.name.toLowerCase())), level)
    const focus: FocusInfo = { ...compileFocus(focusIds.map((id) => rules.get(id)).filter((e): e is RuleEntry => !!e), level, { ...poolExtras, keep: new Set(focusIds) }), granted: grants.granted, choices: grants.choices }
    for (const t of feats.taken) {
        if (t.level > level) continue
        const note = FEAT_NOTES[t.entry.aon?.id ?? '']
        if (note) warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: t.slot, message: note })
    }
    // Sem conjuração própria nem de arquétipo, vale a classe da magia: qi pela Monk Dedication (Player Core 2 pg. 179). Sem
    // isto a magia do Fighter com Basic Kata não chegava à Ficha.
    const ownFocus = (cls?.name ?? '').toLowerCase()
    const focusClass = CLASS_FOCUS[ownFocus] || casters.length ? ownFocus
        : Object.keys(CLASS_FOCUS).find((k) => focus.spells.some((s) => s.traits?.some((t) => t.toLowerCase() === k))) ?? ownFocus
    const occultQi = ownFocus !== 'monk' && has.has('student of perfection dedication') && !has.has('monk dedication')
    const focusOptions = occultQi ? undefined : FOCUS_TRADITION_CHOICE[focusClass]
    if (focusOptions && (focus.spells.length || focus.cantrips.length)) {
        used.add('focus-tradition')
        const raw = state.choices['focus-tradition']
        focus.traditionOptions = focusOptions
        focus.tradition = raw && 'value' in raw && focusOptions.includes(raw.value) ? raw.value : null
        if (!focus.tradition) pending.push({ key: 'focus-tradition', label: tr('Tradição das magias de foco', 'Focus spell tradition'), level: 1, missing: 1 })
    }
    const classFocus = CLASS_FOCUS[focusClass]
    if (classFocus && (focus.spells.length || focus.cantrips.length)) {
        focus.attribute = classFocus.attribute
        // Vindicator (War of Immortals pg. 64): "You learn warden spells as divine spells instead of primal spells".
        if (occultQi && focusClass === 'monk') focus.tradition = 'occult'
        if (classFocus.tradition) focus.tradition = subclassIds.has(VINDICATION) && cls?.name === 'Ranger' ? 'divine' : classFocus.tradition
    }

    if (primary.length) {
        const extra = level >= 15 ? 2 : level >= 7 ? 1 : 0
        const circle = feats.taken.some((t) => t.entry.id === CIRCLE_OF_SPIRITS && t.level <= level) ? attuned.length : 0
        focus.points = Math.min(3, Math.max(focus.points + extra, primary.length, circle))
    }

    // Ajustes permanentes à mão (com motivo): entram nos números, sempre com aviso.
    const adjust = { hp: 0, speed: 0, items: {} as Record<string, number> }
    for (const a of state.manual.adjustments ?? []) {
        const v = typeof a.effect.value === 'number' ? a.effect.value : Number(a.effect.value)
        const t = (a.effect.target ?? '').toLowerCase()
        if (a.effect.kind === 'hp' && Number.isFinite(v)) adjust.hp += v
        else if (a.effect.kind === 'speed' && Number.isFinite(v)) adjust.speed += v
        else if (a.effect.kind === 'resistance' && t) feats.mods.resistances.push(Number.isFinite(v) ? `${t} ${v}` : t)
        else if (a.effect.kind === 'sense' && t) feats.mods.senses.push(a.effect.target!)
        else if (a.effect.kind === 'language' && t) extraLanguages.push(a.effect.target!)
        else if (a.effect.kind === 'itemBonus' && t && Number.isFinite(v)) adjust.items[t] = Math.max(adjust.items[t] ?? 0, v)
        warnings.push({ code: 'MANUAL_ADJUSTMENT', level: 'info', ref: 'manual', message: tr(`Ajuste à mão: ${a.label} (${a.reason}).`, `Adjustment by hand: ${a.label} (${a.reason}).`) }) // i18n-ok: código do aviso
    }
    // Proficiência de perícia vinda de ajuste.
    for (const [target, rank] of Object.entries(extraRanks)) {
        if (!target.startsWith('skill:')) continue
        const k = target.slice(6) as keyof typeof skills.result.rank
        if (k in skills.result.rank && skills.result.rank[k] < rank) skills.result.rank[k] = rank
    }
    // Bardic Lore (Player Core pg. 100; Core Rulebook pg. 99): treinado, e expert com Occultism lendário, "but you can't
    // increase your proficiency rank in Bardic Lore by any other means". Vem também da musa Enigma, como concedido.
    if (feats.taken.some((t) => BARDIC_LORE.has(t.entry.id))) {
        const rank: Rank = skills.result.rank.occultism >= 4 ? 2 : 1
        const lore = skills.result.lores.find((l) => l.key === 'lore:bardic')
        if (lore) lore.rank = rank
        else skills.result.lores.push({ key: 'lore:bardic', name: 'Bardic', rank })
    }
    // Magias inatas (Player Core pg. 298) da herança e dos talentos, lidas do texto da AON; a elevação por perícia usa os
    // ranks finais.
    const innate = compileInnate([...(heritage ? [{ entry: heritage, level: 1 }] : []), ...feats.taken.map((t) => ({ entry: t.entry, level: t.level }))],
        state, { level, mod, skillRank: (s) => skills.result.rank[s as keyof typeof skills.result.rank] ?? 0, spells: (id) => rules.get(id),
            castingAttribute: casters[0]?.attribute ?? null,
            spellRank: Math.max(proficiency.spell, ...casters.map((x) => x.rank)) as Rank,
            patronTradition: witchCaster(casters)?.tradition ?? null,
            topRank: Math.max(0, ...casters.flatMap((x) => x.perDay.map((n, rank) => (n > 0 ? rank : 0)))) },
        pending, warnings, used, missingRefs)
    // 5. Derivados.
    const part = (label: string, value: number) => ({ label, value })
    const attrPart = (key: keyof typeof mod) => part(attributeLabel(key), mod[key])
    const hpParts = [
        ...(ancestry ? [part(tr('Ancestralidade', 'Ancestry'), ancestryHp ?? 0)] : []),
        ...(cls ? [part(tr(`Classe × ${level}`, `Class × ${level}`), (c?.hp ?? 0) * level), part(tr(`CON × ${level}`, `CON × ${level}`), mod.con * level)] : []),
    ]
    const p = (rank: Rank) => part(rankName(rank), proficiencyBonus(rank, level))
    const resilient = abp ? abp.save : equipment.armor?.resilient ?? 0
    const featPart = (key: 'perception' | 'fortitude' | 'reflex' | 'will') => [
        ...(feats.mods.stat[key] ? [part(tr('Talentos', 'Feats'), feats.mods.stat[key] ?? 0)] : []),
        ...(resilient && key !== 'perception' ? [part(abp ? tr('Potência (ABP)', 'Potency (ABP)') : equipment.armor?.saveLabel ?? tr('Resiliente', 'Resilient'), resilient)] : []),
        ...(abp?.perception && key === 'perception' ? [part(tr('Potência (ABP)', 'Potency (ABP)'), abp.perception)] : []),
        ...(adjust.items[key] ? [part(tr('Item (ajuste)', 'Item (adjustment)'), adjust.items[key])] : []),
    ]
    // Fraqueza amaldiçoada do Warrior of Legend (War of Immortals pg. 66): "weakness to this damage type equal to half your
    // level (minimum 1)"; o doomed 2 ao sofrer dano dela fica para a mesa.
    const cursedWeakness: string[] = []
    if (archetypeId === WARRIOR_OF_LEGEND) {
        used.add(CURSED_WEAKNESS)
        const raw = state.choices[CURSED_WEAKNESS]
        const type = raw && 'value' in raw && (CURSED_WEAKNESS_TYPES as readonly string[]).includes(raw.value) ? raw.value : undefined
        if (type) cursedWeakness.push(`${type} ${Math.max(1, Math.floor(level / 2))}`)
        else pending.push({ key: CURSED_WEAKNESS, label: tr('Fraqueza amaldiçoada', 'Cursed weakness'), level: 1, missing: 1 })
    }
    // Elemental Apotheosis (Rage of Elements pg. 23): os Deslocamentos da forma elemental do elemento; o de caminhada só vale se maior.
    const elemental = apotheosis(feats.taken, level)
    const elementalLand = Math.max(0, (elemental?.land ?? 0) - (ancestry?.ancestry?.speed ?? 0))
    for (const [kind, value] of Object.entries(elemental?.speeds ?? {})) feats.mods.speeds[kind] = Math.max(feats.mods.speeds[kind] ?? 0, value)
    if (elemental) feats.mods.senses.push('Darkvision')
    // Bônus de status no Deslocamento não somam entre si: vale o maior.
    const unarmored = !equipment.armor || equipment.armor.category === 'unarmored'
    const statusSpeed = [
        // Bênção do Champion (Player Core 2 pg. 86): +5 de status; montado, o bônus é da montaria.
        ...(has.has('blessed swiftness') ? [part('Blessed Swiftness', 5)] : []),
        // Furious Footfalls (Player Core 2 pg. 70): os +10 em Fúria são da mesa.
        ...(reached(/^furious footfalls$/i) ? [part('Furious Footfalls', 5)] : []),
        ...(unarmored && reached(/^incredible movement$/i) ? [part('Incredible Movement', incredibleMovement(level))] : []),
        ...(unarmored && feats.taken.some((t) => t.entry.id === MONK_MOVES && t.level <= level) ? [part('Monk Moves', 10)] : []),
        ...(feats.taken.some((t) => t.entry.id === SWASHBUCKLERS_SPEED && t.level <= level) ? [part("Swashbuckler's Speed", 5)] : []),
        ...(reached(/^vivacious speed$/i) ? [part('Vivacious Speed', vivaciousSpeed(level).always)] : []),
        // Reinforced Skeleton (Impossible Magic pg. 39): os +10 da rodada em que um thrall é destruído são da mesa.
        ...(feats.taken.some((t) => t.entry.id === REINFORCED_SKELETON && t.level <= level) ? [part('Reinforced Skeleton', 5)] : []),
        ...(suited && suitSpeed(innovation!.mods) ? [part(innovation!.mods.includes('hyper-boosters') ? 'Hyper Boosters' : 'Speed Boosters', suitSpeed(innovation!.mods))] : []),
    ].sort((a, b) => b.value - a.value).slice(0, 1)
    // Resistência e Reflexos que saem da armadura vestida (`armorDefense.ts`).
    const worn = equipment.armor
    const armor = worn && { category: worn.category, group: worn.item.base?.item?.armor?.group, base: worn.item.base?.name ?? '', potency: worn.potency,
        bulwark: !!worn.traits?.some((t) => /^bulwark$/i.test(t)), itemBonus: worn.ac + worn.potency }
    const ownedIds = new Set([...(c?.features ?? []).filter((f) => f.level <= level).flatMap((f) => f.id?.split(':')[1] ?? []),
        ...feats.taken.filter((t) => t.level <= level && !t.limited).map((t) => t.entry.aon?.id ?? '')])
    const bulwark = mightyBulwark(armor, ownedIds, mod.dex)
    const stats: Compiled['stats'] = {
        hp: stat([...hpParts, ...(adjust.hp ? [part(tr('Ajuste', 'Adjustment'), adjust.hp)] : []), ...(feats.mods.hp ? [part(tr('Talentos', 'Feats'), feats.mods.hp)] : []),
            ...(feats.mods.hpPerLevel ? [part(tr(`Talentos × ${level}`, `Feats × ${level}`), feats.mods.hpPerLevel * level)] : [])]),
        ac: (() => {
            const ac = armorClass(equipment, { dex: mod.dex, level, defenses: proficiency.defenses, label: rankName, unarmoredPotency: abp && !equipment.armor ? abp.defense : 0 })
            return adjust.items.ac ? { total: ac.total + adjust.items.ac, parts: [...ac.parts, part(tr('Item (ajuste)', 'Item (adjustment)'), adjust.items.ac)] } : ac
        })(),
        fortitude: stat([p(proficiency.fortitude), attrPart('con'), ...featPart('fortitude')]),
        reflex: stat([p(proficiency.reflex), attrPart('dex'), ...(bulwark ? [part('Mighty Bulwark', bulwark)] : []), ...featPart('reflex')]),
        will: stat([p(proficiency.will), attrPart('wis'), ...featPart('will')]),
        perception: stat([p(proficiency.perception), attrPart('wis'), ...featPart('perception')]),
        classDC: cls && classDcAttribute ? stat([p(proficiency.classDC), attrPart(classDcAttribute)], 10) : null,
        speed: stat([...(ancestry?.ancestry?.speed !== undefined ? [part(tr('Ancestralidade', 'Ancestry'), ancestry.ancestry.speed)] : []),
            ...(elementalLand ? [part('Elemental Apotheosis', elementalLand)] : []),
            ...(feats.mods.speed ? [part(tr('Talentos', 'Feats'), feats.mods.speed)] : []),
            ...statusSpeed,
            ...(equipment.armor?.speedPenalty ? [part(tr('Armadura', 'Armor'), equipment.armor.speedPenalty)] : []),
            ...(adjust.speed ? [part(tr('Ajuste', 'Adjustment'), adjust.speed)] : [])]),
    }
    if (armor) {
        const { resistances, notes } = armorResistances(armor, { level, owned: ownedIds, rank: (k) => proficiency.defenses[k as 'heavy'] ?? 0 })
        feats.mods.resistances.push(...resistances)
        const reflexNote = damagingReflexNote(armor, ownedIds, { without: stats.reflex.total - mod.dex - bulwark, total: stats.reflex.total })
        for (const message of [...notes, ...(reflexNote ? [reflexNote] : [])]) warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: 'equipment', message })
    }
    const swashbuckler = cls?.name === 'Swashbuckler'
    if (swashbuckler || has.has('swashbuckler dedication')) {
        const always = statusSpeed[0]?.value ?? 0
        const panache = swashbuckler ? vivaciousSpeed(level).panache : has.has("swashbuckler's speed") ? 10 : 5
        const base = stats.speed.total
        for (const message of swashbucklerNotes(new Set(strikeFeatures), level, { now: base, panache: base - always + Math.max(always, panache) })) {
            warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: 'class', message })
        }
    }
    const thralls = casters.find((x) => x.key === (cls?.name === 'Necromancer' ? 'class' : 'archetype:necromancer'))
    if (thralls) warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: 'class', message: thrallNote({ level, own: thralls.key === 'class', has, attack: thralls.attack }) })
    const munitions = munitionNotes(new Map(feats.taken.filter((t) => t.level <= level).map((t) => [t.entry.id, t.slot])), level, state.formulas.filter((id) => isMunition(rules.get(id))).length)
    for (const n of munitions) warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ...n })
    if (cls?.name === 'Thaumaturge' || has.has('thaumaturge dedication')) {
        const taken = feats.taken.filter((t) => t.level <= level)
        const value = (key: string) => { const pick = featureChoices.find((f) => f.key === key && f.level <= level); return pick?.options.find((o) => o.value === pick.chosen)?.name }
        const own = classChoices.filter((x) => x.type === 'implement' && x.level <= level)
        const adept = [value(ADEPT_KEY), ...laterAdepts(state.choices, own, rules).filter((a) => a.level <= level).map((a) => a.name)].filter((n): n is string => !!n)
        for (const n of thaumaturgeNotes({ level, own: cls?.name === 'Thaumaturge', initiate: ownImplements, adept, paragon: value(PARAGON_KEY),
            feats: taken.map((t) => ({ id: t.entry.aon?.id, slot: t.slot })), classDC: stats.classDC?.total ?? 0, speed: stats.speed.total })) {
            warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ...n })
        }
    }
    if (cls?.name === 'Runesmith' || has.has('runesmith dedication')) for (const n of runesmithNotes({ level, own: cls?.name === 'Runesmith', int: mod.int,
        classRank: proficiency.classDC, abp: !!abp, feats: feats.taken.filter((t) => t.level <= level).map((t) => ({ id: t.entry.id, slot: t.slot })),
        formulas: state.formulas.map((id) => rules.get(id)) })) warnings.push({ level: 'info', ...n })
    // Light mortar do Munitions Master (Battlecry! pg. 64): CA e CD do Launch são a CD de classe; PV 10 + (2 + INT) por nível;
    // Dureza 5/10/15/20 no 1º/5º/10º/15º; Reflexos e Fortitude treinados (expert no 10º, mestre no 15º) pela INT; 2d6 e mais
    // um dado no 5º e a cada 4 níveis. A Ficha não tem bloco de arma de cerco: os números vão no aviso.
    if (subclassIds.has(LIGHT_MORTAR) && cls?.name === 'Inventor' && stats.classDC) {
        const hp = 10 + (2 + mod.int) * level
        const hardness = level >= 15 ? 20 : level >= 10 ? 15 : level >= 5 ? 10 : 5
        const save = mod.int + level + 2 * (level >= 15 ? 3 : level >= 10 ? 2 : 1)
        const dice = 2 + [5, 9, 13, 17].filter((l) => level >= l).length
        const dc = stats.classDC.total
        // Enhanced Damage sobe o dado e o Offensive Boost vale no Launch "as if they were Strikes".
        const boost = innovation?.boost.length ? ` + ${innovation.boost.join(' + ')}` : ''
        const launch = `${dice}d${innovation?.mods.includes('enhanced-damage') ? 8 : 6}`
        warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: 'class', message: tr(
            `Light mortar (Battlecry! pg. 64): CA ${dc}, PV ${hp} (limiar ${Math.floor(hp / 2)}), Dureza ${hardness}, Fortitude e Reflexos +${save}; Launch ${launch} de concussão${boost} em explosão de 3 m, Reflexos básico CD ${dc}. A Ficha não tem bloco de arma de cerco: anote-o lá.`,
            `Light mortar (Battlecry! pg. 64): AC ${dc}, HP ${hp} (BT ${Math.floor(hp / 2)}), Hardness ${hardness}, Fortitude and Reflex +${save}; Launch ${launch} bludgeoning${boost} in a 10-foot burst, basic Reflex DC ${dc}. The Sheet has no siege weapon block: note it there.`) })
    }

    // Fúria e Raging Resistance (Player Core 2 pp. 70 e 74–75): só valem em Fúria, então vão no aviso e não nos números fixos.
    if (instinct) {
        const juggernaut = feats.taken.some((t) => t.level <= level && t.entry.name === 'Unstoppable Juggernaut')
        const summary = rageSummary({ aon: instinct.aon.id, name: instinct.name }, state.choices, { specialization,
            resistance: reached(/^raging resistance$/i) ? Math.max(0, (juggernaut ? 8 : 3) + mod.con) : null })
        if (summary) warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: 'class', message: summary })
        if (instinct.aon.id === 'instinct-11') warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: 'equipment', message: tr(
            'Titan Mauler (Player Core 2 pg. 75): você começa com uma arma comum de até 9 po, de um tamanho maior, de graça. Adicione-a em Equipamento como recebida.',
            'Titan Mauler (Player Core 2 pg. 75): you start with one common weapon of 9 gp or less, one size larger, for free. Add it in Equipment as given.') })
    }
    if (suited) {
        feats.mods.resistances.push(...suitResistances(innovation!.mods, level, { sanctification: sanctified,
            voidHealing: /^dhampir$/i.test(heritage?.name ?? '') || /^skeleton$/i.test(ancestry?.name ?? '') || feats.taken.some((t) => UNDEAD_DEDICATION.test(t.entry.name)) }))
        // Diving Armor (pg. 26) e Soaring Armor (pg. 30): "While wearing your innovation … equal to your land Speed".
        for (const [id, kind] of Object.entries(ARMOR_SPEEDS)) if (feats.taken.some((t) => t.entry.id === id && t.level <= level)) feats.mods.landSpeeds.push(kind)
    }
    // "You gain a fly Speed equal to your Speed" (Celestial Form, Divine Mysteries pg. 277).
    for (const kind of feats.mods.landSpeeds) feats.mods.speeds[kind] = Math.max(feats.mods.speeds[kind] ?? 0, stats.speed.total)

    // Sentidos: os da ancestralidade e os `Sense` de herança, talentos e concessões.
    const senses = [...(ancestry?.ancestry?.senses ?? [])]
    for (const sense of feats.mods.senses) if (!senses.some((x) => sense.toLowerCase().startsWith(x.toLowerCase()))) senses.push(sense)

    // Visual Fidelity (Guns & Gears Remastered pg. 27): "You gain darkvision and low-light vision".
    if (feats.taken.some((t) => t.entry.id === VISUAL_FIDELITY && t.level <= level)) {
        for (const sense of ['Low-Light Vision', 'Darkvision']) if (!senses.some((s) => s.toLowerCase().startsWith(sense.toLowerCase()))) senses.push(sense)
    }

    // Superior Sight (Pathfinder #150: Broken Promises pg. 77): "you gain low-light vision. If you already have low-light vision, gain darkvision".
    if (feats.taken.some((t) => t.entry.aon?.id === 'feat-1170')) {
        const has = (sense: string) => senses.some((s) => s.toLowerCase().startsWith(sense))
        if (!has('darkvision') && !has('greater darkvision')) senses.push(has('low-light') ? 'Darkvision' : 'Low-Light Vision')
    }

    // Escolhas que nenhum slot usa: não some (o jogador não perde trabalho), vira aviso com "descartar".
    for (const key of Object.keys(state.choices)) {
        if (!used.has(key)) warnings.push({ code: 'ORPHAN_CHOICE', level: 'info', ref: key, message: orphanMessage(key, state.choices[key], rules) })
    }

    return {
        level,
        missingRefs: [...missingRefs].sort(),
        attributes: attrs.result,
        skills: skills.result,
        stats,
        proficiency,
        size: ancestrySize,
        ancestryHp: ancestryHp ?? null,
        senses,
        speeds: feats.mods.speeds,
        resistances: strongest(feats.mods.resistances),
        weaknesses: [...feats.mods.weaknesses, ...cursedWeakness],
        immunities: feats.mods.immunities,
        languages: [...new Set([...ancestryLanguages, ...chosenLanguages, ...extraLanguages])],
        languageSlots: languageSlots + chosenLanguages.length - countedLanguages.length,
        keyAttribute,
        ...(classDcAttribute && classDcAttribute !== keyAttribute ? { classDcAttribute } : {}),
        pending: pending.sort((a, b) => a.level - b.level),
        // A ancestralidade e a herança passam pelos dois caminhos (origem e concessões): um aviso igual sai uma vez só.
        warnings: warnings.filter((w, i) => warnings.findIndex((x) => x.code === w.code && x.message === w.message) === i),
        usedChoices: [...used],
        boostGroups: attrs.groups,
        skillSlots: skills.slots,
        automaticSkills: skills.automatic,
        featSlots: slots,
        featChildren: feats.children,
        taken: feats.taken,
        classFeatures: features,
        deityRequired: deityFeature,
        sanctification: holiness() ?? null,
        blessedShield: has.has('blessed shield') ? BLESSED_SHIELD_LEVELS.filter((at) => level >= at).length : 0,
        classChoices,
        saveChoices,
        featureChoices,
        prereq: { ...prereqContext(), focusPool: focus.points > 0,
            focusSpells: new Set([...focus.spells, ...focus.cantrips].map((x) => x.name.toLowerCase())), wardenSpells: has.has('initiate warden') || focus.spells.some((s) => isWardenSpell(s.id)), focusOpen: focus.choices.some((x) => !x.chosen),
            stances: feats.taken.filter((t) => t.entry.traits?.some((x) => /^stance$/i.test(x))).length + focus.spells.filter((s) => s.traits?.some((x) => /^stance$/i.test(x))).length,
            tactics: preparedTactics(ownTactics, level, featAons),
            kinetic: { elements: kineticElements(feats.taken, level), stance: hasAuraStance(feats.taken) },
            featTraits: new Set(feats.taken.flatMap((t) => (t.entry.traits ?? []).map((x) => x.toLowerCase()))), proficiency: { ...proficiency.attacks, ...proficiency.defenses },
            casting: { any: casters.length > 0, slots: casters.some((x) => x.perDay.slice(1).some((n) => n > 0)), classFeature: casters.some((x) => x.key === 'class') },
            traditions: casters.flatMap((x) => x.tradition ?? []),
            repertoire: new Set(casters.filter((x) => x.type === 'spontaneous').flatMap((x) => [...Object.values(state.spellcasting[x.key]?.repertoire ?? {}).flat(), ...(x.granted ?? []).map((g) => g.id)])
                .flatMap((id) => rules.get(id)?.name.toLowerCase() ?? [])),
            bloodline: bloodlineOf(casters),
            eidolon: eidolonOf(eidolonType, casters, state, has),
            patronTradition: witchCaster(casters)?.tradition ?? undefined,
            senses: [...(ancestry?.ancestry?.senses ?? []), ...(heritage?.ancestry?.senses ?? []), ...feats.mods.senses] },
        ancestryTraits,
        casters,
        innate,
        focus,
        equipment,
        groupChoices,
        skillBonus: feats.mods.skill,
        skillAttribute: officerSkillAttribute(featAons, mod),
        skillPenalty: armorSkillPenalty(equipment.armor),
    }
}

/**
 * O treino de perícia da subclasse escolhida na classe vale com o predicado que só diz isso: "class:swashbuckler" nos
 * estilos (Player Core 2 pg. 161, Fencer: "You are trained in Deception"; o mesmo em Braggart, Gymnast e Wit) e "não veio
 * do Crossblooded Evolution" nas linhagens (Player Core 2 pg. 152, Imperial: "Bloodline Skills Arcana, Society").
 * Outro predicado (situação de rolagem) segue fora. O `situational` do Foundry nesses dois casos não muda o treino.
 */
export function subclassTrainingApplies(predicate: unknown, className: string | undefined): boolean {
    if (predicate === undefined || predicate === null) return true
    if (!Array.isArray(predicate)) return false
    const slug = (className ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-')
    return predicate.every((p) => (typeof p === 'string' && p === `class:${slug}`)
        || (!!p && typeof p === 'object' && typeof (p as { not?: unknown }).not === 'string'
            && /^parent:granter:slug:crossblooded-evolution/.test((p as { not: string }).not)))
}
