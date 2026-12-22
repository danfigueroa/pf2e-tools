// Casos de regressão do Fighter no Criador (ver `check-builder-cases.mjs`).
import { slugOf } from '../builder-autofill.mjs'

export const plan = { attrs: ['str', 'dex', 'con', 'wis'] }

const FEATS = 'feats/class/fighter'
const strike = (r, name) => r.compiled.equipment.strikes.find((s) => s.key === slugOf(name))
/** Inventário com as armas pelo nome; a chave é o slug dele. */
const armed = async (lab, names) => Promise.all(names.map(async (n) => ({ key: slugOf(n), item: (await lab.find('items/weapons', n)).id, qty: 1, acquired: 'given' })))
const group = (value, level = 5) => ({ [`class-choice:weapon-group-${level}`]: { value } })
const feat = async (lab, name) => ({ id: (await lab.find(FEATS, name)).id })
const failed = (compiled, slot) => compiled.taken.find((t) => t.slot === slot)?.prereq.result

export default [
    {
        name: 'Arma à distância de arremesso (Javelin) ataca com DES e soma a FOR no dano; a adaga segue no corpo a corpo',
        source: 'Player Core pg. 275 (Attack Rolls, Damage Rolls) e 283 (Thrown)',
        async run(lab) {
            const { assert, full, compile } = lab
            const { state, compiled } = full.levels[1]
            const { str, dex } = compiled.attributes.mod
            assert.notEqual(str, dex, 'o caso precisa de FOR e DES diferentes')
            const r = await compile({ ...state, inventory: await armed(lab, ['Javelin', 'Dagger', 'Trident']) })
            assert.equal(strike(r, 'Javelin').attack, 1 + 4 + dex, 'ataque do Javelin')
            assert.equal(strike(r, 'Javelin').damageBonus, str, 'dano do Javelin')
            assert.equal(strike(r, 'Dagger').attack, 1 + 4 + Math.max(str, dex), 'ataque da Dagger')
            assert.equal(strike(r, 'Trident').attack, 1 + 4 + str, 'ataque do Trident')
        },
    },
    {
        name: 'Fighter Weapon Mastery: mestre só no grupo escolhido, especialista nas avançadas dele, e a vaga fica pendente sem escolha',
        source: 'Player Core pg. 136 (Fighter Weapon Mastery, Weapon Specialization)',
        async run(lab) {
            const { assert, full, compile } = lab
            const { state } = full.levels[7]
            const inventory = await armed(lab, ['Longsword', 'Battle Axe', 'Dwarven Waraxe'])
            // Sem o Advanced Weapon Training que o preenchimento automático escolhe no 6º.
            const base = { ...state.choices, 'class-feat-6': await feat(lab, 'Shatter Defenses') }
            const r = await compile({ ...state, inventory, choices: { ...base, ...group('axe') } })
            const { str } = r.compiled.attributes.mod
            assert.deepEqual(['Longsword', 'Battle Axe', 'Dwarven Waraxe'].map((k) => strike(r, k).attack - 7 - str), [4, 6, 4], 'ataque por grupo')
            assert.deepEqual(['Longsword', 'Battle Axe', 'Dwarven Waraxe'].map((k) => strike(r, k).damageBonus - str), [2, 3, 2], 'especialização por grupo')
            const { 'class-choice:weapon-group-5': _drop, ...open } = base
            assert.ok((await compile({ ...state, choices: open })).compiled.pending.some((p) => p.key === 'class-choice:weapon-group-5'), 'grupo sem escolha não ficou pendente')
        },
    },
    {
        name: 'Weapon Legend e Versatile Legend: lendário no grupo do 13º, mestre no resto, e lendário em tudo no 19º',
        source: 'Player Core pg. 136 (Weapon Legend, Versatile Legend)',
        async run(lab) {
            const { assert, full, compile } = lab
            const ranks = async (level) => {
                const { state } = full.levels[level]
                const r = await compile({ ...state, inventory: await armed(lab, ['Longsword', 'Battle Axe', 'Longbow', 'Dwarven Waraxe']),
                    choices: { ...state.choices, 'class-feat-6': await feat(lab, 'Shatter Defenses'), ...group('sword'), ...group('axe', 13) } })
                const { str, dex } = r.compiled.attributes.mod
                return ['Longsword', 'Battle Axe', 'Longbow', 'Dwarven Waraxe'].map((k) => (strike(r, k).attack - level - (k === 'Longbow' ? dex : str)) / 2)
            }
            assert.deepEqual(await ranks(13), [3, 4, 3, 3])
            assert.deepEqual(await ranks(19), [4, 4, 4, 3])
        },
    },
    {
        name: 'O grupo de arma escolhido chega à ficha publicada',
        source: 'Player Core pg. 136 (a especialização crítica depende do grupo)',
        async run({ assert, full, choose }) {
            const { sheet } = await choose(full.levels[5].state, group('brawling'))
            assert.ok(sheet.build.specials.includes('Brawling'), JSON.stringify(sheet.build.specials))
        },
    },
    {
        name: 'Advanced Weapon Training pede o grupo e trata a arma avançada dele como marcial',
        source: 'Player Core pg. 144 (Advanced Weapon Training)',
        async run(lab) {
            const { assert, full, compile } = lab
            const { state } = full.levels[6]
            const { 'class-feat-6/choice:group': _drop, ...rest } = state.choices
            const base = { ...state, inventory: await armed(lab, ['Dwarven Waraxe']), choices: { ...rest, 'class-feat-6': await feat(lab, 'Advanced Weapon Training') } }
            assert.ok((await compile(base)).compiled.featChildren.some((c) => c.key === 'class-feat-6/choice:group' && c.options.length === 17), 'o talento não pediu o grupo')
            const rank = async (mastery, training) => {
                const r = await compile({ ...base, choices: { ...base.choices, ...group(mastery), 'class-feat-6/choice:group': { value: training } } })
                return (strike(r, 'Dwarven Waraxe').attack - 6 - r.compiled.attributes.mod.str) / 2
            }
            assert.equal(await rank('sword', 'sword'), 1, 'machado avançado sem treino no grupo: treinado')
            assert.equal(await rank('sword', 'axe'), 2, 'como marcial: especialista')
            assert.equal(await rank('axe', 'axe'), 3, 'como marcial do grupo da maestria: mestre')
        },
    },
    {
        name: 'Combat Flexibility só aceita talento de Fighter até o 8º; Improved, até o 14º',
        source: 'Player Core pg. 136 (Combat Flexibility, Improved Flexibility)',
        async run(lab) {
            const { assert, full, choose, find } = lab
            const { state, compiled } = full.levels[15]
            assert.deepEqual(compiled.featSlots.filter((s) => s.key.startsWith('flexibility')).map((s) => [s.level, s.maxLevel, s.trait]), [[9, 8, 'fighter'], [15, 14, 'fighter']])
            const wrong = (await choose(state, { 'flexibility-feat-9': { id: (await find('feats/archetype/archer', 'Archer Dedication')).id } })).compiled
            assert.ok(wrong.warnings.some((w) => w.code === 'WRONG_SLOT' && w.ref === 'flexibility-feat-9'), 'dedicação aceita como talento de Fighter')
            const high = (await choose(state, { 'flexibility-feat-9': await feat(lab, 'Certain Strike') })).compiled
            assert.ok(high.warnings.some((w) => w.code === 'LEVEL_TOO_LOW' && w.ref === 'flexibility-feat-9'), 'talento de 10º na vaga de 8º')
        },
    },
    {
        name: 'Combat Flexibility se escolhe a cada dia: vale o pré-requisito que o personagem tem hoje, e o primeiro talento serve ao segundo',
        source: 'Player Core pg. 136 (Combat Flexibility, Improved Flexibility)',
        async run(lab) {
            const { assert, full, choose, find } = lab
            const riposte = await find(FEATS, 'Dueling Riposte')
            const parry = await feat(lab, 'Dueling Parry (Fighter)')
            const later = (await choose(full.levels[12].state, { 'class-feat-10': parry, 'flexibility-feat-9': { id: riposte.id } })).compiled
            assert.equal(failed(later, 'flexibility-feat-9'), 'ok', 'Dueling Parry do 10º não contou')
            const open = (await choose(full.levels[12].state, { 'class-feat-10': parry })).compiled
            assert.equal(open.featEligibility('flexibility-feat-9', 9, riposte).result, 'ok', 'o seletor reprova')
            assert.equal(failed((await choose(full.levels[12].state, { 'flexibility-feat-9': { id: riposte.id } })).compiled, 'flexibility-feat-9'), 'fail', 'sem Dueling Parry tem de reprovar')
            const both = (await choose(full.levels[15].state, { 'flexibility-feat-9': parry, 'flexibility-feat-15': { id: riposte.id } })).compiled
            assert.equal(failed(both, 'flexibility-feat-15'), 'ok', 'o primeiro talento não serviu ao segundo')
        },
    },
    {
        name: 'Ultimate Flexibility abre a terceira vaga, até o 18º',
        source: 'Player Core pg. 151 (Ultimate Flexibility)',
        async run(lab) {
            const { assert, full, choose } = lab
            const state = full.levels[20].state
            assert.ok(!(await choose(state, { 'class-feat-20': await feat(lab, 'Boundless Reprisals') })).compiled.featSlots.some((s) => s.key === 'flexibility-feat-20'), 'vaga sem o talento')
            const r = await choose(state, { 'class-feat-20': await feat(lab, 'Ultimate Flexibility'), 'flexibility-feat-20': await feat(lab, 'Savage Critical') })
            assert.equal(r.compiled.featSlots.find((s) => s.key === 'flexibility-feat-20')?.maxLevel, 18)
            assert.ok(r.sheet.build.feats.some((f) => f[0] === 'Savage Critical'), 'o terceiro talento não chegou à ficha')
        },
    },
    {
        name: 'Master of Many Styles cobra do Fighter só a Opening Stance',
        source: 'Player Core pg. 150 (Master of Many Styles)',
        async run(lab) {
            const { assert, full, choose } = lab
            const { state } = full.levels[16]
            const style = { 'class-feat-16': await feat(lab, 'Master of Many Styles') }
            assert.equal(failed((await choose(state, { ...style, 'class-feat-14': await feat(lab, 'Opening Stance (Fighter)') })).compiled, 'class-feat-16'), 'ok')
            assert.equal(failed((await choose(state, { ...style, 'class-feat-14': await feat(lab, 'Whirlwind Strike') })).compiled, 'class-feat-16'), 'fail')
        },
    },
    {
        name: 'Reactive Strike vale como o Attack of Opportunity que o talento legado pede',
        source: 'Character Guide pg. 90 (Impassable Wall Stance); Player Core pg. 136 (Reactive Strike)',
        async run(lab) {
            const { compiled } = await lab.choose(lab.full.levels[8].state, { 'class-feat-8': await feat(lab, 'Impassable Wall Stance') })
            lab.assert.equal(failed(compiled, 'class-feat-8'), 'ok')
        },
    },
    {
        name: 'Pain Tolerance dá resistência mental igual a metade do nível',
        source: 'Pathfinder #178: Punks in a Powderkeg pg. 79 (Pain Tolerance)',
        async run(lab) {
            const { sheet } = await lab.choose(lab.full.levels[9].state, { 'class-feat-6': await feat(lab, 'Pain Tolerance') })
            lab.assert.ok(sheet.build.resistances.includes('mental 4'), JSON.stringify(sheet.build.resistances))
        },
    },
    {
        name: 'Handwraps of Mighty Blows (+1 striking) já traz as runas no golpe desarmado',
        source: 'GM Core pg. 290 (Handwraps of Mighty Blows)',
        async run(lab) {
            const { assert, full, compile, find } = lab
            const wraps = await find('items/worn', 'Handwraps of Mighty Blows (+1 striking)')
            const r = await compile({ ...full.levels[4].state, inventory: [{ key: 'wraps', item: wraps.id, qty: 1, invested: true, acquired: 'given' }] })
            assert.equal(strike(r, 'wraps').attack, strike(r, 'fist').attack + 1, 'potência +1')
            assert.equal(strike(r, 'wraps').dice, 2, 'striking: dois dados')
        },
    },
    {
        name: 'Atributo-chave FOR ou DES: o escolhido recebe o aumento e forma a CD de classe',
        source: 'Player Core pg. 136 (Key Attribute; Fighter Expertise; Versatile Legend)',
        async run({ assert, full, compile }) {
            for (const key of ['str', 'dex']) {
                const { state } = full.levels[1]
                const { compiled, sheet } = await compile({ ...state, class: { ...state.class, keyAttribute: key } })
                assert.equal(compiled.keyAttribute, key)
                assert.deepEqual(compiled.attributes.breakdown.classBoosts, [key])
                assert.equal(compiled.stats.classDC.total, 10 + 1 + 2 + compiled.attributes.mod[key])
                assert.equal(sheet.build.keyability, key)
            }
        },
    },
]
