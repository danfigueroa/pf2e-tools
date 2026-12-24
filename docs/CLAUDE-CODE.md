# Claude Code neste projeto

Como o assistente está configurado aqui, por quê, e o que foi feito. Base: as guias
[Best practices for Claude Code](https://code.claude.com/docs/en/best-practices) e
[Prompting Claude Opus 5.6](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6),
comparadas com o repositório e com o histórico das sessões em 2026-12-22.

Princípio: o que tem exceção fica em texto (`AGENTS.md`); o que não pode ter exceção fica em hook ou permissão; roteiro
que se repete vira skill.

## Andamento

### 1. Regras de área que não chegavam (`44f3a084`)

- O `AGENTS.md` de uma subpasta só carrega sozinho com a ferramenta Read, e aqui quase toda leitura é pelo terminal
  (7.539 chamadas de Bash contra 326 de Read). O carregamento automático tinha acontecido 10 vezes no histórico inteiro.
- Cada área ganhou um `CLAUDE.md` com `@AGENTS.md`, que carrega também com `cat`, `head`, `sed -n` e `grep` de um arquivo.
  Conferido com um `head` em `src/theme/palette.ts`. O Codex continua lendo o `AGENTS.md`.
- Limite que sobra: edição por script (`sed -i`, Python) sem leitura antes não carrega a regra.

### 2. Regras sem exceção viraram configuração (`69ade3e6`, `64a58547`)

| Regra | Onde é garantida |
| --- | --- |
| IA nunca é autora nem coautora | `attribution: false` em `.claude/settings.json`, `.githooks/commit-msg` e `pre-push` |
| Tipos, lint, i18n e `check-rolls` antes de publicar | `pre-push` |
| No máximo 12 funções em `api/` | `pre-push` |
| Migration publicada não se edita | `pre-push` (compara com o que já está no remoto) |
| Não abrir o `.env` de produção | `permissions.deny` em `.claude/settings.json` |

- São hooks do git, e não do Claude Code, para valerem também no Codex e no terminal.
- O `pre-push` confere o commit numa cópia temporária, porque a pasta pode ter trabalho pela metade de outro agente.
- Push só de documentação pula tipos e lint. O `vite build` ficou de fora: se ele falha, a Vercel mantém a versão anterior.
- O bloqueio do `.env` pega Read, `cat` e `head`. `node --env-file=.env` e `source .env` continuam funcionando, porque os
  scripts precisam deles.
- Cada recusa foi testada com um commit ruim de propósito. Conferir à mão: `node scripts/check-push.mjs [commit]`.

### 3. Roteiros que se repetiam viraram skills (`1d19fd02`, `e8f5eaf9`)

- `/publicar`: conferir, dividir em commits, registrar, push e esperar o deploy.
- `/conferir-tela`: usa o novo `scripts/shot.mjs`, no lugar do script de navegador que cada sessão reescrevia.
- `/nova-migration`: criar, testar com rollback, aplicar e conferir; para e pergunta se houver perda de dados.
- `/conferir-magias-de-monstro`: varre as magias de todos os monstros da AON, ou só dos da próxima sessão, pelo mesmo caminho da mesa.
- O Claude também as aciona sozinho quando o pedido casa com a descrição. Moram em `.claude/skills/`; `.agents/skills` é um
  atalho para o Codex (não testado lá).
- Testado: ficha do Loki em 320 e 1440 px, escuro, com clique em aba e com clique inexistente (falha, como deve).

### 4. Instruções menores (`1684db02`, `aefb9c49`, `e1560fdd`)

- **Ficha Virtual**: de um arquivo de 40 mil caracteres para um núcleo de 8 mil e sete assuntos em
  `src/modules/character-viewer/regras/`. Cada um tem no topo os arquivos de código a que se aplica (`paths`) e um atalho em
  `.claude/rules/`, que é de onde o Claude Code carrega. Abrir `rage.ts` traz o núcleo e `classes.md`, nada mais (conferido).
  As linhas foram movidas sem reescrever; uma comparação automática não achou nenhuma perdida.
- **Criador**: o PROGRESSO caiu de 127 mil para 31 mil caracteres. As fases F0 a F10 foram, sem alteração, para
  `PROGRESSO-FASES.md`, e a regra não manda mais ler tudo antes de qualquer correção.
- **Raiz**: saiu o que o código já mostra (estrutura de módulos, redirecionamentos). Os scripts de manutenção foram para a skill `/manutencao`.
- Assunto novo na Ficha = arquivo em `regras/` com `paths`, atalho em `.claude/rules/` e linha na tabela do `AGENTS.md` dela.
- Próximos candidatos, se crescerem: `api/AGENTS.md` (29 mil caracteres) e o do Criador (33 mil).

### 5. Instruções vencidas ou contraditórias (`f1a7e289`, `ae3cab51`)

- `api/AGENTS.md` dizia num ponto que o catálogo sempre exige conta e em outro que só com `SAAS_ENABLED`. Vale o primeiro
  (código e produção conferidos: 401 sem sessão).
- Nomes que não existem mais no código foram trocados (`resolveEntry`, `PresenceSlot`, `stage_markdown`).
- O resumo de login da raiz perdeu o histórico do rollout, já encerrado.
- O README ainda oferecia a importação do Pathbuilder, removida em 2026-12-21.
- Memória do assistente (fora do repositório): login, Supabase e subagentes reescritas com o que ainda vale; saíram as duas
  de planos encerrados (reimport no fim, push por etapa da auditoria). Cópia em `~/.claude/backups/memoria-pf2e-2026-12-22/`.

### 6. Configuração (`c02d5600`)

No repositório: plugin de navegação TypeScript ligado; os de Go e Swift desligados só aqui. Em máquina nova, instale o
servidor com `npm i -g typescript-language-server typescript`.

Na máquina do Dan (`~/.claude`, fora do repositório):

- `"$defaults"` em `autoMode.environment`: sem ele a lista própria pode substituir o contexto padrão do modo automático.
- GSD (11 agentes, comandos e o aviso de atualização) movido para `~/.claude/backups/gsd-1.20.5/`, porque só foi usado em uma
  sessão. A barra de status, que veio dele, ficou. O "Roll Initiative" tem um `.planning/` do GSD: para voltar a usá-lo,
  devolva as pastas do backup ou reinstale. O `settings.json` anterior está em `~/.claude/backups/settings-2026-12-22.json`.

## Como pedir

- **Tarefa longa sem parar no meio**: `/goal <condição que dá para conferir>`, por exemplo `/goal todas as etapas do PLANO.md
  feitas, build e lint limpos`.
- **Mudou de assunto**: `/clear`. Sessão com vários temas compacta mais, custa mais e perde detalhe.
- **Cálculo de regra ou bug difícil**: `/effort high`; no dia a dia o padrão (`medium`) basta.
- **Visual**: diga "capriche no visual" ou "seja ambicioso"; sem isso o Opus 5.6 faz a versão simples.
- **Corrigiu duas vezes e segue errado**: `/clear` e um pedido novo com o que aprendeu.
- **Fechar a entrega**: `/publicar`.

## Manter

- Regra que o assistente furou duas vezes: se não tem exceção, vira checagem no `scripts/check-push.mjs`; se tem, uma linha
  no `AGENTS.md` da área. Não adianta pôr em maiúsculas.
- De tempos em tempos, `/doctor prompt-audit` procura instrução vencida ou contraditória.
- Alvo de tamanho: umas 200 linhas por arquivo. A raiz está em 213.
