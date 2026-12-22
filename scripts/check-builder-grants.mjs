// Toda concessão de magia de foco, companheiro animal e familiar escrita na AON tem de aparecer no Criador. Compara o texto
// de cada talento (todas as classes, ancestralidades e arquétipos) com o que o motor concede, pede ou avisa, e cada subclasse
// de conjurador com a magia dela. E toda característica de classe que manda escolher tem de abrir a escolha dela: característica
// nova com "choose" no texto falha aqui até entrar em `FEATURE_ASKS` ou `NO_CHOICE`. Só leitura: catálogo publicado e AON.
//
//   node --env-file=.env scripts/check-builder-grants.mjs
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { register } from 'node:module'
register('./ts-loader.mjs', import.meta.url)

/** Talento que cita foco, companheiro ou familiar sem conceder nada sozinho: o motivo, conferido no texto. */
const NOT_A_GRANT = {
    'feat-4576': 'só estende a composição que se ganhar', 'feat-4623': 'usa a composição que já se tem', 'feat-4630': 'encerra a composição', 'feat-1244': 'lança a magia que já se tem',
    'feat-6084': 'lança a revelação que já se tem', 'feat-953': 'magia inata, não de foco', 'feat-6267': 'só a CD de foco',
    'feat-6196': 'só a CD de foco', 'feat-6210': 'só a CD de foco', 'feat-5087': 'só a CD de foco', 'feat-7714': 'só a CD de foco',
    'feat-9019': 'magia inata; avisado', 'feat-8391': 'pede a mente consciente', 'feat-8395': 'pede a mente consciente',
    'feat-4996': 'pede a lição', 'feat-5002': 'pede a lição', 'feat-5010': 'pede a lição',
    'feat-4445': 'muda o companheiro que já se tem', 'feat-2420': 'só acesso ao drake', 'feat-7095': 'melhora o familiar que já se tem',
}
/** Só concede com a escolha anterior (subclasse, domínio inicial): o talento e o que falta. */
const DEPENDS = new Set(['feat-6063', 'feat-6076', 'feat-6099', 'feat-6108', 'feat-5036', 'feat-5902', 'feat-4666', 'feat-6074', 'feat-8913', 'feat-8855',
    'feat-9498', 'feat-2665', 'feat-3413', 'feat-7576', 'feat-5076', 'feat-5107', 'feat-6220', 'feat-6228', 'feat-2976'])

