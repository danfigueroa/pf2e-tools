// Avanço incremental × criação direta (PLANO-CORRECOES, P3 item 1): para cada classe e subclasse, um personagem sobe do
// 1º ao 20º nível pelo `advanceState` (marco, sem XP), preenchendo a cada nível as vagas que se abriram (aumentos de
// atributo, treinos e aumentos de perícia, talentos de classe, perícia, gerais e de ancestralidade, subclasse,
// salvaguarda e grupo de arma). Depois, o estado final é rebaixado a cada nível (`reduceState`, que preserva as escolhas
// de cima) e compilado direto. Confere:
// - mesmo retrato: o que se via ao passar pelo nível L é o que a criação direta no nível L mostra (escolha de nível
//   acima nunca vaza para baixo, e escolha de baixo não muda ao subir);
// - nenhuma escolha órfã no 20º (toda vaga preenchida continua existindo depois de subir);
// - nenhum talento escolhido passou a falhar o pré-requisito em nível mais alto;
// - o pacote do servidor (`api/_lib/builder-engine.gen.js`) publica no 20º o mesmo retrato que o motor TS.
// Lê o catálogo PUBLICADO; não grava nada.
//
//   node --env-file=.env scripts/check-builder-walk.mjs [--class Fighter] [--all-branches]
import { register } from 'node:module'

register('./ts-loader.mjs', import.meta.url)

const { currentRulesVersion } = await import('../api/_lib/rules-core.js')
const { readPublishedRuleFile } = await import('../api/_lib/rules-store.js')
const { compileFromCatalog } = await import('../src/modules/character-builder/engine/catalog.ts')
const server = await import('../api/_lib/builder-engine.gen.js')
const { classChoiceSlots } = await import('../src/modules/character-builder/engine/classChoices.ts')
const { advanceState, reduceState } = await import('../src/modules/character-builder/engine/levelup.ts')
const { emptyBuildState, sanitizeBuildState } = await import('../src/modules/character-builder/sanitize.ts')
const { pickerEditions } = await import('../src/modules/character-builder/remaster.ts')
const { fitsSlotTraits } = await import('../src/modules/character-builder/engine/slots.ts')

const args = process.argv.slice(2)
const only = args.includes('--class') ? args[args.indexOf('--class') + 1] : null
const allBranches = args.includes('--all-branches')

const version = await currentRulesVersion()
const cache = new Map()
const reader = { read: (p) => { if (!cache.has(p)) cache.set(p, readPublishedRuleFile(version, `${p}.json`).catch(() => null)); return cache.get(p) } }
const list = async (p) => (await reader.read(p)) ?? []
const classes = pickerEditions(await list('core/classes'), null).filter((c) => !only || c.name === only)
const classFeatures = await list('core/class-features')
const human = (await list('core/ancestries')).find((a) => a.name === 'Human' && a.remaster !== false)
const heritage = (await list('core/heritages')).find((h) => h.name === 'Skilled Human' && h.remaster !== false)
const background = (await list('core/backgrounds')).find((b) => b.name === 'Farmhand' && b.remaster !== false)
if (!human || !heritage || !background) throw new Error('origem de teste ausente do catálogo')

const ATTRS = ['str', 'dex', 'con', 'int', 'wis', 'cha']
const SKILLS = ['acrobatics', 'arcana', 'athletics', 'crafting', 'deception', 'diplomacy', 'intimidation', 'medicine', 'nature',
    'occultism', 'performance', 'religion', 'society', 'stealth', 'survival', 'thievery']
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
// Talento simples para encher vaga: sem escolha própria (ChoiceSet abre vaga filha que o percorredor não preenche).
const plain = (e) => !(e.rules ?? []).some((r) => r.key === 'ChoiceSet' || r.key === 'GrantItem') && e.rarity === 'common'

/** O retrato que importa comparar: números, graduações, talentos tomados e vagas usadas. */
function fingerprint(c) {
    return JSON.stringify({
        attrs: c.attributes, skills: c.skills.rank, lores: c.skills.lores, prof: c.proficiency,
        stats: Object.fromEntries(Object.entries(c.stats).map(([k, s]) => [k, s?.total ?? null])),
        taken: c.taken.map((t) => `${t.slot}=${t.entry.id}`).sort(),
        features: c.classFeatures.filter((f) => f.level <= c.level).map((f) => f.name),
        casters: c.casters.map((x) => ({ key: x.key, rank: x.rank, slots: x.slots })),
    })
}

