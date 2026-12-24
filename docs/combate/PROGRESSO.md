# Combate com alvos — andamento

- 6000ed3 — [plano e critérios](PLANO.md).
- d8acc63 — grau pelo d20 mantido e dano simples. Testes em node scripts/check-combat.mjs.
- 2c8490c — Defesas da etapa 2 antecipadas para a prévia. Importação e persistência dos três bônus base de PC, AON, escalado e manual. Encontro antigo continua sem bônus até informar ou readicionar. A API de criaturas já converte campo ausente em zero, revisar antes da automação.

Na Iniciativa, marque alvos → Dano → Resolução. Ataque contra CA com 1 alvo ou salvaguarda básica em lote. Digite ou role os d20, confira os modificadores, ajuste graus especiais e confirme. Só dano de um tipo. Teste local a 320 px com dois NPCs de 99 PV, CA 20 e Reflexos +10. Ataque 18 não mudou PV, crítico explícito 57 deixou 42, área 25 CD 20 com dados 10 e 9 deixou 30 e 74.

- d9ff0e0 — prévia e confirmação descritas acima. Ajustes de classes e circunstâncias continuam sob revisão do mestre.
- de22810 — em Resolução, copiar uma das cinco rolagens compatíveis dos últimos dez minutos. Uma parcela imediata, sem raios. Conferir tipo e CD. Testado no Brave a 320 px com feed simulado, inclusive crítico sem duplicar. A cópia é manual e repetível, não constitui vínculo persistente.
- da4a79f — combatId novo a cada início. O diálogo descarta valores ao trocar mapa, combate ou conjunto de alvos. Combates antigos sem ID continuam manuais.

A rota antiga de encontro ainda entrega o documento inteiro para a moldura e a Iniciativa. Tratar esses consumidores antes de garantir sigilo global. Não habilitar escrita automática com o modelo atual de última escrita vence.

- 649b22c — decisões confirmadas pelo usuário. Aplicação automática com desfazer pelo mestre, solicitação de defesa ao jogador que o mestre pode assumir, nome/grau/dano aplicado para monstros.
- c9c8ad0 — Consulta GET /api/state?combatTargets=<slug> com mesa, autor e papel reais. Retorna combates ativos com o personagem, sem mapa ou em mapas visíveis. A revisão updatedAt é informativa e ainda não oferece exclusão de escrita. Testes locais e check-auth completos, inclusive mapa privado, jogador alheio e cobrança desligada.
- a914e6c — TableRoll.targeting com combatId e ids, dois sanitizadores, dono e presença no encontro revalidados no servidor. Alvo obsoleto mantém rolagem livre. check-auth passou de novo com esses casos e limpeza.
- 6bd672b e 3f2006c — seleção opcional por combate na ficha. Um alvo para ataque simples, vários para salvaguarda básica. Sem vínculo em Flurry, Spellstrike e vários raios.
- 1d47b16 — na Iniciativa, o mestre toca em Conferir para abrir a prévia com os alvos e valores do feed. Teste no navegador a 320 px com feed simulado e dois monstros, PV 99/99 → 42/99. A lista usa as últimas 30 rolagens e dez minutos. A dispensa passou a ser gravada no aparelho em 542f9d9.
- 9126258 — na ficha AON dentro do cartão do monstro, escolher alvo e rolar golpe simples usando bônus, tipo e fórmula ajustados. Prévia privada com modificador editável. Só tipos reconhecidos e sem efeitos adicionais. Esta via ainda não grava rolagem do NPC nem notifica o jogador.
- 540c106 — migration de captura transacional pelo INSERT de rolls. combat_actions e combat_targets, uma ação por roll_id, sem reaplicar rolagens antigas. Validada com rollback via node --env-file=.env scripts/check-migrations.mjs --combat. Não aplicada. O estado captured não comprova aplicação de dano.

- 7e8d676 — registro da integração e testes.
- 87ac486 — a CD do conjurador, o teste básico inequívoco em PT ou EN e o tipo simples seguem em targeting. Armas físicas com um único tipo e componentes de magia de tipo único podem vir preenchidos. Para dano misto e habilidade com várias defesas, conferir manualmente. O diálogo de Golpe real de Ghan Buri foi exercitado em modo local no Brave com API simulada, confirmando o envio do combatId e do id escolhido.
- 542f9d9 — as últimas 60 revisões ficam no aparelho por mesa e rolagens com alvo saem da cópia manual. **Em outro aparelho, confira se já aplicou.** Testado após recarregar a Iniciativa a 320 px. O cache não é um bloqueio entre mestres e não resolve conflitos de gravação.

