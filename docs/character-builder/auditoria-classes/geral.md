# Comum a todas as classes

Defeitos que apareceram na auditoria de uma classe e valiam para todas. Casos em `scripts/builder-cases/geral.mjs`
(`node --env-file=.env scripts/check-builder-cases.mjs --class geral`).

| Erro | Como o jogador via | Fonte |
| --- | --- | --- |
| Escolha de talento sem chave no catálogo (30 talentos e 3 heranças) era pulada em silêncio | Marshal e Captivator Dedication não treinavam a perícia; Terrain Stalker, Natural Senses, Witch's Armaments, Werecreature e Kijimuna Gnome não perguntavam nada | Player Core 2 pg. 204; Impossible Magic pg. 92; Player Core pg. 263; Howl of the Wild pp. 25–26 e 76; Tian Xia Character Guide pg. 38 |
| Efeito que depende da opção escolhida nunca entrava | Arcane Locomotion sem o deslocamento, Magical Resistance sem a resistência, Guerrilla Dedication e Hold Mark sem a perícia | Guns & Gears (Remastered) pp. 41–42; Battlecry! pg. 60; Player Core pg. 72 |
| Ataque desarmado de talento ou herança não virava golpe | Razortooth Goblin, Iruxi Armaments, Awakened Animal e mais de 60 outras fontes sem ataque na ficha | Player Core pg. 277 |
| Personagem sem nenhum item não tinha nem o punho | Lista de golpes vazia | Player Core pg. 277 |
| Red Mantis Assassin Dedication pedia uma escolha sem opções e não treinava Assassin Lore | Pendência impossível de resolver | Prey for Death pg. 108 |
| Aqueous Dragonblood dava natação 20 | Eram 15 pés | Draconic Codex pg. 216 |
| Background com regra ou texto fora da lista fixa (mais de 90 dos 548) não entregava o que dá | Conservator, Brevic Noble e Toymaker sem o talento; Energy Scarred sem a resistência; Knack for Contraptions e os signos sem a magia; nenhum aviso | Player Core pg. 84; página de cada um na AON |
| Background de "treinado em A ou B" treinava as duas | Able Carter, Firebrand Follower, Blow-In e outros com uma perícia a mais | idem |
| Saber à escolha do background ficava só em aviso | Guard, Noble, Squire, Pilgrim e cerca de 40 outros sem a vaga do Saber | Player Core pp. 86–87; Player Core 2 pp. 50–51 |
| Talento que já vem com a escolha feita perguntava de novo | Farmhand, Deep Orc, Alloysmith: Assurance, Terrain Expertise e Specialty Crafting pendentes | Player Core pg. 86; Rage of Elements pg. 44 |
| Os "Advanced …" de arquétipo ofereciam talento pela metade do nível atual, não do nível em que foram pegos | Advanced Maneuver do 6º liberava talento de 10º no 20º nível | Player Core pp. 219 e 440 |
| Diverse Weapon Expert, Diverse Armor Expert e Ghostly Resistance não mudavam nada | Proficiência, PV e resistência iguais aos de antes do talento | Player Core pg. 219; Core Rulebook pg. 223; Book of the Dead pg. 47 |
| Aumento de perícia depois de talento ou herança que já dá perito se perdia (Medic, Acrobat, Archaeologist, Wrestler Dedication, Skilled Human, War Mage e outros) | Medicine perita aos 2, aumento do 7º gasto nela e o rank seguia perito | Player Core pg. 29; Player Core 2 pg. 208 |

## Em aberto

- Golpe que só existe em forma, efeito ou modo (Werecreature, Core Cannon) aparece como aviso, porque a ficha não marca a forma.
- Ataque dado por item (Berserker's Cloak, enxertos do Monsters of Myth) não vira golpe.
- Aqueous e Summiting Dragonblood: quem já nada ou escala soma 5 pés, que o motor não calcula.
- Guerrilla Dedication oferece as duas perícias mesmo quando só uma está destreinada, caso em que o livro manda escolher essa.
- A segunda opção de traço da Bloodline Mutation não é perguntada: não muda número.

## Aberto na Ficha Virtual

Visto na auditoria e fora do Criador; o Criador exporta o dado certo, mas a Ficha não o usa.

- A rajada do Kineticist rola como ataque de DES (`character-viewer/strikes.ts`), e não pela CD de classe.
- Efeito crítico de especialização: Ruffian, Avenger, punho do Fighter, epítetos do Exemplar, e o Thaumaturge sem o implemento Weapon (`critEffects.ts`).
- Sem contador de panache, frascos versáteis, cursebound, thralls nem das táticas do dia; sem bloco para thrall.
- O Lore usa sempre INT (`loreCheck`), a Medicina do Chirurgeon usa SAB, e o Eclectic Skill não conta no destreinado (`checks.ts`).
- O Spellstrike do arquétipo Spellstriker não é reconhecido, e as amps do Psychic estão pela metade (`psiAmps.ts`).
- Só há uma CD de classe: a do arquétipo vai em aviso.

## Aberto no motor

- Não calculados: Quick Study, Divine Font no 19º e 20º, Weapon Supremacy, runa da Blessed Armament, limite de magias conhecidas dos arquétipos de Witch e Wizard, armaduras de impulso na CA.
- Old-Blood Vishkanya mostra opções com o endereço cru do Foundry.
- Talento legado e o do Remaster, e arma reimpressa em outro livro, podem aparecer os dois no seletor.
