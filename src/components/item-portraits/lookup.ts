// A chave da ficha é o nome da AON. O Criador conhece também o ID e distingue homônimos.
export const itemKey = (s: string) => s.trim().toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ')

export function portraitIndex(dictionary: Record<string, number>, name: string, id?: string) {
    const get = (key: string) => Object.hasOwn(dictionary, key) ? dictionary[key] : undefined
    const key = itemKey(name.replace(/ \[(?:equipment|armor|shield|weapon)\]$/, ''))
    const exact = (id ? get(id) : undefined) ?? get(key)
    if (exact !== undefined) return exact
    // Pergaminhos e varinhas exportados com o nome da magia.
    if (/^(magic )?scroll( of | \(|:|$)/.test(key)) return get('magic scroll')
    if (/^(magic )?wand( of | \(|:|$)/.test(key)) return get('magic wand')
    return get(key.replace(/^\+\d+\s+/, '').replace(/^(?:(?:greater|major) )?(?:striking|resilient) /, ''))
}

export const portraitPath = (index: number) => `/item-art/${Math.floor(index / 100)}/${index}.webp`
