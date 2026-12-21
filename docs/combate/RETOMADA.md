# Continue a implementação do combate com alvos no Dice Lair

Execute o plano até concluir as etapas pendentes. Comece pelo estado atual do repositório. Trabalhe em entregas pequenas, verificáveis e retomáveis.

## Antes de editar

1. Leia o [AGENTS.md da raiz](../../AGENTS.md) e os AGENTS.md das áreas que vai alterar. Confira `git status -sb` e `git log --oneline origin/main..HEAD`. Preserve alterações de terceiros. Os commits podem existir só na main local.
2. Leia o [plano geral](PLANO.md), o [plano de magias](MAGIAS.md) e o [histórico com pendências](PROGRESSO.md), inclusive os complementos ao final. Compare com o código e os commits mais recentes. Se já houver avanços, retome do primeiro trabalho incompleto.
3. Resuma brevemente o que encontrou e comece a implementar. Atualize o plano quando descobrir dependências ou exceções. Pergunte apenas quando faltar uma decisão indispensável.

## Decisões do usuário

- Com iniciativa ativa, permitir escolher alvos tanto na ficha de jogador quanto na de criatura. Preservar a rolagem livre. Aplicar automaticamente o dano seguro e permitir que o mestre desfaça. Manter revisão quando houver incerteza ou decisão pendente.
- Enviar a salvaguarda ao jogador. O mestre pode assumir. Aceitar uma única resposta mesmo com cliques simultâneos, repetição do pedido ou reconexão.
- Mostrar aos jogadores nome do monstro, grau de sucesso e dano aplicado. Proteger CA, bônus, PV e demais números privados no servidor e em todos os canais.
- Tratar escudos de personagens e monstros. Considerar a CA com escudo erguido, a escolha de reagir, o gasto da reação, Dureza, quebra, destruição e PV temporários. O desfazer deve restaurar também os recursos afetados.
- Cobrir o catálogo completo de magias. Blazing Bolt é apenas um exemplo. Distinguir conjuração, disparos, alvos, testes e grupos de dano. Incluir magias e habilidades dos monstros. Registrar acertos, críticos, defesas e dano efetivamente causado nas estatísticas.

## Por onde continuar

A revisão pelo mestre e o desfazer local já existem. As migrations de combate estão **aplicadas em produção** (autorizado pelo usuário em 2026-12-21). Migration nova continua passando por `check-migrations --combat` antes do `db push`. Um registro capturado ou uma rolagem no feed não prova que os PV foram alterados. Nunca reaplique registros antigos ao iniciar a automação.

Feito da etapa 4 (detalhes e hashes em PROGRESSO.md): matriz do catálogo ([MATRIZ.md](MATRIZ.md)), `castPlan`, vínculo raio → alvo e projétil → alvo, tipos por parcela, `combat_hits`, limite de alvos na ficha e revisão por raio ou por alvo na Iniciativa.

**Plano concluído.** Os passos abaixo ficam como registro; o fechamento e os limites estão no fim do [PROGRESSO.md](PROGRESSO.md).

Passos, em ordem:

1. (Feito em be50637, ver PROGRESSO.md.) Na revisão de um raio, o botão Rolar ataque ainda sorteia outro d20 por cima do da ficha: esconder quando a proposta já traz o teste.
2. (Feito em 5ed6e2ec, 85e7a1ba e 6b163089.) A matriz não tem mais `pending`, e a ficha oferece alvos quando o teste só está no texto. A cadeia (Chain Lightning) para no primeiro sucesso crítico. Sobreposição (Falling Stars), alvo variável (Heal) e salvaguarda não básica com efeito por grau (Fear) ainda não têm fluxo próprio.
3. (Feito em 32f2de2a e 89b265fb.) Magias e habilidades de criatura com um tipo de dano rolam contra alvos, e a salvaguarda é pedida ao jogador sem a CD. Falta o dano de dois tipos. Já existiam: o pedido de bloqueio ao jogador (inclusive contra monstro) e a fila persistente já existem (ver PROGRESSO.md); o ataque de monstro aplicado já vai ao feed com bônus e resultado (`monsterFeedRoll`).
4. Etapa 6 concluída (ver PROGRESSO.md): a revisão confirma pelo banco, desfaz entre aparelhos e registra memorial e fase. Próximo: a aplicação automática (etapa 7) só para rolagens novas e seguras, com a mesma chave.
5. Etapas 7 e 8 em boa parte feitas (automático para ataque, projéteis e salvaguarda básica; Evasion e afins; resultado público; estatísticas — ver PROGRESSO.md). Restante: dano misto por instância, exceções, resultados públicos e estatísticas. Confira os critérios de todas as etapas, inclusive as parcialmente implementadas.

## Como entregar e manter a continuidade

- Faça commits pequenos e frequentes diretamente na main, com mensagens em português e sem atribuição à IA. Não faça push. A cada entrega, atualize PROGRESSO.md com hashes, comportamento entregue, testes, limitações e próximo passo concreto. Faça commit da documentação também.
- O .env aponta para produção. Prefira testes locais sem credenciais. Para testes remotos, use apenas arton-1515, slugs teste-* e limpe os dados. Valide migrations novas em transação com rollback. Não aplique mudanças em produção por conta deste guia.
- Para testar a interface sem tocar no banco: modo local (`VITE_SUPABASE_URL= VITE_SUPABASE_PUBLISHABLE_KEY= npx vite` + `npm run dev:api`) e interceptação de `/api/*` pelo CDP (`Fetch.enable`), respondendo POST localmente e servindo `?rolls=1` e `?encounter=` simulados. O backend local lê e escreveria em produção.
- Rode build, lint, check-combat, check-rolls e os testes específicos de cada área conforme AGENTS.md. Para as migrations de combate, use também `node --env-file=.env scripts/check-migrations.mjs --combat`. Valide a interface a 320 px, em PT e EN, e teste concorrência, reconexão, reações e desfazer. Distinga testes simulados dos realizados com duas contas.
- Ao encerrar ou se aproximar do limite de contexto, deixe um ponto de retomada atualizado e commitado. Informe o que funciona, o que falta, os testes executados e o último commit. Não marque como concluído o que foi apenas planejado ou validado isoladamente.
