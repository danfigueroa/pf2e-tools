import { Crest } from '../components/Crest';
import { useEffect, useMemo, useState } from 'react';
import { TermStrip } from '../components/TermStrip';
import { GLOSSARY } from '../components/ruleTerms';
import { Box, Button, MenuItem } from '@mui/material';
import {
  Explore, Shield, Stars, Psychology, Castle, AutoAwesome, MilitaryTech, AutoStories,
  ArrowUpwardRounded as UpIcon, CheckRounded as DoneIcon, ChevronRight as OpenIcon, WarningAmberRounded as WarnIcon,
} from '@mui/icons-material';
import { displayFont, gold, greenInk, ink, status } from '../../../theme';
import { locale, tr } from '../../../i18n';
import { ContentPicker } from '../components/ContentPicker';
import { SUBCLASS_DEDICATIONS } from '../engine/classArchetypes';
import { featKindLabel, fitsSlot, fitsSlotTraits, offeredInSlot, type FeatSlot } from '../engine/slots';
import { SKILL_LABEL } from '../engine/skills';
import { FeatureChoiceField } from '../components/FeatureChoiceField';
import { loadRuleList } from '../rules/loader';
import { opensClassFeat, type ChildSlot } from '../engine/feats';
import { featLevel, SPELLCASTING_DEDICATIONS } from '../engine/rogue';
import { pickFeature } from '../engine/inventor';
import { lessonFits } from '../engine/witch';
import { fitsTactic } from '../engine/commander';
import { grantInventoryKey, itemMatches } from '../engine/itemPredicate';
import type { Compiled } from '../engine/types';
import type { RuleEntry } from '../rules/types';
import { ruleListSlug } from '../engine/catalog';
import { pickerEditions } from '../remaster';
import { WEAPON_GROUPS } from '../components/itemFacets';
import { Folio, FolioSelect, ChildRow, ContentBadge, LevelDisc, PendCount, Pill, RibbonCell, SlotCard, type RibbonLook } from '../components/ui';
import { RuleDialog, type Reading } from '../components/RuleDialog';
import { descriptionRequest, featureRequest } from '../components/descriptionRequest';
import { cardSx, goldButtonSx, tint } from '../components/uiTokens';
import type { DiffRow } from '../components/levelDiff';
import { progressionOf, xpPlan } from '../engine/levelup';
import { setChoice, setFeatChoice, type SectionProps } from './types';
import { skillRefLabel } from '../components/skillMath';
import type { BuilderTab } from '../tabs';

const SAVES = [
  { value: 'fortitude', label: tr('Fortitude', 'Fortitude') },
  { value: 'reflex', label: tr('Reflexos', 'Reflex') },
  { value: 'will', label: tr('Vontade', 'Will') },
];

/**
 * Elemento da linhagem Elemental e tipo de gênio da Genie, pelo nome da AON (o Foundry chama o djinni de jaathoom, o
 * shaitan de jabali, o efreeti de ifrit e o marid de faydhaan).
 */
const NAMED_OPTIONS: Record<string, string> = {
  ...SKILL_LABEL,
  air: tr('Ar', 'Air'), earth: tr('Terra', 'Earth'), fire: tr('Fogo', 'Fire'), metal: tr('Metal', 'Metal'), water: tr('Água', 'Water'), wood: tr('Madeira', 'Wood'),
  jaathoom: 'Djinni', jabali: 'Shaitan', ifrit: 'Efreeti', faydhaan: 'Marid', janni: 'Janni', // i18n-ok
};
/** Exemplar da linhagem Draconic sem dragão próprio: o da tradição (Player Core 2 pg. 150). */
const EXEMPLARS: Record<string, string> = { arcane: tr('Arcano', 'Arcane'), divine: tr('Divino', 'Divine'), occult: tr('Oculto', 'Occult'), primal: tr('Primal', 'Primal') };

/** Nome da vaga: a da característica que a abre (Combat Flexibility, Stylish Tricks) ou o tipo do talento. */
const slotTitle = (slot: FeatSlot): string => (slot.maxLevel ? `${slot.label} (≤ ${slot.maxLevel})`
  : slot.mentalSkill ? slot.label : slot.skills ? `${featKindLabel(slot.kind)} · ${slot.label} (${slot.skills.map((s) => skillRefLabel(`skill:${s}`)).join(tr(' ou ', ' or '))})` : featKindLabel(slot.kind));
