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
