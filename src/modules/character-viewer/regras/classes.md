---
paths:
  - "src/modules/character-viewer/{rage,magus,spellstrike,ranger,investigator,stratagemPending,monk,rogue,fighter,cleric,healActivities,sizeEffects}.ts"
  - "src/modules/character-viewer/components/{RageBar,MagusBar,SpellstrikePanel,RangerBar,InvestigatorBar,MonkBar,HealActivityButton,OrcFerocityButton,ScrapShotButton}.tsx"
  - "src/modules/character-viewer/components/{useRage,useMagus,useSpellstrike,useRanger,useInvestigator,usePoison,usePoisonOptions,useRogue,useSizeEffect}.ts"
---

# Ficha Virtual: Classes e talentos

## Classes e talentos (todos descobertos pela ficha, textos conferidos na AON)

- **Fúria** (`rage.ts`, campo `rage`): regra do **Remaster, sem −1 na CA**. PV temporários = nível + CON (não empilham; ao
  encerrar tira só o que a Fúria deu, `granted`; nova Fúria em 1 min não dá). +2 corpo a corpo, ou o dano do instinto (`RAGE_DAMAGE`, do motor do Criador), metade com ágil. Dano viaja
  como **regra** (`ConditionModifiers.rage` + `meleeBonusParts`), não número. O instinto e a escolha
  dele vêm de `specials` ("Dragon Instinct: Mirage"); `GIANT_BARBARIANS`, por nome, só completa a ficha do Pathbuilder. Titan Mauler:
  +6/+10/+18 com arma Grande e Desajeitado 1 **permanente enquanto a empunha** (derivado; decisão do usuário), interruptor
  `titan`. O instinto se pergunta por `hasSpecial` (ver "Nomes de característica"). Raging Resistance só nos tipos de dano fixos: Fury, Superstition e Elemental resistem pela origem, que a mesa não sabe. Fim por inconsciência/encontro não é automático.
- **Magus** (`magus.ts`, `MagusBar`, campo `magus`): Arcane Cascade (+1/+2/+3 por especialização, tipo escolhido pelo
  jogador, só corpo a corpo, `planStrike` `key: 'arcane-cascade'`); Laughing Shadow (3/5/7 com o chip desprevenido).
  **Spellstrike** (`SpellstrikePanel`, `spellstrike.ts`): magias de **qualquer bloco** (inclui Mythic Magic, que gasta Ponto
  Mítico) e truques de foco, 1–2 ações com ataque ou salvaguarda; um clique rola Golpe + magia, gasta o recurso e marca gasto.
  Ataque dobra no crítico, salvaguarda não. Magia escolhida e não pronta = botão desabilitado. Summon Mythic Power (1×/dia) e
  Divert Destiny valem para qualquer mítico (a faixa vira "Poder mítico"). Fiery Rebirth também mora nessa faixa.
- **Patrulheiro** (`ranger.ts`, campo `ranger`): Hunt Prey (liga o `1d8 precision` do Precision), Gravity Weapon (gasta foco
  do mesmo contador; 2 × dados no primeiro Golpe com arma da rodada, chip ligado), Hunter's Aim (+2, só à distância).
- **Investigador** (`investigator.ts`, campo `investigator`): Devise a Stratagem — **o d20 vem primeiro** (decisão do usuário):
  o botão principal do Golpe rola o estratagema (e paga a ação) e em seguida golpeia com ele, nunca travado à espera de outro
  botão; o resultado fica no rodapé, sempre à vista. Atacar outra criatura não gasta o d20 guardado. O d20 fica no aparelho (`stratagemPending.ts`) até usar, descartar, mudar o
  `turn` ou 15 min. INT no ataque só com ágil/acuidade/distância (`stratagemQualifies`; sem traços, avisa). Strategic Strike
  1d6 precisão (+1 dado em 5/9/13/17). Investigações (até duas, `dropped` até a nova preparação) e relógios de 10 min que
  **só mostram**. Assurance = 10 + proficiência, sem outro bônus, só nas perícias do talento (`check` com d20 = 10).
- **Monge** (`monk.ts`, `MonkBar`): Flurry of Blows (`flurryRoll`, `rays`, MAP um degrau acima), Ki Strike/Inner Upheaval
  (gasta foco; **sem "Conjurar" no drawer**, `isStrikeFocusSpell`, para não cobrar em dobro), Perfect Strike, Stunning Blows
  (nota). Monastic Archer Stance em `uses['stance:monastic-archer']`.
- **Ladino** (`rogue.ts`, campo `rogue`, sem faixa): tudo no diálogo do Golpe. Veneno simples é o padrão (`'@simple'`, doses =
  nível, 1d4/2d4 sem salvaguarda, **não dobra**, `simpleUsed`); venenos do inventário com `Poison` + `Contact`/`Injury`.
  Veneno esgotado ou de outra exposição aparece desligado, com o motivo (`blocked`): sumir da lista parecia defeito.
  Aplicar = chip "+1 ação" pago **antes** do Golpe; a lâmina fica envenenada até o Golpe com alvo acertar ou errar criticamente (o Improved Poison Weapon não perde no erro crítico), ou até "Veneno usado". Veneno com salvaguarda vai em `targeting.poison`, só com o nome. Debilitating Strike = nota.
- **Guerreiro** (`fighter.ts`): Fearsome Brute (2×/3× medo, **guardado pelo talento**), Exacting Strike (nota), Reflexive
  Shield (via `buildCheck`), Fiery Rebirth (não toca em Ferido).
- **Clérigo** (`cleric.ts`): Healing Hands, Selective Energy (aviso), Sacred Ground (cura fixa = nível), Banishing Touch.
- **Curas que são ação** (`healActivities.ts`, `HealActivityButton`): Searing Restoration, Healer's Touch (1×/dia).
  Traço Unstable: teste simples CD 15 (13 com Ofício lendário) no mesmo clique; falha "pifa" (`uses['unstable:broken']`).
- **Orc Ferocity** (`OrcFerocityButton`): reação 1×/dia, PV 1 e Ferido +1; o jogador toca quando o mestre disser.
- **Mudança de tamanho** (`sizeEffects.ts`, campo `size`): Enlarge/Shrink da runa do Brukuthur, 1×/dia; Desajeitado
  derivado, +4 corpo a corpo em `meleeDamage`. A Iniciativa e o mapa leem o campo, não escrevem.
- Auditoria de textos errados da AON corrigidos à mão no pacote estático: Anathema, Holy, Domain: Void, Healing Font, Scroll
  Robes (Woyd). Entradas sem descrição de propósito: Healing Font (aproximado), Storm Order, Thief Racket, Spellbook.
