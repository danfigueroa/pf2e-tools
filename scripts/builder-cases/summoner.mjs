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
]
