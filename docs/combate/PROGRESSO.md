# Combate com alvos — andamento

- 6000ed3 — [plano e critérios](PLANO.md).
- d8acc63 — grau pelo d20 mantido e dano simples. Testes em node scripts/check-combat.mjs.
- 2c8490c — Defesas da etapa 2 antecipadas para a prévia. Importação e persistência dos três bônus base de PC, AON, escalado e manual. Encontro antigo continua sem bônus até informar ou readicionar. A API de criaturas já converte campo ausente em zero, revisar antes da automação.

Na Iniciativa, marque alvos → Dano → Resolução. Ataque contra CA com 1 alvo ou salvaguarda básica em lote. Digite ou role os d20, confira os modificadores, ajuste graus especiais e confirme. Só dano de um tipo. Teste local a 320 px com dois NPCs de 99 PV, CA 20 e Reflexos +10. Ataque 18 não mudou PV, crítico explícito 57 deixou 42, área 25 CD 20 com dados 10 e 9 deixou 30 e 74.

- d9ff0e0 — prévia e confirmação descritas acima. Ajustes de classes e circunstâncias continuam sob revisão do mestre.
- de22810 — em Resolução, copiar uma das cinco rolagens compatíveis dos últimos dez minutos. Uma parcela imediata, sem raios. Conferir tipo e CD. Testado no Brave a 320 px com feed simulado, inclusive crítico sem duplicar. A cópia é manual e repetível, não constitui vínculo persistente.
- da4a79f — combatId novo a cada início. O diálogo descarta valores ao trocar mapa, combate ou conjunto de alvos. Combates antigos sem ID continuam manuais.

Decisões confirmadas no plano. Próximo passo da etapa 3 é consultar alvos com papel real e sem números privados. A rota antiga de encontro ainda entrega o documento inteiro para a moldura e a Iniciativa. Tratar esses consumidores antes de garantir sigilo global. Não habilitar escrita automática com o modelo atual de última escrita vence.

- 649b22c — decisões confirmadas pelo usuário. Aplicação automática com desfazer pelo mestre, solicitação de defesa ao jogador que o mestre pode assumir, nome/grau/dano aplicado para monstros.
- Consulta GET /api/state?combatTargets=<slug> com mesa, autor e papel reais. Retorna combates ativos com o personagem, sem mapa ou em mapas visíveis. A revisão updatedAt é informativa e ainda não oferece exclusão de escrita. Testes locais e check-auth completos, inclusive mapa privado, jogador alheio e cobrança desligada. Próximo passo é a seleção no diálogo da ficha e a validação do vínculo no envio.
