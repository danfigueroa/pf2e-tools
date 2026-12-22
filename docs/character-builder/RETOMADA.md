# Retomada do plano de correções do Criador

O usuário aprovou executar todo o [plano](PLANO-CORRECOES.md). Este arquivo diz onde a execução parou e como continuar.
Confira o estado real com `git status -sb` e `git log --oneline 329f5f3..main` antes de editar.
Trabalhe sem subagentes (pedido do usuário para economizar tokens). Não há push: todos os
commits são locais. O `.env` aponta para produção.

## Papéis

- **No Codex:** Sol 6.2 implementa, Astra 6.2 revisa cada lote e Astra 6.3 faz a revisão final depois de todos os lotes.
- **No Claude Code:** Sonnet implementa e Opus revisa, tanto por lote quanto no fim.
- Registre no `PROGRESSO.md` o modelo efetivo de cada etapa. Revisão que não pôde ser feita fica pendente, nunca dada como aceita.

## Feito e aceito (ondas 0 a 2)

Registrado em [PROGRESSO-FASES.md](PROGRESSO-FASES.md#plano-de-correções-plano-correcoesmd--ondas-0-a-2-concluídas). Commits de
`812cf78` a `2d4b988`. Cada lote passou por revisão Opus com achados corrigidos e revisados de novo.

- **Ondas 0 e 1 (Codex):** histórico de pré-requisitos, motor de magias por fonte, navegação e contagem por vaga.
- **2A — publicação:** `scripts/check-builder-server.mjs` percorre a cadeia real em arton-1515 com `teste-*` (291 verificações), limpa tudo e confere que não sobrou resíduo. Rode com `node --env-file=.env`.
- **2B — editor de magias:** saldo por rank, ações que só agem por clique, avisos `SPELL_ORPHAN`, `SPELL_FIELD_MISMATCH` e `SPELL_ATTRIBUTE_CHOICE`.
- **2C — revisão e diálogo de aplicar:** leva à primeira pendência ou aviso e cabe em 320 px.
- **CD de arquétipo:** maior graduação entre arquétipo e classe; Psychic usa o atributo do pré-requisito.
- **Base de testes:** `check-builder` com 530 conferências (inclui as suítes history, navigation, spells, spell-editor, publication e levelup). `check-rolls` com 23.796, total estável.

## Onda 3 — integrada

3A (`c7791f5`, `7108c48`), 3B (`eeb8947`) e 3C (`2cae071`) estão na `main`; o branch `wip/criador-onda-3` não existe mais.
O Codex fez a integração sem subagentes, a pedido do usuário (economia de tokens), e não registrou parecer de revisão
por lote: as revisões 6.2 de 3A, 3B e 3C seguem **pendentes**. Ao revisar o 3A, confira o que estava listado antes:
regras contra a AON (Player Core pg. 29, GM Core pg. 56–57, retreino pg. 440, troca de repertório pg. 94), autorização
de `progression` só para o GM no servidor, `state.history` com `kind` novo nos dois sanitizadores e o custo do
`planAdvance` de 1 a 20 no celular. Fora do lote: UI de retreino e seletor de repertório ligado ao `advance-swap`.

## Onda 4 — concluída, revisão pendente

- **4A:** excessos de aumentos e idiomas no ponto da escolha (`9dc312c`) e a conta dos treinos livres do 1º nível por
  classe, INT e repetição, com o caso de repetição do `check-builder` rodando de verdade (`b53e251`). O resto do 4A já
  existia: boosts alternativos (Player Core pg. 23), parcial, origem de cada aumento, limites de graduação, Lore,
  idiomas e o seletor de talentos com requisitos cumpridos e faltantes, raridade, filtros e exceção avisada.
  **Adiado por decisão do usuário:** o campo "Access" da AON (ver "Campo Access" no `PROGRESSO.md`).
- **4B:** saldo parcial com item sem preço (`018d6e1`), kits de classe (`348b491`) e as opções de cada kit com arma
  favorita da divindade e testes de compra, saldo, remoção e melhoria de runa (`8639a69`). Itens, opções e preços
  conferidos nas 16 páginas da AON e no catálogo publicado.
- **4C:** faixa "Termos desta etapa" em Atributos, Perícias, Talentos e Magias, com páginas do Player Core por ID e,
  em Magias, só os termos dos conjuradores do personagem (`f0f5861`). Teclado, toque e foco de volta conferidos em
  320 px. Posição, busca e foco no seletor já se preservavam (o detalhe no celular é gaveta sobre a lista).
- **Tela:** conferida por páginas isoladas, porque criar rascunho exige login mesmo no modo local.

## Onda 5 — feita (lotes A, B e C; P3 item 4)

- **Gabarito e matriz:** `scripts/fetch-class-advancement.mjs` congela da AON a tabela de avanço e as proficiências
  iniciais das 29 classes vigentes (`rules-data/class-advancement.json`); `node --env-file=.env
  scripts/check-builder-matrix.mjs [--doc]` compila classe × ramo × nível 1–20 do catálogo publicado (229 ramos, 5.160
  células, ~40 s) e regrava o [MATRIZ-COBERTURA.md](MATRIZ-COBERTURA.md) (`b277d55`). Sai ≠ 0 com divergência nova.
- **Reconciliação do catálogo:** contra o publicado, das 556 referências de característica 544 resolvem, 11 não têm ID
  e 1 falta (Vigilant Senses do Swashbuckler, 11º). As 287 "ausentes" do plano eram do recorte de testes.
- **Achados e correções:** aumento extra do Stylish Tricks (`3ac189d`); aviso falso das armas de fogo do Gunslinger
  (`e684111`); magia de warden a mestre no Masterful Hunter (`561a84f`); armadura do Warpriest no 13º (`1885f03`);
  armadura média do Ruffian (`572bfc4`). Rogue com marciais em expert no 5º confere com o Weapon Tricks do Remaster
  (Player Core pg. 164).
- **Graduações nível a nível** (`98813da`): o gabarito lê as subidas das seções de característica da página da classe
  (leitor próprio, separado do catálogo) e a matriz acusa falta ou sobra do 2º nível em diante. Limite: treino que a
  subclasse dá já no 1º não é conferido (a base é o próprio motor no 1º); foi assim que o Ruffian escapou até a sobra do
  13º aparecer.
- **Aguarda reimportar o catálogo** (`835742e`, aliases no `corrections.json`): Inventor sem Resolve, Alertness e
  Juggernaut; Swashbuckler sem Perception Mastery; Thaumaturge sem Lightning Reflexes. As entradas estão no catálogo, só
  a referência da classe não aponta para elas. Vale com `node --env-file=.env scripts/import-rules.mjs --mechanics-only`
  e a publicação, que grava em produção e precisa do aval do usuário. Ainda sem alias (do 1º nível, sem graduação):
  Oracular Curse, Revelation Spells, Bloodline Spells e Exploit Vulnerability; e o Perception Mastery do Thaumaturge
  aponta para o do Commander (mesmo efeito, descrição de outra classe).
- **Avanço × criação direta** (`check-builder-walk.mjs`): as 236 subclasses sobem do 1º ao 20º pelo `advanceState`,
  com aumentos, perícias, talentos simples, subclasse, salvaguarda e grupo preenchidos; o estado final rebaixado a cada
  nível compila igual ao que se via ao passar por ele, sem escolha órfã nem pré-requisito quebrado. Fora do percurso:
  escolhas filhas de talento, idiomas, magias, divindade e companheiros.
- **Efeitos situacionais, um a um** (tarball do Foundry no commit fixado): o `ItemAlteration` de descrição só põe
  texto e sai na importação (`184d330`); flags internas e habilidades de familiar não pedem aviso (`a8c1efd`); Bardic
  Lore calculado (`564a11e`); Warfare Lore do Commander no 3º e no 15º corrigido no leitor (`a667d62`, vale na
  importação; o aviso dele fica até lá). Seguem pendentes, porque são automação ausente: `ItemAlteration` de dado, tipo
  de dano, Volume, categoria e área (Bomber, Toxicologist, Twisting Tree, Heavy Construction, Oscillating Wave);
  `DamageAlteration` (amplificações do Psychic, Elemental, Precision); `AdjustModifier` de fúria e Arcane Cascade;
  `MultipleAttackPenalty` do Flurry; morte máxima do Diehard e CD de recuperação do Toughness, que a Ficha não guarda.
- **Lote A fechado**, salvo o que aguarda importação e as pendências acima, que o MATRIZ-COBERTURA.md lista. A comparação
  Criador × Ficha × Iniciativa é do lote C (eidolon e construto), como diz o plano.
- **Lote B (dedicações, arquétipos de classe, variantes):** `node --env-file=.env scripts/check-builder-archetypes.mjs
  [--doc]` passa pelos 354 arquétipos do catálogo publicado (resultado em MATRIZ-ARQUETIPOS.md): 336 verificados, 18
  inaplicáveis com motivo (13 destinos míticos, 4 artefatos, nenhum pendente), 0 divergentes. Correções: exceções da trava
  levantadas na AON (`940766e`), legado × sucessor na contagem, nome aparado na importação (`4308a1e`, vale na importação),
  pré-requisitos de atributo legado, proficiência e conjuração (`7c70e85`, de 155 para 111 "confira"), destino mítico do
  12º e progressão por provações (`eefd8c4`), variante que a mesa liga e o motor não calcula (`dd06825`), arquétipo de
  classe pela subclasse e fora do 2º (`5e84c77`, `b2e1610`); vagas das variantes e ABP nível a nível (`8c80b4b`); livro
  liberado, vetado e sem restrição na dedicação (`7846f3a`).
- **Pendente do lote B:** a troca de características dos dez arquétipos de classe não modelados (aviso na dedicação);
  PwL, Classe Dupla e Aumentos Graduais (aviso); Scion of Domora (Gatewalkers) não está no catálogo; Social Purview sem
  regra no Foundry (o jogador põe a dedicação num slot e a trava avisa); os 111 pré-requisitos que ficam com o mestre.

- **Lote C:** legado × Remaster no catálogo publicado: das 8.434 entradas Remaster que substituem outra, 3 apontam para
  legado ausente; nenhuma linha do `core/remaster` sem destino. As 279 concessões `GrantItem` de talento têm `grantId`
  que resolve para o talento do mesmo nome, então os 913 grupos de homônimos (quase todos equipamento) não desviam
  nenhuma concessão. Eidolon e construto ganharam linhas próprias ([MATRIZ-COMPANHEIROS.md](MATRIZ-COMPANHEIROS.md)) e
  aviso de que as estatísticas não são calculadas (`ea105c0`, `a844ffa`).
- **P3 item 4:** `node --env-file=.env scripts/check-builder-catalog.mjs [--doc]` compara o catálogo com a AON por
  categoria ([MATRIZ-CATALOGO.md](MATRIZ-CATALOGO.md), `440223a`): 34.203 na AON, 34.057 no catálogo, 0 indevidos, 0
  duplicados; faltam 70 ativações de item sem nome (recusadas pelo importador por regra) e 76 entradas de Pathfinder
  #217 e #218, livros que ainda não estavam na AON na última importação.

## Onda 6 — feita (sem a revisão independente)

- **Paridade e autorização:** o percurso (`check-builder-walk`) confere que o pacote do servidor publica no 20º o
  mesmo retrato do motor TS nos 236 percursos (`e65baa8`); `check-auth` e `check-builder-server` passam (dono, GM,
  colega, sem sessão, outra mesa, 409).
- **Regressões de consumo:** todos os `check-builder-*` (entrada, navegação, editor de magias, magias, evolução,
  companheiros, histórico, publicação, servidor), `check-heightening`, `check-economy`, `check-trophies` passam.
- **Jornadas acessíveis:** Brave headless sobre dois builds aplicados (Woyd, Loki), 11 abas, PT e EN, claro e escuro,
  320/768/1440 px: 220 telas sem rolagem horizontal e sem botão sem nome. Com toque emulado, só os valores clicáveis do
  Resumo ficavam abaixo de 24 px; a área de toque cresceu (`6da0904`). A conferência achou magia caseira mostrada como
  id na aba e no retrato (`6dd2d0e`).

## Pendências registradas das ondas anteriores

- **Feitas nesta rodada:** troca direta nos chips (`46f162c`); conjuradores de arquétipo fora do molde — Hedge Mage,
  Prophet of Kalistrade, Rivethun Involutionist, Infernal Pactbreaker, Beast Gunner, Eldritch Archer, Oatia Skysage
  (`7b34ef6` vale na importação, `ef2a3fb`); CD da Fonte com insumos independentes (`ad63f12`); laços vazios do
  `check-rolls` (`4c19b71`). O Oatia Skysage tem só os truques: o Basic Skysage Divination dá magias fixas fora da tabela
  de arquétipo (Pathfinder #187 pg. 82).

- **Ainda aberta — jornada completa na tela com publicação real:** o modo local não publica e criar build exige sessão. Falta Bardo do nível 1 ao 3 com troca, gasto e reimportação; troca de patrono da Witch pela tela; e os quatro grupos que somam 14 escolhas. O plano pede que a revisão confira essa jornada.

## Importação do catálogo — feita

`import-rules.mjs --remaster --legacy` publicou a 2026.12.6 (36 novas, 32 alteradas, mecânica do Foundry refeita) e
`--source` dos dois livros, depois de `10bb1de`, a 2026.12.7 (76 novas de Pathfinder #217 e #218, que a AON grava com
"\r\n" no nome do livro). Na 2026.12.7: matriz com 3.442 células verificadas, 1.718 pendentes, 0 divergentes, sem
nenhum item "aguarda importação"; arquétipos 336/18/0; catálogo × AON só com as 70 ativações sem nome; percurso 236/0;
cadeia do servidor 292 ok. Conferido no publicado: conjuração das dedicações fora do molde, Warfare Lore do Commander,
nome do arquétipo aparado, ItemAlteration de descrição descartado.

## Ainda não começado

As revisões independentes das ondas 3, 4, 5 e 6 e a revisão final (o plano as dá a outro modelo).
`node scripts/check-builder-coverage.mjs` mede a estrutura do catálogo e não certifica regras.

## Como trabalhar

- **Arquivos por lote:** cada lote é dono dos próprios arquivos. Os arquivos compartilhados (`compile.ts`, `types.ts`, `export.ts`, os pares de sanitizador, `check-builder.mjs`) e o `BuilderMode.tsx` têm um dono por onda; mudança alheia é pedida ao coordenador. Os subagentes não commitam: o coordenador revisa e commita em blocos que compilam sozinhos.
- **Pacote do servidor:** a cada mudança no motor, regere com `node scripts/build-engine.mjs`. Nunca edite `api/_lib/builder-engine.gen.js` à mão.
- **Antes de commitar:** `npm run build`, `npm run lint`, `node scripts/check-builder.mjs`, `node scripts/check-rolls.mjs` e os scripts da área conforme o AGENTS.md da raiz.
- **Ver a tela:** Brave headless controlado por CDP, com o app em modo local sem Supabase (`VITE_SUPABASE_URL= VITE_SUPABASE_PUBLISHABLE_KEY= npx vite`).
- **Dados de teste:** só em arton-1515 com slug `teste-*`, apagados no fim.
- **Antes de um push que o usuário pedir:** registre os hashes no `PROGRESSO.md` e confira `git log origin/main..main`.
