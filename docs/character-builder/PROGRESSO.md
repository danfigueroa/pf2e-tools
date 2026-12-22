# Progresso do Criador de Personagem

## Escolhas que sumiam na ficha publicada

- Psi cantrips: o filtro de foco os descartava por não terem o traço Focus. Voltam os cinco do Thalos e os dois do arquétipo do Loki, com CD própria (`5092313d`).
- A perícia do Assurance concedido vai para a Ficha (`308acabf`, Nathaniel).
- Os "Advanced …" de arquétipo multiclasse pedem o talento de classe, até metade do nível (`961f1811`). Faltava em Brukuthur, Ceros e Miranda.
- Talentos que só o texto da subclasse concede: metodologias, musa Warrior, doutrinas, ordens druídicas legadas, mistérios Ash e Time e Sparkling Targe legado (`4915dfac`).
- As oito fichas afetadas foram aplicadas na mesa em 2026-12-22, a pedido do usuário, pelo caminho do "Aplicar na mesa" e com o dono de sempre. Os "Advanced" receberam o talento do export antigo: Slam Down e Quick Reversal (Brukuthur), Snowdrift Spell (Ceros) e Searing Restoration (Miranda). O `check-published-sheets` não aponta diferença nem escolha em aberto.
- Deadly Simplicity do Warpriest depende da arma favorecida e ainda não é concedido sozinho.

## Retratos de magias

- `e186c14d` usa os retratos da Ficha nas opções, na prévia e nas escolhas do Criador, incluindo grimório, preparação, repertório e foco. A imagem acompanha o nome canônico mesmo quando o título está traduzido.

## Auditoria de regras, achados 1–9

- A trilha de níveis e o contador de Perícias mostram o aumento de perícia de cada nível, e o contador leva à vaga aberta (`83e9540`). Era o caso do personagem de 11º que não achava o aumento.
- O avanço de nível separa as decisões novas das pendências que já existiam (`55f9d81`).
- Os aumentos de perícia oferecem os Saberes do personagem e um Saber novo (`4044caf`).
- Os treinos de INT seguem a ordem dos níveis. O Criador trava só o que já estava treinado (`5d0aa89`).
- A Ficha reconhece o personagem mítico pelo chamado e exporta o chamado só a partir do nível em que é adquirido (`ff1522b`).
- O *Rewrite Fate* aparece depois do resultado e não vale na Percepção (`dad0c50`).
- Os 15 chamados míticos dão o ✦ nas ações que cada um autoriza, e a iniciativa por perícia fica livre com *Prescience* (`ca6c502`).
- O *Arc of Destruction* abre o Golpe de volta e o *We've Met Before* guarda o Saber por 24 h, os dois sem cobrar o ponto de novo (`e7a7929`).
- A Nova sessão repõe os Pontos Míticos e o Novo dia renova só os usos diários (`0eeb29a`).
- O *Blazing Bolt* deixa escolher de 1 até o máximo de raios (`9697ae2`).

## Auditoria de regras, achados 10–16

- O punho do monge sai em d6 do Criador até a Ficha, e *Sneak Attack* e *Precision* valem também no desarmado (`f7dc305`).
- As magias inatas usam o grau de conjuração da classe quando ele é maior (`93978c9`).
- O *Awakened Animal* pede o tamanho e aplica os PV correspondentes (`66f7177`).
- O *Reborn Soul* tem dois Saberes e aumentos restritos a eles no 3º, 7º e 15º (`e596177`), e a importação os preenche (`3674b63`). A mesa decidiu por um aumento automático para cada Saber, como dois *Additional Lore* (`7917a27`; ver [REGRAS-CONSULTADAS.md](REGRAS-CONSULTADAS.md), `e921e61`).
- O Volume conta dez itens leves como 1 e ignora a sobra (`bbfb8f4`). Os limites dependem do tamanho e dos aumentos de capacidade (`4a25a3c`).
- Os achados estão documentados em [AUDITORIA-FICHA-E-EVOLUCAO.md](AUDITORIA-FICHA-E-EVOLUCAO.md) (`c26a77c`).

## Identidade visual das abas

- Os brasões entram em sequência ao mudar de aba e respondem ao toque e ao foco. A preferência de movimento reduzido desliga os efeitos (`3ff472b`).
- Atributos identifica os aumentos por símbolo (`4201cfc`). Perícias destaca os treinos (`2a84269`) e Resumo usa os mesmos símbolos para facilitar a leitura das defesas e dos atributos (`6d2927c`).
- Talentos diferencia tipos de vaga e concessões automáticas (`2992f75`). Ações reúne cartões por grupo e alinha os custos à direita (`7980923`).
- Magias mostra a ocupação por rank e os pontos de foco (`12218d8`). Equipamento anima os medidores e permite quebrar os valores em mais de uma linha no celular (`1fdee19`).

## Detalhes e Companheiros

- Em Detalhes, o brasão animado reúne retrato, nome e nível. O cabeçalho recolhe os atributos para abrir espaço para a identidade e a história (`77bed72`).
- A história usa uma área de escrita em pergaminho ligada às Anotações da Ficha. Se a leitura falhar, a tela avisa o jogador (`6932304`).
- O painel de ajustes manuais exibe a quantidade de ajustes ativos mesmo recolhido (`7fb15ed`).
- Os cartões de animal e familiar criam o companheiro com o tipo escolhido, evitando uma troca de tipo após a criação (`776a8bc`).

## Atualização visual e criação guiada

- O grimório animado identifica as etapas e os cartões compartilham estados de interação (`87aaa87`). A busca reúne personagens por nome, classe ou jogador. Novos rascunhos abrem em Origem para evitar repetir nome e nível (`0123d6c`). A importação ganhou cabeçalho ilustrado (`c97c001`).
- A navegação preserva a etapa na URL e adapta o percurso ao acesso a magias (`ca65104`). O painel destaca mudanças nos valores e pode ser recolhido no celular (`46d9f95`). A lista de pendências mostra quatro escolhas de início para dar espaço aos avisos (`11de5bf`).
- O catálogo identifica opções por ícones (`55aab1c`). Regras e conteúdo da mesa usam a mesma identidade visual (`fc6b647`). Os cartões agrupam atributos, perícias e ações (`33981cb`), recursos mágicos e companheiros (`2605d87`), equipamentos, itens e runas (`584f212`).
- O resumo destaca atributos e proficiências (`d01322d`). A subida de nível e a confirmação da publicação ganharam animações com suporte a movimento reduzido (`93c4704`).

## F0 — Decisões e preparação concluídas

