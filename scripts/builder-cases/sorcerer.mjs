// Casos de regressão do Sorcerer no Criador (ver `check-builder-cases.mjs`).
const bloodline = (n) => ({ id: `bloodline:bloodline-${n}` })
const feat = (n) => ({ id: `feat:feat-${n}` })
const spell = (n) => `spell:spell-${n}`
const sorcerer = async (lab, level, n, choices = {}, extra = {}) =>
    lab.choose(await lab.blank('Sorcerer', level, extra), { ...(n ? { 'class-choice:bloodline': bloodline(n) } : {}), ...choices })
const trained = ({ compiled }) => Object.entries(compiled.skills.rank).filter(([k, r]) => r > 0 && k !== 'athletics').map(([k]) => k).sort()
const asksTradition = ({ compiled }) => compiled.pending.some((p) => p.key.startsWith('spell-tradition'))
const DRAGON = 'awarded:bloodline-23/choice:dragonBloodline'

export const plan = { subclass: { bloodline: 'Imperial' } }

export default [
    {
        name: 'Cada linhagem dá a tradição e as duas perícias dela, sem perguntar',
        source: 'Player Core 2 pp. 149–152; Battlecry! pg. 71; Advanced Player\'s Guide pp. 138–139; Pathfinder #168 pg. 74; Mwangi Expanse pg. 75; Stolen Fate Player\'s Guide pg. 15',
        async run(lab) {
            const table = {
                11: ['arcane', 'arcana', 'deception'], 12: ['primal', 'diplomacy', 'nature'], 13: ['divine', 'intimidation', 'religion'],
                14: ['occult', 'occultism', 'stealth'], 15: ['primal', 'diplomacy', 'nature'], 17: ['divine', 'intimidation', 'religion'],
                18: ['occult', 'occultism', 'performance'], 19: ['occult', 'intimidation', 'occultism'], 20: ['divine', 'diplomacy', 'religion'],
                21: ['divine', 'intimidation', 'religion'], 22: ['divine', 'deception', 'religion'], 24: ['primal', 'intimidation', 'nature'],
                25: ['primal', 'deception', 'nature'], 26: ['occult', 'deception', 'occultism'], 27: ['arcane', 'arcana', 'society'],
                28: ['divine', 'intimidation', 'religion'], 29: ['divine', 'intimidation', 'religion'],
            }
            for (const [n, [tradition, ...skills]] of Object.entries(table)) {
                const one = await sorcerer(lab, 1, n)
                lab.assert.deepEqual([one.compiled.casters[0].tradition, asksTradition(one), trained(one)], [tradition, false, skills], `bloodline-${n}`)
            }
        },
    },
    {
        name: 'Draconic: a escolha é o exemplar, e ele dá tradição, perícia e os dons de 2º, 5º e 8º',
        source: 'Player Core 2 pp. 150–151 (Draconic Exemplars)',
        async run(lab) {
            const before = await sorcerer(lab, 15, 23)
            const ask = before.compiled.featChildren.find((c) => c.key === DRAGON)
            lab.assert.equal(ask.kind, 'value')
            const options = ask.options.map((o) => o.value)
            lab.assert.ok(['arcane', 'divine', 'occult', 'primal', 'adamantine', 'fortune'].every((v) => options.includes(v)), options.join())
            lab.assert.equal(new Set(options).size, options.length, 'exemplar repetido')
            lab.assert.ok(!asksTradition(before), 'pede a tradição além do exemplar')
            const gifts = { arcane: ['arcana', 'Blazing Bolt', 'Subconscious Suggestion', 'Quandary'], divine: ['religion', 'Augury', 'Divine Immolation', 'Divine Inspiration'],
                occult: ['occultism', 'Blood Vendetta', 'Slither', 'Unrelenting Observation'], primal: ['nature', 'Shatter', 'Howling Blizzard', 'Earthquake'] }
            for (const [value, tradition] of [['arcane', 'arcane'], ['divine', 'divine'], ['occult', 'occult'], ['primal', 'primal'], ['adamantine', 'primal'], ['conspirator', 'occult'],
                // Ficha salva quando a tela oferecia a perícia.
                ['arcana', 'arcane'], ['nature', 'primal']]) {
                const one = await sorcerer(lab, 15, 23, { [DRAGON]: { value } })
                const caster = one.compiled.casters[0]
                const [skill, ...spells] = gifts[tradition]
                const names = await Promise.all([2, 5, 8].map(async (rank) => {
                    const id = caster.granted.find((g) => g.rank === rank)?.id
                    return (await lab.list(`spells/${tradition}`)).find((e) => e.id === id)?.name
                }))
                lab.assert.deepEqual([caster.tradition, names], [tradition, spells], value)
                lab.assert.deepEqual(trained(one), ['intimidation', skill].sort(), value)
            }
        },
    },
    {
        name: 'Sorcerer Dedication treina as duas perícias da linhagem; a já treinada vira outra à escolha',
        source: 'Player Core 2 pg. 181 (Sorcerer Dedication)',
        async run(lab) {
            const start = await lab.blank('Fighter', 2)
            const pick = (n, more = {}) => lab.choose(start, { 'class-feat-2': feat(6225), 'class-feat-2/choice:bloodline': bloodline(n), ...more })
            const fey = await pick(25)
            lab.assert.deepEqual([trained(fey), fey.compiled.casters[0].tradition, asksTradition(fey)], [['deception', 'nature'], 'primal', false])
            const key = 'class-feat-2/choice:bloodline/choice:dragonBloodline'
            const dragon = await pick(23, { [key]: { value: 'divine' } })
            lab.assert.deepEqual([trained(dragon), dragon.compiled.casters[0].tradition, asksTradition(dragon)], [['intimidation', 'religion'], 'divine', false])
            lab.assert.ok((await pick(23)).compiled.pending.some((p) => p.key === key), 'não pede o exemplar')
            // Já treinado em Nature: a outra perícia é à escolha, e a linhagem não dá magia de foco nem dom.
            const twice = await pick(25, { 'skills-1': { skills: ['skill:nature'] } })
            lab.assert.ok(twice.compiled.skillSlots.some((s) => s.key.endsWith('/choice:swap-nature')), 'não oferece outra perícia')
            lab.assert.deepEqual([twice.compiled.focus.spells.length, twice.compiled.casters[0].granted?.length ?? 0], [0, 0])
        },
    },
    {
        name: 'Repertório: duas magias de 10º com um espaço só; Greater Mental Evolution soma uma por rank que conjura',
        source: 'Player Core 2 pp. 144 (Bloodline Paragon) e 157 (Greater Mental Evolution, Bloodline Perfection)',
        async run(lab) {
            const caster = async (level, choices) => (await sorcerer(lab, level, 27, choices)).compiled.casters[0]
            const nineteen = await caster(19)
            lab.assert.deepEqual([nineteen.perDay[10], nineteen.known.perRank[10]], [1, 2])
            // O espaço de 10º a mais não ensina magia.
            const twenty = await caster(20, { 'class-feat-20': feat(6125) })
            lab.assert.deepEqual([twenty.perDay[10], twenty.known.perRank[10]], [2, 2])
            const evolved = await caster(16, { 'class-feat-16': feat(6119) }), plain = await caster(16)
            lab.assert.deepEqual(evolved.known.perRank.map((n, r) => n - plain.known.perRank[r]), [0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0])
            lab.assert.deepEqual(evolved.perDay, plain.perDay)
        },
    },
    {
        name: 'Bard, Oracle e Psychic também aprendem duas magias de 10º rank no 19º nível',
        source: 'Player Core pg. 94 (Magnum Opus); Player Core 2 pg. 128 (Oracular Clarity); Dark Archive (Remastered) pg. 9 (Infinite Mind)',
        async run(lab) {
            for (const name of ['Bard', 'Oracle', 'Psychic']) {
                const [caster] = (await lab.compile(await lab.blank(name, 19))).compiled.casters
                lab.assert.deepEqual([caster.perDay[10], caster.known.perRank[10]], [1, 2], name)
            }
        },
    },
    {
        name: 'Signature Spell Expansion: mais duas assinaturas, só de rank base até o 3º',
        source: 'Player Core 2 pg. 154 (Signature Spell Expansion)',
        async run(lab) {
            const names = ['Force Barrage', 'Sure Strike', 'Grease', 'Fly', 'Fireball', 'Dispelling Globe', 'Wall of Fire']
            const arcane = await lab.list('spells/arcane')
            const id = Object.fromEntries(names.map((n) => [n, arcane.find((e) => e.name === n && e.remaster)?.id]))
            lab.assert.ok(Object.values(id).every(Boolean), JSON.stringify(id))
            const repertoire = { 1: [id['Force Barrage'], id['Sure Strike'], id.Grease], 4: [id['Dispelling Globe'], id['Wall of Fire']] }
            const pick = async (signature, choices = { 'class-feat-10': feat(6109) }) =>
                (await sorcerer(lab, 10, 27, choices, { spellcasting: { class: { repertoire, signature } } })).compiled
            const ok = await pick([id['Force Barrage'], id['Sure Strike'], id.Grease])
            lab.assert.deepEqual(ok.casters[0].signatures.map((s) => [s.learnedRank, !!s.extra]), [[1, false], [1, true], [1, true]])
            lab.assert.ok(!ok.warnings.some((w) => w.code === 'SIGNATURE_INVALID'))
            lab.assert.equal((await pick([id['Force Barrage']])).pending.find((p) => p.key === 'spells:class:signature:extra')?.missing, 2)
            const invalid = async (...args) => (await pick(...args)).warnings.some((w) => w.code === 'SIGNATURE_INVALID')
            lab.assert.ok(await invalid([id['Dispelling Globe'], id['Wall of Fire']]), 'aceitou assinatura extra de 4º rank')
            lab.assert.ok(await invalid([id['Force Barrage'], id.Grease], {}), 'aceitou sem o talento')
        },
    },
    {
        name: 'Crossblooded Evolution: só a blood magic, de outra linhagem',
        source: 'Player Core 2 pg. 154 (Crossblooded Evolution)',
        async run(lab) {
            const pick = (n) => sorcerer(lab, 8, 27, { 'class-feat-8': feat(6105), 'class-feat-8/choice:bloodline': bloodline(n) })
            const plain = await sorcerer(lab, 8, 27)
            const cross = await pick(25)
            lab.assert.deepEqual(cross.compiled.focus.spells.map((s) => s.name), plain.compiled.focus.spells.map((s) => s.name))
            lab.assert.equal(cross.compiled.focus.points, 1)
            lab.assert.deepEqual([trained(cross), cross.compiled.casters[0].tradition], [['arcana', 'society'], 'arcane'])
            const repeated = ({ compiled }) => compiled.warnings.some((w) => w.code === 'SAME_BLOODLINE')
            lab.assert.deepEqual([repeated(cross), repeated(await pick(27))], [false, true])
        },
    },
    {
        name: 'Arcane e Occult Evolution treinam uma perícia à escolha; Soulsight dá spiritsense',
        source: 'Player Core 2 pg. 153 (Arcane Evolution, Occult Evolution); Player Core pg. 105 (Soulsight)',
        async run(lab) {
            for (const [line, id] of [[27, 6094], [19, 6096]]) {
                const key = 'class-feat-4/choice:skill'
                const open = await sorcerer(lab, 4, line, { 'class-feat-4': feat(id) })
                lab.assert.ok(open.compiled.pending.some((p) => p.key === key), 'não pede a perícia')
                const done = await sorcerer(lab, 4, line, { 'class-feat-4': feat(id), [key]: { value: 'thievery' } })
                lab.assert.equal(done.compiled.skills.rank.thievery, 1)
            }
            const { compiled } = await sorcerer(lab, 8, 19, { 'class-feat-8': feat(4609) })
            lab.assert.ok(compiled.senses.includes('Spiritsense 60 ft'), compiled.senses.join())
        },
    },
    {
        name: 'Talento que muda as magias e o Criador não soma avisa; Blessed Blood libera as magias da divindade',
        source: 'Player Core 2 pp. 153 e 157; Advanced Player\'s Guide pg. 140 (Ancestral Mage); Gods & Magic pg. 104 (Blessed Blood)',
        async run(lab) {
            const noted = ({ compiled }, name) => compiled.warnings.some((w) => w.code === 'UNSUPPORTED_EFFECT' && w.message.startsWith(`${name}:`))
            for (const [n, level, id, name] of [[20, 4, 6095, 'Divine Evolution'], [25, 4, 6097, 'Primal Evolution'], [27, 4, 6094, 'Arcane Evolution'],
                [19, 4, 6096, 'Occult Evolution'], [27, 10, 1820, 'Ancestral Mage'], [27, 18, 6122, 'Greater Crossblooded Evolution']]) {
                lab.assert.ok(noted(await sorcerer(lab, level, n, { [`class-feat-${level}`]: feat(id) }), name), name)
            }
            // Magia de Sarenrae fora da lista divina: só com o talento ela entra sem aviso de tradição.
            const fireball = (await lab.find('spells/arcane', 'Fireball')).id
            const blank = await lab.blank('Sorcerer', 6)
            const extra = { origin: { ...blank.origin, deity: (await lab.find('core/deities', 'Sarenrae')).id }, spellcasting: { class: { repertoire: { 3: [fireball] } } } }
            const off = (one) => one.compiled.warnings.some((w) => w.code === 'SPELL_TRADITION')
            lab.assert.deepEqual([off(await sorcerer(lab, 6, 20, {}, extra)), off(await sorcerer(lab, 6, 20, { 'class-feat-2': feat(1177) }, extra))], [true, false])
        },
    },
    {
        name: 'Pré-requisitos de linhagem, tradição e repertório se resolvem sozinhos',
        source: 'Player Core 2 pp. 153–156 e 182 (Expert Sorcerer Spellcasting)',
        async run(lab) {
            const result = ({ compiled }, id) => compiled.taken.find((t) => t.entry.id === `feat:feat-${id}`)?.prereq.result
            const at = async (level, n, id, extra = {}) => result(await sorcerer(lab, level, n, { [`class-feat-${level}`]: feat(id) }, extra), id)
            lab.assert.deepEqual([await at(6, 27, 6099), await at(10, 27, 6108), await at(12, 27, 6111)], ['ok', 'ok', 'ok'], 'bloodline spell')
            const evolutions = { 27: 6094, 20: 6095, 19: 6096, 25: 6097 }
            for (const [n, own] of Object.entries(evolutions)) for (const id of Object.values(evolutions)) {
                lab.assert.equal(await at(4, n, id), id === own ? 'ok' : 'fail', `linhagem ${n}, talento ${id}`)
            }
            const dispel = (await lab.find('spells/arcane', 'Dispel Magic')).id
            // A Imperial já dá Dispel Magic como dom de 2º; a Aberrant precisa aprendê-la.
            lab.assert.deepEqual([await at(14, 27, 6116), await at(14, 19, 6116), await at(14, 19, 6116, { spellcasting: { class: { repertoire: { 2: [dispel] } } } })], ['ok', 'unknown', 'ok'], 'Dispel Magic')
            // Dedicação com linhagem primal (Fey): vale Nature mestre, não Arcana. A dedicação pede CAR +2.
            const start = await lab.blank('Rogue', 12)
            const boosts = { 'boosts-ancestry': { boosts: ['cha', 'dex'] }, 'boosts-1': { boosts: ['cha', 'dex', 'con', 'wis'] } }
            const expert = await lab.find('feats/archetype/sorcerer', 'Expert Sorcerer Spellcasting')
            const part = async (skill) => (await lab.choose(start, { ...boosts, 'class-feat-2': feat(6225), 'class-feat-2/choice:bloodline': bloodline(25), 'class-feat-12': { id: expert.id },
                'skill-increase-3': { skills: [`skill:${skill}`] }, 'skill-increase-7': { skills: [`skill:${skill}`] } })).compiled.taken.find((t) => t.entry.id === expert.id).prereq.parts.at(-1)
            lab.assert.deepEqual([(await part('nature')).result, (await part('arcana')).result], ['ok', 'fail'])
        },
    },
    {
        name: 'A ficha diz o exemplar, o elemento e o gênio escolhidos',
        source: 'Player Core 2 pp. 150–151; Advanced Player\'s Guide pg. 138',
        async run(lab) {
            for (const [n, flag, value, name] of [[23, 'dragonBloodline', 'fortune', 'Draconic Exemplar: Fortune'], [24, 'elementalBloodline', 'fire', 'Elemental Influence: Fire'], [11, 'genie', 'ifrit', 'Genie Type: Efreeti']]) {
                const { sheet } = await sorcerer(lab, 1, n, { [`awarded:bloodline-${n}/choice:${flag}`]: { value } })
                lab.assert.ok(sheet.build.specials.includes(name), `${name}: ${sheet.build.specials.join(', ')}`)
            }
        },
    },
    {
        name: 'Ficha com a linhagem do Core Rulebook vale como a do Player Core 2',
        source: 'Player Core 2 pp. 149–152 (as linhagens que substituem as do Core Rulebook pp. 195–198)',
        async run(lab) {
            const read = ({ compiled, sheet }) => [compiled.casters[0].tradition, compiled.casters[0].granted, compiled.focus.spells.map((s) => s.name), compiled.focus.points, compiled.skills.rank, sheet.build.specials]
            for (const [old, now] of [[1, 19], [5, 23], [9, 27]]) {
                const more = { [DRAGON]: { value: 'divine' } }
                const one = await sorcerer(lab, 3, old, old === 5 ? more : {})
                lab.assert.equal(one.compiled.focus.points, 1, `bloodline-${old}: sem magia de foco`)
                lab.assert.deepEqual(read(one), read(await sorcerer(lab, 3, now, old === 5 ? more : {})), `bloodline-${old}`)
            }
        },
    },
]
