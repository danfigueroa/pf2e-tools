// Imagens do mapa de combate: o mapa em si e os tokens.
//
// Toda imagem é REDUZIDA no navegador antes de subir. Um mapa exportado de
// outro VTT chega fácil a 20 MB de PNG; reduzido para 4096 px em WebP fica na
// casa de 1–2 MB, que é o que cada jogador baixa no celular ao abrir o mapa.
//
// A subida vai direto do navegador para o Supabase Storage (bucket público
// `images`), com a sessão anônima do aparelho — passar o arquivo pela função
// esbarraria no limite de 4,5 MB do corpo. Quem apaga é o servidor. Sem
// Supabase a imagem fica no IndexedDB deste aparelho, com uma URL `idb:<chave>`
// — os outros veem o grid e as iniciais, como o resto do app funciona sem banco.
//
// As imagens vieram do Vercel Blob no MESMO caminho (`tokens/…`, `maps/…`,
// `monsters/…`). URL antiga do Blob — gravada antes, ou guardada no
// `localStorage` de um encontro da Iniciativa — é traduzida na hora de desenhar
// (`useImageUrl` → `displayUrl`), sem tabela de tradução.

import { useEffect, useState } from 'react'
import { currentMesa, isUserMesa, publicAccounts } from './mesa'
import { deleteStoredImage } from './maps'
import { getSupabase, isSupabaseConfigured } from './supabase'
import { tr } from '../i18n'

export const MAP_MAX_SIDE = 4096
export const TOKEN_MAX_SIDE = 256
/** Token de monstro: a imagem INTEIRA (o círculo é enquadrado depois), então um pouco maior para aguentar a ampliação. */
export const NPC_TOKEN_MAX_SIDE = 512

export interface ShrunkImage {
    blob: Blob
    width: number
    height: number
    /** Largura do arquivo ORIGINAL — o mapa usa para estimar quantos quadrados ele tem. */
    sourceWidth: number
}

/**
 * Reduz para caber em `maxSide` e recodifica. `square` recorta o centro num
 * quadrado — é o que vira o círculo do token.
 */
export async function shrinkImage(file: Blob, maxSide: number, square = false): Promise<ShrunkImage> {
    const bitmap = await decode(file)
    try {
        const { w: bw, h: bh } = dims(bitmap)
        const side = Math.min(bw, bh)
        const sx = square ? (bw - side) / 2 : 0
        const sy = square ? (bh - side) / 2 : 0
        const sw = square ? side : bw
        const sh = square ? side : bh
        const scale = Math.min(1, maxSide / Math.max(sw, sh))
        const width = Math.max(1, Math.round(sw * scale))
        const height = Math.max(1, Math.round(sh * scale))

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new ImageError(tr('Este navegador não consegue reduzir a imagem.', 'This browser cannot shrink the image.'))
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, width, height)

        // Safari não codifica WebP e devolve PNG calado — que seria MAIOR que o
        // original. Nesse caso, JPEG.
        let blob = await toBlob(canvas, 'image/webp', 0.85)
        if (blob.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg', 0.85)
        return { blob, width, height, sourceWidth: bw }
    } finally {
        if ('close' in bitmap) bitmap.close()
    }
}

/** Erro com texto para a pessoa — o que aparece no aviso quando o envio falha. */
export class ImageError extends Error {}

type Decoded = ImageBitmap | HTMLImageElement

/**
 * Abre a imagem. `createImageBitmap` é o caminho rápido, mas há navegador que
 * o recusa para certos arquivos (PNG muito grande no Safari, JPEG com perfil de
 * cor exótico); aí tenta pelo `<img>`, que decodifica quase tudo que o
 * navegador consegue mostrar.
 */
async function decode(file: Blob): Promise<Decoded> {
    try {
        return await createImageBitmap(file)
    } catch {
        const url = URL.createObjectURL(file)
        try {
            const img = new Image()
            img.src = url
            await img.decode()
            if (!img.naturalWidth) throw new Error('vazia')
            return img
        } catch {
            throw new ImageError(tr('Não deu para abrir esta imagem. Use PNG, JPG ou WebP.', 'Could not open this image. Use PNG, JPG or WebP.'))
        } finally {
            URL.revokeObjectURL(url)
        }
    }
}

const dims = (d: Decoded) => ('naturalWidth' in d
    ? { w: d.naturalWidth, h: d.naturalHeight }
    : { w: d.width, h: d.height })

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
    return new Promise((resolve, reject) => {
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error(tr('Falha ao codificar a imagem', 'Failed to encode the image')))), type, quality)
    })
}

const extOf = (type: string) => (type === 'image/webp' ? 'webp' : type === 'image/png' ? 'png' : 'jpg')

const slugify = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'imagem' // i18n-ok: nome de arquivo

/**
 * Onde cada imagem mora no bucket, pelo tempo que ela vive:
 * - `tokens/`   — token de PERSONAGEM: permanente, vale em todos os mapas;
 * - `maps/`     — a imagem de um mapa: some quando o mapa é apagado;
 * - `monsters/` — token de monstro: é do encontro de um mapa e some com ele;
 * - `journal/`  — imagem do Diário de Campanha (NPC, local, item): permanente, só o GM envia.
 * - `items/`    — imagem de arma, armadura ou item do Inventário: permanente, como `tokens/`.
 */
export type ImageFolder = 'tokens' | 'maps' | 'monsters' | 'journal' | 'items' | 'wiki'

