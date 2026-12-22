// Matriz de cobertura do Criador (PLANO-CORRECOES, P3): uma linha por classe × ramo × nível de 1 a 20, compilada do
// catálogo PUBLICADO e conferida contra o gabarito independente `rules-data/class-advancement.json` (tabela de avanço
// e proficiências iniciais da página de cada classe na AON; regere com `fetch-class-advancement.mjs`).
//
//   node --env-file=.env scripts/check-builder-matrix.mjs            resumo; sai ≠ 0 com divergência nova
//   node --env-file=.env scripts/check-builder-matrix.mjs --json     uma linha JSON por célula
//   node --env-file=.env scripts/check-builder-matrix.mjs --doc      regrava docs/character-builder/MATRIZ-COBERTURA.md
//
// O que cada célula confere (o resto da mecânica segue pendente, e o relatório diz isso):
// - compila e exporta, e o ramo escolhido continua escolhido;
// - agenda do nível: talentos de classe, perícia, gerais e de ancestralidade, aumentos de perícia e de atributo iguais à
//   tabela da AON (o talento de ancestralidade do 1º nível é da ancestralidade, Player Core pg. 41, e não está na
//   tabela; os aumentos de atributo do 1º são da criação, Player Core pg. 19);
// - no 1º nível, PV da classe e graduações de Percepção e salvaguardas iguais às da AON;
// - nenhuma graduação cai de um nível para o seguinte;
// - do 2º nível em diante, cada graduação que a página da classe sobe sem condição (`ranks` do gabarito): `graduação.<alvo>`
//   falha se o motor fica abaixo (falta) ou acima do 1º nível somado às subidas da página (sobra, quase sempre subclasse;
//   cada uma explicada no matrix-known.json);
// - magias por dia do conjurador da classe, rank a rank, iguais à tabela de magias da página (`spells` do gabarito).
// Ramo = cada opção de uma escolha de classe do 1º nível de vaga única (subclasse), num personagem separado. Tipos de
// opção com várias vagas (aparições, táticas, ícones, runas) não são subclasses e ficam fora da contagem de ramos.
// Célula: `divergente` se uma conferência falha sem explicação conhecida; `pendente` se o motor avisa efeito que não
// calcula; `verificada` se não.
// Divergência conhecida fica em `rules-data/matrix-known.json`: chave `<Classe>|<conferência>`, uma entrada ou uma lista
// (uma por ramo), com os níveis e o ramo exatos e o motivo com livro e página (o que a tabela da AON não lista porque vem de
// característica ou subclasse). `aguardaImportação: true` marca erro do catálogo publicado já corrigido no
// `corrections.json`: some da lista quando a importação seguinte o resolver (aí a célula passa sem a explicação).
import { readFileSync, writeFileSync } from 'node:fs'
import { register } from 'node:module'

register('./ts-loader.mjs', import.meta.url)

const { currentRulesVersion } = await import('../api/_lib/rules-core.js')
const { readPublishedRuleFile } = await import('../api/_lib/rules-store.js')
const { compileFromCatalog } = await import('../src/modules/character-builder/engine/catalog.ts')
const { classChoiceSlots } = await import('../src/modules/character-builder/engine/classChoices.ts')
const { emptyBuildState, sanitizeBuildState } = await import('../src/modules/character-builder/sanitize.ts')
const { pickerEditions } = await import('../src/modules/character-builder/remaster.ts')

const gabarito = JSON.parse(readFileSync(new URL('./rules-data/class-advancement.json', import.meta.url), 'utf8'))
const known = JSON.parse(readFileSync(new URL('./rules-data/matrix-known.json', import.meta.url), 'utf8'))
const json = process.argv.includes('--json')
const writeDoc = process.argv.includes('--doc')

const version = await currentRulesVersion()
const cache = new Map()
const reader = { read: (p) => { if (!cache.has(p)) cache.set(p, readPublishedRuleFile(version, `${p}.json`).catch(() => null)); return cache.get(p) } }
const classes = pickerEditions(await reader.read('core/classes'), null)
const classFeatures = await reader.read('core/class-features')

