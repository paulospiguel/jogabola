# Plano — Clube: treinador marca jogos e dono vê as equipas

[Especificação](../specs/2026-12-23-clube-treinador-e-dono-design.md) · [ADR 0013](../../adr/0013-club-owner-operation.md)

Branch própria, criada depois do commit da paleta. Cada tarefa começa por um teste que falha.

1. **Permissão.** `src/lib/staff-permissions.ts` (excluir do cargo diretor), rótulos, migração Drizzle da restrição `team_staff_permissions_check`. Testes em `staff-permissions.test.ts`.
2. **Vínculo.** `src/actions/team-staff.actions.ts`: inserir `club_members` ao conceder, na mesma transação; erro `STAFF_NOT_CLUB_MEMBER`; registo no histórico. Aviso na folha de staff.
3. **Escrita de jogos.** `src/db/queries/club-calendar.ts`: substituir a exigência de dono por dono ou `fixtures.manage` em `createFixture` e no bloqueio de `linkMatchSession`/`unlinkMatchSession`; `canManage` e `listMyClubs` devolvem as equipas geríveis. Testes de integração de isolamento e revogação.
4. **Interface do treinador.** `club-context.tsx`, `fixture-form.tsx`: usar as equipas geríveis.
5. **Projeção do dono.** `listVisibleClubTeams` e `club-teams.tsx`. Testes com dono, administrador, membro e outro clube.
6. **Convocatória a partir do jogo.** `createMatchSessionsWithPayout` aceita `fixtureId`; `fixture-detail.tsx` abre a folha pré-preenchida.
7. **Selo.** `club-shell.tsx` e chave `roles.owner` nos quatro locales.
8. **Fecho.** ADRs 0005, 0006 e 0013, `CONTEXT.md`; `pnpm lint`, `ts-check`, `test`, `build`; testes de integração contra a base local; percurso em localhost, claro e escuro.