- 81f3ec2 — ponto de retomada anterior.
- cbefeb8 — segunda migration, solicitações de salvaguarda básica com CD e parcela única para PC. A primeira resposta válida determina o d20. O banco trava a ação e devolve a resposta já aceita em uma repetição. Duas migrations passaram em BEGIN…ROLLBACK, inclusive não membro recusado, jogador respondendo e mestre repetindo com outro bônus. Não aplicadas em produção.
- 95aa7d9 e 635452f — consulta e resposta na API, aviso privado da mesa com releitura, solicitação na ficha aberta do dono e Assumir e rolar na prévia do mestre. O bônus vem de saveCheck na ficha, o mestre pode informar o bônus ao assumir. check-auth passou. O teste que usava a conta A após promoção a GM foi corrigido para testar B. Falta testar a interface desse fluxo com dois aparelhos após disponibilizar a migration. Não cobre fortuna, rerrolagem nem reações do jogador.
- ec0fdb2 e fe393d0 — a iniciativa compartilha o gasto da ação de erguer o escudo e da reação do PC com a ficha, usa Quick Shield Block primeiro e marca bloqueio do NPC até o próximo turno. Se não houver reação, avisa e permite decisão excepcional. Readicionar personagens antigos para trazer o talento extra. Em ataques físicos identificados, com escudo apto e dano após defesas, o mestre precisa decidir se bloqueia. Sem bloqueio padrão em salvaguardas básicas.
- 43a03c3 — desfazer local do último dano da revisão no mesmo turno, conferindo os valores esperados de todos os afetados antes de restaurar. Brave a 320 px, CA 20 + 2 e ataque 22, dano perfurante 20 − resistência 5 − Dureza 5. Escudo 20 → 10, quebrado e abaixado. Temporários 3 → 0, PV 99 → 92. Desfazer restaurou PV, temporários, escudo erguido e reação. Corrigir condições de queda separadamente se já aceitas. Esta verificação de valores não substitui versão transacional.

## Retomada

Build e lint passaram, check-rolls passou com 23.873 verificações e check-combat passou. O Vite avisa sobre chunks grandes. O teste do navegador cobriu o lado do mestre com feed simulado. Falta teste com duas contas reais. Nenhum push.

1. Completar a etapa 4 com tipo de dano canônico por parcela, inclusive dano misto, e suportar vários raios. Conservar o caminho manual quando faltar informação. Vincular também ações privadas do NPC, sem publicar o modificador.
2. Expandir as solicitações a habilidades de monstro e à reação do jogador para escudo. Usar a fila persistente também para reabrir ações além da janela do feed e encerrar as que já receberam aplicação. Resolver a duplicação entre aparelhos antes de dispensar a confirmação.
3. Seguir as etapas 5–8 do plano, em especial controle de versão nas escritas comuns, aplicação transacional, desfazer pelo mestre, resultados públicos e estatísticas. O feed não é autorização para gravar PV.

## Complemento de planejamento das magias

- 94f71cf — documentação das respostas compartilhadas, escudo e reversão local.
- 1a06eab — [Magias com múltiplos alvos](MAGIAS.md) amplia as etapas 4–8. Começar pela matriz de cobertura do catálogo completo, incluindo suplementos, variantes e elevação. Os oito exemplos da AON são casos de teste. A relação entre disparo, alvo, teste e dano precisa ser implementada antes de habilitar o vínculo de vários raios. A seleção de áreas básicas já existe na forma de lista. Geometria, cadeias e agrupamento de projéteis continuam planejados.

- 9afc356 — registro da ampliação do plano de magias. Para iniciar outra sessão, leia o [guia de retomada](RETOMADA.md).

## Etapa 4 das magias: matriz, disparos e tipos por parcela

- 62a4d62 — `src/dice/castPlan.ts` classifica cada magia por família (single, rays, missiles, list, area, chain, overlap, perTarget, nonBasic, mixed, utility, unknown) e suporte (auto, assisted, pending), só pelos campos em inglês da AON. `castPlan` aplica ações, disparos e círculo; `checkDistribution` e `groupByTarget` conferem a distribuição. `scripts/combat-spell-matrix.mjs` lê `rules_entries` (só leitura) e grava `scripts/rules-data/combat-spells.json` e [MATRIZ.md](MATRIZ.md): 2.798 magias, 1.874 atuais, 987 com teste ou dano (174 auto, 532 assistidas, 281 pendentes). Os oito exemplos de MAGIAS.md têm teste em check-combat.
- 33378bf — `targeting.shots` (alvo de cada raio, pelo índice) e `targeting.types` (tipo canônico por parcela, '' quando incerto), nos dois sanitizadores. `ids` continua sem repetição; cada alvo precisa de pelo menos um disparo.
- add3285 e 700a158 — migration `disparos_de_combate` (não aplicada): `combat_hits` com impacto, alvo, teste (attack, save, auto) e grupo de dano. Raios têm um grupo por raio, área compartilha o grupo 1, projéteis agrupam por alvo. Captura inválida preserva só a rolagem. As três migrations de combate passaram em `check-migrations --combat` com rollback.
- 0f4cc9e — na ficha, um seletor por raio do Blazing Bolt, recusando alvo repetido; `partTypes` acompanha `fitParts`.
- 8e2b1ee — na Iniciativa, cada raio abre a própria revisão (`<id>.<n>`) com o d20 e o dano dele. Várias parcelas do mesmo tipo canônico passam a ser revisáveis.
- f360df0 — `src/dice/combatSpellRules.json` (gerado da matriz, 36 KB no chunk da ficha) limita os alvos: Electric Arc até 2, Fear até 5 do 3º círculo em diante. Excesso explica a regra e deixa rolar sem alvo.
- af9e540 e b6af71f — Force Barrage com até 8 projéteis: um destino por projétil, uma parcela de 1d4+1 cada. A Iniciativa abre uma revisão por alvo com a soma antes de resistências (14 e 7 contra resistência 5 a força → 9 e 2). Com extra do jogador ou mais de 8 projéteis, a rolagem vai sem alvo.

