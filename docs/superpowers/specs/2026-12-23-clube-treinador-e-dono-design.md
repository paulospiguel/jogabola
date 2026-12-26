# Clube: treinador marca jogos e dono vê as equipas

23 de dezembro de 2026 · Para aprovação · Decisões em [ADR 0013](../../adr/0013-club-owner-operation.md)

## Objetivo

Uma pessoa com várias equipas deixa de ser o único ponto de passagem para marcar jogos e passa a ver a estrutura completa do seu clube.

## 1. Permissão do treinador

- Nova chave `fixtures.manage` em `STAFF_PERMISSIONS`, com o rótulo «Gerir jogos competitivos».
- Desligada em todos os cargos sugeridos, incluindo diretor. Só o Dono da Equipa a liga ou desliga.
- Cobre, apenas nessa Equipa: marcar jogo, associar e desassociar convocatória. Não cobre épocas, adversários, gestão do clube nem editar ou cancelar jogos (que ainda não existem).
- Criar uma convocatória nova continua a exigir também `events.manage`.

## 2. Vínculo ao clube

O treinador tem de ser membro do clube. Como não há convites:

- Quando o Dono da Equipa liga a permissão e é também administrador do clube, a pessoa passa a membro (`member`) na mesma transação. A folha de staff avisa antes: «Passa a ser membro do clube e a ver o calendário desta equipa».
- Se o Dono da Equipa não é administrador do clube, só pode ligar a permissão a quem já é membro. Caso contrário recebe `STAFF_NOT_CLUB_MEMBER`.
- Equipa sem clube: o interruptor não aparece.
- Desligar a permissão ou retirar do staff corta a escrita de imediato. O vínculo de membro mantém-se e, por si só, não dá acesso a jogos (ADR 0005). Se a pessoa continuar no plantel, lê os jogos da equipa como qualquer atleta.
- Fica registado no histórico de staff (`permissions_changed` e um evento de entrada no clube).

## 3. Equipas vistas pelo Dono do Clube

- Vê nome, escalão (categorias) e estado (ativa ou arquivada) de todas as equipas associadas.
- Nas equipas em que não tem outro vínculo: sem logótipo, sem ligação para a equipa, sem convocatórias, com a indicação «Sem acesso aos dados desta equipa».
- Administradores que não são donos e membros mantêm a vista atual.

## 4. Convocatória a partir do jogo

- No detalhe do jogo sem convocatória: «Criar convocatória» (principal) e «Associar existente».
- A folha abre pré-preenchida com equipa, tipo jogo, título «Jogo vs {adversário}», data e hora. Falta o local.
- O servidor cria e associa na mesma transação. Se o jogo já tiver convocatória ou a pessoa não puder geri-lo, nada é criado.

## 5. Selo

Quem é `club.isOwner` vê «Dono» em vez de «Administrador».

## Fora do âmbito

Convites para o clube, editar ou cancelar jogos, emblema e cores, planos e preços.

## Critérios de aceitação

- Treinador com a permissão marca jogos só na sua equipa; sem ela ou após revogação recebe `FORBIDDEN`.
- Um membro de outro clube recebe a mesma resposta para um jogo alheio e para um inexistente.
- O Dono do Clube vê a projeção mínima e nada mais; um administrador não dono não a vê.
- Repetir o envio não duplica convocatória nem associação.
- Textos em `pt`, `en`, `es` e `fr`; alvos de 44 px; claro e escuro.
