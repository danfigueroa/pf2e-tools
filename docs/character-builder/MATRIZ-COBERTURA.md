# Matriz de cobertura do Criador

Gerada por `node --env-file=.env scripts/check-builder-matrix.mjs --doc` contra o catálogo 2026.12.7 e o gabarito da AON de 2026-12-18.
Não edite à mão. O que cada célula confere e o que segue pendente estão no cabeçalho do script.

**Escopo de "verificada":** compila e exporta, mantém o ramo, a agenda do nível (talentos, aumentos de perícia e de
atributo) é a da tabela da AON, PV e graduações iniciais são os da AON e nenhuma graduação cai. Não confere ainda
as graduações de cada nível depois do 1º, os efeitos de cada característica nem magias: isso segue pendente.

| Classe | Ramos | Verificadas | Pendentes | Divergentes | Conferências que divergem |
| --- | ---: | ---: | ---: | ---: | --- |
| Alchemist | 4 | 0 | 100 | 0 | — |
| Animist | 4 | 0 | 100 | 0 | — |
| Barbarian | 10 | 200 | 20 | 0 | — |
| Bard | 6 | 140 | 0 | 0 | — |
| Champion | 7 | 160 | 0 | 0 | — |
| Cleric | 3 | 60 | 20 | 0 | graduação.fortitude, graduação.spell, graduação.attack.simple, graduação.attack.unarmed, inicial.fortitude, graduação.attack.martial, graduação.defense.light, graduação.defense.medium |
| Commander | 0 | 0 | 20 | 0 | — |
| Druid | 9 | 200 | 0 | 0 | — |
| Exemplar | 0 | 20 | 0 | 0 | — |
| Fighter | 0 | 20 | 0 | 0 | agenda.class |
| Guardian | 0 | 2 | 18 | 0 | — |
| Gunslinger | 11 | 220 | 20 | 0 | — |
| Inventor | 7 | 120 | 40 | 0 | — |
| Investigator | 5 | 120 | 0 | 0 | agenda.skill |
| Kineticist | 0 | 20 | 0 | 0 | — |
| Magus | 15 | 120 | 200 | 0 | — |
| Monk | 0 | 20 | 0 | 0 | — |
| Necromancer | 4 | 100 | 0 | 0 | — |
| Oracle | 12 | 220 | 40 | 0 | — |
| Psychic | 10 | 100 | 120 | 0 | — |
| Ranger | 4 | 80 | 20 | 0 | — |
| Rogue | 6 | 80 | 60 | 0 | graduação.defense.medium |
| Runesmith | 0 | 20 | 0 | 0 | — |
| Sorcerer | 18 | 120 | 260 | 0 | — |
| Summoner | 26 | 20 | 520 | 0 | — |
| Swashbuckler | 6 | 20 | 120 | 0 | agenda.skill |
| Thaumaturge | 11 | 240 | 0 | 0 | — |
| Witch | 17 | 360 | 0 | 0 | — |
| Wizard | 34 | 660 | 40 | 0 | — |
| **Total** | 229 | 3442 | 1718 | 0 | |

## Efeitos estáticos que o motor não calcula

Cada linha mantém pendentes as células da classe a partir do nível indicado: é o trabalho de motor da P3.

- **Alchemist**, nível 1: Alchemist: o app não calcula "Trained in alchemical bombs".
- **Alchemist**, nível 7: Alchemical Weapon Expertise: o app não calcula "alchemical bombs → expert".
- **Alchemist**, nível 15: Alchemical Weapon Mastery: o app não calcula "alchemical bombs → master".
- **Animist**, nível 1: Animist: o app não calcula "casting: mixed".
- **Inventor** (Construct), nível 1: Companheiro construto: o Criador não calcula PV, CA, salvaguardas, Golpes nem avanços; use o bloco da inovação na AON.
- **Sorcerer** (Elemental), nível 1: Elemental: o app não calcula "Cantrip: see Elemental Influences below".
- **Sorcerer** (Elemental), nível 1: Elemental: o app não calcula "1st: see Elemental Influences below".
- **Sorcerer** (Elemental), nível 1: Elemental: o app não calcula "3rd: see Elemental Influences below".
- **Sorcerer** (Elemental), nível 1: Elemental: o app não calcula "6th: see Elemental Influences below".
- **Sorcerer** (Genie), nível 1: Genie: o app não calcula "2nd: variable".
- **Sorcerer** (Genie), nível 1: Genie: o app não calcula "5th: variable".
- **Sorcerer** (Genie), nível 1: Genie: o app não calcula "8th: variable".
- **Summoner** (Aberrant), nível 1: Eidolon: o Criador guarda o tipo, mas não calcula CA, salvaguardas, Golpes nem evoluções; use o bloco do tipo na AON.

## Efeitos situacionais não conferidos

Regras do Foundry que o motor não processa (situacionais, de item ou de condição). Ficam pendentes até alguém
confirmar, uma a uma, que não mudam número fixo da ficha.

