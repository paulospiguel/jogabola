# 8. Perfil público do jogador e seguidores

Data: 2026-12-10

## Estado

Aceite.

## Contexto

O JogaBola é centrado na equipa. Queremos um segundo motor de crescimento: um perfil de jogador partilhável, que leve atletas a registar-se e, mais tarde, permita às equipas encontrar jogadores. É uma extensão da identidade do Atleta; não substitui os fluxos de equipa nem a direção AI Club OS.

## Decisão

1. **Perfil público** em `/players/[handle]`, legível sem sessão.
2. **Fechado por omissão.** Só o próprio publica. Publicar exige data de nascimento e idade igual ou superior a 18 anos. A idade é reavaliada em cada leitura.
3. Um perfil fechado responde como inexistente a terceiros. O próprio vê a pré-visualização.
4. **Lista fechada de campos públicos:** nome, foto, posições, auto-avaliação (identificada como tal), pé preferido, nacionalidade, número, idade, bio, localidade, Instagram, contagem de seguidores e histórico. Email, telefone e data de nascimento nunca saem do servidor.
5. **Histórico** com duas origens visualmente distintas: *verificado* (equipas e presenças registadas no JogaBola, ocultável pelo jogador) e *declarado* (passagens escritas pelo jogador).
6. **Seguir** é unidirecional, exige sessão, só se aplica a perfis publicados e é idempotente.
7. Instagram é apenas um nome de utilizador validado; não há integração OAuth.

## Fora de âmbito

Pesquisa/descoberta de jogadores, listas de seguidores, notificações de novo seguidor, mensagens entre jogadores e equipas, e moderação por denúncia. A descoberta é o passo seguinte; a flag «aberto a convites» já fica guardada.

## Consequências

Três tabelas novas (`player_public_profiles`, `player_follows`, `player_career_entries`), todas com eliminação em cascata a partir de `user`. Os dados de perfil já existentes (`profile.custom_fields`, `player_ratings`) são reutilizados, não duplicados.
