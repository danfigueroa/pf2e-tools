// Abre uma cópia do banco e confere se o essencial está dentro. Não toca no banco de produção.
//
//   node --env-file=.env scripts/check-backup.mjs          baixa a cópia mais recente do GitHub
//   node --env-file=.env scripts/check-backup.mjs <.gpg>   confere um arquivo já baixado
//
// Precisa de `BACKUP_PASSPHRASE`, do `gpg` e, sem arquivo, do `gh` com login. A cópia aberta tem dados de todos: fica
// numa pasta temporária só do usuário e é apagada no fim, mesmo com erro.
import { spawnSync } from 'node:child_process'
import { createReadStream, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'

const NEEDED = ['auth.users', 'auth.identities', 'public.mesas', 'public.mesa_members', 'public.sheets',
  'public.character_builds', 'public.character_state', 'public.journal_docs', 'public.wiki_pages', 'public.maps']

const run = (cmd, args, input) => {
  const r = spawnSync(cmd, args, { input, encoding: 'utf8', maxBuffer: 1e8 })
  if (r.status !== 0) throw new Error(`${cmd} falhou: ${r.error?.message ?? r.stderr.trim().split('\n').pop()}`)
  return r.stdout.trim()
}

const dir = mkdtempSync(join(tmpdir(), 'backup-'))
let bad = 0
const check = (label, ok) => { console.log(`  ${ok ? 'ok   ' : 'FALHA'} ${label}`); if (!ok) bad++ }
try {
  if (!process.env.BACKUP_PASSPHRASE) throw new Error('Falta BACKUP_PASSPHRASE no .env')
  let file = process.argv[2]
  if (!file) {
    const [last] = JSON.parse(run('gh', ['run', 'list', '--workflow', 'backup-supabase.yml', '--status', 'success', '--limit', '1', '--json', 'databaseId,createdAt']))
    if (!last) throw new Error('Nenhuma cópia concluída no GitHub')
    console.log(`Cópia de ${last.createdAt}`)
    run('gh', ['run', 'download', String(last.databaseId), '-D', dir])
    file = run('find', [dir, '-name', '*.gpg'])
  }
  run('gpg', ['--batch', '--yes', '--pinentry-mode', 'loopback', '--passphrase-fd', '0', '-o', join(dir, 'b.tgz'), '--decrypt', file], `${process.env.BACKUP_PASSPHRASE}\n`)
  run('tar', ['xzf', join(dir, 'b.tgz'), '-C', dir])
  check('a senha abre a cópia', true)

  const rows = {}
  let table = null
  for await (const line of createInterface({ input: createReadStream(join(dir, 'dump/data.sql')) })) {
    if (!table) {
      const m = /^COPY "?(\w+)"?\."?(\w+)"?/.exec(line)
      if (m) { table = `${m[1]}.${m[2]}`; rows[table] = 0 }
    } else if (line === '\\.') table = null
    else rows[table]++
  }
  check('os dados terminam inteiros', table === null)
  for (const t of NEEDED) check(`${t}: ${rows[t] ?? 0} linha(s)`, rows[t] > 0)

  const schema = readFileSync(join(dir, 'dump/schema.sql'), 'utf8')
  check('o esquema traz tabelas, funções e policies', ['CREATE TABLE', 'FUNCTION', 'CREATE POLICY'].every((s) => schema.includes(s)))
  const list = join(dir, 'dump/images.json')
  if (existsSync(list)) {
    const { esperadas, salvas } = JSON.parse(readFileSync(list, 'utf8'))
    check(`imagens: ${salvas} de ${esperadas}`, salvas === esperadas)
  } else check('a cópia inclui as imagens', false)
} catch (e) {
  check(e.message, false)
} finally {
  rmSync(dir, { recursive: true, force: true })
}
console.log(bad ? `\n${bad} problema(s).` : '\nTudo certo.')
process.exitCode = bad ? 1 : 0