/** Rótulo de opção de ChoiceSet: o Foundry manda chave de tradução ("PF2E.SavesWill"); o valor é mais legível. */
function optionLabel(o: { value: string; label: string }): string {
  if (NAMED_OPTIONS[o.value] && (o.label === o.value || o.label.startsWith('PF2E.'))) return NAMED_OPTIONS[o.value];
  if (o.label === 'PF2E.TraitArcane') return tr('Arcana', 'Arcane');
  if (o.label === 'PF2E.TraitDivine') return tr('Divina', 'Divine');
  // Valor sem rótulo (perícia, dragão): só o nome com maiúscula.
  if (o.label === o.value && /^[a-z]+$/.test(o.value)) return EXEMPLARS[o.value] ?? o.value.charAt(0).toUpperCase() + o.value.slice(1);
  if (!o.label.startsWith('PF2E.')) return o.label;
  const fromPath = /\.(fortitude|reflex|will|perception|[a-z]+)\.rank$/.exec(o.value)?.[1];
  const raw = fromPath ?? o.value.split('.').pop() ?? o.value;
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

type Picking =
  | { kind: 'feat'; slot: FeatSlot }
  | { kind: 'child'; child: ChildSlot }
  | { kind: 'classChoice'; key: string }
  | null;

export interface ProgressionProps extends SectionProps {
  feats: RuleEntry[];
  onChooseDedication: (slot: FeatSlot) => void;
  /** Slot a abrir direto (vindo de "Trocar talento" na Ficha ou de uma pendência). */
  initialSlot?: string | null;
  /** Muda a cada pedido, para reabrir o mesmo slot. */
  focusNonce?: number;
  /** O personagem um nível acima (para o cartão "próximo nível"). */
  next?: { compiled: Compiled; diff: DiffRow[] } | null;
  onLevelUp?: () => void;
  /** Abre outra aba no cartão da escolha (o aumento de perícia do nível fica em Perícias). */
  onOpen?: (tab: BuilderTab, key?: string) => void;
  /** Nome curto do personagem para o subtítulo do seletor. */
  who: string;
}

const featIcons = {
  ancestry: Explore, class: Shield, general: Stars, skill: Psychology,
  archetype: Castle, mythic: AutoAwesome, paragon: MilitaryTech,
};

const levelId = (n: number) => `plano-nivel-${n}`; // i18n-ok: id de âncora

/**
 * A trilha leva aos níveis em ordem crescente. Depois do nível atual vem a prévia do próximo nível.
 * O restante do plano fica recolhido até a pessoa pedir.
 */
export function ProgressionSection(props: ProgressionProps) {
  const { state, update, compiled, mesaRules, canEdit, index, feats, core, onChooseDedication, initialSlot, focusNonce, next, onLevelUp, onOpen, who } = props;
  const initial = initialSlot ? compiled.featSlots.find((s) => s.key === initialSlot) : undefined;
  const [picking, setPicking] = useState<Picking>(initial && canEdit ? { kind: 'feat', slot: initial } : null);
  const [reading, setReading] = useState<Reading | null>(null);
  // Com a entrada no índice, a chave é a mesma da carga do banco (`descriptionRequest`); sem ela, o id da AON basta.
  const readFeature = (f: { name: string; id?: string }) => {
    const entry = f.id ? index.get(f.id) : undefined;
    setReading({ title: f.name, request: entry ? descriptionRequest(entry) : featureRequest(f) });
  };
  const [showFuture, setShowFuture] = useState(!!initial && initial.level > compiled.level + 1);

  const takenBySlot = useMemo(() => new Map(compiled.taken.map((t) => [t.slot, t])), [compiled.taken]);
  const takenById = useMemo(() => new Map(compiled.taken.map((t) => [t.entry.id, t])), [compiled.taken]);
  const pendingLevels = useMemo(() => new Set(compiled.pending.map((p) => p.level)), [compiled.pending]);
  const dedicationLevels = useMemo(() => {
    const levels = new Map<string, number>();
    const add = (entry: RuleEntry | undefined, at: number) => {
      if (!entry?.traits?.some((t) => /^dedication$/i.test(t))) return;
      for (const name of entry.feat?.archetype ?? []) {
        const slug = ruleListSlug(name);
        levels.set(slug, Math.min(at, levels.get(slug) ?? Infinity));
      }
    };
    // A subclasse que faz o arquétipo de classe (Vindicator) vale desde o 1º nível.
    for (const { chosen } of compiled.classChoices) if (chosen && SUBCLASS_DEDICATIONS[chosen]) levels.set(ruleListSlug(SUBCLASS_DEDICATIONS[chosen].archetype), 1);
    for (const { entry, level } of compiled.taken) add(entry, level);
    for (const { key, level } of compiled.featSlots) {
      const choice = state.choices[key];
      if (choice && 'id' in choice) add(index.get(choice.id), level);
    }
    return levels;
  }, [compiled.classChoices, compiled.featSlots, compiled.taken, index, state.choices]);
  const className = index.get(state.class.id)?.name;
  const level = compiled.level;

  // Uma pendência aberta de fora (painel) que cai num slot: abre o seletor dele e rola até o nível.
  useEffect(() => {
    if (!initialSlot) return;
    const slot = compiled.featSlots.find((s) => s.key === initialSlot);
    const target = slot?.level ?? compiled.featChildren.find((c) => c.key === initialSlot)?.level ?? compiled.classChoices.find((c) => c.key === initialSlot)?.level;
    if (target && target > level + 1) setShowFuture(true);
    if (slot && canEdit) setPicking({ kind: 'feat', slot });
    if (target) requestAnimationFrame(() => document.getElementById(levelId(target))?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSlot, focusNonce]);

  // Divine Access (Oracle): as divindades não vêm no núcleo; a lista baixa quando a vaga abre.
  const [deities, setDeities] = useState<RuleEntry[] | null>(null);
  const wantsDeities = picking?.kind === 'classChoice' && compiled.classChoices.some((c) => c.key === picking.key && c.type === 'divine-access');
  useEffect(() => {
    if (!wantsDeities || deities) return;
    let alive = true;
    void loadRuleList<RuleEntry[]>('core/deities').catch(() => [] as RuleEntry[]).then((all) => { if (alive) setDeities(all.filter((e) => e.type === 'deity')); });
    return () => { alive = false; };
  }, [wantsDeities, deities]);
  const accessDeities = (domains: string[], chosen?: string) => (deities ?? []).filter((d) => d.id === chosen || !domains.length
    || [...(d.deity?.domains ?? []), ...(d.deity?.alternateDomains ?? [])].some((x) => domains.includes(x.toLowerCase())));

  /** Candidatos de um slot pelo tipo e teto de nível. */
  const candidates = (kind: FeatSlot['kind'], cap: number, filter?: ChildSlot['filter'], archetypes?: ReadonlySet<string>) => feats.filter((f) => {
    // `feats` traz também magias e itens do personagem: a magia Lay on Hands tem o traço Champion e passava por talento.
    if (f.type !== 'feat') return false;
    if (featLevel(f, compiled.prereq.has) > cap) return false;
    if (filter) {
      const traits = (f.traits ?? []).map((t) => t.toLowerCase());
      if (filter.category === 'ancestry' && !fitsSlot(f, 'ancestry', { ancestryTraits: compiled.ancestryTraits })) return false;
      // Com a classe nos traços (Basic Maneuver: "fighter feat"), quem decide é o traço, não a classe do personagem.
      if (filter.category === 'class' && !filter.traits.length && !fitsSlot(f, 'class', { className, ancestryTraits: [] })) return false;
      if (filter.category === 'general' && !traits.includes('general')) return false;
      if (filter.category === 'skill' && !traits.includes('skill')) return false;
      return filter.traits.every((t) => t.includes('{') || traits.includes(t)) && !filter.without?.some((t) => traits.includes(t));
    }
    return fitsSlot(f, kind, { className, ancestryTraits: compiled.ancestryTraits, archetypes });
  });

  const takenNote = (slotKey: string) => (e: RuleEntry) => {
    const t = takenById.get(e.id);
    return t && t.slot !== slotKey ? tr(`já no nível ${t.level}`, `already at level ${t.level}`) : undefined;
  };

  // Os talentos da outra classe não entram direto na vaga: vêm por Basic e Advanced Maneuver (Player Core pg. 219).
  const opensHint = (e: RuleEntry, at: number) => {
    const opens = e.traits?.some((t) => /^archetype$/i.test(t)) ? opensClassFeat(e, at) : null;
    if (!opens) return undefined;
    const name = opens.trait[0].toUpperCase() + opens.trait.slice(1);
    return tr(`Depois você escolhe um talento de ${name}, até o nível ${opens.maxLevel}`, `You then choose a ${name} feat, up to level ${opens.maxLevel}`);
  };

  const pickFeat = (slotKey: string, id: string) => {
    const entry = feats.find((f) => f.id === id);
    setFeatChoice(update, slotKey, id, entry ?? index.get(id));
  };

  /** A ikon ou a Verdant Weapon dão o item: a escolha e a linha do inventário (ganha) andam juntas. */
  const pickGrantedItem = (key: string, id: string) => update((s) => {
    const invKey = grantInventoryKey(key);
    const current = s.inventory.find((i) => i.key === invKey);
    const inventory = current
      ? s.inventory.map((i) => (i.key === invKey ? { ...i, item: id, customName: undefined, custom: undefined } : i))
      : [...s.inventory, { key: invKey, item: id, qty: 1, acquired: 'given' as const }];
    return { ...s, choices: { ...s.choices, [key]: { id } }, inventory };
  });

  const subtitle = (lvl: number) => tr(`Nível ${lvl} · ${who}`, `Level ${lvl} · ${who}`);
  const picker = (() => {
    if (!picking) return null;
    if (picking.kind === 'feat') {
      const { slot } = picking;
      const raw = state.choices[slot.key];
      const value = raw && 'id' in raw ? raw.id : undefined;
      const cap = slot.maxLevel ?? slot.level;
      const adopted = (a: string) => (dedicationLevels.get(ruleListSlug(a)) ?? Infinity) <= slot.level;
      // Talento de outra classe que a página do arquétipo lista: cabe na vaga de classe de quem já tem a dedicação.
      const listed = new Set(feats.flatMap((e) => e.feat?.archetype ?? []).filter(adopted).map((a) => a.toLowerCase()));
      const entries = candidates(slot.kind, cap, undefined, listed).filter((e) => fitsSlotTraits(e, slot)).filter((e) => e.id === value || e.id === slot.requiredFeat || e.homebrew || offeredInSlot(e, slot.kind, adopted));
      const saved = index.get(value);
      if (saved && !entries.some((e) => e.id === saved.id)) entries.push(saved);
      const canBrowse = !slot.requiredFeat && !slot.trait && (slot.kind === 'class' || slot.kind === 'archetype') && core.archetypes.some((a) => (a.level ?? Infinity) <= cap);
      return (
        <ContentPicker open title={`${slotTitle(slot)} — ${tr(`nível ${slot.level}`, `level ${slot.level}`)}`}
          subtitle={subtitle(slot.level)} entries={entries}
          value={value} onPick={(id) => pickFeat(slot.key, id)} onClose={() => setPicking(null)}
          mesaRules={mesaRules} prereq={(e) => compiled.featEligibility(slot.key, slot.level, e)} note={takenNote(slot.key)} hint={(e) => opensHint(e, slot.level)}
          browseAction={canBrowse ? { label: tr('Buscar dedicação', 'Browse dedications'), onClick: () => { setPicking(null); onChooseDedication(slot); } } : undefined}
          emptyText={canBrowse ? tr('Busque uma dedicação para começar um arquétipo nesta vaga.', 'Browse dedications to start an archetype in this slot.') : undefined} />
      );
    }
    if (picking.kind === 'child' && picking.child.kind === 'item' && picking.child.itemFilter) {
      const { child } = picking;
      const filter = child.itemFilter!;
      const entries = pickerEditions(feats.filter((e) => e.item && itemMatches(e, filter)), mesaRules);
      const saved = child.chosen ? index.get(child.chosen) : undefined;
      if (saved && !entries.some((e) => e.id === saved.id)) entries.push(saved);
      return (
        <ContentPicker open title={child.label} subtitle={subtitle(child.level)} entries={entries} value={child.chosen}
          onPick={(id) => (child.grants ? pickGrantedItem(child.key, id) : setChoice(update, child.key, { id }))} onClose={() => setPicking(null)} mesaRules={mesaRules}
          emptyText={tr('Abrindo a lista de itens…', 'Loading the item list…')} />
      );
    }
    if (picking.kind === 'child') {
      const { child } = picking;
      // Opção de classe (escola, ordem, musa…) vem das características de classe, não da lista de talentos.
      const optionType = child.filter?.optionType;
      const entries = optionType ? pickerEditions(core.classFeatures.filter((e) => e.type === optionType && fitsTactic(child.filter, e.id) && !(child.filter?.ownClassOnly && SUBCLASS_DEDICATIONS[e.id])), mesaRules)
          // Depois das edições: filtrar antes deixaria passar a lição legada da que saiu.
          .filter((e) => lessonFits(e, child.filter?.maxLevel))
        // Eldritch Trickster: a dedicação vem "even though you don't meet its level prerequisite"; elas chegam por `references`, fora de `feats`.
        : child.filter?.spellcastingDedication ? pickerEditions(Object.values(SPELLCASTING_DEDICATIONS).flatMap((id) => index.get(id) ?? []), mesaRules)
        : candidates('general', child.filter?.maxLevel ?? child.level, child.filter);
      return (
        <ContentPicker open title={child.label} subtitle={subtitle(child.level)} entries={entries} value={child.chosen}
          onPick={(id) => setFeatChoice(update, child.key, id, child.filter?.spellcastingDedication ? index.get(id) : undefined)} onClose={() => setPicking(null)} mesaRules={mesaRules}
          prereq={(e) => compiled.featEligibility(child.key, child.level, e)} note={takenNote(child.key)} />
      );
    }
    const slot = compiled.classChoices.find((c) => c.key === picking.key);
    if (!slot) return null;
    return (
      <ContentPicker open title={slot.label} subtitle={subtitle(slot.level)} entries={slot.type === 'divine-access' ? accessDeities(slot.domains ?? [], slot.chosen) : slot.options} value={slot.chosen}
        emptyText={slot.type === 'divine-access' ? (deities ? tr('Nenhuma divindade concede um domínio do seu mistério.', 'No deity grants one of your mystery’s domains.') : tr('Abrindo as divindades…', 'Loading deities…')) : undefined}
        onPick={(id) => setChoice(update, slot.key, { id })} onClose={() => setPicking(null)} mesaRules={mesaRules} />
    );
  })();

  const chevron = <OpenIcon fontSize="small" sx={{ color: ink.secondary }} />;

  const childRow = (child: ChildSlot) => {
    if (child.kind === 'feat' || child.kind === 'item') {
      const chosen = child.chosen ? index.get(child.chosen)?.name ?? child.chosen : undefined;
      return (
        <ChildRow key={child.key} slotKey={child.key}>
          <Folio compact icon={child.kind === 'item' ? <Shield /> : <Stars />} label={child.label} name={chosen ?? tr('Escolher', 'Choose')} todo={!chosen}
            trailing={chosen ? chevron : <PendCount n={1} />} onClick={canEdit ? () => setPicking({ kind: 'child', child }) : undefined} />
        </ChildRow>
      );
    }
    // A opção é um valor (perícia, tipo, elemento): o que ela significa está no texto do talento que pede a escolha.
    const parent = compiled.taken.find((t) => t.slot === child.parent)?.entry;
    return (
      <ChildRow key={child.key} slotKey={child.key}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          <FolioSelect icon={<Stars />} compact label={child.label} value={child.chosen ?? ''} disabled={!canEdit}
            error={!child.chosen} onChange={(e) => setChoice(update, child.key, e.target.value ? { value: e.target.value } : null)}>
            <MenuItem value="">{tr('Escolher…', 'Choose…')}</MenuItem>
            {(child.options ?? []).map((o) => <MenuItem key={o.value} value={o.value}>{child.weaponGroups ? WEAPON_GROUPS[o.value] ?? o.label : optionLabel(o)}</MenuItem>)}
          </FolioSelect>
          {parent && (
            <Button size="small" startIcon={<AutoStories />} sx={{ alignSelf: 'flex-start', textAlign: 'left', overflowWrap: 'anywhere' }} onClick={() => setReading({ title: parent.name, request: descriptionRequest(parent) })}>
              {tr(`O que cada opção faz: ler ${parent.name}`, `What each option does: read ${parent.name}`)}
            </Button>
          )}
        </Box>
      </ChildRow>
    );
  };

  /** Os cartões de um nível (slots, escolhas de classe e as características automáticas). */
  const levelBody = (lvl: number) => {
    const planned = lvl > level;
    const features = compiled.classFeatures.filter((f) => f.level === lvl);
    const slots = compiled.featSlots.filter((s) => s.level === lvl);
    const classChoices = compiled.classChoices.filter((c) => c.level === lvl);
    const featureChoices = compiled.featureChoices.filter((c) => c.level === lvl);
    const saveChoices = compiled.saveChoices.filter((c) => c.level === lvl);
    const groupChoices = compiled.groupChoices.filter((c) => c.level === lvl);
    const children = compiled.featChildren.filter((c) => c.level === lvl);
    // Aumentos e treinos de perícia do nível (os do 1º são da criação): a escolha fica em Perícias, o cartão leva até lá.
    const skillSlots = lvl > 1 ? compiled.skillSlots.filter((s) => s.level === lvl && s.count > 0) : [];
    if (!features.length && !slots.length && !classChoices.length && !featureChoices.length && !saveChoices.length && !groupChoices.length && !children.length && !skillSlots.length) return null;
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', lg: 'repeat(2, minmax(0, 1fr))' }, gap: 1 }}>
          {classChoices.map((c) => {
            const name = c.chosen ? c.options.find((o) => o.id === c.chosen)?.name ?? index.get(c.chosen)?.name : undefined;
            return (
              <SlotCard key={c.key} slotKey={c.key} emblem={<Crest active={!!name}><Shield /></Crest>} kicker={c.label} name={name ?? (planned ? tr('Planejado', 'Planned') : tr('Escolher', 'Choose'))}
                look={c.fixed ? 'auto' : name ? 'filled' : planned ? 'plan' : 'todo'}
                trailing={c.fixed ? <ContentBadge kind="trait">{tr('concedida', 'granted')}</ContentBadge> : !name && !planned ? <PendCount n={1} /> : chevron}
                onClick={canEdit && !c.fixed ? () => setPicking({ kind: 'classChoice', key: c.key }) : undefined} />
            );
          })}
          {slots.map((slot) => {
            const taken = takenBySlot.get(slot.key);
            const raw = state.choices[slot.key];
            const name = taken?.entry.name ?? (raw && 'id' in raw ? index.get(raw.id)?.name ?? raw.id : undefined);
            const bad = taken && taken.prereq.result !== 'ok';
            // Talento da própria classe que algum arquétipo também lista (Crossbow Ace no Archer) não leva o nome dele.
            const listedBy = taken?.entry.feat?.archetype ?? [];
            const archetype = listedBy.find((a) => dedicationLevels.has(ruleListSlug(a))) ?? (taken?.entry.traits?.some((t) => /^archetype$/i.test(t)) ? listedBy[0] : undefined);
            const Icon = featIcons[slot.kind];
            const kicker = slotTitle(slot);
            const why = bad ? (
              <><WarnIcon sx={{ fontSize: 14, color: status.warning }} />
                {taken!.prereq.result === 'fail'
                  ? taken!.prereq.parts.filter((p) => p.result === 'fail').map((p) => p.reason ?? p.text).join('; ') || tr('pré-requisito não cumprido', 'prerequisite not met')
                  : tr('confira o pré-requisito', 'check the prerequisite')}</>
            ) : undefined;
            return (
              <SlotCard key={slot.key} slotKey={slot.key} kicker={kicker} why={why}
                emblem={<Crest active={!!name}><Icon /></Crest>}
                name={name ?? (planned ? tr('Planejado', 'Planned') : tr('Escolher talento', 'Choose a feat'))}
                look={name ? (bad ? 'warn' : 'filled') : planned ? 'plan' : 'todo'}
                trailing={archetype ? <ContentBadge kind="trait">{archetype}</ContentBadge> : !name && !planned ? <PendCount n={1} /> : name ? chevron : undefined}
                onClick={canEdit ? () => setPicking({ kind: 'feat', slot }) : undefined} />
            );
          })}
          {skillSlots.map((sl) => {
            const done = sl.chosen.length >= sl.count;
            return (
              <SlotCard key={sl.key} kicker={sl.label} emblem={<Crest active={done}><AutoStories /></Crest>}
                name={sl.chosen.length ? sl.chosen.map(skillRefLabel).join(', ') : tr('Escolher em Perícias', 'Choose in Skills')}
                look={done ? 'filled' : 'todo'} trailing={done ? chevron : <PendCount n={sl.count - sl.chosen.length} />}
                onClick={onOpen ? () => onOpen('skills', sl.key) : undefined} />
            );
          })}
          {features.map((f) => (
            <SlotCard key={`${f.name}-${f.id ?? ''}`} look="auto" emblem={<Crest size={32}><AutoStories /></Crest>} kicker={tr('Automático · ler', 'Automatic · read')} name={<Box component="span" sx={{ fontSize: 14 }}>{f.name}</Box>}
              trailing={chevron} onClick={() => readFeature(f)} />
          ))}
        </Box>
        {slots.map((slot) => {
          const required = index.get(slot.requiredFeat);
          const raw = state.choices[slot.key];
          return required && canEdit && !(raw && 'id' in raw && raw.id === required.id) ? (
            <Button key={`req-${slot.key}`} size="small" sx={{ alignSelf: 'flex-start' }} onClick={() => pickFeat(slot.key, required.id)}>
              {tr(`Escolher ${required.name}`, `Choose ${required.name}`)}
            </Button>
          ) : null;
        })}
        {featureChoices.map((c) => (
          <FeatureChoiceField key={c.key} choice={c} planned={planned} canEdit={canEdit} onRead={readFeature}
            onChange={(value) => update((s) => pickFeature(s, c.key, value))} />
        ))}
        {saveChoices.map((c) => (
          <FolioSelect icon={<Shield />} compact key={c.key} data-builder-slot={c.key} label={c.label} value={c.chosen ?? ''} disabled={!canEdit} error={!c.chosen && !planned}
            onChange={(e) => setChoice(update, c.key, e.target.value ? { value: e.target.value } : null)}>
            <MenuItem value="">{tr('Escolher…', 'Choose…')}</MenuItem>
            {SAVES.map((s) => <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>)}
          </FolioSelect>
        ))}
        {groupChoices.map((c) => (
          // Os grupos de arma da AON (Player Core p. 280); um valor antigo fora da lista continua aparecendo.
          <FolioSelect icon={<MilitaryTech />} compact key={c.key} data-builder-slot={c.key} label={`${c.label}: ${tr('grupo de arma', 'weapon group')}`} value={c.chosen ?? ''}
            disabled={!canEdit} error={!c.chosen && !planned}
            onChange={(e) => setChoice(update, c.key, e.target.value ? { value: e.target.value } : null)}>
            <MenuItem value="">{tr('Escolher…', 'Choose…')}</MenuItem>
            {[...new Set([...Object.keys(WEAPON_GROUPS), ...(c.chosen ? [c.chosen] : [])])]
              .map((g) => ({ g, label: WEAPON_GROUPS[g] ?? g })).sort((x, y) => x.label.localeCompare(y.label, locale))
              .map(({ g, label }) => <MenuItem key={g} value={g}>{label}</MenuItem>)}
          </FolioSelect>
        ))}
        {children.map(childRow)}
      </Box>
    );
  };

  const look = (n: number): RibbonLook => (n < level ? 'done' : n === level ? 'cur' : n === level + 1 ? 'next' : 'plan');
  const goTo = (n: number) => {
    if (n > level + 1) setShowFuture(true);
    requestAnimationFrame(() => document.getElementById(levelId(n))?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  };

  const levelRow = (lvl: number, last: boolean) => {
    const missing = compiled.pending.filter((p) => p.level === lvl).length;
    const lk = look(lvl);
    const note = lk === 'cur' ? [tr('atual', 'current'), missing ? tr(`${missing} pendente${missing > 1 ? 's' : ''}`, `${missing} to do`) : null].filter(Boolean).join(' · ')
      : lk === 'plan' || lk === 'next' ? tr('planejado', 'planned') : missing ? tr(`${missing} pendente${missing > 1 ? 's' : ''}`, `${missing} to do`) : '';
    return (
      <Box key={lvl} id={levelId(lvl)} component="section" aria-label={tr(`Nível ${lvl}`, `Level ${lvl}`)}
        sx={{ display: 'grid', gridTemplateColumns: '40px minmax(0, 1fr)', gap: 1.5, scrollMarginTop: { xs: 72, md: 16 } }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', '&::after': last ? undefined : { content: '""', flex: 1, width: '2px', bgcolor: 'divider', mt: 0.5 } }}>
          <LevelDisc n={lvl} look={lk === 'next' ? 'plan' : lk} />
        </Box>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, pb: last ? 0 : 2, minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minHeight: 40 }}>
            <Box component="h3" sx={{ m: 0, font: `600 17px ${displayFont}` }}>{tr(`Nível ${lvl}`, `Level ${lvl}`)}</Box>
            {note && <Box component="span" sx={{ fontSize: 13, color: ink.secondary }}>{note}</Box>}
            {lk === 'done' && !missing && <DoneIcon aria-label={tr('pronto', 'done')} sx={{ fontSize: 18, color: greenInk.mid }} />}
          </Box>
          {levelBody(lvl) ?? <Box sx={{ fontSize: 14, color: ink.secondary }}>{tr('Sem talentos ou opções de classe neste nível.', 'No feats or class options at this level.')}</Box>}
        </Box>
      </Box>
    );
  };

  const reached = Array.from({ length: level }, (_, i) => i + 1);
  const future = Array.from({ length: Math.max(0, 20 - level - 1) }, (_, i) => level + 2 + i);
  const nextLevel = level < 20 ? level + 1 : null;
  const nextAsks = nextLevel ? compiled.featSlots.filter((s) => s.level === nextLevel) : [];
  // O que o próximo nível pede além de talentos (aumento de perícia, treino pela INT), do personagem já um nível acima.
  const nextSkillAsks = nextLevel ? (next?.compiled.skillSlots ?? []).filter((s) => s.level === nextLevel && s.count > 0) : [];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <RuleDialog reading={reading} onClose={() => setReading(null)} />
      <TermStrip terms={[{ term: GLOSSARY.readingRules, label: tr('Como ler um talento (pré-requisitos, traços)', 'Reading a feat (prerequisites, traits)') }]} />
      <Box sx={[cardSx, { p: { xs: 1.5, sm: 2 }, display: 'flex', flexDirection: 'column', gap: 1.25 }]}>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5, flexWrap: 'wrap' }}>
          <Box component="h2" sx={{ m: 0, flex: 1, font: `700 17px ${displayFont}` }}>{tr('Trilha 1–20', 'Track 1–20')}</Box>
          <Box component="span" sx={{ fontSize: 12, color: ink.secondary }}>{tr('pronto · atual · próximo · planejado', 'done · current · next · planned')}</Box>
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(10, minmax(0, 1fr))', gap: '4px', '@media (min-width: 600px)': { gridTemplateColumns: 'repeat(20, minmax(0, 1fr))' } }}>
          {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
            <RibbonCell key={n} n={n} look={look(n)} pending={n <= level && pendingLevels.has(n)} onClick={() => goTo(n)} />
          ))}
        </Box>
        {(() => {
          const prog = progressionOf(mesaRules);
          const plan = xpPlan(level, state.xp, prog.xpPerLevel);
          if (level >= 20) return null;
          return (
            <Box sx={{ fontSize: 13, color: ink.secondary, overflowWrap: 'anywhere' }}>
              {prog.mode === 'milestone'
                ? tr('Esta mesa avança por marcos: o GM decide quando sobe, sem XP.', 'This table advances by milestones: the GM decides when to level, no XP.')
                : plan.reachable > 0
                  ? tr(`${state.xp} XP guardados: já pagam ${plan.reachable} nível(is) (limiar ${prog.xpPerLevel}).`, `${state.xp} XP saved: already pays for ${plan.reachable} level(s) (threshold ${prog.xpPerLevel}).`)
                  : tr(`${state.xp} de ${prog.xpPerLevel} XP para o nível ${level + 1}.`, `${state.xp} of ${prog.xpPerLevel} XP to level ${level + 1}.`)}
            </Box>
          );
        })()}
        {canEdit && nextLevel && onLevelUp && (
          <Button variant="contained" onClick={onLevelUp} startIcon={<UpIcon />} fullWidth
            sx={[goldButtonSx, { display: { md: 'none' } }]}>
            {tr(`Subir para o nível ${nextLevel}`, `Level up to ${nextLevel}`)}
          </Button>
        )}
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column' }}>
        {reached.map((lvl) => levelRow(lvl, lvl === level))}
      </Box>

      {nextLevel && (
        <Box id={levelId(nextLevel)} sx={{ border: `1.5px dashed ${gold.main}`, bgcolor: tint.gold, borderRadius: '6px', p: { xs: 1.5, sm: 2 }, display: 'flex', flexDirection: 'column', gap: 1.5, scrollMarginTop: { xs: 72, md: 16 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
            <LevelDisc n={nextLevel} look="next" size={36} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Box component="b" sx={{ font: `600 17px ${displayFont}` }}>{tr(`Nível ${nextLevel}`, `Level ${nextLevel}`)}</Box>{' '}
              <Box component="span" sx={{ fontSize: 13, color: ink.secondary }}>{tr('próximo', 'next')}</Box>
            </Box>
            {canEdit && onLevelUp && (
              <Button size="small" variant="contained" onClick={onLevelUp} startIcon={<UpIcon />}
                sx={goldButtonSx}>
                {tr(`Subir para o nível ${nextLevel}`, `Level up to ${nextLevel}`)}
              </Button>
            )}
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.75 }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
              <Box component="span" sx={{ fontSize: 11, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: ink.secondary }}>{tr('Pede', 'Asks for')}</Box>
              {nextAsks.length + nextSkillAsks.length === 0 && <Box sx={{ fontSize: 14, color: ink.secondary }}>{tr('Nenhuma escolha nova.', 'No new choice.')}</Box>}
              {nextSkillAsks.map((s) => (
                <SlotCard key={s.key} look="plan" sx={{ minHeight: 44 }} name={s.label}
                  why={tr('Escolhe-se em Perícias depois de subir.', 'Chosen in Skills after leveling up.')} />
              ))}
              {nextAsks.map((s) => (
                <SlotCard key={s.key} look="plan" sx={{ minHeight: 44 }} name={s.maxLevel ? `${s.label} (≤ ${s.maxLevel})` : featKindLabel(s.kind)}
                  onClick={canEdit ? () => setPicking({ kind: 'feat', slot: s }) : undefined} />
              ))}
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
              <Box component="span" sx={{ fontSize: 11, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: ink.secondary }}>{tr('Muda sozinho', 'Changes on its own')}</Box>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                {(next?.diff ?? []).filter((d) => d.label !== tr('Nível', 'Level')).map((d) => (
                  <Box key={d.label} component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, minHeight: 30, px: 1.25, borderRadius: 999, border: 1, borderColor: 'divider', bgcolor: 'background.paper', fontSize: 13 }}>
                    {d.label}
                    {d.from && <Box component="span" sx={{ color: ink.secondary, textDecoration: 'line-through', fontVariantNumeric: 'tabular-nums' }}>{d.from}</Box>}
                    <Box component="b" sx={{ color: greenInk.main, fontVariantNumeric: 'tabular-nums' }}>{d.from ? d.to : d.delta}</Box>
                  </Box>
                ))}
                {next?.compiled.classFeatures.filter((f) => f.level === nextLevel).map((f) => (
                  <Pill key={f.name} title={tr('Ler a característica', 'Read the feature')} onClick={() => readFeature(f)} sx={{ minHeight: 30, fontSize: 13 }}>{f.name}</Pill>
                ))}
                {next && !next.diff.length && !next.compiled.classFeatures.some((f) => f.level === nextLevel) && (
                  <Box sx={{ fontSize: 14, color: ink.secondary }}>—</Box>
                )}
              </Box>
            </Box>
          </Box>
        </Box>
      )}

      {future.length > 0 && (
        showFuture ? (
          <Box sx={{ display: 'flex', flexDirection: 'column' }}>
            {future.map((lvl, i) => levelRow(lvl, i === future.length - 1))}
            <Button size="small" sx={{ alignSelf: 'flex-start' }} onClick={() => setShowFuture(false)}>{tr('Recolher o plano', 'Collapse the plan')}</Button>
          </Box>
        ) : (
          <Button variant="outlined" onClick={() => setShowFuture(true)} sx={{ alignSelf: 'flex-start' }}>
            {tr(`Planejar os níveis ${level + 2} a 20`, `Plan levels ${level + 2} to 20`)}
          </Button>
        )
      )}
      {picker}
    </Box>
  );
}
