# Champion

Fonte: AON (Remaster), Player Core 2 pp. 84–99 e 177; suplementos em Divine Mysteries, Battlecry! e Dark Archive (Remastered).
Casos em `scripts/builder-cases/champion.mjs`.

## Roteiro

| Etapa | O que foi conferido | Resultado |
| --- | --- | --- |
| Classe | FOR ou DES, 10 PV, proficiências de cada nível, as sete causas do Remaster (e as seis antigas, com etiqueta de legado) | Números certos. Causa contra a santificação não avisava: corrigido |
| Origem | Divindade obrigatória, perícia dela (repetida com a do antecedente vira outra à escolha), holy/unholy | Certo |
| Atributos | Aumentos e reflexo em CA, CD e PV | Certo |
| Perícias | Religion, a da divindade, 2 + INT, aumentos | Certo |
| Características | Todas as da tabela no nível certo; magia de devoção filtrada pela fonte divina; bênção no 3º | A bênção não mudava número nenhum: corrigido (Swiftness e Shield) |
| Talentos | Todos os da AON no seletor, no nível certo; pré-requisitos; efeito de cada um | Vários erros: abaixo |
| Magias | Devoção, juramentos, ladainhas, domínio de Deity's Domain, reserva de foco, CAR divina | Certo. As inatas de Sacral Monarch faltavam: corrigido |
| Equipamento | Full Plate com Steel Shield: CA 19, 27, 35 e 41 no 1º, 7º, 13º e 17º, mais 2 com o escudo erguido; kit da classe | Certo. O escudo abençoado ganha a runa do nível: corrigido |
| Companheiros | Montaria jovem no 1º, madura no 6º (Loyal Warhorse), nimble ou savage no 10º, especializada no 16º | Certo. Falta a especialização auspice: há aviso |
| Detalhes e Resumo | `sheet.build`, sentidos, resistências, reação da causa na aba Ações | Santificação e reação não chegavam: corrigido |

## Erros corrigidos

| O que o jogador via | Regra | Caso |
| --- | --- | --- |
| Talento que pede holy, unholy, causa, reação, bênção ou magia de devoção só dizia "confira", tendo ou não | Player Core 2 pp. 93–99 | pré-requisitos |
| Causa holy ou unholy com a santificação oposta passava sem aviso | Player Core 2 pp. 86 e 91–93 | causa × santificação |
| A santificação escolhida não ia para a ficha | Player Core 2 pg. 86 | santificação |
| A reação da causa não aparecia na aba Ações (nem ações de Gunslinger, Kineticist e Summoner com o mesmo formato) | Player Core 2 pp. 91–93 | proficiências e reação |
| Blessed Swiftness não somava 5 pés; Blessed Shield não dava a runa reinforcing | Player Core 2 pg. 86 | bênçãos |
| Mercy não perguntava o tipo, e pegá-la de novo acusava talento repetido (e outros 57 talentos que podem repetir) | Player Core 2 pg. 95 | Mercy |
| Acclimated Mount não perguntava o terreno | Battlecry! pg. 71 | Splinter Faith e Acclimated Mount |
| Splinter Faith não mudava os domínios nem avisava | Divine Mysteries pg. 9 | o mesmo |
| Sacred Defender dava "custom 5"; talento com lista de tipos de resistência não dava nada | Player Core 2 pg. 99 | Sacred Defender… |
| Celestial Form e Fiendish Form sem voo nem darkvision | Divine Mysteries pg. 277 | o mesmo |
| Sacral Monarch sem as duas magias inatas | Dark Archive (Remastered) pg. 177 | o mesmo |
| Champion, Guardian e Sentinel Dedication, Armor Proficiency, Rogue Dedication e afins não treinavam a armadura | Player Core 2 pp. 177 e 215; Player Core pp. 221 e 252 | dedicações |
| Champion Dedication não treinava a perícia da divindade nem pedia a divindade | Player Core 2 pg. 177 | dedicações |

## Fica em aberto

- **Auspicious Mount**: a especialização auspice não está no catálogo de companheiros. Só há aviso.
- **Splinter Faith**: o Criador não guarda os quatro domínios; oferece todos, com aviso.
- **Blessed Armament**: a runa de propriedade concedida (muda a cada dia) não é escolhida no Criador nem vai para a arma.
- **Blessed Swiftness montado**: o bônus passa à montaria. A ficha soma sempre no personagem.
- **Champion Dedication sem divindade**: há aviso, não pendência. A santificação também não é pedida.
- **Armiger's Protection** (Hellfire Dispatches pg. 25): treina só em modelos de armadura Hellknight; o motor treina por categoria.
- **Pré-requisitos do material antigo** (tenets of good/evil, divindade de alinhamento bom) seguem em "confira" de propósito.
- Os textos novos na Ficha (santificação no cabeçalho e Dureza do escudo abençoado) não têm teste automático.
