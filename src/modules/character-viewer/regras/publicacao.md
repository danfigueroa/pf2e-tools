---
paths:
  - "src/modules/character-viewer/campaignPresets.ts"
  - "src/modules/character-viewer/charId.ts"
  - "src/modules/character-viewer/combatGuides*.ts"
  - "src/modules/character-viewer/guideNotes.ts"
  - "src/modules/character-viewer/featGroups.ts"
  - "src/modules/character-viewer/notes.ts"
  - "src/modules/character-viewer/usePublishedSheets.ts"
  - "src/modules/character-viewer/useRoster.ts"
  - "src/modules/character-viewer/sheetDiff.ts"
  - "src/modules/character-viewer/components/{usePublication,useGuideNotes,useCharacterNotes}.ts"
  - "src/modules/character-viewer/components/{PreparingDialog,PublishedBar,NewVersionBar,UploadCard,GuideEditDialog,GuideMarkdown,SheetCollection}.tsx"
  - "src/modules/character-viewer/sections/{Notes,Feats,Specials,Overview}Section.tsx"
  - "src/modules/character-viewer/CharacterViewerPage.tsx"
---

# Ficha Virtual: Publicação, presets e guia

## Publicação (cliente)

- `usePublication.ts`, `PreparingDialog.tsx`,
  `PublishedBar.tsx`, `services/sheets.ts`, `services/sheetPreparation.ts`.
- **Toda ficha vai para o banco** (decisão do usuário), pelo "Aplicar na mesa" do Criador. A Ficha não aceita arquivo enviado,
  e abrir um preset não o publica: a ficha retirada da mesa voltaria sozinha.
- **"Retirar da mesa"** (`WithdrawSheetDialog`; dono ou GM) desfaz a publicação: o personagem volta a rascunho no Criador, a
  versão vai para o histórico e o estado (PV, condições) fica. O aviso `withdrawn` fecha a ficha aberta. Só feche ou esconda
  um personagem com `absent` do `lookupPublished` (o banco respondeu que não há); rede fora não é ausência.
- A publicação cria um **rascunho** e abre o preparo; a ficha só abre quando completa. **Quem conduz é o navegador de quem
  publicou**: `sheetPreparation.ts` tem um laço por ficha na aba, independente do diálogo (fechar não para). Aba fechada: o
  `UploadCard` mostra "Em preparo" com "Continuar" para quem enviou, o dono e o GM. Em `waiting`, espera `retryIn` e tenta
  de novo, sem desistir. Barra: `progressView`.
- **"Nova versão publicada"** (`NewVersionBar.tsx` + `services/sheetNotices.ts`, canal `sheets`): faixa com "Abrir a nova
  versão"; **nada troca sozinho** (a ficha não muda embaixo do dedo). O guia que chega depois entra sem aviso (`attach`). O
  aviso da própria publicação é ignorado (`by`).
- `published` só existe quando a ficha na tela é a da mesa. Ao recarregar, o slug no `sessionStorage` relê a versão da mesa.
- O "Restaurar" chama `loadSheetDescriptionsBoth`; `useSheetDescriptionsStatus` mostra "Preparando as descrições…".

## Presets e personagens

- Ficha nova: o jogador cria no **Criador** e aplica na mesa. Para virar preset fixo: JSON em `public/characters/`, entrada em
  `PRESETS_BY_MESA` (`campaignPresets.ts`) com `sheetName` = `build.name`, guia curado opcional em `combatGuides.ts`,
  `build-description-bundle`, e `seed-presets.mjs`.
- **Os presets alimentam três módulos** (Ficha, Iniciativa, Transformação), todos por `loadPresetJson` (publicada > arquivo).
  Com o banco respondendo, só aparece o preset que está publicado (`usePublishedSheets().presets`, nunca `CAMPAIGN_PRESETS`).
  O nível vem de `usePublishedSheets().levelOf`, nunca do `level` do preset.
- Liste personagens na Iniciativa e na Transformação por `usePublishedSheets().characters` (presets + toda ficha publicada,
  com `slug`) e identifique por `presetKey`, porque o personagem feito no Criador não tem arquivo em `public/characters/`.
- **Dois nomes**: `name` (rótulo curto) e `sheetName` (`build.name`, de onde sai o slug). **Compare por `sheetName`** (o "já no
  combate" da Iniciativa por `name` duplicava o personagem). Guias do Brukuthur e do Nathaniel casam por `startsWith`.
- Elenco: Casa do Gordo (Brukuthur, Ceros, Eldarion, Ghan Buri, Nathaniel, Thalos — nível 10); Arton 1515 (Loki Magus 7,
  Miranda Investigadora 7, Hearts Folly Monge 7, Woyd Clérigo 7). O Ardagar saiu (guia `ARDAGAR` e `CHARACTER_ANIMALS` ficam).
- **Renomear um personagem sem perder o estado** = uma linha em `SLUG_ALIASES` (`charId.ts` **e** `sheet-store.js`): o export V3
  chama o Thalos de `Thalos Alba`, e o slug segue `thalos` (token, PV, slots, ficha publicada).
- `?ficha=<slug>` abre a ficha publicada.

## Abas de leitura

- **Grupos** (`featGroups.ts`): talentos pelo tipo do Pathbuilder traduzido (`featTypeLabel`); habilidades pela `category` da
  AON (`specialGroup`), "Outras" até a descrição chegar. **Não use o `className` da AON** (casa "Weapon Specialization" com a
  primeira classe). Sentidos de ancestralidade pelo nome. `specialLookupName` busca "Weapon Expertise (Magus)".
- **Guia "Como Jogar"** (Visão Geral): (1) o gerado da ficha publicada, (2) o curado de `combatGuides.ts` por nome, (3)
  `buildFallbackGuide()`. O curado é só a **base da primeira geração**: editá-lo não muda o guia de ficha já publicada
  (republicar). No celular é uma aba fechada (`Collapse` com `unmountOnExit`, selos no cabeçalho). "Editar guia" (`guide-edit`,
  por idioma) e "Meus trechos" (campo `guide`, `guideNotes.ts`, até 3500 caracteres, nunca lido pela IA). Guia do Loki segue
  o Remaster do Magus (Impossible Magic). Guias em inglês: `combatGuidesEn.ts`.
- **Anotações** (`NotesSection.tsx` lazy, `useCharacterNotes.ts`, `notes.ts`, `services/notes.ts`, tabela `character_notes`):
  background + notas com etiqueta, busca, fixar, Markdown. Autosave 1,5 s, rascunho local, 409 por `base`. Aba sempre visível;
  `MarkdownEditor` com `plain`. Ficha de outro: só prévia.
- Descrições sob demanda no `DescriptionDrawer` (o corpo é `DescriptionContent`); última ficha no `sessionStorage`. "Carregar
  todas" traduz em grupos de 6, até 3 passadas.
