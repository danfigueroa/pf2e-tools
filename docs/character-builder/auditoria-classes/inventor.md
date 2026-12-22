# Inventor

Conferido contra a AON do 1º ao 20º nível, na versão Remaster da classe (Guns & Gears Remastered pp. 14–33), com a Munitions Master
do Battlecry! (pp. 64–65) e os talentos do Tian Xia Character Guide (pp. 110–111). A edição de 2021 não aparece no seletor. Casos em
`scripts/builder-cases/inventor.mjs`; as contas do traje e da arma ficam em `engine/inventor.ts`.

| Etapa | O que foi conferido | Resultado |
| --- | --- | --- |
| Classe | A versão vigente, 8 PV, as quatro inovações e as modificações dos três degraus | Corrigido: traje, arma, requisitos entre modificações, Offensive Boost do morteiro |
| Origem | Só o percurso automático | Certo |
| Atributos | Inteligência como chave; percurso automático | Certo |
| Perícias | Crafting perito no 3º, mestre no 7º e lendário no 15º; 3 + INT perícias | Certo |
| Características | Proficiências nível a nível, CD de classe (adiantada na Munitions Master), Reconfigure, Overdrive | Corrigido: especialização maior, nomes de Resolve, Alertness e Juggernaut |
| Talentos | Os 54 da classe na AON estão no seletor; pré-requisito com cada inovação; Munitions Master | Corrigido: pré-requisitos, Gadget Specialist, Boost Modulation, Diving e Soaring Armor, Visual Fidelity |
| Magias | A classe não conjura | Não se aplica |
| Equipamento | Armadura, golpes, runas e fórmulas da inovação | Corrigido: traje e arma |
| Companheiros | Constructo inicial, avançado, incrível e paragon; modificações | Corrigido: torre com o lançador do Manifold Modifications |
| Detalhes e Resumo | `sheet.build` com o traje, a arma e o dano extra; a aba Ações traz Overdrive e Explode | Certo |

## Erros corrigidos

Cada um falha no caso indicado quando a correção é desfeita.

| O que o jogador via | Regra (Guns & Gears Remastered, salvo indicação) | Caso |
| --- | --- | --- |
| Greater Weapon Specialization não dobrava o dano no 15º, também para Monk, Barbarian, Gunslinger e Investigator | pp. 15 e 105; Player Core 2 pp. 70, 100 e 114 | Especialização maior… |
| Resolve e Juggernaut iam para a ficha com outro nome, e a Iniciativa não subia o sucesso a crítico | pg. 15 | Especialização maior… |
| O Power Suit e o Subterfuge Suit não existiam: a inovação de armadura ficava sem armadura | pg. 16 | Traje da inovação… |
| Resistências, Speed e Hyper Boosters, Heavy Construction, Diving e Soaring Armor e Visual Fidelity não mudavam nada, sem aviso | pp. 16–17, 26, 27 e 30 | Modificações do traje…; Traje da inovação… |
| Hyper Boosters, Energy Barrier, Incredible Resistance e Physical Protections apareciam sem a modificação que exigem; as de um traje, para o outro | pp. 16–17 | Modificação que exige outra… |
| A inovação de arma não mudava o golpe: dado, alcance, traços, runa a mais, proficiência da arma avançada | pp. 17–20 | Arma marcada… |
| O Offensive Boost e o Persistent Boost não entravam no dano, e a Munitions Master nem escolhia o dela | pp. 15 e 31; Battlecry! pg. 64 | Offensive Boost…; Arma marcada… |
| Talento de outra inovação ficava em "confira" em vez de reprovar; "construct companion" e "initial modification", sempre em "confira" | pp. 24–32; Tian Xia Character Guide pp. 110–111 | Pré-requisitos… |
| Com o lançador vindo do Manifold Modifications, a torre não podia ser escolhida | pg. 17 | Construto… |
| Gadget Specialist não dizia quantas fórmulas e gadgets; Boost Modulation aceitava impulso repetido | pp. 26, 28 e 29 | Gadget Specialist… |

## Fica em aberto

- **Traços da arma da inovação na Ficha**: a ficha não leva os traços do golpe, só o nome da arma. O Criador os mostra e avisa quais anotar.
- **Overdrive e o que depende dele** (dano, +2 das resistências, +10 pés): valem por um minuto; ficam no texto.
- **Light mortar** só em aviso, com os números: a Ficha não tem bloco de arma de cerco. As outras modificações dele ficam no texto.
- **Traços à escolha do Complex Simplicity**: só aviso, sem campo de escolha.
- **Dual-Form Weapon e Built-In Tools**: a segunda configuração e as ferramentas embutidas não são modeladas.
- **Runa a mais do Rune Capacity**: o motor aceita e exporta, mas a bancada da aba Equipamento ainda conta os espaços pela potência.
- **Master Siege Engineer** (pg. 129) pede Artillerist Dedication e reprova a Munitions Master, embora o arquétipo o liste como talento
  adicional: as fontes não dizem se o pré-requisito cai.
- **Ficha antiga de Inventor** abre com o traje ou a arma por escolher.
