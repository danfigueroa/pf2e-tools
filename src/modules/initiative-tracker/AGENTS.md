# Iniciativa (`/iniciativa`, `src/modules/initiative-tracker/`)

## Onde cada fatia mora (a decisão que explica o módulo)

| Fatia | Onde vive |
| --- | --- |
| Combatentes, rodada, turno, durações, defesas | `useReducer` + `localStorage` (`pf2e:initiative:v1`) + nuvem (tabela `encounters`) |
| PV, condições, aflições, persistente de **personagem** | estado da mesa, **as mesmas fatias da Ficha Virtual** |
| PV, condições, aflições, persistente de **monstro** | dentro do encontro (reducer) |

**Monstro nenhum entra no estado da mesa.** O dano do GM num PC aparece na ficha do jogador e vice-versa.

## Regras que não podem quebrar

- **Nada que lê a mesa e escreve na mesa roda num efeito.** Durações, aflições em rodadas, persistente, abaixar escudo e o
  início do turno (`party.startTurn`) acontecem no **handler** de `passTurn`/`nextTurn` — um efeito reagiria ao próprio
  `subscribeSnapshot` e amplificaria escrita. O mesmo handler limpa duração órfã. Efeito que lê o estado LOCAL e escreve só
  no mapa (`useMapSync`) pode.
- `useEncounterParty` levanta o estado compartilhado para a página (o dano em área precisa **ler** PV, temporários e
  resistência de todos antes de aplicar). Expõe `snapshot` porque o resto lê de um `ref`: sem ele o objeto tem identidade
  constante e `useCombatantViews` nunca reprocessa.
- **A ordem é o próprio array `combatants`**, reordenado só em eventos explícitos (entrar, mudar iniciativa, "Reordenar"):
  derivar no render apagaria o desempate manual. Empate PC × adversário: **o adversário age primeiro** (`kindRank`; sort estável).
- **Turno ativo é `activeId`, nunca índice.** Adiar: ao voltar, a iniciativa passa a ser **permanentemente** a da nova posição.
- **Dano** (`damage.ts` + `defenses.ts`), ordem do Player Core: multiplicador da salvaguarda → imunidade → fraqueza →
  resistência → escudo (bloqueio) → PV temporários. Resistência/fraqueza: vale a **maior** aplicável, com `all`/`physical`/
  `energy`. O que não vira número ("except cold iron") vai para `defenseNotes` (chip de aviso).
- **Queda a 0 PV é sugestão**: Morrendo `1 + Ferido` para PC, Derrotado para monstro (detecção no `applyDamage` da view).
- Catálogo de condições, modificadores e `ConditionsDialog` vêm **inteiros** do `character-viewer`. Não reescreva.
- **O app rola automaticamente só os dois danos que o RAW manda cair sozinhos** (estágio de aflição e persistente do fim do turno), sempre
  com memorial e "Desfazer" (`AutoDamage`, aviso próprio no topo). Iniciativa é digitada, vem do feed ou, no monstro, é rolada a pedido do mestre; fora do diálogo de dano, salvaguardas e
  testes planos são informados pelo GM.
- **Iniciativa vinda da ficha** (`useInitiativeRolls` + `initiativeRolls.ts`): rolagem com `initiative` dá `setInitiative` ao
  PC de mesmo slug, UMA vez por id (no `localStorage`), só no encontro local; até 10 min de idade.

## O encontro na nuvem (`useEncounterCloud`, `services/encounters.ts`, `encounter-store.js`)

- Um documento por (mesa, mapa); `map_key` '' = "Sem mapa"; dois GMs veem o MESMO encontro. A subida leva `base` (o
  `cloudAt` visto): o servidor só grava sobre ela e devolve 409 ao aparelho atrasado, que reconcilia (baixa e oferece
  "Desfazer"). Pedido sem `base` (cliente antigo) ainda sobrescreve.
- **Quem vence não depende de relógio**: `EncounterSync` (`pf2e:initiative:sync:<mapa>`) guarda o `updatedAt` visto e se
  houve mudança local. Nuvem vazia recebe; igual + mexido sobe; mudou + não mexido baixa; **mudou E mexido**: baixa e oferece
  "Desfazer" com a daqui. Encontro sem registro conta como mexido.
