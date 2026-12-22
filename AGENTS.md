# AGENTS.md

**Dice Lair** (antes "Covil de Dados" e, antes disso, "PF2e Toolkit"; repositório, pacote, rotas, chaves de storage e tabelas
seguem `pf2e-tools` de propósito, e os identificadores internos `covil` — `build.covil` das fichas, `covil.operator` e
triggers do banco — também ficam). SPA React 19 + TypeScript + Vite + MUI 7 com ferramentas para Pathfinder 2e **Remaster**, usada na mesa,
no celular. Produto e elenco: `README.md`.

**O `.env` de desenvolvimento aponta para produção.** Para testes, use a mesa `arton-1515` com slugs `teste-*` e
apague os dados de teste no fim.

## Onde está o detalhe

**Leia o `AGENTS.md` de cada área afetada antes de editar**, inclusive quando a mudança cruzar módulos (por exemplo,
ao alterar o handler da wiki em `api/_lib/` ou o `tableState.ts` a partir da ficha).

Cada `AGENTS.md` de área tem ao lado um `CLAUDE.md` com só `@AGENTS.md`: sem ele, o Claude Code não carrega a regra quando lê
o arquivo pelo terminal. Área nova = os dois arquivos; escreva sempre no `AGENTS.md`. **Não crie `CLAUDE.md` na raiz**: ele
tomaria o lugar do `AGENTS.md` dela.

| Área | Arquivo |
| --- | --- |
| Backend, AON, tradução, fichas publicadas, descrições, idioma no servidor, autorização | `api/AGENTS.md` |
| Banco, migrations, RLS, Realtime, pg_cron, backup | `supabase/AGENTS.md` |
| Serviços do cliente: estado da mesa, feed de rolagens, regra compartilhada, presença, auth, descrições, Realtime | `src/services/AGENTS.md` |
| Tema claro/escuro, paleta, contraste | `src/theme/AGENTS.md` |
| Navegação, sidebar, celular, busca ⌘K, notificações, `/mesa` | `src/layouts/AGENTS.md` |
| Início | `src/pages/AGENTS.md` |
| Tela de entrada (login, vitrine) | `src/modules/account/AGENTS.md` |
| Ficha Virtual (`/ficha-virtual`) — classes, rolagens, ações, magias, inventário | `src/modules/character-viewer/AGENTS.md` |
| Criador de Personagem — catálogo de regras, escolhas, compilação e integração com a Ficha | `src/modules/character-builder/AGENTS.md` |
| Iniciativa (`/iniciativa`) e companheiros de combate | `src/modules/initiative-tracker/AGENTS.md` |
| Mapa de Combate (`/mapa/:id?`) | `src/modules/battle-map/AGENTS.md` |
| Estatísticas da Mesa (`/historico`) | `src/modules/session-diary/AGENTS.md` |
| Diário de Campanha (`/diario-campanha/:id?`) e editor Markdown | `src/modules/campaign-journal/AGENTS.md` |
| Wiki da Mesa (`/wiki/:id?`) | `src/modules/wiki/AGENTS.md` |
| Troféus do Dice Lair (`/trofeus/:user?`) | `src/modules/trophies/AGENTS.md` |
| Transformação (`/transformation`) | `src/modules/transformation-statblock/AGENTS.md` |
| Escalar Monstro (`/escalar-monstro`) | `src/modules/monster-scaler/AGENTS.md` |

`server/index.mjs` é o mesmo backend de `api/` para dev local — vale o `api/AGENTS.md`.

## Orquestração no Codex

- Use `gpt-6.2-astra` para planejamento e revisão, inclusive quando delegar os papéis de planner e reviewer.
- Use `gpt-6.2-sol` para os demais subagentes.

## Mapa do código

