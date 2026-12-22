import { locale } from '../../../i18n';
import { BOUNTY_HUNTER_DEDICATION, MONSTER_HUNTER, ownedPredicate, rulesOf, slugOf } from '../engine/feats';
import { archetypeWayAction } from '../engine/gunslinger';
import { buildRulesIndex, grantedActionName } from '../engine/rulesIndex';
import { IMPLEMENT_INITIATE } from '../engine/thaumaturge';
import type { RuleEntry } from '../rules/types';
import type { SectionProps } from './types';

export interface CharacterAction {
  entry: RuleEntry;
  sources: { name: string; level: number }[];
  bountyHunter?: boolean;
  monsterHunter?: boolean;
}

const HUNT_PREY = 'action:action-2257'; // Player Core p. 154.
/**
 * Ações que o texto dá e o catálogo não liga: as das metodologias, atuais e legadas (Player Core 2 pp. 103–104), e as do On the
 * Case pela Investigator Dedication (pg. 178).
 */
const TEXT_ACTIONS: Record<string, string[]> = {
  'methodology:methodology-1': ['Quick Tincture'], 'methodology:methodology-5': ['Quick Tincture'],
  'methodology:methodology-2': ['Expeditious Inspection'], 'methodology:methodology-6': ['Expeditious Inspection'],
  'methodology:methodology-4': ['Pointed Question'], 'methodology:methodology-8': ['Pointed Question'],
  'feat:feat-6203': ['Pursue a Lead', 'Clue In'],
  // Implementos do Thaumaturge (Dark Archive Remastered pp. 36–41; Cheliax, The Infernal Inheritance pg. 200).
  'implement:implement-17': ["Amulet's Abeyance"], 'implement:implement-18': ['Ring Bell'], 'implement:implement-19': ['Drink from the Chalice'],
  'implement:implement-21': ["Mirror's Reflection"], 'implement:implement-24': ['Fling Magic'], 'implement:implement-25': ["Implement's Interruption"],
  'implement:implement-26': ['Swing the Censer'],
};
const activityTraits = /^(exploration|downtime)$/i;

export function characterActions({ state, compiled, index }: Pick<SectionProps, 'state' | 'compiled' | 'index'>, catalog: RuleEntry[]): CharacterAction[] {
  const actions = buildRulesIndex([catalog.filter((entry) => entry.type === 'action' && !entry.superseded)], []);
  const result = new Map<string, CharacterAction>();
  const add = (entry: RuleEntry | undefined, name: string, level: number) => {
    if (!entry) return;
    const key = entry.homebrew ? entry.id : entry.name.toLowerCase();
    const row = result.get(key) ?? { entry, sources: [] };
    if (!row.sources.some((s) => s.name === name && s.level === level)) row.sources.push({ name, level });
    result.set(key, row);
  };
  const origins = [state.origin.ancestry, state.origin.heritage, state.origin.background]
    .map(index.get).filter((entry): entry is RuleEntry => !!entry);
  const sources = [
    ...origins.map((entry) => ({ entry, name: entry.name, level: 1 })),
    ...compiled.classFeatures.filter((f) => f.level <= compiled.level)
      .map((f) => ({ entry: index.get(f.id), name: f.name, level: f.level, classFeature: true })),
    ...compiled.classChoices.filter((c) => c.level <= compiled.level && c.chosen)
      .map((c) => {
        const entry = index.get(c.chosen) ?? c.options.find((e) => e.id === c.chosen);
        return { entry, name: entry?.name ?? c.label, level: c.level };
      }),
    // O implemento da Thaumaturge Dedication só dá a ação com o Implement Initiate (Dark Archive Remastered pg. 49).
    ...compiled.taken.filter((t) => !t.limited || (t.entry.type === 'implement' && compiled.taken.some((x) => x.entry.id === IMPLEMENT_INITIATE))).map((t) => ({ entry: t.entry, name: t.entry.name, level: t.level })),
  ];
  const cls = index.get(state.class.id);
  // A reação da causa do Champion vem com predicado ("class:champion" ou o talento Champion's Reaction): vale quando ele
  // só fala de classe, talento e característica e o personagem os tem.
  const owned = new Set([...sources.map((s) => slugOf(s.name)), `class-${slugOf(cls?.name ?? '')}`]);
  const holds = (predicate: unknown) =>
    ownedPredicate(JSON.parse(JSON.stringify(predicate).replace(/"class:/g, '"feature:class-')), owned) === true;
  for (const source of sources) {
    const { entry, name, level } = source;
    const sourceName = 'classFeature' in source ? cls?.name ?? name : name;
    if ('classFeature' in source) {
      const action = actions.byName(name, 'action');
      // Homônimos de um livro diferente só valem quando a ação identifica a classe no próprio traço.
      if (action && (action.source.id === entry?.source.id || action.traits?.includes(cls?.name ?? ''))) add(action, sourceName, level);
    }
    if (entry && (entry.actions || entry.type === 'action' || entry.traits?.some((t) => activityTraits.test(t)))) add(entry, sourceName, level);
    for (const action of TEXT_ACTIONS[entry?.id ?? ''] ?? []) add(actions.byName(action, 'action'), sourceName, level);
    for (const rule of entry ? rulesOf(entry, compiled.level) : []) {
      const granted = grantedActionName(rule.predicate && holds(rule.predicate) ? { ...rule, predicate: undefined } : rule);
      if (granted) add(actions.byName(granted, 'action'), sourceName, level);
    }
  }

  // Slinger's Readiness e Practiced Reloads: a façanha e a recarga do caminho escolhido na Gunslinger Dedication.
  const way = compiled.taken.find((t) => t.limited && t.entry.type === 'way')?.entry.name;
  for (const t of compiled.taken) {
    const action = archetypeWayAction(t.entry.name, way);
    if (action) add(actions.byName(action, 'action'), t.entry.name, t.level);
  }

  const huntPrey = [...result.values()].find((action) => action.entry.id === HUNT_PREY);
  if (huntPrey) {
    huntPrey.bountyHunter = compiled.taken.some((t) => t.entry.id === BOUNTY_HUNTER_DEDICATION);
    huntPrey.monsterHunter = compiled.taken.some((t) => t.entry.id === MONSTER_HUNTER);
  }
  return [...result.values()].sort((a, b) => a.entry.name.localeCompare(b.entry.name, locale));
}
