// Casos de regressão do Summoner no Criador (ver `check-builder-cases.mjs`).
export const plan = { subclass: { eidolon: 'Beast' } }

const feat = (n) => ({ id: `feat:feat-${n}` })
const value = (v) => ({ value: v })
const EIDOLON = { Elemental: 12, Swarm: 13, Aberrant: 14, Angel: 15, 'Anger Phantom': 16, Beast: 17, Construct: 18, Demon: 19,
    'Devotion Phantom': 20, Dragon: 21, Fey: 22, Ooze: 23, Plant: 24, Psychopomp: 25, Undead: 26 }
const OPTIONS = { form: value('str'), primary: value('trip'), 'primary-damage': value('slashing'), 'secondary-damage': value('piercing') }

/** Summoner com o eidolon escolhido e o companheiro configurado. */
const summoner = async ({ blank, choose }, level, type, choices = {}, options = {}, extra = {}) => choose(
    await blank('Summoner', level, { companions: [{ key: 'companion:eidolon', kind: 'eidolon', name: 'Eidolon', choices: { ...OPTIONS, ...options } }], ...extra }),
    { 'class-choice:eidolon': { id: `eidolon:eidolon-${EIDOLON[type]}` }, ...choices })
const archetype = (n) => ({ ...feat(n), qualifier: 'archetype:summoner' })
/** Fighter de Carisma +2 com a Summoner Dedication e o eidolon configurado. */
const bonded = async ({ blank, choose }, level, type, choices = {}) => choose(
    await blank('Fighter', level, { companions: [{ key: 'companion:eidolon', kind: 'eidolon', name: 'Eidolon', choices: OPTIONS }] }),
    { 'boosts-ancestry': { boosts: ['cha', 'str'] }, 'boosts-1': { boosts: ['cha', 'str', 'con', 'wis'] },
        'class-feat-2': archetype(9307), 'class-feat-2/choice:eidolon': { id: `eidolon:eidolon-${EIDOLON[type]}` }, ...choices })
const special = (compiled) => compiled.companionRequirements.find((r) => r.kind === 'eidolon')?.special
const names = (compiled) => compiled.taken.map((t) => t.entry.name)
const result = (compiled, id) => compiled.taken.find((t) => t.entry.id === `feat:feat-${id}`)?.prereq.result
const about = (compiled, text) => compiled.warnings.filter((w) => w.message.includes(text))
const pends = (compiled, key) => compiled.pending.some((p) => p.key === key)

