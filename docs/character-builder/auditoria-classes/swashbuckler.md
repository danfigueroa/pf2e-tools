# Swashbuckler

Fonte: AON (Remaster), Player Core 2 pp. 158–169, 182 (arquétipo) e 277 (kit). Casos em `scripts/builder-cases/swashbuckler.mjs`; a perícia da
dedicação, o Evasiveness e o Swashbuckler's Speed estão no relatório do Rogue.

## Roteiro

| Etapa | O que foi conferido | Resultado |
| --- | --- | --- |
| Classe | 10 PV, DES, proficiências nível a nível (Percepção, salvaguardas, armas, defesas, CD de classe), os seis estilos da AON, uma vez cada | Certo |
| Origem | Treino repetido com o antecedente (Gymnast com Athletics) vira perícia à escolha | Certo |
| Atributos | Aumentos e reflexo em CA, ataque, CD e PV | Certo |
| Perícias | Acrobatics, a do estilo, 4 + INT, aumentos ímpares e os extras do Stylish Tricks no 3º, 7º e 15º | Certo |
| Características | As 24 da tabela no nível certo; a especialização crítica já é da Ficha | Vivacious Speed, Stylish Combatant e Precise Strike não tinham efeito: corrigido |
| Talentos | Os 77 talentos atuais da AON no seletor (comparação automática de nome e nível); pré-requisitos com os seis estilos; talentos concedidos (Fascinating Performance, Dirty Trick, Bon Mot, Cat Fall) | Talento do Stylish Tricks e pré-requisitos: corrigidos |
| Magias, Companheiros | A classe não dá nenhum | Não se aplica |
| Equipamento | Precise Strike por arma, ágil, de acuidade, de arremesso | Corrigido |
| Arquétipo | Dedicação, Basic e Advanced Flair, Riposte, Finishing Precision, Speed e Evasiveness | Finishing Precision e panache: corrigidos |
| Detalhes e Resumo | `sheet.build`: estilo, talentos concedidos e características | Certo |

## Erros corrigidos

| O que o jogador via | Regra | Caso |
| --- | --- | --- |
| O Deslocamento não subia nunca, sem aviso: faltavam +5 no 3º, +10 no 11º e +15 no 19º, que valem sem panache | Player Core 2 pg. 158 (Vivacious Speed) | Vivacious Speed |
| O Precise Strike não aparecia no golpe nem num aviso. Agora soma 2 a 6 em arma ágil ou de acuidade corpo a corpo | pg. 158 | Precise Strike |
| Flying Blade não mudava o golpe de arremesso | pg. 163 | Flying Blade |
| O talento de perícia do 3º, 7º e 15º aceitava qualquer perícia | pg. 158 (Stylish Tricks) | talento de perícia |
| Lethal Finisher sempre em "confira" | pg. 169 | pré-requisitos |
| Flying Blade e Vivacious Afterimage em "confira" para o arquétipo sem a característica | pp. 163 e 182 | pré-requisitos |
| Finishing Precision não somava o 1 de precisão, só avisava; a dedicação não dizia o Deslocamento com panache | pg. 182 | Arquétipo |
| Flamboyant Athlete (escalada e natação) e Panache Paragon (acelerado) sem aviso | pp. 165 e 169 | avisos |

Só avisa, com os números do nível: os dados do finisher (2d6 a 6d6, no lugar do dano fixo), o Deslocamento com panache e o bônus nas ações com bravado.

## Fica em aberto

- **Leitura do Finishing Precision**: a primeira frase fala em "when you have panache", mas o talento dá a característica Precise Strike, que no
  Remaster não pede panache no golpe comum. O Criador soma o 1 sempre.
- **Precisão desligada na Ficha**: `parseExtraDamage` (`character-viewer/strikes.ts`) começa toda precisão desligada, por causa do Sneak Attack. A do
  Precise Strike vale sempre e pede um toque a cada arma. A Ficha estava em reescrita.
- **Arremesso com adaga**: a Ficha mantém a precisão da arma corpo a corpo ao arremessá-la, mesmo sem Flying Blade.
- **Panache e finisher na Ficha**: não há botão que ligue o Deslocamento, o bônus de bravado ou os dados do finisher.
- **Deadly Grace** só avisa: o deadly d8 e o dobro de dados não entram no crítico.
- **Dedicação**: o treino na CD de classe de Swashbuckler não entra, porque o motor guarda uma CD de classe só.
- **"Vigilant Senses"**: o catálogo guarda o nome legado da Perception Mastery do 11º; o efeito está certo.
- **Twinned Defense** (legado) pede Twin Parry, que no Remaster deixou de ser do Swashbuckler: só com arquétipo o pré-requisito passa.

A restrição de perícia da vaga (`skills` em `FeatSlot`) serve a outra classe que tenha regra igual.
