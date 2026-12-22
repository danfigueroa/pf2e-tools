# Runesmith

Fonte: AON, Impossible Magic pp. 43–61 (classe, talentos e runas) e 90 (dedicação); Player Core pg. 275 e GM Core pp. 83 e 290 (ataque
desarmado, Automatic Bonus Progression e handwraps). Casos em `scripts/builder-cases/runesmith.mjs`.

## Roteiro

| Etapa | O que foi conferido | Resultado |
| --- | --- | --- |
| Classe | INT, 8 PV, armas, armaduras, salvaguardas, Percepção e CD de classe por nível; não há subclasse | Certo |
| Origem | Dedicação pelo Ancient Elf no 1º nível | Abre as duas runas |
| Atributos | INT na CD das runas | Certo |
| Perícias | Crafting, uma entre Arcana, Nature, Occultism e Religion, e 2 + INT | Certo |
| Características | Runic Repertoire (4 runas, +2 no 5º, 9º, 13º e 17º, sem repetir, até o nível da vaga), Magical Crafting, Shield Block, Trace e Invoke Rune nas Ações | Runic Optimization e fórmulas do Runic Crafter: corrigidos |
| Talentos | Os da classe, um a um, com efeito, escolha e pré-requisito | Runas a mais, Runic Tattoo, Diacritic Fluency e Runesight: corrigidos |
| Magias | A classe não conjura; três talentos dão magia inata | Corrigidas |
| Equipamento | Dano com runa striking de cada grau, no 7º e no 15º, com arma e com ataque desarmado | Corrigido |
| Companheiros | Glyph Familiar (1 habilidade, mais Construct, Flier e Tough) e Enhanced (2) | Certo |
| Detalhes e Resumo | Runas, tatuagem e dano extra em `sheet.build` | Certo depois das correções |
| Dedicação | Em Fighter e Wizard, com os seis talentos do arquétipo | Runas e avisos: corrigidos |

A classe não tem Weapon Specialization; o Runic Optimization ocupa o lugar. O Runic Repertoire também não tem regra de troca de runas: só o
Living Lexicon (18º) troca uma por dia.

## Erros corrigidos

| O que o jogador via | Regra | Caso |
| --- | --- | --- |
| Expanded Glossary e Living Lexicon não pediam as runas a mais | Impossible Magic pp. 52–53 | Expanded Glossary e Living Lexicon |
| Runesmith Dedication, Expanded Repertoire e Greater Expanded Repertoire não pediam runa nenhuma; CD, limite de gravação e Runic Expertise não apareciam | Impossible Magic pg. 90 | Runesmith Dedication |
| O dano do Runic Optimization e do Greater não entrava no golpe, sem aviso | Impossible Magic pg. 43 | Runic Optimization |
| Backup Runic Enhancement mostrava sigil uma vez por dia e nenhum runic body ou runic weapon; Writing on the Wall e Maze of Runes ficavam presos no rank 2 e 8; nenhum pedia a tradição | Impossible Magic pp. 47, 49 e 53 | Backup Runic Enhancement |
| Diacritic Fluency sempre "confira o pré-requisito" | Impossible Magic pg. 49 | Diacritic Fluency |
| Runic Tattoo não perguntava a runa | Impossible Magic pg. 48 | Runic Tattoo |
| Nada dizia quantas runas podem ficar gravadas, as fórmulas que o Runic Crafter ensina ou o que Overloaded Ammunition, Living Lexicon e Forge New Word deixam para o jogador | Impossible Magic pp. 43, 51 e 53 | O resumo diz quantas runas |
| Runesight não entrava nos sentidos | Impossible Magic pg. 53 | Runesight |

## Fica em aberto

- **Runic Optimization e handwraps**: o texto fala em "weapons", e ataque desarmado não é arma (Player Core pg. 275); os handwraps só "work like
  magic weapons" (GM Core pg. 290). O app não soma o dano neles. O mestre pode decidir o contrário.
- **Runic Optimization com Automatic Bonus Progression**: não há runa striking na arma; o app não soma e avisa.
- **Forge New Word**: a magia que vira runa não é pedida, só lembrada num aviso.
- **Runic Tattoo**: as runas que não cabem no corpo (escudo, armadura, arma ou chão) foram separadas pela linha Usage de cada uma, à mão.
- **Fórmulas do Runic Crafter**: o jogador as marca no livro de fórmulas; o app conta as de runa de propriedade, sem separar as compradas. A Ficha não
  mostra o livro de fórmulas.
- **Ficha**: `CLASS_CATEGORIES` (`character-viewer`, `featGroups.ts`) não tem `runesmith-rune`, e as runas caem em "Escolhas da ficha".
- **Aba Magias**: o rodapé das inatas diz que "as outras não se elevam", o que não vale para as magias destes talentos; o rank mostrado está certo.
- **Solitary Invocation** não tem entrada própria no catálogo de ações; vai no aviso da dedicação.
