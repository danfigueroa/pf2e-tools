# Backend (`api/`, `api/_lib/`, `server/index.mjs`)

Dois modos servindo os mesmos endpoints: `api/*.js` (serverless, Vercel) e `server/index.mjs` (dev local). O núcleo é
compartilhado em `api/_lib/`. **Nunca crie arquivo novo em `api/`** — limite de 12 funções (ver raiz).

Domínios com doc própria — leia antes de mexer no handler/store deles:
mapa → `src/modules/battle-map/AGENTS.md`; encontros → `src/modules/initiative-tracker/AGENTS.md`; diário →
`src/modules/campaign-journal/AGENTS.md`; wiki → `src/modules/wiki/AGENTS.md`; troféus → `src/modules/trophies/AGENTS.md`;
histórico (`?diary=`) → `src/modules/session-diary/AGENTS.md`; rolagens e estado da mesa (lado cliente) →
`src/services/AGENTS.md`.

## Endpoints

- Consulta à AON: `feat`, `search`, `spell`, `companion`, `creature`, mais os plurais em lote (`feats`, `searches`, `spells`,
  `companions`), `health` (faz `pingDatabase`: o cron diário do `vercel.json` evita a pausa do Supabase) e `clear-cache`.
- **Tudo que é novo entra num dos dois "guarda-chuvas"**:
  - `api/search.js` (sem tradução, dados estruturados do índice): `creature`, `?affliction=`, `?spells=1`, `?rule=`,
    `?items=`, `?shields=`, `?gear=`, `?traitRules=`.
  - `api/state.js` → `state-router.js` (o despacho é UM só, usado pela Vercel e pelo dev server): estado da mesa, fichas
    publicadas, rascunhos, rolagens, mapa, encontros, correções, diário, wiki, anotações, troféus, eventos, conta.
- Rotas do `state` (catálogo, para não reinventar):
  - Estado: `GET ?char=<slug>[&field=]`, `?incoming=<slug>`, POST sem `action` (escrita de fatia).
  - Fichas: `GET ?sheets=1` (traz `drafts`), `?sheet=`, `?sheetVersions=`, `?sheetDraft=`, `?sheetDescriptions=`; POST
    `draft-create`/`draft-step`/`draft-discard`, `publish`, `guide`, `guide-edit`, `restore` (`version` opcional),
    `sheet-descriptions`, `sheet-assign`.
  - Feed: `GET ?rolls=1&rev=N`, `?diary=days|summary|<YYYY-MM-DD>`; POST `roll-add`, `share-add`.
  - Mapa: `GET ?maps=1`, `?map=<id>`, `?mapRev=<id>`; POST `map-*`, `image-delete` (`blob-delete` aceito igual).
  - Encontro: `GET ?encounter=<mapId|none>`; POST `encounter-save`. Correções: `GET ?fixes=1`; POST `fix-save`.
  - Diário: `GET ?journal=list|<id>`, `?reveal=<id>`; POST `journal-save`/`journal-delete`/`journal-reveal`.
  - Wiki: `GET ?wiki=list|trash|recent|search|<id>`, `?wikiHistory=`, `?wikiRev=`; POST `wiki-save`/`-restore`/`-delete`/
    `-undelete`/`-purge`/`-flags`/`-show`.
  - Base de regras (só `platform_admins`, `rules-handler.js`): `GET ?rulesSources=1`, `?rulesJob=`, `?rulesEntry=`; POST
    `rules-check`, `rules-import`/`-step`/`-cancel`, `rules-mechanics-save`, `rules-publish`.
  - Criador: `GET ?builds=1`, `?build=<id>`, `?mesaRules=1`; POST `build-create`/`-save` (`rev`, 409, 64 KB)/`-delete`/
    `-restore`/`-assign`/`-apply`/`-copy`, `mesa-rules-save`, `homebrew-save`/`-delete` (`build-handler.js`, antes da ficha).
  - Anotações: `GET ?notes=<slug>`; POST `notes-save`. Troféus: `GET ?trophies=me|summary|ranking|<userId>`. Eventos: `?events=1`.
  - Conta: `?me=1`, membros, convites, `register`, `member-reset-password`, `mesa-settings`.
- **Ordem do despacho importa**: `isRollRequest`, `isMapRequest`, encontros, correções, diário, wiki, anotações, troféus vêm
  **antes** de `isSheetRequest`, que aceita qualquer POST com `action` e engoliria os outros. A conta (`auth-handler.js`:
  `?me=1`, membros, convites, `register`) vem **antes do portão**, para quem não é membro resgatar convite.

