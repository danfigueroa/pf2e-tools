# Barbarian

Auditoria no Criador do 1º ao 20º nível, contra a AON (Player Core 2 pp. 70–85 e 176, Rage of Elements pg. 54, War of Immortals
pg. 60, Pathfinder #202 pp. 70–71). Casos de regressão em `scripts/builder-cases/barbarian.mjs`.

## O que foi conferido

| Passo | O que se conferiu | Resultado |
| --- | --- | --- |
| Classe | FOR, 12 PV, Athletics e 3 + INT perícias, proficiências e CD de classe por nível | Certo |
| Instintos | As 10 opções da lista e o que cada uma pede | As escolhas próprias não existiam; corrigido |
| Características | Nome e nível contra a AON; efeito em ataque, dano, defesa e deslocamento | 2 erros corrigidos |
| Origem, atributos e perícias | Percurso completo, sem pendência ao fim | Certo |
| Talentos | 97 talentos atuais da AON contra o catálogo: presença, nível, pré-requisitos e escolhas | 7 erros corrigidos |
| Magias | Só o Bloodrager conjura: truques, atributo CAR, Medicine treinada, instinto fixo (níveis 2, 9 e 20) | Certo no que se conferiu |
| Equipamento | Barbarian Kit (Player Core 2 pg. 277): itens, opções e preço; machado e punho em 1, 7, 13 e 15 | Certo |
| Companheiros | A classe não dá nenhum | Não se aplica |
| Arquétipo | Dedicação, Instinct Ability, Juggernaut's Fortitude e Resiliency num Fighter e num Wizard | 3 erros corrigidos |
| Detalhes e ficha | `sheet.build` com golpes, deslocamento, resistências e características | Certo; ver a Fúria na Ficha em aberto |

## Erros corrigidos

| O que o jogador via | Regra | Caso |
| --- | --- | --- |
| No 15º, a Greater Weapon Specialization não dobrava o dano (3 no lugar de 6). Valia também para Gunslinger, Inventor, Investigator e Monk | Player Core 2 pg. 70 | Weapon Specialization |
| Furious Footfalls não somava os 5 pés | Player Core 2 pg. 70 | Furious Footfalls |
| Animal, dragão, elemento, tipo de dano do Giant e tradições da Superstition nunca eram perguntados | Player Core 2 pp. 74–75; Rage of Elements pg. 54 | Animal, dragão, elemento… |
| Os ataques desarmados do instinto Animal não apareciam em lugar nenhum | Player Core 2 pg. 74 | O instinto Animal dá os ataques |
| O instinto Fury não dava o talento extra de 1º nível | Player Core 2 pg. 75 | O instinto Fury dá |
| O dano da Fúria e a Raging Resistance do instinto não apareciam; agora saem num aviso, porque só valem em Fúria | Player Core 2 pp. 70 e 74–75 | O dano da Fúria |
| Raging Intimidation dava Intimidating Glare sem treino e Scare to Death no 1º nível | Player Core 2 pg. 77 | Raging Intimidation |
| Animal Skin não levava a defesa sem armadura a especialista | Player Core 2 pg. 78 | Animal Skin |
| Unstoppable Juggernaut não dava a resistência a todo dano, sem aviso | Player Core 2 pg. 85 | Unstoppable Juggernaut |
| Talento de outro instinto saía como "confira"; a Scouring Rage, sempre | Player Core 2 pp. 74 e 80 | Talento de outro instinto |
| Elemental Evolution oferecia os sete tipos de dano para qualquer elemento | Rage of Elements pg. 54 | Elemental Evolution |
| A Instinct Ability do arquétipo pedia o talento do Fury em qualquer instinto e não pedia o animal, o dragão nem o elemento | Player Core 2 pg. 176 | No arquétipo |
| Juggernaut's Fortitude não levava Fortitude a mestre | Player Core 2 pg. 176 | Os talentos Resiliency |
| Os talentos Resiliency (Barbarian, Champion, Fighter, Guardian, Monk e Ranger) não davam PV | Player Core 2 pg. 176; Player Core pg. 219 | Os talentos Resiliency |

Os traços dos ataques do animal vão para a Ficha por `api/_lib/gear-core.js`, porque a AON não os tem como item. A tabela é par
da de `engine/barbarian.ts`, e o caso do instinto Animal compara as duas.

## Fica em aberto

- **A Ficha só conhece a Fúria básica** (`character-viewer/rage.ts`): +2 para todo instinto. Titan Mauler e Raging Resistance são
  presos a um personagem pelo nome, com o tipo de dano fixo. Conserto: ler o instinto e a escolha de `specials`.
- **Animal Skin em Fúria** (+2 ou +3 de item na CA, DES máx. +3): situacional, fica no aviso do talento.
- **A arma grátis do Giant** entra à mão em Equipamento, como recebida; o tamanho Large da arma não é modelado.
- **A teia do instinto Animal (Spider)** não causa dano: fica na dica da opção, sem golpe.
- **Instintos legados** seguem valendo em fichas antigas, sem o aviso com os números da Fúria: os da Core Rulebook são outros.
- **Fast Movement** (Core Rulebook pg. 89), legado, ainda é oferecido no 4º, embora a Furious Footfalls do Remaster o substitua.
