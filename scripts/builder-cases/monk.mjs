// Casos de regressão do Monk no Criador (ver `check-builder-cases.mjs`).
const MONK = 'feats/class/monk'
const ARCHETYPE = 'feats/archetype/monk'
const UPHEAVAL = { id: 'spell:spell-2053' }
const QI_RUSH = { id: 'spell:spell-2054' }
const PERFECTION = { id: 'feat:feat-900' }

const pick = async (lab, name, list = MONK) => ({ id: (await lab.find(list, name)).id })
/** Classe em `level` com as escolhas dadas por cima do estado em branco; texto = nome de talento de Monk. */
async function build(lab, level, choices = {}, { cls = 'Monk', ...extra } = {}) {
    const all = {}
    for (const [key, v] of Object.entries(choices)) all[key] = typeof v === 'string' ? await pick(lab, v) : v
    return lab.choose(await lab.blank(cls, level, extra), all)
}
const item = async (lab, list, name, extra) => ({ key: name.toLowerCase().replace(/\W+/g, '-'), item: (await lab.find(list, name)).id, qty: 1, acquired: 'given', ...extra })
const weapon = (lab, name) => item(lab, 'items/weapons', name, { equipped: true })
const strike = (compiled, name) => compiled.equipment.strikes.find((s) => s.name.startsWith(name))
const prereq = (compiled, slot) => compiled.taken.find((t) => t.slot === slot).prereq.result
const warned = (compiled, re) => compiled.warnings.some((w) => re.test(w.message))

