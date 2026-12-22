# Auditoria do Criador, classe a classe

Cada classe é verificada do 1º ao 20º nível contra a AON, em todas as etapas do Criador. O que falha vira caso em
`scripts/builder-cases/<classe>.mjs`, com a regra e a página, e o `check-builder-cases.mjs` o repete para sempre.

## Roteiro (vale para toda classe)

| Etapa | O que conferir contra a página da classe e das opções dela |
| --- | --- |
| Classe | Atributo-chave (e as opções dele), PV, proficiências iniciais e subidas de cada nível, CD de classe; toda subclasse da AON aparece uma vez, com o que ela concede (perícias, magias, talentos, proficiências) |
| Origem | Ancestralidade, herança e antecedente funcionam com a classe: treino repetido vira perícia à escolha, divindade quando a classe pede |
| Atributos | Aumentos de criação e do 5º, 10º, 15º e 20º, e o reflexo em CA, CD, ataque e PV |
| Perícias | Quantidade de treinos da classe + INT, perícias fixas da classe e da subclasse, níveis de aumento (as exceções da classe também) |
| Características | Toda característica da tabela aparece no nível certo; a que manda escolher abre a escolha; a que muda número muda |
| Talentos | Os talentos da classe na AON estão no seletor, no nível certo, uma vez cada; pré-requisito conferido; talento com escolha própria abre a escolha; talento que dá magia, item, perícia ou companheiro entrega |
| Magias | Tradição, truques, magias por dia, repertório ou grimório, assinaturas, magias de foco e reserva, magias da subclasse |
| Equipamento | Armas e armaduras que a classe usa somam certo; item que a classe concede entra; fórmulas quando houver |
| Companheiros | Companheiro, familiar, eidolon ou construto da classe: origem, quantidade, avanços e níveis |
| Detalhes e Resumo | Divindade, idiomas, sentidos; a ficha publicada (`sheet.build`) leva tudo o que foi escolhido |

## Resultado

| Classe | Erros achados | Casos | Relatório |
| --- | --- | --- | --- |
| Alchemist | 11 | [13](../../../scripts/builder-cases/alchemist.mjs) | [alchemist.md](alchemist.md) |
| Animist | 10 | [11](../../../scripts/builder-cases/animist.mjs) | [animist.md](animist.md) |
| Barbarian | 13 | [14](../../../scripts/builder-cases/barbarian.mjs) | [barbarian.md](barbarian.md) |
| Bard | 12 | [10](../../../scripts/builder-cases/bard.mjs) | [bard.md](bard.md) |
| Champion | 13 | [12](../../../scripts/builder-cases/champion.mjs) | [champion.md](champion.md) |
| Cleric | 11 | [11](../../../scripts/builder-cases/cleric.mjs) | [cleric.md](cleric.md) |
| Commander | 11 | [12](../../../scripts/builder-cases/commander.mjs) | [commander.md](commander.md) |
| Druid | 12 | [12](../../../scripts/builder-cases/druid.mjs) | [druid.md](druid.md) |
| Exemplar | 14 | [9](../../../scripts/builder-cases/exemplar.mjs) | [exemplar.md](exemplar.md) |
| Fighter | 9 | [13](../../../scripts/builder-cases/fighter.mjs) | [fighter.md](fighter.md) |
| Guardian | 8 | [9](../../../scripts/builder-cases/guardian.mjs) | [guardian.md](guardian.md) |
| Gunslinger | 12 | [10](../../../scripts/builder-cases/gunslinger.mjs) | [gunslinger.md](gunslinger.md) |
| Inventor | 10 | [11](../../../scripts/builder-cases/inventor.mjs) | [inventor.md](inventor.md) |
| Investigator | 11 | [11](../../../scripts/builder-cases/investigator.mjs) | [investigator.md](investigator.md) |
| Kineticist | 11 | [11](../../../scripts/builder-cases/kineticist.mjs) | [kineticist.md](kineticist.md) |
| Magus | 7 | [10](../../../scripts/builder-cases/magus.mjs) | [magus.md](magus.md) |
| Monk | 13 | [12](../../../scripts/builder-cases/monk.mjs) | [monk.md](monk.md) |
| Necromancer | 10 | [12](../../../scripts/builder-cases/necromancer.mjs) | [necromancer.md](necromancer.md) |
| Oracle | 10 | [10](../../../scripts/builder-cases/oracle.mjs) | [oracle.md](oracle.md) |
| Psychic | 8 | [9](../../../scripts/builder-cases/psychic.mjs) | [psychic.md](psychic.md) |
| Ranger | 9 | [12](../../../scripts/builder-cases/ranger.mjs) | [ranger.md](ranger.md) |
| Rogue | 13 | [12](../../../scripts/builder-cases/rogue.mjs) | [rogue.md](rogue.md) |
| Runesmith | 9 | [10](../../../scripts/builder-cases/runesmith.mjs) | [runesmith.md](runesmith.md) |
| Sorcerer | 14 | [13](../../../scripts/builder-cases/sorcerer.mjs) | [sorcerer.md](sorcerer.md) |
| Summoner | 15 | [16](../../../scripts/builder-cases/summoner.mjs) | [summoner.md](summoner.md) |
| Swashbuckler | 7 | [9](../../../scripts/builder-cases/swashbuckler.mjs) | [swashbuckler.md](swashbuckler.md) |
| Thaumaturge | 9 | [12](../../../scripts/builder-cases/thaumaturge.mjs) | [thaumaturge.md](thaumaturge.md) |
| Witch | 13 | [10](../../../scripts/builder-cases/witch.mjs) | [witch.md](witch.md) |
| Wizard | 10 | [13](../../../scripts/builder-cases/wizard.mjs) | [wizard.md](wizard.md) |