- **A marca "igual à nuvem" é gravada junto do encontro** (`saveEncounter` no hook, sem a junção de 300 ms) — um recarregar no
  meio deixaria o encontro velho marcado como sincronizado.
- Sobe com 800 ms de junção (na hora ao esconder a aba). O aviso leva só `{ map, updatedAt, by }`; quem está aberto relê.
  Edição na fila vence o aviso. Canal único, aberto no módulo e nunca fechado (`listenEncounters`).
- Servidor: forma e tamanho (256 KB, 80 combatentes), conteúdo por `sanitizeEncounter`. Mapa apagado apaga o encontro
  (trigger); `writeEncounter` recusa mapa inexistente. `appendCombatants` marca como mexido.

## Interface

- **Uma coluna só, cartão em faixa** a partir do `sm` (PV numa coluna de 240px à direita): a ordem de turnos *é* a lista.
- Dano e Cura são botões escritos **sempre habilitados** (sem número, o clique foca o campo), com `aria-label` com o nome.
  O bloco ↑↓⋮ é renderizado **uma vez** (`useMediaQuery`), nunca com dois `display: none`.
- Condição, Aflição e Persistente são três botões escritos (`CombatantActions.tsx`) que mostram a contagem e ficam **âmbar
  sólido** quando esperam o GM (`roundsLeft === 0`, `checkDue`). A contagem de condições sai de `mods.active`. Largura pelo
  conteúdo. O `⋮` fica só com a presença no encontro (adiar, derrotado, duplicar, remover).
- **Ficha do monstro dentro do cartão** (`CombatantSheet.tsx`): `fetchMonster` + `MonsterStatBlock` do Escalar Monstro.
  Buscada ao abrir, **nunca guardada no encontro**. `aonName` à parte do `name` (cópias numeradas, "(N8)"; `aonNameOf`
  resgata os antigos e exige `aonUrl`). O alvo da escala é `npc.level`, com `scaleOverrides` e `spellEdits` juntos (sem eles a
  ficha contradiz o cartão). O bloco mostra os números **publicados**; não aplique condições nele (é o mesmo componente que o
  Escalar exporta) — só o aviso quando há condição ativa.
- Busca de criatura (`AonCreatureSearch` + `src/hooks/useCreatureSearch.ts`): nome, faixa ou os dois; 20 por página e
  "Carregar mais" até `hasMore`; `total` é aproximado.

## Aflições (`afflictions.ts`, `AfflictionDialog.tsx`, `CombatantAfflictions.tsx`)

- Motor puro sobre o **grau** que o GM informa: crítico ✓ −2, ✓ −1, ✗ +1, crítico ✗ +2; **Virulento** troca a recuperação.
- **Condições do estágio são derivadas**, nunca gravadas (borda tracejada, sem botões). Na view, `stored` ≠ `conditions`: os
  setters mexem em `stored`.
- Só os estágios em rodadas descem no `nextTurn`; minuto/hora/dia têm botão de avançar. A duração máxima encerra sozinha
  quando cabe no combate (`maxRoundsLeft`; minuto = 10 rodadas).
- **O dano cai ao ENTRAR no estágio, nos dois sentidos** (mudança de número, não "piorou").
- A fórmula de dano é lida da prosa **no cliente** (`dice.ts`): vale para aflições já gravadas. Só é dano o que tem tipo ao
  lado ou a palavra `damage`.

## Dano persistente (`persistentDamage.ts`, `CombatantPersistent.tsx`, `PersistentDamageDialog.tsx`)

- Cai no **fim do turno do alvo**, rerrolado, e depois o teste plano CD 15 (10 com ajuda). **O alvo é quem está SAINDO**:
  `applyPersistent(state.activeId)` antes do `dispatch` de `nextTurn`. `checkDue` só liga depois de o dano cair.
