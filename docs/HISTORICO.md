# Histórico

Registro do que subiu nas áreas sem `PROGRESSO.md` próprio, com os commits.

## Telas de bastidor

- **2026-12-03 — Membros, Configurações da mesa, Painel da plataforma e Base de regras redesenhadas.** Seguindo a skill
  `frontend-design`: o vocabulário da Início (título em Cinzel, uma faixa escura com a ação principal, seções sem caixa)
  no lugar da pilha de cartões iguais. Faixas: convites ativos, controle da sessão, composição das contas e receita,
  versão do catálogo e progresso da importação. Conferido a 375 e 1280 px e no tema escuro. Commits: `3054116` (cores),
  `db1f96b` (esqueleto), `b50f728` (membros), `20cc140` (configurações), `a23976a` (painel), `f0a09a6` (regras),
  `1274116` (regra).

## Contas e abertura pública

- **2026-12-03 — Base para abrir o Covil a outras mesas (desligada).** Toda conta confirmada ganha registro de acesso; as
  11 contas existentes ficaram vitalícias (`fundador`) e contas novas teriam 7 dias de teste. Mesas criadas pelos usuários
  (`m-<uuid>`), convites e papéis passam por funções transacionais no banco; o navegador não se inscreve mais sozinho em
  `mesa_members` (parte do cutover). Login por código de e-mail, página `/conta` e ensaio de assinatura mensal,
  trimestral e anual na sandbox da Stripe, tudo atrás de `SAAS_ENABLED`/`VITE_SAAS_ENABLED`. As sessões anônimas antigas
  perdem o acesso. Passo a passo em `docs/saas/IMPLANTACAO.md`. Commits: `21717d3` (banco), `6513cb2` (servidor),
  `f43ffa0` (tela), `6f2e8d9` (documentação).

- **2026-12-03 — Painel da plataforma (`/plataforma/admin`).** Só para o admin: contas por situação (vitalícia, assinante,
  em teste, vencida), cadastros por dia, contas ativas, assinantes por plano, receita lida da Stripe (sandbox, por ora),
  mesas e uso, e a lista de contas com busca para dar ou retirar vitalício (o histórico guarda qual admin mudou). O nome
  de usuário deixou de sair do e-mail, e o login aceita usuário ou e-mail. Commits: `03b70bc` (banco), `c6f25b3`
  (servidor e login), `e3e69a1` (tela), `f5dfe69` (regras).
- **2026-12-03 — "Visto por último" volta a funcionar.** Parado desde 2026-11-01 (o cliente perdeu o acesso direto a
  `mesa_members` com o login); agora o servidor marca ao abrir o app. Commit: `4e4a486`.

## Ficha Virtual

- **2026-12-02 — Botão "Usar" para talentos que o Golpe cobra.** Hunter's Aim, Flurry of Blows, Ki Strike, Inner Upheaval,
  Spellstrike, Exacting Strike e Poison Weapon estavam em `DEDICATED` (o diálogo do Golpe cobra o custo deles) e por isso
  ficavam sem botão na linha, ao contrário do Deadly Aim. Agora mostram "Usar · N ações" (custo da AON; valor conferido
  quando o pacote vem sem `actions`) e abrem o Golpe com o talento ligado; o menu lista só os ataques em que o talento
  vale. As ações saem ao rolar, sem cobrança em dobro. Perfect Strike (reação), Debilitating Strike (ação livre), Reactive
  Strike, Stand Still e Devise a Stratagem ficam de fora. Commits: `21db3fa` (preset no Golpe), `12d1b23` (botão e rotas),
  `67d64c8` (`check-economy` e `check-rolls`), `248ca7f` (regra no `AGENTS.md`).
