# Necromancer

Fonte: AON (Remaster), Impossible Magic pp. 26–41, 89 (dedicação) e 180–187 (grave spells), texto publicado, não o do playtest.
Casos em `scripts/builder-cases/necromancer.mjs`.

## Roteiro

| Etapa | O que foi conferido | Resultado |
| --- | --- | --- |
| Classe | INT, 8 PV, armas simples e armadura leve, salvaguardas, Percepção, conjuração e CD por nível; as do Reaper (marcial e média) | Certo |
| Origem | Sem nada próprio da classe | Certo |
| Atributos | Reflexo em PV, CD e ataque de magia | Certo |
| Perícias | Ocultismo e 2 + INT; aumentos do 3º em diante | Undead Lore não existia: corrigido |
| Características | Todas as da tabela; as 8 combinações de método e fascinação | Certo; os números dos thralls não apareciam: aviso novo |
| Talentos | Os 79 da vaga de classe nas combinações de método e fascinação, no 20º: pré-requisitos, efeitos e avisos | Sete pré-requisitos sempre "a conferir" e seis talentos sem efeito ou sem aviso: corrigidos |
| Magias | Truques, espaços, dirge (8 truques, Harm, 4 magias e 2 por nível), 10º rank, grave spells e reserva de foco | Magias e espaços de três talentos: corrigidos |
| Equipamento | Sem nada próprio da classe | Certo |
| Companheiros | Quantidade de habilidades do Undead Familiar e do Enhanced Undead Familiar | Certo |
| Detalhes e Resumo | `sheet.build`: Lores, santificação e conjuração | Certo depois das correções |
| Dedicação | Em Fighter, Wizard, Bard e Psychic: truques, INT, Ocultismo ou outra perícia, Basic/Expert/Master, Necrotic Bomber | Invert Harm e Overwhelming Harm eram aceitos "a conferir": corrigido |

No texto publicado, cada Grim Fascination dá só a grave spell e a melhoria dos thralls: não há perícia nem talento (pg. 30). Create
Thrall cria sempre 2 thralls, em qualquer nível (pg. 181); o que sobe é o dano do Strike deles, no 5º e a cada 4 níveis (pg. 27).

## Erros corrigidos

| O que o jogador via | Regra | Caso |
| --- | --- | --- |
| Undead Lore não aparecia nas perícias nem na ficha | Impossible Magic pg. 27 | Undead Lore |
| Os talentos que pedem método ou fascinação ficavam "a conferir" para todos, inclusive para quem tinha outra | Impossible Magic pp. 35–40 | fascinação ou método |
| Pela dedicação, Invert Harm e Overwhelming Harm ficavam "a conferir", embora ela não dê Mastery of Life and Death | Impossible Magic pp. 27, 34 e 89 | Mastery of Life and Death |
| The Hallowed Dead e The Unholy Dead não davam a santificação: cabiam os dois juntos, e Unholy Resurrection aceitava quem é holy | Impossible Magic pp. 32, 39 e 41 | santificação |
| Conjurer of Corpses e Unholy Resurrection não punham a magia no dirge nem davam o espaço a mais | Impossible Magic pp. 27, 36 e 39 | Conjurer of Corpses |
| Expanded Necromancy não punha as quatro magias no dirge | Impossible Magic pg. 37 | Expanded Necromancy |
| Reinforced Skeleton não somava os +5 pés de Deslocamento | Impossible Magic pg. 39 | Reinforced Skeleton |
| Final Union não pedia o Lore do Additional Lore | Impossible Magic pg. 41 | Final Union |
| Undead Creator, Final Union, Osteo Armaments, Mobile Thralls e Wings of Bone and Sinew não diziam o que o Criador deixa de fora | Impossible Magic pp. 35, 37 e 41 | Final Union (os dois primeiros) |
| Nada dizia quantos thralls, com que ataque, dano e Deslocamento, na classe e na dedicação | Impossible Magic pp. 27–30, 89 e 181 | aviso dos thralls |

## Fica em aberto

- **Command a Thrall e Consume Thrall** não são ações no catálogo da AON (estão dentro do traço e do método): só aparecem no aviso
  dos thralls, não na lista de Ações.
- **Thralls sem bloco na Ficha**: os números ficam no aviso do Criador, e a Ficha não rola o Strike deles.
- **Espaço restrito**: o de Conjurer of Corpses e o de Unholy Resurrection entram na conta comum; o Criador avisa, mas não impede outra
  magia nele (igual ao Gifted Power do Oracle).
- **Ponto de Foco do Consume Thrall** só para grave spells, e os 2 pontos por destruir um thrall ao Refocus: são de jogo.
- **Final Union**: o +2 de status permanente em ataques e salvaguardas fica no aviso; os números não o somam.
- **Create Undead** é marcado à mão nos rituais da aba Magias.
- **Undead Lore repetido** (background que já o treina): os dois treinos viram um só, e o texto não fala em outro Lore à escolha.
- **Expanded Necromancy pela dedicação** (só no 20º, por Advanced Death Dealing): as magias não entram, porque o arquétipo não tem dirge no Criador.
