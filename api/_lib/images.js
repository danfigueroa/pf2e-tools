// Imagens (mapas e tokens) no Supabase Storage — bucket público `images`, com as
// pastas `tokens/`, `maps/` e `monsters/` (migration `imagens`), mais `journal/`,
// as do Diário de Campanha, que só o GM envia (migration `diario_de_campanha`), `items/` e `wiki/`
// (a Wiki da Mesa, migration `wiki_da_mesa`), que qualquer membro envia.
//
// O navegador envia direto (services/images.ts); o servidor só APAGA, com a
// chave secreta. Os arquivos vieram do Vercel Blob no MESMO caminho, então uma
// URL antiga do Blob (`https://<store>.public.blob.vercel-storage.com/tokens/…`)
// ainda aponta para um arquivo daqui: `imagePath` aceita as duas.

import { publicAccounts } from './saas.js'
import { isUserMesa } from './mesas.js'
import { supabase } from './supabase.js'

export const IMAGE_BUCKET = 'images'

const BLOB_URL_RE = /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/(.+)$/
const PATH_RE = /^(tokens|maps|monsters|journal|items|wiki)\/[A-Za-z0-9._-]{1,160}$/

/**
 * O caminho no bucket de uma URL NOSSA — do Storage deste projeto ou do Blob de
 * antes —, ou `null`. O endpoint é público: uma URL qualquer mandada aqui não
 * pode virar um DELETE em outra coisa.
 */
export function imagePath(url) {
    if (typeof url !== 'string') return null
    let path = url.match(BLOB_URL_RE)?.[1] ?? null
    const base = process.env.SUPABASE_URL
    const prefix = base ? `${base.replace(/\/$/, '')}/storage/v1/object/public/${IMAGE_BUCKET}/` : null
    const privatePrefix = base && base.replace(/\/$/, '') + '/storage/v1/object/authenticated/table-images/'
    if (privatePrefix && url.startsWith(privatePrefix)) {
        const scoped = url.slice(privatePrefix.length)
        return /^(tokens|maps|monsters|journal|items|wiki)\/[a-z0-9-]{1,40}\/[a-z0-9-]{1,120}\.(webp|png|jpe?g)$/.test(scoped) ? scoped : null
    }
    if (!path && prefix && url.startsWith(prefix)) path = url.slice(prefix.length)
    if (!path) return null
    path = decodeURIComponent(path.split('?')[0])
    return PATH_RE.test(path) ? path : null
}

/**
 * Imagens que pertencem a um MAPA: a dele e as dos monstros. O token de
 * personagem (`tokens/`) é permanente e nunca sai junto com um mapa — a trava
 * fica aqui, no servidor, para valer mesmo se um token de PC aparecer por
 * engano na lista do mapa.
 */
export const isMapOwnedImage = (url) => /^(maps|monsters)\//.test(imagePath(url) ?? '')

/** Apaga do bucket as imagens destas URLs (as que forem nossas). Falha só vai para o log. */
export async function deleteImages(urls, actor) {
    const db = supabase()
    if (!db) return
    const all = [...new Set(urls.map(imagePath).filter(Boolean))]
    for (const bucket of [IMAGE_BUCKET, 'table-images']) {
        let paths = all.filter(path => (path.split('/').length === 3) === (bucket === 'table-images'))
        if (!paths.length) continue
        if (publicAccounts() || bucket === 'table-images') {
            if (!actor) continue
            const owned = await db.rpc('owned_image_paths', { p_user: actor, p_bucket: bucket, p_paths: paths })
            if (owned.error) { console.error('[images] Falha ao conferir o dono'); continue }
            paths = owned.data ?? []
        }
        if (!paths.length) continue
        const { error } = await db.storage.from(bucket).remove(paths)
        if (error) console.error('[images] Falha ao apagar:', error.message)
    }
}

const TABLE_FOLDERS = ['tokens', 'maps', 'monsters', 'journal', 'items', 'wiki']

/** Apaga a pasta de uma mesa EXCLUÍDA (`<tipo>/<mesa>/…` do bucket privado). Falha só vai para o log. */
export async function deleteTableImages(mesa) {
    const db = supabase()
    if (!db || !isUserMesa(mesa)) return
    const bucket = db.storage.from('table-images')
    for (const folder of TABLE_FOLDERS) {
        for (let round = 0; round < 20; round += 1) {
            const { data, error } = await bucket.list(`${folder}/${mesa}`, { limit: 100 })
            if (error || !data?.length) break
            const removed = await bucket.remove(data.map((f) => `${folder}/${mesa}/${f.name}`))
            if (removed.error) { console.error('[images] Falha ao apagar a pasta da mesa:', removed.error.message); break }
        }
    }
}
