# Psychic

Conferido contra a AON (Dark Archive Remastered pp. 9–29 e 48; Player Core), do 1º ao 20º nível. O motor segue a classe do Dark
Archive Remastered (class-68). Casos em `scripts/builder-cases/psychic.mjs`.

| Etapa | O que foi conferido | Resultado |
| --- | --- | --- |
| Classe | INT ou CAR, 6 PV, proficiências de cada nível; 6 mentes conscientes e 4 subconscientes, uma vez cada | Corrigido: atributo-chave, mentes legadas |
| Origem | Só o percurso automático | Certo |
| Atributos | Percurso automático do 1º ao 20º e o reflexo na CD de magia | Certo |
| Perícias | Occultism e mais 3 + INT; a repetida na dedicação | Certo |
| Características | Cada uma no nível da tabela | Corrigido: Weapon Specialization |
| Talentos | Todos os vigentes da AON no seletor, no nível certo; efeito, escolha e requisito de cada um | Corrigido: cinco talentos e as quatro psyche actions de mente subconsciente |
| Magias | Três truques, três psi cantrips (mais um no 6º e outro no 10º), espaços, repertório, magias da mente, assinaturas, reserva 2 e 3 | Certo no Remaster |
| Arquétipo | Dedicação em Fighter, Bard e Wizard, Psi Development, Basic e Advanced Thoughtform, os três patamares de conjuração | Corrigido: magias da mente e Cantrip Expansion |
| Equipamento | Dano de arma simples; a AON não publica kit da classe | Corrigido: especialização |
| Companheiros | A classe não dá nenhum | Não se aplica |
| Detalhes e Resumo | `sheet.build` com mentes, truques, foco e vagas; Unleash Psyche e a ação da mente subconsciente na aba Ações | Certo |

## Erros corrigidos

| O que o jogador via | Regra | Caso |
| --- | --- | --- |
| A mente subconsciente não mudava o atributo-chave: dava para ter Gathered Lore (INT) com a CD em CAR, sem aviso | Dark Archive (Remastered) pp. 9 e 15–16 | A mente subconsciente… |
| Ficha com a mente consciente do Dark Archive original perdia psi cantrips, quase sempre todos | Dark Archive (Remastered) pp. 16–23 | Cada mente consciente… |
| O dano de arma não subia no 13º do Psychic, nem no 15º de Barbarian, Gunslinger, Inventor, Investigator e Monk | Dark Archive (Remastered) pg. 9; Player Core 2 pp. 70, 100 e 114; Guns & Gears (Remastered) pp. 15 e 105 | A especialização… |
| Dream Guise, Emotional Surge, Impose Order e Scour the Library valiam para qualquer mente subconsciente | Dark Archive (Remastered) pg. 27 | Psyche action… |
| Parallel Breakthrough só oferecia o truque único das outras mentes, e pelo arquétipo oferecia o da própria | Dark Archive (Remastered) pg. 25 | Parallel Breakthrough… |
| Thoughtsense não dava o sentido, Constant Levitation não dava voo e Conscious Spell Specialization não dava os espaços | Dark Archive (Remastered) pp. 27–29; Player Core pg. 332 | Talento que muda a ficha |
| No arquétipo, a magia da mente consciente fora da lista oculta saía com aviso de tradição | Dark Archive (Remastered) pg. 48 | Basic Psychic Spellcasting… |
| Cantrip Expansion tomado por talento de arquétipo não dava truque em classe que não conjura (vale para todo arquétipo conjurador) | Player Core pg. 101 | Basic Psychic Spellcasting… |

## Fica em aberto

- **The Silent Whisper no 6º rank**: a AON lista duas magias de 5º (Synaptic Pulse e Sending) e nenhuma de 6º; o Foundry põe Sending
  no 6º. O Criador segue a AON.
- **Conscious Spell Specialization**: os espaços a mais entram na conta, e a restrição (só magias da mente) fica no aviso.
- **Thoughtsense**: a ficha diz o alcance, mas não que o sentido é vago (impreciso com a psique liberada).
- **Ancestral Mind** só avisa: trocar tradição e atributo das inatas é opcional a cada conjuração.
- **Cantrip Expansion por arquétipo em classe que conjura** soma os truques à classe; o texto não diz qual das duas listas.
- **Advanced Thoughtform** limita o talento pela metade do nível atual, não do nível em que foi tomado, como os outros "Advanced".