export default [
    {
        name: 'Tradição e perícias vêm do tipo do eidolon, sem perguntar a tradição',
        source: 'Impossible Magic pp. 70–77; Rage of Elements pg. 38 (Elemental); Battlecry! pg. 72 (Swarm)',
        async run(lab) {
            const rows = { Elemental: ['primal', 'nature', 'survival'], Swarm: ['primal', 'nature', 'survival'], Aberrant: ['occult', 'athletics', 'occultism'],
                Angel: ['divine', 'diplomacy', 'religion'], 'Anger Phantom': ['occult', 'intimidation', 'occultism'], Beast: ['primal', 'intimidation', 'nature'],
                Construct: ['arcane', 'arcana', 'crafting'], Demon: ['divine', 'intimidation', 'religion'], 'Devotion Phantom': ['occult', 'medicine', 'occultism'],
                Fey: ['primal', 'deception', 'nature'], Ooze: ['arcane', 'arcana', 'athletics'], Plant: ['primal', 'nature', 'survival'],
                Psychopomp: ['divine', 'intimidation', 'religion'], Undead: ['divine', 'intimidation', 'religion'] }
            for (const [type, [tradition, ...skills]] of Object.entries(rows)) {
                const { compiled } = await summoner(lab, 1, type)
                lab.assert.equal(compiled.casters[0].tradition, tradition, type)
                lab.assert.ok(!pends(compiled, 'spell-tradition'), `${type}: ainda pergunta a tradição`)
                for (const s of skills) lab.assert.ok(compiled.skills.rank[s] >= 1, `${type}: sem treino em ${s}`)
            }
        },
    },
    {
        name: 'Atributos do eidolon: +4 e +2 com os do tipo; Elemental e Swarm seguem o conjunto do livro deles',
        source: 'Impossible Magic pp. 69 e 73; Rage of Elements pg. 38; Battlecry! pg. 72',
        async run(lab) {
            const rows = [['Beast', 'str', [4, 2, 3, -1, 1, 0]], ['Beast', 'dex', [2, 4, 3, -1, 1, 0]], ['Elemental', 'str', [4, 2, 3, -1, 1, 0]],
                ['Elemental', 'dex', [1, 4, 3, 0, 1, 0]], ['Swarm', 'str', [4, 2, 3, 0, 0, 0]], ['Swarm', 'dex', [2, 4, 3, 0, 1, -1]]]
            for (const [type, form, want] of rows) {
                const block = special((await summoner(lab, 1, type, {}, { form: value(form), element: value('air') })).compiled).block
                lab.assert.deepEqual(Object.values(block.abilities), want, `${type} ${form}`)
                lab.assert.equal(block.ac, 10 + 3 + (form === 'str' ? 2 + 2 : 4 + 1), `CA do ${type} ${form}`)
            }
        },
    },
    {
        name: 'O idioma do eidolon entra na ficha; fantasma e construto abrem uma vaga de idioma comum; a Ooze não fala',
        source: 'Impossible Magic pp. 69–77; Rage of Elements pg. 38; Battlecry! pg. 72',
        async run(lab) {
            const missing = (c) => c.pending.find((p) => p.key === 'languages')?.missing ?? 0
            const ooze = (await summoner(lab, 1, 'Ooze')).compiled
            for (const [type, language] of Object.entries({ Beast: 'Fey', Aberrant: 'Aklo', Angel: 'Empyrean', Demon: 'Chthonian', Dragon: 'Draconic', Plant: 'Muan', Psychopomp: 'Requian', Undead: 'Necril' })) {
                const { compiled } = await summoner(lab, 1, type)
                lab.assert.ok(compiled.languages.includes(language), `${type}: faltou ${language}`)
                lab.assert.equal(missing(compiled), missing(ooze), `${type}: o idioma gastou vaga`)
            }
            lab.assert.ok((await summoner(lab, 1, 'Elemental', {}, { element: value('fire') })).compiled.languages.includes('Pyric'))
            for (const type of ['Construct', 'Anger Phantom', 'Devotion Phantom']) lab.assert.equal(missing((await summoner(lab, 1, type)).compiled), missing(ooze) + 1, type)
        },
    },
    {
        name: 'Tradição do Dragon e dano do Ranged Combatant são perguntados uma vez só, no eidolon, e a resposta antiga continua valendo',
        source: 'Impossible Magic pp. 75 (Dragon) e 79 (Ranged Combatant)',
        async run(lab) {
            const open = (await summoner(lab, 1, 'Dragon')).compiled
            lab.assert.ok(!pends(open, 'spell-tradition'), 'a aba Magias ainda pergunta')
            lab.assert.ok(pends(open, 'companion:eidolon/tradition'))
            const own = (await summoner(lab, 1, 'Dragon', {}, { tradition: value('occult') })).compiled
            lab.assert.equal(own.casters[0].tradition, 'occult')
            lab.assert.equal(own.skills.rank.occultism, 1)
            const old = (await summoner(lab, 1, 'Dragon', { 'spell-tradition': value('divine') })).compiled
            lab.assert.equal(old.casters[0].tradition, 'divine')
            lab.assert.ok(!pends(old, 'companion:eidolon/tradition') && old.skills.rank.religion === 1, 'a resposta antiga se perdeu')
            const RANGED = 'class-feat-2/choice:rangedCombatant'
            const ranged = (await summoner(lab, 2, 'Beast', { 'class-feat-2': feat(9232) })).compiled
            lab.assert.ok(!pends(ranged, RANGED) && pends(ranged, 'companion:eidolon/ranged-damage'), 'o dano é pedido duas vezes')
            const saved = (await summoner(lab, 2, 'Beast', { 'class-feat-2': feat(9232), [RANGED]: value('spirit') })).compiled
            lab.assert.ok(special(saved).block.strikes.at(-1).damage.endsWith('spirit'), 'o dano antigo se perdeu')
            lab.assert.ok(!saved.warnings.some((w) => w.code === 'ORPHAN_CHOICE'), 'a escolha antiga virou perdida')
        },
    },
    {
        name: 'O eidolon homônimo de uma linhagem não herda os efeitos dela nem avisa que faltou somá-los',
        source: 'Impossible Magic pp. 70, 75 e 77 (Aberrant, Fey, Psychopomp e Undead)',
        async run(lab) {
            for (const type of ['Aberrant', 'Fey', 'Psychopomp', 'Undead']) {
                const { compiled } = await summoner(lab, 1, type)
                lab.assert.deepEqual(about(compiled, type).map((w) => w.message), [], type)
            }
        },
    },
    {
        name: 'O bloco do eidolon mostra resistências, fraquezas, sentidos e alcance dos talentos e do tipo',
        source: 'Impossible Magic pp. 76 (Ooze), 78, 80, 82 e 84; Rage of Elements pg. 38; Battlecry! pg. 72',
        async run(lab) {
            const block = async (level, type, choices, options) => special((await summoner(lab, level, type, choices, options)).compiled).block
            const heart = { 'evolution-feat-1': feat(9223), 'class-feat-4': feat(9237) }
            const energy = { 'energy-heart-attack': value('primary'), 'energy-heart-type': value('acid'), 'dual-energy-heart-type': value('cold') }
            lab.assert.ok((await block(7, 'Beast', heart, energy)).features.includes('Resistances: acid 3, cold 3.'))
            const full = await block(17, 'Beast', { ...heart, 'class-feat-8': feat(9253), 'class-feat-10': feat(9254), 'class-feat-12': feat(9270), 'class-feat-14': feat(9273) }, energy)
            for (const line of ['Resistances: acid 17, cold 17, physical 6.', 'Reach 15 feet.']) lab.assert.ok(full.features.includes(line), `faltou "${line}" em ${full.features}`)
            lab.assert.equal(full.size, 'huge')
            lab.assert.ok((await block(1, 'Ooze')).features.includes('Resistances: acid 1, critical hits 1, precision 1.'))
            const fire = (await block(9, 'Elemental', {}, { element: value('fire') })).features
            for (const line of ['Resistances: fire 4.', 'Weaknesses: cold 4, water 4.']) lab.assert.ok(fire.includes(line), line)
            lab.assert.ok((await block(5, 'Swarm')).features.includes('Weaknesses: area damage 5.'))
            const senses = (await block(1, 'Beast', { 'evolution-feat-1': feat(9224) })).senses
            lab.assert.deepEqual(senses, ['low-light vision', 'darkvision', 'Scent (imprecise) 30 feet'])
        },
    },
    {
        name: "Dragon Breath pede a área e o dano da tradição e sobe 1d6 a cada dois níveis; Eidolon's Wrath pede o dano",
        source: 'Impossible Magic pp. 75 (Dragon Breath) e 81 (Eidolon’s Wrath)',
        async run(lab) {
            const BREATH = { tradition: value('divine'), 'dragon-breath-area': value('cone'), 'dragon-breath-damage': value('spirit') }
            const { compiled } = await summoner(lab, 6, 'Dragon', { 'class-feat-6': feat(9246) }, BREATH)
            lab.assert.ok(special(compiled).block.features.includes('Dragon Breath: 3d6 spirit in a 30-foot cone, basic Reflex; recharges in 1d4 rounds.'))
            lab.assert.ok(pends(compiled, 'companion:eidolon/eidolons-wrath-damage'))
            const primal = (await summoner(lab, 1, 'Dragon', {}, { ...BREATH, tradition: value('primal') })).compiled
            lab.assert.ok(pends(primal, 'companion:eidolon/dragon-breath-damage'), 'espírito é só da tradição divina')
        },
    },
    {
        name: 'Dual Studies treina uma perícia em cada um, sobe as duas a expert no 7º e não as compartilha',
        source: 'Impossible Magic pg. 78 (Dual Studies)',
        async run(lab) {
            const studies = { 'class-feat-2': feat(9222) }
            const open = (await summoner(lab, 2, 'Beast', studies)).compiled
            lab.assert.ok(pends(open, 'class-feat-2/choice:skill'), 'não pede a perícia do invocador')
            lab.assert.ok(pends(open, 'companion:eidolon/dual-studies-skill'), 'não pede a perícia do eidolon')
            for (const [level, rank] of [[6, 1], [7, 2]]) {
                const { compiled } = await summoner(lab, level, 'Beast', { ...studies, 'class-feat-2/choice:skill': value('society') }, { 'dual-studies-skill': value('stealth') })
                lab.assert.equal(compiled.skills.rank.society, rank)
                lab.assert.equal(compiled.skills.rank.stealth, 0)
                const { skills } = special(compiled).block
                lab.assert.equal(skills.stealth, 2 + level + 2 * rank, 'perícia do eidolon')
                lab.assert.equal(skills.society, -1, 'a perícia do invocador passou ao eidolon')
            }
        },
    },
    {
        name: 'Construct ganha um talento de evolução no 7º e outro no 17º; os outros eidolons, não',
        source: 'Impossible Magic pg. 73 (Reconfigured Evolution e Ultimate Reconfiguration)',
        async run(lab) {
            const slots = async (type, level) => (await summoner(lab, level, type)).compiled.featSlots.filter((s) => /^evolution-/.test(s.key) && s.level <= level).map((s) => `${s.level}:${s.maxLevel}`)
            lab.assert.deepEqual(await slots('Construct', 6), ['1:1'])
            lab.assert.deepEqual(await slots('Construct', 17), ['1:1', '7:6', '17:16'])
            lab.assert.deepEqual(await slots('Beast', 17), ['1:1'])
            const { compiled } = await summoner(lab, 7, 'Construct', { 'evolution-feat-7': feat(9246) })
            lab.assert.ok(compiled.focus.spells.some((s) => /eidolon.s wrath/i.test(s.name)), "Eidolon's Wrath não deu a magia")
            lab.assert.equal(about((await summoner(lab, 7, 'Construct', { 'evolution-feat-7': feat(9254) })).compiled, 'Hulking Size').length, 1, 'talento de 8º nível passou')
        },
    },
    {
        name: 'Fey dá Magical Understudy no 1º e Magical Adept no 7º, e abre ao repertório as magias arcanas de ilusão e mentais',
        source: 'Impossible Magic pg. 75 (Fey Gift Spells e Fey Mischief)',
        async run(lab) {
            lab.assert.ok(names((await summoner(lab, 1, 'Fey')).compiled).includes('Magical Understudy'))
            lab.assert.ok(!names((await summoner(lab, 6, 'Fey')).compiled).includes('Magical Adept'))
            lab.assert.ok(names((await summoner(lab, 7, 'Fey')).compiled).includes('Magical Adept'))
            // Befuddle é arcana e mental; Anticipate Peril é arcana sem os traços.
            const learned = { spellcasting: { class: { repertoire: { 1: ['spell:spell-2344', 'spell:spell-2343'] } } } }
            const outside = async (type) => (await summoner(lab, 1, type, {}, {}, learned)).compiled.warnings.filter((w) => w.code === 'SPELL_TRADITION').map((w) => w.message.split(' ')[0])
            lab.assert.deepEqual(await outside('Fey'), ['Anticipate'])
            lab.assert.deepEqual(await outside('Beast'), ['Befuddle', 'Anticipate'])
        },
    },
    {
        name: 'Phase Out e Weighty Impact olham o eidolon: só fantasma, e só com ataque de Shove ou Trip',
        source: 'Impossible Magic pp. 81 (Phase Out) e 83 (Weighty Impact)',
        async run(lab) {
            const out = async (type) => result((await summoner(lab, 6, type, { 'class-feat-6': feat(9249) })).compiled, 9249)
            lab.assert.deepEqual([await out('Anger Phantom'), await out('Beast')], ['ok', 'fail'])
            const impact = async (profile, choices, options) => result((await summoner(lab, 10, 'Beast', { 'class-feat-10': feat(9264), ...choices }, { primary: value(profile), ...options })).compiled, 9264)
            lab.assert.deepEqual([await impact('trip'), await impact('fatal')], ['ok', 'fail'])
            lab.assert.equal(await impact('fatal', { 'evolution-feat-1': feat(9221) }, { 'advanced-weaponry-attack': value('secondary'), 'advanced-weaponry-trait': value('shove') }), 'ok', 'Advanced Weaponry')
        },
    },
    {
        name: 'Talento sem efeito calculado avisa o que anotar (Eternal Boost, Master Summoner, Skilled Partner)',
        source: 'Impossible Magic pp. 81 e 85',
        async run(lab) {
            for (const [level, id, name] of [[4, 9241, 'Skilled Partner'], [6, 9247, 'Master Summoner'], [20, 9281, 'Eternal Boost']]) {
                const { compiled } = await summoner(lab, level, 'Beast', { [`class-feat-${level}`]: feat(id) })
                lab.assert.ok(about(compiled, name).some((w) => w.code === 'UNSUPPORTED_EFFECT'), `${name}: sem aviso`)
            }
        },
    },
    {
        name: 'Summoner Dedication dá um eidolon reduzido, as perícias dele com troca e as graduações do personagem',
        source: 'Impossible Magic pg. 91 (Summoner Dedication, Initial Eidolon Ability, Expert Combat Eidolon e Basic Synergy)',
        async run(lab) {
            const open = (await bonded(lab, 2, 'Beast', { 'class-feat-2/choice:eidolon': undefined })).compiled
            lab.assert.ok(pends(open, 'class-feat-2/choice:eidolon'), 'não pede o eidolon')
            const { compiled } = await bonded(lab, 4, 'Beast')
            const { block } = special(compiled)
            lab.assert.deepEqual(Object.values(block.abilities), [3, 2, 3, -1, 1, 0])
            lab.assert.deepEqual([block.ac, block.strikes[0].attack, block.fortitude, block.features.length], [20, 9, 4 + 4 + 3, 0])
            lab.assert.ok(compiled.skills.rank.intimidation >= 1 && compiled.skills.rank.nature >= 1, 'sem as perícias do eidolon')
            lab.assert.ok(compiled.languages.includes('Fey'))
// O Farmhand já treina Athletics, perícia do Aberrant: a troca abre.
            lab.assert.ok(pends((await bonded(lab, 2, 'Aberrant')).compiled, 'class-feat-2/choice:eidolon/choice:swap-athletics'), 'perícia repetida sem troca')
            const more = (await bonded(lab, 12, 'Beast', { 'class-feat-4': archetype(9310), 'class-feat-12': archetype(9312) })).compiled
            lab.assert.deepEqual(special(more).block.features, ['Beast’s Charge'], 'só a habilidade inicial')
            lab.assert.equal(special(more).block.strikes[0].attack, 2 * 2 + 12 + 4, 'expert no ataque')
            lab.assert.ok(names((await bonded(lab, 4, 'Fey', { 'class-feat-4': archetype(9310) })).compiled).includes('Magical Understudy'))
            const EXPANDED = { 'class-feat-4': archetype(9309), 'class-feat-4/choice:basicSynergy': feat(9224) }
            lab.assert.ok(special((await bonded(lab, 4, 'Beast', EXPANDED)).compiled).block.senses.includes('darkvision'))
            const tandem = (await lab.list('feats/class/summoner')).find((e) => e.remaster && e.level <= 4 && e.traits.includes('Tandem'))
            const { compiled: synergy } = await bonded(lab, 8, 'Beast', { ...EXPANDED, 'class-feat-8': archetype(9311), 'class-feat-8/choice:advancedFeat': { id: tandem.id } })
            lab.assert.ok(about(synergy, tandem.name).some((w) => w.code === 'WRONG_SLOT'), `${tandem.name}: tandem sem aviso`)
        },
    },
    {
        name: 'Basic, Expert e Master Summoner Spellcasting conjuram por Carisma na tradição do eidolon, e pedem a perícia dela',
        source: 'Impossible Magic pg. 91 (Basic, Expert e Master Summoner Spellcasting)',
        async run(lab) {
            lab.assert.ok(!(await bonded(lab, 2, 'Beast')).compiled.casters.length, 'a dedicação não conjura')
            for (const [type, tradition, skill] of [['Beast', 'primal', 'nature'], ['Aberrant', 'occult', 'occultism']]) {
                const { compiled } = await bonded(lab, 6, type, { 'class-feat-4': archetype(9308) })
                const [caster] = compiled.casters
                lab.assert.deepEqual([caster.tradition, caster.type, caster.attribute, caster.perDay.slice(0, 4), caster.known?.kind], [tradition, 'spontaneous', 'cha', [2, 1, 1, 0], 'repertoire'])
                const raise = Object.fromEntries([3, 7].map((l) => [`skill-increase-${l}`, { skills: [`skill:${skill}`] }]))
                const expert = async (choices) => result((await bonded(lab, 12, type, { 'class-feat-4': archetype(9308), 'class-feat-12': archetype(9313), ...choices })).compiled, 9313)
                lab.assert.deepEqual([await expert({}), await expert(raise)], ['fail', 'ok'], type)
            }
        },
    },
    {
        name: 'Proficiências, espaços por rank, assinaturas e magias de vínculo do Summoner do 1º ao 20º',
        source: 'Impossible Magic pp. 63–68',
        async run(lab) {
            const rows = { 1: [1, 2, 1, 2, 1, 1, 1], 3: [2, 2, 1, 2, 1, 1, 1], 9: [2, 2, 2, 2, 2, 1, 1], 11: [2, 3, 2, 2, 2, 1, 2], 13: [2, 3, 2, 2, 2, 2, 2],
                15: [2, 3, 2, 3, 2, 2, 2], 17: [2, 3, 2, 3, 3, 2, 2], 20: [2, 3, 2, 3, 3, 2, 2] }
            for (const [level, want] of Object.entries(rows)) {
                const { proficiency: p, casters: [caster], focus } = (await summoner(lab, Number(level), 'Beast')).compiled
                lab.assert.deepEqual([p.perception, p.fortitude, p.reflex, p.will, caster.rank, p.defenses.unarmored, p.attacks.simple], want, `nível ${level}`)
                const top = Math.min(9, Math.ceil(level / 2))
                lab.assert.deepEqual(caster.perDay, [5, ...Array.from({ length: 10 }, (_, i) => (i + 1 > top ? 0 : i + 1 === top && level % 2 && level < 19 ? 1 : 2))], `espaços do nível ${level}`)
                lab.assert.equal(caster.signatureRanks?.length ?? 0, level >= 3 ? top : 0, `assinaturas do nível ${level}`)
                lab.assert.deepEqual([focus.points, [...focus.cantrips, ...focus.spells].map((s) => s.name).sort()], [1, ['Boost Eidolon', 'Evolution Surge']], `vínculo do nível ${level}`)
            }
        },
    },
    {
        name: 'O eidolon sobe no 5º, 7º, 11º, 13º, 15º, 17º e 19º, com as graduações da classe e sem PV próprio',
        source: 'Impossible Magic pp. 65–69',
        async run(lab) {
            const boosts = Object.fromEntries([5, 10, 15, 20].map((l) => [`boosts-${l}`, { boosts: ['str', 'dex', 'con', 'wis'] }]))
            // CA, ataque, dano do golpe primário, Fortitude, Reflexos e Vontade.
            const rows = { 4: [20, 10, '1d8+4 slashing', 11, 8, 9], 7: [24, 15, '1d8+6 slashing', 15, 12, 13], 11: [30, 20, '1d8+7 slashing', 21, 19, 18],
                13: [32, 24, '1d8+8 slashing', 23, 21, 20], 15: [34, 26, '1d8+11 slashing', 26, 23, 25], 19: [40, 31, '1d8+12 slashing', 30, 27, 29] }
            for (const [level, want] of Object.entries(rows)) {
                const { block } = special((await summoner(lab, Number(level), 'Beast', {}, { ...boosts, transcendence: value('str') })).compiled)
                lab.assert.deepEqual([block.ac, block.strikes[0].attack, block.strikes[0].damage, block.fortitude, block.reflex, block.will], want, `nível ${level}`)
                lab.assert.equal(block.hp, undefined)
            }
        },
    },
]
