# Abrir o Covil para novas mesas

**Situação desta entrega.** O cadastro público e a integração Stripe começam desligados. O caminho de menor impacto é ensaiar com um segundo projeto Supabase e um deployment Preview da Vercel. O piloto pode permanecer gratuito. A integração aceita exclusivamente a sandbox Stripe e recusa o ambiente Production da Vercel. A cobrança comercial exige outra entrega e um plano de hospedagem compatível. O Hobby é destinado a uso pessoal e não comercial. [Plano Hobby](https://vercel.com/docs/plans/hobby)

## Como funcionam as contas

| Situação | Como a conta chega lá | Acesso |
| --- | --- | --- |
| **Vitalícia** | Contas existentes na migration de 2026-12-03 (`fundador`) ou concessão do admin | Sempre, acima de teste e assinatura |
| **Em teste** | E-mail confirmado: 168 horas a partir da confirmação, uma única vez | Até o fim do teste |
| **Assinante** | Checkout pago (mensal, trimestral ou anual); o webhook grava o fim do período | Até o fim do período pago |
| **Vencida** | Teste ou assinatura terminou | Só a página da conta. Mesas, fichas e dados ficam guardados |

- A identidade é o **UUID**. Fichas, mesas, troféus e acesso seguem o UUID, então trocar o e-mail de uma conta não muda nada disso.
- Enquanto `saas_settings.billing_test` for falso (piloto gratuito), toda conta com registro tem acesso; o teste é contado, mas não bloqueia.
- Papel é **por mesa** (`player` ou `gm`). Uma conta joga em uma mesa e mestra outra. Admin da plataforma (`platform_admins`) é outra coisa: não dá papel de GM em mesa nenhuma.
- Contas antigas entram com usuário ou e-mail e senha. Contas novas usam e-mail e senha, confirmados por link, ou o Google. Detalhe em [`PLANO-LOGIN.md`](PLANO-LOGIN.md).
- O nome mostrado para a mesa é o apelido na mesa, o nome de usuário (`app_metadata.username` ou o `@covil.local`) ou `#<início do id>`. O e-mail real nunca aparece para os outros membros.

## Painel da plataforma

Em **Painel da plataforma** (`/plataforma/admin`), visível só para quem está em `platform_admins`:

- **Contas**: total, vitalícias (e fundadores), assinantes, em teste, vencidas, ativas em 7 e 30 dias e cadastros por dia.
- **Assinaturas e receita**: assinantes por plano e, lidos da Stripe, receita mensal recorrente, últimos 30 dias, total
  arrecadado e faturas pagas, por moeda. Sem Stripe configurada no ambiente, o painel diz que a receita está indisponível.
- **Mesas e uso**: mesas (e quantas foram criadas por usuários), jogadores, GMs, rolagens e sessões em 30 dias, fichas,
  personagens do Criador, páginas da wiki, mapas e a última atividade de cada mesa.
- **Lista de contas**: busca por usuário, e-mail ou id, filtro por situação, as mesas e o papel de cada conta, e o botão
  **Dar/Retirar vitalício** com motivo. O histórico registra `admin:<UUID>` como operador.

Para tornar outra conta admin, insira o UUID em `public.platform_admins` pelo SQL Editor.

## 0. Contas externas (só você pode criar)

Cada bloco libera um recurso e pode ser feito sozinho. Nenhum muda as contas existentes.

**Agora, com o modo de hoje ligado**

1. **Feche o cadastro no Supabase** até o corte: Authentication → Sign In / Providers → desligue *Allow new users to sign up*. O cadastro por convite continua funcionando, porque quem cria a conta é o servidor.
2. **Resend**: crie a conta, adicione um domínio de envio (ex.: `mail.danielfigueroa.dev`) e os registros SPF, DKIM e DMARC no DNS. Espere o *Verified* e crie uma chave de API.
3. **"Adicionar e-mail"**: na Vercel (Production), crie `RESEND_API_KEY`, `MAIL_FROM` (`Dice Lair <nao-responda@mail...>`) e `APP_ORIGIN` (o domínio HTTPS do site) e refaça o deploy. As contas antigas passam a ver o aviso na Início.
4. **"Esqueci a senha"**, no Supabase:
   - Authentication → SMTP: `smtp.resend.com`, porta 465, usuário `resend`, senha = a chave, o mesmo remetente.
   - URL Configuration → Site URL = o domínio do site. Os links dos modelos usam esse valor.
   - Email Templates: cole `supabase/templates/confirmation.html` em *Confirm signup*, `recovery.html` em *Reset password* e `email_change.html` em *Change email address*. Os assuntos estão em `supabase/config.toml`.
   - Senha mínima 8, *Confirm email* e *Secure email change* ligados. Deixe *Secure password change* **desligado**: ele exige um código por e-mail que a conta antiga não recebe, e o servidor já confere a senha atual.
   - Rate Limits: envios por hora compatíveis com o plano do Resend.
   - Na Vercel, `VITE_ACCOUNT_EMAIL=1` e novo deploy. Teste com a sua conta.

**Para abrir ao público**

5. **Google**: no Google Cloud, tela de consentimento externa (escopos `openid email profile`, links `/privacidade` e `/termos`) e um cliente OAuth Web com redirect `https://<ref>.supabase.co/auth/v1/callback`. No Supabase, ligue o provedor e inclua a origem do site em *Redirect URLs*. Publique a tela de consentimento e use `VITE_GOOGLE_LOGIN=1`.
6. **Turnstile, nesta ordem** (invertida, ninguém entra):
   1. Crie o widget *Managed* com o domínio do site e defina `VITE_TURNSTILE_SITE_KEY`. Refaça o deploy.
   2. Confira que o login atual funciona no site publicado.
   3. No Supabase, Attack Protection → ligue o CAPTCHA com a *secret key*.
   4. Entre de novo. Se falhar, desligue a opção no Supabase: volta na hora.
   Com ele ligado, os roteiros `check-*` que fazem login direto no Auth passam a ser recusados: rode-os em um projeto de ensaio.
7. **`VITE_SUPPORT_EMAIL`**: o contato mostrado nos termos e na privacidade.

## 1. Escolher o ambiente e preservar as contas

1. Anote o domínio público, o projeto Supabase e o deployment Vercel que atendem os amigos. Confirme quem pode administrar ambos e habilite MFA nos painéis. Guarde os segredos no gerenciador da equipe.
2. Para o ensaio, crie um projeto Supabase exclusivo. Use uma URL estável de Preview que você controla. Nas configurações de integração GitHub do Supabase confira qual branch aplica migrations em qual projeto. Neste repositório um push de migrations para a main pode aplicá-las automaticamente. Faça o ensaio antes desse push.
3. Antes do corte, faça backup do banco, inventário dos objetos dos buckets e uma restauração em ambiente isolado. Confirme que usuários Auth, identidades, donos das fichas, vínculos e arquivos podem ser recuperados. Backups de banco guardam os metadados do Storage e os arquivos precisam de cópia própria. [Checklist de produção do Supabase](https://supabase.com/docs/guides/deployment/going-into-prod) · [Backups](https://supabase.com/docs/guides/platform/backups)
4. Inventarie contas e papéis pelo SQL Editor. Guarde a lista de UUIDs com acesso restrito. Conta descartável de QA confirmada também aparece aqui. Confira a lista antes da migration.

~~~sql
select u.id, u.email, u.email_confirmed_at, m.mesa, m.role
from auth.users u left join public.mesa_members m on m.user_id = u.id
where not coalesce(u.is_anonymous,false) and u.deleted_at is null
order by u.id, m.mesa;
~~~

A migration fotografa todas as contas confirmadas existentes naquele instante e registra o motivo `fundador`. A identidade é o UUID, inclusive para os logins antigos em `@covil.local`. Os amigos entram com o usuário e a senha de sempre, na mesma tela de entrada. Criar uma conta com o e-mail pessoal gera outra identidade. Para recuperar uma conta antiga sem e-mail, confirme a identidade do titular por um canal conhecido e use **Senha provisória** no Painel da plataforma. Um GM administra a mesa e não deve controlar credenciais globais.

## 2. Preparar o Supabase

1. Vincule a CLI **ao projeto de homologação**. Confira a referência com `npx supabase projects list` e `npx supabase migration list`. Confira cada versão local ausente na coluna remota. Rode os comandos a partir da raiz.

~~~sh
npx supabase link --project-ref REF_DA_HOMOLOGACAO
npx supabase migration list
npx supabase db push --dry-run
npx supabase db push
npx supabase migration list
~~~

2. A migration `20261203191558_contas_e_mesas_publicas.sql` cria o acesso por conta, o histórico de vitalícios, o período de teste, as operações transacionais de mesa e o bucket privado `table-images`. Revoga os grants de **coluna** que permitiam criar vínculos diretos. As policies de Realtime e Storage consultam a participação efetiva. A tabela de mesas também deixa de poder ser enumerada pelo navegador.
3. No **Authentication → URL Configuration**, defina o Site URL HTTPS do ambiente e os redirects exatos que você administra. No provedor **Email**, habilite o provedor e a confirmação de e-mail. Desligue anonymous sign-ins. Mantenha a criação pública de usuários desabilitada até a API protegida estar servindo. [Configuração de URLs](https://supabase.com/docs/guides/auth/redirect-urls)
4. Configure o SMTP, os modelos e a Site URL como no passo 0.4. Os links levam `token_hash` a `/confirmar` e funcionam em outro aparelho. [SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [Templates](https://supabase.com/docs/guides/auth/auth-email-templates)
5. Em **Authentication → Rate Limits**, ajuste a cota de envios à capacidade do SMTP e aos usuários previstos. Mantenha os links válidos por uma hora e 60 segundos entre reenvios (o par do contador na tela). Acompanhe entregas e bounces. Ligue o CAPTCHA na ordem do passo 0.6. [Limites do Auth](https://supabase.com/docs/guides/auth/rate-limits)
6. Confira a foto dos fundadores, a configuração inicial e os grants efetivos. O campo `billing_test` deve ser falso. A última consulta deve retornar falso nos dois campos.

~~~sql
select user_id, lifetime_reason from public.account_access where lifetime_reason is not null;
select * from public.saas_settings;
select has_any_column_privilege('authenticated','public.mesa_members','INSERT') as pode_entrar,
       has_any_column_privilege('authenticated','public.mesa_members','UPDATE') as pode_mudar_papel;
~~~

Novas contas recebem exatamente 168 horas a partir da confirmação do e-mail. Um novo login, uma segunda mesa ou outro convite preservam a data. Durante o piloto gratuito o vencimento é registrado, mas não bloqueia acesso. Em homologação com cobrança de teste, o vencimento leva a pessoa à página da conta e preserva fichas e mesas.

## 3. Configurar a Vercel

Em **Project → Settings → Environment Variables**, selecione o escopo antes de salvar. Use credenciais diferentes em Development, Preview e Production. Marque segredos do servidor como Sensitive. Variáveis `VITE_*` são incorporadas ao JavaScript público durante o build. Faça um novo deploy após alterar variáveis. [Ambientes e variáveis](https://vercel.com/docs/environment-variables)

| Variável | Piloto público gratuito | Finalidade |
| --- | --- | --- |
| `SUPABASE_URL` | URL do projeto do ambiente | API do servidor |
| `SUPABASE_SECRET_KEY` | Chave secreta do mesmo projeto | Operações privilegiadas, somente no servidor |
| `VITE_SUPABASE_URL` | Mesma URL | Auth, Storage e Realtime do cliente |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Chave publicável correspondente | Cliente |
| `AUTH_REQUIRED` | `1` | Corte do modo legado |
| `SAAS_ENABLED` | `1` | API de contas públicas, autorização, proteção das consultas e criação de mesas |
| `VITE_ACCOUNT_EMAIL` | `1` | "Esqueci a senha" (SMTP e modelos prontos) |
| `RESEND_API_KEY`, `MAIL_FROM`, `APP_ORIGIN` | Resend e domínio HTTPS | "Adicionar e-mail" das contas antigas |
| `VITE_GOOGLE_LOGIN` | `1` com o provedor ligado | Botão do Google |
| `VITE_TURNSTILE_SITE_KEY` | Site key | CAPTCHA (passo 0.6) |
| `VITE_SUPPORT_EMAIL` | Contato público | Termos e privacidade |
| `VITE_SAAS_ENABLED` | `1` | Formulário de e-mail, gerenciamento de mesas e uploads privados |
| `STRIPE_TEST_ENABLED` | `0` | Checkout desativado |
| `CRON_SECRET` | Valor aleatório de alta entropia | Autentica o cron de manutenção na abertura pública |

Mantenha `SUPABASE_DB_URL`, senha do banco e senha de backup restritas à operação e ao CI que realmente precisa delas. Preserve as chaves da tradução. No Firewall, limite tráfego automatizado nas consultas caras e monitore invocações, latência e custos do tradutor. O código reutiliza as 12 funções existentes. O preço da assinatura nunca vem do navegador.

**Ordem do corte.** Primeiro aplique as migrations e prepare o SMTP. Em seguida faça o deploy da API e do frontend com as flags do piloto, ainda com novos cadastros fechados. Teste login dos amigos, links antigos e bloqueio de pedidos sem sessão. Revise aliases, previews e URLs de deployments antigos com acesso às credenciais de produção. Proteja ou remova deployments antigos inseguros e rotacione as credenciais privilegiadas que eles carregavam. Só então permita novos cadastros no Supabase e publique o link. Um rollback para um servidor antigo com chave de serviço válida pode reabrir acesso aos dados.

## 4. Criar e administrar mesas

1. O novo usuário cria a conta com e-mail e senha e confirma pelo link, ou entra com o Google. Pode entrar com a mesma conta em outros aparelhos. O suporte pode confirmar a identidade pelo UUID no painel.
2. Em **Minha conta e mesas** crie uma mesa pelo nome. O banco cria o grupo e seu primeiro GM na mesma transação. Nomes podem coincidir. O ID estável é gerado a partir de um UUID. A mesma tentativa repetida retorna a mesma mesa. Cada conta pode criar cinco mesas por janela móvel de 24 horas.
3. Na mesa, o GM abre **Membros**, gera um convite de jogador, define validade e quantidade de usos e envia o link. O usuário pode entrar pelo link ou digitar o código. Copiar o link de navegação da mesa não concede participação. Divulgue um convite de GM somente quando a intenção for conceder esse papel.
4. Um jogador pode mestrar outra campanha na mesma conta. A troca de mesa recarrega a página e usa armazenamento e canais da mesa escolhida. O nome no seletor vem das participações do usuário. Os IDs e as chaves locais das duas mesas originais são preservados.
5. As novas imagens do modo público vão para `table-images` e são baixadas com JWT. O bucket legado `images` continua público para preservar URLs existentes. Para tornar um arquivo antigo confidencial, reenvie no modo público, atualize as referências e trate a remoção da cópia pública separadamente. Os pacotes de regras distribuídos e dados já baixados no aparelho continuam acessíveis localmente. O controle de acesso protege novas operações e dados de servidor.

## 5. Conceder ou retirar um vitalício

O caminho normal é o **Painel da plataforma** (seção acima). Pelo SQL Editor, use acesso de operador. Localize a conta confirmada em **Authentication → Users**, confirme o UUID e execute a alteração com motivo e referência interna. Use uma sessão administrativa individual para rastreabilidade. A aplicação registra instante, UUID e motivos anterior e novo. O vitalício prevalece sobre datas de teste e assinatura e não promove o titular a GM ou admin.

~~~sql
update public.account_access
set lifetime_reason = 'Parceria editorial — referência interna'
where user_id = 'UUID_DA_CONTA'::uuid
returning user_id, lifetime_reason;

select changed_at, operator, previous_reason, reason
from public.lifetime_history where user_id = 'UUID_DA_CONTA'::uuid order by id;
~~~

Verifique que a alteração devolveu exatamente a conta pretendida e que **Minha conta e mesas** mostra **Vitalício**. Para encerrar uma parceria, atualize `lifetime_reason = null` no mesmo UUID. Revise antes o teste e a assinatura dessa conta. A concessão não cancela uma assinatura no provedor. Em uma operação comercial, combine o cancelamento no portal com o titular para evitar outra renovação.

## 6. Ensaiar assinaturas na sandbox Stripe

Use apenas o Supabase de homologação e um Preview controlado. O fluxo aguarda o fim da semana gratuita e oferece Checkout sem coletar cartão durante o cadastro. Os três planos dão acesso pessoal a todas as mesas de que o usuário faz parte.

1. Crie um produto na sandbox Stripe com três **preços recorrentes** na moeda que quiser testar. Configure mensal como mês × 1, trimestral como mês × 3 e anual como ano × 1. Anote os três `price_...`. Configure o Customer Portal de teste com cancelamento e atualização do meio de pagamento. [Preços recorrentes](https://docs.stripe.com/products-prices/manage-prices) · [Portal](https://docs.stripe.com/customer-management)
2. Em **Workbench → Webhooks**, adicione o destino `https://SEU-PREVIEW/api/clear-cache?stripe=1`. Ele reutiliza uma função existente e valida o corpo bruto com o segredo de assinatura. Inscreva `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid` e `invoice.payment_failed`. Confirme que o destino é acessível à Stripe mesmo se o Preview usar Deployment Protection. [Webhooks](https://docs.stripe.com/billing/subscriptions/webhooks)
3. No Preview configure `STRIPE_TEST_ENABLED=1`, `STRIPE_TEST_SECRET_KEY=sk_test_...`, `STRIPE_TEST_WEBHOOK_SECRET=whsec_...`, `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_QUARTERLY`, `STRIPE_PRICE_ANNUAL` e `APP_ORIGIN` com a origem HTTPS exata do app. Faça redeploy. O formulário envia apenas o identificador do plano. O servidor escolhe o preço, a conta e as URLs de retorno.
4. No **banco isolado de homologação**, habilite o ensaio e avance o vencimento apenas de uma conta descartável recém-confirmada. Um fundador continua vitalício.

~~~sql
update public.saas_settings set billing_test = true where singleton;
update public.account_access set trial_until = now() - interval '1 minute'
where user_id = 'UUID_DE_TESTE'::uuid and lifetime_reason is null;
~~~

5. Confirme que a conta vencida entra em **Minha conta e mesas**, vê os três planos e não consegue usar operações da mesa. Abra um Checkout, confira valor, moeda e intervalo na página da Stripe e use um cartão oficial de teste. Retornar ao app não concede acesso. O webhook relê as assinaturas do cliente na Stripe, exige preço conhecido, assinatura ativa e fatura paga, e grava o fim do período. Reabra a página da conta após a entrega. [Cartões de teste](https://docs.stripe.com/testing)
6. Repita para cada intervalo com outra conta de teste. Reenvie um evento pelo painel, simule falha de pagamento e cancelamento no portal. Confirme o estado no banco e a resposta HTTP registrada pela Stripe. Cancelamento ao fim do período mantém o período já pago enquanto a assinatura continua ativa. Uma assinatura encerrada perde o acesso pago. Para reprocessar, reenvie um evento do mesmo cliente. A revisão no banco evita escrita atrasada e a Stripe tenta novamente em caso de falha temporária.
7. Para encerrar o ensaio, volte `billing_test` para falso, desative `STRIPE_TEST_ENABLED`, faça redeploy e desative o destino da sandbox. Manter o banco de teste separado evita confundir pagamentos simulados com assinaturas reais.

## 7. Aceite, observabilidade e recuperação

| Verificação | Resultado esperado |
| --- | --- |
| Conta antiga nas duas mesas | Mesmo UUID, dono das mesmas fichas, acesso vitalício |
| E-mail novo, link vencido e válido | A confirmação válida abre a conta e inicia uma única semana |
| Dois usuários criam mesas com o mesmo nome | IDs diferentes, cada criador GM apenas da própria mesa |
| Convite de uso único, vencido e revogado | Um novo membro no primeiro caso, nenhum nos demais |
| Jogador e GM em mesas diferentes | A lista de mesas, os dados e os canais seguem a participação. O último GM permanece |
| Imagem nova e URL legada | A nova exige sessão e participação. Links públicos legados continuam funcionando |
| Aba aberta quando termina o teste | Próxima operação protegida pede renovação. Na reconexão o Realtime reavalia a política |
| Checkout duplicado e webhook reenviado | Uma reserva por tentativa, acesso calculado com o estado atual da Stripe |
| Vitalício com teste vencido | Continua acessando e não precisa iniciar checkout |

Monitore falhas de confirmação, entregas SMTP, picos de criação, 401/402/403/429/5xx, filas de webhooks e duração da API. Registre IDs operacionais e evite coletar tokens, códigos de convite, conteúdo da mesa ou dados do cartão nos logs. Configure alertas de uso e custo na Vercel, no Supabase, na Stripe e no serviço de tradução. Revise conexões simultâneas do Realtime, egress do Storage e limites de funções com carga representativa antes de divulgar para influenciadores.

Se houver problema, feche novos cadastros no Supabase e suspenda a divulgação. Mantenha a API protegida e o login existente. Para problema de cobrança no ensaio, desligue a exigência de assinatura no banco de homologação e a criação de Checkout no Preview. Corrija por nova migration e redeploy. Antes de restaurar backup, identifique a janela de dados afetada e ensaie a recuperação em outro projeto. Nunca apague participações, contas, fichas ou vitalícios como parte de um rollback de interface.

## 8. Passagem do piloto ao serviço pago

Antes da primeira cobrança real, migre para um plano Vercel que permita uso comercial, defina preços e moedas, confira os direitos de uso comercial do conteúdo PF2e distribuído e formalize políticas de privacidade, retenção, cancelamento, reembolso, tributos e atendimento nos mercados atendidos. Revise as cotas e o plano do Supabase para o tráfego previsto.

A implementação atual aceita apenas chaves de teste. A próxima entrega deve criar um modo **live** separado, com catálogo de preços e IDs de clientes/assinaturas isolados por ambiente, checkout e portal de produção, webhook live com segredo próprio, reconciliação periódica de entregas perdidas, métricas de faturamento e ensaio de recuperação. Nunca copie `paid_until` da sandbox para produção. Preserve os UUIDs dos fundadores. Decida e comunique previamente como os pilotos gratuitos receberão os sete dias a partir do lançamento. Faça um rollout controlado antes de anunciar assinaturas.
