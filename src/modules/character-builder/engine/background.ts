// Antecedente que dá perícia, talento, sentido ou magia por escolha ou por regra. O catálogo traz a lista fixa de talentos
// (`background.feats`), as regras do Foundry e, em parte deles, só o texto da AON; aqui as três viram uma entrada única.
import { tr } from '../../../i18n'
import type { RuleElement, RuleEntry } from '../rules/types'
import type { BuildState } from '../types'
import { EXTRA, featUuid, FLAG, loreLabel, PLANE_CANTRIPS, SIGNS, type Extra } from './backgroundData'
import { slugOf } from './feats'
import { backgroundSkillOptions } from './skills'
import type { Warning } from './types'

type Choices = BuildState['choices']
type Option = { value: string; label: string; feat?: string; skill?: string }

/** `awarded:<id>/choice:<flag>`: a mesma forma das escolhas de herança e ancestralidade. */
const keyOf = (background: RuleEntry, flag: string) => `awarded:${background.aon.id}/choice:${flag}`
const skillIn = (value: unknown): string | undefined => { const o = (value ?? {}) as { skill?: string; slug?: string }; return o.skill ?? o.slug }

/**
 * As perícias entre as quais ele escolhe. O catálogo as repete entre as fixas ("trained in your choice of Athletics or Nature" vira
 * as duas), e o personagem sairia treinado em todas.
 */
function optionalSkills(entry: RuleEntry): Set<string> {
    const flags = (entry.rules ?? []).flatMap((r) => (r.key === 'ActiveEffectLike' && typeof r.path === 'string' && r.path.startsWith('system.skills.') ? FLAG.exec(r.path)?.[1] ?? [] : []))
    return new Set((entry.rules ?? []).flatMap((r) => (r.key === 'ChoiceSet' && flags.includes(String(r.flag)) && Array.isArray(r.choices)
        ? (r.choices as { value?: unknown }[]).map((c) => (typeof c.value === 'string' ? c.value : skillIn(c.value) ?? '')) : [])))
}

/** O antecedente com as perícias e os talentos fixos que só o texto da AON traz, e sem as perícias à escolha entre as fixas. */
export function completeBackground(entry: RuleEntry | undefined): RuleEntry | undefined {
    if (!entry) return entry
    const extra: Extra = EXTRA[entry.aon.id] ?? (SIGNS[entry.aon.id] ? { skills: ['Astrology Lore'] } : {})
    const optional = optionalSkills(entry)
    const skills = extra.skills ?? entry.background?.skills?.filter((s) => !optional.has(s.toLowerCase()))
    return { ...entry, rules: [...(entry.rules ?? []), ...(extra.rules ?? [])], ...(extra.clear ? { unsupported: (entry.unsupported ?? []).filter((u) => !/lore/i.test(u)) } : {}),
        background: { ...entry.background, ...(skills ? { skills } : {}), ...(extra.feats ? { feats: extra.feats } : {}) } }
}

const LOW_LIGHT = 'self:low-light-vision:from-ancestry'

/** Perícias para a tela: as fixas e, entre barras, as que ele deixa escolher ("Athletics/Nature, Circus Lore"). */
export function backgroundSkillText(entry: RuleEntry): string {
    const optional = [...optionalSkills(entry)].filter(Boolean).map(loreLabel)
    const fixed = (completeBackground(entry)?.background?.skills ?? []).map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    return [...(optional.length > 6 ? [tr('uma à escolha', 'one of your choice')] : optional.length ? [optional.join('/')] : []), ...fixed].join(', ')
}

export interface BackgroundGrants {
    /** Entrada com só as regras que valem agora; ausente quando o antecedente não tem nada além da lista fixa. */
    entry?: RuleEntry
    /** O que o antecedente já responde num talento fixo ("Assurance" em Atletismo), pelo nome do talento. */
    answers: Map<string, Record<string, string>>
    warnings: Warning[]
    /** Idiomas dados e quantos ele deixa escolher a mais. */
    languages: string[]
    languageSlots: number
}