## Busca na AON

- `searchAon` = busca por nome por relevância. `searchAonRaw` = filtro por faixa sem termo (`match_all` com **ordenação
  explícita**, senão embaralha), paginação (`from`) e `total`. Mesmo fetch e cache.
- **O AON parou de mandar `---` no `text`**: `parseAonText(text, markdown)` usa o `markdown` quando o `text` não tem
  estrutura. Descrição com cabeçalho colado na prosa = suspeite da marcação do AON antes do parse.
- **Seção com tabela, título ou cabeçalho sai em parágrafos** (`sectionBlocks` em `aon-parse.js`): cada linha de tabela
  com o nome das colunas ("Thin Items, Low-grade: Hardness 5 · HP 20"), cada variante com preço e volume na linha dela.
  Achatada numa linha, a tabela do material e as variantes do item viravam sopa de números. Mudou o parse? As linhas de
  `descriptions` geradas antes ficam velhas: apague só as afetadas e recarregue (`warm-catalog-descriptions.mjs`).
- **Campo `*_raw` pode trazer modelo de link** (`5-foot {{rules 2387 "emanation"}}`): passe por `cleanAonText` ou
  `resolveAonTemplates`, senão o modelo aparece cru na tela e no tradutor.
- **Ritual tem a regra fora da prosa** (conjuradores secundários, testes, alcance, área, alvos, duração e o "Heightened"
  depois de outro `---`): `RITUAL_FIELDS` em `feat-core.js` leva tudo para o payload, na mesma chamada de tradução.
- **Nome cru primeiro** (`prepareEntry`): o parêntese às vezes É o nome ("Staff of Healing (Greater)"); só sem casamento
  exato cai no `cleanSearchName` ("Assurance (Athletics)").
- **Acerto aproximado só com nome compatível** (`namesCompatible`, igual em `descriptions.ts`): mesmas palavras; o pedido é
  o FIM do achado ("Cognitive Crossover" ↔ "Kreighton's…"); ou o achado é começo/fim do pedido e não é entrada genérica
  (traço, ação, perícia…); em item, só outro item diferindo pelo grau. Meio não vale. Sem acerto compatível = **sem
  descrição** — nunca texto inventado por LLM (`generateFallbackDescription` só completa prosa vazia de entrada achada).
  Acerto com nome diferente leva `matchedName`.
- **Característica de classe com nome repetido** ("Weapon Expertise (Magus)", `sharedClassFeatures.ts`, gerado): `classHint`
  em `feat-core.js` escolhe a entrada da classe, remaster primeiro; a busca em `class-feature` vai a 60 resultados.
- **Bastões** (`staff-parse.js`): o AON guarda a família inteira num documento; quebre por `<title level="2">` e monte a
  lista pela regra (o degrau mais os inferiores, nunca os superiores), cada magia com `tierLevel`. Sem lista legível, `null`.
- **Criaturas** (`creature-core.js`): não passam pela tradução (vocabulário curto traduzido no cliente). Aceita `q`,
  `minLevel`/`maxLevel` ou os dois (exige um), `limit`, `offset`; devolve `{ results, total, nextOffset, hasMore }`.
  - **Paginação por cursor em acertos do índice**: avance pelo `nextOffset`, nunca `página × tamanho` (a deduplicação de
    legacy come acertos). Quem decide o fim é `hasMore`; o `total` é aproximado. Quem acumula páginas deduplica por nome.
  - `creature?name=` = ficha completa para o Escalar Monstro (`monster-core.js` + `creature-parse.js`), com o degrau de
    benchmark de cada número. Ver `src/modules/monster-scaler/AGENTS.md` para as armadilhas do índice.
  - `pickHit` procura o **nome exato antes** de descartar legacy ("Adult Red Dragon" só existe no Bestiary).
- `?affliction=` (`affliction-core.js`): só a primeira ocorrência de uma condição vira link no markdown dos estágios; casamento por
  texto contra `conditions.ts`; `flat-footed` = `off-guard`.
- `?spells=1` (`spell-list-core.js`): `level` é o RANK; `maxRank` é teto.
- `?rule=` (`rule-core.js`): em **inglês, sem tradução**; quem chama diz a categoria (`creature-ability`, `condition`,
  `trait`, `spell`, `action`, `rules`). Do markdown ficam só os rótulos mecânicos.
