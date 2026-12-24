# Serviços do cliente (`src/services/`)

Lado servidor de cada um: `api/AGENTS.md`. Banco e canais: `supabase/AGENTS.md`.

## Supabase no cliente (`supabase.ts`)

- Chave publicável + a sessão de quem entrou. **O navegador não escreve nada no banco**; entrar numa mesa é o servidor.
- O SDK é `import()` num chunk próprio: **nunca o importe estaticamente**.
- A sessão se grava pelo `sessionStore` (`deviceStorage.ts`), nunca pelo padrão do SDK: com o `localStorage` cheio ele troca em
  silêncio para a memória, e a pessoa cai na tela de entrada a cada recarga. Cache novo refazível entra na `CACHE_RE`, que é o que
  se descarta quando falta espaço; rascunho e estado da mesa, nunca.
- Pré-carga em lote de descrições fica só em memória: o catálogo passa da cota do `localStorage`.
- `listenMesaChannel` é o único jeito de ouvir um canal. A cada SUBSCRIBED (inclusive reconexão), releia o que pode ter perdido.
- Canal aberto no módulo e nunca fechado quando o StrictMode sai e entra no mesmo tópico em seguida (senão volta o canal
  que estava saindo e o aparelho para de ouvir) — ou feche com folga (o `mapLive` espera 3 s).

## Auth (`auth.ts`)

- Estado, `useRole`, `canEditSheet`, e o wrapper de `fetch` (`installApiAuth`) que põe o JWT e o `lang` em **todo** `/api/*`.
- Entrar, sair e resgatar convite recarregam a página. 403 de papel volta como `pf2e:forbidden` (aviso na tela); 401 relê o
  login. Sessão anônima antiga é descartada no boot. Sem Supabase: modo `local`, com todas as permissões.
- `account.ts` guarda cadastro, links, senha, e-mail, termos e exclusão; `captcha.ts`, o Turnstile (sem chave, não carrega
  nada). `signIn` tenta o `@covil.local` direto no Auth e, recusado, pergunta ao servidor (`account-login`): a conta antiga
  pode já ter e-mail real.
- `signOut` sai só deste aparelho (`scope: 'local'`); o padrão do SDK derruba todos.
- O cliente usa PKCE. Link de e-mail vai por `token_hash` + `verifyOtp`, que não depende do navegador do cadastro.
- `VITE_SAAS_ENABLED=1` (`publicAccounts` em `mesa.ts`): cadastro por e-mail e senha (`PublicLogin`), e `/conta` abre a
  página da conta (`JoinPage`). 402 do servidor = acesso vencido, tratado como 401. Desligado, nada muda.
- As mesas da pessoa vêm de `auth.mesas`; id `m-…` (`isUserMesa`) é aceito sempre e o nome dele só existe no servidor. Quem não
  está na mesa guardada no aparelho vai para uma das suas no boot, salvo se a mesa veio do link (`mesaFromLink`).
- Falar com uma mesa que não é a aberta (a recém-criada, a que vai deixar): passe o id ao serviço (`stateApi(query, mesa)`),
  sem trocar `currentMesa`.
- Imagem de mesa `m-…` vai para o bucket privado, na pasta dela: o público só aceita membro das originais. A foto da conta de
  quem só está em mesas `m-…` aparece na mesa em que foi enviada; nas outras ficam as iniciais.
- O `load()` adota o idioma da conta e recarrega uma vez (trava em `sessionStorage`).

## Foto da conta (`avatars.ts`, `components/UserAvatar.tsx`)

- A imagem mora em `user_metadata.avatar` (sobe em `tokens/`); sem ela o servidor devolve o token da primeira ficha do dono
  (`GET ?avatars=1`), e sem ficha vale o círculo com iniciais (o GM sem ficha). Desenhe conta sempre com `UserAvatar` + `userId`.
- O admin do Supabase **troca** o `user_metadata` inteiro (o idioma mora ali): ao gravar, reenvie o que já havia.

## Estado compartilhado da mesa (`tableState.ts` + `components/useSharedState.ts`)

