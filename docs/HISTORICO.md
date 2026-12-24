# Histórico

## Combate · Runas no crítico e todas as magias de monstro

- `3cc9475c`: o efeito da runa no crítico só saía como texto. Agora o servidor rola a salvaguarda e aplica condição com prazo, dano extra, persistente e
  dano em outra criatura, na mesma transação do Golpe e com um desfazer só. Vale para Frost, Impactful, Thundering, Shock, Fearsome, Crushing,
  Rooting, Brilliant e outras (lista em `critRiders.ts`), e para a especialização crítica que a ficha permite.
- Seguem em texto, por dependerem de escolha, posição ou reação: Astral, Merciful, Conducting, Energy Vulnerability, Hopeful, Keen, Vorpal, Corrosive
  na armadura, arco e besta, e os empurrões.
- `3723f28e`: a ficha só lia blocos "Innate/Prepared/Spontaneous/Focus Spells". Hexes, magias de domínio, composição, linhagem e ordem sumiam:
  a varredura achou 151 perdas.
- `6dce7616`: Heal e Soothe de monstro curam sozinhas, Harm cura morto-vivo, Spiritual Weapon e Armament atacam. Dano que o app não liga a um grau
  vira campo que o mestre confirma ou digita.
- `424563d3`, `1969f23d`: testes, varredura de todas as magias de todos os monstros da AON e a skill `conferir-magias-de-monstro`.

## Iniciativa · Magias de monstro sem ficha

- `0c84ad4c`: a lista de magias era cortada em toda vírgula, até dentro dos parênteses. "Shadow Blast (x2, from heartstone)" virava dois botões
  sem regra, que só anunciavam. Sobram sem magia só os textos livres da AON ("one spell based on…").
- `3150c5bc`: Shadow Blast não rolava porque o alvo escolhe entre Reflexos e Vontade e o tipo de dano vem em outra frase. O mestre escolhe o tipo,
  e cada alvo usa a melhor salvaguarda dele, com o mesmo dano.

## Criador e Ficha · Venenos, filtros de itens e busca

- `0af365ad`: item gravado só pelo nome na importação (Fearweed, Toxic Effluence) aparecia como caseiro, sem nível, preço nem contador. Com nome
  idêntico e único no catálogo, vira o oficial na compilação; o rascunho não muda e as fichas publicadas seguem iguais.
- `dde6b62a`: veneno sem dose ou de outra exposição sumia do golpe. Agora aparece desligado, com o motivo.
- `a835176a`: `SearchField` único para as buscas do Criador e das Estatísticas; a barra inteira foca ao clicar, com borda, halo e cursor visíveis.
  Wiki e busca de páginas ganharam a mesma indicação.
- `fd547da4`: catálogo de itens com ordem nos dois sentidos (nível, nome, preço, Volume, raridade), vários valores por filtro, faixa de preço, livro,
  Volume, traço a excluir, "Cabe no dinheiro", dado da arma e exposição do veneno. Os filtros ficam ao lado da lista. Marcar um valor não apaga
  mais os outros do grupo. Mochila e runas também se ordenam.

## Combate · Veneno com tempo de início

- `dae94801`: quem falhava contra um veneno com início (Fearweed, 1 minuto) não ficava com nada anotado. Agora a aflição entra no alvo sem
  efeito, conta as rodadas e, no fim do prazo, aplica sozinha o dano e as condições do estágio, com desfazer. "Começar agora" antecipa.
  Vale para veneno na arma e para veneno, doença e maldição de monstro; início em horas ou dias espera o mestre.
- Regra conferida na AON (Player Core pg. 430): nova dose no tempo de início sobe o estágio sem mudar o prazo. Quando a duração máxima começa a
  contar a regra não diz; o app conta do fim do início.
- Motivado pelos ataques do Eldarion no Cloud Giant: os outros estavam certos (errou, resistiu ou caiu com o Golpe).

## Combate · Alvo desprevenido por ataque

- `8c7ede43`: ao rolar um ataque, o jogador (Golpe ou magia de ataque) e o mestre (Golpe, magia ou habilidade do monstro) marcam se o alvo está
  desprevenido contra aquele ataque: −2 na CA, sem somar com a condição já marcada nele. Com vários ataques, a marca é por alvo. O mestre
  também muda a marca na revisão do dano, e o cartão da mesa avisa que o −2 entrou.
- Regra conferida na AON (Off-Guard, Player Core pg. 445). No navegador, a mesma rolagem 22 contra CA 23 errou sem a marca e acertou com ela.
- Limites: a marca não liga o dano que depende dela (Sneak Attack), que segue com o próprio botão, e não fica guardada para o ataque seguinte.

## Combate · Venenos e doenças de monstro

- `c1cf35cb`: o Golpe com "plus <veneno>" rola a salvaguarda do alvo no acerto e aplica dano, condições e aflição do estágio, com
  desfazer; a habilidade sozinha (enxame, nuvem) faz o mesmo pelo diálogo, em vários alvos. Vale também para doenças e maldições com estágios.
- `a9b119a2`: o botão de desfazer sumia quando o alvo ficava Drenado, porque o PV máximo mudava.
- Leitura conferida em 400 fichas da AON (387 habilidades com estágios). Fluxo visto no navegador com a Giant Viper, sem gravar na mesa; a
  gravação na ficha e o desfazer, com contas reais.
- Limites: ficha que não diz a salvaguarda pede a escolha do mestre; tempo de início tem "Aplicar já" no aviso, sem lembrete depois.

## Combate · Veneno na arma com salvaguarda

- `b9b8e8b5`: o Golpe envenenado que acerta rola a salvaguarda do alvo contra a CD do veneno e aplica dano, condições e aflição do estágio
  na mesma transação, com um só desfazer. Antes o veneno era só texto na rolagem. A lâmina se limpa no acerto e no erro crítico.
