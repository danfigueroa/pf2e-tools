# Commander

Fonte: AON (Remaster), Battlecry! pp. 20–35 e 52 (dedicação); Pathfinder #223: Hell's Destiny (táticas incomuns). Casos em
`scripts/builder-cases/commander.mjs`; regras em `engine/commander.ts`.

## Roteiro

| Etapa | O que foi conferido | Resultado |
| --- | --- | --- |
| Classe | INT na CD, 8 PV, armas, armadura, Percepção, salvaguardas e CD de classe por nível | Certo |
| Origem | Antecedente que já dá Warfare Lore (vira treino livre) | Certo |
| Atributos | Reflexo em PV, CA, CD, perícias e companheiros de esquadrão | Certo |
| Perícias | Society, Warfare Lore e 2 + INT; aumentos do 3º em diante | Aumento gasto em Warfare Lore se perdia: corrigido |
| Características | Todas as da tabela, no nível certo; Shield Block; especialização de armadura no 11º (do Guardian) | Táticas sem limite de grupo e sem números de uso: corrigidos |
| Talentos | Os 45 da lista, um a um: pré-requisitos (os "ou" inclusive) e avisos | Medical Training, Education e Deceptive Tactics: corrigidos |
| Magias | A classe não tem | Não se aplica |
| Equipamento | Golpes e armadura por nível | Certo |
| Companheiros | Commander's Companion e as três evoluções (6º, 10º e 16º) | Certo; o peerless mascot só tem aviso |
| Detalhes e Resumo | `sheet.build`: táticas em `specials`, Medicina pela INT, Lores | Certo depois das correções |
| Dedicação | Em Fighter, Wizard e Guardian: táticas, CD, Warfare Lore, talentos do arquétipo | Quase nada era aplicado: corrigido |

O fólio tem 5, 7, 9 e 11 táticas no 1º, 7º, 15º e 19º nível, e prepara 3, 4, 5 e 6. Cada vaga aceita os grupos do nível em que
abriu, porque trocar por retreino não dá o que não se podia escolher na época.

## Erros corrigidos

| O que o jogador via | Regra | Caso |
| --- | --- | --- |
| Todas as táticas, até as legendary, em qualquer vaga desde o 1º nível | Battlecry! pp. 21 e 25–29 | Fólio |
| A mesma tática podia ser escolhida na classe e num talento, e a do talento ia para a Ficha como talento | Battlecry! pp. 21 e 31 | Tactical Expansion |
| Nenhum lugar dizia quantas táticas se preparam, quantos companheiros de esquadrão, as reações extras ou o estandarte; a classe tinha um aviso genérico à toa | Battlecry! pp. 21, 31, 33 e 35 | Quantas táticas |
| O aumento de perícia gasto em Warfare Lore se perdia sem aviso | Battlecry! pg. 21 | Warfare Lore |
| Officer's Medical Training não trocava o treino de quem já tinha Medicina nem usava a INT | Battlecry! pg. 30 | Medical Training |
| Officer's Education não aplicava a primeira perícia nem o idioma, e o aumento seguinte da perícia perita se perdia | Battlecry! pg. 32 | Education |
| Commander Dedication não pedia as duas táticas, não treinava Warfare Lore nem dizia a CD de Commander | Battlecry! pg. 52 | Commander Dedication |
| Tactical Excellence aceitava qualquer tática; só a segunda, no 8º, aceita expert | Battlecry! pg. 52 | Tactical Excellence |
| Officer's Expertise e Officer's Mastery não faziam nada | Battlecry! pg. 52 | Expertise e Mastery |
| O arquétipo pegava Medical Training e Deceptive Tactics sem preparar três táticas | Battlecry! pg. 30 | três táticas |
| Deceptive Tactics não abria os talentos de Create a Diversion e Feint pelo Warfare Lore | Battlecry! pg. 30 | Deceptive Tactics |

## Fica em aberto

- **Táticas preparadas do dia**: a Ficha lista o fólio inteiro; escolher quais estão preparadas pede campo novo na mesa.
- **CD de Commander do arquétipo**: sai num aviso; a Ficha só tem uma CD de classe.
- **Estandarte** (Will e CD contra medo; CA, Fortitude e Reflexos no 20º): bônus de aura, só no aviso.
- **Peerless mascot**: não está na lista de especializações da AON; o Criador segue pedindo uma das comuns e avisa os números.
- **Chiardmar e Nidarrmar Steed** (Cheliax, Infernal Inheritance pg. 153): "horse animal companion" fica em "confira", porque o retrato
  que avalia os pré-requisitos não leva os companheiros.
- **Tactical Expansion pelo arquétipo**: oferece só mobilidade e ofensiva; o texto não diz se a segunda Tactical Excellence faz
  alguém se qualificar para as expert.
- **Deceptive Tactics**: a AON só cita Lengthy Diversion como exemplo. Valem também Confabulator, Fleeing Diversion, Goading Feint,
  Overextending Feint e Grovel; Tumbling Diversion e as posturas ficaram fora.
- **Armor Regiment Training**: o Volume a menos fica no aviso.
