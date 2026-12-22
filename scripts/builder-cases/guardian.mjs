// Casos de regressão do Guardian no Criador (ver `check-builder-cases.mjs`).
const CLASS = 'feats/class/guardian'
const ARCHETYPE = 'feats/archetype/guardian'
const id = async (lab, path, name) => ({ id: (await lab.find(path, name)).id })
/** Inventário com a armadura vestida. */
const wearing = async (lab, name, runes) => [{ key: 'armor', item: (await lab.find('items/armor', name)).id, qty: 1, worn: true, acquired: 'given', ...(runes ? { runes } : {}) }]
const dressed = async (lab, cls, level, armor, runes, choices = {}) => lab.choose(await lab.blank(cls, level, { inventory: await wearing(lab, armor, runes) }), choices)
const prereq = (compiled, slot) => compiled.taken.find((t) => t.slot === slot)?.prereq.result
const noted = (compiled, text) => compiled.warnings.some((w) => w.message.includes(text))

/** FOR e CON +2, que a dedicação pede. */
const STURDY = { 'boosts-ancestry': { boosts: ['str', 'con'] }, 'boosts-1': { boosts: ['str', 'con', 'dex', 'wis'] } }

/** Personagem de outra classe com a dedicação no 2º e os talentos do arquétipo (`{ nível: nome }`). */
async function dedicated(lab, cls, level, feats = {}, extra = {}, more = {}) {
    const choices = { ...STURDY, 'class-feat-2': await id(lab, ARCHETYPE, 'Guardian Dedication') }
    for (const [at, name] of Object.entries(feats)) choices[`class-feat-${at}`] = await id(lab, ARCHETYPE, name)
    return lab.choose(await lab.blank(cls, level, extra), { ...choices, ...more })
}