- Estágio de aflição com persistente cria a entrada sozinho (`syncFromAffliction`, `fromAffliction`), regerada a cada troca de
  estágio, preservando `checkDue`/CD de entrada igual.
- **O persistente de um acerto crítico entra sozinho** (`critPersistentFor` + `planDamage`), na mesma transação do dano, no
  automático e na revisão (onde o mestre pode desligar o chip). Não entra se o alvo é imune, se o dano foi todo anulado ou se
  o monstro caiu. Do mesmo tipo fica só o maior (`mergePersistent`, Player Core pg. 445). O "Desfazer" tira junto.
- `2 × (1d6)` é fórmula válida (`parseFormula`): o persistente do acerto rola e dobra o resultado, sem dobrar os dados.

## Escudo (`useShieldCatalog.ts`, `CombatantShield.tsx`, `NpcShieldDialog.tsx`)

- PC: `shieldItem` (de `pcFromBuild`) + AON + campo `shield` da mesa. Monstro: `NpcShield` no encontro (AON ou à mão).
- Abaixa no `passTurn` para quem **entra** no turno. Bloqueio = toggle para o próximo dano (desliga sozinho); no lote, caixa
  por alvo, só dano físico. Quem aplica refaz a conta por `view.blockDamage(blockFrom)`.
- Encontro montado antes de um campo novo do PC (escudo, `speed`): tirar e pôr o personagem de novo. As salvaguardas e a
  Fúria se completam sozinhas pela ficha publicada (`needsFill`/`pcFill`).
- Campo novo em `PcCombatant` entra também no `sanitizeCombatant`: ele remonta o combatente campo a campo, e o que não está
  lá some ao reler o encontro. O `check-combat` compara o elenco inteiro antes e depois.

## Personagem no encontro

- `pcFromBuild` não guarda o `BuildInfo` inteiro. Fúria: `PcCombatant.rage` + `PartySlice.rage` (chip, resistência —
  no mesmo tipo vale a maior —, Desajeitado). Tamanho: `PartySlice.size`. A Iniciativa **só lê** esses campos.
- O reducer (`addCombatants`) descarta PC cujo slug já está, e NPC cujo par `companionOf/companionId` já está.
- Monstro digitado à mão escolhe o tamanho (`CREATURE_SIZES`), no mesmo formato da AON.

## Companheiros de combate (a Animated Armor do Nathaniel)

Criaturas da AON que entram com o personagem — **não** são os `pets`/`familiars` do Pathbuilder.
- Configuração do personagem no campo `companions` (`companions.ts`, até 6, `{ id, name, token? }`), editada no
  `CompanionsCard` (fim do Inventário). Nome exato da AON (a busca oferece os parecidos).
- Ao adicionar um PC (`addWithCompanions`): relê a ficha com `loadCharacter(slug, true)` (**forçado**), busca cada criatura,
  `npcFromCreature` + `tokenImage`, `tokenFit`, `companionOf`, `companionId`. Não achou = aviso; o PC entra igual. Nível base.
- `refreshCompanions` ao abrir a página e no "Atualizar": atualiza token/enquadramento dos que já estão (estado local); só
  sobrescreve o token se a ficha tem um.
- **Token de `tokens/` é permanente**: `setTokenImage` nunca apaga URL de lá. Imagem nova zera o enquadramento; o `fit:<id>` do
  mapa vale por cima do `tokenFit`.

## Ligação com o mapa

`useMapSync`, encontro por mapa (`encounterStorage.ts`), `EncounterMapPicker`: ver `src/modules/battle-map/AGENTS.md`.

## Resolução com alvos

