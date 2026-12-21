# Auditoria do Criador para as classes das duas mesas

Esta auditoria responde se o Criador monta, sobe de nível e edita, pela regra do PF2e, os personagens das classes em
jogo. O escopo são as 9 classes das fichas publicadas e os arquétipos delas.

| Mesa | Personagem | Classe | Nível | Arquétipo |
| --- | --- | --- | --- | --- |
| Casa do Gordo | Brukuthur | Barbarian | 10 | Fighter |
| Casa do Gordo | Ceros | Ranger | 10 | Druid |
| Casa do Gordo | Eldarion | Rogue | 10 | Swashbuckler |
| Casa do Gordo | Ghan Buri | Fighter | 11 | Bastion |
| Casa do Gordo | Nathaniel | Magus | 10 | Wizard |
| Casa do Gordo | Thalos | Psychic | 10 (rascunho no 11º) | Chronoskimmer |
| Arton 1515 | Loki | Magus | 7 | Psychic |
| Arton 1515 | Miranda | Investigator | 7 | Inventor |
| Arton 1515 | Hearts Folly | Monk | 7 | Student of Perfection |
| Arton 1515 | Woyd | Cleric | 7 | nenhum |

## Método

Os rascunhos reais (`character_builds`) foram compilados contra o catálogo publicado (2026.12.7), só para leitura.
Depois, sem os ajustes "(da Ficha)", o resultado foi comparado com a ficha publicada (`sheets`). Cada diferença foi
levada até a causa no importador ou no motor, pelo export do Pathbuilder de `public/characters/`.

**Resultado geral.** Quase toda ficha tem perícias ou proficiência de conjuração um ou dois graus abaixo da publicada.
A diferença fica coberta por ajustes "(da Ficha)" com o motivo "o Criador ainda não calcula isto sozinho". Esses ajustes
congelam o número: ao subir de nível, a perícia não acompanha a progressão.

## Achados

### 1. Additional Lore não sobe sozinho

