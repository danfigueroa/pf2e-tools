# Matriz de eidolon e construto

Linhas próprias pedidas no P3, item 3. Fonte do tipo: catálogo publicado 2026.12.5 (`core/class-features`), que tem os 26
registros de eidolon da AON (15 tipos, Remaster e legado) e as inovações Construct do Inventor (Remaster e legado).
"Ficha" é a Ficha Virtual; "Iniciativa" é o rastreador, que só traz criaturas da AON configuradas à mão no Inventário.

| Aspecto | Criador | Ficha | Iniciativa | Situação |
| --- | --- | --- | --- | --- |
| Tipo (eidolon: Aberrant, Angel, Anger Phantom, Beast, Construct, Demon, Devotion Phantom, Dragon, Elemental, Fey, Ooze, Plant, Psychopomp, Swarm, Undead; inovação Construct) | escolha de classe no 1º, guardada e exportada (`covil.companions`, `typeName`) | cartão com nome e tipo | não entra | verificada |
| Origem e vínculo (Summoner pela escolha de eidolon; Inventor pela inovação Construct ou Prototype Companion) | `compileCompanions` reconhece a origem; sem ela a configuração fica suspensa com aviso | só o que foi exportado | não entra | verificada |
| Recursos compartilhados (eidolon: PV, ações, penalidade de ataques múltiplos) ou independentes (construto: lacaio com PV próprios) | texto na aba Companheiros | o mesmo texto no cartão | não entra | verificada (texto) |
| Ações (eidolon: Manifest Eidolon, Act Together, Share Senses; construto: Command) | nomes no texto da aba Companheiros | texto do cartão (só Command para o construto) | não entra | verificada (texto) |
| Progressão e estatísticas (CA, salvaguardas, Golpes, PV, Percepção, perícias) | eidolon por `compileEidolon` (tipo, matriz de atributos, progressão por nível, PWL); construto por `engine/construct.ts` (estágios protótipo → avançado → incrível → paragon, Guns & Gears Remastered pp. 25–30) | bloco `SpecialCompanionBlock` com os mesmos números; construto com barra de PV própria | não entra | verificada (`check-builder-eidolon`, `check-builder-construct`) |
| Melhorias (evoluções do eidolon, modificações do construto) | escolhidas no companheiro e somadas ao bloco; habilidades situacionais e escolhas de magia ou talento seguem como texto, com aviso informativo | leem do bloco exportado | não entra | verificada; efeitos situacionais por descrição |
| Publicação | sai em `covil.companions` com tipo e nome | lê | — | verificada |

A Iniciativa não traz eidolon nem construto do Criador; o jogador cadastra a criatura no Inventário, como os outros
companheiros (`src/modules/initiative-tracker/AGENTS.md`). Isso é desenho atual, não divergência; automatizar exige as
estatísticas acima primeiro.
