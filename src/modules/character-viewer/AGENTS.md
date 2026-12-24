# Ficha Virtual (`/ficha-virtual`, `src/modules/character-viewer/`)

Visualizador interativo da ficha do Pathbuilder: abas no desktop, seletor abaixo de `sm` e acordeão no painel do mapa. Seções em
`sections/*` (Overview, Combat, Skills, Feats, Specials, Spells, Pets, Inventory, Notes); as vazias somem. Helpers em
`helpers.ts`. Estado da mesa: `src/services/AGENTS.md`. Publicação no servidor: `api/AGENTS.md`.

**Princípio da ficha**: o JSON do Pathbuilder **nunca é editado à mão nem regravado**. O que ele não exporta ou exporta errado
é corrigido no `normalizeBuild` ou num **catálogo por nome** (de personagem, arma, item, talento), para sobreviver a todo
export novo. Regra se confere na AON; o que não fecha vira aviso.

## Controles de rolagem

- Use `StrikeEffect` em todas as classes para opções de golpe, teste e magia. Passe `kind`, `title`, `active` e `onToggle` para que o selo, a marca de seleção e o estado acessível acompanhem a mesma escolha.
- Use `onAction` para o toque que já executa uma ação, como rolar o d20 do estratagema, porque exibir um sinal de mais ali sugere que o gasto ainda pode ser desfeito.
- Use `StrikeSelect` para listas longas, `CombatChoice` para valores curtos mutuamente exclusivos e mantenha os controles específicos de conjuração e alvos, porque precisam mostrar as alternativas juntas.
- Confira os cartões com texto longo a 320 px, com teclado e movimento reduzido, porque o diálogo é estreito e o estado precisa ficar claro sem animação.

## Regras por assunto

Leia o arquivo do assunto **antes** de editar. O Claude Code os carrega ao abrir um arquivo da área; nas outras ferramentas,
ou editando por script, abra à mão. Regra nova vai no arquivo do assunto, e arquivo de código novo entra no `paths` dele.

| Mexeu em | Leia |
| --- | --- |
| publicar, presets, elenco, guia, anotações, talentos e habilidades em lista | `regras/publicacao.md` |
| totais, condições, d20, dano, crítico, fortuna, iniciativa, Tratar Ferimentos | `regras/rolagens.md` |
| escolher alvo, salvaguarda pedida, dano aplicado em criatura | `regras/alvos.md` |
| ações do turno, custo de magia e atividade, ação variável, Pontos Míticos | `regras/acoes.md` |
| slots, heightening, foco, bastão, psi, rituais, arte de magia | `regras/magias.md` |
| consumíveis, passar item, dinheiro, escudo, relíquias, runas, traços, apelidos | `regras/inventario.md` |
| Fúria, Magus, Patrulheiro, Investigador, Monge, Ladino, Guerreiro, Clérigo, tamanho | `regras/classes.md` |

## Estrutura e desempenho

- Use `useRollerIdentity(build)` nas rolagens da ficha para enviar à mesa a cor escolhida pelo jogador. Guarde a preferência por conta no aparelho e mantenha a cor do personagem como padrão.
- Na página, preserve a posição de cada seção e as buscas da ficha aberta ao trocar de aba. Monte só a seção atual e mantenha os recursos compartilhados montados para preservar os controles do turno.
- Filtre só a apresentação das magias e dos itens para que a busca não altere totais de slots, chaves ou índices de gastos.

- `CharacterSheetView` (usado pela página e pelo painel do mapa) é um invólucro que decide o acesso (`canEditSheet` com o
  `ownerId`) e fornece o contexto (`sheetAccess.ts`) **acima** do corpo (`SheetBody`). A página só cuida de abrir, publicar o preset e restaurar.
- O acordeão monta **só a seção aberta** (`unmountOnExit`). As seções são `memo`: **prop nova numa seção precisa ser estável**
  (`useMemo`, setters), senão o `memo` vira enfeite.
- **Diálogo novo na ficha usa `EmbedDialog`**, não `Dialog`: dentro do painel do mapa os overlays ficam presos ao painel
  (`embedContext.ts`), sem trava de foco.
- **Efeito de classe/condição chega à rolagem por `ConditionModifiers`** (`rage`, `cascade`, `ranger`, `psyche`,
  `meleeDamage`, `reflexShield`), lido por `planStrike` (Golpe) e `buildCheck` (testes). Chip de situação do diálogo é uma
  chave em `extrasOn` (`STRATAGEM_KEY`, `LEAD_KEY`, `FLURRY_KEY`, `KI_KEY`, `DRAGON_STRIKE_KEY`, `CUSTOM_DICE_KEY`).
- Campos da mesa por classe: `rage` `{ active, since, endedAt, granted, titan }`, `magus` `{ cascade, cascadeType, spent,
  summoned }`, `ranger` `{ prey, gravity }`, `rogue` `{ poison, simpleUsed }`, `size` `{ active, used, since }`, `psyche`,
  `energy`, `investigator`. Todos no `FIELD_RE`.
- Faixas fora das abas (afetam a ficha toda): ações do turno, condições, pontos míticos, e as de classe (Fúria, Magus,
  Patrulheiro, Investigador, Monge, Psique, Energia). Cada uma só aparece para quem tem a característica.
- Faixa nova usa `ResourceCard` (emblema, título em Cinzel, botões à direita) e `FeatureRow` dentro de `FeatureGrid` por habilidade,
  com a entrada em `marks`. Recurso ligado = `accent`, que desenha a borda por dentro: `borderWidth` mudaria a altura do cartão.
