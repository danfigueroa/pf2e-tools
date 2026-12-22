// Portão do `git push` (chamado por `.githooks/pre-push`): push na main publica em produção.
// Confere o COMMIT que sobe, numa cópia temporária, e não a pasta: outra pessoa ou agente pode ter
// trabalho pela metade nela, que não pode nem travar o push nem esconder um erro do commit.
// À mão: node scripts/check-push.mjs [commit]
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// O git exporta GIT_DIR para os hooks; dentro da cópia ele apontaria para o repositório errado.
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')))
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', env, maxBuffer: 64e6 }).trim()
const ROOT = git('rev-parse', '--show-toplevel')
const ZERO = /^0+$/
const AI = /^(co-authored-by:.*(claude|anthropic|codex|openai|gpt)|claude-session:)|generated with .*claude code/im
const MAX_FUNCTIONS = 12

const manual = process.argv[2]
const refs = manual
    ? [[git('rev-parse', manual), git('rev-parse', 'origin/main')]]
    : readFileSync(0, 'utf8').split('\n').filter(Boolean).map((l) => l.split(' ')).map(([, sha, , remote]) => [sha, remote])

const known = (sha) => { try { git('cat-file', '-e', `${sha}^{commit}`); return true } catch { return false } }
const problems = []
const toCheck = new Set()

for (const [sha, remote] of refs) {
    if (ZERO.test(sha)) continue // apagando um ramo
    const base = !ZERO.test(remote) && known(remote) ? remote : git('merge-base', 'origin/main', sha)

    for (const c of git('rev-list', `${base}..${sha}`).split('\n').filter(Boolean)) {
        if (AI.test(git('log', '-1', '--format=%B', c))) problems.push(`${c.slice(0, 8)} credita a IA na mensagem.`)
    }

    const functions = git('ls-tree', '--name-only', sha, 'api/').split('\n').filter((f) => f.endsWith('.js'))
    if (functions.length > MAX_FUNCTIONS) {
        problems.push(`api/ tem ${functions.length} funções e o plano da Vercel aceita ${MAX_FUNCTIONS}: o deploy cairia sem erro visível.`)
    }

    // O que já está no remoto conta como aplicado no banco.
    const migrations = git('diff', '--no-renames', '--diff-filter=MD', '--name-only', base, sha, '--', 'supabase/migrations')
    for (const f of migrations.split('\n').filter(Boolean)) problems.push(`${f} já foi publicada: crie outra migration.`)

    const code = git('diff', '--name-only', base, sha, '--', 'src', 'api', 'server', 'scripts', '*.json', '*.ts', '*.js', 'index.html')
    if (code) toCheck.add(sha)
}

const run = (cwd, name, args) => new Promise((done) => {
    let out = ''
    const p = spawn('node', args, { cwd, env })
    p.stdout.on('data', (d) => { out += d })
    p.stderr.on('data', (d) => { out += d })
    p.on('close', (code) => done(code ? `${name} falhou:\n${out.trim().split('\n').slice(-40).join('\n')}` : null))
})

for (const sha of problems.length ? [] : toCheck) {
    if (!existsSync(join(ROOT, 'node_modules'))) { problems.push('Rode `npm install` antes do push.'); break }
    const dir = mkdtempSync(join(tmpdir(), 'dice-lair-push-'))
    const copy = join(dir, 'repo')
    try {
        git('-C', ROOT, 'worktree', 'add', '--detach', '--quiet', copy, sha)
        symlinkSync(join(ROOT, 'node_modules'), join(copy, 'node_modules'))
        const bin = (p) => join('node_modules', p)
        const results = await Promise.all([
            run(copy, 'tsc', [bin('typescript/bin/tsc'), '-p', 'tsconfig.app.json', '--incremental', '--tsBuildInfoFile', join(dir, 'app.tsbuildinfo')]),
            run(copy, 'eslint', [bin('eslint/bin/eslint.js'), '.']),
            run(copy, 'check-i18n', ['scripts/check-i18n.mjs']),
            run(copy, 'check-rolls', ['scripts/check-rolls.mjs']),
        ])
        problems.push(...results.filter(Boolean))
    } finally {
        try { git('-C', ROOT, 'worktree', 'remove', '--force', copy) } catch { /* não chegou a ser criada */ }
        rmSync(dir, { recursive: true, force: true })
    }
}

if (problems.length) {
    console.error(`\nPush recusado:\n\n- ${problems.join('\n- ')}\n`)
    process.exit(1)
}
console.log('check-push: tudo certo.')