- Rotas em `src/App.tsx`. Redirecionam: `/character-sheet` → Início (a Ficha em PDF foi removida), `/diario` → `/historico`.
- **Todo módulo é `React.lazy`**; só a Início e o `MainLayout` vão no bundle principal. Nunca importe estaticamente um
  módulo pesado (html2canvas, jsPDF, react-markdown, SDK do Supabase, `DescriptionContent`) fora do chunk dele — confira
  a lista de chunks do `npm run build`. Na moldura, use `title` nativo em vez do `Tooltip` do MUI (puxa o popper.js).
- Tipos e parse do Pathbuilder (`parseCharacterJson`, `normalizeBuild`, `BuildInfo`): `src/pathbuilder/`, usados por todos
  os módulos. Tipos globais: `src/types/index.ts`. O `jspdf` segue nas dependências por causa do `ExportOptions` da Transformação.
- Um módulo por funcionalidade em `src/modules/`: `*Page.tsx` (UI/estado), lógica em arquivos próprios, tipos em `types.ts`.
- Backend: `api/*.js` (Vercel) e `server/index.mjs` (dev) sobre o núcleo `api/_lib/`. Persistência: Supabase (Postgres,
  Realtime, Storage), projeto `htgrzvdzxepbbgbaqkir` em São Paulo; funções da Vercel em `gru1`.

## Comandos

```bash
npm run dev        # Vite (~5173)
npm run dev:api    # backend local (server/index.mjs, porta 3001)
npm run dev:full   # os dois
npm run build      # tsc -b && vite build
npm run lint       # eslint + check-i18n
```

**Antes de dar algo por pronto: `npm run build` e `npm run lint`.** Depois, o script da área que você mexeu
(não há framework de teste; estes scripts são os testes):

| Mexeu em | Rode |
| --- | --- |
| rolagens, sanitizadores, regras de classe, ações, magias, `blocks.ts`, segredos da wiki, XP | `node scripts/check-rolls.mjs` |
| `monster-scaler/scaling.ts` ou tabelas | `node scripts/check-scaling.mjs 200` (sai ≠ 0 se quebrar) |
| heightening de magias | `node scripts/check-heightening.mjs` |
| nomes de característica (`hasSpecial`), motor ou retrato do Criador, ficha publicada | `node --env-file=.env scripts/check-published-sheets.mjs` (só leitura; recompila as fichas das mesas e lista as que pedem "Aplicar na mesa") |
| custo de talento/item/ativável, ficha nova publicada | `node scripts/check-economy.mjs` |
| Criador de Personagem: `sanitize.ts`, `mesaRules.ts`, slug do build, motor (`engine/`) | `node scripts/build-engine.mjs` (motor) e `node scripts/check-builder.mjs` |
| troféus | `node scripts/check-trophies.mjs` |
| `palette.ts` | `node scripts/check-contrast.mjs` |
| SQL do histórico | `node --env-file=.env scripts/check-diary.mjs` |
| acesso, papéis, convites, donos, rascunho de publicação | `node --env-file=.env scripts/check-auth.mjs` (cria e apaga usuários de teste) |
| conta: cadastro, links, senha, e-mail, termos, exclusão | `node --env-file=.env scripts/check-account.mjs` (API) e `node --env-file=.env scripts/check-account-ui.mjs` (telas a 320 px no Brave); não rode junto com o `check-auth` (limite de logins do Supabase) |
| combate com alvos: regra (`check-combat`), banco e permissões (`check-combat-live`) | `node scripts/build-engine.mjs` (o servidor usa o pacote), `node scripts/check-combat.mjs` e `node --env-file=.env scripts/check-combat-live.mjs` (mestre e dois jogadores reais; cria e apaga) |
| migration nova | `node --env-file=.env scripts/check-migrations.mjs` (roda as pendentes em `BEGIN…ROLLBACK`) |
| importação da base de regras (`rules-normalize.js`) ou parsers de descrição (`aon-parse.js`) | `node --env-file=.env scripts/check-local-aon.mjs` (o banco devolve o mesmo documento da AON) |