- **0.1 e 0.5 concluídas em `01c64ee`.** D1 aprovada em 2026-11-24. O sistema PF2e do Foundry complementa a mecânica e a progressão, com dados de licença compatível em um commit fixo. O catálogo e as descrições vêm da AON. O guia do módulo e seu link no guia da raiz foram criados.
- **0.4 concluída em `9b689b4`.** A fonte complementar foi fixada na release `pf2e-8.7.1` e no SHA completo em [FONTES-DE-DADOS.md](FONTES-DE-DADOS.md). A cobertura das classes será validada na F1.
- **0.2 concluída em `ff7a255`.** D2 e D3 aprovadas em 2026-11-24. Conteúdo caseiro fica para a F9 e as relíquias permanecem no catálogo atual da Ficha. Rascunhos são por mesa e a cópia entre mesas fica para a F9.
- **D4 aprovada em 2026-11-24.** Na F8, o GM poderá criar um personagem e atribuí-lo a um jogador da mesma mesa.
- **D5 aprovada em 2026-11-24.** Exportação em PDF fica fora do escopo. O backup opcional em JSON segue previsto na F7.
- **D6 aprovada em 2026-11-24.** Acima do nível 1, a tabela Character Wealth do GM Core será exibida como referência. O Criador avisa sobre divergências e permite seguir com o valor escolhido.
- **D7 aprovada em 2026-11-24.** A ficha publicada muda após revisar e confirmar **Aplicar na mesa**, durante e fora de sessão. As escolhas são salvas no rascunho ao editar.
- **D8 aprovada em 2026-11-24.** Stamina, Dual Class e Gradual Boosts ficam para a F9 sob pedido de uma mesa.
- **D9 aprovada em 2026-11-24.** `danfigueroa` será a conta administradora inicial da base. A conta foi conferida em consulta somente leitura. A semente entra na F1.
- **0.3 concluída em `6794e1d`.** Casa do Gordo Online e Arton 1515 confirmaram Free Archetype, Mítico, Ancestral Paragon e todos os livros Remaster da carga inicial em 2026-11-24. Livros legados e livros importados depois dependem de liberação do GM. Veja a tabela de sementes em [MODELO-DE-DADOS.md](MODELO-DE-DADOS.md#3-mesa_rulesrules).
- **0.6 concluída em `9fcaaaf`.** A regra global 7 agora registra os pares de validação de `sanitizeBuildState`, `MesaRules` e slug do build para a F2.
- **0.7 concluída em `f5c3f18`.** O export real do Pathbuilder foi preservado em `scripts/rules-data/samples/pathbuilder-inventory-formula.json`. O [contrato da ficha](CONTRATO-FICHA.md#4-equipamento) registra a posição do ID do contêiner e a forma dos grupos de fórmulas.
- **Verificação.** `npm run build`, `npm run lint` e `git diff --check` passaram. O Vite emitiu o aviso de tamanho de bundles.
- **Ajuste proposto para a F7.** Explicitar a leitura do catálogo local na publicação do Criador e a propagação do slug estável aos consumidores do estado da mesa.

## F1 — Base de regras no banco em andamento

- **1.1 concluída em `a0bc4a0`.** Migration local criada e validada em `BEGIN…ROLLBACK`. `pg_database_size` retornou 26.523.315 bytes (25 MiB). A estimativa preliminar é ~40 MB de dados brutos, antes dos índices e da mecânica do Foundry. A projeção final depende da amostra normalizada.
- **1.2 concluída em `c5c5d6a`.** A leitura usa `search_after` e `id.keyword`, com uma requisição por vez e intervalo entre consultas. Verifiquei duas páginas de livros e duas de talentos do Player Core na AON, além de uma falha HTTP simulada com retentativa no mesmo cursor.
- **Verificação.** Build, lint, checagem de whitespace e validação da migration passaram. Os dez exports do elenco cobrem nove classes, e a análise e o roadmap já refletem a contagem.
- **1.3 e 1.4 concluídas em `41199c5`.** A identidade é `tipo:aon_id`, porque a AON repete nomes dentro de `feat`, `equipment` e `class-feature`. O nome e o slug ficam para exibição e busca.
- **1.5 concluída.** A derivação fica em `rules_entries.data.derived` (decisão: é projeção da própria AON e acompanha o `hash`; `rules_mechanics` fica para `foundry` e `manual`, sem conflito de origem na classe). Conferida ao vivo contra as 29 classes Remaster, 500 backgrounds e 371 armas. O que depende de subclasse, divindade, armas de fogo e Lore à escolha vai para `derived.unsupported`. A Longsword sai `Slashing`; armas `modular` ficam sem tipo de dano.
- **Catálogo: `tactic`, `element` e `epithet` incluídos.** Commander, Kineticist e Exemplar. São categorias de jogador da AON que faltavam em `RULE_CATEGORIES`. A AON não tem `ancestry-feature`; essas entradas do Foundry ficam sem casamento.
- **1.6 concluída.** Núcleo em `api/_lib/rules-foundry.js` e leitura do tarball em `scripts/rules-data/foundry-packs.mjs` (commit fixado, só os 11 pacotes de jogador, só JSON, pasta temporária apagada no fim). Conferido contra um despejo completo da AON nas 68 categorias:
  - 17.587 documentos, 16.446 casados (93,5%), 19 ambíguos, 1.122 sem par. Os sem par são sobretudo tesouros e gemas sem mecânica, ações de arquétipo e características que a AON não separa. Resultado: 16.004 linhas (~3,2 MB); 4.040 com rule elements e 1.639 com algo em `unsupported`.
  - Progressão: os níveis de talento (classe, ancestralidade, geral, perícia) e de aumento de perícia das 29 classes batem com a tabela de avanço da AON (`checkProgression`). As características das nove classes do elenco casam, exceto as seis Doctrines do Cleric (a AON tem uma entrada "Doctrine"), Weapon Mastery do Ranger (via `replaced_by` → Martial Weapon Mastery) e Psychic Weapon Specialization. Esses aliases entram no `corrections.json` da 1.7.
  - Não suportados mais frequentes, para priorizar a F4: `ItemAlteration` (861), `AdjustModifier` (154), `DamageAlteration` (77), `Aura` (76), `ActorTraits` (54), `ActiveEffectLike` de habilidades de familiar (32), `CreatureSize` (28).
- **Pendências registradas.**
  - Stylish Tricks também dá um aumento de perícia restrito nos níveis 3, 7 e 15, que o `skillIncreaseLevels` do Foundry não inclui. O motor da F3 trata.
  - Kineticist (Rage of Elements, ago/2023) não tem versão Remaster e sai `remaster: false` pela regra da 1.4. Para a classe entrar, o livro precisa ser liberado na mesa.
- **1.7 concluída.**
  - `spell-slots.json` e `wealth.json` são **gerados** da AON por `scripts/fetch-rules-tables.mjs`, não digitados (decisão: mesma razão do `fetch-creature-tables`). Cobrem as 12 classes conjuradoras e a Character Wealth.
  - As notas de rodapé das tabelas (`*`, `†`) ficam em `notes`. O Animist guarda pares `[classe, aparição]`.
  - Os benefícios de arquétipo vêm de Player Core pg. 215.
  - Conferência com o elenco: Magus 10, Psychic 10 e Cleric 7 batem. O Loki (Magus 7) tem um truque a mais no export, que vem de talento e não da tabela.
  - `exports.json` traz os rótulos e nomes de conjurador do Pathbuilder, tirados do elenco.
  - `corrections.json` traz os aliases da progressão (Doctrines do Cleric, Premonition Reflexes, Psychic Weapon Specialization), cada um com o livro e a página. Com eles, as nove classes do elenco têm progressão 1–20 com todas as características casadas.
- **1.8 concluída.** `scripts/import-rules.mjs` e `api/_lib/rules-store.js`. Migration `base_de_regras` aplicada em produção em 2026-11-24, com a semente de `platform_admins`: 1 linha.
  - **Carga inicial feita.** 161 livros Remaster, 17.613 entradas e 11.774 linhas de mecânica do Foundry. Versões do catálogo: `2026.11.1` (Player Core) e `2026.11.2` (carga completa).
  - **Espaço.** O banco foi de 25 para 67 MB: `rules_entries` ocupa 37 MB e `rules_mechanics` 4,3 MB.
  - **Idempotência.** Reimportar o Player Core deu 0 alteradas. As 45 inválidas são subações sem nome dentro de itens.
  - **Progressão.** Os níveis de talento e de perícia batem com a AON nas 29 classes. As características das nove classes do elenco estão todas casadas.
  - **Aliases novos em `corrections.json`.** Ranger Weapon Mastery, Rogue Debilitating Strikes, Witch Hexes e Magus Studious Spells. Eles eram necessários porque, sem os livros legados, o caminho pelo `replaced_by` não existe.
  - **Sem par na AON, fora do elenco.** Inventor (Churning Mind, Perception Expertise, Anvil's Hardness), Kineticist legado (Second, Third e Fourth Gate's Threshold, que a AON publica como um só Gate's Threshold), Oracle (Oracular Curse, Revelation Spells), Sorcerer (Bloodline Spells) e Thaumaturge (Exploit Vulnerability, Reflex Expertise). O motor avisa; os aliases entram conforme essas classes forem conferidas.
- **1.9 concluída.**
  - **Pacotes da versão `2026.11.2` no bucket `rules`.** 322 arquivos e 10,2 MB no total. Os maiores: `items/consumables` com 1 MB e `core/actions` com 756 KB; os de classe têm dezenas de KB com gzip.
  - **Conferido pelo CDN.** `core/classes` traz as 28 classes, com `featLevels`, `skillIncreaseLevels` e as características ligadas a `class-feature:<aon_id>`.
  - **Rota de reserva.** `?rules=` e `?rules=search` testadas no servidor de dev: 200 com cache imutável, 400 para lista inválida e 404 para lista inexistente, com o erro no idioma do pedido.
  - **`?me=1`** agora traz `rulesVersion`, com cache de 60 s.
- **1.10 concluída.**
  - `rules/loader.ts` carrega na ordem: memória → IndexedDB `pf2e-rules` (chave `pf2e:rules:<versão>:<lista>`) → Storage → reserva `?rules=`. Se o IndexedDB estiver bloqueado, fica só na memória.
  - `rules/index.ts` traz `featsFor`, `spellsFor`, `itemsBy` e as listas de `core/`. `rules/types.ts` é o `RuleEntry` real dos pacotes.
  - A versão vem do `?me=1` por `src/services/rulesVersion.ts`, separado do `auth.ts` para o chunk do Criador não puxar a sessão. Sem ela, vem do manifesto.
  - Teste no Node contra a API de dev: Magus com Human, geral, perícia e Psychic até o nível 7 deu 320 talentos, 411 magias arcanas até o rank 4 e 365 armas. Foram 8 pedidos, só das listas usadas; a segunda consulta saiu da memória. Nenhum pedido à AON.
- **1.11 concluída.** `scripts/build-rules-fixture.mjs` gera `scripts/rules-data/fixture.json` (~0,8 MB, versão `2026.11.2`) a partir dos pacotes publicados. Entram inteiras as listas pequenas do `core`; das demais, só o que os 10 personagens do elenco usam, mais as características da progressão das classes deles.
- **Achado para a F7 (paridade com o elenco).** 98 nomes do elenco não têm entrada no catálogo Remaster:
  - **Conteúdo legado.** Android, Fleshwarp e Artisan Android (Impossible Lands), Lesser Scion, Hydra's Bond, Wavetouched Paragon, Genie-Blessed, Mentalist's Staff (Greater)… A paridade vai exigir importar esses livros com `--source` e liberá-los nas mesas (D3/0.3: livro legado depende de liberação do GM).
  - **"Specials" compostos do Pathbuilder.** Atributos, perícias e rótulos como "Studious Spell: Blur", "Empiricism Selected Skill: Occultism" e "Standard Cantrip: Shield (Archetype)". O compilador gera esses rótulos; eles não vêm do catálogo.
  - **Caseiros.** Braço Sônico, Miranda's Arm e Loki's Heart, todos do catálogo de relíquias da Ficha (D2).
  - **Opções com outro nome na AON.** "Thief Racket" é "Thief"; "Giant Instinct" é "Giant". Entram no `exports.json` ou no `corrections.json` na F7.
- **1.12 concluída.**
  - `/creditos` (`src/pages/CreditsPage.tsx`, chunk próprio de 2,8 KB gzip) tem um link no rodapé da sidebar, ao lado do aviso de fã.
  - O texto da Community Use Policy (paizo.com/licenses/communityuse) e o ORC Notice (paizo.com/orclicense, seção a) estão citados literalmente, em inglês nos dois idiomas, porque são texto legal. A Attribution Notice lista os livros importados como "© Paizo Inc.", lidos de `core/sources`.
  - Os pacotes passaram a listar só livros com entradas importadas: 80 de 161.
  - Conferido em 320 px e no desktop pela captura via CDP do Brave; o `--screenshot` do Brave headless trava neste Mac.
- **F1: estado do "Pronto quando".**
  - As contagens por livro batem com a AON. A diferença está só nas 45 subações sem nome.
  - As nove classes do elenco têm progressão 1–20 completa.
  - O carregador não faz chamada à AON. Conferido na rede com a primeira tela do Criador (F2): abrir "Criação de personagem" em `/mesa` pediu só o manifesto e `core/sources` do nosso catálogo e listou os 80 livros, com 0 pedidos à AON.

## F2 — Esqueleto e persistência concluída

- **2.1** Migration `criador_de_personagem` aplicada em produção em 2026-11-25. `character_builds` (teto de 96 KB no `state`, além dos 64 KB do servidor), `character_build_versions`, `mesa_rules` e `sheets.build_id`.
  - O teto de 30 versões por build é um trigger no insert, não `pg_cron`: corta na hora, como o `publish_sheet`. A lixeira (30 dias, só sem ficha aplicada) é `pg_cron`.
  - Semente de `mesa_rules` nas duas mesas: os 80 livros Remaster com entradas, `legacy: false`, Free Archetype, Mítico (progressão por nível) e Ancestral Paragon.
  - **Decisões.** Raridade padrão `ask` (incomum e raro geram aviso "pedir ao GM", nada é negado). Nível inicial 1 e riqueza pela tabela do GM Core. A chave da variante ficou `ancestralParagon` nos dois tipos; a REGRAS-OPCIONAIS dizia `ancestryParagon`.
- **2.2–2.5** `build-sanitize.js`, `build-store.js` e `build-handler.js`, despachados antes da ficha. O `server/index.mjs` já usa o mesmo `routeState`, então o dev local ganhou as rotas sem mudança.
  - Escrever é do dono ou do GM **real** mesmo com `AUTH_REQUIRED` desligado, porque o build tem dono desde o nascimento. Criar exige estar logado.
  - O slug é o primeiro livre na mesa entre builds e `sheets` (`ana`, `ana-2`…). Renomear não muda o slug.
  - `build-assign` (GM troca o dono) entrou já, porque o `check-auth` pedia. O "Criar para…" na tela fica para a F8.
  - A lista traz `ownerName` pela função `member_names`, a mesma da autoria da Wiki.
  - Sem Supabase, o handler usa um GM local (`local`), para a interface rodar no modo memória.
- **2.6** `types.ts`, `sanitize.ts` e `mesaRules.ts` no cliente. `buildSlugFromName` em `charId.ts`. `scripts/check-builder.mjs` roda 62 conferências com os mesmos casos nos dois lados.
- **2.7–2.10** Rota `/personagens/:buildId?` (chunk próprio de 8 KB gzip) e item "Personagens" em JOGO, com palavras-chave na busca.
  - A lista tem "Meus personagens", "Da mesa" (de quem é) e a lixeira com Restaurar. O estado mostra Rascunho, Publicado ou Alterações não publicadas.
  - O editor tem nome, nível e Detalhes, além de mandar para a lixeira. O personagem de outra pessoa abre somente leitura, com `ReadOnlyTheme`.
  - O `useBuild` salva 1,5 s depois da última mudança e guarda o rascunho local por mesa. Ele reenvia quando a rede volta e abre o diálogo de conflito no 409.
  - Conferido no navegador em 320 px e no desktop. Digitar mudou o estado para "Salvo" e o servidor recebeu o `rev` 2. Uma gravação concorrente abriu o diálogo de conflito.
  - **Fora da F2.** O retrato no cartão espera os detalhes chegarem ao cabeçalho da lista (F8, com o portrait). "Importar do Pathbuilder" é da F7.
- **2.11** Seção "Criação de personagem" em `/mesa`, em chunk próprio. Tem as variantes, a raridade, o nível e a riqueza inicial, além dos livros com filtro e o conteúdo legado. Variantes que o motor ainda não calcula (ABP, PwL, Dual Class e Gradual Boosts) podem ser ligadas, com a nota de que saem com aviso.
- **2.12** O `check-auth` cobre criar, salvar com `rev`, 409, 403 para build alheio, leitura somente leitura e lista sem `state`. Cobre também GM gravando e atribuindo dono, 413, lixeira e regras da mesa: GM real exigido inclusive com a cobrança desligada. Tudo certo, sem sobra de dados de teste.
- **Verificação.** Build, lint, `check-builder`, `check-auth` e `check-migrations` passaram. Nada do Criador entrou no bundle principal.
- **Próximo passo.** F3 (origem, classe nível 1, atributos e perícias) e F1B (atualização da base pela plataforma). A F3 depende de F1 e F2, ambas prontas.

## F1B — Atualização da base pela plataforma concluída (exceto 1B.10, opcional)

- **Núcleo em `api/_lib/rules-platform.js`.** Verificar, importar em passos e publicar. O `import-rules.mjs` passou a usar os mesmos passos sem prazo, então só existe uma lógica de importação.
  - **Verificar novidades.** Os livros vêm em 4 páginas da AON e a contagem por livro numa agregação só, em ~4 s. Um livro importado vira "errata nova" (`status = 'outdated'`) quando o texto da errata ou a contagem na AON muda. Primeira verificação em produção: 161 importados, 137 legados, 45 sem conteúdo de jogador e nada novo.
  - **Importar.** O passo lê páginas por até 35 s e grava o cursor a cada página; o navegador repete até acabar. Reimportar Wake the Dead #5 pela API de passos deu 0 alteradas e nenhuma versão nova.
  - **Publicar.** Montar os 322 pacotes leva ~2 s. Só as listas com hash novo são gravadas; as outras são copiadas da versão anterior (16 por vez). Teste em produção: a versão `2026.11.3`, idêntica à `2026.11.2`, copiou 321 listas em 20 s, com 8 por vez na época.
  - **Decisão: o Foundry fica só no script.** A mecânica do Foundry precisa do tarball fixado e não roda na Vercel. Pela tela, as entradas novas entram com a mecânica derivada da própria AON; o relatório conta as "sem mecânica". O admin preenche o que faltar pela correção manual ou roda `--mechanics-only` quando o commit do Foundry subir. As tabelas curadas vêm da versão anterior.
- **Rotas de admin em `rules-handler.js`.** Ficam no `state`, antes do Criador, e são só para `platform_admins`. Um passo por vez usa a trava `rules-import:<job>`. Falha da AON ou do Storage devolve 502 e o job segue com o cursor salvo.
- **1B.7 Correção manual de mecânica.** Exige a referência (livro e página) e grava `origin = 'manual'` com `reviewed`; o Foundry não passa mais por cima. Para chegar ao Criador, a tela tem "Publicar versão nova".
  - **Migrations.** A `correcao_manual_de_mecanica` foi aplicada **vazia**: o comando que a escrevia foi interrompido. Como migration aplicada não se edita, as colunas `note` e `updated_by` vieram na `nota_da_correcao_de_mecanica`.
- **1B.8 Verificação semanal.** O cron diário do `/api/health` verifica de novo quando a última verificação tem mais de 7 dias. Ela nunca importa sozinha. O aviso ao admin é o selo "N novidades" no item Base de regras (`?me=1` traz `platformAdmin` e `rulesNews`), em vez de notificação de mesa, porque a base não é de mesa nenhuma.
- **1B.6 Tela `/plataforma/regras`.** Fica em chunk próprio, com item só para admin na seção MESA, visível em qualquer mesa e com qualquer papel.
  - Mostra a versão, as entradas e quando foi a última verificação. Tem filtros por estado e linha de produto, busca, seleção, barra de progresso com "Continuar" e "Cancelar", o relatório das últimas importações e o editor de mecânica.
  - Conferida em 320 px e no desktop, com a resposta da API real interceptada no navegador de teste, porque o modo local não tem login.
- **1B.9 Faixa "Regras atualizadas" no editor.** Aparece quando a `rulesVersion` do build difere da atual. "Usar as novas" atualiza o build. O "N números mudaram" depende do motor (F3+).
- **1B.11.** O `check-auth` confere que jogador e GM comum recebem 403 em todas as rotas de admin, também com a cobrança desligada, e que o `?me=1` deles não traz `platformAdmin`.
- **Fora.** 1B.10 (pré-traduzir um livro) é opcional e ficou para depois.
- **"Pronto quando" da F1B.** Reimportar sem mudança não altera nada (conferido). Importar um livro novo pela tela depende de a AON publicar um; hoje não há nenhum Remaster novo. Um livro legado importado pela tela entraria na base sem aparecer nas mesas, até o GM liberar.

## F3 — Origem, classe (nível 1), atributos e perícias concluída (falta a conferência M1 no Pathbuilder)

- **Regras conferidas na AON Remaster antes de codificar, com livro e página no código.** Os 🔎 de nível 1 do MOTOR viraram ✅:
  - Atributos: Player Core pg. 17 (boost, parcial em +4, grupos distintos), pg. 23 (boosts alternativos, flaws voluntários), pg. 84 (background) e pg. 92 (boosts a cada 5 níveis).
  - Perícias: Player Core pg. 225 e pg. 84 (treino repetido vira livre) e pg. 92 (aumentos e tetos). pg. 29: aumento de INT dá uma perícia e um idioma a mais.
  - Idiomas, Player Core pg. 89. Derivados: Player Core pg. 11 (proficiência), pg. 91 (PV), pg. 271 (CA), pg. 26 (salvaguardas), pg. 25 (Percepção) e pg. 27 (CD de classe).
  - As 29 classes Remaster da AON dizem "Trained in <classe> class DC".
- **Duas lacunas da derivação, achadas pelo motor e corrigidas na base.**
  - **Boosts do Humano e do Orc.** A AON escreve "Two free ability boosts", que se perdia. O Player Core foi reimportado pela plataforma: 2 alteradas, versão `2026.11.4`, 1 lista regravada e 320 copiadas, em 11 s. Foi o primeiro uso real da F1B.
  - **Ancestralidade da herança.** A AON não liga a herança à ancestralidade em campo nenhum. Ela veio do Foundry (`system.ancestry`), na coluna nova `rules_mechanics.extra` (migration `dados_extras_do_foundry`). Depois veio o `--mechanics-only`, que agora publica versão nova (`2026.11.5`) em vez de sobrescrever a atual, cujo caminho é imutável no CDN.
- **Motor em `engine/`** (`compile.ts`, `attributes.ts`, `skills.ts`, `types.ts`): TS puro, sem rede.
  - Calcula atributos com parciais e o `breakdown` do export, proficiências iniciais da classe, PV, CA sem armadura, salvaguardas, Percepção, CD de classe, deslocamento, tamanho e sentidos (inclusive o `Sense` da herança).
  - Calcula também as perícias: automáticas, escolha da classe, livres + INT + repetidas, Lore livre, perícia pela INT e aumentos com teto.
  - E os idiomas pela INT.
  - **Avisos.** Boost repetido ou fora das opções, flaw duplo, livro, legado e raridade pelas regras da mesa, herança de outra ancestralidade, efeito não calculado, escolha órfã com "descartar", PV de ancestralidade desconhecido. Acima do nível 1, avisa que as características de classe ainda não entram (F4).
- **`check-builder`: 105 conferências.**
  - Um Humano Guerreiro nível 1 com números tirados das regras: PV 20, CA 15, FORT/REF +7, VON +4, Percepção +6, CD 17.
  - Casos de borda e a herança vinda do Foundry.
  - **Atributos do elenco.** Ceros, Eldarion, Ghan Buri, Thalos e Woyd batem exatamente com o export do Pathbuilder, parciais incluídos. Brukuthur, Loki, Miranda e Nathaniel usam conteúdo legado. Hearts Folly tem atributos editados à mão (o export não traz a memória dos boosts).
- **Interface.**
  - O seletor (`ContentPicker`) tem busca, raridade, "só o liberado na mesa", ↑/↓/Enter, tela cheia no celular com detalhe em segunda camada e duas colunas no desktop. A descrição completa sai do pipeline de descrições, sob demanda.
  - Abas Origem (com idiomas, boosts alternativos e flaws voluntários), Classe (atributo-chave), Atributos (grupos com "Restam N") e Perícias (pips T/E/M/L, Lore livre).
  - Resumo fixo com a conta de cada número no `title`. Pendências e avisos ficam ao lado no desktop e numa gaveta no celular.
  - Conferido no navegador em 320 px e no desktop, com o catálogo real do Storage e builds em memória. Os números da tela batem com o caso do `check-builder`.
- **Decisões.**
  - Lista de livros da mesa vazia = sem restrição, para uma mesa nova não esconder o catálogo inteiro.
  - Heranças versáteis saem do seletor de ancestralidade.
  - Lista sem virtualização: a maior das listas da F3 tem ~300 itens. A virtualização entra com os talentos (F4), se medir lentidão.
- **Pendente.**
  - **3.10.** Os textos de tela são bilíngues. Os nomes do conteúdo (ancestralidades, classes) seguem em inglês canônico, como no export e na AON; a tradução desses nomes depende do pipeline de descrições.
  - **"Pronto quando" M1.** Criar um nível 1 de cada classe do elenco no Pathbuilder e comparar PV, CA, salvaguardas, Percepção e perícias. O gabarito automático cobre os atributos de 5 personagens e o Guerreiro calculado pelas regras; a conferência no Pathbuilder, pelo Brave, fica para a próxima sessão.
- **Próximo passo.** F4: progressão 1–20, talentos (com `ContentPicker` e pré-requisitos), características de classe por nível e as variantes (Free Archetype, Mítico, Ancestral Paragon).

## F4 — Progressão 1–20, talentos e variantes concluída (com pendências registradas)

- **Variantes conferidas na AON.** Free Archetype: GM Core pg. 84, um talento de arquétipo extra no 2º e em todo par. Mítico: War of Immortals pg. 77, talento mítico extra nos pares e destino obrigatório no 12º. Ancestry Paragon: Gamemastery Guide pg. 194, só legado — dois talentos de ancestralidade no 1º e um em cada ímpar. Arquétipo ocupa slot de classe e a trava da dedicação vêm do Player Core pg. 215. Combat Flexibility e Improved Flexibility: Player Core pg. 136. Path to Perfection: Player Core 2 pg. 114.
- **Achado sobre a semente das mesas.** O elenco usa o **talento geral** "Ancestral Paragon" (Thalos e Woyd, no 3º), não a variante Ancestry Paragon. Com a variante ligada, sobram slots de ancestralidade no 3/7/11… em todos os personagens. A semente de `mesa_rules` (F0.3) liga a variante nas duas mesas; **o GM deve desligá-la em `/mesa`** se a intenção era o talento. Não mudei a regra em produção porque foi decisão confirmada pelas mesas.
- **Proficiências por nível.** As regras do Foundry para "Fortitude Expertise", "Juggernaut" e afins vêm vazias. A fonte passou a ser o texto da AON, derivado em `classFeature.proficiencies` (`rules-derived.js`):
  - Formas aceitas: "proficiency rank for X increases to R", "…increases to R with X", "gain expert proficiency in X" e "become an expert in X".
  - Vão para `unsupported`: o que depende de escolha (grupo de arma, a salvaguarda escolhida), frase condicional ("If you have qi spells") e arma específica (armas de fogo, bombas).
  - Base reimportada inteira duas vezes pelo script: `2026.11.6` (279 alteradas) e `2026.11.7` (4 alteradas, Weapon Tricks e afins), ambas só com `core/class-features` regravada. Na segunda, o download do tarball do Foundry estourou o tempo; o loader passou a aceitar `FOUNDRY_TARBALL=<arquivo do mesmo commit>` e o limite subiu para 15 min.
- **Motor.** `slots.ts` (slots por nível, variantes e slots de característica), `feats.ts` (validações e efeitos), `prereqs.ts` (pré-requisitos por parte, `ok/fail/unknown`), `classChoices.ts` (subclasses e salvaguarda do Path to Perfection) e `rulesIndex.ts` (por id e por nome).
  - **Efeitos suportados.** `FlatModifier` sem predicado (Toughness, Fleet), `ActiveEffectLike` de rank com a escolha do `ChoiceSet` (Canny Acumen, Fighter), `ChoiceSet` (lista, perícias ou talento filtrado → slot filho) e `GrantItem` de talento.
  - **Concessões.** Talento do background e talentos concedidos por característica (Shield Block do Fighter).
  - **Avisos.** `LEVEL_TOO_LOW`, `WRONG_SLOT`, `DUPLICATE_FEAT`, `DEDICATION_LOCK`, `PREREQ_FAIL`/`PREREQ_UNKNOWN`, `UNSUPPORTED_EFFECT`, `UNSUPPORTED_CHOICE` e `SAVE_CHOICE_REPEAT`.
- **`check-builder`: 132 conferências.**
  - **M2.** Os slots de talento dos 10 personagens do elenco são iguais aos do Pathbuilder. Os talentos do export preenchem os slots sem pendência fantasma; 22 talentos legados ficam fora do recorte.
  - **Ghan Buri nível 10.** Percepção, salvaguardas, armas e armaduras iguais ao export.
  - **Comparação de proficiências sem talentos.** Sete das dez classes batem no nível atual, inclusive o Rogue (Weapon Tricks, "gain expert proficiency"). As três diferenças dependem de escolha: Monk (Path to Perfection), Investigator (o talento Canny Acumen) e Cleric (a doutrina, ainda com aviso).
- **Interface.** Aba Progressão com acordeão por nível (níveis futuros esmaecidos como "planejado") e o seletor de talentos: candidatos pelo tipo e pelo teto de nível, motivo de inelegibilidade na linha e no detalhe. Há ainda escolhas de classe, de salvaguarda e escolhas filhas (lista ou talento) e um navegador de arquétipo que baixa a lista dele. Conferida em 320 px e no desktop: Fighter 3 com Toughness dá PV 47, Vontade +8 (Bravery) e CD 19.
- **Também feitos.** `Sense`, `BaseSpeed` e `Resistance`/`Weakness`/`Immunity` fixos. Ancestralidade e herança passam pelo caminho dos talentos: Versatile Human abre o talento geral e Cavern Elf dá visão no escuro. O chamado mítico é escolha quando o personagem é mítico; no 12º, um aviso lembra que o talento mítico é o de destino.
- **Falta (fica para depois, com aviso no motor).**
  - **4.2:** `MartialProficiency` (armas de fogo do Gunslinger).
  - **4.3:** ikons, táticas, runas, aparições, lições e tese arcana têm contagem por conferir. A progressão da doutrina do Cleric ainda não é calculada.
  - **4.7:** qualificador de talento (Assurance (X)) e repetíveis pela regra do talento.
  - **4.8a:** conferir o traço dos talentos de destino (o aviso do 12º não confere o traço) e o mítico por personagem na tela.
- **Próximo passo.** F5: magias.

## F5 — Magias concluída (núcleo; pendências registradas)

- **Conjuração da classe derivada da AON** (`class.casting` em `rules-derived.js`).
  - Tradições vêm de `tradition_markdown`; mais de uma significa que a subclasse decide (Witch, Sorcerer, Summoner), e o jogador escolhe a tradição.
  - O tipo sai da seção "Spellcasting": "repertoire" é espontâneo, "prepare" é preparado.
  - O atributo sai da frase "spell DC use(s)/calculated using your X modifier"; o Magus conjura com INT, e o Psychic usa o atributo-chave.
  - O Animist mistura preparado e repertório: fica `mixed`, com aviso.
- **Motor** (`engine/spells.ts`).
  - Conjurador da classe: magias por dia pela tabela gerada da AON (`spellSlots`), proficiência inicial (`class.spellcasting`) com as subidas das características ("Expert Spellcaster"…), CD e ataque.
  - Escolhas: grimório (Wizard, Magus), preparadas com cópias e "Restam N" e repertório. O tamanho do repertório por rank ainda não é conferido e fica com aviso.
  - Validação de rank e tradição.
  - Foco: escolha do jogador na lista de foco, porque o Foundry quase nunca concede por regra. O pool é o número de magias de foco que gastam ponto, até 3 (Player Core pg. 298), e elas são lançadas na metade do nível.
  - Rituais.
- **Aba Magias.** Um cartão por conjurador (tradição, atributo, CD/ataque, magias por dia, grimório, ranks), mais foco e rituais. Conferida em 320 px e no desktop com um Magus 7: CD 21, ataque +11 e as magias por dia do Impossible Magic pg. 9.
- **Base reimportada** com `casting`: versão `2026.11.8` (12 classes alteradas, só `core/classes` regravada).
- **`check-builder`: 152 conferências.** Thalos (Psychic 10), Woyd (Cleric 7), Nathaniel (Magus 10) e Loki (Magus 7) batem em tradição, tipo, atributo e magias por dia. O Loki tem um truque a mais, que vem de talento. A proficiência bate em todos, menos no Woyd, porque segue a doutrina do Cleric. Pool de foco e tradição com maiúscula da AON também têm caso.
- **Pendente.**
  - Conjuradores de arquétipo (Basic/Expert/Master Spellcasting) e inatos: o Aeromancer, o Caster Arcane Sense e o Mythic Magic do elenco.
  - Magias concedidas por escolha (escola, domínio, mistério).
  - Tamanho do repertório espontâneo.
  - O truque extra do Loki, que vem de talento.

## F6 — Equipamento e companheiros concluída (núcleo; pendências registradas)

- **Regras conferidas na AON.**
  - Player Core: Volume (pg. 269, 5 + FOR e máximo 10 + FOR); moedas (pg. 269, mil = 1 Volume, arredondado para baixo); CA com teto de DES e Força da armadura (pg. 271); ataque e dano com acuidade, arremesso e propulsiva (pg. 275); riqueza inicial de 15 po (pg. 10).
  - GM Core: investidos até 10 (pg. 219), runas de armadura (pg. 226) e de arma (pg. 236).
  - Grupo de arma do Fighter Weapon Mastery e da Weapon Legend: Player Core pg. 136. Especialização em armas, 2/3/4 e na versão maior 4/6/8: texto das características na AON.
- **Motor (`engine/equipment.ts`).**
  - Itens resolvidos pelo catálogo (o item específico usa os números da base); preço, compras e sobra; Volume com moedas; investidos.
  - Armadura vestida: CA, teto de DES, Força, penalidades. O escudo fica fora da CA, como no export. O resiliente entra nas salvaguardas.
  - Golpes das armas e o punho do catálogo: ataque, dados com striking, dano com FOR/propulsiva/especialização e overrides com aviso.
  - **Avisos.** `ENCUMBERED`, `OVER_BULK`, `INVESTED_LIMIT`, `NEGATIVE_MONEY`, `RUNE_SLOTS`, `SPECIFIC_ITEM` e `WEAPON_OVERRIDE`. Dano extra de runas de propriedade sai como "efeito não calculado".
  - A escolha de grupo de arma é calculada e aparece na aba Progressão.
- **Livro de fórmulas:** campo novo `formulas` no `BuildState`, nos dois sanitizadores, com caso no par cliente × servidor.
- **Companheiros:** companheiro animal (tipo, avanço e especialização do catálogo) e familiar (específico e habilidades). Os números continuam com a Ficha (`companionStats.ts`). O número de habilidades do familiar ainda não é conferido.
- **Aba Equipamento:**
  - Dinheiro, com a referência de riqueza (15 po no nível 1; acima, a tabela do GM Core pg. 61).
  - Inventário por categoria, com quantidade, origem (comprado/ganho), vestido/investido e o diálogo de runas.
  - Golpes com a conta no `title`, livro de fórmulas e companheiros.
  - Conferida em 320 px e no desktop com o catálogo real: Fighter 10 com CA 29 e deslocamento 20 (Full Plate com a Força atendida).
- **`check-builder`: 164 conferências.** Ghan Buri: Warhammer com ataque +23, dano +8 e 2d8; CA 29 com o Hero's Plate +1; resiliente +1; escudo de 3 fora da CA; punho. Também: carga, dinheiro negativo e o Volume das moedas. O recorte passou a incluir a base dos itens específicos e o punho.
- **Redesign da aba (Mochila e bancada, canvas "Equipamento").**
  - Medidores de dinheiro livre, Volume (com a marca de sobrecarga em 5 + FOR) e investidos; cartões "Em uso" com os encaixes de runa em losango; mochila por tipo ou por onde está, com − e + nos consumíveis.
  - Bancada: degraus de potência, striking, resiliente e reforço com nível e preço do catálogo (⚠ acima do nível, sem travar); encaixes de propriedade; material; ajustes do golpe; golpe e CA na hora; custo; transferir runas, duplicar e remover.
  - "Gravar runa": runas de propriedade do tipo do item, com ✗ e o motivo quando o "Usage" da AON não cabe (arremesso, corpo a corpo, tipo de dano, traço, categoria de armadura).
  - Catálogo com sacola: categorias e subcategorias de consumíveis, "até o nível", "permitido na mesa", ordem, Comprar/Ganhei e onde guardar; o grupo sem preço some quando tem variantes. Item caseiro na mesma janela.
  - **Motor:** runa comprada entra no gasto, pelo preço da variante no catálogo (GM Core pg. 223–224: upgrade custa a diferença, então o item vale a base mais cada runa no degrau atual). `check-builder` com o caso do +2 Striking Flaming.
  - Sem conferência no navegador nesta rodada (renderizado em SSR com o catálogo real).
- **Compatibilidade com a Ficha (importação e retrato).**
  - O retrato leva o que a Ficha lê: `extraDamage` (runas com dano no acerto, GM Core pg. 236–239; Hunter's Edge: Precision, Player Core pg. 154; Sneak Attack, pg. 164), material com o grau, runa de reforço do escudo, apelido da arma (é por ele que a relíquia casa) e o nome do item específico.
  - O motor passou a calcular Thief (DES no dano, Player Core pg. 167) e Bands of Force (GM Core pg. 286), e aceita proficiência numa arma só (`weapon:<nome>`) e bônus de CA por ajuste.
  - Origem, talento, magia, arma, armadura e item fora do catálogo entram como `custom:` com o nome (e os números do export); escolhas filhas saem do qualificador do talento e das características do export; Ancestral Paragon segue a ficha.
  - O que o motor ainda não calcula vira ajuste "Importado da Ficha Virtual". Nos 10 personagens, a reimportação deixa CA, atributos, perícias, salvaguardas, conjuração e golpes iguais aos da Ficha (com o `normalizeBuild` dela).
  - Relíquias da Ficha na aba Equipamento: nome, aspectos, dádivas, regra da mesa e o golpe com as runas da relíquia.
  - Pendências que ficam são escolhas que a própria ficha não tem: idiomas não escolhidos, Specialty Crafting, perícia do aumento de INT do Ghan Buri, magias de rank 1–3 do Nathaniel, o talento da escola do Wizard e o Ancestral Paragon da Hearts Folly.
- **Pendente.**
  - Comprado/Ganho por runa (hoje a runa segue o item).
  - Custo da transferência de runa (10% do preço, GM Core pg. 224) e do material: aparecem como texto, não descontam.
  - Dano de runa condicional (Vitalizing contra morto-vivo, Wounding persistente, Bane): fica como aviso.
  - Materiais além do rótulo; contêineres (capacidade).
  - Penalidade de teste da armadura nas perícias; Adventurer's Kit separado.
  - Arachnid Harness e o companheiro do Ardagar, que ficam para a paridade da F7.

## F7 — Modo editar, aplicar na mesa e importação concluída (beta; pendências registradas)

- **Retrato (`engine/export.ts`).** É o `BuildInfo` completo do CONTRATO-FICHA:
  - Identidade, atributos com o `breakdown`, proficiências sem nível, talentos em tupla com o rótulo do slot do Pathbuilder, `specials` (com Path to Perfection e a escolha).
  - Armas sem o punho (a Ficha já soma o dela), armaduras e escudos, equipamento, dinheiro depois das compras.
  - Conjuradores com grimório e preparadas, foco, rituais, companheiros e familiares, `acTotal`, `mods`, resistências e fórmulas.
  - Extensões em `build.covil`: `buildId`, avisos, ids das escolhas, variantes, chamado mítico e o punho em `unarmed`.
- **Importação (`engine/import.ts`).**
  - Origem, boosts (alternativos e flaws), idiomas e talentos pelo rótulo do slot; filhos pelo `ChoiceSet` do pai; Path to Perfection pelo nome; grupo de arma pela proficiência específica.
  - Perícias: as automáticas, depois as livres, depois os aumentos do nível mais baixo, respeitando os tetos.
  - Inventário com runas, magias da classe (repertório, grimório e preparadas), foco, rituais e companheiros.
  - Relatório do que não casou.
- **Paridade (PLANO §1.1) no `check-builder`: 214 conferências.** Os 10 personagens fazem importar → recompilar → exportar.
  - Invariantes: `parseCharacterJson` aceita o retrato, até 64 KB, CA = 10 + partes.
  - Diferenças: o **Ghan Buri não tem nenhuma**. As outras 71 estão em `scripts/rules-data/parity-known.json`, cada uma com a explicação: conteúdo legado ou caseiro fora do catálogo Remaster, ranks de perícia vindos de talentos que o motor não modela (Additional Lore, por exemplo), conjuradores de arquétipo e inatos, doutrina do Cleric, truque extra de talento.
  - Diferença nova faz o teste falhar.
- **Servidor.**
  - `build-apply` (dono ou GM) usa o slug estável do build e o mesmo preparo da publicação: `createSheetDraftFor`, extraído do `draft-create`.
  - Ao fim do preparo, liga `sheets.build_id`, grava `character_build_versions` e marca `published_rev`.
  - Também: `?buildVersions=`, `build-version-restore` e `build-create` com `fromSheet` (herda o slug da ficha; só o dono da ficha ou o GM).
  - O `check-auth` cobre: aplicar com o nome trocado mantém o slug; o colega leva 403 ao aplicar e ao ler as versões.
- **Cliente.**
  - "Aplicar na mesa" (avisos e pendências antes, preparo com progresso, "Abrir na Ficha"), "Baixar JSON" (backup) e "Versões" com restaurar.
  - Na Ficha: "Editar no Criador", quando há `covil.buildId`, ou "Importar para o Criador" na ficha publicada. Só para quem edita e fora do painel do mapa.
  - A importação (`/personagens?importar=<slug>`) carrega as listas que a ficha usa, importa e cria o build com o mesmo slug; se já existe, só abre. A ficha da mesa não muda até aplicar.
- **Decisões.**
  - O modo editar abre na rota do Criador (`/personagens/:id`), em vez de embutido na Ficha em `?modo=editar`: mesmo efeito, sem pôr o Criador no chunk da Ficha. Embutir fica para a F8.
  - O punho não vai em `weapons[]`, porque a Ficha soma o próprio (`unarmed.ts`); vai em `covil.unarmed`.
- **Completados depois.**
  - **7.8.** A Ficha usa o ataque e o dano de `covil.unarmed` para o desarmado de mesmo nome; o `unarmed.ts` fica de reserva. Casos no `check-rolls`.
  - O diálogo de aplicar mostra o diff contra a ficha da mesa (`sheetDiff`).
  - "Subir de nível" na Ficha abre o Criador no nível seguinte, na aba Progressão.
- **Pendente.**
  - "Trocar talento" a partir do drawer da Ficha.
  - Aceite M3 com o GM e um jogador de cada mesa, que precisa de pessoas.

## F8 — Polimento e integrações concluída (falta o aceite com usuários)

- **8.1.** A Início, sem ficha do jogador, leva ao Criador ("Criar meu personagem" ou "Continuar rascunho: <nome>"). O Pathbuilder fica como alternativa.
- **8.2.** O GM escolhe o dono no editor (`build-assign`, e `sheet-assign` se a ficha já está na mesa) e filtra "Da mesa" por dono.
- **8.3.** Ajustes manuais na aba Detalhes, todos nos números e com aviso `MANUAL_*`: atributo à mão, boosts e aumentos extras, talento concedido (slot extra) e ajustes permanentes com motivo (PV, deslocamento, resistência, sentido, idioma, proficiência, bônus de item).
- **8.4. ABP** conferida no GM Core pg. 83 (Table 4-11). Potências de ataque, defesa, Percepção e salvaguarda; ataques devastadores no lugar do striking; potência de perícia pela ordem escolhida. O apex de atributo fica com aviso. Caso: Ghan Buri sem runas, com ABP, iguala o +2 Striking e o Hero's Plate +1 e ganha +1 de Percepção.
- **8.5.** O GM libera uma entrada só para o personagem com "Liberar" no aviso (exceção em `mesa_rules`, filtrada pelo `buildId`). Livro, legado e raridade agora valem também para talentos e itens.
- **8.6.** Trocar a escolha de um slot num personagem já aplicado grava `history` (retrain: quem, quando, de quê para quê), listado nos Detalhes.
- **8.7.** Duplicar cria um build novo com as mesmas escolhas. A lixeira já existia.
- **8.8.** Trigger `broadcast_builds` (migration `tempo_real_dos_builds`, aplicada) manda `{buildId, rev, by}` em `mesa:<mesa>:builds`. O editor relê quando outro aparelho grava e não há mudança local pendente; relê também a cada SUBSCRIBED.
- **8.9.** O background dos Detalhes é o das Anotações da Ficha (`character_notes`), sem campo novo, quando o personagem já está na mesa.
- **8.10.** O seletor desenha 150 linhas por vez, com "Mostrar mais".
- **8.11.** Link de créditos e licenças nos Detalhes; textos em pt/en (`check-i18n` limpo).
- **8.12.** Item caseiro (`custom:<nome>`): entra no inventário e no retrato, com aviso de que preço, volume e efeitos não contam.
- **8.13.** README com o Criador (funcionalidades, seção própria, `check-builder`, roadmap). O upload do Pathbuilder segue aceito, com "prefira o Criador".
- **Verificação.** Build, lint, `check-builder` (225), `check-rolls`, `check-economy` e `check-auth` passaram.
- **Pendente (M4, depende de pessoas).** Um personagem novo por mesa criado do zero no celular; subir de nível em menos de 5 minutos; CA-02 e CA-06 com usuários.

## Lacunas do elenco fechadas depois da F8

- **Doutrina do Cleric.** A progressão por degrau sai do texto da AON (Player Core pg. 112), em `doctrine.steps`, nas formas "trained in", "have expert proficiency in" e as das características. A doutrina escolhida aplica os degraus até o nível atual. Base `2026.11.9`.
- **Subclasses e chamado mítico na importação.** O export nomeia a subclasse nas características, às vezes com o tipo junto ("Thief Racket", "Giant Instinct", "Hunter's Edge: Precision", "Empiricism Methodology"). O importador casa com as opções do catálogo. O recorte de testes passou a trazer todas as opções de subclasse. O Woyd caiu de 5 para 3 diferenças de paridade.
- **Conjuradores de arquétipo** (Player Core pg. 215).
  - A dedicação, lida da AON (`feat.casting`, 13 dedicações), dá os truques: o Witch prepara um, os outros dois, e o psi cantrip não conta. Dá também a tradição e o atributo.
  - Basic, Expert e Master <Classe> Spellcasting dão os espaços da tabela e o rank perito/mestre. O nome do conjurador segue o do Pathbuilder ("Archetype Wizard").
  - A importação traz as magias deles. Na paridade, o Druid do Cero e o Psychic do Loki batem com o Pathbuilder; o Wizard do Nathaniel difere pelo Arcane Breadth (efeito de talento). Base `2026.11.10`.
  - Com duas fontes da mesma tradição (classe e arquétipo), o retrato leva o maior rank.
- **"Trocar talento" na Ficha.** O retrato leva `covil.slots` (nome → slot). O drawer do talento ganha "Trocar talento no Criador", que abre o seletor daquele slot.
- **Ainda aberto.** Conjuradores inatos e de talento (ancestralidade, Mythic Magic, Arcane Breadth); Ranger Expertise com magias de warden; dano extra de runas; aceite M3/M4 com usuários.

## F9 — itens feitos

- **9.1 Conteúdo da mesa.**
  - Tabela `mesa_homebrew` (migration `conteudo_da_mesa`, aplicada). Rotas `?homebrew=1` (lê quem é da mesa) e `homebrew-save`/`homebrew-delete` (só o GM real).
  - O sanitizador `sanitizeHomebrewEntry` deixa passar só o que o motor lê. O id é `mesa:<uuid>`, porque `custom:` já é o item de texto livre da 8.12.
  - O editor fica em `/mesa`: talento (slot pelo traço), item, runa de propriedade, background (boosts pela regra do Player Core pg. 84, perícias, talento), herança (ancestralidade ou versátil) e magia.
  - O conteúdo entra no catálogo do `useRules` com o selo "Da mesa" e vale mesmo fora dos livros liberados. O efeito que muda número vira `UNSUPPORTED_EFFECT`.
  - Na aba Talentos da Ficha, o drawer abre a descrição atual do GM pelo ID da mesa. Fichas antigas recuperam o ID pelo slot quando o nome identifica uma única linha. Fichas novas distinguem talentos homônimos por linha.
  - **Adiado:** migrar `customRunes.ts` e `homebrewGear.ts`, que carregam mecânica da Ficha casada pelo nome.
- **9.3 Arquétipos de classe.** Os quatro do Remaster na AON: Bloodrager (Barbarian), War Mage e Runelord (Wizard) e Palatine Detective (Investigator). O Elementalist da AON é legado. A Progressão mostra a subclasse concedida e permite escolher a dedicação no talento de classe do nível 2. Escolher outro talento gera aviso. Remover o arquétipo recupera a subclasse anterior.
  - **Bloodrager** troca os treinos iniciais da classe. A dedicação dá os dois truques e o treino da tradição. Rising, Surging e Exultant Blood Magic atualizam os espaços de magia e a proficiência do conjurador. Os efeitos situacionais de fúria e de Harvest Blood continuam manuais. [War of Immortals, pp. 60–61](https://2e.aonprd.com/Archetypes.aspx?ID=283)
  - **War Mage** concede Shield Block, War Magic, a School of Battle Magic e as proficiências de armas e armaduras. O retrato omite Arcane Bond, Arcane Thesis e Defensive Robes da classe base. A dedicação concede Additional Lore para Warfare Lore. [Battlecry!, pp. 68–69](https://2e.aonprd.com/Archetypes.aspx?ID=331)
  - **Runelord** fixa a School of Thassilonian Rune Magic, com o pecado pelo `ChoiceSet` da escola. Polearms e spears marciais sobem junto com as armas simples. O personagem ganha o idioma Thassilonian, a Personal Rune no lugar da Arcane Thesis e Advanced School Spell no 8º nível. O vínculo arcano e o cajado da runa ficam como aviso. [Rival Academies, pg. 114](https://2e.aonprd.com/Archetypes.aspx?ID=303)
  - **Palatine Detective** fixa a metodologia Esoterica, com escolha entre Occultism e Religion e Quick Identification. Os truques inatos e o treino em magia ficam como aviso. [Divine Mysteries, pg. 288](https://2e.aonprd.com/Archetypes.aspx?ID=306)
  - Escolher a subclasse de um arquétipo sem ele avisa (instinto Bloodrager, Esoterica, escola Thassilonian).
  - A escolha e a exportação dos quatro têm cobertura no `check-builder`. O fluxo de Bloodrager foi exercitado no Brave a 320 px, com personagem em memória.
- **9.6 Copiar para outra mesa** (`build-copy`). Exige ser membro da mesa de destino. A cópia nasce com slug livre, dono = quem copiou e sem histórico, e as regras de lá passam a valer. O caminho feliz é testado em memória no `check-builder`; as recusas, no `check-auth`.
- **9.7 Navegador do catálogo** ("Catálogo" na lista de personagens). Mostra ancestralidades, heranças, backgrounds, classes, arquétipos, talentos por tipo, magias por tradição, foco, rituais e itens por lista, no seletor de sempre, só para leitura.
- **9.8 Troféus.**
  - "Arquiteto" (bronze, criar um personagem no Criador) e "Obra entregue" (prata, aplicar na mesa um personagem do Criador). "Veterano" já existia (três níveis).
  - Só vale para quem criou e é o dono.
  - O `check-auth` confere o desbloqueio e apaga o aviso da mesa.
- **9.9 Página na Wiki.** "Criar página na Wiki" nos Detalhes abre `/wiki?nova=<nome>&tipo=npc&semente=1` com ficha rápida (ancestralidade, classe e nível), retrato, resumo e os detalhes. Se a página já existe, a Wiki só a abre.
- **9.10 Legado e Remaster.** Em `/mesa`, o GM escolhe os livros de cada edição. O seletor oferece o legado liberado que ainda não tem sucessor publicado. As exceções individuais valem no personagem correspondente.
  - Em **Detalhes → Converter para o Remaster**, o jogador revisa os destinos indicados pela AON. Havendo vários, escolhe um ou mantém a entrada atual. A conversão salva o rascunho. **Aplicar na mesa** atualiza a ficha publicada.
  - A publicação de uma nova versão do catálogo gera `core/remaster` com os vínculos entre entradas importadas. Nos pacotes anteriores, a conversão usa os vínculos disponíveis nas listas carregadas. A versão `2026.11.11` já está publicada com 131 entradas legadas e 134 destinos.

### 9.12 — Relíquias do jogador e traços no equipamento

- `efccde4` implementa a semente por item, as 72 dádivas dos 12 aspectos do GM Core e as runas sugeridas para armas e armaduras. Cada escolha tem um nível de despertar e segue para a Ficha ao aplicar. A importação recupera a semente e distingue as runas concedidas das gravadas.
- O jogador pode substituir um poder por uma runa. A mesa usa essa opção também na variante conduzida pelo jogador. Os personagens novos começam sem as concessões caseiras do elenco. Os rascunhos antigos conservam as dádivas e ativações atribuídas pela mesa até o jogador alterá-las.
- `e87cacf` mostra os traços completos da entrada, da base e dos ajustes do jogador na mochila e na bancada. Os detalhes do catálogo exibem os parâmetros antes de adicionar o item. Os pacotes antigos também recuperam os qualificadores de armaduras e escudos já publicados.
- Build e lint concluídos. O motor passou nas 418 conferências do Criador, incluindo paridade com os dez personagens. Rolagens, economia e elevação de magias passaram. No navegador, foram conferidos o catálogo, a troca entre poder e runa, a reabertura e a leitura por outro jogador. Desktop e iframe de 320 px passaram nos temas claro e escuro.
- Na bancada, cada nível tem o botão “Consultar dádivas”. O jogador pode buscar por nome ou aspecto e ler o nome, as etiquetas de aspecto e a descrição completa de cada poder ou runa antes de escolher. A dádiva escolhida continua visível na bancada. No navegador, a conferência em português e inglês cobriu leitura, busca, escolha e consulta em modo somente leitura, no desktop e a 320 px, nos temas claro e escuro.
- `24245fd` e `adfa009` ampliaram o catálogo para os 21 aspectos e 122 poderes da AON. Edições substituídas foram descartadas. As 20 dádivas exclusivas de livros legados têm etiqueta e fonte. As 39 opções de runa seguem as combinações do GM Core. As propriedades de relíquias sem espaço ficam no plano, e os efeitos voltam quando houver potência suficiente.
- Conferidos os IDs, nomes, graus e aspectos dos 122 poderes contra a AON, a presença das 122 descrições no catálogo local, as 434 verificações do Criador e a paridade do elenco. Build, lint, rolagens, economia e elevação de magias passaram. No navegador foram conferidas a identificação do legado, a descrição de Metal e a mudança de estado de Flaming com e sem espaço de potência.
- Os efeitos situacionais das dádivas ficam disponíveis pela descrição. A conferência foi local, sem gravação no banco de produção. As demais pendências da F9 e da F10 seguem na lista consolidada abaixo.

### 9.13 — Navegação, magias e ações do Criador

- `1131ea1`, `1d53e84`: o menu diz **Criador de Personagem** (pt) e **Character Builder** (en).
- `9e4ab8b`, `54ffe99`: Talentos começa no nível 1, com a prévia do próximo nível logo após o atual; toda aba abre com um texto que explica o que fazer ali.
- `0fa8413`: o catálogo da mochila ganhou subtipos da AON (armaduras por categoria, armas por grupo, consumíveis, cajados e varinhas, runas fundamentais, de propriedade e de escudo), combináveis com mágico/mundano.
- `c96603a`, `f5f3543`: **Plano** virou **Talentos** e veio para depois de Atributos; a dedicação de Arquétipo Livre se escolhe na aba Classe (GM Core p. 84) e as vagas seguintes oferecem os talentos dos arquétipos adotados e **Buscar dedicação**.
- `062e7f2`: as vagas de magia limitam novas escolhas; o seletor abre no rank da vaga com os ranks inferiores elevados em abas (↑); colunas Ações · Nome · Rank e legenda dos símbolos; 1.507 títulos de magias e rituais com nome em português (`spellNames.pt.json`), busca nos dois idiomas.
- `7c78948`: medição e carga das descrições do catálogo (`warm-catalog-descriptions.mjs --coverage`). A carga parou na cota dos tradutores (ver "O que falta").
- `0533294`, `8944b79`, `a3643e2`: aba **Ações** (última, depois de Detalhes) com as ações concedidas e a fonte de cada uma; Bounty Hunter Dedication só dá Monster Hunter a quem já tem Hunt Prey (Player Core 2 p. 191).
- Build, lint, `check-builder`, `check-heightening` e `check-rolls` passaram; conferido no Brave em desktop e a 320 px.

### 9.14 — Leitura de runas na bancada

- `667f08c`: a runa selecionada abre a descrição completa no próprio seletor. No desktop, a lista e o texto ficam lado a lado. No celular, a tela de leitura preserva a busca e os filtros ao voltar. O custo e a confirmação ficam abaixo da área de rolagem.
- Build, lint, `check-builder` e `check-economy` passaram. O teste local no navegador cobriu Energy Vulnerability, runa de armadura, descrição longa de runa da mesa e confirmação a 320 px.

### 9.15 — Natureza e facetas no catálogo da mochila

- `067264c`: modelo `components/itemFacets.ts`. A aba sai de uma tabela pela `item.category` da AON; os testes por regex deixavam ~700 itens (Spellhearts, Grimoires, Banners, Tattoos, Grafts, Artifacts, Cursed, Contracts…) só em "Tudo". Natureza mundano/alquímico/mágico pelos traços e pela subcategoria; arma e armadura específicas herdam as facetas da base (`baseItem`); contagem facetada. Casos no `check-builder`.
- `bd595a7`: `PickerFilters` com `hideSort`, para o catálogo manter a própria ordem (nível/nome/preço).
- `fe81ae9`: no "Adicionar à mochila", Mundanos · Alquímicos · Mágicos em toda aba (mantido ao trocar de aba) e facetas da aba com contagem: armaduras por categoria e tipo; armas por tipo, proficiência, alcance, mãos, dano e grupo; runas, consumíveis, vestíveis (espaço pelo `usage`), empunhados, cajados/varinhas e equipamento por tipo. "Mais filtros": raridade, nível, preço, traços e edição. No celular as facetas vão para a gaveta de filtros. Regras em `a4acec8`.
- Build, lint e `check-builder` passaram. Conferido nas 11 listas reais (4.258 itens no catálogo; "Armaduras + Mundanos + Leve" = as 13 leves base) e no Brave a 320, 375 e 1440 px, em português e inglês.

### 9.16 — Criador autossuficiente, ondas 1 e 2 (bloqueios e a ficha dentro do Criador)

Meta: montar a ficha sem abrir livro nem site. Análise de 2026-12-07 em quatro ondas; estas são as duas primeiras.

- `9f9a20e`: grupo de arma (Weapon Mastery, Weapon Legend) escolhido numa lista com o nome em português, no lugar do texto livre em inglês.
- `2e9f1a1`: características de classe automáticas, as do próximo nível e as do "Subir de nível" abrem a descrição (`RuleDialog`).
- `0b59ab6`: traços tocáveis (`TraitBadge`) no detalhe do seletor, do catálogo e da bancada.
- `7b2ba68`: dados da divindade no catálogo (perícia, arma favorecida, fonte, domínios, magias de clérigo, santificação). O campo da arma da AON é `favored_weapon`. **Valem a partir da próxima importação e publicação do catálogo**; até lá o seletor mostra nome e descrição.
- `4ce26d2`: Cleric e Champion pedem a divindade (pendência `class-deity`) e treinam a perícia dela (Player Core pg. 108; Player Core 2 pg. 86); a arma favorecida do Cleric e santificação não permitida saem como aviso.
- `5caf576`: `DeityField` na Classe (Cleric/Champion) e na Origem (opcional), com santificação; Divindades no navegador do catálogo.
- `9252cd1`: a conta de perícias, golpe, dano, CA e CD/ataque de magia abre ao toque (`Breakdown`), no lugar do `title`.
- `a682755`: Fortitude, Reflexos e Vontade no cabeçalho, com a conta.
- `4333214`: penalidade de armadura nas perícias (Player Core pp. 271-272, Flexible e Noisy conferidos na AON), em `skillPenalty`.
- `6335448`, `2552227`: `CharacterSummary` extraído da ficha compacta e aba Resumo com o personagem inteiro.
- Build, lint, `build-engine` e `check-builder` (454 conferências) passaram. Conferido no Brave a 320, 375 e 1440 px com o catálogo real: seletor de divindade (453 divindades), leitura da descrição, cabeçalho com salvaguardas, conta de perícia e Resumo.

### 9.17 — Criador autossuficiente, ondas 3 e 4 (guiado, revisão e regras de consulta)

- `f16153e`: no guiado do celular, o botão e a gaveta de pendências aparecem; tocar numa pendência leva ao passo dela sem sair do guiado; "Falta neste passo" abaixo da ajuda; o "Próximo" avisa uma vez antes de pular com pendência.
- `56908d9`: a Revisão mostra a ficha inteira (`CharacterSummary full`) e a lista de pendências clicável.
- `0368de2`: avisos legíveis (`engine/warnText.ts`): escolha órfã diz o nome da vaga e o que estava nela; efeito não calculado vira frase, sem nome de elemento de regra do Foundry.
- `810f499`: no "Subir de nível", o cartão "O nível N pede" leva à escolha, e cada número que muda diz o motivo (`changeWhy`: "Treinado → Especialista · CON +1").
- `8baf312`: o nome de cada perícia abre o que ela faz e as ações dela, separadas em "Qualquer um pode" e "Treinado" (`components/skillRules.ts`, IDs Remaster da AON, Player Core cap. 4), cada ação com a descrição traduzida.
- `586824e`: aba Ações com "Todos podem fazer" (ações básicas, Player Core pp. 416-418) e "Quando a situação pede" (ações especiais).
- `5f3e878`: na aba Atributos, recolhido, o que cada atributo soma e suas perícias, o atributo-chave e o de conjuração, e os graus de proficiência com o valor no nível atual (Player Core pp. 11 e 17).
- `5e3433c`: o servidor aceita as etiquetas `[rules-…]` e `[condition-…]` (pelo nome, Darkvision casava a habilidade de monstro e Size a regra de familiar).
- `47b4a6e`: sentidos e tamanho abrem a regra do Player Core (pp. 421, 432-433) nos fatos da ancestralidade e no Resumo (`TermLink`, `ruleTerms.ts`).
- `80cb96a`: cada regra variante da mesa diz o que muda, com fonte e "Ler a regra"; Ancestry Paragon, Dual Class e Gradual Boosts marcadas Legado (só no Gamemastery Guide).
- `7a21ae2`: herança e subclasse mostram no seletor o que concedem (sentido, escolha, talento concedido, ataque, resistência, treinos); o cartão da herança perde o resumo em inglês cortado.
- `d02e0d1`: a bancada lê o item e o material escolhido.
- `25d4c4c`: a sub-escolha de valor de um talento abre o talento que a pede (as opções quase nunca são entradas do catálogo: 12 de 192).
- `8b29c28`, `0218bf1`: ficha do companheiro animal no Criador (PV, CA, ataques, perícias, sentidos), com o mesmo cálculo e bloco da Ficha.
- Build, lint, `build-engine`, `check-builder` (463 conferências) e `check-rolls` passaram. Conferido no Brave a 320, 375 e 1440 px com o catálogo real.
- `24e75fb`: descrição com tabela, título ou cabeçalho (materiais, itens com graus, runas) sai em parágrafos: linha de tabela com o nome das colunas e do grupo, variante com preço e volume. Antes vinha achatada numa linha. Afetava 2.937 entradas do catálogo (a maioria itens com variantes).
- Descrições velhas recarregadas: 6.363 linhas de `descriptions` (pt e en) geradas com o texto achatado foram apagadas, com backup, depois do deploy do parser. O inglês voltou pela `warm-catalog-descriptions.mjs --lang en`; o português pela fila em disco (`--spool`), traduzida por subagentes Haiku em duas rodadas e aprovada pelas conferências da carga (2.716 itens, 5 talentos, 16 opções). Ficaram 5 itens, 1 opção e 1 magia, traduzidos no primeiro clique. As 88 entradas afetadas dos pacotes do elenco (`public/descriptions/`) foram refeitas; os 8 nomes que o pacote não acha já faltavam antes.
- Catálogo `2026.12.1` importado e publicado (autorizado pelo usuário): 453 entradas alteradas, quase todas divindades com os dados de 9.16 (perícia, fonte divina, domínios, éditos, anátemas); nenhuma nova ou removida.

### 9.18 — Magias inatas de talento e herança (5.1)

- `beb01b2`: o catálogo lê do texto da AON as magias inatas de talentos e heranças (`innateSpells`, campo `innate`): as citadas, a escolha entre elas ou de uma lista de tradição (fixa ou do jogador), rank, vezes por dia, atributo e elevação por nível ou por grau de perícia (Arcane Sense). Das 306 entradas que falam em magia inata, 234 viram concessão; 63 têm frase que o leitor não entende e viram aviso com a frase da AON; o resto não concede magia (eidolon, conjuração de outra criatura).
- `29a5ef0`: o id legado citado no texto responde pela entrada Remaster que o substitui (a Seer Elf cita o detect magic `spell-66`).
- `3e849fe`: o motor monta um conjurador inato por fonte (Player Core pg. 298): treinado em ataque e CD, especialista no 12º nível, Carisma salvo o texto dizer outro atributo, truque na metade do nível e o resto no rank do texto. Escolhas viram pendência (`innate:<fonte>:<n>`, `innate-tradition:`). O retrato leva cada fonte com `innate: true`, como o Pathbuilder; a importação preenche as escolhas pelo conjurador inato do export; as listas das tradições inatas passam a ser carregadas.
- `f8b080b`: cartão por fonte na aba Magias (CD e ataque com a conta, atributo, magias com rank e vezes por dia, tradição à escolha, vagas que abrem o seletor filtrado) e no Resumo.
- Catálogo `2026.12.2` importado e publicado (autorizado pelo usuário): 280 entradas alteradas, nenhuma nova ou removida.
- `acb8a0c`, `8398283`: recorte de testes da 2026.12.2 e paridade dos inatos com o elenco. A Miranda bate; ficam registradas as fontes fora do catálogo Remaster (Aeromancer, Pinch Time, Advanced Targeting System) e a proficiência do Nathaniel, que o Pathbuilder tira da classe.
- Build, lint, `build-engine`, `check-builder` (480 conferências), `check-rolls` e `check-local-aon` passaram. Não conferido no navegador.
- Ainda aberto do 5.1: Mythic Magic (converte poder mítico, não é magia inata) e Arcane Breadth (espaço extra de arquétipo).

### 9.19 — Magias que a subclasse põe no repertório (5.4)

- `28d519f`: o catálogo lê da AON as magias que linhagem, mistério e mente consciente dão ao repertório (`grantedSpells`, de **Sorcerous Gifts** e **Granted Spells**). A Draconic tira a magia de cada tradição da tabela dos exemplares; os ranks da Elemental que dependem do elemento viram aviso, porque o app não pergunta o elemento.
- `7882247`: o motor põe essas magias no repertório espontâneo a partir do rank que a classe conjura. No Sorcerer, o dom ocupa a primeira vaga nova do rank (Player Core 2 pg. 147); no Oracle (Player Core 2 pg. 134) e no Psychic (Dark Archive pg. 9), elas somam fora das vagas. O retrato leva o repertório com as concedidas, sem repetir.
- `f3b43d4`: na aba Magias, as concedidas aparecem com o nome da subclasse e sem botão de tirar; contador e seletor contam só as escolhidas pelo jogador.
- Catálogo `2026.12.3` importado e publicado (autorizado pelo usuário): 29 entradas alteradas, nenhuma nova ou removida.
- `7491623`: recorte de testes da 2026.12.3; a paridade do elenco segue sem diferença nova.
- Build, lint, `build-engine`, `check-builder` (485 conferências) e `check-local-aon` passaram. Não conferido no navegador.
- Ainda aberto do 5.4: currículo do Wizard, elemento da Elemental, tamanho do repertório além das concedidas e o truque a mais do Loki (talento fora do catálogo Remaster).

### 9.20 — Criador como caminho principal, sem depender do Pathbuilder

Pedido do usuário: o Criador substitui o Pathbuilder por completo, e o legado vale enquanto não houver versão Remaster.

- **Legado vale por padrão.** `8087b27`: `allowsLegacyBook` permite todo livro legado salvo veto (`sources.deny`); o seletor esconde o legado que tem sucessor Remaster. `8375738`: a tela de regras da mesa vira uma lista única de livros, e desmarcar veta. `04a0dd7`: regra 8 do `AGENTS.md` raiz, BASE-DE-REGRAS §8 e REQUISITOS RN-14/RN-20.
- **Telas.** `f7e826f`, `02b3ad8`, `a27e3cc`: a Ficha, a Iniciativa e a Transformação listam toda ficha publicada da mesa (`usePublishedSheets().characters`), não só os presets; o JSON vira botão secundário. `82dd7c4`: a Início troca "Reimportar do Pathbuilder" por "Editar no Criador". `6372797`: na Ficha Virtual, o principal é "Criar ou editar no Criador" e o upload fica recolhido em "Trazer uma ficha do Pathbuilder". `96caf74`, `ead2905`: textos. Conferido no Brave headless em 320, 375 e 1440 px, em português e inglês, sem barra horizontal.
- **Regras que o elenco usa.** `7ef944e`, `28b1756`: arma favorecida da divindade do Cleric, pela classe e pela doutrina (Player Core pg. 112), exportada em `specificProficiencies`. `5c8b327`: upgrade que depende de ter um talento (`ownedPredicate`, Ranger Expertise com warden spells, Player Core pg. 152). `6214ea5`: magias de foco no rank da tradição delas. `3b35a84`: a importação deduz a salvaguarda do Path to Perfection pelo export. `c1d73ac`, `a613aae`: Breadth de arquétipo (Player Core pg. 223). `bb2fb0d`: armas de fogo e bestas do Gunslinger pelo `MartialProficiency`. `985a1b2`, `8c80941`: ikons, epítetos, táticas, runas, aparições e tese arcana com a contagem de cada classe (War of Immortals pg. 28 e 10, Battlecry! pg. 21, Impossible Magic pg. 43, Player Core pg. 192). `d46d7e9`: tamanho do repertório de arquétipo. `35c63c4`, `f3c4f01`: currículo da escola do Wizard (espaço a mais por rank e magias no grimório). `1a7d871`, `548e4d2`: Mythic Magic com proficiência mítica (War of Immortals pg. 83).
- **Importação do legado.** `5389dd2`: `import-rules.mjs --legacy`. Catálogo `2026.12.4` importado e publicado (autorizado pelo usuário ao aprovar o plano): 16.462 entradas novas, 3 alteradas; as 67 inválidas são registros da AON sem ID ou nome. O download do pacote do Foundry estourou os 15 min; a retomada usou `FOUNDRY_TARBALL` com o arquivo baixado pelo `curl` (sha256 `6fedef2efed69560`). Catálogo `2026.12.5`: a segunda passada levou o currículo (19 escolas), o Breadth (18 talentos) e o Mythic Magic.
- **Legado no motor e nos testes.** `3258623`: o id legado que tem sucessor Remaster responde pelo sucessor. `ac34d67`: recorte da 2026.12.5 com o legado; o `find` do teste prefere o Remaster, como o `byName`; 10 diferenças do elenco passaram a bater (atributos do Brukuthur e do Loki, Advanced Targeting System, Pinch Time, foco do Hearts Folly, Arcane Breadth do Nathaniel). `851817c`, `e075b61`: o "Aeromancer" do Pathbuilder é o Shory Aeromancer (Character Guide pg. 14); a proficiência inata dele no Nathaniel fica como "Pathbuilder fora da regra".
- **Avisos do elenco com o legado (C6).** Os efeitos não calculados das entradas legadas que o elenco usa não mudam número: Fleshwarp e Automaton escolhem tamanho, o voo do Arcane Propulsion é condicional e o Fighter Dedication só define o atributo da CD de classe.
- `check-local-aon`: 0 diferentes; do elenco, 450 descrições vêm do catálogo (eram 411) e 39 ainda da AON (eram 78).
- **Descrições em português do legado.** Faltavam 4.275 (talentos 381, magias 7, especiais 1.457, itens 2.430). Gemini/Groq até a cota do dia (Groq 429) e o resto pela fila com Haiku, 3 agentes por vez. As 26 que a conferência sempre recusava: o nome de livro "Quest for the Frozen Flame" contava como inglês esquecido (conferência corrigida em `556d2da`; a carga lista as pendentes em `a4af0fa`), e classe como palavra comum ("exemplar of", "fighters") ou nome de magia em minúscula, corrigidos à mão. O Adamantine (exemplar dracônico) tinha só o título no banco, também em inglês; gravado com tradição, perícia e dons. Cobertura em português: 100% de magias, talentos, especiais e itens.
- **Nomes em português do legado.** `116f166`: `build-spell-names-pt.mjs --spool`. `6454e0d`: 690 magias e 2.478 itens novos no `spellNames.pt.json` e no `itemNames.pt.json` (Haiku pela fila); o catálogo inteiro tem nome em português.
- **Ponta a ponta com legado** (verificação do plano): um personagem `teste-androide` em `arton-1515` com Android e Warrior Android (Ancestry Guide pp. 68-71, só legado) e Fighter do Player Core, criado (`build-create`), aplicado (`build-apply` + preparo até `ready`) e publicado. A ficha entra na lista da mesa com o `buildId`, e os leitores da Ficha/Iniciativa (`parseCharacterJson`) e da Transformação (`playerCharacterFromJson`) leem Android, nível 1, PV 20 (8 + 10 + Con) e os atributos certos, sem aviso de legado. Dados de teste apagados no fim.
- **Gabarito.** `39a07cf`: a regra da AON é o gabarito do motor; o export do Pathbuilder só testa a importação, e a divergência dele fica como "Pathbuilder fora da regra". `cf9dcd0`, `da9cd95`: regras novas no `AGENTS.md` do Criador e da Ficha; README.
- Build, lint, `build-engine` e `check-builder` (509 conferências) passaram.

## F10 — Endurecimento

- **10.1 Compilar no servidor: adotado.** No "Aplicar na mesa", o servidor recompila o `BuildState` salvo e usa o próprio retrato.
  - **Medição.** Carregar no servidor as listas de um personagem típico (núcleo, talentos, magias e as 11 listas de item) leva cerca de 1 s e 5 MB. Para uma ação rara, é aceitável. As listas ficam em cache na função quente, uma versão por vez.
  - **Como.** O motor TS vira `api/_lib/builder-engine.gen.js` (esbuild, 109 KB, sem dependência externa) por `scripts/build-engine.mjs`. O `check-builder` confere que o pacote está em dia e que ele dá o mesmo retrato do motor TS nos dez personagens do elenco.
  - **Mesmas listas dos dois lados.** O editor e o servidor decidem as listas por `needsOf`/`featListPaths` (`engine/catalog.ts`), sem React.
  - **Salvo antes de aplicar.** O cliente grava o pendente (`saveNow`) e manda o `rev`. Outro `rev` devolve 409 `stale`.
  - **O que fica do cliente.** O retrato não tem texto traduzido; só os avisos ficam os do cliente, no idioma de quem aplicou. Divergência entre o retrato do cliente e o do servidor é registrada no log. Sem catálogo ou com erro no motor, segue o retrato do cliente.
  - **`core/locations`** (catálogo `2026.11.12`, 12.241 entradas). É o mapa id → lista das entradas fora do núcleo. Com ele, escolhas salvas que moram fora das listas habituais passam a resolver, no editor e no servidor: talento de outro arquétipo, magia de outra tradição e divindade. Antes, a divindade do Eldarion e cinco magias do Thalos saíam como id no retrato.
  - **Talento concedido (`GrantItem`).** O pacote resolve o nome do talento para o id (`grantId`, catálogo `2026.11.13`). O motor informa em `missingRefs` o que não está nas listas carregadas, e o editor e o servidor buscam pelo `core/locations` e compilam de novo. Exemplo: o racket Avenger concede a Avenger Dedication (War of Immortals pg. 58), cuja lista o Rogue não carrega.
  - **Correção.** Só o compêndio de talentos (`feats-srd`) concede talento. O Fighter concede a ação Reactive Strike, e o índice completo punha na ficha um talento homônimo de outras classes; a Pathbuilder lista a ação como característica.
- **10.3 Catálogos por nome da Ficha: avaliado.** O catálogo de regras só cobre os ataques desarmados, e isso já está feito: a Ficha do Criador lê `covil.unarmed`, com caso no `check-rolls`.
  - `magicWeapons.ts` (perfis situacionais, como a Gloom Blade no escuro), `itemActivities.ts` (custo e frequência de ativação) e as relíquias guardam o que o catálogo não tem: o `ItemData` não traz ação nem frequência.
  - Esses catálogos ficam na Ficha, que segue servindo também as fichas de upload do Pathbuilder.
- **10.4 Base local antes da AON (passo 1 de 3: os dados).**
  - O que mudou: coluna `rules_entries.aon_source` (migration `fonte_aon_no_catalogo`, aplicada) com o `_source` cru da AON, menos o `markdown` (que já tem coluna) e os campos só de busca e de renderização. As 17.613 entradas Remaster foram reimportadas.
  - Teste (`scripts/check-local-aon.mjs`): para os 503 nomes de descrição do elenco, acha a entrada na AON como o pipeline acha e compara com a mesma entrada no banco.
  - Resultado: 436 cobertas, todas com documento e parse idênticos. 53 ficam fora do banco: livros legados (Advanced Player's Guide, Character Guide, Secrets of Magic…), páginas de regra e de categoria. 14 não estão na AON.
- **10.4 passo 2: as descrições leem o catálogo primeiro** (`rules-local.js`).
  - `feat-core.js` (talentos, características, itens) e `spells-core.js` usam `bestAonHit`: por categoria, o nome exato no catálogo e, sem ele, a AON. O `gear-core.js` busca o lote no catálogo e só o que falta vai à AON. A busca sem categoria segue só na AON. `RULES_LOCAL=0` desliga.
  - `check-local-aon.mjs` roda a mesma escolha com e sem o catálogo. Nos 503 nomes do elenco: 488 com a mesma entrada e o mesmo texto, 0 diferentes, 365 vindos do catálogo e 15 sem entrada. Os 24 equipamentos são iguais.
  - O teste achou e corrigiu três desvios. Na busca sem categoria, o catálogo trazia homônimos de qualquer categoria ("Occult" traço × exemplar dracônico). Num empate de data entre variantes, a ordem decidia; agora ordena por `aon_id`. E faltava aparar o nome: a AON grava `"Fortitude Expertise "` (Psychic, Dark Archive Remastered), e nenhum caminho reconhecia o nome exato.
  - De ponta a ponta, um talento e uma magia saíram do catálogo em 162 ms e 56 ms, sem chamada à AON.
  - Antes da busca sem categoria entram, só por nome exato, armas, armaduras, escudos, relíquias e opções de classe (instinto, racket, chamado, ordem, estudo híbrido…). O catálogo passou a cobrir 411 nomes, contra 365 antes. Medi contra o comportamento antigo, com a lista velha e só a AON: a única mudança foi o Scroll Robes do Woyd (Treasure Vault Remastered), que antes ficava sem descrição. Se as categorias novas também aceitassem acerto aproximado, cinco escolhas piorariam ("Wish for Luck" viraria exemplar dracônico); por isso só nome exato.
- **10.4: onde parou.** 411 dos 503 nomes do elenco vêm do catálogo, e 78 ainda da AON:
  - livros legados (Core Rulebook, Advanced Player's Guide, Character Guide, World Guide, Ancestry Guide, Secrets of Magic, Rage of Elements…);
  - categorias que o catálogo não guarda (páginas de regra, perícias, páginas de categoria);
  - acertos aproximados, que por desenho seguem na AON.
  - Os livros legados ficam fora de propósito: pela BASE-DE-REGRAS §8, o livro legado só se importa quando uma mesa o libera, e hoje nenhuma das duas libera (`legacy: false`, sem `sources.legacy`). Quando uma liberar, o administrador importa o livro (`import-rules.mjs --source "<livro>"`) e o `check-local-aon` mostra o ganho.

### Descrições bilíngues do catálogo

- **Ancestralidades concluídas.** As 48 páginas de `core/ancestries` estão no banco em PT-BR e inglês. A carga usou as páginas completas, incluindo regras que vinham depois do corte de 4.000 caracteres. A API de produção confirmou 48/48 por idioma. A conferência incluiu pontos de vida, deslocamento, idiomas, dados e amostras dos efeitos de ancestralidade.
- A tradução usou os provedores do projeto e, para parte da prosa, o [OPUS-MT](https://aclanthology.org/2020.eamt-1.61/) de Jörg Tiedemann e Santhosh Thottingal, via Argos `translate-en_pt-1_9` ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), com conferência da mecânica contra a fonte.
- **Páginas-base de classe concluídas.** As 28 páginas de `core/classes` estão completas no banco em PT-BR e inglês. A API de produção confirmou as duas versões, os níveis das características e os valores das 820 linhas numéricas das tabelas. A carga combinou a tradução de prosa em lote com a revisão de trechos mecânicos pelo tradutor do projeto.
- **Características e opções de classe carregadas.** As 746 características e 410 opções de `core/class-features` estão no banco em PT-BR e inglês. A API de produção devolveu 1.156 IDs e 2.655 chaves por idioma, contando as chaves antigas que identificam uma única entrada. A revisão separou os 37 grupos de homônimos, recuperou as quatro inovações extensas e conferiu os números das traduções.
- **Uso por ID no Criador.** A busca, o cache e a exibição já tratam a chave nova no código local. O seletor em produção passa a usá-la após o deploy. O inglês veio da AON, e o português reaproveitou as traduções válidas e usou o tradutor do projeto e o OPUS-MT para preencher as lacunas.
- **Heranças, antecedentes e divindades carregados.** O banco tem 250 heranças, 278 antecedentes, 453 divindades, 61 domínios e 18 grupos de divindades em PT-BR e inglês. A API de produção confirmou 1.060 IDs e 2.092 chaves de consulta por idioma. As amostras conferidas incluem aumentos de perícia, santificação condicional, magias de domínio apócrifas e restrições de forma nas magias concedidas. O Criador passa a consultar variantes homônimas de antecedentes e divindades por ID após o deploy.
- **Páginas de arquétipo concluídas.** As 184 páginas de `core/archetypes` estão completas no banco em PT-BR e inglês. Substituem o português antigo, cortado em 4.000 caracteres em 120 das 157 páginas que existiam. A carga usa o markdown completo, sem a lista de talentos nem a seção "Additional Feats", porque a lista publicada já traz o nível ajustado. Os arquétipos de classe mantêm a tabela de espaços de magia e o nível de cada característica no título. A API de produção confirmou 184/184 por idioma e os números de 855 blocos. A amostra do inglês confere com a AON, e o Battle Harbinger foi revisado credo a credo.
- O português passa por um portão de nomes de classe, porque o tradutor gerou "Linos" para *rogues* e "Rastreadores" para *rangers*. Bloco reprovado é retraduzido com glossário só nesta carga, já que mudar o preâmbulo trocaria a chave de todo o cache `translations`.
- **Talentos por ID concluídos.** O Criador pede o talento como `Nome [feat-N]`, porque 42 nomes têm mais de um ID (por exemplo, `Firework Technician Dedication`, feat-3245 e feat-8528) e a chave antiga pelo nome podia guardar a edição legada. O nome simples continua gravado para a Ficha, mas só quando é único no catálogo e igual ao payload do ID.
  - O inglês e o português estão completos: 4.846/4.846 IDs e 4.762/4.762 nomes simples em cada idioma. A API de produção resolve os homônimos pelo ID, como Incredible Sprint de Howl of the Wild e de Feybound.
  - Rodadas do português: a primeira gravou cerca de 1.500 talentos; a segunda, só com o Gemini 3.5 e o Groq (o 3.1 seguia esgotado), cerca de 1.460; a terceira, com os dois Gemini livres, gravou os 1.856 que faltavam. A primeira passada da terceira gravou 1.789 talentos sem esgotar o 3.5 nem o Groq. Só o 3.1 chegou a 429. Por isso, o teto diário com os dois Gemini fica acima de 1.800 talentos, mas a rodada não mediu o máximo. As outras três passadas gravaram os 67 que o portão de números ou o cache seguravam.
  - O Gemini 3.5 Flash-Lite às vezes converte pés em metros (30 feet → 9 metros), ao contrário do primeiro teste. O portão de números da carga reprovava essas respostas, mas a retradução do reparo as aceitava. Agora ela exige os mesmos números e passa ao Groq (`962632c`).
  - 30 talentos voltavam sempre com `translationPending`: o lote de tradução gravou no cache `translations` a prosa devolvida em inglês, e cada nova consulta relia esse texto. A carga agora retraduz esse campo por parágrafo, sem cache (`e6f6649`).
  - A conferência de produção, só leitura, pegou as chaves por ID e os nomes simples, em lotes de 200 com `storedOnly`. Não achou divergência de nome, fonte, nível, ações ou números entre o português e o inglês do ID, nem descrição igual ao inglês. 75 pré-requisitos curtos ainda vinham do inglês do cache ("Warrior Automaton heritage", "Master in Occultism", "weapon innovation") e foram retraduzidos; 13 seguem em inglês porque são só nomes de talento e característica.
  - A amostra contra a AON (Bon Mot, Coven Spell, Go With the Flow, Battle Cry, Hunting Snag) confere nível, ações, fonte, pré-requisitos, gatilho, frequência, alcances e graus de sucesso. Duas traduções foram corrigidas à mão: Coven Spell dava o bônus pelo "seu círculo" em vez do rank da magia, e Hunting Snag tinha "garra ou garras" para *claw or talon*.
  - As correções de tradução feitas na Ficha valem também no Criador.
  - Commits: `253fd75` (consulta por ID das opções de classe, origem e divindade), `a4c71d6` (carga por lista: runas, ancestralidades, classes, arquétipos e opções), `5780f06` (talentos por ID), `b44ecb8` (correção da Ficha no talento com ID), `962632c` e `e6f6649` (reparo da carga).
- **Cadeia de tradução com o Gemini 3.5 Flash-Lite** (`00615f6`). Cada modelo do Gemini tem cota diária própria, e a carga dos talentos parou com a do 3.1 esgotada. No Groq não havia ganho: os três modelos de texto da conta têm o mesmo teto (1.000 pedidos por dia e 8.000 tokens por minuto).
  - O 3.5 entrou em segundo lugar, antes do Groq. A estimativa é de 20% a 100% mais traduções por dia, provavelmente perto de 50%. Pedidos por dia passam de cerca de 2.500 para cerca de 3.000, e a capacidade do Gemini dobra. É o Gemini que atende os lotes grandes que o Groq recusa (413) e que traduz com menos termos em inglês. A cota gratuita de cada modelo não é publicada pelo Google. A terceira rodada dos talentos passou de 1.800 sem esgotar o 3.5.
  - Ficaram de fora, depois do teste com um talento real: o Gemma 4 (20 a 50 s por pedido, devolve o raciocínio, deixa "Will save" e sobrecarga frequente), o Qwen 3.8 do Groq (converte pés em metros) e o Gemini 2.5 Flash-Lite (indisponível para contas novas).
- **Magias e rituais (completo).** A chave continua sendo o nome, que é o que a Ficha e o Criador pedem. Os 24 nomes com dois IDs (15 magias e 9 rituais) são a edição antiga, ou da revista, e a errata ou reimpressão Remaster; os 24 resolvem para a edição Remaster, a mesma do inglês gravado.
  - O inglês está completo: 1.374/1.374 magias e 133/133 rituais. Os rituais estavam com 0/133: o payload não trazia conjuradores secundários, testes primário e secundários, alcance, área, alvos, duração nem o efeito elevado (48 rituais), que a AON guarda fora da prosa. O servidor passou a levá-los, e a descrição os mostra (`0665972`).
  - A AON passou a pôr modelos de link nos campos `*_raw` (`5-foot {{rules 2387 "emanation"}}`), que apareciam crus na área de 137 magias e 7 rituais. O texto do link substitui o modelo (`aca93e1`), e a carga refaz a entrada que ainda o tiver (`1aa6200`).
  - A carga nova (`25ab7e4`) confere o português contra o inglês campo a campo: números da prosa, dos metadados e de cada efeito elevado, os campos do ritual, fonte, nível e ações. Das 98 traduções antigas do catálogo, 92 passaram; 6 estavam em metros e voltam para a fila.
  - Primeira rodada: gravou os 133 rituais e 449 magias e parou quando a cota acabou (os dois Gemini em 429, Groq 429 e 413); o Gemini 3.1 já vinha esgotado pela carga de talentos do mesmo dia. A amostra contra a AON (Acidic Burst, Animal Form, Control Weather, Clone) conferiu; o Control Weather tinha dois erros de digitação, corrigidos à mão.
  - Segunda rodada (2026-12-01, cota renovada): fechou os 5 rituais e 851 das 854 magias, com os dois Gemini livres. O Avatar descreve a forma de cada divindade num parágrafo de 54 mil caracteres, que estoura todos os modelos; a carga passou a traduzir bloco gigante em trechos e a tentar cada trecho até 3 vezes (`62886c0`). Com isso, 1.374/1.374 magias e 133/133 rituais passaram na conferência de então.
  - A amostra achou tradução parcial que a conferência não pegava: frases inteiras em inglês na prosa (False Nature, Fey Form, a tabela de formas do Animal Form) e metadados misturados palavra a palavra pelo glossário `translateMetadata` ("1 criatura, plus any number of additional criaturas", "Society ou Legal Lore"). A conferência agora reprova palavra funcional inglesa na prosa (`0229989`, `f029e9a`, `11f17e3`) e, nos metadados curtos, qualquer palavra do inglês que reaparece, salvo as escritas igual nas duas línguas e os nomes próprios (`9247623`, `4ad81c1`); a retradução da carga leva o nome das perícias da ficha (`07cd673`). Três rodadas de correção refizeram 171 magias e os rituais da prosa e parte dos metadados, até os dois Gemini esgotarem de novo.
  - Terceira rodada (2026-12-02, cota renovada, só o Gemini 3.5 e o Groq): as 150 magias e os 13 rituais pendentes, todos de metadado curto, passaram, e não houve erro de tradução no log. Antes da rodada, a conferência passou a aceitar o nome da própria magia em minúscula (`822752e`), e a carga passou a gravar o texto em NFC, porque o Avatar e o Fey Form tinham acento decomposto (c + cedilha combinante) que a busca por texto não acha (`23cb00d`); o Avatar foi normalizado no banco, o único caso restante na v13. Perfume, yuzu e sakaki se escrevem igual nas duas línguas (`0157726`).
  - Correções à mão, todas aprovadas pela conferência antes de gravar: "Distanciar a magia" (Dismiss) no Animal Form virou "Dismiss a magia", a forma mais usada (44 magias); "Dança 1d12" no Fey Form virou "Dano 1d12"; "sustentada for até" virou "sustentada por até" (3 magias); "(especialista)" virou "(perito)" em 8 rituais; "Perícia Sociedade" virou "Sociedade" no Geas.
  - Estado: português completo, 1.374/1.374 magias e 133/133 rituais. A conferência de produção, só leitura, aprovou todos. A amostra contra a AON (False Nature, Chain Lightning, Bind Undead, Cloak of Light, Transmigrate, Geas, Rune Trap, e antes Avatar, Banishment, Dream Message, Glance of the Divine e Atone) confere rank, fonte, alcance, área, alvos, duração, defesa, testes e custo.
  - Limites conhecidos da conferência: "for" é palavra portuguesa e só a forma "sustentada for até" foi procurada; a tradução de Dismiss varia entre "Dismiss", "Dispensar", "Dissipar" e "Encerrar".
  - Achados na conferência da tela: o detalhe do seletor do Criador não abria no celular desde o redesenho (`61e7833`), e o sinal de menos sumia das penalidades na Ficha e no Criador (`bb2415e`).
- **Equipamento, relíquias, companheiros, ações e idiomas (em andamento).** A etiqueta de idioma, companheiro, familiar e relíquia de conjunto passou a ser reconhecida: sem ela, todo idioma abria a página "Languages" e "Antelope [animal-companion]" casava o talento Animal Companion (`8945856`). A carga conferida das magias virou a de toda lista da etapa: o inglês tem de ser o documento do nome pedido, os campos de ritual só valem no ritual, e em `core/actions` ficam de fora as ativações de item que a AON guarda com o custo no lugar do nome (`902d9ea`).
  - Escopo: `items/*` (menos runas, já completas), relíquias, companheiros animais, familiares, as 343 ações de verdade de `core/actions` e os idiomas. Glossário, remaster e fontes ficam de fora: o app não os abre como descrição. Os idiomas não têm texto na AON além do nome, da raridade e da fonte.
  - Inglês: completo nas 14 listas, 5.099 entradas.
  - Português, primeira rodada (parada em 2026-12-02 com a cota do Gemini e do Groq esgotada): 1.031/5.099 passam nas conferências. Completos: idiomas 41/41, materiais 59/59, armaduras 185/185. Quase completos: companheiros animais 72/76 (Boar, Elk, Giant Wasp e Thorngrip Shuffler pendentes), familiares 109/110, relíquias 104/105, ações 330/343. Parciais: escudos 85/132, armas 29/511. Por começar: equipamento geral 2/493, itens empunhados 0/465, vestidos 7/607, cajados e varinhas 1/387, consumíveis 7/1.585.
  - Ritmo: cerca de 1.000 entradas por dia de cota; faltam cerca de 4.000, ou 4 dias.
  - Português, segunda rodada (parada em 2026-12-03 com a cota no fim, a ~30 entradas por hora): 1.844/5.099. Completos também: armas 511/511, familiares 110/110, relíquias 105/105. Quase completos: companheiros animais 74/76 (Boar e Thorngrip Shuffler), escudos 131/132 (Sanguine Klar), ações 330/343 (as mesmas 13 falham nas duas rodadas: Arrow Splits Arrow, Destructive Vengeance, Drink of my Foes, Enlightenment in Adversity, Flash of Grandeur, Glimpse of Redemption, Iron Command, Liberating Step, Reap the Field, Retributive Strike, Selfish Shield, "Strike, Breathe, Rend", Tail Escape). Parcial: equipamento geral 282/493. Por começar: itens empunhados 1/465, vestidos 7/607, cajados e varinhas 1/387, consumíveis 7/1.585.
  - Faltam 3.255, ou cerca de 4 dias de cota no ritmo das duas rodadas (~800 a 1.000 por dia).
  - Português, terceira rodada (parada em 2026-12-06 com o Groq em 429 e os Gemini esgotados): 3.245/5.099. Completos também: ações 343/343, companheiros animais 76/76, escudos 132/132, equipamento geral 493/493. Quase completos: itens empunhados 464/465, vestidos 601/607. Parciais: cajados e varinhas 86/387, consumíveis 39/1.585.
  - As 13 ações que falhavam reprovavam no metadado curto por palavra escrita igual nas duas línguas (aura, celestial, tuatara, bugbear) e por nome de item em minúscula no fim do campo ("Strike with the  unfailing bow"); a conferência passou a aceitá-los (`4065d0c`). Correções à mão, aprovadas pela conferência antes de gravar: "aura do seu champion" virou "sua aura de campeão" em 5 gatilhos de campeão, "ovarem" virou "ousarem" no Iron Command, e o "(grabbed)" saiu do Tail Escape.
  - Faltam 1.854, quase todas nos consumíveis: cerca de 2 dias de cota.
  - Português, quarta rodada (2026-12-06, sem cota de provedor): **5.099/5.099**. A carga ganhou o `--spool` (`4a39abb`, `6d9f4dc`): em vez de chamar Gemini/Groq, grava os prompts numa fila em disco; subagentes do Claude Code respondem, e a passada seguinte lê as respostas pelas mesmas validações e conferências antes de gravar. O Haiku respondeu os lotes de cajados e varinhas (301) e de consumíveis (1.546), e o Sonnet, os 25 prompts de reparo que o Haiku não passou (Beast Staff, Cythbikian Staff, Zealous Banner, Druid's Crown, Graverose Garland, Snarling Badger e outros 13, quase todos com nome próprio em minúscula).
  - Ajustes do spool durante a rodada: lote sem resposta não vai ao reparo, que enfileirava o mesmo texto duas vezes, com o glossário longo em cada parágrafo (`fd97b19`); a resposta vale por trecho, porque a carga reagrupa as pendentes de 6 em 6 e o prompt do lote muda quando parte delas já foi gravada (`5393ec0`); o `split` não apaga os chunks antigos.
  - Custo: 43 subagentes Haiku de ~90 a 150 mil tokens cada (cerca de 45 mil são fixos, por isso os chunks de 80 mil caracteres) e 2 Sonnet de ~55 mil. A amostra (Elixir of Life, Alchemist's Fire, Snarling Badger) confere termos, números e condições; o Haiku mantém "staff" em inglês, como o preâmbulo pede para nome de item.
  - Catálogo de itens em português (2026-12-07). O "Adicionar à mochila" mostrava o `summary` do catálogo, que só existe em inglês, e não a descrição já traduzida no banco; o detalhe passou a usar `DescriptionContent` com `descriptionRequest`, como os outros seletores. Os nomes de item não tinham tradução em lugar nenhum (o `name` do pacote é a chave e fica em inglês): o `itemNames.pt.json` (4.659 nomes, chunk próprio carregado sob demanda) passa pelo `itemName`/`useItemNames` no catálogo, na mochila, na bancada e nas runas, e as categorias da AON, pelo `itemCategoryLabel` (`323d137`, `50b01f1`). O mesmo commit do catálogo tira o preço de dentro do "Comprar", que cortava, fixa quantidade, custo e botão fora da rolagem e põe a gaveta do item acima do diálogo no celular, que abria invisível atrás dele (`1d94128`, regras em `cf32a67`). O `build-spell-names-pt.mjs --items` traduziu 850 nomes antes do 429 dos provedores; os 3.809 restantes saíram de 8 subagentes Haiku (~75 mil tokens cada) com o mesmo glossário, revisados por amostra e por colisão de nomes (`45cdf2d`).

#### Tamanho do que falta

Medido com `--coverage` no catálogo 2026.11.14 (descrições v13). Na etapa 6, "no banco" só conta presença: as entradas antigas podem estar cortadas, como estavam as de arquétipo, e precisam passar pelas conferências da etapa.

| Etapa | Entradas | Inglês | Português |
| --- | --- | --- | --- |
| 1–3. Ancestralidades, classes, opções de classe, heranças, antecedentes, divindades | — | completo | completo |
| 4. Arquétipos e talentos | 184 + 4.846 | completo | completo |
| 5. Magias e rituais | 1.374 magias + 133 rituais | completo | completo |
| 6. Equipamento, relíquias, companheiros, ações e referências | 5.099 nas 14 listas da etapa | completo | completo |

- **Magias e rituais**: completos. Somadas as três rodadas, a etapa levou 2 dias de cota.
- **Equipamento**: completo nas duas línguas. O português terminou pela fila em disco (`--spool`), respondida por subagentes, sem cota de provedor.
- Somadas as conferências e correções, o roteiro deve fechar em uma a duas semanas.

## Plano de correções (PLANO-CORRECOES.md) — ondas 0 a 2 concluídas

Implementação em Sonnet e revisão em Opus no Claude Code (Sol e Astra no Codex). A jornada completa pela interface com publicação real continua pendente: o modo local não publica.

- **Ondas 0 e 1 (Codex).** Histórico de pré-requisitos no nível de aquisição, vagas de magia por fonte, navegação por vaga em aberto e companheiros por concessão (`812cf78`, `3094993`, `887cc79`).
- **2B — editor de magias.** Saldo por rank, explicação por fonte, avisos com causa e correção, troca conferida, repetir preparação, tirar excesso e remover escolha sem fonte ou em campo inválido, sempre por clique (`0618799`).
- **CD de arquétipo.** Vale a maior graduação de magia entre arquétipo e classe, e a Psychic Dedication usa o atributo do pré-requisito, com escolha preservada na importação. Cerosqualhanthallas e Nathaniel passam a 28 e Loki a 22, como no Pathbuilder (`87311ae`, `24cd1b0`).
- **2C — revisão.** A Revisão leva à primeira pendência ou aviso, o diálogo de aplicar agrupa por seção e cabe em 320 px, e o pré-requisito mostra a perícia traduzida (`d856ff3`, `0dd9253`, `07d9aab`).
- **2A — publicação.** `check-builder-server.mjs` percorre a cadeia real em arton-1515 com `teste-*`: conflitos, permissões, isolamento entre mesas, gastos e reaplicação, e os dez personagens com servidor igual ao cliente. Limpa e confere resíduo (`2af475a`).
- **Testes.** O total do `check-rolls` ficou estável (`5cfdc24`). `check-builder` com 526 conferências, incluindo as suítes de histórico, navegação, magias, editor e publicação.
- **3A — evolução de nível (onda 3).** XP com limiar da mesa ou avanço por história, sem débito duplo, prévia nível a nível e redução que preserva escolhas (`c7791f5`); assistente montado no BuilderMode e progressão da mesa respeitada (`7108c48`).
- **3B — companheiros.** Evolução do companheiro preservada na importação e habilidades do familiar vinculadas à origem, com `check-builder-companions` (`eeb8947`).
- **3C — entrada.** Comparação de classes e troca de classe confirmada no mesmo rascunho, com `check-builder-entry` (`2cae071`). O branch `wip/criador-onda-3` foi integrado e apagado.
- **Onda 4 (P2), revisão pendente.** Excessos de aumentos e idiomas no ponto da escolha (`9dc312c`); saldo parcial na sacola com item sem preço (`018d6e1`); kits de classe publicados com preço da fonte, soma dos itens e prévia editável (`348b491`), e as opções de cada página com a arma favorita da divindade, mais testes de compra, saldo e melhoria de runa (`8639a69`); conta dos treinos livres de perícia por classe, INT e repetição (`b53e251`); termos de cada etapa pelas páginas da AON (`f0f5861`). Falta o campo "Access" da AON no catálogo. Os 16 kits conferidos no catálogo publicado: a soma bate com o preço em 14; Rogue já difere na AON e o preço do Sorcerer inclui as opções.
- **Pendências da onda 2.** Troca direta nos chips de currículo, assinatura, foco e inatas; Bardo 1→3 e troca de patrono pela interface; Hedge Mage e dedicações com magia "for these spells" sem conjurador.

## O que falta (consolidado)

A lista única do que segue aberto. Os "Pendente" de cada fase acima são o registro de quando surgiram; resolvidos
desde então: progressão da doutrina do Cleric, conjuradores de arquétipo e "Trocar talento" a partir da Ficha.

**Depende de pessoas**
- M1: conferir um nível 1 de cada classe do elenco contra a regra da AON (PV, CA, salvaguardas, Percepção e perícias); o Pathbuilder deixou de ser o gabarito (9.20).
- M3: aceite com o GM e um jogador de cada mesa.
- M4: um personagem novo por mesa criado do zero no celular; subir de nível em menos de 5 minutos; CA-02 e CA-06.

**Onda 5 (P3), lotes A, B e C, e onda 6.** Matriz de cobertura por classe, ramo e nível contra o gabarito da AON, no catálogo publicado (`b277d55`; resultado em [MATRIZ-COBERTURA.md](MATRIZ-COBERTURA.md)). Correções que ela achou: Stylish Tricks (`3ac189d`), Gunslinger (`e684111`), Masterful Hunter (`561a84f`), Warpriest no 13º (`1885f03`), Ruffian (`572bfc4`). Graduações de cada nível contra a página da classe (`98813da`); aliases do Inventor, Swashbuckler e Thaumaturge para a próxima importação (`835742e`). Avanço × criação direta em 236 subclasses (`d77d116`); magias por dia contra a tabela de cada classe (`0ccdbbe`); efeitos situacionais revistos (`184d330`, `a667d62`, `a8c1efd`, `564a11e`). Lote B: auditoria de dedicações em 354 arquétipos ([MATRIZ-ARQUETIPOS.md](MATRIZ-ARQUETIPOS.md)); exceções da trava (`940766e`), importação apara listas (`4308a1e`), pré-requisitos (`7c70e85`), destino mítico (`eefd8c4`), variantes não calculadas avisam (`dd06825`), arquétipos de classe (`5e84c77`, `b2e1610`), vagas e ABP (`8c80b4b`), livro da dedicação (`7846f3a`). Lote C: eidolon e construto avisam que as estatísticas não são calculadas e têm matriz própria (`ea105c0`, `a844ffa`); catálogo × AON por categoria (`440223a`). Onda 6: paridade do servidor no percurso (`e65baa8`), alvo de toque do Resumo (`6da0904`), nome de magia caseira (`6dd2d0e`). Pendências antigas: laços do `check-rolls` (`4c19b71`), CD da Fonte independente (`ad63f12`), conjuradores de arquétipo fora do molde (`7b34ef6`, `ef2a3fb`), troca direta nos chips (`46f162c`). Catálogo reimportado e publicado (2026.12.6 e, com os livros de nome quebrado na AON, `10bb1de`, 2026.12.7); os itens "aguarda importação" saíram da matriz (`d99699e`). O script da auditoria de arquétipos entrou em `72998e8`. Depois do push: Mythic Magic oferece magia de qualquer tradição e a importação traz as três escolhidas (`325d42f`), achado com a Heal do Nathaniel. Escolha por etiqueta do Foundry (escola da Wizard Dedication e afins) oferece só a opção de classe (`0c3b0c7`). Revisão das regras de criação: o grimório do Wizard confere o rank das magias em cada nível de aquisição (`3941129`); conjuração mista do Animist, eidolon e construto calculados no Criador e mostrados na Ficha (`971eda3`, matriz em [MATRIZ-COMPANHEIROS.md](MATRIZ-COMPANHEIROS.md)). Modelo: Opus 5.5, implementação e revisão na própria sessão; revisão independente pendente.

**Auditoria das classes das duas mesas** ([AUDITORIA-CLASSES-DAS-MESAS.md](AUDITORIA-CLASSES-DAS-MESAS.md), `f5b9652`). As 9 classes publicadas e os arquétipos delas, contra a AON: Additional Lore e talentos repetíveis (`becbf55`, `ed96154`), divindade da mesa e troca de treino das dedicações (`ed96154`), talento de classe na vaga de arquétipo (`fcdd030`), origem, ordem druídica e importação (`e528731`), foco e conjuração inata (`fece997`), antecedente e Skilled Human (`99d05b9`), idiomas (`acfee6c`), escolhas com flag em camelCase que se perdiam ao salvar (`308ca4f`), subclasse do Remaster (`c257344`), fonte divina com divindade da mesa (`dfe9ada`). Os 10 rascunhos das mesas foram reparados em produção com backup (`d7f6bf1`, `f283227`) e sobem até o 20º sem órfã. O que fica está na seção "O que fica" da auditoria. Depois: escolha da herança fora do reparo (`4943303`); as 10 fichas aplicadas na mesa pelo mesmo caminho do "Aplicar na mesa". O Thalos subiu ao 11º sem pendência, com as escolhas feitas pela regra do Psychic (Toughness, Sociedade, Cast into Time, assinaturas da Oscillating Wave). O Nathaniel foi aplicado com as pendências do jogador.

**Itens com grau** (achado na mesa: o Elixir of Life do Nathaniel foi consumido sem curar). A AON tem uma segunda página do grupo, sem preço, sem cura e sem filhos, que escapava do catálogo (26 itens, quase todos alquímicos): escondida (`8bb9548`). Item sem grau no inventário avisa `ITEM_NO_GRADE` (`8fcae69`). A importação pega o grau com preço de mesmo nome (Bands of Force, Healer's Gloves, Clockwork Shield, Cloak of Illusions, Arachnid Harness), e o nome legado, que a AON dá a todos os graus do elixir, não escolhe grau (`3f30fd9`, `92af68e`). Os rascunhos de Ceros, Nathaniel, Loki e Miranda foram religados ao grau com preço, com backup; o retrato não mudou.

**Pendências do elenco zeradas.** Idioma da ancestralidade não conta (`140a877`), tamanho à escolha importado (`e97ad0e`), nível das chaves no reparo só por formato de vaga (`6eaf728`). As escolhas que o Pathbuilder não registra foram feitas pela regra e estão na auditoria.

**Entrada do Pathbuilder removida** (passo 0 da [próxima sessão](AUDITORIA-CLASSES-DAS-MESAS.md#próxima-sessão-o-resto-das-classes-sem-pathbuilder)). Os testes partem dos estados do elenco congelados em `scripts/rules-data/cast-states.json` (`02e17f8`): o `check-builder` passou de 727 para 718 conferências, todas as 9 que saíram testavam só exportar e reimportar (Animist, Bloodrager, War Mage, Runelord, relíquia, grau de item), e o `check-builder-server` deixou a reimportação e põe o elenco na mesa por `build-create` e Aplicar na mesa. Saíram a interface (`27aeceb`: importar no Criador, envio de JSON e diálogo de publicar na Ficha, `?importar=`, textos da Iniciativa, Início e vitrine), a conversão de ficha publicada em build no servidor (`581960e`) e o importador do motor com os scripts que o usavam (`c5ca3df`). O `check-builder-server` segue com uma falha que já existia: Pinch Time do Ceros com CD 24 contra 22 da ficha antiga (achado 4 da auditoria).

**Classes do zero no Criador** (passo 1 da próxima sessão). O `scripts/check-builder-classes.mjs` faz um personagem de teste por classe fora do elenco (20), com subclasse e dedicação comuns, sobe do 1º ao 20º pelo avanço de nível preenchendo as escolhas com o `scripts/builder-autofill.mjs`, e o cria, aplica e lê pela Ficha na mesa `arton-1515` (slug `teste-classe-*`, apagado no fim, sem resíduo). O resultado fica em [CLASSES-DO-ZERO.md](CLASSES-DO-ZERO.md) (`3a92b8b`): as 20 passam no servidor e na Ficha, e as pendências que o preenchedor não fecha são achados do motor para o passo 2. Achados no caminho: o pré-requisito "or or" da AON (Celestial Magic) estourava a pilha (`ffcf3fa`), e o treino de perícia do estilo do Swashbuckler e da linhagem do Sorcerer não contava por causa do predicado do Foundry, o que deixava o Stylish Tricks sem a perícia do estilo (`a8e4b7a`). Ficam para o passo 2: o ChoiceSet que escolhe magia ou arma (Diverse Mystery, a arma concedida do Barrow's Edge) vira escolha de talento, e o ChoiceSet com `predicate` aparece mesmo quando a opção de origem não o pede.

**Classes contra a AON** (passo 2). A matriz contra a tabela de avanço da AON segue sem divergência, e os pendentes caíram de 1278 para 1178 células. O passeio de todos os ramos passa (210; eram 236 porque o seletor oferecia as edições legadas já substituídas), e as 20 classes do zero ficam sem pendência. Corrigido: o ChoiceSet que escolhe magia ou arma abria um seletor de talentos e agora avisa, e o que depende de outra escolha da mesma entrada espera por ela (`ec86d09`). O seletor deixou de repetir a opção com edição legada sem vínculo na AON (ways, inovações, eidolons, estudos híbridos, kits) e a reimpressão Remaster (Time, The Unseen Broker) (`25cf419`). O Animist parou de avisar conjuração mista, que o motor já calcula (`8064c0e`). Vão para o passo 4 as bombas do Alchemist, sem golpe porque o catálogo não as traz como arma, e as magias variáveis das linhagens Elemental e Genie. Matriz e classes do zero regeradas (`MATRIZ-COBERTURA.md`, `CLASSES-DO-ZERO.md`).

**Ajustes "(da Ficha)" zerados** (passo 3). Nenhum build do elenco tem mais ajuste. O motor passou a ler a MartialProficiency que nomeia armas: o Monastic Archer Stance dá longbow e shortbow e sobe com o Expert Strikes, e o Elven Weapon Familiarity põe longbow, rapier e shortbow no rank das simples (`bbb9c3c`). Os rascunhos de Woyd, Miranda e Hearts Folly perderam ajustes que o motor já cobre ou que não valiam (conjuração primal sem magia primal). O do Nathaniel teve a distribuição de perícias refeita pela ficha publicada do 10º, e o do Loki trocou o rank congelado de Roubo por um aumento extra no 1º, que é o treino do Weight of Experience. Backup em `backups/`, e o detalhe na [auditoria](AUDITORIA-CLASSES-DAS-MESAS.md).

**Lacunas de recurso** (passo 4). As telas da análise do Pathbuilder foram conferidas contra o Criador. Ficam para o novo passo 6 da auditoria: bombas alquímicas como golpe, item e magia concedidos por escolha de talento, talentos de ancestralidade universal fora do catálogo, os arquétipos de classe além dos quatro já feitos e as magias variáveis das linhagens Elemental e Genie. As variantes PwL, Dual Class e Gradual Boosts só entram se uma mesa pedir. O quadro está na [auditoria](AUDITORIA-CLASSES-DAS-MESAS.md#lacunas-de-recurso-passo-4).

**Subida de nível pela tela** (passo 5). O `scripts/check-builder-ui.mjs` (`a30f113`) faz o caminho inteiro a 320 px, pelo Brave headless: sobe um Fighter de teste com XP, preenche as pendências do nível pelos seletores, reduz um nível, troca o talento do 1º e aplica na mesa. Achados consertados: o último passo do assistente diz "Ver resumo" (`0a29fd2`); a redução lista as escolhas guardadas pelo nome (`4cd9077`); e a vaga de arquétipo avisa o talento adicional de arquétipo tomado sem a dedicação (`bff0788`). Nenhum personagem das mesas tem esse aviso.

**Bombas alquímicas como golpe** (passo 6, primeira lacuna). A bomba do inventário vira golpe da arma Alchemical Bomb (marcial, grupo Bomb, 20 pés, DES no ataque e sem FOR no dano), com dano, persistente e bônus de item lidos da frase da versão na AON (`bcae98f`). O frasco versátil do Alchemist faz o mesmo pelo quadro da classe, no grau que o nível permite (`711dae4`). O Alchemist fica treinado, expert e mestre em bombas pelas regras `weapon-base-*` do Foundry, que agora viram graduação de arma (`9283b05`). Na Ficha, o `?gear=` resolve a bomba e o frasco como Alchemical Bomb, de modo que o golpe tem traços e grupo (`177d0fb`, `d4c3d42`). O respingo sai como aviso informativo, porque a Ficha não o soma.

**Grau da magia inata confirmado na AON.** O `check-builder-server` falhava em 1 de 278: o Pinch Time do Ceros sai com CD 24 no Criador e 22 na ficha antiga. Pelo Player Core pg. 298 e pg. 403, ataque e CD de magia têm um só grau, e só o atributo muda por fonte; então vale o expert do arquétipo de Druida, como o motor já fazia. O teste passa a pular as inatas listadas no `parity-known.json`, como já fazia com as armas (`9cd8a6c`). A ficha do Nathaniel foi reaplicada na Casa do Gordo com as perícias do reparo.

**Item concedido por escolha** (passo 6, segunda lacuna). As ikons de arma e escudo do Exemplar, a Verdant Weapon e os implementos Weapon e Shield do Thaumaturge pedem a origem (item novo ou um que já tenho) e, no item novo, a arma ou o escudo pelo filtro do ChoiceSet do Foundry. O motor avisa quando o item foge do filtro, falta no inventário ou sobra de uma escolha desfeita (`7f76c6f`). O seletor da trilha põe o item no inventário como ganho, onde ele recebe runas (`3ff9a85`), e o autopreenchimento dos testes faz o mesmo (`430f2d1`). Pela AON, o implemento também dá o item ("You begin play with a mundane item of that type", Dark Archive Remastered pg. 31), ao contrário do que a auditoria dizia. Testes no `check-builder` (`a69b9c4`, `39545f4`) e na tela a 320 px pelo `check-builder-ui`, com um Exemplar que escolhe a ikon pela tela (`025b84c`). Surki Weapon Familiarity e o antecedente Student of Archery escolhem a arma só para a familiaridade: a vaga não põe item no inventário, e a proficiência usa a base escolhida (`eb43eb0`, `5d04e69`, `0ae2780`).

**Magia concedida por escolha de talento** (passo 6, terceira lacuna). As inatas que o texto da AON não estruturava (Born of Elements, Arcane Tattoos, Dragon Spit, Merge with the Source, Hag Magic) entram por um suplemento com a lista fechada do Foundry e a tradição, os usos e o rank do texto; Hag Magic fica até o 4º rank, como o texto pede. Diverse Mystery escolhe a revelação inicial ou avançada de outro mistério, e Parallel Breakthrough o truque único de superfície de outra mente, as duas como magia de foco. O aviso genérico "a magia escolhida não entra sozinha" sai onde a escolha já é pedida (`58d6c97`, testes em `0a5ecb2`). Nenhum build das mesas usa esses talentos.

**Talentos de Universal Ancestry** (passo 6, quarta lacuna). O catálogo publica os talentos sem traço de classe nem de ancestralidade em `feats/other`, que o Criador não carregava; os 55 de Universal Ancestry ("available to all ancestries") não apareciam na vaga de ancestralidade. Agora a lista vem com a ancestralidade e o traço cabe na vaga, sem republicar o catálogo (`869feed`, teste em `7883de3`). O Weight of Experience treina a perícia escolhida e dá o Assurance.

**Arquétipos de classe, Avenger** (passo 6, quinta lacuna, primeiro dos dez). Levantamento na AON: 17 dedicações com o traço Class. Por subclasse: Avenger (racket), Battle Harbinger (doutrina), Munitions Master (inovação), Vindicator (hunter's edge) e Spellshot (way). Só pela dedicação: Warrior of Legend e Seneschal Witch. Legados de Secrets of Magic: Elementalist, Flexible Spellcaster e Wellspring Mage. O Avenger agora aplica 3 + INT perícias, perde o Surprise Attack e exige divindade, com a perícia divina. A armadura média acompanha a leve, e a arma favorecida acompanha as simples e marciais. A escolha de divindade do racket é a da Origem. De passagem, o Rogue só oferecia Destreza como atributo-chave: o racket abre a alternativa (Ruffian, Scoundrel, Mastermind, Avenger, Eldritch Trickster) (`9c05b84`, testes em `b125b83`). O único Rogue das mesas é Thief e não muda.

**Foco de classe que não conjura** (achado ao modelar o Vindicator). As magias warden do Ranger não tinham tradição e sumiam da ficha exportada. O qi do Monk saía pelo atributo-chave e com proficiência 0. `CLASS_FOCUS` dá a tradição e o atributo de cada uma, treinadas com a primeira magia: Ranger primal por Sabedoria, Monk por Sabedoria na tradição escolhida, Champion divino por Carisma (`7241fd2`, testes em `6eea434`). Nas mesas: a ficha publicada do Ceros já estava certa (primal, Sabedoria, expert), porque veio da importação antiga. A da Hearts Folly saiu do Criador com qi por Força e sem treino, e só se corrige republicando.

**Arquétipos de classe, Vindicator** (passo 6, quinta lacuna, segundo dos dez). O hunter's edge Vindication treina Religião no lugar de Natureza e exige a divindade. Também treina a arma favorecida no rank marcial e torna as magias warden divinas. O Deadly Simplicity condicional fica como aviso. A dedicação exigida pela subclasse entra nas referências do catálogo, para o botão "Escolher X Dedication" aparecer antes de a lista do arquétipo ser carregada; isso vale também para Battle Harbinger, Munitions Master e Spellshot (`89ad2c4`, testes em `65c63d9`). A matriz foi regenerada: o ramo Vindication passou a pendente por causa do aviso, e Alchemist e Thaumaturge refletem as correções anteriores.

**Arquétipos de classe, Battle Harbinger** (passo 6, quinta lacuna, terceiro dos dez). O catálogo trazia a Battle Creed com os passos vazios, porque o texto diz "creed". Os creeds entram por `DOCTRINE_STEPS`, pelo texto da AON (Divine Mysteries pg. 272): Fortitude, armaduras, armas e arma favorecida, CD de classe, magia e Vontade, nos níveis 1, 5, 11, 13, 15 e 19. O Reactive Strike vem no 9º, e as armaduras sobem a expert no 13º com o Divine Defense. A tabela de espaços é a do arquétipo: dois espaços nos dois ranks mais altos, sem o 10º. A battle font tem 4, 5 ou 6 espaços de bane ou bless, com aviso de que as auras usam a CD de classe. Sem Resolute Faith nem Miraculous Spell. A matriz registra cada graduação do ramo como explicada pelo arquétipo. De passagem, a escolha de subclasse só vale com a classe dona do tipo: o build "test" da Casa do Gordo, um Wizard com uma doutrina antiga guardada, não ganha nada dela (`cba64db`, testes em `c62704b`, matriz em `f14125d`).

**Arquétipos de classe, Spellshot** (passo 6, quinta lacuna, quarto dos dez). A perícia Arcana, o Thoughtful Reload, o Energy Shot e a dedicação já vinham do way. Faltava "You use Intelligence for your class DC" (Guns & Gears pg. 140). O motor calcula a CD de classe pelo atributo da subclasse (`SUBCLASS_CLASS_DC`), e a ficha leva `covil.classDcAttribute` quando ele não é o atributo-chave. A Ficha lê esse campo em `classDc` (`5fbe9b0`, Ficha em `4a9b198`, testes em `942c80d`).

**Arquétipos de classe, Munitions Master** (passo 6, quinta lacuna, quinto dos dez). A inovação Light Mortar antecipa o Inventive Expertise para o 7º e o Inventive Mastery para o 15º (Battlecry! pg. 64); a matriz registra a diferença como explicada. O light mortar é uma arma de cerco e a Ficha não tem esse bloco. Por isso os números saem num aviso: CA e CD do Launch pela CD de classe, PV 10 + (2 + INT) por nível, Dureza, salvaguardas e dados por nível. O teste do arquétipo de classe não modelado passou a usar o Warrior of Legend (`ff7d932`, testes em `055b8b3`, matriz em `3a7a2bf`).

**Arquétipos de classe, Warrior of Legend** (passo 6, quinta lacuna, sexto dos dez). Ele entra como arquétipo de classe escolhido no 1º nível, como o War Mage, sem subclasse (War of Immortals pg. 66). Ajustes no retrato do Fighter:
- sem armadura pesada, nem pelas maestrias de armadura;
- sem Shield Block;
- treinado em Acrobatics e Athletics;
- Diehard de bônus;
- fraqueza amaldiçoada escolhida na aba Classe (metade do nível, mínimo 1);
- Fighter Weapon Mastery e Weapon Legend valem para lanças e hastes ao mesmo tempo, sem escolha de grupo.

O doomed ao sofrer dano da fraqueza fica para a mesa. De passagem, a aba Classe lia o atributo-chave do retrato da classe e não mostrava a alternativa do racket; agora usa as opções do motor (`4212c74`, telas em `c54dc90` e `04e2070`, testes em `8b41514`).

**Arquétipos de classe, Seneschal** (passo 6, sétimo dos dez). Fecha os arquétipos de classe do Remaster; os do Secrets of Magic (legado) seguem com o aviso de não aplicado. No lugar da lição do patrono, a Witch ganha o truque de maldição manifest will e mais uma magia comum de 1º rank no familiar; o patrono segue dando tradição e perícia (War of Immortals pg. 62). Duas falhas antigas, achadas de passagem:
- o truque de maldição do patrono não chegava à ficha, porque o Remaster não lhe dá o traço Focus;
- a dedicação de arquétipo de classe não reconhecia o arquétipo escolhido como pré-requisito: "Seneschal Witch" reprovava, e "Warrior of legend" e "runelord" ficavam para conferir.

Nenhuma ficha das mesas é de Witch (`30e7392`, `b91f12d`, `4557054`, testes em `5678824`).

**Magias variáveis de linhagem** (passo 6, oitavo dos dez). A Elemental (Player Core 2 pg. 151) ganha o truque e as magias de 1º, 3º e 6º rank pelo elemento. A Genie (Advanced Player's Guide pg. 138, legado) ganha as de 2º, 5º e 8º pelo tipo de gênio, nas versões do Remaster:
- Scintillating Pattern → Confusing Colors;
- Glitterdust → Revealing Light;
- Maze → Quandary;
- Horrid Wilting → Desiccate.

Os valores do Foundry para o gênio são os nomes novos (jaathoom = djinni, jabali = shaitan, ifrit = efreeti, faydhaan = marid); a aba mostra o nome da AON. A escolha do elemento vinha sem opção nenhuma, porque o ChoiceSet traz objetos `{ slug, damageType }`; agora o slug é a opção. Nenhum build das mesas usa essas linhagens (`d2324d8`, `2fa24af`, tela em `ee54f0f`, testes em `cf40e6d`).

**Passo 6 fechado.** Os três arquétipos de classe que sobram ficam com o aviso na dedicação, por decisão: Elementalist (troca a lista de magias pela elemental), Flexible Spellcaster (coleção de magias e tabela própria de espaços) e Wellspring Mage (um espaço a menos por rank e espaços temporários por teste). Nenhuma mesa os usa, e a Ficha não tem onde pôr a coleção nem os espaços temporários. As variantes (PwL, Dual Class, Gradual Boosts) seguem só sob pedido de uma mesa.

**Hearts Folly republicada** (arton-1515, autorizado pelo usuário), pelo mesmo caminho do "Aplicar na mesa": compilação no servidor, rascunho e passos de preparo, com o dono de sempre. Mudanças na ficha:
- qi por Sabedoria, treinado, no lugar de Força sem treino;
- some o `castingPrimal` 2, que vinha sem conjurador primal nenhum;
- Shortbow expert, como o Longbow, pela Monastic Archer Stance.

**Teto do aumento de perícia** (achado na mesa: o Eldarion, mestre em Stealth, ficava lendário no 11º). O aviso existia, mas a escolha valia. A aba Perícias trava a perícia que já está no teto do nível (mestre a partir do 7º, lendário a partir do 15º, Player Core pg. 164), e o motor descarta a escolha antiga acima do teto, com a vaga de volta em aberto e um aviso (`483c013`, `fac6f57`).

**Campo "Access" da AON (adiado, decisão do usuário em 2026-12-18)**
- O que é: a linha "Access" de talentos, ancestralidades, itens e magias incomuns diz quem pode escolhê-los sem licença do GM (ser de tal nação, ter tal talento). O plano 4A pede mostrá-la no seletor.
- Por que não está: o catálogo publicado não guarda esse campo. Trazê-lo pede mudar a importação (`api/_lib/rules-normalize.js` e `rules-packages.js`), regerar e republicar todo o catálogo de regras em produção e conferir que os dez personagens não mudam (`check-local-aon`, `check-builder-server`). O custo é desproporcional ao ganho agora: o seletor já mostra a raridade e avisa ao escolher incomum, e o GM libera pela exceção.
- Como fazer quando valer a pena: incluir `access` (texto) no `RuleEntry`, mostrá-lo no detalhe do `ContentPicker` ao lado da raridade, e aproveitar a próxima republicação do catálogo que já for necessária por outro motivo.

**Motor: hoje sai como aviso, não como número**
- 5.1: frases de magia inata que o leitor não entende seguem como aviso (Mythic Magic e Breadth saíram na 9.20).
- 5.4: elemento da linhagem Elemental (currículo e repertório de arquétipo saíram na 9.20).
- 4.3: lições da Witch (vêm de talentos; as outras contagens saíram na 9.20).
- Importação, D.5 do plano do Criador como caminho principal: os aumentos de perícia do export que vêm de antecedente ou talento sem regra estruturada (Additional Lore, Reborn Soul) ocupam as vagas da classe, e as perícias de verdade ficam um degrau abaixo (as `prof.*` do `parity-known.json`). O Reborn Soul (Dark Archive Remastered pg. 176) dá aumentos só para os dois Lores no 3º, 7º e 15º sem dizer se é um por nível ou por Lore; o motor aplicava um por nível (`e596177`), e o Pathbuilder, um por Lore. A mesa decidiu por um por Lore.
- 4.7: qualificador de talento ("Assurance (X)") e talentos repetíveis pela regra do próprio talento.
- 4.8a: conferir o traço dos talentos de destino (o aviso do 12º nível não confere).
- ABP: o apex de atributo do nível 17.
- Equipamento: dano condicional de runa (Vitalizing, Wounding, Bane); preço do material e da transferência de runa; Comprado/Ganho por runa; materiais além do rótulo; capacidade de contêiner; Adventurer's Kit separado.
- Arquétipos de classe, efeitos situacionais: fúria e Harvest Blood do Bloodrager; vínculo em polearm/spear e cajado da personal rune do Runelord; truques inatos e treino em magia da Esoterica.
- Diferenças de paridade conhecidas, cada uma com o motivo: `scripts/rules-data/parity-known.json`.

**Ficha e plataforma**
- 9.1: migrar `customRunes.ts` e `homebrewGear.ts` para o conteúdo da mesa (a Ficha ainda não lê caseiro do banco além do talento).
- 10.4: páginas de regra seguem vindo da AON (os livros legados entraram no catálogo na 9.20).
- 10.2: aposentar consertos do `normalizeBuild` só quando nenhum preset de `public/characters/` depender deles (o upload do Pathbuilder saiu).
- 3.10: nomes de conteúdo traduzidos (ancestralidades, classes); dependem do pipeline de descrições.
- 1B.10 (opcional): pré-traduzir um livro pela fila de descrições.
- Cache `translations` consertado (2026-12-07, autorizado pelo usuário): das 16.733 traduções do LLM, 1.860 reprovavam nas conferências da carga (1.423 em metros, 252 com inglês na prosa, 159 iguais ao inglês). O `scripts/repair-translation-cache.mjs` as refez pela fila em disco (Haiku; o Sonnet nas 78 que o Haiku não passou) e regravou 1.833, só as de `source = 'llm'`, com backup das linhas antigas. Sobram 27, quase todas listas de nomes próprios iguais nas duas línguas. Para a sujeira não voltar, o servidor só grava no cache o trecho que passa nas mesmas conferências (`7f84e79`, `8c17ca3`), e o metadado de magia que o glossário `translateMetadata` deixava misturado vai ao tradutor no lote da prosa (`ca43d34`).

**Sob pedido de uma mesa (D8) ou com impacto fora do Criador**
- 9.2 Dual Class; 9.11 Gradual Boosts e Stamina (Stamina mexe no dano da Ficha, da Iniciativa e do Mapa).
- 9.4 Proficiency Without Level e 9.5 Eidolon e construto do Inventor: a Ficha precisa saber da variante e do companheiro.

## Painéis de magias e rituais

- `0e1e2a7e` associa o seletor aos painéis do catálogo por nome e tipo, separando magias de rituais.