- `?items=`: traços e cura ("restores XdY+Z Hit Points", só com o traço `Healing`), `actions`. Busca por `name.keyword`, remaster.
- `?shields=` (`shield-core.js` + `shield-parse.js`): base da categoria `shield`; específico pelo `base_item`. Na criatura,
  só "shield (Hardness…)" com "shield" logo antes, senão a dureza do próprio constructo vira escudo.
- `?gear=` (`gear-core.js`): `trait_raw`, `weapon_type`, `group`, `check_penalty`, `strength`; específico segue o `base_item`;
  bomba alquímica (sem `base_item`) e o "Versatile Vial" (que não é item da AON) caem na arma Alchemical Bomb, que é a do
  golpe deles no Criador.
- `?traitRules=a|b` (`resolveTraitRules`): regra de traço **em português**, `aon_lookups` `trait:v2` (em inglês, `traiten:v1`).
  Nome do vocabulário `TRAIT_PT` ou `translateTraitNames`. Só a regra **completamente traduzida** vai para o banco.
- **Cache de consultas por nome** (`lookup-cache.js`, tabela global `aon_lookups`): `kind` versionado (`gear:v1`,
  `pet:v1`…); o CHECK só aceita `letras:vN` (sem segundo `:`). Mudou o formato, suba a versão. Só grava o que a AON achou.

## Tradução (o ponto que mais quebra; só no caminho português)

- **Cadeia** `TRANSLATION_CHAIN` (`aon.js`): Gemini `gemini-3.1-flash-lite` → Gemini `gemini-3.5-flash-lite` → Groq
  `gpt-oss-120b` → Groq `gpt-oss-20b`, todos na API compatível com OpenAI (trocar = URL + chave em `PROVIDERS`; parâmetro
  próprio do modelo, como `reasoning_effort`, vai no `extraBody` do item). Cada provedor tem fila e intervalo
  (`scheduleCall`): Gemini por RPM (15), Groq por TPM (8.000). 400/404/sem chave pulam sem esperar; 429 respeita `retry-after`.
- Modelo novo na cadeia precisa manter as distâncias em pés e os termos do preâmbulo, porque o portão de números da carga
  reprova a conversão para metros. Cada modelo do Gemini tem cota diária própria; no Groq, todos têm o mesmo teto pequeno.
- **Provedores aposentam modelos sem aviso**: ficha inteira em inglês = confira https://ai.google.dev/gemini-api/docs/models
  e `GET https://api.groq.com/openai/v1/models`.
- Chaves (`GEMINI_API_KEY`, `GROQ_API_KEY`) lidas por provedor dentro de `callChat`; o que circula é só o gate
  `translationEnabled` (`hasTranslationKey()`).
- **Carga sem provedor** (`--spool <pasta>` na `warm-catalog-descriptions`, `scripts/translation-spool.mjs`): o
  `setPromptRunner` troca a cadeia por respostas em disco, escritas por subagentes. A resposta passa pela mesma validação e
  pelas conferências da carga; a recusada volta à fila. Não instale o runner no servidor: ele não tem fila nem provedor.
- Prompt que pede JSON: `runChainedPrompt(..., { clean: false })` (o `cleanTranslation` corromperia o JSON).
- **Uma chamada por grupo**: metadados em prosa vão junto da descrição com marcadores `<<N>>` (`translateSegments`); magias,
  talentos, habilidades e itens são traduzidos em grupos de 6 (`resolveSpells`, `resolveEntries`; `PREFETCH_CHUNK_SIZE` no
  cliente). Cabe no TPM do Groq e no `maxDuration`.
- **Falha = `translationPending: true` e nada é cacheado** (memória, banco, `localStorage`). A próxima consulta retraduz.
- **Cache compartilhado** (tabela `translations`, global, sem validade): chave = sha1 do **inglês + preâmbulo + versão**.
  Só grava o que passou na validação; o upsert **nunca sobrescreve** (`ignoreDuplicates`: correção `source = 'human'` vence o
  LLM). Mudou `cleanTranslation` ou o formato? Suba `TRANSLATION_CACHE_VERSION` (o `clear-cache` só limpa a memória).
