# Magias ilustradas da Ficha Virtual

## Entrega inicial

As dez fichas publicadas de Casa do Gordo Online e Arton 1515 reuniam 74 nomes. Os dez presets locais continham 83, dos quais 15 só apareciam nesses arquivos. A união tem 89 retratos. A contagem considera cada nome de `characterSpellNames` uma vez, inclusive variantes com sufixo. Repetir a magia em outro rank mantém a ilustração.

A aba usa cinco painéis WebP de arte original gerada com ImageGen. A ordem em `spellArt.ts` segue as imagens da esquerda para a direita e de cima para baixo. O terceiro painel tem alturas irregulares e usa centros medidos. O grimório na última posição da faixa de três imagens cobre nomes desconhecidos. A lista de nomes permanece no cliente sem dados de jogadores ou vínculos com mesas.

O retrato abre a descrição junto com o texto. A estrela, os pontos e o raio mantêm ações próprias. A imagem perde cor em cartões marcados como esgotados. A aproximação e o brilho respondem ao foco, toque e ponteiro com movimento permitido. Os controles de Novo dia e o total gasto ficam no resumo. Nenhuma regra de conjuração depende da arte.

## Como revisar uma entrega

1. Rode `node scripts/check-spell-art.mjs` para os presets e `node --env-file=.env scripts/check-spell-art.mjs --published` para ler as versões das mesas. Os testes apontam nomes sem arte e recortes repetidos. Confira visualmente a correspondência entre nome e desenho, especialmente nas bordas das grades.
2. Confira a 320 px e em desktop, em ambos os temas e idiomas. Teste teclado, toque, movimento reduzido, descrição, filtro, favoritos, painel do mapa, leitura de ficha alheia e recuperação de slots. Use ambiente isolado para gastos.
3. Rode build, lint e check-rolls. Confira a rede ao abrir a ficha e a aba. Só os painéis referenciados nos cartões devem ser requisitados.

## Próxima etapa · todas as magias

1. Gere um inventário versionado do catálogo de regras por ID da AON, nome canônico, aliases, tipo, rank, fonte e edição. Separe rituais. Confira suplementos e legado compatível na AON, registre as lacunas e concilie os retratos existentes. Resolva colisões manualmente antes de associar variantes.
2. Produza lotes de até 25 imagens. Comece por truques e foco, siga por ranks de 1 a 10 e feche as exceções, incluindo opções míticas e de suplementos. Para cada lote, escolha uma silhueta e uma ação visual distintas por magia. Compare vizinhas em miniatura, inclusive sem cor, e refaça recortes ambíguos.
3. Gere um manifesto com ID, aliases, arquivo e retângulo validado. Divida por lote e carregue sob demanda conforme a área visível. Preserve a busca textual e o grimório durante falhas. Compare bytes e tempo de abertura em celular com a entrega inicial.
4. Exija cobertura de todos os IDs elegíveis, sem colisões inesperadas, arquivos ausentes ou recortes fora dos limites. Publique por lote após revisão visual e testes da ficha. Registre pendências a cada nova importação.

## Etapa seguinte · rituais

1. Com a cobertura das magias concluída, extraia os rituais em inventário próprio. Confira IDs, fontes, variantes e nomes iguais aos de magias. Use uma chave de tipo e ID para separar os dois conjuntos.
2. Faça um piloto com cenas de círculo, local, objetos e participantes. Verifique se os rituais são distinguíveis em miniatura. Exiba tempo, custo e testes somente quando constarem nos dados validados. Mantenha a interação de leitura independente dos gastos de slots.
3. Expanda por rank com o mesmo processo de revisão e carregamento. Feche a etapa quando cada ritual elegível tiver arte revisada e a verificação de cobertura independente passar nos dois idiomas.

## Execução por tradição

A ordem de publicação solicitada substitui a sequência proposta acima. Cada magia entra uma vez, na primeira tradição aplicável. Dentro do grupo, a ordenação inicial usa rank e nome. A base importada da AON tinha 3.036 registros. Seguir `replaced_by` e reunir nomes iguais dentro do mesmo tipo resultou em 2.019 chaves, das quais 84 já estavam ilustradas. Cinco retratos adicionais da entrega inicial continuam disponíveis para variantes de exportação e nomes antigos.

| Ordem | Grupo | Novas artes |
| --- | --- | ---: |
| 1 | Arcanas | 837 |
| 2 | Divinas | 234 |
| 3 | Primais | 114 |
| 4 | Ocultas | 45 |
| 5 | Sem tradição indicada, inclusive foco | 536 |
| 6 | Rituais | 169 |

Cada linha de `scripts/rules-data/spell-art.json` guarda chave, índice de grupo a partir de zero, rank e versões da AON. Cada versão contém ID, nome, fonte e indicador Remaster. O índice do grupo permanece no inventário de manutenção, fora do pacote cliente. A arte é ilustrativa e não define efeitos ou permissões.

Os painéis WebP têm 900 × 900 px, com cinco colunas e cinco linhas. O navegador carrega as imagens por demanda. A posição física é estável mesmo quando há células vazias no último lote. Os títulos antigos apontam para o substituto quando não há retrato próprio nem homônimo canônico. A chave de ritual tem o prefixo `ritual:`, inclusive em Wish.

Rode `node scripts/check-spell-art.mjs` a cada entrega e acrescente `--complete` para exigir cobertura total do inventário. O teste confere dimensões, posição, unicidade e aliases. A conferência semântica continua visual. Os commits de cada lote estão no [histórico](HISTORICO.md).

## Cobertura e manutenção

Os 39 lotes entregaram 1.935 retratos em 78 painéis, com 38 lotes de 50 e o último de 35. Somados aos retratos iniciais, cobrem 1.850 magias e 169 rituais do inventário. O mapa também reconhece 180 nomes anteriores. A cobertura é relativa ao catálogo importado nesta versão. Uma nova importação precisa comparar os IDs da AON com o inventário, resolver as substituições e acrescentar os novos nomes ao final dos painéis.

A ficha lê `build.rituals` e exibe os rituais em seção própria mesmo sem conjuradores. A busca é a da aba Magias. O favorito usa o prefixo de ritual, e o pedido de descrição usa a categoria `[ritual]` da AON. O cartão abre a leitura sem oferecer consumo de slots ou foco. No Criador, o mesmo retrato aparece nas opções, nos itens escolhidos e na descrição.

As artes são interpretações visuais. A verificação automática identifica arquivos ausentes, colisões e recortes fora da área esperada. A revisão visual foi por amostragem. Para grades irregulares, confira os limites em `cuts` de `spellArt.ts` antes de publicar. O recorte usa a menor dimensão da célula e desconta uma margem para não exibir a vizinha.
