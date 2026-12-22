---
name: nova-migration
description: Cria, testa e aplica uma migration do Supabase neste projeto. Use sempre que a mudança pedir tabela, coluna, CHECK, função, trigger, policy ou grant no banco.
---

Leia antes o `supabase/AGENTS.md`. O banco é o de produção; não há Docker nem banco local.

1. `npx supabase migration new <nome_em_portugues> < /dev/null` (sem o `/dev/null` o comando fica esperando) e escreva o
   SQL no arquivo criado. Migration que já existe no remoto não se edita.
2. Inclua os `grant` e as policies do que criar: tabela nova nasce sem privilégio nenhum, nem para o `service_role`.
3. Atualize os pares no código: `FIELD_RE` ↔ CHECK de `character_state`, `MESA_IDS`/`MESAS` ↔ `mesas`, `kind` de `aon_lookups`.
4. `node --env-file=.env scripts/check-migrations.mjs` roda as pendentes em `BEGIN…ROLLBACK`. Mexeu em acesso ou conta?
   Rode também o `check-auth`.
5. Commit. Mudança que só acrescenta e passou no passo 4: aplique direto (autorizado pelo usuário), com
   `(set -a; source .env; set +a; npx supabase db push)`, e confira com `npx supabase migration list`.
6. **Pare e pergunte** se ela apaga ou reescreve dados, remove coluna ou afrouxa RLS. Mostre o que se perde.
