// Dedicações e arquétipos (PLANO-CORRECOES, P3 item 2), sobre o catálogo PUBLICADO; não grava nada. Para cada arquétipo
// de `core/archetypes`:
// - a lista `feats/archetype/<slug>` existe e tem a dedicação do arquétipo;
// - há talentos próprios suficientes para destravar uma nova dedicação (senão a trava nunca sai);
// - a trava (Player Core pg. 215, e as exceções levantadas na AON, abaixo): logo depois da dedicação, uma segunda
//   dedicação trava; com os talentos exigidos antes, não trava. Os pré-requisitos dos talentos são tirados neste
//   teste, para que só a trava decida (os pré-requisitos têm a conferência deles no check-builder).
// Também conta os pré-requisitos de dedicação que o motor não sabe ler (viram "confira" na tela).
//
//   node --env-file=.env scripts/check-builder-archetypes.mjs [--archetype Juggler] [--verbose] [--doc]
// --doc regrava docs/character-builder/MATRIZ-ARQUETIPOS.md.
import { register } from 'node:module'

register('./ts-loader.mjs', import.meta.url)

const { currentRulesVersion } = await import('../api/_lib/rules-core.js')
const { readPublishedRuleFile } = await import('../api/_lib/rules-store.js')
const { compileFromCatalog } = await import('../src/modules/character-builder/engine/catalog.ts')
const { emptyBuildState, sanitizeBuildState } = await import('../src/modules/character-builder/sanitize.ts')
const { pickerEditions } = await import('../src/modules/character-builder/remaster.ts')
const { evaluatePrereqs } = await import('../src/modules/character-builder/engine/prereqs.ts')

const args = process.argv.slice(2)
const only = args.includes('--archetype') ? args[args.indexOf('--archetype') + 1] : null
const verbose = args.includes('--verbose')
const writeDoc = args.includes('--doc')

const version = await currentRulesVersion()
const cache = new Map()
const raw = (p) => { if (!cache.has(p)) cache.set(p, readPublishedRuleFile(version, `${p}.json`).catch(() => null)); return cache.get(p) }
// Sem pré-requisitos nos talentos: a trava decide sozinha.
const reader = { read: async (p) => { const v = await raw(p); return p.startsWith('feats/') && Array.isArray(v) ? v.map((e) => ({ ...e, prerequisites: undefined })) : v } }
const list = async (p) => (await raw(p)) ?? []
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const lc = (s) => s.trim().toLowerCase()
const isDedication = (e) => (e.traits ?? []).some((t) => /^dedication$/i.test(t))

// Gabarito das travas fora do padrão, do texto da AON (busca por "another dedication feat" nos talentos).
const EXPECT = {
    juggler: { need: 1, source: 'Pathfinder #151 pg. 74' },
    spellshot: { counts: ['beast gunner'], allows: ['beast gunner'], source: 'Guns & Gears pg. 140' },
    'familiar sage': { counts: ['familiar master'], source: 'Tian Xia Character Guide pg. 116' },
    'scion of domora': { counts: ['familiar master'], source: 'Gatewalkers pg. 240' },
    'feat:feat-2198': { counts: ['student of perfection'], source: 'Impossible Lands pg. 224' },
    'magaambyan attendant': { counts: ['halcyon speaker'], allows: ['halcyon speaker'], source: 'Character Guide pg. 101' },
    'feat:feat-6286': { gm: true, source: 'Player Core 2 pg. 192' },
    'steel falcon': { counts: ['pirate'], source: 'Hellfire Dispatches pg. 35' },
    // Só a dedicação, e a classe de arquétipo "proceed normally" (Core Rulebook pg. 219): a trava nunca sai.
    'flexible spellcaster': { forever: true, source: 'Secrets of Magic pg. 209; Core Rulebook pg. 219' },
}

