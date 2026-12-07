import { tr } from '../../../i18n';
import type { SkillKey } from '../engine/types';

/* i18n-ignore-file: nomes de ação da AON (canônicos; a tela os mostra pela descrição traduzida). */

export interface SkillAction { name: string; id: string; actions?: '1' | '2' | '3' | 'reaction' | 'free' }

/**
 * Ações de cada perícia, tiradas das páginas Remaster da AON (Player Core cap. 4, pp. 233-253): as próprias da perícia
 * e as gerais (Recall Knowledge, Decipher Writing, Identify Magic, Learn a Spell, Earn Income, Subsist), separadas em
 * sem treino e treinado, como o livro. IDs de ação da AON, para a descrição traduzida.
 */
export const SKILL_ACTIONS: Record<SkillKey, { untrained: SkillAction[]; trained: SkillAction[] }> = {
    acrobatics: { untrained: [{ name: 'Balance', id: 'action-2369', actions: '1' }, { name: 'Tumble Through', id: 'action-2370', actions: '1' }], trained: [{ name: 'Maneuver in Flight', id: 'action-2371', actions: '1' }, { name: 'Squeeze', id: 'action-2372' }] },
    arcana: { untrained: [{ name: 'Recall Knowledge', id: 'action-2367', actions: '1' }], trained: [{ name: 'Decipher Writing', id: 'action-2363' }, { name: 'Identify Magic', id: 'action-2365' }, { name: 'Learn a Spell', id: 'action-2366' }, { name: 'Borrow an Arcane Spell', id: 'action-2373' }] },
    athletics: { untrained: [{ name: 'Climb', id: 'action-2374', actions: '1' }, { name: 'Force Open', id: 'action-2375', actions: '1' }, { name: 'Grapple', id: 'action-2376', actions: '1' }, { name: 'High Jump', id: 'action-2377', actions: '2' }, { name: 'Long Jump', id: 'action-2378', actions: '2' }, { name: 'Reposition', id: 'action-2379', actions: '1' }, { name: 'Shove', id: 'action-2380', actions: '1' }, { name: 'Swim', id: 'action-2381', actions: '1' }, { name: 'Trip', id: 'action-2382', actions: '1' }], trained: [{ name: 'Disarm', id: 'action-2383', actions: '1' }] },
    crafting: { untrained: [{ name: 'Recall Knowledge', id: 'action-2367', actions: '1' }, { name: 'Repair', id: 'action-2384' }], trained: [{ name: 'Earn Income', id: 'action-2364' }, { name: 'Craft', id: 'action-2385' }, { name: 'Identify Alchemy', id: 'action-2386' }] },
    deception: { untrained: [{ name: 'Create a Diversion', id: 'action-2387', actions: '1' }, { name: 'Impersonate', id: 'action-2388' }, { name: 'Lie', id: 'action-2389' }], trained: [{ name: 'Feint', id: 'action-2390', actions: '1' }] },
    diplomacy: { untrained: [{ name: 'Gather Information', id: 'action-2391' }, { name: 'Make an Impression', id: 'action-2392' }, { name: 'Request', id: 'action-2393', actions: '1' }], trained: [] },
    intimidation: { untrained: [{ name: 'Coerce', id: 'action-2394' }, { name: 'Demoralize', id: 'action-2395', actions: '1' }], trained: [] },
    medicine: { untrained: [{ name: 'Recall Knowledge', id: 'action-2367', actions: '1' }, { name: 'Administer First Aid', id: 'action-2396', actions: '2' }], trained: [{ name: 'Treat Disease', id: 'action-2397' }, { name: 'Treat Poison', id: 'action-2398', actions: '1' }, { name: 'Treat Wounds', id: 'action-2399' }] },
    nature: { untrained: [{ name: 'Recall Knowledge', id: 'action-2367', actions: '1' }, { name: 'Command an Animal', id: 'action-2400', actions: '1' }], trained: [{ name: 'Identify Magic', id: 'action-2365' }, { name: 'Learn a Spell', id: 'action-2366' }] },
    occultism: { untrained: [{ name: 'Recall Knowledge', id: 'action-2367', actions: '1' }], trained: [{ name: 'Decipher Writing', id: 'action-2363' }, { name: 'Identify Magic', id: 'action-2365' }, { name: 'Learn a Spell', id: 'action-2366' }] },
    performance: { untrained: [{ name: 'Perform', id: 'action-2401', actions: '1' }], trained: [{ name: 'Earn Income', id: 'action-2364' }] },
    religion: { untrained: [{ name: 'Recall Knowledge', id: 'action-2367', actions: '1' }], trained: [{ name: 'Decipher Writing', id: 'action-2363' }, { name: 'Identify Magic', id: 'action-2365' }, { name: 'Learn a Spell', id: 'action-2366' }] },
    society: { untrained: [{ name: 'Recall Knowledge', id: 'action-2367', actions: '1' }, { name: 'Subsist', id: 'action-2368' }], trained: [{ name: 'Decipher Writing', id: 'action-2363' }, { name: 'Create Forgery', id: 'action-2402' }] },
    stealth: { untrained: [{ name: 'Conceal an Object', id: 'action-2403', actions: '1' }, { name: 'Hide', id: 'action-2404', actions: '1' }, { name: 'Sneak', id: 'action-2405', actions: '1' }], trained: [] },
    survival: { untrained: [{ name: 'Subsist', id: 'action-2368' }, { name: 'Sense Direction', id: 'action-2406' }], trained: [{ name: 'Cover Tracks', id: 'action-2407' }, { name: 'Track', id: 'action-2408' }] },
    thievery: { untrained: [{ name: 'Palm an Object', id: 'action-2409', actions: '1' }, { name: 'Steal', id: 'action-2410', actions: '1' }], trained: [{ name: 'Disable a Device', id: 'action-2411', actions: '2' }, { name: 'Pick a Lock', id: 'action-2412', actions: '2' }] },
};

