import { aliases, panels } from './spellPanels'

// Ordem física das ilustrações, da esquerda para a direita. Não ordenar por nome.
const sheets = [
    [
        'Alarm', 'Ancestral Winds', 'Banishing Touch', 'Blazing Bolt', 'Blur',
        'Breathe Fire', 'Cast into Time', 'Chain Lightning', 'Cinder Swarm', 'Clairvoyance',
        'Cleanse Affliction', 'Darkvision', 'Daze', 'Deep Breath', 'Detect Magic',
        'Dimensional Assault', 'Dispel Magic', 'Divine Wrath', 'Dream Message', 'Electric Arc',
        'Elemental Breath', 'Empty Inside', 'Enfeeble', 'Exchange Image', 'Fireball',
    ],
    [
        'Fleet Step', 'Fly', 'Forbidding Ward', 'Force Barrage', 'Force Fang',
        'Frozen Fog', 'Gouging Claw', 'Gravity Weapon', 'Guidance', 'Hand of the Apprentice',
        'Haste', 'Heal', 'Holy Light', 'Horizon Thunder Sphere', 'Howling Blizzard',
        'Hypercognition', 'Ice Storm', 'Ignition', 'Illuminate', 'Impending Doom',
        'Inner Upheaval', 'Invisibility', 'Lightning Bolt', 'Live Wire', 'Mind Probe',
    ],
    [
        'Mystic Armor', 'Needle Darts', 'Radiant Field', 'Read Omens', 'Ring of Truth',
        'Runic Impression', 'Shield', 'Shielding Strike', 'Sleep', 'Soothing Mist',
        'Stabilize', 'Summon Elemental', 'Summon Entity', 'Sure Strike', 'Telekinetic Hand',
        'Telekinetic Projectile', 'Tempest Surge', 'Terrain Transposition', 'Unfolding Wind Rush', 'Vision of Death',
        'Vital Beacon', 'Void Warp',
    ],
    ['Perfect Strike', 'Slow'],
    [
        'Scorching Ray', 'Ki Strike', 'Figment', 'Shield (Archetype)', 'Imaginary Weapon',
        'Containment', 'Banishment', '500 Toads', 'Cave Fangs', 'Vanish Weapon',
        'Frostbite (Amped)', 'Ignition (Amped)', 'Thermal Stasis', 'Entropic Wheel', 'Redistribute Potential',
    ],
]

const positions = new Map([...sheets, ...panels].flatMap((names, sheet) =>
    names.map((name, index) => [name, { sheet, index }] as const)))

// Limites internos medidos em pixels nos painéis de 900 px com células irregulares.
// A ordem é vertical (colunas) e horizontal (linhas). As bordas externas são 0 e 900.
const cuts: Record<number, [number[], number[]]> = {
    0: [[180, 360, 540, 720], [179, 360, 539, 702]],
    2: [[179, 360, 540, 720], [179, 359, 516, 694]],
    3: [[180, 360, 540, 720], [179, 359, 539, 709]],
    5: [[180, 360, 541, 721], [179, 359, 538, 702]],
    7: [[180, 360, 540, 720], [180, 360, 540, 704]],
    9: [[180, 360, 540, 720], [180, 360, 540, 706]],
    11: [[180, 360, 540, 720], [180, 360, 540, 706]],
    15: [[179, 361, 539, 719], [178, 359, 539, 706]],
    16: [[180, 360, 540, 720], [180, 360, 539, 701]],
    21: [[180, 360, 540, 720], [180, 359, 539, 707]],
    26: [[180, 360, 540, 720], [180, 360, 540, 701]],
    27: [[181, 360, 540, 719], [180, 359, 538, 700]],
    33: [[180, 361, 539, 720], [179, 359, 540, 709]],
    37: [[180, 360, 540, 720], [179, 360, 539, 705]],
    43: [[180, 360, 540, 720], [180, 359, 538, 709]],
    48: [[180, 360, 540, 720], [180, 360, 539, 707]],
    49: [[180, 360, 541, 720], [179, 360, 539, 713]],
    53: [[186, 362, 536, 717], [180, 358, 524, 693]],
    58: [[180, 360, 540, 720], [179, 360, 539, 701]],
    61: [[179, 360, 540, 720], [180, 360, 540, 701]],
    65: [[180, 360, 540, 720], [180, 360, 540, 711]],
    68: [[180, 360, 540, 720], [179, 360, 540, 702]],
}

function axis(lines: number[], i: number) {
    const start = lines[i - 1] ?? 0
    const end = lines[i] ?? 900
    return { center: (start + end) / 18, size: end - start }
}

export function spellArt(name: string, ritual = false) {
    const key = ritual ? `ritual:${name}` : name
    const { sheet, index } = positions.get(key) ?? positions.get(aliases[key]) ?? { sheet: 3, index: 2 }
    const columns = sheet === 3 ? 3 : 5
    const rows = sheet >= sheets.length ? 5 : Math.ceil(sheets[sheet].length / columns)
    const row = Math.floor(index / columns)
    const bounds = cuts[sheet - sheets.length]
    if (bounds) {
        const horizontal = axis(bounds[0], index % columns)
        const vertical = axis(bounds[1], row)
        // Recorte quadrado com uma margem para não mostrar a célula vizinha.
        const zoom = 900 / (Math.min(horizontal.size, vertical.size) - 12)
        return { sheet, x: horizontal.center, y: vertical.center, columns, rows, zoom }
    }
    // Centros medidos no terceiro painel, que tem faixas de alturas diferentes.
    const y = sheet === 2 ? [10, 30, 49, 67.3, 88][row] : (row + 0.5) * 100 / rows
    return { sheet, x: (index % columns + 0.5) * 100 / columns, y, columns, rows }
}
