---
paths:
  - "src/modules/character-viewer/{itemSpells,spellEffects,inventory,gifts,itemArt,itemActivities,money,relics,shield,customRunes,homebrewGear,magicWeapons,unarmed,weaponTraits,attackNames}.ts"
  - "src/modules/character-viewer/components/{GiveItemDialog,GiftArrivalNotice,ItemArt,MoneyCard,PotionOverlay,RelicsCard,ShieldCard,TraitChips,AttackNameDialog}.tsx"
  - "src/modules/character-viewer/components/{useConsumables,useGifts,useItemArt,useMoney,useShield,useTraitLabels,useAttackNames}.ts"
  - "src/modules/character-viewer/sections/InventorySection.tsx"
---

# Ficha Virtual: Inventário, escudo e relíquias

## Inventário

- `inventoryRows` lista armas e armaduras junto do equipamento (derivado no render).
- **Consumíveis** (`useConsumables.ts`): consumível = traço `Consumable` da AON (o Pathbuilder marca poção como "Invested");
  fallback por nome (pergaminhos). Campo `consumed` guarda quantos por nome com `of` = quantidade **da ficha**: export com
  outra quantidade zera o contador. ＋ devolve 1 (teto: a quantidade da ficha), sem mexer no PV. Cura rolada e aplicada com
  memorial e Desfazer (tira só o que a cura somou). Sem os dados do item, busque antes de consumir: senão a poção some sem curar.
  A cura é lida do texto (`healingOf`): fórmula, valor fixo, PV cheio (`max`), PV temporários e a fórmula de quem tem um talento. Só
  "restores" ou "you regain/recover": cura aos poucos (Healing Vapor) não é aplicada. O resto do texto fica com o jogador.
  Poção com efeito de magia (Invisibility Potion) aplica o efeito em quem bebe. Teto por `characterMaxHp`.
- **Magia de item** (`api/_lib/item-casts.js` → `itemSpells.ts`, `ItemCastButton`): vale para qualquer item da AON, sem catálogo por nome.
  O servidor lê a ativação (magia, rank do degrau, ações, frequência, CD); o botão abre a rolagem comum da magia com `CastResource`
  `item`, que gasta as ações e o uso do ITEM (campo `uses`, `cast:<item>:<ativação>`), nunca slot. Sem CD no texto, vale a do melhor
  conjurador da ficha. Mudou a leitura? Suba a versão de `items:v3` e a `CACHE_VERSION` de `itemTraits.ts`.
- **Passar item** (`gifts.ts`, `useGifts.ts`, `GiveItemDialog.tsx`, campo `gave`): só consumível; direto, sem aceite.
  **Cada jogador escreve só na própria fatia**: `gave` guarda no remetente `{ destinatário: { item: n cumulativo } }`, quem
  recebe soma (`?incoming=` + `onStateChange`). Quantidade **derivada** (ficha + recebido − passado − usado). O passado entra
  como `extra` em `remaining`/`consume`, `consumed.of` segue sendo `sheetQty`. **Quem lê `build.equipment` à mão não vê o
  item recebido: use `useGifts().rows`.** O primeiro retrato não avisa, mas compara com o "visto" do `localStorage`.
- **Imagem de item** (`itemArt.ts`, campo `art` `{ nome minúsculo: url }`, pasta `items/`): até 25 por ficha (teto 8 KB);
  recuse antes de subir. Trocar apaga a antiga. A relíquia usa o mesmo campo, pela chave do nome dela (`RelicsCard`).
- **Dinheiro** (`money.ts`, `useMoney.ts`, `MoneyCard.tsx`, campo `money` `{ purse, of }`): o dono e o GM acertam na mesa;
  `of` = o dinheiro **da ficha** quando a edição foi feita. Ficha publicada com outro dinheiro vence (o gasto não conta duas
  vezes). Quem edita vê o cartão mesmo zerado.
- **Escudo** (`shield.ts`, `useShield.ts`, `ShieldCard.tsx`, campo `shield` `{ hp, raised }`): a CA exportada não inclui o
  escudo. Dureza/PV/BT da AON + runa de reforço (teto por grau). **Quebrado (PV ≤ BT) não ergue, não soma e não bloqueia**;
  o bloqueio que quebra abaixa. No bloqueio, o que passa da Dureza vai inteiro para os dois. Destructive Block (por golpe,
  `blockSplit`). Consertar: o jogador informa o grau. Barra própria (marca do BT e rachadura).
