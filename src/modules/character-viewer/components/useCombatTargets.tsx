import { useEffect, useState } from 'react'
import { MenuItem, Stack, TextField } from '@mui/material'
import type { TableRoll } from '../../../dice/tableRoll'
import { tr } from '../../../i18n'
import { listenEncounters } from '../../../services/encounters'
import { stateApi } from '../../../services/mesa'
import { isSupabaseConfigured } from '../../../services/supabase'

interface Combat {
    combatId: string
    mapName: string | null
    targets: Array<{ id: string; name: string }>
}

async function available(slug: string): Promise<Combat[]> {
    if (!isSupabaseConfigured) {
        const { loadEncounter } = await import('../../initiative-tracker/encounterStorage')
        const { combatId, combatants, activeId } = loadEncounter()
        if (!activeId || !combatId || !combatants.some(c => c.kind === 'pc' && c.slug === slug)) return []
        return [{ combatId, mapName: null, targets: combatants.map(({ id, name }) => ({ id, name })) }]
    }
    const response = await fetch(stateApi('?combatTargets=' + encodeURIComponent(slug)))
    return response.ok ? (await response.json()).combats : []
}

/** Seleção transitória desta abertura. A indisponibilidade do encontro não impede a rolagem livre. */
export function useCombatTargets(slug: string, mode: 'strike' | 'area' | null) {
    const [combats, setCombats] = useState<Combat[]>([])
    const [chosen, setChosen] = useState('')
    const [selection, setSelection] = useState<TableRoll['targeting']>()
    useEffect(() => {
        if (!mode || !slug) return
        let revision = 0
        const refresh = async () => {
            const current = ++revision
            const data = await available(slug).catch(() => [])
            if (current !== revision) return
            setCombats(data)
            setChosen(prev => data.some(c => c.combatId === prev) ? prev : data.length === 1 ? data[0].combatId : '')
        }
        void refresh()
        const stop = isSupabaseConfigured ? listenEncounters(refresh, live => { if (live) void refresh() }) : null
        window.addEventListener('focus', refresh)
        return () => {
            revision++
            stop?.()
            window.removeEventListener('focus', refresh)
        }
    }, [slug, mode])

    const current = combats.find(c => c.combatId === chosen)
    const selected = (selection?.combatId === chosen ? selection.ids : []).filter(id => current?.targets.some(t => t.id === id))
    const area = mode === 'area'
    const targeting = mode && current && selected.length && (area || selected.length === 1)
        ? { combatId: chosen, ids: selected } : undefined

    const picker = mode && combats.length > 0 && <Stack spacing={1.5}>
        {combats.length > 1 && <TextField select size="small" label={tr('Combate', 'Encounter')} value={chosen}
            onChange={e => { setChosen(e.target.value); setSelection(undefined) }}>
            {combats.map(c => <MenuItem key={c.combatId} value={c.combatId}>{c.mapName ?? tr('Sem mapa', 'No map')}</MenuItem>)}
        </TextField>}
        {current && <TextField select size="small" label={area ? tr('Alvos', 'Targets') : tr('Alvo', 'Target')}
            value={area ? selected : selected[0] ?? ''} SelectProps={{ multiple: area }}
            helperText={tr('Opcional. O mestre confere o dano na Iniciativa.', 'Optional. The GM reviews damage in Initiative.')}
            onChange={e => {
                const value = e.target.value
                setSelection({ combatId: chosen, ids: Array.isArray(value) ? value : value ? value.split(',') : [] })
            }}>
            {!area && <MenuItem value="">{tr('Sem alvo', 'No target')}</MenuItem>}
            {current.targets.map(t => <MenuItem key={t.id} value={t.id} sx={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}>{t.name}</MenuItem>)}
        </TextField>}
    </Stack>
    return { picker, targeting }
}
