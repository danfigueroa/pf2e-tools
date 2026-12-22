# Bard

Fonte: AON (Remaster), Player Core pp. 94–107 e 216; suplementos em Howl of the Wild pg. 65 (Zoophonia), Feybound pp. 36–37 (Trickster) e
Impossible Lands pg. 126. Casos em `scripts/builder-cases/bard.mjs`.

## Roteiro

| Etapa | O que foi conferido | Resultado |
| --- | --- | --- |
| Classe | CAR, 8 PV, proficiências de cada nível, as seis musas uma vez cada (a Warrior antiga vira a do Remaster) | Certo. O pré-requisito de musa nunca reprovava: corrigido |
| Origem | Nada próprio da classe | Certo |
| Atributos | CD e ataque de magia pelo CAR | Certo |
| Perícias | Occultism, Performance, 4 + INT; Bardic Lore | Certo |
| Características | Todas as da tabela no nível certo; o talento de cada musa | Certo |
| Talentos | Os 97 do catálogo, um por um: pré-requisito com e sem a musa e o que muda no build | Multifarious Muse, Martial Performance e outros: abaixo |
| Magias | Repertório, truques, espaços, duas de 10º rank no 19º, assinaturas, composições, reserva de foco | Faltava a magia da musa: corrigido |
| Equipamento | Kit da classe (couro batido, funda, rapieira, adaga, instrumento) | Certo |
| Companheiros | A classe não dá nenhum. Chorus Companion pede um companheiro maduro | Pré-requisito corrigido |
| Detalhes e Resumo | `sheet.build`: repertório com a magia da musa, foco, assinaturas | Certo |
| Bard Dedication | Musa sem talento nem magia, dois truques ocultos, perícias (trocadas se já treinadas), Whispers, Counter Perform, Occult Breadth, conjuração básica a mestre | Certo, salvo o pré-requisito de musa |

## Erros corrigidos

| O que o jogador via | Regra | Caso |
| --- | --- | --- |
| A magia da musa (Soothe, Fear, Sure Strike…) não entrava no repertório, sem aviso | Player Core pp. 94 e 98; Howl of the Wild pg. 65; Feybound pg. 36 | cada musa |
| Multifarious Muse pedia uma segunda escolha com qualquer talento de 1º nível, e com a Warrior não dava nada | Player Core pg. 101 | Multifarious Muse |
| Escolher a própria musa no Multifarious Muse passava sem aviso | Player Core pg. 101 | o mesmo |
| Talento de outra musa só dizia "confira" | Player Core pp. 98–107 e 216 | talento de musa |
| Loremaster Dedication não dispensava a musa enigma nos talentos adicionais do arquétipo | Advanced Player's Guide pg. 179 | o mesmo |
| Discordant Voice pedia para conferir a Courageous Anthem, que todo Bard tem; Chorus Companion, o companheiro maduro | Player Core pg. 107; Howl of the Wild pg. 65 | Discordant Voice |
| Martial Performance oferecia de graça Rallying Anthem ou Song of Strength | Player Core pg. 101 | Martial Performance |
| Deep Lore não somava uma magia por rank | Player Core pg. 107 | Deep Lore |
| Ultimate Polymath continuava pedindo assinaturas | Player Core pg. 107 | o mesmo |
| Faceless Trickster não dava Pest Form, Animal Form nem as assinaturas delas | Feybound pg. 37 | Faceless Trickster |
| Versatile Performance não valia nos pré-requisitos dos talentos de perícia | Player Core pg. 101 | Versatile Performance |
| Sete talentos sem efeito nos números não diziam o que fazer | Player Core pp. 101, 104 e 107; Impossible Lands pg. 126; Howl of the Wild pg. 65 | efeitos |

## Fica em aberto

- **Esoteric Polymath e Impossible Polymath**: o livro de magias ocultas e a magia do dia pedem um campo novo no build. Só há aviso.
- **Eclectic Skill**: a Ficha só soma o nível em perícia destreinada para outros talentos (`character-viewer/checks.ts`). Só há aviso.
- **Studious Capacity e Eternal Composition**: uso por dia e ação extra são de jogo. Só há aviso.
- **Versatile Signature e Eclectic Polymath**: a troca diária de assinatura ou de magia é feita à mão nas escolhas.
- **Bard sem musa escolhida ainda**: talento de musa segue em "confira", de propósito.
- **Automatic Knowledge com Assured Knowledge**: "expert in a skill with the Recall Knowledge action" segue em "confira".