- Parse, heightening e números são refeitos a cada pedido; só o LLM é poupado.
- **O cache só grava o trecho que passa nas conferências** (`translationOk` em `api/_lib/text-checks.js`: mesmos números,
  classes, nenhuma palavra funcional inglesa, diferente do inglês). Reprovado tenta o próximo modelo e, se seguir
  reprovado, fica em inglês (`translationPending`). As cargas importam as mesmas funções por `scripts/catalog-text-checks.mjs`;
  mudou uma conferência, mudou nos dois lugares.
- Metadado curto de magia (`spells-core.js`): o dicionário `translateMetadata` primeiro; campo que ele deixa misturado
  (`shortFieldEnglish`) vai ao LLM no mesmo lote da prosa, e a resposta reprovada mantém o dicionário, sem pendência.
- Conferir o cache inteiro: `scripts/repair-translation-cache.mjs --scan` (refaz pela fila em disco; nunca toca `human`).

## Idioma no servidor

- `api/_lib/i18n.js`: `langOf`; erros escritos em português nos handlers e trocados **na saída** (`localizeBody`, no
  `routeState` e no `apiLang` de cada `api/*.js`) pelo dicionário `EXACT`/`PATTERNS`.
- Em `en`, os núcleos (`resolveSpells`, `resolveFeats`/`Specials`/`Items`, `resolveCompanion`) desligam a tradução **e** os
  dicionários determinísticos (`translateMetadata`, `translateDamageType`, `translateHeightenedText`).
- `descriptions.lang` (`'pt'`/`'en'`), PK `(version, lang, kind, name)`. Use `sheet_descriptions(mesa, slug, lang)` (3
  argumentos); a de 2 é só português. **Misses são por idioma**: o inglês lê os do português e os próprios, grava os próprios.
- Guia "Como Jogar" em inglês é gerado **da ficha** (`buildPromptEn`), nunca traduzido do português (decisão do usuário);
  mora em `guide.en = { markdown, generatedAt }`. Troféus em inglês: `trophies-en.js`.
- Entrada escrita à mão no pacote estático (relíquias, itens caseiros, Anathema/Holy/Domain do Woyd, Wish for Luck do Loki)
  vai nas **duas** línguas, também para `descriptions` na versão do pacote, e sai de `description_misses`.

## Autorização (`access.js`, `state-router.js`)

- `resolveAccess` = identidade (JWT conferido localmente, `requestIdentity`) + papel, cache de 30 s. `gate`: 401 sem sessão,
  403 fora da mesa. Cada handler decide por `ctx.access`.
- **O servidor nasce fechado**: com banco configurado, toda rota de `/api/state` exige conta e papel, e o catálogo da AON exige conta. Só `/api/health` é aberto. `AUTH_REQUIRED=0` abre o backend local e é ignorado na Vercel: esquecer uma variável não pode expor a mesa. Rota nova fica atrás de `gate` ou `catalogAllowed`, com o caso sem token no `check-auth`.
  **Exceções que exigem o papel real sempre**: gestão de conta, Diário de Campanha, permissões da Wiki.
- GM-only no estado: criar/renomear/revelar/ativar/apagar mapa, limpar desenhos, `map-sync`, campos `meta`/`hp:`/`fit:`,
  gravar o encontro. Jogador: desenhar, pingar, rolar livre, mover **só o próprio token** (`pos:` do PC com `slug` dele ou
  companheiro com `companionOf` dele). Rolar com `slug` = dono ou GM.
- **Feito de troféu de jogador só vale para o DONO da ficha** (`ownerOf`). Troféu sempre dentro de `safely`: nunca derruba a ação.
- Conta (`auth-handler.js`): criada pelo servidor no `register` (o convite é a credencial; resgate que falha apaga a conta
  recém-criada). Usuário 3–30 de `[a-z0-9._-]`, senha de 8 a 72 bytes (`validPassword`; a antiga de 6 continua entrando). Senha esquecida de conta
  **sem e-mail**: o GM gera provisória (`member-reset-password`) ou, no painel, o admin (`platform-reset-password`). Conta com
  e-mail é recusada (409): um GM não pode assumir a conta de quem joga na mesa dele.
  `accept_invite` é atômica, quem já é membro não consome. Convite vale para a mesa onde foi criado. A mesa nunca fica sem GM (409).
  Só o servidor escreve `role` (grant de coluna).
