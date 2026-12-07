// Tradução da carga fora dos provedores: em vez de chamar Gemini/Groq, a carga grava cada prompt numa fila em disco,
// alguém (um subagente, uma pessoa) escreve as respostas, e a passada seguinte da carga as lê. As respostas passam
// pela mesma validação da cadeia e pelas conferências da carga; a recusada volta para a fila.
//
//   node --env-file=.env scripts/warm-catalog-descriptions.mjs --lang pt --list items/consumables --spool <pasta>
//   node scripts/translation-spool.mjs split <pasta> [--chars 40000]   # fila → <pasta>/chunks/NNN.txt
//   (responder cada chunk em <pasta>/answers/NNN.txt, ou NNN-1.txt, NNN-2.txt…)
//   node scripts/translation-spool.mjs status <pasta>
//   …e rodar a carga de novo com o mesmo --spool, até a fila zerar.
//
// Formato de chunk e de resposta: cada item começa por uma linha `=== <chave>`; no chunk segue o prompt inteiro, na
// resposta segue só o que o prompt pede.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, appendFileSync } from 'node:fs'
import { join } from 'node:path'

const ITEM_RE = /^=== ([0-9a-f]{16})[ \t]*$/m

export const promptKey = (prompt) => createHash('sha1').update(prompt).digest('hex').slice(0, 16)

/** `=== chave` + texto → Map(chave → texto). */
export function parseItems(text) {
    const parts = text.split(ITEM_RE)
    const out = new Map()
    for (let i = 1; i < parts.length; i += 2) out.set(parts[i], parts[i + 1].trim())
    return out
}

// Resposta recusada (pela validação da cadeia ou pela conferência da carga) não vale de novo: o prompt volta ao split.
function readRejected(dir) {
    const file = join(dir, 'rejected.jsonl')
    if (!existsSync(file)) return new Set()
    return new Set(readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => { const { key, out } = JSON.parse(l); return `${key}\n${out}` }))
}

/** A última resposta de cada chave, pela ordem dos arquivos, que não foi recusada. */
function readAnswers(dir) {
    const answers = new Map()
    const folder = join(dir, 'answers')
    if (!existsSync(folder)) return answers
    const rejected = readRejected(dir)
    for (const f of readdirSync(folder).sort()) {
        if (!f.endsWith('.txt')) continue
        for (const [k, v] of parseItems(readFileSync(join(folder, f), 'utf8'))) if (v && !rejected.has(`${k}\n${v}`)) answers.set(k, v)
    }
    return answers
}

function readQueue(dir) {
    const file = join(dir, 'queue.jsonl')
    const queue = new Map()
    if (!existsSync(file)) return queue
    for (const line of readFileSync(file, 'utf8').split('\n')) {
        if (!line.trim()) continue
        const { key, prompt } = JSON.parse(line)
        queue.set(key, prompt)
    }
    return queue
}

function writeQueue(dir, queue) {
    writeFileSync(join(dir, 'queue.jsonl'), [...queue].map(([key, prompt]) => JSON.stringify({ key, prompt })).join('\n') + (queue.size ? '\n' : ''))
}

let active = false
/** O spool está respondendo no lugar dos provedores? (a carga não insiste em trecho sem resposta) */
export const spooling = () => active

/** Liga o spool na cadeia de tradução: responde do disco e enfileira o que faltar. */
export async function installSpool(dir) {
    const { setPromptRunner } = await import('../api/_lib/aon.js')
    mkdirSync(join(dir, 'answers'), { recursive: true })
    const answers = readAnswers(dir)
    const queue = readQueue(dir)
    for (const k of answers.keys()) queue.delete(k)
    const stats = { answered: 0, queued: 0, rejected: 0 }
    const given = new Map()
    const runner = async (prompt) => {
        const key = promptKey(prompt)
        const answer = answers.get(key)
        if (answer) { stats.answered++; given.set(key, answer); return answer }
        if (!queue.has(key)) stats.queued++
        queue.set(key, prompt)
        return null
    }
    // `out` é a resposta depois da limpeza; grava-se a do disco, que é a que o readAnswers compara.
    runner.reject = (prompt) => {
        const key = promptKey(prompt)
        stats.rejected++
        appendFileSync(join(dir, 'rejected.jsonl'), JSON.stringify({ key, out: given.get(key) ?? '' }) + '\n')
        answers.delete(key)
        queue.set(key, prompt)
    }
    setPromptRunner(runner)
    active = true
    process.on('exit', () => {
        writeQueue(dir, queue)
        console.log(`[spool] ${stats.answered} respostas usadas · ${stats.rejected} recusadas · ${queue.size} prompts na fila (${join(dir, 'queue.jsonl')})`)
    })
}

// ---- CLI -----------------------------------------------------------------------------------------------------------
if (import.meta.url === `file://${process.argv[1]}`) {
    const [cmd, dir] = process.argv.slice(2)
    const cli = process.argv.slice(2)
    if (!dir || !['split', 'status'].includes(cmd)) {
        console.error('uso: node scripts/translation-spool.mjs split|status <pasta> [--chars N]')
        process.exit(1)
    }
    const answers = readAnswers(dir)
    const queue = readQueue(dir)
    const open = [...queue].filter(([k]) => !answers.has(k))
    if (cmd === 'status') {
        const chars = open.reduce((n, [, p]) => n + p.length, 0)
        console.log(`${open.length} prompts sem resposta (${chars} caracteres) · ${answers.size} respostas em disco`)
        process.exit(0)
    }
    const limit = cli.includes('--chars') ? Number(cli[cli.indexOf('--chars') + 1]) : 40000
    const folder = join(dir, 'chunks')
    rmSync(folder, { recursive: true, force: true })
    mkdirSync(folder, { recursive: true })
    const chunks = []
    let current = []
    let size = 0
    for (const [key, prompt] of open) {
        if (current.length && size + prompt.length > limit) { chunks.push(current); current = []; size = 0 }
        current.push(`=== ${key}\n${prompt}\n`)
        size += prompt.length
    }
    if (current.length) chunks.push(current)
    // Numeração que não colide com respostas de rodadas anteriores.
    const used = existsSync(join(dir, 'answers')) ? readdirSync(join(dir, 'answers')).map((f) => parseInt(f, 10)).filter(Number.isFinite) : []
    const start = (used.length ? Math.max(...used) : 0) + 1
    chunks.forEach((c, i) => writeFileSync(join(folder, `${String(start + i).padStart(3, '0')}.txt`), c.join('\n')))
    console.log(`${open.length} prompts em ${chunks.length} chunks (${folder}), a partir de ${String(start).padStart(3, '0')}`)
}