/** Classe · característica que pede escolha → a chave que tem de existir no nível dela. */
const FEATURE_ASKS = {
    'Alchemist·Research Field': /research-field/, 'Animist·Animistic Practice': /practice/, 'Animist·Apparition Attunement': /apparition:/, 'Barbarian·Instinct': /instinct/,
    'Bard·Muses': /muse/, 'Champion·Deity (Champion)': /class-deity/, 'Champion·Devotion Spells': /focus-choice/, 'Champion·Blessing of the Devoted': /feature-blessing/,
    'Cleric·Doctrine': /doctrine/, 'Cleric·First Doctrine': /doctrine/, 'Commander·Expert Tactician': /tactic:/, 'Commander·Master Tactician': /tactic:/, 'Commander·Legendary Tactician': /tactic:/,
    'Commander·Tactics': /tactic:/, 'Druid·Druidic Order': /druidic-order/, 'Druid·Voice of Nature': /voice-of-nature/, 'Exemplar·Divine Spark and Ikons': /ikon:/, 'Exemplar·Root Epithet': /epithet:/, 'Exemplar·Dominion Epithet': /epithet:/,
    'Exemplar·Sovereignty Epithet': /epithet:/, 'Fighter·Fighter Weapon Mastery': /weapon-group/, 'Fighter·Weapon Legend': /weapon-group/, 'Gunslinger·Gunslinger\'s Way': /way/, 'Inventor·Innovation': /innovation/,
    'Inventor·Breakthrough Innovation': /modification-breakthrough/, 'Inventor·Offensive Boost': /offensive-boost/, 'Inventor·Revolutionary Innovation': /modification-revolutionary/,
    'Investigator·Methodology': /methodology/, 'Kineticist·Kinetic Gate': /element|gate/, "Kineticist·Gate's Threshold": /threshold/, 'Magus·Hybrid Study': /hybrid-study/, 'Monk·Path to Perfection': /save-/,
    'Monk·Second Path to Perfection': /save-/, 'Monk·Third Path to Perfection': /save-/, 'Necromancer·Fatal Method': /fatal-method/, 'Necromancer·Grim Fascination': /grim-fascination/, 'Oracle·Mystery': /mystery/,
    'Oracle·Divine Access': /divine-access/, 'Psychic·Conscious Mind': /conscious-mind/, 'Psychic·Subconscious Mind': /subconscious-mind/, "Ranger·Hunter's Edge": /hunters-edge/, "Rogue·Rogue's Racket": /racket/,
    'Runesmith·Runic Repertoire': /rune:/, 'Sorcerer·Bloodline': /bloodline/, 'Summoner·Eidolon': /eidolon/, 'Summoner·Evolution Feat': /evolution-feat/, "Swashbuckler·Swashbuckler's Style": /style/,
    'Thaumaturge·First Implement and Esoterica': /implement/, 'Thaumaturge·Second Implement': /implement:2/, 'Thaumaturge·Third Implement': /implement:3/, 'Thaumaturge·Implement Adept': /implement-adept/, 'Thaumaturge·Implement Paragon': /implement-paragon/,
    'Witch·Hexes': /focus-choice/, 'Witch·Patron': /patron/, 'Wizard·Arcane School': /arcane-school/, 'Wizard·Arcane Thesis': /arcane-thesis/,
}
/** Cita escolha, mas ela é de jogo (a cada dia, a cada uso), já é pedida em outra aba ou só repete a subclasse. */
const NO_CHOICE = {
    'Alchemist·Alchemy': 'fórmulas, na aba Equipamento', 'Bard·Composition Spells': 'truques da aba Magias', 'Cleric·Divine Font': 'aba Magias, quando a divindade dá as duas',
    'Cleric·Second Doctrine': 'segue a doutrina', 'Cleric·Third Doctrine': 'segue a doutrina', 'Cleric·Fourth Doctrine': 'segue a doutrina', 'Cleric·Fifth Doctrine': 'segue a doutrina', 'Cleric·Final Doctrine': 'segue a doutrina',
    'Druid·Anathema (Druid)': 'segue a ordem', 'Inventor·Reconfigure': 'retreino', 'Necromancer·Grave Spells': 'truques da aba Magias', 'Necromancer·Mastery of Life and Death': 'a cada uso',
    'Psychic·Psi Cantrips and Amps': 'segue a mente consciente', 'Runesmith·Runes': 'a cada uso', 'Runesmith·Runic Crafter': 'fórmulas, na aba Equipamento', 'Summoner·Link Spells': 'truques da aba Magias',
    'Summoner·Eidolon Transcendence': 'bloco do eidolon, em Companheiros', 'Witch·Familiar (Witch)': 'magias da aba Magias', 'Kineticist·Impulses': 'segue o portão',
    'Kineticist·Reflow Elements': 'a cada dia', 'Kineticist·Double Reflow': 'a cada dia', "Kineticist·Second Gate's Threshold": 'igual ao primeiro',
}
const NO_CHOICE_NAME = /spellcasting$|^spell repertoire$|^signature spells$/i
const CHOOSES = /\b(?:choose|select|pick|your choice)\b/i
const PLAYTIME = /skill increase|class feat|spell slot|each day|daily prep|when you (?:use|cast)|each time/i

const FOCUS = /(?:gain|learn|can cast|choose|select)\b[^.]*\b(?:focus|devotion|domain|order|qi|ki|warden|composition|hex|revelation|bloodline|school|grave|link|conflux|psi) (?:spell|cantrip)|gain its associated hex/i
const NOT_FOCUS = /gain (?:a )?\+?\d|If your next action|whenever you cast|when you (?:successfully )?cast/i
const PET = /(?:you gain|gain the service|grants you|gains? the services)[^.]*(?:animal companion|\bfamiliar\b|undead companion|unicorn companion|riding drake)|gain an apocalypse mount/i
// "The mount you gained with X is now…" e "a familiar… you gain the Enhanced Familiar feat" são avanço, não concessão.
const GROWS = /\byou gained (?:with|through)\b/i

