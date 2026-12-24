# Progresso do Criador de Personagem

O que está aberto: [O que falta](#o-que-falta-consolidado). As fases F0 a F10 estão em [PROGRESSO-FASES.md](PROGRESSO-FASES.md).

## Cartões de escolha nas onze abas

- `0bac33fe` compartilha o visual do cartão de Elemento entre os seletores de catálogo e de menu, com uma versão compacta para escolhas menores.
- `e7e59422` aplica o padrão a divindade, arquétipos, escolhas de classe e talentos. Kinetic Gate mostra o efeito do portão no cartão nas duas abas.
- `849a0728` leva os cartões a magias e companheiros, inclusive às escolhas múltiplas.
- `3dc43d45` usa a versão compacta na bancada de equipamento e inclui o kit de classe no mesmo padrão.
- `c41c62cb` percorre as onze abas no teste de celular, confere a largura e abre a dedicação de Arquétipo Livre durante a evolução.

## Grimório em dois passos

- `38d46622`: o usuário achou confuso ter "Aprender currículo" por rank e, embaixo, "Anotar truques" e "Anotar magias".
  Agora o livro é o passo 1, com truques, magias à escolha e magias da escola em fileiras iguais, e as preparadas são o
  passo 2, com a vaga da escola dentro do rank dela. Vale para Wizard, Magus, Witch e Necromancer. As pendências usam os mesmos nomes.
- `79cf9eff`: o `shot.mjs` com `--build` abre o personagem editável, para fotografar os botões.

## Vaga de arquétipo

- `7625c5f7`: a vaga oferecia, sem a dedicação, todo talento de classe que algum arquétipo lista (Lunge, do Thlipit Contestant),
  e parecia uma lista incompleta de talentos de Fighter. Agora pede a dedicação (Player Core pg. 215), e Basic e Advanced
  Maneuver, e os das outras classes, dizem que talento abrem e até que nível. Veio do jogador do Brukuthur; as listas de
  dentro foram comparadas com a AON e estão completas.

## Auditoria classe a classe

Cada classe verificada do 1º ao 20º contra a AON, em todas as etapas; o que falha vira caso no `check-builder-cases` (`9cb96f3e`).
Roteiro, resultado e relatórios em [auditoria-classes/](auditoria-classes/README.md).

- Wizard: ramo da Rooted Wisdom e pecado do Runelord no currículo (`75302c46`), sem tese no War Mage e no Runelord (`f4c0f37f`), Cantrip Expansion e espaço de 10º em toda classe conjuradora (`94120faa`), Spell Mastery sem repetição (`1e87ec07`), avisos (`101dfaef`, `a89cb88b`, `52aa41ec`).
- Fighter: arremesso à distância com DES (`a5b7dbca`), runas das Handwraps prontas (`080208c1`), Advanced Weapon Training (`72f71cac`), resistência de metade do nível em cerca de 65 talentos e heranças (`8cbbe855`), pré-requisitos por classe (`6e06d934`), Combat, Improved e Ultimate Flexibility (`6e04db04`). O `check-builder` não alcança mais o banco (`6f00158a`).
- Druid: perícia da Cultivation e da Spore, Wildsong, familiar da Leaf, Order Explorer, Advanced Elemental Spell, listas de Fey Caller e Forgotten Presence, magias inatas e pré-requisitos de ordem (`3e80cf7c`).
- Cleric: magias da divindade na preparação, Deadly Simplicity pela arma favorecida, dedicação de arquétipo de classe sem vir de graça, armadura pesada e pré-requisitos de fé (`4e12193e`).
- Champion: santificação e causa nos pré-requisitos e na ficha, bênçãos nos números, reação da causa, Mercy, terreno da montaria, talentos repetíveis e treino de armadura (`c9dd997b`); perícias em português nas escolhas (`86b7e494`).
- Sorcerer: tradição, perícias e exemplar das linhagens, segunda magia de 10º rank (também Bard, Oracle e Psychic), assinaturas extras, Crossblooded Evolution e pré-requisitos (`5b08be87`).
- Ranger: magias de warden dos talentos legados e da Ranger Dedication, Vindicator, terreno e presa favoritos, fórmulas de armadilha e talentos adicionais dos arquétipos de classe (`0f63e982`); fonte divina com divindade da mesa no Cleric (`e5e7040c`).
- Rogue: Sneak Attack por racket, Mastermind, Eldritch Trickster, Minor Magic e dedicações de Rogue e Swashbuckler (`2d4b0d4c`).
- Monk: Deslocamento, armas de monge, punho, posturas, qi e talentos Resiliency (`bda80a3a`).
- Magus: magias estudiosas, pré-requisitos e punho d6 (`946b2081`); estudos que faltavam na Ficha (`e2b61c2d`).
- Barbarian: escolhas dos instintos, ataques do animal, números da Fúria e efeitos dos talentos (`f60f8dbf`).
- Psychic: atributo-chave pela mente subconsciente, mentes legadas, Parallel Breakthrough, sentidos e espaços; Greater Weapon Specialization no 15º de cinco classes (`3c540b02`).
- Swashbuckler: Vivacious Speed, Precise Strike, Stylish Tricks e o arquétipo (`02fffdcf`).
- Inventor: traje e arma da inovação, modificações, Offensive Boost e gadgets (`6a32de4a`).
- Alchemist: frascos versáteis, campos de pesquisa, fórmulas, respingo, alcance das bombas e dedicação (`d0755087`).
- Investigator: metodologias, Skillful Lessons, fórmulas, dedicação e Palatine Detective (`1b6e8abe`).
- Escolhas de talento sem chave no catálogo e ataques desarmados de talento e herança, comuns a todas as classes (`a48a4962`; ver `auditoria-classes/geral.md`).
- Gunslinger: Slinger's Precision, armas de combinação, caminhos, munição alquímica, arquétipo e Spellshot (`0ccd3596`).
- Bard: magia da musa no repertório, Multifarious Muse, pré-requisitos de musa e talentos de repertório (`5902d6d7`).
- Oracle: perícia de cada mistério, pré-requisitos de mistério e revelação, Gifted Power e Mysterious Repertoire (`d6f24e75` a `4c72c25c`).
- Kineticist: rajada elemental, elementos dos impulsos, junções, pré-requisitos e dedicação (`a9028de4`).
- Thaumaturge: Esoteric Lore, implementos, aumentos do 9º e 17º, limite de investidos e arquétipo (`4fb2390c`).
- Ficha Virtual: Fúria pelo instinto de cada personagem (`97db3085`) e investigação ativa em +2 no 9º (`a1b10c3f`).
- **Guardian**: a resistência do Guardian's Armor e a especialização de armadura entram nas defesas (`52b9e12c`), Mighty Bulwark (`9736a7a5`), Shield Warfare (`2c804a44`), Ironclad Fortitude (`22a4e1dc`) e Shield Block repetido (`c11218f9`).
- **Exemplar**: Humble Strikes e Spirit Striking nos golpes (`de558999`), a ikon de cada talento Ikon (`6bd9cbde`), Sanctified Soul (`fd0f9625`), epítetos (`d93e1c8f`) e o arquétipo (`4980116d`).
- **Animist**: magias que os talentos somam às aparições e o espaço de 10º (`24fd15e3`), reserva de foco do Liturgist e defesas do Seer (`0f1e7e70`), requisitos de Saber, prática e postura (`06009353`) e a aparição na dedicação (`5c702aaf`).
- **Summoner**: atributos e tradição do Elemental e do Swarm (`b0499c7c`), idioma do eidolon (`dd98fabb`), defesas, sentidos e sopro no bloco dele (`59b19ca7`), talentos do Construct e do Fey (`dde48588`) e a Summoner Dedication completa (`3e31a592`).
- **Witch**: a magia de cada lição chega ao familiar, com o tipo e a repetição conferidos (`4f652131`), golpes do Living Hair (`1c78437b`), Cauldron (`050a52a5`), Seneschal (`5dcdab46`) e a dedicação, com a CD de Witch na maldição (`0e6ab4d9`).
- **Commander**: grupo das táticas por nível, fólio e preparadas (`065c5ac4`), Warfare Lore e talentos Officer's (`0bc5acb7`), requisito das três táticas (`7974517a`).
- **Runesmith**: runas de talento e da dedicação (`dd45c3cf`), Runic Optimization no dano (`6b641f49`), Runesight (`3dc6063d`) e magias inatas à metade do nível (`c2fafa02`).
- **Necromancer**: Undead Lore (`30b81588`), método e fascinação nos pré-requisitos (`243c46bb`), santificação (`c904e0e5`), magias e espaços do dirge (`84413004`), Reinforced Skeleton (`a39eb41a`), Final Union (`c0b2a0d5`) e números dos thralls (`44c14223`).
- **Comum a todas**: os 548 antecedentes conferidos com o texto da AON (`67b132e5`); Diverse Weapon e Armor Expert, Ghostly Resistance e teto dos Advanced (`6e2c66e4`); aumento de perícia depois de talento que já dá perito (`aec77cb8`); Toughness e Canny Acumen sem aviso falso (`9cd73a43`); rodapé das inatas (`1ad7884e`). O que ficou aberto: `auditoria-classes/geral.md` (`970be3f3`).
- Ficha Virtual: runas, táticas, epítetos, ikons e aparições no grupo da classe (`fddb7501`).
- Exemplar com Sanctified Soul e a causa oposta da Champion Dedication derrubava o Criador (`9129677f`); as classes do zero (`check-builder-classes`) entram na conferência de toda mudança de classe.
- Uma edição só por regra nas listas do Criador, com o material da edição antiga ainda visível na bancada (`052501e0`); nomes de itens repetidos em português (`062f6c56`).

## Magias de foco, companheiros e escolhas de característica

Pedido do usuário ao montar um Champion: a magia de foco não aparecia em Magias e o companheiro aceitava habilidades sem limite.

- Toda magia de foco concedida por classe, subclasse ou talento chega à aba Magias, com a escolha quando o texto dá mais de uma: devoção pela fonte da divindade, domínios, ordens druídicas, mistérios, wardens e arquétipos. A dedicação de Wizard, Oracle e Sorcerer não dá mais a magia antes da hora (`424b840d`).
- Companheiros: cada origem tem a sua escada, com o talento e o nível de cada degrau, e a tela trava no limite. Entram montarias e dedicações (Cavalier, Beastmaster, Unicorn Rider, Mammoth Lord, Drake Rider…) e os familiares de Alchemist, Necromancer, Runesmith e ancestralidades (`552beb53`).
- Características que mandavam escolher e apareciam só como "Automático": Blessing of the Devoted, Voice of Nature, Fatal Method, implementos do Thaumaturge, modificações do Inventor, elemento, portão, impulsos e junções do Kineticist, Evolution Feat e Divine Access (`424b840d`).
- O seletor de talento oferecia magia com o traço da classe (Lay on Hands em Natural Ambition). A escolha antiga reabre, com aviso (`424b840d`).
- 232 nomes de magias de foco em português estavam errados (`9a125097`). Os de magia comum ainda não foram revistos.
- As fichas das mesas não mudam de conteúdo, só a ordem das magias de foco em duas. Hearts Folly ganha uma escolha em aberto: a magia de Qi Spells.
- Falta: os efeitos das bênçãos, modificações e junções não entram nos números; a tela explica a opção e a ficha leva o nome.

## Escolhas que sumiam na ficha publicada

- Psi cantrips: o filtro de foco os descartava por não terem o traço Focus. Voltam os cinco do Thalos e os dois do arquétipo do Loki, com CD própria (`5092313d`).
- A perícia do Assurance concedido vai para a Ficha (`308acabf`, Nathaniel).
- Os "Advanced …" de arquétipo multiclasse pedem o talento de classe, até metade do nível (`961f1811`). Faltava em Brukuthur, Ceros e Miranda.
- Talentos que só o texto da subclasse concede: metodologias, musa Warrior, doutrinas, ordens druídicas legadas, mistérios Ash e Time e Sparkling Targe legado (`4915dfac`).
- As oito fichas afetadas foram aplicadas na mesa em 2026-12-22, a pedido do usuário, pelo caminho do "Aplicar na mesa" e com o dono de sempre. Os "Advanced" receberam o talento do export antigo: Slam Down e Quick Reversal (Brukuthur), Snowdrift Spell (Ceros) e Searing Restoration (Miranda). O `check-published-sheets` não aponta diferença nem escolha em aberto.

## Retratos de magias

- `e186c14d` usa os retratos da Ficha nas opções, na prévia e nas escolhas do Criador, incluindo grimório, preparação, repertório e foco. A imagem acompanha o nome canônico mesmo quando o título está traduzido.

## Auditoria de regras, achados 1–9

- A trilha de níveis e o contador de Perícias mostram o aumento de perícia de cada nível, e o contador leva à vaga aberta (`83e9540`). Era o caso do personagem de 11º que não achava o aumento.
- O avanço de nível separa as decisões novas das pendências que já existiam (`55f9d81`).
- Os aumentos de perícia oferecem os Saberes do personagem e um Saber novo (`4044caf`).
- Os treinos de INT seguem a ordem dos níveis. O Criador trava só o que já estava treinado (`5d0aa89`).
- A Ficha reconhece o personagem mítico pelo chamado e exporta o chamado só a partir do nível em que é adquirido (`ff1522b`).
- O *Rewrite Fate* aparece depois do resultado e não vale na Percepção (`dad0c50`).
- Os 15 chamados míticos dão o ✦ nas ações que cada um autoriza, e a iniciativa por perícia fica livre com *Prescience* (`ca6c502`).
- O *Arc of Destruction* abre o Golpe de volta e o *We've Met Before* guarda o Saber por 24 h, os dois sem cobrar o ponto de novo (`e7a7929`).
- A Nova sessão repõe os Pontos Míticos e o Novo dia renova só os usos diários (`0eeb29a`).
- O *Blazing Bolt* deixa escolher de 1 até o máximo de raios (`9697ae2`).

## Auditoria de regras, achados 10–16

- O punho do monge sai em d6 do Criador até a Ficha, e *Sneak Attack* e *Precision* valem também no desarmado (`f7dc305`).
- As magias inatas usam o grau de conjuração da classe quando ele é maior (`93978c9`).
- O *Awakened Animal* pede o tamanho e aplica os PV correspondentes (`66f7177`).
- O *Reborn Soul* tem dois Saberes e aumentos restritos a eles no 3º, 7º e 15º (`e596177`), e a importação os preenche (`3674b63`). A mesa decidiu por um aumento automático para cada Saber, como dois *Additional Lore* (`7917a27`; ver [REGRAS-CONSULTADAS.md](REGRAS-CONSULTADAS.md), `e921e61`).
- O Volume conta dez itens leves como 1 e ignora a sobra (`bbfb8f4`). Os limites dependem do tamanho e dos aumentos de capacidade (`4a25a3c`).
- Os achados estão documentados em [AUDITORIA-FICHA-E-EVOLUCAO.md](AUDITORIA-FICHA-E-EVOLUCAO.md) (`c26a77c`).

## Identidade visual das abas

- Os brasões entram em sequência ao mudar de aba e respondem ao toque e ao foco. A preferência de movimento reduzido desliga os efeitos (`3ff472b`).
- Atributos identifica os aumentos por símbolo (`4201cfc`). Perícias destaca os treinos (`2a84269`) e Resumo usa os mesmos símbolos para facilitar a leitura das defesas e dos atributos (`6d2927c`).
- Talentos diferencia tipos de vaga e concessões automáticas (`2992f75`). Ações reúne cartões por grupo e alinha os custos à direita (`7980923`).
- Magias mostra a ocupação por rank e os pontos de foco (`12218d8`). Equipamento anima os medidores e permite quebrar os valores em mais de uma linha no celular (`1fdee19`).

## Detalhes e Companheiros

- Em Detalhes, o brasão animado reúne retrato, nome e nível. O cabeçalho recolhe os atributos para abrir espaço para a identidade e a história (`77bed72`).
- A história usa uma área de escrita em pergaminho ligada às Anotações da Ficha. Se a leitura falhar, a tela avisa o jogador (`6932304`).
- O painel de ajustes manuais exibe a quantidade de ajustes ativos mesmo recolhido (`7fb15ed`).
- Os cartões de animal e familiar criam o companheiro com o tipo escolhido, evitando uma troca de tipo após a criação (`776a8bc`).

## Atualização visual e criação guiada

- O grimório animado identifica as etapas e os cartões compartilham estados de interação (`87aaa87`). A busca reúne personagens por nome, classe ou jogador. Novos rascunhos abrem em Origem para evitar repetir nome e nível (`0123d6c`). A importação ganhou cabeçalho ilustrado (`c97c001`).
- A navegação preserva a etapa na URL e adapta o percurso ao acesso a magias (`ca65104`). O painel destaca mudanças nos valores e pode ser recolhido no celular (`46d9f95`). A lista de pendências mostra quatro escolhas de início para dar espaço aos avisos (`11de5bf`).
- O catálogo identifica opções por ícones (`55aab1c`). Regras e conteúdo da mesa usam a mesma identidade visual (`fc6b647`). Os cartões agrupam atributos, perícias e ações (`33981cb`), recursos mágicos e companheiros (`2605d87`), equipamentos, itens e runas (`584f212`).
- O resumo destaca atributos e proficiências (`d01322d`). A subida de nível e a confirmação da publicação ganharam animações com suporte a movimento reduzido (`93c4704`).

## O que falta (consolidado)

A lista única do que segue aberto. Os "Pendente" de cada fase acima são o registro de quando surgiram; resolvidos
desde então: progressão da doutrina do Cleric, conjuradores de arquétipo e "Trocar talento" a partir da Ficha.

**Depende de pessoas**
- M1: conferir um nível 1 de cada classe do elenco contra a regra da AON (PV, CA, salvaguardas, Percepção e perícias); o Pathbuilder deixou de ser o gabarito (9.20).
- M3: aceite com o GM e um jogador de cada mesa.
- M4: um personagem novo por mesa criado do zero no celular; subir de nível em menos de 5 minutos; CA-02 e CA-06.

**Onda 5 (P3), lotes A, B e C, e onda 6.** Matriz de cobertura por classe, ramo e nível contra o gabarito da AON, no catálogo publicado (`b277d55`; resultado em [MATRIZ-COBERTURA.md](MATRIZ-COBERTURA.md)). Correções que ela achou: Stylish Tricks (`3ac189d`), Gunslinger (`e684111`), Masterful Hunter (`561a84f`), Warpriest no 13º (`1885f03`), Ruffian (`572bfc4`). Graduações de cada nível contra a página da classe (`98813da`); aliases do Inventor, Swashbuckler e Thaumaturge para a próxima importação (`835742e`). Avanço × criação direta em 236 subclasses (`d77d116`); magias por dia contra a tabela de cada classe (`0ccdbbe`); efeitos situacionais revistos (`184d330`, `a667d62`, `a8c1efd`, `564a11e`). Lote B: auditoria de dedicações em 354 arquétipos ([MATRIZ-ARQUETIPOS.md](MATRIZ-ARQUETIPOS.md)); exceções da trava (`940766e`), importação apara listas (`4308a1e`), pré-requisitos (`7c70e85`), destino mítico (`eefd8c4`), variantes não calculadas avisam (`dd06825`), arquétipos de classe (`5e84c77`, `b2e1610`), vagas e ABP (`8c80b4b`), livro da dedicação (`7846f3a`). Lote C: eidolon e construto avisam que as estatísticas não são calculadas e têm matriz própria (`ea105c0`, `a844ffa`); catálogo × AON por categoria (`440223a`). Onda 6: paridade do servidor no percurso (`e65baa8`), alvo de toque do Resumo (`6da0904`), nome de magia caseira (`6dd2d0e`). Pendências antigas: laços do `check-rolls` (`4c19b71`), CD da Fonte independente (`ad63f12`), conjuradores de arquétipo fora do molde (`7b34ef6`, `ef2a3fb`), troca direta nos chips (`46f162c`). Catálogo reimportado e publicado (2026.12.6 e, com os livros de nome quebrado na AON, `10bb1de`, 2026.12.7); os itens "aguarda importação" saíram da matriz (`d99699e`). O script da auditoria de arquétipos entrou em `72998e8`. Depois do push: Mythic Magic oferece magia de qualquer tradição e a importação traz as três escolhidas (`325d42f`), achado com a Heal do Nathaniel. Escolha por etiqueta do Foundry (escola da Wizard Dedication e afins) oferece só a opção de classe (`0c3b0c7`). Revisão das regras de criação: o grimório do Wizard confere o rank das magias em cada nível de aquisição (`3941129`); conjuração mista do Animist, eidolon e construto calculados no Criador e mostrados na Ficha (`971eda3`, matriz em [MATRIZ-COMPANHEIROS.md](MATRIZ-COMPANHEIROS.md)). Modelo: Opus 5.5, implementação e revisão na própria sessão; revisão independente pendente.

**Auditoria das classes das duas mesas** ([AUDITORIA-CLASSES-DAS-MESAS.md](AUDITORIA-CLASSES-DAS-MESAS.md), `f5b9652`). As 9 classes publicadas e os arquétipos delas, contra a AON: Additional Lore e talentos repetíveis (`becbf55`, `ed96154`), divindade da mesa e troca de treino das dedicações (`ed96154`), talento de classe na vaga de arquétipo (`fcdd030`), origem, ordem druídica e importação (`e528731`), foco e conjuração inata (`fece997`), antecedente e Skilled Human (`99d05b9`), idiomas (`acfee6c`), escolhas com flag em camelCase que se perdiam ao salvar (`308ca4f`), subclasse do Remaster (`c257344`), fonte divina com divindade da mesa (`dfe9ada`). Os 10 rascunhos das mesas foram reparados em produção com backup (`d7f6bf1`, `f283227`) e sobem até o 20º sem órfã. O que fica está na seção "O que fica" da auditoria. Depois: escolha da herança fora do reparo (`4943303`); as 10 fichas aplicadas na mesa pelo mesmo caminho do "Aplicar na mesa". O Thalos subiu ao 11º sem pendência, com as escolhas feitas pela regra do Psychic (Toughness, Sociedade, Cast into Time, assinaturas da Oscillating Wave). O Nathaniel foi aplicado com as pendências do jogador.

**Itens com grau** (achado na mesa: o Elixir of Life do Nathaniel foi consumido sem curar). A AON tem uma segunda página do grupo, sem preço, sem cura e sem filhos, que escapava do catálogo (26 itens, quase todos alquímicos): escondida (`8bb9548`). Item sem grau no inventário avisa `ITEM_NO_GRADE` (`8fcae69`). A importação pega o grau com preço de mesmo nome (Bands of Force, Healer's Gloves, Clockwork Shield, Cloak of Illusions, Arachnid Harness), e o nome legado, que a AON dá a todos os graus do elixir, não escolhe grau (`3f30fd9`, `92af68e`). Os rascunhos de Ceros, Nathaniel, Loki e Miranda foram religados ao grau com preço, com backup; o retrato não mudou.

**Pendências do elenco zeradas.** Idioma da ancestralidade não conta (`140a877`), tamanho à escolha importado (`e97ad0e`), nível das chaves no reparo só por formato de vaga (`6eaf728`). As escolhas que o Pathbuilder não registra foram feitas pela regra e estão na auditoria.

**Entrada do Pathbuilder removida** (passo 0 da [próxima sessão](AUDITORIA-CLASSES-DAS-MESAS.md#próxima-sessão-o-resto-das-classes-sem-pathbuilder)). Os testes partem dos estados do elenco congelados em `scripts/rules-data/cast-states.json` (`02e17f8`): o `check-builder` passou de 727 para 718 conferências, todas as 9 que saíram testavam só exportar e reimportar (Animist, Bloodrager, War Mage, Runelord, relíquia, grau de item), e o `check-builder-server` deixou a reimportação e põe o elenco na mesa por `build-create` e Aplicar na mesa. Saíram a interface (`27aeceb`: importar no Criador, envio de JSON e diálogo de publicar na Ficha, `?importar=`, textos da Iniciativa, Início e vitrine), a conversão de ficha publicada em build no servidor (`581960e`) e o importador do motor com os scripts que o usavam (`c5ca3df`). O `check-builder-server` segue com uma falha que já existia: Pinch Time do Ceros com CD 24 contra 22 da ficha antiga (achado 4 da auditoria).

**Classes do zero no Criador** (passo 1 da próxima sessão). O `scripts/check-builder-classes.mjs` faz um personagem de teste por classe fora do elenco (20), com subclasse e dedicação comuns, sobe do 1º ao 20º pelo avanço de nível preenchendo as escolhas com o `scripts/builder-autofill.mjs`, e o cria, aplica e lê pela Ficha na mesa `arton-1515` (slug `teste-classe-*`, apagado no fim, sem resíduo). O resultado fica em [CLASSES-DO-ZERO.md](CLASSES-DO-ZERO.md) (`3a92b8b`): as 20 passam no servidor e na Ficha, e as pendências que o preenchedor não fecha são achados do motor para o passo 2. Achados no caminho: o pré-requisito "or or" da AON (Celestial Magic) estourava a pilha (`ffcf3fa`), e o treino de perícia do estilo do Swashbuckler e da linhagem do Sorcerer não contava por causa do predicado do Foundry, o que deixava o Stylish Tricks sem a perícia do estilo (`a8e4b7a`). Ficam para o passo 2: o ChoiceSet que escolhe magia ou arma (Diverse Mystery, a arma concedida do Barrow's Edge) vira escolha de talento, e o ChoiceSet com `predicate` aparece mesmo quando a opção de origem não o pede.

**Classes contra a AON** (passo 2). A matriz contra a tabela de avanço da AON segue sem divergência, e os pendentes caíram de 1278 para 1178 células. O passeio de todos os ramos passa (210; eram 236 porque o seletor oferecia as edições legadas já substituídas), e as 20 classes do zero ficam sem pendência. Corrigido: o ChoiceSet que escolhe magia ou arma abria um seletor de talentos e agora avisa, e o que depende de outra escolha da mesma entrada espera por ela (`ec86d09`). O seletor deixou de repetir a opção com edição legada sem vínculo na AON (ways, inovações, eidolons, estudos híbridos, kits) e a reimpressão Remaster (Time, The Unseen Broker) (`25cf419`). O Animist parou de avisar conjuração mista, que o motor já calcula (`8064c0e`). Vão para o passo 4 as bombas do Alchemist, sem golpe porque o catálogo não as traz como arma, e as magias variáveis das linhagens Elemental e Genie. Matriz e classes do zero regeradas (`MATRIZ-COBERTURA.md`, `CLASSES-DO-ZERO.md`).

**Ajustes "(da Ficha)" zerados** (passo 3). Nenhum build do elenco tem mais ajuste. O motor passou a ler a MartialProficiency que nomeia armas: o Monastic Archer Stance dá longbow e shortbow e sobe com o Expert Strikes, e o Elven Weapon Familiarity põe longbow, rapier e shortbow no rank das simples (`bbb9c3c`). Os rascunhos de Woyd, Miranda e Hearts Folly perderam ajustes que o motor já cobre ou que não valiam (conjuração primal sem magia primal). O do Nathaniel teve a distribuição de perícias refeita pela ficha publicada do 10º, e o do Loki trocou o rank congelado de Roubo por um aumento extra no 1º, que é o treino do Weight of Experience. Backup em `backups/`, e o detalhe na [auditoria](AUDITORIA-CLASSES-DAS-MESAS.md).

**Lacunas de recurso** (passo 4). As telas da análise do Pathbuilder foram conferidas contra o Criador. Ficam para o novo passo 6 da auditoria: bombas alquímicas como golpe, item e magia concedidos por escolha de talento, talentos de ancestralidade universal fora do catálogo, os arquétipos de classe além dos quatro já feitos e as magias variáveis das linhagens Elemental e Genie. As variantes PwL, Dual Class e Gradual Boosts só entram se uma mesa pedir. O quadro está na [auditoria](AUDITORIA-CLASSES-DAS-MESAS.md#lacunas-de-recurso-passo-4).

**Subida de nível pela tela** (passo 5). O `scripts/check-builder-ui.mjs` (`a30f113`) faz o caminho inteiro a 320 px, pelo Brave headless: sobe um Fighter de teste com XP, preenche as pendências do nível pelos seletores, reduz um nível, troca o talento do 1º e aplica na mesa. Achados consertados: o último passo do assistente diz "Ver resumo" (`0a29fd2`); a redução lista as escolhas guardadas pelo nome (`4cd9077`); e a vaga de arquétipo avisa o talento adicional de arquétipo tomado sem a dedicação (`bff0788`). Nenhum personagem das mesas tem esse aviso.

**Bombas alquímicas como golpe** (passo 6, primeira lacuna). A bomba do inventário vira golpe da arma Alchemical Bomb (marcial, grupo Bomb, 20 pés, DES no ataque e sem FOR no dano), com dano, persistente e bônus de item lidos da frase da versão na AON (`bcae98f`). O frasco versátil do Alchemist faz o mesmo pelo quadro da classe, no grau que o nível permite (`711dae4`). O Alchemist fica treinado, expert e mestre em bombas pelas regras `weapon-base-*` do Foundry, que agora viram graduação de arma (`9283b05`). Na Ficha, o `?gear=` resolve a bomba e o frasco como Alchemical Bomb, de modo que o golpe tem traços e grupo (`177d0fb`, `d4c3d42`). O respingo sai como aviso informativo, porque a Ficha não o soma.

**Grau da magia inata confirmado na AON.** O `check-builder-server` falhava em 1 de 278: o Pinch Time do Ceros sai com CD 24 no Criador e 22 na ficha antiga. Pelo Player Core pg. 298 e pg. 403, ataque e CD de magia têm um só grau, e só o atributo muda por fonte; então vale o expert do arquétipo de Druida, como o motor já fazia. O teste passa a pular as inatas listadas no `parity-known.json`, como já fazia com as armas (`9cd8a6c`). A ficha do Nathaniel foi reaplicada na Casa do Gordo com as perícias do reparo.

**Item concedido por escolha** (passo 6, segunda lacuna). As ikons de arma e escudo do Exemplar, a Verdant Weapon e os implementos Weapon e Shield do Thaumaturge pedem a origem (item novo ou um que já tenho) e, no item novo, a arma ou o escudo pelo filtro do ChoiceSet do Foundry. O motor avisa quando o item foge do filtro, falta no inventário ou sobra de uma escolha desfeita (`7f76c6f`). O seletor da trilha põe o item no inventário como ganho, onde ele recebe runas (`3ff9a85`), e o autopreenchimento dos testes faz o mesmo (`430f2d1`). Pela AON, o implemento também dá o item ("You begin play with a mundane item of that type", Dark Archive Remastered pg. 31), ao contrário do que a auditoria dizia. Testes no `check-builder` (`a69b9c4`, `39545f4`) e na tela a 320 px pelo `check-builder-ui`, com um Exemplar que escolhe a ikon pela tela (`025b84c`). Surki Weapon Familiarity e o antecedente Student of Archery escolhem a arma só para a familiaridade: a vaga não põe item no inventário, e a proficiência usa a base escolhida (`eb43eb0`, `5d04e69`, `0ae2780`).

**Magia concedida por escolha de talento** (passo 6, terceira lacuna). As inatas que o texto da AON não estruturava (Born of Elements, Arcane Tattoos, Dragon Spit, Merge with the Source, Hag Magic) entram por um suplemento com a lista fechada do Foundry e a tradição, os usos e o rank do texto; Hag Magic fica até o 4º rank, como o texto pede. Diverse Mystery escolhe a revelação inicial ou avançada de outro mistério, e Parallel Breakthrough o truque único de superfície de outra mente, as duas como magia de foco. O aviso genérico "a magia escolhida não entra sozinha" sai onde a escolha já é pedida (`58d6c97`, testes em `0a5ecb2`). Nenhum build das mesas usa esses talentos.

**Talentos de Universal Ancestry** (passo 6, quarta lacuna). O catálogo publica os talentos sem traço de classe nem de ancestralidade em `feats/other`, que o Criador não carregava; os 55 de Universal Ancestry ("available to all ancestries") não apareciam na vaga de ancestralidade. Agora a lista vem com a ancestralidade e o traço cabe na vaga, sem republicar o catálogo (`869feed`, teste em `7883de3`). O Weight of Experience treina a perícia escolhida e dá o Assurance.

**Arquétipos de classe, Avenger** (passo 6, quinta lacuna, primeiro dos dez). Levantamento na AON: 17 dedicações com o traço Class. Por subclasse: Avenger (racket), Battle Harbinger (doutrina), Munitions Master (inovação), Vindicator (hunter's edge) e Spellshot (way). Só pela dedicação: Warrior of Legend e Seneschal Witch. Legados de Secrets of Magic: Elementalist, Flexible Spellcaster e Wellspring Mage. O Avenger agora aplica 3 + INT perícias, perde o Surprise Attack e exige divindade, com a perícia divina. A armadura média acompanha a leve, e a arma favorecida acompanha as simples e marciais. A escolha de divindade do racket é a da Origem. De passagem, o Rogue só oferecia Destreza como atributo-chave: o racket abre a alternativa (Ruffian, Scoundrel, Mastermind, Avenger, Eldritch Trickster) (`9c05b84`, testes em `b125b83`). O único Rogue das mesas é Thief e não muda.

**Foco de classe que não conjura** (achado ao modelar o Vindicator). As magias warden do Ranger não tinham tradição e sumiam da ficha exportada. O qi do Monk saía pelo atributo-chave e com proficiência 0. `CLASS_FOCUS` dá a tradição e o atributo de cada uma, treinadas com a primeira magia: Ranger primal por Sabedoria, Monk por Sabedoria na tradição escolhida, Champion divino por Carisma (`7241fd2`, testes em `6eea434`). Nas mesas: a ficha publicada do Ceros já estava certa (primal, Sabedoria, expert), porque veio da importação antiga. A da Hearts Folly saiu do Criador com qi por Força e sem treino, e só se corrige republicando.

**Arquétipos de classe, Vindicator** (passo 6, quinta lacuna, segundo dos dez). O hunter's edge Vindication treina Religião no lugar de Natureza e exige a divindade. Também treina a arma favorecida no rank marcial e torna as magias warden divinas. O Deadly Simplicity condicional fica como aviso. A dedicação exigida pela subclasse entra nas referências do catálogo, para o botão "Escolher X Dedication" aparecer antes de a lista do arquétipo ser carregada; isso vale também para Battle Harbinger, Munitions Master e Spellshot (`89ad2c4`, testes em `65c63d9`). A matriz foi regenerada: o ramo Vindication passou a pendente por causa do aviso, e Alchemist e Thaumaturge refletem as correções anteriores.

**Arquétipos de classe, Battle Harbinger** (passo 6, quinta lacuna, terceiro dos dez). O catálogo trazia a Battle Creed com os passos vazios, porque o texto diz "creed". Os creeds entram por `DOCTRINE_STEPS`, pelo texto da AON (Divine Mysteries pg. 272): Fortitude, armaduras, armas e arma favorecida, CD de classe, magia e Vontade, nos níveis 1, 5, 11, 13, 15 e 19. O Reactive Strike vem no 9º, e as armaduras sobem a expert no 13º com o Divine Defense. A tabela de espaços é a do arquétipo: dois espaços nos dois ranks mais altos, sem o 10º. A battle font tem 4, 5 ou 6 espaços de bane ou bless, com aviso de que as auras usam a CD de classe. Sem Resolute Faith nem Miraculous Spell. A matriz registra cada graduação do ramo como explicada pelo arquétipo. De passagem, a escolha de subclasse só vale com a classe dona do tipo: o build "test" da Casa do Gordo, um Wizard com uma doutrina antiga guardada, não ganha nada dela (`cba64db`, testes em `c62704b`, matriz em `f14125d`).

**Arquétipos de classe, Spellshot** (passo 6, quinta lacuna, quarto dos dez). A perícia Arcana, o Thoughtful Reload, o Energy Shot e a dedicação já vinham do way. Faltava "You use Intelligence for your class DC" (Guns & Gears pg. 140). O motor calcula a CD de classe pelo atributo da subclasse (`SUBCLASS_CLASS_DC`), e a ficha leva `covil.classDcAttribute` quando ele não é o atributo-chave. A Ficha lê esse campo em `classDc` (`5fbe9b0`, Ficha em `4a9b198`, testes em `942c80d`).

**Arquétipos de classe, Munitions Master** (passo 6, quinta lacuna, quinto dos dez). A inovação Light Mortar antecipa o Inventive Expertise para o 7º e o Inventive Mastery para o 15º (Battlecry! pg. 64); a matriz registra a diferença como explicada. O light mortar é uma arma de cerco e a Ficha não tem esse bloco. Por isso os números saem num aviso: CA e CD do Launch pela CD de classe, PV 10 + (2 + INT) por nível, Dureza, salvaguardas e dados por nível. O teste do arquétipo de classe não modelado passou a usar o Warrior of Legend (`ff7d932`, testes em `055b8b3`, matriz em `3a7a2bf`).

**Arquétipos de classe, Warrior of Legend** (passo 6, quinta lacuna, sexto dos dez). Ele entra como arquétipo de classe escolhido no 1º nível, como o War Mage, sem subclasse (War of Immortals pg. 66). Ajustes no retrato do Fighter:
- sem armadura pesada, nem pelas maestrias de armadura;
- sem Shield Block;
- treinado em Acrobatics e Athletics;
- Diehard de bônus;
- fraqueza amaldiçoada escolhida na aba Classe (metade do nível, mínimo 1);
- Fighter Weapon Mastery e Weapon Legend valem para lanças e hastes ao mesmo tempo, sem escolha de grupo.

O doomed ao sofrer dano da fraqueza fica para a mesa. De passagem, a aba Classe lia o atributo-chave do retrato da classe e não mostrava a alternativa do racket; agora usa as opções do motor (`4212c74`, telas em `c54dc90` e `04e2070`, testes em `8b41514`).

**Arquétipos de classe, Seneschal** (passo 6, sétimo dos dez). Fecha os arquétipos de classe do Remaster; os do Secrets of Magic (legado) seguem com o aviso de não aplicado. No lugar da lição do patrono, a Witch ganha o truque de maldição manifest will e mais uma magia comum de 1º rank no familiar; o patrono segue dando tradição e perícia (War of Immortals pg. 62). Duas falhas antigas, achadas de passagem:
- o truque de maldição do patrono não chegava à ficha, porque o Remaster não lhe dá o traço Focus;
- a dedicação de arquétipo de classe não reconhecia o arquétipo escolhido como pré-requisito: "Seneschal Witch" reprovava, e "Warrior of legend" e "runelord" ficavam para conferir.

Nenhuma ficha das mesas é de Witch (`30e7392`, `b91f12d`, `4557054`, testes em `5678824`).

**Magias variáveis de linhagem** (passo 6, oitavo dos dez). A Elemental (Player Core 2 pg. 151) ganha o truque e as magias de 1º, 3º e 6º rank pelo elemento. A Genie (Advanced Player's Guide pg. 138, legado) ganha as de 2º, 5º e 8º pelo tipo de gênio, nas versões do Remaster:
- Scintillating Pattern → Confusing Colors;
- Glitterdust → Revealing Light;
- Maze → Quandary;
- Horrid Wilting → Desiccate.

Os valores do Foundry para o gênio são os nomes novos (jaathoom = djinni, jabali = shaitan, ifrit = efreeti, faydhaan = marid); a aba mostra o nome da AON. A escolha do elemento vinha sem opção nenhuma, porque o ChoiceSet traz objetos `{ slug, damageType }`; agora o slug é a opção. Nenhum build das mesas usa essas linhagens (`d2324d8`, `2fa24af`, tela em `ee54f0f`, testes em `cf40e6d`).

**Passo 6 fechado.** Os três arquétipos de classe que sobram ficam com o aviso na dedicação, por decisão: Elementalist (troca a lista de magias pela elemental), Flexible Spellcaster (coleção de magias e tabela própria de espaços) e Wellspring Mage (um espaço a menos por rank e espaços temporários por teste). Nenhuma mesa os usa, e a Ficha não tem onde pôr a coleção nem os espaços temporários. As variantes (PwL, Dual Class, Gradual Boosts) seguem só sob pedido de uma mesa.

**Hearts Folly republicada** (arton-1515, autorizado pelo usuário), pelo mesmo caminho do "Aplicar na mesa": compilação no servidor, rascunho e passos de preparo, com o dono de sempre. Mudanças na ficha:
- qi por Sabedoria, treinado, no lugar de Força sem treino;
- some o `castingPrimal` 2, que vinha sem conjurador primal nenhum;
- Shortbow expert, como o Longbow, pela Monastic Archer Stance.

**Teto do aumento de perícia** (achado na mesa: o Eldarion, mestre em Stealth, ficava lendário no 11º). O aviso existia, mas a escolha valia. A aba Perícias trava a perícia que já está no teto do nível (mestre a partir do 7º, lendário a partir do 15º, Player Core pg. 164), e o motor descarta a escolha antiga acima do teto, com a vaga de volta em aberto e um aviso (`483c013`, `fac6f57`).

**Campo "Access" da AON (adiado, decisão do usuário em 2026-12-18)**
- O que é: a linha "Access" de talentos, ancestralidades, itens e magias incomuns diz quem pode escolhê-los sem licença do GM (ser de tal nação, ter tal talento). O plano 4A pede mostrá-la no seletor.
- Por que não está: o catálogo publicado não guarda esse campo. Trazê-lo pede mudar a importação (`api/_lib/rules-normalize.js` e `rules-packages.js`), regerar e republicar todo o catálogo de regras em produção e conferir que os dez personagens não mudam (`check-local-aon`, `check-builder-server`). O custo é desproporcional ao ganho agora: o seletor já mostra a raridade e avisa ao escolher incomum, e o GM libera pela exceção.
- Como fazer quando valer a pena: incluir `access` (texto) no `RuleEntry`, mostrá-lo no detalhe do `ContentPicker` ao lado da raridade, e aproveitar a próxima republicação do catálogo que já for necessária por outro motivo.

**Motor: hoje sai como aviso, não como número**
- 5.1: frases de magia inata que o leitor não entende seguem como aviso (Mythic Magic e Breadth saíram na 9.20).
- 5.4: elemento da linhagem Elemental (currículo e repertório de arquétipo saíram na 9.20).
- 4.3: lições da Witch (vêm de talentos; as outras contagens saíram na 9.20).
- Importação, D.5 do plano do Criador como caminho principal: os aumentos de perícia do export que vêm de antecedente ou talento sem regra estruturada (Additional Lore, Reborn Soul) ocupam as vagas da classe, e as perícias de verdade ficam um degrau abaixo (as `prof.*` do `parity-known.json`). O Reborn Soul (Dark Archive Remastered pg. 176) dá aumentos só para os dois Lores no 3º, 7º e 15º sem dizer se é um por nível ou por Lore; o motor aplicava um por nível (`e596177`), e o Pathbuilder, um por Lore. A mesa decidiu por um por Lore.
- 4.7: qualificador de talento ("Assurance (X)") e talentos repetíveis pela regra do próprio talento.
- 4.8a: conferir o traço dos talentos de destino (o aviso do 12º nível não confere).
- ABP: o apex de atributo do nível 17.
- Equipamento: dano condicional de runa (Vitalizing, Wounding, Bane); preço do material e da transferência de runa; Comprado/Ganho por runa; materiais além do rótulo; capacidade de contêiner; Adventurer's Kit separado.
- Arquétipos de classe, efeitos situacionais: fúria e Harvest Blood do Bloodrager; vínculo em polearm/spear e cajado da personal rune do Runelord; truques inatos e treino em magia da Esoterica.
- Diferenças de paridade conhecidas, cada uma com o motivo: `scripts/rules-data/parity-known.json`.

**Ficha e plataforma**
- 9.1: migrar `customRunes.ts` e `homebrewGear.ts` para o conteúdo da mesa (a Ficha ainda não lê caseiro do banco além do talento).
- 10.4: páginas de regra seguem vindo da AON (os livros legados entraram no catálogo na 9.20).
- 10.2: aposentar consertos do `normalizeBuild` só quando nenhum preset de `public/characters/` depender deles (o upload do Pathbuilder saiu).
- 3.10: nomes de conteúdo traduzidos (ancestralidades, classes); dependem do pipeline de descrições.
- 1B.10 (opcional): pré-traduzir um livro pela fila de descrições.
- Cache `translations` consertado (2026-12-07, autorizado pelo usuário): das 16.733 traduções do LLM, 1.860 reprovavam nas conferências da carga (1.423 em metros, 252 com inglês na prosa, 159 iguais ao inglês). O `scripts/repair-translation-cache.mjs` as refez pela fila em disco (Haiku; o Sonnet nas 78 que o Haiku não passou) e regravou 1.833, só as de `source = 'llm'`, com backup das linhas antigas. Sobram 27, quase todas listas de nomes próprios iguais nas duas línguas. Para a sujeira não voltar, o servidor só grava no cache o trecho que passa nas mesmas conferências (`7f84e79`, `8c17ca3`), e o metadado de magia que o glossário `translateMetadata` deixava misturado vai ao tradutor no lote da prosa (`ca43d34`).

**Sob pedido de uma mesa (D8) ou com impacto fora do Criador**
- 9.2 Dual Class; 9.11 Gradual Boosts e Stamina (Stamina mexe no dano da Ficha, da Iniciativa e do Mapa).
- 9.4 Proficiency Without Level e 9.5 Eidolon e construto do Inventor: a Ficha precisa saber da variante e do companheiro.

## Painéis de magias e rituais

- `0e1e2a7e` associa o seletor aos painéis do catálogo por nome e tipo, separando magias de rituais.

## Retratos de itens

- `c27591d8` usa o [catálogo compartilhado](../ITENS-ILUSTRADOS.md) de `b01cd794` nos kits, escolhas de equipamento, runas e detalhes. A Ficha usa a mesma referência em `d6513eeb`.

- `0d21290c` completa os retratos de armas no resumo e na escolha da divindade. O [relatório por lote](../ITENS-ILUSTRADOS.md) de `ed79980e` cobre 9.971 IDs (100,00%).