- Use `armorClass(view)` no cartão e na resolução para somar escudo e condições uma vez. Guarde salvaguardas sem condições e peça o bônus ausente em encontros antigos.
- Role ataques e salvaguardas só a pedido no diálogo de dano. Aplique apenas na confirmação e ignore dano zero para não gastar bloqueio em erro. Confira com `node scripts/check-combat.mjs`.
- Use a reação exclusiva de Quick Shield Block antes da normal. Registre a ação de erguer e a reação de bloquear no campo actions do PC. NPC guarda blockSpent no encontro. Consulte a decisão por alvo após as defesas, antes de consumir temporários.
- Expanda rolagens com `targeting.shots` por `expandRays`: um raio vira uma revisão própria (`<id>.<n>`), projéteis viram uma revisão por alvo com as parcelas somadas antes da mitigação. Não aplique o total dos raios a um alvo só.
- Dano de vários tipos passa por `mixedDefense` com as parcelas (`DamagePart`): cada tipo encontra a própria defesa. Tipo sem termo canônico entra como `untyped` e não segura a rolagem.
- Metade de 1 é 1 (Player Core pg. 407): use `computeDamage`/`scaleParts`, nunca `Math.floor` à parte.
- **Resolva, mostre e aplique; a conferência é exceção** (decisão do usuário). Só pare quando falta um dado que muda o resultado ou quando a escolha é de alguém (Bloqueio com Escudo do personagem).
- Cura (`targeting.heal`) se resolve sozinha por `autoResolveHeal`: cura os vivos, fere o morto-vivo com Fortitude básica e não afeta construto. Quem estava a 0 PV acorda com Ferido +1 (campo `conditions` na mesma transação). `HealTargetsDialog` fica para o modo manual e as sobras.
- `targeting.review` só trava depois de saber que acertou: erro se resolve sozinho.
- Cobertura entra por `armorClass(view, cover)` e `coverSave`: é bônus de circunstância e não soma com o do escudo.
- "Alvo desprevenido" (`targeting.offGuard`, `versus.offGuard`) vale só para aquele ataque: quem ataca marca, no `OffGuardToggle` da ficha ou da
  ficha do monstro. Não grave a condição no alvo a partir dele, porque valeria para a mesa toda. O −2 não soma com a condição já marcada (`armorClass`).
- O automático espera `REROLL_MS` depois da última salvaguarda de jogador e `REROLLED_MS` depois de uma rerrolagem: aplicada, a salvaguarda não se rerrola mais e o cartão sai da ficha.
- Ao planejar mudança num PC cuja fatia nunca foi gravada, mande `restore` com o valor equivalente: sem ele o desfazer não tem para onde voltar.
- Confirme dano com rolagem por `applyReviewed` (chave = id da proposta): ele planeja com `planDamage` e grava pelo banco (`applyCombatChanges`). A chave impede aplicar duas vezes entre aparelhos; o cache `reviewedRolls` só organiza a lista.
- Aplique sozinho o que `autoResolve` aceita (CA conhecida; tipo de dano desconhecido entra como `untyped`; ocultado e escondido rolam o teste simples CD 5 ou 11, que sai no cartão) e só para rolagens de `onRollArrival`: o feed que já estava aberto nunca é aplicado.
- Desfaça aplicação feita pelo banco com `undoCombatChanges`: ele só reverte se todos os alvos seguem no "depois", então uma cura posterior nunca é apagada.
- Ajuste todo grau de salvaguarda por `adjustSaveDegree` (Evasion e afins, gerados por `scripts/fetch-save-upgrades.mjs`; os da criatura vêm de `saveUpgrades`, lidos da prosa da AON): a revisão e o automático precisam dar o mesmo grau.
- Depois de aplicar com rolagem, publique `noteCombatResult` (id, grau, dano aplicado): o nome sai do encontro no banco, e o jogador nunca recebe CA nem PV.
- Em cadeia (`targeting.chain`), `ids` é a ordem dos saltos: nunca reordene pela iniciativa, porque o primeiro sucesso crítico decide quem não é atingido.
- "Conferir" junta o feed às pendências do banco (`fetchCombatPending`). Nunca ligue o automático a essa lista: ela traz registros antigos.
- Personagem a 0 PV se resolve sozinho só na rolagem de monstro (`down` em `autoResolve`/`autoResolveSave`), porque só ela oferece o Morrendo (`dyingFrom`). No servidor segue para a revisão. Contra CA e Reflexos, sem Morrendo nem Inconsciente marcado, também vai à revisão (`downReason`): faltaria o −4.
- O Morrendo sugerido vai no MESMO aviso do resultado (`dyingToast`): um aviso à parte é trocado pelo seguinte antes de ser lido.
- Mande o motivo ao abrir a revisão (`reviewMonster(p, why)`): sem ele o mestre não sabe por que o app parou. No `BulkDamageDialog`, dano e resolução ficam recolhidos em "Ajustar" quando já há rolagem.
- Bloqueio com Escudo de personagem no automático é decisão do dono da ficha (`requestBlock`/`fetchBlocksFor`); nunca decida pelo jogador. Monstro com escudo não bloqueia sozinho: o dano entra inteiro e o mestre desfaz se quiser bloquear.
- Magia e habilidade de monstro passam por `monsterCast.ts`: devolva `null` ou lista vazia quando o texto não disser com clareza quais parcelas saem juntas e de que tipo. Não afrouxe a leitura sem conferir com fichas reais da AON.
- Peça a salvaguarda contra monstro por `requestMonsterSaves` antes de abrir o diálogo e retire com `withdrawMonsterSaves` ao fechar: sem isso o mestre rolaria pelo jogador, ou o pedido ficaria preso na ficha.
- Guide the Timeline de um jogador à espera do monstro (`pendingTwice`) aparece no diálogo do ataque; `guideCheck` troca o d20 ANTES do
  grau e do dano, e rola a Vontade se o app sabe o bônus. Resistir também gasta o efeito; "Não usar", não.
