// Perícias e idiomas (MOTOR-DE-REGRAS §4). Regras conferidas na AON, Remaster:
// - Player Core pg. 225 (Chapter 4: Skills): no 1º nível, as do background, as fixas da classe e N à escolha; ficar
//   treinado de novo na mesma perícia vira um treino livre em outra.
// - Player Core pg. 84 (Backgrounds): idem para background × classe; cada background treina em duas, uma é Lore.
// - Player Core pg. 92 (Skill Increases): treinar uma nova ou subir uma treinada; mestre a partir do 7º, lendário do 15º.
// - Player Core pg. 29 (Leveling Up): aumento que sobe a INT dá uma perícia treinada e um idioma a mais.
// - Player Core pg. 89 (Languages): os da ancestralidade, mais tantos quanto a INT positiva.
// O número de perícias à escolha da classe (`trainedSkills.additional`) é dado do catálogo, somado à INT (texto de cada
// classe: "equal to N plus your Intelligence modifier").
import { BLOODRAGER, CLASS_ARCHETYPES, PALATINE_DETECTIVE, WAR_MAGE } from './classArchetypes'
import { tr } from '../../../i18n'
import { EXTRA } from './backgroundData'
import type { BuildState } from '../types'
import type { RuleEntry } from '../rules/types'
import { THAUMATURGE_SKILLS } from './thaumaturge'
import { SKILL_KEYS, type Pending, type Rank, type SkillKey, type SkillResult, type Warning } from './types'

const SKILL_SET = new Set<string>(SKILL_KEYS)

/**
 * Aumentos de perícia que uma característica de classe dá além dos da tabela, só em certas perícias (o Foundry não os
 * põe em `skillIncreaseLevels`). Stylish Tricks (Player Core 2 pg. 158): no 3º, 7º e 15º, um aumento extra só em
 * Acrobatics ou na perícia do estilo (o talento de perícia extra já vem do `featLevels`).
 */
const FEATURE_INCREASES: { feature: string; name: string; slug: string; levels: number[]; options: string[]; subclassSkill: boolean }[] = [
    { feature: 'class-feature:class-feature-1016', name: 'Stylish Tricks', slug: 'stylish', levels: [3, 7, 15], options: ['skill:acrobatics'], subclassSkill: true },
    // "You also gain an additional skill increase, which you can apply only to Arcana, Nature, Occultism, or Religion" (Dark
    // Archive Remastered pg. 31).
    { feature: 'class-feature:class-feature-1184', name: 'Thaumaturgic Expertise', slug: 'thaumaturgic', levels: [9], options: THAUMATURGE_SKILLS.map((s) => `skill:${s}`), subclassSkill: false },
    { feature: 'class-feature:class-feature-1193', name: 'Thaumaturgic Mastery', slug: 'thaumaturgic', levels: [17], options: THAUMATURGE_SKILLS.map((s) => `skill:${s}`), subclassSkill: false },
]
export const SKILL_INCREASE_CAP: { level: number; rank: Rank }[] = [{ level: 15, rank: 4 }, { level: 7, rank: 3 }, { level: 1, rank: 2 }]