export const LORE_ACTIONS: { untrained: SkillAction[]; trained: SkillAction[] } = { untrained: [{ name: 'Recall Knowledge', id: 'action-2367', actions: '1' }], trained: [{ name: 'Earn Income', id: 'action-2364' }] };

/** A página da perícia na AON (Remaster) e uma frase do que ela cobre. */
export const SKILL_INTRO: Record<SkillKey, { id: string; text: string }> = {
    acrobatics: { id: 'skill-34', text: tr("Coordenação e equilíbrio. Também serve para Escapar no lugar do ataque desarmado, e para Amortecer a Queda e Agarrar uma Borda no lugar de Reflexos.", "Coordination and grace. You can also use it to Escape instead of your unarmed attack modifier, and for Arrest a Fall and Grab an Edge instead of Reflex.") },
    arcana: { id: 'skill-35', text: tr("O que você sabe de magia e criaturas arcanas.", "How much you know about arcane magic and creatures.") },
    athletics: { id: 'skill-36', text: tr("Proezas físicas: mover-se pelo ambiente (escalar, saltar, nadar) e controlar o movimento do inimigo em combate (agarrar, empurrar, derrubar, desarmar). Também serve para Escapar.", "Deeds of physical prowess: moving through the environment (Climb, Jump, Swim) and controlling a foe's movement in combat (Grapple, Shove, Trip, Disarm). You can also use it to Escape.") },
    crafting: { id: 'skill-37', text: tr("Criar e consertar itens.", "Create and repair items.") },
    deception: { id: 'skill-38', text: tr("Enganar com disfarces, mentiras e outros subterfúgios; costuma ter custo se descobrirem.", "Trick and mislead others with disguises, lies and subterfuge; it often backfires if you're found out.") },
    diplomacy: { id: 'skill-39', text: tr("Influenciar pela negociação e pela lisonja, ou descobrir informações em conversas amigáveis.", "Influence others through negotiation and flattery, or find out information through friendly chats.") },
    intimidation: { id: 'skill-40', text: tr("Dobrar os outros pela ameaça: um instrumento direto, sem sutileza.", "Bend others to your will with threats: a blunt instrument with little nuance.") },
    medicine: { id: 'skill-42', text: tr("Tratar ferimentos, doenças e venenos. Tratar Ferimentos é o que cura o grupo entre lutas.", "Patch up wounds and treat diseases and poisons. Treat Wounds is how the party heals between fights.") },
    nature: { id: 'skill-43', text: tr("O mundo natural, e comandar e treinar animais e feras mágicas.", "The natural world, and commanding and training animals and magical beasts.") },
    occultism: { id: 'skill-44', text: tr("Filosofias antigas, saberes esotéricos, misticismo e criaturas sobrenaturais.", "Ancient philosophies, esoteric lore, mysticism and supernatural creatures.") },
    performance: { id: 'skill-45', text: tr("Uma forma de apresentação, para impressionar o público ou ganhar a vida.", "A form of performance, to impress a crowd or make a living.") },
    religion: { id: 'skill-46', text: tr("Divindades, dogmas, fé e os planos das criaturas divinas; e a magia vista pelo lado religioso.", "Deities, dogma, faith and the realms of divine creatures; and magic seen with a religious slant.") },
    society: { id: 'skill-47', text: tr("As pessoas e os sistemas que fazem a civilização funcionar, a história, e como se virar nas cidades.", "The people and systems that make civilization run, history, and navigating settlements.") },
    stealth: { id: 'skill-48', text: tr("Não ser percebido: passar pelos inimigos, esconder-se ou ocultar um objeto.", "Avoid detection: slip past foes, hide, or conceal an item.") },
    survival: { id: 'skill-49', text: tr("Viver na natureza, achar comida e abrigo; com treino, rastrear e esconder o rastro.", "Live in the wilderness, forage and build shelter; with training, track and hide your trail.") },
    thievery: { id: 'skill-50', text: tr("O conjunto de habilidades de ladrões: bater carteira, furtar, desarmar armadilhas e abrir fechaduras.", "The skills favored by thieves: palming and stealing objects, disabling devices and picking locks.") },
};