const classes = pickerEditions(await list('core/classes'), null)
const human = (await list('core/ancestries')).find((a) => a.name === 'Human' && a.remaster !== false)
const heritage = (await list('core/heritages')).find((h) => h.name === 'Skilled Human' && h.remaster !== false)
const background = (await list('core/backgrounds')).find((b) => b.name === 'Farmhand' && b.remaster !== false)
const allArchetypes = await list('core/archetypes')
const archetypes = allArchetypes.filter((a) => !only || a.name === only)
// Dedicações de todas as listas, por arquétipo: a do Gray Gardener é a Vigilante Dedication (Night of the Gray Death pg. 64).
const dedicationsOf = new Map()
for (const name of new Set(allArchetypes.map((a) => a.name))) {
    for (const f of await list(`feats/archetype/${slug(name)}`)) {
        if (!isDedication(f)) continue
        for (const n of f.feat?.archetype ?? []) dedicationsOf.set(lc(n), [...new Map([...(dedicationsOf.get(lc(n)) ?? []), f].map((x) => [x.id, x])).values()])
    }
}
const mythicFeats = await list('feats/mythic')
const treasureVault = new Set((await list('core/sources')).filter((x) => /^Treasure Vault/.test(x.name)).map((x) => x.id))
// Segunda dedicação genérica, de arquétipo sem relação com os testados.
const medic = (await list('feats/archetype/medic')).find((f) => isDedication(f) && f.remaster !== false)
const scout = (await list('feats/archetype/scout')).find((f) => isDedication(f) && f.remaster !== false)

async function compile(className, choices, level = 20) {
    const cls = classes.find((c) => c.name === className)
    const state = sanitizeBuildState({
        ...emptyBuildState('teste-arquetipo', version), level,
        origin: { ancestryId: human.id, heritageId: heritage.id, backgroundId: background.id },
        class: { id: cls.id, keyAttribute: cls.class?.keyAttributes?.[0] }, choices,
    })
    return (await compileFromCatalog(state, { reader })).compiled
}
const lockOn = (c, slot) => c.warnings.filter((w) => w.code === 'DEDICATION_LOCK' && w.ref === slot)
const evenAtLeast = (n) => Math.max(2, n % 2 ? n + 1 : n)