- Esmalte de emblema sai de `EMBLEM_ENAMEL`, nunca de `MAGUS_COLOR` e afins: no tema escuro eles clareiam e o traço creme some.

## Ficha de outra pessoa = somente leitura (decisão do usuário: ver tudo, não rolar nem gastar)

Três camadas: `useSharedState` não escreve; `RollTrigger` vira texto e o `RollDialog` não monta; o tema aninhado
(`components/ReadOnlyTheme.tsx`) tira o clique de todo `Button`/`IconButton`/`Switch`/`Checkbox` **por estilo** (não por
`disabled`, que muitos botões já passam explícito). Vale nos portais.
- **Botão novo nasce travado.** Botão de VER leva `{...VIEW_OK}` (`data-view`: Trocar ficha, Atualizar, fechar/compartilhar
  descrição, Carregar todas, Corrigir tradução).
- `ButtonBase` escapa do tema: pips (`SlotPips`, `ActionsBar`) e envio de imagem (`TokenAvatar`, `CompanionsCard`, `ItemArt`)
  leem `useSheetReadOnly()` à mão — o envio subiria ao Storage antes de a mesa recusar.

## Correções do export do Pathbuilder (`normalizeBuild`, `src/pathbuilder/types.ts`)

Rodam no `parseCharacterJson` **e** no restore da sessão.
- `normalizeSpellCasters`: grimório (magus, mago) chega com o dia em `prepared` e `spells` vazio → copia para `spells`. O
  `perDay` do Magus traz slots que a classe não tem: na preparada, o slot é a cópia preparada.
- `fixWeaponExports` (`WEAPON_EXPORT_FIXES`): a Zarroc Sheilvean do Nathaniel vem 1 abaixo; corrige **só se o número exportado
  for exatamente 1 abaixo da conta** (reexport certo não soma de novo).
- `dropSizeSpecials`: tira os seis tamanhos de `specials` ("Medium" é a classe Medium na AON).
- **Nomes de característica: pergunte só por `hasSpecial(build, 'Nome')`** (`src/pathbuilder/specials.ts`), nunca com
  `specials.some(…)`: o Criador publica o nome da AON (`Giant`, `Precision`, `Debilitating Strikes`), o Pathbuilder usava
  outro, e a comparação à mão desliga o recurso em silêncio. Nome novo que difere entre as origens, ou que vem dentro de
  outro (Pursue a Lead, do On the Case), entra em `ALIASES`, com a classe quando o nome é curto. Depois rode o
  `check-published-sheets`, que confere cada nome contra o catálogo.
- O Fighter tem especialização crítica em toda arma em que é mestre (Player Core pg. 136): sai do rank do ataque, porque a
  ficha do Criador não traz o grupo escolhido. As magias estudiosas do Magus saem do nível e do estudo híbrido (`magus.ts`).
- `fixFocusPool`: pool = número de magias de foco, até 3 (truque de foco não conta). **Só reduz**; não toca no Psíquico.
- `addItemResistances`: resistência de item vestido (Arachnid Harness: poison 2) em `build.resistances`.
- O JSON do Nathaniel foi editado à mão: *Ring of Wizardry (Type I)* no lugar do Winder's Ring, +1 de Arcanismo em `mods`; os
  dois slots de 1º do anel não estão em `perDay`. Confira o anel antes de sobrescrever com export novo.

## Ficha vinda do Criador de Personagem

- Ficha aplicada pelo Criador traz `build.covil` (`buildId`, avisos, ids, desarmados); a Ficha ignora o que não lê, porque o núcleo é o mesmo `BuildInfo` do Pathbuilder e os presets antigos continuam valendo.
- Mostre "Editar no Criador" só quando houver `covil.buildId`, para o dono ou o GM e fora do painel do mapa, porque editar é do dono e a ficha sem build não tem o que abrir.
- Calcule a CD de classe pelo `covil.classDcAttribute` quando houver (Spellshot: Inteligência) e pelo `keyability` só sem ele, porque o formato do Pathbuilder só tem um atributo-chave.
- Leia os desarmados da ficha do Criador de `covil.unarmed` (o motor já calculou) e caia no catálogo do `unarmed.ts` só sem ele, porque os presets do Pathbuilder não exportam desarmado nenhum.
- Resolva talentos caseiros por ID na mesa atual e use a mesma identificação ao preparar as descrições, porque um talento oficial pode ter o mesmo nome.

## Favoritos da ficha

- Guarde favoritos em `SheetFavorites` por mesa, conta e personagem no aparelho. Filtre somente as linhas exibidas no mapa para preservar índices de conjuradores, totais de espaços e custos das ações.
- Trate as magias de rank do bloco espontâneo de aparições do Animist como assinaturas até a vaga de Supreme Incarnation e preserve a reserva de foco da classe, porque o Pathbuilder pode omitir assinaturas e os Pontos de Foco sobem no 7º e 15º níveis (War of Immortals pg. 10–12).

## Retratos do equipamento

Use `ItemPortrait` com o nome canônico e a base do item renomeado. Compartilhe o `ItemArtContext` da ficha para a imagem enviada pelo jogador prevalecer em todos os painéis sem duplicar assinaturas.
Arma ou armadura de relíquia: `name` é o nome da relíquia (`relicNameOfWeapon`, `relicOfArmor`, `ItemRow.art`) e `base`, o item comum. Só com o nome técnico a imagem é a da arma comum. Ordem: a enviada para a relíquia, a enviada para o item, a arte da relíquia, a do item.
