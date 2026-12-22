# Retratos dos itens

A Ficha e o Criador usam o mesmo catálogo. O retrato enviado pelo jogador tem prioridade na ficha. Remover a personalização revela o padrão. Quem só pode consultar consegue ampliar a imagem. O Criador exibe a referência do catálogo. Os efeitos de foco e realce respeitam a preferência por movimento reduzido.

## Cobertura e manutenção

O recorte inicial do catálogo importado dos Archives of Nethys tem 9.971 IDs. Os graus de um mesmo item e as versões equivalentes do legado e do Remaster podem compartilhar arte. O catálogo reúne 5.095 retratos, incluindo 11 específicos das mesas. A primeira seleção inclui os 47 nomes das fichas publicadas e dos exemplos. Pergaminhos e varinhas com nome de magia usam a família correspondente quando não há retrato específico.

1. Acrescente registros a `scripts/rules-data/item-art.json` sem renumerar os anteriores. Cada linha traz nome canônico, categoria, lista de variantes com ID, nome, fonte e indicador de Remaster, e opcionalmente apelidos. Nenhum dado privado da ficha é necessário.
2. Prepare as ilustrações em grades de cinco por cinco, na ordem do manifesto. Confira recorte e identidade. Exporte cada quadrado em WebP de 180 × 180, em `public/item-art/<centena>/<índice>.webp`, contando a partir de zero. A tela busca apenas as imagens necessárias.
3. Rode `node scripts/build-item-art.mjs` e `node scripts/check-item-art.mjs`. O teste verifica IDs, caminhos, tamanho, formato e duplicatas binárias. Use `--complete` para conferir o total do recorte. A correspondência visual exige inspeção humana.
4. Confira a ficha e o Criador a 320 px, rode build e lint e publique a cada 100 retratos, com o último lote parcial. Registre o hash no histórico.

## Lotes publicados

**Cobertura acumulada de 9.971 de 9.971 IDs (100,00%)** com 5.095 retratos. A porcentagem conta cada ID da AON uma vez e exclui os itens exclusivos das mesas. Os graus que compartilham arte contam separadamente quando têm IDs próprios.

Os intervalos 501–525, 526–550, 551–575, 576–600, 1.426–1.450, 1.451–1.475 usam emblemas ilustrados no lugar das pinturas. Os números indicam a posição na lista abaixo, iniciada em 1. A inspeção visual foi por amostragem.

