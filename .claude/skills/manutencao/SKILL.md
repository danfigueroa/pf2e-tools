---
name: manutencao
description: Scripts de manutenção à mão do Dice Lair - cargas de tradução e descrições, pacotes de descrição, preparo de fichas, presets, tabelas geradas da AON e promoção de GM. Use ao recarregar descrições ou traduções, publicar preset, regenerar tabelas ou promover alguém a mestre.
---

Todos rodam com `node --env-file=.env scripts/<nome>` e os que gravam escrevem em **produção**. Leia o cabeçalho do script antes.

| Para | Script |
| --- | --- |
| Descrições do catálogo no banco | `warm-catalog-descriptions.mjs [--lang pt\|en] [--kind …] [--list …] [--runes] [--coverage] [--spool <pasta>]` (`--coverage` só confere) |
| Fila de tradução em disco | `translation-spool.mjs split\|status <pasta>` |
| Nomes de magia e item em português | `build-spell-names-pt.mjs [--items] [--spool <pasta>]` |
| Pacote estático de descrições | `build-description-bundle.mjs [--published <url>] [--all] [--lang en]` |
| Números das magias elevadas, sem traduzir | `refresh-spell-scaling.mjs [--apply <backup>]` (sem `--apply`, só mostra) |
| Preparar fichas publicadas | `prepare-sheets.mjs [mesa] [slug] [--lang en] [--guides-pt\|--guides-en]` |
| Publicar presets | `seed-presets.mjs` |
| Promover a mestre | `grant-gm.mjs <mesa> [--user <usuário>]` |
| Tabelas geradas (**confira o diff**) | `fetch-creature-tables.mjs`, `fetch-shared-class-features.mjs`, `fetch-focus-grants.mjs`, `fetch-save-upgrades.mjs` |
| Rótulos de uma palavra sem tradução | `check-i18n.mjs --ui` (barulhento) |

**Carga grande em português** (mais de algumas centenas de textos) vai pela fila, não por Gemini/Groq, que têm cota pequena:
`warm-catalog-descriptions.mjs --lang pt --spool <pasta>`, `translation-spool.mjs split <pasta>`, subagentes Haiku em paralelo
(uns 4 blocos cada; o usuário já autorizou subagente para isto) e a carga de novo. O recusado volta à fila.
