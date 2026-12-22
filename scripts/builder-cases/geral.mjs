// Casos que valem para toda classe: talentos gerais, de arquétipo e de ancestralidade, e o catálogo inteiro (ver
// `check-builder-cases.mjs`; só estes: `--class geral`).
import { naturalAttackEntry } from '../../api/_lib/natural-attacks.js'
import { backgroundGrants, completeBackground } from '../../src/modules/character-builder/engine/background.ts'
import { backgroundLoreChoice, backgroundSkillOptions } from '../../src/modules/character-builder/engine/skills.ts'
import { rulesOf } from '../../src/modules/character-builder/engine/feats.ts'
import { featOptions } from '../../src/modules/character-builder/engine/featureChoices.ts'
import { answeredElsewhere, naturalAttack } from '../../src/modules/character-builder/engine/optionChoices.ts'

const v = (value) => ({ value })
/** Fighter de 1º nível com o background, e as perícias que o background treinou. */
const born = async (lab, id, choices = {}) => { const base = await lab.blank('Fighter', 1); return lab.choose({ ...base, origin: { ...base.origin, background: `background:background-${id}` } }, choices) }
const trained = (compiled) => Object.entries(compiled.skills.rank).filter(([, r]) => r > 0).map(([s]) => s)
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
    {
        name: 'Background que ensina "A ou B" treina só a escolhida, e o talento segue a escolha',
        source: 'Sky King\'s Tomb Player\'s Guide pg. 12; Hell\'s Destiny Player\'s Guide pg. 8; Kingmaker Adventure Path pg. 12; Tian Xia Character Guide pg. 11',
        async run(lab) {
            const rows = [[389, 'choice:conservator', 'thievery', ['thievery'], 'Assurance'], [389, 'choice:conservator', 'crafting', ['crafting'], 'Quick Repair'],
                [641, 'choice:skill', 'thievery', ['thievery'], 'Dirty Trick'], [338, 'choice:lineage', 'lodovka', ['athletics'], 'Underwater Marauder', 'Fishing'],
                [318, null, 'diplomacy', ['diplomacy'], 'Hobnobber'], [137, null, 'deception', ['deception'], 'Lengthy Diversion'], [479, null, 'society', ['society'], 'Seasoned', 'Cooking']]
            for (const [id, key, value, skills, feat, lore] of rows) {
                const { compiled } = await born(lab, id, key ? { [`awarded:background-${id}/${key}`]: v(value) } : { 'background-skill': { skills: [`skill:${value}`] } })
                const name = `background-${id} ${value}`
                lab.assert.deepEqual(trained(compiled), skills, name)
                lab.assert.deepEqual(compiled.taken.filter((t) => t.entry.type === 'feat' && t.entry.name !== 'Shield Block').map((t) => t.entry.name), [feat], name)
                if (lore) lab.assert.ok(compiled.skills.lores.some((l) => l.name === lore), name)
            }
        },
    },
    {
        name: 'O que o background já escolheu não se pergunta de novo, e a Ficha recebe a perícia do Assurance',
        source: 'Player Core pg. 86 (Farmhand); Rage of Elements pg. 44 (Alloysmith)',
        async run(lab) {
            const farmhand = await born(lab, 422)
            lab.assert.ok(!farmhand.compiled.pending.some((p) => /assurance/.test(p.key)))
            lab.assert.ok(farmhand.sheet.build.feats.some((f) => f[0] === 'Assurance' && f[1] === 'Athletics'))
            lab.assert.ok(!(await born(lab, 376)).compiled.pending.some((p) => /specialtyCrafting/.test(p.key)))
        },
    },
    {
        name: 'Saber à escolha, magia inata, resistência e idioma do background',
        source: 'Player Core pp. 86–87; Rage of Elements pp. 44–45; Secrets of Magic pg. 30; Shades of Blood Player\'s Guide pg. 10; Tian Xia Character Guide pg. 13; Rusthenge pg. 61',
        async run(lab) {
            const guard = await born(lab, 427, { 'awarded:background-427/choice:lore': v('warfare-lore') })
            lab.assert.deepEqual(guard.compiled.skills.lores.map((l) => l.name), ['Warfare'])
            lab.assert.ok((await born(lab, 435)).compiled.pending.some((p) => p.key === 'awarded:background-435/choice:lore'))
            const inborn = ({ compiled }) => compiled.innate.flatMap((c) => c.spells.map((s) => `${c.tradition} ${s.id.replace('spell:spell-', '')}`))
            lab.assert.deepEqual(inborn(await born(lab, 530)), ['arcane 2008'])
            lab.assert.deepEqual(inborn(await born(lab, 384, { 'awarded:background-384/choice:plane': v('fire') })), ['primal 1565'])
            lab.assert.deepEqual(inborn(await born(lab, 490, { 'awarded:background-490/choice:sign': v('the-ogre') })), ['divine 1524'])
            const scarred = await born(lab, 246, { 'awarded:background-246/choice:backgroundEnergyScarred': v('fire') })
            lab.assert.deepEqual(scarred.compiled.resistances, ['fire 1'])
            lab.assert.ok((await born(lab, 404)).compiled.languages.includes('Thassilonian'))
        },
    },
    {
        name: 'Todo background dá talento, escolha, magia ou um aviso do que falta, e nunca treina as opções todas',
        source: 'catálogo inteiro (Player Core pg. 84, Backgrounds)',
        async run(lab) {
            // Reborn Soul (aumentos dos Saberes) e Sword Scion (a espada Aldori) já são calculados fora daqui.
            const wrong = []
            for (const raw of lab.pickerEditions(await lab.list('core/backgrounds'), null)) {
                const b = completeBackground(raw)
                const got = backgroundGrants(b, {}, false)
                const options = (backgroundSkillOptions(b) ?? []).map((o) => o.replace('skill:', ''))
                if (options.some((o) => (b.background?.skills ?? []).includes(o))) wrong.push(`${b.name}: opção entre as fixas`)
                if (!b.background?.feats?.length && !options.length && !got.entry && !got.warnings.length && !['Reborn Soul', 'Sword Scion'].includes(b.name)) wrong.push(`${b.name}: sem nada e sem aviso`)
                if (!(b.background?.skills ?? []).some((s) => /lore/i.test(s)) && (b.unsupported ?? []).some((u) => /\blore\b/i.test(u)) && !backgroundLoreChoice(b)) wrong.push(`${b.name}: Saber só em aviso`)
            }
            lab.assert.deepEqual(wrong, [])
        },
    },
    {
        name: 'Talento de arquétipo que sobe proficiência, PV e resistência só no texto da AON',
        source: 'Player Core pg. 219 (Diverse Weapon Expert); Core Rulebook pg. 223 (Diverse Armor Expert); Book of the Dead pg. 47 (Ghostly Resistance)',
        async run(lab) {
            for (const n of [5086, 714]) {
                const { attacks } = (await taking(lab, n, 12, {}, { cls: 'Wizard' })).compiled.proficiency
                lab.assert.deepEqual([attacks.simple, attacks.martial, attacks.advanced], [2, 2, 1], `feat-${n}`)
            }
            const { defenses } = (await taking(lab, 693, 14, {}, { cls: 'Wizard' })).compiled.proficiency
            lab.assert.deepEqual(['light', 'medium', 'heavy', 'unarmored'].map((k) => defenses[k]), [2, 2, 2, 2])
            for (const [level, value] of [[4, 1], [10, 2], [16, 3]]) {
                const plain = await lab.choose(await lab.blank('Fighter', level), {})
                const ghost = await taking(lab, 3498, level)
                lab.assert.equal(ghost.compiled.stats.hp.total, plain.compiled.stats.hp.total - level)
                lab.assert.deepEqual(ghost.compiled.resistances, [`all damage ${value}`])
            }
        },
    },
    {
        name: 'O teto dos "Advanced …" é a metade do nível em que o talento foi pego, não do nível atual',
        source: 'Player Core pg. 219 (Advanced Maneuver); Player Core pg. 440 (Retraining)',
        async run(lab) {
            const offered = async (level) => {
                const { compiled } = await lab.choose(await lab.blank('Wizard', level), { 'class-feat-6': feat(5085) })
                const set = compiled.featChildren.find((c) => c.key === 'class-feat-6/choice:advancedFeat')
                lab.assert.ok(set, 'Advanced Maneuver pede o talento')
                return JSON.stringify(set.filter ?? set.query ?? set)
            }
            lab.assert.equal(await offered(20), await offered(6))
        },
    },
    {
        name: 'Aumento de perícia depois de um talento que já dá perito não se perde',
        source: 'Player Core pg. 29 (Skill Increases); Player Core pg. 43 (Skilled Human); Player Core 2 pg. 208 (Medic Dedication)',
        async run(lab) {
            const up = (skill) => ({ skills: [`skill:${skill}`] })
            const medic = async (level, choices) => (await lab.choose(await lab.blank('Fighter', level), { 'class-feat-2': feat(6373), ...choices })).compiled
            lab.assert.equal((await medic(7, { 'skill-increase-7': up('medicine') })).skills.rank.medicine, 3)
            const third = await medic(3, { 'skill-increase-3': up('medicine') })
            lab.assert.ok(third.warnings.some((w) => w.code === 'SKILL_RANK_CAP' && w.ref === 'skill-increase-3'), 'perito no 3º já está no teto')
            const human = await as(lab, 'Human', 'Skilled Human')
            const skilled = await lab.choose(await lab.blank('Fighter', 7, human), { 'heritage/choice:skill': v('medicine'), 'skill-increase-7': up('medicine') })
            lab.assert.equal(skilled.compiled.skills.rank.medicine, 3)
        },
    },
    {
        name: 'Toughness e Canny Acumen não avisam que ficaram fora da conta',
        source: 'Player Core pp. 253 e 263',
        async run(lab) {
            for (const n of [5227, 5130]) {
                const { compiled } = await taking(lab, n, 3, {}, { slot: 'general-feat-3' })
                lab.assert.deepEqual(compiled.warnings.filter((w) => w.ref === 'general-feat-3' && /não soma nos números/.test(w.message)), [], `feat-${n}`)
            }
        },
    },
]