PV, slots, foco, pontos míticos, condições… são **da mesa, não do navegador**. Ler é de qualquer membro; escrever, do dono e do GM.
- **Uma linha por fatia** (`hp`, `slots`, `conditions`, …, `pet:<kind>:<slug>#<i>`): dois jogadores editando fatias
  diferentes não se atropelam. `hp`, `shield`, `actions` e `conditions` sobem com `base` (a versão sobre a qual a edição
  foi feita): o servidor recusa com 409 se outro aparelho gravou antes, e o cliente adota o valor da mesa e avisa
  (`onConflict`). Uma subida por fatia de cada vez, senão o aparelho conflita consigo mesmo; confira com
  `node scripts/check-combat-sync.mjs`. As demais fatias seguem "a última vence". **Campo novo = `FIELD_RE` + migration do CHECK**,
  senão o POST volta "Campo inválido" e o estado fica só no `localStorage`.
- Chave entregue aos hooks: `"<slug>/<campo>"` (o serviço corta no primeiro `/`). Slug = nome normalizado (`charId.ts`),
  sem nível (level-up não pode orfanar o estado). `noCharKey` (slug vazio) não vai à rede.
- Os hooks de cima (`useHpTracker`, `useSpellSlots`, `useConditions`…) não sabem da rede: a UI só vê a API deles.
- Escrita com debounce de 600 ms e dedupe de in-flight; o `localStorage` é cache (primeira pintura e offline).
- **Tempo real** (`startRealtime`/`applyRemote`), aplicado como snapshot parcial, com três regras obrigatórias: nunca
  atropela escrita local na fila (`pending`), descarta o que não é mais novo que `lastSeen` e não compara o autor (`by`): a mesma conta
  tem a ficha e a Iniciativa em abas diferentes, e o eco da própria escrita já cai nas outras duas. Releia
  os personagens abertos a cada SUBSCRIBED e ao voltar de mais de 10 s com a aba oculta; a releitura sobrepõe o que está na fila.
- Sem canal: sob demanda (abrir e "Atualizar").
- `subscribeField`: duas instâncias da mesma fatia neste aparelho se enxergam (a poção no Inventário aparece no `HpTracker`).
- `onStateChange` avisa toda fatia mudada (daqui ou de fora), antes da comparação com o cache — o mapa usa.
- **`maxHp` nunca entra nas deps da carga**: `null` = "ninguém mexeu" e o clamp é no render.
- **Reset é coletivo** ("Novo dia" zera a mesa inteira): todo reset novo pede confirmação.
- Ficha de outra pessoa: `useSharedState` não escreve nada (nem a subida do cache antigo).
- A migração do `localStorage` antigo (`legacy`, `legacyCharKey`/`legacyPetKey`) só roda na mesa legada.

## Feed de rolagens (`rolls.ts`, `src/dice/tableRoll.ts`, `components/RollFeed.tsx`)

- A rolagem chega **sorteada** (`TableRoll`) com o memorial; quem recebe só apresenta. A soma tem de fechar (`d20 + mod =
  total`; dados + fixo = total da parcela) nos **dois** sanitizadores, senão não vai à mesa. Campo novo no `TableRoll` = os
  dois sanitizadores + caso no `check-rolls`. Tetos atuais: `sub` 160, `note` 500, 8 parcelas, `rays` até 6, 8 KB.
- `RollFeedLayer` é montado **uma vez** no `MainLayout`. Cada id aparece uma vez por aparelho; o que já estava no feed ao
  abrir conta como visto, menos o que saiu deste aparelho (`isOwnRoll`).
- Com o canal aberto não há poll. Sem canal: 1,5 s com a aba visível, rajada de 1 s por 5 s depois de rolar, nada oculta.
  `onFeedActivity` avisa quem quer saber que a mesa rolou algo (mapa, histórico).
- O cartão fica 30 s e fecha **só pelo ×** (cartão inteiro clicável fechava com toque perdido). `zIndex` 1250.

## Regra compartilhada com a mesa (`tableShare.ts`, `components/SharedRuleLayer.tsx`, `SharedRuleCard.tsx`)

