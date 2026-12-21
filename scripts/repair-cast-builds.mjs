// Reparo dos rascunhos do Criador que vieram da importação antiga (auditoria das classes das mesas, ver
// docs/character-builder/AUDITORIA-CLASSES-DAS-MESAS.md). O importador antigo gastava os aumentos de perícia no lugar
// errado e compensava com ajustes "(da Ficha)", que congelam o número ao subir de nível; também guardava como caseiro
// (`custom:`) talento que o catálogo tem. O reparo parte do RASCUNHO (inventário, magias, detalhes, histórico e
// escolhas acima do nível da ficha ficam como estão) e:
//   1. liga o talento caseiro ao do catálogo quando o nome casa sem ambiguidade;
//   2. refaz a distribuição de perícias até o nível da ficha publicada com o importador atual, salvo as chaves que o
//      jogador mudou à mão (histórico);
//   3. acrescenta as escolhas novas que o motor passou a pedir (perícia do antecedente, troca de treino, Lore do
//      Additional Lore, tradição do foco, divindade da mesa…), sem tocar nas que já existem;
//   4. tira o ajuste "(da Ficha)" de proficiência que o motor já calcula, e mantém o que ainda falta.
// Grava uma nova `rev` pelo `saveBuild` do servidor, sem republicar a ficha.
//
//   node --env-file=.env scripts/repair-cast-builds.mjs [--mesa <id>] [--slug <slug>] [--apply]
//
// Sem `--apply`, só mostra o que mudaria. Sempre grava antes o backup de cada rascunho em backups/ (fora do git).
import fs from 'node:fs'
import { register } from 'node:module'

register('./ts-loader.mjs', import.meta.url)

const { MESA_IDS } = await import('../api/_lib/mesas.js')
const { listSheets, readSheet } = await import('../api/_lib/sheet-store.js')
const { listBuilds, readBuild, readMesaRules, saveBuild } = await import('../api/_lib/build-store.js')
const { listHomebrew } = await import('../api/_lib/homebrew-store.js')
const { currentRulesVersion } = await import('../api/_lib/rules-core.js')
const { readPublishedRuleFile } = await import('../api/_lib/rules-store.js')
const { sanitizeBuildState } = await import('../api/_lib/build-sanitize.js')
const { supabase } = await import('../api/_lib/supabase.js')
const { compileFromCatalog } = await import('../src/modules/character-builder/engine/catalog.ts')
const { importFromCatalog } = await import('../src/modules/character-builder/engine/importCatalog.ts')
const { relinkCustomFeats } = await import('../src/modules/character-builder/engine/custom.ts')

const cli = process.argv.slice(2)
const apply = cli.includes('--apply')
const arg = (name) => (cli.includes(name) ? cli[cli.indexOf(name) + 1] : null)
const onlyMesa = arg('--mesa')
const onlySlug = arg('--slug')

const version = await currentRulesVersion()
const lists = new Map()
const reader = { read: (path) => { if (!lists.has(path)) lists.set(path, readPublishedRuleFile(version, `${path}.json`).catch(() => null)); return lists.get(path) } }

