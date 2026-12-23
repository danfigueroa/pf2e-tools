import { formatValue, type ScaledComponent } from './heightening'

/**
 * Parcelas que ferem o alvo NO LANÇAMENTO, pelo id do `spell-scaling.js` (a ordem do número no texto em inglês).
 * Conferidas na AON uma a uma. As outras são de Sustentar, da poça que fica, do crítico, de outra versão da magia ou só
 * de certo alvo (profano, celestial): somadas por padrão, iriam para os PV pelo automático. Ficam no diálogo, desligadas.
 * Objeto = por número de ações.
 */
export const CAST_PARTS: Record<string, number[] | Record<number, number[]>> = {
    // Depois do lançamento: Sustentar, terminar o turno na área, próximo Golpe, dissipar.
    'animated assault': [0], 'bramble bush': [0], 'coral eruption': [0], 'disintegrating puddle': [0],
    'draw the lightning': [0], 'fire ray': [0], 'hot air': [0], 'ice storm': [0, 1], 'murderous vine': [0, 1],
    'planar collision': [0, 1], 'rend magic': [0], 'sanguine mist': [0], "vindicator's mark": [0],
    'voracious gestalt': [0], 'winter bolt': [0],
    // Outro teste, outra vítima ou número que não é dano da magia.
    "deity's strike": [0], 'frog tongue': [0], 'horizon thunder sphere': [0], heartbolt: [0], 'inner radiance torrent': [0],
    mutilate: [1], 'psychic outburst': [0], 'weapon tide': [0],
    // O texto dá o crítico primeiro; o diálogo já dobra o do sucesso.
    'briny bolt': [1], 'hydraulic push': [1],
    // O extra é só contra quem tem o traço.
    'chilling darkness': [0], 'holy cascade': [0], 'holy light': [0], 'moonlight ray': [0], 'silver spear': [0],
    // Maior só contra quem conjura magia divina.
    'crisis of faith': [0],
    // O 50 é o dano que quebra a rocha; o 3d6 do calor não depende da salvaguarda.
    'volcanic eruption': [0],
    // Sorteio ou escolha: o jogador troca o chip.
    'chromatic ray': [0], 'comet charge': [0], 'elemental breath': [0], 'telekinetic rend': [0],
    // Duas parcelas simultâneas com a mesma fórmula.
    'divine armageddon': [0, 1], "earth's bile": [0, 1], 'feral shades': [0, 1], 'frigid flurry': [0, 1],
    'hellfire plume': [0, 1], 'live wire': [0, 1], 'magnetic acceleration': [0, 1], 'warshard shot': [0, 1],
    // Chuva, terremoto, vento frio, raio, tsunami e fogo; a 4 é só para quem voa.
    cataclysm: [0, 1, 2, 3, 5, 6],
    'force rain': { 1: [0], 2: [1], 3: [2] },
    'plasma whirl': { 1: [0, 1], 2: [2, 3], 3: [4, 5] },
    'rip the spirit': { 1: [0], 2: [1], 3: [0] },
    'soul cutter': { 1: [0], 2: [1], 3: [2] },
}

/**
 * Dano ligado ao abrir. Fora da tabela: o que não é persistente nem incerto, e de componentes com a mesma fórmula só o
 * primeiro (costumam ser ALTERNATIVAS: Gouging Claw, cortante OU perfurante). O persistente em magia costuma ser de um
 * grau só (o 5d4 da Ignition é do sucesso crítico), e a prosa diz qual.
 */
export function defaultParts(name: string, list: ScaledComponent[], actions?: number | null): Set<number> {
    const entry = CAST_PARTS[name.trim().toLowerCase().replace(/’/g, "'")]
    const ids = Array.isArray(entry) ? entry : entry?.[actions ?? Math.min(...Object.keys(entry).map(Number))]
    // Dano trocado (Amp, variante) tem outros ids: vale a regra geral.
    if (ids?.every(id => list.some(c => c.id === id))) return new Set(ids.filter(id => !list.find(c => c.id === id)!.uncertain))
    const on = new Set<number>()
    const formulas = new Set<string>()
    for (const c of list) {
        if (c.uncertain || c.persistent) continue
        const f = formatValue(c.value)
        if (formulas.has(f)) continue
        formulas.add(f)
        on.add(c.id)
    }
    return on
}

/** Force Rain de 3 ações (Impossible Magic pg. 139): 20 de força sem salvaguarda, embora a linha Defense diga Reflexos básico. */
export const skipsSave = (name: string, actions: number | null): boolean => name.trim().toLowerCase() === 'force rain' && actions === 3

/** O dano do lançamento muda com o número de ações (Force Rain, Soul Cutter)? */
export const partsByActions = (name: string): boolean => {
    const entry = CAST_PARTS[name.trim().toLowerCase()]
    return !!entry && !Array.isArray(entry)
}
