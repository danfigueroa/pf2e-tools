# Licenciamento para comercializar o Dice Lair (plano futuro)

**Situação (2026-12-06).** O site segue a **Paizo Community Use Policy**, que só permite uso **não comercial**. O aviso
exigido por ela, citado na página de Créditos (`src/pages/CreditsPage.tsx`), diz textualmente: *"We are expressly
prohibited from charging you to use or access this content."* Enquanto esse for o fundamento legal do site, **não dá
para cobrar pelo acesso**, mesmo com a Stripe pronta (`docs/saas/IMPLANTACAO.md`). O "gratuito" já saiu dos textos de
apresentação (`d6bb80f`), mas o aviso da política fica até a troca abaixo.

> Não é parecer jurídico. Confirme o plano com alguém que conheça as licenças da Paizo, ou com a própria Paizo
> (licensing@paizo.com), antes de ligar a cobrança.

## O que cada licença permite

| Licença | Uso comercial | O que cobre | Observação para o Dice Lair |
| --- | --- | --- | --- |
| Community Use Policy | **Não** | Marcas e conteúdo da Paizo, em material de fã gratuito | É a base de hoje; impede cobrar |
| ORC License | Sim | Regras do Remaster ("Licensed Material") | **Não** cobre material reservado nem as marcas |
| OGL 1.0a | Sim | Regras do material legado (pré-Remaster) | Mesmas exclusões ("Product Identity") |
| Compatibility License | Sim, mas | Só o selo de compatibilidade | **Não vale para apps**; só livros, e-books e sites gratuitos |
| Licença comercial direta | Sim | O que for negociado | Caso a caso, em geral só com empresas estabelecidas |

**Material reservado** ("Reserved Material" na ORC): as marcas da Paizo ("Pathfinder", "Starfinder", logos) e o conteúdo
de cenário que não é regra: personagens, lugares, divindades, organizações, arte e mapas de Golarion. As regras
(mecânicas) dos livros Remaster são, em geral, "Licensed Material".

O Pathbuilder é vendido, mas, ao que tudo indica, apoiado só em OGL/ORC (fonte não oficial). Não há confirmação pública de
licença especial dele com a Paizo.

## Caminho recomendado: regras pela ORC, sem material reservado e sem a marca

1. **Base legal.** Trocar o bloco da Community Use Policy nos Créditos pelo aviso da ORC (já existe, com a lista de livros)
   e, para o material legado, o aviso da OGL 1.0a com a seção 15. Tirar a frase "Este site segue a política de uso
   comunitário da Paizo".
2. **Marca fora do produto.** Tirar "Pathfinder" e "PF2e" do nome, do `<title>`, da descrição, da `og:image`, do manifest e
   dos textos de apresentação. Avaliar com o advogado se uma frase factual ("compatível com as regras do Remaster") é
   aceitável sem a Compatibility License. O nome Dice Lair já não usa a marca.
3. **Inventário do material reservado no app**, para remover, substituir por genérico ou deixar só como texto que o
   usuário digita (conteúdo do usuário não é distribuído por nós):
   - descrições trazidas da AON (`api/_lib/aon*.js`, `public/descriptions/`, banco de descrições e traduções): separar o
     que é regra (ORC) do que é cenário (lore, divindades, locais);
   - catálogo do Criador e base de regras importada (`rules-normalize.js`): divindades, patronos, nomes próprios de
     Golarion em antecedentes, heranças e itens;
   - relíquias e itens nomeados, presets de campanha (`PRESETS_BY_MESA`), guias de combate com nomes do cenário;
   - qualquer arte ou ícone tirado de livros/AON (`itemArt.ts`, imagens).
4. **Conteúdo das mesas** (Wiki, Diário, fichas) é do usuário: os termos de uso devem dizer que ele é responsável pelo
   que publica.
5. **Revisão jurídica** do resultado e, se o material reservado for essencial (por exemplo, as divindades no Criador),
   consultar a Paizo sobre uma licença comercial.
6. **Só então** ligar a cobrança real (o modo live da Stripe é a próxima etapa de `IMPLANTACAO.md`).

## Fontes

- Licenças da Paizo: https://paizo.com/licenses/
- FAQ da Compatibility License: https://paizo.com/licenses/compatibility/faq
- Community Use Policy (conteúdo de fã): https://paizo.com/licenses/fancontent
- ORC License: https://paizo.com/orclicense
- Post de terceiro sobre o Pathbuilder usar só OGL/ORC (não oficial): https://www.patreon.com/posts/109522725