- 01 · 1–100 · `b01cd794` · 288 de 9.971 IDs (2,89%) · fichas, exemplos e poções.
- 02 · 101–200 · `1c8756b7` · 470 de 9.971 IDs (4,71%) · Consumables, Weapons.
- 03 · 201–300 · `e02382a6` · 662 de 9.971 IDs (6,64%) · Weapons.
- 04 · 301–400 · `83ddf565` · 862 de 9.971 IDs (8,65%) · Weapons, Armor, Shields.
- 05 · 401–500 · `be047299` · 1.080 de 9.971 IDs (10,83%) · Shields, Adventuring Gear.
- 06 · 501–600 · `d6f54c89` · 1.272 de 9.971 IDs (12,76%) · Weapons, Armor.
- 07 · 601–700 · `9232ad5c` · 1.429 de 9.971 IDs (14,33%) · Adventuring Gear.
- 08 · 701–800 · `c769bec1` · 1.598 de 9.971 IDs (16,03%) · Adventuring Gear.
- 09 · 801–900 · `f311fdc2` · 1.736 de 9.971 IDs (17,41%) · Adventuring Gear.
- 10 · 901–1000 · `3dcbb5d2` · 1.940 de 9.971 IDs (19,46%) · Adventuring Gear, Weapons.
- 11 · 1001–1100 · `093319f6` · 2.098 de 9.971 IDs (21,04%) · Weapons.
- 12 · 1101–1200 · `3c55d6d6` · 2.242 de 9.971 IDs (22,49%) · Weapons.
- 13 · 1201–1300 · `5812db87` · 2.434 de 9.971 IDs (24,41%) · Weapons, Armor.
- 14 · 1301–1400 · `59088bbf` · 2.708 de 9.971 IDs (27,16%) · Armor, Alchemical Items.
- 15 · 1401–1500 · `bf1ecc02` · 3.116 de 9.971 IDs (31,25%) · Alchemical Items.
- 16 · 1501–1600 · `15970db9` · 3.432 de 9.971 IDs (34,42%) · Alchemical Items.
- 17 · 1601–1700 · `cc970b62` · 3.622 de 9.971 IDs (36,33%) · Alchemical Items.
- 18 · 1701–1800 · `9fd6e2a0` · 3.857 de 9.971 IDs (38,68%) · Alchemical Items.
- 19 · 1801–1900 · `7fa83358` · 4.036 de 9.971 IDs (40,48%) · Alchemical Items, Consumables.
- 20 · 1901–2000 · `14930eb8` · 4.302 de 9.971 IDs (43,15%) · Consumables.
- 21 · 2001–2100 · `fefe40b3` · 4.529 de 9.971 IDs (45,42%) · Consumables.
- 22 · 2101–2200 · `91feb574` · 4.757 de 9.971 IDs (47,71%) · Consumables.
- 23 · 2201–2300 · `045970db` · 4.905 de 9.971 IDs (49,19%) · Consumables.
- 24 · 2301–2400 · `e92600b5` · 5.044 de 9.971 IDs (50,59%) · Consumables.
- 25 · 2401–2500 · `a6e0e42b` · 5.272 de 9.971 IDs (52,87%) · Consumables, Worn Items.
- 26 · 2501–2600 · `32a202d6` · 5.442 de 9.971 IDs (54,58%) · Wands, Runes.
- 27 · 2601–2700 · `274ea400` · 5.667 de 9.971 IDs (56,83%) · Runes.
- 28 · 2701–2800 · `b0d1033a` · 5.806 de 9.971 IDs (58,23%) · Runes, Adjustments, Animals and Gear, Apex Items.
- 29 · 2801–2900 · `d4ef1ec0` · 5.927 de 9.971 IDs (59,44%) · Apex Items, Artifacts.
- 30 · 2901–3000 · `9293d07e` · 6.063 de 9.971 IDs (60,81%) · Artifacts, Assistive Items.
- 31 · 3001–3100 · `e2aecdee` · 6.210 de 9.971 IDs (62,28%) · Assistive Items, Banners, Blighted Boons, Censer, Contracts.
- 32 · 3101–3200 · `caf7ac23` · 6.402 de 9.971 IDs (64,21%) · Contracts, Cursed Items, Customizations, Figurehead, Grafts.
- 33 · 3201–3300 · `18c5be73` · 6.569 de 9.971 IDs (65,88%) · Grafts, Grimoires, High-Tech, Intelligent Items.
- 34 · 3301–3400 · `abe33c6d` · 6.754 de 9.971 IDs (67,74%) · Consumables, Worn Items, Intelligent Items, Materials.
- 35 · 3401–3500 · `fad0c5a8` · 6.926 de 9.971 IDs (69,46%) · Consumables, Worn Items, Materials.
- 36 · 3501–3600 · `f13bb036` · 7.133 de 9.971 IDs (71,54%) · Consumables, Worn Items.
- 37 · 3601–3700 · `b9bce1be` · 7.317 de 9.971 IDs (73,38%) · Worn Items, Materials, Other.
- 38 · 3701–3800 · `65baf77a` · 7.473 de 9.971 IDs (74,95%) · Consumables, Worn Items, Relics, Services.
- 39 · 3801–3900 · `6aac34fc` · 7.660 de 9.971 IDs (76,82%) · Worn Items.
- 40 · 3901–4000 · `b3c3b77c` · 7.848 de 9.971 IDs (78,71%) · Worn Items, Held Items, Services.
- 41 · 4001–4100 · `a7f4bc89` · 7.996 de 9.971 IDs (80,19%) · Worn Items, Held Items, Services.
- 42 · 4101–4200 · `fa0d6579` · 8.137 de 9.971 IDs (81,61%) · Worn Items, Held Items, Services.
- 43 · 4201–4300 · `c5dbae72` · 8.303 de 9.971 IDs (83,27%) · Worn Items, Held Items, Staves, Services, Shrouds.
- 44 · 4301–4400 · `ad04160a` · 8.480 de 9.971 IDs (85,05%) · Worn Items, Held Items, Staves, Shrouds, Snares.
- 45 · 4401–4500 · `f6e98416` · 8.658 de 9.971 IDs (86,83%) · Worn Items, Held Items, Wands, Snares.
- 46 · 4501–4600 · `95395de3` · 8.804 de 9.971 IDs (88,30%) · Held Items, Wands, Snares.
- 47 · 4601–4700 · `de67fca7` · 9.168 de 9.971 IDs (91,95%) · Held Items, Staves, Snares, Spellhearts.
- 48 · 4701–4800 · `6354111b` · 9.347 de 9.971 IDs (93,74%) · Held Items, Staves, Wands, Spellhearts.
- 49 · 4801–4900 · `7b49454c` · 9.605 de 9.971 IDs (96,33%) · Staves, Wands, Spellhearts, Structures.
- 50 · 4901–5000 · `297090a6` · 9.820 de 9.971 IDs (98,49%) · Staves, Structures, Tattoos.
- 51 · 5001–5095 · `dd1cac7f` · 9.971 de 9.971 IDs (100,00%) · Wands, Tattoos, Trade Goods, Custom.

Para reproduzir a cobertura acumulada de cada lote, rode `node scripts/check-item-art.mjs --complete --batches`. A lista é cumulativa e considera as variantes no manifesto. Ao atualizar a base da AON, reconcilie os IDs e revise o denominador antes de registrar o novo percentual.