- **Relíquias** (`relics.ts`, `RelicsCard.tsx`, catálogo `RELICS` por personagem): nível = o do dono; dádivas pela Tabela
  2–22 (`GIFT_LEVELS`, `minLevel`). Descrição pela AON (categoria `relic`); só o que ela não estrutura vai no catálogo
  (`activation`, `facts`). Usar = `ActivityBody` com `giftActivity`; uso limitado em `uses` (`relic:<relíquia>:<dádiva>`).
  Runas de arma entram no `build` uma vez (`withRelicRunes`), potência/striking pelo **maior**; a versão maior de uma runa
  troca a menor (Greater Flaming no lugar da Flaming), e a Flaming põe o 1d6 fogo no `extraDamage` se a ficha não tem.
  Leia as escolhas publicadas em `covil.relics` para respeitar o despertar de cada dádiva e preserve as concessões anteriores quando `legacyRelics` estiver ativo.
  **Regra da casa por mesa** (`HOUSE_RELIC_WEAPON_RUNES`): na Casa do Gordo toda relíquia que é arma tem +1 striking,
  aplicado antes das dádivas e mostrado no cartão. Runa de dádiva pode ter `activation` (Shifting). **Arma de relíquia** (`relicNameOfWeapon`): o Combate e o título da rolagem mostram o nome da relíquia (o apelido do jogador vence); o nome técnico do Pathbuilder com as runas fica no Inventário ("Relíquia — nome técnico"). Só apresentação.
  O cartão fica fora do
  "Inventário vazio". Atuais: Miranda's Arm (= o Braço Sônico; Scrap Shot, Dragon Strike), Loki's Heart (Sands of the
  Hourglass, Whammy — a AON não dá a CD), da Hearts Folly Redenção Pelas Cinzas e Afinco do Artista (curas pelo
  `HealActivityButton`), Brasão da Família do Woyd (Pride, `EMOTION_SURGE`), Solar Bloodthirsty do Brukuthur (o Greataxe; Flaming → Greater
  Flaming, Shifting; a Extending do export é dele, por crafting), Perfurador de Corações do Ceros (o arco; Shattered Earth, runa Corrosive e Propelling Winds; o +2 Greater Striking e a Shock são da ficha), Zarroc Sheilvean do
  Nathaniel (Death Gaze, Curse Wound, Fiendish Bargain — 1×/hora, conferido no livro GM Core pelo usuário; a AON/bundle diz por dia), Shadow Weaver do Eldarion (as vestes: roupa que conta como armadura; runas de armadura, Obscure, Dark Roads).
  **Tags sempre**: toda relíquia lista os aspectos (cartão, Inventário e Combate) além do que a base já mostra (arma: traços; armadura: "Roupa"). **Armadura de relíquia** (`relicOfArmor`/`relicNameOfArmor`): o Combate mostra o nome da relíquia e o Inventário "Relíquia — nome técnico", como na arma.
- **Catálogos por nome** (o JSON não é editado): `customRunes.ts` (runas homebrew; `replaces`), `homebrewGear.ts` (traços de
  arma que a AON não tem: Braço Sônico com acuidade, o "Special Unarmed" da Hearts Folly como o Fist), `magicWeapons.ts`
  (perfis situacionais, ex. Gloom Blade), `unarmed.ts` (desarmados à mão — o Pathbuilder não exporta nenhum; `ITEM_ATTACKS`;
  Powerful Fist e Weapon Specialization somados), `itemActivities.ts` (ativação diária do Arachnid Harness).
- **Traços** (`TraitChips.tsx`): chips em português (`traitLabel`, pés → metros), regra em português com o original entre
  parênteses, buscada em lote ao aparecer (`prefetchTraitRules`). Use `traitName` ("Deadly d10" → "Deadly"), nunca o
  `traitTerm` do monstro.
- **Apelido de arma** (`attackNames.ts`, campo `names`): só apresentação. As regras casam pelo `name` **original**; chave =
  `name` + ocorrência (`w:longbow#0`, `u:<id>`). `Strike.label`/`detail` são só leitura — **nunca use em conta**. Até 40
  caracteres e 30 apelidos (`sanitizeAttackNames`).
