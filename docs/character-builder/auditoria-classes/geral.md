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

## Em aberto

- Golpe que só existe em forma, efeito ou modo (Werecreature, Core Cannon) aparece como aviso, porque a ficha não marca a forma.
- Ataque dado por item (Berserker's Cloak, enxertos do Monsters of Myth) não vira golpe.
- Aqueous e Summiting Dragonblood: quem já nada ou escala soma 5 pés, que o motor não calcula.
- Guerrilla Dedication oferece as duas perícias mesmo quando só uma está destreinada, caso em que o livro manda escolher essa.
- A segunda opção de traço da Bloodline Mutation não é perguntada: não muda número.
