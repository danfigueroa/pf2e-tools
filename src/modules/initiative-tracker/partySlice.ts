// As fatias de um personagem que o combate usa, sem hook nem rede: a Iniciativa lê do aparelho e o servidor, do banco.

import { heroismOf } from '../character-viewer/spellEffects'
import { sanitizeHp, type HpStored } from '../character-viewer/components/useHpTracker'
import { sanitizeConditions, type ConditionState } from '../character-viewer/components/useConditions'
import { sanitizeAfflictions, type AfflictionState } from './afflictions'
import { sanitizePersistent, type PersistentDamage } from './persistentDamage'
import { sanitizeShield, type ShieldStored } from '../character-viewer/shield'
import { NO_SIZE_EFFECT, sanitizeSizeEffect, type SizeEffectStored } from '../character-viewer/sizeEffects'
import { NO_RAGE, sanitizeRage, type RageStored } from '../character-viewer/rage'
import { NO_ACTIONS, sanitizeActions, type ActionsStored } from '../character-viewer/actions'

export const portrait = (value: unknown) => {
    const url = (value as { url?: unknown } | null)?.url
    return typeof url === 'string' ? url : undefined
}

export interface PartySlice {
    token?: string
    /** `null` = ninguém mexeu ainda; resolve para PV cheio no render. */
    hp: HpStored | null
    conditions: ConditionState
    /** Venenos e doenças ativos. As condições deles são DERIVADAS, não gravadas. */
    afflictions: AfflictionState[]
    /** Dano persistente. Também é da mesa: aparece na Ficha Virtual do jogador. */
    persistent: PersistentDamage[]
    /** PV e "erguido" do escudo — o mesmo campo que a Ficha Virtual escreve. */
    actions: ActionsStored
    shield: ShieldStored | null
    /** Enlarge/Shrink ligado pela Ficha Virtual — só leitura aqui. */
    size: SizeEffectStored
    /** Fúria ligada pela Ficha Virtual — só leitura aqui. */
    rage: RageStored
    /** Bônus do Heroism ligado pela Ficha Virtual (0 = nenhum) — só leitura aqui. */
    heroism: number
}

export const EMPTY_SLICE: PartySlice = { actions: NO_ACTIONS, hp: null, conditions: {}, afflictions: [], persistent: [], shield: null, size: NO_SIZE_EFFECT, rage: NO_RAGE, heroism: 0 }

/** Cada fatia crua (`read(campo)`) no formato que a conta espera. */
export const sliceFrom = (read: (field: string) => unknown): PartySlice => ({
        token: portrait(read('token')),
        hp: sanitizeHp(read('hp')),
        conditions: sanitizeConditions(read('conditions') ?? {}),
        afflictions: sanitizeAfflictions(read('afflictions') ?? []),
        persistent: sanitizePersistent(read('persistent') ?? []),
        actions: sanitizeActions(read('actions')),
        shield: sanitizeShield(read('shield')),
        size: sanitizeSizeEffect(read('size')),
        rage: sanitizeRage(read('rage')),
        heroism: heroismOf(read('uses')),
    })
