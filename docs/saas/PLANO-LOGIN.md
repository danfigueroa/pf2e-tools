# Plano: login pronto para o público

Objetivo: qualquer pessoa cria conta e entra sem atrito, com e-mail e senha ou com Google. O cadastro tem proteção
contra robôs, a pessoa pode excluir a própria conta e as regras de privacidade estão publicadas. Tudo fica atrás de
`VITE_SAAS_ENABLED`/`SAAS_ENABLED` (o CAPTCHA é exceção, ver a fase 3). Nada muda para as duas mesas de hoje até o corte
de `docs/saas/IMPLANTACAO.md`.

## Decisões

| Tema | Decisão | Por quê |
| --- | --- | --- |
| Entrada | E-mail e senha no lugar do código por e-mail | Pedido do Dan: sem código para digitar |
| Confirmação e senha esquecida | Por **link** no e-mail | Um clique, sem código |
| Fluxo do Supabase | `implicit` (o padrão do SDK), não PKCE | Com PKCE, o link aberto em outro navegador (cadastro no PC, e-mail no celular) não abre sessão |
| Senha | Mínimo de 8 caracteres, no painel e no cliente | As senhas antigas de 6 continuam entrando: o Supabase só confere ao definir |
| Contas antigas (`@covil.local`) | Seguem entrando com usuário e senha; ganham "Adicionar e-mail" | Sem e-mail real, não há como recuperar a senha |
| Google | Provedor nativo do Supabase | Mesmo e-mail confirmado = mesma conta (vinculação automática) |
| CAPTCHA | Cloudflare Turnstile, nativo do Supabase Auth | Gratuito, quase sempre invisível |
| E-mail | Resend: SMTP do Supabase e a API direta para o "Adicionar e-mail" | 100 e-mails por dia no plano gratuito |
| Ensaio | Projeto Supabase separado (homologação) | O CAPTCHA vale para o projeto todo, e o `.env` de dev aponta para produção |

## Regras que valem para todas as fases

- Todo texto novo usa `tr('pt', 'en')`. Erro novo do servidor ganha entrada em `api/_lib/i18n.js`.
- Nenhum arquivo novo em `api/`: as ações novas entram no `auth-handler.js`, pelo `state-router.js`.
- Tudo que é de login fica no chunk lazy da tela de entrada. O script do Turnstile só carrega quando a tela aparece.
- Todo layout passa em 320px.
- O mínimo de senha é um par cliente ↔ painel do Supabase: mudou um, mude o outro.
- Ao fim de cada fase: `npm run build`, `npm run lint`, `node --env-file=.env scripts/check-auth.mjs` e o script novo
  `check-saas-auth` (fase 6).

---

## Fase 0 — Configuração externa (contas do Dan)

Cada item libera uma fase. As fases 1, 4 e 5 só precisam do item 0.1 para o teste final; o código anda antes.

**0.1 Supabase de homologação** (para todas as fases)
1. Criar o projeto na região São Paulo (plano gratuito), linkar a CLI e rodar `npx supabase db push`.
2. Criar `.env.homolog` com URL e chaves desse projeto. Os scripts rodam com `--env-file=.env.homolog`.
3. No painel de Authentication: anonymous sign-ins desligado, confirmação de e-mail ligada, senha mínima de 8,
   Site URL e redirects (`http://localhost:5173/**`, a URL de homologação `/**` e, no fim, a de produção).
   "Secure email change" fica ligado.

**0.2 Resend** (fases 1 e 4)
1. Criar a conta e adicionar um domínio de envio, por exemplo `mail.danielfigueroa.dev`.
2. Criar no DNS os registros SPF, DKIM e DMARC que o Resend indicar e esperar o "Verified".
3. Criar uma chave de API.
4. No Supabase, em Authentication → SMTP: host `smtp.resend.com`, porta 465, usuário `resend`, senha = a chave,
   remetente `Dice Lair <nao-responda@mail...>`.
5. Rate limit de e-mails/hora compatível com 100 por dia (ex.: 30/h).
6. Na Vercel, `RESEND_API_KEY` e `MAIL_FROM` (usados no "Adicionar e-mail" da fase 1.6).

**0.3 Google Cloud** (fase 2)
1. Criar o projeto, a tela de consentimento (externo, escopos `openid email profile`, logo e links de privacidade e
   termos da fase 5) e um cliente OAuth "Aplicativo da Web".
2. Origem autorizada: o domínio do app. Redirect URI: `https://<ref>.supabase.co/auth/v1/callback` (um por projeto
   Supabase).
3. No Supabase, em Authentication → Providers → Google: client ID e secret.
4. Publicar a tela de consentimento. Em modo "Testing", só os e-mails cadastrados entram.

