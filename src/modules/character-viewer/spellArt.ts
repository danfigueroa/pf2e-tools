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

export function spellArt(name: string, ritual = false) {
    const key = ritual ? `ritual:${name}` : name
    const { sheet, index } = positions.get(key) ?? positions.get(aliases[key]) ?? { sheet: 3, index: 2 }
    const columns = sheet === 3 ? 3 : 5
    const rows = sheet >= sheets.length ? 5 : Math.ceil(sheets[sheet].length / columns)
    const row = Math.floor(index / columns)
    // Centros medidos no terceiro painel, que tem faixas de alturas diferentes.
    const y = sheet === 2 ? [10, 30, 49, 67.3, 88][row] : (row + 0.5) * 100 / rows
    return { sheet, x: (index % columns + 0.5) * 100 / columns, y, columns, rows }
}
