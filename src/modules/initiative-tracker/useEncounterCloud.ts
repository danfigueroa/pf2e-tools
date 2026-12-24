// O encontro na nuvem: o GM monta no computador e abre no tablet.
//
// O `localStorage` continua sendo a primeira pintura e o encontro sem rede; a
// nuvem é a cópia que viaja. Quem vence quando os dois divergem não depende do
// relógio de nenhum aparelho, só de duas marcas guardadas por encontro
// (`EncounterSync`): o `updatedAt` da nuvem que este aparelho viu por último e
// se ele mexeu desde então.
//
//   nuvem vazia                   → sobe o daqui (se houver o que subir)
//   nuvem = a que eu vi, sem mexer → nada a fazer
//   nuvem = a que eu vi, mexi      → sobe o daqui
//   nuvem mudou, sem mexer         → baixa a da nuvem
//   nuvem mudou E eu mexi          → baixa a da nuvem e oferece "Desfazer" com
//                                    a daqui (o encontro de antes da nuvem cai
//                                    aqui: ainda não tinha subido)
//
// Depois da conferência, cada mudança sobe sozinha (800 ms de junção), e a de
// outro aparelho chega pelo aviso do banco (canal `encounters`) e é relida. A
// edição daqui ainda na fila vence o aviso, como no estado da mesa.
//
// É um efeito que lê a NUVEM e escreve no estado LOCAL (e vice-versa) — não o
// laço proibido de "efeito lê a mesa e escreve na mesa": o que sobe nunca volta
// como mudança, porque a versão baixada vira a referência (`lastJson`).

import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch } from 'react'
import type { EncounterAction } from './encounterReducer'
import type { EncounterState } from './types'
import { loadEncounterSync, sanitizeEncounter, saveEncounter, saveEncounterSync } from './encounterStorage'
import { fetchCloudEncounter, listenEncounters, pushCloudEncounter } from '../../services/encounters'

/** `local`: sem nuvem (sem banco, ou ainda não deu para saber). */
export type CloudStatus = 'local' | 'saving' | 'saved' | 'offline'

export interface EncounterCloud {
    status: CloudStatus
    /**
     * Sobe o que estiver na junção e espera: `true` só se a nuvem tem exatamente o encontro desta tela. A aplicação
     * transacional do combate confere o "antes" com a nuvem, então precisa dela em dia.
     */
    settle: () => Promise<boolean>
    /** Relê a nuvem: o aviso do Realtime de uma gravação do próprio usuário é ignorado. */
    reload: () => Promise<void>
}

const PUSH_DELAY = 800

const isEmpty = (s: EncounterState) => s.combatants.length === 0 && s.round === 0

/** O `jsonb` reordena as chaves: comparar o que veio da nuvem exige forma canônica. */
const canonical = (value: unknown): string => JSON.stringify(value, (_k, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v)
        ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
        : v)

/** Junção por entrada: vale o que a nuvem mudou desde a base; no resto, o daqui. */
function mergeById<T extends { id: string }>(base: T[] = [], local: T[] = [], cloud: T[] = []): T[] {
    const find = (list: T[], id: string) => list.find(p => p.id === id)
    const ids = [...new Set([...local, ...cloud].map(p => p.id))]
    return ids.flatMap(id => {
        const [b, l, c] = [find(base, id), find(local, id), find(cloud, id)]
        const kept = canonical(b ?? null) === canonical(c ?? null) ? l : c
        return kept ? [kept] : []
    })
}

/** Só as chaves que a nuvem mudou desde a base entram; o resto é daqui. */
function mergeKeys<T>(base: Record<string, T> | undefined, mine: Record<string, T> | undefined, cloud: Record<string, T> | undefined): Record<string, T> | undefined {
    const changed = [...new Set([...Object.keys(base ?? {}), ...Object.keys(cloud ?? {})])].filter(k => canonical(base?.[k] ?? null) !== canonical(cloud?.[k] ?? null))
    if (!changed.length) return mine
    const out = { ...mine }
    for (const k of changed) if (cloud?.[k] === undefined) delete out[k]; else out[k] = cloud[k]
    return Object.keys(out).length ? out : undefined
}

/**
 * O dano que o servidor aplicou sozinho enquanto este aparelho tinha uma edição por subir. Se a nuvem só mudou os PV de
 * monstros (e o persistente, as aflições, as condições e os prazos) desde a base, junta: a edição daqui fica e cada monstro recebe a diferença. `null` = mudou outra coisa.
 */