- Rolagem de monstro (`rollMonster`) vai à mesa no clique, com `verdict` (`monsterFeedRoll`, sem `targeting` nem `slug`, senão viraria ação de combate capturada): grau de cada alvo e, só no acerto, o dano. A salvaguarda de personagem também é rolada pelo app, com os bônus da ficha e as condições; só sem bônus conhecido, com característica que pede decisão ou no modo manual ela volta a ser pedida ao jogador. Bloqueio com Escudo segue decisão do jogador. A CD da salvaguarda pedida vai à mesa em `verdict.dc` (decisão do usuário), para todos conferirem o grau; grau mudado por traço ou característica sai com aviso (`adjustedSave`).
- **A rolagem do jogador é resolvida no SERVIDOR** (`serverCombat.ts` → `api/_lib/combat-engine.gen.js`), sem depender desta tela. Mudou regra em `autoApply`, `resolution`, `saveUpgrades`, `damagePlan`, `defenses` ou `useCombatantViews`: rode `node scripts/build-engine.mjs`, senão servidor e Iniciativa discordam (`check-combat` acusa).
- `roll.verdict.auto` = já aplicada: aqui só se relê e se oferece o desfazer. Nunca a resolva de novo.
- "Resolver sozinho" desligado é `encounter.manual` (do encontro, não do aparelho: o servidor precisa saber). Nele o servidor só diz o grau dos ataques.
- Dano, condições e persistente de cada grau vêm de `monsterOutcomes.ts`, que lê o texto **em inglês** da AON (a tradução troca nomes de condição e de grau; magia em português busca o original com `fetchSpellEnglish`). Texto ambíguo não vira efeito: `manual` avisa o mestre. Não afrouxe a leitura sem conferir com fichas reais.
- Magia sem dano (`rollEffect`, `resolveEffect`) rola a salvaguarda, ou o ataque quando a magia tem o traço Attack, e aplica a condição do grau. O que não é condição ("obedece à ordem") vai no cartão com o texto do grau (`degreeTexts`), que aceita Falha e Fracasso porque a tradução usa os dois. Só texto de magia vai à mesa; o da habilidade do monstro fica com o mestre.
- Habilidade com Golpe (Wind Strike) usa `abilityStrike`: o primeiro alvo leva o Golpe e, na área, todos fazem a salvaguarda.
- Perícia, Percepção e salvaguarda da ficha do monstro abrem o `MonsterCheckDialog`; bônus, ações e efeito de cada grau moram em `monsterChecks.ts`. Contra um alvo, o teste é um `MonsterEffect` com `check` e segue por `rollEffect`; sem alvo, por `rollCheck`. Efeito que só vale contra um atacante (Feint, Hide) fica no texto: aplicar Desprevenido valeria para a mesa toda.
- Habilidade em que o MONSTRO testa contra a CD do alvo ("Athletics check against the target's Fortitude DC") passa por `abilityCheck` e rola no `MonsterUseDialog`: sem isso ela só seria anunciada, porque o alvo não faz salvaguarda. O app dá o grau e o mestre aplica o texto; só o Drink Blood (`drinkBlood`, `feedOn`) aplica Drenado e cura sozinho.
- Habilidade que só cita a magia ("can cast dominate at will as a divine innate spell (DC 26)") passa por `abilitySpell` e é conjurada como a magia, com a CD da ficha: a salvaguarda e os graus só existem no texto da magia.
- Grab, Knockdown e Push do Golpe viram teste de Atletismo no acerto, sem penalidade de ataques múltiplos (Rage of Elements pg. 232). A versão Improved é livre e já vem marcada; a comum custa uma ação e o mestre a liga.
- Ação com o traço Secret (Hide, Sneak, Seek, Recall Knowledge) já vem em "Só eu": o cartão aparece só na tela do mestre, sem passar pelo feed.
- Antes de iniciar o combate a ficha só libera testes (`actions.started`), para rolar a iniciativa. "Rolar iniciativa dos monstros" pega só quem está em 0, senão apagaria o que o mestre digitou.
- Prazo de condição aplicada por monstro é `timers` (turno de quem, no começo ou no fim), não `durations`: esta desconta no começo do turno do alvo, e "1 rodada" acabaria antes de ele agir. `passTurn` vence os prazos.
- O cartão mostra o d20 e o bônus da salvaguarda de todo alvo, **inclusive monstro** (decisão do usuário), em `verdict.lines[].save`, também na rolagem que o servidor resolve. A CA e a CD de defesa do alvo seguem fora. `effects` leva as condições já escritas. Os dois passam por `sanitizeVerdict`, nos dois lados.
- Magia de jogador que põe condição se aplica no SERVIDOR (`applyVersus` → `conditionPlan.ts`), sem o mestre: a de salvaguarda leva as condições de cada grau em `versus.effects` (`playerCast.ts` lê o texto em inglês) e a sem teste (Haste, Blur, Invisibility, Heroism) vai como `against: 'grant'`, que o servidor recalcula por `spellEffectOf`. Só entra condição de `isImposed`: o que vem da ficha não é confiável.
- Condição de personagem mora na ficha e o prazo dela (`timers`), no encontro: por isso a mudança `kind: 'npc'` aceita o `id` de um personagem quando só leva prazo.
- Condição de magia com dano (salvaguarda básica) ou de ataque lançada por jogador segue com o mestre.
- Efeito de crítico de runa e de especialização (`critRiders.ts`) se resolve no SERVIDOR, na mesma transação do Golpe: a rolagem leva só o id (`targeting.crits`), e CD,
  salvaguarda, condição e dano saem da tabela `RIDERS`, porque a ficha não é confiável. Runa nova = linha na tabela com o texto da AON conferido. Efeito que depende de
  escolha, posição ou reação fica só no texto do cartão.
