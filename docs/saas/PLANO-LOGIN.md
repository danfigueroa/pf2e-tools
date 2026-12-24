# Contas: cadastro, login e recuperação

O que existe, por que é assim e o que falta para abrir ao público. O passo a passo das contas externas e do corte está em
[`IMPLANTACAO.md`](IMPLANTACAO.md).

## Situação

| Parte | Código | Para ligar |
| --- | --- | --- |
| Trocar senha com a atual, sair de todos os aparelhos | No ar para todas as contas | Nada |
| Senha provisória pelo Painel da plataforma (conta sem e-mail) | No ar | Nada |
| "Adicionar e-mail" para as contas antigas | Pronto, escondido | `RESEND_API_KEY`, `MAIL_FROM`, `APP_ORIGIN` |
| "Esqueci a senha" | Pronto, escondido | SMTP e modelos no Supabase, `VITE_ACCOUNT_EMAIL=1` |
| Cadastro público por e-mail e senha, termos, excluir conta | Pronto, desligado | `SAAS_ENABLED=1` e `VITE_SAAS_ENABLED=1` |
| Google | Pronto, desligado | Provedor no Supabase, `VITE_GOOGLE_LOGIN=1` |
| CAPTCHA (Turnstile) | Pronto, desligado | `VITE_TURNSTILE_SITE_KEY`, **depois** a opção no Supabase |

**Ainda não testado, porque depende das contas externas:** entrega real de e-mail (SMTP e Resend), ida e volta do Google e
o CAPTCHA exigido pelo Supabase. O resto passou nos roteiros da seção "Testes".

## As contas que já existem

São contas de usuário e senha com um e-mail fictício (`<usuário>@covil.local`), todas vitalícias. Garantias:

- **Nada nelas mudou.** A migration `conta_e_recuperacao` só cria tabelas e funções. O UUID continua sendo a identidade:
  fichas, mesas, papéis, troféus e o vitalício seguem com ele.
- **A senha antiga de 6 caracteres continua entrando.** O mínimo de 8 só vale ao definir uma senha nova.
- **O nome de usuário é reservado** em `account_usernames`. Depois de adicionar um e-mail, a pessoa entra pelos dois, e
  ninguém pode registrar o nome dela.
- **Sem e-mail, a recuperação depende de alguém**: do GM (só com o modo público desligado) ou do admin, no Painel da
  plataforma. Por isso vale ligar o "Adicionar e-mail" **antes** do corte e pedir que todos adicionem o seu.
- **Criar uma conta nova com o e-mail pessoal gera outra identidade.** Quem já tem conta deve entrar e adicionar o e-mail.

## Decisões

| Tema | Decisão | Por quê |
| --- | --- | --- |
| Base | Supabase Auth, sem trocar de provedor | Já guarda as contas; trocar arriscaria as identidades |
| Links do e-mail | `token_hash` em `/confirmar`, gasto só no clique do botão | Antivírus e prévias abrem o link antes da pessoa. Funciona em outro aparelho |
| Fluxo do SDK | PKCE | Na volta do Google, o token não passa pela URL. Os links do e-mail não dependem dele |
| E-mail já cadastrado | Mesma resposta do cadastro novo | Não revela quem tem conta |
| Entrar pelo usuário depois de ter e-mail | O servidor acha o e-mail (`account-login`) e não o conta | Usuário inexistente e senha errada dão a mesma resposta |
| "Adicionar e-mail" | Token nosso (só o hash no banco, 1 h, uso único), enviado pelo Resend | A troca nativa exige confirmação também no endereço antigo, e o `@covil.local` não recebe nada |
| Origem dos links | `APP_ORIGIN`, nunca o `Host` do pedido | Um `Host` forjado mandaria o token para outro site |
| Troca de senha | Servidor confere a atual; as outras sessões caem | Quem pega o celular destravado não toma a conta |
| Conferência de senha | `check_account_password` no banco | Não abre sessão e funciona com o CAPTCHA ligado |
| Limite de tentativas | `account_attempt`, no banco | Vale entre as instâncias da Vercel |
| Aceite dos termos | `account_access.terms_version`, escrito pelo servidor | O `user_metadata` a própria pessoa edita |
| GM e senhas | O GM só gera provisória para conta sem e-mail | Um GM não pode assumir a conta de quem joga na mesa dele |
| Sair | Só deste aparelho; "Sair de todos" é separado | O padrão do SDK derrubava todos |

