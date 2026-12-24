// Testes do Criador de Personagem sem rede nem banco (PLANO-DE-TESTES). Por enquanto: os PARES cliente × servidor
// (regra global 7) rodando os mesmos casos — `sanitizeBuildState`, `sanitizeMesaRules`/padrões e o slug do build.
// O motor (F3+) entra aqui, contra `scripts/rules-data/fixture.json`.
//
//   node scripts/check-builder.mjs
//
// Sai com código diferente de zero na falha.

import { register } from 'node:module'
import { isDeepStrictEqual } from 'node:util'

register('./ts-loader.mjs', import.meta.url)

// Este teste chama os gravadores do servidor: sem a chave, nenhum deles alcança o banco, nem se alguém rodar com `--env-file`.
delete process.env.SUPABASE_URL
delete process.env.SUPABASE_SECRET_KEY

const serverSanitize = await import('../api/_lib/build-sanitize.js')
const serverStore = await import('../api/_lib/build-store.js')
const clientSanitize = await import('../src/modules/character-builder/sanitize.ts')
const clientRules = await import('../src/modules/character-builder/mesaRules.ts')
const { buildSlugFromName: clientSlug } = await import('../src/modules/character-viewer/charId.ts')

let failures = 0
let passed = 0
function expect(name, got, want) {
    if (isDeepStrictEqual(got, want)) {
        passed += 1
        return
    }
    failures += 1
    console.log(`  FAIL ${name}\n    veio:     ${JSON.stringify(got)}\n    esperava: ${JSON.stringify(want)}`)
}

/** Os dois lados dão o mesmo resultado E o esperado (quando há). */
function pair(name, server, client, input, want) {
    const a = server(structuredClone(input))
    const b = client(structuredClone(input))
    expect(`${name} (cliente = servidor)`, b, a)
    if (want !== undefined) expect(name, a, want)
}

const empty = serverSanitize.emptyBuildState('Ana', '2026.11.2')

console.log('sanitizeBuildState')
const S = (name, input, want) => pair(name, serverSanitize.sanitizeBuildState, clientSanitize.sanitizeBuildState, input, want)
S('vazio volta igual', empty, empty)
S('não-objeto → null', 'x', null)
S('array → null', [], null)
S('sem nome → null', { level: 3 }, null)
S('nome só espaço → null', { name: '   ' }, null)
S('nome longo demais → null', { name: 'x'.repeat(81) }, null)
S('padrões preenchidos', { name: ' Ana ' }, { ...empty, rulesVersion: '' })
S('nível fora de 1–20 vira 1', { ...empty, level: 21 }, empty)
S('nível não inteiro vira 1', { ...empty, level: 2.5 }, empty)
S('campo desconhecido sai', { ...empty, hacker: true, origin: { ancestry: 'ancestry:ancestry-59', x: 1 } },
    { ...empty, origin: { ancestry: 'ancestry:ancestry-59' } })
S('id fora do formato sai', { ...empty, origin: { ancestry: 'Human', background: 'background:background-406' } },
    { ...empty, origin: { background: 'background:background-406' } })
S('escolhas: cada forma', {
    ...empty,
    choices: {
        'class-feat-1': { id: 'feat:feat-4387', qualifier: 'skill:athletics' },
        'boosts-1': { boosts: ['str', 'dex', 'xxx', 'con'] },
        'skills-1': { skills: ['skill:athletics', 'skill:athletics', 'Arcana'] },
        'lore-1': { lore: ' Alcohol ' },
        'class-choice:weapon-group': { value: 'sword' },
        'ancestry-feat-1/grant:feat': { id: 'feat:feat-1' },
        'BAD KEY': { id: 'feat:feat-1' },
        'vazio-1': {},
        'id-ruim-1': { id: 'feat 1' },
    },
}, {
    ...empty,
    choices: {
        'class-feat-1': { id: 'feat:feat-4387', qualifier: 'skill:athletics' },
        'boosts-1': { boosts: ['str', 'dex', 'con'] },
        'skills-1': { skills: ['skill:athletics'] },
        'lore-1': { lore: 'Alcohol' },
        'class-choice:weapon-group': { value: 'sword' },
        'ancestry-feat-1/grant:feat': { id: 'feat:feat-1' },
    },
})
// A flag do ChoiceSet do Foundry é camelCase: a chave da escolha filha sobrevive ao salvar (auditoria das classes).
S('chave de escolha com camelCase', { ...empty, choices: { 'ancestry-feat-1/choice:skillOne': { value: 'survival' }, 'archetype-feat-2/choice:druidicOrder': { id: 'druidic-order:druidic-order-10' }, 'Maiúscula-no-começo': { value: 'x' } } },
    { ...empty, choices: { 'ancestry-feat-1/choice:skillOne': { value: 'survival' }, 'archetype-feat-2/choice:druidicOrder': { id: 'druidic-order:druidic-order-10' } } })
S('variantes e mítico', { ...empty, options: { variants: { freeArchetype: true, foo: true, abp: 'sim' }, mythic: { enabled: true, rank: 11 } } },
    { ...empty, options: { variants: { freeArchetype: true }, mythic: { enabled: true } } })
S('inventário: chave repetida e contêiner de si mesmo', {
    ...empty,
    inventory: [
        { key: 'inv-1', item: 'item:equipment-2700', qty: 1, container: 'inv-1', runes: { potency: 5, striking: 1 }, acquired: 'given' },
        { key: 'inv-1', item: 'item:equipment-1', qty: 2 },
        { key: 'inv-2', item: 'item:equipment-3', qty: -1 },
        { key: 'inv-3', item: 'item:equipment-4', qty: 3, material: { id: 'item:equipment-9', grade: 'top' }, weapon: { overrides: { attack: 99 } } },
    ],
}, {
    ...empty,
    inventory: [
        { key: 'inv-1', item: 'item:equipment-2700', qty: 1, acquired: 'given', runes: { striking: 1 } },
        { key: 'inv-3', item: 'item:equipment-4', qty: 3, acquired: 'bought', material: { id: 'item:equipment-9' } },
    ],
})
S('item caseiro com números: arma e armadura passam; dado e categoria inválidos caem',
    { ...empty, inventory: [
        { key: 'inv-1', item: 'custom:braco-sonico', qty: 1, acquired: 'given', customName: 'Braço Sônico', custom: { weapon: { name: 'Braço Sônico', die: 'd6', damageType: 'sonic', category: 'simple' } } },
        { key: 'inv-2', item: 'custom:veste', qty: 1, acquired: 'given', custom: { armor: { category: 'light', ac: 1, dexCap: 5 }, weapon: { die: 'd7', category: 'simple' } } },
    ] },
    { ...empty, inventory: [
        { key: 'inv-1', item: 'custom:braco-sonico', qty: 1, acquired: 'given', customName: 'Braço Sônico', custom: { weapon: { name: 'Braço Sônico', die: 'd6', damageType: 'sonic', category: 'simple' } } },
        { key: 'inv-2', item: 'custom:veste', qty: 1, acquired: 'given', custom: { armor: { category: 'light', ac: 1, dexCap: 5 } } },
    ] })
S('talento caseiro guarda o nome; talento do catálogo não',
    { ...empty, choices: { 'skill-feat-4': { id: 'custom:cognitive-crossover', name: 'Cognitive Crossover' }, 'class-feat-1': { id: 'feat:feat-1', name: 'x' } } },
    { ...empty, choices: { 'skill-feat-4': { id: 'custom:cognitive-crossover', name: 'Cognitive Crossover' }, 'class-feat-1': { id: 'feat:feat-1' } } })
S('origem caseira: nome, PV, tamanho e deslocamento; tamanho inválido cai',
    { ...empty, origin: { ancestry: 'custom:android', custom: { ancestry: { name: 'Android', hp: 8, size: 'enorme', speed: 25 }, background: { name: 'Lesser Scion' }, heritage: {} } } },
    { ...empty, origin: { ancestry: 'custom:android', custom: { ancestry: { name: 'Android', hp: 8, speed: 25 }, background: { name: 'Lesser Scion' } } } })
S('dinheiro: negativo e texto viram 0', { ...empty, money: { gp: 15, sp: -1, cp: '3' } }, { ...empty, money: { pp: 0, gp: 15, sp: 0, cp: 0 } })
S('magias: preparadas repetem, grimório não', {
    ...empty,
    spellcasting: { class: { prepared: { 1: ['spell:spell-1', 'spell:spell-1'], 11: ['spell:spell-2'] }, spellbook: ['spell:spell-1', 'spell:spell-1'] } },
}, { ...empty, spellcasting: { class: { prepared: { 1: ['spell:spell-1', 'spell:spell-1'] }, spellbook: ['spell:spell-1'] } } })
S('manual e ajustes', {
    ...empty,
    manual: {
        attributeOverride: { str: 4, foo: 1, dex: 40 },
        extraBoosts: { 5: ['str'], 21: ['dex'] },
        extraFeatSlots: [{ level: 3, kind: 'general' }, { level: 3, kind: 'mythic' }],
        adjustments: [{ id: 'adj-1', label: 'Bênção', reason: 'Presente do GM', effect: { kind: 'resistance', target: 'fire', value: 5 } },
            { id: 'adj-2', label: 'X', reason: '', effect: { kind: 'hp' } }],
    },
}, {
    ...empty,
    manual: {
        attributeOverride: { str: 4 },
        extraBoosts: { 5: ['str'] },
        extraFeatSlots: [{ level: 3, kind: 'general' }],
        adjustments: [{ id: 'adj-1', label: 'Bênção', reason: 'Presente do GM', effect: { kind: 'resistance', target: 'fire', value: 5 } }],
    },
})
S('companheiros, detalhes e histórico', {
    ...empty,
    companions: [{ key: 'pet-1', kind: 'familiar', name: 'Pip', choices: { 'ability-1': { value: 'darkvision' } } }, { key: 'pet-2', kind: 'dragon', name: 'X' }],
    details: { age: '27', portrait: 'https://exemplo/img.webp', mood: 'x' },
    history: [{ at: '2026-11-24T10:00:00Z', by: 'gm', note: 'Retreino', kind: 'retrain' }, { at: 'ontem', by: 'gm', note: 'x', kind: 'retrain' }],
}, {
    ...empty,
    companions: [{ key: 'pet-1', kind: 'familiar', name: 'Pip', choices: { 'ability-1': { value: 'darkvision' } } }],
    details: { age: '27', portrait: 'https://exemplo/img.webp' },
    history: [{ at: '2026-11-24T10:00:00Z', by: 'gm', note: 'Retreino', kind: 'retrain' }],
})
S('fórmulas: repetida e fora do formato saem', { ...empty, formulas: ['item:equipment-1', 'item:equipment-1', 'Lantern'] }, { ...empty, formulas: ['item:equipment-1'] })
S('versão do catálogo fora do formato sai', { ...empty, rulesVersion: 'latest' }, { ...empty, rulesVersion: '' })
const big = { ...empty, spellcasting: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`c${i}`, { spellbook: Array.from({ length: 300 }, (_, j) => `spell:spell-${i}${j}`) }])) }
expect('tamanho: cliente = servidor', clientSanitize.buildBytes(clientSanitize.sanitizeBuildState(big)), serverSanitize.buildBytes(serverSanitize.sanitizeBuildState(big)))
expect('build grande passa do teto', serverSanitize.buildBytes(serverSanitize.sanitizeBuildState(big)) > serverSanitize.MAX_BUILD_BYTES, true)
expect('teto igual nos dois', clientSanitize.MAX_BUILD_BYTES, serverSanitize.MAX_BUILD_BYTES)
expect('emptyBuildState igual nos dois', clientSanitize.emptyBuildState('Ana', 'v'), serverSanitize.emptyBuildState('Ana', 'v'))

console.log('sanitizeMesaRules')
expect('padrões iguais nos dois', clientRules.DEFAULT_MESA_RULES, serverStore.DEFAULT_MESA_RULES)
const R = (name, input, want) => pair(name, serverStore.sanitizeMesaRules, clientRules.sanitizeMesaRules, input, want)
R('nada → padrão', null, structuredClone(serverStore.DEFAULT_MESA_RULES))
R('string → padrão', 'x', structuredClone(serverStore.DEFAULT_MESA_RULES))
R('valores válidos ficam', {
    sources: { allow: ['source:source-216', 'source:source-216', 'Player Core'], deny: ['source:source-1'] },
    legacy: true,
    rarity: { uncommon: 'allow', rare: 'deny' },
    variants: { freeArchetype: true, mythic: { enabled: true, progression: 'trials', destinyAsArchetype: false }, ancestralParagon: true, abp: 1 },
    startingLevel: 5,
    wealth: 'free',
    progression: { mode: 'milestone', xpPerLevel: 1200 },
    exceptions: [
        { buildId: '00000000-0000-4000-8000-000000000000', ids: ['feat:feat-1', 'x'], note: ' ok ' },
        { buildId: 'nao-e-uuid', ids: ['feat:feat-1'] },
        { buildId: '00000000-0000-4000-8000-000000000001', ids: [] },
    ],
}, {
    sources: { allow: ['source:source-216'], deny: ['source:source-1'] },
    legacy: true,
    rarity: { uncommon: 'allow', rare: 'deny' },
    variants: { freeArchetype: true, mythic: { enabled: true, progression: 'trials', destinyAsArchetype: false }, ancestralParagon: true, abp: false, pwl: false, dualClass: false, gradualBoosts: false },
    startingLevel: 5,
    wealth: 'free',
    progression: { mode: 'milestone', xpPerLevel: 1200 },
    exceptions: [{ buildId: '00000000-0000-4000-8000-000000000000', ids: ['feat:feat-1'], note: 'ok' }],
})
R('progressão inválida volta ao padrão (XP, 1000)', { progression: { mode: 'x', xpPerLevel: 50 } }, structuredClone(serverStore.DEFAULT_MESA_RULES))
R('limiar fracionário ou enorme volta a 1000', { progression: { xpPerLevel: 1.5 } }, structuredClone(serverStore.DEFAULT_MESA_RULES))
R('nível inicial fora da faixa volta a 1', { startingLevel: 0, rarity: { uncommon: 'talvez' } }, structuredClone(serverStore.DEFAULT_MESA_RULES))

console.log('slug do build')
for (const name of ['Ghan Buri', 'Thalos Alba', 'Ação Ágil', '', '   ', '!!!', `Nome ${'muito '.repeat(12)}longo`, 'a'.repeat(47) + ' b']) {
    expect(`slug "${name}" (cliente = servidor)`, clientSlug(name), serverStore.buildSlugFromName(name))
}
expect('alias mantém o slug antigo', serverStore.buildSlugFromName('Thalos Alba'), 'thalos')
expect('corta em 48 sem hífen no fim', serverStore.buildSlugFromName('a'.repeat(47) + ' b'), 'a'.repeat(47))
expect('acentos saem', serverStore.buildSlugFromName('Ação Ágil'), 'acao-agil')

// --- Motor (F3) contra o recorte fixo do catálogo ---------------------------------------------------------------------
const { compileBuild, proficiencyBonus, armorSkillPenalty } = await import('../src/modules/character-builder/engine/compile.ts')
const { skillRef } = await import('../src/modules/character-builder/engine/skills.ts')
const { attributeScore } = await import('../src/modules/character-builder/engine/attributes.ts')
const { readFileSync, readdirSync } = await import('node:fs')
const fixture = JSON.parse(readFileSync(new URL('./rules-data/fixture.json', import.meta.url), 'utf8')).lists
const { buildRulesIndex } = await import('../src/modules/character-builder/engine/rulesIndex.ts')
const rules = buildRulesIndex(Object.values(fixture).filter(Array.isArray), fixture['core/languages'])
// Estados do Criador do elenco, congelados quando o importador do Pathbuilder saiu (engine = sem ajustes; reconciled = com
// os ajustes "(da Ficha)"). O gabarito dos números continua sendo o export de public/characters/.
const castStates = JSON.parse(readFileSync(new URL('./rules-data/cast-states.json', import.meta.url), 'utf8')).cast
// Como o `byName` do motor: o Remaster vence o legado homônimo.
const find = (list, name) => fixture[list].find((e) => e.name === name && e.remaster) ?? fixture[list].find((e) => e.name === name)
const ctx = { rules }
const base = (over = {}) => ({ ...serverSanitize.emptyBuildState('Teste', fixture.version ?? ''), ...over })

console.log('Motor: Humano Guerreiro nível 1 (Player Core)')
const human = find('core/ancestries', 'Human')
const fighter = find('core/classes', 'Fighter')
const artist = find('core/backgrounds', 'Artist')
const hf = base({
    origin: { ancestry: human.id, background: artist.id },
    class: { id: fighter.id, keyAttribute: 'str' },
    choices: {
        'boosts-ancestry': { boosts: ['str', 'con'] },
        'boosts-background': { boosts: ['dex', 'str'] },
        'boosts-1': { boosts: ['str', 'dex', 'con', 'wis'] },
        'class-skill-1': { skills: ['skill:athletics'] },
        'skills-1': { skills: ['skill:intimidation', 'skill:survival', 'lore:warfare'] },
    },
})
const out = compileBuild(hf, ctx)
expect('Humano tem dois boosts livres', human.ancestry.boosts, ['free', 'free'])
expect('atributos', out.attributes.mod, { str: 4, dex: 2, con: 2, int: 0, wis: 1, cha: 0 })
// PV = 8 (Humano) + (10 Guerreiro + 2 CON) × 1 (Player Core pg. 91).
expect('PV', out.stats.hp.total, 20)
// CA = 10 + DES 2 + treinado em defesa sem armadura (1 + 2) (Player Core pg. 271).
expect('CA sem armadura', out.stats.ac.total, 15)
// Fortitude e Reflexos peritos (1 + 4), Vontade treinada (1 + 2), Percepção perita (Player Core pg. 26 e 25).
expect('Fortitude', out.stats.fortitude.total, 7)
expect('Reflexos', out.stats.reflex.total, 7)
expect('Vontade', out.stats.will.total, 4)
expect('Percepção', out.stats.perception.total, 6)
// CD de classe = 10 + treinado (3) + FOR 4 (Player Core pg. 27).
expect('CD de classe', out.stats.classDC?.total, 17)
expect('velocidade', out.stats.speed.total, 25)
expect('perícias treinadas', Object.entries(out.skills.rank).filter(([, r]) => r === 1).map(([k]) => k).sort(), ['athletics', 'crafting', 'intimidation', 'survival'])
expect('Lores', out.skills.lores.map((l) => l.name).sort(), ['Art', 'Warfare'])
// Humano escolhe 1 + INT idiomas (Player Core, Human): com INT +0, um.
expect('pendências: herança, talentos do nível 1, a escolha do Specialty Crafting (do Artist) e o idioma do humano', out.pending.map((p) => p.key).sort(), ['ancestry-feat-1', 'awarded:feat-5216/choice:specialtyCrafting', 'class-feat-1', 'heritage', 'languages'])
expect('sem avisos de boost', out.warnings.filter((w) => w.code.startsWith('BOOST')), [])
expect('bônus de proficiência destreinado = 0', proficiencyBonus(0, 5), 0)
expect('bônus de proficiência mestre no 7 = 13', proficiencyBonus(3, 7), 13)

console.log('Motor: casos de borda')
const dwarf = find('core/ancestries', 'Dwarf')
const alt = compileBuild(base({ origin: { ancestry: dwarf.id, alternateBoosts: true }, choices: { 'boosts-ancestry': { boosts: ['str', 'int'] } } }), ctx)
expect('boosts alternativos tiram o flaw do Anão', alt.attributes.mod.cha, 0)
expect('…e trocam os fixos por dois livres', [alt.attributes.mod.str, alt.attributes.mod.con, alt.attributes.mod.int], [1, 0, 1])
const flaw = compileBuild(base({ origin: { ancestry: dwarf.id, voluntaryFlaws: ['cha'] } }), ctx)
expect('flaw voluntário no mesmo atributo do flaw da ancestralidade avisa', flaw.warnings.some((w) => w.code === 'FLAW_TWICE'), true)
const dup = compileBuild({ ...hf, choices: { ...hf.choices, 'boosts-1': { boosts: ['str', 'str', 'con', 'wis'] } } }, ctx)
expect('boost repetido no grupo avisa (não trava)', dup.warnings.some((w) => w.code === 'BOOST_DUPLICATE' && w.ref === 'boosts-1'), true)
const badBg = compileBuild({ ...hf, choices: { ...hf.choices, 'boosts-background': { boosts: ['str', 'con'] } } }, ctx)
expect('background sem DES/CAR avisa', badBg.warnings.some((w) => w.code === 'BOOST_NOT_ALLOWED'), true)
// Parcial: em +4 o boost marca parcial; o segundo sobe para +5 (Player Core pg. 17).
const lvl10 = compileBuild({ ...hf, level: 10, choices: { ...hf.choices, 'boosts-5': { boosts: ['str', 'dex', 'con', 'int'] }, 'boosts-10': { boosts: ['str', 'dex', 'con', 'int'] } } }, ctx)
expect('parcial no 5, +5 no 10', lvl10.attributes.mod.str, 5)
expect('pontuação do export com parcial = 19', attributeScore(4, true), 19)
expect('INT que sobe no 5 e no 10 abre perícia e idioma', lvl10.pending.filter((p) => p.key.startsWith('skills-int-')).map((p) => p.key).sort(), ['skills-int-10', 'skills-int-5'])
const over = compileBuild({ ...hf, choices: { ...hf.choices, 'skill-increase-3': { skills: ['skill:athletics'] }, 'skill-increase-5': { skills: ['skill:athletics'] } }, level: 5 }, ctx)
expect('aumento de perícia para mestre antes do 7 avisa', over.warnings.some((w) => w.code === 'SKILL_RANK_CAP' && w.ref === 'skill-increase-5'), true)
// Teto do aumento (Player Core pg. 164): mestre só do 7º, lendário só do 15º. A escolha acima do teto é descartada.
const slotAt = (out, key) => out.skillSlots.find((sl) => sl.key === key)
expect('…e não aplica: Atletismo fica especialista e o 5º volta a ficar em aberto', [over.skills.rank.athletics, over.pending.some((p) => p.key === 'skill-increase-5')], [2, true])
expect('…o seletor do 5º trava Atletismo', slotAt(over, 'skill-increase-5').blocked?.includes('skill:athletics'), true)
{
    const up = (level) => compileBuild({ ...hf, level, choices: { ...hf.choices, 'skill-increase-3': { skills: ['skill:athletics'] }, 'skill-increase-7': { skills: ['skill:athletics'] }, 'skill-increase-11': { skills: ['skill:athletics'] }, 'skill-increase-15': { skills: ['skill:athletics'] } } }, ctx)
    const at11 = up(11)
    expect('mestre no 11º não vira lendário (Eldarion)', [at11.skills.rank.athletics, slotAt(at11, 'skill-increase-11').chosen, slotAt(at11, 'skill-increase-11').blocked?.includes('skill:athletics')], [3, [], true])
    expect('…no 15º vira', up(15).skills.rank.athletics, 4)
    expect('…o 7º não trava quem é especialista', slotAt(at11, 'skill-increase-7').blocked?.includes('skill:athletics') ?? false, false)
}
// Artist treina Crafting e o Alchemist também (fixa da classe): a repetição vira uma perícia livre (Player Core pg. 225).
{
    const alchemist = find('core/classes', 'Alchemist')
    const solo = compileBuild({ ...hf, origin: { ...hf.origin, background: find('core/backgrounds', 'Warrior').id }, class: { id: alchemist.id, keyAttribute: 'int' } }, ctx)
    const overlap = compileBuild({ ...hf, class: { id: alchemist.id, keyAttribute: 'int' } }, ctx)
    const slot1 = (b) => b.skillSlots.find((s) => s.key === 'skills-1')
    expect('treino repetido (background + classe) vira perícia livre a mais', slot1(overlap).count - slot1(solo).count, 1)
    expect('a vaga diz qual treino se repetiu', slot1(overlap)?.sources?.find((s) => s.kind === 'overlap'), { kind: 'overlap', n: 1, refs: ['skill:crafting'] })
    expect('sem repetição, sem fonte de repetição', slot1(solo)?.sources?.some((s) => s.kind === 'overlap'), false)
}
// Stylish Tricks (Player Core 2 pg. 158): no 3º, 7º e 15º, um aumento extra só em Acrobatics ou na perícia do estilo.
{
    const swash = find('core/classes', 'Swashbuckler')
    const at = (level, choices = {}) => compileBuild({ ...hf, level, class: { id: swash.id, keyAttribute: 'dex' }, choices: { ...hf.choices, ...choices } }, ctx)
    const keys = (b) => b.skillSlots.filter((s) => s.key.endsWith('-stylish')).map((s) => s.key)
    expect('Stylish Tricks: aumentos extras no 3º e no 7º (nível 7)', keys(at(7)), ['skill-increase-3-stylish', 'skill-increase-7-stylish'])
    expect('Stylish Tricks: só a partir do 3º', keys(at(2)), [])
    expect('Stylish Tricks: Acrobatics entre as opções', at(3).skillSlots.find((s) => s.key === 'skill-increase-3-stylish')?.options.includes('skill:acrobatics'), true)
    const off = at(3, { 'skill-increase-3-stylish': { skills: ['skill:arcana'] } })
    expect('Stylish Tricks: perícia fora das opções avisa', off.warnings.some((w) => w.code === 'SKILL_NOT_ALLOWED' && w.ref === 'skill-increase-3-stylish'), true)
    const acro = at(3, { 'skills-1': { skills: ['skill:acrobatics'] }, 'skill-increase-3-stylish': { skills: ['skill:acrobatics'] } })
    expect('Stylish Tricks: o aumento sobe a perícia', acro.skills.rank.acrobatics, 2)
}
// Treinos livres do 1º nível = classe + INT (Player Core pg. 225): subir a INT no 1º muda a conta e a fonte junto.
{
    const slot1 = (b) => b.skillSlots.find((s) => s.key === 'skills-1')
    const plain = compileBuild(hf, ctx)
    const boosted = compileBuild({ ...hf, choices: { ...hf.choices, 'boosts-1': { boosts: [...(hf.choices['boosts-1']?.boosts ?? []).filter((a) => a !== 'int').slice(0, 3), 'int'] } } }, ctx)
    const intOf = (b) => slot1(b)?.sources?.find((s) => s.kind === 'int')?.n
    expect('INT no 1º: a fonte acompanha o modificador', [intOf(plain), intOf(boosted)], [plain.attributes.mod.int, boosted.attributes.mod.int])
    expect('INT no 1º: a conta é classe + INT', slot1(boosted).count - slot1(plain).count, boosted.attributes.mod.int - plain.attributes.mod.int)
    expect('a INT de fato mudou no caso', boosted.attributes.mod.int > plain.attributes.mod.int, true)
    expect('as fontes somam a conta', slot1(boosted).sources.reduce((s, x) => s + x.n, 0), slot1(boosted).count)
}
const orphan = compileBuild({ ...hf, choices: { ...hf.choices, 'boosts-15': { boosts: ['str'] } } }, ctx)
expect('escolha de nível acima do atual fica, com aviso de órfã', orphan.warnings.some((w) => w.code === 'ORPHAN_CHOICE' && w.ref === 'boosts-15'), true)
const cavern = find('core/heritages', 'Cavern Elf')
expect('herança traz a ancestralidade (Foundry)', cavern.heritage.ancestry, 'Elf')
expect('herança versátil não tem ancestralidade', find('core/heritages', 'Aiuvarin').heritage.ancestry, undefined)
expect('herança de outra ancestralidade avisa', compileBuild({ ...hf, origin: { ...hf.origin, heritage: cavern.id } }, ctx).warnings.some((w) => w.code === 'HERITAGE_MISMATCH'), true)
expect('herança versátil serve para o Humano', compileBuild({ ...hf, origin: { ...hf.origin, heritage: find('core/heritages', 'Aiuvarin').id } }, ctx).warnings.some((w) => w.code === 'HERITAGE_MISMATCH'), false)
const otherBook = { ...serverStore.DEFAULT_MESA_RULES, sources: { allow: ['source:source-1'] } }
expect('livro não liberado na mesa avisa', compileBuild(hf, { rules, mesaRules: otherBook }).warnings.some((w) => w.code === 'SOURCE_NOT_ALLOWED'), true)
const noBooks = { ...serverStore.DEFAULT_MESA_RULES, sources: { allow: [] } }
expect('mesa sem livros escolhidos não avisa por livro', compileBuild(hf, { rules, mesaRules: noBooks }).warnings.some((w) => w.code === 'SOURCE_NOT_ALLOWED'), false)
{
    const mesaWith = (variants) => ({ ...clientRules.DEFAULT_MESA_RULES, variants: { ...clientRules.DEFAULT_MESA_RULES.variants, ...variants } })
    const codes = (mesaRules, state = hf) => compileBuild(state, { rules, mesaRules }).warnings.filter((w) => w.code === 'VARIANT_UNSUPPORTED').length
    expect('PwL, Classe Dupla e Aumentos Graduais ligados avisam (um por variante); os calculados não', [codes(mesaWith({ pwl: true })), codes(mesaWith({ pwl: true, dualClass: true, gradualBoosts: true })),
        codes(mesaWith({ freeArchetype: true, abp: true, ancestralParagon: true })), codes(mesaWith({ pwl: true }), { ...hf, options: { ...hf.options, variants: { pwl: false } } })], [1, 3, 0, 0])
}

console.log('Escolhas contadas de classe (ikons, epítetos, táticas, runas, aparições)')
{
    const { classChoiceSlots } = await import('../src/modules/character-builder/engine/classChoices.ts')
    const opt = (type, n, level) => ({ id: `${type}:t-${n}`, name: `${type} ${n}`, type, level, source: { id: 's' }, aon: { id: 'x' }, remaster: true })
    const cls = (name, features) => ({ id: 'class:t', name, type: 'class', class: { features: features.map(([level, f]) => ({ level, name: f })) } })
    const count = (c, opts, type) => classChoiceSlots(c, opts).filter((s) => s.type === type).map((s) => s.level)
    const tactics = Array.from({ length: 12 }, (_, i) => opt('tactic', i))
    expect('Commander: 5 táticas no 1º e +2 em cada Tactician (Battlecry! pg. 21)', count(cls('Commander', [[1, 'Tactics'], [7, 'Expert Tactician'], [15, 'Master Tactician'], [19, 'Legendary Tactician']]), tactics, 'tactic'), [1, 1, 1, 1, 1, 7, 7, 15, 15, 19, 19])
    const epithets = [opt('epithet', 1, 3), opt('epithet', 2, 7), opt('epithet', 3, 15)]
    const ex = classChoiceSlots(cls('Exemplar', [[1, 'Divine Spark and Ikons'], [3, 'Root Epithet'], [7, 'Dominion Epithet'], [15, 'Sovereignty Epithet']]), [...epithets, ...Array.from({ length: 4 }, (_, i) => opt('ikon', i))])
    expect('Exemplar: 3 ikons no 1º; epíteto raiz, de domínio e de soberania só com opções do nível (War of Immortals pg. 28)',
        [ex.filter((s) => s.type === 'ikon').length, ex.filter((s) => s.type === 'epithet').map((s) => [s.level, s.options.map((o) => o.level)])], [3, [[3, [3]], [7, [7]], [15, [15]]]])
    expect('Runesmith: 4 runas no 1º e +2 a cada 4 níveis (Impossible Magic pg. 43)', count(cls('Runesmith', [[1, 'Runic Repertoire']]), [opt('runesmith-rune', 1, 1)], 'runesmith-rune').length, 12)
    expect('Wizard: uma tese arcana no 1º (Player Core pg. 192)', count(cls('Wizard', [[1, 'Arcane Thesis']]), [opt('arcane-thesis', 1)], 'arcane-thesis'), [1])
}

console.log('Mythic Magic (War of Immortals pg. 83)')
{
    const { mythicMagic } = await import('../api/_lib/rules-derived.js')
    const text = 'When you gain this feat, choose up to three spells of 1st or 2nd rank that take no more than 3 actions to cast. You can spend a [Mythic Point](/Rules.aspx?ID=3320) to cast any of those spells and use mythic proficiency to determine your spell attack rolls and spell DCs. **Special** At 14th level, add one spell of 3rd rank for you to cast using this ability. At 20th level, add one 4th-rank spell.'
    const grants = mythicMagic(text)
    expect('texto da AON: três de rank até 2, uma de rank 3 no 14º e uma de rank 4 no 20º', grants.map((g) => [g.choose, g.list.maxRank ?? g.list.rank, g.minLevel ?? 1]), [[3, 2, 1], [1, 3, 14], [1, 4, 20]])
    const { compileInnate } = await import('../src/modules/character-builder/engine/spells.ts')
    const entry = { id: 'feat:feat-7292', name: 'Mythic Magic', type: 'feat', innate: grants }
    const spell = { id: 'spell:spell-1', name: 'Scorching Ray', type: 'spell', level: 1, spell: { rank: 1, traditions: ['arcane'] } }
    const pend = []
    const [c] = compileInnate([{ entry, level: 8 }], { choices: { 'innate:feat:feat-7292:0:0': { id: spell.id } } }, { level: 10, mod: { str: 0, dex: 0, con: 0, int: 0, wis: 4, cha: 1 }, skillRank: () => 0, spells: (id) => (id === spell.id ? spell : undefined), castingAttribute: 'wis' }, pend, [], new Set(), new Set())
    expect('nível 10: CD 10 + 20 (nível + 10) + Sab, magia no rank 5, faltam duas', [c.dc, c.attribute, c.spells[0].rank, pend.map((p) => p.missing)], [34, 'wis', 5, [2]])
}

console.log('Currículo da escola arcana (Player Core pg. 192)')
{
    const { schoolCurriculum } = await import('../api/_lib/rules-derived.js')
    expect('texto da AON: truques e ranks do currículo', schoolCurriculum('**Curriculum**\n- Cantrips: [Shield](/Spells.aspx?ID=1671), [Telekinetic Projectile](/Spells.aspx?ID=1718)\n- 1st: [Breathe Fire](/Spells.aspx?ID=1457)\n**School Spells**\n- Initial: [Force Bolt](/Spells.aspx?ID=1896)'),
        [{ rank: 0, spells: ['spell-1671', 'spell-1718'] }, { rank: 1, spells: ['spell-1457'] }])
    const { compileCasters } = await import('../src/modules/character-builder/engine/spells.ts')
    const wizard = find('core/classes', 'Wizard')
    const school = { id: 'arcane-school:t', name: 'School of Battle Magic', type: 'arcane-school', curriculum: [{ rank: 0, spells: ['spell-1671'] }, { rank: 1, spells: ['spell-1457'] }] }
    const at = (subclasses) => compileCasters(base({ level: 3 }), wizard, { level: 3, keyAttribute: 'int', mod: { str: 0, dex: 0, con: 0, int: 4, wis: 0, cha: 0 }, spellRank: 1, table: fixture['core/tables'].spellSlots, subclasses }, [], [], new Set())[0]
    const plain = at([]), withSchool = at([school])
    expect('Wizard 3º com escola: +1 truque e +1 vaga em cada rank; grimório +3 do currículo (2 + rank 2)', [withSchool.perDay.slice(0, 3).map((n, r) => n - plain.perDay[r]), withSchool.known.curriculum.spells], [[1, 1, 1], 3])
}