Testes: build e lint, check-rolls (23.901), check-combat completo, check-migrations --combat.

- be50637 — validação no Brave headless a 320 px, modo local, com fichas publicadas reais (Thalos, Nathaniel, Cerosqualhanthallas) e feed e encontro simulados pela interceptação de rede (nenhum POST saiu do navegador). Blazing Bolt de 3 ações: três seletores, aviso de alvo repetido, envio com `shots` e `types`, três revisões na Iniciativa, o raio 1/3 aplicado (25 contra CA 20, 99 → 84) e os outros dois seguem pendentes. Force Barrage de 3 ações: dois projéteis em A e um em B viram duas revisões, A com a soma (6) em dano direto de força. Electric Arc com três alvos mostra o limite de 2 e vai sem vínculo. Conferido em EN e PT. Corrigidos o rótulo dos projéteis e o "e" do custo em inglês. Não foi teste com duas contas nem com o banco.

Limitações conhecidas: cadeia, sobreposição, alvo variável (Heal) e salvaguarda não básica seguem pela revisão manual; habilidades e magias de criaturas ainda não usam a matriz; o primeiro raio leva o extra do jogador, então os demais raios ficam sem `types`.

## Etapa 6: versão nas gravações comuns

- 582b373 — a revisão de um ataque que já traz o d20 da ficha não oferece sortear outro.
- d7d13bf e 2d96480 — o encontro sobe com `base`; o servidor grava com comparação no mesmo comando (`update … eq updated_at` ou `insert` na versão 0) e devolve 409 com a versão atual. O cliente reconcilia pelo fluxo de conflito existente. Sem `base`, a última escrita ainda vence (clientes em cache).
- fc7d0a1, 322d41e e 3bc422e — `hp`, `shield`, `actions` e `conditions` do personagem também sobem com `base`, a versão em que a edição foi feita. Subida serializada por fatia, com a edição seguinte rebaseada na versão recém-gravada. No 409 o aparelho adota o valor da mesa e avisa: indicador de sincronia na ficha e toast na Iniciativa.

Testes: check-combat (memória), `scripts/check-combat-sync.mjs` (cliente com fetch simulado), teste no banco em arton-1515 com mapa e slug `teste-*` apagados no fim (duas gravações simultâneas na mesma versão: exatamente uma grava, nos dois casos), check-auth completo. Não houve teste com dois aparelhos reais.

- ad1ba83 — migration `aplicacao_de_combate` (não aplicada): `apply_combat_changes` recebe o antes e o depois de cada alvo (monstro: `current`, `temp`, `shieldHp`, `shieldRaised`, `blockSpent`; personagem: fatias `hp`, `shield`, `actions`), exige GM, trava a chave e as linhas em ordem estável, grava tudo ou nada e registra em `combat_applications`. A mesma chave devolve `duplicate`; "antes" diferente devolve `conflict` com os alvos e não muda nada. `undo_combat_changes` reaplica o inverso só se todos ainda estiverem no "depois". Testado em BEGIN…ROLLBACK: jogador recusado, repetição, conflito, desfazer recusado após cura concorrente, desfazer completo e único, campo fora da lista.
- 095de66 — rotas `combat-apply` e `combat-undo` em `api/state` (papel real de GM; sem banco, 503) e `src/services/combatApply.ts`.

- Aplicadas em produção (autorizado pelo usuário): `acoes_de_combate`, `respostas_de_combate`, `disparos_de_combate`, `aplicacao_de_combate`, `aplicacao_de_combate_versoes` (96f6461: campo ausente do monstro compara como null; a resposta traz a versão de cada fatia de PC gravada) e `memorial_de_combate`.
- 9d07b9a — `damagePlan.ts`: `planDamage` calcula, sem gravar, o antes e o depois de cada alvo (temporários, PV com piso 0, bloqueio com Dureza, escudo quebrado abaixa, reação gasta com Quick Shield Block primeiro, `blockSpent` ausente = null). `adoptField` no `tableState` adota a fatia gravada pelo banco com a versão devolvida (o eco do Realtime do próprio usuário é ignorado).
- 6f3b660 — a confirmação de uma revisão com rolagem vai pelo banco: `cloud.settle()` sobe o encontro pendente, `flushPending()` as fatias, chave = id da proposta (`<rolagem>` ou `<rolagem>.<n>`). `applied`: adota as fatias e relê o encontro; `duplicate`: avisa; `conflict`: avisa, relê e devolve a rolagem à lista de revisão (`forgetReview`); sem resposta: repete com a mesma chave e, sem resposta de novo, cai no caminho local. "Desfazer último dano" usa `undo_combat_changes` quando a aplicação foi pelo banco. Dano manual (sem rolagem) segue local.
- Teste ao vivo da rota em arton-1515 (mapa e slug `teste-aplicacao`, apagados): aplicar, repetir (`duplicate`), desfazer, jogador recusado (403).
- memorial_de_combate — gatilho em `combat_applications` grava em `combat_actions.result.applications[<chave>]` quem, quando, o antes/depois e o desfazer; fase `applied` enquanto houver impacto não desfeito, `undone` quando todos forem desfeitos. Testado com dois raios desfeitos na ordem inversa.

Limites: o servidor confere o antes/depois mandado pelo GM, não recalcula o dano (o cálculo vem de `computeDamage` no cliente); desfazer de uma fatia de PC que não existia antes é recusado como inválido.

