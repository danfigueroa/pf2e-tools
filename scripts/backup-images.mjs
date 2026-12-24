// Baixa as imagens enviadas pelas mesas para a pasta do backup (`.github/workflows/backup-supabase.yml`).
//
//   psql … -c "copy (select bucket_id, name from storage.objects) to stdout" | node scripts/backup-images.mjs <pasta>
//
// O bucket `rules` fica de fora: a importação da base de regras o refaz. O `table-images` é privado e exige a chave
// secreta, que o GitHub não tem: se ele tiver arquivos, o roteiro avisa em vez de fingir que os guardou.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const dir = process.argv[2]
const base = process.env.SUPABASE_URL
if (!dir || !base) throw new Error('Uso: SUPABASE_URL=… node scripts/backup-images.mjs <pasta>')

const rows = readFileSync(0, 'utf8').split('\n').filter(Boolean).map((l) => l.split('\t'))
const files = rows.filter(([bucket]) => bucket === 'images').map(([, name]) => name)
const others = rows.filter(([bucket]) => !['images', 'rules'].includes(bucket)).length
if (others) console.log(`::warning::${others} imagem(ns) de bucket privado fora do backup`)

const failed = []
let done = 0
const next = files.values()
await Promise.all(Array.from({ length: 6 }, async () => {
  for (const name of next) {
    const parts = name.split('/')
    if (parts.some((p) => !p || p === '.' || p === '..')) { failed.push(name); continue }
    const res = await fetch(`${base}/storage/v1/object/public/images/${parts.map(encodeURIComponent).join('/')}`).catch(() => null)
    if (!res?.ok) { failed.push(name); continue }
    const to = join(dir, 'images', ...parts)
    mkdirSync(dirname(to), { recursive: true })
    writeFileSync(to, Buffer.from(await res.arrayBuffer()))
    done++
  }
}))
writeFileSync(join(dir, 'images.json'), JSON.stringify({ esperadas: files.length, salvas: done, falharam: failed }))
console.log(`imagens: ${done} de ${files.length}`)
if (failed.length) console.log(`::warning::${failed.length} imagem(ns) não baixaram`)
