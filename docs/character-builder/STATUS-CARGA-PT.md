# Status da carga de descrições em português (catálogo 2026.12.5)

Estado em 2026-12-09. Tudo do código já está na `main` (push `499ac53..2444d87`, registrado no `PROGRESSO.md` §9.20).
O que falta é só dado no banco: descrições em português das entradas que entraram com o legado. Enquanto faltar, a
entrada abre em inglês.

## O que falta no banco (antes da carga pelo Gemini/Groq)

| Tipo | Com português | Faltam |
| --- | --- | --- |
| Talentos (`feat`) | 8.684 de 9.065 | 381 |
| Magias (`spell`) | 2.012 de 2.019 | 7 (Avatar, Boneshaker, Eyes of the Dead, Spiritual Attunement, Summon Deific Herald, Summon Kaiju, Wall of Shrubs) |
| Especiais (`special`) | 3.227 de 4.684 | 1.457 |
| Itens (`item`) | 4.577 de 7.007 | 2.430 |

Para ver o número atual: `node --env-file=.env scripts/warm-catalog-descriptions.mjs --lang pt --coverage`.

## Depois da passada do Gemini/Groq (2026-12-09)

A cota do dia acabou (Groq 429). Faltam 1.495: talentos 35, magias 1 (Avatar), especiais 429, itens 980. Isso deu
249 prompts em 58 blocos, que estão indo para o Haiku, 3 agentes por vez.

## Decisão do usuário

1. Primeiro pelo tradutor do projeto (Gemini/Groq, sem `--spool`), até a cota do dia acabar.
2. Quando acabar, o resto vai pela fila com subagentes Haiku, **poucos por vez** (12 em paralelo estouraram o limite de
   5 horas do Claude).

## Como retomar

A carga é retomável: o que já está no banco é pulado. Os arquivos temporários (fila, logs, tarball do Foundry) podem ser
apagados; nada deles é necessário.

**Gemini/Groq** (iniciada em 2026-12-09 09:40; o primeiro sinal foi um `groq 413` no talento, que só derruba aquele grupo):

```bash
for k in feat spell special item; do
  node --env-file=.env scripts/warm-catalog-descriptions.mjs --lang pt --kind $k
done
```

Cota acabada aparece como "gravadas" parando de crescer e "pendentes" subindo; aí troque para a fila.

**Haiku pela fila** (a fila antiga se perde com a limpeza; ela é recriada):

```bash
SPOOL=<pasta temporária>
node --env-file=.env scripts/warm-catalog-descriptions.mjs --lang pt --spool $SPOOL   # gera os prompts em queue.jsonl
node scripts/translation-spool.mjs split $SPOOL --chars 40000                        # blocos chunks/NNN.txt
# 3 ou 4 subagentes Haiku por vez: cada um traduz um bloco e escreve answers/NNN.txt
#   formato: "=== <chave>" seguido dos segmentos "<<N>>", na mesma ordem do bloco
node scripts/translation-spool.mjs status $SPOOL
node --env-file=.env scripts/warm-catalog-descriptions.mjs --lang pt --spool $SPOOL   # aplica as respostas
node --env-file=.env scripts/warm-catalog-descriptions.mjs --lang pt --kind spell --spool $SPOOL
```

Resposta recusada pela conferência (números ou termos de classe diferentes) volta para a fila na próxima passada.
Sempre refaça o `split` depois de aplicar, antes de lançar novos agentes.

## Depois da carga

- Opcional: `node --env-file=.env scripts/build-spell-names-pt.mjs` e `--items`, para os nomes em português das
  magias e itens legados novos.
- Registrar o resultado no `PROGRESSO.md` §9.20 e apagar este arquivo.

## Outras pendências do Criador (detalhe no `PROGRESSO.md`, "O que falta")

- D.5: distribuição dos aumentos de perícia na importação. O Reborn Soul (Dark Archive Remastered p. 176) é ambíguo e
  espera decisão da mesa.
- Lições da Witch (4.3) e elemento da linhagem Elemental.
