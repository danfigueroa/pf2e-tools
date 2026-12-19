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
| Progressão e estatísticas (CA, salvaguardas, Golpes, PV, Percepção, perícias) | não calcula; aviso `UNSUPPORTED_EFFECT` na vaga do companheiro | não calcula | não entra | pendente: automação ausente |
| Melhorias (evoluções do eidolon, avanços do construto) | os talentos entram como talentos do personagem; o efeito no companheiro não | não | não entra | pendente: automação ausente |
| Publicação | sai em `covil.companions` com tipo e nome | lê | — | verificada |

A Iniciativa não traz eidolon nem construto do Criador; o jogador cadastra a criatura no Inventário, como os outros
companheiros (`src/modules/initiative-tracker/AGENTS.md`). Isso é desenho atual, não divergência; automatizar exige as
estatísticas acima primeiro.
