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

No ponto de partida deste guia, a revisão pelo mestre e o desfazer local já existem. As duas migrations de combate foram testadas com rollback. Verifique o estado de implantação antes de depender delas. Um registro capturado ou uma rolagem no feed não prova que os PV foram alterados. Nunca reaplique registros antigos ao iniciar a automação.

- Comece pela matriz de cobertura em MAGIAS.md e pelo vínculo entre disparo, alvo, teste e parcela de dano da etapa 4. Reutilize o catálogo, o cálculo de elevação e as rolagens existentes. Confira fontes e exceções na AON. Entregue casos funcionais e testes junto da classificação.
- Prossiga com ações privadas de criaturas, respostas e reações por defensor, fila persistente e integração com o mapa. Valide os fluxos nos dois sentidos entre jogador e mestre.
- Antes de ativar a escrita automática, implemente controle de versão inclusive nas gravações comuns, aplicação transacional idempotente e reversão segura entre aparelhos. Depois complete as exceções, os resultados públicos e as estatísticas das etapas 7 e 8. Confira os critérios de todas as etapas, inclusive as parcialmente implementadas.

## Como entregar e manter a continuidade

- Faça commits pequenos e frequentes diretamente na main, com mensagens em português e sem atribuição à IA. Não faça push. A cada entrega, atualize PROGRESSO.md com hashes, comportamento entregue, testes, limitações e próximo passo concreto. Faça commit da documentação também.
- O .env aponta para produção. Prefira testes locais sem credenciais. Para testes remotos, use apenas arton-1515, slugs teste-* e limpe os dados. Valide migrations novas em transação com rollback. Não aplique mudanças em produção por conta deste guia.
- Rode build, lint, check-combat, check-rolls e os testes específicos de cada área conforme AGENTS.md. Para as migrations de combate, use também `node --env-file=.env scripts/check-migrations.mjs --combat`. Valide a interface a 320 px, em PT e EN, e teste concorrência, reconexão, reações e desfazer. Distinga testes simulados dos realizados com duas contas.
- Ao encerrar ou se aproximar do limite de contexto, deixe um ponto de retomada atualizado e commitado. Informe o que funciona, o que falta, os testes executados e o último commit. Não marque como concluído o que foi apenas planejado ou validado isoladamente.