**0.4 Cloudflare Turnstile** (fase 3)
1. Criar um widget "Managed" com os hostnames de produção, homologação e `localhost`. Guardar a site key e a secret key.
2. Em homologação, usar as chaves de teste da Cloudflare, que sempre passam.

---

## Fase 1 — E-mail e senha

**1.1 Cliente Supabase** (`src/services/supabase.ts`)
- Manter `flowType` implícito e `detectSessionInUrl` (padrão).
- Expor uma função que lê e limpa o erro do hash (`#error=access_denied&error_code=otp_expired…`), para a tela de entrada
  avisar "link vencido, peça outro".

**1.2 Serviço de conta** (`src/services/auth.ts`)
- `signUp(email, password, captchaToken?)`: chama `client.auth.signUp` com `emailRedirectTo: origin + '/'` e devolve
  `'confirm'` (precisa confirmar), um erro traduzido ou recarrega a página.
- Tratar `user.identities.length === 0`, que é o caso de e-mail já cadastrado: o Supabase não diz isso para não vazar
  quem tem conta. A resposta é a mesma do sucesso ("se o e-mail for novo, você recebe o link"), com o botão "Esqueci a
  senha" à vista.
- `resendConfirmation(email)`: `client.auth.resend({ type: 'signup', email })`.
- `requestPasswordReset(email, captchaToken?)`: `resetPasswordForEmail` com `redirectTo: origin + '/nova-senha'`.
- `signIn` passa a aceitar `captchaToken`. Erros traduzidos para `email_not_confirmed` (com reenviar), `invalid_credentials`
  e 429.
- `MIN_PASSWORD = 8` exportado, para os formulários usarem.

**1.3 Tela de entrada** (`src/modules/account/PublicLogin.tsx`)
- Reescrever com os passos `signin | signup | forgot | sent` (aba Entrar / Criar conta no topo):
  - **Entrar**: "E-mail ou usuário" + senha + "Esqueci a senha". O usuário antigo (sem `@`) continua indo para `@covil.local`.
  - **Criar conta**: e-mail, senha e confirmação da senha, com indicador simples de força; caixa "Li e aceito os
    Termos e a Política de Privacidade" (links da fase 5).
  - **Esqueci a senha**: e-mail.
  - **Confira seu e-mail**: diz para onde foi, com "reenviar" (espera de 60 s) e "usar outro e-mail".
- Somem o passo de código e o `signInWithOtp`.
- Reusar o `LoginLayout`, o tremor de erro (`SHAKE`) e o "Bem-vindo!" do `LoginPage`.

**1.4 Nova senha** (`src/modules/account/NewPasswordPage.tsx`, novo)
- No `AuthGate`: com sessão e `pathname === '/nova-senha'`, mostrar esta tela antes do app.
- Senha + confirmação → `updateUser({ password })` → `replaceState('/')` e recarregar.
- Sem sessão em `/nova-senha` (link vencido ou aberto duas vezes): volta ao login com o aviso e o "Esqueci a senha" aberto.

**1.5 Convite pendente**
- O `pf2e:invite` já fica em `localStorage`. Conferir que ele sobrevive a cadastro → link de confirmação → volta, no
  mesmo aparelho.
- Em outro aparelho o código se perde. A tela `JoinPage` mostra "Tem um código de convite?", que já existe.

**1.6 "Adicionar e-mail" para conta antiga**
- Problema: o "Secure email change" manda confirmação para os dois endereços, e o `@covil.local` não recebe nada.
- Servidor, ação `account-email` no `auth-handler.js` (conta-nível, sem `?mesa=`):
  1. Só para conta cujo e-mail termina em `@covil.local`; senão, 409.
  2. Valida o formato do e-mail; limite de 3 pedidos por hora por conta.
  3. Grava `app_metadata.username` (para o nome não se perder quando o e-mail mudar).
  4. Chama `auth.admin.generateLink({ type: 'email_change_new', email: atual, newEmail })` e envia o `action_link` pela
     API do Resend (`fetch`, `RESEND_API_KEY`), com um modelo em pt ou en conforme o `lang`.
- Cliente: item "Adicionar e-mail" no menu da conta (perto de "Trocar senha") e um aviso na Início para conta
  `@covil.local`: "Adicione um e-mail para poder recuperar a senha".
- Depois de confirmar, a pessoa entra com o e-mail. O nome de usuário fica só como nome de exibição. A tela de
  confirmação diz isso.
- Antes do corte: script único que grava `app_metadata.username` em todas as contas `@covil.local`, para não depender
  do passo 3.

**Critério de pronto da fase 1:** na homologação dá para criar conta, confirmar pelo link (no mesmo navegador e em
outro), entrar, errar a senha, pedir nova senha, trocar e entrar com a nova; e-mail repetido não vaza; conta antiga
entra por usuário, adiciona e-mail e depois entra pelo e-mail; tudo em pt e en, em 320px.

