# Correções do Criador e evolução até o nível 20

**Plano aprovado para implementação.** A referência inicial é o commit `f30ca6f`, com 509 verificações do Criador aprovadas. Repita a medição no início da onda 0.

Este plano complementa o [roadmap](ROADMAP.md) e o [progresso](PROGRESSO.md). F3–F8 já têm implementações. Reproduza as lacunas no código atual antes de alterar cada fluxo. Preserve os casos que já passam como regressões. Mantenha abertas as conferências externas e com usuários até obter evidência própria.

## Coordenação e sequência

Após aprovação, limite a execução a três trabalhadores concorrentes e um coordenador, incluindo revisores no limite. Astra 6.3 planeja e faz a revisão final após todos os lotes, inclusive P3. Distribua a implementação e os testes entre trabalhadores 6.2 Sol em paralelo. Astra 6.2 revisa cada lote integrado, inclusive correções posteriores. Registre o modelo efetivamente usado em cada etapa. Se faltar o revisor designado, mantenha o aceite correspondente pendente.

| Onda | Lotes em paralelo por responsável Sol | Condição para integrar |
| --- | --- | --- |
| 0 | A reproduz progressão, B levanta magia, C registra jornadas e inventaria cobertura P3 | Casos mínimos com resultado esperado independente, fontes e contratos abaixo |
| 1 · P0 | A histórico, B regras de magia, C navegação e contagens | Casos de nível, fonte e destino passam individualmente e juntos |
| 2 · P0 | A persistência e publicação, B edição de magia, C revisão e checklist | Reabrir e aplicar produz os mesmos valores e avisos na Ficha |
| 3 · P1 | A evolução e trocas, B companheiros, C entrada e modo livre | Alterar uma escolha inicial e desfazer preserva as escolhas dependentes |
| 4 · P2 | A atributos, perícias e talentos, B equipamento, C glossário e orientação contextual | Criação guiada e edição direta completas nos dois idiomas |
| 5 · P3 | A classes e subclasses, B arquétipos e variantes, C companheiros especiais e legado | Matriz completa, com testes de integração cruzados |
| 6 | A paridade e autorização, B regressões de consumo, C jornadas acessíveis | Revisão 6.2 do conjunto integrado e revisão final independente 6.3 |

Cada célula de trabalho de um responsável é um lote. Antecipe pesquisa, dados de teste e componentes isolados quando os contratos estiverem definidos. Só avance consumidores de uma regra após a revisão da dependência. Em cada onda, A integra arquivos compartilhados por vez, recebe de B e C funções puras, casos em arquivos separados e a lista das conexões necessárias. A concentra mudanças em tipos compartilhados, compile.ts, export.ts, sanitizadores, registro no check-builder e geração do pacote de servidor. C controla BuilderMode.tsx, tabs.ts e a moldura. B controla engine/spells.ts e a seção Magias. Combine antes qualquer transferência, especialmente quando um arquétipo ou classe alterar magia. Nunca edite o pacote gerado à mão. Confira o diff de terceiros antes de integrar e separe commits por mudança que compila sozinha.

## Contratos entre as frentes

- Identifique uma escolha por chave de vaga estável do motor, nível, origem e ID oficial tipo:aon_id. Preserve o qualificador de arquétipo e IDs caseiros. Use nomes traduzidos só na apresentação. Carregue o catálogo igualmente no cliente e no servidor via needsOf, featListPaths e locate.
- Calcule a situação de cada escolha na etapa em que vale. Diferencie concessão, seleção, requisito ausente, dado desconhecido, escolha órfã e exceção do GM. Guarde o vínculo com a origem e o destino de edição. Evite ciclos entre compilação e avaliação de requisitos. Teste a independência da ordem das chaves JSON.
- Derive pendências, avisos e progresso da mesma lista de decisões aplicáveis. Cada registro precisa de identidade, nível, seção, alvo, causa legível e ação de correção. Conte por vaga obrigatória em aberto. Separe alertas, opções facultativas e planejamento futuro. Trate catálogo ainda carregando como estado transitório.
- Separe por fonte de conjuração o acesso, a tradição, o atributo, a modalidade, o rank aprendido, as concessões, a capacidade, a preparação e os recursos de uso. Distinga a identidade da magia da ocorrência preparada e da vaga usada. Preserve no retrato os vínculos necessários ao consumo conforme o [contrato da Ficha](CONTRATO-FICHA.md).
- Persista apenas decisões necessárias em BuildState via useBuild().update. Para formato novo, suba schema, migre cliente e servidor, teste dados antigos, entradas inválidas e idempotência. Preserve ajustes, referências livres, conflitos 409 e isolamento por mesa. Compile BuildInfo pelo exportador único. Trate dados de sessão na Ficha separadamente do rascunho.

