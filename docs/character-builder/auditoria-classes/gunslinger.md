# Gunslinger

Conferido contra a AON do 1º ao 20º nível, na versão Remaster da classe (Guns & Gears Remastered pp. 104–119), com o arquétipo
(pg. 127), o Spellshot (pp. 140–141) e o Way of the Triggerbrand (Impossible Lands pp. 107–108, legado sem edição nova). A edição de 2021
e os caminhos dela não aparecem no seletor. Casos em `scripts/builder-cases/gunslinger.mjs`; as regras próprias, em `engine/gunslinger.ts`.

| Etapa | O que foi conferido | Resultado |
| --- | --- | --- |
| Classe | A versão vigente, 8 PV, os seis caminhos com recarga e três façanhas | Certo |
| Origem | Só o percurso automático | Certo |
| Atributos | Destreza como chave; Inteligência na CD de classe do Spellshot | Corrigido: aviso falso |
| Perícias | 3 + INT, a do caminho e a de reposição | Certo na classe; corrigido na dedicação |
| Características | Percepção, salvaguardas, defesa, CD e ataques nível a nível; especialização no 7º e no 15º | Corrigido: Slinger's Precision e arma de combinação |
| Talentos | Os 80 da classe na AON estão no seletor; pré-requisito com cada caminho; arquétipo e Spellshot | Corrigido: pré-requisitos, Advanced Shooter, munição alquímica, arquétipo |
| Magias | A classe não conjura; truques, grimório e espaços do Spellshot | Corrigido: Arcane Breadth e grimório |
| Equipamento | Armas de fogo, bestas, Repeating e de combinação | Corrigido: grupo da Repeating Hand Crossbow |
| Companheiros | A classe não dá nenhum | Não se aplica |
| Detalhes e Resumo | `sheet.build` com o dano extra; a aba Ações com as façanhas | Corrigido: ações do arquétipo |

## Erros corrigidos

Cada um falha no caso indicado quando a correção é desfeita. A tabela de proficiências já estava certa e virou caso de guarda.

| O que o jogador via | Regra (Guns & Gears Remastered, salvo indicação) | Caso |
| --- | --- | --- |
| O Slinger's Precision (Singular Expertise no legado) nunca entrava no dano | pg. 105 | Slinger's Precision… |
| A parte corpo a corpo da arma de combinação atacava 2 pontos abaixo, e a avançada ficava com a proficiência errada | pg. 105 | Arma de combinação… |
| Advanced Shooter não mudava nada | pg. 113 | Repeating Hand Crossbow… |
| A Repeating Hand Crossbow e a Alchemical Crossbow contavam como arco e perdiam a proficiência de besta | Battlecry! pg. 118; The Fall of Plaguestone pg. 56 | Repeating Hand Crossbow… |
| O Way of the Spellshot avisava de um efeito não somado que já estava na CD de classe | pg. 140 | Cada caminho… |
| Talento de outro caminho e Hair Trigger ficavam sempre em "confira" | pp. 105, 118 e 127 | Talento de outro caminho… |
| Na Gunslinger Dedication, a perícia já treinada não dava outra, e o Pistolero não escolhia nem treinava a dele | pp. 109 e 127 | Gunslinger Dedication… |
| A Gunslinger Dedication oferecia o Spellshot, que exige ser gunslinger | pg. 140 | Gunslinger Dedication… |
| Eagle Eye não subia a Percepção; Slinger's Readiness e Practiced Reloads não mostravam a ação do caminho | pg. 127 | Talentos do arquétipo… |
| Advanced Firearm Familiarity ficava em "confira" para quem só é treinado | pg. 127 | Talentos do arquétipo… |
| Com a Spellshot Dedication, os talentos do Wizard reprovavam, o Arcane Breadth não dava espaços e faltava o grimório | pp. 140–141 | Spellshot Dedication… |
| Munitions Crafter, Munitions Machinist e Perfect Readiness só traziam o aviso genérico, ou nenhum | pp. 111, 113 e 119; Player Core 2 pg. 173 | Munitions Crafter… |

O filtro de arquétipo de classe vale para toda dedicação que o Foundry marca assim: a Inventor Dedication deixa de oferecer a Munitions Master.

## Fica em aberto

- **Precisão desligada na Ficha**: a Ficha abre o dano de precisão como opção desmarcada. O do Gunslinger vale em todo Strike com a arma certa,
  e o jogador precisa marcá-lo. É da área `character-viewer`.
- **Crescent Cross e Lancer (parte à distância)**: a AON as põe no grupo Bow, embora o texto delas fale em besta. Ficaram como a AON traz.
- **Arma de combinação são dois itens** no Equipamento, cada um com preço e runas.
- **Armas repetidas no seletor**: Flintlock Pistol, Arquebus, Repeating Crossbow e outras aparecem em mais de uma edição (`remaster.ts`).
- **Dano que depende da situação** (One Shot, One Kill, Vital Shot, Sniper's Aim…): fica no texto da ação ou do talento.
- **Outros arquétipos de arma de fogo** (Beast Gunner, Bullet Dancer, Sniping Duo, Unexpected Sharpshooter…): não foram auditados.
