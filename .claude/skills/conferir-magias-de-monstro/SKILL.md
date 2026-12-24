---
name: conferir-magias-de-monstro
description: Confere se toda magia de monstro da AON funciona na Iniciativa (tem texto, rola e gera cartão aceito), em todos os monstros ou só nos da próxima sessão. Use antes de uma sessão com monstro novo, depois de mexer no leitor de fichas ou de magias, ou quando uma magia de monstro não tiver informação ou não fizer nada.
---

```bash
node --env-file=.env scripts/check-monster-spells.mjs                      # todos (~15 s, só leitura)
node --env-file=.env scripts/check-monster-spells.mjs "Night Hag" "Lich"   # só estes, com o que cada magia faz
```

O nome é o da AON, em inglês. Sai ≠ 0 se achar falha.

| Falha | Onde consertar |
| --- | --- |
| `a ficha perdeu "X"` | rótulo do bloco ou lista de magias: `castingLabel` e `parseSpellcasting` em `api/_lib/creature-parse.js` |
| `nome partido` | separação da lista em `creature-parse.js` ou `parseSpellEntry` (`monster-scaler/spellcasting.ts`) |
| `sem texto` | `resolveSpells` (`api/_lib/spells-core.js`). Só entra em `UNKNOWN` ou `FREE` depois de lida na AON |
| `não rola`, `cartão recusado` | `initiative-tracker/monsterCast.ts`; o cartão passa por `sanitizeRoll` |

- **"Só anuncia" não é falha**: escudo, forma, teleporte. Ao conferir os monstros de uma sessão, leia essa lista e diga ao usuário quais o mestre
  resolve à mão. Se uma delas fala de dano ou de salvaguarda, leia o texto na AON antes de chamar de certa.
- O script prova que a magia rola, não que a regra está certa. Conserto novo ganha um caso no `scripts/check-combat.mjs`.
- Mexeu em regra? `node scripts/build-engine.mjs`, `check-combat` e `check-scaling 200`, e depois a varredura inteira de novo.
