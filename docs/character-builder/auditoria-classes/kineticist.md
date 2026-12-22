# Kineticist

Auditoria no Criador do 1º ao 20º nível, contra a AON (Rage of Elements pp. 13–37, 57 e 224; Pathfinder #223 pp. 228–229). Casos de
regressão em `scripts/builder-cases/kineticist.mjs`; as contas, em `engine/kineticist.ts`.

## O que foi conferido

| Passo | O que se conferiu | Resultado |
| --- | --- | --- |
| Classe | CON, 8 PV, Natureza e 3 + INT perícias; ataques, defesas, salvaguardas, Percepção e CD de classe por nível | Certo |
| Portão e elementos | Single e Dual Gate, seis elementos, impulsos iniciais, Fork the Path e Expand the Portal no 5º, 9º, 13º e 17º | 1 erro corrigido |
| Junções | Os cinco tipos por elemento, sem repetir | 2 erros corrigidos |
| Características | Nome e nível contra a tabela da AON: Extract Element, Reflow, Double Reflow, Final Gate | Certo |
| Origem, atributos e perícias | Percurso completo até o 20º | Certo |
| Talentos | Os 133 da classe na AON contra o catálogo: presença, nível e traços; pré-requisitos e escolhas | 5 erros corrigidos |
| Magias | A classe não conjura; impulso é ação | Não se aplica |
| Equipamento | Elemental Blast (dado, tipos, alcance, ataque, dados por nível) e Gate Attenuator | 1 erro corrigido |
| Companheiros | Elemental Familiar: duas habilidades por dia | Certo; o atributo está em aberto |
| Arquétipo | Os sete talentos do arquétipo num Fighter | 3 erros corrigidos |
| Detalhes e ficha | `sheet.build` com a rajada em `weapons` | Certo depois das correções |

## Erros corrigidos

| O que o jogador via | Regra | Caso |
| --- | --- | --- |
| A rajada elemental não estava nos golpes nem na ficha publicada, e o Gate Attenuator não mudava nada | Rage of Elements pp. 16, 21 e 224 | Rajada elemental é golpe na ficha |
| O Kineticist de ar pegava impulso de terra ou fogo sem aviso, e composto com um elemento só | pg. 13 | Impulso só do elemento que se tem |
| A junção de perícia não treinava a perícia nem dava o talento | pp. 13–14 | Junção de perícia treina |
| Resistência, bônus de perícia e crítico das junções não apareciam em lugar nenhum | pp. 13–14 | Junções que dependem da aura |
| Extended Kinesis era reprovado para todo Kineticist, por "faltar" Base Kinesis | pg. 20 | Pré-requisitos de elemento |
| "Exactly one kinetic element", "two or more…" e a postura do Imperious Aura saíam sempre como "confira" | pp. 22–23 | Pré-requisitos de elemento |
| Elemental Overlap não perguntava qual impulso composto | pg. 22 | Elemental Overlap |
| Elemental Apotheosis não dava os Deslocamentos nem a visão no escuro | pg. 23 | Elemental Apotheosis |
| Kinetic Pinnacle não dizia que o personagem fica acelerado | pg. 23 | Sem caso: só texto |
| A dedicação não mostrava a rajada nem a CD de Kineticist; Expert Kinetic Control e Improved Elemental Blast não mudavam nada, e repetir o segundo dava aviso de repetido | pg. 57 | Kineticist Dedication |
| Add Element não pedia o impulso do segundo elemento, e o talento concedido aceitava elemento errado | pg. 57 | Talentos concedidos pela dedicação |

O golpe da Ficha é a rajada de uma ação à distância. O nome dela diz o alcance, os tipos de dano e o que as duas ações somam. Os
traços vão por `api/_lib/gear-core.js`, porque a rajada não é item da AON.

## Fica em aberto

- **A Ficha trata a rajada como ataque de DES**: desajeitado tira do ataque, e drenado (CON) não tira. O conserto é em
  `character-viewer/strikes.ts`, que só conhece FOR e DES. O corpo a corpo (+FOR) e as duas ações (+CON) são ajuste à mão na rolagem.
- **A Transformação** usa o maior ataque de `weapons` como o ataque próprio na forma de batalha, e a rajada entra nessa conta
  (`transformation-statblock/data/from-pathbuilder.ts`).
- **Gate Attenuator (Major)**: a Constituição do apex não entra nos números; sai uma nota.
- **Armaduras de impulso** (Armor in Earth, Metal Carapace, Hardwood Armor) duram 10 minutos e não entram na CA.
- **Elemental Familiar** usa CON na Percepção, Acrobacia e Furtividade do familiar; o Criador não diz.
- **Reflow Elements** troca impulsos no dia; o Criador guarda só os fixos.
- **Expand the Portal** sem nenhum impulso válido aceita qualquer talento da classe; o Criador avisa vaga errada.
- **Advanced Element Control** limita o talento à metade do nível atual, não à do nível em que foi pego (comum aos "Advanced …").
