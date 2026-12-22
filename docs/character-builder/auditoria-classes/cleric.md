# Cleric

Conferido do 1º ao 20º nível contra a AON (Player Core pp. 108–121; Divine Mysteries pp. 9 e 272–274; Gods & Magic pg. 105), com
Cloistered Cleric, Warpriest e Battle Creed. Casos em `scripts/builder-cases/cleric.mjs`.

| Etapa | O que foi conferido | Resultado |
| --- | --- | --- |
| Classe | Sabedoria, 8 PV, proficiências nível a nível das três doutrinas, CD de classe | Certo; a contagem de doutrinas do campo dizia 5 e o seletor mostrava 3: corrigido |
| Origem | Divindade obrigatória na aba Classe; perícia repetida com o antecedente vira perícia à escolha | Certo |
| Atributos | Aumentos e reflexo em CD, ataque de magia e PV | Certo |
| Perícias | Religion, a perícia da divindade e 2 + INT | Certo; na Cleric Dedication a da divindade faltava: corrigido |
| Características | Tabela do 1º ao 20º; creeds do Battle Harbinger no lugar das doutrinas | Certo |
| Talentos | 90 talentos vigentes na AON, todos no seletor e no nível certo; pré-requisitos | Correções abaixo; Cantrip Expansion e Maker of Miracles não somavam espaços e foram corrigidos à parte |
| Magias | Espaços por dia, Fonte Divina (4, 5 e 6), domínios com magia inicial e avançada, magias da divindade | Magias da divindade não apareciam: corrigido |
| Equipamento | Arma favorecida (rank e dado), armaduras das doutrinas e dos talentos | Dado e armadura pesada: corrigidos |
| Companheiros | A classe não dá nenhum | Não se aplica |
| Detalhes e Resumo | Arma favorecida, doutrina, talentos, fonte e conjurador na ficha publicada | Certo |

## Erros corrigidos

- **As magias da divindade não entravam na lista.** Toda divindade mostrava "sem referência de catálogo", porque só a lista divina
  era carregada e quase todas são de outras tradições. Player Core pg. 108. Caso "Divindade: as magias dela entram…".
- **Deadly Simplicity não era concedido** ao Warpriest (Player Core pg. 112), ao Battle Creed (Divine Mysteries pg. 272) nem ao
  Vindicator (War of Immortals pg. 64): só um aviso mandava anotar. Agora vem sozinho quando a arma favorecida é simples ou
  desarmada (no Vindicator, desarmado menor que d6). Casos "Warpriest e Battle Creed ganham…" e "Vindicator…".
- **Deadly Simplicity não mudava o dado** do golpe nem da ficha (Player Core pg. 113). Caso "Deadly Simplicity aumenta o dado…".
- **A Battle Harbinger Dedication vinha de graça no 1º nível**, com Toughness e PV a mais, e aparecia de novo no 2º. O mesmo no
  Avenger (War of Immortals pg. 58) e no Spellshot (Guns & Gears pg. 140). Concessão com nível mínimo agora espera o nível.
  Caso "Battle Harbinger: a dedicação é…".
- **Warpriest’s Armor e Harbinger's Protection não davam armadura pesada** (Player Core pg. 116; Divine Mysteries pg. 274). O
  conserto vale para todo talento cujo rank copia outro. Caso "Warpriest’s Armor e Harbinger’s Protection…".
- **Pré-requisitos da divindade ficavam sempre em "confira"**: fonte de cura ou dano, holy/unholy, as duas fontes, arma favorecida.
  Caso "Pré-requisitos da divindade decidem…".
- **A Cleric Dedication não pedia divindade**, não treinava a perícia dela, e o Basic Cleric Spellcasting não liberava as magias dela
  (Player Core pg. 217). O treino e o pedido valem também para a Champion Dedication (Player Core 2 pg. 177). Caso "Cleric Dedication pede…".
- **Splinter Faith, Syncretism, Creed Magic e o Volume do Warpriest’s Armor** não eram calculados nem avisados: agora avisam. Sem caso.
- **Ficha: o Battle Creed não mostrava a especialização crítica** com a arma favorecida desde o 5º nível (Divine Mysteries pg. 272).
  Conferido no `check-rolls.mjs`.

## Fica em aberto

- **Rank da Fonte Divina no 19º e 20º nível.** O Criador usa o 10º rank ("your highest rank of cleric spell slots"), mas o Miraculous
  Spell diz que o espaço de 10º não serve a habilidades que dão mais espaços (Player Core pg. 108). Texto ambíguo: decisão da mesa.
- **Splinter Faith, Syncretism e Creed Magic** pedem escolhas novas (quatro domínios, segunda divindade, espaços próprios).
- **Avatar's Audience**: o interplanar teleport inato só tem aviso (Player Core pg. 121).
- **Arma favorecida que o catálogo não reconhece** ("Light Crossbow", "heavy mace") e, no Vindicator, ataques naturais (garras,
  mandíbula) sem dado conhecido: aviso para conferir, sem conceder.
- **Divindade com mais de uma arma favorecida**: todas contam como favorecidas, decisão que já existia.