- **Conta da pessoa (`account-handler.js`, ações `account-*`, sem mesa)**: chamada antes de papel e de assinatura.
  - Senha errada é **400**, nunca 401/403 (o cliente os lê como sessão vencida e falta de papel).
  - Confira senha com `prove` (`check_account_password` + limite), não com `signInWithPassword`: o CAPTCHA o recusaria.
  - `account-login` usa a chave **publicável**: com a secreta o Auth pularia o CAPTCHA. Usuário inexistente e senha errada
    respondem igual, e o e-mail nunca sai na resposta.
  - Leia o e-mail da conta com `getUserById`; o do JWT fica velho até o token renovar.
  - Troque a senha com o JWT da pessoa (`PUT /auth/v1/user`), que derruba as outras sessões. Pelo admin, cairiam todas.
  - Link de e-mail nosso usa `APP_ORIGIN` (`mail.js`), nunca o `Host`. No banco fica só o hash do token.
  - Nada de e-mail, senha ou token no log.
- **Contas públicas (`saas.js`, `SAAS_ENABLED=1`)**: liga também a cobrança de login, e o `gate` responde 402
  (`access-expired`) quando `account_status` não está ativo. Desligada, nada muda: é o modo das duas mesas de hoje.
  Ligada, os caches de papel/dono ficam desligados (revogar tem que valer na hora), o `register` por convite fecha, o GM
  não troca senha de ninguém e papel/remoção passam pela `change_table_member` (transacional, nunca tira o último GM).
- **Qualquer conta cria mesa, nos dois modos.** Mesa criada por usuário tem id `m-<uuid sem hífens>` e só existe no banco:
  `mesaFrom` é **assíncrona** e consulta `mesas` para esse formato (guarda o id confirmado por 1 min). `mesa-create` usa `create_owned_table` (cria a mesa e o GM juntos, 5 por dia, repetir o
  mesmo `requestId` devolve a mesma mesa). Ações da conta (`me`, `invite-accept`, `mesa-create`, `subscription-*`) vão
  para `/api/state` sem `?mesa=`.
- **O GM de uma mesa `m-…` pode ser qualquer pessoa** (`isUserMesa`): nela não valem os poderes que o GM das originais tem
  sobre a CONTA dos outros. Não troca senha (tomaria a conta de quem só aceitou o convite), não vê e-mail nem quem está fora da
  mesa, e correção de tradução, que é global, só da administração. Poder novo do GM que saia da mesa dele segue essa regra.
- `member-leave` é de qualquer membro (o único GM não sai). `mesa-delete` é de quem criou, pede o nome e só aceita `m-…`; as
  tabelas saem em cascata e as imagens de `table-images` são apagadas depois.
- Com `SAAS_ENABLED`, o `catalogAllowed` confere também se a conta está ativa, além da sessão que sempre exige, e as
  correções viram só de admin (o `clear-cache` já é). `/api/health` exige `Bearer CRON_SECRET` nesse modo (o cron da Vercel manda sozinho).
- **Stripe só em sandbox** (`stripe-test.js`): recusa `VERCEL_ENV=production` e chave que não seja `sk_test_`. O preço
  vem das variáveis, nunca do cliente. O webhook mora em `/api/clear-cache?stripe=1` (limite de 12 funções, corpo bruto)
  e **relê as assinaturas na Stripe** a cada evento, gravando com `revision` otimista: evento fora de ordem não regride.
  Passo a passo de ativação: `docs/saas/IMPLANTACAO.md`.
- **Painel da plataforma** (`platform-handler.js`, `/plataforma/admin`): `?platform=stats|accounts` e `platform-lifetime`.
  Conta-nível (roteado antes do portão da mesa) e **sempre** só `platform_admins`. Vitalício pelo painel passa por
  `admin_set_lifetime`, que grava o UUID do admin no `lifetime_history`. A receita vem da Stripe (`revenueSummary`), nunca
  do banco: falha da Stripe esconde só a receita.
- Nome de usuário vem do `app_metadata.username` (só o servidor escreve) e, na falta, do `@covil.local`. Nunca do
  `user_metadata` (o usuário muda pelo SDK) nem do e-mail real (vazaria para os outros membros). O login aceita usuário
  ou e-mail.

## Fichas publicadas (`sheet-handler.js`, `sheet-store.js`, `sheet-draft.js`)

- Tabelas `sheets` + `sheet_versions` (até 30 versões, cada uma com o guia), teto 64 KB, sem validade. Fora do estado da mesa
  de propósito (seria arrastado a cada leitura). `publish_sheet`/`restore_sheet` são funções do banco com a linha travada;
  restaurar troca a atual pela do histórico (restaurar de novo desfaz).
