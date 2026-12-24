---
paths:
  - "src/modules/character-viewer/{checks,conditions,rolls,strikes,critEffects,critFeats,fortune,initiative,treatWounds,playerDice,strikeRoutes,strikeFeats}.ts"
  - "src/modules/character-viewer/components/{RollDialog,RollTrigger,RollFrame,ConditionsBar,ConditionsDialog,ConditionDelta,ExtraDiceField,FortuneChips,AfflictionsBar,PersistentDamageBar,StrikeEffect}.tsx"
  - "src/modules/character-viewer/components/{useConditions,useArmorPenalty,useFortune,useAfflictions,usePersistentDamage}.ts"
  - "src/modules/character-viewer/sections/{Combat,Skills}Section.tsx"
---

# Ficha Virtual: Totais, condições e rolagens

## Totais e condições

- **Totais dos testes têm UMA fonte** (`checks.ts`: `saveCheck`, `perceptionCheck`, `skillCheck`, `loreCheck`, com `parts`).
  Visão Geral, Perícias, Iniciativa (`pcFromBuild`), guia automático e rolagem leem daqui.
  - Bônus de item vem de `build.mods`. Penalidade de armadura nas perícias de FOR/DES (`useArmorPenalty`), só quando a FOR
    não alcança; não vale em ação de ataque (aviso).
  - **Untrained Improvisation**: perícia destreinada soma nível −2 (−1 do 5º, inteiro do 7º); salvaguarda e Percepção não.
- **Condições** (`conditions.ts` + `useConditions.ts` + `ConditionsBar.tsx`): catálogo do Remaster à mão com `effects` sobre
  alvos atômicos (`ac`, `reflex`, `attackStr`…) e grupos (`all`, `dexBased`, `mental`).
  - **Penalidade do mesmo tipo não empilha** (vale a pior; status e circunstância somam entre si). **"Testes e CDs" inclui a CA.**
  - Impostas (Inconsciente → Cego, Desprevenido, Caído) e **derivadas** (aflição, Enlarge, Titan Mauler, Psique) entram por
    `derived`: contam nos modificadores, **nunca são gravadas**.
  - O Pathbuilder não diz se a arma é de FOR ou DES: no total da arma entra só o que penaliza os dois (`sharedMod`), o resto
    vira aviso. Desarmado sabe (`usesDex`). O que não é modificador (ações perdidas, teste plano) vai em `note`.
  - Bônus que não pode passar por `effectiveParts` (guarda só a pior parcela de cada tipo), como o Reflexive Shield, entra em `buildCheck`.
- Aflições e persistente (`AfflictionsBar`, `PersistentDamageBar`): a ficha só **lê** e remove; quem aplica é a Iniciativa.

## Rolagens (`rolls.ts`, `strikes.ts`, `components/RollDialog.tsx`, `RollTrigger.tsx`)

Diálogo com memorial, MAP, chips de dano extra, ajuste livre (cru, com aviso) e dois botões: normal e **✦ mítico** (gasta o
ponto no mesmo clique). Tudo vai para o feed.
- **Golpe** parte do `weapon.attack` e acrescenta só o que o Pathbuilder não sabe. À distância DES, corpo a corpo FOR,
  acuidade = o melhor **depois** das condições. MAP −5/−10, ágil −4/−8. Enfraquecido no dano só se a arma soma FOR. Piso 1.
- **Crítico**: dobra o rolado (dados, fixo, extras, precisão); deadly soma 1/2/3 dados por fora; fatal troca o dado e soma
  +1 por fora. O cartão mostra acerto e crítico juntos (o app não sabe a CA — decisão do usuário).
- **Efeitos de crítico** (`critEffects.ts`, GM Core pg. 236-239): a runa vale sempre; a que pede salvaguarda, condição ou
  depende do alvo leva `rider`, e com alvo marcado o servidor a resolve (`critRiders.ts` da Iniciativa). Sem `rider`, ou sem alvo, é só aviso. Runa
  nova: leia o texto e a CD de cada versão na AON. Shock e grupo Axe pedem, no diálogo, quem leva o dano que salta.
- **Persistente do crítico é fórmula na nota ("2d10 fogo persistente"), nunca número sorteado**: os dados rolam de novo no fim
  de cada turno (Player Core pg. 445). O persistente do acerto (Wounding) dobra; o que só existe no crítico, não.
- **O persistente do crítico também vai em `damage.crit.persistent`** (`{formula, type, source}`, tipo canônico): é dali que o
  combate o põe no alvo, nunca do texto da nota. Quem remonta o `crit` (veneno, Spellstrike) carrega o campo junto.
- **O arco da Shock leva o dano elétrico já dobrado** ("an equal amount", GM Core pg. 238; decisão do usuário).
- **Especialização crítica** pelo grupo (`search?gear=`) e só se a ficha permite (`specSourceFor`): característica de classe ou
  talento (`critFeats.ts`: familiaridade de ancestralidade, arquétipo). O que depende de escolha ou situação que a ficha não
  sabe é chip desligado, com o motivo. Sem nada disso, sem chip. No grupo Axe, a outra criatura sofre o **resultado** dos
  dados da arma (Player Core pg. 283).