export function mergeCloudDamage(base: EncounterState, local: EncounterState, cloud: EncounterState): EncounterState | null {
    const bare = (s: EncounterState) => canonical({ ...s, combatants: s.combatants.map(c => c.kind === 'npc' ? { ...c, current: 0, temp: 0, persistent: [], afflictions: [], conditions: {}, durations: {}, timers: undefined } : { ...c, durations: {}, timers: undefined }) })
    if (bare(base) !== bare(cloud)) return null
    const old = new Map(base.combatants.map(c => [c.id, c]))
    const now = new Map(cloud.combatants.map(c => [c.id, c]))
    return { ...local, combatants: local.combatants.map(c => {
        const from = old.get(c.id)
        const to = now.get(c.id)
        if (!from || !to) return c
        const times = { durations: mergeKeys(from.durations, c.durations, to.durations) ?? {}, timers: mergeKeys(from.timers, c.timers, to.timers) }
        if (c.kind !== 'npc' || from.kind !== 'npc' || to.kind !== 'npc') return times.durations === c.durations && times.timers === c.timers ? c : { ...c, ...times }
        const conditions = mergeKeys(from.conditions, c.conditions, to.conditions) ?? {}
        const current = Math.max(0, Math.min(c.maxHp, c.current + to.current - from.current))
        const temp = Math.max(0, c.temp + to.temp - from.temp)
        const persistent = canonical(from.persistent ?? []) === canonical(to.persistent ?? []) ? c.persistent : mergeById(from.persistent, c.persistent, to.persistent)
        const afflictions = canonical(from.afflictions ?? []) === canonical(to.afflictions ?? []) ? c.afflictions : mergeById(from.afflictions, c.afflictions, to.afflictions)
        return current === c.current && temp === c.temp && persistent === c.persistent && afflictions === c.afflictions && conditions === c.conditions && times.durations === c.durations && times.timers === c.timers
            ? c : { ...c, current, temp, persistent, afflictions, conditions, ...times }
    }) }
}

interface Sync {
    mapId: string | null
    /** Já conferiu com a nuvem: a partir daqui as mudanças sobem. */
    ready: boolean
    /** O encontro que a nuvem tem (ou o de partida, antes da conferência). */
    lastJson: string
    timer: ReturnType<typeof setTimeout> | null
    /** O que o timer vai subir, e para qual mapa — a página pode trocar de mapa no meio. */
    pending: { mapId: string | null; state: EncounterState } | null
    inFlight: boolean
    /** Aviso de outro aparelho que chegou com uma subida em andamento. */
    noticeAt: number
    reconciling: boolean
    again: boolean
}

