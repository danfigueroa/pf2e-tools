import { SpellPortrait } from '../../character-viewer/components/SpellPortrait';
import { Crest } from '../components/Crest';
import { AutoAwesome } from '@mui/icons-material';
import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { TermStrip } from '../components/TermStrip';
import { GLOSSARY } from '../components/ruleTerms';
import { Box, ButtonBase, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { Close as CloseIcon, ContentCopy as CopyIcon, MenuBookOutlined as BookIcon, SwapHoriz as SwapIcon } from '@mui/icons-material';
import { displayFont, gold, ink, parchment, rule, status, TRADITION_COLORS } from '../../../theme';
import { tr } from '../../../i18n';
import { ContentPicker } from '../components/ContentPicker';
import { SpellDetailDialog } from '../components/SpellDetailDialog';
import { spellKind, spellName } from '../components/spellText';
import type { SpellCast } from '../components/descriptionRequest';
import { APPARITION_CASTER, PRIMARY_APPARITION, SECOND_PRIMARY_APPARITION, primaryApparitions } from '../engine/animist';
import { attributeLabel } from '../engine/attributes';
import { proficiencyBonus, rankName } from '../engine/compile';
import { customLabel } from '../engine/custom';
import { bookCounts, clearSpellField, copySpellAt, explainCaster, heightenGain, offTradition, removeSpellSource, spellBalance, swapSpellAt, trimSpells, type Caster, type InnateCaster, type InnateChoice } from '../engine/spells';
import type { RuleEntry } from '../rules/types';
import type { CasterChoices } from '../types';
import { ActionGlyph, BandHead, Label, PendCount, Pill, SectionHead, SlotCard } from '../components/ui';
import { cardSx, signed, tint } from '../components/uiTokens';
import { Breakdown } from '../components/Breakdown';
import { setChoice, type SectionProps } from './types';
import { BalanceTable, CasterNotes, SpellWarnings } from './SpellEditorParts';

const TRADITION_LABEL: Record<string, string> = {
  arcane: tr('Arcana', 'Arcane'), divine: tr('Divina', 'Divine'), occult: tr('Oculta', 'Occult'), primal: tr('Primal', 'Primal'),
};

type Field = 'repertoire' | 'prepared' | 'spellbook' | 'focus0' | 'focus1' | 'rituals' | 'browse' | 'focusChoice' | 'innate' | 'curriculum' | 'curriculumBook' | 'signature' | 'patron';
type SlotField = 'repertoire' | 'prepared';
/** `choice`: a chave `focus-choice:<aon_id>` (foco) ou `innate:<id>:<n>` (magia inata) da concessão com opções. */
type Picking = { caster: string; field: Field; rank: number; choice?: string; bookKind?: 'cantrips' | 'spells'; replaceAt?: number; replaceId?: string } | null;
type Viewing = { id: string; cast?: SpellCast; onRemove?: () => void; removeLabel?: string } | null;

export interface SpellsProps extends SectionProps {
  /** Todas as magias carregadas (listas da tradição, de foco e rituais). */
  spells: RuleEntry[];
}

const isCantrip = (s: RuleEntry) => !!(s.spell?.cantrip || (s.traits ?? []).includes('Cantrip'));
const rankOf = (s: RuleEntry) => (isCantrip(s) ? 0 : s.spell?.rank ?? s.level ?? 0);
const isRitual = (s: RuleEntry) => !!s.spell?.ritual || s.type === 'ritual';

/** Player Core p. 297–298: espaços por rank, com truques preparados ou conhecidos contados à parte. */
const slotLimit = (caster: Caster, field: SlotField, rank: number) =>
  (field === 'repertoire' ? caster.known?.perRank?.[rank] : undefined) ?? ((caster.perDay[rank] ?? 0) - (caster.restricted?.kind === 'curriculum' ? caster.restricted.perDay[rank] ?? 0 : 0));

const ACTION_LEGEND = [
  { action: '1', label: tr('1 ação', '1 action') },
  { action: '2', label: tr('2 ações', '2 actions') },
  { action: '3', label: tr('3 ações', '3 actions') },
  { action: 'reaction', label: tr('Reação', 'Reaction') },
  { action: 'free', label: tr('Ação livre', 'Free action') },
  { action: undefined, label: tr('Tempo de conjuração na descrição', 'Casting time in the description') },
];

/** Magia escolhida: tocar no nome abre a descrição; o × à parte tira. */
function SpellChip({ entry, name, onOpen, onRemove, onSwap, onCopy, up, from }: { entry?: RuleEntry; name: string; onOpen: () => void; onRemove?: () => void; onSwap?: () => void; onCopy?: () => void; up?: { rank: number; gains: boolean; next?: number }; from?: string }) {
  return (
    <Box component="span" sx={{
      display: 'inline-flex', alignItems: 'stretch', minHeight: { xs: 40, sm: 36 }, borderRadius: 2, border: `1px solid ${rule}`,
      bgcolor: parchment.paper, overflow: 'hidden', maxWidth: 1,
    }}>
      <ButtonBase onClick={onOpen} title={tr('Ler a descrição', 'Read the description')} data-view=""
        sx={{ pl: 0.375, pr: onRemove ? 0.75 : 1.375, fontSize: 14, font: 'inherit', color: ink.primary, gap: 0.5, minWidth: 0, '&:hover': { bgcolor: parchment.sunken } }}>
        <SpellPortrait ritual={entry?.type === 'ritual'} name={entry?.name ?? name} size={28} />
        <Box component="span" sx={{ display: 'flex', flexDirection: 'column', minWidth: 0, textAlign: 'left', overflowWrap: 'anywhere' }}>
          <Box component="span">{name}</Box>
          {from && <Box component="span" sx={{ fontSize: 12, color: ink.secondary }}>{from}</Box>}
        </Box>
        {up !== undefined && (
          <Box component="span" title={up.gains ? tr(`Elevada ao rank ${up.rank}`, `Heightened to rank ${up.rank}`)
            : tr(`Rank ${up.rank} sem ganho da elevação${up.next ? `; o próximo é no rank ${up.next}` : ''}`, `Rank ${up.rank} with no heightening benefit${up.next ? `; the next is at rank ${up.next}` : ''}`)}
            sx={{ fontSize: 11, fontWeight: 800, borderRadius: '4px', px: 0.5, lineHeight: 1.5, flex: 'none',
              ...(up.gains ? { color: gold.deep, bgcolor: tint.gold, border: `1px solid ${gold.main}` } : { color: status.warning, border: `1px dashed ${status.warning}` }) }}>
            ↑{up.rank}{up.gains ? '' : ' ⚠'}
          </Box>
        )}
      </ButtonBase>
      {onSwap && (
        <ButtonBase onClick={onSwap} aria-label={tr(`Trocar ${name}`, `Swap ${name}`)} title={tr('Trocar por outra magia', 'Swap for another spell')}
          sx={{ px: 0.75, borderLeft: `1px solid ${rule}`, color: ink.secondary, minWidth: { xs: 40, sm: 32 }, '&:hover': { color: ink.primary, bgcolor: parchment.sunken } }}>
          <SwapIcon sx={{ fontSize: 16 }} />
        </ButtonBase>
      )}
      {onCopy && (
        <ButtonBase onClick={onCopy} aria-label={tr(`Preparar ${name} de novo`, `Prepare ${name} again`)} title={tr('Preparar de novo (repetir)', 'Prepare again (repeat)')}
          sx={{ px: 0.75, borderLeft: `1px solid ${rule}`, color: ink.secondary, minWidth: { xs: 40, sm: 32 }, '&:hover': { color: ink.primary, bgcolor: parchment.sunken } }}>
          <CopyIcon sx={{ fontSize: 15 }} />
        </ButtonBase>
      )}
      {onRemove && (
        <ButtonBase onClick={onRemove} aria-label={tr(`Tirar ${name}`, `Remove ${name}`)} title={tr('Tirar', 'Remove')}
          sx={{ px: 0.875, borderLeft: `1px solid ${rule}`, color: ink.secondary, minWidth: { xs: 40, sm: 32 }, '&:hover': { color: status.error, bgcolor: parchment.sunken } }}>
          <CloseIcon sx={{ fontSize: 16 }} />
        </ButtonBase>
      )}
    </Box>
  );
}

/** Cabeçalho de uma fileira: título, linha de apoio e o contador "2/3". */
function RowHead({ title, note, count, full, over }: { title: ReactNode; note?: ReactNode; count?: string; full?: boolean; over?: boolean }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, flexWrap: 'wrap' }}>
      <Box component="b" sx={{ font: `700 15px ${displayFont}` }}>{title}</Box>
      {note && <Box component="span" sx={{ fontSize: 13, color: ink.secondary, flex: { xs: '1 0 100%', sm: 1 }, order: { xs: 1, sm: 0 } }}>{note}</Box>}
      {count && <Box component="span" sx={{ fontSize: 12, fontWeight: 700, color: over ? status.warning : full ? status.success : gold.deep, ml: 'auto' }}>
        {count}{over ? tr(' · acima do limite', ' · over limit') : full ? ' ✓' : ''}</Box>}
    </Box>
  );
}

/**
 * Aba Magias (UX §1.2): por conjurador, a tradição, o atributo, CD e ataque com a conta; depois as magias CONHECIDAS
 * (lista inteira, grimório/familiar/dirge ou repertório, pela regra da classe) e, nos preparados, as PREPARADAS nos
 * espaços do dia. Embaixo, foco e rituais. Tocar numa magia escolhida abre a descrição; tirar é o × à parte.
 */
