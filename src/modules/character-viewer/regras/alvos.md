---
paths:
  - "src/modules/character-viewer/castParts.ts"
  - "src/modules/character-viewer/components/{RollDialog,RequestedSaves,RequestedBlocks,useCombatTargets}.tsx"
---

# Ficha Virtual: Rolagem com alvos

- Mantenha a escolha de alvo opcional e restrita à abertura do diálogo e ao combate. Raios e projéteis só levam vínculo com destino em todos os índices (`targeting.shots`); faltando um, a rolagem vai livre.
- Envie `targeting.types` com `partTypes` sobre os MESMOS componentes rolados: ele repete as junções de `fitParts`, senão o tipo cai na parcela errada.
- Magia que cura ou fere conforme o alvo (`perTargetSpells.ts`) manda os dois ramos em `targeting.heal`; energia à escolha (Falling Stars) vai com `review`. A ficha não decide quem é curado.
- Rerrolagem de salvaguarda pedida é uma por pedido e só antes de aplicar. O app não conta Pontos Heroicos; o ✦ do Rewrite Fate gasta o ponto mítico só depois da resposta aceita.
- Limite de alvos vem de `spellTargetRule` (gerado da matriz), nunca do texto traduzido; regenere com `scripts/combat-spell-matrix.mjs` após reimportar o catálogo.
- Teste que só o texto da magia diz vem de `textTest` da mesma regra; nome novo só entra em `TEXT_CHECKED` (`castPlan.ts`) depois de lido na AON, porque o automático tira PV sem o mestre conferir.
- Parcela que não é do lançamento (Sustentar, poça, crítico, extra contra um traço) fica desligada em `castParts.ts`, porque tudo que vai ligado soma no dano aplicado. O `check-heightening` confere os ids.
- Toda rolagem de ataque ou magia no `RollDialog` oferece alvo (`useCombatTargets`), na ficha solta e no painel do mapa: é ali que o jogador fica, não na Iniciativa. O que o app não resolve (perícia, magia sem dano) usa o modo `mention`, que leva só o nome à mesa. Sem combate válido, o seletor diz por quê em vez de sumir.
- Parcela que entra depois do plano do Golpe (veneno, magia do Spellstrike) passa o tipo no terceiro argumento do `send`: sem um tipo por parcela, o servidor descarta todos e nada se aplica sozinho.
- O que não tem dano a aplicar vai com `versus` (perícia de `SKILL_DEFENSE`: CD do alvo; magia não básica: salvaguarda; ataque sem dano: CA). O servidor devolve só o grau, em `verdict`.
- "Will" na linha Defense com dano de básica no texto (Daze, Vision of Death): o nome só entra em `BASIC_CHECKED` (`castPlan.ts`) depois de lido, porque o automático tira PV sem o mestre conferir.
- Use `TargetGrid` com `compact` apenas para alvo único. Deixe os alvos de área visíveis e mantenha um destino por disparo nos raios e projéteis.
- Nos efeitos do golpe, mostre a origem, a condição e a ação necessária junto do ícone. Preserve os ajustes ao recolher e mostre no resumo o que continua ativo.
- Em magias de raios opcionais, derive a quantidade de ataques dos alvos marcados e a potência das ações gastas. Use um ataque simples para um destino e `shots` na ordem para vários. Mantenha os destinos individuais dos projéteis repetíveis e dos golpes em sequência.