## P0 — Integridade das escolhas e do retrato

**1A — Histórico.** Em prereqs.ts e feats.ts, reconstrua o contexto até o nível de aquisição, incluindo atributos, proficiências, escolhas, concessões, dedicação e exceções. Verifique a ordem permitida no mesmo nível. Exclua a própria concessão da prova do requisito. Teste requisito obtido antes, no mesmo nível, depois e removido. Aumentar o nível não pode apagar uma irregularidade passada. Recalcule só o necessário e compare o tempo de edição no nível 20 com a linha de base.

**1B — Magia.** Levante tabelas e exceções por classe. Separe repertório espontâneo, grimório, familiar e acesso à lista inteira. Diferencie escolha inicial, ganho de nível, aprendizado adicional, magia concedida e troca. Calcule truques, vagas comuns e restritas, currículo por escola, assinaturas, Fonte Divina, foco e inatas. Cubra escola sem currículo, patronos de tradições distintas, fontes simultâneas e progressão de arquétipo com Breadth. Teste cada transição de rank, limites, duplicação e redução de nível. Preserve escolhas incompatíveis com aviso.

**1C — Navegação.** Unifique passos aplicáveis, indicador, anterior, próximo, links, retorno e retomada por URL. Resolva passo que deixou de existir. Direcione cada pendência ao controle correto, expandindo nível, dando foco e preservando o guiado. Confira divindade, primeira dedicação livre, personagem sem magia, opção condicional e última etapa. Mantenha Ações e Resumo opcionais. Ao mudar a avaliação pelo estado final e a exclusão de Companheiros do guiado, atualize as duas regras no AGENTS.md do módulo no mesmo lote. Inclua Companheiros no guiado apenas quando a origem exigir uma decisão. Uma dependência obrigatória de companheiro deve ter caminho pela decisão que a concedeu.

**2A — Publicação.** Teste a cadeia salvar, ler, compilar no servidor, visualizar, aplicar com confirmação, abrir Ficha, gastar, descansar e reaplicar. Confira assinatura em ranks permitidos, preparação repetida, currículo restrito e Fonte Divina separada dos espaços comuns. Valide atributo, CD, ataque e consumo por origem, inclusive magia homônima em fontes distintas. Confira recursos gastos, notas, token, slug estável, importação Pathbuilder e compatibilidade com fichas antigas. Compare também Iniciativa e ações.

**2B — Editor de magia.** Exiba por fonte o que pode aprender, o que conhece, o que prepara e o saldo por rank. Explique concessões, aumentos, assinatura, opções restritas e o motivo de cada aviso. Permita trocar, remover, repetir preparação quando permitido e corrigir excessos. Teste troca de escola, patrono, tradição e dedicação com retorno à configuração original.

**2C — Revisão.** Use CharacterSummary na revisão e na confirmação. Agrupe pendências por nível e seção, diferencie avisos e ajustes manuais, mostre diferenças para a ficha publicada e ofereça retorno ao ponto de revisão. Confira que corrigir uma decisão atualiza imediatamente todas as contagens e que nenhuma ação de prévia publica.

**Integração da onda 2.** Antes de distribuir o trabalho, congele exemplos de entrada e saída para as três frentes. A testa a publicação com rascunhos de teste, B testa as interações do editor e C verifica a revisão com os mesmos dados. Após integrar 2A, 2B e 2C, reproduza os casos abaixo pela interface, desde a escolha até reabrir e usar a ficha. O Astra 6.2 confere essa jornada antes de liberar a onda 3.

### Casos obrigatórios de P0

