# Animist

Fonte: AON (Remaster), War of Immortals pp. 10–26, 56 (arquétipo) e 222 (traço wandering); Pathfinder #216: The Acropolis Pyre pg. 83 e
Pathfinder #223: Hell's Destiny pg. 226 (três aparições). Casos em `scripts/builder-cases/animist.mjs`; os dados das aparições e dos talentos, em
`engine/animist.ts`.

## Roteiro

| Etapa | O que foi conferido | Resultado |
| --- | --- | --- |
| Classe | 8 PV, SAB, proficiências nos 20 níveis, as quatro práticas e as 14 aparições (com as de suplemento), uma vez cada | Certo |
| Origem | Saber do antecedente igual ao da aparição fica com a maior graduação | Certo |
| Atributos | SAB em CD e ataque de magia | Certo |
| Perícias | Religion, Nature ou Occultism, 2 + INT; Saberes das aparições treinados, peritos no 8º e mestres no 16º | Certo |
| Características | Duas aparições, a terceira no 7º e a quarta no 15º; talentos de cada prática; benefícios do 9º e do 17º | Resistência e sentido do Seer: corrigidos |
| Talentos | Os 39 da AON, com nível e traço wandering; requisitos de Saber da aparição, prática e postura | Corrigido |
| Magias | As duas tabelas de espaços nos 20 níveis, as dez magias e a de receptáculo de cada uma das 14 aparições, assinaturas, foco | Tabelas certas; talentos que somam magia, espaço de 10º e reserva: corrigidos |
| Arquétipo | Dedicação, Basic Animist Spellcasting, Apparition Magic, Spiritual Awakening, Animist's Power | Corrigido |
| Equipamento | Armas simples, armadura leve e média | Certo |
| Companheiros | Familiar do Shaman: 2 habilidades no 1º, 4 no 2º, 6 no 9º | Certo |
| Detalhes e Resumo | `sheet.build`: aparições, Saberes, os dois blocos de magia, foco, resistências | Certo |

## Erros corrigidos

| O que o jogador via | Regra (War of Immortals) | Caso |
| --- | --- | --- |
| Embodiment of the Balance, Walk the Wilds, Wind Seeker e Monstrous Inclinations não punham a magia no repertório das aparições | pp. 23–26 | Talentos que somam magia |
| True Channel Spell não abria o espaço de 10º | pg. 26 | True Channel Spell |
| O Liturgist (Circle of Spirits) começava com 1 Ponto de Foco em vez de 2, e tinha 2 em vez de 3 no 7º | pg. 22 | Circle of Spirits |
| O Seer do 9º não ganhava a resistência a spirit e void | pg. 15 | Seer |
| O sentido do Apparition Sense não aparecia na ficha, nem ficava preciso no 17º do Seer | pp. 15 e 22 | Seer |
| Talento que exige o Saber de uma aparição (Blazing Spirit, Grudge Strike, Roaring Heart…) era aceito com qualquer aparição | pp. 25–26 e 222 | Talento que exige um Saber |
| Cycle of Souls ficava em "confira", mesmo para outra prática | pg. 26 | Cycle of Souls |
| A Animist Dedication não pedia a aparição: sem os Saberes nem as magias dela | pg. 56 | Animist Dedication |
| Apparition Magic não somava espaços | pg. 56 | Apparition Magic |
| Animist's Power oferecia talentos wandering, que ele proíbe | pg. 56 | Animist's Power |

Relinquish Control e Apparition Magic ganharam um aviso com a restrição que o motor não controla.

## Leituras

- **Magia de receptáculo na dedicação**: o texto (pg. 56) não a dá, então o arquétipo fica sem magia de foco.
- **Talento wandering**: troca a cada preparação diária, então vale a aparição sintonizada hoje, mesmo ganha depois do nível da vaga.

## Fica em aberto

- **Talento de repertório pelo arquétipo** (Embodiment of the Balance, Walk the Wilds): ele soma ao "apparition spell repertoire", que a dedicação não
  tem. O texto não resolve; o Criador não acrescenta nada.
- **Apparition Magic**: o espaço entra junto dos outros; só o aviso diz que ele leva apenas magia da aparição.
- **Relinquish Control**: o aviso manda escolher a aparição do vínculo; o Criador não a guarda nem confere.
- **Efeitos de jogo**: bônus do Seer contra assombrações e espíritos, posturas, dispersão de aparição e a forma de avatar ficam na descrição.