Scripts de manutenção, à mão: `fetch-creature-tables.mjs` (confira o diff!), `build-description-bundle.mjs
[--published <url>] [--all] [--lang en]`, `prepare-sheets.mjs [mesa] [slug] [--lang en] [--guides-pt|--guides-en]`,
`seed-presets.mjs`, `grant-gm.mjs <mesa> [--user <usuário>]`, `fetch-shared-class-features.mjs`, `fetch-focus-grants.mjs`
(confira o diff), `fetch-save-upgrades.mjs` (Evasion e afins, da base de regras; confira o diff), `build-spell-names-pt.mjs [--items] [--spool <pasta>]`, `warm-catalog-descriptions.mjs [--coverage] [--spool <pasta>]`, `translation-spool.mjs split|status <pasta>`, `check-i18n.mjs --ui`
(rótulos de uma palavra, barulhento).

Roteiros prontos em `.claude/skills/` (o Codex os lê por `.agents/skills`): `publicar`, `conferir-tela`, `nova-migration`.

## Regras globais

1. **Texto de tela = `tr('português', 'English')`** (`src/i18n/index.ts`), os dois lados obrigatórios. O lado português é
   o texto de antes, sem mudança. Datas e números com `locale`, nunca `'pt-BR'` fixo. Dado que só parece texto: `// i18n-ok`
   na linha ou `/* i18n-ignore-file */`. Conteúdo do usuário (notas, nomes, diário) nunca é traduzido. Mensagem de erro
   nova do servidor precisa de entrada em `api/_lib/i18n.js` (`EXACT`/`PATTERNS`), senão sai em português.
2. **Idioma, tema e mesa são CONSTANTES lidas no boot**; trocar recarrega a página (`setLanguage`, `setThemePref`,
   `switchMesa`; entrar/sair/resgatar convite também). Não os transforme em estado reativo: centenas de arquivos importam cores
   como constantes, `tr()` roda no nível do módulo e os caches dos serviços não sabem de mesa.
3. **Cor só de `src/theme/palette.ts`, em hex de 6 dígitos.** Nada de `oklch`/`color-mix`/token de caminho
   (`'primary.light'`): o `html2canvas` não entende, e `accent + '22'` só funciona com hex. Sobre a moldura verde, texto
   `onFrame.*`/`chrome.*`; verde como tinta sobre o conteúdo, `greenInk.*`; texto sobre acento cheio, `onSolid`. Cor nova =
   versão clara e escura + `check-contrast` passando. Detalhe em `src/theme/AGENTS.md`.
4. **Limite de 12 funções serverless (plano Hobby): nunca crie arquivo novo em `api/`.** `api/*.js` já tem 12; a 13ª passa
   no build e derruba o deploy sem erro visível. Endpoint novo entra em `api/search.js` (consulta à AON) ou em `api/state.js`
   via `api/_lib/state-router.js` (estado), sem subpasta (o glob `api/*.js` do `vercel.json` não pega).
5. **Mesa em tudo**: todo store do servidor recebe `mesa` como **primeiro parâmetro explícito** (de propósito, não
   `AsyncLocalStorage`: chamada esquecida aparece no grep); toda chave de
   `localStorage` que é da mesa passa por `mesaKey`. Preferência de interface é do aparelho, sem `mesaKey`. Ver "Mesas".
6. **Só o servidor escreve no banco** (chave secreta). Toda autorização mora no servidor (`access.js` + o handler); a UI
   só esconde botões.
