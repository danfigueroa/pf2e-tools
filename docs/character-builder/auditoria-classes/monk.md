# Monk

Auditoria no Criador do 1º ao 20º nível, contra a AON (Player Core 2 pg. 114–127, arquétipo pg. 179, e World Guide pg. 83 para o
Student of Perfection). Casos de regressão em `scripts/builder-cases/monk.mjs`.

## O que foi conferido

| Passo | O que se conferiu | Resultado |
| --- | --- | --- |
| Classe | FOR ou DES como atributo-chave, 10 PV, proficiências iniciais, 18 características e os níveis delas | Certo |
| Origem | Herança com visão na penumbra (Dromaar) e o talento que a exige | 1 erro corrigido |
| Atributos | CD de classe perita no 9º e mestra no 17º, pelo atributo-chave | Certo |
| Perícias | 4 + INT, aumentos e o treino da Monk Dedication | Certo; o do Student of Perfection foi corrigido |
| Características | Ataque, defesa sem armadura, Percepção, Incredible Movement e as três escolhas do Path to Perfection | 2 erros corrigidos |
| Talentos | 138 talentos do seletor contra os da AON: nível, pré-requisitos, escolhas e efeito permanente | 6 erros corrigidos |
| Magias | Magias de qi, tradição, graduação (1º, 9º e 17º), pontos de foco e opções dos talentos avançados | 2 erros corrigidos |
| Equipamento | Punho, Handwraps, armas de monge simples, marciais e avançadas, arcos e Monk Kit | 3 erros corrigidos |
| Companheiros | A classe não dá companheiro nem familiar | Não se aplica |
| Detalhes e Resumo | Tradição e magias de qi, golpes, Deslocamento e PV na ficha compilada | Certo depois das correções |

## Erros corrigidos

| O que o jogador via | Regra | Caso |
| --- | --- | --- |
| O Deslocamento ficava em 25 até o 20º nível, sem aviso; Monk Moves também não somava | Player Core 2 pg. 114 e 179 | Incredible Movement |
| Com a escolha do 7º em branco, o aviso de salvaguarda repetida comparava as escolhas erradas | Player Core 2 pg. 114 | Path to Perfection |
| Monastic Weaponry não treinava nada (Temple Sword atacava como destreinado), nem o Monastic Archer Stance o Gakgung | Player Core 2 pg. 118 | Monastic Weaponry |
| Advanced Monastic Weaponry não tinha efeito, em nenhuma das duas versões | Player Core 2 pg. 121 | Monastic Weaponry |
| Familiaridade de ancestralidade por traço (Elven Weapon Familiarity) não treinava a arma marcial do povo, em toda classe | Player Core pg. 49 | Familiaridade de ancestralidade |
| Handwraps do Monk rolavam d4; Martial Artist Dedication e Arcane Fists deixavam o punho em d4 | Player Core 2 pg. 114 e 206; Impossible Magic pg. 16 | Punho d6 |
| A postura não dizia que golpe dá nem com que números | Player Core 2 pg. 118–124 | A postura avisa |
| A magia de qi de quem tem Monk Dedication e não conjura não chegava à ficha, e a tradição não era pedida | Player Core 2 pg. 119 e 179 | Qi |
| Student of Perfection pedia outra magia além da Inner Upheaval, não dava Warfare Lore, e a perícia já treinada pedia troca em vez de virar perito | World Guide pg. 83 | Student of Perfection |
| Perfection's Path não perguntava a salvaguarda nem a subia | Player Core 2 pg. 179 | Perfection's Path |
| Peerless Form não somava +2 em Fortitude e Vontade | Player Core 2 pg. 126 | Perfection's Path |
| Monk Resiliency não dava PV, sem aviso. Vale para os sete talentos "Resiliency" | Player Core 2 pg. 179; Player Core pg. 219 | Perfection's Path |
| Cobra Envenom, Fuse Stance, Elemental Fist, os talentos de "ki spells" e os Resiliency ficavam sempre em "confira" | Player Core 2 pg. 119–125 e 179 | Pré-requisitos |
| Sense Ki não dava o sentido; Tongue of Sun and Moon e Enduring Quickness não avisavam do efeito | Pathfinder #167 pg. 75; Core Rulebook pg. 165; Player Core 2 pg. 127 | Pré-requisitos |
| Orc Sight ficava em "confira" para o Dromaar, que tem a visão pedida | Player Core pg. 83 | Visão na penumbra |

A graduação por traço da arma (`traitRank`, com `weaponFits`) vale para qualquer talento que descreva a arma por traço e categoria.
Os bônus de status do Deslocamento passam por `statusSpeed` em `compile.ts`, que fica com o maior: bônus novo entra ali.

## Fica em aberto

- **Golpe da postura na Ficha**: hoje é um aviso no Criador. Uma linha rolável pede mudança em `character-viewer`.
- **Outros efeitos da postura** (CA, resistência, Deslocamento, escalada) não entram nos números, porque só valem nela.
- **Wombat Style** (primeiro de abril) e **Vitality-Manipulating Stance** (Pathfinder #168 pg. 77) não têm o golpe no aviso.
- **Talentos repetidos no seletor**: Advanced Monastic Weaponry, Jellyfish Stance e Rain of Embers Stance aparecem nas duas edições,
  embora a AON marque a antiga como substituída (`remaster.ts`).
- **Qi Spells pela terceira vez** não avisa que não há mais magia de 1º rank para escolher.
- **Perfect Ki Adept** oferece as quatro magias; a certa é a da casa escolhida na dedicação. **Perfect Resistance** só avisa.
