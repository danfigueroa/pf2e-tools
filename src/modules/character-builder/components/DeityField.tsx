import { ItemPortrait } from '../../../components/item-portraits/ItemPortrait';
import { useContext, useEffect, useMemo, useState } from 'react';
import { Box, MenuItem, Stack, TextField } from '@mui/material';
import { AutoAwesomeOutlined as DeityIcon, ChevronRight as OpenIcon } from '@mui/icons-material';
import { ink } from '../../../theme';
import { tr } from '../../../i18n';
import { SKILLS } from '../../character-viewer/checks';
import { loadRuleList } from '../rules/loader';
import type { RuleEntry } from '../rules/types';
import type { BuildState, MesaRules } from '../types';
import type { RulesIndex } from '../engine/types';
import { pickerEditions } from '../remaster';
import { BuildExceptions } from '../hooks/buildExceptions';
import { ContentPicker } from './ContentPicker';
import { RuleDialog, type Reading } from './RuleDialog';
import { descriptionRequest } from './descriptionRequest';
import { itemName } from './itemText';
import { FolioSelect, Folio, Label, Pill } from './ui';
import { cardSx } from './uiTokens';

const SKILL_LABEL = Object.fromEntries(SKILLS.map((s) => [s.key, s.label])) as Record<string, string>;
const FONT: Record<string, string> = { heal: tr('Cura (heal)', 'Heal'), harm: tr('Dano (harm)', 'Harm') };
const SANCT: Record<'holy' | 'unholy', string> = { holy: tr('Sagrado', 'Holy'), unholy: tr('Profano', 'Unholy') };

const skillOf = (e: RuleEntry) => (e.deity?.skill ? SKILL_LABEL[e.deity.skill] ?? e.deity.skill : undefined);
const weaponOf = (e: RuleEntry) => e.deity?.favoredWeapon?.length ? e.deity.favoredWeapon.map((name, i, names) => (
  <Box component="span" key={name} sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, verticalAlign: 'middle', mr: 0.5 }}>
    <ItemPortrait name={name} size={24} fallback={null} />{itemName(name)}{i < names.length - 1 && ','}
  </Box>
)) : undefined;
const deityMeta = (e: RuleEntry, sanct?: string) => {
  const skill = skillOf(e);
  const weapons = weaponOf(e);
  return <>{skill}{skill && weapons && ' · '}{weapons}{(skill || weapons) && sanct && ' · '}{sanct}</>;
};

/** O que a divindade dá a quem a segue (Player Core pp. 35-39); a descrição completa (éditos, anátemas) vem no detalhe. */
function deityFacts(e: RuleEntry) {
  const d = e.deity;
  if (!d) return null;
  const rows: [string, React.ReactNode][] = [
    [tr('Perícia divina', 'Divine skill'), skillOf(e)],
    [tr('Arma favorecida', 'Favored weapon'), weaponOf(e)],
    [tr('Fonte divina', 'Divine font'), (d.font ?? []).map((f) => FONT[f] ?? f).join(tr(' ou ', ' or ')) || undefined],
    [tr('Santificação', 'Sanctification'), d.sanctification
      ? `${d.sanctification.options.map((s) => SANCT[s]).join(tr(' ou ', ' or '))}${d.sanctification.required ? tr(' (obrigatória)', ' (required)') : tr(' (opcional)', ' (optional)')}`
      : tr('nenhuma', 'none')],
    [tr('Domínios', 'Domains'), [...(d.domains ?? []), ...(d.alternateDomains ?? []).map((x) => `${x}*`)].join(', ') || undefined],
    [tr('Magias de clérigo', 'Cleric spells'), (d.clericSpells ?? []).join(', ') || undefined],
  ];
  return (
    <Stack spacing={0.25} sx={{ fontSize: 14 }}>
      {rows.filter(([, v]) => v).map(([k, v]) => (
        <Box key={k}><Box component="span" sx={{ color: ink.secondary }}>{k}: </Box>{v}</Box>
      ))}
      {(d.alternateDomains ?? []).length > 0 && <Box sx={{ fontSize: 12, color: ink.secondary }}>{tr('* domínio alternativo', '* alternate domain')}</Box>}
    </Stack>
  );
}