const a = (name: string, n: number, actions: SkillAction['actions']): SkillAction => ({ name, id: `action-${n}`, actions });

/** Ações básicas que qualquer personagem tem (Player Core pp. 416-418), IDs Remaster da AON. */
export const BASIC_ACTIONS: SkillAction[] = [
    a('Strike', 2306, '1'), a('Stride', 2305, '1'), a('Step', 2304, '1'), a('Interact', 2297, '1'), a('Seek', 2301, '1'),
    a('Sense Motive', 2302, '1'), a('Take Cover', 2307, '1'), a('Drop Prone', 2295, '1'), a('Stand', 2303, '1'), a('Crawl', 2293, '1'),
    a('Leap', 2298, '1'), a('Escape', 2296, '1'), a('Ready', 2299, '2'), a('Aid', 2292, 'reaction'), a('Delay', 2294, 'free'), a('Release', 2300, 'free'),
];

/** Ações básicas especiais, para quando a situação pede (Player Core pp. 418-419). */
export const SPECIALTY_ACTIONS: SkillAction[] = [
    a('Raise a Shield', 2316, '1'), a('Sustain', 2317, '1'), a('Dismiss', 2311, '1'), a('Point Out', 2315, '1'), a('Avert Gaze', 2309, '1'),
    a('Mount', 2314, '1'), a('Fly', 2312, '1'), a('Burrow', 2310, '1'), a('Arrest a Fall', 2308, 'reaction'), a('Grab an Edge', 2313, 'reaction'),
];
