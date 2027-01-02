# Convites para o Clube — plano de implementação

Spec: [convites](../specs/2026-12-23-convites-clube-design.md) · ADR 0015 · Branch `feat/clube-convites`

Molde: `src/actions/club-transfer.actions.ts` e `src/app/(mobile)/club-transfer/`.

- [ ] **1. Dados.** `src/db/schema/club-invitations.ts`, tipos de auditoria em `club-ownership-transfers.ts`, nova migração (só aditiva, com o número seguinte ao da última em `src/db/migrations/current`).
- [ ] **2. Regras (TDD).** Testes de integração primeiro, depois `src/db/queries/club-invitations.ts`: criar, novo link, cancelar, aceitar, recusar, listar, remover membro.
- [ ] **3. Actions e email.** `src/actions/club-invitations.actions.ts`, `src/schemas/club-invitation.schema.ts`, `src/components/emails/club-invite-email.tsx`, limpeza na eliminação de conta.
- [ ] **4. Página do convite.** `src/app/(mobile)/club-invite/[token]/`, sem indexação nem referrer; confirmar o regresso após entrada e onboarding.
- [ ] **5. Pessoas do Clube.** Secção nas Definições: lista, convidar, pendentes, remover. Convites recebidos em `/arena/club`.
- [ ] **6. Idiomas.** `pt`, `en`, `es`, `fr`.
- [ ] **7. Verificação.** `pnpm lint`, `ts-check`, `test`, integração, `build`; browser em porta própria com base própria e Mailpit; revisão `qa-integration-database` se o Paulo a pedir.
- [ ] **8. Fecho.** ADR 0015 aceite, `CONTEXT.md` e índice atualizados.

A migração tem de correr no deploy.
