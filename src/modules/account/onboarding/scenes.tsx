import { PersonAddAlt1Outlined, BadgeOutlined, CasinoOutlined, FormatListNumbered, MapOutlined, Insights, MenuBookOutlined, AutoStoriesOutlined } from '@mui/icons-material';
import type { ComponentType } from 'react';
import { BuilderScene } from './scenes/BuilderScene';
import { WikiScene } from './scenes/WikiScene';
import { SheetScene } from './scenes/SheetScene';
import { RollScene } from './scenes/RollScene';
import { InitiativeScene } from './scenes/InitiativeScene';
import { MapScene } from './scenes/MapScene';
import { HistoryScene } from './scenes/HistoryScene';
import { JournalScene } from './scenes/JournalScene';
import { tr } from '../../../i18n';

export interface Scene {
  id: string;
  Icon: typeof BadgeOutlined;
  /** Rótulo curto da navegação da vitrine e da barra da janela. */
  label: string;
  fullLabel?: string;
  title: string;
  text: string;
  /** A cena desenha num fundo escuro (a moldura) em vez do pergaminho. */
  dark?: boolean;
  beats: readonly (readonly [duration: number, caption: string])[];
  Scene: ComponentType<{ step: number; playing: boolean }>;
}

// Dados fictícios de propósito: a tela de entrada é pública, e nenhuma cena vai à rede.
export const SCENES: Scene[] = [
  {
    id: 'mapa',
    Icon: MapOutlined,
    label: tr('Mapa', 'Map'),
    title: tr('O mapa da mesa, ao vivo', 'The table\'s map, live'),
    text: tr('Tokens com barra de PV, régua, áreas de efeito e pings que todo mundo vê no mesmo instante.', 'Tokens with HP bars, ruler, areas of effect and pings everyone sees at the same moment.'),
    dark: true,
    beats: [
      [1350, tr('Seraphine começa o turno', 'Seraphine starts her turn')],
      [1800, tr('Meça o caminho até os goblins', 'Measure the path to the goblins')],
      [1500, tr('Mova a peça para a ponte', 'Move the token onto the bridge')],
      [2150, tr('Confira quem está na área', 'Check who is in the area')],
      [2050, tr('Marque o alvo para o grupo', 'Ping the target for the party')],
    ],
    Scene: MapScene,
  },
  {
    id: 'rolagens',
    Icon: CasinoOutlined,
    label: tr('Rolagens', 'Rolls'),
    title: tr('Role e a mesa inteira vê', 'Roll and the whole table sees it'),
    text: tr('Toque num teste e os dados rolam na tela de todo mundo, com a conta completa para conferir.', 'Tap a check and the dice roll on everyone\'s screen, with the full math to check.'),
    beats: [
      [1450, tr('Toque em Vontade na ficha', 'Tap Will on the sheet')],
      [3000, tr('O grupo vê o resultado de Seraphine', 'The party sees Seraphine’s result')],
      [3000, tr('Bruma faz o segundo ataque', 'Bruma makes her second attack')],
      [2700, tr('A mesa vê o teste de Korvak', 'Everyone sees Korvak’s check')],
    ],
    Scene: RollScene,
  },
  {
    id: 'ficha',
    Icon: BadgeOutlined,
    label: tr('Ficha', 'Sheet'),
    title: tr('Sua ficha durante a sessão', 'Your sheet during play'),
    text: tr('Acompanhe seus PV, marque condições e gaste magias na ficha. O dano aplicado pelo mestre já aparece nela.', 'Track HP, conditions and spell slots on your sheet. Damage from the GM shows up automatically.'),
    beats: [
      [1400, tr('Seraphine começa com 92 PV', 'Seraphine starts with 92 HP')],
      [1800, tr('O mestre aplica 14 de dano', 'The GM applies 14 damage')],
      [1600, tr('A condição aparece na ficha', 'The condition appears on the sheet')],
      [1500, tr('Seraphine gasta duas ações', 'Seraphine spends two actions')],
      [2100, tr('A cura recupera 11 PV', 'Healing restores 11 HP')],
    ],
    Scene: SheetScene,
  },
  {
    id: 'iniciativa',
    Icon: FormatListNumbered,
    label: tr('Iniciativa', 'Initiative'),
    title: tr('O combate em ordem', 'Combat in order'),
    text: tr('Turnos, dano em área, aflições e dano persistente. O mestre conduz, e a ficha de cada um acompanha.', 'Turns, area damage, afflictions and persistent damage. The GM runs it, and everyone\'s sheet follows along.'),
    beats: [
      [1400, tr('Comece o turno de Seraphine', 'Start Seraphine’s turn')],
      [1400, tr('Passe a vez para o goblin', 'Pass the turn to the goblin')],
      [1850, tr('Bruma causa 11 de dano', 'Bruma deals 11 damage')],
      [1400, tr('O arqueiro fecha a rodada', 'The archer ends the round')],
      [1800, tr('Seraphine derruba o goblin', 'Seraphine defeats the goblin')],
      [1650, tr('O turno passa direto para Bruma', 'The turn skips ahead to Bruma')],
      [1550, tr('Agora é a vez do arqueiro', 'The archer is up next')],
    ],
    Scene: InitiativeScene,
  },
  {
    id: 'criador',
    Icon: PersonAddAlt1Outlined,
    label: tr('Criador', 'Builder'),
    fullLabel: tr('Criador de Personagem', 'Character Builder'),
    title: tr('Crie seu personagem', 'Build your character'),
    text: tr('Escolha ancestralidade, classe e talentos. O Criador calcula seus atributos e prepara a ficha para a mesa.', 'Choose ancestry, class and feats. The builder calculates your stats and prepares your sheet for play.'),
    beats: [
      [1500, tr('Escolha a origem de Seraphine', 'Choose Seraphine’s origins')],
      [1800, tr('Veja os atributos da clériga', 'Check the cleric’s stats')],
      [1550, tr('Encontre a escolha pendente', 'Find the missing choice')],
      [1550, tr('Escolha o talento de classe', 'Choose a class feat')],
      [2100, tr('Ficha publicada na mesa', 'Sheet published to the table')],
    ],
    Scene: BuilderScene,
  },
  {
    id: 'historico',
    Icon: Insights,
    label: tr('Estatísticas', 'Stats'),
    title: tr('As estatísticas de cada sessão', 'Each session\'s stats'),
    text: tr('Média do d20, críticos, maior dano e os troféus da noite. Será que o seu dado é justo?', 'd20 average, crits, biggest damage and the night\'s trophies. Is your die fair?'),
    beats: [
      [850, tr('A sessão chegou ao fim', 'The session has ended')],
      [2100, tr('Confira os 46 resultados', 'Review all 46 rolls')],
      [1900, tr('Korvak tirou três 20 naturais', 'Korvak rolled three natural 20s')],
      [2450, tr('Bruma lidera com 41 de dano', 'Bruma leads with 41 damage')],
    ],
    Scene: HistoryScene,
  },
  {
    id: 'diario',
    Icon: MenuBookOutlined,
    label: tr('Diário do GM', 'GM Journal'),
    title: tr('A preparação do mestre', 'The GM\'s prep'),
    text: tr('Sessões, NPCs, ganchos e encontros com XP num lugar só. Um toque mostra o trecho certo à mesa.', 'Sessions, NPCs, hooks and encounters with XP in one place. One tap shows the right passage to the table.'),
    beats: [
      [2350, tr('Prepare a chegada ao cais', 'Prepare the party’s arrival')],
      [1300, tr('Compartilhe apenas a carta', 'Share just the letter')],
      [3450, tr('A carta chega aos jogadores', 'The players receive the letter')],
    ],
    Scene: JournalScene,
  },
  {
    id: 'wiki',
    Icon: AutoStoriesOutlined,
    label: tr('Wiki', 'Wiki'),
    title: tr('Quem tinha a chave da torre?', 'Who had the tower key?'),
    text: tr('Registre as descobertas do grupo e siga os links entre lugares, personagens e pistas da campanha.', 'Record the party’s discoveries and follow links between places, people and clues.'),
    beats: [
      [2250, tr('Quem tem a chave da torre?', 'Who has the key to the tower?')],
      [1150, tr('Siga o link da capitã', 'Follow the captain’s link')],
      [3250, tr('Encontre Mirela no cais', 'Find Mirela at the quay')],
    ],
    Scene: WikiScene,
  },
];
