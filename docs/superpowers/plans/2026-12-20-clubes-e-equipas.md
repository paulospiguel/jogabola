# Clube e Equipa — plano de implementação da clareza de produto

20 de dezembro de 2026 · Active · Etapas 0 a 5 verificadas localmente a 23 de dezembro de 2026. A [preparação local da etapa 6](../../qa/clubes-e-equipas-etapa-6.md) está testada. Faltam o lançamento autorizado e a medição de campo.

Ver [referência visual, contratos e validação](../../qa/clubes-e-equipas.md). Base da etapa 0 em `a5cb8181` com as alterações locais da V5. A autoria da intenção opcional, do desenho da home e dos estados da Arena é anterior a esta etapa. A validação desta cópia não comprova a publicação dessas alterações.

**Resultado:** tornar explícita a relação opcional entre Clube e Equipa no produto, diminuir a fricção para organizadores de futebol recreativo e orientar quem pretende gerir a estrutura competitiva. Aplicar a [especificação de jornadas](../specs/2026-12-20-clubes-e-equipas-jornadas.md) e os seus critérios CE-01 a CE-12. Preservar o [plano Homepage anterior](2026-12-14-homepage.md) e o estado atual do [AI Club OS](2026-11-25-ai-club-os.md).

A referência da etapa 0 está no [PR #64](https://github.com/paulospiguel/jogabola/pull/64), commit `99100663`. A [validação da etapa 1](../../qa/clubes-e-equipas-etapa-1.md) documenta as escolhas, a retoma, as saídas sem associação e as três rondas de revisão. O [PR #65](https://github.com/paulospiguel/jogabola/pull/65) contém o commit `889308b2`. A [validação da etapa 2](../../qa/clubes-e-equipas-etapa-2.md) cobre a entrada na Arena, o resumo do clube, as equipas visíveis, o calendário e a associação opcional.

## Continuidade — jornada no futebol

A [visão transversal de jornada](../specs/2026-12-20-jornada-futebol.md) aprofunda duas partes sem invalidar os critérios CE-01–12: múltiplas perspetivas numa conta e gestão estrutural de Equipas do Clube. Coordenar a etapa 2 deste plano com a fase 1 do [plano de jornada](2026-12-20-jornada-futebol.md) (Visão geral, Equipas e associação opcional após primeira Equipa); não duplicar implementação. O onboarding conserva role principal e primeira convocatória, com evolução multi-intenção na fase 2 da jornada. Copy funcional mantém prioridade; hipótese de marca testada gradualmente. O [ADR 0012 proposto](../../adr/0012-journey-and-club-structure.md) não altera autorizações existentes; novos contratos têm gate próprio.

## Referência de código revista na etapa 0

O plano original tomou como referência `57e5680c`. Os pontos de entrada abaixo refletem a V5 local e são relativos à raiz.

- Onboarding: `src/app/(mobile)/(protected)/onboarding/page.tsx`, `_components/onboarding-client.tsx`, `survey-step.tsx`, `survey-choices.ts`; `src/actions/onboarding.actions.ts`. O fluxo atual usa `captain`/`athlete`, objetivos e contexto, com saída para `/arena`. O esquema em `src/lib/onboarding.ts` já aceita `managementIntent` opcional para `captain`.
- Equipa: `src/components/arena/create-team-sheet.tsx`; rotas `src/app/(mobile)/(protected)/arena/team`, `team-settings`, `events` (agenda em `?view=calendar`), `payments`, `staff` e dashboard `arena/page.tsx`.
- Clube: `src/app/(mobile)/(protected)/arena/club` (entrada `_components/club-entry.tsx`, decisão `_utils/club-entry.ts`, `create-club-sheet.tsx`, `join-club-options.tsx`, `[clubId]/page.tsx`, `[clubId]/settings/page.tsx`). A ação `createClubWithTeam` já exige uma equipa elegível e gera a época inicial; `attachTeamToClub` valida admin + Dono e equipa livre. Reutilizar `src/actions/clubs.actions.ts` e `src/db/queries/club-calendar.ts`.
- Website: `src/app/(public)/(website)/page.tsx` e `_components/hero-section.tsx`, `product-showcase-section.tsx`, `impact-section.tsx`, `faq-section.tsx`, `plans-teaser-section.tsx`, `plans-section.tsx`, `secretary-section.tsx`, `game-closing.tsx`, `site-access.ts` e `entry-destination.ts`. Rotas `pricing`, `roadmap`, `ai-secretary`, `waitlist`, `contact`. A página pública fica em `src/app/(public)/teams/[slug]/page.tsx`.
- Traduções: `src/locales/pt.json`, `en.json`, `es.json`, `fr.json`. Limites: `src/constants/plans.ts`. Não alterar limites nem preços.

## Sequência e entregáveis

- [x] **0. Baseline e contratos.** Rever código, ADRs 0004–0007 e 0010, resolver as diferenças de estado/flags e registar screenshots da homepage, onboarding e estados da Arena em mobile/desktop. Registar o percurso de primeira convocatória e contratos existentes; validar a copy e destinos sem sessão/com sessão. Sem migração de BD. Se uma capacidade não estiver disponível, não a anunciar como tal.
- [x] **1. Onboarding (CE-02, 03, 08, 12).** Manter as duas funções existentes e reutilizar a escolha de intenção já presente no contexto. Validar transições e skip/back/reload. Ligar à criação/seleção de equipa existente; para intenção clube, continuar para a confirmação da primeira associação após sucesso, com saída segura. Estado de intenção não é autorização. Testar escolhas, cancelamento e sessão. Respeitar o plano de UX Arena e as flags existentes.
- [x] **2. Entrada e contexto da Arena (CE-04 a 09, 12).** Atualizar perfil/definições de equipa, seletor/dashboard, ecrãs de clube e estados vazios. Mostrar apenas ações elegíveis e contexto autorizado; reaproveitar os sheets e ações existentes. Em eventos/calendário/staff/pagamentos, distinguir operação por equipa vs. clube. Cobrir seletores com múltiplos espaços, equipa associada, clube arquivado, erro e concorrência usando testes de domínio existentes. Não alargar privilégios.
- [x] **3. Homepage (CE-01, 10, 11).** Rever hero, demonstração, secção de públicos, FAQ, planos e CTA final com a copy de referência e os estados reais. Colocar explicação antes dos planos sem acrescentar um passo ao primeiro evento. Garantir destinos válidos com intenção opcional, login e preservação de sessão. Manter design existente, sem depoimentos ou métricas inventados. A [verificação da etapa 3](../../qa/clubes-e-equipas-etapa-3.md) inclui a demonstração interativa do Secretário IA.
- [x] **4. Páginas relacionadas (CE-08, 10, 11).** Alinhar planos, roadmap, IA, lista de espera, contacto e metadados. Rever a terminologia e a privacidade das páginas públicas de equipa. Distinguir o que está disponível, em piloto ou previsto. Manter preços e limites da fonte atual nas quatro línguas. A [verificação da etapa 4](../../qa/clubes-e-equipas-etapa-4.md) inclui a simulação em `/ai-secretary` e as ligações antigas.
- [x] **5. Integração e QA.** Integrar as quatro traduções; testar com utilizadores sintéticos representando dono de equipa, dono/admin de clube, membro de clube sem vínculo à equipa, staff, atleta e convidado. Rever transições de intenção e isolamento; validar CE-01–12. QA de jornadas e QA de integração independentes, sem escrita; registar evidências e desvios num relatório novo em `docs/qa/clubes-e-equipas.md`. Executar `pnpm lint`, `pnpm ts-check`, `pnpm test`, `pnpm build` e testes de integração com PostgreSQL local conforme regras do repositório, sem credenciais/dados de produção. Verificar Chromium 320/390/1440 px, temas existentes, teclado, movimento reduzido e ausência de overflow. Usar os contratos atuais como ponto de partida (abaixo). O [relatório da etapa 5](../../qa/clubes-e-equipas.md) regista os 12 critérios, as capturas e as três rondas sobre a base `1d8b7571` da etapa 4. A última ronda aprovou a UI com 9,8/10 e o negócio com 10/10. Commit [2e748ce4](https://github.com/paulospiguel/jogabola/commit/2e748ce4e0fa8f8609ce1c549acd16b2efb0d13d) enviado para `develop`.
- [ ] **6. Medição após lançamento autorizado.** Registar referência e comparação do funil das duas intenções e da primeira convocatória (com consentimento). Fazer teste de compreensão com organizadores recreativos e responsáveis de clubes; registar feedback e ajustes. Encerrar o plano apenas com evidência, não com o merge desta documentação.
  - [x] Preparar a [ficha de compreensão](../../qa/clubes-e-equipas/etapa-6/ensaio.html) e o [comparador de agregados](../../qa/clubes-e-equipas-etapa-6.md#comparação-reproduzível). Verificar com dados fictícios, em separado das métricas do produto.
  - [ ] Confirmar autorização, versões, consentimento e cobertura de cada etapa antes da comparação. Registar uma referência válida para os dois percursos.
  - [ ] Comparar janelas equivalentes, observar os dois perfis em campo, documentar as confusões, ajustes e nova verificação. Proteger a ativação recreativa ao tomar a decisão.

## Testes de referência

- `src/lib/club-team-cohort.test.ts`, `src/lib/club-team-measurement.test.ts`, `src/actions/__tests__/management-start.integration.test.ts`
- `src/app/(mobile)/(protected)/onboarding/_components/survey-choices.test.ts`
- `src/app/(mobile)/(protected)/arena/club/_utils/club-calendar-utils.test.ts`
- `src/actions/__tests__/club-calendar.auth.test.ts`
- `src/db/queries/__tests__/club-calendar.integration.test.ts`, `src/actions/__tests__/profile-staff.integration.test.ts`
- `src/app/(mobile)/(athlete)/event/[id]/_utils/event-auth-href.test.ts`, `src/components/arena/sidebar.test.ts`
- `src/lib/__tests__/club-calendar-isolation-contract.test.ts`, `club-calendar-locale-contract.test.ts`, `create-team-sheet-mount-contract.test.ts`

Complementar com testes de intenção e encaminhamento, visibilidade de ações por acesso/estado, paridade de locales e uma verificação de links públicos que não expõem dados competitivos. Os critérios de aceitação da especificação são a lista de verificação funcional.

## Passagem de trabalho

Após 0, onboarding/Arena (1–2) e website (3–4) podem avançar em paralelo, com acordo sobre intenção, destinos e copy. Um integrador mantém as traduções partilhadas e contratos de navegação. QA independente em 5. Resolver alterações de autorização por ADR antes de implementar; decisões comerciais (incluindo número de equipas grátis ou pagas) ficam fora do plano. Manter o documento atualizado com commits, testes e desvios reais.
