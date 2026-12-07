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
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs'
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

// Todo prompt já enfileirado, para reaproveitar as respostas por trecho (ver `segmentAnswers`).
function readArchive(dir) {
    const archive = new Map()
    const file = join(dir, 'prompts.jsonl')
    if (existsSync(file)) {
        for (const line of readFileSync(file, 'utf8').split('\n')) if (line.trim()) {
            const { key, prompt } = JSON.parse(line)
            archive.set(key, prompt)
        }
    }
    // Pastas de antes do arquivo: os prompts estão nos chunks.
    const chunks = join(dir, 'chunks')
    if (existsSync(chunks)) for (const f of readdirSync(chunks)) for (const [k, v] of parseItems(readFileSync(join(chunks, f), 'utf8'))) if (!archive.has(k)) archive.set(k, v)
    return archive
}

// A carga agrupa as entradas pendentes de 6 em 6: quando uma passada grava parte delas, os grupos seguintes mudam e o
// prompt do lote deixa de bater. Por isso a resposta também vale por trecho: o inglês de cada segmento → a tradução.
const BATCH_HEAD = /^[\s\S]*?sem comentários ou explicações:\n\n/
const SINGLE_HEAD = /^[\s\S]*? Retorne APENAS a tradução, sem explicações:\n\n/
const FIX_HEAD = /^[\s\S]*? Retorne APENAS a tradução:\n\n/

/** O prompt em trechos: `{ kind, parts: [inglês…] }`, ou null se não for de tradução. */
function promptSegments(prompt) {
    if (prompt.includes('segmentos; cada um começa com um marcador')) {
        const body = prompt.replace(BATCH_HEAD, '')
        const parts = body.split(/^<<\d+>>\n/m).slice(1).map((t) => t.trim())
        return parts.length ? { kind: 'main', parts } : null
    }
    if (SINGLE_HEAD.test(prompt)) return { kind: 'main', parts: [prompt.replace(SINGLE_HEAD, '').trim()] }
    if (FIX_HEAD.test(prompt)) return { kind: 'fix', parts: [prompt.replace(FIX_HEAD, '').trim()] }
    return null
}

/** A resposta em trechos, na ordem dos marcadores (sem marcador, a resposta inteira é o único trecho). */
function answerSegments(answer, count) {
    if (count === 1 && !/<<\s*1\s*>>/.test(answer)) return [answer.trim()]
    const out = new Array(count).fill(null)
    const re = /<<\s*(\d+)\s*>>/g
    const hits = [...answer.matchAll(re)]
    hits.forEach((m, i) => {
        const n = Number(m[1])
        if (n >= 1 && n <= count) out[n - 1] = answer.slice(m.index + m[0].length, i + 1 < hits.length ? hits[i + 1].index : answer.length).trim()
    })
    return out
}

function segmentAnswers(archive, answers) {
    const map = new Map()
    for (const [key, answer] of answers) {
        const prompt = archive.get(key)
        const seg = prompt && promptSegments(prompt)
        if (!seg) continue
        answerSegments(answer, seg.parts.length).forEach((pt, i) => { if (pt) map.set(`${seg.kind}\n${seg.parts[i]}`, pt) })
    }
    return map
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
    const archive = readArchive(dir)
    for (const k of answers.keys()) queue.delete(k)
    const bySegment = segmentAnswers(archive, answers)
    const stats = { answered: 0, queued: 0, rejected: 0 }
    const given = new Map()
    const runner = async (prompt) => {
        const key = promptKey(prompt)
        let answer = answers.get(key)
        if (!answer) {
            const seg = promptSegments(prompt)
            const pts = seg?.parts.map((en) => bySegment.get(`${seg.kind}\n${en}`))
            if (pts?.every(Boolean)) answer = pts.length === 1 && seg.kind === 'fix' || !prompt.includes('<<1>>') ? pts[0]
                : pts.map((pt, i) => `<<${i + 1}>>\n${pt}`).join('\n\n')
        }
        if (answer) { stats.answered++; given.set(key, answer); return answer }
        if (!queue.has(key)) stats.queued++
        if (!archive.has(key)) {
            archive.set(key, prompt)
            appendFileSync(join(dir, 'prompts.jsonl'), JSON.stringify({ key, prompt }) + '\n')
        }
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
    // Os chunks antigos ficam: o arquivo de prompts das pastas mais antigas vem deles.
    mkdirSync(folder, { recursive: true })
    // Prompts de um trecho só com a mesma instrução: ela vai uma vez no topo do chunk, e cada item leva só o texto.
    const headOf = (prompt) => (SINGLE_HEAD.exec(prompt) ?? FIX_HEAD.exec(prompt))?.[0] ?? null
    const groups = new Map()
    for (const [key, prompt] of open) {
        const head = headOf(prompt)
        if (!groups.has(head)) groups.set(head, [])
        groups.get(head).push([key, head ? prompt.slice(head.length) : prompt])
    }
    const chunks = []
    for (const [head, items] of groups) {
        const title = head ? `Instrução para TODOS os itens deste arquivo (cada item abaixo é só o texto a traduzir):\n${head.trim()}\n\n` : ''
        let current = []
        let size = 0
        for (const [key, body] of items) {
            if (current.length && size + body.length > limit) { chunks.push(title + current.join('\n')); current = []; size = 0 }
            current.push(`=== ${key}\n${body}\n`)
            size += body.length
        }
        if (current.length) chunks.push(title + current.join('\n'))
    }
    // Numeração que não colide com respostas de rodadas anteriores.
    const used = existsSync(join(dir, 'answers')) ? readdirSync(join(dir, 'answers')).map((f) => parseInt(f, 10)).filter(Number.isFinite) : []
    const start = (used.length ? Math.max(...used) : 0) + 1
    chunks.forEach((c, i) => writeFileSync(join(folder, `${String(start + i).padStart(3, '0')}.txt`), c))
    console.log(`${open.length} prompts em ${chunks.length} chunks (${folder}), a partir de ${String(start).padStart(3, '0')}`)
}
