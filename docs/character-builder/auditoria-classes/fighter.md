# Fighter

Auditoria no Criador do 1º ao 20º nível, contra a AON (Player Core pg. 134–151 e GM Core). Casos de regressão em
`scripts/builder-cases/fighter.mjs`.

## O que foi conferido

| Passo | O que se conferiu | Resultado |
| --- | --- | --- |
| Classe | Atributo-chave FOR ou DES, 10 PV, proficiências, características e níveis, CD de classe | Certo; caso para as duas chaves |
| Progressão 1–20 | Percurso completo, sem pendência ao fim | Certo |
| Grupo de arma | Weapon Mastery (5º), Weapon Legend (13º) e Versatile Legend (19º) no ataque e no dano de cerca de 300 armas, em 6 níveis e 4 grupos | Certo; ver a especialização crítica do punho em aberto |
| Talentos | 118 talentos atuais da AON contra o catálogo: presença, nível, pré-requisitos e escolhas | 5 erros corrigidos |
| Flexibility | Combat, Improved e Ultimate | 3 erros corrigidos |
| Armas | Ataque, dados, dano, runas | 2 erros corrigidos |
| Armaduras | 38 armaduras nos níveis 1, 11 e 17: CA, deslocamento e ficha | Certo |
| Escudos | CA, dureza, PV e Reinforcing | Certo |
| Kit | Fighter Kit (Player Core pg. 268), preço e conteúdo | Certo |
| Tela | Aba Talentos a 320 px, com o seletor de grupo do Advanced Weapon Training | Certo |

## Erros corrigidos

| O que o jogador via | Regra | Caso |
| --- | --- | --- |
| Javelin, Dart, Shuriken e outras armas à distância de arremesso atacavam com FOR | Player Core pg. 275 e 283 | Arma à distância de arremesso |
| Handwraps of Mighty Blows compradas prontas (+1, +1 striking…) não davam bônus nem dados | GM Core pg. 290 | Handwraps |
| Advanced Weapon Training não pedia o grupo e não fazia nada, sem aviso | Player Core pg. 144 | Advanced Weapon Training |
| Pain Tolerance não dava resistência. A mesma lacuna valia para outros talentos e heranças com "metade do nível" | Pathfinder #178 pg. 79 | Pain Tolerance |
| Master of Many Styles ficava sempre em "confira", porque lia também o requisito do Monk | Player Core pg. 150 | Master of Many Styles |
| Impassable Wall Stance não reconhecia Reactive Strike como Attack of Opportunity | Character Guide pg. 90 | Reactive Strike |
| Combat e Improved Flexibility aceitavam talento de arquétipo e dedicação | Player Core pg. 136 | Combat Flexibility só aceita |
| O talento flexível era reprovado por requisito ganho depois do 9º (ou 15º), embora se escolha a cada dia | Player Core pg. 136 | Combat Flexibility se escolhe a cada dia |
| Ultimate Flexibility não abria o terceiro talento, de até 18º | Player Core pg. 151 | Ultimate Flexibility |

O `sameAs` das regras de proficiência vale agora para qualquer talento que trate um grupo de arma como outra categoria.

## Fica em aberto

- **Especialização crítica do golpe desarmado na Ficha**: com o grupo brawling no 5º, o Fighter é mestre no punho, mas
  `unarmedStrike` (`character-viewer/strikes.ts`) usa `proficiencies.unarmed`, que segue especialista, e `classSpecSource` pede
  mestre. Conserto: usar ali o rank do grupo. Publicar o grupo em `specials` não serve: daria a especialização também à arma
  avançada do grupo, em que ele é só especialista (Player Core pg. 136).
- **Talento permanente que depende de um flexível**: a regra não diz o que acontece quando o flexível muda. O motor aceita.
- **Weapon Supremacy** (condição quickened permanente) não tem efeito nem aviso no Criador.
- **Bulwark** não é calculado: é situacional (Reflexos contra dano).
- **Fórmulas do Foundry que o motor não lê**, sem aviso: PV dos talentos "Resiliency" (contam talentos do arquétipo), resistências
  por número de talentos (Hellknight, Golem Grafter) e deslocamento igual ao de terra.
