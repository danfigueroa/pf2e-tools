# Exemplar

Fonte: AON, War of Immortals pp. 28–47 (classe) e 57 (arquétipo); Pathfinder #217 pp. 78–79 (dois epítetos de domínio, dois de talentos e
talentos). Casos em `scripts/builder-cases/exemplar.mjs`.

## Roteiro

| Etapa | O que foi conferido | Resultado |
| --- | --- | --- |
| Classe | 10 PV, FOR ou DES, proficiências em cada nível da tabela (Fortitude expert no 1º, armas 5º e 13º, armadura 13º e 19º, Percepção 9º e 17º, CD 9º e 17º), aviso de classe rara | Certo |
| Origem | Santificação sem divindade (Sanctified Soul) | Corrigido |
| Atributos | Aumentos e reflexo em CA, ataque, CD e PV | Certo |
| Perícias | Religion e 3 + INT; a perícia do epíteto raiz | Epíteto raiz: corrigido |
| Características | Três ikons no 1º, entre as 21; epítetos no 3º (6), 7º (8) e 15º (4) | Epítetos de domínio e golpes: corrigidos |
| Talentos | Os 49 talentos da AON no nível certo; o "Usage" de cada talento Ikon; pré-requisito por epíteto; Additional Ikon | Corrigidos |
| Magias | A classe não conjura | Não se aplica |
| Equipamento | Arma ou escudo concedido por cada ikon, Humble Strikes, Spirit Striking | Os dois últimos: corrigidos |
| Companheiros | O Exemplar não ganha nenhum | Não se aplica |
| Detalhes e Resumo | `sheet.build`: dado e dano da arma, santificação, a ikon de cada talento | Corrigido |

## Erros corrigidos

| O que o jogador via | Regra | Caso |
| --- | --- | --- |
| Arma simples com o dado normal: o Humble Strikes não aumentava um passo | War of Immortals pg. 28 | Humble Strikes |
| Golpes sem o dano de espírito do Spirit Striking (2, 3 ou 4) e do Greater (o dobro) | War of Immortals pg. 28 | o mesmo |
| The Brave e os outros epítetos raiz com a perícia já treinada: a troca por outra não aparecia | War of Immortals pg. 28 | epíteto raiz |
| Epíteto de domínio perguntava o tipo do Energized Spark duas vezes, e a segunda oferecia os doze | War of Immortals pg. 33 | epíteto de domínio |
| Restless as the Tides não dava o Energized Spark (água ou frio) | War of Immortals pg. 33 | o mesmo |
| Talento Ikon não perguntava qual ikon o recebe nem conferia corpo, vestida ou tipo de arma | War of Immortals pp. 28 e 35–42; Pathfinder #217 pg. 79 | talento Ikon |
| Talento Ikon repetido em outra ikon, que a regra permite, saía como repetição a conferir | War of Immortals pg. 28 | talento repetido |
| Additional Ikon e Second Ikon aceitavam, sem aviso, uma ikon que o personagem já tem | War of Immortals pp. 37 e 57 | Additional Ikon |
| Ikon vestida perguntava "item novo ou já tenho", sem efeito nenhum | War of Immortals pp. 43–47 | o mesmo |
| Sanctified Soul não santificava (nem na Ficha), e o Vow of Mortal Defiance passava junto | War of Immortals pg. 35 | santificação |
| Talento que pede outro epíteto ficava em "confira" em vez de reprovado | War of Immortals pg. 37 | o mesmo |
| Extract Vow of Nonviolence não pedia o material; Leap the Falls não avisava dos dois talentos | War of Immortals pp. 35 e 39 | o mesmo |
| Exemplar Dedication não dava a ikon nem o treino em armas marciais | War of Immortals pg. 57 | arquétipo |
| Exemplar Resilency não dava os 3 PV por talento do arquétipo | War of Immortals pg. 57 | arquétipo |

## Fica em aberto

- **Imanência e transcendência**: o dano a mais por dado, os bônus e o Speed das ikons só valem com a centelha nela; o Criador avisa e não soma.
- **Ação de transcendência dos talentos Ikon** (Fleeting Arc, Rejoin in Flight…): não está na lista de ações do catálogo; lê-se no talento. O
  mesmo com a do Shadow Sheath e a do Skybearer's Belt.
- **Ikon de arma que o jogador já tem**: o Criador não sabe qual arma é, então oferece o talento quando ela pode servir. O material da ikon
  vestida (metal no Steel on Steel, pano no Follow the Threads of Fate) também fica com o jogador.
- **Energized Spark**: o Spirit Striking sai sempre como dano de espírito; trocar pelo tipo da centelha é escolha de cada golpe.
- **Especialização crítica dos epítetos de domínio**: não entra na Ficha (`critEffects.ts` é da Ficha).
- **Exemplar Dedication e Expertise**: a CD de classe de Exemplar não entra, porque o motor guarda uma CD de classe só; o Expertise avisa.
- **Escolha repetida em talento concedido** (`preselectChoices`): resolvida só para os epítetos. Outras entradas do catálogo têm o campo
  (antecedentes com Assurance e Specialty Crafting, duas heranças) e seguem perguntando.
- **Seletor de talentos**: o uso da ikon só é avisado depois da escolha, não na lista.
