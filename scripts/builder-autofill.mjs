// Preenchedor automático de personagem do Criador, para os testes que sobem um personagem do 1º ao 20º sem mão humana
// (`check-builder-classes.mjs`). A cada nível, escolhe o que abriu: aumentos de atributo, treinos e aumentos de perícia,
// opções de classe, salvaguarda, grupo de arma, talentos (classe, ancestralidade, perícia, geral, arquétipo, mítico) e
// magias (grimório, preparadas, repertório, assinaturas). Só escolhe entrada comum, sem ChoiceSet próprio, que passa no
// pré-requisito; o que não souber preencher fica pendente, e o relatório mostra.
import { sanitizeBuildState } from '../src/modules/character-builder/sanitize.ts'
import { grantInventoryKey, itemMatches } from '../src/modules/character-builder/engine/itemPredicate.ts'
import { fitsSlotTraits } from '../src/modules/character-builder/engine/slots.ts'
import { pickableAbility } from '../src/modules/character-builder/engine/companions.ts'
import { fitsTactic } from '../src/modules/character-builder/engine/commander.ts'
import { ABILITY_NEEDS } from '../src/modules/character-builder/engine/companionSources.ts'

export const ATTRS = ['str', 'dex', 'con', 'int', 'wis', 'cha']
export const SKILLS = ['acrobatics', 'arcana', 'athletics', 'crafting', 'deception', 'diplomacy', 'intimidation', 'medicine', 'nature',
    'occultism', 'performance', 'religion', 'society', 'stealth', 'survival', 'thievery']
const FALLBACK_ARCHETYPES = ['sentinel', 'medic', 'marshal', 'fighter', 'rogue', 'champion']
export const slugOf = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
// Talento simples para encher vaga: sem escolha própria (ChoiceSet abre vaga filha que o preenchedor não conhece).
// Qualquer talento comum (o ChoiceSet abre escolha filha, que o preenchedor também faz). Talento mítico é sempre
// incomum na AON (War of Immortals): com a variante ligada, vale o incomum.
const plain = (e, uncommon = false) => (e.rarity ?? 'common') === 'common' || (uncommon && e.rarity === 'uncommon')
const ordered = (first, all) => [...new Set([...first.filter((x) => all.includes(x)), ...all])]

/**
 * `list(path)` lê uma lista do catálogo; `pickerEditions` resolve legado × Remaster; `plan` = { attrs, skills,
 * dedication, archetypeList } dá a prioridade de atributos e perícias e o arquétipo do personagem.
 */
