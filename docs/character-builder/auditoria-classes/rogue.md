# Rogue

Fonte: AON (Remaster), Player Core pp. 162–175, 221 e 268; War of Immortals pg. 58 (Avenger); Advanced Player's Guide pg. 134 (Eldritch
Trickster); Player Core 2 pp. 161 e 182 (Swashbuckler Dedication, combinação usada numa das mesas). Casos em `scripts/builder-cases/rogue.mjs`.

## Roteiro

| Etapa | O que foi conferido | Resultado |
| --- | --- | --- |
| Classe | 8 PV, atributo-chave (DES ou o do racket), proficiências de cada nível, os seis rackets da AON (Avenger, Eldritch Trickster, Mastermind, Ruffian, Scoundrel, Thief) | Números certos. Rackets com efeito que faltava: abaixo |
| Origem | Divindade do Avenger, treino repetido com o antecedente | Certo |
| Atributos | Aumentos e reflexo em CA, ataque, CD e PV | Certo |
| Perícias | Stealth, a do racket, 7 + INT (3 + INT no Avenger), aumento em todo nível a partir do 2º | A perícia à escolha do Mastermind não treinava: corrigido |
| Características | Todas as da tabela no nível certo; armadura leve no 13º e 19º, e a média junto no Ruffian e no Avenger; sem Surprise Attack no Avenger | Certo |
| Talentos | Os 110 talentos atuais da AON no seletor, no nível certo; talento de perícia em todo nível; pré-requisitos | Pré-requisitos e Eldritch Trickster: corrigidos |
| Magias | Minor Magic e a conjuração do Eldritch Trickster | Minor Magic não dava truque nenhum: corrigido |
| Equipamento | Sneak Attack (1d6, 2d6, 3d6 e 4d6 no 1º, 5º, 11º e 17º) por arma, DES no dano do Thief, kit da classe | Ruffian, Avenger e Sneak Attacker: corrigidos |
| Companheiros | O Rogue não ganha nenhum | Não se aplica |
| Detalhes e Resumo | `sheet.build`, ações (Debilitating Strike, Master Strike, Hunt Prey do Avenger) | Certo |

## Erros corrigidos

| O que o jogador via | Regra | Caso |
| --- | --- | --- |
| Ruffian sem os dados do Sneak Attack em maça, lança e outras armas que não são ágeis nem de acuidade | Player Core pg. 166 | Ruffian |
| Avenger sem os dados do Sneak Attack na arma favorecida da divindade | War of Immortals pg. 58 | Avenger |
| Mastermind: a perícia escolhida (Arcana, Nature, Occultism ou Religion) não ficava treinada. O mesmo em Elemental Lore e Gildedsoul | Player Core pg. 166; Ancestry Guide pg. 99; Rage of Elements pg. 52 | perícias do racket |
| Eldritch Trickster oferecia qualquer talento de 1º nível, e nenhuma dedicação; a perícia da dedicação entrava tarde, sem a troca | Advanced Player's Guide pg. 134 | Eldritch Trickster |
| Magical Trickster só aparecia no 4º nível para o Eldritch Trickster | Advanced Player's Guide pg. 134 | o mesmo |
| Talentos de Debilitations reprovados no pré-requisito "Debilitating Strike", que o Rogue tem | Player Core pp. 164 e 175 | pré-requisitos |
| Talento de outro racket e o "sneak attack 2d6" do Analyze Weakness sempre em "confira" | Player Core pp. 166–172 | pré-requisitos |
| Minor Magic não dava os dois truques nem avisava | Core Rulebook pg. 184 | Minor Magic |
| Rogue Dedication não treinava Stealth ou Thievery nem dava a perícia à escolha | Player Core pg. 221 | Rogue Dedication |
| Sneak Attacker sem dado no golpe; Skill Mastery (também a do Investigator) sem os dois aumentos nem o talento de perícia; Evasiveness (também a do Swashbuckler) sem Reflexos mestre | Player Core pg. 221; Player Core 2 pp. 178 e 182 | arquétipo Rogue |
| Swashbuckler's Speed do arquétipo não somava os 5 pés fixos | Player Core 2 pg. 182 | Swashbuckler Dedication |
| Swashbuckler Dedication oferecia a perícia de todos os estilos, e não a do Rascal (Thievery) | Player Core 2 pp. 161 e 182 | o mesmo |
| Finishing Precision mudava o dano sem avisar | Player Core 2 pg. 182 | o mesmo |

## Fica em aberto

- **Especialização crítica** do Ruffian (armas que servem ao Sneak Attack) e do Avenger (arma favorecida): `critEffects.ts`, da Ficha, só conhece
  Weapon Tricks. O arquivo estava em reescrita.
- **Avenger**: os dados na arma favorecida só valem contra a presa; o golpe os mostra sempre.
- **Ruffian e "fatal"**: vale o dado base da arma, como no esclarecimento da Paizo; nada muda no crítico.
- **Rogue Dedication**: o treino na CD de classe de Rogue não entra, porque o motor guarda uma CD de classe só.
- **Skill Mastery**: o talento de perícia deveria ser de uma das duas perícias escolhidas; o seletor oferece todos.
- **Strong Arm** (Player Core pg. 171): os 10 pés a mais no alcance da arma de arremesso não entram no golpe, e não há aviso.
- **Swashbuckler Dedication**: já treinado só na perícia escolhida, a troca aparece mesmo que a outra esteja livre.
- **Sawtooth Grapple** ("trained in sawtooth sabers") segue em "confira".
- **Seletor do Eldritch Trickster**: as doze dedicações foram conferidas nos dados; o seletor aberto não foi visto na tela, porque a foto abre o
  personagem só para leitura.
