import { bloodlineOptionNames } from './bloodlineGifts'
import { APPARITION_CASTER } from './animist'
/* i18n-ignore-file */
// O retrato aplicado (CONTRATO-FICHA): o personagem compilado no formato `BuildInfo` que a Ficha, a Iniciativa, o Mapa
// e o servidor já leem, mais as extensões do Criador em `build.covil`. Nomes de conteúdo em inglês canônico (o mesmo
// que o Pathbuilder grava), para as descrições e os consertos da Ficha seguirem casando.
import { relicRuneCapacity, type PublishedRelic } from '../../../pathbuilder/playerRelic'
import type { BuildInfo, FeatArray, HomebrewFeatRef, Pet, Familiar, Weapon, Armor, SpellCaster } from '../../../pathbuilder/types'
import type { BuildState } from '../types'
import type { RuleEntry } from '../rules/types'
import { attributeScore } from './attributes'
import { ATTRIBUTES, SKILL_ATTRIBUTE, SKILL_KEYS, type AttributeKey, type Compiled, type RulesIndex, type SkillKey } from './types'
import { featKindLabel, type FeatSlot } from './slots'
import { GRADE_LABEL, propertyRuneSlots, REINFORCING_NAME } from './equipment'
import { BLESSED_HARDNESS } from './champion'
import { featOptions } from './featureChoices'
import { imbuedIkon } from './exemplar'
import { isWardenSpell } from './focusChoices'
import { IMPLEMENT_INITIATE, laterAdepts } from './thaumaturge'
import { customLabel, withCustom } from './custom'

const ATTR_LABEL: Record<AttributeKey, string> = { str: 'Str', dex: 'Dex', con: 'Con', int: 'Int', wis: 'Wis', cha: 'Cha' }
const SIZE: Record<string, number> = { tiny: 0, small: 1, medium: 2, large: 3, huge: 4, gargantuan: 5 }
const STRIKING = ['', 'striking', 'greaterStriking', 'majorStriking']
const RESILIENT = ['', 'resilient', 'greaterResilient', 'majorResilient']
const DAMAGE_LETTER: Record<string, string> = { Bludgeoning: 'B', Piercing: 'P', Slashing: 'S' }

/**
 * O nome da arma como o Pathbuilder escreve em `display`: o apelido do jogador (é por ele que a Ficha acha a relíquia),
 * o nome do item específico ("Gloom Blade") ou o nome montado com as runas ("+2 Striking (Greater) Composite Longbow").
 */
function weaponDisplay(item: Compiled['equipment']['items'][number] | undefined, built: string): string {
    const custom = item?.inv.custom?.weapon?.name
    if (item?.inv.customName && (item.entry || (custom && custom !== item.inv.customName))) return item.inv.customName
    if (item?.entry?.item?.baseItem) return item.entry.name
    return built.replace(/\b(Greater|Major) Striking\b/, 'Striking ($1)')
}

/**
 * Característica de classe que o talento de arquétipo dá inteira (Player Core 2 pg. 178). A Ficha a procura em `specials`. O
 * Investigator's Stratagem fica de fora: por ele a INT não entra no ataque, e a Ficha a somaria.
 */
const ARCHETYPE_FEATURES: Record<string, string> = { 'feat:feat-6203': 'On the Case', 'feat:feat-6207': 'Keen Recollection',
    // Thaumaturge Dedication (Dark Archive Remastered pg. 49).
    'feat:feat-8398': 'Glimpse Vulnerability' }

export interface ExportContext {
    rules: RulesIndex
    buildId?: string
}

/** Rótulo do slot como o Pathbuilder grava ("Magus Feat 4", "Free Archetype 4"…). */
function slotLabel(slot: FeatSlot, className: string, ancestryName: string): string {
    switch (slot.kind) {
    case 'class': return slot.maxLevel ? slot.label : `${className} Feat ${slot.level}`
    case 'ancestry': return `${ancestryName} Feat ${slot.level}`
    case 'paragon': return `Ancestral Paragon Feat ${slot.level}`
    case 'general': return `General Feat ${slot.level}`
    case 'skill': return `Skill Feat ${slot.level}`
    case 'archetype': return `Free Archetype ${slot.level}`
    case 'mythic': return `Mythic Feat ${slot.level}`
    }
}

