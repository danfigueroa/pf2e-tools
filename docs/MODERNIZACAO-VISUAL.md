# Dice Lair · modernização visual das telas restantes

Levantamento de 2026-12-15. Lista o que ainda não recebeu o visual ilustrado da Ficha Virtual, do Criador de Personagem,
da Iniciativa, da Wiki, do Diário de Campanha e das telas de bastidor, e como continuar. Atualize a coluna de situação a cada
entrega, com os hashes dos commits, e registre o andamento em `docs/HISTORICO.md` (regra de push do `AGENTS.md`).

## O padrão a seguir

O pedido do usuário, válido para todas as telas: seguir o mesmo padrão artístico e de UX/UI da Ficha Virtual, do Criador
e da Iniciativa, preservar a identidade do Dice Lair (verde, pergaminho, latão, Cinzel, Source Sans 3), priorizar
ilustrações, elementos visuais, animações e interações intuitivas, **eliminar a aparência de planilha de todas as telas,
abas e modais**, e sugerir melhorias de UX quando houver oportunidade. Antes de commitar, mostrar no localhost para
aprovação.

Peças já prontas (reutilize antes de criar outra):

| Peça | Onde | Para quê |
| --- | --- | --- |
| `CampaignCover`, `CampaignDialogTitle` | `src/components/CampaignCover.tsx` | Capa escura com gravura e título de diálogo da Wiki e do Diário |
| `Engraving`, `EngravedDialogTitle` | `src/components/CampaignCover.tsx` | Gravura ao fundo e título de diálogo para **qualquer** imagem |
| `BackstageHeader`, `Hero`, `Ledger`, `Panel`, `Row accent`, `Figure`, `Plate`, `ArtChoice`, `BackstageDialogTitle` | `src/components/Backstage.tsx` | Cabeçalho com medalhão, faixa gravada, seção em cartão com placa, linha com faixa de situação, número em ladrilho, escolha em cartões ilustrados |
| `PageThumb`, `KindTile` | `src/modules/wiki/components/KindIcon.tsx` | Miniatura com a gravura do tipo quando falta imagem |
| `EncounterArt`, `RecruitArt` | `src/modules/initiative-tracker/components/` | Ilustração desenhada em SVG no código (alternativa às gravuras) |
| `BookTitle`, `BuilderSkin` | `src/modules/character-builder/` | Títulos de capítulo do Criador |
| Gravuras | `src/assets/wiki/*.webp` (placas quadradas, ~30–50 KB), `src/assets/campaign-*.webp` (faixas, ~230 KB) | Traço dourado sobre verde-escuro. Gravura nova segue o mesmo estilo e o mesmo peso |
| Primitivas de movimento | `src/motion/` | Animações, sempre com `prefers-reduced-motion` |

Traços do visual, como aplicados até aqui:

- **Topo da tela:** capa escura gravada (`CampaignCover` ou `Hero`) com a ação principal da tela. Uma por página.
- **Seções:** cartões de pergaminho com cabeçalho escuro e placa gravada (`Ledger`), no lugar de `Paper` empilhados
  iguais ou de seção solta com filete.
- **Listas:** a situação de cada linha vai numa faixa colorida à esquerda (`Row accent`) e cada linha tem rosto
  (iniciais, retrato, gravura do tipo), no lugar de pontinho colorido e linha de tabela.
- **Abas:** com ícone em cima, sobre um trilho de pergaminho, com a selecionada em verde cheio (`SessionView.tsx` do
  Diário).
- **Diálogos:** título gravado (`EngravedDialogTitle`/`BackstageDialogTitle`). Escolha entre poucas opções em cartões
  ilustrados (`ArtChoice`), no lugar de `ToggleButton`.
- **Estados vazios:** gravura do tipo (`PageThumb cover`) no lugar de "Sem imagem".

Regras que valem em toda entrega (detalhe no `AGENTS.md` da raiz e no de cada área):

- Leia o `AGENTS.md` da área antes de editar.
- Cor só de `palette.ts`, em hex de 6 dígitos. Texto sobre a moldura verde é `chrome.*`/`onFrame.*`.
- Todo texto de tela passa por `tr('pt', 'en')`.
- Toda imagem passa pelo `useImageUrl`.
- Módulo pesado não entra no bundle principal: confira os chunks do `npm run build`.
- Teste em 320 px (exceto o Mapa, que é só desktop) e no desktop, nos dois temas e nos dois idiomas.
- Rode `npm run build`, `npm run lint` e o script de teste da área.
- Commits pequenos, em português, sem coautor.
- Mudou o visual de uma tela que tem cena na vitrine: revise a cena (`src/modules/account/onboarding/scenes/`).