- **O slug sai do `build.name` do próprio JSON, nunca do cliente** (é a identidade do estado da mesa).
- `published_by` = quem publicou por último; quem manda é `owner_id`.
- **Publicação preparada** (decisão do usuário: a ficha só abre para a mesa completa):
  - `draft-create` grava em `sheet_drafts` JSON, nomes (`characterDescriptionNames`), `CACHE_VERSION`, companheiros e guia
    curado de base. Mesmo portão do `publish`; igual à publicada = 409; ficha nova que outra pessoa prepara = 403 (GM passa).
  - `draft-step`, em ordem: `lookups` (`warmSheetLookups` sem corte), `companions`, `desc-pt`, `desc-en`, `guide-pt`,
    `guide-en` (**um idioma por chamada**: os dois passam dos 60 s), `finish` (`missingParts` confere tudo e
    `promote_sheet_draft` promove numa transação, já com o guia e o dono). Passo pesado só começa no início da chamada
    (`STARTS_BEFORE`). Trava `sheet-draft:<mesa>:<slug>` (outra aba recebe `busy`).
  - **Falha da IA/AON nunca promove pela metade**: devolve `waiting` com `retryIn` em recuo (15→30→60→120 s). Sem chave de IA
    é `error`. Só na promoção saem notificação e troféus.
  - O `publish` direto existe só para scripts (`seed-presets`, `check-rolls`, `check-auth`) e cliente antigo; corta o
    aquecimento em 8 s.
- **`guide`** (`guide-core.js`) parte do guia anterior (editado > da versão anterior > curado), com as seções no prompt
  explicitamente; proíbe descrever mecânica sem certeza; sai marcado "gerado por IA". Só grava se a ficha ainda for a que o
  gerou (`publishedAt`). `tidy` tira itálico e listas `*`/`1.` (o `GuideMarkdown` não entende).
- `guide-edit` (`editGuide`): troca o texto, marca `editedAt`, mantém `generatedAt`; 409 se republicada no meio. Regerar tira o `editedAt`.

## Descrições pré-traduzidas (`sheet-descriptions.js`)

- Pacote `{ version, entries: { spell, feat, special, item } }`, **payload idêntico ao da API**. Dois caminhos: estático
  (`public/descriptions/<slug>.json` e `en/`, `build-description-bundle.mjs`) e o da ficha publicada (banco).
- Descrições **globais** (`descriptions`); cada ficha guarda só a lista de nomes (`sheet_description_sets`).
  `GET ?sheetDescriptions=<slug>` monta numa chamada; `POST sheet-descriptions` resolve só o que falta.
- A primeira montagem parte do pacote **estático** do personagem (`vercel.json` `includeFiles: public/descriptions/**`; se
  faltar, busca em `VERCEL_PROJECT_PRODUCTION_URL`).
- **A lista de nomes é uma só** (`characterDescriptionNames` em `descriptionNames.ts`, com as mesmas funções das abas); o
  servidor a recebe do cliente e o script a importa via `ts-loader` — não a reescreva em JS.
- Incremental e acumulativo (teto 300 por tipo). Nunca grava inglês pendente. Trava de 70 s (`try_lock`); não começa grupo
  depois de 30 s e devolve `remaining` (o cliente chama de novo, até 12 rodadas). Nome que a AON não resolve vai para
  `description_misses` por 24 h (falha de tradução/429 NÃO é miss).
- **Mudou o payload (parse, `scaling`, heightening, bastão)? Suba a `CACHE_VERSION` (`src/services/descriptions.ts`) E
  regere os estáticos.** Melhoria só no `spell-scaling.js` (mesmo formato) não pede versão nova: rode
  `scripts/refresh-spell-scaling.mjs` (banco e pacotes, sem traduzir) e suba a `SCALING_REVISION` do cliente.

## Descrições do catálogo no banco (`description-store.js`)

- `/api/feats`, `/api/searches` e `/api/spells` leem a tabela `descriptions` (versão = `CACHE_VERSION` que o cliente manda
  no corpo) antes da AON e gravam o que resolverem, porque o usuário quer tudo pronto no banco, sem AON a cada toque.
- A carga do catálogo inteiro (pt e en) é `node --env-file=.env scripts/warm-catalog-descriptions.mjs`, retomável; rode de
  novo depois de subir a `CACHE_VERSION` ou importar um catálogo novo.