export default [
    {
        name: 'Proficiências sobem nos níveis da classe',
        source: 'Player Core 2 pg. 114 (Monk) e pg. 119 (Qi Spells)',
        async run(lab) {
            const rows = [[1, 1, 1, 2, 1, 1], [4, 1, 1, 2, 1, 1], [5, 2, 1, 2, 2, 1], [9, 2, 2, 2, 2, 2], [13, 3, 2, 3, 2, 2], [17, 3, 3, 4, 2, 3], [20, 3, 3, 4, 2, 3]]
            for (const [level, attacks, classDC, unarmored, perception, spell] of rows) {
                const { compiled: c } = await build(lab, level, { 'class-feat-1': 'Qi Spells', 'focus-choice:feat-5981': UPHEAVAL, 'focus-tradition': { value: 'occult' } })
                const p = c.proficiency
                lab.assert.deepEqual([p.attacks.unarmed, p.attacks.simple, p.classDC, p.defenses.unarmored, p.perception, Math.max(1, p.spell)],
                    [attacks, attacks, classDC, unarmored, perception, spell], `nível ${level}`)
            }
        },
    },
    {
        name: 'Incredible Movement soma ao Deslocamento, sem armadura, e não acumula com outro bônus de status',
        source: 'Player Core 2 pg. 114 (Incredible Movement) e pg. 179 (Monk Moves)',
        async run(lab) {
            const speed = async (level, extra, choices) => (await build(lab, level, choices, extra)).compiled.stats.speed.total
            for (const [level, total] of [[1, 25], [3, 35], [6, 35], [7, 40], [11, 45], [15, 50], [19, 55], [20, 55]]) lab.assert.equal(await speed(level), total, `nível ${level}`)
            const worn = async (name) => ({ inventory: [await item(lab, 'items/armor', name, { worn: true })] })
            lab.assert.equal(await speed(7, await worn("Explorer's Clothing")), 40, "Explorer's Clothing não é armadura")
            lab.assert.ok(await speed(7, await worn('Leather Armor')) <= 25, 'com armadura leve o bônus sai')
            const moves = { 'class-feat-8': await pick(lab, 'Monk Moves', ARCHETYPE) }
            lab.assert.equal(await speed(8, { cls: 'Fighter' }, moves), 35, 'Monk Moves')
            lab.assert.equal(await speed(8, await worn("Explorer's Clothing"), moves), 40, 'os dois são de status: vale o maior')
        },
    },
    {
        name: 'Path to Perfection: as três salvaguardas sobem, e o aviso só aparece na escolha errada',
        source: 'Player Core 2 pg. 114 (Path to Perfection, Second e Third Path)',
        async run(lab) {
            const of = async (...saves) => (await build(lab, 20, Object.fromEntries([7, 11, 15].flatMap((n, i) => (saves[i] ? [[`class-choice:save-${n}`, { value: saves[i] }]] : []))))).compiled
            const right = await of('fortitude', 'will', 'fortitude')
            lab.assert.deepEqual([right.proficiency.fortitude, right.proficiency.reflex, right.proficiency.will], [4, 2, 3])
            const repeat = (c) => c.warnings.filter((w) => w.code === 'SAVE_CHOICE_REPEAT').map((w) => w.ref)
            lab.assert.deepEqual(repeat(right), [])
            lab.assert.deepEqual(repeat(await of('fortitude', 'fortitude')), ['class-choice:save-11'], 'a segunda precisa ser outra')
            lab.assert.deepEqual(repeat(await of('fortitude', 'will', 'reflex')), ['class-choice:save-15'], 'a terceira é uma das duas')
            lab.assert.deepEqual(repeat(await of(undefined, 'will', 'will')), [], 'com a primeira em branco não há repetição')
        },
    },
    {
        name: 'Monastic Weaponry e Advanced Monastic Weaponry dão às armas de monge a graduação desarmada',
        source: 'Player Core 2 pg. 118 (Monastic Weaponry) e pg. 121 (Advanced Monastic Weaponry)',
        async run(lab) {
            const inventory = await Promise.all(['Temple Sword', 'Butterfly Sword', 'Longsword', 'Gakgung', 'Longbow'].map((n) => weapon(lab, n)))
            // Graduação: ataque menos o do destreinado, que não soma o nível.
            const ranks = async (level, choices) => {
                const base = (await build(lab, level, {}, { inventory })).compiled, now = (await build(lab, level, choices, { inventory })).compiled
                return inventory.map((i) => { const d = now.equipment.strikes.find((s) => s.key === i.key).attack - base.equipment.strikes.find((s) => s.key === i.key).attack; return d ? (d - level) / 2 : 0 })
            }
            const weaponry = { 'class-feat-1': 'Monastic Weaponry' }
            for (const [level, rank] of [[1, 1], [5, 2], [13, 3]]) lab.assert.deepEqual(await ranks(level, weaponry), [rank, 0, 0, rank, 0], `Monastic Weaponry no ${level}`)
            for (const id of ['feat:feat-5997', 'feat:feat-7108']) lab.assert.deepEqual(await ranks(13, { ...weaponry, 'class-feat-6': { id } }), [3, 3, 0, 3, 0], id)
            lab.assert.deepEqual(await ranks(5, { 'class-feat-1': 'Monastic Archer Stance' }), [0, 0, 0, 2, 2], 'Monastic Archer Stance: arcos longos e os de monge')
        },
    },
    {
        name: 'Familiaridade de ancestralidade por traço treina a arma marcial do povo',
        source: 'Player Core pg. 49 (Elven Weapon Familiarity)',
        async run(lab) {
            const curve = await weapon(lab, 'Elven Curve Blade')
            const familiarity = await pick(lab, 'Elven Weapon Familiarity', 'feats/ancestry/elf')
            const of = async (choices) => strike((await build(lab, 5, choices, { cls: 'Wizard', inventory: [curve] })).compiled, 'Elven Curve Blade').attack
            lab.assert.equal(await of({ 'ancestry-feat-1': familiarity }) - await of({}), 7, 'treinado no 5º: 5 + 2')
        },
    },
    {
        name: 'Punho d6 também nas Handwraps e nas dedicações que o dão',
        source: 'Player Core 2 pg. 114 (Powerful Fist), pg. 179 (Monk Dedication) e pg. 206 (Martial Artist Dedication)',
        async run(lab) {
            const inventory = [await item(lab, 'items/worn', 'Handwraps of Mighty Blows', { invested: true })]
            const dice = async (cls, choices) => (await build(lab, 2, choices, { cls, inventory })).compiled.equipment.strikes.filter((s) => s.category === 'unarmed').map((s) => s.die)
            lab.assert.deepEqual(await dice('Monk'), ['d6', 'd6'])
            lab.assert.deepEqual(await dice('Fighter'), ['d4', 'd4'])
            lab.assert.deepEqual(await dice('Fighter', { 'class-feat-2': await pick(lab, 'Monk Dedication', ARCHETYPE) }), ['d6', 'd6'])
            lab.assert.deepEqual(await dice('Fighter', { 'class-feat-2': { id: 'feat:feat-6364' } }), ['d6', 'd6'])
        },
    },
    {
        name: 'A postura avisa com o ataque e o dano do golpe dela',
        source: 'Player Core 2 pg. 118 (Dragon Stance) e pg. 119 (Tiger Stance)',
        async run(lab) {
            const wraps = [await item(lab, 'items/worn', 'Handwraps of Mighty Blows (+1 striking)', { invested: true })]
            const { compiled } = await build(lab, 7, { 'class-feat-1': 'Dragon Stance', 'class-feat-2': 'Tiger Stance' }, { inventory: wraps })
            const { str, dex } = compiled.attributes.mod
            const note = (name) => compiled.warnings.find((w) => w.message.startsWith(name))?.message ?? ''
            lab.assert.match(note('Dragon Stance'), new RegExp(`dragon tail .*\\+${7 + 4 + 1 + str} .*2d10\\+${str + 2} `))
            lab.assert.match(note('Tiger Stance'), new RegExp(`tiger claw .*\\+${7 + 4 + 1 + Math.max(str, dex)} .*2d8\\+${str + 2} `))
        },
    },
    {
        name: 'Qi: tradição e magia são pedidas e chegam à ficha, também pela Monk Dedication',
        source: 'Player Core 2 pg. 119 (Qi Spells) e pg. 179 (Monk Dedication, Basic Kata)',
        async run(lab) {
            const open = (await build(lab, 1, { 'class-feat-1': 'Qi Spells', 'focus-choice:feat-5981': UPHEAVAL })).compiled
            lab.assert.ok(open.pending.some((p) => p.key === 'focus-tradition'), 'a tradição não foi pedida')
            for (const value of ['divine', 'occult']) {
                const { sheet } = await build(lab, 2, { 'class-feat-1': 'Qi Spells', 'class-feat-2': 'Qi Spells', 'focus-choice:feat-5981': UPHEAVAL, 'focus-choice:feat-5981:2': QI_RUSH, 'focus-tradition': { value } })
                lab.assert.deepEqual(sheet.build.focus[value]?.wis?.focusSpells, ['Inner Upheaval', 'Qi Rush'], value)
            }
            const kata = await pick(lab, 'Basic Kata', ARCHETYPE), dedication = await pick(lab, 'Monk Dedication', ARCHETYPE)
            const { compiled, sheet } = await build(lab, 4, { 'class-feat-2': dedication, 'class-feat-4': kata, 'class-feat-4/choice:basicKata': 'Qi Spells',
                'focus-choice:feat-5981': UPHEAVAL, 'focus-tradition': { value: 'divine' } }, { cls: 'Fighter' })
            lab.assert.deepEqual(compiled.focus.traditionOptions, ['divine', 'occult'])
            lab.assert.deepEqual(sheet.build.focus?.divine?.wis?.focusSpells, ['Inner Upheaval'], 'a magia de qi do Fighter não chegou à ficha')
        },
    },
    {
        name: 'Student of Perfection: Qi Spells sem segunda escolha, Warfare Lore e perícia já treinada vira perito',
        source: 'World Guide pg. 83 (Student of Perfection Dedication)',
        async run(lab) {
            const choices = { 'class-feat-2': PERFECTION, 'class-feat-2/choice:skill': { value: 'athletics' }, 'class-feat-2/choice:houseOfPerfectionElement': { value: 'air' } }
            // A escolha que o Criador pedia antes não pode virar pendência nem escolha órfã.
            const { compiled: c } = await build(lab, 2, { ...choices, 'focus-tradition': { value: 'occult' }, 'focus-choice:feat-5981': UPHEAVAL })
            lab.assert.deepEqual(c.focus.spells.map((s) => s.name), ['Inner Upheaval'])
            lab.assert.ok(!c.pending.some((p) => p.key.startsWith('focus-choice')), 'pede uma magia que o talento não dá')
            lab.assert.ok(!c.warnings.some((w) => w.code === 'ORPHAN_CHOICE'), 'a escolha antiga ficou órfã')
            lab.assert.equal(c.skills.lores.find((l) => l.key === 'lore:warfare')?.rank, 1)
            // O background do estado em branco (Farmhand) já treina Athletics.
            lab.assert.equal(c.skills.rank.athletics, 2)
            const { sheet } = await build(lab, 2, choices, { cls: 'Fighter' })
            lab.assert.deepEqual(sheet.build.focus?.occult?.wis?.focusSpells, ['Inner Upheaval'], 'fora do Monk as magias são ocultas')
        },
    },
    {
        name: "Perfection's Path, Peerless Form e Monk Resiliency entram nos números",
        source: 'Player Core 2 pg. 126 (Peerless Form) e pg. 179 (Monk Resiliency, Perfection\'s Path)',
        async run(lab) {
            const total = async (choices) => (await build(lab, 14, choices)).compiled.stats
            const before = await total({}), after = await total({ 'class-feat-14': 'Peerless Form' })
            lab.assert.deepEqual(['fortitude', 'reflex', 'will'].map((s) => after[s].total - before[s].total), [2, 0, 2])
            const archetype = { 'class-feat-2': await pick(lab, 'Monk Dedication', ARCHETYPE), 'class-feat-4': await pick(lab, 'Monk Resiliency', ARCHETYPE), 'class-feat-8': await pick(lab, 'Monk Moves', ARCHETYPE) }
            const hp = async (choices) => (await build(lab, 12, choices, { cls: 'Rogue' })).compiled.stats.hp.total
            lab.assert.equal(await hp(archetype) - await hp({}), 9, '3 PV por talento de classe do arquétipo')
            const path = { ...archetype, 'class-feat-12': await pick(lab, "Perfection's Path", ARCHETYPE) }
            const open = (await build(lab, 12, path, { cls: 'Rogue' })).compiled
            lab.assert.deepEqual(open.featChildren.find((c) => c.key === 'class-feat-12/choice:save')?.options.map((o) => o.value), ['fortitude', 'reflex', 'will'])
            lab.assert.equal((await build(lab, 12, { ...path, 'class-feat-12/choice:save': { value: 'will' } }, { cls: 'Rogue' })).compiled.proficiency.will, 3)
        },
    },
    {
        name: 'Pré-requisitos de postura, qi, punho e PV da classe são conferidos',
        source: 'Player Core 2 pp. 119–125 e 179; Pathfinder #167 pg. 75 (Sense Ki)',
        async run(lab) {
            const qi = { 'class-feat-1': 'Qi Spells', 'focus-choice:feat-5981': UPHEAVAL }
            const rows = [['Cobra Envenom', 10, { 'class-feat-4': 'Cobra Stance' }, 'ok'], ['Fuse Stance', 16, { 'class-feat-1': 'Crane Stance' }, 'fail'],
                ['Fuse Stance', 16, { 'class-feat-1': 'Crane Stance', 'class-feat-2': 'Tiger Stance' }, 'ok'],
                ['Elemental Fist', 2, {}, 'fail'], ['Elemental Fist', 2, qi, 'ok'], ['Sense Ki', 12, {}, 'fail'], ['Sense Ki', 12, qi, 'ok']]
            for (const [name, level, choices, expected] of rows) {
                const slot = `class-feat-${level}`
                lab.assert.equal(prereq((await build(lab, level, { ...choices, [slot]: name })).compiled, slot), expected, `${name} ${Object.values(choices).join()}`)
            }
            const monk = { 'class-feat-2': await pick(lab, 'Monk Dedication', ARCHETYPE), 'class-feat-4': await pick(lab, 'Monk Resiliency', ARCHETYPE) }
            const part = async (cls) => (await build(lab, 4, monk, { cls })).compiled.taken.find((t) => t.slot === 'class-feat-4').prereq.parts.find((p) => /Hit Points/.test(p.text)).result
            lab.assert.equal(await part('Rogue'), 'ok')
            lab.assert.equal(await part('Fighter'), 'fail', 'a classe dá 10 PV por nível')
            const senses = (await build(lab, 12, { ...qi, 'class-feat-12': 'Sense Ki' })).compiled
            lab.assert.ok(senses.senses.some((s) => /lifesense/i.test(s)), 'Sense Ki dá lifesense')
            lab.assert.ok(!warned(senses, /Sense Ki tem um efeito/))
        },
    },
    {
        name: 'A visão na penumbra da herança conta uma vez e libera o Orc Sight',
        source: 'Player Core pg. 83 (Dromaar, Orc Sight)',
        async run(lab) {
            const heritage = (await lab.find('core/heritages', 'Dromaar')).id
            const state = await lab.blank('Monk', 1)
            const { compiled } = await lab.choose({ ...state, origin: { ...state.origin, heritage } }, { 'ancestry-feat-1': { id: 'feat:feat-4572' } })
            lab.assert.equal(prereq(compiled, 'ancestry-feat-1'), 'ok')
            lab.assert.deepEqual(compiled.senses.filter((s) => /low.light/i.test(s)), ['Low-Light Vision'])
        },
    },
]