export default [
    {
        name: "Guardian's Armor: resistência física de 1 + metade do nível só com armadura média ou pesada, e Unyielding Force a leva a 6 + metade",
        source: "Battlecry! pg. 37 (Guardian's Armor) e 49 (Unyielding Force)",
        async run(lab) {
            const { assert } = lab
            const rows = [[1, 'Full Plate', 'physical 1'], [4, 'Breastplate', 'physical 3'], [20, 'Full Plate', 'physical 11'], [20, 'Chain Shirt', undefined]]
            for (const [level, armor, expected] of rows) {
                const { compiled, sheet } = await dressed(lab, 'Guardian', level, armor)
                assert.equal(compiled.resistances.find((r) => r.startsWith('physical')), expected, `${armor} no ${level}º`)
                assert.equal(sheet.build.resistances.includes(expected ?? 'physical 11'), !!expected, 'ficha publicada')
            }
            const { compiled } = await dressed(lab, 'Guardian', 20, 'Full Plate', undefined, { 'class-feat-20': await id(lab, CLASS, 'Unyielding Force') })
            assert.deepEqual(compiled.resistances, ['physical 16'])
        },
    },
    {
        name: 'Especialização de armadura: Champion no 7º, Fighter e Commander no 11º, pelo grupo e pela potência; o Guardian não a tem',
        source: 'Player Core pp. 136 e 272; Player Core 2 pg. 86; Battlecry! pg. 21; Treasure Vault pp. 8–9',
        async run(lab) {
            const rows = [
                ['Champion', 6, 'Full Plate', 1, []], ['Champion', 7, 'Full Plate', 1, ['slashing 3']], ['Champion', 7, 'Chain Mail', 1, ['critical hits 5']],
                ['Champion', 7, 'Hide Armor', 0, ['bludgeoning 1']], ['Champion', 7, 'Leather Armor', 1, []],
                ['Fighter', 10, 'Half Plate', 1, []], ['Fighter', 11, 'Half Plate', 2, ['slashing 4']], ['Commander', 11, 'Breastplate', 2, ['slashing 3']],
                ['Guardian', 11, 'Full Plate', 2, ['physical 6']], ['Wizard', 11, 'Full Plate', 2, []],
            ]
            for (const [cls, level, armor, potency, expected] of rows) {
                const { compiled } = await dressed(lab, cls, level, armor, { potency })
                lab.assert.deepEqual(compiled.resistances, expected, `${cls} ${level} de ${armor} +${potency}`)
            }
        },
    },
    {
        name: 'Os talentos que pedem Intercept Attack valem para o Guardian e para quem tem o Guardian\'s Intercept',
        source: "Battlecry! pp. 37 (Guardian's Techniques), 42 (Energy Interceptor) e 53 (Guardian's Intercept)",
        async run(lab) {
            const { assert } = lab
            for (const feat of (await lab.list(CLASS)).filter((f) => /^Intercept Attack\b/.test(f.feat?.prerequisites ?? ''))) {
                const slot = `class-feat-${feat.level}`
                assert.equal(prereq((await lab.choose(await lab.blank('Guardian', 20), { [slot]: { id: feat.id } })).compiled, slot), 'ok', feat.name)
            }
            const child = 'class-feat-10/choice:advancedFeat'
            const pick = { [child]: await id(lab, CLASS, 'Energy Interceptor') }
            assert.equal(prereq((await dedicated(lab, 'Fighter', 10, { 4: 'Basic Defender', 6: "Guardian's Intercept", 10: 'Advanced Defender' }, {}, pick)).compiled, child), 'ok', 'com Intercept')
            assert.equal(prereq((await dedicated(lab, 'Fighter', 10, { 4: 'Basic Defender', 10: 'Advanced Defender' }, {}, pick)).compiled, child), 'fail', 'sem Intercept')
        },
    },
    {
        name: 'Mighty Bulwark e Shield Salvation são talento de Guardian sem a dedicação do Sentinel ou do Bastion, que segue exigida pelo arquétipo',
        source: 'Battlecry! pg. 45 (Mighty Bulwark); Player Core 2 pp. 187 e 215',
        async run(lab) {
            for (const [name, slot] of [['Mighty Bulwark', 10], ['Shield Salvation', 12]]) {
                const feat = await id(lab, CLASS, name)
                const at = async (cls, key) => prereq((await lab.choose(await lab.blank(cls, 20, { options: { variants: { freeArchetype: true } } }), { [key]: feat })).compiled, key)
                lab.assert.equal(await at('Guardian', `class-feat-${slot}`), 'ok', `${name} no Guardian`)
                lab.assert.equal(await at('Fighter', `class-feat-${slot}`), 'fail', `${name} no Fighter`)
                lab.assert.equal(await at('Guardian', `archetype-feat-${slot}`), 'fail', `${name} na vaga de arquétipo`)
            }
        },
    },
    {
        name: 'Mighty Bulwark põe +4 no lugar da DES em todos os Reflexos com armadura Bulwark; sem ele, o +3 fica no aviso',
        source: 'Player Core pg. 271 (Bulwark); Battlecry! pp. 37 (Guardian Mastery) e 45 (Mighty Bulwark)',
        async run(lab) {
            const { assert } = lab
            const mighty = { 'class-feat-8': await id(lab, CLASS, 'Mighty Bulwark') }
            const plain = (await dressed(lab, 'Guardian', 8, 'Full Plate')).compiled
            const { dex } = plain.attributes.mod
            const strong = await dressed(lab, 'Guardian', 8, 'Full Plate', undefined, mighty)
            assert.equal(strong.compiled.stats.reflex.total, plain.stats.reflex.total - dex + 4)
            assert.equal(strong.sheet.build.mods.Reflex?.['Mighty Bulwark'], 4 - dex, 'ficha publicada')
            assert.equal((await dressed(lab, 'Guardian', 8, 'Breastplate', undefined, mighty)).compiled.stats.reflex.total, plain.stats.reflex.total, 'sem Bulwark')
            assert.ok(noted(plain, `+${plain.stats.reflex.total - dex + 3}`), 'faltou o Reflexo do Bulwark')
            // Full Plate +3 no 19º: 6 da armadura, 3 da potência e 1 do Bulwark.
            const master = (await dressed(lab, 'Guardian', 19, 'Full Plate', { potency: 3 })).compiled
            assert.ok(noted(master, `+${master.stats.reflex.total - dex + 10}`), 'faltou o Reflexo da Guardian Mastery')
        },
    },
    {
        name: 'Shield Warfare sobe um dado do escudo, do shield boss e dos shield spikes, e não de outra arma',
        source: 'Battlecry! pg. 41 (Shield Warfare); Player Core pg. 406',
        async run(lab) {
            const names = ['Shield Bash', 'Shield Boss', 'Shield Spikes', 'Longsword']
            const key = (n) => n.toLowerCase().replace(' ', '-')
            const inventory = await Promise.all(names.map(async (n) => ({ key: key(n), item: (await lab.find('items/weapons', n)).id, qty: 1, acquired: 'given' })))
            const dice = async (choices) => {
                const { compiled } = await lab.choose(await lab.blank('Guardian', 1, { inventory }), choices)
                return names.map((n) => compiled.equipment.strikes.find((s) => s.key === key(n)).die.replace(/^1/, ''))
            }
            lab.assert.deepEqual(await dice({}), ['d4', 'd6', 'd6', 'd8'])
            lab.assert.deepEqual(await dice({ 'class-feat-1': await id(lab, CLASS, 'Shield Warfare') }), ['d6', 'd8', 'd8', 'd8'])
        },
    },
    {
        name: 'Guardian Dedication: armadura pesada, Taunt nas Ações, 3 PV por talento da linha, Fortitude mestre no 12º e a resistência condicional só no aviso',
        source: 'Battlecry! pg. 53 (Guardian Dedication, Guardian Resiliency, Armored Resistance, Ironclad Fortitude)',
        async run(lab) {
            const { assert } = lab
            const { characterActions } = await import('../../src/modules/character-builder/sections/characterActions.ts')
            const feats = { 4: 'Guardian Resiliency', 6: "Guardian's Intercept", 8: 'Armored Resistance' }
            const inventory = await wearing(lab, 'Full Plate')
            const before = (await dedicated(lab, 'Magus', 12, feats, { inventory })).compiled
            const { compiled, state } = await dedicated(lab, 'Magus', 12, { ...feats, 12: 'Ironclad Fortitude' }, { inventory })
            assert.deepEqual([before.proficiency.fortitude, compiled.proficiency.fortitude], [2, 3], 'Fortitude')
            assert.ok(compiled.proficiency.defenses.heavy >= 1, 'armadura pesada')
            assert.equal(compiled.stats.hp.total - before.stats.hp.total, 3, 'PV do talento a mais')
            assert.deepEqual(compiled.resistances, [], 'a resistência do Armored Resistance é condicional')
            assert.ok(compiled.warnings.some((w) => /Armored Resistance/.test(w.message)), 'faltou o aviso do Armored Resistance')
            const catalog = [...await lab.list(ARCHETYPE)]
            const actions = characterActions({ state: state ?? await lab.blank('Magus', 12), compiled, index: { get: (x) => catalog.find((e) => e.id === x) } }, await lab.list('core/actions'))
            assert.deepEqual(actions.filter((a) => /^(Taunt|Intercept Attack)$/.test(a.entry.name)).map((a) => a.entry.id), ['action:action-3305', 'action:action-3304'])
        },
    },
    {
        name: 'Shield Block da classe é o talento geral: escolhê-lo de novo avisa, também no Champion',
        source: 'Battlecry! pg. 37 e Player Core 2 pg. 86 (Shield Block); Player Core pg. 262',
        async run(lab) {
            const block = await id(lab, 'feats/general', 'Shield Block')
            for (const cls of ['Guardian', 'Champion', 'Fighter']) {
                const { compiled } = await lab.choose(await lab.blank(cls, 3), { 'general-feat-3': block })
                lab.assert.ok(compiled.warnings.some((w) => w.code === 'DUPLICATE_FEAT' && w.ref === 'general-feat-3'), cls)
            }
        },
    },
    {
        name: 'Tabela do Guardian: armadura até lendária, defesas, armas, Percepção, CD de classe por FOR e Diehard no 3º',
        source: 'Battlecry! pp. 36–37 (Guardian Advancement)',
        async run({ assert, full }) {
            const row = (n) => { const { proficiency: p } = full.levels[n].compiled; return [p.defenses.heavy, p.defenses.light, p.fortitude, p.reflex, p.will, p.perception, p.classDC, p.attacks.martial] }
            assert.deepEqual([1, 5, 7, 9, 11, 13, 15, 17, 19].map(row), [
                [1, 1, 2, 1, 2, 1, 1, 1], [2, 1, 2, 1, 2, 1, 1, 2], [2, 1, 2, 2, 2, 2, 1, 2], [2, 1, 3, 2, 2, 2, 2, 2], [3, 2, 3, 2, 2, 2, 2, 2],
                [3, 2, 3, 2, 2, 2, 2, 3], [4, 3, 3, 2, 2, 2, 2, 3], [4, 3, 3, 2, 3, 2, 2, 3], [4, 3, 3, 2, 3, 2, 3, 3],
            ])
            const { compiled } = full.levels[3]
            assert.equal(compiled.stats.classDC.total, 10 + 3 + 2 + compiled.attributes.mod.str)
            assert.ok(compiled.taken.some((t) => t.entry.name === 'Diehard'), 'Diehard do Tough to Kill')
        },
    },
]