- Confira a cobertura de magias com `node --env-file=.env scripts/warm-catalog-descriptions.mjs --lang pt --kind spell --coverage`. Retire `--coverage` para preparar as descrições faltantes, preservando as já gravadas na versão atual.
- Aqueça as runas com `node --env-file=.env scripts/warm-catalog-descriptions.mjs --runes` e confira com `--coverage`, porque a bancada usa o nome simples e as dádivas usam o nome com `[equipment]`.
- Restrinja a carga a um pacote publicado com `--list <caminho>` e confira com `--coverage`, porque cada etapa do catálogo precisa de cobertura verificável. Use `--list core/ancestries` e `--list core/classes` para aproveitar o markdown completo dos dois pacotes. Na classe, preserve a ordem, as colunas e os valores da AON nas tabelas de progressão e de espaços de magia.
- Aqueça `core/archetypes` pela página completa (`archetypePageMarkdown`), sem a lista de talentos e sem linhas que são só "Click here", porque o app tira o link e a lista publicada já traz o nível ajustado. O português passa pelo portão de números e nomes de classe por bloco.
- Aqueça `core/class-features`, `core/heritages`, `core/backgrounds` e `core/deities` por ID da AON. Copie a descrição para as chaves antigas apenas quando forem unívocas, porque homônimos podem ter regras e fontes diferentes.
- Aqueça os talentos com `--list feats/<grupo>` (ou o prefixo `feats/`) pela chave `Nome [feat-N]`, primeiro em inglês. Grave o nome simples só quando ele é único no catálogo inteiro e com o mesmo payload do ID, porque a Ficha pede pelo nome e a chave antiga pode guardar a edição legada. Só reaproveite português da mesma fonte, nível e ações do inglês do ID.
- Preserve os blocos de benefícios e intercessão nas divindades e as restrições das magias concedidas, porque os separadores da AON também dividem partes da mesma regra.
- Nunca grave payload sem `description` ou com `translationPending` (regra 11).
- Pré-carga em lote com `storedOnly: true` no corpo: devolve só o que está no banco (até 400 nomes), sem AON nem tradutor, porque o seletor pede a lista inteira e não pode disparar tradução de tudo.

## Outros stores

- `table-store.js` (estado da mesa): uma linha por (slug, campo); campo novo = `FIELD_RE` + CHECK em migration. Valida
  slug/campo por regex, 8 KB por escrita. `GET ?char=&field=` = uma fatia (`readField`). `GET ?incoming=<slug>` = o que os
  colegas passaram (`readIncoming`).
- `roll-store.js`: tabelas `rolls` e `shares` tiram o `seq` da **mesma sequência** (o `rev` é o maior `seq`); `at` é do
  servidor; GET devolve as últimas 30 (`read_feed`). Teto 8 KB por rolagem.
- `fix-store.js` (`description_fixes`): correções globais, só prosa (`FIX_FIELDS`), `previous` para desfazer, `fields: {}` volta à automática.
- Base de regras pela plataforma (`rules-platform.js`): importar é um job em passos (`runRuleImportStep` até o prazo, cursor
  salvo a cada página de 100) que o navegador do admin repete; a tela e o `import-rules.mjs` usam os mesmos passos. Publicar
  monta todos os pacotes (~2 s), grava só as listas cujo hash mudou e **copia** as outras da versão anterior; o manifesto sobe
  por último. A mecânica do Foundry precisa do tarball e roda só no script; as tabelas curadas, na tela, vêm da versão anterior.
  Admin é `platform_admins` (`isPlatformAdmin`), nunca papel de GM. O `/api/health` verifica novidades uma vez por semana e
  nunca importa sozinho.
- `build-store.js` (`character_builds`, `mesa_rules`): o build tem dono desde o `build-create`, então escrever é do dono ou do
  GM **real** (`memberRole`) mesmo com `AUTH_REQUIRED` desligado; `mesa-rules-save` também. O slug nasce do nome, é o
  primeiro livre entre builds E `sheets` da mesa, e nunca muda (identidade do estado da mesa). Sem Supabase, o handler usa
  um GM local (`local`) para o dev em memória.
