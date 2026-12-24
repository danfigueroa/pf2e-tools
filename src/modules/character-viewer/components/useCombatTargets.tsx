import { rayTargets } from '../../../dice/targeting'
import { readLocal } from '../../../services/tableState'
import { OffGuardToggle } from './StrikeEffect'
import { CoverChoice, TargetGrid, TargetPortrait } from '../../../components/CombatChoices'
import { useEffect, useState } from 'react'
import { MenuItem, Stack, TextField, Typography } from '@mui/material'
import type { TableRoll } from '../../../dice/tableRoll'
import { tr } from '../../../i18n'
import { listenEncounters } from '../../../services/encounters'
import { stateApi } from '../../../services/mesa'
import { isSupabaseConfigured } from '../../../services/supabase'

type Cover = 0 | 1 | 2 | 4

interface Combat {
    combatId: string
    mapName: string | null
    /** `foe`: monstro de pé. O que a ficha oferece primeiro a uma rolagem hostil. */
    targets: Array<{ id: string; name: string; token?: string; fit?: import('../../battle-map/tokenFit').TokenFit; foe?: boolean; slug?: string }>
}

/** O último alvo escolhido por personagem nesta sessão: o segundo ataque do turno quase sempre vai no mesmo. */
const lastTarget = new Map<string, string>()

export async function availableCombats(slug: string): Promise<Combat[]> {
    if (!isSupabaseConfigured) {
        const { loadEncounter } = await import('../../initiative-tracker/encounterStorage')
        const { combatId, combatants, activeId } = loadEncounter()
        if (!activeId || !combatId || !combatants.some(c => c.kind === 'pc' && c.slug === slug)) return []
        const { portrait } = await import('../../initiative-tracker/partySlice')
        return [{ combatId, mapName: null, targets: combatants.map(c => ({
            id: c.id, name: c.name, ...(c.kind === 'pc' ? { slug: c.slug } : {}), token: c.kind === 'pc' ? portrait(readLocal(c.slug, 'token')) : c.tokenImage,
            fit: c.kind === 'npc' ? c.tokenFit : undefined,
            foe: c.kind === 'npc' && !c.companionOf && !c.defeated && c.current > 0,
        })) }]
    }
    const response = await fetch(stateApi('?combatTargets=' + encodeURIComponent(slug)), { cache: 'no-store' })
    return response.ok ? (await response.json()).combats : []
}

/** Raios: um destino por disparo. `repeat` = a magia deixa repetir o alvo. */
export interface ShotMode { shots: number; repeat: boolean; missiles?: boolean; strikes?: boolean }

/**
 * `mention`: magia sem dano nem salvaguarda básica, perícia. O app não resolve o efeito, mas a mesa vê contra quem foi.
 * Seleção transitória desta abertura. A indisponibilidade do encontro não impede a rolagem livre. */
