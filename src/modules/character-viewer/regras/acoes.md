---
paths:
  - "src/modules/character-viewer/{actions,actionVariants,activities,spellCast,mythicFeats,mythicUse,skillActions,strikeRoutes,helpers}.ts"
  - "src/modules/character-viewer/components/{useActions,useActivity,useSpellCast,useUses,useMythicPoints}.ts"
  - "src/modules/character-viewer/components/{ActionsBar,ActivityButton,MythicFeatsRows,MythicNote,MythicPointsBar,StrikeRouteButton,SpellActions}.tsx"
---

# Ficha Virtual: Ações, custos e poder mítico

## Ações do turno (`actions.ts`, `useActions.ts`, `ActionsBar.tsx`)

Campo `actions` (`{ used, quickUsed, reacted, shieldReacted, turn }`). **O app só conta.**
- Orçamento: 3 − o **maior** entre Lento e Atordoado. Acelerado dá +1 que só paga Golpe ou Andar de 1 ação
  (`'move-attack'`) e é gasta primeiro.
- Gastos automáticos: Golpe 1 (2 com Hunter's Aim/Spellstrike; chip "É uma reação" gasta a reação), magia pelo `actions` da AON,
  ativar Fúria/Gravity/Hunt Prey/Cascade/recarregar Spellstrike/Summon/veneno 1, escudo 1. Perícia só gasta se marcada.
- **Início do turno vem da Iniciativa** (`party.startTurn` no handler, nunca num efeito); "Novo turno" na ficha.
- O GM zera e o jogador vê pelo Realtime; sem canal, poll de 5 s só pela faixa. `pullField` nunca atropela escrita na fila.
- **Quick Shield Block**: reação extra só para Shield Block (`shieldReacted`), gasta primeiro; Reactive Shield ergue pela reação normal.

## Economia de uma conjuração (`spellCast.ts`, `useSpellCast.ts`)

Toda conjuração é **um evento que paga tempo e recurso**.
- Tempo (`castTimeOf`): 1/2/3 ações, reação (`spendReaction`, idempotente), livre/minutos não gastam, "1 a 3" pela escolha
  (ou o mínimo, com aviso); sem descrição = aviso.
- Recurso (`CastResource`, via `DescriptionRequest.cast` → `RollRequest.cast`): cópia preparada, slot do rank, foco, Ponto
  Mítico (Mythic Magic), truque nada. Sem recurso: avisa e não desconta.
- **Rolagem (`via: 'roll'`) e marcação à mão (`via: 'mark'`) são casadas por `pairCast`** (mesma magia, 90 s): paga UMA vez.
  Desfazer slot não devolve ação. Os pips do cabeçalho do espontâneo são só bookkeeping.
- Magia sem ataque nem dano ganha **Conjurar** no drawer (só magia da ficha com conjurador). Truque só tem esse caminho.
- Magus: confluência (Focus + Magus) com 1+ ação **recarrega o Spellstrike**; `STRIKE_SPELLS` deixam o Golpe pago
  (`prepayStrike`); magia estudiosa oferece entrar na Arcane Cascade como ação livre.
- Spellstrike já paga a magia e registra o crédito. Psi cantrip só paga foco ao amplificar.

## Magias de ação variável (`actionVariants.ts`)

Seletor "Quantas ações você gasta". **As regras são um CATÁLOGO à mão** (`CATALOG`, conferido na AON): Heal, Harm, Force
Barrage/Magic Missile, Blazing Bolt/Scorching Ray, Ki/Qi Blast, Disorienting Flash, Concordant Choir, Rebuke Death, Banishing
Touch. Fora do catálogo: só o seletor e o custo, com aviso — nunca número inventado. **Magia nova = entrada em `CATALOG` +
casos no `check-rolls`.**
- `Variant.rays` é o MÁXIMO de raios: o diálogo oferece de 1 até ele (um por alvo diferente), com o dano da versão
  conjurada, porque contra um alvo só a versão de 2 ações ainda vale e rola um ataque só.
- Fórmulas em (rank, ações). Healing Hands troca os d8 do Heal por d10 (`variantOptionsFor(build)`, só no diálogo).
- Blazing Bolt: **um raio por ação, cada um com ataque e dano**, numa rolagem só (`TableRoll.rays`, sem `check`/`damage` no topo).
  O ✦ gasta uma vez. Spellstrike aceita ação variável com 1–2 ações, um raio só.
- `id` dos componentes vem da posição (9500+i), não de contador (a seleção sobrevive ao render).

## Atividades, reações e Pontos Míticos (`activities.ts`, `useActivity.ts`, `ActivityButton`)

O custo vem da **própria AON** (`actions`, `traits`, `trigger`, `frequency`, e o texto "Gaste um Ponto Mítico").
`check-economy` falha se algo do elenco ficar sem caminho.
- `activityOf` (custo por `castTimeOf`): ação livre só ganha botão se gasta ponto ou tem limite diário.
- "Usar" genérico nas abas Talentos/Habilidades e no drawer. **`DEDICATED` lista o que tem caminho próprio** (Rage, Hunt
  Prey, Shield Block, Battle Medicine, Divert Destiny, Pursue a Lead, Devise a Stratagem…): ali o genérico não aparece, para
  não cobrar em dobro. Talento/ativável novo com botão próprio = entrada em `DEDICATED`.
- **Dedicado do Golpe que custa ações** (Hunter's Aim, Flurry, Spellstrike…) ganha na linha um "Usar · N ações" que abre o
  Golpe com o talento ligado (`strikeRoutes.ts` → `StrikeRouteButton`, `RollRequest.preset`): quem cobra é o Golpe, ao
  rolar. Custo da AON; `fallback` só quando o pacote vem sem `actions`. `check-economy` falha se faltar rota.
- "Uma vez por dia": campo `uses` (`{ nome: vezes }`); "Usada hoje ↺" devolve; o **Novo dia** zera e fica habilitado com qualquer uso marcado.
- Pontos Míticos voltam na **Nova sessão**, separada do **Novo dia** na `MythicPointsBar`: os pontos são por sessão
  (War of Immortals pg. 76), e misturar os dois repõe pontos a cada descanso.
- Atividade que inclui um Golpe sem mudar a conta dele (Sudden Charge, Slam Down…): deixa o Golpe pago (`prepayStrike`, 90 s, `takePrepaidStrike`).
- Item: "Usar/Beber" gasta a ação da AON; Desfazer devolve.
- **✦ estrito** (`mythicUse.ts`): só onde um talento da ficha permite, com o nome dele — Rewrite Fate (perícia e
  salvaguarda; nunca Percepção), Mythic Strike (Golpe; Brukuthur, Nathaniel e Thalos não têm), Ears that Hear the Truth, Unbelievably Believable
  (`influence`), Feet that Stride the Sky/Arms that Cut the Waves, Prescience (`initiative-skill`) e os 15 chamados míticos
  pela tabela `CALLINGS` (`callingOptionFor`: perícia + id da ação de `skillActions.ts`). Chamado novo entra lá com o texto da
  AON e um caso no `check-rolls`, porque cada chamado vale só nas ações que o texto dele lista.
  Nenhum em ataque de magia. Os outros ✦ trocam a proficiência na primeira rolagem.
  Ofereça o Rewrite Fate só DEPOIS do d20 (`CheckBody` segura o resultado, envia um só e anota o original), porque a
  regra é rerrolar vendo o resultado e ficar com o novo (War of Immortals pg. 78); custos e cura saem uma vez.
  Rewrite Fate vale para todo mítico (War of Immortals pg. 77), mesmo sem estar em `specials`: o Criador não o exporta.
- Ação de perícia (`skillActions.ts`): chip opcional, desligado. Keen Recollection libera Recall Knowledge em qualquer perícia;
  Tamper exige o talento (`SkillAction.feat`).
- Arc of Destruction e We've Met Before continuam depois de pagar: o primeiro pergunta se o Golpe inimigo errou e abre o Golpe
  com `preset.mythicPaid` (proficiência mítica sem outro ponto nem ação); o segundo guarda o Saber da criatura por 24 h
  (`pf2e:met-before:<slug>`, do aparelho) e rola com a proficiência já paga, porque pagar sem a rolagem que o talento dá tira
  o efeito dele (War of Immortals pp. 81 e 83).
- Talentos míticos do turno (`mythicFeats.ts` + `MythicFeatsRows.tsx`): Godspeed (liga Acelerado derivado e +3 m na Visão
  Geral; não chega ao mapa), Correct the Story, Arc of Destruction, Become Destiny, We've Met Before.
- Não automatizado: cargas de cajado, imunidade de alvo, Hydra's Bond, Sparkling Targe, efeitos dentro das atividades.

## Mítico (`helpers.ts`, `useMythicPoints.ts`, `MythicPointsBar.tsx`)

- Mítico = tem algum Mythic Feat, o chamado em `covil.mythic` (Criador) ou um chamado em `specials`, porque o poder mítico vem com o primeiro chamado, antes de qualquer talento. **Proficiência mítica (nível + 10) SUBSTITUI a proficiência**: `mythicProficiencyDelta`
  desconta o embutido (`level + rank`, ou zero se destreinado). Nunca +10 por cima.
- Pool de 3 pontos (`MYTHIC_POINTS_MAX`, campo `mythic`), faixa fora das abas. Legenda única `MythicNote`.