console.log('Conjuração do Animist (War of Immortals pg. 10–11)')
{
    const { compileCasters } = await import('../src/modules/character-builder/engine/spells.ts')
    const { APPARITIONS, primaryApparitions } = await import('../src/modules/character-builder/engine/animist.ts')
    const table = JSON.parse(readFileSync(new URL('./rules-data/spell-slots.json', import.meta.url)))
    const cls = { name: 'Animist', class: { casting: { type: 'mixed', traditions: ['divine'], attribute: 'wis' } } }
    const witness = { id: 'apparition:apparition-13', name: 'Witness to Ancient Battles', aon: { id: 'apparition-13' }, type: 'apparition' }
    const lament = { id: 'apparition:apparition-16', name: 'Lamentation of Sinister Deals', aon: { id: 'apparition-16' }, type: 'apparition' }
    const at = (level) => compileCasters(base({ level }), cls, {
        level, keyAttribute: 'wis', mod: { wis: 4 }, spellRank: level >= 19 ? 4 : 1, table, subclasses: [witness, lament],
    }, [], [], new Set())
    const [prepared, apparition] = at(1)
    expect('Animist 1º separa espaços, conjura com Sab e prepara da lista comum', [prepared.known.kind, prepared.perDay.slice(0, 3), apparition.perDay.slice(0, 3), apparition.attack],
        ['list', [2, 1, 0], [2, 1, 0], 7])
    expect('repertório de duas aparições une Sure Strike e preserva os dois truques', apparition.granted.map((g) => g.id), ['spell:spell-1671', 'spell:spell-1709', 'spell:spell-1598'])
    expect('espaços de aparição no 10º, 18º e 19º', [at(10)[1].perDay.slice(0, 6), at(18)[1].perDay[10], at(19)[0].perDay[10], at(19)[1].perDay[10]], [[3, 2, 2, 2, 1, 1], 0, 0, 1])
    const supreme = at(19)[1]
    expect('a vaga suprema eleva todas as assinaturas e permite Avatar', [supreme.signatures.every((sig) => sig.ranks.includes(10)), supreme.granted.at(-1)?.id], [true, 'spell:spell-1446'])
    const choices = { 'animist-primary': { id: lament.id }, 'animist-primary-second': { id: witness.id } }
    expect('Medium pode manter duas primárias ao liberar Dual Invocation', [false, true].map((dual) => primaryApparitions({ choices }, [witness, lament], dual).map((e) => e.id)), [[lament.id], [lament.id, witness.id]])
    expect('a lista da AON tem 14 aparições com truque, nove ranks e uma magia de receptáculo', Object.values(APPARITIONS).map((a) => [a.spells.length, !!a.vessel]), Array.from({ length: 14 }, () => [10, true]))
    const { exportBuild } = await import('../src/modules/character-builder/engine/export.ts')
    const { normalizeBuild } = await import('../src/pathbuilder/types.ts')
    const { signatureRanksFor } = await import('../src/modules/character-viewer/signatureSpells.ts')
    const animist = { ...find('core/classes', 'Cleric'), ...cls, id: 'class:class-64', type: 'class',
        class: { ...find('core/classes', 'Cleric').class, ...cls.class,
            features: [{ name: 'Apparition Attunement', level: 1 }, { name: 'Animistic Practice', level: 1 }, { name: 'Third Apparition', level: 7 }, { name: 'Fourth Apparition', level: 15 }] } }
    const medium = { id: 'practice:practice-medium', name: 'Medium', aon: { id: 'practice-medium' }, type: 'practice' }
    const focusEntries = [
        { id: 'spell:spell-2146', name: 'Embodiment of Battle', type: 'spell', spell: { focus: true } },
        { id: 'spell:spell-2620', name: 'Wish Market', type: 'spell', spell: { focus: true } },
    ]
    const animistCtx = {
        rules: buildRulesIndex([[animist, witness, lament, medium, ...focusEntries], ...Object.values(fixture).filter(Array.isArray)], fixture['core/languages']),
        classOptions: [witness, lament, medium], tables: { spellSlots: table },
    }
    const state = base({ level: 19, class: { id: animist.id, keyAttribute: 'wis' }, choices: { ...choices,
        'class-choice:practice': { id: medium.id }, 'class-choice:apparition:1': { id: witness.id }, 'class-choice:apparition:2': { id: lament.id },
    } })
    const compiled = compileBuild(state, animistCtx)
    expect('Lore de aparição sobe a mestre e Medium concede as magias primárias', [
        compiled.skills.lores.find((l) => l.key === 'lore:legal')?.rank, compiled.focus.points, compiled.focus.spells.map((e) => e.name).sort(),
    ], [3, 3, ['Embodiment of Battle', 'Wish Market']])
    const { build } = exportBuild(state, compiled, animistCtx)
    const sheet = normalizeBuild(build)
    expect('Ficha conserva o foco de classe e a elevação com os espaços de aparição', [
        sheet.focusPoints, signatureRanksFor(sheet, sheet.spellCasters[1]).every((sig) => sig.ranks.includes(10)),
    ], [3, true])
}

console.log('Arcane Breadth e afins (Player Core pg. 223)')
{
    const { archetypeBreadth } = await import('../api/_lib/rules-derived.js')
    expect('texto da AON: classe e repertório', [archetypeBreadth('Increase the spell slots you gain from wizard archetype feats by 1 for each spell rank other than your two highest wizard spell slots.'),
        archetypeBreadth('Increase the number of spells in your repertoire and number of spell slots you gain from sorcerer archetype feats by 1 for each spell rank other than your two highest sorcerer spell slots.')],
        [{ className: 'Wizard' }, { className: 'Sorcerer', repertoire: true }])
    const { compileArchetypeCasters } = await import('../src/modules/character-builder/engine/spells.ts')
    const feat = (name, extra = {}) => ({ id: `feat:t-${name}`, name, type: 'feat', source: { id: 's' }, aon: { id: 'x' }, remaster: true, ...extra })
    const taken = [feat('Wizard Dedication', { feat: { casting: { className: 'Wizard', type: 'prepared', attribute: 'int', tradition: 'arcane', cantrips: 2 } } }), feat('Basic Wizard Spellcasting'), feat('Expert Wizard Spellcasting')].map((entry) => ({ entry, slot: entry.name }))
    const breadth = { entry: feat('Arcane Breadth', { feat: { breadth: { className: 'Wizard' } } }), slot: 'b' }
    const at = (list) => compileArchetypeCasters({ choices: {} }, list, { level: 14, mod: { str: 0, dex: 0, con: 0, int: 4, wis: 0, cha: 0 }, keyAttribute: 'int', table: fixture['core/tables'].spellSlots.archetype, classByName: () => undefined }, [], [], new Set())[0]?.perDay
    const before = at(taken), after = at([...taken, breadth])
    const ranks = before.map((n, r) => (r > 0 && n > 0 ? r : 0)).filter(Boolean)
    expect('Breadth: +1 em cada rank, menos os dois mais altos', after.map((n, r) => n - before[r]), before.map((_, r) => (ranks.slice(0, -2).includes(r) ? 1 : 0)))
    const sorc = [feat('Sorcerer Dedication', { feat: { casting: { className: 'Sorcerer', type: 'spontaneous', attribute: 'cha', tradition: 'arcane', cantrips: 2 } } }), feat('Basic Sorcerer Spellcasting'), feat('Expert Sorcerer Spellcasting')].map((entry) => ({ entry, slot: entry.name }))
    const rep = (list) => compileArchetypeCasters({ choices: {} }, list, { level: 14, mod: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 4 }, keyAttribute: 'cha', table: fixture['core/tables'].spellSlots.archetype, classByName: () => undefined }, [], [], new Set())[0]?.known?.perRank
    expect('repertório de arquétipo: 2 truques e 1 magia por rank com espaço (Player Core pg. 216)', rep(sorc), [2, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0])
    expect('Bloodline Breadth também soma ao repertório, menos nos dois ranks mais altos', rep([...sorc, { entry: feat('Bloodline Breadth', { feat: { breadth: { className: 'Sorcerer', repertoire: true } } }), slot: 'b' }]), [2, 2, 2, 2, 1, 1, 0, 0, 0, 0, 0])
}

console.log('Conjuradores de arquétipo fora do molde (Hedge Mage, Prophet of Kalistrade, Beast Gunner)')
{
    const { dedicationCasting } = await import('../api/_lib/rules-derived.js')
    // Trechos da AON (Impossible Magic pg. 94; Lost Omens The Grand Bazaar pg. 85; Guns & Gears pg. 166; Cheliax pg. 126).
    expect('leitura: atributo à escolha, tradição pela perícia, nome de duas palavras', dedicationCasting('You gain the Cast a Spell activity. Your key spellcasting attribute for hedge mage archetype spells is your choice of Intelligence or Wisdom, and they are hedge mage spells of a tradition associated with the skill chosen for this dedication. You can prepare two cantrips from your keepsake each day.', 'Hedge Mage Dedication'),
        { className: 'Hedge Mage', attributes: ['int', 'wis'], traditionSkill: true, type: 'prepared', cantrips: 2 })
    expect('leitura: "for these spells" com repertório e tradição', dedicationCasting('You gain a spell repertoire with two common occult cantrips, plus either prestidigitation or read aura. Your key spellcasting attribute for these spells is Charisma, and they’re occult spells.', 'Prophet of Kalistrade Dedication'),
        { className: 'Prophet of Kalistrade', attribute: 'cha', tradition: 'occult', type: 'spontaneous', cantrips: 2 })
    expect('leitura: tradição numa lista fechada', dedicationCasting('You gain a spell repertoire with one cantrip of your choice, from either the arcane or primal spell list. Your key spellcasting ability for these spells is either Charisma or Intelligence, chosen when you take this feat.', 'Beast Gunner Dedication'),
        { className: 'Beast Gunner', attributes: ['cha', 'int'], traditions: ['arcane', 'primal'], type: 'spontaneous', cantrips: 1 })
    expect('leitura: sem "archetype" no texto', dedicationCasting('You can prepare two cantrips each day from your folio. Your key spellcasting attribute for infernal pactbreaker spells is Intelligence, and they are divine infernal pactbreaker spells.', 'Infernal Pactbreaker Dedication'),
        { className: 'Infernal Pactbreaker', attribute: 'int', tradition: 'divine', type: 'prepared', cantrips: 2 })
    expect('leitura: foco e "these spells" sem truques ficam de fora', [dedicationCasting('Your key spellcasting attribute for Rivethun focus spells is Wisdom.', 'Rivethun Emissary Dedication'),
        dedicationCasting('You gain the adapt self domain spell as a focus spell. Your key spellcasting attribute for these spells is Wisdom.', 'Cultivator Dedication')], [undefined, undefined])

    const { compileArchetypeCasters } = await import('../src/modules/character-builder/engine/spells.ts')
    const feat = (name, extra = {}) => ({ id: `feat:t-${name}`, name, type: 'feat', source: { id: 's' }, aon: { id: 'x' }, remaster: true, ...extra })
    const ctx = (mod) => ({ level: 8, mod: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0, ...mod }, keyAttribute: 'str', table: fixture['core/tables'].spellSlots.archetype, classByName: () => undefined })
    const hedge = feat('Hedge Mage Dedication', { feat: { archetype: ['Hedge Mage'], casting: { className: 'Hedge Mage', attributes: ['int', 'wis'], traditionSkill: true, type: 'prepared', cantrips: 2 } },
        rules: [{ key: 'ChoiceSet', flag: 'hedgeMage', choices: [{ value: { skill: 'nature', rank: 1 } }] }] })
    const run = (taken, choices, mod) => {
        const pending = []
        const caster = compileArchetypeCasters({ choices }, taken.map((entry) => ({ entry, slot: 'class-feat-2' })), ctx(mod), pending, [], new Set())[0]
        return { caster, pending: pending.map((p) => p.key) }
    }
    const h = run([hedge, feat('Basic Hedge Mage Spellcasting', { feat: { archetype: ['Hedge Mage'] } })], { 'class-feat-2/choice:hedgeMage': { value: 'nature' } }, { wis: 3, int: 2 })
    expect('Hedge Mage: Natureza dá primal; Sabedoria, a maior; espaço básico pela tabela', [h.caster.tradition, h.caster.attribute, h.caster.attributeChoice?.options, h.caster.perDay[0], h.caster.perDay[1] > 0], ['primal', 'wis', ['int', 'wis'], 2, true])
    expect('Hedge Mage sem a perícia: a tradição fica pendente na escolha da dedicação', run([hedge], {}, { int: 3 }).pending, ['class-feat-2/choice:hedgeMage'])
    const prophet = feat('Prophet of Kalistrade Dedication', { feat: { archetype: ['Prophet of Kalistrade'], casting: { className: 'Prophet of Kalistrade', attribute: 'cha', tradition: 'occult', type: 'spontaneous', cantrips: 2 } } })
    expect('Prophet of Kalistrade: o patamar se chama Basic Prophet Spellcasting', run([prophet, feat('Basic Prophet Spellcasting', { feat: { archetype: ['Prophet of Kalistrade'] } })], {}, { cha: 3 }).caster.perDay[1] > 0, true)
    const gunner = feat('Beast Gunner Dedication', { feat: { archetype: ['Beast Gunner'], casting: { className: 'Beast Gunner', attributes: ['cha', 'int'], traditions: ['arcane', 'primal'], type: 'spontaneous', cantrips: 1 } } })
    const g = run([gunner], { 'spell-tradition-beast-gunner': { value: 'primal' } }, { int: 2 })
    expect('Beast Gunner: tradição da lista fechada e opções para a tela', [g.caster.tradition, g.caster.traditionOptions, g.caster.attribute], ['primal', ['arcane', 'primal'], 'int'])
}

console.log('Magia caseira (importada fora do catálogo)')
{
    const { customLabel } = await import('../src/modules/character-builder/engine/custom.ts')
    expect('o slug vira nome legível; id do catálogo não muda', [customLabel('custom:banishing-touch'), customLabel('custom:illuminate'), customLabel('spell:spell-1')], ['Banishing Touch', 'Illuminate', undefined])
}

console.log('Listas de magia a carregar (Mythic Magic escolhe de qualquer tradição)')
{
    const { spellTraditions } = await import('../src/modules/character-builder/engine/catalog.ts')
    const caster = { tradition: 'arcane' }
    const open = { tradition: null, choices: [{ key: 'innate:feat:feat-7292:0', list: { tradition: null, maxRank: 2 } }] }
    const closed = { tradition: 'occult', choices: [{ key: 'innate:x:0', list: { tradition: 'occult', cantrip: true } }] }
    expect('só as tradições dos conjuradores; com lista aberta, as quatro', [spellTraditions({ casters: [caster], innate: [closed] }), spellTraditions({ casters: [caster], innate: [open] })],
        [['arcane', 'occult'], ['arcane', 'divine', 'occult', 'primal']])
}

console.log('Predicado de posse do Foundry (Ranger Expertise, Player Core pg. 152)')
{
    const { ownedPredicate } = await import('../src/modules/character-builder/engine/feats.ts')
    const pred = [{ or: ['feat:initiate-warden', 'feature:vindicator'] }]
    expect('com o talento: vale; sem: não vale; termo desconhecido: não avalia', [ownedPredicate(pred, new Set(['initiate-warden'])), ownedPredicate(pred, new Set()), ownedPredicate(['target:enemy'], new Set())], [true, false, null])
}

console.log('F9.10: permissão de legado por livro')
{
    const legacyBook = 'source:source-1'
    const remasterBook = 'source:source-2'
    const settings = { ...serverStore.DEFAULT_MESA_RULES, sources: { allow: [remasterBook], legacy: [legacyBook] } }
    R('lista de legado valida e remove duplicatas', { sources: { allow: [remasterBook], legacy: [legacyBook, 'errado', legacyBook] } }, settings)
    const old = { id: 'spell:spell-1', name: 'Teste', type: 'spell', remaster: false, source: { id: legacyBook } }
    expect('legado vale por padrão, sem lista nem interruptor', [clientRules.allowedAtTable(old, noBooks), clientRules.allowedAtTable(old, { ...noBooks, legacy: false, sources: { allow: [remasterBook] } })], [true, true])
    expect('mesa antiga com lista de legado não restringe outro livro', clientRules.allowedAtTable({ ...old, source: { id: 'source:source-3' } }, settings), true)
    expect('veto do GM vence', clientRules.allowedAtTable(old, { ...settings, sources: { ...settings.sources, deny: [legacyBook] } }), false)
    const sup = { ...old, id: 'spell:spell-9', superseded: true }
    const succ = { id: 'spell:spell-10', name: 'Teste R', type: 'spell', remaster: true, replaces: 'spell-1', aon: { id: 'spell-10' }, source: { id: remasterBook } }
    const { pickerEditions } = await import('../src/modules/character-builder/remaster.ts')
    expect('seletor: legado sem sucessor entra, substituído some (também sem regras da mesa)', [pickerEditions([old, sup, succ], noBooks).map((e) => e.id), pickerEditions([{ ...old, id: 'spell:spell-2' }, sup], null).map((e) => e.id)], [['spell:spell-10'], ['spell:spell-2']])
    const spell = { ...hf, spellcasting: { class: { prepared: { 1: [old.id, old.id] } } } }
    const spellRules = { ...rules, get: (id) => id === old.id ? old : rules.get(id) }
    const count = (mesaRules) => compileBuild(spell, { rules: spellRules, mesaRules }).warnings.filter((w) => w.code === 'LEGACY_NOT_ALLOWED' && w.entryId === old.id).length
    expect('magia preparada duas vezes de livro vetado avisa uma vez; sem veto não avisa', [count({ ...noBooks, sources: { allow: [], deny: [legacyBook] } }), count(settings)], [1, 0])
}

console.log('F9.10: vínculos da AON nos pacotes')
{
    const { buildRulePackages } = await import('../api/_lib/rules-packages.js')
    const row = (n, remaster, extra = {}) => ({
        id: 'feat:feat-' + n, aon_id: 'feat-' + n, category: 'feat', name: 'Teste ' + n,
        source_id: remaster ? 'source-2' : 'source-1', remaster, traits: ['General'], data: {}, ...extra,
    })
    const entries = [row(1, false, { data: { remaster_ids: ['feat-3', 'feat-4', 'feat-5', 'spell-9', 'feat-99'] } }),
        row(2, false), row(3, true, { legacy_ids: ['feat-1'] }), row(4, true), row(5, true, { removed_at: '2026-01-01' }),
        row(6, true, { name: 'Teste 2' }), row(9, true, { id: 'spell:spell-9', aon_id: 'spell-9', category: 'spell' })]
    const { files } = buildRulePackages({ version: 'test', entries, mechanics: new Map(), sources: [], tables: {} })
    const links = JSON.parse(files['core/remaster.json'])
    expect('pacote liga todos os sucessores da AON da categoria que estão publicados', links.map((l) => [l.id, l.targets.map((t) => [t.id, t.list])]),
        [['feat:feat-1', [['feat:feat-3', 'feats/general'], ['feat:feat-4', 'feats/general']]]])
    expect('seletor recebe indicação da revisão publicada', JSON.parse(files['feats/general.json']).find((e) => e.aon.id === 'feat-1').superseded, true)
    const { chosenRuleIds, convertRuleIds, legacyLinks, pickerEditions } = await import('../src/modules/character-builder/remaster.ts')
    const legacyBook = 'source:source-1'
    const remasterBook = 'source:source-2'
    const settings = { ...serverStore.DEFAULT_MESA_RULES, sources: { allow: [remasterBook], legacy: [legacyBook] } }
    const list = JSON.parse(files['feats/general.json'])
    const old = list.find((e) => e.aon.id === 'feat-2')
    const revised = list.find((e) => e.aon.id === 'feat-3')
    expect('busca pelo nome legado alcança o sucessor com vínculo só de ida', list.find((e) => e.aon.id === 'feat-4').previousNames, ['Teste 1'])
    const offer = (rules, exceptions) => pickerEditions(list, rules, exceptions).map((e) => e.id)
    expect('seletor omite o legado substituído e mantém homônimo sem vínculo', [offer(settings).includes('feat:feat-1'), offer(settings).includes(old.id)], [false, true])
    expect('legado sem sucessor vale por padrão, inclusive sem as regras carregadas; o veto o tira', [offer(noBooks).includes(old.id), offer(null).includes(old.id), offer({ ...noBooks, sources: { allow: [], deny: [old.source.id] } }).includes(old.id)], [true, true, false])
    expect('exceção do personagem libera o livro vetado para esta escolha', offer({ ...noBooks, sources: { allow: [], deny: [old.source.id] } }, new Set([old.id])).includes(old.id), true)
    // Way of the Drifter: G&G (way-7, legado) e G&G Remastered (way-1) sem vínculo na AON; Time: o mesmo mistério Remaster
    // em Divine Mysteries (mystery-22) e Dark Archive Remastered (mystery-23).
    const opt = (id, type, name, remaster) => ({ id: `${type}:${id}`, type, name, remaster, source: { id: remaster ? remasterBook : legacyBook }, aon: { id } })
    const ways = [opt('way-1', 'way', 'Way of the Drifter', true), opt('way-7', 'way', 'Way of the Drifter', false), opt('way-8', 'way', 'Way of the Pistolero', false)]
    expect('seletor: o Remaster homônimo do mesmo tipo substitui o legado sem vínculo', pickerEditions(ways, null).map((e) => e.id), ['way:way-1', 'way:way-8'])
    expect('seletor: a reimpressão Remaster fica só a mais recente', pickerEditions([opt('mystery-22', 'mystery', 'Time', true), opt('mystery-23', 'mystery', 'Time', true)], null).map((e) => e.id), ['mystery:mystery-23'])
    expect('seletor: característica genérica homônima não se substitui', pickerEditions([opt('class-feature-1', 'class-feature', 'Weapon Expertise', true), opt('class-feature-2', 'class-feature', 'Weapon Expertise', true)], null).length, 2)
    expect('pacote anterior usa legacy_id e rejeita referência a outra categoria', legacyLinks([revised, { ...revised, id: 'feat:feat-12', replaces: 'class-1' }]).map((l) => l.id), ['feat:feat-1'])

    const legacy = 'spell:spell-1', next = 'spell:spell-2'
    const draft = { ...empty, name: legacy, choices: { pick: { id: legacy, qualifier: legacy }, text: { value: legacy } },
        inventory: [{ key: legacy, item: legacy, qty: 3, acquired: 'given', customName: legacy, container: legacy, material: { id: legacy }, runes: { property: [legacy] } }],
        companions: [{ key: legacy, kind: 'other', name: legacy, type: legacy, choices: { x: { id: legacy } } }],
        spellcasting: { class: { prepared: { 1: [legacy, next, legacy] }, repertoire: { 1: [next, legacy] }, signature: [legacy], spellbook: [legacy] } },
        origin: { deity: legacy, languages: [legacy] }, class: { id: legacy, dual: legacy }, formulas: [legacy, next] }
    const changed = convertRuleIds(draft, new Map([[legacy, next]]))
    expect('varre os campos de referência', [...chosenRuleIds(changed)], [next])
    expect('preserva chaves, quantidade e texto livre', [changed.name, changed.inventory[0].key, changed.inventory[0].container, changed.inventory[0].customName, changed.inventory[0].qty,
        changed.companions[0].name, changed.companions[0].key, changed.choices.pick.qualifier, changed.choices.text.value], [legacy, legacy, legacy, legacy, 3, legacy, legacy, legacy, legacy])
    expect('preserva espaços preparados repetidos e deduplica coleções', [changed.spellcasting.class.prepared[1], changed.spellcasting.class.repertoire[1], changed.formulas],
        [[next, next, next], [next], [next]])
    expect('conversão mantém o rascunho anterior intacto e é idempotente', [draft.spellcasting.class.prepared[1], convertRuleIds(changed, new Map([[legacy, next]]))], [[legacy, next, legacy], changed])
}

console.log('Motor: atributos do elenco (gabarito: export do Pathbuilder)')
const ATTR = { Str: 'str', Dex: 'dex', Con: 'con', Int: 'int', Wis: 'wis', Cha: 'cha' }
const lower = (list) => (list ?? []).map((a) => ATTR[a])
let castChecked = 0
for (const file of readdirSync(new URL('../public/characters/', import.meta.url)).filter((f) => f.endsWith('.json'))) {
    const b = JSON.parse(readFileSync(new URL(`../public/characters/${file}`, import.meta.url), 'utf8')).build
    const anc = find('core/ancestries', b.ancestry)
    const bg = find('core/backgrounds', b.background)
    const cls = find('core/classes', b.class)
    if (!anc || !bg || !cls) {
        console.log(`  --   ${b.name}: ${[!anc && b.ancestry, !bg && b.background, !cls && b.class].filter(Boolean).join(', ')} fora do catálogo Remaster (legado)`)
        continue
    }
    const bd = b.abilities.breakdown
    if (![bd.ancestryFree, bd.ancestryBoosts, bd.backgroundBoosts, bd.classBoosts].some((g) => g?.length)) {
        console.log(`  --   ${b.name}: export sem a memória dos boosts de origem e classe (atributos editados à mão no Pathbuilder)`)
        continue
    }
    const listedFlaws = anc.ancestry.flaws ?? []
    const alternate = (bd.ancestryBoosts ?? []).length === 0 && (anc.ancestry.boosts ?? []).some((x) => x !== 'free')
    const state = base({
        level: b.level,
        origin: { ancestry: anc.id, background: bg.id, alternateBoosts: alternate || undefined, voluntaryFlaws: lower(bd.ancestryFlaws).filter((f) => !listedFlaws.includes(f)) },
        class: { id: cls.id, keyAttribute: lower(bd.classBoosts)[0] },
        choices: Object.fromEntries([
            ['boosts-ancestry', { boosts: lower(bd.ancestryFree) }],
            ['boosts-background', { boosts: lower(bd.backgroundBoosts) }],
            ...Object.entries(bd.mapLevelledBoosts).map(([lvl, list]) => [`boosts-${lvl}`, { boosts: lower(list) }]),
        ]),
    })
    const got = compileBuild(state, ctx).attributes
    const scores = Object.fromEntries(Object.keys(got.mod).map((a) => [a, attributeScore(got.mod[a], got.partial[a])]))
    const want = Object.fromEntries(Object.keys(got.mod).map((a) => [a, b.abilities[a]]))
    expect(`${b.name}: atributos`, scores, want)
    expect(`${b.name}: PV da ancestralidade e da classe`, [anc.ancestry.hp, cls.class.hp], [b.attributes.ancestryhp, b.attributes.classhp])
    castChecked++
}
expect('elenco conferido (ao menos 5 personagens Remaster)', castChecked >= 5, true)

console.log('Motor: slots de talento do elenco (M2, gabarito: export do Pathbuilder)')
// As duas mesas usam Free Archetype e Mítico (F0.3). Ancestry Paragon fica desligado: o elenco usa o TALENTO geral
// "Ancestral Paragon", não a variante (com ela, sobrariam slots no 3/7/11… em todos).
const castMesa = { ...serverStore.DEFAULT_MESA_RULES, variants: { ...serverStore.DEFAULT_MESA_RULES.variants, freeArchetype: true, mythic: { enabled: true, progression: 'level' } } }
const SLOT_LABEL = [[/^Free Archetype (\d+)$/, 'archetype'], [/^Mythic Feat (\d+)$/, 'mythic'], [/^Skill Feat (\d+)$/, 'skill'], [/^Skill Lessons (\d+)$/, 'skill'], [/^General Feat (\d+)$/, 'general'], [/^Combat Flexibility$/, 'flexibility']]
let unknownFeats = 0
for (const file of readdirSync(new URL('../public/characters/', import.meta.url)).filter((x) => x.endsWith('.json'))) {
    const b = JSON.parse(readFileSync(new URL(`../public/characters/${file}`, import.meta.url), 'utf8')).build
    const cls = find('core/classes', b.class)
    if (!cls) continue
    const choices = {}
    for (const ft of b.feats) {
        const label = ft[4]
        if (!label || ft[5] === 'childChoice' || label === 'Heritage Feat' || label.startsWith('BACKGROUND_')) continue
        let key = null
        for (const [re, kind] of SLOT_LABEL) { const m = re.exec(label); if (m) key = `${kind}-feat-${m[1] ?? ft[3]}` }
        let m = new RegExp(`^${b.class} Feat (\\d+)$`).exec(label)
        if (m) key = `class-feat-${m[1]}`
        m = /^(.+) Feat (\d+)$/.exec(label)
        if (!key && m) key = `ancestry-feat-${m[2]}`
        if (!key) continue
        const entry = rules.byName(ft[0], 'feat')
        if (entry) choices[key] = { id: entry.id }
        else unknownFeats++
        choices[`__expect:${key}`] = true
    }
    const expected = Object.keys(choices).filter((k) => k.startsWith('__expect:')).map((k) => k.slice(9))
    for (const k of Object.keys(choices)) if (k.startsWith('__expect:')) delete choices[k]
    const fa = expected.some((k) => k.startsWith('archetype-'))
    const state = base({ level: b.level, class: { id: cls.id }, origin: { ancestry: find('core/ancestries', b.ancestry)?.id }, choices, options: { variants: { freeArchetype: fa } } })
    const out = compileBuild(state, { rules, mesaRules: castMesa })
    const got = out.featSlots.filter((x) => x.level <= b.level).map((x) => x.key).sort()
    expect(`${b.name}: slots de talento iguais aos do Pathbuilder`, got, [...expected].sort())
    const phantom = out.pending.filter((p) => /-feat-\d+$/.test(p.key) && choices[p.key])
    expect(`${b.name}: nenhuma pendência fantasma nos slots preenchidos`, phantom.map((p) => p.key), [])
}
console.log(`  (${unknownFeats} talentos do elenco fora do recorte Remaster: conteúdo legado)`)

console.log('Motor: progressão da classe e talentos (proficiências por nível)')
{
    const { characterActions } = await import('../src/modules/character-builder/sections/characterActions.ts')
    const { BOUNTY_HUNTER_DEDICATION, MONSTER_HUNTER } = await import('../src/modules/character-builder/engine/feats.ts')
    const hunter = find('core/classes', 'Ranger')
    const huntPrey = find('core/actions', 'Hunt Prey')
    const grantHuntPrey = { key: 'GrantItem', uuid: 'Compendium.pf2e.actionspf2e.Item.Hunt Prey' }
    const bounty = { id: BOUNTY_HUNTER_DEDICATION, name: 'Bounty Hunter Dedication', type: 'feat', level: 2, aon: { id: 'feat-6281' },
        remaster: true, source: { id: 'source:source-227', page: 191 }, traits: ['Archetype', 'Dedication'], rules: [
            grantHuntPrey, { key: 'GrantItem', uuid: 'Compendium.pf2e.feats-srd.Item.Monster Hunter', grantId: MONSTER_HUNTER, predicate: ['feature:hunt-prey'] },
        ] }
    const monster = { id: MONSTER_HUNTER, name: 'Monster Hunter', type: 'feat', level: 1, aon: { id: 'feat-4863' },
        remaster: true, source: { id: huntPrey.source.id, page: 157 }, traits: ['Ranger'] }
    const rangerDedication = { ...bounty, id: 'feat:feat-5087', name: 'Ranger Dedication', aon: { id: 'feat-5087' }, rules: [grantHuntPrey] }
    const actionIndex = buildRulesIndex([[bounty, monster, rangerDedication], ...Object.values(fixture).filter(Array.isArray)], fixture['core/languages'])
    const bountyBuild = (classId, level = 2, extra = {}) => base({ level, class: { id: classId }, choices: { 'class-feat-2': { id: bounty.id }, ...extra } })
    const summarize = (state) => {
        const compiled = compileBuild(state, { rules: actionIndex })
        const actions = characterActions({ state, compiled, index: actionIndex }, fixture['core/actions'])
        return { compiled, actions, hunt: actions.find((a) => a.entry.id === huntPrey.id) }
    }
    const fighterBounty = summarize(bountyBuild(fighter.id))
    expect('Bounty Hunter concede Hunt Prey de 1 ação', fighterBounty.hunt?.entry.actions, '1')
    expect('Bounty Hunter sem Hunt Prey prévio não recebe Monster Hunter', fighterBounty.compiled.taken.some((t) => t.entry.id === monster.id), false)
    expect('Bounty Hunter ainda planejado não concede Hunt Prey', summarize(bountyBuild(fighter.id, 1)).hunt, undefined)
    const rangerBounty = summarize(bountyBuild(hunter.id))
    expect('Patrulheiro tem Hunt Prey e ganha a melhoria Monster Hunter', rangerBounty.hunt?.monsterHunter, true)
    expect('Hunt Prey aparece uma vez com as duas fontes', rangerBounty.hunt?.sources.map((s) => s.name), [hunter.name, bounty.name])
    expect('Monster Hunter é melhoria e não ação à parte', rangerBounty.actions.some((a) => a.entry.id === monster.id), false)
    expect('Bounty Hunter também reconhece a ação da Ranger Dedication anterior',
        summarize(bountyBuild(fighter.id, 4, { 'class-feat-2': { id: rangerDedication.id }, 'class-feat-4': { id: bounty.id } })).hunt?.monsterHunter, true)
    expect('Reactive Strike do Guerreiro aparece como reação', fighterBounty.actions.find((a) => a.entry.name === 'Reactive Strike')?.entry.actions, 'reaction')
}
const ghan = JSON.parse(readFileSync(new URL('../public/characters/ghanburi10.json', import.meta.url), 'utf8')).build
const f10 = compileBuild(base({ level: 10, class: { id: fighter.id } }), ctx)
const P = ghan.proficiencies
expect('Fighter 10: Percepção, salvaguardas, armas e armaduras iguais ao Ghan Buri', {
    perception: f10.proficiency.perception, fortitude: f10.proficiency.fortitude, reflex: f10.proficiency.reflex, will: f10.proficiency.will,
    simple: f10.proficiency.attacks.simple, martial: f10.proficiency.attacks.martial, heavy: f10.proficiency.defenses.heavy, unarmored: f10.proficiency.defenses.unarmored,
}, { perception: P.perception / 2, fortitude: P.fortitude / 2, reflex: P.reflex / 2, will: P.will / 2, simple: P.simple / 2, martial: P.martial / 2, heavy: P.heavy / 2, unarmored: P.unarmored / 2 })
const toughness = rules.byName('Toughness', 'feat')
const fleet = rules.byName('Fleet', 'feat')
const withFeats = compileBuild({ ...hf, level: 3, choices: { ...hf.choices, 'general-feat-3': { id: toughness.id } } }, ctx)
// Toughness: PV máximo + nível (FlatModifier "@actor.level").
expect('Toughness soma o nível aos PV', withFeats.stats.hp.total - compileBuild({ ...hf, level: 3 }, ctx).stats.hp.total, 3)
expect('Fleet soma 5 ao deslocamento', compileBuild({ ...hf, level: 3, choices: { ...hf.choices, 'general-feat-3': { id: fleet.id } } }, ctx).stats.speed.total, 30)
const canny = rules.byName('Canny Acumen', 'feat')
const cannyOut = compileBuild({ ...hf, level: 3, choices: { ...hf.choices, 'general-feat-3': { id: canny.id }, 'general-feat-3/choice:cannyAcumen': { value: 'system.saves.will.rank' } } }, ctx)
expect('Canny Acumen (escolha Vontade) deixa Vontade perita', cannyOut.proficiency.will, 2)
expect('Canny Acumen sem escolha vira pendência', compileBuild({ ...hf, level: 3, choices: { ...hf.choices, 'general-feat-3': { id: canny.id } } }, ctx).pending.some((p) => p.key === 'general-feat-3/choice:cannyAcumen'), true)
const battleMed = rules.byName('Battle Medicine', 'feat')
const bm = compileBuild({ ...hf, level: 2, choices: { ...hf.choices, 'skill-feat-2': { id: battleMed.id } } }, ctx)
expect('Battle Medicine sem treino em Medicina reprova o pré-requisito', bm.warnings.some((w) => w.code === 'PREREQ_FAIL' && w.ref === 'skill-feat-2'), true)
// O pré-requisito vale com os números finais: perícia dada por ajuste à mão (a importação da Ficha) aprova o talento.
const bmAdj = compileBuild({ ...hf, level: 2, choices: { ...hf.choices, 'skill-feat-2': { id: battleMed.id } },
    manual: { adjustments: [{ id: 'imp-skill-medicine', label: 'Medicina', reason: 'teste', effect: { kind: 'proficiency', target: 'skill:medicine', value: 1 } }] } }, ctx)
