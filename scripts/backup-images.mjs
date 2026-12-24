// Baixa as imagens enviadas pelas mesas para a pasta do backup (`.github/workflows/backup-supabase.yml`).
//
//   psql … -c "copy (select bucket_id, name from storage.objects) to stdout" | node scripts/backup-images.mjs <pasta>
//
// O bucket `rules` fica de fora: a importação da base de regras o refaz. O `table-images` é privado e exige
// `SUPABASE_SECRET_KEY`: sem ela, os arquivos dele contam como falha em `images.json`, e o `check-backup` reprova a cópia.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const dir = process.argv[2]
const base = process.env.SUPABASE_URL
const secret = process.env.SUPABASE_SECRET_KEY
if (!dir || !base) throw new Error('Uso: SUPABASE_URL=… node scripts/backup-images.mjs <pasta>')

const rows = readFileSync(0, 'utf8').split('\n').filter(Boolean).map((l) => l.split('\t'))
const files = rows.filter(([bucket]) => bucket !== 'rules')
const isPrivate = (bucket) => bucket !== 'images'
if (!secret && files.some(([bucket]) => isPrivate(bucket))) console.log('::warning::Falta SUPABASE_SECRET_KEY: as imagens privadas ficam de fora')

const failed = []
let done = 0
const next = files.values()
await Promise.all(Array.from({ length: 6 }, async () => {
  for (const [bucket, name] of next) {
    const parts = [bucket, ...name.split('/')]
    if (parts.some((p) => !p || p === '.' || p === '..')) { failed.push(parts.join('/')); continue }
    if (isPrivate(bucket) && !secret) { failed.push(parts.join('/')); continue }
    const res = await fetch(`${base}/storage/v1/object/${isPrivate(bucket) ? 'authenticated' : 'public'}/${parts.map(encodeURIComponent).join('/')}`,
      isPrivate(bucket) ? { headers: { apikey: secret, Authorization: `Bearer ${secret}` } } : {}).catch(() => null)
    if (!res?.ok) { failed.push(parts.join('/')); continue }
    const to = join(dir, ...parts)
    mkdirSync(dirname(to), { recursive: true })
    writeFileSync(to, Buffer.from(await res.arrayBuffer()))
    done++
  }
}))
writeFileSync(join(dir, 'images.json'), JSON.stringify({ esperadas: files.length, salvas: done, falharam: failed }))
console.log(`imagens: ${done} de ${files.length}`)
if (failed.length) console.log(`::warning::${failed.length} imagem(ns) não baixaram`)
