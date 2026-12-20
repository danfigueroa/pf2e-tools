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