7. **Validação duplicada cliente × servidor** (o servidor é JS puro e não importa TS). Mudou um, mude o par:
   - `sanitizeTableRoll`/`sanitizeTableShare` (`src/dice/tableRoll.ts`, `services/tableShare.ts`) ↔ `sanitizeRoll`/`sanitizeShare` (`roll-store.js`)
   - `sanitizeVerdict`/`sanitizeVersus` (`src/dice/verdict.ts` ↔ `roll-store.js`)
   - `FIELD_RE` (`table-store.js`) ↔ CHECK de `character_state` (migration nova)
   - `MESA_IDS` (`mesas.js`) ↔ `MESAS` (`mesa.ts`) ↔ tabela `mesas` (migration)
   - `SLUG_ALIASES` (`charId.ts` ↔ `sheet-store.js`: o Thalos virou `Thalos Alba` e segue `thalos`)
   - Criador (F2): `sanitizeBuildState` (`character-builder/sanitize.ts` ↔ `build-sanitize.js`), forma e padrões de
     `MesaRules` (cliente ↔ `build-store.js`) e `slugify` do build (`charId.ts` ↔ `build-store.js`).
   - `USER_DOMAIN` (`auth-handler.js` ↔ `services/auth.ts`); `MIN_PASSWORD` (`account-handler.js` ↔ `services/auth.ts` ↔ painel do Supabase);
     `TERMS_VERSION` (`account-handler.js` ↔ `services/account.ts`); `FIX_FIELDS` (cliente ↔ `fix-store.js`); tetos de `notes.ts` ↔ `notes-store.js`
   - `summarize` (`stats.ts`) ↔ SQL `diary_summary` ↔ `summarizeRolls` (`roll-store.js`)
   - `namesCompatible` (`aon-parse.js` ↔ `descriptions.ts`); `TRAIT_PT` e `traitName` (`rule-core.js` ↔ `weaponTraits.ts`)
   - `foldName` ↔ `fold` ↔ `wiki_fold`; links de `blocks.ts` ↔ `wiki-secrets.js`
   - as duas cores inline do `index.html` ↔ `palette.ts`
   O `check-rolls` confere a maioria desses pares com os mesmos casos.
8. **Pesquise a regra na AON antes de escrever código ou preencher dados.** Levante as opções do escopo em todas as fontes
   pertinentes, incluindo suplementos. Leia as tabelas, os pré-requisitos e as exceções que mudam o resultado.
   Use a versão Remaster quando houver. Quando só houver material legado compatível, ele vale (o Remaster é compatível com o legado):
   inclua-o com a etiqueta **Legado / Legacy**, livro e página, salvo livro vetado pela mesa. Antes de concluir, compare as entradas entregues com as da
   fonte e teste a regra e suas exceções. O app permite escolhas além dos limites e avisa. Efeito que o motor não sabe
   calcular com segurança também vira aviso.
9. **Tempo real vem do banco** (trigger → `realtime.send` no canal privado `mesa:<mesa>:<nome>`). O cliente não transmite,
   exceto a presença e os gestos ao vivo do mapa. Ouça só por `listenMesaChannel` e **releia a cada SUBSCRIBED**
   (transmissão perdida não volta). Não use `id` como campo de mensagem (o Realtime põe o dele).
10. **`jsonb` reordena chaves**: no servidor compare com `sameJson` (`api/_lib/json.js`), nunca `JSON.stringify`.
11. **Nada de cachear inglês de tradução que falhou** (`translationPending: true` não vai para cache nenhum). Ver `api/AGENTS.md`.
12. **Estado muda na hora; a animação só apresenta.** Nenhuma animação segura escrita na mesa. Primeira pintura nunca anima
    (`useArmed`). Com `prefers-reduced-motion`, nada treme, gira ou conta. Primitivas em `src/motion/`, sem biblioteca.
13. **Toda imagem passa pelo `useImageUrl`** (traduz URL antiga do Blob e `idb:`), inclusive `<img>` novo.

## Idioma

Cada **conta** escolhe Português ou English (`user_metadata.language`; o `localStorage` `pf2e:language` é só a primeira
pintura). Em inglês a plataforma inteira fica em inglês e as descrições vêm **direto da AON, sem tradução**.
- `lang`, `isEn`, `locale`, `tr()` em `src/i18n/index.ts`, sem biblioteca. Scripts são português, salvo `PF2E_LANG=en`.
- O idioma vai na query de todo `/api/*` (`lang=en`, posto pelo wrapper de `fetch` do `installApiAuth`).
- Vocabulário mecânico em inglês usa o termo canônico do Remaster (funções `translateX`, `traitLabel`…); distância em pés.
- Rolagem no feed sai no idioma de quem rolou (decisão do usuário). Correção de tradução não vale em inglês.
- Detalhe do servidor (descrições `lang`, misses por idioma, guia bilíngue): `api/AGENTS.md`.

