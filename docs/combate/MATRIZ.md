# Matriz de cobertura das magias

Gerada por `node --env-file=.env scripts/combat-spell-matrix.mjs` a partir de `rules_entries`. Não edite à mão.
Dados por magia em [combat-spells.json](../../scripts/rules-data/combat-spells.json), por ID da AON, com fonte e página.
A classificação é de `src/dice/castPlan.ts` e usa só os campos em inglês. Entradas legadas substituídas por uma
Remaster ficam no JSON com `replacedBy` e não entram nas contagens abaixo. Legado sem substituta conta como atual.

- Magias no catálogo: 2798 (1874 atuais, 924 legadas substituídas).
- Com teste ou dano em combate: 1015. Utilitárias, sem teste nem dano: 859.

## Suporte

`auto` resolve sem decisão do mestre depois de escolhidos os alvos. `assisted` mostra o grau e pede o efeito ou a
escolha ao mestre. `pending` exige conferir a fonte antes de automatizar e segue pela revisão manual. Magia nova cujo teste ou dano só
aparece no texto cai aqui ou em `assisted` até alguém ler e registrar o nome em `castPlan.ts`.

- assisted: 742
- auto: 273

## Famílias

- nonBasic: 444
- indirect: 185
- area: 140
- mixed: 89
- single: 71
- list: 70
- perTarget: 11
- missiles: 2
- rays: 1
- chain: 1
- overlap: 1

## Família e suporte

- nonBasic · assisted: 444
- indirect · assisted: 185
- area · auto: 138
- mixed · assisted: 89
- list · auto: 70
- single · auto: 62
- perTarget · assisted: 11
- single · assisted: 9
- missiles · auto: 2
- area · assisted: 2
- rays · auto: 1
- chain · assisted: 1
- overlap · assisted: 1

## Fontes com mais entradas pendentes

Nenhuma entrada pendente.

## Casos de referência

- [Blazing Bolt](https://2e.aonprd.com/Spells.aspx?ID=1450) (Player Core pg. 318): rays, auto, attack, alvos 1–3
- [Force Barrage](https://2e.aonprd.com/Spells.aspx?ID=1536) (Player Core pg. 332): missiles, auto, auto, alvos 1–∞
- [Electric Arc](https://2e.aonprd.com/Spells.aspx?ID=1509) (Player Core pg. 328): list, auto, save básica reflex, alvos 1–2
- [Fireball](https://2e.aonprd.com/Spells.aspx?ID=1530) (Player Core pg. 331): area, auto, save básica reflex, alvos 1–∞
- [Chain Lightning](https://2e.aonprd.com/Spells.aspx?ID=1462) (Player Core pg. 319): chain, assisted, save básica reflex, alvos 1–∞
- [Falling Stars](https://2e.aonprd.com/Spells.aspx?ID=1521) (Player Core pg. 330): overlap, assisted, save básica reflex, alvos 1–∞
- [Heal](https://2e.aonprd.com/Spells.aspx?ID=1554) (Player Core pg. 335): perTarget, assisted, save básica fortitude, alvos 1–∞
- [Fear](https://2e.aonprd.com/Spells.aspx?ID=1524) (Player Core pg. 331): nonBasic, assisted, save will, alvos 1–1, elevação 3º → 5
