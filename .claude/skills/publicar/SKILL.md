---
name: publicar
description: Fecha uma entrega deste projeto - confere, divide em commits, registra no PROGRESSO ou HISTORICO e faz o push, que publica em produção. Use quando o usuário pedir "commite e faça push", "publique", "suba" ou /publicar. Não use sem um pedido de push.
---

1. `git status` e `git diff`. Separe o que é desta entrega: arquivo que você não mexeu pode ser trabalho de outro agente
   (o Codex usa a mesma pasta). Nunca use `git add -A` nem `git stash`; adicione por caminho e diga no fim o que ficou de fora.
2. Rode o script da área, pela tabela do `AGENTS.md` da raiz, e `npm run build` se mexeu no cliente. Tipos, lint, i18n e
   `check-rolls` o `pre-push` já roda.
3. Tela mudou? Confira com a skill `conferir-tela`. Migration nova? Siga a skill `nova-migration`.
4. Um commit por mudança que se sustenta sozinha, mensagem em português dizendo o que muda para quem usa.
5. Registre num commit de documentação, com os hashes: `docs/<módulo>/PROGRESSO.md` ou, sem ele, uma seção no topo de
   `docs/HISTORICO.md`. Regra nova vai no `AGENTS.md` da área. `git log origin/main..main` não pode ter commit sem registro.
6. `git push`. Se o `pre-push` recusar, conserte a causa.
7. Espere o deploy: `gh api repos/{owner}/{repo}/commits/<sha>/status --jq .state` até `success`. Não dispare deploy
   manual: um webhook atrasado publicaria a versão velha por cima.
8. Responda com o que mudou para o jogador, os commits, o resultado das conferências e o que ficou pendente.
