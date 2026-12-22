# Retratos dos itens

A Ficha e o Criador usam o mesmo catálogo. O retrato enviado pelo jogador tem prioridade na ficha. Remover a personalização revela o padrão. Quem só pode consultar consegue ampliar a imagem. O Criador exibe a referência do catálogo. Os efeitos de foco e realce respeitam a preferência por movimento reduzido.

## Cobertura e manutenção

O recorte inicial do catálogo importado dos Archives of Nethys tem 9.971 IDs. Os graus de um mesmo item e as versões equivalentes do legado e do Remaster podem compartilhar arte. A meta é de 5.095 retratos, incluindo 11 específicos das mesas. A primeira seleção inclui os 47 nomes das fichas publicadas e dos exemplos. Pergaminhos e varinhas com nome de magia usam a família correspondente quando não há retrato específico.

1. Acrescente registros a `scripts/rules-data/item-art.json` sem renumerar os anteriores. Cada linha traz nome canônico, categoria, lista de variantes com ID, nome, fonte e indicador de Remaster, e opcionalmente apelidos. Nenhum dado privado da ficha é necessário.
2. Prepare as ilustrações em grades de cinco por cinco, na ordem do manifesto. Confira recorte e identidade. Exporte cada quadrado em WebP de 180 × 180, em `public/item-art/<centena>/<índice>.webp`, contando a partir de zero. A tela busca apenas as imagens necessárias.
3. Rode `node scripts/build-item-art.mjs` e `node scripts/check-item-art.mjs`. O teste verifica IDs, caminhos, tamanho, formato e duplicatas binárias. Use `--complete` para conferir o total do recorte. A correspondência visual exige inspeção humana.
4. Confira a ficha e o Criador a 320 px, rode build e lint e publique a cada 100 retratos, com o último lote parcial. Registre o hash no histórico.

## Lotes publicados

- 01 · 1–100 · `b01cd794` · fichas, exemplos e poções.
- 02 · 101–200 · `1c8756b7` · Consumables, Weapons.
- 03 · 201–300 · `e02382a6` · Weapons.
- 04 · 301–400 · `83ddf565` · Weapons, Armor, Shields.
- 05 · 401–500 · `be047299` · Shields, Adventuring Gear.
- 06 · 501–600 · `d6f54c89` · Weapons, Armor.
- 07 · 601–700 · `9232ad5c` · Adventuring Gear.
- 08 · 701–800 · `c769bec1` · Adventuring Gear.
- 09 · 801–900 · `f311fdc2` · Adventuring Gear.
- 10 · 901–1000 · `3dcbb5d2` · Adventuring Gear, Weapons.
- 11 · 1001–1100 · `093319f6` · Weapons.
- 12 · 1101–1200 · `3c55d6d6` · Weapons.
- 13 · 1201–1300 · `5812db87` · Weapons, Armor.
- 14 · 1301–1400 · `59088bbf` · Armor, Alchemical Items.
- 15 · 1401–1500 · `bf1ecc02` · Alchemical Items.
- 16 · 1501–1600 · `15970db9` · Alchemical Items.
- 17 · 1601–1700 · `cc970b62` · Alchemical Items.
- 18 · 1701–1800 · `9fd6e2a0` · Alchemical Items.
- 19 · 1801–1900 · `7fa83358` · Alchemical Items, Consumables.
- 20 · 1901–2000 · `14930eb8` · Consumables.
- 21 · 2001–2100 · `fefe40b3` · Consumables.
- 22 · 2101–2200 · `91feb574` · Consumables.
- 23 · 2201–2300 · `045970db` · Consumables.
- 24 · 2301–2400 · `e92600b5` · Consumables.
- 25 · 2401–2500 · `a6e0e42b` · Consumables, Worn Items.
- 26 · 2501–2600 · `32a202d6` · Wands, Runes.
- 27 · 2601–2700 · `274ea400` · Runes.
- 28 · 2701–2800 · `b0d1033a` · Runes, Adjustments, Animals and Gear, Apex Items.
- 29 · 2801–2900 · `d4ef1ec0` · Apex Items, Artifacts.
- 30 · 2901–3000 · `9293d07e` · Artifacts, Assistive Items.
- 31 · 3001–3100 · `e2aecdee` · Assistive Items, Banners, Blighted Boons, Censer, Contracts.
- 32 · 3101–3200 · `caf7ac23` · Contracts, Cursed Items, Customizations, Figurehead, Grafts.
- 33 · 3201–3300 · `18c5be73` · Grafts, Grimoires, High-Tech, Intelligent Items.
- 34 · 3301–3400 · `abe33c6d` · Consumables, Worn Items, Intelligent Items, Materials.
- 35 · 3401–3500 · `fad0c5a8` · Consumables, Worn Items, Materials.
- 36 · 3501–3600 · `f13bb036` · Consumables, Worn Items.
- 37 · 3601–3700 · `b9bce1be` · Worn Items, Materials, Other.
- 38 · 3701–3800 · `65baf77a` · Consumables, Worn Items, Relics, Services.
- 39 · 3801–3900 · `6aac34fc` · Worn Items.
- 40 · 3901–4000 · `b3c3b77c` · Worn Items, Held Items, Services.
- 41 · 4001–4100 · `a7f4bc89` · Worn Items, Held Items, Services.
- 42 · 4101–4200 · `fa0d6579` · Worn Items, Held Items, Services.
- 43 · 4201–4300 · `c5dbae72` · Worn Items, Held Items, Staves, Services, Shrouds.
- 44 · 4301–4400 · `ad04160a` · Worn Items, Held Items, Staves, Shrouds, Snares.
- 45 · 4401–4500 · `f6e98416` · Worn Items, Held Items, Wands, Snares.
- 46 · 4501–4600 · `95395de3` · Held Items, Wands, Snares.
- 47 · 4601–4700 · `de67fca7` · Held Items, Staves, Snares, Spellhearts.
- 48 · 4701–4800 · `6354111b` · Held Items, Staves, Wands, Spellhearts.
- 49 · 4801–4900 · `7b49454c` · Staves, Wands, Spellhearts, Structures.
- 50 · 4901–5000 · `297090a6` · Staves, Structures, Tattoos.
- 51 · 5001–5095 · `dd1cac7f` · Wands, Tattoos, Trade Goods, Custom.