/** `Art Lore` → `lore:art`; `crafting` → `skill:crafting`. */
export function skillRef(name: string): string {
    const raw = name.trim()
    // Acento sai ("Numéria" → lore:numeria), senão a letra vira hífen (lore:num-ria).
    const lower = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    if (SKILL_SET.has(lower)) return `skill:${lower}`
    const lore = lower.replace(/\s*lore$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    return `lore:${lore || 'lore'}`
}

/** Nome da perícia na tela (os mesmos de `character-viewer/checks.ts`, que o motor não importa). */
export const SKILL_LABEL: Record<SkillKey, string> = {
    acrobatics: tr('Acrobacia', 'Acrobatics'), arcana: tr('Arcanismo', 'Arcana'), athletics: tr('Atletismo', 'Athletics'), crafting: tr('Ofício', 'Crafting'),
    deception: tr('Engano', 'Deception'), diplomacy: tr('Diplomacia', 'Diplomacy'), intimidation: tr('Intimidação', 'Intimidation'), medicine: tr('Medicina', 'Medicine'),
    nature: tr('Natureza', 'Nature'), occultism: tr('Ocultismo', 'Occultism'), performance: 'Performance', religion: tr('Religião', 'Religion'),
    society: tr('Sociedade', 'Society'), stealth: tr('Furtividade', 'Stealth'), survival: tr('Sobrevivência', 'Survival'), thievery: tr('Roubo', 'Thievery'),
}

export const SAVE_LABEL: Record<string, string> = { perception: tr('Percepção', 'Perception'), fortitude: tr('Fortitude', 'Fortitude'), reflex: tr('Reflexos', 'Reflex'), will: tr('Vontade', 'Will') }

/** `lore:art` → "Art"; o nome que o jogador digitou fica em `loreNames`. */
export function loreName(ref: string, names: Record<string, string> = {}): string {
    const key = ref.replace(/^lore:/, '')
    return names[key] ?? key.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
}

const choiceSkills = (state: BuildState, key: string): string[] => {
    const choice = state.choices[key]
    return choice && 'skills' in choice ? choice.skills : []
}

export interface SkillSlot {
    key: string
    label: string
    level: number
    count: number
    /** Vazio = qualquer perícia (ou Lore). */
    options: string[]
    loreOnly?: boolean
    kind: 'train' | 'increase'
    chosen: string[]
    /** Treino: o que já estava treinado antes desta vaga, na ordem dos níveis. Aumento: o que já está no teto do nível da
     *  vaga. A tela trava só isso. */
    blocked?: string[]
    /** De onde vem a contagem (treinos livres do 1º nível: classe, INT e perícias repetidas), para a tela explicar. */
    sources?: { kind: 'class' | 'int' | 'overlap'; n: number; refs?: string[] }[]
}

export interface SkillOutcome {
    result: SkillResult
    slots: SkillSlot[]
    /** Treinos automáticos (background, fixas da classe), para a tela mostrar de onde vieram. */
    automatic: { ref: string; source: string }[]
    languageSlots: number
}

/** Treino dado por talento. Com `loreKey`, o Lore é escolhido numa vaga própria e ganha `increases` (Additional Lore). */
export interface FeatTraining { ref: string; level: number; source: string; expertIfTrained?: boolean; loreKey?: string; increases?: number[]; swapKey?: string
    /** A troca do `swapKey` é outro Lore. */
    swapLore?: boolean
    /** Sobe até este rank (Officer's Expertise); com `swapLore` e o rank já alcançado, outro Lore sobe um degrau. */
    raiseTo?: Rank
    /** Perícia escolhida em `exact` (a vaga): nova, ou treinada quando há `raiseTo`; fora disso, avisa. */
    exact?: string
    /** Perícia à escolha, sem condição ("plus one skill of your choice"); `swapKey` é a vaga. */
    free?: boolean
    /** A troca do `swapKey` só vale com todas estas já treinadas ("if you are already trained in both"). */
    oneOf?: string[]
    /** Skill Mastery: um aumento de cada rank, à parte dos da classe; `key` é a chave do talento. */
    mastery?: string
    /** As perícias em que a `mastery` pode ir; sem isto, qualquer uma. */
    masteryOptions?: string[] }

export function compileSkills(state: BuildState, background: RuleEntry | undefined, cls: RuleEntry | undefined, intMod1: number,
    intGains: Record<number, number>, skillIncreaseLevels: number[], pending: Pending[], warnings: Warning[], classArchetype?: string,
    subclassTrained: { ref: string; source: string }[] = [], featTrained: FeatTraining[] = []): SkillOutcome {
    const rank = Object.fromEntries(SKILL_KEYS.map((s) => [s, 0])) as Record<SkillKey, Rank>
    const lores = new Map<string, Rank>()
    const loreNames: Record<string, string> = {}
    const get = (ref: string): Rank => (ref.startsWith('skill:') ? rank[ref.slice(6) as SkillKey] ?? 0 : lores.get(ref) ?? 0)
    const trainedNow = () => [...SKILL_KEYS.filter((k) => rank[k] >= 1).map((k) => `skill:${k}`), ...[...lores].filter(([, r]) => r >= 1).map(([k]) => k)]
    const set = (ref: string, value: Rank) => {
        if (ref.startsWith('skill:')) {
            const key = ref.slice(6)
            if (SKILL_SET.has(key)) rank[key as SkillKey] = value
        } else lores.set(ref, value)
    }

    // Automáticos: background e fixas da classe. Repetido = um treino livre a mais (Player Core pg. 225).
    const slots: SkillSlot[] = []
    const automatic: { ref: string; source: string }[] = []
    let overlaps = 0
    const overlapRefs: string[] = []
    const train = (ref: string, source: string, auto: boolean) => {
        if (get(ref) >= 1) {
            overlaps += 1
            overlapRefs.push(ref)
            return
        }
        set(ref, 1)
        if (auto) automatic.push({ ref, source })
    }
    for (const name of background?.background?.skills ?? []) {
        const ref = skillRef(name)
        if (ref.startsWith('lore:')) loreNames[ref.slice(5)] = name.replace(/\s*Lore$/i, '')
        train(ref, background?.name ?? '', true)
    }
    // Perícia à escolha do background (Scholar, Player Core pg. 88: "trained in your choice of Arcana, Nature, Occultism,
    // or Religion"): vem antes da classe, para a repetição com ela virar treino livre.
    const bgOptions = backgroundSkillOptions(background)
    if (bgOptions) {
        const key = 'background-skill'
        const chosen = choiceSkills(state, key).filter((s) => bgOptions.includes(s)).slice(0, 1)
        slots.push({ key, label: tr(`${background!.name}: perícia`, `${background!.name}: skill`), level: 1, count: 1, options: bgOptions, kind: 'train', chosen })
        for (const ref of chosen) train(ref, background!.name, true)
    }
    for (const skill of cls?.class?.trainedSkills?.fixed ?? []) train(skillRef(skill), cls?.name ?? '', true)
    // O treino da subclasse do 1º nível (racket Thief: Thievery) também é da classe: repetido com o background vira treino
    // livre (Player Core pg. 225, "Skills": "If you would become trained in a skill from your class… choose another").
    for (const t of subclassTrained) train(t.ref, t.source, true)

    // Background cujo Lore é à escolha ("Lore for the city you lived in", Street Urchin): um treino de Lore, à escolha
    // (Player Core pg. 84: cada background treina em duas perícias, uma delas Lore).
    // Reborn Soul escolhe dois Lores e ganha aumentos só para eles (BACKGROUND_LORES).
    const loreGrant = backgroundLoreGrant(background)
    let backgroundLores: string[] = []
    if (backgroundLoreChoice(background)) {
        const key = 'lore-background'
        const count = loreGrant?.lores ?? 1
        const chosen = choiceSkills(state, key).filter((s) => s.startsWith('lore:')).slice(0, count)
        backgroundLores = chosen
        slots.push({ key, label: tr(`${background!.name}: Lore`, `${background!.name}: Lore`), level: 1, count, options: [], loreOnly: true, kind: 'train', chosen })
        for (const ref of chosen) train(ref, background!.name, false)
    }
    // Escolhas da classe entre opções ("Acrobatics or Athletics").
    ;(cls?.class?.trainedSkills?.choices ?? []).forEach((options, i) => {
        const key = `class-skill-${i + 1}`
        const chosen = choiceSkills(state, key).slice(0, 1)
        slots.push({ key, label: tr(`${cls?.name}: perícia à escolha`, `${cls?.name}: skill choice`), level: 1, count: 1, options: options.map(skillRef), kind: 'train', chosen })
        if (chosen[0] && !options.map(skillRef).includes(chosen[0])) {
            warnings.push({ code: 'SKILL_NOT_ALLOWED', level: 'warn', ref: key, message: tr('Perícia fora das opções da classe.', 'Skill outside the class options.') })
        }
        for (const ref of chosen) train(ref, cls?.name ?? '', false)
    })

    // Esoterica (Divine Mysteries pg. 288): "You become trained in Occultism or Religion".
    if (classArchetype === PALATINE_DETECTIVE) {
        const key = 'skills-esoterica'
        const options = ['skill:occultism', 'skill:religion']
        const chosen = choiceSkills(state, key).filter((s) => options.includes(s)).slice(0, 1)
        slots.push({ key, label: 'Esoterica', level: 1, count: 1, options, kind: 'train', chosen })
        if (chosen[0]) train(chosen[0], 'Esoterica', false)
    }
    const methodology = cls?.name === 'Investigator' && classArchetype !== PALATINE_DETECTIVE ? state.choices['class-choice:methodology'] : undefined
    if (methodology && 'id' in methodology && EMPIRICISM.has(methodology.id)) {
        const key = 'skills-empiricism'
        // Todo Lore é perícia de Inteligência (Player Core pg. 240).
        const chosen = choiceSkills(state, key).filter((s) => INT_SKILLS.includes(s) || s.startsWith('lore:')).slice(0, 1)
        slots.push({ key, label: tr('Empiricism: perícia de Inteligência', 'Empiricism: Intelligence-based skill'), level: 1, count: 1, options: INT_SKILLS, kind: 'train', chosen, blocked: trainedNow() })
        for (const ref of chosen) train(ref, 'Empiricism', false)
    }

    // Livres do 1º nível: as da classe + INT + repetidas (a INT negativa não tira treino: "number of additional skills
    // equal to N plus your Intelligence modifier" — com INT −1 sobra N − 1).
    if (cls) {
        const base = cls.class?.trainedSkills?.additional ?? 0
        const additional = base + intMod1
        const count = Math.max(0, additional) + overlaps
        const chosen = choiceSkills(state, 'skills-1')
        // Só as repetições até aqui (background, classe, subclasse); as escolhas livres não se repetem (a tela as trava).
        const sources: SkillSlot['sources'] = [{ kind: 'class', n: base }, { kind: 'int', n: Math.max(intMod1, -base) },
            ...(overlaps ? [{ kind: 'overlap' as const, n: overlaps, refs: [...overlapRefs] }] : [])]
        slots.push({ key: 'skills-1', label: tr('Perícias treinadas', 'Trained skills'), level: 1, count, options: [], kind: 'train', chosen, sources, blocked: trainedNow() })
        for (const ref of chosen.slice(0, count)) train(ref, '', false)
    }

    // A dedicação do 2º nível é posterior aos treinos iniciais e anterior aos aumentos dos níveis seguintes.
    const dedication = state.choices['class-feat-2']
    const hasDedication = classArchetype && state.level >= 2 && dedication && 'id' in dedication
        && dedication.id === CLASS_ARCHETYPES[classArchetype]?.dedication
    let warfareLore = false
    if (hasDedication) {
        const skill = state.choices['class-feat-2/choice:skill']
        let ref: string | undefined
        if (classArchetype === WAR_MAGE) ref = 'lore:warfare'
        if (classArchetype === BLOODRAGER && skill && 'value' in skill && ['arcana', 'religion'].includes(skill.value)) ref = skillRef(skill.value)
        if (ref) {
            warfareLore = classArchetype === WAR_MAGE
            const label = warfareLore ? 'War Mage Dedication' : 'Bloodrager Dedication'
            if (get(ref) === 0) train(ref, label, true)
            else {
                // Battlecry! pg. 68 concede outro Lore; War of Immortals pg. 60 concede uma perícia à escolha.
                const key = 'skills-dedication-2'
                const chosen = choiceSkills(state, key)
                const valid = chosen.filter((s) => (!warfareLore || s.startsWith('lore:')) && get(s) === 0)
                slots.push({ key, label, level: 2, count: 1, kind: 'train', options: [], loreOnly: warfareLore, chosen })
                if (valid[0]) train(valid[0], label, false)
                if (chosen.length && !valid.length) warnings.push({ code: 'SKILL_NOT_ALLOWED', level: 'warn', ref: key,
                    message: tr('Escolha um novo treino para a dedicação.', 'Choose a new trained skill for your dedication.') })
            }
        }
    }

    // INT que sobe nos níveis de boost: um treino novo por ponto (Player Core pg. 29). Entra na ordem dos níveis, antes do
    // aumento do mesmo nível: um aumento anterior que já treinou a perícia deixa este treino sem efeito, e isso avisa.
    const intSlots: SkillSlot[] = []
    for (const [level, gain] of Object.entries(intGains)) {
        const key = `skills-int-${level}`
        const slot: SkillSlot = { key, label: tr(`Perícia pela INT (nível ${level})`, `Skill from INT (level ${level})`), level: Number(level), count: gain, options: [], kind: 'train', chosen: choiceSkills(state, key) }
        slots.push(slot)
        intSlots.push(slot)
    }
    intSlots.sort((a, b) => a.level - b.level)
    const intTrainUpTo = (level: number) => {
        while (intSlots.length && intSlots[0].level <= level) {
            const slot = intSlots.shift()!
            slot.blocked = trainedNow()
            for (const ref of slot.chosen.slice(0, slot.count)) {
                if (get(ref) >= 1) {
                    warnings.push({ code: 'SKILL_TRAIN_WASTED', level: 'warn', ref: slot.key, message: tr(`${slot.label}: ${ref.replace(/^\w+:/, '')} já estava treinada neste nível; o treino da INT é uma perícia nova (Player Core pg. 29).`,
                        `${slot.label}: ${ref.replace(/^\w+:/, '')} was already trained at this level; the INT training is a new skill (Player Core pg. 29).`) })
                } else set(ref, 1)
            }
        }
    }

    // Lore à escolha de talento (Additional Lore): uma vaga de treino no nível do talento; o Lore escolhido entra no treino
    // do talento e ganha os aumentos próprios dele (abaixo).
    const featLores: { ref: string; level: number; source: string; increases: number[] }[] = []
    const masteries = featTrained.filter((t) => t.mastery && t.level <= state.level)
    const resolvedFeatTrained = featTrained.filter((t) => !t.mastery).flatMap((t) => {
        if (!t.loreKey) return [t]
        if (t.level > state.level) return []
        const chosen = choiceSkills(state, t.loreKey).filter((x) => x.startsWith('lore:')).slice(0, 1)
        slots.push({ key: t.loreKey, label: tr(`${t.source}: Lore (nível ${t.level})`, `${t.source}: Lore (level ${t.level})`), level: t.level, count: 1, options: [], loreOnly: true, kind: 'train', chosen })
        if (!chosen.length) return []
        featLores.push({ ref: chosen[0], level: t.level, source: t.source, increases: t.increases ?? [] })
        return [{ ref: chosen[0], level: t.level, source: t.source }]
    })

    // Treino dado por talento (dedicação, Skill Training) vale a partir do nível do talento: entra antes dos aumentos
    // daquele nível em diante, senão o aumento seguinte viraria o próprio treino.
    const pendingFeatTraining = [...resolvedFeatTrained].filter((t) => t.level <= state.level).sort((a, b) => a.level - b.level)
    const featTrainUpTo = (level: number) => {
        while (pendingFeatTraining.length && pendingFeatTraining[0].level <= level) {
            const t = pendingFeatTraining.shift()!
            if (t.exact) {
                const need = t.raiseTo ? 1 : 0
                if (get(t.ref) === need) set(t.ref, (need + 1) as Rank)
                else warnings.push({ code: 'SKILL_TRAIN_WASTED', level: 'warn', ref: t.exact, message: need
                    ? tr(`${t.source}: ${t.ref.replace(/^\w+:/, '')} precisa estar treinada, e só treinada, para subir a perita.`, `${t.source}: ${t.ref.replace(/^\w+:/, '')} must be trained, and only trained, to become expert.`)
                    : tr(`${t.source}: ${t.ref.replace(/^\w+:/, '')} já estava treinada; escolha uma perícia nova.`, `${t.source}: ${t.ref.replace(/^\w+:/, '')} was already trained; choose a new skill.`) })
            } else if (t.raiseTo && get(t.ref) < t.raiseTo) set(t.ref, t.raiseTo)
            else if (t.swapKey && t.swapLore && get(t.ref) > 0) {
                const top = t.raiseTo ?? 1
                const chosen = choiceSkills(state, t.swapKey).filter((ref) => ref.startsWith('lore:')).slice(0, 1)
                slots.push({ key: t.swapKey, label: tr(`${t.source}: outro Lore (Warfare Lore já tem o rank)`, `${t.source}: another Lore (Warfare Lore already has the rank)`), level: t.level, count: 1, options: [], loreOnly: true, kind: 'train', chosen })
                for (const ref of chosen) {
                    if (get(ref) >= top) warnings.push({ code: 'SKILL_TRAIN_WASTED', level: 'warn', ref: t.swapKey, message: tr(`${t.source}: o Lore ${loreName(ref)} já tem esse rank; escolha outro.`, `${t.source}: ${loreName(ref)} Lore already has that rank; choose another.`) })
                    else set(ref, (get(ref) + 1) as Rank)
                }
            } else if (!t.free && get(t.ref) === 0) set(t.ref, 1)
            else if (t.expertIfTrained && get(t.ref) === 1) set(t.ref, 2)
            else if (t.swapKey && t.oneOf?.some((ref) => get(ref) === 0)) {
                const left = t.oneOf.filter((ref) => get(ref) === 0).map((ref) => ref.replace(/^\w+:/, '')).join(', ')
                warnings.push({ code: 'SKILL_TRAIN_WASTED', level: 'warn', ref: t.swapKey, message: tr(`${t.source}: ${t.ref.replace(/^\w+:/, '')} já estava treinada; escolha ${left}.`, `${t.source}: ${t.ref.replace(/^\w+:/, '')} was already trained; choose ${left}.`) })
            } else if (t.swapKey) {
                // Já treinado: a dedicação dá um treino à escolha no lugar (a vaga aparece só neste caso).
                const blocked = trainedNow()
                const chosen = choiceSkills(state, t.swapKey).slice(0, 1)
                slots.push({ key: t.swapKey, label: t.free ? tr(`${t.source}: perícia à escolha`, `${t.source}: skill of your choice`) : tr(`${t.source}: perícia à escolha (já treinado em ${t.ref.replace(/^\w+:/, '')})`, `${t.source}: skill of your choice (already trained in ${t.ref.replace(/^\w+:/, '')})`), level: t.level, count: 1, options: [], kind: 'train', chosen, blocked })
                for (const ref of chosen) {
                    if (get(ref) >= 1) warnings.push({ code: 'SKILL_TRAIN_WASTED', level: 'warn', ref: t.swapKey, message: tr(`${t.source}: ${ref.replace(/^\w+:/, '')} já estava treinada; escolha uma perícia nova.`, `${t.source}: ${ref.replace(/^\w+:/, '')} was already trained; choose a new skill.`) })
                    else set(ref, 1)
                }
            }
        }
    }

    // Aumentos de perícia nos níveis da classe (Player Core pg. 92) e os que uma característica dá à parte, restritos
    // (FEATURE_INCREASES), na ordem dos níveis: o da classe primeiro.
    const increases: { level: number; key: string; label: string; options: string[]; loreOnly?: boolean; auto?: boolean; from?: Rank }[] = skillIncreaseLevels.map((level) => (
        { level, key: `skill-increase-${level}`, label: tr(`Aumento de perícia (nível ${level})`, `Skill increase (level ${level})`), options: [] }))
    for (const extra of FEATURE_INCREASES) {
        if (!(cls?.class?.features ?? []).some((f) => f.id === extra.feature)) continue
        const options = [...new Set([...extra.options, ...(extra.subclassSkill ? subclassTrained.map((t) => t.ref) : [])])]
        for (const level of extra.levels) increases.push({ level, key: `skill-increase-${level}-${extra.slug}`, label: tr(`${extra.name} (nível ${level})`, `${extra.name} (level ${level})`), options })
    }
    // Aumentos do background, à parte dos da classe: um para CADA Lore escolhido nele, automático, como dois Additional
    // Lore (Reborn Soul; ver BACKGROUND_LORES). Sem vaga: não há o que escolher.
    for (const level of loreGrant?.increases ?? []) {
        for (const ref of backgroundLores) increases.push({ level, key: `auto:${ref}`, label: background!.name, options: [ref], auto: true })
    }
    // Os do talento valem também pelos níveis que já passaram quando ele é escolhido depois (leitura do Pathbuilder; ver
    // REGRAS-CONSULTADAS.md): entram no nível do talento, depois do treino.
    for (const fl of featLores) {
        for (const level of fl.increases) increases.push({ level: Math.max(level, fl.level), key: `auto:${fl.ref}`, label: fl.source, options: [fl.ref], auto: true })
    }
    // Skill Mastery (Player Core pg. 221): "one of your skills from expert to master and … another of your skills from trained to expert".
    for (const t of masteries) for (const [from, name] of [[2, tr('de perito a mestre', 'from expert to master')], [1, tr('de treinado a perito', 'from trained to expert')]] as const) {
        increases.push({ level: t.level, key: `${t.mastery}/choice:mastery-${from}`, label: `${t.source}: ${name}`, options: t.masteryOptions ?? [], from })
    }
    // Warfare Lore do Commander e do War Mage (Battlecry! pp. 21 e 68: expert no 3º, mestre no 7º, lendário no 15º) entra antes do aumento do mesmo
    // nível: fica sempre no teto, e um aumento gasto nele seria perdido.
    if (cls?.name === 'Commander' || warfareLore) increases.unshift(...[3, 7, 15].map((level) => ({ level, key: 'auto:lore:warfare', label: 'Warfare Lore', options: ['lore:warfare'], auto: true })))
    increases.sort((a, b) => a.level - b.level)
    for (const { level, key, label, options, loreOnly, auto, from } of increases) {
        if (level > state.level) break
        featTrainUpTo(level)
        intTrainUpTo(level)
        if (auto) {
            const cap = SKILL_INCREASE_CAP.find((c) => level >= c.level)?.rank ?? 2
            if (get(options[0]) >= cap) {
                warnings.push({ code: 'SKILL_RANK_CAP', level: 'warn', ref: `skill-increase-${level}`, message: tr(`${label}: o aumento automático do nível ${level} se perdeu, porque o Lore já está no teto do nível. Use o aumento da classe em outra perícia.`, `${label}: the automatic increase at level ${level} was lost because the Lore is already at the level's cap. Use the class increase on another skill.`) })
            } else set(options[0], (get(options[0]) + 1) as Rank)
            continue
        }
        // Teto do nível (Player Core pg. 164, Skill Increases do Rogue): perícia já no teto não pode receber este aumento.
        // A tela trava a opção (`blocked`); escolha antiga acima do teto é descartada e a vaga volta a ficar em aberto.
        const cap = SKILL_INCREASE_CAP.find((c) => level >= c.level)?.rank ?? 2
        const atCap = (ref: string) => get(ref) >= cap || (from !== undefined && get(ref) !== from)
        const blocked = [...SKILL_KEYS.map((k) => `skill:${k}`), ...lores.keys()].filter(atCap)
        const picked = choiceSkills(state, key).slice(0, 1)
        const chosen = picked.filter((ref) => !atCap(ref))
        for (const ref of picked.filter(atCap)) {
            const next = Math.min(4, get(ref) + 1)
            const name = ref.replace(/^\w+:/, '')
            if (from !== undefined) {
                warnings.push({ code: 'SKILL_NOT_ALLOWED', level: 'warn', ref: key, message: tr(`${label}: ${name} não está nesse rank; escolha outra perícia.`, `${label}: ${name} is not at that rank; choose another skill.`) })
                continue
            }
            warnings.push({ code: 'SKILL_RANK_CAP', level: 'warn', ref: key, message: next > 4 || get(ref) >= 4
                ? tr(`${label}: ${name} já é lendária; escolha outra perícia.`, `${label}: ${name} is already legendary; choose another skill.`)
                : tr(`${label}: ${name} não sobe no nível ${level} — ${next === 3 ? 'mestre só a partir do 7º' : 'lendário só a partir do 15º'} (Player Core pg. 164). Escolha outra perícia.`,
                    `${label}: ${name} can't go up at level ${level} — ${next === 3 ? 'master only from 7th' : 'legendary only from 15th'} (Player Core pg. 164). Choose another skill.`) })
        }
        slots.push({ key, label, level, count: 1, options, kind: 'increase', chosen, ...(blocked.length ? { blocked } : {}), ...(loreOnly ? { loreOnly } : {}) })
        for (const ref of chosen) {
            if ((options.length || loreOnly) && !options.includes(ref)) {
                warnings.push({ code: 'SKILL_NOT_ALLOWED', level: 'warn', ref: key, message: tr(`${label}: perícia fora das opções.`, `${label}: skill outside the options.`) })
            }
            set(ref, Math.min(4, get(ref) + 1) as Rank)
        }
    }

    featTrainUpTo(20)
    intTrainUpTo(20)

    // Additional Lore (Player Core pg. 252), concedido especificamente para Warfare Lore (Battlecry! pg. 68).
    if (warfareLore) {
        const rank = 1 + [3, 7, 15].filter((l) => state.level >= l).length
        set('lore:warfare', Math.max(rank, get('lore:warfare')) as Rank)
    }

    // Aumentos de perícia extras à mão, com aviso.
    for (const [lvl, count] of Object.entries(state.manual.extraSkillIncreases ?? {})) {
        const level = Number(lvl)
        if (level > state.level) continue
        for (let i = 1; i <= count; i++) {
            const key = `skill-increase-${level}-extra-${i}`
            const chosen = choiceSkills(state, key).slice(0, 1)
            slots.push({ key, label: tr(`Aumento extra (nível ${level}, ajuste)`, `Extra increase (level ${level}, adjustment)`), level, count: 1, options: [], kind: 'increase', chosen })
            for (const ref of chosen) set(ref, Math.min(4, get(ref) + 1) as Rank)
        }
        warnings.push({ code: 'MANUAL_SKILL', level: 'info', ref: 'manual', message: tr(`${count} aumento(s) de perícia extra(s) à mão no nível ${level}.`, `${count} extra skill increase(s) by hand at level ${level}.`) }) // i18n-ok: código do aviso
    }

    for (const slot of slots) {
        const missing = slot.count - Math.min(slot.count, slot.chosen.length)
        if (missing > 0) pending.push({ key: slot.key, label: slot.label, level: slot.level, missing })
        if (slot.chosen.length > slot.count) {
            warnings.push({ code: 'SKILL_TOO_MANY', level: 'warn', ref: slot.key, message: tr(`${slot.label}: escolhas a mais foram ignoradas.`, `${slot.label}: extra choices were ignored.`) })
        }
    }
    return {
        result: {
            rank,
            lores: [...lores].filter(([, r]) => r > 0).map(([key, r]) => ({ key, name: loreName(key, loreNames), rank: r })),
        },
        slots,
        automatic,
        languageSlots: Math.max(0, intMod1) + Object.values(intGains).reduce((a, b) => a + b, 0),
    }
}

/**
 * Backgrounds com mais de um Lore à escolha e aumentos próprios, que a AON escreve só em texto e o catálogo não traz.
 * Reborn Soul (Dark Archive Remastered pg. 176; o legado, Dark Archive pg. 176): dois Lores da vida passada e, nos
 * níveis 3, 7 e 15, "skill increases" só para eles. Lido como dois Additional Lore (Player Core pg. 252: um Lore, "an
 * additional skill increase" nos mesmos níveis): um aumento para CADA Lore por nível, automático. É também a leitura
 * do Pathbuilder. Decisão da mesa; regra salva em docs/character-builder/REGRAS-CONSULTADAS.md.
 */
const BACKGROUND_LORES: Record<string, { lores: number; increases: number[] }> = { 'reborn soul': { lores: 2, increases: [3, 7, 15] } }

/** Talentos que treinam um Lore à escolha e o aumentam sozinhos: Additional Lore (Player Core pg. 252; legado, Core Rulebook pg. 258). */
/**
 * Perícia da ordem druídica, que o catálogo não traz em regra: as páginas Remaster da AON (Player Core pp. 125–126) não a
 * repetem, e as legadas que elas substituem dizem "You are trained in Acrobatics" (Core Rulebook pp. 131–132; Flame,
 * Stone e Wave, Secrets of Magic pp. 36–37). Vale para a classe e para a Druid Dedication ("your order's associated skill").
 */
const ORDER_SKILLS: Record<string, string> = {
    animal: 'athletics', leaf: 'diplomacy', storm: 'acrobatics', untamed: 'intimidation', wild: 'intimidation',
    flame: 'acrobatics', stone: 'crafting', wave: 'medicine',
    // Variantes de Leaf com perícia própria (Severed at the Root pg. 72).
    cultivation: 'crafting', spore: 'intimidation',
}
/** Perícia da metodologia do Investigator, que o catálogo também não traz em regra (Player Core 2 pp. 103–104). */
const METHODOLOGY_SKILLS: Record<string, string> = { 'alchemical sciences': 'crafting', 'forensic medicine': 'medicine', interrogation: 'diplomacy' }
export const subclassSkill = (entry: { type?: string; name: string } | undefined): string | undefined =>
    entry?.type === 'druidic-order' ? ORDER_SKILLS[entry.name.toLowerCase()]
        : entry?.type === 'methodology' ? METHODOLOGY_SKILLS[entry.name.toLowerCase()] : undefined
/** Empiricism, a atual e a legada: "You are trained in one Intelligence-based skill of your choice" (Player Core 2 pg. 104). */
const EMPIRICISM = new Set(['methodology:methodology-6', 'methodology:methodology-2'])
const INT_SKILLS = ['skill:arcana', 'skill:crafting', 'skill:occultism', 'skill:society']

const FEAT_LORES: Record<string, { increases: number[] }> = {
    'additional lore': { increases: [3, 7, 15] },
    // "You gain the Additional Lore feat for a topic the spirit knew in life" (Final Union, Impossible Magic pg. 41).
    'final union': { increases: [3, 7, 15] },
}
export const featLoreGrant = (feat: RuleEntry) => FEAT_LORES[feat.name.toLowerCase()]
export const backgroundLoreGrant = (background: RuleEntry | undefined) => (background && (BACKGROUND_LORES[background.name.toLowerCase()]
    ?? (EXTRA[background.aon?.id]?.lores ? { lores: EXTRA[background.aon.id].lores!, increases: [] } : undefined)))

/** O background dá um Lore à escolha que a AON escreve só em texto (fica em `unsupported`, "Lore for …"). */
/** As perícias entre as quais o background escolhe (ChoiceSet `skill` + treino pela escolha), ou nada. */
export function backgroundSkillOptions(background: RuleEntry | undefined): string[] | undefined {
    const rules = background?.rules ?? []
    const set = rules.find((r) => r.key === 'ChoiceSet' && r.flag === 'skill' && Array.isArray(r.choices))
    const trains = rules.some((r) => r.key === 'ActiveEffectLike' && r.mode === 'upgrade' && r.value === 1 && r.path === 'system.skills.{item|flags.system.rulesSelections.skill}.rank')
    if (!set || !trains) return undefined
    const options = (set.choices as { value?: unknown }[]).map((c) => (typeof c.value === 'string' && SKILL_SET.has(c.value) ? `skill:${c.value}` : '')).filter(Boolean)
    return options.length ? options : undefined
}

export function backgroundLoreChoice(background: RuleEntry | undefined): boolean {
    if (!background) return false
    if (backgroundLoreGrant(background)) return true
    if ((background.background?.skills ?? []).some((n) => /lore/i.test(n))) return false
    return (background.unsupported ?? []).some((u) => /^Lore\b/i.test(u.trim()) || /\bLore for\b/i.test(u))
}