## Etapa 7 (início): aplicação automática

- daa8b5f — `onRollArrival` no `rolls.ts`: só rolagens que chegam depois da primeira leitura do feed.
- c6bb14b — `autoApply.ts`/`autoResolve`: aceita ataque com d20 contra CA conhecida (grau por AON 2286, crítico da ficha) e projéteis agrupados; recusa com motivo quando há escudo que pode bloquear dano físico, ocultação/escondido/não detectado/invisível, alvo caído, outro combate, tipo desconhecido ou salvaguarda. Testes em `check-combat.mjs`.
- 38ce588 — a Iniciativa aplica sozinha, em fila, cada impacto aceito pela mesma `applyReviewed` (chave idempotente), com aviso "Automático · …" e o botão "Desfazer último dano". Interruptor por aparelho do mestre (`pf2e:initiative:auto-apply`, ligado por padrão).
- Navegador (Brave headless 320 px, modo local, feed simulado): Force Barrage antiga ficou em "Conferir"; Longsword nova (27 contra CA 20, 12 cortante) e Force Barrage nova aplicadas sozinhas, Goblin A 99 → 81.


## Etapa 7: salvaguardas, características e exceções

- 022684b — `scripts/fetch-save-upgrades.mjs` gera `saveUpgrades.json` da base de regras (AON): 59 características e talentos que melhoram o grau ("When you roll a success on a Reflex save, you get a critical success instead": Evasion, Juggernaut, Resolve e equivalentes do Remaster). Marcas: `s` sucesso→crítico; `c` mexe na falha crítica ou no dano da falha (Improved Evasion, Greater Juggernaut…); `q` só sob condição. `c` e `q` vão para a revisão.
- 77fd1fa — `PcCombatant.saveFeatures` (lido de `specials` e talentos em `pcFromBuild`, sanitizado em `encounterStorage`); `adjustSaveDegree` também na revisão manual (mostra a característica ou um aviso). PC adicionado antes disto não tem a lista: o automático manda para a revisão.
- ace48ca — salvaguarda básica automática: na chegada, o aparelho do mestre rola UMA vez o d20 dos monstros (bônus + condições); espera a resposta de cada jogador (`fetchRollSaves`, relido a cada aviso `onSaveActivity` e a cada 5 s, prazo de 10 min) e aplica com `autoResolveSave` (AON 2297). Testado: exemplo da Fireball 25 (sucesso 12, falha 25, crítico 0, Evasion no ladino → 0); navegador com Fireball em dois goblins (sucesso nos dois, −12 cada).
- 35ce80a — crítico contra alvo imune a acertos críticos vai para a revisão.

## Etapa 8: resultado público e estatísticas

- 530d20d, f24ef7e, d56c034 + migration `resultado_publico_de_combate` — `note_combat_result` guarda por impacto o grau e o dano aplicado de cada alvo, com o NOME lido do encontro no banco (o pedido só manda id); `combat_results` devolve a qualquer membro só isso e a fase. A Iniciativa publica depois de aplicar pela revisão ou pelo automático (inclusive o erro, que não grava PV). O histórico de rolagens ("Últimas rolagens") mostra "→ Ogro (acerto): 9", riscado se desfeito. Testado ao vivo em arton-1515 (dados apagados): jogador lê, não publica, e não vê PV.
- Migration `estatisticas_de_combate` + e7c81d1, 54a9d29 — `combat_stats` por dia de jogo e personagem, só rolagens da sessão, desfeitos fora: ataques, acertos, críticos, salvaguardas forçadas e falhas, dano aplicado, PV realmente perdidos, temporários consumidos e excesso. Painel "Combate aplicado" na aba Ranking (todas as sessões) e Pessoas (uma sessão), conferido a 320 px. A conta do diário (`summarize`/`diary_summary`/`summarizeRolls`) não mudou.

- 72bb706 — dano de vários tipos no automático (`mixedDamage`), conferido na AON (Rules 2301, 2309, 2312): imunidade, fraqueza e resistência nessa ordem; cada fraqueza e cada resistência do alvo vale uma vez por efeito (a maior, quando várias casam com o mesmo tipo); resistência de categoria contra vários tipos vale contra o tipo que mais reduz. Só no acerto comum e nos projéteis: dobrar e reduzir à metade valem para o total (AON 2301), e a partilha por tipo com arredondamento não está escrita, então crítico e salvaguarda com tipos mistos vão para a revisão.
- 70c384f — o Golpe com dano extra manda o tipo de cada parcela (`strikePartTypes`, mesmas junções de `fitParts`); precisão herda o tipo da arma (AON 2301). Golpe com Ataque Furtivo vira tipo único (entra na revisão e no automático); Golpe com runa de fogo entra no automático e, se recusado (crítico), não aparece em "Conferir": o mestre aplica pelo dano manual.

- Migration `pendencias_de_combate` + 949554e, 4c75e7f — `combat_pending` (só GM) devolve as rolagens do combate em andamento sem aplicação nem resultado público; a Iniciativa as junta à lista "Conferir" sem a janela de 10 minutos, inclusive depois de recarregar e em outro aparelho do mestre. Só revisão: o automático continua olhando apenas `onRollArrival`. Testado com rollback e ao vivo em arton-1515 (rolagem de uma hora atrás reaparece; dados apagados).