---

## Fase 2 — Google

- `signInWithGoogle()` em `auth.ts`: `signInWithOAuth({ provider: 'google', options: { redirectTo: origin + '/' } })`.
- Botão "Continuar com Google" no topo de Entrar e de Criar conta, com o logo oficial do Google (regras de marca do
  Google), e uma linha "ou" separando do formulário.
- Volta do Google: o SDK lê o hash. Erro (`#error=`) vira aviso pelo mesmo caminho da 1.1.
- O teste de 7 dias: o Google cria a conta com e-mail confirmado, e o gatilho `start_account_trial` já cobre. Conferir
  na homologação.
- Nome: o `me` do servidor mostra `username ?? '#id'`. Para conta Google, usar a primeira parte do e-mail como nome de
  exibição inicial na mesa (`member-set-name` já existe) e nunca o e-mail inteiro.
- Conta que nasceu com e-mail e senha e entra pelo Google com o mesmo e-mail vira uma conta só (o Supabase vincula). Conferir.

**Critério de pronto:** conta nova pelo Google entra e ganha o teste; uma conta existente com o mesmo e-mail mantém o
mesmo UUID; cancelar na tela do Google volta ao login com aviso.

---

## Fase 3 — CAPTCHA (Turnstile)

- `src/modules/account/Turnstile.tsx` (novo):
  - Carrega `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit` só quando monta.
  - Renderiza o widget com `VITE_TURNSTILE_SITE_KEY` e entrega o token por callback.
  - Expõe `reset()`, porque o token vale **uma vez**: depois de cada tentativa, certa ou errada, pede outro.
  - Sem site key configurada, não renderiza nada e devolve `undefined` (dev local e modo sem Supabase).
- Usar nos formulários Entrar, Criar conta e Esqueci a senha (`PublicLogin`) e no `LoginPage` antigo das mesas de hoje.
  O botão fica desabilitado até haver token.
- Passar `options.captchaToken` em `signInWithPassword`, `signUp`, `resetPasswordForEmail` e `resend`.
- O `register` por convite (modo de hoje) cria a conta no servidor e depois chama `signIn`, que leva o token.
- `scripts/check-auth.mjs` e os outros que fazem `signInWithPassword` passam a obter a sessão por
  `admin.generateLink({ type: 'magiclink' })` + `verifyOtp({ token_hash })`, que não pedem CAPTCHA.
- **Ordem do corte, obrigatória**:
  1. Deploy do front com o widget, já no modo de hoje.
  2. Conferir que o login das mesas atuais segue funcionando.
  3. Ligar o CAPTCHA no painel do Supabase (Bot and Abuse Protection, Turnstile, secret key).
  4. Testar de novo.
  Ligar antes do passo 1 tranca todo mundo para fora.
- Previews da Vercel não estão nos hostnames do Turnstile: o ensaio é na homologação.

**Critério de pronto:** com o CAPTCHA ligado na homologação, as três ações funcionam e uma chamada direta à API do Auth
sem token recebe 400; os scripts passam.

---

## Fase 4 — Excluir a conta

**4.1 Servidor** — ação `account-delete` no `auth-handler.js` (conta-nível, sem `?mesa=`)
1. Exige sessão de conta real (não anônima).
2. Reautenticação: o corpo traz `password`, conferida com um `signInWithPassword` no servidor. Conta só Google, sem
   senha, exige `last_sign_in_at` de menos de 10 minutos (a tela pede para entrar de novo pelo Google).
3. Confirmação digitada: o corpo traz `confirm: 'EXCLUIR'` (ou `'DELETE'` em inglês).
4. Bloqueio: se a pessoa é a **única GM** de alguma mesa que tem outros membros, 409 com a lista dessas mesas. Ela
   precisa promover outro GM ou sair da mesa antes. Mesa em que ela é o único membro é apagada junto.
5. Stripe: se `account_access.stripe_customer` existir, cancela as assinaturas ativas (`subscriptions.cancel`). Hoje só
   na sandbox (`stripe-test.js`).
6. Imagens: apaga o avatar e as imagens pessoais. As imagens de mesa (mapa, wiki) ficam com a mesa.
   **Risco a conferir na homologação**: o Supabase recusa apagar usuário que é dono de objetos no Storage. Se acontecer,
   uma migration nova cria uma função que zera o `owner_id` das imagens que ficam.
7. `auth.admin.deleteUser(id)`. O resto sai em cascata: `mesa_members`, troféus, `account_access` e preferências. Ficam
   sem dono (`on delete set null`): `sheets.owner_id`, builds do Criador e `mesas.created_by`.
