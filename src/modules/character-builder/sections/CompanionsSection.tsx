import { SpecialCompanionBlock } from '../../../components/SpecialCompanionBlock';
import { useState } from 'react';
import { Box, ButtonBase, IconButton, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { Pets, AutoAwesome, Add as AddIcon, Close as CloseIcon, DeleteOutline as DeleteIcon, CheckCircle as DoneIcon, LockOutlined as LockIcon } from '@mui/icons-material';
import { chrome, gold, green, greenInk, ink } from '../../../theme';
import type { CompanionRequirement } from '../engine/companions';
import type { Stage } from '../engine/companionSources';
import { FolioSelect, BandHead, Folio, Pill, SectionHead } from '../components/ui';
import { ChapterIcon } from '../components/Chapter';
import { cardSx, pressSx, tint } from '../components/uiTokens';
import { tr } from '../../../i18n';
import { ContentPicker } from '../components/ContentPicker';
import type { RuleEntry } from '../rules/types';
import type { AttributeKey, CompanionChoice } from '../types';
import type { SectionProps } from './types';
import { CompanionStatBlock } from '../components/CompanionStatBlock';
import { animalLimits, companionImpacts, companionLabels, companionValues, countedAbilities, familiarLimit, pickableAbility } from '../engine/companions';

let seq = 0;
const newKey = () => `pet-${Date.now().toString(36)}${(seq++).toString(36)}`;

const STAGE_LABEL: Record<Stage, string> = {
  mature: tr('Maduro', 'Mature'), incredible: tr('Ágil ou selvagem', 'Nimble or savage'), specialized: tr('Especializado', 'Specialized'),
};

/** A escada do companheiro animal: o que já abriu e que talento, em que nível, abre o próximo estágio. */
function Steps({ requirement }: { requirement: CompanionRequirement }) {
  const rows = [
    { label: tr('Jovem', 'Young'), detail: requirement.origins[0]?.name ?? '', done: true },
    ...requirement.steps.map((s) => ({
      label: s.stage === 'specialized' && requirement.specializations > 1 ? `${STAGE_LABEL.specialized} ×${requirement.specializations}` : STAGE_LABEL[s.stage],
      detail: tr(`${s.feat} · nível ${s.level}`, `${s.feat} · level ${s.level}`), done: s.done,
    })),
  ];
  return (
    <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 0.5 }}>
      {rows.map((row) => (
        <Box component="li" key={row.label} sx={{ display: 'flex', alignItems: 'center', gap: 0.75, fontSize: 14, color: row.done ? ink.primary : ink.secondary }}>
          {row.done ? <DoneIcon sx={{ fontSize: 17, color: greenInk.main }} titleAccess={tr('Liberado', 'Unlocked')} />
            : <LockIcon sx={{ fontSize: 17, color: ink.secondary }} titleAccess={tr('Bloqueado', 'Locked')} />}
          <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}><b>{row.label}</b> · {row.detail}</Box>
        </Box>
      ))}
    </Box>
  );
}

/**
 * Companheiros (F6.7): companheiro animal (tipo e especialização/avanço do catálogo) e familiar (habilidades). Os números
 * do companheiro a Ficha já calcula (`companionStats.ts`); aqui ficam as escolhas e suas origens.
 */
