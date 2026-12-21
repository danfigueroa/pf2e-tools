# Matriz de cobertura do Criador

Gerada por `node --env-file=.env scripts/check-builder-matrix.mjs --doc` contra o catálogo 2026.12.7 e o gabarito da AON de 2026-12-18.
Não edite à mão. O que cada célula confere e o que segue pendente estão no cabeçalho do script.

**Escopo de "verificada":** compila e exporta, mantém o ramo, a agenda do nível (talentos, aumentos de perícia e de
atributo) é a da tabela da AON, PV e graduações iniciais são os da AON e nenhuma graduação cai. Não confere ainda
as graduações de cada nível depois do 1º, os efeitos de cada característica nem magias: isso segue pendente.

| Classe | Ramos | Verificadas | Pendentes | Divergentes | Conferências que divergem |
| --- | ---: | ---: | ---: | ---: | --- |
| Alchemist | 4 | 60 | 40 | 0 | — |
| Animist | 4 | 100 | 0 | 0 | — |
| Barbarian | 10 | 200 | 20 | 0 | — |
| Bard | 6 | 140 | 0 | 0 | — |
| Champion | 7 | 160 | 0 | 0 | — |
| Cleric | 3 | 60 | 20 | 0 | inicial.fortitude, magia.porDia, graduação.classDC, graduação.attack.simple, graduação.attack.unarmed, graduação.attack.martial, graduação.will, graduação.spell, graduação.fortitude, graduação.defense.light, graduação.defense.medium, graduação.defense.unarmored |
| Commander | 0 | 0 | 20 | 0 | — |
| Druid | 9 | 200 | 0 | 0 | — |
| Exemplar | 0 | 20 | 0 | 0 | — |
| Fighter | 0 | 20 | 0 | 0 | agenda.class |
| Guardian | 0 | 2 | 18 | 0 | — |
| Gunslinger | 6 | 120 | 20 | 0 | — |
| Inventor | 4 | 80 | 20 | 0 | graduação.classDC |
| Investigator | 5 | 120 | 0 | 0 | agenda.skill |
| Kineticist | 0 | 20 | 0 | 0 | — |
| Magus | 10 | 20 | 200 | 0 | — |
| Monk | 0 | 20 | 0 | 0 | — |
| Necromancer | 4 | 100 | 0 | 0 | — |
| Oracle | 11 | 200 | 40 | 0 | — |
| Psychic | 10 | 100 | 120 | 0 | — |
| Ranger | 4 | 60 | 40 | 0 | — |
| Rogue | 6 | 80 | 60 | 0 | graduação.defense.medium |
| Runesmith | 0 | 20 | 0 | 0 | — |
| Sorcerer | 18 | 120 | 260 | 0 | — |
| Summoner | 15 | 240 | 80 | 0 | — |
| Swashbuckler | 6 | 20 | 120 | 0 | agenda.skill |
| Thaumaturge | 11 | 240 | 0 | 0 | — |
| Witch | 16 | 340 | 0 | 0 | — |
| Wizard | 34 | 660 | 40 | 0 | — |
| **Total** | 203 | 3522 | 1118 | 0 | |

## Efeitos estáticos que o motor não calcula

Cada linha mantém pendentes as células da classe a partir do nível indicado: é o trabalho de motor da P3.

- **Sorcerer** (Elemental), nível 1: Elemental: o app não calcula "Cantrip: see Elemental Influences below".
- **Sorcerer** (Elemental), nível 1: Elemental: o app não calcula "1st: see Elemental Influences below".
- **Sorcerer** (Elemental), nível 1: Elemental: o app não calcula "3rd: see Elemental Influences below".
- **Sorcerer** (Elemental), nível 1: Elemental: o app não calcula "6th: see Elemental Influences below".
- **Sorcerer** (Genie), nível 1: Genie: o app não calcula "2nd: variable".
- **Sorcerer** (Genie), nível 1: Genie: o app não calcula "5th: variable".
- **Sorcerer** (Genie), nível 1: Genie: o app não calcula "8th: variable".