// Avisos de efeito que o motor não calcula: a célula fica pendente, nunca verificada.
const GAP_CODES = new Set(['UNSUPPORTED_EFFECT', 'UNCOUNTED_CHOICE', 'UNKNOWN_PREREQ'])
const RANK_KEYS = ['perception', 'fortitude', 'reflex', 'will', 'classDC', 'spell']
const flatRanks = (p) => ({
    ...Object.fromEntries(RANK_KEYS.map((k) => [k, p[k] ?? 0])),
    ...Object.fromEntries(Object.entries(p.attacks ?? {}).map(([k, v]) => [`attack.${k}`, v])),
    ...Object.fromEntries(Object.entries(p.defenses ?? {}).map(([k, v]) => [`defense.${k}`, v])),
})

const cells = []
const problems = []
for (const cls of classes) {
    const expected = gabarito.classes[cls.id]
    if (!expected) { problems.push({ class: cls.name, branch: null, level: 0, check: 'gabarito', detail: `${cls.id} sem tabela da AON` }); continue }
    const axes = classChoiceSlots(cls, classFeatures).filter((s) => s.level === 1 && !/:\d+$/.test(s.key))
    const branches = [null, ...axes.flatMap((s) => pickerEditions(s.options, null).map((o) => ({ key: s.key, id: o.id, name: o.name })))]
    const GAB_KEY = { simple: 'attack.simple', martial: 'attack.martial', advanced: 'attack.advanced', unarmed: 'attack.unarmed',
        light: 'defense.light', medium: 'defense.medium', heavy: 'defense.heavy', unarmored: 'defense.unarmored' }
    for (const branch of branches) {
        let prev = null
        let first = null
        for (let level = 1; level <= 20; level++) {
            const draft = { ...emptyBuildState(cls.name, version), class: { id: cls.id }, level }
            if (branch) draft.choices[branch.key] = { id: branch.id }
            const state = sanitizeBuildState(draft)
            const fails = []
            let compiled = null
            try {
                const out = await compileFromCatalog(state, { reader })
                compiled = out.compiled
                if (out.sheet.build.level !== level || out.sheet.build.class !== cls.name) fails.push({ check: 'exportação', detail: `${out.sheet.build.class} ${out.sheet.build.level}` })
            } catch (err) {
                fails.push({ check: 'compilação', detail: String(err?.message ?? err).slice(0, 160) })
            }
            if (compiled) {
                if (branch && compiled.classChoices.find((c) => c.key === branch.key)?.chosen !== branch.id) fails.push({ check: 'ramo', detail: `${branch.key} não ficou ${branch.id}` })
                // Agenda do nível contra a tabela da AON.
                const row = expected.levels[String(level)]
                // Vaga com traço (Evolution Feat, impulsos do Kineticist) vem do texto de uma característica, fora da coluna de talentos.
                const count = (kind) => compiled.featSlots.filter((s) => s.level === level && s.kind === kind && !s.trait).length
                const want = { class: row.class, skill: row.skill, general: row.general, ancestry: row.ancestry + (level === 1 ? 1 : 0) }
                for (const [kind, n] of Object.entries(want)) if (count(kind) !== n) fails.push({ check: `agenda.${kind}`, detail: `motor ${count(kind)}, AON ${n}` })
                // Só os da classe: os de característica (`skill-increase-3-stylish`) e os à mão não estão na tabela.
                const increases = compiled.skillSlots.filter((s) => s.kind === 'increase' && s.key === `skill-increase-${level}`).reduce((n, s) => n + s.count, 0)
                if (increases !== row.skillIncrease) fails.push({ check: 'agenda.skillIncrease', detail: `motor ${increases}, AON ${row.skillIncrease}` })
                if (level > 1) {
                    const boosts = compiled.boostGroups.some((g) => g.key === `boosts-${level}`)
                    if (boosts !== row.boosts) fails.push({ check: 'agenda.boosts', detail: `motor ${boosts}, AON ${row.boosts}` })
                }
                // Inicial: PV da classe e graduações (só no 1º, onde a AON as estrutura).
                if (level === 1) {
                    const hp = compiled.stats.hp.parts.find((p) => /^Classe|^Class/.test(p.label))?.value
                    if (hp !== expected.initial.hp) fails.push({ check: 'inicial.hp', detail: `motor ${hp}, AON ${expected.initial.hp}` })
                    for (const k of ['perception', 'fortitude', 'reflex', 'will']) {
                        if (compiled.proficiency[k] !== expected.initial[k]) fails.push({ check: `inicial.${k}`, detail: `motor ${compiled.proficiency[k]}, AON ${expected.initial[k]}` })
                    }
                }
                // Magias por dia do conjurador da classe, rank a rank, contra a tabela da página. O espaço de currículo do
                // Wizard (um truque e um espaço por rank, Player Core pg. 192) está no `perDay` do motor e fora da tabela.
                const table = expected.spells?.[String(level)]
                if (table) {
                    const sources = [['class', 0, 'porDia']]
                    if (table.some(Array.isArray)) sources.push(['class:apparition', 1, 'aparicao'])
                    for (const [key, part, check] of sources) {
                        const caster = compiled.casters.find((c) => c.key === key)
                        const extra = caster?.restricted?.kind === 'curriculum' ? caster.restricted.perDay : []
                        const got = (caster?.perDay ?? []).map((n, r) => n - (extra[r] ?? 0))
                        const want = table.map((n) => Array.isArray(n) ? n[part] ?? 0 : part === 0 ? n : 0)
                        const diff = Array.from({ length: Math.max(want.length, got.length) }, (_, r) => [r, got[r] ?? 0, want[r] ?? 0]).filter(([, a, b]) => a !== b)
                        if (!caster) fails.push({ check: 'magia.conjurador', detail: `sem conjurador ${key}` })
                        else if (diff.length) fails.push({ check: `magia.${check}`, detail: diff.map(([r, a, b]) => `rank ${r}: motor ${a}, AON ${b}`).join('; ') })
                    }
                }
                // Monotonia: nenhuma graduação cai ao subir.
                const ranks = flatRanks(compiled.proficiency)
                if (level === 1) first = ranks
                else if (first) {
                    const want = { ...first }
                    for (const [lv, ups] of Object.entries(expected.ranks ?? {})) if (Number(lv) <= level) {
                        for (const [t, r] of Object.entries(ups)) { const k = GAB_KEY[t] ?? t; want[k] = Math.max(want[k] ?? 0, r) }
                    }
                    for (const k of new Set([...Object.keys(want), ...Object.keys(ranks)])) {
                        const r = want[k] ?? 0
                        const got = ranks[k] ?? 0
                        if (got !== r) fails.push({ check: `graduação.${k}`, detail: `motor ${got}, AON ${r} (${got < r ? 'falta' : 'sobra'})` })
                    }
                }
                if (prev) for (const [k, v] of Object.entries(prev)) if ((ranks[k] ?? 0) < v) fails.push({ check: 'monotonia', detail: `${k} ${v} → ${ranks[k] ?? 0}` })
                prev = ranks
            }
            // Lacuna estática: o texto diz um número que o motor não calcula ("o app não calcula", "Efeito não calculado").
            // Situacional: regra do Foundry que o motor não processa; pode ser só de jogo, mas ninguém conferiu.
            const gapWarnings = compiled ? compiled.warnings.filter((w) => GAP_CODES.has(w.code)) : []
            const gaps = gapWarnings.map((w) => ({ kind: /não calcula|não calculado/.test(w.message) ? 'estática' : 'situacional', message: w.message }))
            const explanation = (f) => [].concat(known[`${cls.name}|${f.check}`] ?? []).find((k) =>
                (!k.levels || k.levels.includes(level)) && (k.branch === undefined || k.branch === (branch?.id ?? null)))
            const unexplained = fails.filter((f) => !explanation(f))
            // Erro do catálogo à espera da importação: explicado, mas o número na ficha ainda está errado.
            const awaiting = fails.some((f) => explanation(f)?.aguardaImportação)
            const status = unexplained.length ? 'divergente' : gaps.length || awaiting ? 'pendente' : 'verificada'
            const cell = { class: cls.name, classId: cls.id, branch: branch ? { key: branch.key, id: branch.id, name: branch.name } : null, level, status,
                fails, gaps, known: fails.length > unexplained.length }
            cells.push(cell)
            for (const f of unexplained) problems.push({ class: cls.name, branch: branch?.name ?? null, level, ...f })
            if (json) console.log(JSON.stringify(cell))
        }
    }
}