- `5f519bf8`: migration já aplicada; a aplicação transacional aceita `afflictions` no monstro e no personagem.
- `32399b26`: leitura dos estágios corrigida (Achaekek's Kiss, Lethargy Poison, Curare, Black Smear).
- `25458ae2`: duas rolagens simultâneas podiam se travar no banco (deadlock), e o dano de uma ficava sem aplicar. O servidor agora repete.
- Conferido com contas reais, com desfazer; o cartão foi visto em 320 px com rolagem simulada.
- Limites: veneno com tempo de início e ataque em "Conferir" seguem com o mestre; veneno de Golpe de monstro não mudou.

## Ficha Virtual · Imagem da relíquia nos ataques

- `4020aa79`: Combate, diálogo de rolagem e Inventário buscavam a imagem pelo nome técnico, e a Solar Bloodthirsty aparecia como um
  Greataxe comum. Agora vale a da relíquia; a enviada pelo jogador vence, seja na relíquia ou no item.
- Visto na tela com Brukuthur, Ceros e Nathaniel, sem gravar na mesa. Trocar e remover imagem não foram testados no navegador.

## Combate · Condições de magia no alvo, poções e abas da mesma conta

- `ff6f2c31`: a cura feita na ficha não chegava à Iniciativa aberta em outra aba da mesma conta, porque o cliente descartava toda
  mudança do próprio autor. A fila e a versão da fatia já barram o eco.
- `b562372a`: consumíveis com "you regain", valor fixo, PV cheio ou PV temporários agora curam (Panacea Fruit, Wine of the Blood,
  Lover's Knot, Golden Breath Fulu, Invigorating Soap, Elixir of Rejuvenation, Guardian Rose, Bonebloom Rose).
- `95fd81dd`: duas migrations, já aplicadas. Condições, prazos e `uses` na aplicação transacional; o gatilho de captura aceita `versus`
  resolvido.
- `5a3208d0`: Slow, Fear e outras magias de salvaguarda sem dano põem a condição do grau; Haste, Heroism, Blur e Invisibility vão a quem foi
  marcado; o monstro também conjura Haste em si e nos aliados. Conferido com contas reais, com desfazer.
- `4413cab2`: item que diz "on yourself" não oferece alvos.
- Limites: condição de magia com dano ou de ataque lançada por jogador segue com o mestre; efeitos extras das poções (tirar veneno, bônus)
  ficam à mão; a tela de magia benéfica do monstro não foi vista no navegador.

## Ficha Virtual · Magias de itens mágicos

- `4f066b9b`: o servidor lê no texto da AON as magias que o item conjura (`item-casts.js`), sem catálogo por nome. O botão fica no
  Inventário e na aba Magias, que diz o item de origem; conjurar gasta as ações e o uso do item, não slot.
- Heroism, Invisibility, Blur, Haste e False Vitality se aplicam em quem conjura. O Heroism soma nas rolagens e nas salvaguardas da
  Iniciativa, e sai pela pílula nas Condições.
- Poção usada antes de os dados carregarem era gasta sem curar; agora os dados são buscados antes de consumir.
- Visto na tela com Ghan Buri (Hero's Plate), Loki e Thalos, sem gravar na mesa.
- Limites: a duração não é contada; as outras magias só são conjuradas e anunciadas; item com texto fora do padrão pode não ganhar botão.

## Ficha Virtual · Recursos no visual das Salvaguardas

- `c1a24ef1`: `ResourceCard` e `FeatureGrid`, com emblemas novos no `SheetEmblem` e o esmalte deles em `EMBLEM_ENAMEL`.
- `2ec008d2`: PV na faixa verde da CA, com o número em ouro; ações em losango, a gasta fica vazada.
- `12dfb990`: Condições e Pontos Míticos com emblema; os pontos viram pedras.
- `ec122d8d`: Magus, Fúria, Patrulheiro, Monge, Investigador, Psique, Energia e Poder mítico com um emblema por habilidade. O tipo de
  dano da Arcane Cascade é um fólio.
- Seguem no visual antigo: Escudo, aflições e dano persistente. A faixa de Energia, o painel do mapa e a ficha só de leitura não
  foram vistos na tela.

## Contas · Proteção contra robôs no login

- Sem mudança de código: o Turnstile está ligado em produção (Site Key na Vercel, proteção no Supabase). Entrar, criar conta por convite
  e pedir senha nova exigem a verificação, quase sempre invisível.
- Se o login falhar para todos, desligue *Enable Captcha protection* no Supabase: volta na hora.
- `f0152108`: os roteiros `check-*` entram por `scripts/test-login.mjs`, que usa a chave secreta só no login e só no processo do teste.
  Conta antiga de teste nasce com a senha de 6 letras já cifrada, porque o Auth não aceita mais criá-la; a existente segue entrando.
- `c03747c8`: `check-mail` diz se a proteção está ligada.
- `02c9e913`: `check-account` espera todas as partes antes de limpar; um erro no meio deixava contas de teste para trás.

## Banco · Cópia de segurança diária

- `a2ada833`: a cópia passa de semanal a diária, guardada por 30 dias, e inclui as imagens enviadas pelas mesas.
- `cd962472`: `scripts/check-backup.mjs` baixa a cópia mais recente, abre com a senha e confere contas, mesas, fichas, diário, wiki e mapas.
- `093ef2f9`: a cópia inclui as imagens privadas das mesas (`table-images`), com o segredo `SUPABASE_SECRET_KEY` no GitHub.
- Limites: a volta para um banco vazio ainda não foi ensaiada; as imagens da base de regras ficam de fora, porque a importação as refaz.

## Contas · E-mails com a marca, pelo Resend

- `9d324b3f`: confirmação, recuperação e troca de e-mail saem com a marca do Dice Lair, nos dois idiomas. Os modelos do Supabase
  são gerados por `scripts/build-mail-templates.mjs`, com a mesma moldura do servidor.
- `cda72981`: `scripts/check-mail.mjs` diz o que falta configurar (variáveis, DNS, cadastro no Supabase) e testa o envio.
- `448ec58a`: o domínio `mail.danielfigueroa.dev` está verificado no Resend, com o DNS na Hostinger. O cadastro direto no
  Supabase está fechado até a abertura pública.
- "Esqueci a senha" está ligado: o Supabase envia pelo SMTP do Resend com os nossos modelos, e a senha mínima é 8.

## Mesas · Qualquer conta cria a sua

- `8c0dd64c`, `ec8733ad`, `17f75593`, `89fee5dd`: quem joga numa mesa pode criar outra, ser o GM dela e convidar qualquer pessoa, inclusive o GM da
  primeira. Em "Minhas mesas" dá para abrir, sair, excluir a que criou e entrar com código. A criação pede o nome e as regras
  que mais mudam a campanha, e termina com o convite pronto.
- Limites: o GM dessas mesas não troca senha nem vê e-mail, e não corrige tradução, que vale para todas. Quem só está em mesas
  assim e esqueceu a senha depende da administração. A foto da conta dessa pessoa aparece só na mesa em que foi enviada.

## Fichas · Retirar da mesa

- `83e6a3d3`, `d2b57b96`, `d558ea6c`: a ficha publicada por engano sai da lista da mesa e o personagem volta a rascunho no Criador. Pode retirar
  o dono ou o GM. A versão retirada fica no histórico, e PV e recursos voltam se a ficha for publicada de novo.
- A migration `20261224021800` já está no banco.
- Limite: ficha sem personagem no Criador não pode ser retirada, porque não haveria rascunho para onde voltar.

## Mesa · CD da salvaguarda pedida pelo monstro

- `88174dcf`: o cartão, o histórico e o pedido na ficha mostram a CD, para a mesa conferir o grau (decisão do usuário). Quando
  uma regra muda o grau (incapacitação, Evasion), o cartão avisa. A migration `20261224015553` devolve a CD ao dono da ficha.
- Limite: a CA e as CDs de defesa do monstro seguem escondidas.

## Ficha Virtual · Condições no Golpe com INT

- `334a621a`: Caído tira 2 também do Golpe com INT do Devise a Stratagem (Player Core pg. 445). Arma de arremesso à distância só
  soma INT se for ágil ou de acuidade (Player Core 2 pg. 103).

## Iniciativa · Dominate, Drink Blood e testes do monstro contra a CD do alvo

- `ce730130`: a habilidade em que o monstro testa contra a CD do alvo (Drink Blood, Disfigure, Riptide) só era anunciada. Agora o
  app rola e diz o grau. O Drink Blood também aplica Drenado e cura quem bebeu; em vítima indefesa ou voluntária é automático.
- `173437aa`: a habilidade que só cita a magia ("can cast dominate at will…") busca o texto dela e pede a salvaguarda, com a CD da ficha.
- `29dc64c9`: Drenado vindo de rolagem de monstro tira também nível × valor dos PV atuais (Player Core pg. 443).
- Limites: fora do Drink Blood, o mestre aplica o efeito do texto; Drenado marcado à mão ainda só corta o máximo.

## Ficha Virtual · Devise a Stratagem sem travar o Golpe

- `8c50911f`: com o estratagema ligado, o botão de rolar ficava apagado até o d20 ser rolado em outro ponto do diálogo. Agora o
  próprio botão rola o estratagema, mostra o resultado e segue para o Golpe. Dá para atacar outra criatura ou trocar pelo +1 em perícia.

## Ficha Virtual · Cartões nos diálogos de rolagem

- `9dc5032d` estende o cartão de dano extra a efeitos, ações imediatas e listas longas. O sinal de mais e a marca de seleção mostram o que pode ser ligado e desligado. A seta indica uma ação imediata.
- `c68a228e` aplica o padrão aos ataques, testes, cura e magias. O d20 do estratagema fica separado das opções de investigação, e as escolhas curtas usam o controle de combate.
- `364715ee` permite ler o nome e o custo da magia de Spellstrike em várias linhas no celular e mostra os efeitos da magia em cartões.
- `273ebc66` distingue a escolha de fortuna da ação de devolver o uso diário de Wish for Luck.

## Iniciativa · Perícias e iniciativa do monstro

- `6b107d4a`: Percepção, perícias e salvaguardas da ficha do monstro rolam na mesa. Contra um alvo, o app compara com a CD dele e
  aplica o grau (Grapple, Trip, Demoralize, Swallow Whole), com desfazer; Grab, Knockdown e Push rolam depois do acerto. A
  iniciativa sai pelo dado do cartão, por "Rolar iniciativa dos monstros" ou por qualquer perícia. Teste secreto só o mestre vê.
- `d7a9c23e`: monstro de encontro antigo sem Percepção a recebe da AON.
- Limites: tamanho do alvo e mão livre não são conferidos; Shove, Disarm, Feint e Hide dizem o efeito, e o mestre aplica.

## Ficha Virtual · Caído na magia e os talentos do Thalos

- `692a1a23`: Caído tira 2 de toda rolagem de ataque (Player Core pg. 445), também do ataque de magia do personagem e do monstro.
- `ac1887eb`: Turn Back the Clock rerrola com +1 depois do resultado (perícia, salvaguarda e a salvaguarda pedida pelo mestre), paga a
  reação e o uso do dia. Guide the Timeline escolhe o alvo e viaja no feed: no aliado, o próximo ataque ou perícia abre com o
  chip ligado; no monstro, o diálogo do ataque rola a Vontade e fica com o menor. Sure Strike passa a tirar o Caído da magia.
- Limite: o Guide the Timeline não entra no Tratar Ferimentos; o efeito é lido na mesa.

## Ficha Virtual · Sure Strike e o d20 do estratagema

- `6e10f36d`: conjurado o Sure Strike, o Golpe seguinte do turno abre com o chip ligado (menos o de reação), sem cobrar a magia
  de novo, e recarregar a página não perde isso. As penalidades de circunstância das condições saem só daquele ataque.
  Fúria (traço concentrar), imunidade e falta de uso avisam, sem impedir.
- `13030a32`: o d20 do Devise a Stratagem também sobrevive a recarregar a página; antes a ação paga se perdia.
- `792caa8e`: o guia do Brukuthur dizia que o Quick Reversal custa 2 ações; é 1, com o traço Press.

## Ficha Virtual · Talentos que se ligam no Golpe

- O Deadly Aim do Ceros só tinha o "Usar" genérico, que gastava a ação sem mudar ataque nem dano. Agora se liga no diálogo do
  Golpe (−2 e +6 no 11º). As dez fichas foram conferidas com os textos da AON e ganharam o mesmo: Vicious Swing (Brukuthur),
  finalizador (Eldarion), Runic Impression (Nathaniel) e o +1 do Known Weaknesses crítico (Miranda).
- As escolhas da situação não ficam mais guardadas junto das escolhas da arma.
- Commits: `43072f3e` (Golpe) e `c1600390` (guias).

## Conta · Login com o armazenamento do navegador cheio

- Com o `localStorage` cheio, o SDK do Supabase guardava a sessão só em memória: a senha era aceita, a página recarregava e
  voltava à tela de entrada, sem erro. Quem enchia era a pré-carga de descrições das listas do Criador.
- `109281d1`: a sessão tem prioridade sobre os caches refazíveis, as listas do Criador ficam só em memória e, se o navegador
  não deixar gravar, o login diz isso. Rascunhos nunca são descartados. O `check-account-ui` cobre o caso.

## Ficha Virtual · Auditoria das dez fichas publicadas

Depois da Fúria do Brukuthur, as dez fichas das duas mesas foram comparadas com o export antigo e recompiladas no motor.

- **Nomes (`361b8ae3`)**: a Ficha procurava o nome do Pathbuilder e o Criador publica o da AON. Voltaram a precisão do
  Ceros, o Debilitating Strike do Eldarion, a especialização crítica do Ghan Buri, a barra de investigação da Miranda, o
  Wish for Luck do Loki e as magias estudiosas do Loki e do Nathaniel. Toda pergunta passa por `hasSpecial`.
- **Dados que o Criador perdia ao publicar**: ver `docs/character-builder/PROGRESSO.md`.
- Iniciativa: a releitura do encontro descartava a Fúria, e a resistência sumia do cartão. Agora ela fica, e o encontro
  antigo se completa pela ficha publicada, sem tirar e pôr o personagem (`bcf7ea24`). O `check-combat` compara o elenco inteiro.
- As oito fichas afetadas foram aplicadas na mesa em 2026-12-22, a pedido do usuário.
- O `check-published-sheets` (`09008c71`) recompila as fichas das mesas e falha se um nome não existe no catálogo ou se
  uma escolha some.

## Ficha Virtual · Fúria do Giant Instinct

- A Fúria do Brukuthur somava só +2 com a arma Grande, em vez de +10. O Criador publica o instinto como `Giant` e a regra
  procurava `Giant Instinct`, o nome do Pathbuilder. Pelo mesmo motivo faltavam o Desajeitado 1 do Titan Mauler e a Raging
  Resistance (contundente e fogo 7). As duas grafias valem agora, na Ficha e no motor de combate do servidor (`411e233b`).
  Regra: Player Core 2 pg. 75. O `check-rolls` testa a ficha no formato do Criador.

## Ficha Virtual · Descrição de magia

- `2e66478b` mostra a mesma ilustração da lista junto ao título e às ações na gaveta de descrição.

Registro do que subiu nas áreas sem `PROGRESSO.md` próprio, com os commits.

## Conta · Cadastro, login e recuperação

Preparação para abrir ao público, sem mexer nas 11 contas existentes. Decisões, garantias e o que falta ligar:
`docs/saas/PLANO-LOGIN.md`.

- **Banco (`9155e87b`)**: migration `conta_e_recuperacao`, já aplicada. Só acrescenta: reserva o usuário das contas antigas,
  guarda pedidos de e-mail e tentativas, registra o aceite dos termos e exclui a conta em uma transação.
- **Servidor (`76d3f0d6`)**: `account-handler.js` e `mail.js`. O GM deixa de gerar senha para conta que tem e-mail, e o
  admin ganha a senha provisória no painel para as que não têm.
- **Telas (`c142b2a0`)**: o código por e-mail deu lugar a e-mail e senha com link, Google, senha esquecida e "Conta e
  segurança". No ar para todos: trocar a senha pede a atual, o mínimo ao definir uma nova é 8, e Sair vale só para este
  aparelho. O resto espera as variáveis de ambiente.
- Modelos de e-mail (`549545ac`), cabeçalhos de segurança (`2c5fb72c`) e os roteiros `check-account` e
  `check-account-ui` (`59f443fa`).
- `9e5f551f` atualiza um caso do `check-auth` que tinha ficado para trás do `0cb2aab0`.
- Não testado, por depender das contas externas: entrega de e-mail, ida e volta do Google e o CAPTCHA exigido pelo Supabase.

## Ficha Virtual · Magias ilustradas

- `edd2fc27` inclui 89 retratos de magias das fichas publicadas e dos presets, um grimório para as demais e um teste de cobertura por nome.
- `04ad1045` coloca a arte nos cartões de conjuração e foco, anima a interação e reúne gastos e Novo dia no quadro de recursos. Veja o [plano para o catálogo e os rituais](MAGIAS-ILUSTRADAS.md).

## Criaturas do GM

- **2026-12-17 — False Hydra (The Guest) no catálogo de monstros.** Criatura caseira de nível 13, servida como se fosse
  da AON (`api/_lib/custom-creatures.js`): aparece na busca da Iniciativa e do Escalar Monstro, abre a ficha no cartão,
  escala e tem as magias editáveis. A prosa fica em inglês; CDs e dano da prosa escalam. É global, porque o pedido de
  criatura não traz a mesa (`b9c2bb0`). O link do cartão dela abre o Escalar Monstro em vez da AON (`0cf097d`).

## Modernização visual de 2026-12-16

- **Transformações.** A galeria das 15 magias deixa a edição manual recolhida (`e6feff3`). As formas aceitam seleção
  pelo teclado (`7ea2fbf`). Prévia e exportação dividem a tela, e trocar de magia limpa a forma anterior (`3c11c7a`).
- **Escalar Monstro.** Oito buscas ilustradas iniciam a consulta à AON (`a967141`). O editor de magias destaca o
  nível-alvo (`63180fc`). O controle de nível mostra o efeito sobre CA e PV antes dos ajustes finos (`90cc8a7`).
- **Estatísticas da Mesa.** Os destaques ganharam 12 gravuras e iniciais para quem joga sem ficha (`645c4d3`).
  O ranking mostra os empates (`efdcb74`). Os cartões de personagem ampliam a distribuição do d20 (`fb499cc`).
  Cartões por data facilitam abrir uma sessão no celular (`077aac7`). A análise destaca a face selecionada (`252245d`).
  O gráfico dos indicadores usa o espaço disponível no cartão (`cd8bdf4`). As abas ficam acima dos totais e o
  histórico destaca a cor de cada rolagem (`f73f28d`).

## Marca e nome

- **2026-12-06 — Covil de Dados passa a se chamar Dice Lair.** Um nome só nos dois idiomas, porque a maior parte do
  público esperado é dos EUA. O símbolo da caverna ficou igual; o wordmark foi refeito em Cinzel convertido em curvas
  ("DICE" grande, "LAIR" entre os filetes), com a `og-image` ("Where your table keeps its dice"), o manifest e o
  `<head>` em inglês. O kit foi para `brand/dice-lair/`. Os identificadores internos `covil` (`build.covil` das fichas,
  `covil.operator`, triggers) ficaram de propósito; os troféus em português mantêm "covil" como substantivo comum.
  Commits: `2e9c607` (kit), `122bcbe` (prévia), `b169cad` (logo, og-image e `<head>` no app), `672f67d` (textos),
  `ea8b622` (troféus), `f081c22` (documentação).
- **2026-12-06 — "Gratuito" sai dos textos de apresentação**, pensando em cobrar no futuro; o "não oficial" fica. O
  aviso da Community Use Policy da Paizo continua, porque ainda é a base legal do site e proíbe cobrar. O plano para
  trocar essa base (regras pela ORC, sem material reservado nem a marca) está em `docs/saas/LICENCIAMENTO.md`.
  Commits: `d6bb80f` (textos), `027f143` (plano).

## Tela de entrada

- **2026-12-15 — Mesma vitrine nos dois modos** (`96b5a5b`). A configuração de contas escolhe o formulário e os
  primeiros passos. A página inicial, a marca e as animações são as mesmas mesmo com o cadastro público desligado.

- **2026-12-15 — Vitrine e acesso público.** As cenas guiadas mostram as ferramentas em uso e permitem pausar ou
  escolher a demonstração (`a73e7ab`). A entrada pública ganhou identidade visual, paisagem e d20 interativo. O cadastro
  por e-mail permite retomar a confirmação e preserva o convite opcional (`b1278fd`). A ativação do modo público continua
  dependendo da configuração do ambiente.

- **2026-12-06 — Tela de entrada maior e com a vitrine em destaque.** No desktop a vitrine ocupa a coluna verde inteira: as
  cenas seguem desenhadas em 560 × 260 px e o palco as amplia por escala (até 1,75×), e a partir de 1200 px as ferramentas
  viram abas da janela. Título maior e sem a palavra em dourado; logo empilhado de 120 para 200 px no painel (versão para
  fundo escuro no tema escuro, onde antes o "DICE" sumia) e seletores de tema e idioma no canto do painel; no celular, logo
  de 60 px com os seletores numa linha acima. Conferido a 320, 375, 1024 e 1440 px, nos dois temas e em inglês. Commits:
  `57ca4f3` (palco), `151116e` (abas), `9cb685e` (página), `26cad2e` (regras).
- **2026-12-06 — Vitrine "Conheça o Dice Lair" redesenhada a partir das telas reais.** As 8 cenas continuam desenhadas em
  código, sem rede, mas agora copiam os cartões, rótulos e cores de cada módulo (capturados no Brave): cabeçalho e
  pílulas do Criador, cartões de Condições/Ações/PV da Ficha, o cartão real de rolagem, a barra do encontro da
  Iniciativa, a barra de ferramentas e os tokens do Mapa, a faixa de números e o Hall da fama das Estatísticas, o trecho
  "Para os jogadores" do Diário e a página da Wiki. Um anel dourado marca cada toque. Conferido a 330 e 560 px e no tema
  escuro. Commits: `5866dd1` (peças), `c5ce666`, `6153d7d`, `58e3f90`, `3a808e4`, `63e7cf5`, `75e7206`, `2c1486b`,
  `ad41c80` (uma por cena), `0be1222` (regra no `AGENTS.md`).

## Telas de bastidor

- **2026-12-03 — Membros, Configurações da mesa, Painel da plataforma e Base de regras redesenhadas.** Seguindo a skill
  `frontend-design`: o vocabulário da Início (título em Cinzel, uma faixa escura com a ação principal, seções sem caixa)
  no lugar da pilha de cartões iguais. Faixas: convites ativos, controle da sessão, composição das contas e receita,
  versão do catálogo e progresso da importação. Conferido a 375 e 1280 px e no tema escuro. Commits: `3054116` (cores),
  `db1f96b` (esqueleto), `b50f728` (membros), `20cc140` (configurações), `a23976a` (painel), `f0a09a6` (regras),
  `1274116` (regra).
- **2026-12-15 — As mesmas telas no visual da Wiki e do Diário.** O cabeçalho ganhou um medalhão gravado e o contexto em
  ouro. A faixa escura tem a gravura ao fundo. As seções viraram cartões de pergaminho com cabeçalho escuro e placa gravada.
  A situação de cada linha (papel, conta, livro, importação) aparece numa faixa colorida à esquerda, e os números do
  painel ficam em ladrilhos com ícone. O convite novo escolhe o papel em cartões ilustrados, os convites ativos parecem
  bilhetes e os diálogos usam o título gravado. Conferido a 360 e 1440 px no tema escuro. Commits: `e727590` (gravura
  genérica), `d30cbb3` (esqueleto e regra), `20b6e2b` (membros), `2c4036e` (configurações), `58f814e` (painel),
  `8156f84` (regras).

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
- **2026-12-07 — Plano do login para o público.** `docs/saas/PLANO-LOGIN.md`: e-mail e senha no lugar do código por
  e-mail, Google, CAPTCHA (Turnstile), excluir a própria conta e páginas de privacidade e termos. Cada fase lista arquivos,
  passos e critério de pronto; envio de e-mail pelo Resend; ensaio num Supabase de homologação. Ainda sem código.
  Commit: `e4e3e65`.

## Ficha Virtual

- **2026-12-02 — Botão "Usar" para talentos que o Golpe cobra.** Hunter's Aim, Flurry of Blows, Ki Strike, Inner Upheaval,
  Spellstrike, Exacting Strike e Poison Weapon estavam em `DEDICATED` (o diálogo do Golpe cobra o custo deles) e por isso
  ficavam sem botão na linha, ao contrário do Deadly Aim. Agora mostram "Usar · N ações" (custo da AON; valor conferido
  quando o pacote vem sem `actions`) e abrem o Golpe com o talento ligado; o menu lista só os ataques em que o talento
  vale. As ações saem ao rolar, sem cobrança em dobro. Perfect Strike (reação), Debilitating Strike (ação livre), Reactive
  Strike, Stand Still e Devise a Stratagem ficam de fora. Commits: `21db3fa` (preset no Golpe), `12d1b23` (botão e rotas),
  `67d64c8` (`check-economy` e `check-rolls`), `248ca7f` (regra no `AGENTS.md`).


## Início pós-login

- **2026-12-15 — Primeiros passos e sessão.** Mesas sem fichas saem do carregamento para exibir as opções de criação
  e importação (`8d78738`). A Início prioriza a ficha para jogadores e a preparação da sessão para mestres. Em combate,
  os dois perfis acompanham a ordem e as rolagens (`b6bbaf4`). O [plano de UX](PLANO-UX.md) registra a sequência dos módulos.

## Início, Ficha Virtual e dados em 3D

- **2026-12-15** — A Início reúne grupo e troféus junto ao resumo da sessão (`6f666e7`). O rolador usa as mesmas formas e cores na vitrine, na ficha e no mapa (`650f000`).
- A seleção de personagens ganhou busca (`63666ed`). A ficha destaca atributos e ações em cartões (`bbcb971`), organiza as descrições de regras e itens (`1b5c080`) e preserva posição e buscas entre abas. O jogador escolhe a cor dos dados por conta no aparelho e confere os modificadores antes de rolar (`9855fc3`).

## Navegação, Troféus e Estatísticas

- **2026-12-15** — A entrada e a navegação compartilham a mesma marca (`c0ab64c`, `bf6327c`). O menu lateral dá acesso à busca e destaca a página aberta.
- A coleção permite rever a última conquista e filtrar os troféus ganhos ou secretos (`07e1768`). A cerimônia e a subida de nível ganharam órbitas e cometas (`55c61b1`), e o pódio recebeu nova iluminação (`b5ca9f5`).
- Estatísticas reúne os indicadores e destaques em cartões adaptáveis (`4463209`). O gráfico permite conferir a frequência de cada face no dado 3D (`dcd030d`). A navegação por seções leva da sessão às rolagens de cada personagem, com busca por nome (`f77cfc8`).

## Ficha Virtual — recursos, combate e inventário

- Os recursos dividem espaço com atalhos para rolar um dado na cor do jogador (`7675110`). Os poderes aparecem em cartões com suas ações (`49b4602`).
- O emblema de cada ataque abre a rolagem de golpe com os modificadores habituais (`5a0dd71`). O inventário destaca as dádivas da relíquia (`18d6d2b`) e reúne os companheiros de combate com seus tokens (`4690f77`).
- **2026-12-19** — O ✦ Rewrite Fate voltou às perícias e salvaguardas das fichas publicadas pelo Criador, que não exportam a habilidade; pela War of Immortals pg. 77, todo personagem mítico a tem (`789a1f2`).

## Mapa de Combate e ficha lateral

- A busca distingue o mapa ativo dos privados (`8299808`). O tabuleiro sem imagem ganhou uma grade mais legível (`2656e62`). A barra reúne as ferramentas, a ordem destaca o turno atual e Esc cancela o gesto em andamento (`8d10d92`).
- A ficha guarda favoritos por conta, mesa e personagem no navegador (`ac6f056`). O painel redimensionável abre o combate rápido com acesso à ficha completa, aos recursos e às rolagens (`52fa50b`).
- **2026-12-21 — Botões de tamanho da ficha no tablet.** Num tablet, os botões compacto, normal e expandido não mudavam nada: o modo vinha da largura, e a largura era limitada à tela menos 480 px, o que dava a mesma largura nos três. O modo passou a ser guardado à parte, e o mapa reserva no máximo 40% da tela (`5687044`, `79bdf57`).
- O [plano de UX](PLANO-UX.md) reserva para a etapa 7 os moldes de magia, o alcance dos ataques, a centralização da câmera e os efeitos de cura e dano nos tokens (`8cf1312`).

## Iniciativa — preparação e condução do encontro

- O painel destaca a ordem dos turnos com retratos e uma ampulheta animada. O modo compacto e os atalhos para pendências ajudam o GM a localizar combatentes sem avançar o turno (`bc51d0f`).
- Os cartões dão destaque aos PV e às ações rápidas (`a769e68`), às aflições, ao dano persistente e às defesas (`3d443b3`). As ações em grupo distinguem as prévias de dano, cura e condições (`1b3030f`).
- A seleção de personagens usa o retrato da mesa ou uma ilustração de classe. A criação manual agrupa os atributos do monstro (`93a08e3`). A busca da AON ganhou atalhos ilustrados, filtros de nível recolhíveis e indicadores de PV, CA e Percepção (`7cf4f8f`).

## Wiki da Mesa e Diário de Campanha — visual ilustrado

- As miniaturas das páginas sem imagem própria mostram uma gravura do tipo (NPC, local, item…) em vez do ícone sobre pontilhado; a imagem escolhida pela mesa continua tendo prioridade (`81cee3c`).
- A Wiki ganhou capa com o atlas gravado no Início, no desktop e no celular, cabeçalho de página com a gravura ao fundo e títulos de diálogo no mesmo estilo (`66e486b`). A capa e os títulos ficam em `src/components/CampaignCover.tsx`, usados só pelos dois módulos lazy.
- O Diário de Campanha abre numa capa com "Retomar sessão" (a próxima sessão não jogada). O índice virou cartões (Sessões, Catálogo, Ganchos) lado a lado, que encolhem para a coluna lateral com uma página aberta. As abas da sessão têm ícones, cenas, registro e ganchos ganharam faixa de cor no lugar das linhas de planilha, e os diálogos usam o título ilustrado (`b67df16`).

## Instruções dos agentes — auditoria

- O `AGENTS.md` da raiz perdeu a contagem de arquivos que importam cores (estava desatualizada) e a data do rollout do login, mantendo só o estado atual (`ee719d4`).

## Segurança

- **2026-12-21 — Servidor fechado.** A tela pedia login, mas a API não: sem conta dava para ler encontros, mapas, rolagens e
  fichas e, pelo código, gravar neles; `gm=1` na query bastava para passar por mestre nas rotas antigas. A chave
  `AUTH_REQUIRED` nunca tinha sido ligada. Agora o servidor nasce fechado e a chave só abre o backend local (`5bfcdc59`). O
  catálogo da AON também exige conta, e limpar o cache, admin da plataforma. Antes do corte: 11 membros com conta, toda
  ficha com dono, nenhuma rolagem sem conta em 30 dias.
- Sessão anônima desligada no Auth e negada no Realtime, nos arquivos e em `mesa_members` (`da140bd8`, migration
  `20261221235900`). As 137 contas anônimas antigas continuam no banco, sem acesso; a limpeza de 180 dias as leva.
- Números dos monstros só para o mestre (`a53ce8a4`, migration `20261222000500`): encontro, mapa e tempo real. O jogador
  recebe nome, ordem e PV em doze avos (a barra que já via); a Iniciativa dele virou só leitura. Campo de mapa privado
  também saía pelo tempo real para quem soubesse o id, e passou ao canal do mestre.
- Não se sabe se alguém usou a abertura: não foi feita análise dos registros de acesso.
- Testes: `check-auth` (sem token, token falso, `gm=1`, Vercel com `AUTH_REQUIRED=0`), `check-combat-live` com mestre e
  jogadores reais no Realtime, e navegador a 320 px.

## Dano crítico — auditoria

- **2026-12-22** — A conta do crítico foi conferida nas 125 rolagens com crítico do histórico e nas 13 armas das fichas
  publicadas: o acerto inteiro dobra (dados, bônus, 1d6 da runa, Sneak Attack), e deadly, fatal e o que só existe no crítico
  somam por fora (Player Core pg. 282 e 407). Estava certa. Os erros eram nos efeitos exclusivos do crítico:
  - Persistente (Flaming, Decaying, sangramento) saía como número sorteado; agora é a fórmula, que rola a cada fim de turno.
    O persistente do acerto aparece dobrado, fora da conta (`5fb73ad9`).
  - A especialização do machado dizia "nº de dados"; é o resultado dos dados. Astral, Brilliant, Fearsome, Rooting e outras
    runas ganharam o aviso delas; talentos e outras classes que dão especialização passaram a contar (`5fb73ad9`).
  - O arco do Ceros vinha com o dano da Shock e sem a runa, então o arco elétrico do crítico não aparecia (`5f8f8ef4`).
  - O cartão mostra cada efeito numa linha, e também quando a rolagem não tem alvo (`4a3b4ccb`).
- O persistente do crítico entra sozinho no alvo, junto com o dano, e sai no "Desfazer" (`4ccd9754`, migration
  `20261222042838`). Antes o servidor só aplicava o dano imediato.
- O arco da Shock leva o dano elétrico já dobrado (`2cb20d9a`). A AON diz "equal amount"; o usuário decidiu pelo valor do crítico.
- Fica com o mestre: ignorar a resistência nas runas Greater, o persistente de magia e o de um acerto que não é crítico.

## Catálogo ilustrado de magias e rituais

Cada lote ocupa dois painéis consecutivos em `public/spell-art`, começando pelo painel 0. A sequência de nomes está em `spellPanels.ts`. O inventário por ID, edição e fonte está em `scripts/rules-data/spell-art.json`.

- Lote 1 (`0e1e2a7e`) inclui 50 retratos de magias arcanas. 50 novos retratos acumulados.
- Lote 2 (`96b2e732`) inclui 50 retratos de magias arcanas. 100 novos retratos acumulados.
- Lote 3 (`745e429b`) inclui 50 retratos de magias arcanas. 150 novos retratos acumulados.
- Lote 4 (`56fc1164`) inclui 50 retratos de magias arcanas. 200 novos retratos acumulados.
- Lote 5 (`03f7450c`) inclui 50 retratos de magias arcanas. 250 novos retratos acumulados.
- Lote 6 (`ae968a5e`) inclui 50 retratos de magias arcanas. 300 novos retratos acumulados.
- Lote 7 (`9d944801`) inclui 50 retratos de magias arcanas. 350 novos retratos acumulados.
- Lote 8 (`ad3ea254`) inclui 50 retratos de magias arcanas. 400 novos retratos acumulados.
- Lote 9 (`e78980f2`) inclui 50 retratos de magias arcanas. 450 novos retratos acumulados.
- Lote 10 (`fd454bb8`) inclui 50 retratos de magias arcanas. 500 novos retratos acumulados.
- Lote 11 (`c4730c81`) inclui 50 retratos de magias arcanas. 550 novos retratos acumulados.
- Lote 12 (`2d0f6144`) inclui 50 retratos de magias arcanas. 600 novos retratos acumulados.
- Lote 13 (`3755a69a`) inclui 50 retratos de magias arcanas. 650 novos retratos acumulados.
- Lote 14 (`c68edf07`) inclui 50 retratos de magias arcanas. 700 novos retratos acumulados.
- Lote 15 (`70f43ced`) inclui 50 retratos de magias arcanas. 750 novos retratos acumulados.
- Lote 16 (`116fbaef`) inclui 50 retratos de magias arcanas. 800 novos retratos acumulados.
- Lote 17 (`43e194b3`) inclui 50 retratos de magias arcanas e magias divinas. 850 novos retratos acumulados.
- Lote 18 (`d11b198d`) inclui 50 retratos de magias divinas. 900 novos retratos acumulados.
- Lote 19 (`f4c9ee81`) inclui 50 retratos de magias divinas. 950 novos retratos acumulados.
- Lote 20 (`f41779bf`) inclui 50 retratos de magias divinas. 1000 novos retratos acumulados.
- Lote 21 (`f9b76a58`) inclui 50 retratos de magias divinas. 1050 novos retratos acumulados.
- Lote 22 (`823c4c4a`) inclui 50 retratos de magias divinas e magias primais. 1100 novos retratos acumulados.
- Lote 23 (`f7398ac1`) inclui 50 retratos de magias primais. 1150 novos retratos acumulados.
- Lote 24 (`7dbda531`) inclui 50 retratos de magias primais e magias ocultas. 1200 novos retratos acumulados.
- Lote 25 (`437aee6b`) inclui 50 retratos de magias ocultas e magias sem tradição. 1250 novos retratos acumulados.
- Lote 26 (`8793b876`) inclui 50 retratos de magias sem tradição. 1300 novos retratos acumulados.
- Lote 27 (`a7ba96ef`) inclui 50 retratos de magias sem tradição. 1350 novos retratos acumulados.
- Lote 28 (`f9591eb4`) inclui 50 retratos de magias sem tradição. 1400 novos retratos acumulados.
- Lote 29 (`f686cdbc`) inclui 50 retratos de magias sem tradição. 1450 novos retratos acumulados.
- Lote 30 (`1d12befa`) inclui 50 retratos de magias sem tradição. 1500 novos retratos acumulados.
- Lote 31 (`48258a01`) inclui 50 retratos de magias sem tradição. 1550 novos retratos acumulados.
- Lote 32 (`ab51ac09`) inclui 50 retratos de magias sem tradição. 1600 novos retratos acumulados.
- Lote 33 (`ed6c6167`) inclui 50 retratos de magias sem tradição. 1650 novos retratos acumulados.
- Lote 34 (`4e84a0d8`) inclui 50 retratos de magias sem tradição. 1700 novos retratos acumulados.
- Lote 35 (`c6224ea5`) inclui 50 retratos de magias sem tradição. 1750 novos retratos acumulados.
- Lote 36 (`2227b007`) inclui 50 retratos de magias sem tradição e rituais. 1800 novos retratos acumulados.
- Lote 37 (`ca3aceb4`) inclui 50 retratos de rituais. 1850 novos retratos acumulados.
- Lote 38 (`b9791da8`) inclui 50 retratos de rituais. 1900 novos retratos acumulados.
- Lote 39 (`b8f743cb`) inclui 35 retratos de rituais. 1935 novos retratos acumulados.

- `d0fc2549` ajusta o recorte das células irregulares e verifica os limites das imagens.
- `326f4fee` mostra rituais, busca e favoritos na Ficha, inclusive para personagens sem magias.

## Retratos de itens na Ficha e no Criador

- `b01cd794` inicia o [catálogo de retratos](ITENS-ILUSTRADOS.md) com 100 imagens para 288 IDs e itens das mesas.
- `d6513eeb` integra o inventário, os detalhes e o combate mantendo a imagem personalizada da ficha.
- `c27591d8` leva o mesmo catálogo às escolhas do Criador.
- `1c8756b7` amplia o catálogo compartilhado com os retratos 101 a 200 (Consumables, Weapons).
- `e02382a6` amplia o catálogo compartilhado com os retratos 201 a 300 (Weapons).
- `83ddf565` amplia o catálogo compartilhado com os retratos 301 a 400 (Weapons, Armor, Shields).
- `be047299` amplia o catálogo compartilhado com os retratos 401 a 500 (Shields, Adventuring Gear).
- `d6f54c89` amplia o catálogo compartilhado com os retratos 501 a 600 (Weapons, Armor).
- `9232ad5c` amplia o catálogo compartilhado com os retratos 601 a 700 (Adventuring Gear).
- `c769bec1` amplia o catálogo compartilhado com os retratos 701 a 800 (Adventuring Gear).
- `f311fdc2` amplia o catálogo compartilhado com os retratos 801 a 900 (Adventuring Gear).
- `3dcbb5d2` amplia o catálogo compartilhado com os retratos 901 a 1000 (Adventuring Gear, Weapons).
- `093319f6` amplia o catálogo compartilhado com os retratos 1001 a 1100 (Weapons).
- `3c55d6d6` amplia o catálogo compartilhado com os retratos 1101 a 1200 (Weapons).
- `5812db87` amplia o catálogo compartilhado com os retratos 1201 a 1300 (Weapons, Armor).
- `59088bbf` amplia o catálogo compartilhado com os retratos 1301 a 1400 (Armor, Alchemical Items).
- `bf1ecc02` amplia o catálogo compartilhado com os retratos 1401 a 1500 (Alchemical Items).
- `15970db9` amplia o catálogo compartilhado com os retratos 1501 a 1600 (Alchemical Items).
- `cc970b62` amplia o catálogo compartilhado com os retratos 1601 a 1700 (Alchemical Items).
- `9fd6e2a0` amplia o catálogo compartilhado com os retratos 1701 a 1800 (Alchemical Items).
- `7fa83358` amplia o catálogo compartilhado com os retratos 1801 a 1900 (Alchemical Items, Consumables).
- `14930eb8` amplia o catálogo compartilhado com os retratos 1901 a 2000 (Consumables).
- `fefe40b3` amplia o catálogo compartilhado com os retratos 2001 a 2100 (Consumables).
- `91feb574` amplia o catálogo compartilhado com os retratos 2101 a 2200 (Consumables).
- `045970db` amplia o catálogo compartilhado com os retratos 2201 a 2300 (Consumables).
- `e92600b5` amplia o catálogo compartilhado com os retratos 2301 a 2400 (Consumables).
- `a6e0e42b` amplia o catálogo compartilhado com os retratos 2401 a 2500 (Consumables, Worn Items).
- `32a202d6` amplia o catálogo compartilhado com os retratos 2501 a 2600 (Wands, Runes).
- `274ea400` amplia o catálogo compartilhado com os retratos 2601 a 2700 (Runes).
- `b0d1033a` amplia o catálogo compartilhado com os retratos 2701 a 2800 (Runes, Adjustments, Animals and Gear, Apex Items).
- `d4ef1ec0` amplia o catálogo compartilhado com os retratos 2801 a 2900 (Apex Items, Artifacts).
- `9293d07e` amplia o catálogo compartilhado com os retratos 2901 a 3000 (Artifacts, Assistive Items).
- `e2aecdee` amplia o catálogo compartilhado com os retratos 3001 a 3100 (Assistive Items, Banners, Blighted Boons, Censer, Contracts).
- `caf7ac23` amplia o catálogo compartilhado com os retratos 3101 a 3200 (Contracts, Cursed Items, Customizations, Figurehead, Grafts).
- `18c5be73` amplia o catálogo compartilhado com os retratos 3201 a 3300 (Grafts, Grimoires, High-Tech, Intelligent Items).
- `abe33c6d` amplia o catálogo compartilhado com os retratos 3301 a 3400 (Consumables, Worn Items, Intelligent Items, Materials).
- `fad0c5a8` amplia o catálogo compartilhado com os retratos 3401 a 3500 (Consumables, Worn Items, Materials).
- `f13bb036` amplia o catálogo compartilhado com os retratos 3501 a 3600 (Consumables, Worn Items).
- `b9bce1be` amplia o catálogo compartilhado com os retratos 3601 a 3700 (Worn Items, Materials, Other).
- `65baf77a` amplia o catálogo compartilhado com os retratos 3701 a 3800 (Consumables, Worn Items, Relics, Services).
- `6aac34fc` amplia o catálogo compartilhado com os retratos 3801 a 3900 (Worn Items).
- `b3c3b77c` amplia o catálogo compartilhado com os retratos 3901 a 4000 (Worn Items, Held Items, Services).
- `a7f4bc89` amplia o catálogo compartilhado com os retratos 4001 a 4100 (Worn Items, Held Items, Services).
- `fa0d6579` amplia o catálogo compartilhado com os retratos 4101 a 4200 (Worn Items, Held Items, Services).
- `c5dbae72` amplia o catálogo compartilhado com os retratos 4201 a 4300 (Worn Items, Held Items, Staves, Services, Shrouds).
- `ad04160a` amplia o catálogo compartilhado com os retratos 4301 a 4400 (Worn Items, Held Items, Staves, Shrouds, Snares).
- `f6e98416` amplia o catálogo compartilhado com os retratos 4401 a 4500 (Worn Items, Held Items, Wands, Snares).
- `95395de3` amplia o catálogo compartilhado com os retratos 4501 a 4600 (Held Items, Wands, Snares).
- `de67fca7` amplia o catálogo compartilhado com os retratos 4601 a 4700 (Held Items, Staves, Snares, Spellhearts).
- `6354111b` amplia o catálogo compartilhado com os retratos 4701 a 4800 (Held Items, Staves, Wands, Spellhearts).
- `7b49454c` amplia o catálogo compartilhado com os retratos 4801 a 4900 (Staves, Wands, Spellhearts, Structures).
- `297090a6` amplia o catálogo compartilhado com os retratos 4901 a 5000 (Staves, Structures, Tattoos).
- `dd1cac7f` amplia o catálogo compartilhado com os retratos 5001 a 5095 (Wands, Tattoos, Trade Goods, Custom).

## Cobertura dos itens na Ficha e no Criador

- `474bd69b` mostra as ilustrações na cura por poção, no aviso de recebimento e ao dar nome à arma.
- `0d21290c` identifica as armas no resumo do Criador e na seleção de divindades.
- `ed79980e` confere os apelidos e calcula a [cobertura por lote](ITENS-ILUSTRADOS.md). A lista de IDs foi comparada à importação da AON. Os 51 lotes somam 5.095 imagens e cobrem 9.971 de 9.971 IDs (100,00%).