export function SpellsSection({ state, update, compiled, canEdit, core, index, mesaRules, spells: entries }: SpellsProps) {
  const [picking, setPicking] = useState<Picking>(null);
  const [viewing, setViewing] = useState<Viewing>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const spells = useMemo(() => [...new Map(entries.map((entry) => [entry.id, entry])).values()], [entries]);
  const entryOf = (id: string) => index.get(id) ?? spells.find((s) => s.id === id);
  const name = (id: string) => { const entry = entryOf(id); return entry ? spellName(entry) : customLabel(id) ?? id; };
  /** Truques e magias de foco sobem sozinhos à metade do nível, para cima (texto "Spellcasting" de cada classe). */
  const autoRank = compiled.focus.heightened;
  /** Rank em que a magia é lançada: o do espaço, ou o automático em truque e foco. Sem espaço (livro, lista), nada. */
  const castFor = (e: RuleEntry | undefined, slotRank?: number): SpellCast | undefined => {
    if (!e) return undefined;
    if (isCantrip(e) || e.spell?.focus) return { rank: autoRank, auto: true };
    return slotRank ? { rank: slotRank } : undefined;
  };
  /** O "↑4" do chip: só quando o espaço está acima do rank base. */
  const upOf = (id: string, slotRank?: number) => {
    const e = entryOf(id);
    const c = castFor(e, slotRank);
    if (!c || !e || c.auto || c.rank <= rankOf(e)) return undefined;
    const gain = heightenGain(e, c.rank);
    return { rank: c.rank, gains: gain ? gain.gains : true, next: gain?.next };
  };

  const lists = (key: string): CasterChoices => state.spellcasting[key] ?? {};
  const changeList = (key: string, field: SlotField | 'spellbook', rank: number, change: (ids: string[]) => string[]) =>
    update((s) => {
      const current = { ...(s.spellcasting[key] ?? {}) };
      const previous = (field === 'spellbook' ? current.spellbook : current[field]?.[String(rank)]) ?? [];
      const next = change(previous);
      if (previous === next) return s;
      if (field === 'spellbook') current.spellbook = next;
      else current[field] = { ...(current[field] ?? {}), [String(rank)]: next };
      return { ...s, spellcasting: { ...s.spellcasting, [key]: current } };
    });
  /** Grimório e rituais: escolher de novo tira (o seletor fica aberto para marcar vários). */
  const toggleBook = (key: string, id: string) => changeList(key, 'spellbook', 0,
    (prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  const add = (p: NonNullable<Picking>, id: string) => {
    if (p.field === 'browse') return;
    if (p.field === 'focusChoice' || p.field === 'patron') {
      if (p.choice) setChoice(update, p.choice, { id });
      return;
    }
    if (p.field === 'innate') {
      const choice = innateChoice(p.choice);
      if (!choice || choice.chosen.includes(id)) return;
      // Trocar: a mesma vaga (`<chave>:<n>`) que guarda a magia de antes.
      const held = p.replaceId && Object.keys(state.choices).find((k) => k.startsWith(`${choice.key}:`) && (state.choices[k] as { id?: string }).id === p.replaceId);
      if (held) {
        setChoice(update, held, { id });
        setPicking(null);
        return;
      }
      // A primeira vaga livre da concessão (`<chave>:<n>`).
      for (let n = 0; n < choice.count; n++) {
        if (!state.choices[`${choice.key}:${n}`]) return setChoice(update, `${choice.key}:${n}`, { id });
      }
      return;
    }
    if (p.field === 'rituals') return toggleBook('rituals', id);
    if (p.field === 'spellbook' || p.field === 'curriculumBook') return toggleBook(p.caster, id);
    if (p.field === 'focus0' || p.field === 'focus1') {
      const rank = p.field === 'focus0' ? 0 : 1;
      if (p.replaceAt !== undefined && p.replaceId !== undefined) {
        const at = p.replaceAt;
        const expected = p.replaceId;
        changeList('focus', 'repertoire', rank, (prev) => swapSpellAt(prev, at, expected, id, { unique: true }).next);
        setPicking(null);
        return;
      }
      changeList('focus', 'repertoire', rank, (prev) => prev.includes(id) ? prev : [...prev, id]);
      return;
    }
    const caster = compiled.casters.find((c) => c.key === p.caster);
    if (!caster) return;
    if (p.field === 'signature') {
      update((s) => {
        const current = s.spellcasting[p.caster] ?? {};
        const replace = p.replaceId ?? caster.signatures?.find((x) => x.learnedRank === p.rank && !x.extra && !x.fixed)?.id;
        const signature = (current.signature ?? []).filter((x) => x !== replace && x !== id);
        return { ...s, spellcasting: { ...s.spellcasting, [p.caster]: { ...current, signature: [...signature, id] } } };
      });
      return;
    }
    if (p.field === 'curriculum') {
      if (p.replaceAt !== undefined && p.replaceId !== undefined) {
        const at = p.replaceAt;
        const expected = p.replaceId;
        changeList(`${p.caster}:curriculum`, 'prepared', p.rank, (prev) => swapSpellAt(prev, at, expected, id, { unique: p.rank === 0 }).next);
        setPicking(null);
        return;
      }
      const limit = caster.restricted?.perDay[p.rank] ?? 0;
      changeList(`${p.caster}:curriculum`, 'prepared', p.rank, (prev) => prev.length < limit ? [...prev, id] : prev);
      return;
    }
    const limit = slotLimit(caster, p.field, p.rank);
    const unique = p.field === 'repertoire' || p.rank === 0;
    const isGranted = (x: string) => p.field === 'repertoire' && !!caster.granted?.some((g) => g.id === x && g.rank === p.rank);
    if (p.replaceAt !== undefined && p.replaceId !== undefined) {
      // Trocar mantém a posição; confere que o item ainda é o mesmo e recusa duplicada ou concedida, avisando.
      const at = p.replaceAt;
      const expected = p.replaceId;
      const current = state.spellcasting[p.caster]?.[p.field as SlotField]?.[String(p.rank)] ?? [];
      const result = swapSpellAt(current, at, expected, id, { unique, granted: isGranted });
      if (result.refused) setNotice(result.refused === 'stale' ? tr('A lista mudou antes da troca; nada foi trocado.', 'The list changed before the swap; nothing was swapped.')
        : result.refused === 'duplicate' ? tr('Esta magia já está neste rank; nada foi trocado.', 'This spell is already at this rank; nothing was swapped.')
          : tr('Esta magia já é concedida pela fonte; nada foi trocado.', 'This spell is already granted by the source; nothing was swapped.'));
      else {
        setNotice(null);
        changeList(p.caster, p.field, p.rank, (prev) => swapSpellAt(prev, at, expected, id, { unique, granted: isGranted }).next);
      }
      setPicking(null);
      return;
    }
    changeList(p.caster, p.field, p.rank, (prev) => prev.filter((x) => !isGranted(x)).length >= limit || (unique && prev.includes(id)) || isGranted(id) ? prev : [...prev, id]);
  };
  const copyAt = (caster: string, rank: number, i: number, limit: number) =>
    changeList(caster, 'prepared', rank, (prev) => copySpellAt(prev, i, limit));
  /** Corrige excesso (por exemplo depois de reduzir o nível): tira as últimas `n`, por ação explícita da pessoa. */
  const trimTo = (caster: string, field: SlotField, rank: number, keep: number, granted?: (id: string) => boolean) =>
    changeList(caster, field, rank, (prev) => trimSpells(prev, keep, granted));
  const TrimButton = ({ over, onTrim }: { over: number; onTrim: () => void }) => (
    <Box><Pill look="add" onClick={onTrim}>{tr(`Tirar as ${over} últimas (acima do limite)`, `Remove the last ${over} (over the limit)`)}</Pill></Box>
  );
  const removeAt = (caster: string, field: SlotField | 'spellbook', rank: number, i: number) =>
    changeList(caster, field, rank, (prev) => prev.filter((_, j) => j !== i));

  const topRank = (caster: Caster) => caster.perDay.reduce((m, n, r) => (n > 0 ? r : m), 0);
  const ofTradition = (caster: Caster) => {
    // Mysterious Repertoire: qualquer tradição, enquanto a magia de fora ainda não foi escolhida.
    const off = caster.offList ? Object.values(lists(caster.key).repertoire ?? {}).flat().map(entryOf)
      .filter((e) => e && offTradition(caster, e) && !caster.granted?.some((g) => g.id === e.id)).length : 0;
    return spells.filter((s) => s.type === 'spell' && !s.spell?.focus && !isRitual(s) && (off < (caster.offList ?? 0) || !offTradition(caster, s)));
  };
  /** Preparado de livro (grimório, familiar, dirge): prepara do que está no livro, se o livro já tem algo. */
  const entriesOf = (ids: string[]) => [...new Set(ids)].map(entryOf).filter((e): e is RuleEntry => !!e);
  const bookEntries = (caster: Caster) => entriesOf([...(lists(caster.key).spellbook ?? []), ...(caster.granted ?? []).map((g) => g.id)]);
  const fromBook = (caster: Caster) => caster.spellbook || caster.known?.kind === 'book';

  /** Candidatos: da tradição, até o rank (truque só no 0); preparado de livro escolhe do livro. */
  const candidates = (p: NonNullable<Picking>): RuleEntry[] => {
    if (p.field === 'rituals') return spells.filter(isRitual);
    if (p.field === 'focusChoice') {
      const options = compiled.focus.choices.find((c) => c.key === p.choice)?.options ?? [];
      return options.map(entryOf).filter((e): e is RuleEntry => !!e);
    }
    if (p.field === 'innate') {
      const choice = innateChoice(p.choice);
      if (!choice) return [];
      const free = (e: RuleEntry) => !choice.chosen.includes(e.id);
      if (choice.options) return choice.options.map(entryOf).filter((e): e is RuleEntry => !!e && free(e));
      const list = choice.list;
      return spells.filter((s) => s.type === 'spell' && !s.spell?.focus && !isRitual(s) && free(s)
        && (list?.cantrip ? isCantrip(s) : !isCantrip(s) && (list?.rank === undefined || rankOf(s) === list.rank))
        && (!list?.tradition || (s.spell?.traditions ?? []).some((t) => t.toLowerCase() === list.tradition)));
    }
    if (p.field === 'focus0' || p.field === 'focus1') {
      const wantCantrip = p.field === 'focus0';
      return spells.filter((s) => (s.spell?.focus || (s.traits ?? []).includes('Focus')) && isCantrip(s) === wantCantrip);
    }
    const caster = compiled.casters.find((c) => c.key === p.caster);
    if (!caster) return [];
    if (p.field === 'patron') return entriesOf(caster.patronChoice?.options ?? []);
    if (p.field === 'signature') {
      const ranks = p.rank > 0 ? [p.rank] : caster.perDay.flatMap((n, r) => n && r ? [r] : []);
      return entriesOf(ranks.flatMap((r) => [
        ...(lists(caster.key).repertoire?.[r] ?? []), ...(caster.granted ?? []).filter((g) => g.rank === r).map((g) => g.id),
      ])).filter((e) => !(lists(caster.key).signature ?? []).includes(e.id) && !caster.signatures?.some((x) => x.fixed && x.id === e.id) && (p.rank > 0 || !caster.signatureExtra || rankOf(e) <= caster.signatureExtra.maxRank));
    }
    if (p.field === 'curriculumBook') return entriesOf(caster.known?.curriculum?.optionsByRank[p.rank] ?? []);
    if (p.field === 'curriculum') {
      const allowed = caster.restricted?.optionsByRank[p.rank] ?? [];
      return bookEntries(caster).filter((s) => allowed.includes(s.id));
    }
    if (p.field === 'prepared' && caster.restricted?.kind === 'font') return entriesOf(caster.restricted.optionsByRank[p.rank] ?? []);
    const fits = (s: RuleEntry) => (p.rank === 0) === isCantrip(s) && rankOf(s) <= Math.max(p.rank, 1);
    const chosen = lists(caster.key)[p.field === 'repertoire' ? 'repertoire' : 'prepared']?.[String(p.rank)] ?? [];
    const available = (s: RuleEntry) => fits(s) && (!(p.field === 'repertoire' || p.rank === 0) || !chosen.includes(s.id))
      && !(p.field === 'repertoire' && caster.granted?.some((g) => g.id === s.id && g.rank === p.rank));
    if (p.field === 'prepared' && fromBook(caster)) return bookEntries(caster).filter(available);
    if (p.field === 'spellbook' || p.field === 'browse') return ofTradition(caster).filter((s) => rankOf(s) <= topRank(caster)
      && (!p.bookKind || isCantrip(s) === (p.bookKind === 'cantrips')));
    return ofTradition(caster).filter(available);
  };

  const view = (id: string, onRemove?: () => void, removeLabel?: string, slotRank?: number) =>
    setViewing({ id, cast: castFor(entryOf(id), slotRank), onRemove: canEdit ? onRemove : undefined, removeLabel });
  /** As magias escolhidas e um botão para preencher uma vaga livre. */
  const spellChips = (ids: string[], onRemove: (i: number) => void, onAdd: () => void, empty = 1, slotRank?: number, opts?: { onSwap?: (i: number) => void; onCopy?: (i: number) => void }) => (
    <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
      {ids.map((id, i) => (
        <SpellChip key={`${id}-${i}`} entry={entryOf(id)} name={name(id)} up={upOf(id, slotRank)} onOpen={() => view(id, () => onRemove(i), undefined, slotRank)} onRemove={canEdit ? () => onRemove(i) : undefined}
          onSwap={canEdit && opts?.onSwap ? () => opts.onSwap!(i) : undefined} onCopy={canEdit && opts?.onCopy && empty > 0 ? () => opts.onCopy!(i) : undefined} />
      ))}
      {canEdit && empty > 0 && <Pill look="add" onClick={onAdd}>{tr('+ Escolher', '+ Choose')}</Pill>}
    </Box>
  );

  const knownBlock = (caster: Caster) => {
    const known = caster.known;
    const c = lists(caster.key);
    const head = (title: string, right?: ReactNode, kicker = tr('Magias conhecidas', 'Known spells')) => (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <Label>{kicker}</Label>
          <Box component="b" sx={{ font: `700 17px ${displayFont}` }}>{title}</Box>
        </Box>
        {right}
      </Box>
    );
    const foot = (note?: string, source?: string) => (note || source) && (
      <Box sx={{ fontSize: 12, color: ink.secondary }}>{[note, source].filter(Boolean).join(' · ')}</Box>
    );
    const wrap = (children: ReactNode) => (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, p: 1.5, borderRadius: '8px', border: `1px solid ${rule}`, bgcolor: parchment.page }}>{children}</Box>
    );

    if (known?.kind === 'list') {
      const tradition = caster.tradition ? TRADITION_LABEL[caster.tradition] : null;
      return wrap(<>
        {head(tradition ? tr(`Todas da lista ${tradition}`, `The whole ${tradition} list`) : tr('Todas da lista da tradição', 'The whole tradition list'),
          caster.tradition && <Pill onClick={() => setPicking({ caster: caster.key, field: 'browse', rank: 0 })}><BookIcon sx={{ fontSize: 16 }} />{tr('Ver a lista', 'See the list')}</Pill>)}
        <Box sx={{ fontSize: 14 }}>
          {tr(`Você conhece toda magia comum da lista, até o rank ${topRank(caster)}, e escolhe a cada manhã quais preparar. Incomuns e raras só com acesso (Aprender Magia, com o GM).`,
            `You know every common spell on the list, up to rank ${topRank(caster)}, and choose each morning which to prepare. Uncommon and rare spells need access (Learn a Spell, with the GM).`)}
        </Box>
        {foot(undefined, known.source)}
      </>);
    }

    if (known?.kind === 'book' || (!known && caster.spellbook)) {
      const book = c.spellbook ?? [];
      const counts = bookCounts(caster, c, entryOf);
      const entries = book.map((id, i) => ({ id, i, e: entryOf(id) }));
      const curriculum = known?.curriculum;
      const schoolIds = new Set(counts?.curriculum.flatMap((x) => x.ids));
      const cantrips = entries.filter((x) => x.e && isCantrip(x.e));
      const free = entries.filter((x) => !(x.e && isCantrip(x.e)) && !schoolIds.has(x.e?.id ?? x.id));
      const freeRanks = [...new Set(free.map((x) => (x.e ? rankOf(x.e) : 1)))].sort((a, b) => a - b);
      const cantripCount = counts?.cantrips ?? cantrips.length;
      const freeCount = counts?.credited ?? free.length;
      const bookName = known?.name ?? tr('Grimório', 'Spellbook');
      const tradition = caster.tradition ? TRADITION_LABEL[caster.tradition].toLowerCase() : null;
      const count = (have: number, want?: number) => (want !== undefined ? `${have}/${want}` : `${have}`);
      const chips = (list: typeof entries) => list.map((x) => {
        const remove = () => removeAt(caster.key, 'spellbook', 0, x.i);
        return <SpellChip key={`${x.id}-${x.i}`} entry={x.e} name={name(x.id)} onOpen={() => view(x.id, remove, tr(`Tirar do ${bookName.toLowerCase()}`, `Remove from ${bookName.toLowerCase()}`))}
          onRemove={canEdit ? remove : undefined} />;
      });
      const row = (children: ReactNode) => <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>{children}</Box>;
      const section = (key: string, slot: string | undefined, header: ReactNode, children: ReactNode) => (
        <Box key={key} data-builder-slot={slot} sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, pt: 1.25, borderTop: `1px solid ${rule}` }}>{header}{children}</Box>
      );
      const addButton = (full: boolean, onClick: () => void) => canEdit && (
        <Pill look={full ? 'default' : 'add'} onClick={onClick}>{full ? tr('+ Anotar outra', '+ Record another') : tr('+ Escolher', '+ Choose')}</Pill>
      );
      const cantripsFull = known?.cantrips !== undefined && cantripCount >= known.cantrips;
      const freeFull = known?.spells !== undefined && freeCount >= known.spells;
      const slotsNote = counts?.learned.map(({ rank, have, want }) => rank === 1
        ? tr(`rank 1: ${have}/${want}`, `rank 1: ${have}/${want}`)
        : tr(`até o rank ${rank}: ${have}/${want}`, `up to rank ${rank}: ${have}/${want}`)).join(' · ');
      return wrap(<>
        {head(bookName, undefined, tr('Passo 1 · Magias que você conhece', 'Step 1 · Spells you know'))}
        <Box sx={{ fontSize: 14 }}>{tr('Anote aqui tudo o que o personagem aprendeu. No passo 2, você prepara o dia com as magias daqui.',
          'Record everything the character has learned here. In step 2, you prepare your day from these spells.')}</Box>
        {section('cantrips', `spells:${caster.key}:book:cantrips`,
          <RowHead title={tr('Truques', 'Cantrips')} note={tradition ? tr(`qualquer truque da lista ${tradition}`, `any cantrip on the ${tradition} list`) : undefined}
            count={count(cantripCount, known?.cantrips)} full={cantripsFull} />,
          row(<>{chips(cantrips)}{addButton(cantripsFull, () => setPicking({ caster: caster.key, field: 'spellbook', rank: 0, bookKind: 'cantrips' }))}</>))}
        {section('spells', `spells:${caster.key}:book:spells`,
          <RowHead title={curriculum ? tr('Magias à sua escolha', 'Spells of your choice') : tr('Magias', 'Spells')}
            note={slotsNote || (tradition ? tr(`da lista ${tradition}, até o rank ${topRank(caster)}`, `from the ${tradition} list, up to rank ${topRank(caster)}`) : undefined)}
            count={count(freeCount, known?.spells)} full={freeFull} />,
          <>
            {counts?.neededRank && counts.leveled > counts.credited ? <Box sx={{ fontSize: 13, color: status.warning }}>{tr(
              `Há magias de rank alto demais para as vagas que sobram. Escolha magias de rank ${counts.neededRank} ou menor.`,
              `Some spells are too high in rank for the remaining spaces. Choose spells of rank ${counts.neededRank} or lower.`)}</Box> : null}
            {freeRanks.map((r) => (
              <Box key={r} sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                {freeRanks.length > 1 && <Box component="span" sx={{ fontSize: 13, fontWeight: 600, color: ink.secondary }}>{tr(`Rank ${r}`, `Rank ${r}`)}</Box>}
                {row(chips(free.filter((x) => (x.e ? rankOf(x.e) : 1) === r)))}
              </Box>
            ))}
            {canEdit && row(addButton(freeFull, () => setPicking({ caster: caster.key, field: 'spellbook', rank: 0, bookKind: 'spells' })))}
          </>)}
        {curriculum && counts && section('school', undefined,
          <RowHead title={tr('Magias da escola', 'School spells')} note={tr('a mais, só do currículo da sua escola arcana', 'extra, only from your arcane school\'s curriculum')}
            count={count(schoolIds.size, curriculum.spells)} full={schoolIds.size >= curriculum.spells} />,
          counts.curriculum.map(({ rank, want, options, ids }) => (
            <Box key={rank} data-builder-slot={`spells:${caster.key}:book:curriculum:${rank}`} sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
              <Box component="span" sx={{ fontSize: 13, fontWeight: 600, color: ink.secondary }}>{tr(`Rank ${rank}`, `Rank ${rank}`)} · {ids.length}/{want}{ids.length >= want ? ' ✓' : ''}</Box>
              {row(<>
                {chips(entries.filter((x) => ids.includes(x.e?.id ?? x.id)))}
                {canEdit && options > 0 && ids.length < want && <Pill look="add" onClick={() => setPicking({ caster: caster.key, field: 'curriculumBook', rank })}>{tr('+ Escolher', '+ Choose')}</Pill>}
              </>)}
            </Box>
          )))}
        {(caster.granted?.length || caster.patronChoice) ? section('granted', caster.patronChoice?.key,
          <RowHead title={tr('Concedidas', 'Granted')} note={tr('entram sozinhas, fora da conta', 'added automatically, outside the count')} />,
          row(<>
            {caster.granted?.map((g) => <SpellChip key={g.id} entry={entryOf(g.id)} name={name(g.id)} from={g.from} onOpen={() => view(g.id)} />)}
            {caster.patronChoice && canEdit && <Pill look="add" onClick={() => setPicking({ caster: caster.key, field: 'patron', rank: 1, choice: caster.patronChoice?.key })}>
              {caster.patronChoice.chosen ? tr('Trocar magia da lição', 'Change lesson spell') : tr('Escolher magia da lição', 'Choose lesson spell')}
            </Pill>}
          </>)) : null}
        {foot(curriculum ? undefined : known?.note, known?.source ? tr(`Regra: ${known.source}`, `Rule: ${known.source}`) : undefined)}
      </>);
    }

    if (caster.type === 'spontaneous') {
      const apparition = caster.key === APPARITION_CASTER;
      const attuned = [...new Map(compiled.classChoices.flatMap((slot) => {
        const entry = slot.type === 'apparition' && slot.level <= state.level && slot.chosen ? index.get(slot.chosen) : undefined;
        return entry ? [[entry.id, entry] as const] : [];
      })).values()];
      const dual = state.level >= 9 && compiled.classChoices.some((slot) => slot.type === 'practice' && slot.chosen && index.get(slot.chosen)?.name === 'Medium');
      const [primary, secondary] = primaryApparitions(state, attuned, dual);
      const rows = caster.perDay.map((n, r) => ({ n, r, want: slotLimit(caster, 'repertoire', r) }))
        .filter(({ n, r, want }) => n > 0 || want > 0 || c.repertoire?.[String(r)]?.length);
      return wrap(<>
        {head(known?.name ?? tr('Repertório', 'Repertoire'))}
        {apparition && primary && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          <TextField select size="small" label={tr('Aparição primária', 'Primary apparition')} value={primary.id} disabled={!canEdit}
            onChange={(e) => setChoice(update, PRIMARY_APPARITION, { id: e.target.value })}>
            {attuned.map((entry) => <MenuItem key={entry.id} value={entry.id}>{entry.name}</MenuItem>)}
          </TextField>
          {dual && <TextField select size="small" label={tr('Segunda aparição primária', 'Second primary apparition')} value={secondary?.id ?? ''} disabled={!canEdit}
            onChange={(e) => setChoice(update, SECOND_PRIMARY_APPARITION, e.target.value ? { id: e.target.value } : null)}>
            <MenuItem value="">{tr('Nenhuma', 'None')}</MenuItem>
            {attuned.filter((entry) => entry.id !== primary.id).map((entry) => <MenuItem key={entry.id} value={entry.id}>{entry.name}</MenuItem>)}
          </TextField>}
        </Box>}
        {apparition ? <Box sx={{ fontSize: 14 }}>{tr('Escolha as aparições sintonizadas na aba Classe. A primária concede sua magia de receptáculo. Se mudar a primária ao Recuperar Foco, atualize a escolha aqui.', 'Choose your attuned apparitions on the Class tab. The primary apparition grants its vessel spell. If you change your primary when you Refocus, update the choice here.')}</Box>
          : <Box sx={{ fontSize: 14 }}>{tr('Escolha as magias que você conhece em cada rank. Para trocar uma, use ↔ (a posição fica) ou × para liberar a vaga.',
          'Choose the spells you know at each rank. To replace one, use ↔ (it keeps its place) or × to free the space.')}</Box>}
        {rows.map(({ n, r, want }) => {
          const all = c.repertoire?.[String(r)] ?? [];
          // As concedidas pela subclasse entram sozinhas, sem ×; a mesma magia escolhida à mão (importação) não conta de novo.
          const granted = (caster.granted ?? []).filter((g) => g.rank === r);
          const own = all.map((id, i) => ({ id, i })).filter((x) => !granted.some((g) => g.id === x.id));
          const left = want - own.length;
          return (
            <Box key={r} data-builder-slot={`spells:${caster.key}:${r}`} sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
              <RowHead title={r === 0 ? tr('Truques', 'Cantrips') : tr(`Rank ${r}`, `Rank ${r}`)}
                note={r > 0 ? tr(`${n} espaço${n === 1 ? '' : 's'} por dia`, `${n} slot${n === 1 ? '' : 's'} per day`) : tr(`à vontade · elevados ao rank ${autoRank}`, `at will · heightened to rank ${autoRank}`)}
                count={apparition ? undefined : `${own.length}/${want}`} full={left === 0} over={left < 0} />
              {granted.length > 0 && (
                <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
                  {granted.map((g) => <SpellChip key={g.id} entry={entryOf(g.id)} name={name(g.id)} from={g.from} up={upOf(g.id, r || undefined)} onOpen={() => view(g.id, undefined, undefined, r || undefined)} />)}
                </Box>
              )}
              <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
                {own.map(({ id, i }) => (
                  <SpellChip key={`${id}-${i}`} entry={entryOf(id)} name={name(id)} up={upOf(id, r || undefined)} onOpen={() => view(id, () => removeAt(caster.key, 'repertoire', r, i), undefined, r || undefined)}
                    onRemove={canEdit ? () => removeAt(caster.key, 'repertoire', r, i) : undefined}
                    onSwap={canEdit ? () => setPicking({ caster: caster.key, field: 'repertoire', rank: r, replaceAt: i, replaceId: id }) : undefined} />
                ))}
                {canEdit && left > 0 && <Pill look="add" onClick={() => setPicking({ caster: caster.key, field: 'repertoire', rank: r })}>{tr('+ Escolher', '+ Choose')}</Pill>}
              </Box>
              {canEdit && left < 0 && <TrimButton over={-left} onTrim={() => trimTo(caster.key, 'repertoire', r, want, (x) => granted.some((g) => g.id === x))} />}
            </Box>
          );
        })}
        {foot(known?.note, known?.source ? tr(`Regra: ${known.source}`, `Rule: ${known.source}`) : undefined)}
      </>);
    }
    return null;
  };

  const preparedBlock = (caster: Caster) => {
    const c = lists(caster.key);
    const ranks = caster.perDay.map((_, r) => ({ n: slotLimit(caster, 'prepared', r), r })).filter(({ n, r }) => n > 0 || c.prepared?.[String(r)]?.length);
    const restrictedKey = `${caster.key}:curriculum`;
    const restrictedChoices = lists(restrictedKey).prepared ?? {};
    const restricted = caster.restricted?.kind === 'curriculum' ? caster.restricted : undefined;
    const restrictedRanks = caster.perDay.map((_, r) => ({ r, n: restricted?.perDay[r] ?? 0 })).filter(({ n, r }) => n || restrictedChoices[r]?.length);
    const book = caster.known?.kind === 'book' || caster.spellbook;
    const allRanks = [...new Set([...ranks, ...restrictedRanks].map(({ r }) => r))].sort((a, b) => a - b);
    const commonSlots = (r: number) => {
      const n = ranks.find((x) => x.r === r)?.n;
      if (n === undefined) return null;
      const chosen = caster.automaticPrepared?.[r] ?? c.prepared?.[String(r)] ?? [];
      const left = n - chosen.length;
      return (
        <Box data-builder-slot={`spells:${caster.key}:${r}`} sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
          <RowHead title={r === 0 ? tr('Truques', 'Cantrips') : tr(`Rank ${r}`, `Rank ${r}`)}
            note={r > 0 ? tr(`${n} por dia`, `${n} per day`) : tr(`${n} preparados · elevados ao rank ${autoRank}`, `${n} prepared · heightened to rank ${autoRank}`)} count={`${chosen.length}/${n}`} full={left === 0} over={left < 0} />
          {caster.automaticPrepared?.[r]
            ? <Box sx={{ display: 'flex', gap: .75, flexWrap: 'wrap' }}>{[...new Set(chosen)].map((id) =>
              <SpellChip key={id} entry={entryOf(id)} name={name(id)} from={`×${chosen.filter((x) => x === id).length}`} onOpen={() => view(id, undefined, undefined, r)} />)}</Box>
            : spellChips(chosen, (i) => removeAt(caster.key, 'prepared', r, i), () => setPicking({ caster: caster.key, field: 'prepared', rank: r }), left, r || undefined,
              { onSwap: (i) => setPicking({ caster: caster.key, field: 'prepared', rank: r, replaceAt: i, replaceId: chosen[i] }), onCopy: r > 0 ? (i) => copyAt(caster.key, r, i, n) : undefined })}
          {canEdit && left < 0 && !caster.automaticPrepared?.[r] && <TrimButton over={-left} onTrim={() => trimTo(caster.key, 'prepared', r, n)} />}
        </Box>
      );
    };
    /** A vaga a mais da escola fica junto do rank dela, recuada: é do mesmo rank, mas só aceita magia do currículo. */
    const schoolSlot = (r: number) => {
      const n = restrictedRanks.find((x) => x.r === r)?.n;
      if (n === undefined) return null;
      const chosen = restrictedChoices[r] ?? [];
      return (
        <Box data-builder-slot={`spells:${restrictedKey}:${r}`} sx={{ display: 'flex', flexDirection: 'column', gap: .75, pl: 1.5, borderLeft: `2px solid ${gold.main}` }}>
          <RowHead title={r ? tr('Vaga da escola', 'School slot') : tr('Truque da escola', 'School cantrip')}
            note={r ? tr(`rank ${r}, só magia da escola`, `rank ${r}, school spells only`) : tr('a mais, só da escola', 'extra, school only')}
            count={`${chosen.length}/${n}`} full={chosen.length === n} over={chosen.length > n} />
          {spellChips(chosen, (i) => removeAt(restrictedKey, 'prepared', r, i), () => setPicking({ caster: caster.key, field: 'curriculum', rank: r }), n - chosen.length, r || undefined,
            { onSwap: (i) => setPicking({ caster: caster.key, field: 'curriculum', rank: r, replaceAt: i, replaceId: chosen[i] }) })}
        </Box>
      );
    };
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column' }}>
          <Label>{book ? tr('Passo 2 · Preparadas hoje', 'Step 2 · Prepared today') : tr('Preparadas hoje', 'Prepared today')}</Label>
          <Box sx={{ fontSize: 13, color: ink.secondary }}>
            {caster.automaticPrepared ? tr('Magias concedidas pela Fonte Divina.', 'Spells granted by Divine Font.')
              : book ? tr(`Escolha uma magia por vaga do ${(caster.known?.name ?? tr('Grimório', 'Spellbook')).toLowerCase()}.`, `Choose one spell from your ${(caster.known?.name ?? 'spellbook').toLowerCase()} per slot.`)
                : tr('Escolha uma magia da lista por vaga.', 'Choose one spell from the list per slot.')}
            {' '}{tr('Escolha truques diferentes. Magias de rank 1 ou maior podem ocupar mais de uma vaga.', 'Choose distinct cantrips. Spells of rank 1 or higher can fill more than one slot.')}
            {' '}{tr('Magia de rank menor num espaço maior sobe para o rank do espaço (↑).', 'A lower-rank spell in a higher slot is heightened to the slot\'s rank (↑).')}
            {' '}{tr('Use × para liberar uma vaga.', 'Use × to free up a slot.')}
          </Box>
        </Box>
        {book && <BalanceTable rows={spellBalance(caster, state, entryOf)} title={tr('Vagas do dia', 'Slots for the day')} />}
        {allRanks.map((r) => <Fragment key={r}>{commonSlots(r)}{schoolSlot(r)}</Fragment>)}
      </Box>
    );
  };

  const signatureBlock = (caster: Caster) => {
    const raw = lists(caster.key).signature ?? [];
    if (!caster.signatureRanks?.length && !caster.signatureCount && !raw.length) return null;
    const signatures = caster.signatures ?? [];
    const remove = (id: string) => update((s) => {
      const current = s.spellcasting[caster.key] ?? {};
      return { ...s, spellcasting: { ...s.spellcasting, [caster.key]: { ...current, signature: (current.signature ?? []).filter((x) => x !== id) } } };
    });
    const ranks = caster.signatureRanks ?? [];
    const chips = (selected: typeof signatures) => selected.map((signature) => (
      <SpellChip key={signature.id} entry={entryOf(signature.id)} name={name(signature.id)}
        from={tr(`ranks ${signature.ranks.join(', ')}`, `ranks ${signature.ranks.join(', ')}`)}
        onOpen={() => view(signature.id, undefined, undefined, signature.learnedRank)}
        onRemove={canEdit && raw.includes(signature.id) ? () => remove(signature.id) : undefined}
        onSwap={canEdit && raw.includes(signature.id) ? () => setPicking({ caster: caster.key, field: 'signature', rank: !signature.extra && ranks.includes(signature.learnedRank) ? signature.learnedRank : 0, replaceId: signature.id }) : undefined} />
    ));
    const invalid = raw.filter((id) => !signatures.some((s) => s.id === id));
    return <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      <Label>{tr('Magias de assinatura', 'Signature spells')}</Label>
      {ranks.map((rank) => (
        <Box key={rank} data-builder-slot={`spells:${caster.key}:signature:${rank}`} sx={{ display: 'flex', flexWrap: 'wrap', gap: .75 }}>
          {chips(signatures.filter((s) => s.learnedRank === rank && !s.extra))}
          {canEdit && !caster.signatureAll && <Pill look="add" onClick={() => setPicking({ caster: caster.key, field: 'signature', rank })}>
            {tr(`Escolher assinatura de rank ${rank}`, `Choose rank ${rank} signature spell`)}
          </Pill>}
        </Box>
      ))}
      {caster.signatureExtra && <Box data-builder-slot={`spells:${caster.key}:signature:extra`} sx={{ display: 'flex', flexWrap: 'wrap', gap: .75 }}>
        {chips(signatures.filter((s) => s.extra))}
        {canEdit && signatures.filter((s) => s.extra).length < caster.signatureExtra.count && <Pill look="add" onClick={() => setPicking({ caster: caster.key, field: 'signature', rank: 0 })}>
          {tr(`Escolher assinatura extra (rank ${caster.signatureExtra.maxRank} ou menor)`, `Choose extra signature spell (rank ${caster.signatureExtra.maxRank} or lower)`)}
        </Pill>}
      </Box>}
      {caster.signatureCount !== undefined && <Box data-builder-slot={`spells:${caster.key}:signature`} sx={{ display: 'flex', flexWrap: 'wrap', gap: .75 }}>
        {chips(signatures)}
        {canEdit && signatures.filter((s) => !s.fixed).length < caster.signatureCount && <Pill look="add" onClick={() => setPicking({ caster: caster.key, field: 'signature', rank: 0 })}>
          {tr('Escolher assinatura', 'Choose signature spell')}
        </Pill>}
      </Box>}
      {invalid.length > 0 && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: .75 }}>{invalid.map((id) =>
        <SpellChip key={id} entry={entryOf(id)} name={name(id)} from={tr('fora das opções atuais', 'outside current options')} onOpen={() => view(id)} onRemove={canEdit ? () => remove(id) : undefined} />)}</Box>}
    </Box>;
  };

  // CD e ataque de magia (Player Core pg. 298): proficiência de conjuração + atributo (+10 na CD); o resto vem de itens/talentos.
  const spellParts = (caster: Pick<Caster, 'rank' | 'attribute' | 'dc' | 'attack'>, dc: boolean) => {
    const prof = proficiencyBonus(caster.rank, compiled.level);
    const mod = compiled.attributes.mod[caster.attribute];
    const parts = [...(dc ? [{ label: tr('Base', 'Base'), value: 10 }] : []), { label: rankName(caster.rank), value: prof }, { label: attributeLabel(caster.attribute), value: mod }];
    const rest = (dc ? caster.dc - 10 : caster.attack) - prof - mod;
    return rest ? [...parts, { label: tr('Outros', 'Other'), value: rest }] : parts;
  };
  const casterCard = (caster: Caster) => {
    const isArchetype = caster.key.startsWith('archetype:');
    const traditionKey = isArchetype ? caster.key.replace('archetype:', 'spell-tradition-') : 'spell-tradition';
    const archetypeClass = isArchetype ? core.classes.find((entry) => entry.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') === caster.key.slice('archetype:'.length)) : undefined;
    const traditions = caster.traditionOptions ?? (isArchetype ? archetypeClass : index.get(state.class.id))?.class?.casting?.traditions ?? [];
    const needsTradition = compiled.pending.some((p) => p.key === traditionKey)
      || (caster.key === 'class' || isArchetype) && !!caster.tradition && traditionKey in state.choices
        && state.choices[traditionKey] && 'value' in state.choices[traditionKey] && state.choices[traditionKey].value === caster.tradition
        // O eidolon Dragon responde na aba Companheiros.
        && !state.companions.some((pet) => pet.kind === 'eidolon' && pet.choices.tradition);
    const color = caster.tradition ? TRADITION_COLORS[caster.tradition] : ink.secondary;
    return (
      <Box key={caster.key} sx={[cardSx, { overflow: 'hidden' }]}>
        <BandHead right={caster.tradition ? TRADITION_LABEL[caster.tradition] : tr('tradição a escolher', 'tradition to choose')}><Crest size={34}><BookIcon /></Crest> {caster.key === APPARITION_CASTER ? tr('Aparições do Animist', 'Animist Apparitions') : caster.name}</BandHead>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, minmax(0, 1fr))' }, textAlign: 'center', p: 1, gap: 1, '& > div': { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: .25, bgcolor: tint.arcane, borderRadius: 3, py: 1, overflowWrap: 'anywhere' } }}>
          <Box>
            <Breakdown value={String(caster.dc)} label={tr('CD de magia', 'Spell DC')} parts={spellParts(caster, true)} sx={{ fontSize: 22 }} /><Label>{tr('CD', 'DC')}</Label>
          </Box>
          <Box>
            <Breakdown value={signed(caster.attack)} label={tr('Ataque de magia', 'Spell attack')} parts={spellParts(caster, false)} sx={{ fontSize: 22 }} /><Label>{tr('Ataque', 'Attack')}</Label>
          </Box>
          <Box><Box sx={{ fontSize: 15, fontWeight: 700, pt: 0.5 }}>{caster.type === 'prepared' ? tr('Preparado', 'Prepared') : tr('Espontâneo', 'Spontaneous')}</Box><Label>{tr('Lista', 'List')}</Label></Box>
          <Box><Box sx={{ fontSize: 15, fontWeight: 700, pt: 0.5, color }}>{attributeLabel(caster.attribute)}</Box><Label>{tr('Atributo', 'Attribute')}</Label></Box>
        </Box>
        <Box sx={{ p: 1.5, display: 'flex', flexDirection: 'column', gap: 1.75 }}>
          {needsTradition && (
            <TextField select size="small" data-builder-slot={traditionKey} label={isArchetype ? tr('Tradição do arquétipo', 'Archetype tradition') : tr('Tradição (pela subclasse)', 'Tradition (from the subclass)')} sx={{ minWidth: 220, alignSelf: 'flex-start' }}
              value={caster.tradition ?? ''} disabled={!canEdit}
              onChange={(e) => setChoice(update, traditionKey, e.target.value ? { value: e.target.value } : null)}>
              <MenuItem value="">{tr('Escolher…', 'Choose…')}</MenuItem>
              {(traditions.length ? traditions : Object.keys(TRADITION_LABEL)).map((t) => <MenuItem key={t} value={t}>{TRADITION_LABEL[t] ?? t}</MenuItem>)}
            </TextField>
          )}
          {caster.attributeChoice && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, alignSelf: 'flex-start', maxWidth: 1 }}>
              <TextField select size="small" data-builder-slot={caster.attributeChoice.key} label={tr('Atributo de conjuração', 'Spellcasting attribute')}
                value={caster.attribute} disabled={!canEdit} sx={{ minWidth: 180, maxWidth: 1 }}
                onChange={(e) => setChoice(update, caster.attributeChoice!.key, { value: e.target.value })}>
                {caster.attributeChoice.options.map((a) => <MenuItem key={a} value={a}>{attributeLabel(a)}</MenuItem>)}
              </TextField>
              <Box sx={{ fontSize: 12, color: ink.secondary }}>{tr('É o atributo que você usou para cumprir o pré-requisito da dedicação.', 'It is the attribute you used to meet the dedication prerequisite.')}</Box>
            </Box>
          )}
          {caster.fontChoice && caster.fontChoice.options.length > 1 && (
            <TextField select size="small" data-builder-slot={caster.fontChoice.key} label={tr('Fonte Divina', 'Divine Font')}
              value={caster.fontChoice.chosen ?? ''} disabled={!canEdit} sx={{ alignSelf: 'flex-start', minWidth: 180 }}
              onChange={(e) => setChoice(update, caster.fontChoice!.key, e.target.value ? { value: e.target.value } : null)}>
              <MenuItem value="">{tr('Escolher…', 'Choose…')}</MenuItem>
              {caster.fontChoice.options.map((option) => (
                <MenuItem key={option} value={option}>{option === 'heal' ? tr('Curar', 'Heal') : tr('Ferir', 'Harm')}</MenuItem>
              ))}
            </TextField>
          )}
          {caster.source && <Box sx={{ fontSize: 12, color: ink.secondary }}>{tr(`Tabela: ${caster.source} · ${rankName(caster.rank)}`, `Table: ${caster.source} · ${rankName(caster.rank)}`)}</Box>}
          {!(caster.type === 'prepared' && fromBook(caster)) && <BalanceTable rows={spellBalance(caster, state, entryOf)} />}
          <CasterNotes notes={explainCaster(caster, compiled.level, name)} />
          {knownBlock(caster)}
          {caster.type === 'prepared' ? preparedBlock(caster) : signatureBlock(caster)}
          <SpellWarnings warnings={compiled.warnings.filter((w) => w.ref === `spells:${caster.key}` ||
            w.ref?.startsWith(`spells:${caster.key}:`) && (caster.key !== 'class' || w.ref !== 'spells:class:font' && !w.ref.startsWith('spells:class:font:')))}
            action={canEdit ? (w) => {
              const field = w.code === 'SPELL_FIELD_MISMATCH' ? w.ref?.split(':field:')[1] : undefined;
              return field ? <Pill look="add" onClick={() => update((st) => ({ ...st, spellcasting: clearSpellField(st.spellcasting, caster.key, field as 'repertoire') }))}>{tr('Remover', 'Remove')}</Pill> : null;
            } : undefined} />
        </Box>
      </Box>
    );
  };

  // Magias inatas (Player Core pg. 298): uma fonte por cartão, com as fixas, as escolhas e a tradição quando é do jogador.
  const innateChoice = (key?: string): InnateChoice | undefined =>
    key ? compiled.innate.flatMap((c) => c.choices).find((c) => c.key === key) : undefined;
  const usesLabel = (uses: number) => uses === 0 ? tr('à vontade', 'at will') : uses === 1 ? tr('1×/dia', '1/day') : tr(`${uses}×/dia`, `${uses}/day`);
  const innateCard = (c: InnateCaster) => {
    const color = c.tradition ? TRADITION_COLORS[c.tradition] : ink.secondary;
    const traditionChoice = c.choices.find((x) => x.tradition)?.tradition;
    return (
      <Box key={c.key} sx={[cardSx, { overflow: 'hidden' }]}>
        <BandHead right={c.tradition ? TRADITION_LABEL[c.tradition] : tr('tradição a conferir', 'tradition to check')}>{tr(`Inatas · ${c.name}`, `Innate · ${c.name}`)}</BandHead>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', textAlign: 'center', p: 1, gap: 1, '& > div': { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: .25, bgcolor: tint.arcane, borderRadius: 3, py: 1, overflowWrap: 'anywhere' } }}>
          <Box><Breakdown value={String(c.dc)} label={tr('CD de magia', 'Spell DC')} parts={spellParts(c, true)} sx={{ fontSize: 22 }} /><Label>{tr('CD', 'DC')}</Label></Box>
          <Box><Breakdown value={signed(c.attack)} label={tr('Ataque de magia', 'Spell attack')} parts={spellParts(c, false)} sx={{ fontSize: 22 }} /><Label>{tr('Ataque', 'Attack')}</Label></Box>
          <Box><Box sx={{ fontSize: 15, fontWeight: 700, pt: 0.5, color }}>{attributeLabel(c.attribute)}</Box><Label>{tr('Atributo', 'Attribute')}</Label></Box>
        </Box>
        <Box sx={{ p: 1.5, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
          {traditionChoice && (
            <TextField select size="small" data-builder-slot={traditionChoice.key} label={tr('Tradição', 'Tradition')} sx={{ minWidth: 200, alignSelf: 'flex-start' }}
              value={traditionChoice.chosen ?? ''} disabled={!canEdit}
              onChange={(e) => setChoice(update, traditionChoice.key, e.target.value ? { value: e.target.value } : null)}>
              <MenuItem value="">{tr('Escolher…', 'Choose…')}</MenuItem>
              {traditionChoice.options.map((t) => <MenuItem key={t} value={t}>{TRADITION_LABEL[t] ?? t}</MenuItem>)}
            </TextField>
          )}
          {c.spells.length > 0 && (
            <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
              {c.spells.map((sp, i) => {
                const e = entryOf(sp.id);
                const choice = c.choices.find((x) => x.chosen.includes(sp.id));
                const slot = choice && Object.keys(state.choices).find((k) => k.startsWith(`${choice.key}:`) && (state.choices[k] as { id?: string }).id === sp.id);
                const clear = slot ? () => setChoice(update, slot, null) : undefined;
                const cantrip = e ? isCantrip(e) : false;
                return (
                  <SpellChip key={`${sp.id}-${i}`} entry={entryOf(sp.id)} name={name(sp.id)} from={`${cantrip ? tr(`truque ${sp.rank}`, `cantrip ${sp.rank}`) : tr(`rank ${sp.rank}`, `rank ${sp.rank}`)} · ${usesLabel(sp.uses)}`}
                    onOpen={() => setViewing({ id: sp.id, cast: { rank: sp.rank, auto: cantrip }, onRemove: canEdit ? clear : undefined, removeLabel: tr('Trocar a escolha', 'Change the choice') })}
                    onRemove={canEdit && clear ? clear : undefined}
                    onSwap={canEdit && choice && slot ? () => setPicking({ caster: c.key, field: 'innate', rank: 0, choice: choice.key, replaceId: sp.id }) : undefined} />
                );
              })}
            </Box>
          )}
          {c.choices.filter((x) => x.chosen.length < x.count).map((x) => (
            <SlotCard key={x.key} slotKey={x.key} look="todo" kicker={tr(`Nível ${x.level || 1} · ${x.label}`, `Level ${x.level || 1} · ${x.label}`)}
              name={x.options
                ? tr(`Escolher ${x.count - x.chosen.length} entre ${x.options.length} magias`, `Choose ${x.count - x.chosen.length} of ${x.options.length} spells`)
                : x.list?.cantrip
                  ? tr(`Escolher um truque${x.list.tradition ? ` da lista ${TRADITION_LABEL[x.list.tradition].toLowerCase()}` : ''}`, `Choose a cantrip${x.list.tradition ? ` from the ${TRADITION_LABEL[x.list.tradition].toLowerCase()} list` : ''}`)
                  : tr(`Escolher uma magia${x.list?.rank ? ` de rank ${x.list.rank}` : ''}${x.list?.tradition ? ` da lista ${TRADITION_LABEL[x.list.tradition].toLowerCase()}` : ''}`, `Choose a${x.list?.rank ? ` rank ${x.list.rank}` : ''} spell${x.list?.tradition ? ` from the ${TRADITION_LABEL[x.list.tradition].toLowerCase()} list` : ''}`)}
              trailing={<PendCount n={x.count - x.chosen.length} />}
              onClick={canEdit ? () => setPicking({ caster: c.key, field: 'innate', rank: 0, choice: x.key }) : undefined} />
          ))}
          <Box sx={{ fontSize: 12, color: ink.secondary }}>
            {tr(`Treinado em ataque e CD de magia inatos (especialista no 12º nível); ${attributeLabel(c.attribute)}${c.attribute === 'cha' ? ', salvo o texto dizer outro atributo' : ', pelo texto'}. Truques sobem à metade do nível; as outras só se elevam quando o texto manda. Player Core pg. 298.`,
              `Trained in innate spell attack and DC (expert at 12th level); ${attributeLabel(c.attribute)}${c.attribute === 'cha' ? ' unless the text says otherwise' : ', per the text'}. Cantrips are heightened to half your level; other spells are heightened only when the text says so. Player Core pg. 298.`)}
          </Box>
        </Box>
      </Box>
    );
  };

  const focus = compiled.focus;
  const focusChoices = lists('focus').repertoire ?? {};
  const learned = lists('rituals').spellbook ?? [];
  const pickingCaster = picking && compiled.casters.find((c) => c.key === picking.caster);
  const bookOf = (p: NonNullable<Picking>) => new Set((p.field === 'rituals' ? learned : lists(p.caster).spellbook) ?? []);
  const pickerTitle = (p: NonNullable<Picking>) => {
    if (p.replaceId) return tr(`Trocar ${name(p.replaceId)} por…`, `Swap ${name(p.replaceId)} for…`);
    if (p.field === 'rituals') return tr('Rituais', 'Rituals');
    if (p.field === 'browse') return pickingCaster?.known?.name ?? tr('Lista', 'List');
    if (p.field === 'signature') return tr('Escolher magia de assinatura', 'Choose signature spell');
    if (p.field === 'patron') return tr('Magia da lição do patrono', 'Patron lesson spell');
    if (p.field === 'curriculumBook') return tr(`Magias da escola · rank ${p.rank}`, `School spells · rank ${p.rank}`);
    if (p.field === 'curriculum') return p.rank ? tr(`Preparar magia da escola · rank ${p.rank}`, `Prepare school spell · rank ${p.rank}`) : tr('Preparar truque da escola', 'Prepare school cantrip');
    if (p.field === 'spellbook') {
      const bookName = pickingCaster?.known?.name ?? tr('Grimório', 'Spellbook');
      return p.bookKind === 'cantrips' ? tr(`${bookName} · truques`, `${bookName} · cantrips`) : tr(`${bookName} · magias`, `${bookName} · spells`);
    }
    if (p.field === 'focusChoice') return tr(`Magia de foco — ${compiled.focus.choices.find((c) => c.key === p.choice)?.from ?? ''}`, `Focus spell — ${compiled.focus.choices.find((c) => c.key === p.choice)?.from ?? ''}`);
    if (p.field.startsWith('focus')) return tr('Magias de foco', 'Focus spells');
    if (p.field === 'innate') return tr(`Magia inata — ${innateChoice(p.choice)?.label ?? ''}`, `Innate spell — ${innateChoice(p.choice)?.label ?? ''}`);
    if (p.field === 'repertoire') return p.rank === 0 ? tr('Repertório — truques', 'Repertoire — cantrips') : tr(`Repertório — rank ${p.rank}`, `Repertoire — rank ${p.rank}`);
    return p.rank === 0 ? tr('Preparar — truques', 'Prepare — cantrips') : tr(`Preparar — rank ${p.rank}`, `Prepare — rank ${p.rank}`);
  };
  const toggling = picking && (picking.field === 'rituals' || picking.field === 'spellbook' || picking.field === 'curriculumBook');
  const selectedRank = picking && (picking.field === 'prepared' || picking.field === 'repertoire' || picking.field === 'curriculum') ? picking.rank : 0;
  const rankGroups = selectedRank > 1 ? Array.from({ length: selectedRank }, (_, i) => {
    const rank = selectedRank - i;
    return { key: rank, label: rank === selectedRank ? tr(`Rank ${rank}`, `Rank ${rank}`) : tr(`Rank ${rank} ↑`, `Rank ${rank} ↑`),
      matches: (e: RuleEntry) => rankOf(e) === rank };
  }) : undefined;
  // Glossário que acompanha o personagem: só os termos dos conjuradores, do foco e das inatas que ele tem.
  const terms = [
    ...(compiled.casters.length ? [{ term: GLOSSARY.spellSlots, label: tr('Espaços de magia', 'Spell slots') }] : []),
    ...(compiled.casters.some((c) => c.type === 'prepared') ? [{ term: GLOSSARY.prepared, label: tr('Preparadas', 'Prepared') }] : []),
    ...(compiled.casters.some((c) => c.type !== 'prepared') ? [{ term: GLOSSARY.spontaneous, label: tr('Espontâneas', 'Spontaneous') }] : []),
    { term: GLOSSARY.cantrips, label: tr('Truques', 'Cantrips') },
    { term: GLOSSARY.heightened, label: tr('Elevação', 'Heightening') },
    ...(focus.points > 0 || focus.spells.length || focus.cantrips.length ? [{ term: GLOSSARY.focus, label: tr('Magias de foco', 'Focus spells') }] : []),
    ...(compiled.innate.length ? [{ term: GLOSSARY.innate, label: tr('Inatas', 'Innate') }] : []),
  ];
  return (
    <Stack spacing={1.5}>
      <TermStrip terms={terms} />
      <Box sx={[cardSx, { px: 1.5, py: 1.25 }]}>
        <Label>{tr('Símbolos de conjuração', 'Cast symbols')}</Label>
        <Box component="ul" sx={{ m: 0, mt: 0.5, p: 0, listStyle: 'none', display: 'flex', gap: '4px 16px', flexWrap: 'wrap', fontSize: 13 }}>
          {ACTION_LEGEND.map(({ action, label }) => (
            <Box component="li" key={label} sx={{ display: 'flex', alignItems: 'baseline', gap: 0.75 }}>
              <Box component="span" aria-hidden><ActionGlyph actions={action} /></Box>{label}
            </Box>
          ))}
        </Box>
      </Box>
      {notice && <Box role="status" sx={{ color: status.warning, fontSize: 13 }}>{notice}</Box>}
      {compiled.casters.length === 0 && (
        <Typography color="text.secondary">{tr('Esta classe não conjura magias por espaço. Magias de foco ficam abaixo.', 'This class has no spell slots. Focus spells are below.')}</Typography>
      )}
      {compiled.casters.map(casterCard)}
      {compiled.innate.map(innateCard)}
      {compiled.warnings.filter((w) => w.code === 'SPELL_ORPHAN').map((w) => {
        const key = (w.ref ?? '').replace('spells:orphan:', '');
        return (
          <Box key={key} data-builder-slot={w.ref} sx={[cardSx, { p: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }]}>
            <Label>{tr('Magias sem fonte', 'Spells without a source')}</Label>
            <SpellWarnings warnings={[w]} />
            {/* Catálogo ainda carregando: estado transitório, sem botão de apagar. */}
            {canEdit && compiled.missingRefs.length === 0 && <Box><Pill look="add" onClick={() => update((st) => ({ ...st, spellcasting: removeSpellSource(st.spellcasting, key) }))}>{tr('Remover estas magias', 'Remove these spells')}</Pill></Box>}
          </Box>
        );
      })}

      <Box sx={[cardSx, { p: 1.5, display: 'flex', flexDirection: 'column', gap: 1.25 }]}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <Crest size={36}><AutoAwesome /></Crest>
          <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', overflowWrap: 'anywhere' }}>
            <Label>{tr('Magias de foco', 'Focus spells')}</Label>
            <Box component="b">{tr(`Lançadas no rank ${focus.heightened}`, `Cast at rank ${focus.heightened}`)}</Box>
          </Box>
          <Box component="span" role="img" aria-label={tr(`${focus.points} ponto(s) de foco`, `${focus.points} focus point(s)`)} sx={{ display: 'flex', gap: '3px' }}>
            {Array.from({ length: 3 }, (_, i) => (
              <Box key={i} component="span" sx={{ width: 15, height: 15, borderRadius: '3px', transform: 'rotate(45deg)', mx: .35, '@media (prefers-reduced-motion: no-preference)': { transition: 'background-color 240ms, box-shadow 240ms' }, boxShadow: i < focus.points ? `0 0 8px ${TRADITION_COLORS.divine}55` : 'none', border: `1px solid ${i < focus.points ? TRADITION_COLORS.divine : rule}`, bgcolor: i < focus.points ? TRADITION_COLORS.divine : 'transparent' }} />
            ))}
          </Box>
          <Box component="b" sx={{ fontVariantNumeric: 'tabular-nums' }}>{focus.points}</Box>
        </Box>
        <Box sx={{ fontSize: 12, color: ink.secondary }}>
          {compiled.casters.some((caster) => caster.key === APPARITION_CASTER)
            ? tr('Third Apparition e Fourth Apparition aumentam a reserva de foco em 1 ponto cada, até 3 (War of Immortals).', 'Third Apparition and Fourth Apparition each add 1 Focus Point to the pool, up to 3 (War of Immortals).')
            : tr('Um ponto por magia de foco, até 3 (Player Core pg. 298).', 'One point per focus spell, up to 3 (Player Core pg. 298).')}
        </Box>
        {focus.traditionOptions && (
          <Box data-builder-slot="focus-tradition" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75 }}>
            <Box component="span" sx={{ fontSize: 14, fontWeight: 600 }}>{tr('Tradição das magias de foco', 'Focus spell tradition')}</Box>
            {focus.traditionOptions.map((t) => (
              <Pill key={t} look={focus.tradition === t ? 'sel' : focus.tradition ? 'default' : 'add'} disabled={!canEdit}
                onClick={() => setChoice(update, 'focus-tradition', { value: t })}>{TRADITION_LABEL[t] ?? t}</Pill>
            ))}
          </Box>
        )}
        {focus.choices.filter((c) => !c.chosen).map((c) => (
          <SlotCard key={c.key} slotKey={c.key} look="todo" kicker={tr(`Nível ${c.level || 1} · ${c.from}`, `Level ${c.level || 1} · ${c.from}`)}
            name={tr(`Escolher entre ${c.options.length} magias de foco`, `Choose one of ${c.options.length} focus spells`)} trailing={<PendCount n={1} />}
            onClick={() => setPicking({ caster: 'focus', field: 'focusChoice', rank: 0, choice: c.key })} />
        ))}
        {([['focus0', tr('Truques de foco (não contam no pool)', 'Focus cantrips (not counted in the pool)')], ['focus1', tr('Magias de foco', 'Focus spells')]] as const).map(([f, label]) => {
          const wantCantrip = f === 'focus0';
          // Concedidas pela classe, subclasse e talentos (texto da AON): sem ×; a escolha de uma concessão tira pela escolha.
          const granted = focus.granted.filter((g) => !focus.choices.some((c) => c.listed && c.chosen === g.id)).filter((g) => { const e = entryOf(g.id); return e ? isCantrip(e) === wantCantrip : !wantCantrip; });
          const own = focusChoices[wantCantrip ? '0' : '1'] ?? [];
          return (
            <Box key={f} sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
              <Box component="span" sx={{ fontSize: 14, fontWeight: 600 }}>{label}</Box>
              {granted.length > 0 && (
                <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
                  {granted.map((g) => {
                    const choice = focus.choices.find((c) => c.chosen === g.id);
                    const clear = choice ? () => setChoice(update, choice.key, null) : undefined;
                    return (
                      <SpellChip key={g.id} entry={entryOf(g.id)} name={name(g.id)} from={g.from} onOpen={() => view(g.id, clear, tr('Trocar a escolha', 'Change the choice'))}
                        onRemove={canEdit && clear ? clear : undefined}
                        onSwap={canEdit && choice ? () => setPicking({ caster: 'focus', field: 'focusChoice', rank: 0, choice: choice.key }) : undefined} />
                    );
                  })}
                </Box>
              )}
              {spellChips(own, (i) => removeAt('focus', 'repertoire', wantCantrip ? 0 : 1, i), () => setPicking({ caster: 'focus', field: f, rank: 0 }), 1, undefined,
                { onSwap: (i) => setPicking({ caster: 'focus', field: f, rank: 0, replaceAt: i, replaceId: own[i] }) })}
            </Box>
          );
        })}
        <Box sx={{ fontSize: 12, color: ink.secondary }}>
          {tr('As da classe, da subclasse e dos talentos entram sozinhas (texto da AON). Use "+ Escolher" para o que vier de outro lugar.',
            'Spells from your class, subclass and feats are added automatically (AON text). Use "+ Choose" for anything from elsewhere.')}
        </Box>
      </Box>

      <Box sx={[cardSx, { p: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }]}>
        <SectionHead note={tr(`${learned.length} aprendido${learned.length === 1 ? '' : 's'}`, `${learned.length} learned`)}><Crest size={32}><BookIcon /></Crest> {tr('Rituais', 'Rituals')}</SectionHead>
        <Box sx={{ fontSize: 14, color: ink.secondary }}>
          {tr('Os rituais aprendidos vão para a Ficha. Abra a lista para ler cada um e marcar o que o personagem aprendeu.', 'Learned rituals go to the sheet. Open the list to read each one and mark what the character learned.')}
        </Box>
        <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
          {learned.map((id, i) => (
            <SpellChip key={`${id}-${i}`} entry={entryOf(id)} name={name(id)} onOpen={() => view(id, () => removeAt('rituals', 'spellbook', 0, i), tr('Esquecer', 'Forget'))}
              onRemove={canEdit ? () => removeAt('rituals', 'spellbook', 0, i) : undefined} />
          ))}
          <Pill look={canEdit ? 'add' : 'default'} onClick={() => setPicking({ caster: 'rituals', field: 'rituals', rank: 0 })}>
            <BookIcon sx={{ fontSize: 16 }} />{canEdit ? tr('Ver rituais e marcar', 'Browse and mark rituals') : tr('Ver rituais', 'Browse rituals')}
          </Pill>
        </Box>
      </Box>

      {picking && (
        <ContentPicker open title={pickerTitle(picking)} entries={candidates(picking)} entryName={spellName} groups={rankGroups} spellColumns mesaRules={mesaRules} onClose={() => setPicking(null)}
          subtitle={picking.field === 'spellbook' || picking.field === 'curriculumBook' ? tr('Escolher marca; escolher de novo tira. O seletor fica aberto.', 'Choosing adds; choosing again removes. The picker stays open.')
            : picking.field === 'rituals' ? tr('Marque os rituais que o personagem aprendeu.', 'Mark the rituals the character learned.')
              : rankGroups ? tr(`↑ eleva a magia ao rank ${selectedRank} desta vaga.`, `↑ heightens the spell to this slot’s rank ${selectedRank}.`) : undefined}
          onPick={canEdit && picking.field !== 'browse' ? (id) => add(picking, id) : undefined}
          keepOpen={!!toggling}
          emptyText={(picking.field === 'prepared' || picking.field === 'curriculum') && pickingCaster && fromBook(pickingCaster)
            ? picking.field === 'curriculum'
              ? tr('Nenhuma magia da escola que sirva nesta vaga foi anotada ainda. Anote no passo 1.', 'No recorded school spell fits this slot yet. Record one in step 1.')
              : tr('Nenhuma magia anotada serve nesta vaga ainda. Anote no passo 1.', 'No recorded spell fits this slot yet. Record one in step 1.')
            : undefined}
          picked={toggling ? (e) => (bookOf(picking).has(e.id) ? (picking.field === 'rituals' ? tr('aprendido', 'learned') : tr('anotada', 'recorded')) : undefined) : undefined}
          pickLabel={toggling ? (e) => (bookOf(picking).has(e.id)
            ? (picking.field === 'rituals' ? tr('Esquecer', 'Forget') : tr('Tirar', 'Remove'))
            : (picking.field === 'rituals' ? tr('Aprendi', 'Learned it') : tr('Anotar', 'Add'))) : undefined}
          initialFilters={(picking.field === 'focus0' || picking.field === 'focus1') && index.get(state.class.id)?.name
            && spells.some((e) => e.spell?.focus && (e.traits ?? []).includes(index.get(state.class.id)!.name)) ? { traits: [index.get(state.class.id)!.name] } : undefined}
          cast={picking.field === 'rituals' ? undefined : (e) => castFor(e, picking.field === 'prepared' || picking.field === 'repertoire' || picking.field === 'curriculum' ? picking.rank || undefined : undefined)}
          secondary={(e) => {
            const slot = picking.field === 'prepared' || picking.field === 'repertoire' || picking.field === 'curriculum' ? picking.rank : 0;
            const gain = slot > 0 && !isCantrip(e) && rankOf(e) < slot ? heightenGain(e, slot) : null;
            const up = slot > 0 && !isCantrip(e) && rankOf(e) < slot
              ? gain && !gain.gains
                ? tr(`↑ rank ${slot} sem ganho${gain.next ? ` (próximo no ${gain.next})` : ''}`, `↑ rank ${slot}, no benefit${gain.next ? ` (next at ${gain.next})` : ''}`)
                : tr(`↑ sobe ao rank ${slot}`, `↑ heightened to rank ${slot}`)
              : null;
            return [spellKind(e), up, (e.spell?.traditions ?? []).map((t) => TRADITION_LABEL[t.toLowerCase()] ?? t).join('/')].filter(Boolean).join(' · ');
          }} />
      )}
      {viewing && (
        <SpellDetailDialog entry={entryOf(viewing.id) ?? null} cast={viewing.cast} onClose={() => setViewing(null)} onRemove={viewing.onRemove} removeLabel={viewing.removeLabel} />
      )}
    </Stack>
  );
}