- Migration `bloqueio_de_combate` + 25fa4ea, bb2193a, 8daa2f1 — Bloqueio com Escudo decidido por quem defende: `combat_blocks` (chave da proposta + alvo), `request_combat_block` (só GM, só alvo PC com ficha), `combat_block_requests` (dono da ficha ou GM), `answer_combat_block` (primeira resposta vale; aviso `block` no canal `combat`, sem número). A ficha mostra "Bloquear / Receber" (`RequestedBlocks`); o automático pede quando o personagem tem escudo erguido, reação livre e o golpe físico acerta, e aplica com `blockFrom` (Dureza, escudo, reação gasta, Quick Shield Block primeiro) ou cheio. Monstro com escudo continua na revisão do mestre. Testado com rollback, ao vivo (jogador bloqueia, resposta posterior do mestre não muda) e em `check-combat`.
- Migration `bloqueio_contra_monstro` + commits seguintes — o ataque de monstro (privado, fora de `rolls`) também pergunta: no diálogo de dano, "Perguntar ao jogador" cria o pedido com o título do golpe e a ficha do defensor (`request_combat_block` de 7 argumentos, só GM, só ficha com dono); a ficha mostra Bloquear/Receber e o diálogo adota a primeira resposta. O mestre continua podendo decidir ali mesmo. Sem a FK, pedidos com mais de um dia são apagados no próximo pedido. Testado com rollback e ao vivo; a tela do diálogo não foi conferida no navegador.

- 2d86e107, 07b9a4c7 — ataque de monstro aplicado vai ao feed (decisão do usuário: o bônus pode aparecer): `monsterFeedRoll` leva bônus, d20, dados reais, tipo e a linha "→ alvo (grau): dano". Sem `targeting` nem `slug`, para não virar ação de combate nem contar para personagem. A aplicação passou a ser transacional (`applyTransactional` com a chave = id da prévia); duplicado e conflito não publicam. Conferido a 320px no feed. Efeito colateral: nas Estatísticas, essas rolagens contam pelo nome do monstro, como as do rolador livre do mapa.

- 6e4983e4 — magia com cura ou PV temporários (Heal, Harm, Lay on Hands) ou da família `perTarget` não oferece alvos de combate: num aliado, o automático pediria a salvaguarda básica e aplicaria a cura como dano. O mestre aplica pela cura/dano manual.

- 5ed6e2ec — nenhuma magia `pending` na matriz (eram 281): 199 `auto`, 816 `assisted`, 859 utilitárias. Família nova `indirect` (fere depois: entrar na área, gatilho, forma, golpe reforçado). Salvaguarda ou ataque dito só no texto fica `auto` apenas se o nome estiver em `TEXT_CHECKED`; os demais lidos estão em `DELAYED`, `COMPLEX` e `NO_DAMAGE`. Conferência pelo texto da AON em `rules_entries`. Shadow Raid (Reflexos ou Vontade à escolha) e Summon Stampede (Arrive e Depart; o dano é do Depart) são `mixed`; Rend Magic segue ataque simples; Chthonian Wrath e Rainbow Fumarole têm o tipo numa tabela; Toxic Cloud e Frozen Fog só ferem quem começa o turno na área.
- 85e7a1ba — a ficha oferece alvos quando o teste só está no texto (Shatter Mind, Inkshot e mais 12): o JSON do cliente leva `textTest`. Force Bolt vira um projétil com um destino.
- 6b163089 — correção de dano a mais: o diálogo ligava por padrão parcelas de Sustentar, da poça, do crítico ou de outra versão (Rend Magic 3d10 + 1d10, Sanguine Mist 6d6 + 2d6, Hydraulic Push 6d6 + 3d6), e o automático aplicaria a soma. `castParts.ts` lista as do lançamento, conferidas na AON para as magias `auto`; também religa a segunda parcela simultânea de mesma fórmula (Ice Storm, Hellfire Plume). Force Rain de 3 ações não pede salvaguarda. Vale para o Spellstrike. Navegador (Brave headless, 320 px, PT e EN, API simulada): alvos, CD, tipo e parcelas conferidos no POST e no sanitizador do servidor.

Limite conhecido: `castParts` cobre as magias `auto`; as `assisted` com várias parcelas seguem a regra geral do diálogo, e o jogador escolhe os chips.

- 407b440f — cadeia (Chain Lightning, Player Core pg. 319): `targeting.chain` com `ids` na ordem dos saltos, nos dois sanitizadores. Antes passava como área comum e feria quem vinha depois de um sucesso crítico. O automático para no primeiro sucesso crítico (Evasion conta) sem esperar os seguintes; a revisão do mestre ordena os cartões pelos saltos e tira os não alcançados do dano e do resultado público. Conferido no Brave a 320 px, PT e EN, com dados simulados. Limite: o pedido de salvaguarda ainda chega à ficha de todos os jogadores da cadeia, inclusive de quem ela pode não alcançar; a resposta deles é ignorada. A distância de 9 m entre saltos é só aviso.