// Resumo por classe: ramos, células por situação e as conferências que divergem.
const byClass = new Map()
for (const c of cells) {
    const s = byClass.get(c.class) ?? { branches: new Set(), verificada: 0, pendente: 0, divergente: 0, checks: new Set(), statics: new Map(), situational: new Set() }
    s.branches.add(c.branch?.id ?? '-')
    s[c.status] += 1
    for (const f of c.fails) s.checks.add(f.check)
    for (const g of c.gaps) {
        if (g.kind === 'situacional') { s.situational.add(g.message.split(' tem um efeito')[0]); continue }
        const first = s.statics.get(g.message)
        if (!first || c.level < first.level) s.statics.set(g.message, { level: c.level, branch: c.branch?.name ?? null })
    }
    byClass.set(c.class, s)
}
const totals = { versão: version, classes: byClass.size, ramos: [...byClass.values()].reduce((n, s) => n + s.branches.size - 1, 0), células: cells.length,
    verificadas: cells.filter((c) => c.status === 'verificada').length, pendentes: cells.filter((c) => c.status === 'pendente').length,
    divergentes: cells.filter((c) => c.status === 'divergente').length, divergênciasNovas: problems.length }
if (!json) {
    for (const [name, s] of byClass) console.log(`${name.padEnd(13)} ramos ${String(s.branches.size - 1).padStart(2)} · ✓ ${s.verificada} · pendente ${s.pendente} · ✗ ${s.divergente}${s.checks.size ? ' · ' + [...s.checks].join(', ') : ''}`)
    console.log(totals)
    const seen = new Set()
    for (const p of problems) {
        const k = `${p.class}|${p.check}|${p.detail}`
        if (seen.has(k)) continue
        seen.add(k)
        console.log(`  ✗ ${p.class}${p.branch ? ` (${p.branch})` : ''} nível ${p.level}: ${p.check} — ${p.detail}`)
    }
}

