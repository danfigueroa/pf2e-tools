---
name: conferir-tela
description: Abre uma tela do Dice Lair no navegador e a fotografa em 320 e 1440 px, claro ou escuro, sem login e sem gravar na mesa. Use depois de mudar qualquer componente, layout ou estilo, ou quando pedirem para ver ou conferir uma tela.
---

```bash
node --env-file=.env scripts/shot.mjs '/ficha-virtual?ficha=loki' --mesa arton-1515 --out <pasta do scratchpad>
```

- `--w 320,768,1440` larguras; `--dark`; `--lang en`; `--click "Texto"` (repetível, na ordem) para abas, menus e diálogos;
  `--wait 4000` para tela lenta. O script sobe e derruba backend, Vite e Brave sozinho.
- Sai ≠ 0 com barra horizontal, erro no console ou texto de `--click` não encontrado.
- **Abra cada PNG com Read e olhe**: corte, sobreposição, texto ilegível, espaçamento. Saída 0 não prova que ficou bom.
- Confira 320 e 1440, claro e escuro. O Mapa de Combate é só desktop. A barra de abas aparece no meio da foto comprida
  porque é fixa na janela; não é defeito.
- Escrita em `/api/state` é respondida com `{"ok":true}` e não chega ao banco, que é o de produção. Para testar o que
  depende da gravação, use a mesa `arton-1515`, slugs `teste-*`, e apague no fim.
- Telas de conta e login têm roteiro próprio: `scripts/check-account-ui.mjs`.
