import { createContext, useContext, useMemo, useState } from 'react'
import { DRAW_COLORS, gold, TOKEN_NPC } from '../../theme'
import { tr } from '../../i18n'
import { rollerIdentity } from './rolls'
import type { BuildInfo } from '../../pathbuilder/types'

export const dieColors = [
    { hex: TOKEN_NPC, label: tr('Vermelho', 'Red') },
    { hex: DRAW_COLORS.find(c => c.id === 'cold')!.hex, label: tr('Azul', 'Blue') },    ...DRAW_COLORS.filter(c => ['fire', 'poison', 'arcane', 'sonic', 'electricity', 'shadow', 'vital'].includes(c.id)),
    { hex: gold.bright, label: tr('Dourado', 'Gold') },
]

interface Preference { color: string | null; choose: (color: string | null) => void }
export const PlayerDice = createContext<Preference>({ color: null, choose: () => {} })

// Preferência visual da conta neste aparelho, compartilhada entre mesas e personagens.
export function useDicePreference(user: string | null): Preference {
    const key = 'pf2e:dice-color:' + (user ?? 'local')
    const [color, setColor] = useState<string | null>(() => {
        try {
            const saved = localStorage.getItem(key)
            return dieColors.some(c => c.hex === saved) ? saved : null
        } catch { return null }
    })
    return useMemo(() => ({
        color,
        choose(next: string | null) {
            setColor(next)
            try {
                if (next) localStorage.setItem(key, next)
                else localStorage.removeItem(key)
            } catch { /* A cor permanece nesta visita. */ }
        },
    }), [color, key])
}

export function useRollerIdentity(build: BuildInfo) {
    const { color } = useContext(PlayerDice)
    return useMemo(() => {
        const base = rollerIdentity(build)
        return color ? { ...base, color } : base
    }, [build, color])
}
