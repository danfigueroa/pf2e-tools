# Wizard

Conferido contra a AON (Player Core pp. 192–205, Core Rulebook pp. 205–213, Rival Academies, Battlecry!), do 1º ao 20º nível.
Casos em `scripts/builder-cases/wizard.mjs`.

| Etapa | O que foi conferido | Resultado |
| --- | --- | --- |
| Classe | INT, 6 PV, proficiências de cada nível; 29 escolas × 20 níveis (vagas, currículo por rank, foco inicial e avançado); todas as teses; War Mage e Runelord | Corrigido: ramos, pecados, tese pedida à toa |
| Origem | Treino repetido de Arcana pelo antecedente vira perícia à escolha | Certo |
| Atributos | Aumentos de criação e do 5º, 10º, 15º e 20º, na ficha de um personagem que sobe até o 20º | Certo |
| Perícias | Arcana + 2 + INT | Certo |
| Características | Cada uma no nível da tabela; as que mandam escolher abrem a escolha | Certo |
| Talentos | Os da AON no seletor, no nível certo; pré-requisitos de vínculo arcano, escola e reserva de foco | Corrigido: Spell Mastery repetido, vínculo arcano no War Mage, vagas a mais |
| Magias | Vagas, currículo, grimório por nível, foco, Unified Magical Theory | Corrigido: tradição da magia do currículo, nota da Unified Magical Theory, avisos |
| Equipamento | Wizard's Kit (preço e itens); polearm e spear do Runelord, só pela leitura do código | Certo |
| Companheiros | Familiar da Improved Familiar Attunement, com e sem Enhanced Familiar | Números certos; corrigido um aviso falso |
| Detalhes e Resumo | Idioma Thassilonian do Runelord; `sheet.build` com escola, ramo, pecado, tese, vagas e currículo | Corrigido: ramo e pecado não chegavam |

## Erros corrigidos

Cada um falha no caso indicado quando a correção é desfeita.

| O que o jogador via | Regra | Caso |
| --- | --- | --- |
| Na School of Rooted Wisdom, o ramo aparecia como "Compendium.pf2e…" e não somava magia: a vaga de 9º do currículo ficava sem opção | Rival Academies pg. 68 | School of Rooted Wisdom |
| No Runelord, o pecado não dava currículo nem magia de foco, e a Personal Runewell vinha no 1º nível em vez do 8º | Rival Academies pg. 114 | Runelord: o pecado… |
| Magia do próprio currículo fora da lista arcana avisava "tradição errada" e não aparecia no grimório | Rival Academies pg. 114 | Magia do currículo fora da lista |
| War Mage e Runelord pediam uma tese arcana, e a escolhida antes seguia valendo (dava familiar) | Battlecry! pg. 68; Rival Academies pg. 114 | War Mage e Runelord não pedem tese |
| War Mage escolhia talento que exige o vínculo arcano e só via "confira" | Battlecry! pg. 68; Player Core pg. 202 | War Mage não tem vínculo arcano |
| Cantrip Expansion não dava os dois truques, nem os talentos de 20º o espaço de 10º, em nenhuma classe conjuradora | Player Core pp. 101 e 205 (e a página de cada talento em `FEAT_SLOTS`) | Cantrip Expansion… |
| Spell Mastery aparecia duas vezes. A mesma causa repetia Unstoppable Juggernaut, Ultimate Flexibility, Form Lock, Master of Many Styles e Water Step | Player Core pg. 205 | Spell Mastery aparece uma vez |
| Spell Blending, Staff Nexus, o talento diário da Experimental Spellshaping, Spell Mastery, Sin Reservoir e as escolas legadas não mudavam nada e não avisavam | Player Core pp. 195 e 205; Rival Academies pg. 117; Core Rulebook pp. 207–210 | Tese ou escola que muda as magias do dia |
| Improved Familiar Attunement avisava que o efeito não soma, e ele soma | Player Core pg. 195 | Improved Familiar Attunement |
| Unified Magical Theory falava de "magias do currículo" que ela não tem | Player Core pg. 200 | Unified Magical Theory |

## Fica em aberto

- **Drain Bonded Item na Ficha**: não há ação nem contador, inclusive a vez por rank da Unified Magical Theory. É da Ficha Virtual, não do Criador.
- **Spell Blending, Staff Nexus e Spell Mastery** só avisam: a troca de vagas muda a cada dia e pede tela própria. `bonusSlots` existe no estado, sem tela.
- **Escolas legadas** só avisam: o Remaster não tem escola nas magias para saber quais cabem na vaga a mais.
- **Personal rune do Runelord** (cajado com as magias do pecado) segue como aviso.
- **Truque do currículo**: o Criador o conta entre os dez truques do grimório. O texto não deixa claro se ele vem à parte; nada mudou.
- **Wizard Dedication com a School of Thassilonian Rune Magic**: não verificado.