// Chaves da distribuição de perícias (treinos e aumentos), com o nível de cada uma.
const SKILL_KEY = /^(skills-1|skills-int-\d+|skill-increase-\d+|class-skill-\d+|lore-background|background-skill)$|\/choice:(lore|swap-[a-z]+)$/
// Nível de uma chave de escolha, só pelos formatos de vaga conhecidos: número que é id (`awarded:heritage-262`,
// `focus-choice:feat-902`, `innate:feat:feat-7292`) nunca vira nível. A escolha filha herda o nível da vaga-pai. Chave de
// formato desconhecido para o script, em vez de ser descartada em silêncio.
const SLOT_LEVEL = /^(?:(?:ancestry|archetype|class|general|skill|mythic|flexibility|paragon)-feat|skill-increase|skills-int|skills|class-skill|boosts|class-choice:(?:save|weapon-group))-(\d+)$/
const LEVEL_ONE = /^(?:boosts-(?:ancestry|background)|lore-background|background-skill|class-choice:[a-z-]+|class-divine-font|focus-tradition|spell-attribute-[a-z-]+|spell-tradition|languages|heritage|ancestry|awarded:[a-z-]+-\d+|focus-choice:[a-z0-9:-]+|innate:[a-z0-9:-]+)$/
export function levelOf(key) {
    const parent = key.split('/')[0]
    const m = SLOT_LEVEL.exec(parent)
    if (m) return Number(m[1])
    if (LEVEL_ONE.test(parent)) return 1
    throw new Error(`chave de escolha sem nível conhecido: ${key}`)
}
// Chave mexida pelo jogador: o histórico guarda "<chave>: antes → depois".
const editedKeys = (state) => new Set((state.history ?? []).filter((h) => h.by !== 'import').map((h) => /^([^:\s]+(?::[^:\s]+)?):/.exec(h.note ?? '')?.[1]).filter(Boolean))
const FICHA = /Ficha Virtual|\(da Ficha\)/
const SKILLS = ['acrobatics', 'arcana', 'athletics', 'crafting', 'deception', 'diplomacy', 'intimidation', 'medicine', 'nature', 'occultism', 'performance', 'religion', 'society', 'stealth', 'survival', 'thievery']
const rankOf = (build, target) => {
    const p = build.proficiencies ?? {}
    if (target.startsWith('skill:')) return (p[target.slice(6)] ?? 0) / 2
    if (/^casting/i.test(target)) return (p[target] ?? 0) / 2
    return null
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-')
fs.mkdirSync('backups', { recursive: true })
let failed = 0

for (const mesa of MESA_IDS.filter((m) => !onlyMesa || m === onlyMesa)) {
    const [sheets, builds, mesaRules, homebrew] = await Promise.all([listSheets(mesa), listBuilds(mesa), readMesaRules(mesa).then((r) => r.rules),
        listHomebrew(mesa).then((rows) => rows.map((r) => r.entry)).catch(() => [])])
    for (const meta of builds.filter((b) => !b.deletedAt && sheets.some((s) => s.slug === b.slug) && (!onlySlug || b.slug === onlySlug))) {
        try {
            const build = await readBuild(mesa, meta.id)
            const sheet = await readSheet(mesa, meta.slug)
            const draft = build.state
            const notes = []
            fs.writeFileSync(`backups/build-${mesa}-${meta.slug}-rev${build.rev}-${stamp}.json`, JSON.stringify({ mesa, id: meta.id, rev: build.rev, state: draft }, null, 1))
            // Ficha republicada pelo Criador antigo perdeu as escolhas filhas (ordem druídica, Basic Wilding, inatos):
            // a fonte do reimport é a última versão que veio do Pathbuilder, e só até o nível dela.
            let source = sheet.json
            if (source.build?.covil) {
                const { data } = await supabase().from('sheet_versions').select('json').eq('mesa', mesa).eq('slug', meta.slug).order('published_at', { ascending: false })
                const pb = (data ?? []).find((v) => v.json?.build && !v.json.build.covil)
                if (pb) { source = pb.json; notes.push(`fonte: versão do Pathbuilder (${pb.json.build.level}º)`) }
            }
            const sheetLevel = source.build.level
            const fresh = (await importFromCatalog(source, { reader, mesaRules, homebrew })).state
            const before = await compileFromCatalog(draft, { reader, mesaRules, homebrew })
            const edited = editedKeys(draft)
            const playerSkills = [...edited].some((k) => SKILL_KEY.test(k))

            // 1. Talento caseiro → catálogo.
            // Pelo índice do reimport também: a lista de um arquétipo só carrega com a dedicação já ligada ao catálogo.
            const freshIndex = (await compileFromCatalog(fresh, { reader, mesaRules, homebrew })).index
            let next = relinkCustomFeats(relinkCustomFeats(draft, freshIndex), before.index)
            const relinked = Object.keys(draft.choices).filter((k) => draft.choices[k] !== next.choices[k])
            if (relinked.length) notes.push(`religados: ${relinked.map((k) => `${k}=${draft.choices[k].name}`).join(', ')}`)
            const choices = { ...next.choices }

            // 2. Perícias até o nível da ficha: as vagas de treino e aumento e as escolhas de perícia por valor (Natural Skill,
            // Skilled Human…) vêm do importador atual; a que ele não preenche fica como o jogador deixou.
            const skillChoice = (k, v) => SKILL_KEY.test(k) || (/\/choice:/.test(k) && v && 'value' in v && SKILLS.includes(v.value))
            if (!playerSkills) {
                for (const [k, v] of Object.entries(fresh.choices)) if (skillChoice(k, v) && levelOf(k) <= sheetLevel) choices[k] = v
                notes.push('perícias redistribuídas pelo importador atual')
            } else notes.push(`perícias mantidas (o jogador mexeu em ${[...edited].filter((k) => SKILL_KEY.test(k)).join(', ')})`)

            // 3. Escolhas novas.
            const added = Object.entries(fresh.choices).filter(([k]) => !(k in choices) && !SKILL_KEY.test(k) && levelOf(k) <= sheetLevel)
            for (const [k, v] of added) choices[k] = v
            if (added.length) notes.push(`escolhas novas: ${added.map(([k]) => k).join(', ')}`)
            const origin = { ...next.origin }
            // Origem guardada como caseira que o catálogo tem (antecedente legado importado antes de existir no catálogo).
            for (const field of ['ancestry', 'heritage', 'background']) {
                // Herança que o importador antigo não achou ficou só no texto caseiro, sem `origin.heritage` (Artisan Android).
                if (origin[field] && !String(origin[field]).startsWith('custom:')) {
                    if (origin.custom?.[field]) { const { [field]: _, ...rest } = origin.custom; origin.custom = Object.keys(rest).length ? rest : undefined }
                    continue
                }
                if (!fresh.origin[field] || String(fresh.origin[field]).startsWith('custom:')) continue
                notes.push(`origem religada: ${field} ${origin[field]} → ${fresh.origin[field]}`)
                origin[field] = fresh.origin[field]
                if (origin.custom) { const { [field]: _, ...rest } = origin.custom; origin.custom = Object.keys(rest).length ? rest : undefined }
                for (const [k, v] of Object.entries(fresh.choices)) if (k.startsWith(`${field}`) && !(k in choices)) choices[k] = v
            }
            // Flaw voluntário: o do export (o antigo repetia o flaw da própria ancestralidade, Android: Carisma), salvo edição do jogador.
            if (!edited.has('origin') && JSON.stringify(origin.voluntaryFlaws ?? []) !== JSON.stringify(fresh.origin.voluntaryFlaws ?? [])) {
                notes.push(`flaws voluntários: ${JSON.stringify(origin.voluntaryFlaws ?? [])} → ${JSON.stringify(fresh.origin.voluntaryFlaws ?? [])}`)
                origin.voluntaryFlaws = fresh.origin.voluntaryFlaws ?? []
            }
            if (!origin.deity && fresh.origin.deity) { origin.deity = fresh.origin.deity; notes.push(`divindade: ${fresh.origin.deity}`) }
            if (fresh.origin.custom?.deity && !origin.custom?.deity) origin.custom = { ...origin.custom, deity: fresh.origin.custom.deity }

            // 3b. Vagas de treino ou aumento que sobraram vazias (a ficha do banco pode não trazer uma escolha que o rascunho
            // tem, como a ordem druídica): a perícia que ficou abaixo da ficha publicada, na ordem das vagas.
            const want = Object.fromEntries(SKILLS.map((k) => [k, (sheet.json.build.proficiencies?.[k] ?? 0) / 2]))
            for (let pass = 0; pass < 6; pass++) {
                const c = (await compileFromCatalog({ ...next, choices, origin }, { reader, mesaRules, homebrew })).compiled
                const under = SKILLS.filter((k) => c.skills.rank[k] < want[k])
                const open = c.skillSlots.filter((sl) => !sl.loreOnly && sl.level <= sheetLevel && (choices[sl.key]?.skills ?? []).length < sl.count)
                if (!under.length || !open.length) break
                const sl = open[0]
                const pick = under.find((k) => (sl.kind === 'train' ? c.skills.rank[k] === 0 : c.skills.rank[k] >= 1 && (want[k] < 3 || sl.level >= 7) && (want[k] < 4 || sl.level >= 15))
                    && (!sl.options.length || sl.options.includes(`skill:${k}`)) && !(sl.blocked ?? []).includes(`skill:${k}`))
                if (!pick) break
                choices[sl.key] = { skills: [...(choices[sl.key]?.skills ?? []), `skill:${pick}`] }
                notes.push(`vaga vazia ${sl.key} ← ${pick}`)
            }

            // 3c. Magias: o rascunho antigo não tinha o grimório do Magus nem a preparação de alguns ranks. Só preenche o que
            // falta (o que o jogador já escolheu fica), a partir do reimport.
            const spellcasting = structuredClone(next.spellcasting ?? {})
            const empty = (v) => v == null || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.values(v).some((x) => Array.isArray(x) ? x.length : x))
            for (const [key, caster] of Object.entries(fresh.spellcasting ?? {})) {
                const mine = spellcasting[key] ?? (spellcasting[key] = {})
                for (const [field, value] of Object.entries(caster)) {
                    if (empty(value)) continue
                    if (empty(mine[field])) { mine[field] = value; notes.push(`magias: ${key}.${field} do reimport`); continue }
                    if (field === 'prepared' || field === 'repertoire') for (const [rank, list] of Object.entries(value)) {
                        if (empty(mine[field][rank]) && !empty(list)) { mine[field][rank] = list; notes.push(`magias: ${key}.${field}[${rank}] do reimport`) }
                    }
                }
            }
            next = { ...next, spellcasting }

            // 4. Ajustes "(da Ficha)": fora o que o motor já calcula.
            const adjustments = draft.manual?.adjustments ?? []
            const ficha = adjustments.filter((a) => FICHA.test(`${a.reason ?? ''} ${a.label ?? ''}`) && a.effect?.kind === 'proficiency')
            next = { ...next, choices, origin, manual: { ...next.manual, adjustments: adjustments.filter((a) => !ficha.includes(a)) } }
            const bare = await compileFromCatalog(next, { reader, mesaRules, homebrew })
            const kept = ficha.filter((a) => { const r = rankOf(bare.sheet.build, a.effect.target ?? ''); return r === null || r < Number(a.effect.value) })
            next.manual.adjustments = [...next.manual.adjustments, ...kept]
            if (ficha.length) notes.push(`ajustes da Ficha: ${ficha.length - kept.length} tirados${kept.length ? `, ficam ${kept.map((a) => a.label).join(', ')}` : ''}`)
            next.history = [...(draft.history ?? []), { at: new Date().toISOString(), by: 'covil', kind: 'override', note: 'Reparo da auditoria das classes: perícias, talentos e escolhas novas do motor' }]
            next = sanitizeBuildState(next)

            // Conferência: nenhum número abaixo do rascunho de antes (com os ajustes dele) nem da ficha publicada.
            const after = await compileFromCatalog(next, { reader, mesaRules, homebrew })
            const drops = []
            const nums = (b) => ({ ...b.proficiencies, ...Object.fromEntries(['str', 'dex', 'con', 'int', 'wis', 'cha'].map((a) => [a, b.abilities[a]])) })
            const was = nums(before.sheet.build), now = nums(after.sheet.build), pub = nums(sheet.json.build)
            for (const k of Object.keys(now)) {
                if (typeof now[k] !== 'number') continue
                if ((was[k] ?? 0) > now[k]) drops.push(`${k} ${was[k]}→${now[k]} (rascunho)`)
                else if ((pub[k] ?? 0) > now[k] && (was[k] ?? 0) >= (pub[k] ?? 0)) drops.push(`${k} ${pub[k]}→${now[k]} (ficha)`)
            }
            const pend = (c) => c.compiled.pending.length
            console.log(`\n${drops.length ? '✗' : '✓'} ${mesa}/${meta.slug} (rev ${build.rev}, ficha ${sheetLevel}, rascunho ${draft.level}) pendências ${pend(before)}→${pend(after)}`)
            for (const n of notes) console.log(`    ${n}`)
            if (process.env.PEND) console.log('    pendências:', after.compiled.pending.map((x) => x.key).join(', '))
            for (const d of drops) console.log(`    QUEDA ${d}`)
            if (process.env.DEBUG && drops.length) {
                const sk = SKILLS
                console.log('    pub/antes/depois:', sk.map((k) => `${k.slice(0, 5)} ${pub[k] / 2}/${was[k] / 2}/${now[k] / 2}`).join(' '))
                console.log('    slots depois:', after.compiled.skillSlots.map((sl) => `${sl.key}[${sl.count}${sl.sources ? ' ' + JSON.stringify(sl.sources) : ''}]=${(next.choices[sl.key]?.skills ?? []).join('+')}`).join(' | '))
                console.log('    automáticos:', JSON.stringify(after.compiled.skillsAutomatic ?? after.compiled.skills?.automatic))
                for (const k of [...new Set([...Object.keys(fresh.choices), ...Object.keys(next.choices)])].sort()) if (JSON.stringify(fresh.choices[k]) !== JSON.stringify(next.choices[k])) console.log('      ≠', k, 'fresco', JSON.stringify(fresh.choices[k]), 'reparo', JSON.stringify(next.choices[k]))
                console.log('    origem fresco/reparo:', JSON.stringify(fresh.origin), JSON.stringify(next.origin))
                console.log('    escolhas do rascunho que o fresco não tem:', Object.keys(draft.choices).filter((k) => !(k in fresh.choices) && levelOf(k) <= sheetLevel).join(', '))
            }
            if (drops.length) { failed++; continue }
            if (!apply) continue
            const saved = await saveBuild(mesa, meta.id, build.rev, { state: next, className: meta.className, by: null })
            console.log(saved ? `    gravado: rev ${build.rev + 1}` : '    CONFLITO: o rascunho mudou; rode de novo')
            if (!saved) failed++
        } catch (e) {
            failed++
            console.log(`\n✗ ${mesa}/${meta.slug}: ${e instanceof Error ? e.stack : e}`)
        }
    }
}
if (failed) process.exitCode = 1
