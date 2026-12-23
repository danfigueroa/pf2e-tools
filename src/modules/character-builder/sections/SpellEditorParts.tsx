import { Crest } from '../components/Crest';
import { AutoAwesome } from '@mui/icons-material';
import type { ReactNode } from 'react';
import { Box } from '@mui/material';
import { gold, ink, parchment, rule, status } from '../../../theme';
import { tr } from '../../../i18n';
import { spellWarningHelp, type BalanceRow, type CasterNote } from '../engine/spells';
import type { Warning } from '../engine/types';
import { Label } from '../components/ui';

/** Saldo por rank de uma fonte: vagas, escolhidas e o que falta ou sobra. Grade com `minmax`, sem largura fixa (320px). */
export function BalanceTable({ rows, title: heading = tr('Saldo por rank', 'Balance by rank') }: { rows: BalanceRow[]; title?: string }) {
  if (!rows.length) return null;
  const tone = (left: number, unavailable: boolean) => (left < 0 || unavailable ? status.warning : left === 0 ? status.success : gold.deep);
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }} data-spell-balance="">
      <Label>{heading}</Label>
      <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%,118px), 1fr))', gap: 0.75 }}>
        {rows.map((row) => {
          const title = row.rank === 0 ? tr('Truques', 'Cantrips') : tr(`Rank ${row.rank}`, `Rank ${row.rank}`);
          const left = row.left;
          return (
            <Box component="li" key={row.rank} sx={{ border: `1px solid ${rule}`, borderRadius: '8px', bgcolor: parchment.page, px: 1, py: 0.75, fontSize: 13 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: .75, mb: .75 }}>
                <Crest size={30} active={!left && !row.unavailable}><AutoAwesome /></Crest>
                <b>{title}</b>
              </Box>
              <Box aria-hidden sx={{ height: 5, bgcolor: parchment.sunken, borderRadius: 3, mb: .5 }}>
                <Box sx={{ height: 1, borderRadius: 3, bgcolor: tone(left, row.unavailable),
                  width: `${row.slots ? Math.min(100, row.chosen / row.slots * 100) : 0}%`,
                  '@media (prefers-reduced-motion: no-preference)': { transition: 'width 360ms ease-out, background-color 250ms' } }} />
              </Box>
              <Box sx={{ color: tone(left, row.unavailable), fontWeight: 700 }}>
                {row.chosen}/{row.slots}
                {' '}
                {row.unavailable ? tr('sem espaço neste nível', 'no slot at this level')
                  : left > 0 ? tr(`faltam ${left}`, `${left} left`) : left < 0 ? tr(`${-left} a mais`, `${-left} over`) : '✓'}
              </Box>
              {row.granted > 0 && <Box sx={{ color: ink.secondary }}>{tr(`+${row.granted} concedida(s)`, `+${row.granted} granted`)}</Box>}
              {row.restricted && (
                <Box sx={{ color: row.restricted.left < 0 ? status.warning : ink.secondary }}>
                  {tr('Da escola', 'School')} {row.restricted.chosen}/{row.restricted.slots}
                </Box>
              )}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

/** O que a fonte pode aprender, o que vem sozinho, a elevação, a assinatura e as opções restritas. */
export function CasterNotes({ notes }: { notes: CasterNote[] }) {
  if (!notes.length) return null;
  return (
    <Box component="details" data-spell-notes="" sx={{ fontSize: 13, color: ink.secondary }}>
      <Box component="summary" sx={{ cursor: 'pointer', fontWeight: 700, color: ink.primary, minHeight: 32, '@media (pointer: coarse)': { minHeight: 40 }, display: 'flex', alignItems: 'center' }}>
        {tr('Como esta fonte funciona', 'How this source works')}
      </Box>
      <Box component="ul" sx={{ m: 0, pl: 2.25, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        {notes.map((note, i) => <li key={i}>{note.text}</li>)}
      </Box>
    </Box>
  );
}

/** Avisos da fonte, cada um com a causa e a correção. */
export function SpellWarnings({ warnings, action }: { warnings: Warning[]; action?: (w: Warning) => ReactNode }) {
  const seen = new Set<string>();
  const unique = warnings.filter((w) => !seen.has(w.message) && !!seen.add(w.message));
  if (!unique.length) return null;
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }} data-spell-warnings="">
      {unique.map((w) => {
        const help = spellWarningHelp(w.code);
        return (
          <Box key={w.message} data-builder-slot={w.ref} sx={{ color: w.level === 'warn' ? status.warning : ink.secondary, fontSize: 13 }}>
            <div>{w.message}</div>
            {help && <Box sx={{ fontSize: 12, color: ink.secondary }}>{help.cause} <b>{tr('Como corrigir:', 'How to fix:')}</b> {help.fix}</Box>}
            {action?.(w)}
          </Box>
        );
      })}
    </Box>
  );
}
