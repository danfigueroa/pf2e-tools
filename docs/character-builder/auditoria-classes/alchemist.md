# Alchemist

Auditoria no Criador do 1º ao 20º nível, contra a AON (Player Core 2 pp. 56–69, 173–175 e 277; Cheliax, Infernal Inheritance pg. 199;
Tian Xia Character Guide pg. 104). Casos de regressão em `scripts/builder-cases/alchemist.mjs`; as contas, em `engine/alchemist.ts`.

## O que foi conferido

| Passo | O que se conferiu | Resultado |
| --- | --- | --- |
| Classe | INT, 8 PV, Crafting e 3 + INT perícias; ataques, bombas, defesas, salvaguardas, Percepção e CD de classe por nível | Certo |
| Campos de pesquisa | Bomber, Chirurgeon, Mutagenist e Toxicologist no 1º, 5º, 11º e 13º. A AON só tem esses quatro, mais as versões legadas | 3 erros corrigidos |
| Características | Nome e nível contra a tabela da AON; a Alchemy dá Alchemical Crafting | 1 erro corrigido (nome) |
| Origem, atributos e perícias | Percurso completo, sem pendência ao fim | Certo |
| Talentos | Os talentos da classe na AON contra o catálogo: presença, nível, pré-requisito e escolhas | 4 erros corrigidos |
| Magias | A classe não conjura | Não se aplica |
| Equipamento | Frasco e bombas (ataque, dado, bônus de item, especialização, respingo, alcance), fórmulas; Alchemist Kit (pg. 277) | 4 erros corrigidos |
| Companheiros | Alchemical Familiar: construto fora do limite, duas habilidades por dia | Certo |
| Arquétipo | Alchemist Dedication num Fighter e num Wizard, com Basic e Advanced Concoction, Advanced Alchemy, Voluminous Vials e Alchemical Power | 1 erro corrigido |
| Detalhes e ficha | `sheet.build` com frasco, resistência, características e escolhas | Certo depois das correções |

## Erros corrigidos

| O que o jogador via | Regra | Caso |
| --- | --- | --- |
| Sem nada no inventário, o frasco versátil sumia dos golpes e da ficha publicada | Player Core 2 pg. 56 | O frasco versátil aparece |
| O frasco do Toxicologist saía de ácido, e a resistência a veneno do 5º não existia | Player Core 2 pg. 62 | O frasco do Toxicologist |
| O Chirurgeon sem Medicina era reprovado em Battle Medicine e nos outros talentos de Medicina | Player Core 2 pg. 61 | O Chirurgeon usa a graduação |
| Em lugar nenhum se via quantos itens e frascos por dia; agora saem numa nota, com Efficient Alchemy e os efeitos do campo | Player Core 2 pp. 56, 61–62, 64 e 67 | Itens da alquimia avançada |
| O livro de fórmulas não dizia quantas faltavam | Player Core 2 pp. 56 e 61; Player Core pg. 252 | O livro de fórmulas pede oito |
| O respingo do aviso ignorava a INT do Bomber, o Expanded Splash e a área maior | Player Core 2 pp. 61 e 67 | O respingo usa a INT |
| Far Lobber e Uncanny Bombs não mudavam o alcance | Player Core 2 pp. 63 e 68 | Far Lobber e Uncanny Bombs |
| Talento de outro campo e o Perpetual Breadth saíam como "confira" em vez de reprovar | Player Core 2 pg. 63; Cheliax, Infernal Inheritance pg. 199; Advanced Player's Guide pg. 107 | Talento de outro campo |
| Improved Invigorating Elixir não perguntava física ou mental | Player Core 2 pg. 67 | Improved Invigorating Elixir |
| A dedicação não dava os frascos nem dizia a CD de alquimista | Player Core 2 pg. 175 | A dedicação dá quatro frascos |
| "(Choice) Greater Field Discovery" aparecia com o prefixo do catálogo | Player Core 2 pg. 56 | Alchemical Familiar é um construto… |

Os traços do frasco de veneno vão para a Ficha por `api/_lib/gear-core.js`, porque o frasco não é item da AON.

## Fica em aberto

- **A Ficha rola Medicina do Chirurgeon com SAB** e a graduação de Medicina. O modificador de Ofício vai na nota do Criador; o conserto
  é em `character-viewer/`.
- **O quadro do frasco versátil** (dado e bônus no 4º, 12º e 18º) está na barra lateral do livro, que a AON não publica: não foi
  reconferido aqui.
- **Frascos e itens por dia não têm contador** na Ficha: o número só aparece na nota do Criador.
- **Fórmulas**: o aviso conta o total, sem conferir se duas são mesmo do campo de pesquisa. Conta como uma os graus do mesmo item.
- **Outros arquétipos e classes com alquimia** (Investigator, Munitions Crafter, Poisoner, Herbalist, Firework Technician, Wandering
  Chef) seguem com o aviso genérico, sem o número por dia nem o golpe do frasco.
- **Efeitos de jogo** (mutagênicos, aditivos, Sticky Bomb, Debilitating Bomb) ficam no texto do talento.