expect('treino em Medicina por ajuste aprova o Battle Medicine', bmAdj.warnings.some((w) => w.code === 'PREREQ_FAIL' && w.ref === 'skill-feat-2'), false)
{
    const { evaluatePrereqs } = await import('../src/modules/character-builder/engine/prereqs.ts')
    const pctx = { level: 10, has: new Set(['giant', 'divine font']), skillRank: (s) => ({ nature: 3, occultism: 3 })[s] ?? 0, loreRank: () => 0, stat: {}, attribute: {} }
    const res = (t, extra = {}) => evaluatePrereqs(t, { ...pctx, ...extra }).result
    expect('série com "or" é uma alternativa só ("A, B, or C")', res('Master in Occultism, Master in Nature, or Master in Religion'), 'ok')
    expect('a opção sem rank herda o da anterior ("master in Nature, Occultism, or Religion")', res('master in Religion, Occultism, or Arcana'), 'ok')
    expect('vírgula sem "or" continua exigindo os dois', res('master in Nature, master in Religion'), 'fail')
    expect('subclasse pelo nome da opção ("Giant instinct")', res('Giant instinct'), 'ok')
    expect('fonte divina: qualquer uma das duas', res('harmful font or healing font'), 'ok')
    // Celestial Magic (feat-4558) na AON: "Angelkin, Lawbringer, Musetouched, or or another lineage feat…". Estourava a pilha.
    expect('"or or" repetido da AON não entra em recursão e não aprova sozinho', res('Angelkin, Lawbringer, Musetouched, or or another lineage feat associated with celestials'), 'unknown')
    expect('com uma das linhagens, aprova', evaluatePrereqs('Angelkin, Lawbringer, Musetouched, or or another lineage feat associated with celestials', { ...pctx, has: new Set(['musetouched']) }).result, 'ok')
    expect('"can\'t have a patron deity" com divindade reprova', res('can’t have a patron deity', { deity: 'deity:1' }), 'fail')
    // Dedicações legadas e de arquétipo (Bard Dedication legada: "Charisma 14"; Duelist, Bullet Dancer).
    expect('valor de atributo legado: "Charisma 14" = +2', [res('Charisma 14', { attribute: { cha: 2 } }), res('Charisma 14', { attribute: { cha: 1 } })], ['ok', 'fail'])
    const prof = { proficiency: { simple: 1, martial: 0, light: 1, unarmored: 2, unarmed: 1 } }
    expect('categoria de arma e armadura', [res('trained in martial weapons', prof), res('trained in light armor and simple weapons', prof), res('trained in medium armor and martial weapons', prof)], ['fail', 'ok', 'fail'])
    expect('dois ranks com "and"', [res('expert in unarmored defense and trained in unarmed attack', prof), res('expert in unarmored defense and trained in martial weapons', prof)], ['ok', 'fail'])
    expect('sem a proficiência no contexto, fica para conferir', res('trained in martial weapons'), 'unknown')
    expect('conjuração só aprova', [res('ability to cast spells', { casting: { any: true, slots: false, classFeature: false } }), res('ability to cast spells from spell slots', { casting: { any: true, slots: false, classFeature: false } }),
        res('ability to cast focus spells', { focusPool: true })], ['ok', 'unknown', 'ok'])
}
{
    // Pedido de descrição: a opção do catálogo vai com a categoria da AON (o material "Bone" ≠ o fascínio "Bone").
    const { descriptionRequest } = await import('../src/modules/character-builder/components/descriptionRequest.ts')
    const { splitCategoryTag } = await import('../api/_lib/feat-core.js')
    const bone = { id: 'grim-fascination:grim-fascination-1', name: 'Bone', type: 'grim-fascination', aon: { id: 'grim-fascination-1' }, source: { id: 's' }, remaster: true }
    expect('opção de classe pede com a categoria', descriptionRequest(bone), { type: 'special', name: 'Bone [grim-fascination]' })
    expect('talento continua pelo nome', descriptionRequest({ ...bone, type: 'feat', level: 2 }).name, 'Bone')
    expect('o servidor separa a etiqueta e só aceita categoria conhecida', [splitCategoryTag('Bone [grim-fascination]'), splitCategoryTag('Bone [qualquer-coisa]')], [{ name: 'Bone', category: 'grim-fascination' }, null])
}
const wrong = compileBuild({ ...hf, level: 2, choices: { ...hf.choices, 'class-feat-2': { id: toughness.id } } }, ctx)
expect('talento geral no slot de classe avisa', wrong.warnings.some((w) => w.code === 'WRONG_SLOT'), true)

const versatile = find('core/heritages', 'Versatile Human')
const vh = compileBuild({ ...hf, origin: { ...hf.origin, heritage: versatile.id } }, ctx)
expect('Versatile Human abre a escolha de talento geral', vh.featChildren.some((c) => c.kind === 'feat' && c.parent.startsWith('awarded:')), true)
const cavernOut = compileBuild({ ...hf, origin: { ancestry: find('core/ancestries', 'Elf').id, heritage: find('core/heritages', 'Cavern Elf').id, background: artist.id } }, ctx)
expect('Cavern Elf dá visão no escuro (Sense da herança)', cavernOut.senses.some((x) => /darkvision/i.test(x)), true)
expect('aviso igual não repete', new Set(vh.warnings.map((w) => w.code + w.message)).size, vh.warnings.length)