## Mesas

Várias mesas no mesmo site, cada uma vendo só o que é dela. Hoje: **Casa do Gordo Online** (`casa-do-gordo`, a legada e
padrão) e **Arton 1515** (`arton-1515`).
- No banco é a coluna `mesa` (FK para `mesas`); no Realtime, `mesa:<mesa>:…`; na API, `?mesa=` (também no POST), resolvida
  uma vez e repassada. Id desconhecido = 400.
- **A legada não tem prefixo**: pedido sem `?mesa=` e chaves `pf2e:<resto>` de sempre; as outras são `pf2e:m:<mesa>:<resto>`.
  Não "normalize" a legada — o cache de todo aparelho dela se perderia.
- Mesa nova = `MESA_IDS` + `MESAS` + migration com a linha em `mesas` + `PRESETS_BY_MESA[<id>]` (pode ser vazio).
- Ficam globais de propósito: traduções, descrições, correções, caches da AON, pacotes `public/descriptions/`, pastas do bucket.

## Login e papéis (resumo)

Conta antiga: usuário + senha (e-mail fictício `<usuário>@covil.local`), que pode ganhar um e-mail e **nunca pode perder o acesso**.
Conta nova, no modo público: e-mail e senha ou Google. Detalhe: `docs/saas/PLANO-LOGIN.md`. Papéis por mesa em
`mesa_members.role` (`player` | `gm`); entra-se por convite. **Ficha tem dono** (`sheets.owner_id`): só o dono e o GM
publicam por cima, restauram e escrevem o estado do personagem; ler é de qualquer membro.
- **Estado do rollout**: contas criadas e toda ficha com dono. A migration
  `contas_e_mesas_publicas` tira o `insert`/`update` direto de `mesa_members` do `authenticated`. O servidor
  nasce fechado (`authRequired` em `access.js`): `AUTH_REQUIRED=0` só vale no backend local. Sessão anônima está desligada no
  Auth e negada nas policies; as linhas anônimas antigas de `mesa_members` não dão acesso a nada (falta só apagá-las).
- **Abertura pública (SaaS)**: atrás de `SAAS_ENABLED`/`VITE_SAAS_ENABLED`, desligadas. Contas por e-mail, mesas criadas
  pelos usuários, teste de 7 dias, vitalícios e Stripe só em sandbox. Ativação: `docs/saas/IMPLANTACAO.md`.
- **Gestão de conta (membros, papéis, senhas, convites), Diário de Campanha e permissões da Wiki exigem o papel real
  SEMPRE**, mesmo com `AUTH_REQUIRED` desligado.
- Os endpoints da AON (`feat`, `search`, `spell`…) exigem conta (`catalogAllowed`); limpar o cache, admin da plataforma. Só `/api/health` é aberto.
- Detalhe: `api/AGENTS.md` (servidor), `src/services/AGENTS.md` (cliente), `src/modules/character-viewer/AGENTS.md` (ficha
  só leitura).

## Banco e migrations (resumo)

- Crie com `npx supabase migration new <nome>`. Antes do commit, `check-migrations`. Depois do push, confira com
  `npx supabase migration list`; se seguir pendente, `npx supabase db push` (autorizado pelo usuário). **Nunca edite migration
  já aplicada** — crie outra.
- **Tabela nova não tem privilégio nenhum** (projeto sem "expose new tables", RLS automático): a migration faz os `grant`.
- Detalhe: `supabase/AGENTS.md`.

## Interface

- **Celular primeiro**: todo layout passa por **320px** (exceto o Mapa, só desktop). `xs` celular, `sm` (600) tablet,
  `md` (900) sidebar permanente.
- Nada de `minWidth` fixo dentro de `flex-wrap`: use `grid` com `repeat(auto-fit, minmax(Npx, 1fr))`. Irmãos JSX não têm
  espaço entre si: fileira de `<span>` vai em flex com `flexWrap`.
