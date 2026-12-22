// Casos que valem para toda classe: talentos gerais, de arquétipo e de ancestralidade, e o catálogo inteiro (ver
// `check-builder-cases.mjs`; só estes: `--class geral`).
import { naturalAttackEntry } from '../../api/_lib/natural-attacks.js'
import { rulesOf } from '../../src/modules/character-builder/engine/feats.ts'
import { featOptions } from '../../src/modules/character-builder/engine/featureChoices.ts'
import { answeredElsewhere, naturalAttack } from '../../src/modules/character-builder/engine/optionChoices.ts'

const v = (value) => ({ value })
const feat = (n) => ({ id: `feat:feat-${n}` })
const taking = async (lab, n, level, choices = {}, { cls = 'Fighter', slot = `class-feat-${level}`, ...extra } = {}) =>
    lab.choose(await lab.blank(cls, level, extra), { [slot]: feat(n), ...Object.fromEntries(Object.entries(choices).map(([k, c]) => [`${slot}/choice:${k}`, v(c)])) })
const child = ({ compiled }, slot, flag) => compiled.featChildren.find((c) => c.key === `${slot}/choice:${flag}`)
const strike = ({ compiled }, name) => compiled.equipment.strikes.find((s) => s.name === name)
const as = async (lab, ancestry, heritage) => ({ origin: { ...(await lab.blank('Fighter')).origin, ancestry: (await lab.find('core/ancestries', ancestry)).id, heritage: (await lab.find('core/heritages', heritage)).id } })
const wholeCatalog = async (lab) => {
    const paths = await lab.entryPaths((p) => p.startsWith('feats/') || p === 'core/heritages')
    return [...new Map((await Promise.all(paths.map((p) => lab.list(p)))).flat().map((e) => [e.id, e])).values()]
}