- **No `build-apply`, o retrato é o do servidor** (`build-compile.js`): o motor do Criador compila o `BuildState` salvo
  daquele `rev` (outro `rev` = 409 `stale`) com o catálogo publicado, o conteúdo e as regras da mesa, porque a ficha da
  mesa não pode depender de números que o cliente mandou. Só os avisos do cliente ficam (estão no idioma dele). Sem
  catálogo ou com erro no motor, segue o retrato do cliente com registro, para a mesa não travar.
- **Descrições leem o catálogo local antes da AON** (`rules-local.js`, `bestAonHit`, `localHitsByNames`): nome exato
  na categoria, no mesmo formato de hit (`rules_entries.aon_source` + `markdown`); sem entrada (livro legado, categoria
  não importada), a AON de sempre. A busca sem categoria (a rede de segurança) fica só na AON, porque o catálogo
  devolveria toda entrada homônima de qualquer categoria. `RULES_LOCAL=0` desliga. Mudou a escolha ou a importação? Rode
  `scripts/check-local-aon.mjs`: com e sem o catálogo, a mesma entrada e o mesmo texto no elenco inteiro.
- **Ficha só vira build pelo Criador**: o `finish` do `sheet-draft.js` liga ao build a ficha que traz `covil.buildId`;
  a que não traz (preset de `public/characters/`) é só promovida. Não reponha a conversão de ficha em build, porque a
  entrada do Pathbuilder foi removida e o Criador é a única origem de personagem.
- **O motor vem de `builder-engine.gen.js`, gerado** por `node scripts/build-engine.mjs` a partir de
  `src/modules/character-builder/engine/` (o servidor não importa TS). Regere ao mudar o motor; o `check-builder` falha com
  o pacote velho. Nunca edite o `.gen.js`.
- `notes-store.js` (`character_notes`): um documento por mesa+slug, 128 KB, escrita condicional com `base` e 409.
- `images.js`: apagar imagem é do servidor; `imagePath` só aceita URL nossa. `isMapOwnedImage` nunca deixa apagar `tokens/`.
- `event-handler.js`: `GET ?events=1`; eventos vêm de triggers (ver `src/layouts/AGENTS.md`).
- Cada store tem **fallback em memória** (Map por mesa) para rodar sem credenciais.
- `supabase.js`: chave `SUPABASE_SECRET_KEY` (passa por cima do RLS). Só o servidor escreve.

## Combate com alvos

- Use `GET ?combatTargets=<slug>` para a escolha na ficha. Confira membro e dono ou GM mesmo sem cobrança de login, filtre mapas privados e limite cada alvo a id, nome, indicação de inimigo de pé, URL do token e enquadramento numérico. Use a imagem substituta do mapa só no monstro. Leia os tokens de personagem em lote só para o seletor, sem encarecer a validação de rolagens. A lista não concede permissão para alterar PV.
- Use `combatSaves` com o slug do defensor ou com rollId para o mestre. A resposta passa por `answer_combat_save` com o usuário da sessão. Não aceite um d20 enviado pelo cliente nessa rota.
- Magia ou habilidade de monstro não tem rolagem no banco: o pedido vai por `combat-save-request` (`request_monster_saves`) e a resposta pela mesma rota. `monster_saves` devolve a CD também ao jogador, para a mesa conferir o grau (decisão do usuário).
- Número de monstro só sai para o mestre: encontro por `publicEncounter` (lista do que SAI, então campo novo nasce privado) e mapa por `publicMap` (PV em doze avos, `maskHp`). Encontro com combatente `hidden` é recusado na gravação: seria a cópia de um jogador apagando os números.
- Rerrolagem usa a mesma rota com `reroll: true` (`reroll_combat_save`): uma por salvaguarda, recusada depois de aplicada, e o d20 também é do banco.
- `roll-add` com alvo passa por `publishResolved` (`combat-auto.js`): o servidor confere CA, rola salvaguardas com `randomInt`, e `add_combat_roll` publica a rolagem com `verdict` e aplica o dano na MESMA transação. Conflito relê e refaz a conta com os mesmos d20. Tudo ou nada: o que pede decisão fica em "Conferir".
- `verdict` vindo de fora é ignorado, salvo o do GM em rolagem sem `slug` (monstro). Ele nunca leva a CA nem a CD de defesa de ninguém; `dc` é a CD da salvaguarda pedida pelo monstro; `save` traz o d20 e o bônus da salvaguarda de cada alvo, inclusive monstro (decisão do usuário).
- `combat-engine.gen.js` é gerado (`scripts/build-engine.mjs`): não edite à mão.