const rows = []
const prereqUnknown = []
for (const arch of archetypes) {
    const row = { name: arch.name, id: arch.id, remaster: arch.remaster !== false, status: 'verificada', notes: [] }
    rows.push(row)
    const feats = await list(`feats/archetype/${slug(arch.name)}`)
    const dedications = dedicationsOf.get(lc(arch.name)) ?? []
    const ded = dedications.find((d) => (d.remaster !== false) === row.remaster) ?? dedications[0]
    if (!ded) {
        const destiny = mythicFeats.find((f) => lc(f.name) === lc(`${arch.name} Dedication`) && (f.traits ?? []).some((t) => /^destiny$/i.test(t)))
        if (destiny) { row.status = 'inaplicável'; row.notes.push('destino mítico: sem traço Dedication, regra própria (um destino só, no 12º), conferida no check-builder (War of Immortals pg. 77)'); continue }
        // Os do Treasure Vault e o Splinter of Finality (Shining Kingdoms pg. 124: "an archetype artifact").
        if ((treasureVault.has(arch.source?.id) || lc(arch.name) === 'splinter of finality') && feats.length) { row.status = 'inaplicável'; row.notes.push('arquétipo de artefato: a posse do item faz as vezes da dedicação (Treasure Vault pg. 182)'); continue }
        row.status = 'pendente'; row.notes.push(feats.length ? 'lista sem a dedicação' : 'sem lista de talentos no catálogo'); continue
    }
    row.dedication = ded.id
    if (ded.prerequisites?.text) {
        const r = evaluatePrereqs(ded.prerequisites.text, { level: 20, has: new Set(), known: () => false, skillRank: () => 0, loreRank: () => 0, stat: {}, attribute: {}, proficiency: {} })
        if (r.parts.some((p) => p.result === 'unknown')) prereqUnknown.push(`${ded.name}: ${ded.prerequisites.text}`)
    }
    const key = lc((ded.feat?.archetype?.[0] ?? ded.name.replace(/ Dedication$/i, '')))
    const expect = EXPECT[ded.id] ?? EXPECT[key] ?? {}
    const need = expect.need ?? 2
    const counted = new Set([...(ded.feat?.archetype ?? [key]).map(lc), ...(expect.counts ?? [])])
    // Talentos próprios que ocupam vaga de classe (traço archetype), do menor nível ao maior.
    const pool = [...feats, ...(await Promise.all((expect.counts ?? []).map((n) => list(`feats/archetype/${slug(n)}`)))).flat()]
    // Um por nome (legado e Remaster são o mesmo talento), na edição da dedicação quando houver.
    const candidates = pool.filter((f) => !isDedication(f) && (f.traits ?? []).some((t) => /^archetype$/i.test(t))
        && (f.feat?.archetype ?? []).some((n) => counted.has(lc(n))))
        .sort((a, b) => Number((a.remaster !== false) !== row.remaster) - Number((b.remaster !== false) !== row.remaster))
    // O legado substituído por um Remaster da lista (Opportunist → Reactive Striker) é o mesmo talento.
    const replaced = new Set(candidates.flatMap((f) => [f.replaces].flat().filter(Boolean)))
    const own = [...new Map(candidates.filter((f) => !replaced.has(f.aon?.id)).map((f) => [lc(f.name), f]).reverse()).values()].sort((a, b) => a.level - b.level)
    if (own.length < need && !expect.forever) { row.status = 'pendente'; row.notes.push(`só ${own.length} talento(s) próprio(s) no catálogo: a trava não sai`); continue }
    if (expect.forever) {
        const c = await compile('Wizard', { [`class-feat-${evenAtLeast(ded.level)}`]: { id: ded.id }, [`class-feat-${evenAtLeast(ded.level) + 2}`]: { id: medic.id } })
        if (lockOn(c, `class-feat-${evenAtLeast(ded.level) + 2}`).length !== 1) { row.status = 'divergente'; row.notes.push('a trava devia valer sempre') }
        else row.notes.push(`só a dedicação: a trava não sai (${expect.source})`)
        continue
    }

    // A classe base não pode ser a do arquétipo nem a de um talento usado (seria talento de classe, não do arquétipo).
    const used = new Set([arch.name, ...[ded, ...own.slice(0, need)].flatMap((f) => f.traits ?? [])].map(lc))
    const base = ['Fighter', 'Rogue', 'Wizard', 'Cleric'].find((c) => !used.has(lc(c)))
    const at = evenAtLeast(ded.level)
    let next = at
    const steps = own.slice(0, need).map((f) => { next = evenAtLeast(Math.max(next + 2, f.level)); return [f, next] })
    const other = lc(arch.name) === 'medic' ? scout : medic
    const second = evenAtLeast(Math.max(next + 2, other.level))
    if (second > 20 || at + 2 > 20) { row.status = 'inaplicável'; row.notes.push('dedicação ou talentos altos demais para caber até o 20º'); continue }
    const early = await compile(base, { [`class-feat-${at}`]: { id: ded.id }, [`class-feat-${at + 2}`]: { id: other.id } })
    const late = await compile(base, { [`class-feat-${at}`]: { id: ded.id }, ...Object.fromEntries(steps.map(([f, l]) => [`class-feat-${l}`, { id: f.id }])), [`class-feat-${second}`]: { id: other.id } })
    const earlyLock = lockOn(early, `class-feat-${at + 2}`)
    const lateLock = lockOn(late, `class-feat-${second}`)
    const wantEarly = expect.allows?.includes(lc(other.name.replace(/ Dedication$/, ''))) ? 0 : 1
    if (earlyLock.length !== wantEarly) { row.status = 'divergente'; row.notes.push(`logo depois: ${earlyLock.length} trava(s), esperava ${wantEarly}`) }
    if (expect.gm && earlyLock.length && !early.warnings.some((w) => w.code === 'DEDICATION_LOCK' && w.level === 'info')) { row.status = 'divergente'; row.notes.push('a trava do Cavalier devia ser "confira com o mestre"') }
    if (lateLock.length) { row.status = 'divergente'; row.notes.push(`com ${need} talento(s) antes: ainda trava (${lateLock[0].message})`) }
    if (verbose) row.notes.push(`${base}: ded ${at}, talentos ${steps.map(([f, l]) => `${f.name}@${l}`).join(', ')}, ${other.name} ${second}`)
}

