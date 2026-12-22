// O `localStorage` deste aparelho tem teto (uns 5 MB por site) e o cache de descrições pode enchê-lo. Cheio, o SDK do
// Supabase trocava em silêncio para um armazenamento em memória: a sessão sumia ao recarregar e entrar de novo voltava à
// tela de entrada. Aqui a sessão tem prioridade: faltou espaço, sai o que dá para buscar de novo.

/** Só cópias do que o servidor devolve de novo. Rascunho, sessão, preferência e estado da mesa nunca entram aqui. */
const CACHE_RE = /^pf2e:(v\d+|gear|item|shield|rule):/
/** Folga conferida no boot, para a sessão e os rascunhos caberem. */
const RESERVE = 'x'.repeat(64 * 1024)
const RESERVE_KEY = 'pf2e:reserve'

/** Joga fora os caches refazíveis. Devolve quantas entradas saíram. */
export function dropCaches(): number {
    try {
        const keys = Object.keys(localStorage).filter((k) => CACHE_RE.test(k))
        for (const k of keys) localStorage.removeItem(k)
        return keys.length
    } catch {
        return 0
    }
}

function tryWrite(key: string, value: string): boolean {
    try {
        localStorage.setItem(key, value)
        return true
    } catch {
        return false
    }
}

/** Grava; sem espaço, solta os caches e tenta mais uma vez. `false` = o navegador não deixa gravar. */
export const writeOrMakeRoom = (key: string, value: string): boolean =>
    tryWrite(key, value) || (dropCaches() > 0 && tryWrite(key, value))

/** No boot: aparelho já cheio volta a ter folga. */
export function ensureRoom(): void {
    writeOrMakeRoom(RESERVE_KEY, RESERVE)
    try { localStorage.removeItem(RESERVE_KEY) } catch { /* armazenamento bloqueado */ }
}

// Navegador que bloqueia o armazenamento: a sessão vale até recarregar, e o `signIn` avisa (`sessionSaved`).
const memory = new Map<string, string>()

/** Onde o SDK guarda a sessão. Passado explicitamente para ele não escolher a memória por conta própria. */
export const sessionStore = {
    getItem(key: string): string | null {
        if (memory.has(key)) return memory.get(key)!
        try { return localStorage.getItem(key) } catch { return null }
    },
    setItem(key: string, value: string): void {
        if (writeOrMakeRoom(key, value)) memory.delete(key)
        else memory.set(key, value)
    },
    removeItem(key: string): void {
        memory.delete(key)
        try { localStorage.removeItem(key) } catch { /* armazenamento bloqueado */ }
    },
}

/** A última gravação de `key` vai sobreviver ao recarregamento? */
export const sessionSaved = (key: string): boolean => !memory.has(key)
