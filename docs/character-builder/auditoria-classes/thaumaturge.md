# Thaumaturge

Auditado do 1º ao 20º nível, com os onze implementos, contra a AON (Dark Archive Remastered; Shield, de Battlecry!; Censer,
de Cheliax, The Infernal Inheritance). A classe e os implementos legados não aparecem no seletor. Casos em
`scripts/builder-cases/thaumaturge.mjs`.

## Roteiro

| Etapa | O que foi conferido | Resultado |
| --- | --- | --- |
| Classe | PV 8, CHA, Percepção, salvaguardas, CD de classe, ataques e defesas de cada nível (Dark Archive Remastered pg. 31) | Certo |
| Implementos | 1º, 5º e 15º sem repetir; adept no 7º, o outro no 11º; paragon no 17º | Escolhas certas; o adept do 11º e o do Intense Implement não iam à Ficha: corrigido |
| O que cada implemento dá | Shield Block, tipo de dano da Wand, perícias do Tome e da Regalia, ações | Faltava tudo, menos o item da Weapon e do Shield: corrigido ou avisado |
| Perícias | Esoteric Lore e aumentos | Esoteric Lore e os aumentos do 9º e do 17º não existiam: corrigido |
| Talentos de classe | Os 42 atuais, no nível certo e sem repetição | Pré-requisitos de implemento e de fraqueza e limite de investidos: corrigidos |
| Ações | Exploit Vulnerability, Intensify Vulnerability e as dos implementos | As dos implementos faltavam: corrigido |
| Arquétipo | Dedicação e os seis talentos dela | Implement Initiate, Magical Knowledge e Resolute: corrigidos |
| Familiar | Familiar, Enhanced e Incredible Familiar | Certo |

A classe não tem talentos de pacto nem diabólicos: o que há deste tipo é o implemento Censer.

## Erros corrigidos

| O que o jogador via | Regra | Caso |
| --- | --- | --- |
| Esoteric Lore não existia no Criador nem na Ficha | Dark Archive Remastered pg. 31 | Esoteric Lore vem… |
| Faltava um aumento de perícia no 9º e outro no 17º | Dark Archive Remastered pg. 31 | Thaumaturgic Expertise… |
| A Ficha não dizia qual implemento virou adept no 11º nem com o Intense Implement | Dark Archive Remastered pp. 31 e 47 | Os 11 implementos… |
| O implemento Shield não dava Shield Block e aceitava calado um escudo de torre | Battlecry! pg. 73 | Shield dá… |
| Wand não pedia o tipo de dano do Fling Magic | Dark Archive Remastered pg. 41 | Wand pede… |
| Nada dizia o que o Tome, a Regalia e o Implement's Empowerment somam | Dark Archive Remastered pp. 31, 39 e 40 | Tome, Regalia… |
| Nada dizia quantos pergaminhos, talismãs e rituais se tem, nem o voo do Implement's Flight | Dark Archive Remastered pp. 43–47 | Talentos de esoterica… |
| Thaumaturge's Investiture não mudava o limite de 10 itens investidos (o mesmo valia para o Incredible Investiture de qualquer classe) | Dark Archive Remastered pg. 45; Player Core pg. 256 | Thaumaturge's Investiture… |
| A aba Ações não tinha a ação do implemento (Ring Bell, Fling Magic…) | Dark Archive Remastered pp. 36–41 | Aba Ações… |
| Esoteric Reflexes, Share Weakness, Sympathetic Vulnerabilities e Twin Weakness só diziam "confira" | Dark Archive Remastered pp. 45 e 46 | Os 42 talentos… |
| Magical Knowledge não fazia nada, Resolute não subia a Vontade, e a Ficha não recebia Glimpse Vulnerability nem o implemento | Dark Archive Remastered pg. 49 | Arquétipo… |

## Fica em aberto

- **Ficha Virtual, Esoteric Lore:** `loreCheck` soma sempre INT. O Criador publica a diferença para CHA em
  `mods['Esoteric Lore']`, e o total sai certo. Se a Ficha passar a ler o atributo do Lore, tire essa linha do `export.ts`.
- **Ficha Virtual, especialização crítica:** no 5º ela a oferece a todo Thaumaturge, com a nota "Só com o implemento Arma", mesmo
  sem esse implemento.
- **Ficha Virtual, dano:** Implement's Empowerment, Exploit Vulnerability e Glimpse Vulnerability não entram no golpe; o Criador avisa dos
  que têm número fixo.
- **Aba Equipamento:** o medidor de investidos e o aviso dela seguem em 10. O motor já entrega `compiled.equipment.investedMax`.
- **Tome:** as duas perícias mudam a cada dia e só estão no aviso; marcá-las na ficha pede tela própria.
- **Implement Initiate com Shield ou Weapon:** não pede qual escudo ou arma é o implemento.
- **Thaumaturge Dedication:** "if you were already trained in these" pode querer dizer a perícia escolhida ou as quatro. O Criador dá a
  troca assim que a escolhida já é treinada.
- **Magical Knowledge:** os dois talentos de perícia deveriam ser das perícias escolhidas; o seletor oferece todos, como no Skill Mastery.
- **Glimpse Vulnerability** não está no catálogo de ações: aparece na Ficha como característica e num aviso, e não na aba Ações.
