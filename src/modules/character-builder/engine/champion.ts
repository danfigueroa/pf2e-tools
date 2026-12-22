// Regras do Champion que o catálogo não estrutura (Player Core 2 pp. 86–99 e 177).
import { tr } from '../../../i18n'

/** Blessed Shield (pg. 86): runa reinforcing mínima, menor (7º), moderada (10º), maior (13º), superior (16º) e suprema (19º). */
export const BLESSED_SHIELD_LEVELS = [1, 7, 10, 13, 16, 19]

/** Marca do escudo que já tinha a runa (ou é sturdy) do nível: "the shield's Hardness instead increases by 1". */
export const BLESSED_HARDNESS = 'Blessed Shield (+1 Hardness)'

/** O que o talento muda e o Criador não guarda, pela id da AON. */
export const FEAT_NOTES: Record<string, string> = {
    'feat-5923': tr('Auspicious Mount: a especialização auspice (Player Core 2 pg. 98) não está na lista; se for ela, deixe a vaga da especialização vazia e anote os efeitos da descrição.',
        'Auspicious Mount: the auspice specialization (Player Core 2 pg. 98) is not in the list; if you want it, leave the specialization empty and note its effects from the description.'),
}