[Additional Lore, Player Core pg. 252](https://2e.aonprd.com/Feats.aspx?ID=5114): treina um Lore e dá "an additional
skill increase" para ele no 3º, 7º e 15º. O talento pode ser escolhido mais de uma vez.

O motor não pergunta qual Lore o talento treina e não dá os aumentos próprios. Além disso, acusa `DUPLICATE_FEAT` na
segunda escolha. O importador gasta os aumentos da classe nesses Lores, e as perícias de verdade ficam abaixo da ficha.
Afeta Ceros (duas vezes: Elfos e Academia, mestre no 10º), Miranda e Hearts Folly. Só existia o caso especial do Warfare
Lore do War Mage.

### 2. Treinos da origem e da classe que o importador não traz

- A divindade do Cleric ([Cleric, Player Core](https://2e.aonprd.com/Classes.aspx?ID=33)) treina a perícia divina. Sem
  ela (`class-deity` pendente no Woyd), o importador treina a perícia com o aumento do 3º.
- O Lore do antecedente legado (Scholar do Nathaniel) também acaba treinado por um aumento da classe.
- Algumas escolhas de ChoiceSet ficam sem valor: `specialtyCrafting`, `druidicOrder`, `ancestralParagon`,
  `basicWilding`, `basicBreakthrough`, `consciousMind` e `arcaneSchool`.

### 3. Proficiência de escolha

[Canny Acumen, Player Core pg. 253](https://2e.aonprd.com/Feats.aspx?ID=5130) deixa o personagem especialista numa
salvaguarda ou em Percepção à escolha, e mestre no 17º. A Fortitude da Miranda fica treinada no motor e especialista na ficha.

### 4. Proficiência de conjuração inata

Quem conjura magia inata fica treinado, no mínimo, em ataque e CD de magia
([Innate Spells, Player Core pg. 298](https://2e.aonprd.com/Rules.aspx?ID=2232)). Esse grau é um só para todas as
magias do personagem; só o atributo muda por fonte ([Spell Attack Rolls, Player Core pg. 403](https://2e.aonprd.com/Rules.aspx?ID=2292)).
Por isso o Pinch Time do Ceros usa o expert do arquétipo de Druida (CD 24), e não o treinado do Pathbuilder (CD 22);
a diferença está no `parity-known.json` e o `check-builder-server` a pula. O retrato deixa `castingArcane`, `castingOccult` e
`castingPrimal` em 0 quando a inata vem de talento: Arcane Sense, Pinch Time, Radiant Circuitry e os talentos do
Student of Perfection. Afeta Brukuthur, Ceros, Miranda, Thalos e Hearts Folly.

### 5. Talentos do catálogo guardados como caseiros

O Pathbuilder corta o prefixo regional do nome: Shory Aeromancer, Saoc Astrology, Farabellus Flip e Kreighton's
Cognitive Crossover chegam sem ele. Outros talentos, como Pinch Time, Ancestral Suspicion, Radiant Circuitry, Advanced
Targeting System, Uncanny Awareness, Perfect Strike, Perfect Ki Adept, Hydra's Bond, Wavetouched Paragon, Devoted
Guardian, Steady Spellcasting e Arcane Propulsion, entraram nos rascunhos antes de o catálogo trazer o legado. Todos
ficaram `custom:` e sem efeito calculado.

### 6. Talento de classe na vaga de arquétipo

Shielded Stride e Reflexive Shield estão na lista do Bastion (`feats/archetype/bastion`). Mesmo assim, a vaga de
arquétipo do Ghan Buri os recusa ("não é arquétipo livre").

### 7. Pré-requisitos e tetos

Eldarion (Shadow Mark, Swift Sneak, Foil Senses), Ghan Buri (Impeccable Crafting, `SKILL_RANK_CAP` no 11º), Brukuthur e
Nathaniel (Magical Crafting) e Loki (Pickpocket) falham pré-requisitos de perícia. A conferência acontece depois de 1 e 2,
porque é consequência dos graus errados.

### 8. Magias

- O grimório do Magus não chega na importação (Nathaniel e Loki: `spells:class:book:*` e `SPELL_NOT_KNOWN`).
- O Loki tem seis preparações para cinco vagas.
- O Thalos tem as assinaturas do Psychic pendentes.
- O Nathaniel tem os espaços de rank 1 a 3 pendentes.
- Os pontos de foco legados do Loki e do Thalos ficam abaixo da ficha.

### 9. Origem

- Os atributos do Dromaar e a CA e o arco do Hearts Folly estão errados.
- O tamanho do Fleshwarp do Loki está pendente.
- O Brukuthur tem herança, treinos do 1º e `FLAW_TWICE` pendentes.
- O Nathaniel tem uma escolha órfã: Robust Health no 11º.

### 10. Idiomas

O aviso `LANGUAGE_TOO_MANY` aparece em quase todo o elenco. Falta conferir se Multilingual e os idiomas dados por talento
e por herança entram na conta.

## Estado

| Achado | Correção | Commit |
| --- | --- | --- |
| 1 | Additional Lore pergunta o Lore, sobe sozinho no 3º, 7º e 15º (também quando escolhido depois desses níveis) e pode repetir | `becbf55`, `ed96154` |
| 2 | Divindade do Cleric e divindade da mesa (perícia e arma informadas); perícia das ordens druídicas; escolhas filhas do export; perícia à escolha do antecedente (Scholar) e Skilled Human; escolhas com flag em camelCase não são mais apagadas ao salvar | `ed96154`, `e528731`, `99d05b9`, `308ca4f` |
| 3 | Canny Acumen aplica a escolha | `becbf55` |
| 4 | Conjuração inata no grau da tradição; tradição do foco do Monk; reserva de foco do Psychic | `fece997` |
| 5 | Talento caseiro religado ao catálogo na compilação; nomes cortados pelo Pathbuilder; troca de treino das dedicações | `e528731`, `ed96154` |
| 6 | Vaga de arquétipo aceita o talento de classe listado pelo arquétipo (Bastion) | `fcdd030` |
| 7 | Consequência de 1 e 2: os pré-requisitos passam nos rascunhos reparados | — |
| 8 | Grimório da importação; foco do Psychic. Assinaturas do Thalos e espaços do Nathaniel são escolhas que o Pathbuilder não exporta (pendência legítima) | `acfee6c`, `fece997` |
| 9 | Herança versátil (Aiuvarin, Dromaar) e Adopted Ancestry dão os talentos e traços da ancestralidade; tamanho do Fleshwarp é escolha não exportada | `e528731` |
| 10 | Idiomas do humano, do Multilingual e da Druid Dedication | `acfee6c` |
| — | Subclasse do Remaster quando o legado tem o mesmo nome (Empiricism) | `c257344` |
| — | Fonte divina com divindade da mesa não fica órfã ao subir de nível | `dfe9ada` |
| — | Reparo dos rascunhos em produção | `d7f6bf1`, `f283227` |

## Reparo dos rascunhos

`scripts/repair-cast-builds.mjs` (simulação por padrão, `--apply` grava) refez os 10 rascunhos sem republicar as fichas,
com backup de cada um em `backups/`, fora do git. Parte do rascunho e preserva inventário, magias, detalhes, histórico,
as escolhas acima do nível da ficha e as perícias que o jogador já mexeu (Nathaniel). Religa talento e origem caseiros
ao catálogo, refaz a distribuição de perícias com o importador atual (para a ficha republicada pelo Criador antigo, a
partir da última versão do Pathbuilder, que ainda tem as escolhas filhas), acrescenta as escolhas novas e tira os ajustes
"(da Ficha)" que o motor já calcula. Recusa o reparo que baixaria algum número. Depois do reparo, os 10 sobem até o 20º
e voltam sem órfã, erro ou pré-requisito novo falhando.

As 10 fichas foram aplicadas na mesa depois do reparo. O Thalos subiu ao 11º com as escolhas feitas pela regra do
Psychic (Dark Archive Remastered): Toughness no talento geral, Sociedade no aumento de perícia, Cast into Time no
repertório de rank 6 (a Frozen Fog vem da Oscillating Wave) e, como assinaturas, as magias de dano da mente consciente
mais Cast into Time. O jogador pode trocar qualquer uma no Criador.

## Pendências zeradas

Erros achados ao zerar as pendências: o Comum da ancestralidade guardado entre os escolhidos contava como idioma a mais
(`140a877`); o tamanho à escolha do Fleshwarp não era importado (`e97ad0e`); o script de reparo tirava o nível do primeiro
número da chave e descartava escolhas com id (`6eaf728`; agora só formatos de vaga conhecidos, e chave desconhecida para o
script). O resto eram escolhas que o Pathbuilder não registra, feitas pela regra:

| Personagem | Escolha |
| --- | --- |
| Brukuthur | herança Artisan Android ligada ao catálogo; flaw de Carisma repetido tirado; Specialty Crafting: Blacksmithing; idiomas Draconic e Dwarven |
| Ghan Buri | Specialty Crafting: Blacksmithing; aumento do 11º em Intimidação (Ofício lendário só no 15º, Player Core pg. 92) |
| Hearts Folly | magias de foco do export; Specialty Crafting: Woodworking; um idioma (Orcish), o que a regra dá |
| Miranda | idiomas Draconic, Dwarven, Elven, Gnomish e Halfling |
| Woyd | os 5 idiomas comuns; os 3 incomuns sem acesso saíram |
| Loki | tamanho Medium; Figment fora (6 truques preparados para 5 espaços); grimório completo (8 truques, 17 magias) |
| Nathaniel | Scholar: Arcanismo; Sociedade no lugar do Arcanismo repetido da Wizard Dedication; Acrobacia no treino livre do Arcanismo repetido no 1º; grimório completo (8 truques, 25 magias) e espaços de rank 1, 2, 3 e 6 preparados |

Todos sobem até o 20º sem órfã e foram reaplicados na mesa.

## Decisões do GM

- Arco longo do Hearts Folly com potência +1, para comportar a Astral (GM Core pg. 224–225).
- Itens incomuns e raros já em jogo (Loki, Woyd, Miranda e Hearts Folly, incluindo o Hydra's Bond) aprovados como
  exceção de cada ficha nas regras da Arton 1515.

O elenco das duas mesas está sem pendência e sem aviso.

## O que fica

O Criador substitui o Pathbuilder por inteiro (decisão do usuário): todo personagem passa a ser feito e atualizado na
plataforma, e o Pathbuilder não volta. A referência de correção é só a AON; a ficha do Pathbuilder deixa de ser gabarito.
Não existe mais importador: todo personagem do elenco já é um build do Criador.

- **Ajustes "(da Ficha)"**: zerados no passo 3 da próxima sessão (abaixo).
- **`scripts/rules-data/parity-known.json`**: as diferenças com o Pathbuilder (conjuração inata do Ceros e do Thalos,
  foco legado do Loki, Magus sem Studious Spells) já seguem a AON; o arquivo passa a ser só teste de regressão do retrato.
- **Talento de arquétipo caseiro dentro do app**: a lista de um arquétipo só carrega quando a dedicação já está ligada
  ao catálogo, então uma dedicação caseira não se religa sozinha na compilação; o reparo resolveu os rascunhos atuais.
- **Escolhas feitas pela regra no lugar dos jogadores** (idiomas, Specialty Crafting, grimórios do Loki e do Nathaniel):
  válidas, mas cada jogador confere as suas.

## Próxima sessão: o resto das classes, sem Pathbuilder

Objetivo: qualquer personagem de qualquer classe do catálogo nasce, sobe do 1º ao 20º e é editado só no Criador, de
acordo com a AON, sem depender de import.

0. **Remover a entrada do Pathbuilder.** Feito (`02e17f8`, `27aeceb`, `581960e`, `c5ca3df`); os casos de teste do elenco
   são os `BuildState` de `scripts/rules-data/cast-states.json`. O elenco inteiro já é build do Criador; nada mais entra por arquivo do
   Pathbuilder. Tirar:
   - a interface: `ImportFromSheet.tsx` e o bloco "Fichas já na mesa (enviadas do Pathbuilder)" de `CharactersPage.tsx`;
     o botão "Trazer uma ficha do Pathbuilder" de `UploadCard.tsx` (Ficha Virtual); a menção ao JSON do Pathbuilder no
     `AddCombatantDialog.tsx` (Iniciativa); a palavra-chave `pathbuilder` da busca em `navigation.tsx`;
   - o motor: `engine/import.ts`, `engine/importCatalog.ts` e o que só eles usam; regerar `builder-engine.gen.js`;
   - os scripts: `repair-cast-builds.mjs` (cumpriu o papel) e as partes de `check-builder*.mjs` e
     `build-rules-fixture.mjs` que montam o caso a partir de JSON do Pathbuilder. Reescrever esses casos como
     `BuildState` feito à mão, sem perder conferência (o total do `check-builder` não pode cair sem motivo escrito);
   - ficam: `src/pathbuilder/` (é o formato `BuildInfo` que a Ficha, a Iniciativa e o servidor leem, e o nome da pasta é
     histórico), as fichas publicadas e os presets de `public/characters/`, que a Ficha ainda lê;
   - documentação: `ANALISE-PATHBUILDER.md` vira histórico; regras dos `AGENTS.md` que citam import ou upload do
     Pathbuilder são reescritas.
1. **Personagens de teste feitos do zero no Criador** (mesa `arton-1515`, slugs `teste-*`, apagados no fim), um por
   classe fora do elenco, com o arquétipo e as subclasses mais comuns. Nada de importar ficha do Pathbuilder. Feito
   (`ffcf3fa`, `a8e4b7a`, `3a92b8b`): `node --env-file=.env scripts/check-builder-classes.mjs --doc`, resultado em
   [CLASSES-DO-ZERO.md](CLASSES-DO-ZERO.md). Achados levados ao passo 2:
   - ChoiceSet de magia ou arma (`choices.itemType` `spell`/`weapon`) vira escolha de talento: Diverse Mystery (Oracle,
     uma magia de foco de oracle de rank ≤ 3) e a arma concedida do Barrow's Edge (Exemplar).
   - ChoiceSet com `predicate` é pedido sempre: a arma concedida do Barrow's Edge só existe com a origem "granted".
   - Opções de subclasse aparecem repetidas no seletor sem edição escolhida (Way of the Drifter, inovações do Inventor,
     eidolons): conferir `pickerEditions` com as duas edições do mesmo nome.
2. **Conferir cada classe contra a página dela na AON**: características por nível, vagas de talento, graduações de
   perícia, defesas e armas, espaços de magia, foco, subclasse e escolhas internas. Rodar
   `node --env-file=.env scripts/check-builder-walk.mjs --class <X> --all-branches` e levar cada erro para este documento
   com caso no `check-builder`. Feito: a matriz contra a tabela de avanço da AON
   (29 classes, 203 ramos, 0 divergência), o passeio de todos os ramos (210, 0 problema) e as 20 classes do zero (0
   pendência). Corrigido, cada um com caso no `check-builder`:
   - treino de perícia do estilo do Swashbuckler e da linhagem do Sorcerer, que o predicado do Foundry escondia, e o
     Stylish Tricks sem a perícia do estilo (`a8e4b7a`);
   - ChoiceSet de magia ou arma (Diverse Mystery, ikon concedido do Exemplar, implemento Weapon/Shield do Thaumaturge)
     vira aviso em vez de seletor de talento, e o ChoiceSet com predicado de outra escolha espera por ela (`ec86d09`);
   - seletor sem o legado que tem Remaster homônimo (ways e inovações do Gunslinger e do Inventor, eidolons, estudos
     híbridos, kits) nem a reimpressão Remaster repetida (Time, The Unseen Broker) (`25cf419`);
   - Animist sem o aviso de conjuração mista, que o motor já calcula (`8064c0e`).
   Ficam como aviso, por decisão de desenho: os efeitos situacionais das subclasses (a matriz os marca como pendentes).
   Vão para o passo 4: as bombas do Alchemist (o catálogo não as traz como arma, então não há golpe; a graduação acompanha
   a das armas simples, Player Core 2 pg. 56) e as magias variáveis das linhagens Elemental e Genie do Sorcerer (5.4).
3. **Zerar os ajustes "(da Ficha)" do elenco** (lista acima), cada um com a regra da AON ou com a decisão do GM. Feito: nenhum
   build do elenco tem ajuste. O motor passou a ler a proficiência de arma nomeada (`bbb9c3c`), e os rascunhos foram
   corrigidos com backup em `backups/ajustes-da-ficha-*.json`:
   - **Woyd, Rapier**: o motor já dá a arma favorecida da divindade da mesa (Cleric, Player Core pg. 112). Ajuste tirado.
   - **Miranda, Fortitude**: o motor já dá a especialista (Canny Acumen, achado 3). Ajuste tirado.
   - **Hearts Folly, Longbow**: Monastic Archer Stance (Player Core 2 pg. 118) treina longbow e shortbow e sobe com o
     Expert Strikes; o motor agora calcula. **Conjuração primal**: sem nenhuma magia primal, não há proficiência de
     conjuração primal (resto do Pathbuilder); sai.
   - **Nathaniel, Arcanismo e Ofício mestres**: a ficha do 10º mostra os dois mestres e Sobrevivência e Furtividade só
     treinadas, e o importador tinha posto os aumentos do 3º e do 5º nelas. Refeito pela ficha: aumentos do 3º ao 9º em
     Ofício, Arcanismo, Arcanismo e Ofício (o Magical Crafting do 4º pede Ofício especialista), Sobrevivência no treino
     livre do 1º e Furtividade no treino da INT do 5º, no lugar de Acrobacia e Medicina, que eram escolhas do reparo e não
     do jogador. Build reaplicado na mesa, a pedido do usuário; a ficha publicada já tem essas perícias.
   - **Loki, Roubo**: o "Reincarnation Feat" caseiro é o Weight of Experience (Season of Ghosts pg. 319, raro, fora do
     catálogo): treinado numa perícia à escolha. Virou um aumento extra no 1º em Roubo, que acompanha a progressão no
     lugar do rank congelado.
4. **Lacunas de recurso**: comparar a seção 16 e as telas de [ANALISE-PATHBUILDER.md](ANALISE-PATHBUILDER.md) com o
   Criador e listar o que o Pathbuilder fazia e o Criador ainda não faz (criação do zero, armas e armaduras com runas e
   materiais, equipamento e dinheiro, companheiros, condições). O que faltar entra no plano antes de dar a troca por
   completa. Feito; o quadro está em [Lacunas de recurso](#lacunas-de-recurso-passo-4), e o que falta virou o passo 6.
5. **Fechar o fluxo de subida de nível na interface** em celular (320 px): subir, preencher as pendências do nível,
   voltar um nível, trocar um talento antigo e aplicar na mesa. Feito pelo `scripts/check-builder-ui.mjs`, que faz o
   caminho inteiro pela tela a 320 px no Brave headless, com um Fighter de teste na `arton-1515` (31 verificações,
   nenhuma rolagem lateral, nenhum resíduo). Achados, já consertados:
   - No último nível, o assistente de evolução dizia "Próximo nível" e levava ao resumo: agora diz "Ver resumo".
   - Ao reduzir nível, as escolhas guardadas apareciam pela chave interna (`class-feat-2`): agora aparecem pelo slot e
     pelo nome do talento.
   - A vaga de arquétipo livre aceitava sem aviso um talento de classe que um arquétipo lista (Assisting Shot, do
     Archer) mesmo sem a dedicação daquele arquétipo. Pela regra (Player Core pg. 215) ele só conta como talento de
     arquétipo com a dedicação, e agora o motor avisa (`ARCHETYPE_NO_DEDICATION`). Nenhum personagem das mesas tem o aviso.
6. **Fechar as lacunas de recurso** (abaixo), na ordem da tabela: bombas como golpe, itens e magias concedidos por
   escolha, talentos fora do catálogo, arquétipos de classe, magias variáveis de linhagem e, só se uma mesa pedir, as
   variantes.

## Lacunas de recurso (passo 4)

Cada tela de [ANALISE-PATHBUILDER.md](ANALISE-PATHBUILDER.md) foi conferida contra o Criador de hoje. Já cobertos:
criação do zero em todas as classes do catálogo (passo 1), atributos com override, perícias e Lores, seletor com motivo da
inelegibilidade, escolhas aninhadas, armas e armaduras com runas fundamentais e de propriedade, materiais, overrides, dano
extra e traços adicionais, escudo, contêineres, investidos, fórmulas, carga, dinheiro com comprar e dar, magias
(preparado, espontâneo, inato, foco, rituais, espaços extras), companheiro animal, familiar, eidolon e construto,
divindade, conteúdo da mesa (talento, item, antecedente, herança, magia, runa), conversão para o Remaster, navegador do
catálogo, JSON para baixar e os ajustes manuais com motivo. Condições e buffs temporários ficam na Ficha, como o
Pathbuilder já fazia fora do personagem. Os dez itens da seção 16 estão resolvidos no export do Criador.

Falta:

| Lacuna | Hoje | Regra | Plano |
| --- | --- | --- | --- |
| Bombas alquímicas como golpe | **feito** (`9283b05`, `bcae98f`, `177d0fb`, `711dae4`, `d4c3d42`): a bomba do inventário e o frasco versátil viram golpe da arma Alchemical Bomb, com dano, persistente e bônus de item da versão; o Alchemist é treinado, expert e mestre pelas regras `weapon-base-alchemical-bomb`. O respingo sai como aviso informativo (a Ficha não o soma), e os efeitos dos campos de pesquisa e das aditivas sobre o frasco seguem fora | Alchemist treinado em bombas, expert e mestre com Alchemical Weapon Expertise e Mastery, junto das simples (Player Core 2 pg. 56) | — |
| Item concedido por escolha | **feito**: a origem (item novo ou um que já tenho) e a arma ou o escudo pelo filtro do ChoiceSet; o seletor grava o item no inventário como ganho | ikons de arma e escudo do Exemplar (War of Immortals pg. 28: "a special item provided or created by your divinity"), Verdant Weapon e os implementos Weapon e Shield do Thaumaturge ("You begin play with a mundane item of that type", First Implement, Dark Archive Remastered pg. 31; a leitura anterior, de que o implemento era uma arma já possuída, estava errada) | a familiaridade pela arma escolhida (Surki Weapon Familiarity, Howl of the Wild pg. 50; Student of Archery, Spore War Player's Guide pg. 14) também está feita: a arma é nomeada, sem ir para o inventário |
| Magia concedida por escolha de talento | **feito** | Born of Elements, Arcane Tattoos, Dragon Spit, Merge with the Source e Hag Magic (inatas pela lista do Foundry e pelo texto da AON); Diverse Mystery (revelação inicial ou avançada de outro mistério, Player Core 2 pg. 143) e Parallel Breakthrough (truque único de outra mente, Dark Archive Remastered pg. 25) como foco; Makari, Fiendish, Celestial e Methodical Magic já vinham do texto | o truque comum com amp do Parallel Breakthrough fica como aviso, para anotar no repertório |
| Talentos de traço Universal Ancestry fora das listas | **feito**: o traço serve à vaga de ancestralidade ("available to all ancestries", Traits.aspx?ID=467) e o Criador carrega `feats/other`, onde o catálogo publica os 55 talentos com esse traço | Weight of Experience (Season of Ghosts pg. 319) e os demais reencarnados (pg. 318), Soul Siblings | o Loki ainda usa o aumento extra em Roubo do passo 3; trocar pelo talento é decisão da mesa |
| Arquétipos de classe | **feito**: Bloodrager, War Mage, Palatine Detective, Runelord, Avenger (racket: 3 + INT perícias, sem Surprise Attack, divindade, média e arma favorecida acompanhando), Vindicator (Religião por Natureza, divindade, arma favorecida, warden divina), Battle Harbinger (creeds, espaços próprios, battle font, sem Resolute Faith e Miraculous Spell), Spellshot (CD de classe por INT) Munitions Master (Inventive Expertise no 7º, Mastery no 15º, números do light mortar em aviso) Warrior of Legend (sem pesada nem Shield Block, Acrobatics e Athletics, Diehard, fraqueza amaldiçoada, lanças e hastes) e Seneschal (manifest will e uma magia livre no familiar no lugar da lição do patrono) | ficam com o aviso na dedicação, por decisão: Elementalist (Secrets of Magic e Rage of Elements; troca a lista de magias pela elemental, Archetypes.aspx?ID=207), Flexible Spellcaster (coleção de magias e tabela própria de espaços, Secrets of Magic pg. 220, Archetypes.aspx?ID=99) e Wellspring Mage (um espaço a menos por rank e espaços temporários por teste, Archetypes.aspx?ID=104), sem mesa que os use e sem forma na Ficha | **feito** para os arquétipos de classe do Remaster. De passagem: o atributo-chave do racket (Ruffian, Scoundrel, Mastermind, Eldritch Trickster) não era oferecido |
| Magias variáveis de linhagem | **feito**: `BLOODLINE_VARIABLE` concede os dons pela escolha da linhagem; o elemento, que vinha sem opção, agora oferece os seis | Elemental (Player Core 2 pg. 151, truque, 1º, 3º e 6º pelo elemento) e Genie (Advanced Player's Guide pg. 138, legado, 2º, 5º e 8º pelo gênio, nas versões do Remaster) | — |
| Variantes PwL, Dual Class, Gradual Boosts | a mesa pode ligar, o motor avisa que não calcula | GM Core pg. 85; Gamemastery Guide pp. 182 e 192 | só sob pedido de uma mesa (9.2, 9.4, 9.11) |
