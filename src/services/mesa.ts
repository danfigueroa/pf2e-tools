// Mesas: cada grupo de jogo enxerga só o que é dele — fichas publicadas,
// presets, estado dos personagens, mapas, encontro da Iniciativa, rolagens.
//
// A mesa é escolhida por aparelho (seletor da sidebar) ou pelo link
// `?mesa=<id>`, e vale para a página inteira: trocar RECARREGA, então ela é
// uma constante lida uma vez no boot e nenhum cache em memória dos serviços
// precisa saber dela.
//
// A separação é um namespace de chave, a mesma regra de `api/_lib/mesas.js`: a
// mesa legada (a que existia antes das mesas) fica sem prefixo, e as outras
// ganham `pf2e:m:<mesa>:`. A lista existe duas vezes — mudou aqui, muda lá.
//
// `MESAS` são as ORIGINAIS. A mesa criada por um usuário tem id `m-<32 hex>` e só existe no banco: o nome dela vem do `?me`.

import { tr } from '../i18n'

export interface Mesa {
    id: string
    nome: string
    /** A mesa de antes das mesas: chaves sem prefixo, pedidos sem `?mesa=`. */
    legacy?: boolean
}

export const MESAS: Mesa[] = [
    { id: 'casa-do-gordo', nome: 'Casa do Gordo Online', legacy: true },
    { id: 'arton-1515', nome: 'Arton 1515' },
]

const LEGACY = MESAS.find((m) => m.legacy)!
const STORAGE_KEY = 'pf2e:mesa'

export const publicAccounts = (import.meta.env ?? {}).VITE_SAAS_ENABLED === '1'

/** Mesa criada por um usuário (par de `isUserMesa` em `api/_lib/mesas.js`). */
export const isUserMesa = (id: string) => /^m-[0-9a-f]{32}$/.test(id)

const byId = (id: string | null | undefined): Mesa | null => MESAS.find((m) => m.id === id)
    ?? (id && isUserMesa(id) ? { id, nome: tr('Mesa', 'Table') } : null)

function readStored(): string | null {
    try { return localStorage.getItem(STORAGE_KEY) } catch { return null }
}

/** `false` = o navegador não guardou: a escolha vale só nesta carga. */
function store(id: string): boolean {
    try {
        localStorage.setItem(STORAGE_KEY, id)
        return localStorage.getItem(STORAGE_KEY) === id
    } catch {
        return false
    }
}

/**
 * O `?mesa=` do link vira a escolha deste aparelho e sai da URL — o link
 * compartilhado no grupo não fica grudado em cada página que a pessoa abrir.
 * Id desconhecido é ignorado (cai na escolha guardada, senão na legada).
 */
let asked = false
/** A mesa desta carga veio do link: a pessoa quer ESTA, mesmo que ainda não faça parte dela. */
export const mesaFromLink = () => asked

function resolve(): Mesa {
    if (typeof window === 'undefined') return LEGACY
    const url = new URL(window.location.href)
    const fromLink = url.searchParams.get('mesa')
    if (fromLink !== null) {
        url.searchParams.delete('mesa')
        window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
        const mesa = byId(fromLink)
        if (mesa) {
            store(mesa.id)
            asked = true
            return mesa
        }
    }
    return byId(readStored()) ?? LEGACY
}

export const currentMesa: Mesa = resolve()

/** Troca a mesa deste aparelho e recarrega a página inteira nela (em `path`, se vier: um caminho do próprio site). */
export function switchMesa(id: string, path?: string) {
    if (!byId(id) || id === currentMesa.id) return false
    // Sem guardar a escolha, recarregar cairia na mesma mesa: leva o id no link.
    if (!store(id)) {
        window.location.assign(`${path?.startsWith('/') && !path.startsWith('//') ? path : '/'}${path?.includes('?') ? '&' : '?'}mesa=${encodeURIComponent(id)}`)
        return true
    }
    if (path?.startsWith('/') && !path.startsWith('//')) window.location.assign(path)
    else window.location.reload()
    return true
}

/** O link que entra direto na mesa, para mandar no grupo. */
export const mesaLink = (mesa: Mesa = currentMesa) =>
    `${window.location.origin}/?mesa=${encodeURIComponent(mesa.id)}`

/**
 * A URL de `/api/state` com a mesa. `query` vem com o `?` (ou vazia). Na mesa
 * legada não acrescenta nada: o pedido fica idêntico ao de antes das mesas. `mesa` fala com outra que não a aberta (a que
 * a pessoa acabou de criar, a que vai deixar).
 */
export function stateApi(query = '', mesa: string = currentMesa.id): string {
    if (mesa === LEGACY.id) return `/api/state${query}`
    return `/api/state${query ? `${query}&` : '?'}mesa=${encodeURIComponent(mesa)}`
}

/** A chave de `localStorage` na mesa: a mesma na legada, `pf2e:m:<mesa>:…` nas outras. */
export function mesaKey(key: string): string {
    if (currentMesa.legacy) return key
    return key.replace(/^pf2e:/, `pf2e:m:${currentMesa.id}:`)
}
