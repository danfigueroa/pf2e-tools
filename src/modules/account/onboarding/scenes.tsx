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
  /** Rótulo curto da navegação da vitrine e da barra da janela. */
  label: string;
  fullLabel?: string;
  title: string;
  text: string;
  /** A cena desenha num fundo escuro (a moldura) em vez do pergaminho. */
  dark?: boolean;
  Scene: ComponentType;
}

// Dados fictícios de propósito: a tela de entrada é pública, e nenhuma cena vai à rede.
export const SCENES: Scene[] = [
  {
    id: 'criador',
    label: tr('Criador', 'Builder'),
    fullLabel: tr('Criador de Personagem', 'Character Builder'),
    title: tr('Crie seu personagem', 'Build your character'),
    text: tr('Escolha ancestralidade, classe e talentos. O Criador calcula a ficha. Quando o rascunho estiver pronto, use “Aplicar na mesa” para publicar.', 'Choose your ancestry, class and feats. The builder calculates your stats. When your draft is ready, choose “Apply to the table” to publish.'),
    Scene: BuilderScene,
  },
  {
    id: 'ficha',
    label: tr('Ficha', 'Sheet'),
    title: tr('Sua ficha durante a sessão', 'Your sheet during play'),
    text: tr('Monte o personagem no Criador e aplique na mesa: a ficha fica aqui. O dano que o mestre aplica aparece nos seus PV, e você marca condições e gasta magias ali mesmo.', 'Build your character in the Builder and apply it to the table: the sheet lives here. Damage from the GM updates your HP, and you can track conditions and spend spell slots right there.'),
    Scene: SheetScene,
  },
  {
    id: 'rolagens',
    label: tr('Rolagens', 'Rolls'),
    title: tr('Role e a mesa inteira vê', 'Roll and the whole table sees it'),
    text: tr('Toque num teste e os dados rolam na tela de todo mundo, com a conta completa para conferir.', 'Tap a check and the dice roll on everyone\'s screen, with the full math to check.'),
    Scene: RollScene,
  },
  {
    id: 'iniciativa',
    label: tr('Iniciativa', 'Initiative'),
    title: tr('O combate em ordem', 'Combat in order'),
    text: tr('Turnos, dano em área, aflições e dano persistente. O mestre conduz, e a ficha de cada um acompanha.', 'Turns, area damage, afflictions and persistent damage. The GM runs it, and everyone\'s sheet follows along.'),
    Scene: InitiativeScene,
  },
  {
    id: 'mapa',
    label: tr('Mapa', 'Map'),
    title: tr('O mapa da mesa, ao vivo', 'The table\'s map, live'),
    text: tr('Tokens com barra de PV, régua, áreas de efeito e pings que todo mundo vê no mesmo instante.', 'Tokens with HP bars, ruler, areas of effect and pings everyone sees at the same moment.'),
    dark: true,
    Scene: MapScene,
  },
  {
    id: 'historico',
    label: tr('Estatísticas', 'Stats'),
    title: tr('As estatísticas de cada sessão', 'Each session\'s stats'),
    text: tr('Média do d20, críticos, maior dano e os troféus da noite. Será que o seu dado é justo?', 'd20 average, crits, biggest damage and the night\'s trophies. Is your die fair?'),
    Scene: HistoryScene,
  },
  {
    id: 'diario',
    label: tr('Diário do GM', 'GM Journal'),
    title: tr('A preparação do mestre', 'The GM\'s prep'),
    text: tr('Sessões, NPCs, ganchos e encontros com XP num lugar só. Um toque mostra o trecho certo à mesa.', 'Sessions, NPCs, hooks and encounters with XP in one place. One tap shows the right passage to the table.'),
    Scene: JournalScene,
  },
  {
    id: 'wiki',
    label: tr('Wiki', 'Wiki'),
    title: tr('Quem tinha a chave da torre?', 'Who had the tower key?'),
    text: tr('Na Wiki da Mesa, jogadores e mestre registram o que descobriram. Siga o link de um lugar para reencontrar a pessoa que passou por lá.', 'In the table wiki, players and the GM record what they discover. Follow a link from a place to find the person who was there.'),
    Scene: WikiScene,
  },
];
