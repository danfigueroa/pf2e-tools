# Supabase (banco, migrations, Realtime, Storage)

Toda a persistência: Postgres (estado da mesa, fichas e histórico, descrições, traduções, correções, feed, mapas,
encontros, diário, wiki, notas, troféus), Realtime e Storage (bucket `images`). Projeto `htgrzvdzxepbbgbaqkir`, `sa-east-1`.
O Redis e o Vercel Blob saíram; os stores do servidor mantiveram as mesmas funções exportadas.

## Migrations

- Crie com `npx supabase migration new <nome> < /dev/null` e escreva o SQL no arquivo depois: sem terminal, o comando lê o conteúdo da entrada padrão e fica esperando (ou grava o arquivo vazio). Não há Docker nem branch de preview (decisão do usuário / plano gratuito).
- **Antes do commit**: `node --env-file=.env scripts/check-migrations.mjs` (roda as pendentes em produção em `BEGIN…ROLLBACK`).
- **Depois do push**: `npx supabase migration list`. A integração com o GitHub às vezes não aplica; se seguir pendente,
  `npx supabase db push` com o `.env` carregado (o usuário autorizou fazer isso direto).
- **Nunca edite uma migration já aplicada** — crie outra.
- **Toda migration faz os `grant`** do que usa: o projeto não expõe tabelas novas e tem RLS automático (`ensure_rls`), então
  tabela nova não dá privilégio a ninguém, nem ao `service_role`.
- Listas espelhadas que exigem migration ao mudar: CHECK de campos de `character_state` (↔ `FIELD_RE`), linhas de `mesas`
  (↔ `MESA_IDS`/`MESAS`), CHECK de `kind` em `aon_lookups` (`letras:vN`).

## Realtime

- **Só o banco transmite**: trigger → `realtime.send` no canal privado `mesa:<mesa>:<nome>` (`state`, `rolls`, `map:<id>`,
  `maps`, `encounters`, `fixes`, `sheets` — também `preparing`/`prepared` —, `events`, `journal`, `wiki`, `notes`). Só quem
  está em `mesa_members` ouve (RLS em `realtime.messages`).
- Exceções do cliente, liberadas por política de insert só nesses tópicos: Presence em `mesa:<mesa>:presence` (extensão
  `presence`) e Broadcast em `mesa:<mesa>:live:<mapa>` (extensão `broadcast`). Qualquer outro envio do cliente é recusado.
- Payload de aviso de conteúdo secreto (diário, wiki, notas, encontro grande) leva só id/`updatedAt`/`by`; quem ouve relê pela API.

## Storage (bucket público `images`)

- Insert só para membro da mesa, só arquivo NOVO, nome `[a-z0-9-]` com extensão de imagem, nas pastas `tokens/`, `maps/`,
  `monsters/`, `items/`, `wiki/` (qualquer membro) e `journal/` (só `gm`). Sem update nem delete: apagar é do servidor.
- Até 8 MB, só WebP/PNG/JPEG. O upload vai direto do navegador (passar pela função esbarraria nos 4,5 MB do corpo).

## Contas e acesso (`account_access`)

- Toda conta confirmada ganha uma linha (trigger em `auth.users`): teste de 168 h a partir da confirmação. As contas
  existentes na migration `contas_e_mesas_publicas` ficaram **vitalícias** (`lifetime_reason = 'fundador'`).
- Vitalício novo = `update account_access set lifetime_reason = '<motivo>'`; o trigger grava em `lifetime_history`. Nunca
  apague a linha nem o histórico.
- `account_status` decide o acesso: vitalício, ou `saas_settings.billing_test` falso (piloto gratuito), ou teste/pago em dia.
  Ligue `billing_test` **só no projeto de homologação**.
- Policy **restritiva** em `mesa_members` exige conta ativa: Realtime e Storage, que consultam a participação, seguem
  sozinhos. Sessão anônima não tem linha e não vê nada.