- Dano que salta para outra criatura (Shock, grupo Axe) entra só em `changes`, nunca em `targets`: o banco recusa alvo fora de `targeting.ids`. Duas mudanças no mesmo
  campo passam por `mergeChanges`, porque o banco aceita cada campo uma vez por aplicação.
- Cura de monstro (Heal, Soothe, Harm) leva `targeting.heal` e segue por `autoResolveHeal`, como a de jogador.
- Magia com dano que o app não sabe ligar a um grau oferece "Dano a rolar" (`handDamage`, `handCast`): o mestre confirma ou digita a fórmula e o tipo. Não a deixe só anunciar.
- Magia de foco tem muitos nomes na AON ("Witch Hexes", "Bard Composition Spells"): o bloco vale pelo rótulo E pela lista logo abaixo (`castingLabel`). Confira com a skill
  `conferir-magias-de-monstro`.
- Salvaguarda à escolha do alvo (Shadow Blast, `save.or`): cada alvo usa a de maior bônus, e `splitByChoice` leva o MESMO dano aos dois grupos.
- Magia elevada: o dano vem do `scaling` do servidor (`spell-scaling.js`) e as condições, de `raiseOutcomes`. O aviso "confira" só aparece quando sobra no texto algo que mexe no efeito. Use os números da magia em inglês, porque a traduzida pode ter `scaling` antigo no cache.
- Sopro com modos ("in one of two ways", ou tabela de cor e tipo) passa por `abilityModes`: cada modo é uma habilidade inteira e o resto do código não sabe que há modos.
- Os dois Golpes do Flurry no mesmo alvo somam antes da resistência e da fraqueza (`flurryMerges`, `prior`).
- `PartySlice.heroism` vem do campo `uses` (`on:heroism`) e entra nas salvaguardas do personagem; a Iniciativa só lê.
- O desfazer devolve PV e condições de uma rolagem por vez; Golpe com salvaguarda são dois passos.
- Uso pela ficha: `MonsterStatBlock` recebe `use` e o clique abre `MonsterUseDialog`. Toda magia (menos constante e ritual) e toda habilidade com ação ou salvaguarda é clicável; sem dano legível, cai no efeito, com salvaguarda e CD editáveis.
- Dano que o servidor aplicou enquanto o mestre editava entra por `mergeCloudDamage`: só PV, condições e prazos mudaram, então a edição local fica e recebe a diferença.
- Parcela publicada tem de fechar a conta (dados + fixo = total) e usar dado comum (`feedPart`): o servidor recusa a rolagem inteira, sem aviso.
- O "antes" da aplicação transacional vem de `storedField`, nunca de `readLocal`: o cache do aparelho pode estar vazio e todo dano viraria conflito.
- Jogador vê `PlayerInitiative` (só leitura, por `combatStatus`): o encontro dele vem sem números e não pode passar por `localStorage` nem por `useEncounterCloud`.
- Combate em andamento sem `combatId` ganha um por `identify` ao abrir a Iniciativa do mestre: sem ele a ficha não oferece alvos.
- Reutilize `TargetGrid`, `CombatChoice` e `CoverChoice` de `components/CombatChoices` na Ficha e na Iniciativa. Reserve `instant` para o toque que já executa a ação do monstro.
- Veneno na arma se resolve no SERVIDOR (`poisonPlan.ts`), na mesma transação do Golpe: a rolagem leva só o nome (`targeting.poison`) e `combat-auto.js` busca CD e estágios na AON, porque a ficha não é confiável. O resultado vai em `verdict.lines[].after`; o dano dele fica fora de `damage`, mas entra no total do alvo.
- Tempo de início (`onset`): a aflição entra no alvo com `onsetLeft` e sem efeito (`inOnset`); só o início corre, e o `passTurn` a faz valer com o dano do
  estágio (`advanceStage(a, 0)`). Início em horas ou dias espera o "Começar agora". Nova dose nesse tempo sobe o estágio sem mudar o prazo.
- Veneno não achado ou sem bônus de salvaguarda não é aplicado: `after.state` avisa, e o mestre usa a tela de Aflição. Ataque que fica em "Conferir" também não aplica o veneno.
- Veneno, doença ou maldição com estágios da ficha do monstro vira `MonsterEffect.affliction` (`monsterAffliction`), rola por `resolveAffliction` e grava dano e aflição na mesma transação (`DamageEntry.affliction` → `withAffliction`). No Golpe ("plus wyvern poison") entra depois do acerto, um por habilidade citada; sozinha (enxame, nuvem), pelo diálogo da habilidade.
- A ficha que não diz qual é a salvaguarda (só "DC 34") não rola sozinha: o diálogo pede ao mestre. Não suponha Fortitude.
- Os estágios são lidos só em `stageParse.ts`; o servidor os recebe pelo `combat-engine.gen.js`. Nunca importe `api/_lib` no cliente: em desenvolvimento o proxy do Vite manda `/api/*` para o backend, e a tela não abre.
