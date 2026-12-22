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