- 32f2de2a — magias e habilidades de monstro (`monsterCast.ts`, `MonsterCastPanel.tsx`): na ficha aberta no cartão da Iniciativa, o mestre escolhe a ação e os alvos; o dano sai numa prévia privada, no diálogo de sempre, e só vai ao feed depois de aplicado (sem CD). Magias pelas regras do catálogo (`spellTargetRule`), com elevação, ações variáveis, projéteis, cadeia e tipo à escolha (Telekinetic Projectile). Habilidades pela prosa: um dano tipado e uma salvaguarda básica só, inclusive tropas por número de ações. Medido em 5.087 criaturas da AON: antes de incluir as tropas, 1.391 de 1.834 habilidades com "DC N basic" eram lidas; com elas, mais 80 de 139. As amostras lidas conferem com o texto. De 226 magias candidatas, 188 montam a ação (no círculo mínimo). Fora, por dano manual: dois tipos de dano (Thunderstrike, Ice Storm), só persistente, tipo à escolha em habilidade, efeito por grau (Fear), cura. Blazing Bolt rola um raio por vez.
- 89b265fb — a salvaguarda contra essas ações é pedida ao dono da ficha (`combat_monster_saves`, migration `20261221234500` aplicada em produção). O jogador vê criatura, ação e bônus, nunca a CD; o mestre pode assumir; a primeira resposta vale; fechar a prévia retira o que ninguém respondeu. Ficha sem dono: o mestre rola.
- Testes: build, lint, check-rolls, check-combat, check-heightening, `check-migrations --combat`; as funções novas também com o papel `service_role`, em transação desfeita. Painel e diálogo no Brave a 320 px, PT e EN, com dados simulados. **Não testado**: o pedido chegando à ficha com duas contas reais, nem essa tela no navegador.

## Fechamento do plano

- 0d0d3cae — banco e servidor (migration `20261221235500`): cadeia pede uma salvaguarda por vez; `reroll_combat_save`; `healed` no resultado público; cobertura, cura e `review` no sanitizador; dano misto também pede salvaguarda ao jogador (antes a condição de parcela única a impedia).
- acb73c78 — Evasion e afins da criatura, lidos da prosa da AON (`saveUpgradesOf`).
- d5eefac8 — ficha: alvos em Heal, Harm, Lay on Hands e afins; energia da Falling Stars; cobertura por alvo e em Reflexos contra área; rerrolagem.
- 0d7a6c76 — Iniciativa: dano de vários tipos com defesa por tipo, `HealTargetsDialog`, parcelas por alvo em áreas sobrepostas, golpes de monstro com dano extra, deadly/fatal e penalidade por ataque múltiplo. Corrige metade de 1, que virava 0, e vitality/void, que ignoravam os traços do alvo.
- bcf7486e — desfazer a primeira gravação de PV, escudo ou reação de um personagem (migration `20261221235700`; era recusado). `check-combat-live.mjs`: mestre e dois jogadores reais.
- 0ff6eb78 — o resultado da rerrolagem fica 5 s na ficha antes de o automático aplicar; diálogo de cura cabe em 320 px.
- 870f10b7 — nome de golpe com itálico da AON (`_greatsword_`) sai limpo na ficha da criatura e no Escalar Monstro.

Testes: build, lint, check-rolls (23.925), check-combat, check-combat-sync, check-combat-live, check-auth, check-economy, check-scaling, check-heightening, check-diary, `check-migrations --combat` antes de cada `db push`. Navegador (Brave, 320 px, sessões reais de mestre e de uma jogadora em arton-1515, dados apagados): pedido, rerrolagem, aplicação automática, cura com desfazer, parcelas por alvo, Heal e Falling Stars na ficha, golpe de monstro com penalidade. Rerrolagem, cura e parcelas também em inglês. O golpe com dano extra de outro tipo foi conferido só pelos testes de regra.

Limites, por decisão: a cura espera o mestre; personagem conta como vivo; a Fortitude de um personagem ferido por Harm é rolada pelo mestre; a emanação do Heartbolt fica à parte; Pontos Heroicos não são contados; encontros criados antes disto não têm a Evasion da criatura (adicione-a de novo); a distância entre saltos da cadeia é só aviso; dano sem tipo canônico vai para a conferência.

O sigilo do encontro inteiro foi resolvido junto com o login obrigatório: ver "Segurança" em [HISTORICO.md](../HISTORICO.md).

- bcb169ee — combate começado antes desta versão não tinha `combatId`, e a ficha não oferecia alvos. A Iniciativa do mestre dá um a ele ao abrir.

## Rolagem à vista da mesa (2026-12-21)

Pedido da mesa: o jogador ataca pela ficha (solta ou no mapa), e nada do monstro sai pronto num formulário privado.

- 688abdb3 — o "antes" do PV vinha do cache do aparelho; vazio, todo dano num personagem já ferido virava conflito e reabria a revisão.
- 8f27712b — alvo no Spellstrike, no Flurry, em perícias e em magias sem dano (nestas duas, só o nome vai à mesa). O veneno simples leva o tipo, e o dano dele se aplica. Sem combate válido, o seletor diz por quê.
- 1e5480ea — com alvo, o cartão mostra o d20, confere o acerto e só então mostra o dano. Espera até 6 s: se o mestre não estiver na Iniciativa, volta ao "Dano se acertar".
- 27dea749 — monstro: o clique rola, publica e aplica. As condições do atacante e a cobertura entram na conta. Salvaguarda e bloqueio esperam o jogador e saem num segundo cartão.

Testes: build, lint, check-rolls, check-combat, check-combat-live, e navegador com contas reais de mestre e jogador (ficha no mapa a 1280 px, ficha solta a 320 px).