export function useCombatTargets(slug: string, mode: 'strike' | 'rays' | 'area' | 'mention' | ShotMode | null, maxTargets: number | null = null, chain = false,
    /** Ataque, dano ou teste contra a defesa de alguém: já vem com o último alvo, ou com o único inimigo de pé. */
    hostile = false,
    /** O que o app aplica sozinho sem dano: `grant` = o efeito de Haste; `save` = as condições de cada grau (Slow). */
    applies: 'grant' | 'save' | null = null) {
    const [combats, setCombats] = useState<Combat[]>([])
    const [chosen, setChosen] = useState('')
    const [loaded, setLoaded] = useState(false)
    const [selection, setSelection] = useState<TableRoll['targeting']>()
    const [shotIds, setShotIds] = useState<string[]>([])
    /** Cobertura por alvo (Player Core pg. 424), só no ataque contra a CA. */
    const [cover, setCover] = useState<Record<string, Cover>>({})
    /** Desprevenido contra este personagem, por alvo. */
    const [exposed, setExposed] = useState<Record<string, boolean>>({})
    const active = !!mode
    useEffect(() => {
        if (!active || !slug) return
        let revision = 0
        const refresh = async () => {
            const current = ++revision
            const data = await availableCombats(slug).catch(() => [])
            if (current !== revision) return
            setCombats(data)
            setLoaded(true)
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
    }, [slug, active])

    const current = combats.find(c => c.combatId === chosen)
    const valid = (id: string) => !!current?.targets.some(t => t.id === id)
    const rays = typeof mode === 'object' && mode ? mode : null
    const foes = hostile ? current?.targets.filter(t => t.foe) ?? [] : []
    const guess = (mode !== 'area' ? foes.find(t => t.id === lastTarget.get(slug)) : undefined)?.id ?? (foes.length === 1 ? foes[0].id : '')
    const selected = (selection?.combatId === chosen ? selection.ids : guess ? [guess] : []).filter(valid)
    const remember = (id: string) => { if (id) lastTarget.set(slug, id) }
    const mention = mode === 'mention'
    // Raios opcionais (Blazing Bolt): cada alvo marcado dispara um raio. Projéteis e
    // sequências de golpes continuam com destinos individuais, inclusive repetidos.
    const distinct = mode === 'rays'
    const area = mode === 'area' || mention || distinct
    // Raios: todos os disparos com destino válido; sem repetição se a magia não deixa. Faltando um, a rolagem sai livre.
    const shots = rays ? Array.from({ length: rays.shots }, (_, i) => shotIds[i] ?? (rays.repeat || i === 0 ? guess : '')).map(id => valid(id) ? id : '') : []
    const shotsOk = !!rays && shots.every(Boolean) && (rays.repeat || new Set(shots).size === shots.length)
    const attacked = distinct ? selected : mode === 'strike' ? selected.slice(0, 1) : rays && !rays.missiles && shotsOk ? shots : []
    const covers = attacked.map(id => cover[id] ?? 0)
    const offGuard = attacked.map(id => !!exposed[id])
    const covered = { ...(covers.some(c => c !== 0) ? { covers } : {}), ...(offGuard.includes(true) ? { offGuard } : {}) }
    const targeting: TableRoll['targeting'] = !current ? undefined
        : mention ? undefined
        : distinct ? rayTargets(chosen, selected, maxTargets ?? 1, covers, offGuard)
        : rays ? (shotsOk ? { combatId: chosen, ids: [...new Set(shots)], shots, ...covered } : undefined)
            : mode && selected.length && (area ? maxTargets == null || selected.length <= maxTargets : selected.length === 1)
                ? { combatId: chosen, ids: selected, ...(area && chain ? { chain: true as const } : {}), ...covered } : undefined
    const excess = area && maxTargets != null && selected.length > maxTargets
    const repeated = !!rays && !rays.repeat && shots.some((id, i) => id && shots.indexOf(id) !== i)

    /** Os nomes escolhidos: vão à mesa quando a rolagem não leva o vínculo. */
    const names = [...new Set(rays ? shots : selected)].flatMap(id => current?.targets.find(t => t.id === id)?.name ?? [])

    const picker = mode && loaded && combats.length === 0 ? <Typography variant="caption" color="text.secondary">
        {tr('Sem alvos: este personagem não está em um combate em andamento na Iniciativa.', 'No targets: this character isn\'t in an ongoing encounter in Initiative.')}
    </Typography> : mode && combats.length > 0 && <Stack spacing={1.5}>
        {combats.length > 1 && <TextField select size="small" label={tr('Combate', 'Encounter')} value={chosen}
            onChange={e => { setChosen(e.target.value); setSelection(undefined); setShotIds([]) }}>
            {combats.map(c => <MenuItem key={c.combatId} value={c.combatId}>{c.mapName ?? tr('Sem mapa', 'No map')}</MenuItem>)}
        </TextField>}
        {current && rays && shots.map((id, i) => <TextField key={i} select size="small" value={id}
            label={rays.strikes ? tr(`Alvo do ${i + 1}º Golpe`, `Strike ${i + 1} target`) : rays.missiles ? tr(`Projétil ${i + 1}`, `Missile ${i + 1}`) : tr(`Raio ${i + 1}`, `Ray ${i + 1}`)}
            error={repeated && shots.indexOf(id) !== i}
            helperText={i === shots.length - 1 ? (repeated
                ? tr('Cada raio precisa de um alvo diferente.', 'Each ray needs a different target.')
                : tr('Opcional. Sem todos os destinos, a rolagem vai sem alvo.', 'Optional. Without every destination, the roll goes without targets.')) : undefined}
            onChange={e => { remember(e.target.value); setShotIds(Array.from({ length: rays.shots }, (_, j) => j === i ? e.target.value : shots[j])) }}>
            <MenuItem value="">{tr('Sem alvo', 'No target')}</MenuItem>
            {current.targets.map(t => <MenuItem key={t.id} value={t.id} sx={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
                <Stack direction="row" alignItems="center" spacing={1}><TargetPortrait name={t.name} token={t.token} fit={t.fit} /><span>{t.name}</span></Stack>
            </MenuItem>)}
        </TextField>)}
        {current && !rays && <>
            <TargetGrid targets={current.targets} selected={selected} chain={chain || distinct} compact={!area || maxTargets === 1}
                label={distinct ? tr(`Raios · ${selected.length}/${maxTargets}`, `Rays · ${selected.length}/${maxTargets}`) : !area || maxTargets === 1 ? tr('Alvo', 'Target') : tr('Alvos', 'Targets')}
                onPick={id => {
                    if ((!area || distinct) && !selected.includes(id)) remember(id)
                    const ids = selected.includes(id) ? selected.filter(v => v !== id)
                        : !area || maxTargets === 1 ? [id] : [...selected, id]
                    setSelection({ combatId: chosen, ids })
                }} />
            <Typography variant="caption" color={excess ? 'error' : 'text.secondary'}>
                {excess
                    ? tr(`Esta magia alcança até ${maxTargets} alvo(s). Ajuste a escolha ou role sem alvo e peça a exceção ao mestre.`,
                    `This spell reaches up to ${maxTargets} target(s). Adjust the choice or roll without targets and ask the GM for an exception.`)
                : distinct ? tr('Marque um alvo por raio. Sem alvos, a rolagem é livre.', 'Pick one target per ray. With no targets, roll freely.')
                : chain ? tr('Escolha na ordem dos saltos, cada um a até 9 m do anterior. A cadeia acaba no primeiro sucesso crítico.',
                    'Choose in jump order, each within 30 feet of the last. The chain ends at the first critical success.')
                : mention ? (applies === 'save' ? tr('Opcional. O app rola a salvaguarda e já aplica as condições do resultado.', 'Optional. The app rolls the save and applies the resulting conditions.')
                    : hostile ? tr('Opcional. O app diz na hora quem resistiu; o mestre aplica o efeito.', 'Optional. The app says right away who resisted; the GM applies the effect.')
                    : applies === 'grant' ? tr('Marque quem recebe a magia: o app aplica o efeito na hora.', 'Pick who receives the spell: the app applies the effect right away.')
                    : tr('Opcional. A mesa vê o alvo; o mestre decide o efeito.', 'Optional. The table sees the target; the GM decides the effect.'))
                : tr('Opcional. O app diz na hora se acertou e já aplica o dano.', 'Optional. The app says right away whether it hit and applies the damage.')}
            </Typography>
        </>}
        {[...new Set(attacked)].map(id => <Stack key={id} spacing={1}><CoverChoice value={cover[id] ?? 0}
            label={attacked.length > 1 ? tr(`Cobertura · ${current?.targets.find(t => t.id === id)?.name}`, `Cover · ${current?.targets.find(t => t.id === id)?.name}`) : undefined}
            onChange={value => setCover(prev => ({ ...prev, [id]: value }))} />
            <OffGuardToggle active={!!exposed[id]} onToggle={() => setExposed(prev => ({ ...prev, [id]: !prev[id] }))}
                name={attacked.length > 1 ? current?.targets.find(t => t.id === id)?.name : undefined} />
        </Stack>)}
    </Stack>
    /** O vínculo sem dano a aplicar: quem usa junta a defesa testada (`versus`). */
    const link = current && selected.length && !excess ? { combatId: chosen, ids: selected } : undefined
    /** O próprio personagem no encontro. */
    const ownId = current?.targets.find(t => t.slug === slug)?.id
    const limitRays = (limit: number) => {
        if (distinct && selected.length > limit) setSelection({ combatId: chosen, ids: selected.slice(0, limit) })
    }
    /** Quem mais está no combate, para o que salta do alvo (Shock, grupo Axe). */
    const others = current?.targets.filter(t => !selected.includes(t.id) && !shots.includes(t.id) && t.id !== ownId) ?? []
    return { picker, targeting, others, offGuard: covered.offGuard, names, link, ownId, limitRays }
}
