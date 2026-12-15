# Perfil público do jogador

Decisão: [ADR 0008](../../../adr/0008-public-player-profile.md).

## Entrega

1. **Dados** — `src/db/schema/player-profiles.ts` e migração `current/0007`.
2. **Regras** — `src/lib/player-profile.ts` (handle, Instagram, elegibilidade 18+), com testes.
3. **Leitura** — `src/db/queries/player-profile.ts`: devolve só os campos públicos.
4. **Escrita** — `src/actions/player-profile.actions.ts`: guardar, seguir/deixar de seguir, adicionar/remover passagem. Testes de autorização.
5. **Página pública** — `/j/[handle]`: cartão de jogador, seguir, Instagram, partilhar, histórico, imagem Open Graph.
6. **Gestão** — `/arena/profile/public`: publicar, handle, localidade, Instagram, histórico; entrada a partir de `/arena/profile`.
7. Chaves i18n `playerProfile` em `pt`, `en`, `es`, `fr`.

## Aceitação

- Visitante sem sessão vê um perfil publicado; um perfil fechado dá 404.
- Menor de 18 ou sem data de nascimento não consegue publicar.
- Nenhum email, telefone ou data de nascimento no HTML público.
- Seguir duas vezes não duplica; ninguém se segue a si próprio.
- `pnpm lint`, `pnpm ts-check`, `pnpm test` passam.
