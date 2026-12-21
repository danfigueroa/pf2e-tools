# Matriz de cobertura das magias

Gerada por `node --env-file=.env scripts/combat-spell-matrix.mjs` a partir de `rules_entries`. Não edite à mão.
Dados por magia em [combat-spells.json](../../scripts/rules-data/combat-spells.json), por ID da AON, com fonte e página.
A classificação é de `src/dice/castPlan.ts` e usa só os campos em inglês. Entradas legadas substituídas por uma
Remaster ficam no JSON com `replacedBy` e não entram nas contagens abaixo. Legado sem substituta conta como atual.

- Magias no catálogo: 2798 (1874 atuais, 924 legadas substituídas).
- Com teste ou dano em combate: 987. Utilitárias, sem teste nem dano: 887.

## Suporte

`auto` resolve sem decisão do mestre depois de escolhidos os alvos. `assisted` mostra o grau e pede o efeito ou a
escolha ao mestre. `pending` exige conferir a fonte antes de automatizar e segue pela revisão manual.

- assisted: 532
- pending: 281
- auto: 174

## Famílias

- nonBasic: 518
- unknown: 248
- area: 103
- single: 62
- list: 34
- mixed: 16
- perTarget: 2
- rays: 1
- chain: 1
- overlap: 1
- missiles: 1

## Família e suporte

- nonBasic · assisted: 518
- unknown · pending: 248
- area · auto: 93
- single · auto: 54
- list · auto: 25
- mixed · pending: 14
- area · pending: 10
- list · pending: 9
- single · assisted: 8
- mixed · assisted: 2
- perTarget · assisted: 2
- rays · auto: 1
- chain · assisted: 1
- overlap · assisted: 1
- missiles · auto: 1

## Fontes com mais entradas pendentes

- Impossible Magic: 56
- Player Core: 42
- Rage of Elements: 20
- Player Core 2: 19
- Divine Mysteries: 15
- Secrets of Magic: 9
- War of Immortals: 9
- Howl of the Wild: 8
- Battlecry!: 8
- Dark Archive (Remastered): 8
- Impossible Lands: 6
- Rival Academies: 6
- Advanced Player's Guide: 6
- Core Rulebook: 5
- Kingmaker Companion Guide: 5

## Casos de referência

- [Blazing Bolt](https://2e.aonprd.com/Spells.aspx?ID=1450) (Player Core pg. 318): rays, auto, attack, alvos 1–3
- [Force Barrage](https://2e.aonprd.com/Spells.aspx?ID=1536) (Player Core pg. 332): missiles, auto, auto, alvos 1–∞
- [Electric Arc](https://2e.aonprd.com/Spells.aspx?ID=1509) (Player Core pg. 328): list, auto, save básica reflex, alvos 1–2
- [Fireball](https://2e.aonprd.com/Spells.aspx?ID=1530) (Player Core pg. 331): area, auto, save básica reflex, alvos 1–∞
- [Chain Lightning](https://2e.aonprd.com/Spells.aspx?ID=1462) (Player Core pg. 319): chain, assisted, save básica reflex, alvos 1–∞
- [Falling Stars](https://2e.aonprd.com/Spells.aspx?ID=1521) (Player Core pg. 330): overlap, assisted, save básica reflex, alvos 1–∞
- [Heal](https://2e.aonprd.com/Spells.aspx?ID=1554) (Player Core pg. 335): perTarget, assisted, save básica fortitude, alvos 1–∞
- [Fear](https://2e.aonprd.com/Spells.aspx?ID=1524) (Player Core pg. 331): nonBasic, assisted, save will, alvos 1–1, elevação 3º → 5