/** Tipo do talento como o Pathbuilder grava: a categoria do talento escolhido. */
function featType(entry: RuleEntry, slot: FeatSlot | undefined, className: string): string {
    const t = new Set((entry.traits ?? []).map((x) => x.toLowerCase()))
    if (t.has('mythic')) return 'Mythic Feat'
    if (t.has('archetype')) return 'Archetype Feat'
    if (t.has(className.toLowerCase())) return 'Class Feat'
    if (slot?.kind === 'ancestry' || slot?.kind === 'paragon') return 'Ancestry Feat'
    if (t.has('skill')) return 'Skill Feat'
    if (t.has('general')) return 'General Feat'
    return slot ? featKindLabel(slot.kind) : 'Feat'
}

const titleCase = (slug: string) => slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

const spellLists = (byRank: Record<string, string[]> | undefined, name: (id: string) => string) =>
    Object.entries(byRank ?? {}).map(([rank, ids]) => ({ spellLevel: Number(rank), list: ids.map(name) })).sort((a, b) => a.spellLevel - b.spellLevel)

/** O retrato `{ success: true, build }` com as extensões `covil`. */
export function exportBuild(state: BuildState, compiled: Compiled, ctx: ExportContext): { success: true; build: BuildInfo & { covil: Record<string, unknown> } } {
    const rules = withCustom(ctx.rules, state)
    const name = (id: string) => rules.get(id)?.name ?? customLabel(id) ?? id
    const ancestry = rules.get(state.origin.ancestry)
    const heritage = rules.get(state.origin.heritage)
    const background = rules.get(state.origin.background)
    const cls = rules.get(state.class.id)
    const className = cls?.name ?? ''
    const ancestryName = ancestry?.name ?? ''
    const { mod, partial, breakdown } = compiled.attributes
    const label = (list: AttributeKey[]) => list.map((a) => ATTR_LABEL[a])
    const level = compiled.level
    const pr = compiled.proficiency

    // Talentos: slots, concedidos e filhos.
    const slotByKey = new Map(compiled.featSlots.map((s) => [s.key, s]))
    const feats: FeatArray[] = []
    const homebrewFeats: Record<string, HomebrewFeatRef> = {}
    if (heritage) feats.push([heritage.name, null, 'Heritage', 1, 'Heritage Feat', 'standardChoice', null])
    for (const t of compiled.taken) {
        if (t.entry.type === 'feat' && t.entry.homebrew === 'feat') {
            homebrewFeats[feats.length] = { id: t.entry.id, name: t.entry.name, ...(t.kind === 'granted' ? {} : { slot: t.slot }) }
        }
        const slot = slotByKey.get(t.slot)
        // A ikon de cada talento Ikon vai no mesmo lugar (War of Immortals pg. 28).
        // Assurance é por perícia (Player Core pg. 252): a Ficha lê a escolha daqui, venha o talento de onde vier.
        const picked = state.choices[`${t.slot}/choice:assurance`]
        const assurance = picked && 'value' in picked ? titleCase(picked.value) : t.answered?.assurance ? titleCase(t.answered.assurance) : imbuedIkon(t.entry, t.slot, state.choices, rules)
        if (t.kind === 'granted') {
            if (['ancestry', 'heritage', 'class-feature'].includes(t.entry.type) || t.entry.type !== 'feat') continue
            feats.push([t.entry.name, assurance, 'Awarded Feat', t.level])
            continue
        }
        // Tática de talento vai com as do fólio, em `specials`.
        if (t.entry.type === 'tactic') continue
        if (t.kind === 'child') {
            const parentKey = t.slot.split('/')[0]
            const parent = slotByKey.get(parentKey)
            feats.push([t.entry.name, assurance, featType(t.entry, undefined, className), t.level, `${t.entry.name}`, 'childChoice', parent ? slotLabel(parent, className, ancestryName) : null])
            continue
        }
        const choice = state.choices[t.slot]
        const qualifier = choice && 'qualifier' in choice && choice.qualifier && !choice.qualifier.startsWith('archetype:')
            ? titleCase(choice.qualifier.split(':')[1]) : assurance
        const hasChild = compiled.taken.some((x) => x.kind === 'child' && x.slot.startsWith(`${t.slot}/`))
        feats.push([t.entry.name, qualifier, featType(t.entry, slot, className), t.level, slot ? slotLabel(slot, className, ancestryName) : '', hasChild ? 'parentChoice' : 'standardChoice', null])
    }

    // Características (specials): da classe até o nível, escolhas de classe, sentidos, herança.
    const specials = [
        ...compiled.classFeatures.filter((f) => f.level <= level).map((f) => {
            const save = compiled.saveChoices.find((s) => s.label === f.name && s.chosen)
            return save ? `${f.name} (${save.chosen!.charAt(0).toUpperCase()}${save.chosen!.slice(1)})` : f.name
        }),
        ...compiled.classChoices.filter((c) => c.chosen && c.level <= level).map((c) => name(c.chosen!)),
        ...compiled.featureChoices.filter((f) => f.chosen && f.level <= level).map((f) => {
            const option = f.options.find((o) => o.value === f.chosen)!
            return f.prefix ? `${f.prefix}: ${option.name}` : option.name
        }),
        ...bloodlineOptionNames(state.choices, rules.get(compiled.classChoices.find((c) => c.type === 'bloodline')?.chosen)?.aon?.id),
        ...compiled.taken.flatMap((t) => {
            const asked = t.limited ? undefined : featOptions(t.entry.aon?.id, state.choices, rules, t.slot, state.inventory)
            const raw = asked && state.choices[`${t.slot}/choice:${asked.flag}`]
            return raw && 'value' in raw ? asked.options.find((o) => o.value === raw.value)?.name ?? [] : []
        }),
        ...compiled.taken.filter((t) => t.kind === 'child' && t.entry.type === 'tactic' && t.level <= level).map((t) => t.entry.name),
        ...compiled.taken.flatMap((t) => ARCHETYPE_FEATURES[t.entry.id] ?? []),
        // Os implementos: o adept do 11º e do Intense Implement; o da dedicação, com o benefício só pelo Implement Initiate.
        ...laterAdepts(state.choices, compiled.classChoices.filter((c) => c.level <= level), rules).filter((a) => a.level <= level).map((a) => `${a.source}: ${a.name}`),
        ...compiled.taken.filter((t) => t.limited && t.entry.type === 'implement').map((t) => `${compiled.taken.some((x) => x.entry.id === IMPLEMENT_INITIATE) ? 'Implement Initiate' : 'Implement'}: ${t.entry.name}`),
        ...compiled.senses,
        ...(heritage ? [heritage.name] : []),
    ]

    const proficiencies: Record<string, number> = {
        classDC: pr.classDC * 2, perception: pr.perception * 2, fortitude: pr.fortitude * 2, reflex: pr.reflex * 2, will: pr.will * 2,
        heavy: (pr.defenses.heavy ?? 0) * 2, medium: (pr.defenses.medium ?? 0) * 2, light: (pr.defenses.light ?? 0) * 2, unarmored: (pr.defenses.unarmored ?? 0) * 2,
        advanced: (pr.attacks.advanced ?? 0) * 2, martial: (pr.attacks.martial ?? 0) * 2, simple: (pr.attacks.simple ?? 0) * 2, unarmed: (pr.attacks.unarmed ?? 0) * 2,
        castingArcane: 0, castingDivine: 0, castingOccult: 0, castingPrimal: 0, piloting: 0, computers: 0,
    }
    // Duas fontes da mesma tradição (classe e arquétipo): vale o maior rank.
    for (const c of compiled.casters) if (c.tradition) {
        const k = `casting${c.tradition.charAt(0).toUpperCase()}${c.tradition.slice(1)}`
        proficiencies[k] = Math.max(proficiencies[k] ?? 0, c.rank * 2)
    }
    // Magia inata (Player Core pg. 298): treinado no ataque e na CD dela, ou o grau maior que outra fonte da tradição dê.
    for (const c of compiled.innate) if (c.tradition && c.spells.length) {
        const k = `casting${c.tradition.charAt(0).toUpperCase()}${c.tradition.slice(1)}`
        proficiencies[k] = Math.max(proficiencies[k] ?? 0, Math.max(1, c.rank) * 2)
    }
    for (const s of SKILL_KEYS) proficiencies[s] = compiled.skills.rank[s] * 2
    // Conjuração inata ou de talento que o motor não calcula, trazida da Ficha por ajuste ("castingArcane").
    for (const a of state.manual.adjustments ?? []) {
        const t = a.effect.target ?? ''
        if (a.effect.kind === 'proficiency' && /^casting(arcane|divine|occult|primal)$/i.test(t)) {
            const k = `casting${t.slice(7, 8).toUpperCase()}${t.slice(8).toLowerCase()}`
            proficiencies[k] = Math.max(proficiencies[k] ?? 0, Math.max(0, Math.min(4, Number(a.effect.value) || 0)) * 2)
        }
    }

    // Equipamento.
    const eq = compiled.equipment
    const relics: PublishedRelic[] = []
    const recordRelic = (item: typeof eq.items[number] | undefined, section: PublishedRelic['section'], index: number) => {
        if (item?.inv.relic) relics.push({ key: item.inv.relic.id ?? item.key, section, index, name: item.inv.customName ?? item.name,
            seed: item.inv.relic, etched: item.inv.runes?.property ?? [] })
    }
    const weapons: (Weapon & { grade: string })[] = eq.strikes.filter((s) => s.key !== 'fist').map((s, i) => {
        const item = eq.items.find((i) => i.key === s.key)
        recordRelic(item, 'weapons', i)
        return {
            name: item?.entry?.name ?? item?.base?.name ?? s.name, qty: item?.qty ?? 1, prof: s.category, die: s.die, pot: s.potency, str: STRIKING[s.striking] ?? '',
            // O nome que o jogador deu (o Pathbuilder põe em `display`) é o que a Ficha usa para achar a relíquia.
            mat: s.material ?? null, display: weaponDisplay(item, s.display), runes: s.runes,
            damageType: DAMAGE_LETTER[s.damageType] ?? s.damageType,
            attack: s.attack, damageBonus: s.damageBonus, extraDamage: s.extraDamage, increasedDice: false, isInventor: false, grade: '',
        }
    })
    const armor: (Armor & { grade: string })[] = eq.items.filter((i) => i.base?.item?.armor || i.base?.item?.shield).map((i, idx) => {
        recordRelic(i, 'armor', idx)
        const slots = propertyRuneSlots(i.inv.runes?.potency ?? 0, i.inv.material?.id, rules) + (i.extraSlots ?? 0)
        const capacity = relicRuneCapacity(i.inv.relic, state.level, i.base?.item?.armor ? 'armor' : undefined, slots, i.inv.runes?.property ?? [])
        // Blessed Shield (Player Core 2 pg. 86): vale a runa do nível; com ela já gravada, ou num sturdy do mesmo grau, Dureza +1.
        const etched = i.inv.runes?.reinforcing ?? 0
        const blessed = i.base?.item?.shield ? compiled.blessedShield ?? 0 : 0
        const already = blessed > 0 && (etched >= blessed || new RegExp(`^sturdy shield \\(${REINFORCING_NAME[blessed]}\\)$`, 'i').test(i.entry?.name ?? ''))
        const reinforcing = already ? etched : Math.max(etched, blessed)
        return {
            name: i.entry?.name ?? i.name, qty: i.qty, prof: i.base?.item?.shield ? 'shield' : (i.base?.item?.armor?.category ?? 'unarmored').toLowerCase(),
            pot: i.inv.runes?.potency ?? 0, res: RESILIENT[i.inv.runes?.resilient ?? 0] ?? '',
            mat: i.inv.material ? (i.inv.material.grade ? `${name(i.inv.material.id)} (${GRADE_LABEL[i.inv.material.grade]})` : name(i.inv.material.id)) : null,
            display: i.inv.customName ?? '', worn: !!i.inv.worn,
            runes: [...(reinforcing ? [`Reinforcing (${REINFORCING_NAME[reinforcing]})`] : []), ...(already ? [BLESSED_HARDNESS] : []), ...capacity.activeEtched.map(name), ...capacity.activeGifts.map((g) => g.name)], grade: '',
        }
    })
    // A bomba que virou golpe sai só em `weapons`, como as armas.
    const equipment: [string, number, string?][] = eq.items.filter((i) => !i.base?.item?.weapon && !i.base?.item?.armor && !i.base?.item?.shield && !eq.strikes.some((s) => s.key === i.key))
        .map((i, idx) => {
            recordRelic(i, 'equipment', idx)
            return i.inv.invested ? [i.name, i.qty, 'Invested'] : [i.name, i.qty]
        })
    const gp = Math.max(0, eq.money.remaining)
    const money = { pp: 0, gp: Math.floor(gp), sp: Math.floor((gp * 10) % 10), cp: Math.round((gp * 100) % 10) }

    // Magias.
    const spellcasting: NonNullable<NonNullable<BuildInfo['covil']>['spellcasting']> = {}
    // O Pathbuilder põe Cleric Font antes de Cleric. O índice faz parte da chave de gastos.
    const font = compiled.casters.find((c) => c.key === 'class:font')
    const casters = font ? [font, ...compiled.casters.filter((c) => c !== font)] : compiled.casters
    const spellCasters: SpellCaster[] = casters.map((c, i) => {
        const choices = state.spellcasting[c.key] ?? {}
        const spellName = (id: string) => rules.get(id)?.name ?? ({
            'spell:spell-1554': 'Heal', 'spell:spell-1552': 'Harm',
        } as Record<string, string>)[id] ?? name(id)
        const prepared = spellLists(c.automaticPrepared ?? choices.prepared, spellName)
        spellcasting[i] = {
            key: c.key,
            ...(c.spellbook ? { spellbook: choices.spellbook ?? [] } : {}),
            ...(c.type === 'spontaneous' ? {
                repertoire: choices.repertoire ?? {},
                ...(choices.signature !== undefined ? { signature: choices.signature } : {}),
                ...(c.signatures !== undefined || choices.signature !== undefined ? {
                    signatures: (c.signatures ?? []).map(({ id, learnedRank, ranks }) => ({ name: spellName(id), learnedRank, ranks })),
                } : {}),
            } : {}),
        }
        // Repertório: as escolhidas mais as que a subclasse concede (dons, mistério, mente consciente), sem repetir.
        const repertoire: Record<string, string[]> = c.key === APPARITION_CASTER ? {} : { ...(choices.repertoire ?? {}) }
        for (const g of c.granted ?? []) {
            const list = repertoire[String(g.rank)] ?? []
            if (!list.includes(g.id)) repertoire[String(g.rank)] = [...list, g.id]
        }
        const spells = c.type === 'spontaneous' ? spellLists(repertoire, spellName) : prepared
        return {
            name: c.name, magicTradition: c.tradition ?? '', spellcastingType: c.type, ability: c.attribute, proficiency: c.rank * 2,
            focusPoints: 0, innate: false, spells, prepared: [], blendedSpells: [],
            perDay: c.perDay.map((count, rank) => count - (c.restricted?.kind === 'curriculum' ? c.restricted.perDay[rank] ?? 0 : 0)),
        }
    })
    // Inatas, no formato do Pathbuilder: um conjurador por fonte com `innate: true`; o truque fica no rank 0 (a Ficha o
    // eleva sozinha, e o Arcane Sense tem o rank do texto lá) e a magia com usos aparece uma vez por uso, no rank dela.
    for (const c of compiled.innate) {
        const lists: Record<string, string[]> = {}
        const perDay = Array.from({ length: 11 }, () => 0)
        for (const s of c.spells) {
            const e = rules.get(s.id)
            const r = e?.spell?.cantrip ? 0 : s.rank
            const copies = r === 0 ? 1 : Math.max(1, s.uses)
            lists[String(r)] = [...(lists[String(r)] ?? []), ...Array.from({ length: copies }, () => name(s.id))]
            perDay[r] += copies
        }
        spellCasters.push({
            name: c.name, magicTradition: c.tradition ?? '', spellcastingType: 'prepared', ability: c.attribute, proficiency: c.rank * 2,
            focusPoints: 0, innate: true, perDay, spells: spellLists(lists, (n) => n), prepared: [], blendedSpells: [],
        })
    }
    // Acrescente currículo ao fim para preservar os índices dos conjuradores existentes.
    casters.forEach((c, i) => {
        if (c.restricted?.kind !== 'curriculum') return
        const key = `${c.key}:curriculum`
        spellcasting[spellCasters.length] = { key }
        spellCasters.push({
            ...spellCasters[i], name: `${c.name} Curriculum`, perDay: c.restricted.perDay,
            spells: spellLists(state.spellcasting[key]?.prepared, name),
        })
    })
    // Foco de classe que não conjura (CLASS_FOCUS: warden, qi, devoção) usa a tradição e o atributo dela, treinado com a
    // primeira magia, mesmo com um conjurador de arquétipo; senão, o do conjurador.
    const classFocus = compiled.focus.attribute
    const focusTradition = classFocus ? compiled.focus.tradition ?? null : compiled.casters[0]?.tradition ?? cls?.class?.casting?.traditions?.[0] ?? compiled.focus.tradition ?? null
    const focusAttr = compiled.focus.attribute ?? compiled.casters[0]?.attribute ?? compiled.keyAttribute ?? 'cha'
    const focusRank = classFocus ? Math.max(1, pr.spell) : compiled.casters[0]?.rank ?? pr.spell
    // Os psi cantrips do arquétipo são "occult psychic spells" com o atributo da dedicação (Dark Archive Remastered pg. 48):
    // grupo próprio, senão sairiam com a CD da outra classe e sem o amp.
    const psychic = className === 'Psychic' ? undefined : compiled.casters.find((c) => c.key === 'archetype:psychic')
    // Magia de maldição (Hex) pela Witch Dedication: "witch spells of your patron's tradition", com Inteligência (Player Core pg. 222).
    const hexer = className === 'Witch' ? undefined : compiled.casters.find((c) => c.key === 'archetype:witch' && c.tradition)
    const isHex = (s: { traits?: string[] }) => !!hexer && !!s.traits?.includes('Hex')
    const hexes = compiled.focus.spells.filter(isHex).map((s) => s.name)
    const isPsi = (s: { traits?: string[] }) => !!psychic && !(s.traits ?? []).some((t) => t === 'Focus' || t === 'Hex')
    const group = (attr: AttributeKey, rank: number, cantrips: string[], spells: string[]) => ({ abilityBonus: mod[attr], proficiency: rank * 2, itemBonus: 0, focusCantrips: cantrips, focusSpells: spells })
    // Magia de warden pela Ranger Dedication (Player Core pg. 220): primal, Sabedoria, treinada, qualquer que seja a classe.
    const isWarden = (s: { id: string }) => className !== 'Ranger' && isWardenSpell(s.id)
    const wardenSpells = compiled.focus.spells.filter(isWarden).map((s) => s.name)
    const ownSpells = compiled.focus.spells.filter((s) => !isWarden(s) && !isHex(s)).map((s) => s.name)
    const ownCantrips = compiled.focus.cantrips.filter((s) => !isPsi(s)).map((s) => s.name)
    const psiCantrips = compiled.focus.cantrips.filter(isPsi).map((s) => s.name)
    let focus: Record<string, Record<string, ReturnType<typeof group>>> | undefined = focusTradition && (ownSpells.length || ownCantrips.length)
        ? { [focusTradition]: { [focusAttr]: group(focusAttr, focusRank, ownCantrips, ownSpells) } }
        : undefined
    if (psychic && psiCantrips.length) {
        const attr = psychic.attribute ?? 'cha'
        const same = focus?.occult?.[attr]
        focus = { ...focus, occult: { ...focus?.occult, [attr]: same
            ? { ...same, proficiency: Math.max(same.proficiency, psychic.rank * 2), focusCantrips: [...same.focusCantrips, ...psiCantrips] }
            : group(attr, psychic.rank, psiCantrips, []) } }
    }
    if (hexer && hexes.length) {
        const attr = hexer.attribute ?? 'int'
        const same = focus?.[hexer.tradition!]?.[attr]
        focus = { ...focus, [hexer.tradition!]: { ...focus?.[hexer.tradition!], [attr]: same
            ? { ...same, proficiency: Math.max(same.proficiency, hexer.rank * 2), focusSpells: [...same.focusSpells, ...hexes] } : group(attr, hexer.rank, [], hexes) } }
    }
    if (wardenSpells.length) {
        const same = focus?.primal?.wis
        const rank = Math.max(1, pr.spell, ...compiled.casters.map((c) => c.rank))
        focus = { ...focus, primal: { ...focus?.primal, wis: same ? { ...same, focusSpells: [...same.focusSpells, ...wardenSpells] } : group('wis', rank, [], wardenSpells) } }
        proficiencies.castingPrimal = Math.max(proficiencies.castingPrimal, rank * 2)
    }
    // Magias de foco de classe sem conjuração (warden spells do Ranger, Player Core pg. 152): o rank de magia da classe
    // também é o da tradição delas.
    if (focusTradition && focus?.[focusTradition]) {
        const k = `casting${focusTradition.charAt(0).toUpperCase()}${focusTradition.slice(1)}`
        // Quem não conjura fica treinado com a primeira magia de foco (Player Core 2, Monk: "you become trained in spell
        // attack modifiers and spell DCs").
        proficiencies[k] = Math.max(proficiencies[k] ?? 0, Math.max(compiled.focus.tradition ? 1 : 0, pr.spell) * 2)
    }

    // Companheiros.
    const specialCompanions = compiled.companions.flatMap((c) => c.kind === 'eidolon' || c.kind === 'construct'
        ? [{ ...c, kind: c.kind, typeName: c.type ? name(c.type) : undefined, block: compiled.companionRequirements.find((r) => r.activeKey === c.key)?.special?.block }] : [])
    const pets: Pet[] = compiled.companions.filter((c) => c.kind === 'animal').map((c) => companionPet(c, (id) => rules.get(id)))
    const familiars: Familiar[] = compiled.companions.filter((c) => c.kind === 'familiar').map((c) => ({
        name: c.name, type: c.type ? name(c.type) : 'Familiar',
        abilities: Object.values(c.choices).flatMap((v) => ('id' in v ? [name(v.id)] : [])),
    }))

    const ac = compiled.stats.ac
    const partOf = (re: RegExp) => ac.parts.filter((p) => re.test(p.label)).reduce((s, p) => s + p.value, 0)
    const acItem = partOf(/^item$/i)
    const acAbility = ac.parts.find((p) => /^(DES|DEX)$/.test(p.label))?.value ?? mod.dex
    const acProf = ac.total - 10 - acItem - acAbility
    const resilient = eq.armor?.resilient ?? 0

    const build: BuildInfo & { covil: Record<string, unknown>; size: number; gender: string; age: string; pets?: Pet[]; familiars?: Familiar[]; formula: { type: string; known: string[] }[]; inventorMods: unknown[]; equipmentContainers: Record<string, unknown> } = {
        name: state.name, class: className, dualClass: null, level, xp: state.xp,
        ancestry: ancestryName, heritage: heritage?.name ?? '', background: background?.name ?? '',
        alignment: 'N', gender: state.details.gender ?? 'Not set', age: state.details.age ?? 'Not set',
        deity: state.origin.deity ? name(state.origin.deity) : 'Not set',
        size: SIZE[(compiled.size ?? 'medium').toLowerCase()] ?? 2, sizeName: compiled.size ?? 'Medium',
        keyability: compiled.keyAttribute ?? '',
        languages: compiled.languages.length ? compiled.languages : ['None selected'],
        abilities: {
            ...Object.fromEntries(ATTRIBUTES.map((a) => [a, attributeScore(mod[a], partial[a])])) as Record<AttributeKey, number>,
            breakdown: {
                ancestryFree: label(breakdown.ancestryFree), ancestryBoosts: label(breakdown.ancestryBoosts), ancestryFlaws: label(breakdown.ancestryFlaws),
                backgroundBoosts: label(breakdown.backgroundBoosts), classBoosts: label(breakdown.classBoosts),
                mapLevelledBoosts: Object.fromEntries(Object.entries(breakdown.mapLevelledBoosts).map(([k, v]) => [k, label(v)])),
            },
        } as BuildInfo['abilities'],
        attributes: {
            ancestryhp: compiled.ancestryHp ?? ancestry?.ancestry?.hp ?? 0, classhp: cls?.class?.hp ?? 0,
            bonushp: compiled.stats.hp.parts.filter((p) => /^(Talentos|Feats)$/.test(p.label)).reduce((s, p) => s + p.value, 0),
            bonushpPerLevel: 0, speed: ancestry?.ancestry?.speed ?? 0, speedBonus: compiled.stats.speed.total - (ancestry?.ancestry?.speed ?? 0),
        },
        proficiencies: proficiencies as unknown as BuildInfo['proficiencies'],
        feats, specials, lores: compiled.skills.lores.map((l) => [l.name, l.rank * 2] as [string, number]),
        equipment, specificProficiencies: (() => {
            // Como o Pathbuilder: a arma favorecida da divindade e as proficiências de arma única, pelo nome.
            const out: BuildInfo['specificProficiencies'] = { trained: [], expert: [], master: [], legendary: [] }
            const names = ['', 'trained', 'expert', 'master', 'legendary'] as const
            for (const [w, r] of Object.entries(compiled.proficiency.weapons ?? {})) if (r > 0) out[names[r] as Exclude<typeof names[number], ''>].push(w.replace(/\b\w/g, (ch) => ch.toUpperCase()))
            return out
        })(),
        weapons, armor, money, spellCasters,
        focusPoints: compiled.focus.points, ...(focus ? { focus } : {}),
        mods: (() => {
            const m: Record<string, Record<string, number>> = {}
            const savePot = compiled.stats.fortitude.parts.find((p) => /resil|ABP/i.test(p.label))?.value ?? resilient
            if (savePot) for (const k of ['Fortitude', 'Reflex', 'Will']) m[k] = { 'Item Bonus': savePot }
            // A Ficha monta os Reflexos com a DES; a diferença da Mighty Bulwark vai à parte.
            const mighty = compiled.stats.reflex.parts.find((p) => p.label === 'Mighty Bulwark')?.value
            if (mighty) m.Reflex = { ...m.Reflex, 'Mighty Bulwark': mighty }
            const percPot = compiled.stats.perception.parts.find((p) => /ABP/.test(p.label))?.value
            if (percPot) m.Perception = { 'Item Bonus': percPot }
            for (const [skill, bonus] of Object.entries(compiled.skillBonus)) if (bonus) m[skill.charAt(0).toUpperCase() + skill.slice(1)] = { 'Item Bonus': bonus }
            // Officer's Medical Training (Battlecry! pg. 30): a Ficha soma SAB em Medicina; a diferença vai à parte.
            for (const [skill, attr] of Object.entries(compiled.skillAttribute) as [SkillKey, AttributeKey][]) {
                const usual = SKILL_ATTRIBUTE[skill], k = skill.charAt(0).toUpperCase() + skill.slice(1)
                m[k] = { ...m[k], [`${ATTR_LABEL[attr]} − ${ATTR_LABEL[usual]}`]: mod[attr] - mod[usual] }
            }
            // A Ficha soma INT em todo Lore; o Esoteric Lore usa CHA (Dark Archive Remastered pg. 31): a diferença vai como bônus.
            for (const l of compiled.skills.lores) if (l.attribute && mod[l.attribute] !== mod.int) m[`${l.name} Lore`] = { [`${ATTR_LABEL[l.attribute]} − Int`]: mod[l.attribute] - mod.int }
            return m
        })(),
        acTotal: { acProfBonus: acProf, acAbilityBonus: acAbility, acItemBonus: acItem, acTotal: ac.total, shieldBonus: eq.shield ? eq.shield.ac : null },
        pets, familiars,
        rituals: (state.spellcasting.rituals?.spellbook ?? []).map(name),
        resistances: compiled.resistances,
        formula: state.formulas.length ? [{ type: 'other', known: state.formulas.map(name) }] : [],
        inventorMods: [], equipmentContainers: {},
        covil: {
            ...(specialCompanions.length ? { companions: specialCompanions } : {}),
            ...(spellCasters.length ? { spellcasting } : {}),
            legacyRelics: state.options.legacyRelics ?? (Number(state.schema) === 1),
            ...(relics.length ? { relics } : {}),
            schema: 1, buildId: ctx.buildId, rulesVersion: state.rulesVersion,
            // CD de classe por outro atributo que o chave (Spellshot, Guns & Gears pg. 140).
            ...(compiled.classDcAttribute ? { classDcAttribute: compiled.classDcAttribute } : {}),
            ...(compiled.sanctification ? { sanctification: compiled.sanctification } : {}),
            warnings: compiled.warnings.filter((w) => w.level !== 'info').slice(0, 40).map((w) => ({ code: w.code, message: w.message })),
            ...(Object.keys(homebrewFeats).length ? { homebrewFeats } : {}),
            ids: Object.fromEntries(Object.entries(state.choices).flatMap(([k, v]) => ('id' in v ? [[k, v.id]] : []))),
            // Slot de cada talento escolhido (nome → chave), para "Trocar talento" na Ficha.
            slots: Object.fromEntries(compiled.taken.filter((t) => t.kind !== 'granted').map((t) => [t.entry.name, t.slot])),
            variants: compiled.featSlots.some((s) => s.kind === 'archetype') ? ['freeArchetype'] : [],
            // Só o chamado já adquirido (o poder mítico pode começar acima do nível atual, War of Immortals pg. 77).
            mythic: (() => {
                const calling = compiled.classChoices.find((c) => c.type === 'mythic-calling' && c.level <= compiled.level)
                return calling?.chosen ? { calling: name(calling.chosen) } : null
            })(),
            unarmed: eq.strikes.filter((s) => s.key === 'fist').map((s) => ({ name: s.name, die: s.die, attack: s.attack, damageBonus: s.damageBonus, damageType: s.damageType, traits: s.traits, ...(s.extraDamage.length ? { extraDamage: s.extraDamage } : {}) })),
        },
    }
    return { success: true, build }
}

/** O companheiro animal do Criador no formato da Ficha (`Pet`): o mesmo que a Ficha calcula com `computeCompanion`. */
export function companionPet(c: BuildState['companions'][number], get: (id: string) => RuleEntry | undefined): Pet {
    const chosen = Object.values(c.choices).flatMap((v) => ('id' in v ? [get(v.id)] : [])).filter((e): e is RuleEntry => !!e)
    const advanced = chosen.filter((e) => e.type === 'animal-companion-advanced').map((e) => e.name)
    const incredible = advanced.filter((name) => !/^mature/i.test(name))
    const barding = c.choices.barding
    return {
        ...(barding && 'value' in barding ? { armor: barding.value } : {}),
        type: 'Animal Companion', name: c.name, animal: c.type ? get(c.type)?.name ?? c.type : undefined,
        mature: advanced.length > 0 || !!c.choices.mature && 'value' in c.choices.mature && c.choices.mature.value === 'true',
        incredible: incredible.length > 0, incredibleType: incredible.join(', ') || undefined,
        specializations: chosen.filter((e) => e.type === 'animal-companion-specialization').map((e) => e.name), equipment: [],
    }
}
