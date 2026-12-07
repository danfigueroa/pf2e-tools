import { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import { ink } from '../../../theme';
import { tr } from '../../../i18n';
import type { CompanionStats } from '../../../pathbuilder/types';
import { fetchCompanionStats } from '../../../services/descriptions';
import { computeCompanion } from '../../character-viewer/companionStats';
import { CompanionSheet } from '../../character-viewer/sections/PetsSection';
import { companionPet } from '../engine/export';
import type { RuleEntry } from '../rules/types';
import type { CompanionChoice } from '../types';

/**
 * A ficha do companheiro animal no nível do personagem: o mesmo cálculo e o mesmo bloco da Ficha (`computeCompanion`,
 * `CompanionSheet`), a partir das estatísticas do animal na AON. Assim o jogador vê CA, ataques e perícias ao escolher.
 */
export function CompanionStatBlock({ companion, level, get }: { companion: CompanionChoice; level: number; get: (id: string) => RuleEntry | undefined }) {
  const pet = companionPet(companion, get);
  const [base, setBase] = useState<{ animal: string; stats: CompanionStats | null } | null>(null);
  useEffect(() => {
    if (!pet.animal) return;
    let live = true;
    void fetchCompanionStats(pet.animal).then((stats) => { if (live) setBase({ animal: pet.animal!, stats }); });
    return () => { live = false; };
  }, [pet.animal]);
  if (!pet.animal) return null;
  if (!base || base.animal !== pet.animal) return <Box sx={{ fontSize: 13, color: ink.secondary }}>{tr('Carregando a ficha do animal…', 'Loading the animal’s stats…')}</Box>;
  if (!base.stats?.abilities) return <Box sx={{ fontSize: 13, color: ink.secondary }}>{tr('A ficha deste animal não está disponível; veja a descrição.', 'This animal’s stats are not available; see the description.')}</Box>;
  const stats = computeCompanion(base.stats, pet, level);
  return (
    <Box>
      <Box sx={{ fontSize: 14 }}><Box component="span" sx={{ color: ink.secondary }}>{tr('PV máximos: ', 'Max HP: ')}</Box><b>{stats.hp}</b></Box>
      <CompanionSheet stats={stats} />
    </Box>
  );
}