- O navegador não insere nem altera `mesa_members` e não lê `mesas`: entrar, criar mesa e mudar papel são funções
  chamadas pelo servidor (`accept_invite`, `create_owned_table`, `change_table_member`).
- Bucket privado `table-images` (modo público): pasta `<tipo>/<mesa>/<arquivo>`, baixado com JWT por membro. O `images`
  público continua para as duas mesas originais (policy restritiva), para não quebrar URLs antigas.

- Nome de usuário em SQL: `account_username(email, raw_app_meta_data)`, nunca `split_part(email, …)`.

## Operação

- **Pausa por inatividade** (7 dias, plano gratuito): o cron do `vercel.json` chama `/api/health` diariamente.
- **`pg_cron`** limpa: anônimos inativos há 180 dias, travas vencidas, misses velhos, `shares` de mais de um dia, estado de
  personagem parado há 180 dias, `mesa_events` de mais de 30 dias, rascunhos de publicação parados há 14 dias.
- **Backup**: `.github/workflows/backup-supabase.yml`, diário, com as imagens de `images` e `table-images` (só `rules` fica fora), **criptografado** (repositório público: artefato é
  baixável). Sem `BACKUP_PASSPHRASE` o workflow falha em vez de publicar aberto. Mexeu nele ou no Storage?
  Rode-o à mão e depois `node --env-file=.env scripts/check-backup.mjs`. O `table-images` exige o segredo
  `SUPABASE_SECRET_KEY` no GitHub: sem ele, a cópia sai incompleta e o `check-backup` a reprova.
- **Conexão direta**: `db.<ref>.supabase.co` é só IPv6; fora daqui use o pooler em modo sessão,
  `aws-1-sa-east-1.pooler.supabase.com:5432` (o `aws-0` recusa). A CLI mascara a chave secreta sem `--reveal`.
- O `.env` local tem as chaves de **produção**: teste na mesa `arton-1515` com slugs `teste-*` e apague.

- Trate `combat_actions.phase = 'captured'` só como registro da rolagem. Nunca reaplique dano de capturas ao reconectar. Valide o vínculo com `check-migrations.mjs --combat` dentro do rollback.
- Grave resultado de combate só por `apply_combat_changes`/`undo_combat_changes`: conferem o "antes" de cada alvo, travam em ordem estável e registram em `combat_applications` (o gatilho escreve o memorial em `combat_actions`). `before` nulo (fatia nunca gravada) precisa de `restore`, que é o que o desfazer grava.
- Em cadeia, `combat_saves` e `monster_saves` só devolvem o salto seguinte depois da resposta do anterior: pedir a todos faria rolar quem a cadeia talvez não alcance.
- Canal `mesa:<mesa>:gm:…` é só do mestre (policy restritiva). `broadcast_map_field` manda por ele o PV dos monstros e tudo de mapa privado; a mesa recebe o PV em doze avos no evento `wound` (`masked_hp`, par de `maskHp` em `map-store.js`). Trigger novo com número de monstro usa esse canal.
- Policy nova em `realtime`, `storage` ou `mesa_members` soma às restritivas que negam sessão anônima; não as remova.

## Conta (`conta_e_recuperacao`)

- `account_usernames` reserva o nome da conta antiga para sempre, por trigger em `auth.users`. Não apague linhas: é o que
  deixa a pessoa entrar pelo usuário depois de adicionar um e-mail.
- Excluir conta é só por `delete_account` (trava as mesas, barra a última GM, apaga em cascata). FK nova para `auth.users`
  precisa de `on delete cascade` ou `set null`, senão a exclusão para de funcionar.
- `supabase/templates/` são os modelos de e-mail, gerados por `scripts/build-mail-templates.mjs` com a moldura do `api/_lib/mail.js`:
  não os edite à mão, para os e-mails do Supabase e os nossos não ficarem diferentes. O projeto hospedado não os lê do repositório: mudou, cole no painel.