const base = '../src/modules/character-builder/'
const SHARDS = 4
if (!process.argv.includes('--shard')) {
    // Quatro processos: são centenas de fichas compiladas, cada uma independente.
    const self = fileURLToPath(import.meta.url)
    const codes = await Promise.all(Array.from({ length: SHARDS }, (_, i) => new Promise((done) => {
        spawn(process.execPath, [self, '--shard', String(i)], { stdio: 'inherit', env: process.env }).on('exit', (code) => done(code ?? 1))
    })))
    if (codes.some(Boolean)) process.exit(1)
    console.log('Concessões de foco, companheiro e familiar: todas aparecem no Criador.')
} else {
    const shard = Number(process.argv[process.argv.indexOf('--shard') + 1])
    const { currentRulesVersion } = await import('../api/_lib/rules-core.js')
    const { readPublishedRuleFile } = await import('../api/_lib/rules-store.js')
    const { compileFromCatalog } = await import(base + 'engine/catalog.ts')
    const { emptyBuildState } = await import(base + 'sanitize.ts')
    const { animalLine } = await import(base + 'engine/companionSources.ts')
    const version = await currentRulesVersion()
    const cache = new Map()
    // A versão publicada não muda: cada lista baixa uma vez e fica no disco, para os quatro processos e as próximas rodadas.
    const folder = join(tmpdir(), `pf2e-rules-${version}`)
    mkdirSync(folder, { recursive: true })
    const fetchList = async (p) => {
        const file = join(folder, `${p.replaceAll('/', '__')}.json`)
        if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'))
        const data = await readPublishedRuleFile(version, `${p}.json`).catch(() => null)
        if (data) { writeFileSync(`${file}.${process.pid}`, JSON.stringify(data)); renameSync(`${file}.${process.pid}`, file) }
        return data
    }
    const reader = { read: (p) => { if (!cache.has(p)) cache.set(p, fetchList(p)); return cache.get(p) } }
    const search = async (query, size) => {
        const res = await fetch('https://elasticsearch.aonprd.com/aon/_search', { method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ size, query, _source: ['id', 'name', 'level', 'trait', 'markdown', 'remaster_id'] }) })
        const json = await res.json()
        if (!json.hits?.hits.length) throw new Error(`AON: ${JSON.stringify(json).slice(0, 300)}`)
        return json.hits.hits.map((h) => h._source)
    }
    const failures = []
    const classes = (await reader.read('core/classes'))
        .filter((c, _, all) => c.remaster !== false || !all.some((o) => o.name === c.name && o.remaster !== false))
    const locations = await reader.read('core/locations')
    const deity = (await reader.read('core/deities')).find((d) => d.deity?.domains?.length && d.deity.alternateDomains?.length)
    const stateFor = (cls, level) => { const s = emptyBuildState('Teste'); return { ...s, level, class: { ...s.class, id: cls.id }, origin: { ...s.origin, deity: deity.id }, options: { ...s.options, variants: { freeArchetype: true } } } }
    const compile = async (state) => (await compileFromCatalog(state, { reader })).compiled

    const phrases = ['focus spell', 'devotion spell', 'domain spell', 'order spell', 'qi spell', 'ki spell', 'warden spell', 'composition', 'hex', 'revelation spell',
        'bloodline spell', 'school spell', 'grave spell', 'link spell', 'conflux spell', 'psi cantrip', 'vessel spell', 'animal companion', 'a familiar', 'an insect as a familiar', 'apocalypse mount', 'riding drake', 'unicorn']
    const docs = (await search({ bool: { must: [{ term: { category: 'feat' } }, { bool: { should: phrases.map((p) => ({ match_phrase: { markdown: p } })) } }] } }, 2000))
        .filter((d) => !d.remaster_id && locations[`feat:${d.id}`]).sort((a, b) => a.id.localeCompare(b.id))
    const plain = (md) => md.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').split('---').slice(1).join(' ').replace(/<title.*$/s, '').replace(/\s+/g, ' ')
    const bases = new Map()
    let checked = 0
    for (const [i, d] of docs.entries()) {
        if (i % SHARDS !== shard) continue
        const sentences = plain(d.markdown).split(/(?<=\.) /)
        const focus = sentences.find((s) => FOCUS.test(s) && !NOT_FOCUS.test(s))
        const pet = sentences.find((s) => PET.test(s) && !GROWS.test(s))
        if ((!focus && !pet) || NOT_A_GRANT[d.id]) continue
        const path = locations[`feat:${d.id}`]
        const cls = classes.find((c) => (d.trait ?? []).includes(c.name)) ?? classes.find((c) => c.name === 'Fighter')
        const state = stateFor(cls, 20)
        if (!bases.has(cls.id)) bases.set(cls.id, await compile(state))
        const before = bases.get(cls.id)
        const kind = /ancestry|other/.test(path) ? 'ancestry-feat-' : 'class-feat-'
        const slot = before.featSlots.map((s) => s.key).filter((k) => k.startsWith(kind) && Number(k.split('-').pop()) >= (d.level ?? 1))
            .sort((a, b) => a.split('-').pop() - b.split('-').pop())[0]
        if (!slot) { failures.push(`${d.id} ${d.name}: sem vaga para testar`); continue }
        const after = await compile({ ...state, choices: { ...state.choices, [slot]: { id: `feat:${d.id}` } } })
        if (!after.taken.some((t) => t.entry.id === `feat:${d.id}`)) { failures.push(`${d.id} ${d.name}: não entrou na ficha`); continue }
        checked++
        const count = (c) => c.focus.granted.length + c.focus.choices.length
        const warned = after.warnings.some((w) => /^UNSUPPORTED/.test(w.code) && w.message.includes(d.name))
        if (focus && count(after) <= count(before) && !warned && !DEPENDS.has(d.id)) failures.push(`${path} ${d.id} ${d.name}: magia de foco sem efeito nem aviso. "${focus.trim().slice(0, 160)}"`)
        const wanted = /\bfamiliar\b/i.test(pet ?? '') && !/animal companion/i.test(pet ?? '') ? 'familiar' : 'animal'
        if (pet && !after.companionRequirements.some((r) => r.kind === wanted)) failures.push(`${path} ${d.id} ${d.name}: ${wanted === 'animal' ? 'companheiro' : 'familiar'} não reconhecido. "${pet.trim().slice(0, 160)}"`)
    }

    if (shard === 0) {
        // Toda opção de subclasse que dá magia de foco pelo texto da classe.
        for (const [name, type] of [['Druid', 'druidic-order'], ['Oracle', 'mystery'], ['Sorcerer', 'bloodline'], ['Wizard', 'arcane-school'], ['Magus', 'hybrid-study'], ['Necromancer', 'grim-fascination'], ['Witch', 'patron'], ['Psychic', 'conscious-mind']]) {
            const cls = classes.find((c) => c.name === name)
            const before = await compile(stateFor(cls, 1))
            const choice = before.classChoices.find((c) => c.type === type)
            if (!choice?.options.length) { failures.push(`${name}: sem opções de ${type}`); continue }
            // Universalist (legado) não tem magia inicial: a Hand of the Apprentice é um talento (Core Rulebook pg. 205). Na
            // Thassilonian Rune Magic ela vem do pecado (Rival Academies pg. 114), que o caso do Wizard confere.
            for (const option of choice.options.filter((o) => !['arcane-school:arcane-school-9', 'arcane-school:arcane-school-25'].includes(o.id))) {
                const after = await compile({ ...stateFor(cls, 1), choices: { [choice.key]: { id: option.id } } })
                checked++
                if (after.focus.granted.length <= before.focus.granted.length) failures.push(`${name} · ${option.name} (${option.id}): sem magia de foco`)
            }
        }
        const features = classes.flatMap((cls) => (cls.class?.features ?? []).map((f) => ({ cls, ...f })))
        const ids = [...new Set(features.map((f) => f.id?.split(':')[1]).filter(Boolean))]
        const texts = new Map((await Promise.all(Array.from({ length: Math.ceil(ids.length / 200) }, (_, i) => search({ ids: { values: ids.slice(i * 200, i * 200 + 200) } }, 200)))).flat()
            .map((d) => [d.id, d.markdown.replace(/<title[^]*?<\/title>/g, '').replace(/\]\([^)]*\)/g, ']').replace(/\s+/g, ' ').split('---').slice(1).join(' ')]))
        for (const cls of classes) {
            const c = await compile({ ...stateFor(cls, 20), choices: { 'class-choice:innovation': { id: 'innovation:innovation-1' }, 'class-choice:implement': { id: 'implement:implement-17' } } })
            const keys = (level) => [...c.classChoices, ...c.featureChoices, ...c.featSlots, ...c.saveChoices, ...c.groupChoices].filter((x) => x.level === level).map((x) => x.key)
                .concat(c.focus.choices.map((x) => x.key), c.deityRequired ? ['class-deity'] : [])
            for (const f of features.filter((x) => x.cls === cls)) {
                const name = `${cls.name}·${f.name}`
                const asks = FEATURE_ASKS[name]
                if (asks) { checked++; if (!keys(f.level).some((k) => asks.test(k))) failures.push(`${name}: a escolha não aparece no nível ${f.level}`); continue }
                const sentence = (texts.get(f.id?.split(':')[1]) ?? '').split(/(?<=\.) /).find((s) => CHOOSES.test(s) && !PLAYTIME.test(s))
                if (sentence && !NO_CHOICE[name] && !NO_CHOICE_NAME.test(f.name)) failures.push(`${name} (nível ${f.level}): pede escolha e o Criador não a conhece. "${sentence.trim().slice(0, 160)}"`)
            }
        }
        // Os talentos citados em cada escada existem no catálogo, no nível escrito.
        const byName = new Map()
        for (const path of new Set(Object.values(locations).filter((p) => /^feats\//.test(p)))) for (const e of (await reader.read(path)) ?? []) byName.set(e.name, [...(byName.get(e.name) ?? []), e.level])
        for (const origin of ['Animal Companion', 'Spirit Companion', 'Beastmaster Dedication', 'Cavalier Dedication', 'Unicorn Rider Dedication', 'Faithful Steed', "Commander's Companion",
            'Animal Trainer Dedication', 'Mammoth Lord Dedication', 'Drake Rider Dedication']) for (const className of origin === 'Animal Companion' ? ['Druid', 'Ranger'] : ['']) {
            for (const s of animalLine(origin, className).steps) if (!byName.get(s.feat)?.includes(s.level)) failures.push(`${origin}: ${s.feat} nível ${s.level} não confere com o catálogo (${byName.get(s.feat) ?? 'não existe'})`)
        }
    }
    if (shard === 1) {
        // O que cada escolha faz: a pendência, a ficha publicada e as vagas que ela abre.
        const build = async (name, level, choices = {}) => {
            const cls = classes.find((c) => c.name === name)
            const base20 = stateFor(cls, level)
            const out = await compileFromCatalog({ ...base20, choices }, { reader })
            return { ...out.compiled, specials: out.sheet.build.specials, asks: out.compiled.pending.map((p) => p.key), options: (key) => out.compiled.featureChoices.find((f) => f.key === key)?.options.map((o) => o.value) }
        }
        const ok = (cond, label) => { checked++; if (!cond) failures.push(label) }
        const K = 'class-choice:feature-'
        const v = (value) => ({ value }), i = (id) => ({ id })
        const [none, early, blessed, spell] = await Promise.all([build('Champion', 8, { 'class-feat-8': i('feat:feat-5907') }), build('Champion', 2),
            build('Champion', 8, { [`${K}blessing`]: v('armament'), 'class-feat-8': i('feat:feat-5907'), 'class-feat-8/choice:blessing': v('Compendium.pf2e.classfeatures.Item.Blessed Swiftness') }),
            build('Champion', 1, { 'ancestry-feat-1': i('feat:feat-4478'), 'ancestry-feat-1/choice:naturalAmbition': i('spell:spell-2047') })])
        ok(none.asks.includes(`${K}blessing`) && none.asks.filter((k) => k.startsWith('class-feat-8/')).join() === 'class-feat-8/choice:blessing', 'Champion: bênção e Second Blessing pedidas')
        ok(!early.asks.includes(`${K}blessing`), 'Champion: bênção só no 3º')
        ok(['Blessed Armament', 'Blessed Swiftness'].every((n) => blessed.specials.includes(n)), 'Champion: bênçãos na ficha')
        ok(!blessed.featChildren.find((c) => c.key === 'class-feat-8/choice:blessing').options.some((o) => /Armament/.test(o.value)), 'Second Blessing: diferente da primeira')
        ok(spell.asks.includes('ancestry-feat-1/choice:naturalAmbition') && spell.warnings.some((w) => w.code === 'WRONG_SLOT') && !spell.taken.some((t) => t.entry.type === 'spell'), 'Natural Ambition: magia não ocupa a vaga')

        const [puppeteer, reaper1, reaper11, reaper13, druid] = await Promise.all([build('Necromancer', 13, { [`${K}fatal-method`]: v('puppeteer') }), ...[1, 11, 13].map((l) => build('Necromancer', l, { [`${K}fatal-method`]: v('reaper') })),
            build('Druid', 1, { [`${K}voice-of-nature`]: v('plant') })])
        const profs = (c) => [c.prereq.proficiency.martial ?? 0, c.prereq.proficiency.medium ?? 0].join()
        ok([puppeteer, reaper1, reaper11, reaper13].map(profs).join(' ') === '0,0 1,1 2,1 2,2', `Necromancer: proficiências do Reaper (${[puppeteer, reaper1, reaper11, reaper13].map(profs).join(' ')})`)
        ok(druid.taken.some((t) => t.entry.name === 'Plant Empathy') && !druid.taken.some((t) => t.entry.name === 'Animal Empathy'), 'Druid: Voice of Nature concede o talento')

        const thaumaturge = await build('Thaumaturge', 17, { 'class-choice:implement': i('implement:implement-17'), 'class-choice:implement:2': i('implement:implement-25'), 'class-choice:implement:3': i('implement:implement-20'), [`${K}implement-adept`]: v('weapon') })
        ok(thaumaturge.options(`${K}implement-paragon`)?.join() === 'amulet,weapon' && thaumaturge.specials.includes('Implement Adept: Weapon') && thaumaturge.asks.includes(`${K}implement-paragon`), 'Thaumaturge: adept e paragon entre os dois primeiros')
        ok(!thaumaturge.classChoices.find((c) => c.key === 'class-choice:implement:3').options.some((o) => o.id === 'implement:implement-17'), 'Thaumaturge: implemento não repete')

        const [armor, construct] = await Promise.all([build('Inventor', 15, { 'class-choice:innovation': i('innovation:innovation-1'), [`${K}modification-initial`]: v('speed-boosters'), 'class-feat-8': i('feat:feat-3066') }),
            build('Inventor', 15, { 'class-choice:innovation': i('innovation:innovation-2') })])
        ok(armor.specials.includes('Speed Boosters') && armor.options(`${K}modification-breakthrough`).length === 14 && armor.asks.includes(`${K}offensive-boost`) && armor.asks.filter((k) => k.startsWith('class-feat-8/')).join() === 'class-feat-8/choice:modification', 'Inventor: modificações da armadura')
        ok(!construct.featureChoices.length, 'Inventor: as do constructo ficam em Companheiros')

        const fire = { 'class-choice:element': i('element:element-3') }
        const [single, dual, forked] = await Promise.all([build('Kineticist', 1, { ...fire, [`${K}gate`]: v('single') }), build('Kineticist', 1, { ...fire, [`${K}gate`]: v('dual'), 'class-choice:element:2': i('element:element-1') }),
            build('Kineticist', 9, { ...fire, [`${K}gate`]: v('single'), [`${K}threshold-5`]: v('fork'), 'class-choice:element:5': i('element:element-6'), [`${K}threshold-9`]: v('expand') })])
        const impulses = (c) => c.featSlots.filter((s) => s.trait === 'impulse' && s.level <= c.level).map((s) => s.elements?.join('/')).join(' ')
        ok(impulses(single) === 'fire fire' && impulses(dual) === 'fire air' && impulses(forked) === 'fire fire water fire/water', `Kineticist: vagas de impulso (${[single, dual, forked].map(impulses).join(' | ')})`)
        ok(forked.options(`${K}junction-9`)?.length === 9 && !forked.options(`${K}junction-9`).includes('fire-impulse'), 'Kineticist: junções dos elementos que já tem')

        const [summoner, wrong] = await Promise.all([build('Summoner', 1, { 'evolution-feat-1': i('feat:feat-9221') }), build('Summoner', 1, { 'evolution-feat-1': i('feat:feat-4478') })])
        ok(summoner.taken.some((t) => t.entry.id === 'feat:feat-9221') && !summoner.warnings.some((w) => w.code === 'WRONG_SLOT') && wrong.warnings.some((w) => w.code === 'WRONG_SLOT'), 'Summoner: talento de evolução')

        const iomedae = (await reader.read('core/deities')).find((d) => d.name === 'Iomedae')
        const oracle = await build('Oracle', 11, { 'class-choice:mystery': i('mystery:mystery-16'), 'class-choice:divine-access': i(iomedae.id) })
        const granted = oracle.casters.find((c) => c.key === 'class').granted?.filter((g) => g.from === 'Iomedae').map((g) => g.rank).sort().join()
        ok(granted === '1,2,4', `Oracle: as três magias da divindade no repertório (${granted})`)
        ok(oracle.warnings.some((w) => w.code === 'DIVINE_ACCESS'), 'Oracle: divindade sem domínio do mistério avisa')
    }
    for (const f of failures) console.log('  FALHOU ' + f)
    console.log(`parte ${shard + 1}/${SHARDS}: ${checked} conferidos, ${failures.length} falha(s)`)
    if (failures.length) process.exit(1)
}