- **Alchemist**: Bomber, Toxicologist
- **Barbarian**: Bloodrager
- **Cleric**: Battle Creed, Toughness
- **Commander**: Commander
- **Guardian**: Diehard
- **Gunslinger**: Way of the Spellshot
- **Magus**: Aloof Firmament, Inexorable Iron, Laughing Shadow, Resurgent Maelstrom, Sparkling Targe, Starlit Span, Twisting Tree, Twofold Tine, Unfurling Brocade, Volatile Spark
- **Oracle**: Nudge the Scales
- **Psychic**: The Distant Grasp, The Infinite Eye, The Oscillating Wave, The Silent Whisper, The Tangible Dream, The Unbound Step
- **Ranger**: Flurry
- **Rogue**: Avenger, Mastermind, Ruffian
- **Sorcerer**: Aesir, Angelic, Demonic, Draconic, Elemental, Genie, Hag, Harrow, Imperial, Nymph, Phoenix, Shadow, Wyrmblessed
- **Summoner**: Aberrant, Fey, Psychopomp, Undead
- **Swashbuckler**: Battledancer, Braggart, Fencer, Gymnast, Rascal, Wit
- **Wizard**: Improved Familiar Attunement, School of Thassilonian Rune Magic

## Divergências conhecidas

- `Cleric|inicial.fortitude` (níveis 1) (ramo `doctrine:doctrine-5`): Warpriest: "you have expert proficiency in Fortitude saves" já no 1º nível (Player Core pg. 112); a AON estrutura só a graduação da classe sem doutrina.
- `Fighter|agenda.class` (níveis 9, 15): Combat Flexibility (9º) e Improved Flexibility (15º) dão um talento de Fighter de até 8º e 14º (Player Core pg. 136); o motor os põe como vaga de talento de classe, e a tabela os lista como característica.
- `Investigator|agenda.skill` (níveis 3, 5, 7, 9, 11, 13, 15, 17, 19): Skillful Lessons: um talento de perícia no 3º e em todo nível ímpar seguinte (Player Core 2 pg. 100); a tabela o lista como característica.
- `Swashbuckler|agenda.skill` (níveis 3, 7, 15): Stylish Tricks: um talento de perícia extra no 3º, 7º e 15º (Player Core 2 pg. 158); a tabela o lista como característica. O aumento extra da mesma característica é a vaga `skill-increase-<nível>-stylish`.
- `Cleric|graduação.fortitude` (níveis 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20) (ramo `doctrine:doctrine-4`): Cloistered Cleric (Player Core pg. 112): a doutrina sobe Fortitude a expert no 3º; a página da classe deixa a progressão para a doutrina.
- `Cleric|graduação.fortitude` (níveis 15, 16, 17, 18, 19, 20) (ramo `doctrine:doctrine-5`): Warpriest (Player Core pg. 112): a doutrina sobe Fortitude a mestre no 15º.
- `Cleric|graduação.spell` (níveis 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20) (ramo `doctrine:doctrine-4`): Cloistered Cleric (Player Core pg. 112): a doutrina sobe magia a expert no 7º, mestre no 15º e lendária no 19º.
- `Cleric|graduação.spell` (níveis 11, 12, 13, 14, 15, 16, 17, 18, 19, 20) (ramo `doctrine:doctrine-5`): Warpriest (Player Core pg. 112): a doutrina sobe magia a expert no 11º e mestre no 19º.
- `Cleric|graduação.attack.simple` (níveis 11, 12, 13, 14, 15, 16, 17, 18, 19, 20) (ramo `doctrine:doctrine-4`): Cloistered Cleric (Player Core pg. 112): a doutrina sobe armas simples e ataques desarmados a expert no 11º.
- `Cleric|graduação.attack.simple` (níveis 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20) (ramo `doctrine:doctrine-5`): Warpriest (Player Core pg. 112): a doutrina sobe armas simples, marciais e ataques desarmados a expert no 7º.
- `Cleric|graduação.attack.unarmed` (níveis 11, 12, 13, 14, 15, 16, 17, 18, 19, 20) (ramo `doctrine:doctrine-4`): Cloistered Cleric (Player Core pg. 112): a doutrina sobe armas simples e ataques desarmados a expert no 11º.
- `Cleric|graduação.attack.unarmed` (níveis 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20) (ramo `doctrine:doctrine-5`): Warpriest (Player Core pg. 112): a doutrina sobe armas simples, marciais e ataques desarmados a expert no 7º.
- `Cleric|graduação.attack.martial` (níveis 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20) (ramo `doctrine:doctrine-5`): Warpriest (Player Core pg. 112): a doutrina sobe armas marciais: treinado no 3º, expert no 7º.
- `Cleric|graduação.defense.light` (níveis 13, 14, 15, 16, 17, 18, 19, 20) (ramo `doctrine:doctrine-5`): Warpriest (Player Core pg. 112): a doutrina sobe armadura leve e média a expert no 13º, com o Divine Defense.
- `Cleric|graduação.defense.medium` (níveis 13, 14, 15, 16, 17, 18, 19, 20) (ramo `doctrine:doctrine-5`): Warpriest (Player Core pg. 112): a doutrina sobe armadura leve e média a expert no 13º, com o Divine Defense.
- `Rogue|graduação.defense.medium` (níveis 13, 14, 15, 16, 17, 18, 19, 20) (ramo `racket:racket-7`): Ruffian (Player Core pg. 166): treinado em armadura média, que vai a expert e a mestre junto com Light Armor Expertise (13º) e Light Armor Mastery (19º); a página da classe não fala da subclasse.

## Erros do catálogo publicado à espera da importação

Já corrigidos em `scripts/rules-data/corrections.json`; valem quando o catálogo for reimportado (`import-rules.mjs --mechanics-only`).