## Excluir a conta

`delete_account` faz tudo em uma transação:

- **Última GM de uma mesa com mais gente**: 409 com o nome das mesas. É preciso promover outra pessoa antes.
- **Mesa criada por usuário em que ela está sozinha**: apagada junto. As duas mesas originais nunca são apagadas por aqui.
- **Fichas e textos em outras mesas**: ficam, sem dono. O GM reatribui a ficha em Membros.
- **Admin da plataforma**: recusado, para não deixar o painel sem ninguém.
- **Assinatura**: cancelada na Stripe antes. Se a Stripe falhar, a conta não é excluída.
- Pede a senha e a palavra EXCLUIR. Conta só do Google precisa ter entrado há menos de 10 minutos.

## Testes

| Roteiro | Cobre |
| --- | --- |
| `node --env-file=.env scripts/check-account.mjs` | API contra o Auth real: cadastro, links, senhas, e-mail da conta antiga, limite, termos, exclusão. Compara um retrato das contas existentes antes e depois |
| `node --env-file=.env scripts/check-account-ui.mjs` | As telas a 320 px no Brave, nos dois modos, com a chave de teste do Turnstile |
| `node --env-file=.env scripts/check-mail.mjs --domain <remetente>` | O que falta configurar: DNS, Resend, Supabase Auth e modelos. Só leitura; com `--send`, manda um e-mail à caixa de teste do Resend |
| `node --env-file=.env scripts/check-migrations.mjs --saas` | Funções e grants em `ROLLBACK` |

O de API e o de telas usam contas de teste e as apagam. Sem `--send`, nenhum manda e-mail. O Supabase aceita 30 logins por 5 minutos por IP: rodar
estes roteiros junto com o `check-auth` pode estourar o limite e reprovar logins que estão certos.

## Pendências

Marque aqui o que for concluído. O passo a passo de cada item está na seção 0 de [`IMPLANTACAO.md`](IMPLANTACAO.md).

**Já, com o modo de hoje**

- [ ] Abrir o site publicado e entrar com uma conta antiga: a conferência automática parou na verificação de robôs da Vercel.
- [x] Fechar o cadastro no Supabase (*Allow new users to sign up*) até o corte. O convite continua funcionando.

**Antes de abrir**

- [x] E-mails com a marca, iguais no Supabase e no Resend (`scripts/build-mail-templates.mjs`).
- [x] Resend: conta e domínio de envio `mail.danielfigueroa.dev` verificado (DNS na Hostinger, com DMARC em observação).
- [x] Chave do Resend só de envio, na Vercel e no `.env`. Confira com `check-mail.mjs`.
- [x] Ligar "Adicionar e-mail" (`RESEND_API_KEY`, `MAIL_FROM`, `APP_ORIGIN`). Falta testar o aviso da Início com uma conta sem e-mail.
- [ ] Pedir às contas antigas que adicionem um e-mail: 10 das 11 não têm como recuperar a senha sozinhas.
- [x] Ligar "Esqueci a senha": SMTP, modelos, Site URL e senha mínima 8 no Supabase; depois `VITE_ACCOUNT_EMAIL=1`. Testado de ponta a ponta com uma conta real.

**Para abrir ao público**

- [ ] Google: cliente OAuth, provedor no Supabase, `VITE_GOOGLE_LOGIN=1`. Testar a ida e volta.
- [x] CAPTCHA: widget `Dice Lair` do Turnstile (*Managed*), Site Key na Vercel e proteção ligada no Supabase. Login real conferido.
- [ ] Dar outro caminho de login aos roteiros `check-auth`, `check-account`, `check-account-ui` e `check-combat-live`: com o CAPTCHA, o Supabase
  recusa o login direto deles. Não desligue a proteção em produção para rodá-los sem avisar o usuário.
- [ ] `VITE_SUPPORT_EMAIL` e revisão jurídica de `src/pages/LegalPage.tsx`, que é um rascunho.
- [ ] Plano de e-mail compatível com a divulgação: o Resend gratuito manda 100 por dia, o que serve para o piloto.
- [ ] Corte: reabrir o cadastro no Supabase, `SAAS_ENABLED=1` e `VITE_SAAS_ENABLED=1`, seguindo `IMPLANTACAO.md`.

Fora desta entrega: verificação em duas etapas, passkeys e exportação dos dados pela tela (hoje, por pedido ao contato).