/**
 * Divindade e santificação (Player Core pp. 35-39). Cleric e Champion precisam dela (`required`); para os outros é
 * opcional, mas vale para pré-requisitos ("follow a deity"). A lista baixa só quando a pessoa abre o seletor.
 */
export function DeityField({ state, update, index, mesaRules, canEdit, required, version }: {
  state: BuildState;
  update: (fn: (s: BuildState) => BuildState) => void;
  index: RulesIndex;
  mesaRules: MesaRules | null;
  canEdit: boolean;
  required?: boolean;
  version?: string;
}) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<RuleEntry[] | null>(null);
  const [reading, setReading] = useState<Reading | null>(null);
  const exceptions = useContext(BuildExceptions);
  useEffect(() => {
    if (!open || list) return;
    let alive = true;
    void loadRuleList<RuleEntry[]>('core/deities', version).catch(() => [] as RuleEntry[]).then((all) => { if (alive) setList(all); });
    return () => { alive = false; };
  }, [open, list, version]);
  const deities = useMemo(() => pickerEditions((list ?? []).filter((e) => e.type === 'deity'), mesaRules, exceptions), [list, mesaRules, exceptions]);

  const deity = index.get(state.origin.deity) ?? list?.find((e) => e.id === state.origin.deity);
  const sanct = deity?.deity?.sanctification;
  // Santificação obrigatória e única (Iomedae: sagrada) vale sozinha; a escolha só aparece quando há opção.
  const forced = sanct?.required && sanct.options.length === 1 ? sanct.options[0] : undefined;
  const current = forced ?? state.origin.sanctification ?? null;
  const setOrigin = (patch: Partial<BuildState['origin']>) => update((s) => ({ ...s, origin: { ...s.origin, ...patch } }));
  const choose = (id: string) => {
    const next = list?.find((e) => e.id === id);
    const opts = next?.deity?.sanctification;
    const keep = state.origin.sanctification && opts?.options.includes(state.origin.sanctification) ? state.origin.sanctification : null;
    setOrigin({ deity: id, sanctification: opts?.required && opts.options.length === 1 ? opts.options[0] : keep });
  };
  // Divindade da mesa (fora do catálogo, como o "Ordem" de Arton): nome, perícia divina e arma favorita à mão.
  const custom = state.origin.deity?.startsWith('custom:') ? state.origin.custom?.deity : undefined;
  const setCustom = (patch: Partial<NonNullable<NonNullable<BuildState['origin']['custom']>['deity']>>) => update((s) => {
    const prev = s.origin.custom?.deity ?? { name: '' };
    const next = { ...prev, ...patch };
    const name = next.name.trim() || tr('Divindade da mesa', 'Table deity');
    const slug = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'deity';
    return { ...s, origin: { ...s.origin, deity: `custom:${slug}`, sanctification: null, custom: { ...s.origin.custom, deity: { ...next, name } } } };
  });
  const meta = custom
    ? [tr('Divindade da mesa', 'Table deity'), custom.skill ? SKILL_LABEL[custom.skill] ?? custom.skill : null, custom.weapon].filter(Boolean).join(' · ')
    : deity
    ? deityMeta(deity, current ? SANCT[current] : undefined)
    : required ? tr('Sua classe serve a uma divindade: escolha uma', 'Your class serves a deity: choose one') : tr('Opcional · pré-requisito de alguns talentos', 'Optional · a prerequisite for some feats');

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      <Folio slotKey={required ? undefined : 'deity'} icon={<DeityIcon />} label={tr('Divindade', 'Deity')} todo={required && !deity && !custom} disabled={!canEdit} onClick={() => setOpen(true)}
        name={custom?.name ?? deity?.name ?? tr('Escolher divindade', 'Choose a deity')} meta={meta} trailing={deity || custom ? <OpenIcon sx={{ color: ink.secondary }} /> : undefined} />
      {canEdit && !custom && (
        <Box>
          <Pill onClick={() => setCustom({ name: '' })}>{tr('Divindade da mesa (fora do catálogo)', 'Table deity (not in the catalog)')}</Pill>
        </Box>
      )}
      {custom && (
        <Box sx={[cardSx, { px: 1.75, py: 1.5, display: 'grid', gap: 1.25, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }]}>
          <TextField size="small" label={tr('Nome', 'Name')} defaultValue={custom.name} disabled={!canEdit}
            onBlur={(e) => { if (e.target.value.trim() !== custom.name) setCustom({ name: e.target.value }); }} slotProps={{ htmlInput: { maxLength: 80 } }} />
          <FolioSelect icon={<DeityIcon />} compact label={tr('Perícia divina', 'Divine skill')} value={custom.skill ?? ''} disabled={!canEdit}
            onChange={(e) => setCustom({ skill: e.target.value || undefined })}>
            <MenuItem value="">{tr('Nenhuma', 'None')}</MenuItem>
            {SKILLS.map((sk) => <MenuItem key={sk.key} value={sk.key}>{sk.label}</MenuItem>)}
          </FolioSelect>
          <TextField size="small" label={tr('Arma favorita', 'Favored weapon')} defaultValue={custom.weapon ?? ''} disabled={!canEdit}
            onBlur={(e) => { if (e.target.value.trim() !== (custom.weapon ?? '')) setCustom({ weapon: e.target.value.trim() || undefined }); }} slotProps={{ htmlInput: { maxLength: 40 } }} />
          {canEdit && (
            <Box sx={{ gridColumn: '1 / -1' }}>
              <Pill onClick={() => update((s) => ({ ...s, origin: { ...s.origin, deity: undefined, custom: s.origin.custom ? { ...s.origin.custom, deity: undefined } : undefined } }))}>
                {tr('Trocar por uma do catálogo', 'Switch to a catalog deity')}</Pill>
            </Box>
          )}
        </Box>
      )}
      {deity && (
        <Box sx={[cardSx, { px: 1.75, py: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }]}>
          {sanct && !forced && (
            <Box role="group" aria-label={tr('Santificação', 'Sanctification')} sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
              <Label sx={{ mr: 0.5 }}>{tr('Santificação', 'Sanctification')}</Label>
              {!sanct.required && <Pill look={!current ? 'sel' : 'default'} onClick={canEdit ? () => setOrigin({ sanctification: null }) : undefined}>{tr('Nenhuma', 'None')}</Pill>}
              {sanct.options.map((o) => (
                <Pill key={o} look={current === o ? 'sel' : 'default'} onClick={canEdit ? () => setOrigin({ sanctification: o }) : undefined}>{SANCT[o]}</Pill>
              ))}
            </Box>
          )}
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            <Pill onClick={() => setReading({ title: deity.name, request: descriptionRequest(deity) })}>{tr('Ler éditos, anátemas e bênçãos', 'Read edicts, anathema and boons')}</Pill>
            {canEdit && !required && <Pill onClick={() => setOrigin({ deity: undefined, sanctification: null })}>{tr('Sem divindade', 'No deity')}</Pill>}
          </Box>
          {deity.deity && deityFacts(deity)}
        </Box>
      )}
      <ContentPicker open={open && !!list} title={tr('Divindade', 'Deity')} entries={deities} value={state.origin.deity}
        onPick={choose} onClose={() => setOpen(false)} mesaRules={mesaRules} facts={(e) => deityFacts(e)}
        secondary={(e) => deityMeta(e)} />
      <RuleDialog reading={reading} onClose={() => setReading(null)} />
    </Box>
  );
}
