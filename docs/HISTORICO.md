# Histórico

Registro do que subiu nas áreas sem `PROGRESSO.md` próprio, com os commits.

## Ficha Virtual

- **2026-12-02 — Botão "Usar" para talentos que o Golpe cobra.** Hunter's Aim, Flurry of Blows, Ki Strike, Inner Upheaval,
  Spellstrike, Exacting Strike e Poison Weapon estavam em `DEDICATED` (o diálogo do Golpe cobra o custo deles) e por isso
  ficavam sem botão na linha, ao contrário do Deadly Aim. Agora mostram "Usar · N ações" (custo da AON; valor conferido
  quando o pacote vem sem `actions`) e abrem o Golpe com o talento ligado; o menu lista só os ataques em que o talento
  vale. As ações saem ao rolar, sem cobrança em dobro. Perfect Strike (reação), Debilitating Strike (ação livre), Reactive
  Strike, Stand Still e Devise a Stratagem ficam de fora. Commits: `21db3fa` (preset no Golpe), `12d1b23` (botão e rotas),
  `67d64c8` (`check-economy` e `check-rolls`), `248ca7f` (regra no `AGENTS.md`).