// Exceções nos dois sentidos: a dedicação liberada (allows) entra logo depois, e os talentos dela contam.
const extra = []
{
    const spellshot = (await list('feats/archetype/spellshot')).find((f) => isDedication(f) && f.remaster !== false)
    const gunner = (await list('feats/archetype/beast-gunner')).find((f) => isDedication(f) && f.remaster !== false)
    if (spellshot && gunner) {
        const c = await compile('Gunslinger', { 'class-feat-4': { id: spellshot.id }, 'class-feat-6': { id: gunner.id } })
        extra.push(['Spellshot → Beast Gunner logo depois não trava (Guns & Gears pg. 140)', lockOn(c, 'class-feat-6').length === 0])
    }
    const multitalented = (await list('feats/ancestry/human')).find((f) => f.name === 'Multitalented' && f.remaster !== false)
    const rogueDed = (await list('feats/archetype/rogue')).find((f) => isDedication(f) && f.remaster !== false)
    if (multitalented && rogueDed && medic) {
        const c = await compile('Fighter', { 'class-feat-2': { id: medic.id }, 'ancestry-feat-9': { id: multitalented.id }, 'ancestry-feat-9/choice:multitalented': { id: rogueDed.id } })
        extra.push(['Multitalented concede a dedicação multiclasse por cima da trava (Player Core pg. 65)', !c.warnings.some((w) => w.code === 'DEDICATION_LOCK')])
    }
}

const by = (s) => rows.filter((r) => r.status === s)
for (const r of rows.filter((r) => r.status !== 'verificada' || verbose)) console.log(`${r.status.padEnd(11)} ${r.name}${r.remaster ? '' : ' (legado)'}: ${r.notes.join('; ')}`)
for (const [name, ok] of extra) console.log(`${ok ? 'ok ' : 'FALHA'} ${name}`)
console.log(`\n${rows.length} arquétipos: ${by('verificada').length} verificados, ${by('pendente').length} pendentes, ${by('inaplicável').length} inaplicáveis, ${by('divergente').length} divergentes.`)
console.log(`Pré-requisitos de dedicação que o motor não lê (aviso "confira"): ${prereqUnknown.length}.`)
if (verbose) for (const p of prereqUnknown) console.log(`  ${p}`)
if (writeDoc && !only) {
    const { writeFileSync } = await import('node:fs')
    const lines = [
        '# Matriz de dedicações e arquétipos', '',
        `Gerada por \`node --env-file=.env scripts/check-builder-archetypes.mjs --doc\` contra o catálogo ${version}. Para cada arquétipo,`,
        'a dedicação existe, há talentos para destravar a seguinte, e a trava (Player Core pg. 215) vale logo depois e sai com os',
        'talentos exigidos. Os pré-requisitos são tirados no teste: a trava decide sozinha.', '',
        `**${rows.length} arquétipos:** ${by('verificada').length} verificados, ${by('pendente').length} pendentes, ${by('inaplicável').length} inaplicáveis, ${by('divergente').length} divergentes.`, '',
        '## Travas fora do padrão (texto da AON)', '',
        '| Dedicação | Regra | Fonte |', '| --- | --- | --- |',
        ...Object.entries(EXPECT).map(([k, e]) => `| ${k} | ${[e.need ? `${e.need} talento` : '', e.counts ? `contam: ${e.counts.join(', ')}` : '', e.allows ? `libera antes: ${e.allows.join(', ')}` : '', e.gm ? 'o mestre decide' : '', e.forever ? 'nunca sai' : ''].filter(Boolean).join('; ')} | ${e.source} |`),
        '', 'Também: Multitalented, Social Purview e Speak for the Gravelands dão a dedicação por cima da trava; a Pirate do Gray Corsair Training entra no Steel Falcon; a Vigilante Dedication conta os talentos do Gray Gardener; a dedicação legada conta os talentos do arquétipo sucessor.', '',
        '## Fora do padrão', '', '| Arquétipo | Situação | Motivo |', '| --- | --- | --- |',
        ...rows.filter((r) => r.status !== 'verificada' || r.notes.length).map((r) => `| ${r.name}${r.remaster ? '' : ' (legado)'} | ${r.status} | ${r.notes.join('; ')} |`),
        '', `## Pré-requisitos de dedicação que o motor não lê (${prereqUnknown.length})`, '',
        'Ficam como "confira" na tela: pertença a organização, tendência, história, posse de item, que o mestre decide.', '',
        ...prereqUnknown.sort().map((p) => `- ${p}`), '',
    ]
    writeFileSync(new URL('../docs/character-builder/MATRIZ-ARQUETIPOS.md', import.meta.url), lines.join('\n'))
}
if (by('divergente').length || extra.some(([, ok]) => !ok)) process.exit(1)
