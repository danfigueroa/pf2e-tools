// Casos de regressão do Champion no Criador (ver `check-builder-cases.mjs`).
export const plan = { deity: 'Iomedae', subclass: { cause: 'Justice' } }

const DEVOTION = { hands: 'spell:spell-2047', shields: 'spell:spell-2049', void: 'spell:spell-2048' }

/** Champion de 20º com divindade, causa, santificação, magia de devoção e bênção; `choices` entra por cima. */
async function champion(lab, { deity = 'Iomedae', sanctification, cause = 'Justice', devotion = 'hands', blessing = 'armament', level = 20, choices = {}, ...extra } = {}) {
    const state = await lab.blank('Champion', level, extra)
    return lab.choose({ ...state, origin: { ...state.origin, deity: (await lab.find('core/deities', deity)).id, sanctification } }, {
        'class-choice:cause': { id: (await lab.find('core/class-features', cause, 'cause')).id },
        'focus-choice:class-feature-873': { id: DEVOTION[devotion] },
        'class-choice:feature-blessing': { value: blessing }, ...choices,
    })
}
/** Resultado do pré-requisito do talento posto na vaga do nível dele. */
async function prereq(lab, name, options) {
    const feat = await lab.find('feats/class/champion', name)
    const slot = `class-feat-${feat.level}`
    const { compiled } = await champion(lab, { ...options, choices: { ...options?.choices, [slot]: { id: feat.id } } })
    return compiled.taken.find((t) => t.slot === slot).prereq.result
}
const warned = (compiled, code) => compiled.warnings.some((w) => w.code === code)

