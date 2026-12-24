# Conta e tela de entrada (`LoginPage.tsx`, `PublicLogin.tsx`, `onboarding/`, `components/AuthGate.tsx`)

- Carregue cada entrada sob demanda pelo `AuthGate` para que a vitrine fique fora do bundle de quem já está logado.
- No modo público (`VITE_SAAS_ENABLED=1`), use `PublicLanding` com a vitrine guiada e `PublicLogin` (e-mail e senha ou
  Google, sem convite). O campo de entrar aceita também o **usuário** das contas antigas: nunca exija `@` nele.
- **`/confirmar` (`ConfirmPage`) só gasta o token no clique**, nunca ao montar: antivírus e prévias de e-mail abrem o link
  sozinhos. O `AuthGate` a mostra antes de olhar a sessão. A senha nova é digitada ali mesmo, antes de gastar o link.
- **Nunca diga se um e-mail tem conta**: cadastro, senha esquecida e troca de e-mail respondem igual nos dois casos.
- Recurso que depende de serviço externo só aparece com a sua variável (`accountEmail`, `googleLogin`, `captchaEnabled`,
  `canAddEmail` do servidor): botão que falha é pior do que botão ausente.
- Toda tela que chama o Auth sem sessão monta um `Captcha` (um por tela) e pede token novo a cada tentativa.
- "Conta e segurança" (`AccountDialog`) abre pelo menu, pela página da conta e pelo evento `OPEN_ACCOUNT`.
- Mudou `LegalPage`? Suba `TERMS_VERSION` nos dois lados: o `TermsGate` pede o aceite de novo. Os textos só ficam no ar no
  modo público, fora do `AuthGate`.
- Use a mesma PublicLanding nos dois modos para que o visual publicado corresponda à prévia. Escolha os passos e o
  formulário por publicAccounts. Sem cadastro público, carregue InviteForm no diálogo e preserve o convite.
- **Vitrine "Conheça o Dice Lair"**: cenas animadas **desenhadas em código** (decisão do usuário: nada de captura de tela),
  com dados fictícios e **sem rede** — a tela é pública. Cena nova = um arquivo em `onboarding/scenes/` + entrada em `SCENES`.
  - Cada cena **imita a tela real** do módulo (mesmos cartões, rótulos, ícones e cores, em miniatura): a vitrine promete o
    que a pessoa vai encontrar. Mudou o visual de uma tela, revise a cena dela.
  - Copie só a aparência, com as peças de `onboarding/parts.tsx`; nunca importe o componente real, que puxaria serviços,
    rede e chunks pesados para a tela de entrada.
  - Desenhe a cena para **560 × 260 px** (248 no `xs`). Acima disso o `SceneFrame` a **amplia por escala** (até 1,75×), em
    vez de esticar: ela continua idêntica, só maior. Nunca dependa da largura real do palco dentro da cena.
  - Toque simulado = `Tap` sobre o botão apertado. Texto sobre a moldura verde = `chrome.text`, nunca `onSolid` (some no escuro).
  - Defina duração e legenda de cada passo em `SCENES.beats`. Use o `step` da vitrine para sincronizar a ação, a legenda
    pública e a barra de progresso. Use CSS para movimento e desenhe o d20 em canvas só durante a rotação.
  - Mantenha o d20 da apresentação isolado do feed. A primeira jogada ilustra um resultado e os toques sorteiam exemplos locais.
  - **Só a cena da vez monta**; quem marca o tempo é a barra de progresso (fim dela = próxima cena), parada com o mouse em
    cima ou foco no seletor. Pause também os passos da demonstração na pausa manual, com a aba oculta ou fora da tela.
    Com movimento reduzido, mostre o quadro final e deixe a troca de cena a cargo da pessoa.
- Sucesso espera o "Bem-vindo!" (`beforeReload` de `signIn`/`register`) antes de recarregar; erro treme o painel (`SHAKE`) e
  devolve o foco à senha.
- Preserve o convite de `/convite/<código>` até o login. No modo público, abra o cadastro e aplique o convite após
  a confirmação. No privado, abra "Criar conta" com o código preenchido. Quem já tem conta pode entrar nos dois modos.
  O código fica em `localStorage` (`pf2e:invite`). Troca de senha pelo servidor (`account-password`), que confere a atual.
- **Minhas mesas (`/mesas`, `TablesPage`)** é de qualquer papel: abrir, sair, excluir a que criou e entrar com código.
  `?nova=1` abre o `CreateTableDialog`, o único lugar que cria mesa (o `JoinPage` usa o mesmo).
- Na criação, peça só o nome e as regras que mais mudam a campanha, todas com padrão; o resto fica em `/mesa`. O convite dos
  jogadores já sai pronto no fim, e esse passo não fecha tocando fora, para o link não se perder.
- Nunca mostre o id `m-…`: sem o nome do servidor, diga "Mesa".
