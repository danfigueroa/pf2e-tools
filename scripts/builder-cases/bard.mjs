// Casos de regressão do Bard no Criador (ver `check-builder-cases.mjs`).
export const plan = { subclass: { muse: 'Maestro' } }

const feat = (n) => ({ id: `feat:feat-${n}` })
const muse = (n) => ({ id: `muse:muse-${n}` })
const spell = (n) => `spell:spell-${n}`
const ENIGMA = 5, MAESTRO = 6, POLYMATH = 7, WARRIOR = 8, ZOOPHONIA = 9, TRICKSTER = 10
const EXPERT_OCCULTISM = { 'skill-increase-3': { skills: ['skill:occultism'] } }

const bard = async ({ blank, choose }, level, own, choices = {}, extra) => choose(await blank('Bard', level, extra), { 'class-choice:muse': muse(own), ...choices })
const names = (compiled) => compiled.taken.map((t) => t.entry.name)
const result = (compiled, id) => compiled.taken.find((t) => t.entry.id === `feat:feat-${id}`)?.prereq.result
const warned = (compiled, code) => compiled.warnings.some((w) => w.code === code)
const grants = (compiled) => (compiled.casters[0].granted ?? []).map((g) => `${g.id}@${g.rank}`)

export default [
    {
        name: 'Cada musa dá o talento dela e soma a magia ao repertório, fora da conta da tabela',
        source: 'Player Core pp. 94 e 98; Howl of the Wild pg. 65; Feybound pg. 36',
        async run(lab) {
            const rows = [[ENIGMA, 'Bardic Lore', 1709, 'Sure Strike'], [MAESTRO, 'Lingering Composition', 1678, 'Soothe'], [POLYMATH, 'Versatile Performance', 1631, 'Phantasmal Minion'],
                [WARRIOR, 'Martial Performance', 1524, 'Fear'], [ZOOPHONIA, 'Zoophonic Communication', 1694, 'Summon Animal'], [TRICKSTER, 'Bamboozling Performance', 2636, 'Biting Words']]
            for (const [own, talent, id, name] of rows) {
                const { compiled, sheet } = await bard(lab, 1, own)
                lab.assert.ok(names(compiled).includes(talent), `faltou ${talent}`)
                lab.assert.deepEqual(grants(compiled), [`${spell(id)}@1`], `magia da musa ${own}`)
                lab.assert.deepEqual(compiled.casters[0].known.perRank.slice(0, 2), [5, 2], 'a magia da musa contou no limite')
                lab.assert.ok(sheet.build.spellCasters[0].spells.some((s) => s.spellLevel === 1 && s.list.includes(name)), `${name} não chegou à ficha`)
            }
        },
    },
    {
        name: 'Multifarious Muse dá o talento da outra musa, sem segunda pergunta nem magia, e avisa na própria musa',
        source: 'Player Core pg. 101 (Multifarious Muse)',
        async run(lab) {
            const pick = (other) => ({ 'class-feat-2': feat(4585), 'class-feat-2/choice:muse': muse(other) })
            const { compiled } = await bard(lab, 4, ENIGMA, { ...pick(WARRIOR), 'class-feat-4': feat(4589) })
            lab.assert.ok(names(compiled).includes('Martial Performance'), 'faltou Martial Performance')
            lab.assert.ok(!compiled.featChildren.some((c) => c.key === 'class-feat-2/choice:feat'), 'ainda pergunta o talento')
            lab.assert.deepEqual(grants(compiled), [`${spell(1709)}@1`], 'só a musa do 1º nível dá magia')
            // A resposta guardada antes da correção não vira escolha perdida.
            const saved = (await bard(lab, 2, ENIGMA, { ...pick(MAESTRO), 'class-feat-2/choice:feat': feat(4575) })).compiled
            lab.assert.equal(names(saved).filter((n) => n === 'Lingering Composition').length, 1)
            lab.assert.ok(!warned(saved, 'ORPHAN_CHOICE'), 'a escolha antiga virou perdida')
            lab.assert.ok(warned((await bard(lab, 2, ENIGMA, pick(ENIGMA))).compiled, 'MUSE_REPEATED'), 'a própria musa passou sem aviso')
        },
    },
    {
        name: 'Talento de musa reprova com outra musa ou sem Bard, e aprova com a certa, com Multifarious Muse e com Loremaster',
        source: "Player Core pp. 98–107 e 216; Advanced Player's Guide pg. 179 (Loremaster Dedication)",
        async run(lab) {
            const at2 = async (own, choices) => result((await bard(lab, 4, own, { 'class-feat-4': feat(4584), ...choices })).compiled, 4584)
            lab.assert.equal(await at2(ENIGMA), 'ok')
            lab.assert.equal(await at2(MAESTRO), 'fail', 'maestro com talento de enigma')
            lab.assert.equal(await at2(MAESTRO, { 'class-feat-2': feat(4585), 'class-feat-2/choice:muse': muse(ENIGMA) }), 'ok', 'Multifarious Muse')
            lab.assert.equal(await at2(MAESTRO, { 'class-feat-2': { ...feat(2000), qualifier: 'archetype:loremaster' } }), 'ok', 'Loremaster dispensa a musa')
            const whisper = async (own) => result((await lab.choose(await lab.blank('Fighter', 4), { 'boosts-ancestry': { boosts: ['cha', 'str'] }, 'boosts-1': { boosts: ['cha', 'str', 'con', 'wis'] },
                'class-feat-2': feat(5057), 'class-feat-2/choice:dedicationMuse': muse(own),
                'class-feat-4': feat(5059), 'class-feat-4/choice:basicMusesWhispers': feat(4575) })).compiled, 4575)
            lab.assert.equal(await whisper(MAESTRO), 'ok', 'musa da dedicação')
            lab.assert.equal(await whisper(WARRIOR), 'fail', 'dedicação com outra musa')
        },
    },
    {
        name: 'Discordant Voice reconhece a Courageous Anthem, e Chorus Companion o companheiro maduro',
        source: 'Player Core pg. 107 (Discordant Voice); Howl of the Wild pg. 65 (Chorus Companion)',
        async run(lab) {
            lab.assert.equal(result((await bard(lab, 18, MAESTRO, { 'class-feat-18': feat(4634) })).compiled, 4634), 'ok')
            const beast = (n) => ({ ...feat(n), qualifier: 'archetype:beastmaster' })
            const base = { 'skills-1': { skills: ['skill:nature'] }, 'class-feat-2': beast(6267), 'class-feat-12': feat(5420) }
            lab.assert.equal(result((await bard(lab, 12, ZOOPHONIA, { ...base, 'class-feat-4': beast(6269) })).compiled, 5420), 'ok', 'companheiro maduro')
            lab.assert.equal(result((await bard(lab, 12, ZOOPHONIA, base)).compiled, 5420), 'unknown', 'companheiro ainda jovem')
        },
    },
    {
        name: 'Martial Performance não dá magia de foco à escolha',
        source: 'Player Core pg. 101 (Martial Performance: "If you gain the rallying anthem or song of strength")',
        async run(lab) {
            const { compiled } = await bard(lab, 1, WARRIOR, { 'focus-choice:feat-4576': { id: spell(1773) } })
            const open = (await bard(lab, 1, WARRIOR)).compiled
            lab.assert.ok(!open.focus.choices?.some((c) => c.key.includes('feat-4576')) && !open.pending.some((p) => p.key.includes('feat-4576')), 'ainda pede a magia')
            lab.assert.equal(compiled.focus.spells.length, 1, 'só a Counter Performance')
            lab.assert.equal(compiled.focus.points, 1)
            lab.assert.ok(!warned(compiled, 'ORPHAN_CHOICE'), 'a escolha antiga virou perdida')
        },
    },
    {
        name: 'Deep Lore soma uma magia por rank, e Ultimate Polymath faz do repertório inteiro assinatura',
        source: 'Player Core pg. 107 (Deep Lore e Ultimate Polymath)',
        async run(lab) {
            const known = async (choices) => (await bard(lab, 18, ENIGMA, choices)).compiled.casters[0].known.perRank
            const plain = await known(), deep = await known({ 'class-feat-18': feat(4633) })
            for (let rank = 1; rank <= 9; rank++) lab.assert.equal(deep[rank], plain[rank] + 1, `rank ${rank}`)
            lab.assert.equal(deep[0], plain[0], 'truques não mudam')
            const { compiled } = await bard(lab, 20, POLYMATH, { 'class-feat-20': feat(4641) }, { spellcasting: { class: { repertoire: { 1: [spell(1524)] } } } })
            lab.assert.deepEqual(compiled.casters[0].signatures.map((s) => s.id).sort(), [spell(1524), spell(1631)])
            lab.assert.ok(!compiled.pending.some((p) => p.key.includes(':signature')), 'ainda pede assinaturas')
        },
    },
    {
        name: 'Faceless Trickster põe Pest Form e Animal Form no repertório, com assinatura além das escolhidas',
        source: 'Feybound pg. 37 (Faceless Trickster)',
        async run(lab) {
            const { compiled } = await bard(lab, 8, TRICKSTER, { 'class-feat-8': feat(9565) }, { spellcasting: { class: { repertoire: { 1: [spell(1524)] }, signature: [spell(1524)] } } })
            lab.assert.deepEqual(grants(compiled), [`${spell(2636)}@1`, `${spell(1626)}@1`, `${spell(1440)}@2`])
            lab.assert.deepEqual(compiled.casters[0].signatures.map((s) => s.id), [spell(1524), spell(1626), spell(1440)])
            const pending = compiled.pending.map((p) => p.key).filter((k) => k.includes(':signature'))
            lab.assert.deepEqual(pending, [2, 3, 4].map((r) => `spells:class:signature:${r}`), 'a assinatura fixa gastou a vaga do rank')
        },
    },
    {
        name: 'Versatile Performance vale nos talentos de perícia de Deception, Diplomacy e Intimidation',
        source: 'Player Core pg. 101 (Versatile Performance)',
        async run(lab) {
            const glare = await lab.find('feats/skill', 'Intimidating Glare')
            const n = glare.id.split('-').pop()
            const pick = { 'skill-feat-2': { id: glare.id } }
            lab.assert.equal(result((await bard(lab, 2, POLYMATH, pick)).compiled, n), 'ok')
            lab.assert.equal(result((await bard(lab, 2, ENIGMA, pick)).compiled, n), 'fail', 'sem o talento, segue a Intimidation')
        },
    },
    {
        name: 'Efeitos que o Criador não calcula avisam o que fazer (Eclectic Skill, Esoteric Polymath, Eternal Composition…)',
        source: 'Player Core pp. 101, 104 e 107; Impossible Lands pg. 126; Howl of the Wild pg. 65',
        async run(lab) {
            for (const [id, level] of [[4583, 2], [4605, 8], [4631, 16], [4635, 18], [4636, 18], [4044, 8], [5420, 12]]) {
                const { compiled } = await bard(lab, level, ENIGMA, { [`class-feat-${level}`]: feat(id) })
                const taken = compiled.taken.find((t) => t.entry.id === `feat:feat-${id}`)
                lab.assert.ok(taken, `feat-${id} não entrou`)
                lab.assert.ok(compiled.warnings.some((w) => w.message.startsWith(`${taken.entry.name}: `) && / pg\. \d+\)/.test(w.message)), `sem aviso próprio: ${taken.entry.name}`)
            }
        },
    },
    {
        name: 'Números do Bard no 20º: magias por dia, foco, salvaguardas, armas e Bardic Lore',
        source: 'Player Core pp. 94–97 e 101',
        async run(lab) {
            const { compiled } = await bard(lab, 20, ENIGMA, EXPERT_OCCULTISM)
            const caster = compiled.casters[0]
            lab.assert.deepEqual(caster.perDay.slice(0, 10), [5, 3, 3, 3, 3, 3, 3, 3, 3, 3])
            lab.assert.equal(caster.rank, 4, 'conjuração lendária no 19º')
            lab.assert.ok(compiled.focus.cantrips.length >= 1 && compiled.focus.points >= 1, 'Courageous Anthem e Counter Performance')
            lab.assert.equal(compiled.skills.lores.find((l) => l.key === 'lore:bardic')?.rank, 1, 'Bardic Lore só passa a perito com Occultism lendário')
        },
    },
]