## Efeitos situacionais não conferidos

Regras do Foundry que o motor não processa (situacionais, de item ou de condição). Ficam pendentes até alguém
confirmar, uma a uma, que não mudam número fixo da ficha.

- **Alchemist**: Bomber, Toxicologist
- **Barbarian**: Bloodrager
- **Cleric**: Battle Creed, Battle Harbinger: com arma favorecida simples ou ataque desarmado, você ganha Deadly Simplicity (Divine Mysteries pg. 272); anote-o como talento concedido., Battle font: as auras de batalha (bane e bless) usam a CD de classe, não a de magia (Divine Mysteries pg. 272)., Toughness
- **Commander**: Commander
- **Guardian**: Diehard
- **Gunslinger**: Way of the Spellshot
- **Inventor**: Light mortar (Battlecry! pg. 64): CA 14, PV 13 (limiar 6), Dureza 5, Fortitude e Reflexos +4; Launch 2d6 de concussão em explosão de 3 m, Reflexos básico CD 14. A modificação escolhida fica por conta da ficha., Light mortar (Battlecry! pg. 64): CA 15, PV 16 (limiar 8), Dureza 5, Fortitude e Reflexos +5; Launch 2d6 de concussão em explosão de 3 m, Reflexos básico CD 15. A modificação escolhida fica por conta da ficha., Light mortar (Battlecry! pg. 64): CA 16, PV 19 (limiar 9), Dureza 5, Fortitude e Reflexos +6; Launch 2d6 de concussão em explosão de 3 m, Reflexos básico CD 16. A modificação escolhida fica por conta da ficha., Light mortar (Battlecry! pg. 64): CA 17, PV 22 (limiar 11), Dureza 5, Fortitude e Reflexos +7; Launch 2d6 de concussão em explosão de 3 m, Reflexos básico CD 17. A modificação escolhida fica por conta da ficha., Light mortar (Battlecry! pg. 64): CA 18, PV 25 (limiar 12), Dureza 10, Fortitude e Reflexos +8; Launch 3d6 de concussão em explosão de 3 m, Reflexos básico CD 18. A modificação escolhida fica por conta da ficha., Light mortar (Battlecry! pg. 64): CA 19, PV 28 (limiar 14), Dureza 10, Fortitude e Reflexos +9; Launch 3d6 de concussão em explosão de 3 m, Reflexos básico CD 19. A modificação escolhida fica por conta da ficha., Light mortar (Battlecry! pg. 64): CA 22, PV 31 (limiar 15), Dureza 10, Fortitude e Reflexos +10; Launch 3d6 de concussão em explosão de 3 m, Reflexos básico CD 22. A modificação escolhida fica por conta da ficha., Light mortar (Battlecry! pg. 64): CA 23, PV 34 (limiar 17), Dureza 10, Fortitude e Reflexos +11; Launch 3d6 de concussão em explosão de 3 m, Reflexos básico CD 23. A modificação escolhida fica por conta da ficha., Light mortar (Battlecry! pg. 64): CA 24, PV 37 (limiar 18), Dureza 10, Fortitude e Reflexos +12; Launch 4d6 de concussão em explosão de 3 m, Reflexos básico CD 24. A modificação escolhida fica por conta da ficha., Light mortar (Battlecry! pg. 64): CA 25, PV 40 (limiar 20), Dureza 15, Fortitude e Reflexos +15; Launch 4d6 de concussão em explosão de 3 m, Reflexos básico CD 25. A modificação escolhida fica por conta da ficha., Light mortar (Battlecry! pg. 64): CA 26, PV 43 (limiar 21), Dureza 15, Fortitude e Reflexos +16; Launch 4d6 de concussão em explosão de 3 m, Reflexos básico CD 26. A modificação escolhida fica por conta da ficha., Light mortar (Battlecry! pg. 64): CA 27, PV 46 (limiar 23), Dureza 15, Fortitude e Reflexos +17; Launch 4d6 de concussão em explosão de 3 m, Reflexos básico CD 27. A modificação escolhida fica por conta da ficha., Light mortar (Battlecry! pg. 64): CA 28, PV 49 (limiar 24), Dureza 15, Fortitude e Reflexos +18; Launch 5d6 de concussão em explosão de 3 m, Reflexos básico CD 28. A modificação escolhida fica por conta da ficha., Light mortar (Battlecry! pg. 64): CA 29, PV 52 (limiar 26), Dureza 15, Fortitude e Reflexos +19; Launch 5d6 de concussão em explosão de 3 m, Reflexos básico CD 29. A modificação escolhida fica por conta da ficha., Light mortar (Battlecry! pg. 64): CA 32, PV 55 (limiar 27), Dureza 20, Fortitude e Reflexos +22; Launch 5d6 de concussão em explosão de 3 m, Reflexos básico CD 32. A modificação escolhida fica por conta da ficha., Light mortar (Battlecry! pg. 64): CA 33, PV 58 (limiar 29), Dureza 20, Fortitude e Reflexos +23; Launch 5d6 de concussão em explosão de 3 m, Reflexos básico CD 33. A modificação escolhida fica por conta da ficha., Light mortar (Battlecry! pg. 64): CA 34, PV 61 (limiar 30), Dureza 20, Fortitude e Reflexos +24; Launch 6d6 de concussão em explosão de 3 m, Reflexos básico CD 34. A modificação escolhida fica por conta da ficha., Light mortar (Battlecry! pg. 64): CA 35, PV 64 (limiar 32), Dureza 20, Fortitude e Reflexos +25; Launch 6d6 de concussão em explosão de 3 m, Reflexos básico CD 35. A modificação escolhida fica por conta da ficha., Light mortar (Battlecry! pg. 64): CA 36, PV 67 (limiar 33), Dureza 20, Fortitude e Reflexos +26; Launch 6d6 de concussão em explosão de 3 m, Reflexos básico CD 36. A modificação escolhida fica por conta da ficha., Light mortar (Battlecry! pg. 64): CA 37, PV 70 (limiar 35), Dureza 20, Fortitude e Reflexos +27; Launch 6d6 de concussão em explosão de 3 m, Reflexos básico CD 37. A modificação escolhida fica por conta da ficha.
- **Magus**: Aloof Firmament, Inexorable Iron, Laughing Shadow, Resurgent Maelstrom, Sparkling Targe, Starlit Span, Twisting Tree, Twofold Tine, Unfurling Brocade, Volatile Spark
- **Oracle**: Nudge the Scales
- **Psychic**: The Distant Grasp, The Infinite Eye, The Oscillating Wave, The Silent Whisper, The Tangible Dream, The Unbound Step
- **Ranger**: Flurry, Vindicator: com arma favorecida simples ou ataque desarmado de dado menor que d6, você ganha Deadly Simplicity (War of Immortals pg. 64); anote-o como talento concedido.
- **Rogue**: Avenger, Mastermind, Ruffian
- **Sorcerer**: Aesir, Angelic, Demonic, Draconic, Elemental, Genie, Hag, Harrow, Imperial, Nymph, Phoenix, Shadow, Wyrmblessed
- **Summoner**: Aberrant, Fey, Psychopomp, Undead
- **Swashbuckler**: Battledancer, Braggart, Fencer, Gymnast, Rascal, Wit
- **Wizard**: Improved Familiar Attunement, School of Thassilonian Rune Magic