## Situação por módulo

| Módulo / tela | Situação | O que falta |
| --- | --- | --- |
| Ficha Virtual (`/ficha-virtual`) | Atualizada; diálogos pendentes | 17 arquivos ainda com `DialogTitle` simples (lista abaixo) |
| Criador de Personagem (`/personagens`) | Atualizado; diálogos pendentes | 8 arquivos com `DialogTitle` simples |
| Iniciativa (`/iniciativa`) | Atualizada; diálogos pendentes | 8 diálogos com `DialogTitle` simples |
| Wiki da Mesa (`/wiki`) | Atualizada | Cena da vitrine desatualizada |
| Diário de Campanha (`/diario-campanha`) | Atualizado | Cena da vitrine desatualizada |
| Membros, Configurações, Painel da plataforma, Base de regras | Atualizadas | Melhorias de UX anotadas abaixo |
| Início (`/`) | Atualizada (aprovada em `docs/PLANO-UX.md`) | — |
| Tela de entrada e vitrine | Atualizada | Cenas da Wiki e do Diário (ver acima) |
| Troféus (`/trofeus`) | Animação nova; resto pendente | Cabeçalho e listas no padrão (ver abaixo) |
| **Estatísticas da Mesa** (`/historico`) | Atualizada (`645c4d3`, `efdcb74`, `fb499cc`, `077aac7`, `252245d`, `cd8bdf4`, `f73f28d`) | Revisar a cena da vitrine |
| **Mapa de Combate** (`/mapa`) | **Pendente** | Painéis, gaveta de mapas e diálogos |
| **Escalar Monstro** (`/escalar-monstro`) | Atualizado (`a967141`, `63180fc`, `90cc8a7`) | — |
| **Transformações** (`/transformation`) | Atualizada (`e6feff3`, `7ea2fbf`, `3c11c7a`) | — |
| **Créditos** (`/creditos`) | **Pendente** | Tela inteira |
| **Conta: entrar por convite, trocar senha, foto do perfil** | **Pendente** | `JoinPage` e dois diálogos |
| **Navegação** (sidebar, barra do celular, busca ⌘K, notificações) | Marca aprovada; resto pendente | Busca e notificações |

## O que falta, em detalhe

Ordem sugerida: primeiro as telas inteiras pendentes, de mais uso para menos; depois os acabamentos dos módulos já
atualizados.

### 1. Mapa de Combate — `src/modules/battle-map/` (só desktop)

- `BattleMapPage.tsx`, `MapToolbar.tsx`, `MapToolPanel.tsx`: barra e painéis de ferramenta são `Paper` simples. Agrupar
  as ferramentas e deixar o modo ativo evidente (etapa 07 do `docs/PLANO-UX.md`).
- `MapListDrawer.tsx`: lista de mapas com 9 diálogos de título simples. Cartões com miniatura do mapa e diálogos gravados.
- `DrawPanel.tsx`, `DicePanel.tsx`, `ImagePanel.tsx`, `AreaPanel.tsx`: painéis laterais. `DicePanel` tem cara de tabela.
- `TokenFitDialog.tsx`, `TokenPopover.tsx`, `TurnOrder.tsx`, `SheetPanel.tsx`: diálogo, popover e ordem de turno. A
  `TurnOrder` deve conversar com o painel de turnos renovado da Iniciativa.
- Não mexa em `MapCanvas.tsx`, `LiveLayer.tsx` e `DrawingLayer.tsx` além do visual: os gestos ao vivo seguem o
  `AGENTS.md` da área.

### 2. Troféus — `src/modules/trophies/`

- `TrophiesPage.tsx`: o título é um `Typography` solto. A coleção e o perfil podem ganhar a capa gravada, e a lista de
  conquistas, linhas com faixa e rosto.
- A animação (`TrophyCeremony`, `MedalOrbit`, `Sparks`, `LevelRing`) e o pódio do `Ranking` já foram renovados: preserve.
- Rode `node scripts/check-trophies.mjs`.

### 3. Conta e Créditos