- Fighter com Battle Medicine no 2º nível e treinamento em Medicina só no 3º. Preserve o aviso no 2º, depois antecipe o treinamento e confira a remoção.
- Bardo do 1º ao 3º nível. Compare repertório, vagas e assinaturas por conjurador e rank. Diferencie assinatura ausente (compatibilidade de Thalos) de lista explicitamente vazia. Verifique troca, gasto, reaplicação e reimportação.
- Clérigo de Calistria. Confira opções da divindade e da fonte na AON. Preserve o bloco canônico `Cleric Font` e a identidade de `slotKey` por nome e índice do conjurador. Teste Woyd antes e depois de reaplicar com gastos.
- Witch com The Resentment. Confira tradição, familiar, concessões e preparação ao trocar e restaurar o patrono. Wizard com e sem currículo. Confira grimório, preparação comum e restrita, incluindo uma magia inelegível.
- Confira os destinos de magias inatas, tradição inata, tradição de arquétipo e potência de perícia da ABP. Quatro grupos com 4, 3, 2 e 5 vagas em aberto devem indicar 14 escolhas. Mantenha o aviso ao publicar com pendências e preserve a publicação por decisão explícita.

Consulte [criação](https://2e.aonprd.com/Rules.aspx?ID=2027), [evolução](https://2e.aonprd.com/Rules.aspx?ID=2065), [retreino](https://2e.aonprd.com/Rules.aspx?ID=2447), [Battle Medicine](https://2e.aonprd.com/Feats.aspx?ID=5125), [Bardo](https://2e.aonprd.com/Classes.aspx?ID=32), [Clérigo](https://2e.aonprd.com/Classes.aspx?ID=33), [The Resentment](https://2e.aonprd.com/Patrons.aspx?ID=14), [Bruxa](https://2e.aonprd.com/Classes.aspx?ID=38) e [Mago](https://2e.aonprd.com/Classes.aspx?ID=39).

## P1 — Criar, evoluir e corrigir

**3A — Assistente de evolução.** Use BuildState.xp existente no rascunho e publique pelo apply, sem criar estado de sessão. Separe XP e marcos, respeite limiar configurado e excedente, evite debitar XP duas vezes. Teste abaixo, no limite, acima, múltiplos níveis e teto 20. Em marcos, permita avanço explícito sem débito. Compare compilações por levelDiff, mostre ganhos automáticos, novas decisões e consequências antes de confirmar o rascunho. Percorra níveis intermediários. Cancelar, recarregar e retomar não devem duplicar benefícios. Diferencie correção histórica, troca concedida no avanço e retreino com nível de vigência, restrições e intervenção do GM. Teste redução, reavanço e desfazer com dependências posteriores.

**3B — Dependências.** Ligue concessão de animal ou familiar à configuração, habilidades, progressão e origem. Reutilize CompanionStatBlock e confira números na Ficha. Troque ou remova a origem, exiba os impactos, suspenda efeitos sem origem e permita recuperar dados. Teste familiar de conjurador, múltiplas concessões e companheiro facultativo.

**3C — Entrada.** Ofereça criação por conceito ou escolha direta, compare classes por papel, atributo-chave, complexidade das decisões e magia com justificativas. Permita pular sugestões, voltar e alternar guiado e livre no mesmo rascunho. Sugestões exigem escolha explícita. Teste início vazio, personagem experiente, retomada e troca de classe sem perda silenciosa.

## P2 — Ajuda durante as decisões

**4A.** Mostre origens e saldo de aumentos e falhas, alternativas de ancestralidade, graduações e limites de perícias, Saber, idiomas concedidos e extras. Teste alteração de Inteligência, concessão duplicada, aumento parcial e opções substitutas. Em talentos, mostre nível, tipo de vaga, requisitos satisfeitos e faltantes, acesso, raridade e filtros reversíveis. Preserve a possibilidade de exceção avisada.

**4B.** Mostre orçamento, custo, carga, mãos, treinamento, munição, armadura e runas. Ofereça kits com composição, quantidades, preço verificável e prévia editável. Distinga kits publicados de sugestões. Teste compra avulsa equivalente, repetição, remoção, saldo negativo, item sem preço, melhoria de runa e efeito na Ficha.

**4C.** Integre glossário contextual por ID com TermLink, TraitBadge, RuleDialog e Breakdown. Explique termos na primeira decisão relevante, inclusive na magia. Preserve posição, busca e foco ao voltar. A checklist deve reagir a classe, nível, variante e conteúdo da mesa. Confira navegação por teclado, leitor de tela, toque e ausência de dependência de hover.

## P3 — Cobertura verificável

O recorte local 2026.12.5 contém 51 entradas de classe, 29 nomes e 22 entradas superadas. Das 556 referências de progressão das 29 vigentes, 258 resolvem localmente, 11 não têm ID e 287 têm ID ausente do recorte. Reconcilie primeiro com o catálogo publicado e a AON. Separe falhas do recorte de lacunas reais. Identifique subclasses pelas decisões e fontes de cada classe, sem contar tipos de opção como subclasses.

1. Congele uma relação versionada dos IDs esperados e compare com o catálogo. Abra uma linha por classe, subclasse e nível de 1 a 20. Registre fonte, escolhas, proficiências, efeitos automáticos, recursos, magia, exportação, resultado observado e teste. Cubra ramos alternativos em personagens separados. Compare avanço incremental com criação direta no mesmo nível.
2. Cruze cada dedicação e arquétipo de classe com entrada, bloqueio de nova dedicação, exceções, substituições e progressão. Execute cada variante oferecida por MesaRules isoladamente e em combinações que alterem a mesma vaga ou cálculo. Inclua Arquétipo Livre, bônus automáticos e regras míticas quando aplicáveis. Teste catálogo permitido, vetado e sem restrição.
3. Confira legado compatível, sucessor Remaster, homônimos e referências antigas. Para eidolon e construto, abra linhas próprias por tipo, progressão, vínculo, ações, recursos compartilhados ou independentes, melhorias e publicação. Compare Criador, Ficha e Iniciativa em cada mudança relevante.
4. Classifique cada célula como verificada, divergente, pendente ou inaplicável com motivo. Informe totais por categoria e IDs faltantes, indevidos e duplicados. Um aviso de efeito não calculado mantém a lacuna explícita. Não declare cobertura completa com casos pendentes.

**Fechamento de P3.** Cada divergência gera um caso reproduzível, com responsável, correção e nova revisão. Bloqueie o aceite com qualquer divergência ou pendência de escopo aberta. Quando a regra atribuir uma decisão ao mestre, marque como verificada somente após testar a orientação, o registro da decisão e seu efeito nas etapas seguintes. Uma automação ausente continua pendente mesmo que o aplicativo já exiba um aviso. Exija fonte e justificativa para marcar uma combinação como inaplicável.

## Fontes e evidências de aceite

Siga [Fontes de dados](FONTES-DE-DADOS.md#como-conferir-o-escopo-de-uma-entrega) antes de implementar cada regra. Comece pelos índices da AON de [regras](https://2e.aonprd.com/Rules.aspx), [classes](https://2e.aonprd.com/Classes.aspx), [talentos](https://2e.aonprd.com/Feats.aspx), [arquétipos](https://2e.aonprd.com/Archetypes.aspx), [magias](https://2e.aonprd.com/Spells.aspx) e [equipamento](https://2e.aonprd.com/Equipment.aspx). Percorra suplementos e páginas vinculadas. Registre URL específica, ID, livro, página, edição, tabela e exceções junto ao caso. Use Foundry fixado só como complemento. Não consulte a rede durante a edição.

Para cada lote, anexe ao registro de revisão o cenário mínimo, esperado com fonte, observado antes e depois, arquivos, comandos e saídas, capturas quando houver UI, riscos e parecer com responsável. O revisor 6.2 reproduz os casos positivos, negativos e de fronteira, registra gravidade e localização dos achados e repete os testes após correção. Não aceite regressão de dados, permissões ou paridade. Não esconda falhas atualizando a lista de diferenças conhecidas.

- Regere o motor com `node scripts/build-engine.mjs` quando mudar. Rode `npm run build`, confira chunks, rode `npm run lint` e `node scripts/check-builder.mjs`. Confira M1 e M2, os dez personagens e a compilação de servidor. Aplique o [plano de testes](PLANO-DE-TESTES.md) e os scripts de área, inclusive check-rolls, check-heightening, check-economy, check-auth e check-migrations conforme o escopo.
- Exercite PT e EN, temas claro e escuro, iframe de 320 px, tablet e desktop. Registre criação, edição, conflito entre aparelhos, retomada, evolução, cancelamento e publicação. Use ambiente local sem Supabase para UI. O .env aponta para produção. Testes persistentes só em arton-1515 com slugs teste-*, limpeza e confirmação de ausência de resíduos. Confira proprietário, GM, membro leitor e outra mesa.
- Ao fim de tudo, Astra 6.3 compara a auditoria original com os lotes e a matriz, inspeciona o diff acumulado, repete jornadas completas e confere evidências dos revisores. Devolva achados ao responsável, passe novamente pelo 6.2 e repita a revisão final. Registre escopo comprovado e pendências externas. Separe aceite técnico, aceite com usuários e autorização para push. Antes de um push solicitado, documente todos os hashes em PROGRESSO.md.