- A nota do crítico é `conta · efeito · efeito`: some à conta com `addCritMath` e leia com `critNoteParts`, porque o feed põe
  cada efeito numa linha.
- **Runa sem nome não tem efeito de crítico.** O export que traz só o dano ("1d6 Electricity") pede `etched` na relíquia.
- **Rank do ✦ da arma** (`weaponRank`): conta de volta (ataque − nível − atributo − potência); usa se fecha num rank real,
  senão a categoria; categoria desconhecida = sem ✦.
- **Chips de dano extra** lembrados por arma no `localStorage`: energia ligada, precisão desligada, perfil situacional
  ligado. **Chips de situação não são lembrados** (`SITUATIONAL_KEYS`) (Hunter's Aim, Gravity "primeiro Golpe", estratagema, Flurry, Ki, Dragon
  Strike, Laughing Shadow): lembrar um "desligado" tiraria dano em silêncio no turno seguinte.
- **Talento que muda o Golpe** (`strikeFeats.ts`: Deadly Aim, Vicious Swing, finalizador, Runic Impression) entra no `planStrike` e
  no grupo "Talentos neste golpe" do diálogo, só no Golpe em que vale. O que é a própria ação do Golpe vai em `ACTIVITY_KEYS`,
  porque um exclui o outro, em `DEDICATED` e em `STRIKE_ROUTES`. O "Usar" genérico só gasta a ação e não muda a conta.
- **Dado extra de habilidade não é "dado da arma"**: conte com `plan.baseDice` (Player Core pg. 406).
- **Dados extras digitados** (`ExtraDiceField.tsx` + `src/dice/extraDice.ts`): só faces de `DICE_FACES`, até 20 dados, sem
  fixo; inválido trava o rolar. No Golpe dobra no crítico; na magia, só no primeiro raio. Parcela demais junta as últimas
  (`fitParts`, teto 8) sem mudar o total.
- **Fortuna** (`fortune.ts`, 2d20 fica o maior): Sure Strike (só ataque; rolar com ele CONJURA, salvo crédito de
  `noteSureStrikeCast`: por personagem, no aparelho, preso ao `actions.turn`; com crédito o chip abre ligado, menos no Golpe
  de reação; `sureStrikeMods` tira as penalidades de circunstância só daquele ataque; Fúria e imunidade só avisam) e Wish for Luck (1×/dia em `uses`; ataque, salvaguarda, perícia). Com fortuna o ✦ do Rewrite Fate
  some. O d20 descartado vai em `check.discarded`; **as estatísticas só leem `check.d20`**.
- **Guide the Timeline** (`src/dice/twice.ts`, 1×/dia): o efeito cai na rolagem de OUTRA criatura, em outro aparelho, então viaja
  no feed (`use.twice`: slug do aliado ou id do combatente) e quem rola o gasta com `twiceFrom`. No aliado o chip abre ligado
  (ataque e perícia, nunca salvaguarda); no monstro o mestre decide no diálogo do ataque. Vence em 20 min de relógio.
- **Turn Back the Clock** (reação, 1×/dia): botão na tela do resultado, com o Rewrite Fate, e na salvaguarda pedida pelo mestre.
  O app não sabe se falhou quando não vê a CD: quem decide é o jogador. O +1 é de circunstância e não soma com outro.
- Arma sem traços na AON: rola como corpo a corpo sem ágil, com aviso e seletor FOR/DES. Título do cartão = nome base.
- **Magia**: dano de `scaleSpell` no rank conjurado (o mesmo da linha e do drawer), um chip por componente (alternativas: só
  o primeiro ligado). `uncertain` não rola. **Persistente começa desligado e não dobra.** Salvaguarda básica mostra os quatro
  graus; a `defense` chega traduzida (regex nas duas línguas). Mythic Magic já rola com proficiência mítica, sem ✦.
  `MYTHIC_ATTACK_SPELLS` (`rolls.ts`) lista as magias míticas que atacam com proficiência mítica (o traço sozinho não diz).
- **Iniciativa pela ficha**: chip "Usar como iniciativa" (Percepção, Furtividade, Atletismo, Acrobacia) marca `initiative` no
  `TableRoll` (só com `check` de d20, nos dois sanitizadores). Bônus automáticos (`initiative.ts`: Incredible Initiative,
  Elven Instincts, Battlefield Surveyor) são circunstância e **não empilham**.
- **Tratar Ferimentos / Battle Medicine** (`treatWounds.ts`, dentro do diálogo de Medicina, só treinado+): mesma tabela
  (CD 15/20/30/40, bônus +0/+10/+30/+50; 2d8, 4d8, falha crítica 1d8 de dano). **Tratar Ferimentos não gasta ação e tira
  Ferido; Battle Medicine custa 1 ação (não a do Acelerado) e não tira Ferido.** "1 hora" dobra (ajuste no fixo para fechar),
  Risky Surgery (+2, sucesso vira crítico, 1d8 cortante antes). **Dano e cura numa escrita só de PV** (`restoreHp`).
  Godless Healing: +5 em si mesmo, somado ao fixo. Imunidade, Ward Medic e kit só avisam. Assurance também vale aqui.
