# Sorcerer

Conferido contra a AON (Player Core 2 pp. 144–157 e 181–182, Player Core, Advanced Player's Guide e os livros das linhagens fora
do Player Core 2), do 1º ao 20º nível. Casos em `scripts/builder-cases/sorcerer.mjs`.

| Etapa | O que foi conferido | Resultado |
| --- | --- | --- |
| Classe | CAR, 6 PV, proficiências de cada nível; as 18 linhagens vigentes, uma vez cada, e as do Core Rulebook em ficha antiga | Certo |
| Origem | Só o percurso automático e a divindade (Blessed Blood) | Certo |
| Atributos | Só o percurso automático do 1º ao 20º | Certo |
| Perícias | As duas perícias de cada linhagem; a repetida na dedicação | Corrigido: cinco linhagens sem perícia, Draconic, dedicação |
| Características | Cada uma no nível da tabela; exemplar, elemento e gênio | Corrigido: a Draconic pedia uma perícia no lugar do exemplar |
| Talentos | Os 117 da AON no seletor, no nível certo; efeito e pré-requisito de cada um | Corrigido: Crossblooded, Evolutions, Soulsight, Blessed Blood, pré-requisitos |
| Magias | Tradição, dons por rank, foco inicial, avançada e maior, vagas, repertório e assinaturas | Corrigido: tradição de oito linhagens, 10º rank, Greater Mental Evolution, assinaturas extras |
| Equipamento | Sorcerer Kit (itens e preço) contra Player Core 2 pg. 277, pela leitura da tabela | Certo |
| Companheiros | Familiar do talento Familiar | Certo |
| Detalhes e Resumo | `sheet.build` com linhagem, tradição, vagas e foco | Corrigido: exemplar, elemento e gênio não chegavam |

## Erros corrigidos

Cada um falha no caso indicado quando a correção é desfeita.

| O que o jogador via | Regra | Caso |
| --- | --- | --- |
| Aberrant, Diabolic, Fey, Undead e Psychopomp não treinavam perícia nenhuma | Player Core 2 pp. 149–152; Advanced Player's Guide pg. 138 | Cada linhagem… |
| Genie, Nymph, Psychopomp, Shadow, Phoenix, Wyrmblessed e Harrow perguntavam a tradição, com as quatro abertas | Páginas de cada linhagem, em `bloodlineGifts.ts` | Cada linhagem… |
| Na Draconic a escolha era uma perícia, a tradição era pedida de novo e a segunda perícia não treinava; sem a tradição, faltavam os dons de 2º, 5º e 8º | Player Core 2 pp. 150–151 | Draconic |
| A Sorcerer Dedication não treinava as perícias da linhagem e não pedia o exemplar da Draconic | Player Core 2 pg. 181 | Sorcerer Dedication |
| No 19º nível só cabia uma magia de 10º rank no repertório, em vez de duas; igual no Bard, no Oracle e no Psychic | Player Core 2 pp. 144 e 128; Player Core pg. 94; Dark Archive (Remastered) pg. 9 | Repertório; Bard, Oracle e Psychic |
| Greater Mental Evolution não dava magia nenhuma | Player Core 2 pg. 157 | Repertório |
| Signature Spell Expansion não dava as duas assinaturas, e as escolhidas saíam como inválidas | Player Core 2 pg. 154 | Signature Spell Expansion |
| Crossblooded Evolution dava a magia de foco da outra linhagem e um ponto de foco, e aceitava a própria linhagem sem avisar | Player Core 2 pg. 154 | Crossblooded Evolution |
| Arcane e Occult Evolution não davam a perícia à escolha; Soulsight (também do Bard) não dava spiritsense | Player Core 2 pg. 153; Player Core pg. 105 | Arcane e Occult Evolution |
| Blessed Blood não liberava as magias da divindade | Gods & Magic pg. 104 | Talento que muda as magias |
| Divine, Primal, Arcane e Occult Evolution, Ancestral Mage e Greater Crossblooded Evolution mudam as magias e não avisavam | Player Core 2 pp. 153 e 157; Advanced Player's Guide pg. 140 | Talento que muda as magias |
| "Bloodline spell", tradição da linhagem e Dispel Magic no repertório ficavam sempre em "confira"; o talento de outra tradição não reprovava | Player Core 2 pp. 153–156 | Pré-requisitos |
| Expert e Master Sorcerer Spellcasting reprovavam quem tinha a perícia certa da linhagem | Player Core 2 pg. 182 | Pré-requisitos |
| A ficha dizia só "Draconic", "Elemental" ou "Genie", sem a opção escolhida | Player Core 2 pp. 150–151; Advanced Player's Guide pg. 138 | A ficha diz… |

O caso "Ficha com a linhagem do Core Rulebook" guarda um erro desta própria auditoria: a primeira correção do Crossblooded tirava
a magia de foco das fichas antigas.

## Fica em aberto

- **Espaço a mais da Divine e da Primal Evolution** só avisa: serve a duas magias fixas e pede uma vaga restrita, como a da Fonte Divina.
- **Greater Crossblooded Evolution e Ancestral Mage** só avisam: falta uma escolha que ponha a magia no repertório já elevada.
- **Magia ou assinatura do dia** (Arcane e Occult Evolution) só avisa: muda a cada preparação.
- **Blessed Blood** libera todas as magias da divindade; o limite de três fica no aviso.
- **Bloodline Mutation** pede sentido e tipo de dano, mas não os traços de criatura; voo, natação e resistência não foram conferidos.
- **Blood magic** aparece como o aviso genérico "tem um efeito que o app não soma" em quase toda linhagem, e em nada nas que vêm sem regra.
- **Dragão "sky"**: o Foundry o traz duas vezes. Vale o divino (Draconic Codex pg. 164); quem quer o legado escolhe "Arcano".
- **Talentos legados no seletor**: Dangerous Sorcery, Consume Spell e Bloodline Wellspring aparecem por não terem sucessor na AON. O
  primeiro repete o que a Sorcerous Potency já dá. A escolha entre edições fica em `remaster.ts`, fora desta auditoria.
- **Dons das linhagens legadas** seguem a versão impressa (Burning Hands, True Seeing), e os da Genie que dependem do gênio, a do Remaster.