export function useEncounterCloud(
    mapId: string | null,
    state: EncounterState,
    dispatch: Dispatch<EncounterAction>,
    /** A nuvem venceu um encontro daqui que tinha mudanças: quem chama oferece o "Desfazer". */
    onReplaced: (previous: EncounterState, mapId: string | null) => void,
): EncounterCloud {
    const [status, setStatus] = useState<CloudStatus>('local')
    const stateRef = useRef(state)
    stateRef.current = state
    const replacedRef = useRef(onReplaced)
    replacedRef.current = onReplaced
    // `push` precisa reconferir quando outro aparelho gravou no meio, e `reconcile` chama `push`.
    const reconcileRef = useRef<(target: string | null) => Promise<void>>(async () => {})
    const sync = useRef<Sync>({
        mapId, ready: false, lastJson: JSON.stringify(state), timer: null, pending: null,
        inFlight: false, noticeAt: 0, reconciling: false, again: false,
    })

    const push = useCallback(async (target: string | null, snapshot: EncounterState) => {
        const s = sync.current
        const json = JSON.stringify(snapshot)
        s.inFlight = true
        if (s.mapId === target) setStatus('saving')
        const updatedAt = await pushCloudEncounter(target, snapshot, loadEncounterSync(target).cloudAt)
        s.inFlight = false
        if (updatedAt === 'conflict') {
            // Outro aparelho gravou sobre a versão que vimos: nada foi sobrescrito. A releitura baixa a dele e
            // oferece o "Desfazer" com a daqui (continua marcada como mexida).
            if (s.mapId === target) void reconcileRef.current(target)
            return
        }
        if (updatedAt === null) {
            // Continua marcado como mexido: sobe na próxima mudança ou reconexão.
            if (s.mapId === target) setStatus('offline')
            return
        }
        const current = s.mapId === target ? JSON.stringify(stateRef.current) : json
        // A marca "igual à nuvem" só vale junto do encontro que ela descreve: a página grava o
        // `localStorage` com 300 ms de junção, e um recarregar no meio deixaria os dois desencontrados.
        if (current === json) saveEncounter(snapshot, target)
        saveEncounterSync(target, { cloudAt: updatedAt, dirty: current !== json })
        if (s.mapId !== target) return
        s.lastJson = json
        s.ready = true
        setStatus(current === json ? 'saved' : 'saving')
        // Outro aparelho gravou depois de nós: o dele é o mais novo.
        if (s.noticeAt > updatedAt) {
            s.noticeAt = 0
            void reconcileRef.current(target)
        }
    }, [])

    const flush = useCallback(() => {
        const s = sync.current
        if (!s.timer || !s.pending) return
        clearTimeout(s.timer)
        s.timer = null
        const { mapId: target, state: snapshot } = s.pending
        s.pending = null
        void push(target, snapshot)
    }, [push])

    const adopt = useCallback((target: string | null, next: EncounterState, updatedAt: number) => {
        const s = sync.current
        s.lastJson = JSON.stringify(next)
        s.ready = true
        saveEncounter(next, target)
        saveEncounterSync(target, { cloudAt: updatedAt, dirty: false })
        dispatch({ type: 'hydrate', state: next })
        setStatus('saved')
    }, [dispatch])

    const reconcile = useCallback(async (target: string | null): Promise<void> => {
        const s = sync.current
        if (s.reconciling) { s.again = true; return }
        s.reconciling = true
        try {
            const cloud = await fetchCloudEncounter(target)
            if (s.mapId !== target) return
            if (cloud === undefined) {
                if (!s.ready) setStatus('local')
                return
            }
            // Mudança daqui esperando para subir vence: ela sobe logo depois e é a mais nova.
            if (s.timer || s.inFlight) return
            const meta = loadEncounterSync(target)
            const local = stateRef.current
            const localJson = JSON.stringify(local)
            const dirty = meta.dirty || localJson !== s.lastJson
            if (cloud === null || cloud.updatedAt === meta.cloudAt) {
                // Nuvem vazia (encontro nunca subiu, ou a limpeza de 180 dias o levou) recebe o daqui.
                if (cloud === null ? !isEmpty(local) : dirty) {
                    await push(target, local)
                } else {
                    s.lastJson = localJson
                    s.ready = true
                    saveEncounter(local, target)
                    saveEncounterSync(target, { cloudAt: cloud?.updatedAt ?? 0, dirty: false })
                    setStatus('saved')
                }
                return
            }
            const next = sanitizeEncounter(cloud.state)
            const merged = s.ready && dirty ? mergeCloudDamage(sanitizeEncounter(JSON.parse(s.lastJson)), local, next) : null
            if (merged) {
                // A nuvem vira a base; a edição daqui, já com o dano, sobe pelo efeito de sempre.
                s.lastJson = JSON.stringify(next)
                saveEncounterSync(target, { cloudAt: cloud.updatedAt, dirty: true })
                if (JSON.stringify(merged) === localJson) await push(target, local)
                else dispatch({ type: 'hydrate', state: merged })
                return
            }
            if (dirty && !isEmpty(local) && canonical(local) !== canonical(next)) replacedRef.current(local, target)
            adopt(target, next, cloud.updatedAt)
        } finally {
            s.reconciling = false
            if (s.again) {
                s.again = false
                void reconcile(s.mapId)
            }
        }
    }, [adopt, push, dispatch])
    reconcileRef.current = reconcile

    // Trocou de mapa (ou abriu a página): sobe o que ficou pendente do anterior e
    // confere o novo com a nuvem.
    useEffect(() => {
        const s = sync.current
        s.mapId = mapId
        s.ready = false
        s.lastJson = JSON.stringify(stateRef.current)
        void reconcile(mapId)
        return () => flush()
    }, [mapId, reconcile, flush])

    // Cada mudança daqui: marca como mexido (para valer depois de um recarregar)
    // e, já conferido, sobe com junção.
    useEffect(() => {
        const s = sync.current
        if (s.mapId !== mapId) return
        const json = JSON.stringify(state)
        if (json === s.lastJson) return
        const meta = loadEncounterSync(mapId)
        if (!meta.dirty) saveEncounterSync(mapId, { ...meta, dirty: true })
        if (!s.ready) return
        if (s.timer) clearTimeout(s.timer)
        s.pending = { mapId, state }
        setStatus('saving')
        s.timer = setTimeout(() => {
            s.timer = null
            const pending = s.pending
            s.pending = null
            if (pending) void push(pending.mapId, pending.state)
        }, PUSH_DELAY)
    }, [state, mapId, push])

    // O aviso de outro aparelho, e a releitura a cada (re)conexão.
    useEffect(() => listenEncounters((notice) => {
        const s = sync.current
        if (notice.map !== s.mapId) return
        // Sem olhar o autor: a mesma conta pode estar em outra aba. O eco daqui já tem o `cloudAt` da subida.
        if (notice.updatedAt <= loadEncounterSync(s.mapId).cloudAt) return
        if (s.inFlight) { s.noticeAt = Math.max(s.noticeAt, notice.updatedAt); return }
        void reconcile(s.mapId)
    }, (live) => {
        if (live) void reconcile(sync.current.mapId)
    }), [reconcile])

    // Aba escondida (fechar, trocar de app no tablet): não espera a junção.
    useEffect(() => {
        const onHide = () => { if (document.visibilityState === 'hidden') flush() }
        document.addEventListener('visibilitychange', onHide)
        return () => document.removeEventListener('visibilitychange', onHide)
    }, [flush])

    const settle = useCallback(async (): Promise<boolean> => {
        const s = sync.current
        flush()
        for (let i = 0; i < 80 && (s.inFlight || s.reconciling); i++) await new Promise((r) => setTimeout(r, 100))
        return s.ready && !s.inFlight && !s.timer && !s.reconciling
            && JSON.stringify(stateRef.current) === s.lastJson && !loadEncounterSync(s.mapId).dirty
    }, [flush])
    const reload = useCallback(() => reconcile(sync.current.mapId), [reconcile])

    return useMemo(() => ({ status, settle, reload }), [status, settle, reload])
}