export default [
    {
        name: 'Magia não ocupa vaga de talento: Lay on Hands em Natural Ambition reabre com aviso',
        source: 'Player Core pg. 64 (Natural Ambition dá um talento de classe de 1º nível)',
        async run({ assert, blank, choose, find }) {
            const ambition = await find('feats/ancestry/human', 'Natural Ambition')
            const spell = await find('spells/focus', 'Lay on Hands')
            const state = await blank('Champion')
            const first = (await choose(state, { 'ancestry-feat-1': { id: ambition.id } })).compiled
            const child = first.featChildren.find((c) => c.parent === 'ancestry-feat-1' || c.key.startsWith('ancestry-feat-1'))
            assert.ok(child, 'Natural Ambition não abriu a vaga do talento')
            const { compiled } = await choose(state, { 'ancestry-feat-1': { id: ambition.id }, [child.key]: { id: spell.id } })
            assert.ok(!compiled.taken.some((t) => t.entry.id === spell.id), 'a magia foi aceita como talento')
            assert.ok(compiled.warnings.some((w) => w.code === 'WRONG_SLOT'), 'faltou o aviso de vaga errada')
        },
    },
    {
        name: 'Causa Holy ou Unholy avisa sem a santificação dela, e só então',
        source: 'Player Core 2 pp. 86 e 91–93 (causas limitadas a certas santificações)',
        async run(lab) {
            const rows = [['Iomedae', undefined, 'Redemption', false], ['Iomedae', undefined, 'Desecration', true], ['Iomedae', undefined, 'Obedience', false],
                ['Asmodeus', undefined, 'Iniquity', false], ['Asmodeus', undefined, 'Grandeur', true],
                ['Abadar', 'holy', 'Grandeur', false], ['Abadar', null, 'Grandeur', true], ['Abadar', null, 'Liberation', false]]
            for (const [deity, sanctification, cause, expected] of rows) {
                const { compiled } = await champion(lab, { deity, sanctification, cause, level: 1 })
                lab.assert.equal(warned(compiled, 'CAUSE_SANCTIFICATION'), expected, `${cause} com ${deity} (${sanctification ?? 'sem escolha'})`)
            }
        },
    },
    {
        name: 'Pré-requisitos de santificação, causa, aura, reação, bênção e magia de devoção são conferidos',
        source: 'Player Core 2 pp. 93–99; Divine Mysteries pg. 277',
        async run(lab) {
            const obedience = { deity: 'Asmodeus', cause: 'Obedience', devotion: 'void', blessing: 'swiftness' }
            const rows = [['Aura of Courage', {}, 'ok'], ['Aura of Courage', obedience, 'fail'], ['Aura of Despair', obedience, 'ok'], ['Aura of Despair', {}, 'fail'],
                ['Aura of Faith', {}, 'ok'], ['Aura of Faith', { deity: 'Abadar' }, 'fail'], ['Celestial Form', {}, 'ok'], ['Celestial Form', obedience, 'fail'],
                ["Champion's Sacrifice", {}, 'ok'], ["Champion's Sacrifice", obedience, 'fail'],
                ['Nimble Reprisal', {}, 'ok'], ['Weight of Guilt', {}, 'fail'], ['Expand Aura', {}, 'ok'], ['Swift Retribution', {}, 'ok'],
                ['Blessed Counterstrike', {}, 'ok'], ['Blessed Counterstrike', obedience, 'fail'], ['Gruesome Strike', obedience, 'ok'], ['Gruesome Strike', {}, 'fail'],
                ['Instrument of Zeal', {}, 'ok'], ['Mercy', {}, 'ok'], ['Mercy', { devotion: 'shields' }, 'fail'], ['Security', { devotion: 'shields' }, 'ok'], ['Cruelty', obedience, 'ok'],
                ['Radiant Armament', {}, 'ok'], ['Shield Paragon', {}, 'fail'], ['Shield Paragon', { blessing: 'shield' }, 'ok'], ['Spectral Advance', obedience, 'ok'],
                ['Enforce Oath', {}, 'fail'], ['Enforce Oath', { choices: { 'class-feat-2': { id: (await lab.find('feats/class/champion', 'Oath of The Slayer')).id } } }, 'ok']]
            for (const [name, options, expected] of rows) lab.assert.equal(await prereq(lab, name, options), expected, `${name} ${JSON.stringify(options)}`)
        },
    },
    {
        name: 'A santificação chega à ficha, a obrigatória da divindade inclusive',
        source: 'Player Core 2 pg. 86 ("if you must be holy or unholy, you gain the trait automatically")',
        async run(lab) {
            const of = async (options) => (await champion(lab, { level: 1, ...options })).sheet.build.covil.sanctification
            lab.assert.equal(await of({}), 'holy', 'Iomedae obriga holy')
            lab.assert.equal(await of({ deity: 'Abadar', sanctification: 'unholy' }), 'unholy')
            lab.assert.equal(await of({ deity: 'Abadar' }), undefined, 'sem escolher, nenhuma')
            lab.assert.equal(await of({ deity: 'Iomedae', sanctification: 'unholy' }), 'holy')
        },
    },
    {
        name: 'Mercy pergunta o tipo, pode repetir com outro, e a ficha leva a escolha',
        source: 'Player Core 2 pg. 95 (Mercy: body, grace ou mind; até três vezes, um tipo de cada)',
        async run(lab) {
            const mercy = { id: (await lab.find('feats/class/champion', 'Mercy')).id }
            const choices = { 'class-feat-4': mercy, 'class-feat-4/choice:mercy': { value: 'body' }, 'class-feat-6': mercy }
            const { compiled } = await champion(lab, { choices })
            const child = (key) => compiled.featChildren.find((c) => c.key === key)
            lab.assert.deepEqual(child('class-feat-4/choice:mercy')?.options.map((o) => o.value), ['body', 'grace', 'mind'])
            lab.assert.deepEqual(child('class-feat-6/choice:mercy')?.options.map((o) => o.value), ['grace', 'mind'])
            lab.assert.ok(compiled.pending.some((p) => p.key === 'class-feat-6/choice:mercy'), 'a segunda Mercy não ficou pendente')
            lab.assert.ok(!warned(compiled, 'DUPLICATE_FEAT'), 'avisou de talento repetido')
            const { sheet } = await champion(lab, { choices: { ...choices, 'class-feat-6/choice:mercy': { value: 'mind' } } })
            for (const name of ['Mercy of the Body', 'Mercy of the Mind']) lab.assert.ok(sheet.build.specials.includes(name), `ficha sem ${name}`)
        },
    },
    {
        name: 'Bênçãos mudam o número: Blessed Swiftness soma 5 pés e Blessed Shield põe a runa do nível no escudo',
        source: 'Player Core 2 pg. 86 (Blessing of the Devoted) e pg. 97 (Second Blessing)',
        async run(lab) {
            const speed = async (options) => (await champion(lab, options)).compiled.stats.speed.total
            const base = await speed({})
            lab.assert.equal(await speed({ blessing: 'swiftness' }), base + 5)
            lab.assert.equal(await speed({ blessing: 'swiftness', level: 2 }), base, 'a bênção é do 3º nível')
            const second = { 'class-feat-8': { id: (await lab.find('feats/class/champion', 'Second Blessing')).id }, 'class-feat-8/choice:blessing': { value: 'Compendium.pf2e.classfeatures.Item.Blessed Swiftness' } }
            lab.assert.equal(await speed({ choices: second }), base + 5, 'Second Blessing')
            const steel = { key: 'shield', item: (await lab.find('items/shields', 'Steel Shield')).id, qty: 1, worn: true, acquired: 'given' }
            const runes = async (level, reinforcing, blessing = 'shield') => (await champion(lab, { level, blessing, inventory: [{ ...steel, ...(reinforcing ? { runes: { reinforcing } } : {}) }] }))
                .sheet.build.armor.find((a) => a.prof === 'shield').runes
            for (const [level, rune] of [[3, 'Minor'], [7, 'Lesser'], [10, 'Moderate'], [13, 'Greater'], [16, 'Major'], [19, 'Supreme']]) {
                lab.assert.deepEqual(await runes(level), [`Reinforcing (${rune})`], `nível ${level}`)
            }
            lab.assert.deepEqual(await runes(7, 2), ['Reinforcing (Lesser)', 'Blessed Shield (+1 Hardness)'], 'já com a runa do nível: Dureza +1')
            lab.assert.deepEqual(await runes(7, 0, 'armament'), [], 'sem a bênção')
        },
    },
    {
        name: 'Sacred Defender, Celestial Form e Sacral Monarch entregam o que dizem',
        source: 'Player Core 2 pg. 99; Divine Mysteries pg. 277; Dark Archive (Remastered) pg. 177',
        async run(lab) {
            const feat = async (name) => ({ id: (await lab.find('feats/class/champion', name)).id })
            const { compiled, sheet } = await champion(lab, { choices: { 'class-feat-14': await feat('Sacral Monarch'), 'class-feat-18': await feat('Celestial Form'), 'class-feat-20': await feat('Sacred Defender') } })
            lab.assert.deepEqual(sheet.build.resistances, ['bludgeoning 5', 'piercing 5', 'slashing 5'])
            lab.assert.equal(compiled.speeds.fly, compiled.stats.speed.total, 'voo igual ao Deslocamento')
            lab.assert.ok(compiled.senses.includes('Darkvision'), 'sem Darkvision')
            const innate = sheet.build.spellCasters.filter((c) => c.innate).flatMap((c) => c.spells.flatMap((s) => s.list))
            for (const spell of ['Banishment', 'Inevitable Disaster']) lab.assert.ok(innate.includes(spell), `falta ${spell}`)
        },
    },
    {
        name: 'Splinter Faith abre todos os domínios em Deity\'s Domain e avisa; Acclimated Mount pergunta o terreno',
        source: 'Divine Mysteries pg. 9; Battlecry! pg. 71',
        async run(lab) {
            const feat = async (name) => ({ id: (await lab.find('feats/class/champion', name)).id })
            const domain = { 'class-feat-2': await feat("Deity's Domain") }
            const options = (c) => c.focus.choices.find((x) => x.key === 'focus-choice:feat-5883').options.length
            const plain = (await champion(lab, { choices: domain })).compiled
            lab.assert.equal(options(plain), 4, 'Iomedae tem quatro domínios')
            const { compiled } = await champion(lab, { choices: { ...domain, 'class-feat-1': await feat('Splinter Faith'), 'class-feat-4': await feat('Acclimated Mount') } })
            lab.assert.ok(options(compiled) > 40, `só ${options(compiled)} domínios`)
            lab.assert.ok(compiled.warnings.some((w) => w.message.startsWith('Splinter Faith')), 'sem aviso')
            lab.assert.equal(compiled.featChildren.find((c) => c.key === 'class-feat-4/choice:terrain')?.options.length, 9)
        },
    },
    {
        name: 'Faithful Steed: montaria jovem no 1º, madura, ágil ou selvagem e especializada pelos talentos',
        source: 'Player Core 2 pp. 94–98 (Faithful Steed, Loyal Warhorse, Imposing Destrier, Auspicious Mount)',
        async run(lab) {
            const names = [['Faithful Steed', 1], ['Loyal Warhorse', 6], ['Imposing Destrier', 10], ['Auspicious Mount', 16]]
            const choices = Object.fromEntries(await Promise.all(names.map(async ([n, l]) => [`class-feat-${l}`, { id: (await lab.find('feats/class/champion', n)).id }])))
            for (const [level, mature, incredible, specializations] of [[1, false, false, 0], [6, true, false, 0], [10, true, true, 0], [16, true, true, 1]]) {
                const { compiled } = await champion(lab, { level, choices })
                const r = compiled.companionRequirements.find((x) => x.kind === 'animal')
                lab.assert.deepEqual([r?.mature, r?.incredible, r?.specializations], [mature, incredible, specializations], `nível ${level}`)
            }
        },
    },
    {
        name: 'Proficiências sobem nos níveis da tabela e a causa dá a reação dela',
        source: 'Player Core 2 pp. 86–93',
        async run(lab) {
            const at = async (level) => { const { proficiency: p } = (await champion(lab, { level })).compiled; return [p.attacks.martial, p.defenses.heavy, p.defenses.unarmored, p.fortitude, p.reflex, p.will, p.perception, p.classDC, p.spell] }
            const table = { 1: [1, 1, 1, 2, 1, 2, 1, 1, 1], 5: [2, 1, 1, 2, 1, 2, 1, 1, 1], 7: [2, 2, 2, 2, 1, 2, 1, 1, 1], 9: [2, 2, 2, 3, 2, 2, 1, 2, 2],
                11: [2, 2, 2, 3, 2, 3, 2, 2, 2], 13: [3, 3, 3, 3, 2, 3, 2, 2, 2], 17: [3, 4, 4, 3, 2, 3, 2, 3, 3], 20: [3, 4, 4, 3, 2, 3, 2, 3, 3] }
            for (const [level, expected] of Object.entries(table)) lab.assert.deepEqual(await at(Number(level)), expected, `nível ${level}`)
            const { characterActions } = await import('../../src/modules/character-builder/sections/characterActions.ts')
            const reactions = { Desecration: 'Selfish Shield', Grandeur: 'Flash of Grandeur', Iniquity: 'Destructive Vengeance', Justice: 'Retributive Strike', Liberation: 'Liberating Step', Obedience: 'Iron Command', Redemption: 'Glimpse of Redemption' }
            const actions = await lab.list('core/actions')
            const features = [...await lab.list('core/class-features'), ...lab.classes]
            for (const [cause, reaction] of Object.entries(reactions)) {
                const { compiled } = await champion(lab, { cause, level: 1 })
                const found = characterActions({ state: await lab.blank('Champion'), compiled, index: { get: (id) => features.find((e) => e.id === id) } }, actions).map((a) => a.entry.name)
                lab.assert.ok(found.includes(reaction), `${cause} sem ${reaction}`)
            }
        },
    },
    {
        name: 'Champion Dedication, Sentinel e Armor Proficiency treinam a armadura; a dedicação treina a perícia da divindade',
        source: 'Player Core 2 pp. 177 e 215; Player Core pg. 252',
        async run(lab) {
            const armor = async (cls, level, path, name, slot) => {
                const state = await lab.blank(cls, level)
                const { compiled } = await lab.choose({ ...state, origin: { ...state.origin, deity: (await lab.find('core/deities', 'Iomedae')).id } }, { [slot]: { id: (await lab.find(path, name)).id } })
                return compiled
            }
            const ranks = (c) => ['light', 'medium', 'heavy'].map((k) => c.proficiency.defenses[k] ?? 0)
            const wizard = await armor('Wizard', 2, 'feats/archetype/champion', 'Champion Dedication', 'class-feat-2')
            lab.assert.deepEqual(ranks(wizard), [1, 1, 0])
            lab.assert.ok(wizard.skills.rank.intimidation >= 1, 'Iomedae treina Intimidation')
            lab.assert.deepEqual(ranks(await armor('Wizard', 13, 'feats/archetype/sentinel', 'Sentinel Dedication', 'class-feat-2')), [2, 2, 0], '13º com defesa sem armadura perita')
            lab.assert.deepEqual(ranks(await armor('Barbarian', 13, 'feats/archetype/sentinel', 'Sentinel Dedication', 'class-feat-2')), [2, 2, 2], 'pesada acompanha a da classe')
            lab.assert.deepEqual(ranks(await armor('Rogue', 3, 'feats/general', 'Armor Proficiency', 'general-feat-3')), [1, 1, 0])
        },
    },
]