export default [
    {
        name: 'Toda escolha do catálogo é perguntada, respondida pela regra ou declarada; nenhuma some em silêncio',
        source: 'catálogo inteiro (Player Core pg. 215: a dedicação dá o que o texto manda escolher)',
        async run(lab) {
            const lost = []
            for (const entry of await wholeCatalog(lab)) {
                if (!entry.rules?.some((r) => r.key === 'ChoiceSet' && typeof r.flag !== 'string')) continue
                const asked = featOptions(entry.aon?.id, {}, { get: () => undefined, byName: () => undefined }, 'x')
                const left = rulesOf(entry, 20, { choices: {}, slot: 'x' }).filter((r) => r.key === 'ChoiceSet' && typeof r.flag !== 'string')
                if (!asked && left.some((r) => !answeredElsewhere(entry, r) && !/-origin$|^gleaming|^hands|^titans/.test(r.rollOption ?? ''))) lost.push(`${entry.id} ${entry.name}`)
            }
            lab.assert.deepEqual(lost, [])
        },
    },
    {
        name: 'Escolha de perícia "treinado, ou perito se já era" da Marshal, Captivator e Guerrilla Dedication',
        source: 'Player Core 2 pg. 204; Impossible Magic pg. 92; Battlecry! pg. 60',
        async run(lab) {
            const open = await taking(lab, 6351, 2)
            lab.assert.ok(open.compiled.pending.some((p) => p.key === 'class-feat-2/choice:marshalSkill'))
            lab.assert.deepEqual(child(open, 'class-feat-2', 'marshalSkill').options.map((o) => o.value), ['diplomacy', 'intimidation'])
            const rank = async (n, flag, skill, extra) => (await taking(lab, n, 2, { [flag]: skill }, extra)).compiled.skills.rank[skill]
            lab.assert.equal(await rank(6351, 'marshalSkill', 'intimidation'), 1)
            lab.assert.equal(await rank(9315, 'captivatorSkill', 'deception'), 1)
            lab.assert.equal(await rank(7931, 'skill', 'thievery'), 1)
            const base = await lab.blank('Fighter', 2)
            const trained = await lab.choose(base, { 'class-feat-2': feat(6351), 'class-feat-2/choice:marshalSkill': v('diplomacy'), 'skills-1': { skills: ['skill:diplomacy'] } })
            lab.assert.equal(trained.compiled.skills.rank.diplomacy, 2, 'já treinado vira perito')
        },
    },
    {
        name: 'Red Mantis Assassin treina Stealth e Assassin Lore, sem escolha',
        source: 'Prey for Death pg. 108',
        async run(lab) {
            const h = await taking(lab, 6519, 2)
            lab.assert.equal(h.compiled.skills.rank.stealth, 1)
            lab.assert.ok(h.compiled.skills.lores.some((l) => /assassin/i.test(l.name ?? l.key)))
            lab.assert.ok(!h.compiled.featChildren.some((c) => c.parent === 'class-feat-2'))
        },
    },
    {
        name: 'Terrain Stalker, Natural Senses e Tooth and Claw: outra escolha a cada vez',
        source: 'Player Core pg. 263; Howl of the Wild pp. 25–26',
        async run(lab) {
            const two = await lab.choose(await lab.blank('Fighter', 4), { 'skill-feat-2': feat(5224), 'skill-feat-2/choice:terrainStalker': v('snow'), 'skill-feat-4': feat(5224) })
            lab.assert.deepEqual(child(two, 'skill-feat-4', 'terrainStalker').options.map((o) => o.value), ['rubble', 'underbrush'])
            const beast = await as(lab, 'Awakened Animal', 'Running Animal')
            const senses = await taking(lab, 5302, 1, { naturalSenses: 'scent' }, { slot: 'ancestry-feat-1', ...beast })
            lab.assert.ok(senses.compiled.senses.some((s) => /^Scent 30/.test(s)), senses.compiled.senses.join())
        },
    },
    {
        name: 'Ataque desarmado de talento e herança vira golpe, com escolha, runas das Handwraps e alcance',
        source: 'Player Core 2 pg. 21 (Iruxi Armaments); Player Core pp. 45 e 205; Howl of the Wild pp. 24–26; GM Core pg. 290',
        async run(lab) {
            const goblin = await lab.choose(await lab.blank('Fighter', 1, await as(lab, 'Goblin', 'Razortooth Goblin')), {})
            const jaws = strike(goblin, 'Jaws (Razortooth Goblin)')
            lab.assert.deepEqual([jaws.die, jaws.damageType, jaws.traits], ['d6', 'Piercing', ['Finesse', 'Unarmed']])
            lab.assert.equal(jaws.attack, strike(goblin, 'Fist').attack)
            const witch = await taking(lab, 4995, 2, { witchsArmaments: 'nails' }, { cls: 'Witch' })
            lab.assert.ok(strike(witch, "Nails (Witch's Armaments)"))
            lab.assert.equal(strike(witch, "Jaws (Witch's Armaments)"), undefined)
            const iruxi = await taking(lab, 5633, 1, { iruxiArmaments: 'tail' }, { slot: 'ancestry-feat-1', ...await as(lab, 'Lizardfolk', 'Sandstrider Lizardfolk') })
            lab.assert.ok(strike(iruxi, 'Tail (Iruxi Armaments)'), iruxi.compiled.equipment.strikes.map((s) => s.name).join())
            const beast = await as(lab, 'Awakened Animal', 'Running Animal')
            const animal = await lab.blank('Fighter', 1, beast)
            const key = (await lab.choose(animal, {})).compiled.featChildren.find((c) => c.key.endsWith('/choice:animalAttack')).key
            const claw = await lab.choose(animal, { [key]: v('claw'), 'ancestry-feat-1': feat(5305) })
            lab.assert.equal(strike(claw, 'Claw (Running Animal)').die, 'd4')
            lab.assert.ok(!child(claw, 'ancestry-feat-1', 'toothAndClaw').options.some((o) => o.value === 'claw'))
            lab.assert.ok(claw.sheet.build.weapons.some((w) => w.name === 'Claw (Running Animal)'))
        },
    },
    {
        name: 'Escolha com chave também decide o efeito: deslocamento, resistência e sentido da opção',
        source: 'Guns & Gears (Remastered) pp. 41–42 (Magical Resistance, Arcane Locomotion); Tian Xia Character Guide pg. 38 (Kijimuna Gnome); Draconic Codex pg. 216',
        async run(lab) {
            const auto = await as(lab, 'Automaton', 'Warrior Automaton')
            const swim = await taking(lab, 3105, 13, { speed: 'swim' }, { slot: 'ancestry-feat-13', ...auto })
            lab.assert.deepEqual([swim.compiled.speeds.swim, swim.compiled.speeds.climb], [20, undefined])
            const cold = await taking(lab, 3098, 5, { featMagicalResistance: 'cold' }, { slot: 'ancestry-feat-5', ...auto })
            lab.assert.deepEqual(cold.compiled.resistances, ['cold 5'])
            const gnome = await lab.blank('Fighter', 1, await as(lab, 'Gnome', 'Kijimuna Gnome'))
            const key = (await lab.choose(gnome, {})).compiled.featChildren.find((c) => c.key.endsWith('/choice:kijimunaGnome')).key
            const climber = await lab.choose(gnome, { [key]: v('climb') })
            lab.assert.ok(climber.compiled.taken.some((t) => t.entry.name === 'Combat Climber'))
            lab.assert.equal((await lab.choose(gnome, { [key]: v('swim') })).compiled.speeds.swim, 15)
        },
    },
    {
        name: 'A Ficha conhece os traços de todo ataque desarmado do catálogo (`natural-attacks.js`)',
        source: 'catálogo inteiro (Player Core pg. 277, Unarmed Attacks)',
        async run(lab) {
            const wrong = []
            for (const entry of await wholeCatalog(lab)) {
                if (entry.traits?.some((t) => /^stance$/i.test(t))) continue
                const attacks = (entry.rules ?? []).flatMap((r) => (r.key === 'Strike' ? naturalAttack({ ...r, predicate: undefined }, entry) ?? [] : []))
                for (const a of attacks) {
                    const known = naturalAttackEntry(a.name)
                    // Forma com dois ataques de mesmo nome (Morphic Strike, Werecreature): basta o nome ser conhecido.
                    const twin = attacks.filter((x) => x.name === a.name).length > 1
                    if (!known || (!twin && (known.traits.slice().sort().join() !== a.traits.slice().sort().join() || (known.weaponType === 'ranged') !== !!a.range))) wrong.push(a.name)
                }
            }
            lab.assert.deepEqual(wrong, [])
        },
    },
]