/** Resolve escolhas, predicados e talentos do antecedente contra o que o jogador já escolheu (Player Core pg. 84). */
export function backgroundGrants(background: RuleEntry, choices: Choices, lowLightVision: boolean): BackgroundGrants {
    const answers: BackgroundGrants['answers'] = new Map()
    const picked = new Map<string, { value: string; feat?: string; skill?: string }>()
    const facts = new Map<string, string | undefined>()
    const fixedFeats = background.background?.feats ?? []
    const own = new Set((background.background?.skills ?? []).map((s) => s.toLowerCase()))
    const out: RuleElement[] = []
    const actions: string[] = []
    const languages: string[] = []
    let languageSlots = EXTRA[background.aon.id]?.languages ?? 0
    const warnings: Warning[] = []
    const note = (message: string) => warnings.push({ code: 'BACKGROUND_NOTE', level: 'info', ref: 'background', message: `${background.name}: ${message}` })
    const chosenAt = (flag: string) => { const raw = choices[keyOf(background, flag)]; return raw && ('value' in raw ? raw.value : 'id' in raw ? raw.id : undefined) }
    const holds = (predicate: unknown): boolean => !predicate || (Array.isArray(predicate) && predicate.every((term) => {
        if (term === LOW_LIGHT) return lowLightVision
        if (typeof term !== 'string') return false
        const at = term.lastIndexOf(':')
        return at > 0 && facts.get(term.slice(0, at)) === term.slice(at + 1)
    }))
    /** Troca "{item|…<flag>}" pela escolha; `undefined` enquanto ela está em aberto. */
    const fill = (text: string): string | undefined => {
        const m = FLAG.exec(text)
        if (!m) return text
        const p = [...picked].find(([flag]) => flag.toLowerCase() === m[1].toLowerCase())?.[1]
        const value = p && (m[2] === 'feat' ? p.feat : m[2] === 'skill' || text.startsWith('system.') ? p.skill ?? p.value : p.feat ?? p.value)
        return value === undefined ? undefined : text.replace(m[0], value)
    }
    const skillFlag = backgroundSkillOptions(background) ? 'skill' : undefined
    const sign = SIGNS[background.aon.id]
    const source = sign ? [{ key: 'ChoiceSet', flag: 'sign', choices: Object.entries(sign.signs).map(([name, [attr]]) => ({ value: slugOf(name), label: `${name} (${attr.toUpperCase()})` })) }] : background.rules ?? []
    for (const rule of source as RuleElement[]) {
        const option = typeof rule.rollOption === 'string' ? rule.rollOption : undefined
        if (rule.key === 'ChoiceSet') {
            const flag = typeof rule.flag === 'string' ? rule.flag : 'option'
            const spec = rule.choices
            // A variante de Season of Ghosts é combinada com o mestre; a arma nomeada tem vaga própria em `compile.ts`.
            if (option === 'background-variant' || flag === 'variant' || (spec && !Array.isArray(spec) && (spec as { itemType?: unknown }).itemType === 'weapon')) continue
            if (flag === skillFlag) {
                const raw = choices['background-skill']
                const ref = raw && 'skills' in raw ? raw.skills[0]?.replace(/^skill:/, '') : undefined
                if (ref) picked.set(flag, { value: ref })
                if (option) facts.set(option, ref)
                continue
            }
            if (!holds(rule.predicate)) continue
            if (!Array.isArray(spec)) { out.push({ ...rule, predicate: undefined }); continue }
            const taken = [...picked].filter(([f]) => /^lore\d$/.test(f) && /^lore\d$/.test(flag)).map(([, p]) => p.value)
            const options = (spec as { value?: unknown; label?: string }[]).flatMap((c): Option[] => {
                if (typeof c.value === 'string') {
                    const feat = c.value.startsWith(featUuid('')) ? c.value : undefined
                    const name = feat?.slice(featUuid('').length)
                    return taken.includes(c.value) ? [] : [{ value: name ? slugOf(name) : c.value, label: name ?? c.label ?? c.value, feat }]
                }
                const o = (c.value ?? {}) as { feat?: string }
                const skill = skillIn(c.value)
                if (!skill) return []
                const name = o.feat?.slice(featUuid('').length)
                return [{ value: skill, label: `${loreLabel(skill)}${name ? ` (${name})` : ''}`, feat: o.feat, skill }]
            })
            out.push({ key: 'ChoiceSet', flag, choices: options.map(({ value, label }) => ({ value, label })) })
            const now = options.find((o) => o.value === chosenAt(flag))
            if (now) picked.set(flag, now)
            if (option) facts.set(option, now?.value)
        } else if (rule.key === 'GrantItem' && typeof rule.uuid === 'string') {
            if (!holds(rule.predicate)) continue
            const uuid = fill(rule.uuid)
            const [, pack, name] = /^Compendium\.pf2e\.([a-z0-9-]+)\.Item\.(.+)$/.exec(uuid ?? '') ?? []
            if (pack === 'actionspf2e') actions.push(name)
            if (pack !== 'feats-srd') continue
            const pre = Object.fromEntries(Object.entries((rule.preselectChoices ?? {}) as Record<string, unknown>).flatMap(([flag, raw]) => { const v = fill(String(raw)); return [[flag, v ?? '']] }))
            if (fixedFeats.some((f) => f.toLowerCase() === name.toLowerCase())) { if (Object.keys(pre).length) answers.set(name.toLowerCase(), pre) }
            else out.push({ key: 'GrantItem', uuid: uuid!, ...(rule.uuid === uuid && rule.grantId ? { grantId: rule.grantId } : {}), ...(Object.keys(pre).length ? { preselectChoices: pre } : {}) })
        } else if (rule.key === 'ActiveEffectLike' && typeof rule.path === 'string' && rule.value === 1 && rule.path.startsWith('system.skills.')) {
            // A perícia à escolha simples é a vaga `background-skill` (`compileSkills`).
            if (skillFlag && /rulesSelections\.skill\}/.test(rule.path)) continue
            const path = holds(rule.predicate) ? fill(rule.path) : undefined
            const skill = path && /^system\.skills\.([a-z-]+)\.rank$/.exec(path)?.[1]
            if (skill && !own.has(skill) && !own.has(skill.replace(/-/g, ' '))) out.push({ key: 'ActiveEffectLike', mode: 'upgrade', path, value: 1 })
        } else if (rule.key === 'ActiveEffectLike' && rule.path === 'system.build.languages.granted') {
            const slug = (rule.value as { slug?: string } | undefined)?.slug
            if (slug) languages.push(loreLabel(slug))
        } else if (rule.key === 'ActiveEffectLike' && rule.path === 'system.build.languages.max' && typeof rule.value === 'number') {
            languageSlots += rule.value
        } else if (rule.key === 'Sense' || rule.key === 'Resistance') {
            const type = typeof rule.type === 'string' ? fill(rule.type) : undefined
            if (holds(rule.predicate) && (rule.key === 'Sense' || type)) out.push({ ...rule, ...(type ? { type } : {}), predicate: undefined })
        }
    }
    const loreBy = EXTRA[background.aon.id]?.loreBy
    const paired = loreBy && [...picked.values()].map((p) => loreBy[p.value]).find(Boolean)
    if (paired) out.push({ key: 'ActiveEffectLike', mode: 'upgrade', path: `system.skills.${paired}-lore.rank`, value: 1 })
    let innate = EXTRA[background.aon.id]?.innate
    const plane = background.aon.id === 'background-384' ? picked.get('plane')?.value : undefined
    if (plane) {
        out.push({ key: 'ActiveEffectLike', mode: 'upgrade', path: `system.skills.plane-of-${plane}-lore.rank`, value: 1 })
        innate = [{ uses: 0, cantrip: true, tradition: 'primal', spells: [PLANE_CANTRIPS[plane]] }]
    }
    if (background.aon.id === 'background-66') answers.set('terrain stalker', { terrainStalker: 'underbrush' })
    const chosenSign = sign && Object.entries(sign.signs).find(([name]) => slugOf(name) === picked.get('sign')?.value)
    if (chosenSign) {
        const [name, [attr, spell, uses, weekly]] = chosenSign
        innate = [{ uses, ...(uses ? {} : { cantrip: true }), tradition: sign.tradition, spells: [spell] }]
        note(tr(`um dos dois boosts do background tem de ser em ${attr.toUpperCase()}, o atributo de ${name}${weekly ? '; a magia é uma vez por semana, e não por dia' : ''}.`,
            `one of the two background boosts must go to ${attr.toUpperCase()}, the attribute of ${name}${weekly ? '; the spell is once per week, not per day' : ''}.`))
    }
    if (actions.length) note(tr(`dá a ação ${actions.join(', ')}; leia-a na descrição do background, porque ela não entra na lista de talentos.`,
        `grants the ${actions.join(', ')} action; read it in the background's description, as it isn't in the feat list.`))
    const extraNote = EXTRA[background.aon.id]?.note
    if (extraNote) note(extraNote)
    // Reborn Soul (aumentos dos Lores) e a arma nomeada já entram na conta.
    const given = (background.rules ?? []).some((r) => (r.key === 'GrantItem' && !/campaign-effects/.test(String(r.uuid))) || r.key === 'MartialProficiency' || (r.key === 'ChoiceSet' && r.flag !== skillFlag))
    if (!given && !fixedFeats.length && !extraNote && !innate && !sign && !background.homebrew && background.aon.id !== 'background-590') {
        note(tr('não dá talento de perícia; leia na descrição o que ele dá além de boosts e perícias, porque o Criador não o calcula.',
            'gives no skill feat; read in the description what it gives besides boosts and skills, as the Builder doesn\'t compute it.'))
    }
    return { ...(out.length || innate ? { entry: { ...background, rules: out, unsupported: undefined, innate } } : {}), answers, warnings, languages, languageSlots }
}
