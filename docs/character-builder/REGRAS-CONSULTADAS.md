# Regras consultadas e leituras decididas

Este arquivo guarda as regras cujo texto na AON admite mais de uma leitura. Para cada uma, registra o texto, a leitura
adotada e o motivo. Antes de mudar o motor numa regra listada aqui, leia a entrada dela. Se uma regra nova cair no mesmo
caso, acrescente-a com o texto da AON, o livro e a página.

## Reborn Soul: um aumento para cada Lore

**Fontes.** [Reborn Soul, Dark Archive (Remastered) pg. 176](https://2e.aonprd.com/Backgrounds.aspx?ID=590); o legado
é a [mesma página do Dark Archive](https://2e.aonprd.com/Backgrounds.aspx?ID=327), com o mesmo texto.

> You become trained in two Lore skills, which you and your GM choose from Lore skills associated with your past life.
> At 3rd level, 7th level, and 15th level, you receive skill increases, which you can apply only to these Lore skills.

**A dúvida.** "Skill increases", no plural, admite duas leituras:

- um aumento em cada um dos três níveis, à escolha entre os dois Lores (três aumentos no total);
- um aumento para **cada** Lore em cada nível (seis no total).

**Leitura adotada: um aumento para cada Lore, automático.** O texto segue o molde do
[Additional Lore, Player Core pg. 252](https://2e.aonprd.com/Feats.aspx?ID=5114):

> Choose a Lore skill subcategory. You become trained in it. At 3rd, 7th, and 15th levels, you gain an additional skill
> increase you can apply only to the chosen Lore subcategory.

Para um Lore, o Additional Lore dá "an additional skill increase", no singular, nos mesmos três níveis. O Reborn Soul dá
dois Lores e "skill increases", no plural. O plural acompanha os dois Lores, então o antecedente equivale a dois
Additional Lore.

O Pathbuilder modela o antecedente assim: dois Additional Lore. O sistema do Foundry não automatiza o antecedente (sem
`rules` nem `trainedSkills`). A mesa aprovou esta leitura.

**No motor.** Os dois Lores sobem sozinhos: treinado no 1º, especialista no 3º, mestre no 7º e lendário no 15º. Esses
aumentos não têm vaga nem pendência e não gastam aumento da classe. Se um aumento da classe já tiver levado o Lore ao
teto do nível, o automático se perde e gera o aviso `SKILL_RANK_CAP`. A tabela fica em `BACKGROUND_LORES`, em
`engine/skills.ts`. A importação do Pathbuilder desconta esses degraus antes de distribuir os aumentos da classe.

## Additional Lore escolhido depois do 3º ou do 7º

**Fonte.** [Additional Lore, Player Core pg. 252](https://2e.aonprd.com/Feats.aspx?ID=5114): "At 3rd, 7th, and 15th
levels, you gain an additional skill increase you can apply only to the chosen Lore subcategory."

**Leitura adotada: retroativa.** Quem pega o talento no 4º ou no 10º recebe os aumentos dos níveis já passados, como o
Pathbuilder faz (Ceros: Academia e Elfos mestres no 10º). O texto não limita aos níveis futuros, e a regra geral de
benefício por nível (o personagem tem o que o nível dele concede) vale aqui.

## Perícia das ordens druídicas da Druid Dedication

**Fonte.** As ordens do Remaster ([Player Core pg. 130–133](https://2e.aonprd.com/Classes.aspx?ID=34)) dizem a perícia
no texto, não numa regra estruturada; as legadas (Advanced Player's Guide, Secrets of Magic) idem. A Druid Dedication
treina Natureza e a perícia da ordem; a que já estiver treinada vira um treino à escolha.

**Leitura adotada.** Tabela fixa no motor (`ORDER_SKILLS`): Animal Atletismo, Leaf Diplomacia, Storm Acrobacia,
Untamed/Wild Intimidação, Flame Acrobacia, Stone Ofício, Wave Medicina.

## Reserva de foco do Psychic e do Monk

**Fontes.** [Psychic, Player Core 2](https://2e.aonprd.com/Classes.aspx?ID=58): "Psi Cantrips and Amps" dá 2 pontos;
Clarity of Focus soma 1. [Psychic Dedication / Psi Development](https://2e.aonprd.com/Feats.aspx?ID=3707) dá 1 ponto.
[Monk, Player Core 2](https://2e.aonprd.com/Classes.aspx?ID=61): as magias de qi são divinas ou ocultas, à escolha.

**Leitura adotada.** Reserva = maior entre as concessões, sem passar de 3; tradição do qi do Monk como escolha
(`focus-tradition`).

## Conjuração inata

**Fonte.** [Innate Spells, Player Core pg. 298](https://2e.aonprd.com/Rules.aspx?ID=2232): magia inata usa a
proficiência de conjuração da tradição, no mínimo treinado.

**Leitura adotada.** O grau é o maior entre treinado e o da conjuração da classe. O Pathbuilder às vezes põe outro grau
(Ceros, Thalos); a diferença fica em `parity-known.json`.

## Magus do Remaster sem Studious Spells

**Fonte.** [Magus, Impossible Magic pg. 9](https://2e.aonprd.com/Classes.aspx?ID=66): a tabela dá 2 espaços por rank
e não tem mais Studious Spells; o legado (Secrets of Magic) tinha.

**Leitura adotada.** Só os espaços da tabela do Remaster; a magia preparada além deles sai como `SPELL_NOT_KNOWN`.

