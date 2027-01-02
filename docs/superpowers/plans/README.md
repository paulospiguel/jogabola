# Índice de planos de implementação

Apenas planos revistos, accionáveis e prontos para execução permanecem neste directório ao lado deste índice. O fluxo canónico é Superpowers; planos arquivados são evidência e contexto, não uma fila de trabalho.

## Estados

- **Active** — plano revisto, accionável e actualmente elegível para execução.
- **Needs review** — plano com deriva ou evidência insuficiente; exige nova revisão contra o código vivo antes de poder ser executado.
- **Completed** — plano com evidência concreta de implementação, como commits, símbolos vivos ou verificação registada.
- **Superseded** — plano substituído por uma decisão ou implementação posterior e que já não deve ser executado.
- **Historical** — roteiro, auditoria ou índice preservado apenas como contexto histórico.

## Active

| Estado | Data | Título | Dependências | Caminho actual |
| --- | --- | --- | --- | --- |
| Active | 2026-07-17 | Repository and Agent Structure Consolidation — falta o adaptador `.claude/skills` e a verificação final (Task 6) | — | [Plano](2026-07-17-repository-agent-structure.md) |
| Active | 2026-11-25 | Preparação local e reestruturação AI Club OS — etapas 0–1 validadas, 2 parcial; 3–6 por iniciar | Base local antes das migrações de domínio | [Plano](2026-11-25-ai-club-os.md) |
| Active | 2026-11-26 | Staff da equipa, Plantel e transferência de propriedade — [QA final aprovada](../../qa/perfil-staff-v5.md), integração Git pendente (Task 11.3) | ADR 0006; substitui o co-capitão | [Plano](2026-11-26-team-staff-and-roster.md) |
| Active | 2026-12-14 | Arena — usabilidade, legibilidade e temas claro e escuro | [Etapa 5 em preparação local](../../qa/arena-usabilidade/etapa-5.md) · [Etapa 4](../../qa/arena-usabilidade/etapa-4.md) aguarda ensaios de campo e equipamento real | [Plano](2026-12-14-arena-usabilidade-e-temas.md) |
| Active | 2026-12-14 | Homepage e primeira convocatória — implementação local validada, falta a medição | Lançamento autorizado | [Plano](2026-12-14-homepage.md) |
| Active | 2026-12-20 | Clube e Equipa — [referência](../../qa/clubes-e-equipas.md#referência-histórica), [onboarding](../../qa/clubes-e-equipas-etapa-1.md), [contexto da Arena](../../qa/clubes-e-equipas-etapa-2.md), [homepage](../../qa/clubes-e-equipas-etapa-3.md), [páginas relacionadas](../../qa/clubes-e-equipas-etapa-4.md) e [integração e QA](../../qa/clubes-e-equipas.md) verificados localmente. A [preparação local da etapa 6](../../qa/clubes-e-equipas-etapa-6.md) está testada. Faltam o lançamento autorizado e a medição de campo | ADR 0004–0007, 0010 e 0013. Preservar plano Homepage 2026-12-14 | [Plano](2026-12-20-clubes-e-equipas.md) |
| Active | 2026-12-20 | Observabilidade técnica, produto, disponibilidade e IA — implementação por iniciar | ADR 0011; preservar Statsig e consentimento; integrar medição dos planos Homepage, Clube/Equipa e Arena | [Plano](2026-12-20-observabilidade.md) |
| Active | 2026-12-20 | Jornada no futebol — jornada pessoal 2.2–2.3 iniciada localmente; restantes fases dependem de validação | Clube e Equipa; ADR 0012 proposto; ADR 0011 | [Plano](2026-12-20-jornada-futebol.md) |
| In progress | 2026-12-23 | Clube: treinador marca jogos e dono vê as equipas — implementado, por integrar | ADR 0013; integrar primeiro a paleta | [Plano](2026-12-23-clube-treinador-e-dono.md) |
| Needs review | 2026-12-23 | Clube: convites para membros e administradores — aguarda aprovação | ADR 0015 proposto | [Plano](2026-12-23-convites-clube.md) |

## Continuidade

| Estado | Data | Título | Dependências | Caminho actual |
| --- | --- | --- | --- | --- |
| Contexto de retoma | 2026-12-18 | Decisões UI/UX, mockups aprovados, estado e próximos passos | Branch `feat/english-routes-player-credential` | [Guia de continuidade](2026-12-18-ui-ux-continuidade.md) |

## Completed

| Estado | Data | Título | Dependências | Caminho actual |
| --- | --- | --- | --- | --- |
| Completed | 2026-12-10 | Perfil público do jogador | ADR 0008 | [Plano](../../archive/plans/completed/2026-12-10-public-player-profile.md) |
| Completed | 2026-07-18 | Fluid Page Transitions — skeletons, pending nav, latência SSR | — | [Plano](../../archive/plans/completed/2026-07-18-fluid-page-transitions.md) |
| Completed | 2026-11-26 | Simulador de Jogo 3D com dados fictícios | — | [Plano](../../archive/plans/completed/2026-11-26-match-simulator.md) |
| Completed | 2026-07-11 | Verification baseline — vitest, CI, first tests | — | [Plano](../../archive/plans/completed/001-verification-baseline.md) |
| Completed | 2026-07-11 | Auth/authz on payment, attendance and chat-token surfaces | 001 | [Plano](../../archive/plans/completed/002-server-action-auth-hardening.md) |
| Completed | 2026-07-11 | Guest OTP rate limiting and lockout | 001; após 002 | [Plano](../../archive/plans/completed/003-guest-otp-rate-limiting.md) |
| Completed | 2026-07-11 | Finish PostHog → Statsig migration and dependency cleanup | — | [Plano](../../archive/plans/completed/004-finish-analytics-migration-dep-cleanup.md) |
| Completed | 2026-07-13 | Cronómetro UX fixes | — | [Plano](../../archive/plans/completed/006-timer-cronometro-ux-fixes.md) |
| Completed | 2026-05-02 | Homepage Redesign | — | [Plano](../../archive/plans/completed/2026-05-02-homepage-redesign.md) |
| Completed | 2026-05-06 | Freemium, i18n Audit, Roadmap Page & UI Cleanup | — | [Plano](../../archive/plans/completed/2026-05-06-freemium-i18n-roadmap.md) |
| Completed | 2026-07-13 | Timer Growth Loop | — | [Plano](../../archive/plans/completed/2026-07-13-timer-growth-loop.md) |
| Completed | 2026-07-14 | Mini-torneio | Timer existente | [Plano](../../archive/plans/completed/2026-07-14-timer-tournament.md) |
| Completed | 2026-07-15 | App Hardening Sweep | Auditoria de 2026-07-11; plano 005 parcialmente absorvido | [Plano](../../archive/plans/completed/2026-07-15-app-hardening-sweep.md) |
| Completed | 2026-07-15 | Group Player Goals | Timer existente | [Plano](../../archive/plans/completed/2026-07-15-group-player-goals.md) |
| Completed | 2026-07-15 | Timer UX Sweep | Timer e mini-torneio | [Plano](../../archive/plans/completed/2026-07-15-timer-ux-sweep.md) |
| Completed | 2026-07-16 | Arena UI/UX Improvements | Especificação Arena UI/UX | [Plano](../../archive/plans/completed/2026-07-16-arena-ui-ux-improvements.md) |
| Completed | 2026-06-01 | Co-capitão — guia de implementação | `withAuthAction`; permissões de equipa | [Plano](../../archive/plans/completed/co-capitao-implementacao.md) |

## Superseded

| Estado | Data | Título | Dependências | Caminho actual |
| --- | --- | --- | --- | --- |
| Superseded | 2026-07-11 | Replace stale agent instructions and add a real README | —; substituído por `AGENTS.md` e adaptadores symlink | [Plano](../../archive/plans/superseded/005-fix-stale-docs-and-readme.md) |

## Needs review

| Estado | Data | Título | Dependências | Caminho actual |
| --- | --- | --- | --- | --- |
| Needs review | 2026-04-30 | Architecture Deepening | — | [Plano](../../archive/plans/needs-review/2026-04-30-architecture-deepening.md) |
| Needs review | 2026-04-30 | shadcn/ui Migration | Instalação de primitives shadcn | [Plano](../../archive/plans/needs-review/2026-04-30-shadcn-migration.md) |
| Needs review | 2026-05-23 | JogaBola v3 Interface Flow Improvements | Design standalone v3 | [Plano](../../archive/plans/needs-review/2026-05-23-v3-interface-flow-improvements.md) |
| Needs review | 2026-05-25 | Refactor da codebase JogaBola | — | [Plano](../../archive/plans/needs-review/2026-05-25-codebase-refactor.md) |
| Needs review | 2026-06-01 | Plano de Implementação Pré-Lançamento | Branch `release02`; serviços externos | [Plano](../../archive/plans/needs-review/jogabola-plano-implementacao-pre-lancamento.md) |
| Needs review | 2026-06-22 | Remover mockup e corrigir modais desktop | Branch `release02`; mockup v3 | [Plano](../../archive/plans/needs-review/plano-agente-modais-mockup.md) |

## Historical

| Estado | Data | Título | Dependências | Caminho actual |
| --- | --- | --- | --- | --- |
| Historical | 2026-07-11 | Implementation Plans — auditoria e estado | Planos 001–006 | [Documento](../../archive/plans/historical/audit-plans-README.md) |
| Historical | 2026-05-13 | Plano de Implementação MVP | — | [Documento](../../archive/plans/historical/mvp-implementation-roadmap.md) |

## Arquivos relacionados

- [Planos concluídos](../../archive/plans/completed/)
- [Planos substituídos](../../archive/plans/superseded/)
- [Planos que exigem revisão](../../archive/plans/needs-review/)
- [Planos históricos](../../archive/plans/historical/)
- [Snapshot do advisor de 2026-07-16](../../archive/advisor/2026-07-16/)
