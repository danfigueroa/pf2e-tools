# Auditoria da Ficha Virtual e da evolução no Criador

**Base examinada:** `main` em `5bedeaf`, em 20/12/2026. O primeiro problema a corrigir na Ficha é a distinção entre rolar com um poder e rerrolar com *Rewrite Fate*. No Criador, a primeira correção é fazer o cartão do próximo nível mostrar a mesma decisão de perícia que o motor já produz.

**Resultado do nível 11.** O motor abriu `skill-increase-11` para os 51 IDs de classe da amostra local, incluindo IDs antigos que o índice redireciona. Também abriu a vaga em todas as seis fichas de nível 10 do elenco após importação. Já o cartão **Talentos → Nível 11 → Pede** consulta apenas vagas de talento. É possível, portanto, reproduzir uma omissão na interface sem haver perda da vaga. O rascunho, a tela usada pelo jogador, a versão em produção e o catálogo que seu aparelho carregou não foram identificados. A causa individual continua em aberto.

## Criador de Personagens

### 1. A prévia omite o aumento de perícia

**Como distinguir os caminhos.** Com um Fighter 10 e a escolha do 11º vazia, o assistente de evolução calcula duas decisões para o nível 11, aumento de perícia e talento geral. A coluna **Pede** da trilha só lista o talento geral. Após o avanço, a aba Perícias renderiza a vaga abaixo da lista de perícias. O contador no topo soma somente os treinos, portanto pode desaparecer quando o aumento é a única pendência. A regra concede o aumento no 11º para o Fighter. Rogue e Investigator também o recebem, com progressão própria já desde o 2º nível. [Fighter](https://2e.aonprd.com/Classes.aspx?ID=35) · [Rogue](https://2e.aonprd.com/Classes.aspx?ID=37) · [Investigator](https://2e.aonprd.com/Classes.aspx?ID=59) · [Skill Increases, Player Core p. 92](https://2e.aonprd.com/Rules.aspx?ID=2109)

**Causa e correção.** Em `sections/ProgressionSection.tsx`, `nextAsks` filtra `compiled.featSlots`. Em `sections/SkillsSection.tsx`, `trainLeft` filtra `kind === 'train'`. Usar o compilado do próximo nível como fonte da trilha, mostrar o estado de cada escolha e ligar o aumento à aba Perícias. Depois de confirmar o avanço, abrir o cartão por `data-builder-slot="skill-increase-11"`. Mostrar quantos aumentos e treinos ainda faltam. Manter a escolha já planejada visível como preenchida e preservar o fluxo existente de planejar talentos futuros.

**Se o próprio cartão faltar em Perícias.** Conferir no rascunho o nível, o ID de classe, a presença de `choices['skill-increase-11']` e a versão das regras. Comparar em sequência a classe **resolvida** por `rulesIndex.get`, sua `skillIncreaseLevels`, `compiled.skillSlots`, `compiled.pending` e a versão publicada da ficha. Uma vaga preenchida sai de `pending` e continua em `skillSlots`. Uma tabela ausente chega a `compileSkills` como lista vazia em `engine/compile.ts`. Se esse caso ocorrer, sinalizar catálogo incompleto e recarregar a classe. Inserir um aumento fixo no 11º duplicaria a concessão das fichas que já funcionam.

### 2. Pendências antigas de magia aparecem como decisões novas

**Reprodução local.** Ao importar o preset de Thalos, o compilado do 10º tem cinco assinaturas em aberto, uma por rank de 1 a 5. No 11º continuam as mesmas cinco e surgem a escolha de magia e a assinatura do rank 6. O assistente inclui as sete entre as decisões do nível. No preset de Nathaniel, as duas vagas abertas em cada rank de 1 a 3 também reaparecem. O déficit de magias de grimório passa de 23 a 25, portanto cresceu em duas. Esses números descrevem o importador com a amostra local de catálogo, não a ficha publicada de cada jogador. O avanço deve identificar os benefícios adquiridos no nível alcançado. [Leveling Up, Player Core p. 29](https://2e.aonprd.com/Rules.aspx?ID=2065)

**Causa e correção.** `engine/spells.ts` registra o nível atual em pendências de preparação, assinatura e livro. `components/levelPlan.ts` já compila os dois níveis, mas seleciona as decisões pelo campo `level` do segundo. Comparar por chave estável e pela variação de `missing` entre os dois compilados. Manter as dívidas anteriores acessíveis na revisão. Critério de aceite para Thalos: mostrar o rank 6 nas novas decisões e as cinco assinaturas anteriores no resumo do que continua em aberto. Para Nathaniel, explicar o acréscimo de duas no grimório, preservando o total.

### 3. A vaga existe, mas o jogador não consegue escolher um Saber

**Reprodução pela interface implementada.** Abrir um aumento vazio com um Saber treinado pelo antecedente. O cartão oferece as perícias gerais. Só acrescenta os Saberes que já estavam **nessa mesma vaga**, e o campo de novo Saber só aparece para treinos. `engine/skills.ts` aceita aumentar `lore:…`. Cada especialidade de Lore é uma perícia própria, inclusive para um aumento. [Lore, Player Core p. 240](https://2e.aonprd.com/Skills.aspx?ID=41)

**Correção.** Em `sections/SkillsSection.tsx`, listar os Saberes disponíveis no nível da escolha, permitir treinar um novo Saber em aumento irrestrito e substituir a seleção se a vaga comportar apenas uma. Respeitar as restrições dos aumentos de classe, como *Stylish Tricks*. Testar Saber do antecedente treinado → especialista no 11º, Saber novo → treinado e exportação seguida de reabertura.

### 4. Treino de um nível usa o resultado de níveis posteriores

**Exemplo.** Escolher Medicina no aumento do 3º e depois revisar o treino inicial da classe. `SkillsSection.tsx` desabilita Medicina porque consulta o grau **final**. A sequência “treinado no 1º, especialista no 3º” é válida. Há também um problema de ordem em `engine/skills.ts`: todos os treinos por ganho de INT entram antes de qualquer aumento ordinário. Se o aumento do 3º já treinou Medicina, atribuir a mesma perícia ao treino por INT do 5º pode ser contabilizado como especialista sem apontar que o treino do 5º está desperdiçado. O benefício da INT é um **novo treino** e um idioma. [Leveling Up](https://2e.aonprd.com/Rules.aspx?ID=2065) · [Skill Increases](https://2e.aonprd.com/Rules.aspx?ID=2109)

**Correção.** Calcular o grau anterior a cada escolha na ordem dos níveis, permitindo ordenar benefícios compatíveis do mesmo nível. Usar esse grau no seletor e na explicação. Em rascunho antigo com conflito, marcar o treino para revisão e preservar a escolha registrada. Testar a sequência nos dois sentidos de edição.

## Ficha Virtual

### 5. Personagem com chamado pode perder a faixa mítica inteira

**Reprodução executada.** Compilar um Fighter 1 com a variante mítica ativa, escolher *Sage’s Calling* e exportar. O retrato contém o chamado em `specials` e em `covil.mythic.calling`. O único talento em `feats` é Shield Block. Na Ficha, `isMythicCharacter` devolve `false` e `mythicOptionFor(build, 'check')` devolve `null`. A faixa de pontos também depende dessa identificação. O primeiro chamado e o acesso aos pontos vêm com o poder mítico. [Mythic Rules, War of Immortals pp. 76–78](https://2e.aonprd.com/Rules.aspx?ID=3320)

**Causa e correção.** O commit `789a1f2` recuperou *Rewrite Fate* para quem já tem um talento de tipo mítico sem a ação explícita em `specials`. O predicado em `character-viewer/helpers.ts` ainda examina apenas o tipo de `feats`. Reconhecer o chamado efetivamente adquirido e a marca estruturada do Criador, além das representações antigas do Pathbuilder. Em `engine/export.ts`, condicionar a marca ao nível de aquisição, como já ocorre ao exportar `specials`. Testar nível 1, ficha legada, chamado futuro planejado e personagem sem poder mítico.

### 6. Rewrite Fate aparece antes da rolagem e em Percepção

**Regra e comportamento observado no código.** O jogador decide gastar um ponto **depois** de ver o resultado de uma perícia ou salvaguarda e fica com o novo resultado. Em `components/RollDialog.tsx`, o botão fica ao lado da primeira rolagem e chama `checkRoll` diretamente. Percepção comum cai no contexto genérico `check`. Tanto a iniciativa por Percepção quanto *Sense Motive* também admitem o fallback de *Rewrite Fate* em `mythicUse.ts`. O poder que expressamente permite esses dois testes de Percepção é *Ears that Hear the Truth*. [Rewrite Fate, War of Immortals p. 78](https://2e.aonprd.com/Actions.aspx?ID=2983) · [Ears that Hear the Truth](https://2e.aonprd.com/Feats.aspx?ID=7272)

**Correção.** Oferecer *Rewrite Fate* no resultado elegível, vincular a rerrolagem à original e conservar bônus, penalidades e a ação já paga. Usar o segundo resultado mesmo quando piorar. Identificar perícia, salvaguarda e Percepção explicitamente e impedir nova fortuna sobre teste já beneficiado por fortuna. Os poderes que autorizam proficiência mítica na primeira rolagem continuam disponíveis antes dela. Em Medicina, resolver a cura ou o dano uma única vez. Aceite: um ponto, uma ação quando devida e um único resultado válido no histórico e nas estatísticas.

### 7. O chamado consta da ficha, mas sua ação carece de opção própria

**Causa.** Em `mythicUse.ts`, a lista de chamados específicos contém somente *Sage’s Calling*. `skillActions.ts` também omite ações necessárias, como Track e Repair. Assim, abrir *Seek* com o Ceros ou *Shove* com o Brukuthur perde a autorização do chamado na primeira rolagem. Para Thalos, escolher Recall Knowledge com Arcana deveria oferecer *Dreamer’s Calling*. *Rewrite Fate* produz outro efeito e consome sua própria oportunidade de fortuna. O problema independe de tradução e ocorre mesmo com o nome canônico presente no preset.

**Matriz de correção.** Os 15 chamados abaixo constam do catálogo local. Cada linha especifica quando oferecer o gasto inicial. As condições de recuperação do ponto também devem vir da página individual, pois podem exigir outra ação, alvo, local ou primeiro crítico do dia.

| Chamado | Ações ou condições que a Ficha deve reconhecer | Fonte |
| --- | --- | --- |
| Acrobat | Balance, Maneuver in Flight, Tumble Through, Long Jump | [AON](https://2e.aonprd.com/MythicCallings.aspx?ID=1) |
| Artisan | Craft ou Repair em objeto, incluindo veículo ou estrutura | [AON](https://2e.aonprd.com/MythicCallings.aspx?ID=2) |
| Bookkeeper | Recall Knowledge ou Earn Income com Saber treinado | [AON](https://2e.aonprd.com/MythicCallings.aspx?ID=3) |
| Caretaker | Treat Disease, Treat Poison, Treat Wounds e Battle Medicine | [AON](https://2e.aonprd.com/MythicCallings.aspx?ID=4) |
| Demagogue | Coerce ou Make an Impression | [AON](https://2e.aonprd.com/MythicCallings.aspx?ID=5) |
| Guardian | Disarm, Reposition ou Shove, contra oponente de qualquer tamanho nesse uso | [AON](https://2e.aonprd.com/MythicCallings.aspx?ID=6) |
| Handler | Command an Animal | [AON](https://2e.aonprd.com/MythicCallings.aspx?ID=7) |
| Hunter | Seek ou Track | [AON](https://2e.aonprd.com/MythicCallings.aspx?ID=8) |
| Sage | Recall Knowledge, já reconhecido nos contextos implementados | [AON](https://2e.aonprd.com/MythicCallings.aspx?ID=9) |
| Thespian | Perform ou Earn Income usando Performance | [AON](https://2e.aonprd.com/MythicCallings.aspx?ID=10) |
| Thief | Pick a Lock ou Steal | [AON](https://2e.aonprd.com/MythicCallings.aspx?ID=11) |
| Doomsayer | Repair, Administer First Aid ou Treat Wounds. Battle Medicine fica fora | [AON](https://2e.aonprd.com/MythicCallings.aspx?ID=13) |
| Dreamer | Recall Knowledge com Arcana, Nature, Religion ou Occultism, ou Craft de obra de arte | [AON](https://2e.aonprd.com/MythicCallings.aspx?ID=14) |
| Runelord | Identify Magic, Learn a Spell ou conjurar ritual | [AON](https://2e.aonprd.com/MythicCallings.aspx?ID=15) |
| Saga | Teste de Performance ou Gather Information | [AON](https://2e.aonprd.com/MythicCallings.aspx?ID=16) |

**Solução.** Resolver pelo poder adquirido, ação, perícia, grau e circunstância. Oferecer a confirmação do jogador quando a mesa determina o contexto, por exemplo se o objeto é uma obra de arte. Preservar a duração das atividades de exploração. Permitir escolher a fonte quando duas se aplicam com efeitos diferentes. Testar também *Prescience*: o talento vale para iniciativa, mas `INITIATIVE_CHECKS` só permite marcar Percepção e três perícias. Uma iniciativa com Engano autorizada pelo GM deve chegar ao mesmo diálogo. [Prescience](https://2e.aonprd.com/Feats.aspx?ID=7280)

### 8. Dois talentos do elenco cobram o ponto e deixam a rolagem por fazer

**Arc of Destruction.** Thalos tem o talento. `components/MythicFeatsRows.tsx` paga a reação e o ponto e mostra uma mensagem. Se o ataque inimigo falhar, o jogador tem direito ao contra-ataque mítico. O diálogo comum só oferece *Mythic Strike* a quem possui esse outro talento. Dar à reação paga uma continuação que peça o resultado do ataque inimigo e, quando couber, abra o Golpe com a arma ou munição correta. Não cobrar outro ponto nem ação de Golpe. Testar tanto o acerto inimigo quanto a falha. [Arc of Destruction](https://2e.aonprd.com/Feats.aspx?ID=7290)

**We’ve Met Before.** Miranda e Thalos têm o talento. O mesmo botão paga o custo, mas não pede a criatura nem cria o Saber mítico utilizável por 24 horas. Registrar o alvo, oferecer o Saber temporário nas ações pertinentes e permitir encerrar seu efeito. Repetir um teste enquanto durar o benefício deve usar a proficiência já paga. [We’ve Met Before](https://2e.aonprd.com/Feats.aspx?ID=7276)

### 9. O botão de novo dia também repõe pontos de sessão

`components/MythicPointsBar.tsx` chama `points.resetAll()` e `onNewDay()` na mesma confirmação. O jogador que atravessa dois dias de aventura numa sessão pode repor três pontos ao renovar seus usos diários. Na regra padrão cada personagem mítico começa a **sessão** com três pontos, com máximo de três. Conservar a devolução individual e oferecer controles independentes para iniciar sessão e renovar usos diários. Testar dois dias na mesma sessão e duas sessões no mesmo dia da aventura. [Mythic Points, War of Immortals p. 76](https://2e.aonprd.com/Rules.aspx?ID=3320)

## Caso conferido em jogo: Blazing Bolt do Thalos

No preset de nível 10, o bloco Psychic aprende *Blazing Bolt* no 2º rank e a Ficha a reconhece como assinatura nos ranks 2, 3, 4 e 5. A linha selecionada em `SpellsSection.tsx` transmite o rank da conjuração. O número de ações determina a versão da magia, e o rank do espaço determina sua elevação. Com duas ações, o acerto começa em 4d6 no 2º rank e ganha 2d6 por rank adicional. Cada raio faz seu próprio ataque contra um alvo diferente. O crítico dobra o dano do raio que acertou criticamente. [Blazing Bolt, Player Core p. 318](https://2e.aonprd.com/Spells.aspx?ID=1450)

| Rank do espaço | Dano por acerto com duas ações |
| --- | --- |
| 2 | 4d6 |
| 3 | 6d6 |
| 4 | 8d6 |
| 5 | 10d6 |

**Diagnóstico.** Executei a fórmula de `actionVariants.ts` nos quatro ranks e obtive os valores acima. O cartão da rolagem inclui o rank no subtítulo, montado em `RollDialog.tsx`. Um cartão de rank 5 com 10d6 por raio está correto. Para fechar o caso individual, comparar o rank do cartão, o espaço efetivamente gasto e os dados de cada raio. Um espaço de 4º gasto com 10d6 de **dano-base** no mesmo raio demonstraria divergência no caminho de conjuração. O registro da rolagem relatada segue indisponível nesta auditoria.

**Outra divergência no mesmo fluxo.** A regra permite abrir mão dos raios adicionais. O diálogo cria sempre tantos ataques quanto o número de ações e não pergunta quantos alvos distintos o jogador escolheu. Contra um único alvo, duas ações ainda aumentam o dano e permitem fazer apenas um ataque. Oferecer de um até o máximo de raios, mantendo o custo em ações e o dano por raio da versão conjurada. Testar também dois alvos, um acerto e uma falha, com a mesma penalidade de ataques múltiplos em ambos.

**Cobertura.** O teste de rolagens passa a conferir explicitamente os ranks 4 e 5 com duas ações. O teste de elevação consultou 1.092 magias no índice da AON e passou nos 15 exemplos com valores esperados do livro. Das 578 entradas de elevação incremental avaliadas, 410 produziram cálculos automáticos (71%). Os demais controles em massa verificam propriedades como preservação do valor no rank base e crescimento dos valores. A conformidade de efeitos condicionais, alvos, custos e exceções requer casos específicos como este.

## Outros sete achados no Criador de Personagens

Segunda rodada, sobre o código em `0ba0586`. A ordem abaixo prioriza erros que passam do Criador para a ficha publicada, seguidos de escolhas de criação e alertas de equipamento. Os sete casos são independentes do relato original do 11º nível.

### 10. O punho do monge volta de d6 para d4 ao aplicar a ficha

**Resultado reproduzido.** Um monge de 1º nível sem arma, runas ou postura chega à Ficha Virtual com **1d4** no punho. *Powerful Fist* já existe nesse nível e eleva o dado para **1d6**. O efeito é específico do punho. [Monk, Powerful Fist — Player Core 2](https://2e.aonprd.com/Classes.aspx?ID=60)

**Causa.** Em `engine/equipment.ts`, `weaponStrike` copia o dado do item Fist. A compilação reconhece *Powerful Fist* como característica, mas não a aplica ao dado. `engine/export.ts` grava d4 em `covil.unarmed`. A Ficha sabe calcular d6 para esse monge e, em seguida, dá precedência ao d4 publicado pelo Criador. Isso explica por que o mesmo personagem pode mudar de dano conforme a origem da ficha. [Cálculo do golpe](../../src/modules/character-builder/engine/equipment.ts) · [Consumo do retrato na Ficha](../../src/modules/character-viewer/unarmed.ts)

**Correção e aceite.** Aplicar a característica ao perfil Fist na compilação e tratar os retratos antigos produzidos com d4. Comparar o dado no Criador, no export e no resultado de `unarmedAttacks`. Usar como controles um personagem sem a característica, cujo punho permanece d4, e um ataque desarmado diferente do punho, que conserva o dado próprio.

### 11. O punho perde dano de precisão autorizado pela classe

**Resultado reproduzido.** Para um ladino de nível 11, o motor mostra **+3d6 de precisão** entre os efeitos da adaga e nenhum no punho, embora ambos tenham os traços ágil e acuidade. Contra alvo desprevenido, um Golpe com o punho também é elegível para *Sneak Attack*. Há uma segunda ocorrência no cálculo de equipamento do patrulheiro: fornecendo a característica *Precision* ao calculador no 11º nível, a adaga recebe **2d8** e o punho recebe zero. O benefício vale no primeiro acerto da rodada contra a presa, inclusive desarmado. [Rogue, Sneak Attack — Player Core](https://2e.aonprd.com/Classes.aspx?ID=37) · [Hunter’s Edge: Precision — Player Core p. 154](https://2e.aonprd.com/HuntersEdge.aspx?ID=5)

**Causa.** Os dois ramos em `weaponStrike` exigem `key !== 'fist'`. Além disso, o export grava `extraDamage` em armas, enquanto o retrato desarmado leva apenas nome, dado, ataque, bônus fixo, tipo e traços. A reprodução do ladino percorreu a compilação completa. A do patrulheiro isolou o calculador que recebe as características. [Cálculo](../../src/modules/character-builder/engine/equipment.ts) · [Exportação](../../src/modules/character-builder/engine/export.ts)

**Correção e aceite.** Avaliar os traços do ataque e transportar o benefício situacional até a rolagem desarmada. No ladino, conferir alvo desprevenido e alvo comum. No patrulheiro, conferir primeiro acerto contra a presa, segundo acerto e alvo diferente. Aplicar os dados uma única vez quando também houver tratamento de classe na Ficha.

### 12. Magia inata do mago usa proficiência abaixo da concedida pela classe

**Resultado reproduzido.** Um mago gnomo de nível 7, com CAR +1 e *First World Magic*, tem proficiência especialista em ataque de magia e CD. Para a magia inata, o Criador calculou **ataque +10 e CD 20**. A conta correta é **+12 e CD 22**: nível 7, especialista +4 e Carisma +1. O atributo continua sendo Carisma mesmo quando a classe conjura com Inteligência. No 12º nível, quando o piso das inatas alcança especialista, o mesmo exemplo fecha em +17 e CD 27. [Innate Spells — Player Core p. 298](https://2e.aonprd.com/Rules.aspx?ID=2232) · [Wizard, Expert Spellcaster](https://2e.aonprd.com/Classes.aspx?ID=39) · [First World Magic](https://2e.aonprd.com/Feats.aspx?ID=4425)

**Causa.** `compileInnate` fixa treinado até o 11º e especialista daí em diante. A chamada em `compileBuild` já dispõe de `proficiency.spell`, mas não o passa. O export reproduz a diferença: no 7º gravou `proficiency: 2` (treinado), em vez de 4 (especialista). [Motor de conjuração](../../src/modules/character-builder/engine/spells.ts) · [Compilação](../../src/modules/character-builder/engine/compile.ts)

**Correção e aceite.** Usar o maior grau aplicável entre o concedido pela magia inata e o grau geral de conjuração do personagem. Preservar o atributo indicado pela fonte e a regra própria de proficiência mítica. Testar conjurador especialista no 7º, mestre no 15º e lendário no 19º, além de personagem sem classe conjuradora antes e depois do 12º. Comparar os totais e o grau exportado.

### 13. Awakened Animal publica tamanho fixo e zero PV de ancestralidade

**Resultado reproduzido.** Um guerreiro de nível 1, com CON +1 e ancestralidade *Awakened Animal*, compilou como Tiny, com **11 PV**: dez da classe, um de Constituição e zero de ancestralidade. O motor avisa que os PV estão ausentes, mas exporta Tiny. Na regra, o jogador escolhe Tiny, Small, Medium ou Large conforme o animal. Com a mesma classe e Constituição, os totais seriam **17, 17, 19 ou 21 PV**, respectivamente. [Awakened Animal, Hit Points e Size — Howl of the Wild p. 23](https://2e.aonprd.com/Ancestries.aspx?ID=72)

**Causa.** A entrada `ancestry:ancestry-72` da amostra já contém as quatro alternativas e seus PV no `ChoiceSet`. O resumo da entrada conserva um único tamanho e deixa os PV indefinidos. `compile.ts` lê esse tamanho fixo e usa zero quando o campo de PV está ausente. [Cálculo de tamanho e PV](../../src/modules/character-builder/engine/compile.ts)

**Correção e aceite.** Criar uma decisão de origem que determine tamanho e PV juntos. Recalcular resumo e export ao mudar a escolha. Ao reabrir um rascunho antigo sem a decisão, pedir o tamanho e preservar as demais escolhas. Testar as quatro combinações e uma ancestralidade com PV fixos.

### 14. Reborn Soul perde dois Saberes e três aumentos exclusivos do antecedente

**Resultado reproduzido.** Um guerreiro com `background:background-590` chega ao 1º nível sem decisão para os Saberes da vida anterior. Nos níveis 3, 7 e 15 surgem os aumentos ordinários do guerreiro, mas nenhuma vaga adicional do antecedente. *Reborn Soul* concede dois Saberes treinados escolhidos com o GM e **um aumento adicional em cada um desses três níveis**, restrito aos dois Saberes. O jogador escolhe a qual dos dois aplicar cada aumento. [Reborn Soul — Dark Archive (Remastered) p. 176](https://2e.aonprd.com/Backgrounds.aspx?ID=590)

**Causa.** O pacote local traz os atributos do antecedente sem as concessões de Saber. Em `engine/skills.ts`, o caminho de Saber variável do antecedente comporta uma única vaga; os aumentos extras modelados por característica consultam a classe. Mesmo digitando os nomes em outro treino, a progressão do antecedente continua sem representação. [Motor de perícias](../../src/modules/character-builder/engine/skills.ts)

**Correção e aceite.** Representar duas escolhas distintas e ligar a elas os três aumentos por nível. Mostrar a origem de cada vaga. Em um guerreiro no 3º, a escolha comum e a escolha restrita devem coexistir. No 7º e no 15º, testar aumentar o mesmo Saber ou alternar entre os dois, respeitando o grau anterior. Preservar ambos os nomes no export.

### 15. Itens leves disparam sobrecarga antes do limite

**Resultado reproduzido.** Um humano com FOR +0 carregou cinco espadas longas de 1 Volume cada. Acrescentar **uma adaga** fez o motor comparar 5,1 com 5 e emitir `ENCUMBERED`. Com nove adagas, também avisou. Pela regra, nove itens leves ainda contam como zero Volume inteiro; a **décima** adaga eleva o total a 6 e aí o aviso procede. O mesmo erro de comparação afeta o teto máximo de carga. [Bulk Limits](https://2e.aonprd.com/Rules.aspx?ID=2154) · [Bulk Values — Player Core p. 269](https://2e.aonprd.com/Rules.aspx?ID=2155)

**Causa.** `bulkOf` representa L como 0,1. `compileEquipment` conserva uma casa decimal e usa o resultado diretamente na comparação; a tela repete a comparação para colorir o medidor. [Motor](../../src/modules/character-builder/engine/equipment.ts) · [Medidor](../../src/modules/character-builder/sections/EquipmentSection.tsx)

**Correção e aceite.** Somar itens leves em unidades inteiras, converter grupos de dez e usar o total efetivo para limites e avisos. O medidor pode mostrar quantos leves faltam para formar outro Volume. Testar 0, 1, 9, 10 e 11 itens leves nos dois limites, tanto numa pilha quanto distribuídos entre itens diferentes.

### 16. A capacidade de carga ignora o tamanho e o benefício Robust do centauro

**Resultado reproduzido.** Com o centauro oficial `ancestry:ancestry-73`, o Criador reconheceu tamanho Large e FOR +1, mas devolveu **6 e 11** como limites de sobrecarga e máximo: exatamente os limites comuns para FOR +1. A tabela de Volume dá limites e conversões próprios para criaturas Large; a ancestralidade também concede *Robust*, que aumenta em dois os dois limites. A conversão depende do Volume do objeto carregado, por isso dobrar apenas o número no medidor deixaria parte do erro intacta. [Centaur, Robust — Howl of the Wild p. 29](https://2e.aonprd.com/Ancestries.aspx?ID=73) · [Bulk Conversions for Different Sizes — Player Core p. 270](https://2e.aonprd.com/Rules.aspx?ID=2164)

**Causa e correção.** `compileEquipment` calcula `5 + FOR` e `10 + FOR`. Sua entrada traz atributos e proficiências, sem o tamanho efetivo e os modificadores de capacidade da ancestralidade. Passar os dois dados, converter os itens conforme a tabela e expor as parcelas no resumo. Validar isoladamente a regra de tamanho e o bônus de *Robust* para que um não mascare o outro. Como controles, usar um humano, uma criatura Large sem *Robust* e um centauro carregando o mesmo objeto de tamanho conhecido. [Motor de equipamento](../../src/modules/character-builder/engine/equipment.ts)

### Ordem de correção e como repetir a rodada

1. **Dano e conjuração (10–12).** Corrigir no motor, testar o export e reabrir um retrato antigo. Um teste apenas do Criador deixaria passar o caso do monge, porque a Ficha dá precedência aos dados publicados.
2. **Escolhas permanentes (13–14).** Acrescentar as decisões de origem, preservar o rascunho e testar criação direta, subida de nível e reabertura. Atribuir a cada pendência sua fonte e seu nível.
3. **Volume (15–16).** Corrigir primeiro a contagem dos itens leves, depois aplicar as conversões por tamanho e os modificadores de capacidade. Conferir que o aviso, o medidor e o resumo usam o mesmo total.
4. **Reprodução local.** Usar `emptyBuildState`, o índice das listas de `scripts/rules-data/fixture.json` e `compileBuild`, como em `scripts/check-builder.mjs`. Para os casos 10 e 12, passar também por `exportBuild`; no 10, ler o punho com `unarmedAttacks`. No 12, usar o objeto de concessão de *First World Magic* já definido em `check-builder.mjs`. No 15, usar as entradas Remaster `item:weapon-386` e `item:weapon-358`. Os experimentos usaram rascunhos locais e as fontes acima.

### Estado das correções 10–16

Todos os sete achados foram corrigidos, com casos de aceite no `check-builder`.

| Achado | Correção | Commit |
| --- | --- | --- |
| 10 e 11 | Punho em d6 com *Powerful Fist* (classe ou *Monk Dedication*); *Sneak Attack* e *Precision* também no punho; o retrato leva o `extraDamage` do desarmado, e a Ficha corrige retratos antigos em d4 | `f7dc305` |
| 12 | A inata usa o maior grau entre o piso (treinado, especialista no 12º) e a conjuração da classe ou do arquétipo; o atributo segue Carisma | `93978c9` |
| 13 | Decisão de origem `ancestry-size`, lida do ChoiceSet `{ size, hitPoints }`; sem ela, pendência | `66f7177` |
| 14 | Dois Saberes em `lore-background` e aumentos `skill-increase-N-background` restritos a eles; o importador os preenche antes dos da classe | `e596177`, `3674b63` |
| 15 | Volume efetivo inteiro: dez leves fazem 1, a sobra não conta; o medidor mostra a sobra | `bbfb8f4` |
| 16 | Limites e conversões por tamanho (Tabela 6-19) e aumentos de limite (*Robust*, *Hefty Hauler*, *Hardy Traveler*, *Beast of Burden*) | `4a25a3c` |

**Decisão pendente (14).** O texto do *Reborn Soul* diz "skill increases" no plural. O motor aplica **um aumento por nível**, à escolha entre os dois Saberes, como propõe este achado. O Pathbuilder o modela como dois *Additional Lore*, ou seja, um aumento para **cada** Saber por nível. Thalos (10º) e Woyd (7º) foram publicados assim, com os dois Saberes em mestre. Pela leitura do motor, ficariam com os dois em especialista. Ao aplicar a ficha, a reconciliação com a Ficha Virtual preserva os valores publicados como ajuste. A mesa precisa decidir qual leitura vale.

### Estado das correções 1–9

Todos os nove achados foram corrigidos, com casos no `check-builder-levelup`, no `check-rolls` e no `check-economy`.

| Achado | Correção | Commit |
| --- | --- | --- |
| 1 | A trilha mostra a vaga de perícia de cada nível. O contador de Perícias conta treinos e aumentos e leva à primeira vaga aberta | `83e9540` |
| 2 | `newAsks` compara pela chave e pelo que falta. O assistente separa "(+N)" do que "Continua em aberto" | `55f9d81` |
| 3 | O aumento livre oferece as 16 perícias, os Saberes do personagem e um Saber novo | `4044caf` |
| 4 | O treino por INT entra na ordem dos níveis. Treino em perícia já treinada gera o aviso `SKILL_TRAIN_WASTED` | `5d0aa89` |
| 5 | `isMythicCharacter` reconhece `covil.mythic.calling` e os 15 chamados em `specials`. O export leva o chamado só a partir do nível em que é adquirido | `ff1522b` |
| 6 | O *Rewrite Fate* sai da Percepção e aparece depois do resultado. A escolha de raios do *Blazing Bolt* vai de 1 ao máximo | `dad0c50`, `9697ae2` |
| 7 | Matriz `CALLINGS` em `mythicUse.ts` com as ações que faltavam. *Prescience* libera a iniciativa por qualquer perícia | `ca6c502` |
| 8 | O *Arc of Destruction* abre o Golpe com `preset.mythicPaid`. O *We've Met Before* guarda o Saber da criatura por 24 h | `e7a7929` |
| 9 | "Nova sessão" (Pontos Míticos, War of Immortals pg. 76) e "Novo dia" (usos diários) são controles separados | `0eeb29a` |

## Etapas de entrega e verificação

1. **Reproduzir a ficha afetada.** Usar cópia do rascunho e do retrato publicado, com versão do catálogo e tela relatada. Registrar, antes e depois do avanço, o trio vaga, escolha e pendência. Repetir com um dos seis presets como controle. Isso distingue uma omissão visual de uma falha de dados antes de qualquer alteração em ficha de jogador.
2. **Corrigir a apresentação da evolução e o cálculo de pendências novas** (1–2). Comparar trilha, assistente, aba Perícias e revisão. Exercitar nível 10 → 11, nível já planejado, avanço de dois níveis e redução seguida de reavanço. Confirmar que o aumento aparece uma vez e que XP e escolhas sobrevivem à reabertura.
3. **Corrigir a edição de perícias por nível** (3–4). Verificar perícia comum, Saber, treino por INT, sobreposição com antecedente e aumento restrito. Conferir os limites de mestre no 7º e lendário no 15º, o aviso de exceção da mesa e a paridade entre resumo e Ficha publicada.
4. **Restabelecer identidade e economia míticas** (5–6 e 9). Testar as duas origens, Criador e Pathbuilder, com e sem talento adicional, saldo zero e somente leitura. Repetir a rerrolagem em teste com custo e confirmar o débito e o resultado do histórico.
5. **Entregar os poderes específicos** (7–8). Começar pelos chamados e talentos presentes no elenco. Cobrir os 15 chamados da matriz com um caso válido e um inválido cada. Exercitar o fluxo de publicar, reabrir e rolar em português e inglês, no celular a 320 px e no painel do mapa.
6. **Validar antes de liberar.** Acrescentar casos dos achados aos scripts existentes e conferir a versão efetivamente publicada. Fazer o ensaio com dados descartáveis de teste. Aceite final dos relatos: o jogador encontra e aplica a escolha no 11º e consegue identificar qual poder autoriza a primeira rolagem ou a rerrolagem e quanto foi gasto.

## Evidência e limites

- Para repetir a comparação das classes, usar o contexto de `scripts/check-builder-levelup.mjs` com `scripts/rules-data/fixture.json`, criar um `emptyBuildState` no nível 10 para cada ID de `core/classes` e procurar `skill-increase-11` em `planAdvance(state, ctx, 11).steps[0].asks`. Resultado **51/51 IDs**, incluindo pares legado/Remaster.
- Para repetir com personagens completos, importar cada JSON de nível 10 de `public/characters` por `importFromCatalog`, com leitor local `read(path) => lists[path] ?? null`. Rodar `compileFromCatalog` no 10º e no 11º e comparar chaves e quantidades de `compiled.pending`. Resultado **6/6 com a vaga**: Brukuthur, Ceros, Eldarion, Ghan Buri, Nathaniel e Thalos.
- Para repetir o caso mítico de nível 1, usar Fighter `class:class-35`, `options.mythic.enabled = true` e `class-choice:mythic-calling = { id: 'mythic-calling:mythic-calling-9' }`. Passar por `compileBuild → exportBuild → isMythicCharacter / mythicOptionFor` com as opções de classe da fixture.
- Passaram `npm run build`, `npm run lint`, `node scripts/check-builder.mjs` (634 conferências), `node scripts/check-builder-levelup.mjs` (28), `node scripts/check-rolls.mjs` (23.798) e `node scripts/check-economy.mjs`. O último verifica os poderes enumerados em `MYTHIC_ROLL_FEATS` e a existência de um caminho para pagar o custo. Um teste verde ali pode coexistir com um chamado omitido ou um poder pago sem rolagem.
- Os resultados de compilação e exportação acima foram executados localmente. A análise das telas seguiu os componentes e seus handlers. A navegação no navegador, o aparelho do jogador e o deploy de produção ficam como verificações de aceite. Esta auditoria cobre os fluxos de evolução, pendências, publicação e uso de proficiência mítica examinados. As correções propostas ainda precisam ser implementadas.