- Ícone no drawer de descrição manda a **referência** (tipo, nome, rank, CD/ataque), nunca o texto. Anda no feed
  (`share-add`, tabela `shares`, evento `share`, mesmo `rev`). Sem histórico na interface (decisão do usuário).
- Antes de buscar na API, o cartão lê os pacotes de quem compartilhou (`share.slug`: estático e `readSheetDescriptions`,
  só GET), teto de 4 s, o primeiro que trouxer vence.
- O cartão desenha o mesmo `DescriptionContent` do drawer, é `React.lazy` e é baixado ocioso (`prefetchCard`). **Não importe
  `DescriptionContent` estaticamente fora da ficha.** Um por vez, fica até o ×; quem compartilhou não vê o próprio.
- O botão só aparece depois de a descrição carregar. O tipo `handout` é o "Mostrar à mesa" do diário/wiki (`HandoutCard`,
  lê `?reveal=`); só o servidor o cria.

## Descrições (`descriptions.ts`)

- Cache em memória na frente do `localStorage` (sem ela, cada render refazia `JSON.parse`). Chave em português
  `pf2e:<versão>:<tipo>:<nome>`; em inglês `pf2e:<versão>:en:<tipo>:<nome>` (não mude a do português).
- `seedEntries` põe os pacotes no mesmo cache que as abas e o drawer leem. Abrir a ficha publicada chama
  `loadSheetDescriptionsBoth` (rede de segurança: completa os dois idiomas).
- `readRaw` descarta entrada de nome incompatível (`namesCompatible`) de qualquer fonte, sem subir a versão.
- Quem desenha a partir do cache precisa **assiná-lo** (`useDescriptionCacheVersion`) — seções `memo` não repintam sozinhas.
- **Correções de tradução** (`translationFixes.ts`): camada por (tipo, nome) aplicada **na leitura** (`applyFix` em `readCache`
  e no retorno das buscas), porque o texto chega por quatro caminhos. `applyFix` lembra o original (`originals`) para o
  desfazer devolver a tradução. Lista em `pf2e:fixes:v1`, relida uma vez por sessão e a cada reconexão; a releitura troca a
  lista local pela do servidor (só sobrevive o que chegou durante o pedido). Em inglês, `applyFix` devolve o original.
- Procure a correção também pelo nome sem o ID (`getFix`), porque o Criador pede `Nome [feat-N]` e a correção feita na
  Ficha fica no nome simples.

## Presença (`presence.ts`, `components/PresenceList.tsx`)

- Presence do Realtime em `mesa:<mesa>:presence`; chave = a conta (duas abas = uma linha). Anuncia `who`, a ficha aberta
  (`announceSheet`) e a página. Nome opcional do aparelho (`pf2e:device-name`, global). É presença, não estado: nada vai ao banco.
- A lista é `React.lazy` na `Sidebar`, baixada só quando há alguém.

## Outros

- `mesa.ts`: `currentMesa` (constante do boot; `main.tsx` importa antes de tudo), `mesaKey`, `switchMesa`.
- `images.ts`: `ImageFolder` define a vida da imagem (ver `src/modules/battle-map/AGENTS.md`); `shrinkImage` reduz antes de
  subir (Safari devolve PNG ao pedir WebP → cai para JPEG; `createImageBitmap` com fallback para `<img>` + `decode()`). Erro
  de envio sempre com motivo (`ImageError`/`imageErrorText`). Sem Supabase, IndexedDB (`idb:<chave>`).
- `gifts.ts`, `notes.ts`, `sheets.ts`, `sheetPreparation.ts`, `sheetNotices.ts`: ver `src/modules/character-viewer/AGENTS.md`.
- `notifications.ts`, `combatStatus.ts`: ver `src/layouts/AGENTS.md`. `encounters.ts`: Iniciativa. `maps.ts`, `mapLive.ts`: Mapa.
- Em combatSaves, releia a lista autorizada ao receber aviso de defesa e a cada reconexão. O canal combat não carrega o valor da salvaguarda.
- Fatia gravada pelo servidor em nome deste aparelho (aplicação de combate) entra com `adoptField` e a versão devolvida: o eco do Realtime do próprio usuário é ignorado.
