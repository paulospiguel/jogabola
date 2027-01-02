# 13. Operação do Clube por uma pessoa com várias Equipas

Data: 2026-12-23

## Estado

Aceite em 2026-12-23. Implementação presente em `develop` na referência `1d8b7571` da etapa 5 de Clube e Equipa.

## Contexto

O ADR 0012 deixou em aberto a leitura estrutural das Equipas do Clube, e os ADRs 0005 e 0006 reservam ao Dono da Equipa a criação de jogos competitivos. Faltava decidir quem é o cliente do Clube para ordenar o trabalho.

## Decisão

1. **Cliente do Clube.** O primeiro cliente é uma pessoa que controla várias Equipas. Convites para membros do Clube não são prioritários neste ciclo.
2. **Jogos competitivos pelo treinador.** O Dono da Equipa pode dar ao staff permissão para marcar jogos competitivos. A permissão é explícita, revogável, limitada a essa Equipa, desligada por omissão e verificada no servidor. Não abrange épocas, adversários nem a gestão do Clube.
3. **Leitura estrutural pelo Dono do Clube.** O Dono do Clube pode ver nome, escalão e estado de todas as Equipas associadas, mesmo sem ser Dono, staff ou atleta delas. A projeção não inclui plantel, contactos, pagamentos, convocatórias, jogos privados nem o Dono da Equipa, e não confere escrita. A decisão abrange apenas o Dono; os administradores do Clube continuam sem este acesso.
4. **Emblema e cores do Clube.** Adiados.

## Condições decididas em 2026-12-23

- O membro de staff com a permissão tem de ser membro do clube. O caminho para o vínculo sem convites está na [especificação](../superpowers/specs/2026-12-23-clube-treinador-e-dono-design.md): um administrador do clube que seja Dono da Equipa adiciona-o como membro ao conceder a permissão.
- Revogar a permissão corta as escritas de imediato; o vínculo de membro mantém-se.
- A permissão inclui marcar jogos e associar ou desassociar convocatórias. Editar e cancelar jogos ficam fora.

## Consequências

O ponto 2 substitui a reserva das ações competitivas ao Dono nos ADRs 0005 e 0006. O ponto 3 aceita parte do ponto 4 do ADR 0012, só para o Dono do Clube.

## Verificação

- Staff com a permissão marca jogos só na Equipa autorizada; sem ela, ou após revogação, recebe `FORBIDDEN`.
- O Dono do Clube vê a projeção mínima de uma Equipa alheia associada e continua sem ler os seus dados privados.
- Um administrador que não é Dono e um membro de outro Clube não recebem a projeção.