- `src/modules/account/JoinPage.tsx` (entrar numa mesa por convite): capa gravada e o convite destacado como os bilhetes
  da tela de Membros.
- `ChangePasswordDialog.tsx`, `ProfilePhotoDialog.tsx`: título gravado; a foto com prévia em medalhão (`Plate`).
- `src/pages/CreditsPage.tsx`: `Paper outlined` empilhados com `h4`. Usar `BackstageHeader` + `Ledger`. Mantenha os avisos
  de licença e da Community Use Policy intactos.

### 4. Navegação — `src/layouts/`, `src/components/`

- `CommandPalette.tsx` (busca ⌘K), `NotificationsList.tsx`, `NotificationsButton.tsx`, `MesaSwitcher.tsx`: resultados e
  notificações com ícone ou gravura do tipo e faixa de situação. A marca e o menu lateral já foram aprovados: não mude.
- Na moldura, use `title` nativo em vez do `Tooltip` do MUI e não importe nada pesado (regra do `AGENTS.md`).

### 5. Acabamentos nos módulos já atualizados

Diálogos ainda com `DialogTitle` simples. Troque por `EngravedDialogTitle` (gravura do assunto) e revise o conteúdo para
tirar a cara de formulário:

- **Ficha Virtual** (`src/modules/character-viewer/`): `PreparingDialog`, `RollFrame`, `GuideEditDialog`,
  `ConditionsDialog`, `TranslationFix`, `PublishedBar`, `AttackNameDialog`, `OrcFerocityButton`, `PublishDialog`,
  `MythicPointsBar`, `MythicFeatsRows`, `ItemArt`, `ShieldCard`, `GiveItemDialog`, `MoneyCard`, `sections/OverviewSection`,
  `sections/SpellsSection`. O `RollFrame` é o rolador aprovado: só o título, sem mexer no fluxo.
- **Criador** (`src/modules/character-builder/`): `CharactersPage`, `BuilderMode`, `sections/ActionsSection`,
  `components/HomebrewSection`, `CatalogBrowser`, `RemasterDialog`, `RuleDialog`, `RelicGiftPicker`.
- **Iniciativa** (`src/modules/initiative-tracker/`): `InitiativePage`, `AddCombatantDialog`, `AfflictionDialog`,
  `NpcShieldDialog`, `BulkDamageDialog`, `BulkHealDialog`, `BulkConditionDialog`, `PersistentDamageDialog`. Os de ação em
  grupo devem manter as prévias de dano, cura e condição já aprovadas.
- **Vitrine**: `onboarding/scenes/WikiScene.tsx` e `JournalScene.tsx` são anteriores à capa gravada, ao índice em cartões
  e às abas com ícone. Atualize as miniaturas copiando só a aparência, com as peças de `onboarding/parts.tsx`
  (regras no `src/modules/account/AGENTS.md`).

Para conferir o que sobrou:

```bash
grep -rl "<DialogTitle" src
grep -rn "<Paper" src/modules src/pages
```

## Melhorias de UX já anotadas

- **Membros e convites:**
  - "Renomear na mesa", "Tirar da mesa" e "Gerar senha nova" usam `window.prompt`/`window.confirm`. Trocar por diálogos
    gravados, com o alcance da mudança explícito (etapa 12 do `docs/PLANO-UX.md`).
  - A senha provisória poderia aparecer num cartão com botão de copiar, em vez do `Alert`.
- **Base de regras:** o botão "Importar selecionados" fica no fim de uma lista que pode ser longa. Deixá-lo fixo no
  rodapé enquanto houver livros marcados.
- **Painel da plataforma:** a tabela de mesas ainda tem cabeçalho de colunas no desktop. Avaliar cartões por mesa com os
  números em ladrilhos.
- **Diário de Campanha:** a busca do índice só filtra por título. Incluir os NPCs e locais citados.

## Pedido para o Codex

> Leia `docs/MODERNIZACAO-VISUAL.md` e continue a modernização visual pela ordem da seção "O que falta, em detalhe",
> uma tela por vez. Siga o padrão e as regras do documento e o `AGENTS.md` de cada área. Ao fim de cada tela, mostre no
> localhost (320 px e desktop, temas claro e escuro), espere a aprovação, faça commits pequenos e atualize a tabela de
> situação deste documento e o `docs/HISTORICO.md`.