if (writeDoc) {
    const lines = [
        '# Matriz de cobertura do Criador',
        '',
        `Gerada por \`node --env-file=.env scripts/check-builder-matrix.mjs --doc\` contra o catálogo ${version} e o gabarito da AON de ${gabarito.fetchedAt}.`,
        'Não edite à mão. O que cada célula confere e o que segue pendente estão no cabeçalho do script.',
        '',
        '**Escopo de "verificada":** compila e exporta, mantém o ramo, a agenda do nível (talentos, aumentos de perícia e de',
        'atributo) é a da tabela da AON, PV e graduações iniciais são os da AON e nenhuma graduação cai. Não confere ainda',
        'as graduações de cada nível depois do 1º, os efeitos de cada característica nem magias: isso segue pendente.',
        '',
        '| Classe | Ramos | Verificadas | Pendentes | Divergentes | Conferências que divergem |',
        '| --- | ---: | ---: | ---: | ---: | --- |',
        ...[...byClass].map(([name, s]) => `| ${name} | ${s.branches.size - 1} | ${s.verificada} | ${s.pendente} | ${s.divergente} | ${[...s.checks].join(', ') || '—'} |`),
        `| **Total** | ${totals.ramos} | ${totals.verificadas} | ${totals.pendentes} | ${totals.divergentes} | |`,
        '',
        '## Efeitos estáticos que o motor não calcula',
        '',
        'Cada linha mantém pendentes as células da classe a partir do nível indicado: é o trabalho de motor da P3.',
        '',
        ...[...byClass].flatMap(([name, s]) => [...s.statics].map(([msg, at]) => `- **${name}**${at.branch ? ` (${at.branch})` : ''}, nível ${at.level}: ${msg.replace(/ Confira na descrição.*$/, '')}`)),
        '',
        '## Efeitos situacionais não conferidos',
        '',
        'Regras do Foundry que o motor não processa (situacionais, de item ou de condição). Ficam pendentes até alguém',
        'confirmar, uma a uma, que não mudam número fixo da ficha.',
        '',
        ...[...byClass].filter(([, s]) => s.situational.size).map(([name, s]) => `- **${name}**: ${[...s.situational].sort().join(', ')}`),
        '',
        '## Divergências conhecidas',
        '',
        ...Object.entries(known).flatMap(([k, list]) => [].concat(list).filter((v) => !v.aguardaImportação).map((v) => `- \`${k}\`${v.levels ? ` (níveis ${v.levels.join(', ')})` : ''}${v.branch ? ` (ramo \`${v.branch}\`)` : ''}: ${v.reason}`)),
        '',
        '## Erros do catálogo publicado à espera da importação',
        '',
        'Já corrigidos em `scripts/rules-data/corrections.json`; valem quando o catálogo for reimportado (`import-rules.mjs --mechanics-only`).',
        '',
        ...Object.entries(known).flatMap(([k, list]) => [].concat(list).filter((v) => v.aguardaImportação).map((v) => `- \`${k}\`: ${v.reason}`)),
        '',
    ]
    writeFileSync(new URL('../docs/character-builder/MATRIZ-COBERTURA.md', import.meta.url), lines.join('\n'))
}
process.exit(problems.length ? 1 : 0)