const BUCKET = 'images'
const SUPABASE_URL = ((import.meta.env ?? {}) as Partial<ImportMetaEnv>).VITE_SUPABASE_URL as string | undefined
const PUBLIC_PREFIX = SUPABASE_URL ? `${SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/public/${BUCKET}/` : null
const PRIVATE_BUCKET = 'table-images'
const PRIVATE_PREFIX = SUPABASE_URL ? `${SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/authenticated/${PRIVATE_BUCKET}/` : null
const BLOB_URL_RE = /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/(.+)$/

/** A URL de uma imagem do Vercel Blob traduzida para a do Storage (o mesmo caminho); as outras, iguais. */
export function displayUrl(url: string): string {
    const path = PUBLIC_PREFIX ? url.match(BLOB_URL_RE)?.[1] : null
    return path ? PUBLIC_PREFIX + path : url
}

/** Sufixo aleatório: o nome não colide, e a URL nunca muda de conteúdo (pode ficar em cache por um ano). */
const randomSuffix = () => crypto.randomUUID().replace(/-/g, '').slice(0, 12)

/**
 * Sobe a imagem já reduzida e devolve a URL pública (ou `idb:` sem Supabase).
 * O bucket só aceita as pastas acima, de quem está registrado numa mesa (`journal/`, só do GM).
 * A mesa criada por usuário guarda no bucket privado, na pasta dela (`scoped`); o público é só das originais.
 */
export async function uploadImage(blob: Blob, folder: ImageFolder, name: string, scoped = publicAccounts || isUserMesa(currentMesa.id)): Promise<string> {
    if (!isSupabaseConfigured) return saveLocal(blob)
    const client = await getSupabase()
    if (!client) throw new ImageError(tr('Sem conexão com o armazenamento de imagens. Tente de novo em instantes.', 'No connection to image storage. Try again in a moment.'))
    const file = `${slugify(name)}-${randomSuffix()}.${extOf(blob.type)}`
    const path = scoped ? `${folder}/${currentMesa.id}/${file}` : `${folder}/${file}`
    const bucket = scoped ? PRIVATE_BUCKET : BUCKET
    const { error } = await client.storage.from(bucket).upload(path, blob, {
        contentType: blob.type,
        cacheControl: scoped ? '0' : '31536000',
        upsert: false,
    })
    // A mensagem crua vai junto: é ela que diz se foi a rede, o tamanho ou o tipo do arquivo.
    if (error) throw new ImageError(tr(`O envio falhou: ${error.message}`, `Upload failed: ${error.message}`))
    if (scoped) return PRIVATE_PREFIX + path
    return client.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}

/** Texto do erro para mostrar a quem enviou. */
export const imageErrorText = (error: unknown) =>
    error instanceof ImageError ? error.message : tr('Não foi possível enviar a imagem.', 'Could not upload the image.')

/** Imagem que deixou de ser usada. */
export async function deleteImage(url: string | null | undefined): Promise<void> {
    if (!url) return
    if (url.startsWith('idb:')) return deleteLocal(url.slice(4))
    await deleteStoredImage(url)
}

export const isLocalImage = (url: string | null | undefined) => !!url?.startsWith('idb:')

// --- IndexedDB (sem Supabase) ---------------------------------------------------

const DB_NAME = 'pf2e-images'
const STORE = 'images'

function openDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1)
        req.onupgradeneeded = () => req.result.createObjectStore(STORE)
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
    })
}

async function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await openDb()
    return new Promise((resolve, reject) => {
        const req = run(db.transaction(STORE, mode).objectStore(STORE))
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
    })
}

async function saveLocal(blob: Blob): Promise<string> {
    const key = crypto.randomUUID()
    await tx('readwrite', (s) => s.put(blob, key))
    return `idb:${key}`
}

async function deleteLocal(key: string): Promise<void> {
    objectUrls.delete(key)
    await tx('readwrite', (s) => s.delete(key)).catch(() => {})
}

// Uma object URL por chave durante a sessão: dez tokens com a mesma imagem
// não viram dez cópias do blob na memória.
const objectUrls = new Map<string, Promise<string | null>>()

function resolveLocal(key: string): Promise<string | null> {
    let p = objectUrls.get(key)
    if (!p) {
        p = tx<Blob | undefined>('readonly', (s) => s.get(key))
            .then((blob) => (blob ? URL.createObjectURL(blob) : null))
            .catch(() => null)
        objectUrls.set(key, p)
    }
    return p
}

/**
 * URL pronta para `<img src>`. Imagem `idb:` que não está neste aparelho
 * resolve para `null` — quem desenha cai nas iniciais.
 */
export function useImageUrl(url: string | null | undefined): string | null {
    const local = url?.startsWith('idb:') ? url.slice(4) : null
    const privatePath = PRIVATE_PREFIX && url?.startsWith(PRIVATE_PREFIX) ? url.slice(PRIVATE_PREFIX.length) : null
    const [resolved, setResolved] = useState<{ key: string; url: string | null } | null>(null)

    useEffect(() => {
        if (privatePath) {
            let alive = true
            let objectUrl: string | null = null
            void getSupabase().then(async client => {
                const result = await client?.storage.from(PRIVATE_BUCKET).download(privatePath)
                if (!alive || !result?.data) return
                objectUrl = URL.createObjectURL(result.data)
                setResolved({ key: privatePath, url: objectUrl })
            }).catch(() => {})
            return () => { alive = false; if (objectUrl) URL.revokeObjectURL(objectUrl) }
        }
        if (!local) return
        let alive = true
        void resolveLocal(local).then((u) => { if (alive) setResolved({ key: local, url: u }) })
        return () => { alive = false }
    }, [local, privatePath])

    if (!url) return null
    if (privatePath) return resolved?.key === privatePath ? resolved.url : null
    if (!local) return displayUrl(url)
    return resolved?.key === local ? resolved.url : null
}
