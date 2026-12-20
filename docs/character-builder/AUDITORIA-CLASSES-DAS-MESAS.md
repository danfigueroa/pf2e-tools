# Auditoria do Criador para as classes das duas mesas

Esta auditoria responde se o Criador monta, sobe de nível e edita, pela regra do PF2e, os personagens das classes em
jogo. O escopo são as 9 classes das fichas publicadas e os arquétipos delas.

| Mesa | Personagem | Classe | Nível | Arquétipo |
| --- | --- | --- | --- | --- |
| Casa do Gordo | Brukuthur | Barbarian | 10 | Fighter |
| Casa do Gordo | Ceros | Ranger | 10 | Druid |
| Casa do Gordo | Eldarion | Rogue | 10 | Swashbuckler |
| Casa do Gordo | Ghan Buri | Fighter | 11 | Bastion |
| Casa do Gordo | Nathaniel | Magus | 10 | Wizard |
| Casa do Gordo | Thalos | Psychic | 10 (rascunho no 11º) | Chronoskimmer |
| Arton 1515 | Loki | Magus | 7 | Psychic |
| Arton 1515 | Miranda | Investigator | 7 | Inventor |
| Arton 1515 | Hearts Folly | Monk | 7 | Student of Perfection |
| Arton 1515 | Woyd | Cleric | 7 | nenhum |

## Método

Os rascunhos reais (`character_builds`) foram compilados contra o catálogo publicado (2026.12.7), só para leitura.
Depois, sem os ajustes "(da Ficha)", o resultado foi comparado com a ficha publicada (`sheets`). Cada diferença foi
levada até a causa no importador ou no motor, pelo export do Pathbuilder de `public/characters/`.

**Resultado geral.** Quase toda ficha tem perícias ou proficiência de conjuração um ou dois graus abaixo da publicada.
A diferença fica coberta por ajustes "(da Ficha)" com o motivo "o Criador ainda não calcula isto sozinho". Esses ajustes
congelam o número: ao subir de nível, a perícia não acompanha a progressão.

## Achados

### 1. Additional Lore não sobe sozinho

[Additional Lore, Player Core pg. 252](https://2e.aonprd.com/Feats.aspx?ID=5114): treina um Lore e dá "an additional
skill increase" para ele no 3º, 7º e 15º. O talento pode ser escolhido mais de uma vez.

O motor não pergunta qual Lore o talento treina e não dá os aumentos próprios. Além disso, acusa `DUPLICATE_FEAT` na
segunda escolha. O importador gasta os aumentos da classe nesses Lores, e as perícias de verdade ficam abaixo da ficha.
Afeta Ceros (duas vezes: Elfos e Academia, mestre no 10º), Miranda e Hearts Folly. Só existia o caso especial do Warfare
Lore do War Mage.

### 2. Treinos da origem e da classe que o importador não traz

- A divindade do Cleric ([Cleric, Player Core](https://2e.aonprd.com/Classes.aspx?ID=33)) treina a perícia divina. Sem
  ela (`class-deity` pendente no Woyd), o importador treina a perícia com o aumento do 3º.
- O Lore do antecedente legado (Scholar do Nathaniel) também acaba treinado por um aumento da classe.
- Algumas escolhas de ChoiceSet ficam sem valor: `specialtyCrafting`, `druidicOrder`, `ancestralParagon`,
  `basicWilding`, `basicBreakthrough`, `consciousMind` e `arcaneSchool`.

### 3. Proficiência de escolha

[Canny Acumen, Player Core pg. 253](https://2e.aonprd.com/Feats.aspx?ID=5130) deixa o personagem especialista numa
salvaguarda ou em Percepção à escolha, e mestre no 17º. A Fortitude da Miranda fica treinada no motor e especialista na ficha.

### 4. Proficiência de conjuração inata

Quem conjura magia inata usa a proficiência de conjuração da tradição: treinado, no mínimo
([Innate Spells, Player Core pg. 298](https://2e.aonprd.com/Rules.aspx?ID=2232)). O retrato deixa `castingArcane`, `castingOccult` e
`castingPrimal` em 0 quando a inata vem de talento: Arcane Sense, Pinch Time, Radiant Circuitry e os talentos do
Student of Perfection. Afeta Brukuthur, Ceros, Miranda, Thalos e Hearts Folly.

### 5. Talentos do catálogo guardados como caseiros

O Pathbuilder corta o prefixo regional do nome: Shory Aeromancer, Saoc Astrology, Farabellus Flip e Kreighton's
Cognitive Crossover chegam sem ele. Outros talentos, como Pinch Time, Ancestral Suspicion, Radiant Circuitry, Advanced
Targeting System, Uncanny Awareness, Perfect Strike, Perfect Ki Adept, Hydra's Bond, Wavetouched Paragon, Devoted
Guardian, Steady Spellcasting e Arcane Propulsion, entraram nos rascunhos antes de o catálogo trazer o legado. Todos
ficaram `custom:` e sem efeito calculado.

### 6. Talento de classe na vaga de arquétipo

Shielded Stride e Reflexive Shield estão na lista do Bastion (`feats/archetype/bastion`). Mesmo assim, a vaga de
arquétipo do Ghan Buri os recusa ("não é arquétipo livre").

### 7. Pré-requisitos e tetos

Eldarion (Shadow Mark, Swift Sneak, Foil Senses), Ghan Buri (Impeccable Crafting, `SKILL_RANK_CAP` no 11º), Brukuthur e
Nathaniel (Magical Crafting) e Loki (Pickpocket) falham pré-requisitos de perícia. A conferência acontece depois de 1 e 2,
porque é consequência dos graus errados.

### 8. Magias

- O grimório do Magus não chega na importação (Nathaniel e Loki: `spells:class:book:*` e `SPELL_NOT_KNOWN`).
- O Loki tem seis preparações para cinco vagas.
- O Thalos tem as assinaturas do Psychic pendentes.
- O Nathaniel tem os espaços de rank 1 a 3 pendentes.
- Os pontos de foco legados do Loki e do Thalos ficam abaixo da ficha.

### 9. Origem

- Os atributos do Dromaar e a CA e o arco do Hearts Folly estão errados.
- O tamanho do Fleshwarp do Loki está pendente.
- O Brukuthur tem herança, treinos do 1º e `FLAW_TWICE` pendentes.
- O Nathaniel tem uma escolha órfã: Robust Health no 11º.

### 10. Idiomas

O aviso `LANGUAGE_TOO_MANY` aparece em quase todo o elenco. Falta conferir se Multilingual e os idiomas dados por talento
e por herança entram na conta.

## Estado

| Achado | Correção | Commit |
| --- | --- | --- |
| 1 | — | — |
| 2 | — | — |
| 3 | — | — |
| 4 | — | — |
| 5 | — | — |
| 6 | — | — |
| 7 | — | — |
| 8 | — | — |
| 9 | — | — |
| 10 | — | — |
