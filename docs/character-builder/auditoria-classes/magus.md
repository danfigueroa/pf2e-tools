# Magus

Conferido contra a AON do 1º ao 20º nível, na versão Remaster da classe (Impossible Magic pp. 8–25 e 88), com os estudos do Tian Xia
Character Guide e do Rival Academies e as dedicações de Wizard (Player Core) e Psychic (Dark Archive Remastered). Casos em
`scripts/builder-cases/magus.mjs`.

| Etapa | O que foi conferido | Resultado |
| --- | --- | --- |
| Classe | A versão vigente (não a do Secrets of Magic), 8 PV, proficiências de cada nível; os dez estudos, uma vez cada | Certo |
| Origem | Percurso automático e a dos dois personagens das mesas | Corrigido: Uncanny Awareness não entrava nos sentidos |
| Atributos | Força ou Destreza como chave; percurso automático | Certo |
| Perícias | Aumentos por nível; Arcana repetida nas dedicações | Certo |
| Características | Cada uma no nível da tabela; Shield Block e Cat Fall dos estudos | Corrigido: magias estudiosas |
| Talentos | Todos os da classe na AON estão no seletor; pré-requisito de cada um com cada estudo; arquétipo Magus | Corrigido: pré-requisito de estudo, Spell Crash, Spellstriker, Arcane Fists |
| Magias | Espaços, truques e livro por nível; magia conflux e foco de cada estudo; Force Fang, Runic Impression e as outras dadas por talento; Wizard e Psychic | Corrigido: livro |
| Equipamento | Ataque e dano da arma e do punho | Corrigido: dado do punho |
| Companheiros | Familiar e Enhanced Familiar | Certo |
| Detalhes e Resumo | `sheet.build` com estudo, vagas, foco e sentidos; a aba Ações traz Spellstrike e Arcane Cascade | Certo |

## Erros corrigidos

Cada um falha no caso indicado quando a correção é desfeita.

| O que o jogador via | Regra | Caso |
| --- | --- | --- |
| As magias estudiosas (Gecko Grip, Haste, Fly e as três do estudo) não entravam no livro: gastavam as escolhas do jogador, e a que não é arcana (Whirling Scarves) saía como inválida | Impossible Magic pp. 9 e 13–14; Tian Xia Character Guide pg. 112; Rival Academies pg. 82 | Magias estudiosas…; Magia estudiosa se prepara… |
| Talento que pede um estudo híbrido ficava em "confira" para quem tem outro, em vez de reprovar | Impossible Magic pp. 19 e 88 | Pré-requisito de estudo híbrido |
| Spell Crash pedia para conferir duas condições de uso, sempre | Impossible Magic pg. 21 | Spell Crash… |
| Quem pegava Spellstriker pelo arquétipo seguia reprovado em Expansive Spellstrike e nos outros que pedem Spellstrike | Impossible Magic pp. 17 e 88 | Spell Crash… |
| O punho ficava em 1d4 com Arcane Fists, Martial Artist, Spirit Warrior, Mummy, Hand of the Lich, Ferrousoul, Warrior Automaton e Warrior Jotunborn | Impossible Magic pg. 16 e as páginas em `D6_FIST` (`compile.ts`) | Arcane Fists… (os três primeiros) |
| Standby Spell e Arcane Shroud não diziam que há magias a escolher | Impossible Magic pp. 22 e 24 | Standby Spell… |
| Uncanny Awareness não dava o motion sense | Ancestry Guide pg. 93 | Uncanny Awareness |

## Fica em aberto

- **Ficha antiga com a estudiosa já escrita no livro**: ela continua contando como escolha. Tirá-la do livro abre a vaga, e a magia
  volta sozinha como concedida.
- **Standby Spell e Arcane Shroud** só avisam: falta uma escolha que exclua as já marcadas e chegue à Ficha.
- **Efeito dos estudos na Arcane Cascade** (velocidade, PV temporários, dado do cajado) só avisa: depende da postura.
- **Reloading Cascade** (Volatile Spark) não aparece na aba Ações: a ação não está no catálogo. O texto está no estudo.
- **Punho sem inventário**: as listas de itens só carregam com algum item, e sem elas o punho não entra nos golpes do Criador.
- **Kreighton's Cognitive Crossover** (PFS Guide pg. 119) não pede as duas perícias.
- **Na Ficha** (`character-viewer/magus.ts`, fora desta auditoria): `STUDY_SPELLS` não tem Aloof Firmament, Unfurling Brocade nem
  Resurgent Maelstrom, então as estudiosas deles não são reconhecidas; e o Spellstrike do arquétipo (Spellstriker) não aparece.