export function makeAutofill({ list, pickerEditions, plan = {} }) {
    const attrOrder = ordered(plan.attrs ?? [], ATTRS)
    const skillOrder = ordered(plan.skills ?? [], SKILLS)

    const prefer = new Set(plan.feats ?? [])
    async function featCandidates(path, cap, taken, slot = {}) {
        return pickerEditions(await list(path), null)
            .filter((e) => e.type === 'feat' && fitsSlotTraits(e, slot) && (e.level ?? 1) <= cap && plain(e, path === 'feats/mythic') && !taken.has(e.id))
            .sort((a, b) => Number(prefer.has(b.name)) - Number(prefer.has(a.name)) || (b.level ?? 1) - (a.level ?? 1) || a.name.localeCompare(b.name))
    }

    async function fillFeats(state, compiled, level, className, choices) {
        const taken = new Set(compiled.taken.map((t) => t.entry.id))
        const hasDedication = plan.dedication && compiled.taken.some((t) => t.entry.name === plan.dedication)
        for (const slot of compiled.featSlots.filter((s) => s.level === level && !s.parent && !state.choices[s.key])) {
            const cap = slot.maxLevel ?? level
            const paths = {
                class: [`feats/class/${slugOf(className)}`],
                ancestry: ['feats/ancestry/human'],
                skill: ['feats/skill'],
                general: ['feats/general', 'feats/skill'],
                mythic: ['feats/mythic'],
                paragon: ['feats/ancestry/human'],
                // Arquétipo Livre aceita qualquer talento de arquétipo (Player Core pg. 215): depois do principal, os comuns.
                // (só depois da dedicação do plano, senão uma outra tomaria a vaga do 2º antes do talento que ela pede).
                archetype: [...(plan.archetypeList ? [plan.archetypeList] : []), ...(hasDedication || !plan.dedication ? FALLBACK_ARCHETYPES.map((a) => `feats/archetype/${a}`) : [])],
            }[slot.kind] ?? []
            let pick
            // A dedicação vai na primeira vaga de arquétipo (ou na de classe, sem Arquétipo Livre).
            if (plan.dedication && !hasDedication && !Object.values(choices).some((c) => c?.id && c.id === plan.dedicationId)
                && (slot.kind === 'archetype' || (slot.kind === 'class' && plan.classSlotDedication))) {
                const ded = (await list(plan.archetypeList)).find((e) => e.name === plan.dedication && !e.superseded)
                if (ded) { plan.dedicationId = ded.id; if (compiled.featEligibility(slot.key, level, ded)?.result === 'ok') pick = ded }
            }
            // No 12º, o talento mítico é a dedicação de um destino (War of Immortals pg. 77).
            const destiny = slot.kind === 'mythic' && level === 12
            let maybe
            for (const path of paths) {
                if (pick) break
                // Segunda dedicação só fora do arquétipo do plano e depois de dois talentos dele (Player Core pg. 215, o motor confere).
                const other = slot.kind === 'archetype' && path !== plan.archetypeList
                for (const e of await featCandidates(path, cap, taken, slot)) {
                    if (e.name.endsWith(' Dedication') !== (destiny || (other && !compiled.taken.some((t) => (t.entry.traits ?? []).includes('Archetype') && path.endsWith(slugOf(t.entry.name.replace(/ Dedication$/, ''))))))) continue
                    const result = compiled.featEligibility(slot.key, level, e)?.result
                    if (result === 'ok') { pick = e; break }
                    if (result === 'unknown' && !maybe) maybe = e
                }
            }
            // Sem nenhum que passa, o que o motor não sabe conferir ("confira") — o jogador decidiria lendo o texto.
            pick ??= maybe
            if (pick) { choices[slot.key] = { id: pick.id }; taken.add(pick.id) }
            else if (process.env.AUTOFILL_DEBUG) {
                const seen = (await Promise.all(paths.map((p) => featCandidates(p, cap, taken, slot)))).flat()
                console.log(`[autofill] ${slot.key} (${slot.kind}, nível ${level}): ${seen.length} candidatos`,
                    seen.slice(0, 6).map((e) => { const r = compiled.featEligibility(slot.key, level, e); return `${e.name}=${r?.result}${r?.result === 'fail' ? ` [${(r.parts ?? []).filter((x) => x.result === 'fail').map((x) => x.reason ?? x.text).join('; ')}]` : ''}` }).join(', '))
            }
        }
    }

    async function spellList(tradition) {
        if (!tradition) return []
        return pickerEditions(await list(`spells/${tradition}`), null).filter((e) => (e.rarity ?? 'common') === 'common' && !e.spell?.focus)
            .sort((a, b) => a.name.localeCompare(b.name))
    }
    const rankOf = (e) => (e.spell?.cantrip ? 0 : e.spell?.rank ?? e.level ?? 1)

    async function fillSpells(state, compiled, spellcasting) {
        for (const caster of compiled.casters) {
            const pool = await spellList(caster.tradition)
            if (!pool.length) continue
            const mine = { ...(spellcasting[caster.key] ?? {}) }
            const maxRank = caster.perDay.reduce((m, n, r) => (n > 0 ? r : m), 0)
            const book = caster.known?.kind === 'book'
            if (book) {
                const have = new Set(mine.spellbook ?? [])
                const cantrips = pool.filter((e) => rankOf(e) === 0)
                // Do rank mais baixo para o mais alto: a vaga de aprendizado aceita rank menor ou igual ao do nível (Player Core pg. 192).
                const leveled = pool.filter((e) => rankOf(e) > 0 && rankOf(e) <= Math.max(1, maxRank)).sort((a, b) => rankOf(a) - rankOf(b))
                const curriculum = caster.known.curriculum
                const curriculumIds = new Set(Object.values(curriculum?.optionsByRank ?? {}).flat())
                const isCantrip = (id) => pool.some((p) => p.id === id && rankOf(p) === 0)
                for (const e of cantrips) if ([...have].filter(isCantrip).length < (caster.known.cantrips ?? 0)) have.add(e.id)
                // Vagas de aprendizado por rank máximo (learnSlots): cada uma aceita magia de rank menor ou igual. Fora do currículo,
                // que conta à parte (Player Core pg. 192).
                // A concedida (lição da Witch) também conta à parte.
                const granted = new Set((caster.granted ?? []).map((g) => g.id))
                const free = leveled.filter((e) => !curriculumIds.has(e.id) && !granted.has(e.id))
                const slots = caster.known.learnSlots ?? [0, caster.known.spells ?? 0]
                const byRank = slots.map(() => 0)
                for (const id of have) { const e = pool.find((p) => p.id === id); if (e && rankOf(e) > 0 && !curriculumIds.has(id) && !granted.has(id)) byRank[Math.min(rankOf(e), slots.length - 1)]++ }
                slots.forEach((n, r) => {
                    for (const e of free) {
                        if (byRank[r] >= n) break
                        // Sem vagas por rank (familiar da Witch), qualquer rank que ela lança serve.
                        if ((caster.known.learnSlots && rankOf(e) !== r) || have.has(e.id)) continue
                        have.add(e.id); byRank[r]++
                    }
                })
                // O truque do currículo (Player Core pg. 192) também precisa estar no grimório para ser preparado.
                if ((caster.restricted?.perDay?.[0] ?? 0) > 0) { const c0 = curriculum?.optionsByRank?.[0]?.[0]; if (c0) have.add(c0) }
                if (curriculum) for (const [rank, n] of Object.entries(curriculum.learnByRank ?? {})) {
                    for (const id of (curriculum.optionsByRank?.[rank] ?? []).slice(0, n)) have.add(id)
                }
                mine.spellbook = [...have]
            }
            const known = book ? pool.filter((e) => mine.spellbook.includes(e.id)) : pool
            if (caster.type === 'prepared' && !caster.automaticPrepared) {
                const prepared = { ...(mine.prepared ?? {}) }
                for (let r = 0; r <= 10; r++) {
                    const slots = (caster.perDay[r] ?? 0) - (caster.restricted?.kind === 'curriculum' ? caster.restricted.perDay[r] ?? 0 : 0)
                    if (slots <= 0) { delete prepared[r]; continue }
                    const fit = known.filter((e) => (r === 0 ? rankOf(e) === 0 : rankOf(e) > 0 && rankOf(e) <= r))
                    if (!fit.length) continue
                    prepared[r] = Array.from({ length: slots }, (_, i) => fit[i % fit.length].id)
                }
                mine.prepared = prepared
                if (caster.restricted?.kind === 'curriculum') {
                    const key = `${caster.key}:curriculum`
                    const cur = { ...(spellcasting[key]?.prepared ?? {}) }
                    for (let r = 0; r <= 10; r++) {
                        const n = caster.restricted.perDay[r] ?? 0
                        const opts = (caster.restricted.optionsByRank[r] ?? []).filter((id) => mine.spellbook?.includes(id))
                        if (n > 0 && opts.length) cur[r] = Array.from({ length: n }, (_, i) => opts[i % opts.length])
                    }
                    spellcasting[key] = { ...(spellcasting[key] ?? {}), prepared: cur }
                }
            } else if (caster.type === 'spontaneous') {
                const repertoire = { ...(mine.repertoire ?? {}) }
                const used = new Set(Object.values(repertoire).flat())
                for (let r = 0; r <= 10; r++) {
                    const want = caster.known?.perRank ? caster.known.perRank[r] ?? 0 : caster.perDay[r] ?? 0
                    const list = [...(repertoire[r] ?? [])]
                    const granted = new Set((caster.granted ?? []).filter((g) => g.rank === r).map((g) => g.id))
                    const count = () => list.filter((id) => !granted.has(id)).length
                    for (const e of pool.filter((e) => rankOf(e) === r)) if (count() < want && !used.has(e.id)) { list.push(e.id); used.add(e.id) }
                    if (list.length) repertoire[r] = list
                }
                mine.repertoire = repertoire
                // Uma assinatura por rank pedido (Bard, Sorcerer, Oracle: Player Core pg. 96) ou a contagem da classe.
                const signature = [...(mine.signature ?? [])]
                const ranks = caster.signatureRanks ?? Object.keys(repertoire).map(Number).filter((r) => r > 0).sort((a, b) => a - b)
                const want = caster.signatureCount ?? ranks.length
                for (const r of ranks) {
                    if (signature.length >= want) break
                    if (caster.signatures?.some((x) => x.learnedRank === r)) continue
                    const id = (repertoire[r] ?? []).find((x) => !signature.includes(x))
                    if (id) signature.push(id)
                }
                // Signature Spell Expansion: mais duas, de rank base até o 3º.
                const spare = caster.signatureExtra
                const extras = spare ? ranks.filter((r) => r <= spare.maxRank).flatMap((r) => (repertoire[r] ?? []).filter((x) => !signature.includes(x))) : []
                for (const id of extras.slice(0, Math.max(0, (spare?.count ?? 0) - (caster.signatures ?? []).filter((x) => x.extra).length))) signature.push(id)
                if (signature.length) mine.signature = signature
            }
            spellcasting[caster.key] = mine
        }
    }

    /** Preenche as vagas do nível atual que ainda estão vazias; devolve o estado novo. */
    async function fillCompanions(state, compiled) {
        const companions = [...(state.companions ?? [])]
        for (const r of compiled.companionRequirements ?? []) {
            if (r.optional) continue
            let c = companions.find((x) => x.key === r.key)
            if (!c) { c = { key: r.key, kind: r.kind, name: `Teste ${r.kind}`, ...(r.type ? { type: r.type } : {}), choices: {} }; companions.push(c) }
            if (r.kind === 'animal' && !c.type) {
                const animal = pickerEditions(await list('companions/animal'), null).find((e) => e.type === 'animal-companion' && (e.rarity ?? 'common') === 'common')
                if (animal) c.type = animal.id
            }
            if (r.kind === 'animal') {
                // O avanço e as especializações que os talentos já abriram.
                const animals = await list('companions/animal')
                const need = { 'animal-companion-advanced': r.incredible ? 1 : 0, 'animal-companion-specialization': r.specializations }
                for (const [type, count] of Object.entries(need)) for (const e of pickerEditions(animals.filter((x) => x.type === type), null)) {
                    const have = Object.values(c.choices).filter((v) => animals.find((x) => x.id === v.id)?.type === type)
                    if (have.length >= count) break
                    if (!have.some((v) => v.id === e.id)) c.choices = { ...c.choices, [`advance-${Object.keys(c.choices).length + 1}`]: { id: e.id } }
                }
            }
            // Eidolon e construto: as opções do bloco (atributos, tradição, golpes, aumentos), as primeiras que cabem.
            for (const option of r.special?.options ?? []) {
                if (!option.required || c.choices[option.key]) continue
                const values = option.values.map((v) => v.value)
                const count = option.count ?? 1
                if (!values.length) continue
                c.choices = { ...c.choices, [option.key]: count > 1
                    ? (values.every((v) => ATTRS.includes(v)) ? { boosts: values.slice(0, count) } : { skills: values.slice(0, count) })
                    : { value: values[0] } }
            }
            if (r.kind === 'familiar' && !c.type) {
                const all = pickerEditions(await list('companions/familiar'), null)
                // A que a origem dá fora do limite (plant ou fungus do Leshy Familiar).
                const free = all.find((e) => r.freeOne.includes(e.name))
                if (free && !Object.values(c.choices).some((v) => r.freeOne.includes(all.find((e) => e.id === v.id)?.name))) c.choices = { ...c.choices, 'ability-free': { id: free.id } }
                const wanted = (r.abilities ?? 0) - (r.granted?.count ?? 0) + (free ? 1 : 0)
                const have = Object.values(c.choices).filter((v) => 'id' in v).length
                const pool = pickerEditions((await list('companions/familiar')).filter(pickableAbility), null).filter((e) => !(e.rules ?? []).length && !r.always.includes(e.name) && !r.freeOne.includes(e.name) && !ABILITY_NEEDS[e.name.toLowerCase()])
                const used = new Set(Object.values(c.choices).flatMap((v) => ('id' in v ? [v.id] : [])))
                let n = 0
                for (const e of pool) {
                    if (have + n >= wanted) break
                    if (used.has(e.id)) continue
                    let k = 0
                    while (c.choices[`ability-${k}`]) k++
                    c.choices = { ...c.choices, [`ability-${k}`]: { id: e.id } }
                    n++
                }
            }
        }
        return companions
    }

    return async function fill(state, compiled, level, className, { last = false } = {}) {
        const choices = { ...state.choices }
        for (const g of compiled.boostGroups.filter((g) => g.key !== 'class-key' && g.level === level && g.chosen.length < g.count)) {
            const pool = ordered(attrOrder, g.options.length && !g.oneOf ? g.options : ATTRS).filter((a) => (g.options.length && !g.oneOf ? g.options.includes(a) : true) && !g.fixed.includes(a))
            const picked = [...g.chosen]
            for (const a of [...(g.oneOf ? ordered(attrOrder, g.options) : []), ...pool]) if (picked.length < g.count && !picked.includes(a)) picked.push(a)
            choices[g.key] = { boosts: picked }
        }
        // O que esta passada já escolheu conta para o teto: dois aumentos do mesmo nível não vão para a mesma perícia.
        const bump = {}
        const rankNow = (k) => (compiled.skills.rank[k] ?? 0) + (bump[k] ?? 0)
        for (const s of compiled.skillSlots.filter((s) => s.level === level && !s.loreOnly && s.chosen.length < s.count)) {
            const max = level >= 15 ? 4 : level >= 7 ? 3 : 2
            const pool = ordered(skillOrder, s.options.length ? s.options.map((o) => o.replace(/^skill:/, '')) : SKILLS)
                .filter((k) => SKILLS.includes(k) && (!s.options.length || s.options.includes(`skill:${k}`)))
                .filter((k) => s.kind === 'train' ? rankNow(k) === 0 : rankNow(k) >= 1 && rankNow(k) < max)
            const picked = [...s.chosen]
            for (const k of pool) if (picked.length < s.count && !picked.includes(`skill:${k}`)) { picked.push(`skill:${k}`); bump[k] = (bump[k] ?? 0) + 1 }
            if (picked.length) choices[s.key] = { skills: picked }
        }
        // Saber à escolha (antecedente, Additional Lore): um nome por vaga, para não repetir treino.
        for (const s of compiled.skillSlots.filter((s) => s.level === level && s.loreOnly && s.kind === 'train' && s.chosen.length < s.count))
            choices[s.key] = { skills: [...s.chosen, ...Array.from({ length: s.count - s.chosen.length }, (_, i) => `lore:teste-${slugOf(s.key)}-${i}`)] }
        // Vagas do mesmo tipo (Aparição 1 e 2, Tática 1–8) não repetem a opção.
        const usedOptions = new Set(compiled.classChoices.map((c) => c.chosen).filter(Boolean))
        for (const c of compiled.classChoices.filter((c) => c.level <= level && !c.chosen && !c.fixed && c.options?.length)) {
            const wanted = plan.subclass?.[c.type]
            const options = pickerEditions(c.options, null).filter((o) => !usedOptions.has(o.id))
            const pick = options.find((o) => o.name === wanted) ?? options[0]
            if (pick) { choices[c.key] = { id: pick.id }; usedOptions.add(pick.id) }
        }
        // Divine Access (Oracle, 11º): a divindade com o domínio do mistério e magias de clérigo para escolher.
        for (const c of compiled.classChoices.filter((c) => c.type === 'divine-access' && c.level <= level && !c.chosen)) {
            const pick = pickerEditions(await list('core/deities'), null).find((d) => d.deity?.clericSpells?.length > 2 && d.deity.domains?.some((x) => (c.domains ?? []).includes(x.toLowerCase())))
            if (pick) choices[c.key] = { id: pick.id }
        }
        // Magia de foco com escolha ("your choice of X or Y").
        for (const f of compiled.focus?.choices ?? []) if (!f.chosen && !choices[f.key] && f.options.length) choices[f.key] = { id: f.options[0] }
        // Vagas irmãs (Divine Access: magia 1, 2 e 3) não repetem a opção na mesma passada.
        const sameFeature = new Set()
        for (const f of (compiled.featureChoices ?? []).filter((f) => f.level <= level && !f.chosen && f.options.length)) {
            const stem = f.key.replace(/-\d+$/, '')
            const pick = f.options.find((o) => !sameFeature.has(`${stem}=${o.value}`)) ?? f.options[0]
            sameFeature.add(`${stem}=${pick.value}`)
            choices[f.key] = { value: pick.value }
        }
        for (const s of compiled.saveChoices.filter((s) => s.level === level && !s.chosen)) choices[s.key] = { value: 'reflex' }
        for (const g of compiled.groupChoices.filter((g) => g.level === level && !g.chosen)) choices[g.key] = { value: 'sword' }
        // Escolhas filhas (ChoiceSet do talento, da herança, do antecedente): valor ou perícia, a primeira opção livre.
        const granted = []
        for (const child of (compiled.featChildren ?? []).filter((c) => c.level <= level && !c.chosen && !choices[c.key])) {
            if (child.kind === 'feat' && child.filter?.optionType) {
                // Opção de classe pela etiqueta (linhagem do Sorcerer Dedication, causa do Champion Dedication…).
                const wanted = plan.subclass?.[child.filter.optionType]
                const options = pickerEditions((await list('core/class-features')).filter((e) => e.type === child.filter.optionType && fitsTactic(child.filter, e.id) && !(e.type === 'tactic' && Object.values(choices).some((c) => c?.id === e.id))), null)
                const pick = options.find((o) => o.name === wanted) ?? options.find((o) => (o.rarity ?? 'common') === 'common')
                if (pick) choices[child.key] = { id: pick.id }
                continue
            }
            if (child.kind === 'feat' && child.filter?.spellcastingDedication) {
                // Eldritch Trickster (Advanced Player's Guide pg. 134): a dedicação cujo pré-requisito o personagem cumpre.
                for (const name of ['Wizard', 'Cleric', 'Druid', 'Bard', 'Sorcerer', 'Witch', 'Oracle']) {
                    const e = pickerEditions(await list(`feats/archetype/${name.toLowerCase()}`), null).find((x) => x.name === `${name} Dedication`)
                    if (!e || compiled.featEligibility(child.key, child.level, e)?.result === 'fail' && !last) continue
                    choices[child.key] = { id: e.id, qualifier: `archetype:${name.toLowerCase()}` }
                    break
                }
                continue
            }
            if (child.kind === 'feat') {
                // A lista pelo traço do filtro ("Fighter" → feats/class/fighter, Basic Maneuver); sem traço de classe, a da
                // própria classe e as gerais. O talento escolhido tem de passar no pré-requisito, como numa vaga comum.
                const traitLists = (child.filter?.traits ?? []).map(slugOf).flatMap((t) => [`feats/class/${t}`, `feats/archetype/${t}`])
                const lists = child.filter?.category === 'skill' ? ['feats/skill'] : child.filter?.category === 'general' ? ['feats/general', 'feats/skill']
                    : [...traitLists, `feats/class/${slugOf(className)}`, 'feats/general', 'feats/skill']
                const taken = new Set(compiled.taken.map((t) => t.entry.id))
                let pick, maybe
                for (const path of lists) {
                    if (pick) break
                    for (const e of await featCandidates(path, child.filter?.maxLevel ?? level, taken)) {
                        if (!(child.filter?.traits ?? []).every((t) => (e.traits ?? []).some((x) => x.toLowerCase() === t.toLowerCase()))) continue
                        if (child.filter?.without?.some((t) => (e.traits ?? []).some((x) => x.toLowerCase() === t))) continue
                        if (e.name.endsWith(' Dedication')) continue
                        const result = compiled.featEligibility(child.key, child.level, e)?.result
                        if (result === 'ok') { pick = e; break }
                        if (result !== 'fail' && !maybe) maybe = e
                    }
                }
                pick ??= maybe
                if (pick) choices[child.key] = { id: pick.id }
                else if (process.env.AUTOFILL_DEBUG) console.log(`[autofill] filha ${child.key}: nenhum talento (${JSON.stringify(child.filter)})`)
                continue
            }
            if (child.kind === 'item' && child.itemFilter) {
                // Arma ou escudo concedido (ikon, Verdant Weapon): o primeiro comum do filtro, também no inventário como ganho.
                const pool = pickerEditions(await list(child.itemFilter.itemType === 'shield' ? 'items/shields' : 'items/weapons'), null)
                const pick = pool.find((e) => (e.rarity ?? 'common') === 'common' && itemMatches(e, child.itemFilter))
                if (pick) {
                    choices[child.key] = { id: pick.id }
                    if (child.grants) granted.push({ key: grantInventoryKey(child.key), item: pick.id, qty: 1, acquired: 'given' })
                }
                continue
            }
            const options = child.options ?? []
            const free = child.kind === 'skill' ? options.find((o) => compiled.skills.rank[o.value.replace(/^skill:/, '')] === 0) : undefined
            const pick = free ?? options[0]
            if (pick) choices[child.key] = { value: pick.value }
        }
        await fillFeats(state, compiled, level, className, choices)
        const spellcasting = { ...(state.spellcasting ?? {}) }
        await fillSpells(state, compiled, spellcasting)
        // Magias inatas com escolha (Mythic Magic, talentos de ancestralidade): tradição e magias da lista ou das opções.
        for (const innate of compiled.innate ?? []) for (const choice of innate.choices ?? []) {
            if (choice.tradition && !choice.tradition.chosen && !choices[choice.tradition.key]) choices[choice.tradition.key] = { value: choice.tradition.options[0] }
            const tradition = choice.list?.tradition ?? innate.tradition ?? choice.tradition?.options?.[0] ?? 'arcane'
            const pool = choice.options ? choice.options : (await spellList(tradition)).filter((e) => choice.list?.cantrip ? rankOf(e) === 0
                : rankOf(e) > 0 && (choice.list?.rank ? rankOf(e) === choice.list.rank : rankOf(e) <= (choice.list?.maxRank ?? innate.rank ?? 10))).map((e) => e.id)
            const chosen = new Set(choice.chosen ?? [])
            for (let n = 0; n < choice.count; n++) {
                const key = `${choice.key}:${n}`
                if (choices[key]) continue
                const id = pool.find((x) => !chosen.has(x))
                if (id) { choices[key] = { id }; chosen.add(id) }
            }
        }
        // Idiomas: os comuns, em ordem alfabética, até as vagas (Player Core pg. 89).
        let origin = state.origin
        // Divindade (Cleric, Champion, dedicações): a primeira do catálogo que a classe aceita, ou a primeira comum.
        if (compiled.pending.some((p) => p.key === 'class-deity') && !origin.deity) {
            const deities = pickerEditions(await list('core/deities'), null).filter((e) => (e.rarity ?? 'common') === 'common')
            const fit = plan.deity ? deities.find((e) => e.name === plan.deity) : deities[0]
            if (fit) origin = { ...origin, deity: fit.id }
        }
        const missing = compiled.pending.find((p) => p.key === 'languages')?.missing ?? 0
        if (missing > 0) {
            const have = new Set(origin.languages ?? [])
            const known = new Set(compiled.languages ?? [])
            const pool = (await list('core/languages')).filter((e) => (e.rarity ?? 'common') === 'common' && !have.has(e.id) && !known.has(e.name))
                .sort((a, b) => a.name.localeCompare(b.name))
            origin = { ...origin, languages: [...have, ...pool.slice(0, missing).map((e) => e.id)] }
        }
        // Tradição que só o jogador decide (o motor não a tirou da subclasse): na última passada, a primeira das quatro.
        if (last) for (const p of compiled.pending.filter((p) => /^spell-tradition/.test(p.key) && !choices[p.key])) choices[p.key] = { value: 'arcane' }
        const companions = await fillCompanions(state, compiled)
        const inventory = [...(state.inventory ?? []).filter((i) => !granted.some((g) => g.key === i.key)), ...granted]
        return sanitizeBuildState({ ...state, origin, choices, spellcasting, companions, inventory })
    }
}