/** Preenche as vagas do nível atual que ainda estão vazias; devolve o estado novo. */
async function fill(state, compiled, level, className) {
    const choices = { ...state.choices }
    for (const g of compiled.boostGroups.filter((g) => g.key !== 'class-key' && g.level === level && g.chosen.length < g.count)) {
        const pool = (g.options.length && !g.oneOf ? g.options : ATTRS).filter((a) => !g.fixed.includes(a))
        const picked = [...g.chosen]
        for (const a of [...(g.oneOf ? g.options : []), ...pool]) if (picked.length < g.count && !picked.includes(a)) picked.push(a)
        choices[g.key] = { boosts: picked }
    }
    for (const s of compiled.skillSlots.filter((s) => s.level === level && !s.loreOnly && s.chosen.length < s.count)) {
        const max = level >= 15 ? 4 : level >= 7 ? 3 : 2
        const pool = (s.options.length ? s.options.map((o) => o.replace(/^skill:/, '')) : SKILLS)
            .filter((k) => SKILLS.includes(k))
            .filter((k) => s.kind === 'train' ? compiled.skills.rank[k] === 0 : compiled.skills.rank[k] >= 1 && compiled.skills.rank[k] < max)
        const picked = [...s.chosen]
        for (const k of pool) if (picked.length < s.count && !picked.includes(`skill:${k}`)) picked.push(`skill:${k}`)
        if (picked.length) choices[s.key] = { skills: picked }
    }
    for (const c of compiled.classChoices.filter((c) => c.level === level && !c.chosen && !c.fixed && c.options?.length)) {
        choices[c.key] = { id: pickerEditions(c.options, null)[0].id }
    }
    for (const f of compiled.featureChoices.filter((f) => f.level <= level && !f.chosen && f.options.length)) choices[f.key] = { value: f.options[0].value }
    for (const s of compiled.saveChoices.filter((s) => s.level === level && !s.chosen)) choices[s.key] = { value: 'reflex' }
    for (const g of compiled.groupChoices.filter((g) => g.level === level && !g.chosen)) choices[g.key] = { value: 'sword' }
    const takenIds = new Set(compiled.taken.map((t) => t.entry.id))
    for (const slot of compiled.featSlots.filter((s) => s.level === level && !s.parent && !state.choices[s.key])) {
        const path = slot.kind === 'class' ? `feats/class/${slug(className)}` : slot.kind === 'ancestry' ? 'feats/ancestry/human'
            : slot.kind === 'skill' ? 'feats/skill' : slot.kind === 'general' ? 'feats/general' : null
        if (!path) continue
        const cap = slot.maxLevel ?? level
        const candidates = pickerEditions(await list(path), null)
            .filter((e) => (e.level ?? 1) <= cap && fitsSlotTraits(e, slot) && plain(e) && !takenIds.has(e.id))
            .sort((a, b) => (b.level ?? 1) - (a.level ?? 1) || a.name.localeCompare(b.name))
        const pick = candidates.find((e) => compiled.featEligibility(slot.key, level, e)?.result === 'ok')
        if (pick) { choices[slot.key] = { id: pick.id }; takenIds.add(pick.id) }
    }
    return { ...state, choices }
}

const compile = async (state) => (await compileFromCatalog(sanitizeBuildState(state), { reader })).compiled
let failures = 0
let walks = 0
for (const cls of classes) {
    const axes = classChoiceSlots(cls, classFeatures).filter((s) => s.level === 1 && !/:\d+$/.test(s.key))
    const options = axes.flatMap((s) => pickerEditions(s.options, null).map((o) => ({ key: s.key, id: o.id, name: o.name })))
    const branches = allBranches ? options : options.slice(0, 1)
    for (const branch of branches.length ? branches : [null]) {
        walks++
        const label = `${cls.name}${branch ? ` (${branch.name})` : ''}`
        let state = { ...emptyBuildState(label, version), level: 1, class: { id: cls.id, keyAttribute: cls.class?.keyAttribute?.[0] },
            origin: { ancestry: human.id, heritage: heritage.id, background: background.id } }
        if (branch) state.choices[branch.key] = { id: branch.id }
        const seen = []
        const problems = []
        for (let level = 1; level <= 20; level++) {
            if (level > 1) {
                const r = advanceState(state, { from: level - 1, to: level, mode: 'milestone' })
                if (!r.applied) { problems.push(`nível ${level}: avanço recusado (${r.reason})`); break }
                state = r.state
            }
            // Duas passadas: a escolha de um nível pode abrir outra no mesmo nível (INT, subclasse).
            for (let pass = 0; pass < 2; pass++) state = await fill(state, await compile(state), level, cls.name)
            const c = await compile(state)
            seen[level] = fingerprint(c)
            for (const t of c.taken.filter((t) => t.kind !== 'granted' && t.kind !== 'child' && t.prereq.result === 'fail')) problems.push(`nível ${level}: ${t.entry.name} (${t.slot}) falha o pré-requisito`)
        }
        const top = await compile(state)
        const final = sanitizeBuildState(state)
        const [tsSheet, serverSheet] = await Promise.all([compileFromCatalog(final, { reader }), server.compileFromCatalog(final, { reader })])
        if (JSON.stringify(tsSheet.sheet.build) !== JSON.stringify(serverSheet.sheet.build)) problems.push('20º: o pacote do servidor publica um retrato diferente do motor TS')
        for (const w of top.warnings.filter((w) => w.code === 'ORPHAN_CHOICE')) problems.push(`20º: escolha órfã — ${w.message}`)
        for (let level = 1; level < 20; level++) {
            const reduced = reduceState(state, level, { full: top })
            const direct = fingerprint(await compile(reduced.state))
            if (direct !== seen[level]) {
                const a = JSON.parse(seen[level])
                const b = JSON.parse(direct)
                const diff = Object.keys(a).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]))
                problems.push(`nível ${level}: criação direta difere do avanço em ${diff.join(', ')}`)
            }
        }
        const unique = [...new Set(problems)]
        if (unique.length) failures++
        console.log(`${unique.length ? '✗' : '✓'} ${label}: ${top.taken.length} talentos, ${Object.keys(state.choices).length} escolhas${unique.length ? '' : ''}`)
        for (const p of unique.slice(0, 8)) console.log(`    ${p}`)
    }
}
console.log(`${walks} percursos, ${failures} com problema.`)
process.exit(failures ? 1 : 0)