Limites: o app não resolve perícia contra CD, ataque mágico sem dano nem salvaguarda não básica; a magia de salvaguarda dentro do Spellstrike, o crítico com vários tipos cujo total não é o dobro exato e o Flurry no mesmo alvo com resistência ou fraqueza ficam em "Conferir".

## Combate resolvido na hora (2026-12-21)

Pedido da mesa: o cartão já diz "Ataque 30 acertou X" ou "errou X", mostra só o dano que vale (com o crítico calculado), rola a salvaguarda de monstro e de personagem, e o mestre usa golpe, magia e habilidade clicando na ficha do monstro.

- c8c81a9b — 71 magias cujo dano de salvaguarda básica só aparece no texto, lidas uma a uma, passam a ser automáticas; 20 com o mesmo desenho ficam com o mestre (dano por alvo, tardio, persistente ou de tipo à escolha).
- 0cb2aab0 — o servidor resolve (migration `20261222010000`): `add_combat_roll` publica a rolagem com o veredito e aplica o dano na mesma transação, sem a Iniciativa aberta. Incapacitation e Mythic Resilience entram no grau.
- 59ab20be — cartão com a frase do resultado, sem a hipótese de crítico; o erro não mostra dano. Magia de um alvo só troca de alvo em vez de somar.
- a1544b7e — `MonsterUseDialog` no lugar dos seletores: a False Hydra não mostrava as magias dela porque só entravam as de dano. O servidor aplicar dano com o mestre editando não descarta mais a edição.

Testes: build, lint, check-rolls, check-combat, check-combat-sync, check-combat-live (mestre e dois jogadores reais, inclusive três golpes simultâneos), check-builder, check-scaling, check-migrations. Navegador com contas reais em arton-1515, sem a Iniciativa aberta (acerto, erro, Fear) e pela ficha da hidra (mordida, Dominate, Inaudible Song, Phantasmal Calamity com desfazer, Figment); ficha a 320 px.

Limites: condições por grau (Amedrontado etc.) são do mestre; a rerrolagem do jogador só existe quando a salvaguarda é pedida a ele (modo manual), porque no automático o dano já caiu (o mestre desfaz); personagem a 0 PV manda a rolagem para "Conferir".

## Interface de combate com alvos

- e912ecb0 — Na Iniciativa, a gravura identifica golpe, magia ou habilidade. O mestre toca para rolar contra um alvo ou marca vários e confere a contagem antes de confirmar. Os saltos mostram a ordem da escolha.
- 5874adcd — A Ficha usa os mesmos cartões e opções de cobertura. Com um alvo único selecionado, “Trocar” abre a lista e “Sem alvo” libera a rolagem. Os efeitos extras mostram uma marca quando ativos. Raios e projéteis mantêm um seletor por disparo.
- 109d25bb — O resultado destaca o grau e o dano recebido por alvo. A bandeja mostra o dano rolado em separado. Duas rolagens recentes dividem o mesmo espaço com um botão para alternar entre elas.

Conferência local com dados simulados no Brave a 320 e 1000 px, nos temas claro e escuro, inclusive com movimento reduzido. Testados o alvo e a cobertura no golpe da Ficha e do monstro, a seleção de dois alvos de uma habilidade e a distinção entre 50 rolados e 25 recebidos. Sem alterações nas regras ou no banco.

### Tokens na escolha do alvo

- 1ecd4c30 — O teste de sigilo da CD ignora id e horário, que podem conter os dígitos da CD por coincidência.
- 58135bf9 — A consulta de alvos inclui a URL do token do encontro ou da ficha. Os testes conferem a resposta para personagem e monstro, inclusive a exclusão do mapa privado.
- e722ba93 — A Ficha e a Iniciativa exibem o token junto do nome, inclusive nas opções por disparo. Sem imagem ou em caso de erro, aparece a inicial. O recorte é central e não usa substituições exclusivas do mapa.

Verificados no Brave a 320 px com imagens locais e uma URL inválida. Build, lint, check-combat e check-rolls passaram.

### Efeitos do golpe e retratos do tabuleiro

- bb7d33da — O alvo com flecha identifica a precisão da ficha ou da arma, o frasco identifica o veneno e a espada marca o crítico. O resumo de dano inclui o veneno simples ativo. Os ajustes manuais ficam recolhidos com os valores visíveis.
- d8130436 — A consulta busca os enquadramentos dos mapas disponíveis ao usuário. Só o monstro usa imagem substituta do mapa. Os testes conferem que campos extras do enquadramento ficam de fora.
- 37fdadfb — A Ficha e a Iniciativa usam o recorte do tabuleiro e cartões mais largos. A consulta da Ficha pede dados sem cache HTTP.

No Brave local com imagens do encontro da captura, os seis personagens e quatro monstros carregaram. A ausência simultânea dos dez retratos na captura original não foi reproduzida. Testados a troca de alvo, precisão, veneno e ajustes da Gloom Blade, inclusive em 320 px. Build, lint, check-combat e check-rolls passaram.

### Magias de ação variável e raios