- Alvo de toque: o tema já dá `minHeight: 40` a todo `Button` sob `@media (pointer: coarse)`; pips e botões apertados
  crescem no `xs` por conta própria.
- Não redefina `fontSize` de título (o tema já encolhe `h1`–`h4` por media query; `clamp()` quebra o `html2canvas`).
- Barra horizontal = filho largo: ache e conserte; `minWidth: 0` no `main` e `overflow-x: clip` no `body` são só rede.
- Elemento `fixed`/`sticky` embaixo no celular soma `var(--tabbar-h)`; o que centra fora da sidebar usa `var(--sidebar-w)`.
- **No `sx`, número entre 0 e 1 em `width`/`height` é porcentagem** (`width: 1` = 100%). Para 1 pixel, `'1px'`.
- Animação que repete no mesmo elemento: keyframes gêmeos (`twin` em `motion.ts`), não troca de `key` (remontaria o
  formulário com o foco dentro). Delta flutuante fica dentro do cartão (`Card` tem `overflow: hidden`) e é `aria-hidden`.
- Campo de texto longo editado por digitação: **não controlado** (`defaultValue` + ref). Controlado, o textarea do MUI entra
  em laço de remedida ("Maximum update depth exceeded").
- Conferir no navegador: `scripts/shot.mjs` (skill `conferir-tela`) fotografa em 320 e 1440 px, sem login e sem gravar na mesa.
  À mão, sem login: `VITE_SUPABASE_URL= VITE_SUPABASE_PUBLISHABLE_KEY= npx vite`, com `AUTH_REQUIRED=0 npm run dev:api`.

## Marca

Kit em `brand/dice-lair/` (`LEIA-ME.md`: cores, fontes, qual arquivo usar). **Não recolora nem estique os SVGs**;
sobre foto/textura, as versões `-1cor-`; abaixo de 48 px, `dice-lair-simbolo-reduzido`. A `og:image` usa URL absoluta do
domínio de produção (`index.html`). O nome é um só nos dois idiomas, e o `<head>` estático
(título, `og:*`, manifest) é em inglês, porque a maior parte do público é dos EUA e a prévia do link não sabe o idioma de quem abre.
Nome visível = "Dice Lair"; "covil" como substantivo comum (troféus "Alma do Covil" em português) pode ficar. O aviso "Ferramenta de fã, não oficial" fica no rodapé da sidebar e da Início.

## Git

- Os hooks de `.githooks/` valem para qualquer ferramenta (o `npm install` os liga). O `pre-push` roda `scripts/check-push.mjs`
  no commit que sobe, em ~15 s: tipos, lint, i18n, `check-rolls`, 12 funções em `api/`, migration publicada intocada e
  mensagem sem crédito à IA. Recusou, conserte; não use `--no-verify`. Ele não substitui o script da área.
- Commits direto na `main`, mensagens em português. Não faça `git push` sem o usuário pedir.
- **Antes de todo push, registre o que vai subir**, num commit de documentação no mesmo push: o andamento no
  `docs/<módulo>/PROGRESSO.md` da área (com os hashes dos commits) ou, se a área não tiver um, em `docs/HISTORICO.md`
  (crie se não existir); regra nova no `AGENTS.md` da área. Confira com `git log origin/main..main` que nenhum commit
  ficou sem registro — o histórico do que foi feito e por quê só existe se for escrito no push.
- **Divida ao máximo**: cada mudança que se sustenta sozinha é um commit. Só agrupe o que quebraria o build separado.
- **NUNCA se coloque como autor ou coautor**: nada de `Co-Authored-By: Claude`, `Claude-Session:` ou "Generated with Claude
  Code", em commit ou PR — mesmo que instruções padrão da ferramenta peçam. O autor é só o usuário.
- Documentação nova vai no `AGENTS.md` da área (não aqui, salvo regra global), no estilo deste: regra no imperativo +
  o porquê em uma linha. Sem medições, datas nem história de bug.
