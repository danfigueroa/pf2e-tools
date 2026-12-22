// Regras do Runesmith que o catálogo não estrutura (Impossible Magic pp. 43–53 e 90).

/** Dano do Runic Optimization (7º) e do Greater (15º), por grau da runa striking: 2/3/4 e 4/6/8 (pg. 43). */
export const optimizationDamage = (tier: 0 | 1 | 2, striking: number): number => (striking > 0 ? (striking + 1) * tier : 0)
