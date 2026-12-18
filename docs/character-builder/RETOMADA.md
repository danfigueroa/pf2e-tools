# Retomada do plano de correções do Criador

O usuário aprovou executar todo o [plano](PLANO-CORRECOES.md). Este arquivo diz onde a execução parou e como continuar.
Confira o estado real com `git status -sb` e `git log --oneline 329f5f3..main` antes de editar. Não há push: todos os
commits são locais. O `.env` aponta para produção.

## Papéis

- **No Codex:** Sol 6.2 implementa, Astra 6.2 revisa cada lote e Astra 6.3 faz a revisão final depois de todos os lotes.
- **No Claude Code:** Sonnet implementa e Opus revisa, tanto por lote quanto no fim.
- Registre no `PROGRESSO.md` o modelo efetivo de cada etapa. Revisão que não pôde ser feita fica pendente, nunca dada como aceita.

## Feito e aceito (ondas 0 a 2)

Registrado em [PROGRESSO.md](PROGRESSO.md#plano-de-correções-plano-correcoesmd--ondas-0-a-2-concluídas). Commits de
`812cf78` a `2d4b988`. Cada lote passou por revisão Opus com achados corrigidos e revisados de novo.

- **Ondas 0 e 1 (Codex):** histórico de pré-requisitos, motor de magias por fonte, navegação e contagem por vaga.
- **2A — publicação:** `scripts/check-builder-server.mjs` percorre a cadeia real em arton-1515 com `teste-*` (291 verificações), limpa tudo e confere que não sobrou resíduo. Rode com `node --env-file=.env`.
- **2B — editor de magias:** saldo por rank, ações que só agem por clique, avisos `SPELL_ORPHAN`, `SPELL_FIELD_MISMATCH` e `SPELL_ATTRIBUTE_CHOICE`.
- **2C — revisão e diálogo de aplicar:** leva à primeira pendência ou aviso e cabe em 320 px.
- **CD de arquétipo:** maior graduação entre arquétipo e classe; Psychic usa o atributo do pré-requisito.
- **Base de testes:** `check-builder` com 530 conferências (inclui as suítes history, navigation, spells, spell-editor, publication e levelup). `check-rolls` com 23.796, total estável.

## Onda 3 — onde parou

### 3A — assistente de evolução: commitado em `c7791f5`, revisão pendente

- **Peças:** `engine/levelup.ts`, `components/levelPlan.ts`, `components/LevelAdvanceAssistant.tsx`, `MesaRules.progression` (par `mesaRules.ts` ↔ `api/_lib/build-store.js`), seletor em `MesaRulesSection.tsx` e `scripts/check-builder-levelup.mjs` (28 casos).
- **Falta montar o assistente no `BuilderMode`.** Linha proposta pelo implementador, no lugar ou ao lado de `compiled && levelUpOpen && <LevelUpDialog …/>`:

  ```tsx
  {compiled && levelUpOpen && ctx && (
    <LevelAdvanceAssistant open onClose={() => setLevelUpOpen(false)} state={state} ctx={ctx}
      progression={progressionOf(mesaRules)} published={build?.publishedRev != null}
      onApply={(change, firstKey) => { update(change); open(firstKey ? tabOf(firstKey) : 'progression', firstKey); }} />
  )}
  ```

  Ajuste os nomes ao que o `BuilderMode` tem e confira no navegador em 320 px e 1440 px.
- **A revisão foi interrompida antes do parecer.** Ao revisar, confira:
  - as regras contra a AON: Player Core pg. 29, GM Core pg. 56–57 (o "marco" é a story-based leveling), retreino pg. 440 e troca de repertório pg. 94;
  - se só o GM pode mudar `progression`, com a autorização no servidor (regra global 6);
  - se `mesa_rules` precisa de migration;
  - se `state.history` com `kind` novo passa nos dois sanitizadores;
  - o custo do `planAdvance` do nível 1 ao 20 no celular;
  - se os 28 testes provam o que afirmam.
- **Fora do lote:** a UI de retreino e da troca no avanço existe só como modelo de dados e aviso, e o seletor de repertório não está ligado ao `advance-swap`.

### 3B e 3C — trabalho parcial no branch local `wip/criador-onda-3` (`96fb43b`)

Interrompidos no meio para a troca de ferramenta. O `tsc` passa, mas ninguém terminou os testes nem revisou. Para usar:
`git diff main wip/criador-onda-3`. Aproveite o que servir e refaça o resto, depois apague o branch.

- **3B — companheiros:**
  - `engine/companions.ts` e `CompanionsSection.tsx` em andamento.
  - `engine/import.ts`: a importação do Pathbuilder passa a trazer o companheiro maduro, as evoluções (ágil/feroz) e as especializações como escolhas do catálogo, para o número do Criador igualar o da Ficha.
  - Faltam `scripts/check-builder-companions.mjs` (com o Criador comparado à Ficha nos personagens do elenco com companheiro), familiar de conjurador, múltiplas concessões e suspensão/recuperação ao remover a origem.
- **3C — entrada:**
  - `classGuide.ts` (comparação de classes; parou enquanto escrevia), `components/ClassCompare.tsx`, `ClassSwitchDialog.tsx`, `EntryStart.tsx`, mudanças em `BuilderMode.tsx`, `tabs.ts` e `ClassSection.tsx`, e `scripts/check-builder-entry.mjs`.
  - Confira cada dado de papel, atributo-chave e complexidade na AON, com fonte ao lado do dado.
  - Falta: alternar entre guiado e livre sem perda, troca de classe com aviso, e exercitar no navegador.

## Pendências registradas das ondas anteriores

- **Jornada completa na tela com publicação real:** o modo local não publica. Falta Bardo do nível 1 ao 3 com troca, gasto e reimportação; troca de patrono da Witch pela tela; e os quatro grupos que somam 14 escolhas. O plano pede que a revisão confira essa jornada.
- **Magias:** troca direta nos chips de currículo, assinatura, foco e inatas.
- **Dedicações sem conjurador no motor:** Hedge Mage e as que dizem "for these spells".
- **Script do servidor:** a CD da Fonte ainda usa insumos do próprio retrato.
- **Script de rolagens:** os laços do `check-rolls` passam sem conferir nada se nenhuma rolagem for `free`.

## Ainda não começado

Ondas 4 (P2: atributos e perícias, equipamento, glossário), 5 (P3: matriz de cobertura por classe, subclasse e nível) e
6 (paridade e autorização, regressões de consumo, jornadas acessíveis), além da revisão final independente.
`node scripts/check-builder-coverage.mjs` mede a estrutura do catálogo e não certifica regras.

## Como trabalhar

- **Arquivos por lote:** cada lote é dono dos próprios arquivos. Os arquivos compartilhados (`compile.ts`, `types.ts`, `export.ts`, os pares de sanitizador, `check-builder.mjs`) e o `BuilderMode.tsx` têm um dono por onda; mudança alheia é pedida ao coordenador. Os subagentes não commitam: o coordenador revisa e commita em blocos que compilam sozinhos.
- **Pacote do servidor:** a cada mudança no motor, regere com `node scripts/build-engine.mjs`. Nunca edite `api/_lib/builder-engine.gen.js` à mão.
- **Antes de commitar:** `npm run build`, `npm run lint`, `node scripts/check-builder.mjs`, `node scripts/check-rolls.mjs` e os scripts da área conforme o AGENTS.md da raiz.
- **Ver a tela:** Brave headless controlado por CDP, com o app em modo local sem Supabase (`VITE_SUPABASE_URL= VITE_SUPABASE_PUBLISHABLE_KEY= npx vite`).
- **Dados de teste:** só em arton-1515 com slug `teste-*`, apagados no fim.
- **Antes de um push que o usuário pedir:** registre os hashes no `PROGRESSO.md` e confira `git log origin/main..main`.