console.log('Magias: conjurador da classe contra o export (F5)')
const tables = fixture['core/tables']
const ctxSpells = { rules, tables, classOptions: fixture['core/class-features'] }
for (const [file, extraCantrips] of [['thalos10.json', 0], ['woyd7.json', 0], ['nathaniel10.json', 0], ['loki7.json', 1]]) {
    const b = JSON.parse(readFileSync(new URL(`../public/characters/${file}`, import.meta.url), 'utf8')).build
    const cls = find('core/classes', b.class)
    const exp = b.spellCasters.find((c) => c.name === b.class)
    const key = lower(b.abilities.breakdown.classBoosts)[0]
    const out = compileBuild(base({ level: b.level, class: { id: cls.id, keyAttribute: key } }), ctxSpells)
    const caster = out.casters[0]
    expect(`${b.name}: tradição e tipo`, [caster?.tradition, caster?.type], [exp.magicTradition, exp.spellcastingType])
    expect(`${b.name}: atributo de conjuração`, caster?.attribute, exp.ability)
    // Cleric: a proficiência de conjuração segue a doutrina, que ainda não é calculada (aviso no motor).
    if (b.class !== 'Cleric') expect(`${b.name}: proficiência de conjuração`, caster?.rank, exp.proficiency / 2)
    // Loki tem um truque a mais que vem de talento, não da tabela (achado da F1).
    const want = [...exp.perDay]
    want[0] -= extraCantrips
    expect(`${b.name}: magias por dia (tabela da AON)`, caster?.perDay.slice(0, want.length), want)
}
const alarm = fixture['spells/arcane'].find((x) => x.name === 'Alarm')
const wizard = find('core/classes', 'Wizard') ?? find('core/classes', 'Magus')
const alarmOut = compileBuild(base({ level: 1, class: { id: wizard.id, keyAttribute: 'int' }, spellcasting: { class: { prepared: { 1: [alarm.id] } } } }), ctxSpells)
expect('magia da lista certa não avisa tradição (a AON grava "Arcane")', alarmOut.warnings.some((w) => w.code === 'SPELL_TRADITION'), false)
const focusList = fixture['spells/focus']
const focusSpells = focusList.filter((x) => x.remaster && !(x.traits ?? []).includes('Cantrip')).slice(0, 4).map((x) => x.id)
const fOut = compileBuild({ ...hf, spellcasting: { focus: { repertoire: { 1: focusSpells } } } }, ctxSpells)
expect('pool de foco = magias de foco, até 3 (Player Core pg. 298)', fOut.focus.points, Math.min(3, focusSpells.length))
// Magias conhecidas pela regra de cada classe (texto da AON de "Spellcasting", "Spellbook", "Familiar", "Dirge" e "Spell Repertoire").
const knownOf = (className, level, keyAttribute) => {
    const cls = find('core/classes', className)
    if (!cls) return undefined
    return compileBuild(base({ level, class: { id: cls.id, keyAttribute } }), ctxSpells).casters[0]?.known
}
expect('Cleric conhece a lista divina inteira (Player Core pg. 108)', knownOf('Cleric', 1, 'wis')?.kind, 'list')
{
    // Ações por perícia (páginas Remaster da AON, Player Core cap. 4).
    const { SKILL_ACTIONS, SKILL_INTRO } = await import('../src/modules/character-builder/components/skillRules.ts')
    const { SKILL_ATTRIBUTE } = await import('../src/modules/character-builder/engine/types.ts')
    expect('toda perícia tem ações e frase', Object.keys(SKILL_ATTRIBUTE).filter((k) => !SKILL_ACTIONS[k] || !SKILL_INTRO[k]), [])
    expect('Intimidação: Demoralize sem treino', SKILL_ACTIONS.intimidation.untrained.map((a) => a.name), ['Coerce', 'Demoralize'])
    expect('Ladroagem: abrir fechadura só treinado', SKILL_ACTIONS.thievery.trained.some((a) => a.name === 'Pick a Lock'), true)
}
{
    // Subir de nível diz por que cada número mudou, pelas parcelas.
    const { changeWhy } = await import('../src/modules/character-builder/components/levelDiff.ts')
    expect('motivo: grau que troca de nome e parcela que muda', changeWhy({ total: 5, parts: [{ label: 'Treinado', value: 3 }, { label: 'CON', value: 2 }] },
        { total: 9, parts: [{ label: 'Especialista', value: 6 }, { label: 'CON', value: 3 }] }), 'Treinado → Especialista · CON +1')
    expect('motivo: PV por nível sem o multiplicador', changeWhy({ total: 24, parts: [{ label: 'Classe × 3', value: 24 }, { label: 'CON × 3', value: 0 }] },
        { total: 32, parts: [{ label: 'Classe × 4', value: 32 }, { label: 'CON × 4', value: 0 }] }), 'Classe +8')
}
{
    // Avisos legíveis: elemento de regra do Foundry vira frase; escolha sem lugar diz a vaga e o nome.
    const { effectMessage, orphanMessage } = await import('../src/modules/character-builder/engine/warnText.ts')
    expect('elemento de regra do Foundry não aparece cru', /ItemAlteration/.test(effectMessage('Poison Weapon', 'ItemAlteration')), false)
    expect('texto de regra fica entre aspas', effectMessage('X', 'Trained in Crafting').includes('"Trained in Crafting"'), true)
    const feat = fixture['feats/general'][0]
    expect('escolha sem lugar diz a vaga e o talento', orphanMessage('class-feat-4', { id: feat.id }, rules).startsWith(`Talento de classe do nível 4 (${feat.name})`), true)
    const orphan = compileBuild(base({ choices: { 'class-feat-4': { id: feat.id } } }), ctx).warnings.find((w) => w.code === 'ORPHAN_CHOICE')
    expect('o motor usa a frase da escolha sem lugar', orphan?.message.includes('class-feat-4'), false)
}
{
    // Penalidade de armadura (Player Core pg. 271-272): FOR e DES; Flexible poupa Acrobacia e Atletismo; Noisy mantém Furtividade.
    expect('penalidade de armadura só nas perícias de FOR e DES', armorSkillPenalty({ checkPenalty: -2 }),
        { acrobatics: -2, athletics: -2, stealth: -2, thievery: -2 })
    expect('Flexible poupa Acrobacia e Atletismo', armorSkillPenalty({ checkPenalty: -1, traits: ['Flexible'] }), { stealth: -1, thievery: -1 })
    expect('com a Força exigida não há penalidade', armorSkillPenalty({ checkPenalty: 0, rawCheckPenalty: -3 }), {})
    expect('Noisy mantém a penalidade em Furtividade mesmo com a Força', armorSkillPenalty({ checkPenalty: 0, rawCheckPenalty: -3, traits: ['Noisy'] }), { stealth: -3 })
    const plate = find('items/armor', 'Full Plate')
    const fighter = find('core/classes', 'Fighter')
    const armored = compileBuild(base({ level: 1, class: { id: fighter.id, keyAttribute: 'str' }, inventory: [{ key: 'a', item: plate.id, qty: 1, worn: true }] }), ctx)
    expect('Full Plate sem a Força 4: −3 em Atletismo pelo motor', armored.skillPenalty.athletics, -3)
}
{
    // Gunslinger (Guns & Gears pg. 105): perito em armas de fogo e bestas simples e marciais pela MartialProficiency da
    // classe; Gunslinger Weapon Mastery (5º) as sobe a mestre pelo ActiveEffectLike da característica.
    const gun = find('core/classes', 'Gunslinger')
    const xbow = { id: 'item:t-xbow', name: 'Test Crossbow', type: 'item', source: { id: 's' }, aon: { id: 'x' }, remaster: true, item: { category: 'Weapons', weapon: { die: '1d8', group: 'Crossbow', range: 120, category: 'Martial', damageType: 'Piercing', traitsRaw: [] } } }
    const bow = { ...xbow, id: 'item:t-bow', name: 'Test Bow', item: { ...xbow.item, weapon: { ...xbow.item.weapon, group: 'Bow' } } }
    const mastery = { id: 'class-feature:t-gwm', name: 'Gunslinger Weapon Mastery', type: 'class-feature', source: { id: 's' }, aon: { id: 'x' }, remaster: true,
        rules: [{ key: 'ActiveEffectLike', mode: 'upgrade', path: 'system.proficiencies.attacks.martial-firearms-crossbows.rank', value: 3 }] }
    const gunR = { ...gun, class: { ...gun.class, features: [...gun.class.features.filter((f) => f.name !== 'Gunslinger Weapon Mastery'), { level: 5, name: 'Gunslinger Weapon Mastery', id: mastery.id }] } }
    const gunRules = { ...rules, get: (id) => ({ [xbow.id]: xbow, [bow.id]: bow, [mastery.id]: mastery, [gun.id]: gunR })[id] ?? rules.get(id) }
    const rankOf = (level, item) => {
        const out = compileBuild(base({ level, class: { id: gun.id, keyAttribute: 'dex' }, inventory: [{ key: 'w', item: item.id, qty: 1 }] }), { ...ctx, rules: gunRules })
        const st = out.equipment.strikes.find((x) => x.name === item.name)
        return Math.round(((st?.attackParts.find((p) => p.label === 'Proficiência' || p.label === 'Proficiency')?.value ?? 0) - level) / 2)
    }
    expect('Gunslinger: besta marcial perita no 1º e mestre no 5º; arco marcial só treinado', [rankOf(1, xbow), rankOf(5, xbow), rankOf(1, bow)], [2, 3, 1])
}
{
    // Divindade (Player Core pg. 108; Player Core 2 pg. 86): o Cleric pede a divindade e treina a perícia dela.
    const cleric = find('core/classes', 'Cleric')
    const god = { ...fixture['core/deities'][0], deity: { skill: 'deception', favoredWeapon: ['Whip'], sanctification: { options: ['unholy'], required: false } } }
    const withGod = { ...rules, get: (id) => (id === god.id ? god : rules.get(id)) }
    const clericOf = (origin) => compileBuild(base({ level: 1, class: { id: cleric.id, keyAttribute: 'wis' }, origin: { ...base().origin, ...origin } }), { ...ctxSpells, rules: withGod })
    expect('Cleric sem divindade fica com a pendência', clericOf({}).pending.some((p) => p.key === 'class-deity'), true)
    const chosen = clericOf({ deity: god.id })
    expect('Cleric com divindade: sem pendência e treinado na perícia dela', [chosen.pending.some((p) => p.key === 'class-deity'), chosen.skills.rank.deception >= 1], [false, true])
    // Arma favorecida (Player Core pg. 108 e 112): treinada no 1º nível; Warpriest especialista no 7º e mestre no 19º.
    const clericR = { ...cleric, class: { ...cleric.class, attacks: { ...cleric.class.attacks, deity: 1 } } }
    const warpriest = { ...fixture['core/class-features'].find((e) => e.name === 'Warpriest' && e.remaster !== false), doctrine: { steps: [{ level: 7, proficiencies: [{ target: 'deity-weapon', rank: 2 }] }, { level: 19, proficiencies: [{ target: 'deity-weapon', rank: 3 }] }] } }
    const godRules = { ...rules, get: (id) => (id === god.id ? god : id === clericR.id ? clericR : id === warpriest.id ? warpriest : rules.get(id)) }
    const priestAt = (level) => compileBuild(base({ level, class: { id: cleric.id, keyAttribute: 'wis' }, origin: { ...base().origin, deity: god.id }, choices: { 'class-choice:doctrine': { id: warpriest.id } } }), { ...ctxSpells, rules: godRules, classOptions: [...fixture['core/class-features'].filter((e) => e.id !== warpriest.id), warpriest] })
    expect('arma favorecida: treinada no 1º, especialista no 7º e mestre no 19º (Warpriest)', [1, 7, 19].map((l) => priestAt(l).proficiency.weapons?.whip ?? 0), [1, 2, 3])
    // "At 13th level, if you gain the divine defense class feature, you also gain expert proficiency in light and medium armor".
    // (A doutrina de teste só tem os degraus da arma; o treino do 1º vem dos dados reais.)
    expect('Warpriest: armadura leve e média expert no 13º, com o Divine Defense', [12, 13].map((l) => [priestAt(l).proficiency.defenses.light, priestAt(l).proficiency.defenses.medium]), [[0, 0], [2, 2]])
    // Divindade da mesa (auditoria das classes, 2): perícia divina e arma favorita informadas, sem erro de catálogo.
    const ordem = clericOf({ deity: 'custom:ordem', custom: { deity: { name: 'Ordem', skill: 'stealth', weapon: 'Rapier' } } })
    expect('divindade da mesa: sem pendência nem erro, perícia divina treinada', [ordem.pending.some((p) => p.key === 'class-deity'), ordem.warnings.some((w) => w.code === 'ENTRY_NOT_FOUND'), ordem.skills.rank.stealth], [false, false, 1])
    // A fonte divina escolhida com divindade da mesa (sem dados de culto) não fica órfã ao subir de nível sem o Heal preparado.
    const ordemFont = compileBuild(base({ level: 8, class: { id: cleric.id, keyAttribute: 'wis' }, origin: { ...base().origin, deity: 'custom:ordem', custom: { deity: { name: 'Ordem', skill: 'stealth' } } }, choices: { 'class-divine-font': { value: 'heal' } } }), { ...ctxSpells, rules: withGod })
    expect('divindade da mesa: fonte divina escolhida vale sem o Heal preparado', [ordemFont.warnings.some((w) => w.code === 'ORPHAN_CHOICE'), ordemFont.pending.some((p) => p.key === 'class-divine-font')], [false, false])
    const ordemState = base({ origin: { deity: 'custom:ordem', custom: { deity: { name: 'Ordem', skill: 'stealth', weapon: 'Rapier', junk: 1 } } } })
    expect('divindade da mesa: os dois sanitizadores guardam o mesmo', [serverSanitize.sanitizeBuildState(ordemState)?.origin.custom, clientSanitize.sanitizeBuildState(ordemState)?.origin.custom],
        [{ deity: { name: 'Ordem', skill: 'stealth', weapon: 'Rapier' } }, { deity: { name: 'Ordem', skill: 'stealth', weapon: 'Rapier' } }])
    expect('divindade da mesa: perícia fora das 16 é descartada', serverSanitize.sanitizeBuildState(base({ origin: { custom: { deity: { name: 'X', skill: 'lore:x' } } } }))?.origin.custom, { deity: { name: 'X' } })
    // Ruffian (Player Core pg. 166): "You're trained in Intimidation and medium armor"; o Foundry só traz a perícia.
    const rogue = find('core/classes', 'Rogue')
    const ruffian = compileBuild(base({ level: 1, class: { id: rogue.id, keyAttribute: 'dex' }, choices: { 'class-choice:racket': { id: 'racket:racket-7' } } }), { ...ctxSpells, rules })
    expect('Ruffian: treinado em armadura média no 1º', ruffian.proficiency.defenses.medium, 1)
    // Fencer (Player Core 2 pg. 161: "You are trained in Deception") e Imperial (pg. 152: "Bloodline Skills Arcana,
    // Society"): o Foundry põe "class:swashbuckler" e "não veio do Crossblooded Evolution" como predicado do treino.
    const swashFencer = compileBuild(base({ level: 3, class: { id: find('core/classes', 'Swashbuckler').id, keyAttribute: 'dex' }, choices: { 'class-choice:style': { id: 'style:style-9' } } }), { ...ctxSpells, rules })
    expect('Fencer: treinado em Deception pelo estilo', swashFencer.skills.rank.deception, 1)
    expect('Stylish Tricks: Deception entre as opções do 3º', swashFencer.skillSlots.find((s) => s.key === 'skill-increase-3-stylish')?.options.includes('skill:deception'), true)
    // Monastic Archer Stance (Player Core 2 pg. 118): treinado em longbow e shortbow; expert com Expert Strikes (Monk 5º).
    const archer = (level) => compileBuild(base({ level, class: { id: find('core/classes', 'Monk').id, keyAttribute: 'dex' }, choices: { 'class-feat-1': { id: 'feat:feat-5978' } } }), { ...ctxSpells, rules }).proficiency.weapons ?? {}
    expect('Monastic Archer Stance: longbow e shortbow treinados no 1º, expert no 5º', [archer(1).longbow, archer(1).shortbow, archer(5).longbow], [1, 1, 2])
    // Elven Weapon Familiarity (Player Core pg. 49): longbow, rapier e shortbow contam como simples (Monk expert no 5º).
    const elfMonk = compileBuild(base({ level: 5, class: { id: find('core/classes', 'Monk').id, keyAttribute: 'dex' }, choices: { 'ancestry-feat-1': { id: 'feat:feat-4407' } } }), { ...ctxSpells, rules })
    expect('Elven Weapon Familiarity: rapier no rank das simples', [elfMonk.proficiency.attacks.simple, elfMonk.proficiency.weapons?.rapier], [2, 2])
    // Surki Weapon Familiarity (Howl of the Wild pg. 50): "one additional common weapon of your choice from the axe or hammer
    // group" conta como simples se marcial. Regras copiadas do catálogo (o recorte não traz a lista do Surki).
    const surki = { id: 'feat:feat-5387', name: 'Surki Weapon Familiarity', type: 'feat', level: 1, traits: ['Surki'], aon: { id: 'feat-5387' }, rules: [
        { key: 'ChoiceSet', flag: 'weapon', choices: { filter: ['item:rarity:common', { or: ['item:group:axe', 'item:group:hammer'] }, { not: 'item:base:light-hammer' }], itemType: 'weapon', slugsAsValues: true } },
        { key: 'MartialProficiency', slug: 'martial-surki-weapons', sameAs: 'simple', definition: [{ or: [{ and: ['item:group:pick', 'item:category:martial'] }, { and: ['item:base:{item|flags.system.rulesSelections.weapon}', 'item:category:martial'] }, 'item:base:light-hammer', 'item:base:sickle', 'item:base:scythe'] }] },
    ] }
    const surkiRules = buildRulesIndex([[surki], ...Object.values(fixture).filter(Array.isArray)], fixture['core/languages'])
    const greataxe = fixture['items/weapons'].find((e) => e.name === 'Greataxe' && e.remaster !== false) ?? find('items/weapons', 'Greataxe')
    const surkiWizard = (choices) => compileBuild(base({ level: 1, class: { id: find('core/classes', 'Wizard').id, keyAttribute: 'int' },
        choices: { 'ancestry-feat-1': { id: surki.id }, ...choices } }), { ...ctxSpells, rules: surkiRules })
    const { itemMatches: surkiMatches } = await import('../src/modules/character-builder/engine/itemPredicate.ts')
    const sword = fixture['items/weapons'].find((e) => e.name === 'Longsword')
    const surkiSlot = surkiWizard({}).featChildren.find((c) => c.key === 'ancestry-feat-1/choice:weapon')
    expect('Surki: a arma é escolha que não vai para o inventário', [surkiSlot?.kind, surkiSlot?.grants, surkiMatches(greataxe, surkiSlot.itemFilter), surkiMatches(sword, surkiSlot.itemFilter)], ['item', false, true, false])
    const surkiAxe = surkiWizard({ 'ancestry-feat-1/choice:weapon': { id: greataxe.id } })
    expect('Surki: Wizard treinado no greataxe escolhido e nas fixas (sickle, scythe)', [surkiAxe.proficiency.weapons?.greataxe, surkiAxe.proficiency.weapons?.sickle, surkiAxe.proficiency.weapons?.scythe], [1, 1, 1])
    expect('Surki sem escolha: nenhuma arma no lugar da escolha', Object.keys(surkiWizard({}).proficiency.weapons ?? {}).some((k) => k.includes('{')), false)
    // Student of Archery (Spore War Player's Guide pg. 14): a arma à distância escolhida conta como simples se marcial.
    const archery = { id: 'background:background-526', name: 'Student of Archery', type: 'background', rarity: 'rare', aon: { id: 'background-526' }, rules: [
        { key: 'ChoiceSet', flag: 'weapon', choices: { filter: ['item:ranged', { nor: ['item:magical', 'item:trait:consumable'] }], itemType: 'weapon', slugsAsValues: true } },
        { key: 'MartialProficiency', slug: 'martial-student-of-archery-weapon', sameAs: 'simple', definition: [{ or: ['item:base:{item|flags.system.rulesSelections.weapon}', 'item:category:martial'] }] },
    ] }
    const longbow = fixture['items/weapons'].find((e) => e.name === 'Longbow')
    const archeryRules = buildRulesIndex([[archery], ...Object.values(fixture).filter(Array.isArray)], fixture['core/languages'])
    const archer1 = (choices) => compileBuild(base({ level: 1, class: { id: find('core/classes', 'Wizard').id, keyAttribute: 'int' }, origin: { ...base().origin, background: archery.id }, choices }), { ...ctxSpells, rules: archeryRules })
    const archerySlot = archer1({}).featChildren.find((c) => c.key === 'background/choice:weapon')
    expect('Student of Archery: arma à distância escolhida no antecedente', [archerySlot?.kind, archerySlot?.grants, surkiMatches(longbow, archerySlot.itemFilter), surkiMatches(sword, archerySlot.itemFilter)], ['item', false, true, false])
    expect('Student of Archery: Wizard treinado no longbow escolhido', archer1({ 'background/choice:weapon': { id: longbow.id } }).proficiency.weapons?.longbow, 1)
    const animistClass = find('core/classes', 'Animist')
    if (animistClass) expect('Animist: a conjuração mista calculada não avisa "casting: mixed"', compileBuild(base({ level: 1, class: { id: animistClass.id, keyAttribute: 'wis' } }), { ...ctxSpells, rules }).warnings.some((w) => /casting: mixed/.test(w.message)), false)
    // Barrow's Edge (Rival Academies pg. 17): a arma concedida é item, não talento; o motor avisa em vez de abrir vaga.
    const barrow = compileBuild(base({ level: 1, class: { id: find('core/classes', 'Exemplar').id, keyAttribute: 'str' }, choices: { 'class-choice:ikon:1': { id: 'ikon:ikon-2' } } }), { ...ctxSpells, rules })
    expect("Barrow's Edge: a arma concedida não vira escolha de talento", barrow.featChildren.some((c) => c.key.endsWith('/choice:grantedIkon')), false)
    expect("Barrow's Edge: a arma concedida avisa", barrow.warnings.some((w) => w.code === 'UNSUPPORTED_EFFECT' && /Barrow's Edge/.test(w.message)), true)
    const imperial = compileBuild(base({ level: 1, class: { id: find('core/classes', 'Sorcerer').id, keyAttribute: 'cha' }, choices: { 'class-choice:bloodline': { id: 'bloodline:bloodline-27' } } }), { ...ctxSpells, rules })
    expect('Imperial: treinado em Arcana e Society pela linhagem', [imperial.skills.rank.arcana, imperial.skills.rank.society], [1, 1])
    expect('a arma favorecida não deixa aviso de efeito não calculado', chosen.warnings.some((w) => w.ref === 'class-deity' && w.code === 'UNSUPPORTED_EFFECT'), false)
    const { deriveRuleData: derive } = await import('../api/_lib/rules-derived.js')
    expect('classe da AON: arma da divindade e armadura que a doutrina muda sem aviso', derive('class', { attack_proficiency: ["Trained in the favored weapon of your deity. If your deity's favored weapon is uncommon, you also gain access to that weapon."], defense_proficiency: ['Untrained in all armor, though your doctrine might alter this'] }, {}),
        { class: { attacks: { deity: 1 }, defenses: { light: 0, medium: 0, heavy: 0 } } })
    expect('doutrina da AON: "expert proficiency with your deity\'s favored weapon"', derive('doctrine', {}, { markdown: "- **Fourth Doctrine (11th)** You gain expert proficiency with your deity's favored weapon, simple weapons, and unarmed attacks." }).doctrine.steps[0].proficiencies.find((p) => p.target === 'deity-weapon'), { target: 'deity-weapon', rank: 2 })
    expect('santificação que a divindade não permite avisa', clericOf({ deity: god.id, sanctification: 'holy' }).warnings.some((w) => w.code === 'SANCTIFICATION'), true)
    const { deriveRuleData } = await import('../api/_lib/rules-derived.js')
    const iomedae = deriveRuleData('deity', { attribute: ['Strength', 'Constitution'], skill: ['Intimidation'], favored_weapon: ['Longsword'], divine_font: ['Heal'],
        domain: ['Confidence', 'Duty', 'Might'], domain_primary: ['Confidence', 'Might'], domain_alternate: ['Duty'], sanctification: ['holy'], sanctification_raw: ' must choose holy' }, {})
    expect('divindade da AON: perícia, arma, fonte, domínios e santificação', iomedae.deity,
        { attributes: ['str', 'con'], skill: 'intimidation', favoredWeapon: ['Longsword'], font: ['heal'], domains: ['Confidence', 'Might'], alternateDomains: ['Duty'], sanctification: { options: ['holy'], required: true } })
    expect('"can choose holy or unholy" não obriga', deriveRuleData('deity', { sanctification_raw: ' can choose holy or unholy' }, {}).deity.sanctification, { options: ['holy', 'unholy'], required: false })
}
{
    // Magias inatas (Player Core pg. 298), lidas do texto da AON do talento ou da herança.
    const { innateSpells } = await import('../api/_lib/rules-derived.js')
    const feat = (body) => `<title level="1">[X](/Feats.aspx?ID=1)</title>\n\n**Source** [Player Core](/Sources.aspx?ID=216) pg. 1\n\n---\n\n${body}`
    const firstWorld = feat('Your connection to the First World grants you a primal innate spell, much like those of the fey. Choose one cantrip from the [primal](/SpellLists.aspx?Tradition=4) spell list. You can cast this spell as a primal innate spell at will. A cantrip is heightened to a spell rank equal to half your level rounded up.')
    expect('First World Magic: um truque da lista primal, à vontade', innateSpells(firstWorld), [{ list: { tradition: 'primal', cantrip: true }, tradition: 'primal', uses: 0, cantrip: true }])
    const arcaneSense = feat('Your study of magic allows you to instinctively sense its presence. You can cast 1st-rank [detect magic](/Spells.aspx?ID=1485) at will as an arcane innate spell. If you\'re a master in [Arcana](/Skills.aspx?ID=35), the spell is heightened to 3rd rank; if you\'re legendary, it is heightened to 4th rank.')
    expect('Arcane Sense: rank 1 à vontade, 3º com Arcanismo mestre e 4º com lendário', innateSpells(arcaneSense),
        [{ spells: ['spell-1485'], tradition: 'arcane', rank: 1, uses: 0, heighten: [{ skill: 'arcana', skillRank: 3, rank: 3 }, { skill: 'arcana', skillRank: 4, rank: 4 }] }])
    const seer = '<title level="1" right="Heritage">[Seer Elf](/Heritages.aspx?ID=242)</title>\n\n<traits>\n\n</traits>\n\n**Source** [Player Core](/Sources.aspx?ID=216) pg. 47\n\nYou have an inborn ability to detect and understand magical phenomena. You can cast the [_detect magic_](/Spells.aspx?ID=66) cantrip as an arcane innate spell at will. A cantrip is heightened to a spell rank equal to half your level rounded up.'
    expect('herança sem "---": o corpo vem depois do livro', innateSpells(seer), [{ spells: ['spell-66'], tradition: 'arcane', uses: 0, cantrip: true }])
    const celestial = feat('You possess celestial magic. Choose two of the following spells: [_clear mind_](/Spells.aspx?ID=1469), [_everlight_](/Spells.aspx?ID=1518), or [_sure footing_](/Spells.aspx?ID=1708). You can use each of the chosen spells once per day as 2nd-rank divine [innate spells](/Rules.aspx?ID=279).')
    expect('Celestial Magic: duas entre as citadas, rank 2, 1×/dia', innateSpells(celestial),
        [{ spells: ['spell-1469', 'spell-1518', 'spell-1708'], choose: 2, tradition: 'divine', rank: 2, uses: 1 }])
    const colugo = feat('You can cast your choice of [_gentle landing_](/Spells.aspx?ID=1542) or [_jump_](/Spells.aspx?ID=1580) as a [primal](/Traits.aspx?ID=676) innate spell once per day. At 9th level, these spells are heightened to 3rd rank.')
    expect('escolha entre duas e elevação no 9º nível', innateSpells(colugo), [{ spells: ['spell-1542', 'spell-1580'], choose: 1, tradition: 'primal', uses: 1, heighten: [{ level: 9, rank: 3 }] }])
    const dream = feat('Choose [_dream message_](/Spells.aspx?ID=1503) or [_sleep_](/Spells.aspx?ID=1675) upon taking this feat; you learn this spell as a 4th-rank occult innate spell that you can cast once per day. You become trained in the spell attack modifier and spell DC statistics, and your spellcasting attribute for these spells is Wisdom.')
    expect('atributo dito no texto (Sabedoria)', innateSpells(dream)[0]?.attribute, 'wis')
    const wellspring = '**Source** [Player Core](/Sources.aspx?ID=216) pg. 51\n\nChoose [arcane](/SpellLists.aspx?Tradition=1), [divine](/SpellLists.aspx?Tradition=2), or [occult](/SpellLists.aspx?Tradition=3). You gain one cantrip from that magical tradition\'s spell list. You can cast this spell as an innate spell at will, as a spell of your chosen tradition.'
    expect('tradição à escolha do jogador', innateSpells(wellspring), [{ list: { traditions: ['arcane', 'divine', 'occult'], cantrip: true }, uses: 0, cantrip: true }])
    const notes = []
    expect('benefício a escolher fica de fora e avisa', [innateSpells(feat('Select one of the following benefits when you gain this feat. You gain 2nd-rank [_enlarge_](/Spells.aspx?ID=1514) as a primal innate spell.'), notes), notes.length], [[], 1])

    // Motor: conjurador inato por fonte, treinado (especialista no 12º), Carisma, truque na metade do nível.
    const gnomeFeat = { id: 'feat:feat-4425', name: 'First World Magic', type: 'feat', level: 1, traits: ['Gnome'], source: { id: 'source:source-216' }, aon: { id: 'feat-4425' }, remaster: true,
        innate: [{ list: { tradition: 'primal', cantrip: true }, tradition: 'primal', uses: 0, cantrip: true }] }
    const sense = { id: 'feat:feat-5119', name: 'Arcane Sense', type: 'feat', level: 1, traits: ['General', 'Skill'], source: { id: 'source:source-216' }, aon: { id: 'feat-5119' }, remaster: true,
        innate: [{ spells: ['spell-1485'], tradition: 'arcane', rank: 1, uses: 0, heighten: [{ skill: 'arcana', skillRank: 3, rank: 3 }, { skill: 'arcana', skillRank: 4, rank: 4 }] }] }
    const seerElf = { id: 'heritage:heritage-242', name: 'Seer Elf', type: 'heritage', source: { id: 'source:source-216' }, aon: { id: 'heritage-242' }, remaster: true,
        innate: [{ spells: ['spell-66'], tradition: 'arcane', uses: 0, cantrip: true }] }
    const innateRules = buildRulesIndex([...Object.values(fixture).filter(Array.isArray), [gnomeFeat, sense, seerElf]], fixture['core/languages'])
    const { compileInnate } = await import('../src/modules/character-builder/engine/spells.ts')
    const mod = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 3 }
    const run = (sources, level, choices = {}, arcana = 1, spellRank) => {
        const pending = [], warnings = [], used = new Set(), missing = new Set()
        const out = compileInnate(sources.map((entry) => ({ entry, level: 1 })), base({ level, choices }), { level, mod, skillRank: (s) => (s === 'arcana' ? arcana : 0), spells: (id) => innateRules.get(id), spellRank }, pending, warnings, used, missing)
        return { out, pending, warnings, used, missing }
    }
    const pick = run([gnomeFeat], 1)
    expect('First World Magic sem escolha: pendência do truque', pick.pending.map((p) => p.key), ['innate:feat:feat-4425:0'])
    const chosen = run([gnomeFeat], 5, { 'innate:feat:feat-4425:0:0': { id: 'spell:spell-1565' } })
    expect('truque inato escolhido: Ignition no rank 3 (metade do nível 5), à vontade', chosen.out[0].spells, [{ id: 'spell:spell-1565', rank: 3, uses: 0 }])
    expect('CD inata = 10 + nível + treinado + CAR', [chosen.out[0].dc, chosen.out[0].attack, chosen.out[0].attribute], [10 + 5 + 2 + 3, 5 + 2 + 3, 'cha'])
    expect('a escolha conta como usada (não vira órfã)', chosen.used.has('innate:feat:feat-4425:0:0'), true)
    expect('no 12º nível, especialista', run([gnomeFeat], 12).out[0].rank, 2)
    // Ataque e CD de magia são uma estatística só (Player Core pg. 298): vale o grau da classe quando é maior, e o
    // atributo segue Carisma (auditoria 12).
    const innateAt = (level, spellRank) => { const c = run([gnomeFeat], level, {}, 1, spellRank).out[0]; return [c.rank, c.attack, c.dc, c.attribute] }
    expect('mago especialista no 7º: inata especialista, com CAR', innateAt(7, 2), [2, 7 + 4 + 3, 10 + 7 + 4 + 3, 'cha'])
    expect('mestre no 15º', innateAt(15, 3), [3, 15 + 6 + 3, 10 + 15 + 6 + 3, 'cha'])
    expect('lendário no 19º', innateAt(19, 4), [4, 19 + 8 + 3, 10 + 19 + 8 + 3, 'cha'])
    expect('sem classe conjuradora: treinado no 11º, especialista no 12º', [innateAt(11, 0)[0], innateAt(12, 0)[0]], [1, 2])
    const wrong = run([gnomeFeat], 1, { 'innate:feat:feat-4425:0:0': { id: 'spell:spell-1554' } })
    expect('Heal não é truque primal: avisa', wrong.warnings.some((w) => w.code === 'INNATE_CHOICE'), true)
    expect('Arcane Sense treinado: detect magic no rank 1', run([sense], 7).out[0].spells[0].rank, 1)
    expect('Arcane Sense com Arcanismo mestre: rank 3', run([sense], 7, {}, 3).out[0].spells[0].rank, 3)
    expect('Seer Elf cita o id legado: vale o detect magic Remaster', run([seerElf], 3).out[0].spells, [{ id: 'spell:spell-1485', rank: 2, uses: 0 }])
}
{
    // Magias da subclasse no repertório: Sorcerous Gifts (Player Core 2 pg. 147-149), dentro das vagas; Granted Spells do
    // mistério (Player Core 2 pg. 134) e da mente consciente (Dark Archive pg. 9), por fora.
    const { grantedRepertoire } = await import('../api/_lib/rules-derived.js')
    const gifts = '**Sorcerous Gifts**\n- **Cantrip** [Shield](/Spells.aspx?ID=1671)\n- **1st** [Fear](/Spells.aspx?ID=1524)\n- **2nd** see Draconic Exemplars below\n\n**Bloodline Spells**\n\n<title level="2">Draconic Exemplars </title>\n<table> <tr> <th>Draconic Exemplar</th> <th>Tradition</th> <th>Bloodline Skill</th> <th>Sorcerous Gifts</th> </tr> <tr> <td>Arcane</td> <td>Arcane</td> <td>Arcana</td> <td>2nd: [_blazing bolt_](/Spells.aspx?ID=1450)</td> </tr> <tr> <td>Divine</td> <td>Divine</td> <td>Religion</td> <td>2nd: [_augury_](/Spells.aspx?ID=1445)</td> </tr> </table>'
    const notes = []
    expect('dons da linhagem, com o rank da tabela do exemplar por tradição', [grantedRepertoire(gifts, notes), notes], [[
        { rank: 0, spell: 'spell-1671' }, { rank: 1, spell: 'spell-1524' },
        { rank: 2, spell: 'spell-1450', tradition: 'arcane' }, { rank: 2, spell: 'spell-1445', tradition: 'divine' }], []])
    const elemental = []
    grantedRepertoire('**Sorcerous Gifts**\n- **Cantrip** see Elemental Influences below\n', elemental)
    expect('linha sem magia e sem tabela por tradição vira aviso', elemental.length, 1)

    const sorc = find('core/classes', 'Sorcerer')
    const withGrants = (id, grantedSpells) => ({ ...rules, get: (x) => (x === id ? { ...rules.get(id), grantedSpells } : rules.get(x)) })
    const aberrant = 'bloodline:bloodline-19'
    const sRules = withGrants(aberrant, [{ rank: 0, spell: 'spell-1671' }, { rank: 1, spell: 'spell-1524' }, { rank: 2, spell: 'spell-1450' }, { rank: 3, spell: 'spell-1553' }])
    const s3 = compileBuild(base({ level: 3, class: { id: sorc.id, keyAttribute: 'cha' }, choices: { 'class-choice:bloodline': { id: aberrant } } }), { ...ctxSpells, rules: sRules }).casters[0]
    expect('Sorcerer 3: dons do truque ao rank 2 (o rank 3 ainda não)', s3?.granted?.map((g) => g.rank), [0, 1, 2])
    expect('Sorcerer 3: o dom ocupa uma vaga do repertório', s3?.known?.perRank?.slice(0, 3), [s3.perDay[0] - 1, s3.perDay[1] - 1, s3.perDay[2] - 1])
    const oracle = find('core/classes', 'Oracle')
    if (oracle) {
        const flames = 'mystery:mystery-16'
        const oRules = withGrants(flames, [{ rank: 0, spell: 'spell-1565' }, { rank: 1, spell: 'spell-1457' }])
        const o1 = compileBuild(base({ level: 1, class: { id: oracle.id, keyAttribute: 'cha' }, choices: { 'class-choice:mystery': { id: flames } } }), { ...ctxSpells, rules: oRules }).casters[0]
        expect('Oracle: as magias do mistério somam por fora das vagas', [o1?.granted?.length, o1?.known?.perRank?.[1]], [2, o1?.perDay[1]])
    }
}
expect('Wizard: grimório com 10 truques e 5 magias no 1º nível (Player Core pg. 192)', [knownOf('Wizard', 1, 'int')?.cantrips, knownOf('Wizard', 1, 'int')?.spells], [10, 5])
expect('Wizard: duas magias a mais por nível (5 + 2 × 4 no 5º)', knownOf('Wizard', 5, 'int')?.spells, 13)
if (find('core/classes', 'Witch')) expect('Witch: o familiar é o livro (Player Core pg. 178)', [knownOf('Witch', 1, 'int')?.kind, knownOf('Witch', 1, 'int')?.cantrips], ['book', 10])
// Elevação sem ganho (Player Core pg. 297): Echo Jump (rank 3, Heightened +2) num espaço de rank 4 vale, mas avisa; no 5, ganha.
{
    const wiz = find('core/classes', 'Wizard')
    const at = (rank) => compileBuild(base({ level: 9, class: { id: wiz.id, keyAttribute: 'int' }, spellcasting: { class: { prepared: { [rank]: ['spell:spell-2481'] } } } }), ctxSpells)
        .warnings.some((w) => w.code === 'HEIGHTEN_NO_GAIN')
    expect('Echo Jump (+2) no rank 4: aviso de elevação sem ganho', at(4), true)
    expect('Echo Jump (+2) no rank 5: ganha, sem aviso', at(5), false)
}
// Foco concedido pelo texto da AON (focusGrants.gen.ts): Grave Spells dá Necrotic Bomb e os truques Create Thrall e
// Thrall Charge, e a fascinação Bone dá Bone Spear ("you start with a focus pool of 2 Focus Points", Impossible Magic pg. 27).
{
    const necro = find('core/classes', 'Necromancer')
    const out = compileBuild(base({ level: 1, class: { id: necro.id, keyAttribute: 'int' }, choices: { 'class-choice:grim-fascination': { id: 'grim-fascination:grim-fascination-2' } } }), ctxSpells)
    expect('Necromancer 1 (Bone): 4 magias de foco concedidas', out.focus.granted.map((g) => g.from).sort(), ['Bone', 'Grave Spells', 'Grave Spells', 'Grave Spells'])
    const sorc = find('core/classes', 'Sorcerer')
    const s1 = compileBuild(base({ level: 1, class: { id: sorc.id, keyAttribute: 'cha' }, choices: { 'class-choice:bloodline': { id: 'bloodline:bloodline-19' } } }), ctxSpells)
    expect('Sorcerer Aberrant 1: só a magia inicial da linhagem (Player Core 2 pg. 149)', s1.focus.granted.length, 1)
    // Dons pelo elemento (Player Core 2 pg. 151, "Elemental Influences") e pelo gênio (Advanced Player's Guide pg. 138).
    const sorcAt = (level, bloodline, flag, value) => compileBuild(base({ level, class: { id: sorc.id, keyAttribute: 'cha' },
        choices: { 'class-choice:bloodline': { id: `bloodline:${bloodline}` }, ...(value ? { [`awarded:${bloodline}/choice:${flag}`]: { value } } : {}) } }), ctxSpells)
    const giftIds = (c) => (c.casters[0]?.granted ?? []).map((g) => `${g.rank}:${g.id.slice(6)}`).sort()
    const noteCount = (c) => c.warnings.filter((w) => /variable|Elemental Influences/.test(w.message)).length
    const el = sorcAt(7, 'bloodline-24', 'elementalBloodline', 'fire'), elNone = sorcAt(7, 'bloodline-24', 'elementalBloodline')
    const elChild = elNone.featChildren.find((c) => c.key === 'awarded:bloodline-24/choice:elementalBloodline')
    expect('Sorcerer Elemental: os seis elementos na escolha; fogo no 7º dá ignition, breathe fire e fireball; sem nota de "see Elemental Influences"',
        [elChild?.options?.map((o) => o.value), giftIds(el), noteCount(el), elNone.pending.some((p) => p.key === elChild?.key)],
        [['air', 'earth', 'fire', 'metal', 'water', 'wood'], ['0:spell-1565', '1:spell-1457', '2:spell-1651', '3:spell-1530', '4:spell-1732'], 0, true])
    const gen = sorcAt(16, 'bloodline-11', 'genie', 'jabali')
    expect('Sorcerer Genie (shaitan) no 16º: revealing light, wall of stone e earthquake nos 2º, 5º e 8º', giftIds(gen).filter((g) => /^[258]:/.test(g)),
        ['2:spell-1653', '5:spell-1751', '8:spell-1507'])
    const witch = find('core/classes', 'Witch')
    const w1 = compileBuild(base({ level: 1, class: { id: witch.id, keyAttribute: 'int' } }), ctxSpells)
    expect('Witch: Hex Spells pede a escolha entre os dois hexes', w1.pending.some((p) => p.key === 'focus-choice:class-feature-773'), true)
    // Truque de maldição do patrono (Player Core, Witch: "You gain a hex cantrip determined by your choice of patron"): sem o
    // traço Focus no Remaster, mas entra no foco. Seneschal (War of Immortals pg. 62): manifest will no lugar dele, e a magia
    // da lição vira mais uma escolha livre do familiar.
    const hex = (id, name, traits) => ({ id, type: 'spell', name, level: 1, remaster: true, rarity: 'uncommon', traits: ['Cantrip', 'Concentrate', 'Hex', 'Witch', ...traits],
        spell: { rank: 1, focus: false, cantrip: true, ritual: false } })
    const hRules = buildRulesIndex([[hex('spell:spell-1892', 'Stoke the Heart', ['Emotion']), hex('spell:spell-2147', 'Manifest Will', ['Aura']),
        { id: 'archetype:archetype-284', type: 'archetype', name: 'Seneschal', level: 2, remaster: true, rarity: 'rare', traits: [] },
        { id: 'feat:feat-7247', type: 'feat', name: 'Seneschal Witch Dedication', level: 2, remaster: true, rarity: 'rare', traits: ['Archetype', 'Class', 'Dedication'],
            feat: { archetype: ['Seneschal'] }, rules: [], aon: { id: 'feat-7247' }, source: { id: 'source:source-1', page: 1 }, prerequisites: { text: 'Seneschal Witch' } }],
        ...Object.values(fixture).filter(Array.isArray)], fixture['core/languages'])
    const wit = (choices) => compileBuild(base({ level: 2, class: { id: witch.id, keyAttribute: 'int' },
        choices: { 'class-choice:patron': { id: 'patron:patron-12' }, ...choices } }), { ...ctxSpells, rules: hRules })
    const plain = wit({}), sen = wit({ 'class-archetype': { id: 'archetype:archetype-284' }, 'class-feat-2': { id: 'feat:feat-7247' } })
    expect('Witch (Faith\'s Flamekeeper): truque de maldição no foco e a magia do patrono concedida', [plain.focus.cantrips.map((x) => x.name), plain.casters[0].granted?.map((g) => g.id)],
        [['Stoke the Heart'], ['spell:spell-1470']])
    expect('Seneschal: manifest will no lugar do truque do patrono, sem a magia do patrono, uma magia a mais no familiar, dedicação sem aviso', [sen.focus.cantrips.map((x) => x.name),
        sen.casters[0].granted ?? [], sen.casters[0].known.spells - plain.casters[0].known.spells, sen.warnings.filter((w) => /PREREQ|CLASS_DEDICATION/.test(w.code) || w.code === 'UNSUPPORTED_EFFECT' && /Seneschal/.test(w.message)).length],
        [['Manifest Will'], [], 1, 0])
}
if (find('core/classes', 'Bard')) {
    const bard = compileBuild(base({ level: 5, class: { id: find('core/classes', 'Bard').id, keyAttribute: 'cha' } }), ctxSpells).casters[0]
    expect('Bard: repertório = espaços da tabela por rank (Player Core pg. 94)', bard?.known?.perRank, bard?.perDay)
}

console.log('Equipamento: Ghan Buri (gabarito: export do Pathbuilder) e regras de carga')
{
    const gb = JSON.parse(readFileSync(new URL('../public/characters/ghanburi10.json', import.meta.url), 'utf8')).build
    const bd = gb.abilities.breakdown
    const item = (name, type) => rules.byName(name, type)
    const state = base({
        level: gb.level,
        origin: { ancestry: find('core/ancestries', gb.ancestry)?.id, background: find('core/backgrounds', gb.background)?.id },
        class: { id: fighter.id, keyAttribute: 'str' },
        choices: {
            'boosts-ancestry': { boosts: lower(bd.ancestryFree) },
            'boosts-background': { boosts: lower(bd.backgroundBoosts) },
            ...Object.fromEntries(Object.entries(bd.mapLevelledBoosts).map(([lvl, list]) => [`boosts-${lvl}`, { boosts: lower(list) }])),
            'class-choice:weapon-group-5': { value: 'hammer' },
        },
        inventory: [
            { key: 'inv-1', item: item('Warhammer', 'weapon').id, qty: 1, acquired: 'given', equipped: true, runes: { potency: 2, striking: 1 } },
            { key: 'inv-2', item: item("Hero's Plate").id, qty: 1, acquired: 'given', worn: true, runes: { potency: 1, resilient: 1 } },
            { key: 'inv-3', item: item('Fortress Shield').id, qty: 1, acquired: 'given', worn: true },
        ],
        money: { pp: 0, gp: 15, sp: 0, cp: 0 },
    })
    const out = compileBuild(state, ctx)
    const hammer = out.equipment.strikes.find((x) => x.name === 'Warhammer')
    const want = gb.weapons.find((w) => w.name === 'Warhammer')
    expect('Warhammer: ataque (mestre pelo grupo martelo, FOR, +2)', hammer?.attack, want.attack)
    expect('Warhammer: dano fixo (FOR + especialização de mestre)', hammer?.damageBonus, want.damageBonus)
    expect('Warhammer: dado e dados (striking)', [hammer?.die, hammer?.dice], [want.die, 2])
    expect('CA com Hero\'s Plate +1 (base Full Plate)', out.stats.ac.total, gb.acTotal.acTotal)
    expect('resiliente soma 1 nas salvaguardas', out.stats.fortitude.parts.find((x) => /resil/i.test(x.label))?.value, gb.mods.Fortitude['Item Bonus'])
    expect('escudo fica fora da CA', out.equipment.shield?.ac, Number(gb.acTotal.shieldBonus))
    expect('punho do catálogo entra nos golpes', out.equipment.strikes[0]?.name, 'Fist')
    const heavy = compileBuild({ ...state, inventory: Array.from({ length: 12 }, (_, i) => ({ key: `p-${i}`, item: item('Full Plate').id, qty: 1, acquired: 'bought' })) }, ctx)
    expect('carga acima de 10 + FOR avisa', heavy.warnings.some((w) => w.code === 'OVER_BULK'), true)
    expect('compra acima do dinheiro avisa', heavy.warnings.some((w) => w.code === 'NEGATIVE_MONEY'), true)
    // ABP (GM Core pg. 83, nível 10): ataque +2, dois dados, defesa +1, salvaguarda +1, Percepção +1 — sem runa nenhuma.
    const noRunes = { ...state, options: { variants: { abp: true } }, inventory: state.inventory.map((i) => ({ ...i, runes: {} })) }
    const abpOut = compileBuild(noRunes, ctx)
    const abpHammer = abpOut.equipment.strikes.find((x) => x.name === 'Warhammer')
    expect('ABP: martelo sem runa com o ataque e os dados do +2 Striking', [abpHammer?.attack, abpHammer?.dice], [want.attack, 2])
    expect('ABP: CA igual à do Hero\'s Plate +1', abpOut.stats.ac.total, gb.acTotal.acTotal)
    expect('ABP: Percepção ganha +1 no nível 7+', abpOut.stats.perception.total - out.stats.perception.total, 1)
    // Itens leves (auditoria 15): dez fazem 1 Volume e a sobra não conta (Player Core pg. 269). FOR +0: sobrecarregado acima
    // de 5, máximo 10. Cinco espadas longas (1 cada) mais N adagas (L), numa pilha ou separadas.
    {
        const sword = fixture['items/weapons'].find((w) => w.id === 'item:weapon-386')
        const dagger = fixture['items/weapons'].find((w) => w.id === 'item:weapon-358')
        const carry = (swords, daggers, stacked) => {
            const inv = [{ key: 'ls', item: sword.id, qty: swords, acquired: 'found' },
                ...(stacked ? (daggers ? [{ key: 'dg', item: dagger.id, qty: daggers, acquired: 'found' }] : []) : Array.from({ length: daggers }, (_, i) => ({ key: `dg-${i}`, item: dagger.id, qty: 1, acquired: 'found' })))]
            const r = compileBuild(base({ origin: { ancestry: human.id }, inventory: inv }), ctx)
            return [r.equipment.bulk.total, r.equipment.bulk.light, ['ENCUMBERED', 'OVER_BULK'].filter((c) => r.warnings.some((w) => w.code === c))]
        }
        for (const stacked of [true, false]) {
            const how = stacked ? 'numa pilha' : 'separadas'
            expect(`5 + 0 leves (${how})`, carry(5, 0, stacked), [5, 0, []])
            expect(`5 + 1 leve não sobrecarrega (${how})`, carry(5, 1, stacked), [5, 1, []])
            expect(`5 + 9 leves não sobrecarrega (${how})`, carry(5, 9, stacked), [5, 9, []])
            expect(`5 + 10 leves = 6, sobrecarregado (${how})`, carry(5, 10, stacked), [6, 0, ['ENCUMBERED']])
            expect(`5 + 11 leves = 6 + 1 L (${how})`, carry(5, 11, stacked), [6, 1, ['ENCUMBERED']])
            expect(`10 + 9 leves não passa do máximo (${how})`, carry(10, 9, stacked), [10, 9, ['ENCUMBERED']])
            expect(`10 + 10 leves passa do máximo (${how})`, carry(10, 10, stacked), [11, 0, ['OVER_BULK']])
        }
    }
    // Tamanho e Robust (auditoria 16): Large dobra os limites e trata 1 Volume como L e L como desprezível (Player Core
    // pg. 270); o Robust do Centaur soma 2 aos dois limites (Howl of the Wild pg. 29). Cada regra conferida à parte.
    {
        const sword = fixture['items/weapons'].find((w) => w.id === 'item:weapon-386')
        const dagger = fixture['items/weapons'].find((w) => w.id === 'item:weapon-358')
        const centaur = fixture['core/ancestries'].find((a) => a.id === 'ancestry:ancestry-73')
        const giant = { ...centaur, id: 'ancestry:test-large', name: 'Teste Large', aon: { id: 'test-large' } }
        const tiny = { ...centaur, id: 'ancestry:test-tiny', name: 'Teste Tiny', aon: { id: 'test-tiny' }, ancestry: { ...centaur.ancestry, size: 'Tiny' } }
        const sizeRules = buildRulesIndex([...Object.values(fixture).filter(Array.isArray), [giant, tiny]], fixture['core/languages'])
        const swords = (n) => [{ key: 'ls', item: sword.id, qty: n, acquired: 'found' }]
        const lim = (anc) => { const r = compileBuild(base({ origin: { ancestry: anc.id } }), { rules: sizeRules }); return [r.equipment.bulk.encumberedAt, r.equipment.bulk.max, r.attributes.mod.str] }
        const [hEnc, hMax, hStr] = lim(human)
        expect('humano: 5 + FOR e 10 + FOR, sem aumento', [hEnc, hMax], [5 + hStr, 10 + hStr])
        const [gEnc, gMax, gStr] = lim(giant)
        expect('Large sem Robust: limites dobrados', [gEnc, gMax], [(5 + gStr) * 2, (10 + gStr) * 2])
        const [cEnc, cMax, cStr] = lim(centaur)
        expect('Centaur (Large + Robust): dobrados e +2', [cEnc, cMax], [(5 + cStr) * 2 + 2, (10 + cStr) * 2 + 2])
        const [tEnc, tMax, tStr] = lim(tiny)
        expect('Tiny: metade, para baixo', [tEnc, tMax], [Math.floor((5 + tStr) / 2), Math.floor((10 + tStr) / 2)])
        const load = (anc, inv) => { const b = compileBuild(base({ origin: { ancestry: anc.id }, inventory: inv }), { rules: sizeRules }).equipment.bulk; return [b.total, b.light] }
        expect('humano: 3 espadas longas = 3', load(human, swords(3)), [3, 0])
        expect('Large: 3 espadas longas (1 cada) contam como 3 L', load(giant, swords(3)), [0, 3])
        expect('Large: 10 espadas longas = 1', load(giant, swords(10)), [1, 0])
        expect('Large: adaga (L) é desprezível', load(giant, [{ key: 'd', item: dagger.id, qty: 5, acquired: 'found' }]), [0, 0])
        expect('Centaur carrega como Large', load(centaur, swords(3)), [0, 3])
    }
    expect('mil moedas = 1 Volume (Player Core pg. 269)', compileBuild({ ...hf, money: { pp: 0, gp: 1999, sp: 0, cp: 0 } }, ctx).equipment.bulk.coins, 1)
    // Preço de runa (GM Core pg. 223–224): o item vale a base + cada runa no degrau atual; preços do catálogo da AON.
    // "Striking" é também o grupo sem preço: vale a variante com preço.
    const rune = (id, name, level, gp, sub = 'Fundamental Weapon Runes') => ({ id, name, type: 'equipment', level, rarity: 'common', traits: [], source: { id: 'source:test' }, aon: { id }, remaster: true,
        item: { category: 'Runes', subcategory: sub, ...(gp ? { price: { gp } } : {}) } })
    const runeRules = buildRulesIndex([...Object.values(fixture).filter(Array.isArray), [
        rune('item:equipment-2829', 'Striking', 4, 0), rune('item:equipment-2829-2659', 'Striking', 4, 65),
        rune('item:equipment-2830-2662', 'Weapon Potency (+1)', 2, 35), rune('item:equipment-2830-2663', 'Weapon Potency (+2)', 10, 935), rune('item:equipment-2838-x', 'Flaming', 8, 500, 'Weapon Property Runes'),
    ]], fixture['core/languages'])
    const hammerId = item('Warhammer', 'weapon').id
    const bought = compileBuild({ ...state, inventory: [{ key: 'inv-1', item: hammerId, qty: 1, acquired: 'bought', equipped: true, runes: { potency: 2, striking: 1, property: ['item:equipment-2838-x'] } }], money: { pp: 0, gp: 2000, sp: 0, cp: 0 } }, { rules: runeRules })
    const warhammerGp = rules.get(hammerId)?.item?.price?.gp ?? 0
    expect('runas compradas saem do dinheiro (+2, Striking, Flaming)', bought.equipment.money.spent, warhammerGp + 935 + 65 + 500)
    expect('runa fundamental usa a variante com preço', bought.equipment.items[0].runes.map((r) => r.price), [935, 65, 500])
    // Melhorar a runa vale o degrau novo, não a soma dos degraus (GM Core pg. 223–224).
    const potency = (n) => compileBuild({ ...state, inventory: [{ key: 'inv-1', item: hammerId, qty: 1, acquired: 'bought', runes: { potency: n } }], money: { pp: 0, gp: 2000, sp: 0, cp: 0 } }, { rules: runeRules }).equipment.money.spent
    expect('melhoria de runa +1 → +2 custa o degrau atual', [potency(1), potency(2)], [warhammerGp + 35, warhammerGp + 935])
    const given = compileBuild({ ...state, inventory: [{ key: 'inv-1', item: hammerId, qty: 1, acquired: 'given', runes: { potency: 2 } }] }, { rules: runeRules })
    expect('item ganho não desconta as runas', given.equipment.money.spent, 0)
    // Dedicação multiclasse (Wizard Dedication, Player Core pg. 223): a escola escolhida não dá as habilidades dela —
    // a School of Unified Magical Theory não pede o talento de wizard extra.
    const wizDed = compileBuild({ ...hf, level: 2, options: { variants: { freeArchetype: true } },
        choices: { ...hf.choices, 'archetype-feat-2': { id: 'feat:feat-5106' }, 'archetype-feat-2/choice:arcaneSchool': { id: 'arcane-school:arcane-school-21' } } }, ctx)
    expect('escola da Wizard Dedication não pede o talento da Unified Magical Theory', wizDed.pending.filter((p) => p.key.startsWith('archetype-feat-2/')).map((p) => p.key), [])
    expect('a escola continua escolhida (membro, para os talentos)', wizDed.taken.some((t) => t.entry.id === 'arcane-school:arcane-school-21'), true)
    // Conteúdo caseiro (custom:): origem e talento fora do catálogo contam como escolhidos e vão ao retrato pelo nome.
    const homemade = compileBuild({ ...hf, origin: { ...hf.origin, ancestry: 'custom:android', custom: { ancestry: { name: 'Android', hp: 8, size: 'medium', speed: 25 } } },
        choices: { ...hf.choices, 'ancestry-feat-1': { id: 'custom:radiant-circuitry', name: 'Radiant Circuitry' } } }, ctx)
    expect('ancestralidade caseira não fica pendente e dá os PV do export', [homemade.pending.some((p) => p.key === 'ancestry'), homemade.stats.hp.parts.find((p) => /ancestr/i.test(p.label))?.value], [false, 8])
    expect('talento caseiro ocupa o slot de ancestralidade', homemade.pending.some((p) => p.key === 'ancestry-feat-1'), false)
}

console.log('Ajustes manuais (F8.3): entram nos números, sempre com aviso')
{
    const adj = compileBuild({ ...hf, manual: {
        extraBoosts: { 1: ['int'] },
        extraFeatSlots: [{ level: 1, kind: 'general' }],
        adjustments: [{ id: 'a1', label: 'Bênção', reason: 'Presente do GM', effect: { kind: 'hp', value: 5 } },
            { id: 'a2', label: 'Anel', reason: 'Item caseiro', effect: { kind: 'resistance', target: 'fire', value: 5 } }],
    } }, ctx)
    expect('boost extra soma na INT', adj.attributes.mod.int, 1)
    expect('ajuste de PV soma', adj.stats.hp.total, out.stats.hp.total + 5)
    expect('resistência de ajuste aparece', adj.resistances.includes('fire 5'), true)
    expect('slot de talento extra vira pendência', adj.pending.some((p) => p.key === 'extra-general-feat-1-1'), true)
    expect('ajustes avisam', adj.warnings.filter((w) => w.code.startsWith('MANUAL')).length >= 3, true)
}

console.log('Exceção do GM (F8.5): incomum avisa; liberado para o personagem, não')
{
    const uncommon = Object.values(fixture).filter(Array.isArray).flat().find((e) => e.type === 'feat' && e.remaster && e.rarity === 'uncommon' && (e.level ?? 0) <= 2 && (e.traits ?? []).includes('General'))
    if (uncommon) {
        const rulesAsk = { ...serverStore.DEFAULT_MESA_RULES, rarity: { uncommon: 'ask', rare: 'ask' } }
        const st = { ...hf, level: 3, choices: { ...hf.choices, 'general-feat-3': { id: uncommon.id } } }
        expect(`${uncommon.name} incomum avisa`, compileBuild(st, { rules, mesaRules: rulesAsk }).warnings.some((w) => w.code === 'RARITY_ASK' && w.entryId === uncommon.id), true)
        const withException = { ...rulesAsk, exceptions: [{ buildId: '00000000-0000-4000-8000-000000000000', ids: [uncommon.id] }] }
        expect(`${uncommon.name} liberado não avisa`, compileBuild(st, { rules, mesaRules: withException, buildId: '00000000-0000-4000-8000-000000000000' }).warnings.some((w) => w.code === 'RARITY_ASK'), false)
        expect(`${uncommon.name}: exceção de outro personagem não vale`, compileBuild(st, { rules, mesaRules: withException, buildId: '00000000-0000-4000-8000-000000000001' }).warnings.some((w) => w.code === 'RARITY_ASK'), true)
    }
}

console.log('Paridade com o elenco (estado congelado → compilar → exportar) e invariantes do contrato (CONTRATO-FICHA §8)')
{
    const SKILLS = ['acrobatics', 'arcana', 'athletics', 'crafting', 'deception', 'diplomacy', 'intimidation', 'medicine', 'nature', 'occultism', 'performance', 'religion', 'society', 'stealth', 'survival', 'thievery']
    const { PATHBUILDER_NAMES } = await import('../src/modules/character-builder/engine/custom.ts')
    const { exportBuild } = await import('../src/modules/character-builder/engine/export.ts')
    const { parseCharacterJson } = await import('../src/pathbuilder/types.ts')
    const known = JSON.parse(readFileSync(new URL('./rules-data/parity-known.json', import.meta.url), 'utf8'))
    const pctx = { rules, mesaRules: castMesa, tables, classOptions: fixture['core/class-features'] }
    let resolved = 0
    for (const file of readdirSync(new URL('../public/characters/', import.meta.url)).filter((x) => x.endsWith('.json'))) {
        const b = JSON.parse(readFileSync(new URL(`../public/characters/${file}`, import.meta.url), 'utf8')).build
        const state = castStates[file].engine
        expect(`${b.name}: o estado congelado passa no sanitizador`, serverSanitize.sanitizeBuildState(state) !== null, true)
        const out = compileBuild(state, pctx)
        const doc = exportBuild(state, out, { rules })
        let parsed = null
        try { parsed = parseCharacterJson(doc) } catch { /* invariante 1 */ }
        expect(`${b.name}: parseCharacterJson aceita o retrato`, parsed !== null, true)
        expect(`${b.name}: retrato até 64 KB`, JSON.stringify(doc).length <= 64 * 1024, true)
        const a = doc.build.acTotal
        expect(`${b.name}: CA = 10 + proficiência + atributo + item`, a.acTotal, 10 + a.acProfBonus + a.acAbilityBonus + a.acItemBonus)
        const ex = doc.build
        const diffs = []
        const cmp = (label, x, w) => { if (JSON.stringify(x) !== JSON.stringify(w)) diffs.push(label) }
        for (const k of ['str', 'dex', 'con', 'int', 'wis', 'cha']) cmp(k, ex.abilities[k], b.abilities[k])
        for (const k of Object.keys(b.proficiencies)) cmp(`prof.${k}`, ex.proficiencies[k] ?? 0, b.proficiencies[k])
        cmp('acTotal', ex.acTotal.acTotal, b.acTotal?.acTotal)
        for (const w of b.weapons) { const m = ex.weapons.find((x) => x.name === w.name); cmp(`weapon ${w.name}`, m ? [m.attack, m.damageBonus] : null, [w.attack, w.damageBonus]) }
        const cc = b.spellCasters.find((c) => c.name === b.class)
        if (cc) cmp('perDay', ex.spellCasters.find((c) => c.name === b.class)?.perDay, cc.perDay)
        // Conjuradores de arquétipo (Player Core pg. 215): tradição, tipo e espaços por dia.
        for (const ac of b.spellCasters.filter((c) => /^Archetype /.test(c.name))) {
            const m = ex.spellCasters.find((c) => c.name === ac.name)
            cmp(`arch ${ac.name}`, m ? [m.magicTradition, m.spellcastingType, m.perDay] : null, [ac.magicTradition, ac.spellcastingType, ac.perDay])
        }
        // Inatos (Player Core pg. 298): o do export tem o nome da fonte ("Caster Arcane Sense"); tradição, atributo e magias.
        for (const ic of b.spellCasters.filter((c) => c.innate)) {
            const label = ic.name.replace(/^Caster /, '')
            const m = ex.spellCasters.find((c) => c.innate && (c.name === label || c.name === PATHBUILDER_NAMES[label.toLowerCase()]))
            const spellsOf = (c) => c.spells.flatMap((l) => l.list.map((n) => `${l.spellLevel}:${n}`)).sort()
            cmp(`innate ${label}`, m ? [m.magicTradition, m.ability, spellsOf(m)] : null, [ic.magicTradition, ic.ability, spellsOf(ic)])
            if (m) cmp(`innate-prof ${label}`, m.proficiency, ic.proficiency)
        }
        cmp('focusPoints', ex.focusPoints, b.focusPoints)
        const allowed = known[b.name] ?? {}
        expect(`${b.name}: nenhuma diferença nova (parity-known.json)`, diffs.filter((d) => !(d in allowed)), [])
        const gone = Object.keys(allowed).filter((k) => !diffs.includes(k))
        resolved += gone.length
        if (gone.length) console.log(`  resolvida(s) em ${b.name}: ${gone.join(', ')}`)
        // Com os ajustes "(da Ficha)", o que o motor não calcula vira ajuste e os números batem com a Ficha.
        const rec = castStates[file].reconciled
        const recDoc = exportBuild(rec, compileBuild(rec, pctx), { rules }).build
        const mods = (ab) => ['str', 'dex', 'con', 'int', 'wis', 'cha'].map((k) => Math.floor((ab[k] - 10) / 2))
        expect(`${b.name}: com ajustes, os modificadores batem com a Ficha`, mods(recDoc.abilities), mods(b.abilities))
        expect(`${b.name}: com ajustes, a CA não fica abaixo da Ficha`, recDoc.acTotal.acTotal >= b.acTotal.acTotal, true)
        expect(`${b.name}: com ajustes, nenhuma perícia abaixo da Ficha`, SKILLS.filter((k) => (recDoc.proficiencies[k] ?? 0) < (b.proficiencies[k] ?? 0)), [])
        expect(`${b.name}: com ajustes, toda arma da Ficha continua no retrato`, b.weapons.filter((w) => !recDoc.weapons.some((x) => x.name === w.name)).map((w) => w.name), [])
        expect(`${b.name}: com ajustes, todo item da Ficha continua no retrato`, b.equipment.filter(([n]) => !recDoc.equipment.some(([x]) => x === n) && !recDoc.armor.some((a) => a.name === n)).map(([n]) => n), [])
    }
    if (resolved) console.log(`  (${resolved} diferença(s) conhecida(s) já resolvida(s): apague-as do parity-known.json)`)
}

// Arquétipos de classe: escolhas e efeitos no mesmo caminho que salva, reabre e publica o personagem.
{
    console.log('Arquétipos de classe (War of Immortals pg. 60 e Battlecry! pg. 68)')
    const { exportBuild } = await import('../src/modules/character-builder/engine/export.ts')
    const draft = (cls, arch, level, choices = {}) => base({ class: { id: cls.id }, level,
        choices: { 'class-archetype': { id: rules.byName(arch, 'archetype').id }, ...choices } })
    const barbarian = find('core/classes', 'Barbarian')
    const blood = draft(barbarian, 'Bloodrager', 1)
    const compile = (s) => compileBuild(serverSanitize.sanitizeBuildState(s), ctxSpells)
    const one = compile(blood)
    expect('treinos iniciais substituídos', [one.skills.rank.athletics, one.skills.rank.medicine, one.skillSlots.find((s) => s.key === 'skills-1').count], [1, 1, 2])
    expect('instinto fixo e nenhuma dedicação no nível 1', [one.classChoices.find((s) => s.type === 'instinct').chosen,
        one.taken.some((t) => t.entry.name === 'Bloodrager Dedication')], ['instinct:instinct-14', false])
    expect('nível 2 vazio pede a dedicação no slot de classe', compile({ ...blood, level: 2 }).pending.find((p) => p.key === 'class-feat-2').label, 'Bloodrager Dedication')
    const picks = { 'class-feat-2': { id: 'feat:feat-7239' }, 'class-feat-2/choice:skill': { value: 'religion' } }
    const two = compile(draft(barbarian, 'Bloodrager', 2, picks))
    expect('dedicação ocupa um só slot e dá dois truques divinos com Carisma', [two.taken.filter((t) => t.entry.id === 'feat:feat-7239').length,
        two.casters[0].perDay[0], two.casters[0].tradition, two.casters[0].attribute, two.skills.rank.religion], [1, 2, 'divine', 'cha', 1])
    const overlapping = compile(draft(barbarian, 'Bloodrager', 2, { ...picks, 'skills-1': { skills: ['skill:religion'] },
        'skills-dedication-2': { skills: ['skill:nature'] } }))
    expect('treino repetido da dedicação dá uma perícia livre', overlapping.skills.rank.nature, 1)
    const full = compile(draft(barbarian, 'Bloodrager', 20, { ...picks, 'class-feat-4': { id: 'feat:feat-7241' },
        'class-feat-12': { id: 'feat:feat-7245' }, 'class-feat-18': { id: 'feat:feat-7246' } }))
    expect('Exultant Blood Magic dobra os espaços de rank 1–8 e mantém os truques', [full.casters[0].rank, full.casters[0].perDay], [3, [2,2,2,2,2,2,2,2,2,0,0]])
    const free = compile({ ...blood, level: 2, options: { variants: { freeArchetype: true } },
        choices: { ...blood.choices, 'class-feat-2': { id: fleet.id }, 'archetype-feat-2': picks['class-feat-2'] } })
    expect('Arquétipo Livre não substitui o talento de classe exigido', free.warnings.some((w) => w.code === 'CLASS_DEDICATION'), true)
    const previous = find('core/class-features', 'School of Mentalism')
    const war = draft(wizard, 'War Mage', 11, { 'class-choice:arcane-school': { id: previous.id }, 'class-feat-2': { id: 'feat:feat-7976' } })
    const warOut = compile(war)
    expect('War Mage: armaduras e armas no nível 11', [warOut.proficiency.defenses.light, warOut.proficiency.defenses.medium,
        warOut.proficiency.defenses.unarmored, warOut.proficiency.attacks.martial], [2, 2, 2, 2])
    const sheet = exportBuild(war, warOut, { rules }).build
    expect('retrato usa a escola do arquétipo e remove as características substituídas', [sheet.specials.includes('War Magic'),
        sheet.specials.includes('School of Battle Magic'), sheet.specials.includes(previous.name), sheet.specials.includes('Arcane Thesis'),
        sheet.specials.includes('Arcane Bond'), warOut.classFeatures.some((f) => f.name === 'Defensive Robes')], [true,true,false,false,false,false])
    expect('Shield Block concedido e Additional Lore (Warfare) progride', [sheet.feats.some((f) => f[0] === 'Shield Block'), sheet.lores.find(([n]) => n === 'Warfare')], [true, ['Warfare', 6]])
    expect('remover o arquétipo recupera a escola anterior', compile({ ...war, choices: { 'class-choice:arcane-school': { id: previous.id } } }).classChoices[0].chosen, previous.id)
    const otherLore = compile({ ...war, choices: { ...war.choices, 'skills-1': { skills: ['lore:warfare'] }, 'skills-dedication-2': { skills: ['lore:sailing'] } } })
    expect('treino anterior em Warfare Lore concede outro Lore', otherLore.skills.lores.find((l) => l.key === 'lore:sailing')?.rank, 1)
    const changed = compile({ ...war, class: { id: fighter.id } })
    expect('trocar a classe desativa o arquétipo e preserva a escolha como órfã', [changed.classFeatures.some((f) => f.name === 'War Magic'),
        changed.warnings.some((w) => w.code === 'ORPHAN_CHOICE' && w.ref === 'class-archetype')], [false,true])

    // Runelord (Rival Academies pg. 114): escola fixa, polearm/spear marciais no rank simples, Thassilonian, Personal Rune
    // no lugar da Arcane Thesis e Advanced School Spell no 8º.
    const weapons = (fixture['items/weapons'] ?? []).filter((e) => e.remaster && ['Glaive', 'Trident'].includes(e.name))
    const armed = { inventory: weapons.map((w, i) => ({ key: `inv-${i}`, item: w.id, qty: 1, acquired: 'given', equipped: true })) }
    const rune = { ...draft(wizard, 'Runelord', 8, { 'class-feat-2': { id: 'feat:feat-7482' } }), ...armed }
    const runeOut = compile(rune)
    const plain = compile({ ...rune, choices: {} })
    const attack = (out, name) => out.equipment.strikes.find((x) => x.name === name)?.attack
    expect('Runelord: escola Thassilonian fixa', runeOut.classChoices.find((c) => c.type === 'arcane-school')?.chosen, 'arcane-school:arcane-school-25')
    expect('Runelord: Glaive e Trident treinados (+nível+2 sobre o destreinado)', weapons.map((w) => attack(runeOut, w.name) - attack(plain, w.name)), [10, 10])
    const runeSheet = exportBuild(rune, runeOut, { rules }).build
    expect('Runelord: Thassilonian, Personal Rune e Advanced School Spell no 8º', [runeSheet.languages.includes('Thassilonian'),
        runeOut.classFeatures.some((f) => f.name === 'Personal Rune'), runeOut.classFeatures.some((f) => f.name === 'Arcane Thesis'),
        runeSheet.feats.some((f) => f[0] === 'Advanced School Spell')], [true, true, false, true])
    expect('Runelord: sem Advanced School Spell antes do 8º', compile({ ...rune, level: 7 }).taken.some((t) => t.entry.id === 'feat:feat-5036'), false)
    const thassWithout = compile(base({ class: { id: wizard.id }, level: 1, choices: { 'class-choice:arcane-school': { id: 'arcane-school:arcane-school-25' } } }))
    expect('escola Thassilonian sem o arquétipo avisa', thassWithout.warnings.some((w) => w.code === 'CLASS_ARCHETYPE_REQUIRED'), true)

    // Palatine Detective (Divine Mysteries pg. 288): Esoterica fixa, Occultism ou Religion e Quick Identification.
    const investigator = find('core/classes', 'Investigator')
    const pal = draft(investigator, 'Palatine Detective', 2, { 'class-feat-2': { id: 'feat:feat-7557' }, 'skills-esoterica': { skills: ['skill:religion'] } })
    const palOut = compile(pal)
    expect('Palatine: Esoterica fixa e Religion treinada pela escolha', [palOut.classChoices.find((c) => c.type === 'methodology')?.chosen, palOut.skills.rank.religion,
        palOut.skillSlots.find((x) => x.key === 'skills-esoterica')?.options], ['methodology:methodology-9', 1, ['skill:occultism', 'skill:religion']])
    expect('Palatine: Quick Identification concedido; os dois truques inatos pendentes', [palOut.taken.some((t) => t.entry.id === 'feat:feat-5195'),
        palOut.pending.filter((x) => x.key.startsWith('innate:methodology')).length], [true, 2])
    expect('Palatine: a escolha de perícia pendente quando vazia', compile({ ...pal, choices: { ...pal.choices, 'skills-esoterica': undefined } }).pending.some((x) => x.key === 'skills-esoterica'), true)
}

// F10.1: o servidor compila pelo pacote gerado, lendo lista por lista; tem de dar o mesmo retrato do editor.
{
    console.log('Compilação no servidor (pacote do motor)')
    const { bundleEngine, ENGINE_OUT } = await import('./build-engine.mjs')
    expect('api/_lib/builder-engine.gen.js em dia (node scripts/build-engine.mjs)', readFileSync(ENGINE_OUT, 'utf8') === await bundleEngine(), true)
    const gen = await import('../api/_lib/builder-engine.gen.js')
    const { compileFromCatalog } = await import('../src/modules/character-builder/engine/catalog.ts')
    // `core/locations` do recorte: a primeira lista de cada entrada fora do núcleo (como o `rules-packages.js`).
    const locations = {}
    for (const [path, list] of Object.entries(fixture)) {
        if (!Array.isArray(list) || (path.startsWith('core/') && path !== 'core/deities')) continue
        for (const e of list) locations[e.id] ??= path
    }
    const reads = new Set()
    const reader = { read: async (path) => { reads.add(path); return path === 'core/tables' ? tables : path === 'core/locations' ? locations : fixture[path] ?? null } }
    const unresolved = (sheet) => JSON.stringify(sheet).match(/"(feat|spell|deity):[a-z]+-\d+"/g) ?? []
    for (const file of readdirSync(new URL('../public/characters/', import.meta.url)).filter((x) => x.endsWith('.json'))) {
        const b = JSON.parse(readFileSync(new URL(`../public/characters/${file}`, import.meta.url), 'utf8')).build
        const state = castStates[file].reconciled
        const ts = (await compileFromCatalog(state, { reader, mesaRules: castMesa, buildId: 'b' })).sheet.build
        const server = (await gen.compileFromCatalog(state, { reader, mesaRules: castMesa, buildId: 'b' })).sheet.build
        expect(`${b.name}: pacote do servidor = motor TS`, JSON.stringify(server) === JSON.stringify(ts), true)
        // Escolhas salvas em listas que a carga habitual não traz resolvem pelo `core/locations` (nome, não id).
        const { covil, ...rest } = server
        expect(`${b.name}: nenhuma escolha fica como id no retrato`, unresolved(rest), [])
    }
    expect('o servidor lê as listas de item só para quem tem inventário', reads.has('items/weapons'), true)
    // Talento concedido por GrantItem numa lista que a classe não carrega: o pacote resolve o id (`grantId`) e o
    // `core/locations` traz a lista. O racket é de teste: a Avenger Dedication, que o Foundry concede pelo racket, é o talento
    // de classe do 2º nível (War of Immortals pg. 58), e nenhuma opção real concede hoje um talento de lista de arquétipo.
    const rogue = find('core/classes', 'Rogue')
    const avenger = fixture['core/class-features'].find((e) => e.id === 'racket:racket-10')
    const granter = { ...avenger, id: 'racket:racket-999', name: 'Racket de Teste',
        rules: avenger.rules.filter((r) => r.grantId === 'feat:feat-7232').map((r) => ({ ...r, predicate: undefined })) }
    const features = [...fixture['core/class-features'], granter]
    const testReader = { read: async (path) => (path === 'core/class-features' ? features : reader.read(path)) }
    const pick = (racket) => serverSanitize.sanitizeBuildState(base({ class: { id: rogue.id, keyAttribute: 'dex' }, level: 1, choices: { 'class-choice:racket': { id: racket } } }))
    const plain = compileBuild(pick(granter.id), { rules: buildRulesIndex([fixture['core/classes'], features], []), classOptions: features })
    expect('motor informa o talento concedido fora das listas', plain.missingRefs, ['feat:feat-7232'])
    const located = await gen.compileFromCatalog(pick(granter.id), { reader: testReader, mesaRules: castMesa })
    expect('…e o servidor o busca pelo core/locations', [located.compiled.taken.some((t) => t.entry.id === 'feat:feat-7232'), located.compiled.missingRefs], [true, []])
    const real = await gen.compileFromCatalog(pick(avenger.id), { reader: testReader, mesaRules: castMesa })
    expect('a dedicação do arquétipo de classe não vem de graça no 1º nível (Avenger)', real.compiled.taken.some((t) => t.entry.id === 'feat:feat-7232'), false)
}

// Copiar para outra mesa (9.6), no handler em memória (sem Supabase não há login: usuário local, GM).
{
    console.log('Copiar para outra mesa')
    const { handleBuildRequest } = await import('../api/_lib/build-handler.js')
    const made = await handleBuildRequest('arton-1515', 'POST', {}, { action: 'build-create', name: 'Teste Cópia' })
    const id = made.body.build?.id
    const copied = await handleBuildRequest('arton-1515', 'POST', {}, { action: 'build-copy', id, toMesa: 'casa-do-gordo' })
    expect('cópia nasce na outra mesa', [copied.status, copied.body.mesa, copied.body.build?.name], [200, 'casa-do-gordo', 'Teste Cópia'])
    expect('…com id próprio e sem o state na resposta', [copied.body.build?.id !== id, 'state' in (copied.body.build ?? {})], [true, false])
    const there = await handleBuildRequest('casa-do-gordo', 'GET', { builds: '1' }, null)
    expect('…e aparece na lista de lá', there.body.builds.some((b) => b.id === copied.body.build?.id), true)
    expect('mesma mesa → 400', (await handleBuildRequest('arton-1515', 'POST', {}, { action: 'build-copy', id, toMesa: 'arton-1515' })).status, 400)
}

// Conteúdo da mesa (9.1): o sanitizador só deixa o que o motor lê, e o id é do servidor.
{
    console.log('Conteúdo da mesa (homebrew)')
    const { sanitizeHomebrewEntry } = await import('../api/_lib/homebrew-store.js')
    const { handleBuildRequest } = await import('../api/_lib/build-handler.js')
    const feat = sanitizeHomebrewEntry('feat', { id: 'feat:1', name: '  Golpe da Casa ', level: 99, traits: ['General', 'General', 'x'.repeat(50)], actions: '2', hp: 999, prerequisites: { text: 'trained in Athletics' } }, 'abc')
    expect('talento: id do servidor, nível no teto, traços sem repetição', [feat.id, feat.name, feat.level, feat.traits.length, feat.actions, 'hp' in feat], ['mesa:abc', 'Golpe da Casa', 25, 2, '2', false])
    const bg = sanitizeHomebrewEntry('background', { name: 'Guarda da Torre', background: { boosts: ['str', 'con', 'luck'], skills: ['Athletics'], feats: ['Assurance'] } }, 'b')
    expect('background: dois boosts válidos e um livre (Player Core pg. 84)', bg.background, { boosts: ['str', 'con', 'free'], skills: ['Athletics'], feats: ['Assurance'] })
    const spell = sanitizeHomebrewEntry('spell', { name: 'Faísca', spell: { cantrip: true, traditions: ['arcane', 'cosmic'] } }, 's')
    expect('magia: truque no rank 1, tradição desconhecida sai', [spell.spell, spell.level], [{ rank: 1, traditions: ['arcane'], cantrip: true }, 1])
    expect('sem nome ou tipo desconhecido → null', [sanitizeHomebrewEntry('feat', { name: ' ' }, 'x'), sanitizeHomebrewEntry('class', { name: 'X' }, 'x')], [null, null])
    // Em memória (sem Supabase): usuário local, GM.
    const saved = await handleBuildRequest('arton-1515', 'POST', {}, { action: 'homebrew-save', kind: 'feat', entry: { name: 'Golpe da Casa', traits: ['General'] } })
    const list = await handleBuildRequest('arton-1515', 'GET', { homebrew: '1' }, null)
    expect('GM salva e a mesa lê', [saved.status, list.body.homebrew.some((h) => h.entry.id === `mesa:${saved.body.homebrew?.id}`)], [200, true])
    const { fetchHomebrew } = await import('../src/services/builds.ts')
    const originalFetch = globalThis.fetch
    try {
        globalThis.fetch = async (path) => {
            const url = new URL(path, 'http://localhost')
            if (url.pathname !== '/api/state') return new Response(null, { status: 404 })
            const result = await handleBuildRequest('arton-1515', 'GET', Object.fromEntries(url.searchParams), null)
            return Response.json(result.body, { status: result.status })
        }
        const read = await fetchHomebrew(true)
        expect('cliente lê conteúdo da mesa pela rota de estado', read.ok && read.value.some((r) => r.id === saved.body.homebrew.id), true)
    } finally { globalThis.fetch = originalFetch }
    expect('tipo inválido → 400', (await handleBuildRequest('arton-1515', 'POST', {}, { action: 'homebrew-save', kind: 'class', entry: { name: 'X' } })).status, 400)
    const del = await handleBuildRequest('arton-1515', 'POST', {}, { action: 'homebrew-delete', id: saved.body.homebrew?.id })
    expect('GM apaga', del.body.deleted, true)
    // No motor: o background caseiro dá a perícia e o talento; o talento caseiro cabe no slot geral do nível 3 e o
    // efeito dele vira aviso; regras de livros não barram o que é da mesa.
    const { allowedAtTable } = await import('../src/modules/character-builder/mesaRules.ts')
    const hbBg = sanitizeHomebrewEntry('background', { name: 'Guarda da Torre', background: { boosts: ['str', 'con'], skills: ['Athletics'], feats: ['Assurance'] } }, '00000000-0000-4000-8000-000000000001')
    const hbFeat = sanitizeHomebrewEntry('feat', { name: 'Vigia Incansável', level: 1, traits: ['General'], unsupported: ['+1 em Percepção para vigiar'] }, '00000000-0000-4000-8000-000000000002')
    const hbRules = buildRulesIndex([...Object.values(fixture).filter(Array.isArray), [hbBg, hbFeat]], fixture['core/languages'])
    const hbState = { ...hf, level: 3, origin: { ...hf.origin, background: hbBg.id }, choices: { ...hf.choices, 'boosts-background': { boosts: ['str', 'con'] }, 'general-feat-3': { id: hbFeat.id } } }
    const hbOut = compileBuild(serverSanitize.sanitizeBuildState(hbState), { rules: hbRules })
    expect('background da mesa: treina Athletics e dá Assurance', [hbOut.skills.rank.athletics >= 1, hbOut.taken.some((t) => t.entry.name === 'Assurance')], [true, true])
    expect('talento da mesa no slot geral, efeito vira aviso', [hbOut.taken.some((t) => t.entry.id === hbFeat.id), hbOut.warnings.some((w) => w.code === 'UNSUPPORTED_EFFECT' && w.message.includes('Vigia Incansável'))], [true, true])
    // Retrato: a linha do talento caseiro leva o id da mesa, e a Ficha a reconhece pela posição (homônimo oficial não).
    const { sheetHomebrewFeats } = await import('../src/modules/character-viewer/homebrewFeats.ts')
    const { exportBuild } = await import('../src/modules/character-builder/engine/export.ts')
    const hbSheet = exportBuild(serverSanitize.sanitizeBuildState(hbState), hbOut, { rules: hbRules, buildId: 'b' }).build
    const hbRefs = sheetHomebrewFeats(hbSheet)
    const hbIndex = [...hbRefs.keys()][0]
    expect('retrato: talento da mesa achado pela linha, com id e slot', [hbRefs.size, hbSheet.feats[hbIndex]?.[0], hbRefs.get(hbIndex)?.id, hbRefs.get(hbIndex)?.slot], [1, 'Vigia Incansável', hbFeat.id, 'general-feat-3'])
    expect('regras de livros não barram o conteúdo da mesa', allowedAtTable(hbFeat, { ...serverStore.DEFAULT_MESA_RULES, sources: { allow: ['source-1'], deny: [] } }), true)
}

console.log('Relíquias do GM Core e traços de equipamento')
{
    const { RELIC_OPTIONS } = await import('../src/pathbuilder/relicOptions.ts')
    const { chosenGifts, RELIC_STAGES, RELIC_ASPECTS, LEGACY_RELIC_ASPECTS } = await import('../src/pathbuilder/playerRelic.ts')
    const { exportBuild } = await import('../src/modules/character-builder/engine/export.ts')
    const { relicsOf } = await import('../src/modules/character-viewer/relics.ts')
    const { normalizeBuild } = await import('../src/pathbuilder/types.ts')
    const flaming = RELIC_OPTIONS.find((g) => g.rune === 'Flaming')
    const grand = RELIC_OPTIONS.find((g) => !g.rune && g.tier === 'grand')
    const seed = { aspects: ['Fire'], gifts: { 5: flaming.id, 17: grand.id } }
    const host = { key: 'relic-a', item: rules.byName('Warhammer', 'weapon').id, qty: 1, acquired: 'bought', relic: seed }
    const draft = { ...hf, name: 'Miranda Nova', inventory: [host, { ...host, key: 'ordinary', relic: undefined }] }
    const compileAt = (level, inventory = draft.inventory) => compileBuild({ ...draft, level, inventory }, ctx)
    expect('GM Core: 72 dádivas', RELIC_OPTIONS.filter((g) => !g.rune && !g.sourceId).length, 72)
    expect('AON: 122 poderes distintos e 21 aspectos, sem duplicar as reedições', [new Set(RELIC_OPTIONS.filter((g) => !g.rune).map((g) => g.name)).size, RELIC_ASPECTS.length], [122, 21])
    expect('apenas três aspectos inteiramente legados', [...LEGACY_RELIC_ASPECTS], ['Dragon', 'Forge', 'Soul'])
    expect('Muse é a reedição do Treasure Vault', RELIC_OPTIONS.filter((g) => g.name === 'Muse').map((g) => [g.id, g.sourceId]), [['relic:relic-87', 191]])
    pair('todos os aspectos sobrevivem aos sanitizadores', serverSanitize.cleanPlayerRelic, clientSanitize.cleanPlayerRelic,
        { aspects: RELIC_ASPECTS, gifts: {} }, { aspects: RELIC_ASPECTS, gifts: {} })
    // GM Core p. 309, Runes as Gifts. A mesma resistência pode ser menor ou maior conforme o aspecto.
    const runeChoices = (aspect, host, tier) => RELIC_OPTIONS.filter((g) => g.host === host && g.tier === tier && g.aspects.includes(aspect)).map((g) => g.name).sort()
    expect('Ar na armadura: resistência a frio e eletricidade é dádiva maior', runeChoices('Air', 'armor', 'major'), [
        'Energy-Resistant (Greater) · Cold', 'Energy-Resistant (Greater) · Electricity', 'Energy-Resistant · Cold', 'Energy-Resistant · Electricity', 'Invisibility'])
    expect('Fogo na armadura: os dois graus de resistência são dádivas menores', runeChoices('Fire', 'armor', 'minor'), [
        'Energy-Resistant (Greater) · Fire', 'Energy-Resistant · Fire'])
    expect('Aspectos suplementares não ganham runas inventadas', runeChoices('Metal', 'weapon', 'minor'), [])
    expect('dois menores, dois maiores e uma grandiosa', RELIC_STAGES.map((s) => [s.level, s.tier]), [[1, 'minor'], [5, 'minor'], [9, 'major'], [13, 'major'], [17, 'grand']])
    expect('nível 4 conserva o plano, sem a runa', compileAt(4).equipment.strikes.find((s) => s.key === host.key).runes, [])
    const active = compileAt(5)
    expect('nível 5 ativa apenas a arma escolhida', active.equipment.strikes.filter((s) => s.key !== 'fist').map((s) => s.runes), [['Flaming'], []])
    expect('dano da runa uma vez', active.equipment.strikes.find((s) => s.key === host.key).extraDamage, ['1d6 Fire'])
    expect('dádiva não custa dinheiro', active.equipment.money.spent, compileAt(4).equipment.money.spent)
    expect('dádiva não requer potência por padrão', active.warnings.some((w) => w.code === 'RUNE_SLOTS'), false)
    expect('se o GM libera gravação, a dádiva usa espaço', compileAt(5, [{ ...host, relic: { ...seed, allowEtching: true } }]).warnings.some((w) => w.code === 'RUNE_SLOTS'), true)
    const plannedEtch = compileAt(5, [{ ...host, runes: { potency: 1, property: ['Frost'] } }])
    expect('a potência por si só não autoriza gravar outra propriedade na relíquia', plannedEtch.equipment.strikes.find((s) => s.key === host.key).runes, ['Flaming'])
    const slotted = { ...host, relic: { ...seed, allowEtching: true } }
    const strikeWith = (runes) => compileAt(5, [{ ...slotted, runes }]).equipment.strikes.find((s) => s.key === host.key)
    expect('Striking sem potência: a dádiva fica dormente, sem dano', strikeWith({ striking: 1 }).extraDamage, [])
    expect('potência +1 desperta a dádiva', strikeWith({ potency: 1 }).extraDamage, ['1d6 Fire'])
    expect('a gravação ocupa o único espaço antes da dádiva', strikeWith({ potency: 1, property: ['Frost'] }).runes, ['Frost'])
    expect('potência +2 acomoda a gravação e a dádiva', strikeWith({ potency: 2, property: ['Frost'] }).runes, ['Frost', 'Flaming'])
    const orichalcum = { ...slotted, material: { id: 'item:equipment-2919', grade: 'high' }, runes: { potency: 3, property: ['Frost', 'Shock', 'Thundering'] } }
    expect('oricalco +3 admite a dádiva no quarto espaço', compileAt(5, [orichalcum]).equipment.strikes.find((s) => s.key === host.key).runes, ['Frost', 'Shock', 'Thundering', 'Flaming'])
    const armorGift = RELIC_OPTIONS.find((g) => g.rune === 'Shadow')
    const armorHost = { ...host, item: rules.byName('Leather Armor').id, worn: true, relic: { aspects: ['Shadow'], gifts: { 1: armorGift.id }, allowEtching: true } }
    const armorDoc = (runes) => {
        const inventory = [{ ...armorHost, runes }]
        return exportBuild({ ...draft, level: 5, inventory }, compileAt(5, inventory), ctx).build
    }
    expect('Resiliente sem potência conserva a escolha, sem exportar o efeito', [armorDoc({ resilient: 1 }).armor[0].runes, armorDoc({ resilient: 1 }).covil.relics[0].seed.gifts], [[], { 1: armorGift.id }])
    expect('potência +1 na armadura exporta a dádiva', armorDoc({ potency: 1 }).armor[0].runes, ['Shadow'])
    const doc = exportBuild({ ...draft, level: 5 }, active, ctx).build
    expect('personagem novo com nome parecido não herda relíquia da mesa', relicsOf(doc).map((r) => r.id), ['player:relic-a'])
    expect('retrato normalizado é idempotente', normalizeBuild(normalizeBuild(doc)), normalizeBuild(doc))
    const nathaniel = { ...doc, name: 'Nathaniel', covil: { ...doc.covil, legacyRelics: true, relics: [
        { ...doc.covil.relics[0], seed: { ...seed, legacyId: 'zarroc-sheilvean' } },
    ] } }
    const legacy = relicsOf(nathaniel).find((r) => r.id === 'zarroc-sheilvean')
    expect('substituir dádiva da mesa mantém as demais e suas ativações', legacy.gifts.slice(0, 3).map((g) => [g.name, g.kind]), [
        ['Death Gaze', 'power'], ['Flaming', 'rune'], ['Fiendish Bargain', 'power'],
    ])
    expect('ativação herdada sobrevive à publicação', legacy.gifts[0].activation.cost, 2)
    const early = { ...seed, levels: { 5: 3 } }
    expect('despertar da campanha', chosenGifts(early)[0].level, 3)
    S('cliente e servidor conservam o despertar e os IDs', { ...hf, inventory: [{ ...host, relic: early }] }, { ...hf, inventory: [{ ...host, relic: early }] })
    expect('rascunho de esquema 1 preserva o catálogo anterior', clientSanitize.sanitizeBuildState({ ...hf, schema: 1 }).options.legacyRelics, true)
}

{
    const { itemTraits } = await import('../src/modules/character-builder/components/equipmentModel.ts')
    expect('todos os traços, com parâmetros, herança e opções extras', itemTraits({ traits: ['Magical', 'Rare'] },
        { traits: ['Reach', 'Deadly', 'Jousting'], item: { weapon: { traitsRaw: ['Deadly d8', 'Jousting 1d6', 'Reach'] } } }, ['Agile']),
        ['Deadly d8', 'Jousting 1d6', 'Reach', 'Agile', 'Magical'])
    expect('traço parametrizado em equipamento que não é arma', itemTraits({ traits: ['Capacity', 'Invested'], item: { traitsRaw: ['Capacity 4'] } }), ['Capacity 4', 'Invested'])
}

{
    console.log('Item importado pelo nome vira o do catálogo')
    const { relinkCustomItems } = await import('../src/modules/character-builder/engine/custom.ts')
    const named = { fearweed: [{ id: 'item:equipment-828', item: {} }], twin: [{ id: 'a', item: {} }, { id: 'b', item: {} }], old: [{ id: 'c', item: {}, superseded: true }], 'shadow weaver': [{ id: 'd', item: {} }] }
    const bag = (...list) => relinkCustomItems({ inventory: list.map(([customName, more], i) => ({ key: `k${i}`, item: 'custom:x', qty: 10, customName, ...more })) }, { named: (n) => named[n.toLowerCase()] ?? [] }).inventory.map((x) => [x.item, x.customName, x.qty])
    expect('nome igual e único liga; o resto fica caseiro', bag(['Fearweed'], ['Twin'], ['Old'], ['Invented'], ['Shadow Weaver', { custom: { armor: { ac: 1 } } }]),
        [['item:equipment-828', undefined, 10], ['custom:x', 'Twin', 10], ['custom:x', 'Old', 10], ['custom:x', 'Invented', 10], ['custom:x', 'Shadow Weaver', 10]])
}

{
    console.log('Catálogo da mochila: abas, natureza e facetas')
    const f = await import('../src/modules/character-builder/components/itemFacets.ts')
    const it = (id, name, item, traits = []) => ({ id, name, type: 'equipment', traits, item })
    const longsword = it('w1', 'Longsword', { category: 'Weapons', subcategory: 'Base Weapons', hands: '1', weapon: { category: 'Martial', group: 'Sword', damageType: 'Slashing' } })
    const dagger = it('w2', 'Dagger', { category: 'Weapons', subcategory: 'Base Weapons', hands: '1', weapon: { category: 'Simple', group: 'Knife', damageType: 'Piercing', range: 10, traitsRaw: ['Agile', 'Thrown 10 ft.'] } })
    const flaming = it('w3', 'Flame Tongue', { category: 'Weapons', subcategory: 'Specific Magic Weapons', baseItem: ['Longsword'] }, ['Magical'])
    const leather = it('a1', 'Leather Armor', { category: 'Armor', subcategory: 'Base Armor', armor: { category: 'Light' } })
    const plate = it('a2', 'Full Plate', { category: 'Armor', subcategory: 'Base Armor', armor: { category: 'Heavy' } })
    const twoBases = it('a3', 'Twin Armor', { category: 'Armor', subcategory: 'Specific Magic Armor', baseItem: ['Leather Armor', 'Full Plate'] }, ['Invested', 'Magical'])
    const adamantine = it('a4', 'Adamantine Armor', { category: 'Armor', subcategory: 'Precious Material Armor', usage: 'worn armor' }, ['Uncommon'])
    const all = [longsword, dagger, flaming, leather, plate, twoBases, adamantine]
    const idx = f.baseIndex(all)
    const P = (e) => f.itemProfile(e, idx)
    expect('aba por categoria da AON', ['Spellhearts', 'Grafts', 'Artifacts', 'Tattoos', 'Alchemical Items', 'Wands', 'Categoria Nova'].map((category) => f.tabOf(it('x', 'x', { category }))),
        ['held', 'worn', 'gear', 'worn', 'consumables', 'staves', 'gear'])
    expect('natureza: mágico, alquímico, material precioso é mundano',
        [f.natureOf(flaming), f.natureOf(it('c', 'Bomb', { category: 'Alchemical Items' }, ['Alchemical', 'Bomb'])), f.natureOf(adamantine)], ['magical', 'alchemical', 'mundane'])
    const fl = P(flaming).facets
    expect('arma específica herda da base', [fl.kind, fl.proficiency, fl.reach, fl.hands, fl.damage, fl.group], [['specific'], ['martial'], ['melee'], ['1'], ['slashing'], ['sword']])
    expect('arma de arremesso é corpo a corpo e arremesso', P(dagger).facets.reach, ['melee', 'thrown'])
    expect('armadura com duas bases fica nas duas categorias', P(twoBases).facets.category, ['light', 'heavy'])
    expect('material precioso sem categoria não entra em Leve', f.passesFacets(P(adamantine), '', { category: ['light'] }), false)
    const armor = all.filter((e) => f.tabOf(e) === 'armor').map(P)
    expect('armaduras leves mundanas', armor.filter((p) => f.passesFacets(p, 'mundane', { category: ['light'] })).length, 1)
    const cat = f.facetOptions('armor', armor, 'magical', { category: ['light'] }).find((x) => x.def.key === 'category').options
    expect('contagem facetada ignora a própria faceta', cat.map((o) => [o.value, o.count]), [['light', 1], ['heavy', 1]])
    expect('contagem por natureza com faceta', f.natureCounts(armor, { category: ['heavy'] }), { mundane: 1, alchemical: 0, magical: 1 })
    expect('dois valores da mesma faceta somam', armor.filter((p) => f.passesFacets(p, '', { category: ['light', 'heavy'] })).length, 3)
    expect('veneno diz como expõe', P(it('p1', 'Fearweed', { category: 'Alchemical Items', subcategory: 'Alchemical Poisons' }, ['Contact', 'Poison'])).facets.exposure, ['contact'])

    console.log('Filtros e ordem do catálogo')
    const m = await import('../src/modules/character-builder/components/filterModel.ts')
    const g = (name, level, gp, bulk, rarity, traits = [], book = 'b1') => ({ id: name, name, type: 'equipment', level, rarity, traits, source: { id: book }, remaster: true, item: { ...(gp === null ? {} : { price: { gp } }), bulk } })
    const shop = [g('Beta', 3, 50, 'L', 'common', ['Poison', 'Contact']), g('Alfa', 3, 5, 1, 'rare', ['Magical'], 'b2'), g('Gama', 1, null, 3, 'uncommon', ['Poison']), g('Delta', 10, 900, undefined, 'common')]
    const order = (key, dir) => [...shop].sort(m.compareBy({ key, dir })).map((e) => e.name).join(' ')
    expect('nível nos dois sentidos, empate pelo nome', [order('level', 'asc'), order('level', 'desc')], ['Gama Alfa Beta Delta', 'Delta Alfa Beta Gama'])
    expect('preço nos dois sentidos, sem preço no fim', [order('price', 'asc'), order('price', 'desc')], ['Alfa Beta Delta Gama', 'Delta Beta Alfa Gama'])
    expect('nome, Volume e raridade', [order('name', 'desc'), order('bulk', 'asc'), order('rarity', 'desc')], ['Gama Delta Beta Alfa', 'Delta Beta Alfa Gama', 'Alfa Gama Beta Delta'])
    const pass = (patch) => shop.filter((e) => m.passes(e, { ...m.EMPTY_FILTERS, ...patch })).map((e) => e.name)
    expect('faixa de preço deixa de fora o que não tem preço', [pass({ minPrice: 10 }), pass({ maxPrice: 60 })], [['Beta', 'Delta'], ['Beta', 'Alfa']])
    expect('Volume, livro e traço', [pass({ bulks: ['L', '3+'] }), pass({ source: 'b2' }), pass({ traits: ['Poison', 'Magical'] }), pass({ traits: ['Poison', 'Magical'], traitMode: 'any' }), pass({ noTraits: ['Contact'], traits: ['Poison'] })],
        [['Beta', 'Gama'], ['Alfa'], [], ['Beta', 'Alfa', 'Gama'], ['Gama']])
    const rare = m.facetsOf(shop, { ...m.EMPTY_FILTERS, rarities: ['rare'] })
    expect('marcar "Raro" não apaga as outras raridades nem os números delas', [rare.rarities, rare.counts.rarities.get('common'), rare.traits.map((t) => t.name)], [['common', 'uncommon', 'rare'], 2, ['Magical']])
    expect('busca por palavras, sem ordem nem acento', [m.matchesSearch(['Healing Potion'], 'potion heal'), m.matchesSearch(['Poção de Cura'], 'pocao'), m.matchesSearch(['Healing Potion'], 'x')], [true, true, false])
    const label = m.activeFilters({ ...m.EMPTY_FILTERS, minPrice: 5, noTraits: ['Poison'], rarities: ['rare', 'common'] }, { trait: (t) => t, source: (x) => x })
    expect('cada etiqueta tira só o próprio filtro', [label.length, label.find((x) => x.key === 'rarities:rare').patch], [4, { rarities: ['common'] }])
}

// Execute cada suíte com seu loader isolado para não encadear registros ESM.
const { execFileSync } = await import('node:child_process')
const { fileURLToPath: suitePath } = await import('node:url')
for (const suite of ['history', 'navigation', 'spells', 'spell-editor', 'publication', 'levelup', 'companions', 'construct', 'entry', 'focus']) {
    execFileSync(process.execPath, [suitePath(new URL(`./check-builder-${suite}.mjs`, import.meta.url))], { stdio: 'inherit' })
}

// Kits de classe (Player Core pg. 268, Player Core 2 pg. 277): um por classe, todos no catálogo, e os preços dos itens
// que o recorte traz batem com a AON. A soma dos itens difere do preço publicado só no Rogue (6 po 2 pp na fonte, itens
// 5 po 7 pp) e no Sorcerer (o preço inclui os dois conjuntos de caltrops das opções).
{
    console.log('Kits de classe')
    const { CLASS_KITS } = await import('../src/modules/character-builder/components/classKits.ts')
    const all = new Map(Object.values(fixture).filter(Array.isArray).flat().map((e) => [e.id, e]))
    expect('16 kits, ids únicos', [CLASS_KITS.length, new Set(CLASS_KITS.map((k) => k.id)).size], [16, 16])
    expect('todo kit está no catálogo como class-kit', CLASS_KITS.filter((k) => all.get(k.id)?.type !== 'class-kit').map((k) => k.id), [])
    expect('todo kit traz o pacote do aventureiro', CLASS_KITS.filter((k) => !k.items.some(([id]) => id === 'item:equipment-2700')).map((k) => k.id), [])
    const known = { 'item:armor-42': 3, 'item:armor-41': 2, 'item:armor-39': 0.1, 'item:weapon-358': 0.2, 'item:weapon-391': 2, 'item:weapon-398': 0.9 }
    for (const [id, gp] of Object.entries(known)) expect(`preço de ${all.get(id)?.name ?? id}`, all.get(id)?.item?.price?.gp, gp)
    // Linha "Options" de cada página: "ou" só no Fighter e no Barbarian; arma favorita da divindade no Cleric e no Champion.
    const kitName = (k) => all.get(k.id)?.name
    expect('opções com "ou"', CLASS_KITS.filter((k) => k.alt).map(kitName), ['Fighter Kit', 'Barbarian Kit'])
    expect('arma favorita da divindade', CLASS_KITS.filter((k) => k.deityWeapon).map(kitName), ['Cleric Kit', 'Champion Kit'])
    expect('só o Bard não tem opções', CLASS_KITS.filter((k) => !k.options?.length).map(kitName), ['Bard Kit'])
    expect('nenhuma opção vazia ou com quantidade < 1', CLASS_KITS.flatMap((k) => k.options ?? []).filter((o) => !o.length || o.some(([, q]) => q < 1)).length, 0)

    // Comprar o kit = comprar os mesmos itens avulsos; repetir empilha só o que empilha; a primeira armadura é vestida
    // e a primeira arma vai para a mão; o saldo do motor desconta o preço (Rogue sem o pacote, que o recorte não traz).
    const { addBagLines, itemKind } = await import('../src/modules/character-builder/components/equipmentModel.ts')
    const kindOfId = (id) => { const e = all.get(id) ?? null; return itemKind(e, e) }
    let seq = 0
    const key = () => `k${seq++}`
    const none = { armorWorn: false, weaponHeld: false }
    const rogue = [['item:armor-41', 1], ['item:weapon-358', 1], ['item:weapon-391', 1]].map(([id, qty]) => ({ id, qty, acquired: 'bought' }))
    const strip = (inv) => inv.map(({ key: _k, ...rest }) => rest)
    const once = addBagLines([], rogue, kindOfId, none, key)
    const loose = rogue.reduce((inv, line) => addBagLines(inv, [line], kindOfId, { armorWorn: inv.some((i) => i.worn), weaponHeld: inv.some((i) => i.equipped) }, key), [])
    expect('kit = mesmos itens avulsos', strip(once), strip(loose))
    expect('armadura vestida, primeira arma na mão', once.map((i) => [i.item, !!i.worn, !!i.equipped]),
        [['item:armor-41', true, false], ['item:weapon-358', false, true], ['item:weapon-391', false, false]])
    const twice = addBagLines(once, rogue, kindOfId, { armorWorn: true, weaponHeld: true }, key)
    expect('repetir o kit: armas e armadura não empilham nem trocam o que está em uso', [twice.length, twice.filter((i) => i.worn).length, twice.filter((i) => i.equipped).length], [6, 1, 1])
    const bullets = [{ id: 'item:weapon-442', qty: 2, acquired: 'bought' }]
    if (all.has('item:weapon-442')) expect('munição empilha', addBagLines(addBagLines([], bullets, kindOfId, none, key), bullets, kindOfId, none, key).map((i) => i.qty), [4])
    const bought = (gp) => compileBuild(base({ class: { id: fighter.id, keyAttribute: 'str' }, inventory: once, money: { pp: 0, gp, sp: 0, cp: 0 } }), ctx).equipment.money.remaining
    expect('saldo desconta o kit (15 po − 4 po 2 pp)', bought(15), 10.8)
    expect('saldo negativo quando falta dinheiro', bought(4) < 0, true)
    expect('remover o kit devolve o saldo', compileBuild(base({ class: { id: fighter.id, keyAttribute: 'str' }, inventory: [], money: { pp: 0, gp: 15, sp: 0, cp: 0 } }), ctx).equipment.money.remaining, 15)
}

// Mecânica do Foundry: ItemAlteration de descrição só põe texto (a AON já o traz); o que muda dado ou tipo segue sem suporte.
{
    const { foundryMechanics } = await import('../api/_lib/rules-foundry.js')
    const m = foundryMechanics({ name: 'X', type: 'feat', system: { category: 'classfeature', rules: [
        { key: 'ItemAlteration', property: 'description', mode: 'add', itemType: 'spell', value: [{ text: 'PF2E.SpecificRule.X' }] },
        { key: 'ItemAlteration', property: 'damage-type', mode: 'override', itemType: 'weapon', value: 'poison' },
    ] } })
    expect('ItemAlteration: descrição some, tipo de dano fica como não suportado', [m.unsupported, m.rules.length], [['ItemAlteration:damage-type'], 0])
}

// Commander (Battlecry! pg. 21): "You gain expert proficiency in Warfare Lore" e "In addition, you gain legendary
// proficiency in Warfare Lore" sobem o Lore, como a forma "rank in Warfare Lore increases to master".
{
    const { classFeatureProficiencies } = await import('../api/_lib/rules-derived.js')
    const read = (t) => classFeatureProficiencies(t, [])
    expect('Lore na forma "gain <rank> proficiency in"', [read('You gain expert proficiency in Warfare Lore.'), read('In addition, you gain legendary proficiency in Warfare Lore.')],
        [[{ target: 'lore:warfare', rank: 2 }], [{ target: 'lore:warfare', rank: 4 }]])
    const { silentEffect } = await import('../src/modules/character-builder/engine/warnText.ts')
    expect('sem aviso: flag interna e habilidades de familiar; com aviso: o resto', ['ActiveEffectLike:flags.system.cleric', 'ActiveEffectLike:system.attributes.familiarAbilities', 'ActiveEffectLike:system.attributes.dying'].map(silentEffect), [true, true, false])
}

// Bardic Lore (Player Core pg. 100): treinado; expert com Occultism lendário, sem outro modo de subir.
{
    const bard = find('core/classes', 'Bard')
    const bardic = { id: 'feat:feat-4573', type: 'feat', name: 'Bardic Lore', level: 1, remaster: true, rarity: 'common', traits: ['Bard'], rules: [],
        unsupported: ['ActiveEffectLike:system.skills.bardic-lore'], aon: { id: 'feat-4573' }, source: { id: 'source:source-216', page: 100 } }
    const withBardic = { ...rules, get: (id) => (id === bardic.id ? bardic : rules.get(id)) }
    const bardAt = (manual) => compileBuild(base({ level: 15, class: { id: bard.id, keyAttribute: 'cha' }, choices: { 'class-feat-2': { id: bardic.id } }, manual }), { ...ctxSpells, rules: withBardic })
    const plainBard = bardAt({})
    const legend = bardAt({ adjustments: [{ id: 'a', label: 'Occultism', reason: 'teste', effect: { kind: 'proficiency', target: 'skill:occultism', value: 4 } }] })
    expect('Bardic Lore: treinado; expert com Occultism lendário; sem aviso de efeito', [plainBard.skills.lores.find((l) => l.key === 'lore:bardic')?.rank, legend.skills.lores.find((l) => l.key === 'lore:bardic')?.rank,
        plainBard.warnings.some((w) => w.code === 'UNSUPPORTED_EFFECT' && /Bardic Lore/.test(w.message))], [1, 2, false])
}

// Trava de nova dedicação (Player Core pg. 215) e as exceções levantadas na AON.
console.log('Dedicações, variantes e mítico')
const synthFeat = (id, name, level, archetype, traits = ['Archetype'], extra = {}) => ({ id: `feat:${id}`, type: 'feat', name, level, remaster: true, rarity: 'common', traits,
    feat: { archetype }, rules: [], aon: { id }, source: { id: 'source:source-1', page: 1 }, ...extra })
{
    const feat = synthFeat
    const ded = (id, name, archetype, extra) => feat(id, name, 2, archetype, ['Archetype', 'Dedication'], extra)
    const synth = [
        ded('t-acro', 'Acrobat Dedication', ['Acrobat']), feat('t-acro-1', 'Acro One', 4, ['Acrobat']), feat('t-acro-2', 'Acro Two', 4, ['Acrobat']),
        ded('t-medic', 'Medic Dedication', ['Medic']),
        ded('feat-1187', 'Juggler Dedication', ['Juggler\r\n']), feat('t-jug-1', 'Juggle One', 4, ['Juggler\r\n']),
        ded('t-vig', 'Vigilante Dedication', ['Vigilante', 'Gray Gardener']), feat('t-gg-1', 'Gardener One', 4, ['Gray Gardener']), feat('t-gg-2', 'Gardener Two', 4, ['Gray Gardener']),
        ded('feat-6286', 'Cavalier Dedication', ['Cavalier']),
        ded('t-mag', 'Magaambyan Attendant Dedication', ['Magaambyan Attendant']), ded('t-hal', 'Halcyon Speaker Dedication', ['Halcyon Speaker']),
        { id: 'archetype:archetype-20', type: 'archetype', name: 'Hellknight Armiger', level: 2, remaster: false, rarity: 'common', aon: { id: 'archetype-20' }, source: { id: 'source:source-6', page: 1 } },
        { id: 'archetype:archetype-370', type: 'archetype', name: 'Hellknight', level: 2, remaster: true, replaces: 'archetype-20', rarity: 'common', aon: { id: 'archetype-370' }, source: { id: 'source:source-1', page: 1 } },
        { ...ded('feat-907', 'Hellknight Armiger Dedication', ['Hellknight Armiger']), remaster: false }, feat('t-hk-1', 'Mortification', 4, ['Hellknight']), feat('t-hk-2', 'Ardent Armiger', 4, ['Hellknight']),
        feat('t-multi', 'Multitalented', 9, [], ['Human'], { rules: [{ key: 'ChoiceSet', flag: 'multitalented', choices: { filter: ['item:level:2', 'item:trait:dedication'], itemType: 'feat' } }] }),
    ]
    const dRules = buildRulesIndex([synth, ...Object.values(fixture).filter(Array.isArray)], fixture['core/languages'])
    const run = (choices, level = 12, options = {}) => compileBuild({ ...hf, level, options: { ...hf.options, ...options }, choices: { ...hf.choices, ...choices } }, { rules: dRules })
    const lock = (c, slot) => c.warnings.filter((w) => w.code === 'DEDICATION_LOCK' && w.ref === slot).map((w) => w.level)
    const id = (x) => ({ id: `feat:${x}` })
    expect('dedicação logo depois trava; com dois talentos antes, não', [lock(run({ 'class-feat-2': id('t-acro'), 'class-feat-4': id('t-medic') }), 'class-feat-4'),
        lock(run({ 'class-feat-2': id('t-acro'), 'class-feat-4': id('t-acro-1'), 'class-feat-6': id('t-acro-2'), 'class-feat-8': id('t-medic') }), 'class-feat-8')], [['warn'], []])
    expect('Juggler: um talento basta (Pathfinder #151 pg. 74), com o "\\r\\n" do catálogo no nome', [lock(run({ 'class-feat-2': id('feat-1187'), 'class-feat-4': id('t-medic') }), 'class-feat-4'),
        lock(run({ 'class-feat-2': id('feat-1187'), 'class-feat-4': id('t-jug-1'), 'class-feat-6': id('t-medic') }), 'class-feat-6')], [['warn'], []])
    expect('Vigilante: os talentos do Gray Gardener contam (Night of the Gray Death pg. 64)',
        lock(run({ 'class-feat-2': id('t-vig'), 'class-feat-4': id('t-gg-1'), 'class-feat-6': id('t-gg-2'), 'class-feat-8': id('t-medic') }), 'class-feat-8'), [])
    expect('Cavalier: a trava vira "confira" (Player Core 2 pg. 192)', lock(run({ 'class-feat-2': id('feat-6286'), 'class-feat-4': id('t-medic') }), 'class-feat-4'), ['info'])
    expect('Magaambyan Attendant libera a Halcyon Speaker antes (Character Guide pg. 101), não outra',
        [lock(run({ 'class-feat-2': id('t-mag'), 'class-feat-4': id('t-hal') }), 'class-feat-4'), lock(run({ 'class-feat-2': id('t-mag'), 'class-feat-4': id('t-medic') }), 'class-feat-4')], [[], ['warn']])
    expect('dedicação legada conta os talentos do arquétipo sucessor (Hellknight Armiger → Hellknight)',
        lock(run({ 'class-feat-2': id('feat-907'), 'class-feat-4': id('t-hk-1'), 'class-feat-6': id('t-hk-2'), 'class-feat-8': id('t-medic') }), 'class-feat-8'), [])
    // Hedge Mage (Impossible Magic pg. 94): "trained in that skill, or expert if you were already trained"; o Foundry põe a perícia e o rank no valor.
    {
        const hedge = { ...ded('feat-9326', 'Hedge Mage Dedication', ['Hedge Mage']), rules: [
            { key: 'ChoiceSet', flag: 'hedgeMage', choices: ['arcana', 'nature', 'athletics'].flatMap((skill) => [{ value: { rank: 2, skill } }, { value: { rank: 1, skill } }]) },
            { key: 'ActiveEffectLike', mode: 'upgrade', path: 'system.skills.{item|flags.system.rulesSelections.hedgeMage.skill}.rank', value: '{item|flags.system.rulesSelections.hedgeMage.rank}' }] }
        const hRules = buildRulesIndex([[hedge], ...Object.values(fixture).filter(Array.isArray)], fixture['core/languages'])
        const at = (skill) => compileBuild({ ...hf, level: 2, choices: { ...hf.choices, 'class-feat-2': id('feat-9326'), 'class-feat-2/choice:hedgeMage': { value: skill } } }, { rules: hRules })
        const child = at('nature').featChildren.find((c) => c.key === 'class-feat-2/choice:hedgeMage')
        expect('Hedge Mage: a escolha oferece as perícias; treina a nova e faz especialista na já treinada', [child?.kind, child?.options?.map((o) => o.value),
            at('nature').skills.rank.nature, at('athletics').skills.rank.athletics], ['skill', ['arcana', 'nature', 'athletics'], 1, 2])
    }
    // Escolha por etiqueta do Foundry (Wizard Dedication, Player Core pg. 223: escolha de escola): vira opção de classe, não "qualquer talento".
    {
        const wiz = { ...ded('feat-5106', 'Wizard Dedication', ['Wizard']), traits: ['Archetype', 'Dedication', 'Multiclass'], rules: [
            { key: 'ChoiceSet', flag: 'arcaneSchool', choices: { filter: ['item:tag:wizard-arcane-school'] } }] }
        const tac = { ...ded('t-tac', 'Tactic Test', ['Commander']), rules: [{ key: 'ChoiceSet', flag: 'tactic', choices: { filter: [{ or: ['item:tag:commander-mobility-tactic', 'item:tag:commander-offensive-tactic'] }] } }] }
        const wRules = buildRulesIndex([[wiz, tac], ...Object.values(fixture).filter(Array.isArray)], fixture['core/languages'])
        const c = compileBuild({ ...hf, level: 2, choices: { ...hf.choices, 'class-feat-2': id('feat-5106') } }, { rules: wRules })
        const t = compileBuild({ ...hf, level: 2, choices: { ...hf.choices, 'class-feat-2': id('t-tac') } }, { rules: wRules })
        expect('Wizard Dedication: a escolha é de escola arcana; etiqueta dentro de "or" também vale', [c.featChildren.find((x) => x.key === 'class-feat-2/choice:arcaneSchool')?.filter?.optionType,
            t.featChildren.find((x) => x.key === 'class-feat-2/choice:tactic')?.filter?.optionType], ['arcane-school', 'tactic'])
    }
    expect('Multitalented dá a dedicação por cima da trava (Player Core pg. 65)', run({ 'class-feat-2': id('t-acro'), 'ancestry-feat-9': id('t-multi'), 'ancestry-feat-9/choice:multitalented': id('t-medic') })
        .warnings.filter((w) => w.code === 'DEDICATION_LOCK').length, 0)

}

// Dedicação e livro da mesa: liberada, vetada e sem restrição. A vetada avisa e não conta para a trava da seguinte.
{
    const book = { ...synthFeat('t-book-ded', 'Booked Dedication', 2, ['Booked'], ['Archetype', 'Dedication']), source: { id: 'source:source-77', page: 1 } }
    const other = synthFeat('t-book-next', 'Next Dedication', 2, ['Next'], ['Archetype', 'Dedication'])
    const bRules = buildRulesIndex([[book, other], ...Object.values(fixture).filter(Array.isArray)], fixture['core/languages'])
    const mesa = (sources) => ({ ...clientRules.DEFAULT_MESA_RULES, sources: { allow: [], deny: [], ...sources } })
    const run = (mesaRules) => compileBuild({ ...hf, level: 4, choices: { ...hf.choices, 'class-feat-2': { id: book.id }, 'class-feat-4': { id: other.id } } }, { rules: bRules, mesaRules })
    const view = (c) => [c.warnings.some((w) => w.code === 'SOURCE_NOT_ALLOWED' && w.entryId === book.id), c.warnings.some((w) => w.code === 'DEDICATION_LOCK')]
    expect('dedicação: sem restrição, liberada, fora da lista, vetada', [view(run(mesa({}))), view(run(mesa({ allow: ['source:source-77', 'source:source-1'] }))),
        view(run(mesa({ allow: ['source:source-1'] }))), view(run(mesa({ deny: ['source:source-77'] })))], [[false, true], [false, true], [true, false], [true, false]])
}

// Foco de classe que não conjura: warden do Ranger (Player Core: "primal spells … Wisdom", treinado com a primeira) e qi do
// Monk ("your key spellcasting attribute is Wisdom", Player Core 2). Sem a tradição, o foco do Ranger não saía na ficha.
{
    const { exportBuild } = await import('../src/modules/character-builder/engine/export.ts')
    const ranger = find('core/classes', 'Ranger'), monk = find('core/classes', 'Monk')
    const focusOf = (cls, key, extra = {}) => {
        const state = base({ level: 1, class: { id: cls.id, keyAttribute: key }, spellcasting: { focus: { repertoire: { 1: [cls === monk ? 'spell:spell-2053' : 'spell:spell-1863'] } } }, ...extra })
        const compiled = compileBuild(state, ctxSpells)
        return exportBuild(state, compiled, { rules: ctxSpells.rules, buildId: 'x' }).build
    }
    const r = focusOf(ranger, 'dex', { choices: { 'class-choice:hunters-edge': { id: 'hunters-edge:hunters-edge-1' } } })
    expect('Ranger: magia warden sai primal, por Sabedoria, treinada', [Object.keys(r.focus ?? {}), Object.keys(r.focus?.primal ?? {}), r.focus?.primal?.wis?.proficiency, r.proficiencies.castingPrimal], [['primal'], ['wis'], 2, 2])
    const m = focusOf(monk, 'str', { choices: { 'focus-tradition': { value: 'occult' } } })
    expect('Monk: qi pela tradição escolhida e por Sabedoria, treinado (não pelo atributo-chave)', [Object.keys(m.focus ?? {}), Object.keys(m.focus?.occult ?? {}), m.focus?.occult?.wis?.proficiency], [['occult'], ['wis'], 2])
}

// Arquétipo de classe pela subclasse (Avenger, War of Immortals pg. 58): a dedicação é o talento de classe do 2º; fora
// dele avisa, e só um arquétipo de classe (Core Rulebook pg. 219).
{
    const rogue = find('core/classes', 'Rogue')
    const avenger = { ...synthFeat('feat-7232', 'Avenger Dedication', 2, ['Avenger'], ['Archetype', 'Class', 'Dedication']) }
    const munitions = { ...synthFeat('feat-7958', 'Munitions Master Dedication', 2, ['Munitions Master'], ['Archetype', 'Class', 'Dedication']) }
    const legend = { ...synthFeat('feat-2994', 'Flexible Spellcaster Dedication', 2, ['Flexible Spellcaster'], ['Archetype', 'Class', 'Dedication']) }
    const aRules = buildRulesIndex([[avenger, munitions, legend], ...Object.values(fixture).filter(Array.isArray)], fixture['core/languages'])
    const run = (choices) => compileBuild(base({ level: 4, class: { id: rogue.id, keyAttribute: 'dex' }, choices: { 'class-choice:racket': { id: 'racket:racket-10' }, ...choices } }), { ...ctxSpells, rules: aRules })
    const codes = (c) => c.warnings.filter((w) => w.code === 'CLASS_DEDICATION' || w.code === 'CLASS_ARCHETYPE_SLOT').map((w) => `${w.code}@${w.ref}`)
    expect('Avenger: dedicação no 2º sem aviso; outra no 2º avisa; a dedicação no 4º avisa; dois arquétipos de classe avisam', [
        codes(run({ 'class-feat-2': { id: avenger.id } })), codes(run({ 'class-feat-2': { id: munitions.id } })),
        codes(run({ 'class-feat-4': { id: avenger.id } })).filter((c) => c.startsWith('CLASS_ARCHETYPE_SLOT')),
        codes(run({ 'class-feat-2': { id: avenger.id }, 'class-feat-4': { id: munitions.id } }))],
        [[], ['CLASS_DEDICATION@class-feat-2'], ['CLASS_ARCHETYPE_SLOT@class-feat-4'], ['CLASS_ARCHETYPE_SLOT@class-feat-4', 'CLASS_ARCHETYPE_SLOT@class-feat-4']])
    expect('o slot do 2º pede a dedicação do Avenger', run({}).featSlots.find((x) => x.key === 'class-feat-2')?.requiredFeat, avenger.id)
    expect('arquétipo de classe não modelado avisa que a troca de características não é aplicada; o Avenger, modelado, não',
        [run({ 'class-feat-2': { id: legend.id } }).warnings.some((w) => w.code === 'UNSUPPORTED_EFFECT' && w.ref === 'class-feat-2'),
            run({ 'class-feat-2': { id: avenger.id } }).warnings.some((w) => w.code === 'UNSUPPORTED_EFFECT' && w.ref === 'class-feat-2')], [true, false])
    // Ajustes do Avenger (War of Immortals pg. 58): 3 + INT perícias em vez de 7 + INT, sem Surprise Attack, divindade
    // exigida com a perícia divina, armadura média acompanhando a leve e a arma favorecida acompanhando simples e marciais.
    const calistria = 'deity:deity-279'
    const adj = (lvl, deity) => compileBuild(base({ level: lvl, class: { id: rogue.id, keyAttribute: 'str' }, origin: { ...base({}).origin, ...(deity ? { deity } : {}) },
        choices: { 'class-choice:racket': { id: 'racket:racket-10' } } }), { ...ctxSpells, rules: aRules })
    const a1 = adj(1, calistria), a13 = adj(13, calistria)
    const plainRogue = compileBuild(base({ level: 1, class: { id: rogue.id, keyAttribute: 'dex' }, choices: { 'class-choice:racket': { id: 'racket:racket-9' } } }), ctxSpells)
    expect('Avenger: 4 perícias a menos que o Thief, sem Surprise Attack, Força como atributo-chave',
        [plainRogue.skillSlots.find((x) => x.key === 'skills-1').count - a1.skillSlots.find((x) => x.key === 'skills-1').count,
            a1.classFeatures.some((f) => f.name === 'Surprise Attack'), a1.keyAttribute], [4, false, 'str'])
    expect('Avenger: divindade exigida (pendente sem ela) e a perícia divina treinada', [adj(1).deityRequired, adj(1).pending.some((p) => p.key === 'class-deity'),
        a1.automaticSkills.some((x) => x.ref === 'skill:deception')], [true, true, true])
    expect('Avenger: armadura média e chicote da divindade acompanham leve e armas no 1º e no 13º',
        [a1.proficiency.defenses.medium, a1.proficiency.weapons?.whip, a13.proficiency.defenses.medium, a13.proficiency.weapons?.whip], [1, 1, 2, 3])
    expect('Avenger: a divindade do racket é a da Origem, sem escolha filha', a1.featChildren.some((ch) => /choice:deity$/.test(ch.key)), false)
    // Vindicator (War of Immortals pg. 64): Religião no lugar de Natureza, divindade, arma favorecida no rank marcial, magias
    // warden divinas e a dedicação no 2º.
    const { exportBuild } = await import('../src/modules/character-builder/engine/export.ts')
    const ranger = find('core/classes', 'Ranger')
    const vind = { ...synthFeat('feat-7256', 'Vindicator Dedication', 2, ['Vindicator'], ['Archetype', 'Class', 'Dedication']) }
    const vRules = buildRulesIndex([[vind], ...Object.values(fixture).filter(Array.isArray)], fixture['core/languages'])
    const vState = base({ level: 2, class: { id: ranger.id, keyAttribute: 'dex' }, origin: { ...base({}).origin, deity: calistria },
        spellcasting: { focus: { repertoire: { 1: ['spell:spell-1863'] } } },
        choices: { 'class-choice:hunters-edge': { id: 'hunters-edge:hunters-edge-7' }, 'class-feat-2': { id: vind.id } } })
    const v = compileBuild(vState, { ...ctxSpells, rules: vRules })
    const vSheet = exportBuild(vState, v, { rules: vRules, buildId: 'x' }).build
    expect('Vindicator: Religião em vez de Natureza, divindade exigida, chicote treinado, warden divina, sem aviso de troca não modelada', [
        v.automaticSkills.some((x) => x.ref === 'skill:religion'), v.automaticSkills.some((x) => x.ref === 'skill:nature'), v.deityRequired,
        v.proficiency.weapons?.whip, Object.keys(vSheet.focus ?? {}), v.featSlots.find((x) => x.key === 'class-feat-2')?.requiredFeat,
        v.warnings.some((w) => w.code === 'UNSUPPORTED_EFFECT' && w.ref === 'class-feat-2')], [true, false, true, 1, ['divine'], vind.id, false])
    const { needsOf } = await import('../src/modules/character-builder/engine/catalog.ts')
    expect('a dedicação exigida pela subclasse entra nas referências do catálogo', needsOf(vState, { classes: [ranger], ancestries: [], heritages: [], archetypes: [] }, null).references.includes('feat:feat-7256'), true)
    // Battle Harbinger (Divine Mysteries pg. 272): creeds por nível, sem Resolute Faith nem Miraculous Spell, a tabela própria
    // de espaços e a battle font (bane ou bless) no lugar da fonte divina.
    const cleric = find('core/classes', 'Cleric')
    const harb = (lvl) => compileBuild(base({ level: lvl, class: { id: cleric.id, keyAttribute: 'wis' }, origin: { ...base({}).origin, deity: calistria },
        choices: { 'class-choice:doctrine': { id: 'doctrine:doctrine-6' } } }), ctxSpells)
    const [h1, h9, h13, h19] = [1, 9, 13, 19].map(harb)
    const pr = (c) => [c.proficiency.fortitude, c.proficiency.will, c.proficiency.classDC, c.proficiency.spell, c.proficiency.attacks.martial, c.proficiency.defenses.medium, c.proficiency.weapons?.whip]
    expect('Battle Harbinger: creeds no 1º, 9º, 13º e 19º', [pr(h1), pr(h9), pr(h13), pr(h19)],
        [[2, 2, 1, 1, 1, 1, 1], [2, 2, 2, 1, 2, 1, 2], [3, 2, 2, 2, 2, 2, 3], [3, 3, 4, 2, 2, 3, 3]])
    expect('Battle Harbinger: sem Resolute Faith nem Miraculous Spell; Reactive Strike no 9º', [h19.classFeatures.some((f) => /Resolute Faith|Miraculous Spell/.test(f.name)),
        h1.taken.some((t) => t.entry.id === 'feat:feat-5832'), h9.taken.some((t) => t.entry.id === 'feat:feat-5832')], [false, false, true])
    expect('Battle Harbinger: espaços da tabela própria e battle font de bane ou bless', [h1.casters[0].perDay.slice(0, 3), h19.casters[0].perDay.slice(7),
        h9.casters[1]?.name, h9.casters[1]?.perDay[5], h9.casters[1]?.accessible], [[5, 1, 0], [0, 2, 2, 0], 'Battle Font', 5, ['spell:spell-1447', 'spell:spell-1451']])
    // Spellshot (Guns & Gears pg. 140): "You use Intelligence for your class DC"; o atributo-chave segue Destreza.
    const gunslinger = find('core/classes', 'Gunslinger')
    const spState = base({ level: 1, class: { id: gunslinger.id, keyAttribute: 'dex' }, choices: { 'class-choice:way': { id: 'way:way-5' } } })
    const sp = compileBuild(spState, ctxSpells)
    const spSheet = exportBuild(spState, sp, { rules: ctxSpells.rules, buildId: 'x' }).build
    const { classDc } = await import('../src/modules/character-viewer/fighter.ts')
    expect('Spellshot: CD de classe por Inteligência, atributo-chave Destreza, e a Ficha lê o mesmo', [sp.keyAttribute, sp.classDcAttribute,
        sp.stats.classDC.parts.at(-1)?.label, spSheet.covil.classDcAttribute, classDc(spSheet) === sp.stats.classDC.total], ['dex', 'int', 'INT', 'int', true])
    // Munitions Master (Battlecry! pg. 64): Inventive Expertise no 7º e Inventive Mastery no 15º; números do light mortar no aviso.
    const inventor = find('core/classes', 'Inventor')
    const mm = (lvl) => compileBuild(base({ level: lvl, class: { id: inventor.id, keyAttribute: 'int' }, choices: { 'class-choice:innovation': { id: 'innovation:innovation-4' } } }), ctxSpells)
    const [m7, m15] = [7, 15].map(mm)
    const at = (c, name) => c.classFeatures.find((f) => f.name === name)?.level
    expect('Munitions Master: Inventive Expertise no 7º e Inventive Mastery no 15º', [at(m7, 'Inventive Expertise'), at(m7, 'Inventive Mastery')], [7, 15])
    expect('Munitions Master: light mortar com CA = CD de classe e 5d6 no 15º', m15.warnings.some((w) => w.message.includes(`CA ${m15.stats.classDC.total}`) && w.message.includes('5d6')), true)
    // Warrior of Legend (War of Immortals pg. 66): sem armadura pesada nem Shield Block, Acrobatics e Athletics, Diehard,
    // fraqueza amaldiçoada (metade do nível, mínimo 1) e as maestrias de arma em lanças e hastes ao mesmo tempo.
    const fighter = find('core/classes', 'Fighter')
    const wol = (lvl, choices = {}) => compileBuild(base({ level: lvl, class: { id: fighter.id, keyAttribute: 'str' },
        inventory: [{ key: 'g', item: 'item:weapon-375', qty: 1, acquired: 'bought', equipped: true }, { key: 'l', item: 'item:weapon-386', qty: 1, acquired: 'bought' }],
        choices: { 'class-archetype': { id: 'archetype:archetype-286' }, ...choices } }), { ...ctxSpells, rules: wRules })
    const wRules = buildRulesIndex([[synthFeat('feat-5140', 'Diehard', 1, [], ['General'])], ...Object.values(fixture).filter(Array.isArray)], fixture['core/languages'])
    const w1 = wol(1), w13 = wol(13, { 'class-archetype:weakness': { value: 'slashing' } })
    const attackOf = (c, name) => c.equipment.strikes.find((x) => x.name === name)?.attack
    expect('Warrior of Legend: sem pesada nem Shield Block, Acrobatics e Athletics, Diehard, fraqueza pendente', [w1.proficiency.defenses.heavy, w1.classFeatures.some((f) => f.name === 'Shield Block'),
        w1.automaticSkills.filter((x) => /acrobatics|athletics/.test(x.ref)).length, w1.taken.some((t) => t.entry.name === 'Diehard'), w1.pending.some((p) => p.key === 'class-archetype:weakness')],
        [0, false, 2, true, true])
    expect('Warrior of Legend no 13º: fraqueza 6, armadura pesada segue sem treino, glaive (haste) lendária, 2 acima da espada longa mestre', [w13.weaknesses, w13.proficiency.defenses.heavy,
        attackOf(w13, 'Glaive') - attackOf(w13, 'Longsword'), w13.groupChoices.length], [['slashing 6'], 0, 2, 0])
    // O racket abre o atributo-chave alternativo (Player Core pg. 162: "Dexterity or an option from rogue's racket").
    const keysOf = (racket) => compileBuild(base({ class: { id: rogue.id }, choices: { 'class-choice:racket': { id: racket } } }), ctxSpells).boostGroups.find((g) => g.key === 'class-key').options
    expect('atributo-chave do Rogue pelo racket: Ruffian, Scoundrel, Mastermind, Thief', ['racket:racket-7', 'racket:racket-8', 'racket:racket-6', 'racket:racket-9'].map(keysOf),
        [['dex', 'str'], ['dex', 'cha'], ['dex', 'int'], ['dex']])
    const wizard = find('core/classes', 'Wizard')
    const stale = compileBuild(base({ level: 9, class: { id: wizard.id }, choices: { 'class-choice:racket': { id: 'racket:racket-7' }, 'class-choice:doctrine': { id: 'doctrine:doctrine-6' } } }), ctxSpells)
    expect('escolha de subclasse de outra classe guardada no estado não vale (Wizard com racket e doutrina antigos)',
        [stale.boostGroups.find((g) => g.key === 'class-key').options, stale.taken.some((t) => t.entry.id === 'feat:feat-5832')], [['int'], false])
}

// Eidolon e construto sem configuração pedem a escolha em Companheiros.
{
    const summoner = find('core/classes', 'Summoner')
    const inventor = find('core/classes', 'Inventor')
    const eidolon = fixture['core/class-features'].find((e) => e.type === 'eidolon' && e.remaster !== false)
    const construct = fixture['core/class-features'].find((e) => e.type === 'innovation' && e.name === 'Construct' && e.remaster !== false)
    const needsCompanion = (c, key) => c.pending.some((p) => p.key === key)
    const s = compileBuild(base({ level: 1, class: { id: summoner.id, keyAttribute: 'cha' }, choices: { 'class-choice:eidolon': { id: eidolon.id } } }), ctxSpells)
    const i = compileBuild(base({ level: 1, class: { id: inventor.id, keyAttribute: 'int' }, choices: { 'class-choice:innovation': { id: construct.id } } }), ctxSpells)
    expect('eidolon e construto: origem reconhecida e configuração pendente', [s.companionRequirements.some((r) => r.kind === 'eidolon'), needsCompanion(s, 'companion:eidolon'),
        i.companionRequirements.some((r) => r.kind === 'construct'), needsCompanion(i, 'companion:construct')], [true, true, true, true])
}

// Variantes de talento (GM Core pg. 84, Gamemastery Guide pg. 194, War of Immortals pg. 77) e o ABP (GM Core pg. 83, Table 4-11).
{
    // Variantes de talento.
    const kinds = (options, level = 20) => compileBuild({ ...hf, level, options: { ...hf.options, ...options } }, { rules }).featSlots
    const levelsOf = (slots, kind) => slots.filter((x) => x.kind === kind).map((x) => x.level)
    expect('Arquétipo Livre: um talento de arquétipo no 2º e a cada par (GM Core pg. 84)', levelsOf(kinds({ variants: { freeArchetype: true } }), 'archetype'), [2, 4, 6, 8, 10, 12, 14, 16, 18, 20])
    const paragon = kinds({ variants: { ancestralParagon: true } })
    expect('Ancestral Paragon: dois no 1º e um a cada ímpar, 11 no total (Gamemastery Guide pg. 194)',
        [paragon.filter((x) => x.kind === 'ancestry' || x.kind === 'paragon').map((x) => x.level).sort((a, b) => a - b)], [[1, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19]])
    expect('Mítico: talento mítico no 2º e a cada par (War of Immortals pg. 77)', levelsOf(kinds({ mythic: { enabled: true } }), 'mythic'), [2, 4, 6, 8, 10, 12, 14, 16, 18, 20])
    const { abpAt } = await import('../src/modules/character-builder/engine/abp.ts')
    // Table 4-11, nível a nível: ataque, dados devastadores, defesa, Percepção, salvaguardas, potências de perícia, ápice.
    const table = {
        1: [0, 1, 0, 0, 0, [], false], 2: [1, 1, 0, 0, 0, [], false], 3: [1, 1, 0, 0, 0, [1], false], 4: [1, 2, 0, 0, 0, [1], false], 5: [1, 2, 1, 0, 0, [1], false],
        6: [1, 2, 1, 0, 0, [1, 1], false], 7: [1, 2, 1, 1, 0, [1, 1], false], 8: [1, 2, 1, 1, 1, [1, 1], false], 9: [1, 2, 1, 1, 1, [2, 1], false], 10: [2, 2, 1, 1, 1, [2, 1], false],
        11: [2, 2, 2, 1, 1, [2, 1], false], 12: [2, 3, 2, 1, 1, [2, 1], false], 13: [2, 3, 2, 2, 1, [2, 2, 1], false], 14: [2, 3, 2, 2, 2, [2, 2, 1], false], 15: [2, 3, 2, 2, 2, [2, 2, 2, 1], false],
        16: [3, 3, 2, 2, 2, [2, 2, 2, 1], false], 17: [3, 3, 2, 2, 2, [3, 2, 2, 1, 1], true], 18: [3, 3, 3, 2, 2, [3, 2, 2, 1, 1], true], 19: [3, 4, 3, 3, 2, [3, 2, 2, 1, 1], true], 20: [3, 4, 3, 3, 3, [3, 3, 2, 2, 1, 1], true],
    }
    for (const [level, want] of Object.entries(table)) {
        const b = abpAt(Number(level))
        expect(`ABP no ${level}º (GM Core pg. 83)`, [b.attack, b.dice, b.defense, b.perception, b.save, b.skillSlots, b.apex], want)
    }

}

// Destino mítico (War of Immortals pg. 77) e a progressão por provações.
{
    const feat = synthFeat
    const synth = [
        feat('t-godling', 'Godling Dedication', 12, ['Godling'], ['Destiny', 'Mythic']), feat('t-rider', 'Apocalypse Rider Dedication', 12, ['Apocalypse Rider'], ['Destiny', 'Mythic']),
        feat('t-myth-2', 'Mythic Two', 2, [], ['Mythic']), feat('t-myth-12', 'Mythic Twelve', 12, [], ['Mythic']),
    ]
    const dRules = buildRulesIndex([synth, ...Object.values(fixture).filter(Array.isArray)], fixture['core/languages'])
    const run = (choices, level = 12, options = {}) => compileBuild({ ...hf, level, options: { ...hf.options, ...options }, choices: { ...hf.choices, ...choices } }, { rules: dRules })
    const id = (x) => ({ id: `feat:${x}` })
    // Destino mítico: só o talento de destino no 12º, e um destino só (War of Immortals pg. 77).
    const mythic = (choices) => run(choices, 14, { mythic: { enabled: true } }).warnings.filter((w) => w.code === 'MYTHIC_DESTINY').map((w) => w.level)
    expect('12º mítico: destino sem aviso; outro talento avisa; dois destinos avisam', [mythic({ 'mythic-feat-12': id('t-godling') }), mythic({ 'mythic-feat-12': id('t-myth-12') }),
        mythic({ 'mythic-feat-12': id('t-godling'), 'mythic-feat-14': id('t-rider') })], [[], ['warn'], ['warn']])
    const trials = compileBuild({ ...hf, level: 4 }, { rules: dRules, mesaRules: { ...clientRules.DEFAULT_MESA_RULES, variants: { ...clientRules.DEFAULT_MESA_RULES.variants, mythic: { enabled: true, progression: 'trials' } } } })
    expect('progressão mítica por provações avisa que o Criador abre por nível', trials.warnings.some((w) => w.code === 'VARIANT_UNSUPPORTED' && /trials|provações/.test(w.message)), true)
}

// A importação apara as listas da AON.
{
    const { normalizeRuleEntry } = await import('../api/_lib/rules-normalize.js')
    expect('a importação apara o nome do arquétipo ("Animal Trainer\\r\\n")', normalizeRuleEntry({ id: 'feat-1201', name: 'Animal Trainer Dedication', category: 'feat', primary_source: 'Pathfinder #152',
        archetype: ['Animal Trainer\r\n'], level: 2, trait_raw: ['Archetype'], source_raw: ['Pathfinder #152 pg. 76'], markdown: 'x' }, { aon_id: 'source-23', name: 'Pathfinder #152' }).data.archetype, ['Animal Trainer'])
}

// Os rótulos de perícia do motor (que não importa a Ficha) são os mesmos de `character-viewer/checks.ts`.
{
    const { SKILL_LABEL } = await import('../src/modules/character-builder/engine/skills.ts')
    const { SKILLS } = await import('../src/modules/character-viewer/checks.ts')
    expect('16 perícias com rótulo', Object.keys(SKILL_LABEL).length, 16)
    for (const skill of SKILLS) expect(`rótulo de ${skill.key} igual ao da Ficha`, SKILL_LABEL[skill.key], skill.label)
}

// Tamanho à escolha da ancestralidade (auditoria 13): Awakened Animal escolhe Tiny, Small, Medium ou Large, com 6, 6, 8
// ou 10 PV de ancestralidade (Howl of the Wild pg. 23). Sem a decisão, pendência e sem PV supostos.
{
    console.log('Tamanho à escolha da ancestralidade')
    const { exportBuild } = await import('../src/modules/character-builder/engine/export.ts')
    const awakened = fixture['core/ancestries'].find((a) => a.id === 'ancestry:ancestry-72')
    const draft = (choices = {}) => base({ origin: { ancestry: awakened.id }, class: { id: fighter.id }, choices: { 'boosts-1': { boosts: ['con'] }, ...choices } })
    const open = compileBuild(draft(), ctx)
    expect('rascunho antigo sem tamanho: pendência na Origem', [open.pending.some((p) => p.key === 'ancestry-size'), open.size], [true, 'Tiny'])
    expect('…sem o aviso de PV ausentes nem de efeito não calculado', open.warnings.filter((w) => w.ref === 'ancestry' && /ANCESTRY_HP_UNKNOWN|UNSUPPORTED/.test(w.code)).length, 0)
    for (const [size, hp] of [['tiny', 6], ['small', 6], ['medium', 8], ['large', 10]]) {
        const state = draft({ 'ancestry-size': { value: size } })
        const out = compileBuild(state, ctx)
        const con = out.attributes.mod.con
        const sheet = exportBuild(state, out, { rules }).build
        expect(`Awakened Animal ${size}: ${hp} PV de ancestralidade, total = 10 + CON + ${hp}`, [out.size.toLowerCase(), out.ancestryHp, out.stats.hp.total, sheet.attributes.ancestryhp, sheet.sizeName.toLowerCase(), out.pending.some((p) => p.key === 'ancestry-size')],
            [size, hp, 10 + con + hp, hp, size, false])
    }
    expect('tamanho fora das opções continua pendente', compileBuild(draft({ 'ancestry-size': { value: 'huge' } }), ctx).pending.some((p) => p.key === 'ancestry-size'), true)
    const humanOut = compileBuild(base({ origin: { ancestry: human.id } }), ctx)
    expect('humano (PV fixos): sem decisão de tamanho', [humanOut.ancestryHp, humanOut.size, humanOut.pending.some((p) => p.key === 'ancestry-size')], [human.ancestry.hp, human.ancestry.size, false])
}

// Reborn Soul (auditoria 14, Dark Archive Remastered pg. 176): dois Lores da vida passada e, no 3º, 7º e 15º, um aumento
// para CADA um, automático, como dois Additional Lore (Player Core pg. 252), além dos aumentos da classe. Decisão da mesa.
{
    console.log('Reborn Soul')
    const { exportBuild } = await import('../src/modules/character-builder/engine/export.ts')
    const reborn = fixture['core/backgrounds'].find((b) => b.id === 'background:background-590')
    const lores = ['lore:sailing', 'lore:taldor']
    const draft = (level, choices = {}) => base({ level, origin: { ancestry: human.id, background: reborn.id }, class: { id: fighter.id }, choices: { 'lore-background': { skills: lores }, ...choices } })
    const one = compileBuild(base({ level: 1, origin: { ancestry: human.id, background: reborn.id }, class: { id: fighter.id } }), ctx)
    expect('1º: decisão de dois Lores do background', one.skillSlots.find((sl) => sl.key === 'lore-background')?.count, 2)
    const loreRank = (out, ref) => out.skills.lores.find((l) => l.key === ref)?.rank ?? 0
    const ranks = (lvl) => { const o = compileBuild(draft(lvl), ctx); return lores.map((r) => loreRank(o, r)) }
    expect('1º, 3º, 7º, 15º: os dois Lores sobem juntos (treinado, especialista, mestre, lendário)', [ranks(1), ranks(3), ranks(7), ranks(15)], [[1, 1], [2, 2], [3, 3], [4, 4]])
    const three = compileBuild(draft(3), ctx)
    expect('…sem vaga nem pendência para esses aumentos; o da classe segue', [three.skillSlots.some((sl) => /-background$/.test(sl.key) && sl.key !== 'lore-background'), three.skillSlots.some((sl) => sl.key === 'skill-increase-3')], [false, true])
    const extra = compileBuild(draft(7, { 'skill-increase-3': { skills: ['lore:sailing'] } }), ctx)
    expect('aumento da classe no mesmo Lore: o automático para no teto do nível e avisa', [loreRank(extra, 'lore:sailing'), extra.warnings.some((w) => w.code === 'SKILL_RANK_CAP')], [3, true])
    const sheet = exportBuild(draft(3), compileBuild(draft(3), ctx), { rules }).build
    expect('os dois Lores vão para o retrato, em especialista', lores.map((ref) => sheet.lores.find(([name]) => name.toLowerCase() === ref.slice(5))?.[1]), [4, 4])
}

// Additional Lore (auditoria das classes, 1; Player Core pg. 252): um Lore à escolha, aumentos próprios no 3º, 7º e 15º,
// também pelos níveis que já passaram quando o talento entra depois, e repetível sem aviso.
{
    console.log('Additional Lore')
    const addLore = 'feat:feat-5114'
    const at = (level, choices) => compileBuild({ ...hf, level, choices: { ...hf.choices, ...choices } }, ctx)
    const loreRank = (out, ref) => out.skills.lores.find((l) => l.key === ref)?.rank ?? 0
    const one = at(2, { 'skill-feat-2': { id: addLore } })
    expect('2º: a vaga do Lore do talento fica pendente', one.pending.some((p) => p.key === 'skill-feat-2/choice:lore'), true)
    const ranks = (level) => loreRank(at(level, { 'skill-feat-2': { id: addLore }, 'skill-feat-2/choice:lore': { skills: ['lore:sailing'] } }), 'lore:sailing')
    expect('2º, 3º, 7º, 15º: treinado, especialista, mestre, lendário', [2, 3, 7, 15].map(ranks), [1, 2, 3, 4])
    const late = at(10, { 'skill-feat-10': { id: addLore }, 'skill-feat-10/choice:lore': { skills: ['lore:sailing'] } })
    expect('escolhido no 10º: já entra mestre (3º e 7º contam)', loreRank(late, 'lore:sailing'), 3)
    const twice = at(4, { 'skill-feat-2': { id: addLore }, 'skill-feat-2/choice:lore': { skills: ['lore:sailing'] }, 'skill-feat-4': { id: addLore }, 'skill-feat-4/choice:lore': { skills: ['lore:taldor'] } })
    expect('duas vezes: dois Lores e nenhum aviso de repetido', [loreRank(twice, 'lore:sailing'), loreRank(twice, 'lore:taldor'), twice.warnings.some((w) => w.code === 'DUPLICATE_FEAT')], [2, 2, false])
}

// Treino de dedicação em perícia já treinada (auditoria das classes; Wizard Dedication, Player Core pg. 219): "you instead
// become trained in a skill of your choice".
{
    console.log('Dedicação em perícia já treinada')
    const ded = (skills) => compileBuild(base({ level: 2, origin: { ancestry: human.id, background: artist.id }, class: { id: fighter.id, keyAttribute: 'str' },
        options: { variants: { freeArchetype: true } }, choices: { ...hf.choices, 'skills-1': { skills }, 'archetype-feat-2': { id: 'feat:feat-5106' }, 'archetype-feat-2/choice:swap-arcana': { skills: ['skill:stealth'] } } }), ctx)
    const fresh = ded(['skill:intimidation', 'skill:survival', 'lore:warfare'])
    expect('Arcana nova: treinada pela dedicação, sem vaga de troca', [fresh.skills.rank.arcana, fresh.skillSlots.some((sl) => sl.key === 'archetype-feat-2/choice:swap-arcana'), fresh.skills.rank.stealth], [1, false, 0])
    const already = ded(['skill:arcana', 'skill:survival', 'lore:warfare'])
    expect('Arcana já treinada: vaga de troca e a perícia escolhida treinada', [already.skillSlots.some((sl) => sl.key === 'archetype-feat-2/choice:swap-arcana'), already.skills.rank.stealth], [true, 1])
}

// Auditoria das classes: origem e talentos que o motor calculava errado.
{
    console.log('Origem, ordem druídica e vagas de arquétipo')
    const fighterAt = (level, over) => compileBuild(base({ level, origin: { ancestry: human.id, background: artist.id }, class: { id: fighter.id, keyAttribute: 'str' },
        options: { variants: { freeArchetype: true } }, ...over, choices: { ...hf.choices, ...over.choices } }), ctx)
    // Artisan Android (Ancestry Guide pg. 71): "You become trained in Crafting (or another skill if you're already trained").
    const android = find('core/ancestries', 'Android')
    const artisan = (skills) => compileBuild(base({ origin: { ancestry: android.id, heritage: 'heritage:heritage-113', background: artist.id }, class: { id: fighter.id, keyAttribute: 'str' },
        choices: { ...hf.choices, 'skills-1': { skills }, 'heritage/choice:swap-crafting': { skills: ['skill:stealth'] } } }), ctx)
    expect('Artisan Android: Ofício treinado pela herança', artisan(['skill:intimidation', 'skill:survival', 'lore:warfare']).skills.rank.crafting, 1)
    const artisanAgain = artisan(['skill:crafting', 'skill:survival', 'lore:warfare'])
    expect('Artisan Android já treinado em Ofício: perícia à escolha', [artisanAgain.skillSlots.some((sl) => sl.key === 'heritage/choice:swap-crafting'), artisanAgain.skills.rank.stealth], [true, 1])
    // Druid Dedication (Player Core pg. 216): "trained in Nature and your order's associated skill" (Storm: Acrobatics).
    const storm = fighterAt(2, { choices: { 'archetype-feat-2': { id: 'feat:feat-5073' }, 'archetype-feat-2/choice:druidicOrder': { id: 'druidic-order:druidic-order-10' } } })
    expect('Druid Dedication com a ordem Storm: Natureza e Acrobacia treinadas', [storm.skills.rank.nature, storm.skills.rank.acrobatics], [1, 1])
    // Talento de classe listado pelo arquétipo (Bastion, Player Core 2) cabe na vaga de arquétipo.
    const bastion = fighterAt(4, { choices: { 'archetype-feat-4': { id: 'feat:feat-4793' } } })
    expect('Shielded Stride na vaga de arquétipo: sem WRONG_SLOT', bastion.warnings.some((w) => w.code === 'WRONG_SLOT' && w.ref === 'archetype-feat-4'), false)
    // …mas só com a dedicação do arquétipo que o lista (Player Core pg. 215).
    expect('Shielded Stride sem a Bastion Dedication: avisa', bastion.warnings.some((w) => w.code === 'ARCHETYPE_NO_DEDICATION' && w.ref === 'archetype-feat-4'), true)
    const bastionDed = fighterAt(4, { choices: { 'archetype-feat-2': { id: find('feats/archetype/bastion', 'Bastion Dedication').id }, 'archetype-feat-4': { id: 'feat:feat-4793' } } })
    expect('Shielded Stride com a Bastion Dedication: sem aviso', bastionDed.warnings.some((w) => w.code === 'ARCHETYPE_NO_DEDICATION'), false)
    // Bombas alquímicas (Player Core pg. 280; Alchemist, Player Core 2 pg. 56): golpe da arma Alchemical Bomb, com o
    // dano e o bônus de item da versão; treinado no 1º, expert no 7º e mestre no 15º.
    const { exportBuild: exportBombs } = await import('../src/modules/character-builder/engine/export.ts')
    const alchemist = find('core/classes', 'Alchemist')
    const fire = find('items/consumables', "Alchemist's Fire (Moderate)")
    const glue = find('items/consumables', 'Glue Bomb (Lesser)')
    const bombState = (level) => base({ level, class: { id: alchemist.id, keyAttribute: 'int' },
        inventory: [{ key: 'fire', item: fire.id, qty: 3, acquired: 'bought' }, { key: 'glue', item: glue.id, qty: 1, acquired: 'bought' }] })
    const bombsAt = (level) => compileBuild(bombState(level), ctx)
    const b1 = bombsAt(1)
    const fireStrike = b1.equipment.strikes.find((st) => st.key === 'fire')
    expect('Alchemist 1º: treinado em alchemical bomb', b1.proficiency.weapons?.['alchemical bomb'], 1)
    expect('Alchemist\'s Fire (Moderate): +1 de item, 2d8 de fogo, 2 persistente', [fireStrike?.attack, fireStrike?.dice, fireStrike?.die, fireStrike?.damageType, fireStrike?.damageBonus, fireStrike?.extraDamage],
        [3 + 1, 2, 'd8', 'Fire', 0, ['2 persistent fire']])
    expect('Glue Bomb, sem dano: não vira golpe', b1.equipment.strikes.some((st) => st.key === 'glue'), false)
    expect('"Trained in alchemical bombs" não vira aviso', b1.warnings.some((w) => /alchemical bombs/i.test(w.message)), false)
    expect('Alchemist 7º e 15º: expert e mestre em alchemical bomb', [bombsAt(7).proficiency.weapons?.['alchemical bomb'], bombsAt(15).proficiency.weapons?.['alchemical bomb']], [2, 3])
    // Versatile Vials (Player Core 2 pg. 56): bomba de ácido no grau mais alto que o Alchemist cria (moderado no 4º).
    const vial = (c) => c.equipment.strikes.find((st) => st.key === 'versatile-vial')
    expect('frasco versátil no 1º: 1d6 ácido, sem bônus de item', [vial(b1)?.attack, vial(b1)?.dice, vial(b1)?.die, vial(b1)?.damageType], [3, 1, 'd6', 'Acid'])
    const b4 = bombsAt(4)
    expect('frasco versátil no 4º: moderado, 2d6 e +1 de item', [vial(b4)?.attack, vial(b4)?.dice, vial(b4)?.display], [4 + 2 + 1, 2, 'Versatile Vial (Moderate)'])
    expect('Fighter não tem frasco versátil', fighterAt(4, { choices: {} }).equipment.strikes.some((st) => st.key === 'versatile-vial'), false)
    const exported = exportBombs(bombState(1), b1, ctx).build
    const fireOut = exported.weapons.find((w) => w.name === fire.name)
    expect('exportação: bomba em weapons (pot = item, str = dados), fora do equipamento', [fireOut?.pot, fireOut?.str, exported.equipment.some(([n]) => n === fire.name)], [1, 'striking', false])
    // Ikon de arma ou escudo (War of Immortals pg. 28: "a special item provided or created by your divinity"): a origem
    // ("novo" ou "um que já tenho") é escolha; a arma nova é escolhida pelo filtro da ikon e entra no inventário como ganha.
    const { grantInventoryKey, itemMatches } = await import('../src/modules/character-builder/engine/itemPredicate.ts')
    const exemplar = find('core/classes', 'Exemplar')
    const barrows = find('core/class-features', "Barrow's Edge")
    const aegis = find('core/class-features', 'Mirrored Aegis')
    const longsword = fixture['items/weapons'].find((e) => e.name === 'Longsword' && e.remaster !== false) ?? find('items/weapons', 'Longsword')
    const bow = fixture['items/weapons'].find((e) => e.item?.weapon?.range && /^base /i.test(e.item?.subcategory ?? ''))
    const steel = find('items/shields', 'Steel Shield')
    const ikonKey = `awarded:${barrows.aon.id}/choice:grantedIkon`
    const ikonAt = (choices, inventory = []) => compileBuild(base({ level: 1, class: { id: exemplar.id, keyAttribute: 'str' }, inventory,
        choices: { 'class-choice:ikon:1': { id: barrows.id }, 'class-choice:ikon:2': { id: aegis.id }, ...choices } }), { ...ctx, classOptions: fixture['core/class-features'] })
    const ik0 = ikonAt({})
    const originKey = `awarded:${barrows.aon.id}/choice:barrows-edge-origin`
    expect('Barrow\'s Edge: a origem vira escolha (novo ou um que já tenho)', ik0.featChildren.find((c) => c.key === originKey)?.options?.map((o) => o.value), ['granted', 'existing'])
    expect('sem a origem, não pede a arma', ik0.featChildren.some((c) => c.key === ikonKey), false)
    expect('o aviso genérico de item escolhido sai', ik0.warnings.some((w) => /item escolhido não entra/.test(w.message)), false)
    const ikExisting = ikonAt({ [originKey]: { value: 'existing' } })
    expect('origem "um que já tenho": não pede arma', ikExisting.featChildren.some((c) => c.key === ikonKey), false)
    const ikNew = ikonAt({ [originKey]: { value: 'granted' } })
    const ikonSlot = ikNew.featChildren.find((c) => c.key === ikonKey)
    expect('origem "novo": pede a arma pelo filtro da ikon', [ikonSlot?.kind, ikonSlot?.itemFilter?.itemType, ikNew.pending.some((p) => p.key === ikonKey)], ['item', 'weapon', true])
    expect('filtro: espada longa cabe (corpo a corpo, cortante, nível 0)', itemMatches(longsword, ikonSlot.itemFilter), true)
    expect('filtro: arco não cabe (à distância)', itemMatches(bow, ikonSlot.itemFilter), false)
    const ikChosen = (id, inv = true) => ikonAt({ [originKey]: { value: 'granted' }, [ikonKey]: { id } }, inv ? [{ key: grantInventoryKey(ikonKey), item: id, qty: 1, acquired: 'given' }] : [])
    const withSword = ikChosen(longsword.id)
    expect('a espada concedida vira golpe, sem aviso', [withSword.equipment.strikes.some((st) => st.key === grantInventoryKey(ikonKey)), withSword.warnings.filter((w) => /^ITEM_CHOICE/.test(w.code)).length], [true, 0])
    expect('fora do filtro: avisa, não trava', ikChosen(bow.id).warnings.some((w) => w.code === 'ITEM_CHOICE_FILTER'), true)
    expect('escolhida sem a linha no inventário: avisa', ikChosen(longsword.id, false).warnings.some((w) => w.code === 'ITEM_CHOICE_MISSING'), true)
    const orphan = ikonAt({ [originKey]: { value: 'existing' } }, [{ key: grantInventoryKey(ikonKey), item: longsword.id, qty: 1, acquired: 'given' }])
    expect('origem trocada com o item já no inventário: avisa que sobrou', orphan.warnings.some((w) => w.code === 'ITEM_CHOICE_ORPHAN'), true)
    const aegisKey = `awarded:${aegis.aon.id}/choice:grantedIkon`
    const aegisSlot = ikonAt({ [`awarded:${aegis.aon.id}/choice:mirrored-aegis-origin`]: { value: 'granted' } }).featChildren.find((c) => c.key === aegisKey)
    expect('Mirrored Aegis: escudo pelo filtro', [aegisSlot?.itemFilter?.itemType, itemMatches(steel, aegisSlot.itemFilter), itemMatches(longsword, aegisSlot.itemFilter)], ['shield', true, false])
    // Implemento do Thaumaturge: "You begin play with a mundane item of that type" (First Implement, Dark Archive
    // Remastered pg. 31); a arma tem de ser de uma mão (Weapon, pg. 41).
    const thaum = fixture['core/classes'].find((c) => c.name === 'Thaumaturge' && c.remaster !== false)
    const weaponImpl = fixture['core/class-features'].find((e) => e.id === 'implement:implement-25')
    const implKey = `awarded:${weaponImpl.aon.id}/choice:weaponImplement`
    const implSlot = compileBuild(base({ level: 1, class: { id: thaum.id, keyAttribute: 'cha' }, choices: { 'class-choice:implement': { id: weaponImpl.id } } }),
        { ...ctx, classOptions: fixture['core/class-features'] }).featChildren.find((c) => c.key === implKey)
    const greatsword = fixture['items/weapons'].find((e) => e.item?.hands === '2' && /^base /i.test(e.item?.subcategory ?? ''))
    expect('implemento Weapon: arma de uma mão concedida', [implSlot?.kind, itemMatches(longsword, implSlot.itemFilter), itemMatches(greatsword, implSlot.itemFilter)], ['item', true, false])
    expect('chave do inventário passa no sanitizador', serverSanitize.sanitizeBuildState({ ...base(), inventory: [{ key: grantInventoryKey(ikonKey), item: longsword.id, qty: 1, acquired: 'given' }] })?.inventory.length, 1)
    // Magia escolhida em talento. Entradas sintéticas com a id da AON (o recorte não traz estes talentos); o suplemento
    // inato e as escolhas de foco são pela id.
    const synth = (aon, name, traits, level = 1) => ({ id: `feat:${aon}`, name, type: 'feat', level, traits, aon: { id: aon }, remaster: true,
        rules: [{ key: 'ChoiceSet', flag: 'spell', choices: { filter: [], itemType: 'spell', slugsAsValues: true } }] })
    const dragonSpit = synth('feat-941', 'Dragon Spit', ['Human'])
    const diverse = synth('feat-6082', 'Diverse Mystery', ['Oracle'], 16)
    const parallel = synth('feat-8323', 'Parallel Breakthrough', ['Psychic'], 6)
    const spellRules = buildRulesIndex([[dragonSpit, diverse, parallel], ...Object.values(fixture).filter(Array.isArray)], fixture['core/languages'])
    // Dragon Spit (Character Guide pg. 12): um truque entre acid splash, electric arc, produce flame e ray of frost, inato arcano à vontade.
    const spit = (choices = {}) => compileBuild({ ...hf, choices: { ...hf.choices, 'ancestry-feat-1': { id: dragonSpit.id }, ...choices } }, { ...ctx, rules: spellRules })
    const spit0 = spit()
    const spitChoice = spit0.innate.find((i) => i.from === dragonSpit.id)?.choices[0]
    expect('Dragon Spit: inata arcana com a lista do texto', [spit0.innate.find((i) => i.from === dragonSpit.id)?.tradition, spitChoice?.options?.includes('spell:spell-1509'), spitChoice?.options?.length], ['arcane', true, 5])
    expect('Dragon Spit: sem o aviso de magia escolhida', spit0.warnings.some((w) => /magia escolhida não entra/.test(w.message)), false)
    const spit1 = spit({ [`${spitChoice.key}:0`]: { id: 'spell:spell-1509' } })
    expect('Dragon Spit: o truque escolhido entra nas inatas, à vontade', spit1.innate.find((i) => i.from === dragonSpit.id)?.spells.map((x) => [x.id, x.uses]), [['spell:spell-1509', 0]])
    // Diverse Mystery (Player Core 2 pg. 143): revelação inicial ou avançada de outro mistério, como magia de foco.
    const oracle = fixture['core/classes'].find((c) => c.name === 'Oracle' && c.remaster !== false)
    const diverseAt = (choices = {}) => compileBuild(base({ level: 16, class: { id: oracle.id, keyAttribute: 'cha' },
        choices: { 'class-choice:mystery': { id: 'mystery:mystery-12' }, 'class-feat-16': { id: diverse.id }, ...choices } }), { ...ctx, rules: spellRules, classOptions: fixture['core/class-features'] })
    const diverseChoice = diverseAt().focus.choices.find((c) => c.key === 'focus-choice:feat-6082')
    expect('Diverse Mystery: outros mistérios (não o próprio), sem a revelação maior', [diverseChoice?.options.includes('spell:spell-2069'), diverseChoice?.options.includes('spell:spell-2066'), diverseChoice?.options.includes('spell:spell-2071')], [true, false, false])
    expect('Diverse Mystery: a revelação escolhida vira magia de foco', diverseAt({ 'focus-choice:feat-6082': { id: 'spell:spell-2069' } }).focus.granted.some((g) => g.id === 'spell:spell-2069'), true)
    // Parallel Breakthrough (Dark Archive Remastered pg. 25): o truque único de superfície de outra mente consciente.
    const psychic = fixture['core/classes'].find((c) => c.name === 'Psychic' && c.remaster !== false)
    const parallelChoice = compileBuild(base({ level: 6, class: { id: psychic.id, keyAttribute: 'int' },
        choices: { 'class-choice:conscious-mind': { id: 'conscious-mind:conscious-mind-7' }, 'class-feat-6': { id: parallel.id } } }), { ...ctx, rules: spellRules, classOptions: fixture['core/class-features'] })
        .focus.choices.find((c) => c.key === 'focus-choice:feat-8323')
    expect('Parallel Breakthrough: truque de superfície de outra mente, não da própria', [parallelChoice?.options.includes('spell:spell-2550'), parallelChoice?.options.includes('spell:spell-2547')], [true, false])
    // Universal Ancestry (Traits.aspx?ID=467: "available to all ancestries"): Weight of Experience (Season of Ghosts pg. 319)
    // na vaga de ancestralidade de um humano, com o treino e o Assurance na perícia escolhida.
    const { featListPaths: listPaths } = await import('../src/modules/character-builder/engine/catalog.ts')
    expect('feats/other entra nas listas de quem tem ancestralidade', listPaths({ ancestryName: 'Human', archetypes: [] }).includes('feats/other'), true)
    const woe = compileBuild({ ...hf, choices: { ...hf.choices, 'ancestry-feat-1': { id: 'feat:feat-8195' }, 'ancestry-feat-1/choice:skill': { value: 'thievery' } } }, ctx)
    expect('Weight of Experience: cabe na vaga de ancestralidade, treina a perícia e dá Assurance',
        [woe.warnings.some((w) => w.code === 'WRONG_SLOT' && w.ref === 'ancestry-feat-1'), woe.skills.rank.thievery >= 1, woe.taken.some((t) => t.entry.name === 'Assurance')], [false, true, true])
    // Talento guardado como caseiro que o catálogo tem: compila como o do catálogo.
    const relinked = fighterAt(2, { choices: { 'skill-feat-2': { id: 'custom:assurance', name: 'Assurance' } } })
    expect('caseiro "Assurance" religado ao do catálogo', relinked.taken.find((t) => t.slot === 'skill-feat-2')?.entry.id.startsWith('feat:'), true)
    // Aiuvarin (Player Core pg. 82): "you can choose from aiuvarin and elf feats".
    const aiuvarin = compileBuild(base({ origin: { ancestry: human.id, heritage: 'heritage:heritage-281', background: artist.id }, class: { id: fighter.id, keyAttribute: 'str' },
        choices: { ...hf.choices, 'ancestry-feat-1': { id: fixture['feats/ancestry/elf'].find((e) => e.remaster && e.level === 1).id } } }), ctx)
    expect('Aiuvarin: talento de elfo na vaga de ancestralidade', aiuvarin.warnings.some((w) => w.code === 'WRONG_SLOT'), false)
    expect('Lore com acento: "Numéria" vira lore:numeria', skillRef('Numéria Lore'), 'lore:numeria')
    // Idiomas (Player Core): humano ganha 1 + INT; Multilingual, 2 (pg. 258); a Druid Dedication dá Wildsong sem vaga (pg. 216).
    const lang = (n) => fixture['core/languages'].find((l) => l.name === n && l.remaster !== false)?.id
    const human0 = compileBuild({ ...hf, origin: { ...hf.origin, languages: [] } }, ctx)
    expect('Humano com INT +0: 1 idioma a escolher', human0.languageSlots, 1)
    const multi = fighterAt(2, { origin: { ancestry: human.id, background: artist.id, languages: [lang('Elven'), lang('Dwarven'), lang('Orcish')] }, choices: { 'skills-1': { skills: ['skill:society', 'skill:survival', 'lore:warfare'] }, 'skill-feat-2': { id: 'feat:feat-5181' } } })
    expect('Multilingual: 3 idiomas sem pendência nem aviso', [multi.pending.some((p) => p.key === 'languages'), multi.warnings.some((w) => w.code === 'LANGUAGE_TOO_MANY')], [false, false])
    const wild = fighterAt(2, { origin: { ancestry: human.id, background: artist.id, languages: [lang('Elven'), lang('Wildsong')] }, choices: { 'archetype-feat-2': { id: 'feat:feat-5073' } } })
    // O Comum da ancestralidade guardado entre os escolhidos (rascunho antigo do Loki) não gasta vaga.
    const withCommon = compileBuild({ ...hf, origin: { ...hf.origin, languages: [lang('Common'), lang('Elven')] } }, ctx)
    expect('Comum da ancestralidade entre os escolhidos não conta como idioma a mais', withCommon.warnings.some((w) => w.code === 'LANGUAGE_TOO_MANY'), false)
    expect('Druid Dedication: Wildsong não gasta vaga', [wild.warnings.some((w) => w.code === 'LANGUAGE_TOO_MANY'), wild.languages.includes('Wildsong')], [false, true])
}

// Auditoria das classes: antecedente com perícia à escolha, Skilled Human, reserva do Psychic e tradição do Monk.
{
    console.log('Antecedente, Skilled Human, foco do Psychic e do Monk')
    const { exportBuild: exp } = await import('../src/modules/character-builder/engine/export.ts')
    // Scholar (Player Core pg. 88): "trained in your choice of Arcana, Nature, Occultism, or Religion".
    const scholar = { id: 'background:teste-scholar', name: 'Scholar', type: 'background', source: { id: 'source:source-216' }, aon: { id: 'teste-scholar' }, remaster: true, traits: [],
        background: { boosts: ['int', 'wis'], skills: ['Academia Lore'], feats: [] },
        rules: [{ key: 'ChoiceSet', flag: 'skill', choices: ['arcana', 'nature', 'occultism', 'religion'].map((value) => ({ value })) },
            { key: 'ActiveEffectLike', mode: 'upgrade', path: 'system.skills.{item|flags.system.rulesSelections.skill}.rank', value: 1 }] }
    const withScholar = { ...rules, get: (id) => (id === scholar.id ? scholar : rules.get(id)) }
    const magus = find('core/classes', 'Magus')
    const sch = (skill) => compileBuild(base({ origin: { ancestry: human.id, background: scholar.id }, class: { id: magus.id, keyAttribute: 'str' },
        choices: { 'background-skill': { skills: [skill] } } }), { ...ctx, rules: withScholar })
    const nature = sch('skill:nature'), arcana = sch('skill:arcana')
    expect('Scholar: a perícia escolhida fica treinada', nature.skills.rank.nature, 1)
    // O Magus treina Arcana (Player Core 2): a repetição vira um treino livre a mais.
    expect('Scholar em Arcana num Magus: um treino livre a mais', arcana.skillSlots.find((sl) => sl.key === 'skills-1').count - nature.skillSlots.find((sl) => sl.key === 'skills-1').count, 1)
    // Skilled Human (Player Core pg. 43): treinado na escolha e especialista no 5º.
    const skilled = (level) => compileBuild({ ...hf, level, origin: { ...hf.origin, heritage: 'heritage:heritage-261' }, choices: { ...hf.choices, 'awarded:heritage-261/choice:skill': { value: 'religion' } } }, ctx).skills.rank.religion
    expect('Skilled Human: treinado no 1º e especialista no 5º', [skilled(1), skilled(5)], [1, 2])
    // Psychic (Dark Archive Remastered pp. 8–9): reserva de 2, mais 1 com o Clarity of Focus (5º).
    const psychic = find('core/classes', 'Psychic')
    const psy = (level) => compileBuild(base({ level, class: { id: psychic.id, keyAttribute: 'int' } }), ctxSpells).focus.points
    expect('Psychic: 2 pontos de foco no 1º e 3 no 5º', [psy(1), psy(5)], [2, 3])
    // Monk (Player Core 2 pg. 119): qi spells divinas ou ocultas, à escolha; treinado na CD e no ataque delas.
    const monk = find('core/classes', 'Monk')
    const monkState = (choices) => base({ level: 2, class: { id: monk.id, keyAttribute: 'str' }, choices: { 'class-feat-2': { id: 'feat:feat-5981' }, 'focus-choice:feat-5981': { id: 'spell:spell-2053' }, ...choices } })
    const open = compileBuild(monkState({}), ctxSpells)
    expect('Monk com Qi Spells: tradição das magias de foco pendente', open.pending.some((p) => p.key === 'focus-tradition'), true)
    const occultState = monkState({ 'focus-tradition': { value: 'occult' } })
    const occult = compileBuild(occultState, ctxSpells)
    expect('Monk oculto: sem pendência e treinado em conjuração oculta', [occult.pending.some((p) => p.key === 'focus-tradition'), exp(occultState, occult, { rules: ctxSpells.rules }).build.proficiencies.castingOccult], [false, 2])
}

// Canny Acumen (auditoria das classes, 3; Player Core pg. 253): especialista na escolha e mestre no 17º.
{
    console.log('Canny Acumen')
    const canny = (level) => compileBuild({ ...hf, level, choices: { ...hf.choices, 'general-feat-3': { id: 'feat:feat-5130' }, 'general-feat-3/choice:cannyAcumen': { value: 'system.saves.will.rank' } } }, ctx)
    expect('Vontade: especialista no 3º e mestre no 17º (o Guerreiro só a leva a especialista no 9º)', [canny(3).proficiency.will, canny(17).proficiency.will], [2, 3])
}

// Aumento de perícia em Lore (auditoria 3, Player Core pg. 240): cada Lore é uma perícia, também para aumento.
{
    console.log('Aumento de perícia em Lore')
    const { exportBuild } = await import('../src/modules/character-builder/engine/export.ts')
    const loreAt = (out, ref) => out.skills.lores.find((l) => l.key === ref)?.rank ?? 0
    const st = { ...hf, level: 3, choices: { ...hf.choices, 'skill-increase-3': { skills: ['lore:art'] } } }
    const up = compileBuild(st, ctx)
    expect('Lore do antecedente treinado → especialista no aumento do 3º', [loreAt(up, 'lore:art'), up.pending.some((p) => p.key === 'skill-increase-3')], [2, false])
    const fresh = compileBuild({ ...hf, level: 3, choices: { ...hf.choices, 'skill-increase-3': { skills: ['lore:sailing'] } } }, ctx)
    expect('Lore novo no aumento → treinado', loreAt(fresh, 'lore:sailing'), 1)
    const sheet = exportBuild(st, up, { rules }).build
    expect('…e o retrato leva o Lore especialista', sheet.lores.find(([n]) => /art/i.test(n))?.[1], 4)
}

// Ordem dos treinos e aumentos (auditoria 4, Player Core pg. 29 e 92): o treino da INT entra no nível dele, e o seletor
// trava só o que já estava treinado antes da vaga.
{
    console.log('Ordem dos treinos e aumentos')
    const five = { ...hf, level: 5, choices: { ...hf.choices, 'boosts-5': { boosts: ['str', 'dex', 'con', 'int'] } } }
    const slotOf = (out, key) => out.skillSlots.find((sl) => sl.key === key)
    const a = compileBuild({ ...five, choices: { ...five.choices, 'skill-increase-3': { skills: ['skill:medicine'] }, 'skills-int-5': { skills: ['skill:medicine'] } } }, ctx)
    expect('aumento do 3º treinou Medicina: o treino da INT do 5º nela não vira especialista e avisa', [a.skills.rank.medicine, a.warnings.some((w) => w.code === 'SKILL_TRAIN_WASTED' && w.ref === 'skills-int-5')], [1, true])
    expect('…e o seletor do 5º trava Medicina', slotOf(a, 'skills-int-5').blocked.includes('skill:medicine'), true)
    const b = compileBuild({ ...five, choices: { ...five.choices, 'skill-increase-3': { skills: ['skill:medicine'] } } }, ctx)
    expect('o seletor do 1º não trava a perícia que só sobe no 3º', slotOf(b, 'skills-1').blocked.includes('skill:medicine'), false)
    const c = compileBuild({ ...five, choices: { ...five.choices, 'skills-int-5': { skills: ['skill:medicine'] }, 'skill-increase-5': { skills: ['skill:medicine'] } } }, ctx)
    expect('treino da INT e aumento no mesmo nível: especialista, sem aviso', [c.skills.rank.medicine, c.warnings.some((w) => w.code === 'SKILL_TRAIN_WASTED')], [2, false])
}

// Chamado mítico sem talento mítico (auditoria 5, War of Immortals pp. 76–78): a Ficha reconhece o mítico pelo chamado.
{
    console.log('Chamado mítico na Ficha')
    const { exportBuild } = await import('../src/modules/character-builder/engine/export.ts')
    const { isMythicCharacter } = await import('../src/modules/character-viewer/helpers.ts')
    const { mythicOptionFor } = await import('../src/modules/character-viewer/mythicUse.ts')
    const mctx = { rules, tables: fixture['core/tables'], classOptions: fixture['core/class-features'] }
    const draft = (level, startLevel) => base({ level, class: { id: fighter.id, keyAttribute: 'str' }, options: { mythic: { enabled: true, ...(startLevel ? { startLevel } : {}) } },
        choices: { 'class-choice:mythic-calling': { id: 'mythic-calling:mythic-calling-9' } } })
    const sheetOf = (st) => exportBuild(st, compileBuild(st, mctx), { rules }).build
    const one = sheetOf(draft(1))
    expect('Fighter 1 com Sage\'s Calling: mítico na Ficha, com Rewrite Fate nos testes', [isMythicCharacter(one), !!mythicOptionFor(one, 'check')], [true, true])
    const planned = sheetOf(draft(1, 5))
    expect('chamado planejado para o 5º não marca o retrato do 1º', [planned.covil.mythic, isMythicCharacter(planned)], [null, false])
    expect('personagem sem poder mítico', isMythicCharacter(sheetOf(base({ class: { id: fighter.id, keyAttribute: 'str' } }))), false)
    expect('ficha do Pathbuilder com o chamado em specials', isMythicCharacter({ feats: [], specials: ["Sage's Calling"] }), true)
}

// Golpe desarmado (auditoria 10–11): Powerful Fist dá d6 ao punho (Player Core 2 pg. 114) e Sneak Attack/Precision
// valem também no punho, que é ágil e de acuidade (Player Core pg. 154 e 164). O retrato leva os dois à Ficha.
{
    console.log('Golpe desarmado')
    const { exportBuild } = await import('../src/modules/character-builder/engine/export.ts')
    const { unarmedAttacks } = await import('../src/modules/character-viewer/unarmed.ts')
    const { compileEquipment } = await import('../src/modules/character-builder/engine/equipment.ts')
    const uctx = { rules, tables: fixture['core/tables'], classOptions: fixture['core/class-features'] }
    const fistOf = (out) => out.equipment.strikes.find((s) => s.key === 'fist')
    const monk = find('core/classes', 'Monk')
    const monkState = base({ class: { id: monk.id, keyAttribute: 'str' }, level: 1 })
    const monkOut = compileBuild(monkState, uctx)
    expect('monge 1: punho d6 no motor', fistOf(monkOut).die, 'd6')
    const monkSheet = exportBuild(monkState, monkOut, { rules }).build
    expect('…no retrato', monkSheet.covil.unarmed.find((u) => u.name === 'Fist').die, 'd6')
    expect('…e na Ficha', unarmedAttacks(monkSheet).find((u) => u.en === 'Fist').damage.startsWith('1d6'), true)
    const oldSheet = { ...monkSheet, covil: { ...monkSheet.covil, unarmed: monkSheet.covil.unarmed.map((u) => ({ ...u, die: 'd4' })) } }
    expect('retrato antigo com d4: a Ficha aplica o d6 do Powerful Fist', unarmedAttacks(oldSheet).find((u) => u.en === 'Fist').damage.startsWith('1d6'), true)
    expect('guerreiro (sem a característica): punho d4', fistOf(out).die, 'd4')
    const rogue = find('core/classes', 'Rogue')
    const dagger = fixture['items/weapons'].find((w) => w.id === 'item:weapon-358')
    const rogueState = base({ class: { id: rogue.id, keyAttribute: 'dex' }, level: 11, inventory: [{ key: 'd', item: dagger.id, qty: 1, acquired: 'bought' }] })
    const rogueOut = compileBuild(rogueState, uctx)
    const daggerStrike = rogueOut.equipment.strikes.find((s) => s.key === 'd')
    expect('ladino 11: Sneak Attack igual na adaga e no punho', [daggerStrike.extraDamage, fistOf(rogueOut).extraDamage], [['3d6 precision'], ['3d6 precision']])
    const rogueSheet = exportBuild(rogueState, rogueOut, { rules }).build
    expect('…o retrato leva o dano extra do punho à Ficha, uma vez só', unarmedAttacks(rogueSheet).find((u) => u.en === 'Fist').extraDamage, ['3d6 precision'])
    const eqCtx = (features) => ({ level: 11, mod: { str: 1, dex: 4, con: 0, int: 0, wis: 0, cha: 0 }, attacks: { simple: 2, martial: 2, unarmed: 2 }, groupRanks: {}, specialization: 0, features })
    const ranger = compileEquipment(base({ inventory: [{ key: 'd', item: dagger.id, qty: 1, acquired: 'bought' }] }), rules, eqCtx(['precision']), [])
    expect('patrulheiro 11 (Precision): 2d8 na adaga e no punho', ranger.strikes.map((s) => s.extraDamage), [['2d8 precision'], ['2d8 precision']])
}

{
    // Família de itens com grau (GM Core / Player Core 2): a página do grupo não tem preço nem cura. A AON tem duas páginas
    // do "Elixir of Life" (uma é pai dos graus, a outra não): o catálogo esconde as duas e o motor avisa quem já tem.
    const { catalogItems } = await import('../src/modules/character-builder/components/equipmentModel.ts')
    const it = (id, name, extra = {}) => ({ id, name, type: 'equipment', level: 1, rarity: 'common', traits: ['Consumable', 'Healing'], aon: { id: id.split(':')[1] }, source: { id: 'source:source-227', page: 1 }, remaster: true, item: { category: 'Alchemical Items', bulk: 'L', ...extra } })
    const group = it('item:equipment-3308', 'Elixir of Life')
    const twin = it('item:equipment-2887', 'Elixir of Life')
    const lesser = it('item:equipment-3308-3194', 'Elixir of Life (Lesser)', { price: { gp: 30 }, parent: group.id })
    const bandsGroup = it('item:equipment-3058', 'Bands of Force')
    const bands = it('item:equipment-3058-2984', 'Bands of Force', { price: { gp: 500 }, parent: bandsGroup.id })
    const extra = [group, twin, lesser, bandsGroup, bands]
    expect('catálogo: só os graus com preço, sem as duas páginas do grupo', catalogItems(extra).map((e) => e.name), ['Elixir of Life (Lesser)', 'Bands of Force'])
    // Uma entrada por item: a AON tem um documento por livro, e a edição que fica é a Remaster (ou a de livro liberado).
    const { preciousMaterials, materialChoice } = await import('../src/modules/character-builder/components/equipmentModel.ts')
    const { oneEdition } = await import('../src/modules/character-builder/remaster.ts')
    const mat = (n, name, extra = {}) => ({ ...it('item:equipment-' + n, name), traits: ['Precious'], item: { category: 'Materials' }, ...extra })
    const leg = { remaster: false, source: { id: 'source:source-1', page: 1 } }
    const mats = [mat(272, 'Cold Iron', { ...leg, superseded: true }), mat(2916, 'Cold Iron'), mat(1541, 'Peachwood', leg), mat(3470, 'Peachwood'), mat(275, 'Mithral', { ...leg, superseded: true }), mat(1419, 'Noqual', leg)]
    const shownMats = preciousMaterials(mats)
    expect('materiais: um por nome, na edição Remaster; legado sem sucessor fica', shownMats.map((e) => e.aon.id), ['equipment-2916', 'equipment-1419', 'equipment-3470'])
    expect('material salvo na edição antiga: aparece como o atual; o que mudou de nome entra na lista', [materialChoice(shownMats, mats[0]).value, materialChoice(shownMats, mats[4]).options.length, materialChoice(shownMats).value], ['item:equipment-2916', 4, ''])
    const pearl = [it('item:equipment-1', 'Dragon Pearl', { category: 'Worn Items' }), { ...it('item:equipment-2', 'Dragon Pearl'), source: { id: 'source:source-230' } }]
    const cane = [it('item:equipment-1346', 'Probing Cane', { category: 'Assistive Items', price: { gp: 0.5 } }), it('item:weapon-229', 'Probing  Cane', { category: 'Weapons', weapon: { die: '1d4' } })]
    expect('homônimos de livros e categorias diferentes ficam; as duas páginas do mesmo livro viram a que tem golpe', catalogItems([...pearl, ...cane]).map((e) => e.id), ['item:equipment-1', 'item:equipment-2', 'item:weapon-229'])
    expect('livro da edição nova vetado: fica a liberada', preciousMaterials(mats.slice(2, 4), { ...noBooks, sources: { allow: [], deny: ['source:source-227'] } }).map((e) => e.aon.id), ['equipment-1541'])
    const feat = (n, traits, extra = {}) => ({ id: 'feat:feat-' + n, name: 'Igual', type: 'feat', level: 6, traits, remaster: true, aon: { id: 'feat-' + n }, source: { id: 'source:source-227' }, ...extra })
    expect('talento: a reimpressão some e fica a que o motor calcula; o homônimo de outro dono fica', oneEdition([feat(1, ['Monk', 'Stance'], { rules: [{ key: 'X' }] }), feat(2, ['Monk', 'Stance']), feat(3, ['Fighter', 'Stance']), feat(4, ['Archetype'], { feat: { archetype: ['Marshal'] } })], null).map((e) => e.aon.id), ['feat-1', 'feat-3', 'feat-4'])
    expect('habilidade de familiar homônima é de outro familiar: ficam as duas', oneEdition([feat(1, []), feat(2, [])].map((e) => ({ ...e, type: 'familiar-ability', remaster: false })), null).length, 2)
    const itemRules = buildRulesIndex([...Object.values(fixture).filter(Array.isArray), extra], fixture['core/languages'])
    const owned = compileBuild(base({ inventory: [{ key: 'i1', item: twin.id, qty: 2, acquired: 'bought' }, { key: 'i2', item: lesser.id, qty: 1, acquired: 'bought' }] }), { ...ctxSpells, rules: itemRules })
    expect('motor: o elixir sem grau no inventário avisa, o Lesser não', owned.warnings.filter((w) => w.code === 'ITEM_NO_GRADE').map((w) => w.message.split(' ')[0] + ' ' + w.message.split(' ')[1] + ' ' + w.message.split(' ')[2]), ['Elixir of Life'])
}

console.log('Nada do que o jogador escolheu some na ficha publicada')
{
    const { exportBuild } = await import('../src/modules/character-builder/engine/export.ts')
    const { compileFocus, focusGrants } = await import('../src/modules/character-builder/engine/spells.ts')
    const { compileFeats } = await import('../src/modules/character-builder/engine/feats.ts')
    const sp = (n, name, traits = ['Cantrip']) => ({ id: `spell:spell-${n}`, name, type: 'spell', level: 1, traits, source: { id: 's' }, aon: { id: `spell-${n}` }, remaster: true, spell: { rank: 1, focus: false, cantrip: true } })
    const list = [sp(1539, 'Frostbite'), sp(1565, 'Ignition'), sp(2553, 'Thermal Stasis'), sp(2554, 'Entropic Wheel'), sp(2555, 'Redistribute Potential'), sp(1528, 'Figment'), sp(1671, 'Shield'), sp(2559, 'Imaginary Weapon'),
        { ...sp(0, 'Imaginary Weapon'), id: 'custom:imaginary-weapon' }, { ...sp(0, 'Shield (Archetype)'), id: 'custom:shield-archetype' }]
    const get = (id) => list.find((e) => e.id === id)
    const run = (sources, level, focus0, mind) => {
        const pending = []
        const st = base({ level, spellcasting: { focus: { repertoire: { 0: focus0 } } } })
        const g = focusGrants(st, sources, level, get, pending, new Set(), new Set(), mind)
        const ids = [...g.granted.map((x) => x.id), ...focus0]
        return { pending, names: compileFocus(ids.map(get).filter(Boolean), level, { keep: new Set(ids) }).cantrips.map((x) => x.name) }
    }
    const wave = [{ aon: 'conscious-mind-9', name: 'The Oscillating Wave', level: 1, subclass: true }]
    expect('Psychic 10: os cinco psi cantrips da mente (Dark Archive Remastered pg. 19)', run(wave, 10, []).names.sort(), ['Entropic Wheel', 'Frostbite', 'Ignition', 'Redistribute Potential', 'Thermal Stasis'])
    expect('Psychic 5: sem os do 6º e do 10º', run(wave, 5, []).names.sort(), ['Frostbite', 'Ignition', 'Thermal Stasis'])
    const ded = [{ aon: 'feat-8391', name: 'Psychic Dedication', level: 0 }, { aon: 'feat-8395', name: 'Psi Development', level: 0 }]
    const loki = run(ded, 7, ['custom:shield-archetype', 'custom:imaginary-weapon'], 'conscious-mind-11')
    expect('Arquétipo Psychic: a lista de foco responde as escolhas, sem repetir', [loki.names.sort(), loki.pending.length], [['Imaginary Weapon', 'Shield'], 0])
    expect('Arquétipo Psychic sem escolha: duas pendências e nada concedido', [run(ded, 7, [], 'conscious-mind-11').names, run(ded, 7, [], 'conscious-mind-11').pending.map((p) => p.key)], [[], ['focus-choice:feat-8391', 'focus-choice:feat-8395']])

    const feat = (id, name, over = {}) => ({ id: `feat:${id}`, name, type: 'feat', level: 6, traits: ['Archetype'], source: { id: 's' }, aon: { id }, remaster: true, ...over })
    const advanced = feat('feat-5085', 'Advanced Maneuver', { summary: 'You gain a fighter feat.', feat: { archetype: ['Fighter'] } })
    const slam = feat('feat-1', 'Slam Down', { level: 4, traits: ['Fighter'] })
    const index = buildRulesIndex([[advanced, slam]], [])
    const slots = [{ key: 'archetype-feat-8', kind: 'archetype', level: 8, label: 'A' }]
    const feats = (choices) => compileFeats(base({ level: 10, choices }), slots, index, { level: 10, className: 'Barbarian', ancestryTraits: [], awarded: [], has: new Set() }, [])
    const open = feats({ 'archetype-feat-8': { id: advanced.id } })
    expect('Advanced Maneuver pede um talento de Fighter até metade do nível da vaga (Player Core pp. 219 e 440)', open.children.map((c) => [c.key, c.kind, c.filter]), [['archetype-feat-8/choice:advancedFeat', 'feat', { traits: ['fighter'], category: 'class', maxLevel: 4 }]])
    expect('O talento escolhido entra na ficha', feats({ 'archetype-feat-8': { id: advanced.id }, 'archetype-feat-8/choice:advancedFeat': { id: slam.id } }).taken.map((t) => t.entry.name), ['Advanced Maneuver', 'Slam Down'])

    // A vaga de arquétipo só oferece o que a dedicação dá: Lunge é do Thlipit Contestant, não da Fighter Dedication.
    const { offeredInSlot } = await import('../src/modules/character-builder/engine/slots.ts')
    const { opensClassFeat } = await import('../src/modules/character-builder/engine/feats.ts')
    const lunge = feat('feat-2', 'Lunge', { level: 2, traits: ['Fighter'], feat: { archetype: ['Thlipit Contestant'] } })
    const has = (...names) => (a) => names.includes(a)
    expect('Vaga de arquétipo com a Fighter Dedication: Advanced Maneuver sim, Lunge não', [advanced, lunge, slam].map((e) => offeredInSlot(e, 'archetype', has('Fighter'))), [true, false, false])
    expect('Com a dedicação que o lista, o Lunge entra', offeredInSlot(lunge, 'archetype', has('Thlipit Contestant')), true)
    expect('Na vaga de classe, o talento da própria classe não depende de dedicação', [lunge, advanced].map((e) => offeredInSlot(e, 'class', has())), [true, false])
    expect('Advanced Maneuver no 10º diz que abre um talento de Fighter até o 5º', [opensClassFeat(advanced, 10), opensClassFeat(lunge, 10)], [{ trait: 'fighter', maxLevel: 5 }, null])

    const st = base({ level: 2, class: { id: fighter.id }, origin: { ancestry: human.id, background: artist.id }, choices: { 'skill-feat-2': { id: 'feat:feat-5121' }, 'skill-feat-2/choice:assurance': { value: 'arcana' } } })
    const skillful = compileBuild(st, { rules: buildRulesIndex([...Object.values(fixture).filter(Array.isArray), [feat('feat-5121', 'Assurance', { level: 1, traits: ['General', 'Skill'], rules: [{ key: 'ChoiceSet', flag: 'assurance', choices: { config: 'skills' } }] })]], fixture['core/languages']) })
    const oddRules = buildRulesIndex([...Object.values(fixture).filter(Array.isArray)], fixture['core/languages'])
    const odd = (cls, key, option) => {
        const s = base({ level: 1, class: { id: cls }, origin: { ancestry: human.id, background: artist.id }, choices: { [key]: { id: option } } })
        const c = compileBuild(s, { rules: oddRules, classOptions: fixture['core/class-features'] })
        return exportBuild(s, c, { rules: oddRules }).build.feats.map((f) => f[0].replace('’', "'"))
    }
    expect('Empiricism dá That\'s Odd (Player Core 2 pg. 104)', odd('class:class-59', 'class-choice:methodology', 'methodology:methodology-6').includes("That's Odd"), true)
    expect('Cloistered Cleric dá Domain Initiate (Player Core pg. 112)', odd('class:class-33', 'class-choice:doctrine', 'doctrine:doctrine-4').includes('Domain Initiate'), true)
    expect('Assurance leva a perícia para a Ficha', exportBuild(st, skillful, { rules }).build.feats.filter((f) => f[0] === 'Assurance').map((f) => f[1]), ['Arcana'])
}

console.log(failures === 0 ? `\n${passed} conferências ok.` : `\n${failures} falha(s), ${passed} ok.`)
process.exit(failures === 0 ? 0 : 1)