export function CompanionsSection({ state, update, canEdit, mesaRules, entries, compiled }: SectionProps & { entries: RuleEntry[] }) {
  const [picking, setPicking] = useState<{ key: string; field: 'type' | 'ability' | 'advance' | 'specialization' } | null>(null);
  const byType = (t: string) => entries.filter((e) => e.type === t);
  const get = (id?: string) => entries.find((e) => e.id === id);
  const name = (id?: string) => get(id)?.name ?? id;

  const setCompanions = (fn: (list: CompanionChoice[]) => CompanionChoice[]) => update((s) => ({ ...s, companions: fn(s.companions) }));
  const patch = (key: string, p: Partial<CompanionChoice>) => setCompanions((list) => list.map((c) => (c.key === key ? { ...c, ...p } : c)));
  const addChoice = (c: CompanionChoice, prefix: string, id: string) => {
    let n = 1;
    while (c.choices[`${prefix}-${n}`]) n++;
    patch(c.key, { choices: { ...c.choices, [`${prefix}-${n}`]: { id } } });
  };

  const current = picking ? state.companions.find((c) => c.key === picking.key) : undefined;
  const byRequirement = compiled.companionRequirements;
  const pickerEntries = !picking || !current ? [] : picking.field === 'type'
    ? (current.kind === 'animal' ? [...byType('animal-companion'), ...byType('animal-companion-unique')] : byType('familiar-specific'))
    : picking.field === 'ability' ? entries.filter(pickableAbility)
      : byType(picking.field === 'advance' ? 'animal-companion-advanced' : 'animal-companion-specialization');
  /** A origem que vale para esta configuração: a da chave ou, sem vínculo, a primeira livre do mesmo tipo. */
  const requirementOf = (c: CompanionChoice) => byRequirement.find((x) => x.key === c.key)
    ?? (c.key.startsWith('companion:') ? undefined : byRequirement.find((x) => x.kind === c.kind && !state.companions.some((o) => o.key === x.key)));
  const impacts = companionImpacts(state.companions, compiled.companions, byRequirement).filter((i) => i.status !== 'active');
  const existingIds = new Set(Object.values(current?.choices ?? {}).flatMap((v) => 'id' in v ? [v.id] : []));

  return (
    <Stack spacing={1.5}>
      {byRequirement.map((requirement) => {
        const saved = state.companions.find((c) => c.key === requirement.key);
        const previous = state.companions.find((c) => c.kind === requirement.kind && !c.key.startsWith('companion:'));
        return (
          <Box key={requirement.key} id={requirement.key} sx={[cardSx, { p: 1.5, display: 'grid', gap: 1 }]}>
            <SectionHead>{companionLabels[requirement.kind]}{/:\d+$/.test(requirement.key) ? ` ${requirement.key.split(':').pop()}` : ''}</SectionHead>
            <Typography variant="body2">{tr('Origem: ', 'Source: ')}{requirement.origins.map(({ name }) => name).join(' · ')}</Typography>
            {requirement.kind === 'animal' && <Steps requirement={requirement} />}
            {requirement.kind === 'familiar' && (
              <Typography variant="body2">
                {tr(`${requirement.abilities} habilidades por dia`, `${requirement.abilities} abilities per day`)}
                {requirement.granted ? tr(` (uma é a do patrono ${requirement.granted.label}, sempre ativa)`, ` (one is the ${requirement.granted.label} patron’s, always active)`) : ''}
                {requirement.nextLevel ? tr(`. Mais uma no nível ${requirement.nextLevel}.`, `. One more at level ${requirement.nextLevel}.`) : ''}
              </Typography>
            )}
            {requirement.always.length > 0 && <Typography variant="body2">{tr(`Sempre tem, fora do limite: ${requirement.always.join(', ')}.`, `Always has, outside the limit: ${requirement.always.join(', ')}.`)}</Typography>}
            {requirement.freeOne.length > 0 && <Typography variant="body2">{tr(`Uma destas não conta no limite: ${requirement.freeOne.join(', ')}.`, `One of these doesn’t count toward the limit: ${requirement.freeOne.join(', ')}.`)}</Typography>}
            {requirement.notes.map((n) => <Typography key={n} variant="body2">{n}</Typography>)}
            {requirement.optional && <Typography variant="caption" color="text.secondary">{tr('Facultativo: não trava a ficha.', 'Optional: it does not block the sheet.')}</Typography>}
            {!saved && canEdit && (
              <Pill look="add" onClick={() => setCompanions((list) => previous
                ? list.map((c) => c.key === previous.key ? { ...c, key: requirement.key } : c)
                : [...list, { key: requirement.key, kind: requirement.kind, name: companionLabels[requirement.kind], type: requirement.type, choices: {} }])}>
                {previous ? tr('Vincular configuração existente', 'Link existing configuration') : tr('Configurar', 'Set up')}
              </Pill>
            )}
          </Box>
        );
      })}
      {impacts.length > 0 && (
        <Box role="status" sx={[cardSx, { p: 1.5, display: 'grid', gap: 0.5 }]}>
          <SectionHead>{tr('Impactos das origens', 'Source impacts')}</SectionHead>
          {impacts.map((i) => (
            <Typography key={i.key} variant="body2">
              {i.status === 'suspended'
                ? tr(`${i.name}: sem origem, efeitos suspensos. As ${i.saved} escolhas ficam guardadas e voltam se a origem voltar.`,
                  `${i.name}: no source, effects suspended. Your ${i.saved} choices stay saved and return with the source.`)
                : tr(`${i.name}: a origem atual vale ${i.applied} das ${i.saved} escolhas. As demais ficam guardadas.`,
                  `${i.name}: the current source covers ${i.applied} of ${i.saved} choices. The rest stay saved.`)}
            </Typography>
          ))}
        </Box>
      )}
      {!byRequirement.length && state.companions.length === 0 && (
        <Box sx={[cardSx, { p: 2, display: 'flex', flexDirection: 'column', gap: 1, alignItems: 'flex-start' }]}>
          <SectionHead>{tr('Companheiros', 'Companions')}</SectionHead>
          <Box sx={{ fontSize: 14, color: ink.secondary }}>{tr('Companheiro animal ou familiar, quando a classe ou um talento dá.', 'An animal companion or familiar, when your class or a feat grants one.')}</Box>
        </Box>
      )}
        {state.companions.map((c) => {
          const bound = c.key.startsWith('companion:');
          const requirement = requirementOf(c);
          const active = compiled.companions.find((choice) => choice.key === c.key);
          const special = c.kind === 'eidolon' || c.kind === 'construct' || c.kind === 'other';
          const chosen = Object.entries(c.choices).filter(([, v]) => 'id' in v) as [string, { id: string }][];
          const typed = (t: string) => chosen.filter(([, v]) => get(v.id)?.type === t).length;
          const limits = animalLimits(requirement, compiled.level);
          const familiar = familiarLimit(requirement, c);
          const counted = countedAbilities(requirement, c, get).length;
          const freeLeft = !!requirement?.freeOne.length && !chosen.some(([, v]) => requirement.freeOne.includes(get(v.id)?.name ?? ''));
          const suspended = bound && !requirement;
          const notices = compiled.warnings.filter((w) => w.ref === c.key || (requirement && w.ref === requirement.key));
          return (
            <Box key={c.key} sx={[cardSx, { overflow: 'hidden' }]}>
              <BandHead right={canEdit ? (
                <IconButton size="small" aria-label={tr('Remover', 'Remove')} title={tr('Remover', 'Remove')} sx={{ color: chrome.text }}
                  onClick={() => {
                    if (bound && !requirement && !window.confirm(tr('Apagar a configuração guardada? Ela volta sozinha se a origem voltar; apagar não tem volta.', 'Delete the saved configuration? It returns on its own if the source returns; deleting cannot be undone.'))) return;
                    setCompanions((l) => l.filter((x) => x.key !== c.key));
                  }}><DeleteIcon fontSize="small" /></IconButton>
              ) : undefined}><ChapterIcon chapter="companions" /> {c.name || companionLabels[c.kind]}</BandHead>
              <Box sx={{ p: 1.5, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 1, alignItems: 'center' }}>
                <TextField size="small" label={tr('Nome', 'Name')} defaultValue={c.name} disabled={!canEdit}
                  onBlur={(e) => e.target.value.trim() && patch(c.key, { name: e.target.value.trim().slice(0, 80) })} />
                <FolioSelect icon={<Pets />} compact label={tr('Tipo', 'Kind')} value={c.kind} disabled={!canEdit || bound || special}
                  onChange={(e) => patch(c.key, { kind: e.target.value as CompanionChoice['kind'], type: undefined, choices: {} })}>
                  <MenuItem value="animal">{tr('Companheiro animal', 'Animal companion')}</MenuItem>
                  <MenuItem value="familiar">{tr('Familiar', 'Familiar')}</MenuItem>
                  {special && <MenuItem value={c.kind}>{companionLabels[c.kind]}</MenuItem>}
                </FolioSelect>
              </Box>
              {bound && !requirement && <Typography variant="body2" color="text.secondary">
                {tr('Origem removida. As escolhas ficam guardadas até recuperar a origem.', 'Source removed. Your choices are saved until the source returns.')}
              </Typography>}
              {special && <Typography variant="body2">
                {/* A lista desta aba não traz as opções de classe: o tipo do eidolon é o nome da origem. */}
                {(active?.type ?? c.type) && <b>{(c.kind === 'eidolon' && requirement?.origins[0]?.name) || name(active?.type ?? c.type)} </b>}
                {c.kind === 'eidolon' && requirement && !requirement.origins.some((o) => o.ref.startsWith('class-choice:'))
                  // Summoner Dedication (Impossible Magic pg. 91): sem Act Together nem ação tandem.
                  ? tr('Compartilha PV, ações e penalidade por ataques múltiplos. Use Manifestar Eidolon; a dedicação não dá Agir Juntos nem ações em tandem.', 'Shares HP, actions, and multiple attack penalty. Use Manifest Eidolon; the dedication grants neither Act Together nor tandem actions.')
                  : c.kind === 'eidolon' ? tr('Compartilha PV, ações e penalidade por ataques múltiplos. Use Manifestar Eidolon, Agir Juntos e Compartilhar Sentidos.', 'Shares HP, actions, and multiple attack penalty. Use Manifest Eidolon, Act Together, and Share Senses.')
                  : c.kind === 'construct' ? tr('Lacaio com PV próprios. Comande o construto para que ele aja.', 'A minion with its own HP. Command the construct to let it act.') : null}
              </Typography>}
              {active && requirement?.activeKey === c.key && requirement.special?.options.map((option) => {
                const values = companionValues(option, c.choices[option.key]);
                const limit = option.count ?? 1;
                return <FolioSelect icon={<Pets />} compact key={option.key} data-builder-slot={`${requirement.key}/${option.key}`} label={option.label} disabled={!canEdit}
                  value={option.multi ? values : values[0] ?? ''} multiple={!!option.multi}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const selected = Array.isArray(raw) ? raw as string[] : raw ? [raw] : [];
                    const choices = { ...c.choices };
                    if (!selected.length) delete choices[option.key];
                    else if (!option.multi) choices[option.key] = { value: selected[0] };
                    else if (option.key.startsWith('boosts-')) choices[option.key] = { boosts: selected as AttributeKey[] };
                    else choices[option.key] = { skills: selected };
                    patch(c.key, { choices });
                  }}>
                  {!option.multi && <MenuItem value="">{tr('A escolher', 'Choose an option')}</MenuItem>}
                  {option.values.map((v) => <MenuItem key={v.value} value={v.value}
                    disabled={!!option.multi && values.length >= limit && !values.includes(v.value)}>{v.label}</MenuItem>)}
                </FolioSelect>;
              })}
              {active && requirement?.activeKey === c.key && requirement.special?.block && <SpecialCompanionBlock block={requirement.special.block} />}
              {!special && <Folio icon={<Pets />} label={c.kind === 'animal' ? tr('Animal', 'Animal') : tr('Familiar específico · opcional', 'Specific familiar · optional')}
                name={c.type ? name(c.type) : c.kind === 'animal' ? tr('Escolher animal', 'Choose animal') : tr('Nenhum', 'None')}
                todo={!c.type && c.kind === 'animal'} disabled={!canEdit} onClick={() => setPicking({ key: c.key, field: 'type' })} />}
              <Stack direction="row" sx={{ gap: 0.5, flexWrap: 'wrap', mt: 1, alignItems: 'center' }}>
                {chosen.map(([k, v]) => (
                  <Pill key={k} title={canEdit ? tr('Tocar para tirar', 'Tap to remove') : undefined} onClick={canEdit ? () => {
                    const { [k]: _drop, ...rest } = c.choices;
                    void _drop;
                    patch(c.key, { choices: rest });
                  } : undefined}>{name(v.id)}{canEdit && <CloseIcon sx={{ fontSize: 14, color: ink.secondary }} />}</Pill>
                ))}
                {canEdit && !suspended && c.kind === 'familiar' && (counted < familiar.limit || freeLeft) && (
                  <Pill look="add" onClick={() => setPicking({ key: c.key, field: 'ability' })}>{tr('+ Habilidade', '+ Ability')}</Pill>
                )}
                {canEdit && !suspended && c.kind === 'animal' && limits.incredible && !typed('animal-companion-advanced') && (
                  <Pill look="add" onClick={() => setPicking({ key: c.key, field: 'advance' })}>{tr('+ Ágil ou selvagem', '+ Nimble or savage')}</Pill>
                )}
                {canEdit && !suspended && c.kind === 'animal' && typed('animal-companion-specialization') < limits.specializations && (
                  <Pill look="add" onClick={() => setPicking({ key: c.key, field: 'specialization' })}>{tr('+ Especialização', '+ Specialization')}</Pill>
                )}
                {c.kind === 'familiar' && !suspended && (
                  <Typography variant="caption" color="text.secondary">
                    {tr(`${counted} de ${familiar.limit} habilidades escolhidas`, `${counted} of ${familiar.limit} abilities selected`)}
                    {familiar.required !== undefined ? tr(` (${name(c.type)} já usa ${familiar.required})`, ` (${name(c.type)} already uses ${familiar.required})`) : ''}
                  </Typography>
                )}
                {c.kind === 'animal' && !suspended && limits.specializations > 0 && (
                  <Typography variant="caption" color="text.secondary">
                    {tr(`${typed('animal-companion-specialization')} de ${limits.specializations} especializações`, `${typed('animal-companion-specialization')} of ${limits.specializations} specializations`)}
                  </Typography>
                )}
              </Stack>
              {!special && !suspended && notices.map((w) => <Typography key={w.message} role="status" variant="body2" color="text.secondary">{w.message}</Typography>)}
              {c.kind === 'animal' && active?.type && <CompanionStatBlock companion={active} level={compiled.level} get={(id) => entries.find((e) => e.id === id)} />}
              </Box>
            </Box>
          );
        })}
        {canEdit && state.companions.length < 10 && (
          <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,190px),1fr))' }}>
            {(['animal', 'familiar'] as const).filter((kind) => !byRequirement.some((x) => x.kind === kind) && !state.companions.some((c) => c.kind === kind)).map(kind => {
              const animal = kind === 'animal';
              const Icon = animal ? Pets : AutoAwesome;
              const label = animal ? tr('Companheiro animal', 'Animal companion') : tr('Familiar', 'Familiar');
              return <ButtonBase key={kind} onClick={() => setCompanions(l => [...l, {
                key: newKey(), kind, name: animal ? tr('Companheiro', 'Companion') : label, choices: {},
              }])} sx={{ ...cardSx, ...pressSx, p: 2, display: 'flex', flexDirection: 'column', gap: 1,
                backgroundImage: `linear-gradient(155deg, ${animal ? tint.green : tint.occult}, transparent)`,
                '@media (prefers-reduced-motion: no-preference)': {
                  '& .pet-icon': { transition: 'transform 300ms' }, '&:hover .pet-icon': { transform: 'rotate(-10deg) scale(1.12)' },
                } }}>
                <Box className="pet-icon" sx={{ display: 'grid', placeItems: 'center', borderRadius: '50%', width: 58, height: 58,
                  background: `linear-gradient(145deg, ${green.mid}, ${green.deepest})`, border: `2px solid ${gold.bright}`, color: gold.bright }}>
                  <Icon sx={{ fontSize: 30 }} />
                </Box>
                <Box sx={{ fontSize: 17, fontWeight: 700 }}>{label}</Box>
                <Box sx={{ fontSize: 13, color: ink.secondary }}>{tr('Nenhum talento dá um; só se o mestre permitir', 'No feat grants one; only if your GM allows it')}</Box>
                <Box sx={{ display: 'flex', alignItems: 'center', color: greenInk.main, fontWeight: 600, gap: .5 }}>
                  <AddIcon fontSize="small" />{tr('Adicionar', 'Add')}
                </Box>
              </ButtonBase>;
            })}
          </Box>
        )}
      <ContentPicker open={!!picking} title={picking?.field === 'ability' ? tr('Habilidade de familiar', 'Familiar ability') : picking?.field === 'advance' ? tr('Ágil ou selvagem', 'Nimble or savage') : picking?.field === 'specialization' ? tr('Especialização do companheiro', 'Companion specialization') : tr('Tipo', 'Type')}
        entries={picking?.field === 'type' ? pickerEntries.filter((e) => e.remaster !== false || !pickerEntries.some((x) => x.remaster && x.replaces === e.aon?.id)) : pickerEntries.filter((e) => !existingIds.has(e.id))} mesaRules={mesaRules} onClose={() => setPicking(null)}
        onPick={(id) => {
          if (!current || !picking) return;
          if (picking.field === 'type') patch(current.key, { type: id });
          else addChoice(current, picking.field, id);
        }} />
    </Stack>
  );
}
