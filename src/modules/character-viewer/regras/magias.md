---
paths:
  - "src/modules/character-viewer/{spellArt,spellPanels,spellNames,signatureSpells,innateSpells,heightening,psiAmps,psyche,energy}.ts"
  - "src/modules/character-viewer/components/{SlotPips,SlotRecoverMenu,SpellPortrait,StaffSpellList,PsycheBar,EnergyBar}.tsx"
  - "src/modules/character-viewer/components/{useSpellSlots,usePsyche,useEnergy}.ts"
  - "src/modules/character-viewer/sections/SpellsSection.tsx"
---

# Ficha Virtual: Magias

## Magias

- Mantenha os nomes em `spellArt.ts` na ordem física dos painéis WebP de `SpellPortrait`, porque a posição determina o recorte. Confira os presets com `node scripts/check-spell-art.mjs` e as publicadas com `node --env-file=.env scripts/check-spell-art.mjs --published`.
- Preserve o nome da ficha como chave da arte nos dois idiomas e use o grimório para desconhecidas, porque uma ficha nova pode chegar antes da ilustração.

- **Slots** (`useSpellSlots.ts` + `SlotPips.tsx`): guarde **contagem**, nunca índice (sobrevive a reordenar). Preparado:
  pips na linha; espontâneo: no cabeçalho (`perDay`) com botão de gastar; truque nunca tem slot; foco = contador único.
  "Novo dia" zera e pede confirmação. Recuperar pelo resumo: menu sempre (`SlotRecoverMenu.tsx`), mesmo com uma opção.
- **Heightening** (`api/_lib/spell-scaling.js` + `heightening.ts`): números do rank conjurado, chip "↑ 5º". **Conservador**:
  entrada só vira conta quando TODO número acha dono (`safe`, tudo ou nada); `resolved` = sem efeito sobrando. Rank fixo
  substitui; entrada fixa não lida = `uncertain` ("7d10 (?)"). Na prosa traduzida troca a k-ésima ocorrência só se a
  contagem bate. Casos no `check-heightening`.
- **Assinatura**: leia os ranks publicados por fonte. Use o catálogo por personagem e bloco apenas quando o retrato omitir assinaturas; a lista vazia representa uma escolha explícita.
- Mantenha `Cleric Font` antes de `Cleric` no retrato do Criador, porque o nome e o índice fazem parte de `slotKey`. Acrescente o currículo depois dos conjuradores existentes para preservar seus índices.
- **Mythic Magic** (`isMythicMagicCaster`): os 5 slots de 5º **não existem**; cada conjuração gasta 1 Ponto Mítico. O "Novo dia"
  dos slots não conta esse bloco.
- **Bastão** (`StaffSpellList.tsx`): magias por rank com custo em cargas; tocar navega no drawer (`onNavigate`) com o rank como
  nível; truque vai sem nível. Nome de magia fica em inglês (é a chave da AON); preço/rank traduzidos (`formatPrice`).
- **Psi cantrips / amps** (`psiAmps.ts`, por nome): o chip "Amplificar · 1 Ponto de Foco" troca o dano; o ponto sai ao rolar
  (ou antes de fechar no "Conjurar"). Quem amplifica: Psíquico ou arquétipo com Psi Development (`canAmpPsiCantrips`).
  **Truque de foco não gasta ponto ao conjurar** (`FocusSpellEntry.cantrip`); só o amp.
- **Unleash Psyche** (`psyche.ts`, campo `psyche`: `idle` → `unleashed` → `strain`): +2×rank em magia de dano sem duração da
  conjuração de Psíquico, uma vez, na primeira parcela imediata. Ressaca (Estupefato 1) derivada. Trocas de fase são botões.
- **Conservation of Energy** (`energy.ts`, campo `energy`): Adicionar (fogo)/Remover (frio), depois só a oposta; volta ao
  neutro por botão.
- Acrescente novos painéis em `spellPanels.ts` sem reordenar os anteriores e use `ritual:` para rituais, porque o índice define a URL e há nomes compartilhados com magias.
- Leia rituais de `build.rituals` com a etiqueta `[ritual]` na descrição e o prefixo `ritual:` nos favoritos, porque há magia e ritual com o mesmo nome e o ritual não consome slots.
- **Efeito em si mesmo** (`spellEffects.ts`): Heroism, Invisibility, Blur, Haste e False Vitality se aplicam pelo "Aplicar em mim" do diálogo ou, com alvo marcado no combate, em quem foi marcado (o servidor grava na ficha dele; o próprio personagem marcado aplica aqui). False Vitality é só em si, e item que diz "on yourself" (a armadura do Ghan Buri) também: o diálogo nem oferece alvos. `max` e `turns` são os alvos e as rodadas do texto. O Heroism é `on:heroism` em `uses` (o Novo dia zera) e entra por `withHeroism`; bônus e penalidade do mesmo tipo valem juntos (`effectiveParts`). Efeito novo = um caso ali, conferido na AON.
- A aba Magias aparece também para quem só conjura por item, e o cartão sempre diz de qual item vem.
