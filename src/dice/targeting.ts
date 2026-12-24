/**
 * Um efeito da arma que o SERVIDOR resolve (`critRiders.ts`): "frost", "greater shock", "spec sword". `dc`: a CD de classe, só da especialização.
 * `ids`: as outras criaturas (Shock, grupo Axe). `dice`: quantos dados são da arma (grupo Axe). `grievous`: a runa Grievous.
 */
export interface CritLink { id: string; dc?: number; ids?: string[]; dice?: number; grievous?: true }

export interface Targeting {
    combatId: string
    /** Conjunto de alvos, sem repetição. */
    ids: string[]
    /** Rolagem com `rays`: o alvo de cada raio, pelo índice. */
    shots?: string[]
    /** Tipo canônico de uma parcela única (formato antigo). */
    damageType?: string
    /** Tipo canônico por parcela de dano, na ordem; '' = não identificado. */
    types?: string[]
    save?: 'fortitude' | 'reflex' | 'will'
    dc?: number
    /** Cobertura de cada alvo de ataque, na ordem de `shots` (raios) ou de `ids`: 0, 1, 2 ou 4. */
    covers?: Array<0 | 1 | 2 | 4>
    /** Desprevenido CONTRA ESTE atacante (flanco, Finta), na ordem de `covers`. A condição marcada no alvo não precisa vir aqui. */
    offGuard?: boolean[]
    /** O mestre decide por alvo (Falling Stars: quem está no centro; Quench: só criatura de fogo). Nunca automático. */
    review?: true
    /** Cura por alvo: quanto cura, quanto fere (0 = só cura) e a energia. Vitalidade cura vivo e fere morto-vivo; vazio, o contrário. */
    heal?: { heal: number; damage: number; type?: 'vitality' | 'void' }
    /** Cadeia (Chain Lightning): `ids` na ordem dos saltos; um sucesso crítico encerra e os seguintes não são atingidos. */
    chain?: true
    /** O veneno na arma, num ataque só: no acerto, o servidor busca a CD e os estágios pelo nome. `stages`: rótulos das condições. */
    poison?: { name: string; stages?: string[][] }
    /** Runas e especialização da arma, num ataque: valem no crítico. */
    crits?: CritLink[]
}

/** Só as formas inequívocas. Um texto com duas defesas fica para o mestre. */
export function basicDefense(text: string | undefined): Targeting['save'] {
    const value = text?.trim().toLowerCase()
    if (!value) return undefined
    if (/^(basic reflex|reflexos básic[oa]s?)$/.test(value)) return 'reflex'
    if (/^(basic fortitude|fortitude básic[oa])$/.test(value)) return 'fortitude'
    if (/^(basic will|vontade básic[oa])$/.test(value)) return 'will'
}

/** A salvaguarda única da linha Defense, básica ou não, nas duas línguas. */
export function anySave(text: string | undefined): Targeting['save'] {
    const value = text?.trim().toLowerCase() ?? ''
    if (/^(basic )?reflex$|^reflexos( básic[oa]s?)?$/.test(value)) return 'reflex'
    if (/^(basic )?fortitude( básic[oa])?$/.test(value)) return 'fortitude'
    if (/^(basic )?will$|^vontade( básic[oa])?$/.test(value)) return 'will'
}

/** "basic Reflex or Will (target's choice)" (Shadow Blast): o alvo escolhe. Sem o parêntese, quem decide é a magia (Dragon Breath). */
export function targetChoiceSaves(text: string | undefined): [NonNullable<Targeting['save']>, NonNullable<Targeting['save']>] | undefined {
    const hit = /^basic (reflex|fortitude|will) or (reflex|fortitude|will) \(target['’]s choice\)$/i.exec(text?.trim() ?? '')
    return hit ? [hit[1].toLowerCase(), hit[2].toLowerCase()] as ReturnType<typeof targetChoiceSaves> : undefined
}

/** Raios opcionais em alvos distintos. Com um só destino a magia usa check + damage, sem shots. */
export function rayTargets(combatId: string, ids: string[], max: number, covers: Targeting['covers'], offGuard?: boolean[]): Targeting | undefined {
    if (!ids.length || ids.length > max || new Set(ids).size !== ids.length) return undefined
    return { combatId, ids, ...(ids.length > 1 ? { shots: ids } : {}), ...(covers?.some(Boolean) ? { covers } : {}), ...(offGuard?.some(Boolean) ? { offGuard } : {}) }
}