## Divergências conhecidas

- `Cleric|inicial.fortitude` (níveis 1) (ramo `doctrine:doctrine-5`): Warpriest: "you have expert proficiency in Fortitude saves" já no 1º nível (Player Core pg. 112); a AON estrutura só a graduação da classe sem doutrina.
- `Cleric|inicial.fortitude` (ramo `doctrine:doctrine-6`): Battle Harbinger, Initial Creed: Fortitude expert já no 1º (Divine Mysteries pg. 272); a página da classe não conhece o arquétipo de classe.
- `Fighter|agenda.class` (níveis 9, 15): Combat Flexibility (9º) e Improved Flexibility (15º) dão um talento de Fighter de até 8º e 14º (Player Core pg. 136); o motor os põe como vaga de talento de classe, e a tabela os lista como característica.
- `Investigator|agenda.skill` (níveis 3, 5, 7, 9, 11, 13, 15, 17, 19): Skillful Lessons: um talento de perícia no 3º e em todo nível ímpar seguinte (Player Core 2 pg. 100); a tabela o lista como característica.
- `Swashbuckler|agenda.skill` (níveis 3, 7, 15): Stylish Tricks: um talento de perícia extra no 3º, 7º e 15º (Player Core 2 pg. 158); a tabela o lista como característica. O aumento extra da mesma característica é a vaga `skill-increase-<nível>-stylish`.
- `Cleric|graduação.fortitude` (níveis 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20) (ramo `doctrine:doctrine-4`): Cloistered Cleric (Player Core pg. 112): a doutrina sobe Fortitude a expert no 3º; a página da classe deixa a progressão para a doutrina.
- `Cleric|graduação.fortitude` (níveis 15, 16, 17, 18, 19, 20) (ramo `doctrine:doctrine-5`): Warpriest (Player Core pg. 112): a doutrina sobe Fortitude a mestre no 15º.
- `Cleric|graduação.fortitude` (ramo `doctrine:doctrine-6`): Battle Harbinger: Fortitude expert no 1º (Initial Creed) e mestre no 13º (Major Creed), Divine Mysteries pg. 272.
- `Cleric|graduação.spell` (níveis 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20) (ramo `doctrine:doctrine-4`): Cloistered Cleric (Player Core pg. 112): a doutrina sobe magia a expert no 7º, mestre no 15º e lendária no 19º.
- `Cleric|graduação.spell` (níveis 11, 12, 13, 14, 15, 16, 17, 18, 19, 20) (ramo `doctrine:doctrine-5`): Warpriest (Player Core pg. 112): a doutrina sobe magia a expert no 11º e mestre no 19º.
- `Cleric|graduação.spell` (ramo `doctrine:doctrine-6`): Battle Harbinger, Greater Creed (11º): magia a expert (Divine Mysteries pg. 272).
- `Cleric|graduação.attack.simple` (níveis 11, 12, 13, 14, 15, 16, 17, 18, 19, 20) (ramo `doctrine:doctrine-4`): Cloistered Cleric (Player Core pg. 112): a doutrina sobe armas simples e ataques desarmados a expert no 11º.
- `Cleric|graduação.attack.simple` (níveis 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20) (ramo `doctrine:doctrine-5`): Warpriest (Player Core pg. 112): a doutrina sobe armas simples, marciais e ataques desarmados a expert no 7º.
- `Cleric|graduação.attack.simple` (ramo `doctrine:doctrine-6`): Battle Harbinger, Lesser Creed (5º): armas simples, marciais, desarmados e a favorecida a expert (Divine Mysteries pg. 272).
- `Cleric|graduação.attack.unarmed` (níveis 11, 12, 13, 14, 15, 16, 17, 18, 19, 20) (ramo `doctrine:doctrine-4`): Cloistered Cleric (Player Core pg. 112): a doutrina sobe armas simples e ataques desarmados a expert no 11º.
- `Cleric|graduação.attack.unarmed` (níveis 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20) (ramo `doctrine:doctrine-5`): Warpriest (Player Core pg. 112): a doutrina sobe armas simples, marciais e ataques desarmados a expert no 7º.
- `Cleric|graduação.attack.unarmed` (ramo `doctrine:doctrine-6`): Battle Harbinger, Lesser Creed (5º): armas simples, marciais, desarmados e a favorecida a expert (Divine Mysteries pg. 272).
- `Cleric|graduação.attack.martial` (níveis 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20) (ramo `doctrine:doctrine-5`): Warpriest (Player Core pg. 112): a doutrina sobe armas marciais: treinado no 3º, expert no 7º.
- `Cleric|graduação.attack.martial` (ramo `doctrine:doctrine-6`): Battle Harbinger: armas marciais treinadas no 1º (Initial Creed) e expert no 5º (Lesser Creed), Divine Mysteries pg. 272.
- `Cleric|graduação.defense.light` (níveis 13, 14, 15, 16, 17, 18, 19, 20) (ramo `doctrine:doctrine-5`): Warpriest (Player Core pg. 112): a doutrina sobe armadura leve e média a expert no 13º, com o Divine Defense.
- `Cleric|graduação.defense.light` (ramo `doctrine:doctrine-6`): Battle Harbinger: armadura leve e média treinadas no 1º, expert no 13º com o Divine Defense e mestre no 19º (Final Creed), Divine Mysteries pg. 272.
- `Cleric|graduação.defense.medium` (níveis 13, 14, 15, 16, 17, 18, 19, 20) (ramo `doctrine:doctrine-5`): Warpriest (Player Core pg. 112): a doutrina sobe armadura leve e média a expert no 13º, com o Divine Defense.
- `Cleric|graduação.defense.medium` (ramo `doctrine:doctrine-6`): Battle Harbinger: armadura leve e média treinadas no 1º, expert no 13º com o Divine Defense e mestre no 19º (Final Creed), Divine Mysteries pg. 272.
- `Rogue|graduação.defense.medium` (níveis 13, 14, 15, 16, 17, 18, 19, 20) (ramo `racket:racket-7`): Ruffian (Player Core pg. 166): treinado em armadura média, que vai a expert e a mestre junto com Light Armor Expertise (13º) e Light Armor Mastery (19º); a página da classe não fala da subclasse.
- `Rogue|graduação.defense.medium` (níveis 13, 14, 15, 16, 17, 18, 19, 20) (ramo `racket:racket-10`): Avenger (War of Immortals pg. 58): treinado em armadura média, que vai a expert e a mestre junto com Light Armor Expertise (13º) e Light Armor Mastery (19º).
- `Cleric|magia.porDia` (ramo `doctrine:doctrine-6`): Battle Harbinger Spells per Day (Divine Mysteries pg. 272): no máximo dois espaços nos dois ranks mais altos, sem o 10º; a tabela é a do arquétipo, não a do Cleric.
- `Cleric|graduação.classDC` (ramo `doctrine:doctrine-6`): Battle Harbinger: CD de classe expert no 5º (Lesser Creed), mestre no 15º (True) e lendária no 19º (Final Creed), Divine Mysteries pg. 272.
- `Cleric|graduação.will` (ramo `doctrine:doctrine-6`): Battle Harbinger: sem Resolute Faith; Vontade a mestre só no 15º (True Creed), Divine Mysteries pg. 272.
- `Inventor|graduação.classDC` (níveis 7, 8, 15, 16) (ramo `innovation:innovation-4`): Munitions Master (Battlecry! pg. 64): Inventive Expertise no 7º em vez do 9º e Inventive Mastery no 15º em vez do 17º.
- `Cleric|graduação.defense.unarmored` (ramo `doctrine:doctrine-6`): Battle Harbinger, Final Creed (19º): defesa sem armadura a mestre (Divine Mysteries pg. 272).

## Erros do catálogo publicado à espera da importação

Já corrigidos em `scripts/rules-data/corrections.json`; valem quando o catálogo for reimportado (`import-rules.mjs --mechanics-only`).

