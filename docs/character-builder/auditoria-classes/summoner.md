# Summoner

Fonte: AON, edição atual da classe em Impossible Magic pp. 63–85 e 91; eidolon Elemental em Rage of Elements pg. 38 e Swarm em
Battlecry! pg. 72. Casos em `scripts/builder-cases/summoner.mjs`.

## Roteiro

| Etapa | O que foi conferido | Resultado |
| --- | --- | --- |
| Classe | CAR, 10 PV, proficiências de cada nível, os quinze eidolons uma vez cada (os antigos viram os atuais) | Certo; avisos do Sorcerer em quatro deles, corrigido |
| Origem | Idioma do eidolon, que o personagem também sabe | Faltava: corrigido |
| Atributos | CD e ataque de magia pelo CAR; conjunto de cada eidolon | Elemental e Swarm ágeis estavam errados: corrigido |
| Perícias | 3 + INT e as duas do eidolon; a do Dragon pela tradição | Certo |
| Características | Todas as da tabela no nível certo; habilidades de 1º, 7º e 17º de cada eidolon | Faltavam as do Construct e do Fey: corrigido |
| Talentos | Os da classe, um por um: pré-requisito, escolhas e o que muda no bloco | Dual Studies e outros: abaixo |
| Magias | Cinco truques, duas magias por rank até o 9º, assinaturas, Boost Eidolon, Evolution Surge, um ponto de foco e os talentos de vínculo | Certo; tradição do Elemental e lista do Fey, corrigidas |
| Equipamento | A AON não publica kit da classe. Runas de arma, handwraps e Bands of Force chegam ao eidolon | Certo |
| Companheiros | Bloco do eidolon do 1º ao 20º: CA, salvaguardas, golpes, aumentos; sem PV próprio | Números certos; faltavam defesas, sentidos, alcance e sopro: corrigido |
| Detalhes e Resumo | `sheet.build`: conjurador, idiomas e o eidolon com o bloco | Certo |
| Summoner Dedication | Eidolon reduzido, perícias com troca, graduações do personagem, sinergias e conjuração | Não dava nada: corrigido |

## Erros corrigidos

| O que o jogador via | Regra | Caso |
| --- | --- | --- |
| Summoner Dedication não dava eidolon nem perícias, e Basic, Expert e Master Summoner Spellcasting não davam magia | Impossible Magic pg. 91 | dedicação e conjuração |
| Basic e Advanced Synergy ofereciam talento tandem, que o arquétipo não pode ter | Impossible Magic pg. 91 | dedicação |
| Eidolon Elemental perguntava a tradição, que é sempre primal | Rage of Elements pg. 38 | tradição |
| Elemental e Swarm de Destreza saíam com os atributos da versão de Força | Rage of Elements pg. 38; Battlecry! pg. 72 | atributos |
| O idioma do eidolon não entrava na ficha | Impossible Magic pg. 69 | idioma |
| A tradição do Dragon e o dano do Ranged Combatant eram perguntados duas vezes, em lugares diferentes | Impossible Magic pp. 75 e 79 | uma vez só |
| Aberrant, Fey, Psychopomp e Undead avisavam de um efeito que é da linhagem do Sorcerer | Impossible Magic pp. 70–77 | homônimo |
| O bloco omitia resistências, fraquezas, visão, faro e alcance | Impossible Magic pp. 76–84 | defesas |
| Dragon Breath não pedia área nem dano; Eidolon's Wrath não pedia o dano | Impossible Magic pp. 75 e 81 | sopro |
| Dual Studies não pedia perícia nenhuma | Impossible Magic pg. 78 | Dual Studies |
| Construct não ganhava os talentos de evolução do 7º e do 17º | Impossible Magic pg. 73 | Construct |
| Fey não dava Magical Understudy nem Magical Adept, e magia arcana de ilusão ou mental não podia entrar no repertório | Impossible Magic pg. 75 | Fey |
| Phase Out, Weighty Impact e a perícia da tradição nos talentos de conjuração só diziam "confira" | Impossible Magic pp. 81, 83 e 91 | pré-requisitos |
| Seis talentos sem efeito nos números não diziam o que anotar | Impossible Magic pp. 81–85 | avisos |
| A aba Companheiros mostrava `eidolon:eidolon-23` no lugar do nome e mandava usar Act Together a quem só tem a dedicação | Impossible Magic pg. 91 | só na tela, conferido por foto |

## Fica em aberto

- **Magias do eidolon** (Magical Understudy, Adept e Master, Share Eidolon Magic) e **talentos de perícia do Skilled Partner**: o build
  não tem onde guardar magia ou talento do eidolon. Só há aviso.
- **Trocas diárias** (Flexible e True Transmogrification): o build não tem escolha do dia. Só há aviso.
- **Advanced Synergy**: o nível de Summoner é metade do nível atual, não do nível em que o talento foi tomado. É comum a todo
  talento "Advanced …" de arquétipo.
- **Arquétipo legado** (Secrets of Magic pp. 76–77): a dedicação antiga dá o eidolon, mas a conjuração limitada dela
  (*bounded spellcasting*) e o Signature Synergy não são calculados. A edição atual os substitui ou os retirou.
- **Dual Studies com aumento de perícia**: a regra não diz se a graduação ganha depois, por aumento, passa ao eidolon. O Criador entende
  que sim, porque o aumento é outra fonte.
- **Meld Into Eidolon e Twin Eidolon**: usar os números do eidolon é estado de jogo; a ficha não os troca.