- 1b5b8c1d — A seleção incompleta fazia o Blazing Bolt sair livre com o nome do alvo na legenda. Agora cada alvo distinto recebe um raio, na ordem marcada. Com duas ações no rank 2, um alvo recebe um ataque de 4d6 e dois alvos recebem um ataque de 4d6 cada. Sem alvos, o jogador escolhe a quantidade da rolagem livre. Fonte [Player Core p. 318](https://2e.aonprd.com/Spells.aspx?ID=1450).
- 6caf2e89 — Cartões animados antecipam o custo e a fórmula por opção. A prévia da magia reúne ataque ou defesa, efeitos e gasto. Os ajustes manuais são compartilhados com o Golpe e ficam recolhidos.

Conferido no Brave a 320 px e no desktop, temas claro e escuro e movimento reduzido. Testados os envios com zero, um, dois e três destinos. No teste com contas reais em arton-1515, conferidos o grau e os PV com um e dois alvos e a limpeza dos dados. Build, lint, check-combat, check-combat-sync, check-economy e check-rolls passaram.

### Magias e habilidades de monstro pela Iniciativa

- O cartão mostra o d20 da salvaguarda de cada personagem e os dados de dano. Antes só o resultado aparecia.
- O texto de cada grau de sucesso define dano, condições, persistente e prazo. O Wind Strike rola o Golpe com 4d8 a mais e depois a salvaguarda da área. Antes o app só lia salvaguarda básica.
- Condições entram sozinhas, vencem no turno certo e voltam no desfazer.
- Magia sem dano aplica a condição (Dominate, Paralyze) ou mostra o que o alvo deve fazer (Command). Tangle Vine rola ataque contra a CA.

Leitura conferida com as fichas da AON: 724 de 854 tabelas de grau e 1.508 de 3.557 habilidades em prosa. O resto são aflições, efeitos sem condição ou texto ambíguo, que ficam com o mestre.

Conferido no Brave com Cloud Giant, Jah-Tohl, Bone Prophet, Arbiter, Goblin Pyro e Skeletal Mage.

- O d20 e o bônus da salvaguarda do monstro aparecem no cartão, também quando o jogador conjura nele.
- Magia elevada usa o efeito do círculo da ficha: Sleep de 4º derruba e dura 1 rodada ou 1 minuto, Tangle Vine de 4º dura 1 minuto. Phantasmal Killer, Massacre, Enervation, Divine Immolation, Divine Decree, Crisis of Faith e outras não somavam o dano da elevação; o conserto no `spell-scaling.js` vale também para a Ficha.
- O sopro de dragão pergunta o modo (ácido ou gás, tipo de dano) e resolve cada um.
- Volcanic Eruption somava ao dano os 50 pontos que quebram a rocha.
- As magias já guardadas em português foram relidas com `refresh-spell-scaling.mjs`, sem nova tradução. Cada aparelho descarta uma vez as que tinham elevação não lida e as busca de novo.

Commits: `98f6cdef` (dano elevado), `6ad57570` (Volcanic Eruption e Crisis of Faith), `e19bf50e` (renovação das magias guardadas), `6309fee0` (d20 e condições no cartão), `1ad07bcf` (Iniciativa).

Pendente: a Force Rain de 3 ações continua com a elevação só em texto, e o Shield (Archetype) em português diverge do inglês e não foi renovado.

## Personagem a 0 PV e diálogos no visual novo

- `577340ca`: magia ou golpe de monstro em personagem a 0 PV rola a salvaguarda, compara e mostra o resultado, em vez de abrir a conferência. O valor de Morrendo (1, ou 2 no crítico, mais Ferido para quem cai; +1 ou +2 para quem já está Morrendo) vem num botão no aviso do resultado. Antes, o aviso de quem caía era trocado pelo do dano e se perdia.
- `e2b123ca`: diálogo de dano com faixa gravada, fólios, retratos e botões de escolha. Com rolagem, dano e resolução ficam em "Ajustar". A rolagem de monstro que o app não resolve diz o motivo.
- `7791890f`: "Curar ou ferir" no mesmo visual.

Conferido no Brave com o Lich usando Frostbite no Loki a 0 PV, sem gravar na mesa; `check-combat`, `check-combat-live` e `check-rolls` passaram.

Pendente: contra CA e Reflexos, personagem a 0 PV sem Morrendo nem Inconsciente marcado segue para a conferência (faltaria o −4). A fraqueza a contusão da falha crítica do Frostbite é aplicada à mão.

## Menos conferência: resolver, mostrar e aplicar

Pedido do usuário: a plataforma deve controlar menos e agilizar o jogo.

- `669516f5`: `combat_apply_core` aceita `conditions`, para a cura tirar o Morrendo e subir o Ferido na mesma transação. Migration já aplicada em produção.
- `53cd65ed`: o Heal se resolve sozinho (cura os vivos, fere o morto-vivo com Fortitude, ignora construto). Tipo de dano desconhecido entra como `untyped`, que era o que parava a Miranda. Ocultado e escondido rolam o teste simples. Os dois Golpes do Flurry somam antes da resistência. Crítico contra imune vira acerto, e monstro com escudo não para a rolagem.

Conferido com `check-combat`, `check-rolls` e `check-combat-live` (contas reais, com desfazer da cura).

Seguem na conferência: personagem com CA ou bônus desconhecido, jogador que derruba outro personagem a 0 PV, Spellstrike com magia de salvaguarda que acerta e Falling Stars. Bloqueio com Escudo segue decisão do jogador.

Pendente: magia de jogador sem dano (Fear, Enfeeble) só mostra o grau; o Blind-Fight não conta no teste simples.
