# Druid

Auditado do 1º ao 20º nível, com as nove ordens (Animal, Leaf, Storm, Untamed, Flame, Stone, Wave, Cultivation e Spore), contra
a AON. Casos em `scripts/builder-cases/druid.mjs`.

## Roteiro

| Etapa | O que foi conferido | Resultado |
| --- | --- | --- |
| Classe | PV 8, proficiências e subidas de cada nível (Player Core pp. 122–124); cada ordem com perícia, talento e magia | Cultivation e Spore sem a perícia: corrigido |
| Origem | Percurso automático de cada ordem, sem pendência nem escolha órfã | Certo |
| Atributos | Aumentos de criação, 5º, 10º, 15º e 20º, pelo percurso e pela matriz | Certo |
| Perícias | Natureza, a da ordem e os aumentos | Order Explorer treinava a perícia da outra ordem: corrigido |
| Características | Tabela da classe do 1º ao 20º; Voice of Nature pede a escolha e entrega o talento | Certo |
| Talentos | Os 102 talentos atuais no seletor, sem repetição e no nível certo; todos escolhidos um a um no 20º | Order Explorer, pré-requisitos e repetição: corrigidos |
| Magias | Espaços do 1º ao 20º, magia de cada ordem, reserva de foco, inatas e acesso | Quatro talentos errados: corrigidos |
| Equipamento | Druid Kit (Player Core pg. 268) e proficiência de armadura | Certo |
| Companheiros | Companheiro da ordem Animal até três especializações; familiar das ordens Leaf, Cultivation e Spore | Familiar não era cobrado: corrigido |
| Detalhes e Resumo | Idiomas, resistências e familiar na ficha compilada | Wildsong e resistências faltavam: corrigidos |

## Erros corrigidos

| O que o jogador via | Regra | Caso |
| --- | --- | --- |
| Cultivation e Spore não treinavam Ofício e Intimidação | Severed at the Root pg. 72 | Cada ordem dá a perícia… |
| O druida não conhecia o Wildsong | Player Core pg. 122 | O druida conhece o Wildsong… |
| O familiar da ordem Leaf era opcional, e nada pedia plant ou fungus; a Spore aceitava plant | Player Core pp. 125 e 127; Severed at the Root pg. 72 | A ordem Leaf cobra o familiar… |
| Order Explorer treinava uma perícia, não dava o talento de 1º nível e aceitava a própria ordem sem aviso | Player Core pg. 129 | Order Explorer dá… e Order Magic dá… |
| Talento de outra ordem só dizia "confira"; Cultivation e Spore não contavam como Leaf; a ordem Animal valia como "animal instinct"; "[Druid] animal order", "tempest surge order spell" e "a familiar" nunca eram entendidos | Player Core pp. 127–131; Severed at the Root pg. 72; Howl of the Wild pg. 56 | Pré-requisito de ordem… |
| Green Tongue não aceitava a Plant Empathy, nome atual da Green Empathy | Core Rulebook pg. 138 | Voice of Nature… |
| Advanced Elemental Spell dava as quatro magias, e não a da ordem | Secrets of Magic pg. 199 | Advanced Elemental Spell… |
| Resistência de metade do nível não aparecia na ficha (também em heranças de várias ancestralidades) | Player Core pg. 129; Secrets of Magic pg. 199 | Resistência de metade… |
| Fey Caller e Forgotten Presence não punham as magias na lista, e escolhê-las gerava aviso | Player Core pg. 131; Dark Archive Remastered pg. 65 | Fey Caller… (Forgotten Presence sem caso) |
| Grown of Oak ficava no rank 2; Plant Shape e True Shapeshifter não davam a magia diária | Player Core pp. 131, 133 e 135 | Grown of Oak e Plant Shape… (True Shapeshifter sem caso) |
| Specialized Companion repetido gerava aviso, assim como outros talentos "up to three times" | Player Core pg. 135 | Companheiro animal amadurece… |

Leshy Familiar Secrets (Player Core pg. 130) não tinha efeito visível: agora vira nota no familiar, porque a habilidade muda a cada dia.

## Fica em aberto

- **Páginas das ordens na AON:** a página Remaster de Cultivation e Spore não traz perícia, talento nem magia. Esses dados foram
  confirmados no JSON do Foundry.
- **Pré-requisito "horse animal companion":** segue "confira", porque o motor não lê o tipo do companheiro ao avaliar talentos.
- **Primal Howl:** a manobra não entra no bloco do companheiro; o jogador lê o talento.
- **Teto de repetição:** o app aceita repetir os talentos "up to three times" (ou cinco) e não avisa quando passa do limite.
- **Resistências com outra fórmula** (Skeletal Resistance, as da Hellknight, Irriseni Ice-Witch) e **graduações com ternário aninhado**
  (dedicações de Acrobat, Fan Dancer e Twilight Speaker): são do motor comum e pedem leitor de fórmula.
- **Telas:** a auditoria foi pelo motor e pela ficha compilada; nenhuma tela foi fotografada.