8. Registro: um log no servidor só com o UUID e o horário, sem e-mail nem conteúdo.

**4.2 Cliente**
- Seção "Excluir conta" no fim de "Minha conta e mesas" (`JoinPage.tsx`) e no menu da conta.
- O diálogo explica o que some (acesso, troféus, participação) e o que fica (fichas e textos nas mesas, sem dono), pede
  senha e a palavra de confirmação, mostra o 409 com as mesas e um link para Membros.
- Sucesso: `signOut` e volta ao login com "Conta excluída".

**4.3 Fichas sem dono**
- Conferir na Ficha Virtual e no Criador que `owner_id` nulo não quebra nada. O GM reatribui com o `sheet-assign`,
  que já existe.

**Critério de pronto:** excluir funciona para conta só com senha, só com Google e com as duas; a última GM é barrada;
depois da exclusão o mesmo e-mail pode criar conta nova do zero; o `check-saas-auth` cobre os casos.

---

## Fase 5 — Privacidade e termos

- Páginas `src/pages/PrivacyPage.tsx` e `src/pages/TermsPage.tsx` (lazy), em pt e en.
- Rotas `/privacidade` e `/termos` **fora do `AuthGate`**: em `App.tsx`, um `Routes` antes do portão para esses dois
  caminhos. A tela de entrada, o Google e o rodapé da sidebar linkam para elas.
- Conteúdo da política (rascunho meu, revisão jurídica sua):
  - Dados coletados: e-mail, nome e foto do Google, IP e registros técnicos, conteúdo da mesa.
  - Finalidade e base legal (LGPD).
  - Operadores: Supabase (Brasil), Vercel, Resend, Stripe, Cloudflare e os provedores de IA que geram guias e traduções
    a partir da ficha.
  - Transferência internacional, retenção, direitos do titular (acesso, correção, exclusão pela fase 4), contato do
    controlador e cookies (só sessão e preferências locais).
- Termos: uso de fã, conteúdo PF2e sob a licença ORC/Paizo Community Use (`docs/saas/LICENCIAMENTO.md`), conteúdo do
  usuário, conduta, assinatura e cancelamento, limitação de responsabilidade.
- A caixa de aceite do cadastro (fase 1.3) guarda a versão aceita em `user_metadata.terms` (data e versão). Conta
  Google aceita na primeira entrada, numa tela curta antes do app.

**Critério de pronto:** as páginas abrem sem login em 320px, nos dois idiomas, e o link aparece no cadastro, na tela
do Google e no rodapé.

---

## Fase 6 — Testes (`scripts/check-saas-auth.mjs`, novo)

Roda contra a homologação (`--env-file=.env.homolog`) e se recusa a rodar se a URL for a de produção.

| Caso | Esperado |
| --- | --- |
| `signUp` novo | Usuário criado sem confirmação; `account_access` ainda não existe |
| Confirmar (`generateLink` signup + `verifyOtp`) | Sessão abre; teste de 168 h a partir da confirmação |
| `signUp` com e-mail existente | Mesma resposta do novo; nenhum usuário novo |
| Login com senha errada | 400; nenhuma sessão |
| Reset de senha (`generateLink` recovery) + `updateUser` | Senha nova entra, a velha não |
| Senha de 7 caracteres | Recusada |
| Conta `@covil.local` + `account-email` | Depois de confirmar, entra pelo e-mail; `username` preservado |
| Identidade Google simulada (usuário criado pelo admin com provider google) | Teste iniciado; `me` não expõe o e-mail |
| `account-delete` sem senha / senha errada / sem palavra de confirmação | 400 / 403 / 400 |
| `account-delete` da única GM com jogadores | 409 com a mesa |
| `account-delete` válido | 200; `me` dá 401; fichas com `owner_id` nulo; mesmo e-mail cria conta nova |

No fim, o script apaga tudo que criou. Entrada nova na tabela de testes do `AGENTS.md` raiz.

---

## Ordem e dependências

1. Fase 1 (código) → 2. Fase 5 (os links são pré-requisito do Google e do aceite) → 3. Fase 2 → 4. Fase 4 →
5. Fase 3 por último, porque mexe no login das mesas de hoje e tem ordem de corte própria → 6. Fase 6 ao longo das
   fases, fechada no fim.

Cada fase é uma série de commits pequenos e registra o andamento em `docs/HISTORICO.md` antes do push. As regras novas
vão para `src/modules/account/AGENTS.md`, `src/services/AGENTS.md` e `api/AGENTS.md`.

## Depois desta entrega (fora do login)

Modo live da Stripe, plano comercial da Vercel e o corte (`docs/saas/IMPLANTACAO.md`). Abuso de teste grátis com
e-mails descartáveis ou apelidos `+` do Gmail fica para quando aparecer.
