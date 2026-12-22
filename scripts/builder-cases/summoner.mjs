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
]
