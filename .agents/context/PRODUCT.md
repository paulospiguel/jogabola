# Product

## Register

product

## Users

**Primary — Capitão / Organizador**
Amateur football team captain or club organizer. May manage one or several independent teams, a club with its own teams, or both. Manages the group out of love for the sport and social glue, not obligation. Context: phone in hand between training sessions, at the field, in the WhatsApp thread that got too complex. Job: create events, confirm the lineup, chase payments, close the cost split, record results. Needs speed and control. Friction kills motivation to keep organizing.

**Secondary — Atleta / Jogador**
Team member who shows up (or doesn't). Context: quick mobile glance before or after work. Job: confirm presence, pay their share, see how they're performing vs teammates. Engagement is passive; the product earns their attention through relevant, personalized data.

**Tertiary — Convidado**
One-off participant, brought by a regular. No account required. Identified by email. May become a full Atleta over time. Experience must be frictionless: confirm, pay, done.

### Onboarding

Onboarding supports both active account roles: **Capitão / Organizador (`captain`)** and **Atleta / Jogador (`athlete`)**. Unreleased roles (such as Árbitro or Adepto) must not appear as disabled options in the onboarding flow.

A intenção de gestão distingue-se do papel de conta: organizar uma equipa independente ou gerir um clube. Orientar ambas as intenções dentro de `captain`, sem criar um terceiro papel de conta nem exigir a criação de um clube. O atleta mantém o percurso atual, podendo entrar nas equipas para as quais tem acesso. A intenção de onboarding não atribui permissões.

## Visão transversal — a jornada no futebol

«O futebol é uma jornada. O JogaBola acompanha a tua.» é a proposta de marca a validar. A pessoa entra para uma tarefa concreta e pode evoluir em vários percursos ao longo do tempo, inclusive em simultâneo. A jornada pessoal acompanha a pessoa; a jornada da Equipa guarda a história coletiva; a jornada do Clube acompanha a evolução da estrutura desportiva. A operação continua orientada às necessidades presentes na Arena. Não confundir intenção de onboarding, jornada, vínculo, autorização e plano de subscrição. Um atleta pode tornar-se organizador, Dono de Equipa/Clube ou Staff sem mudar de conta e sem perder a história autorizada; não atribuir funções só por declaração. Dados ausentes não são factos: separar histórico declarado e registado, não confundir confirmação com presença física nem atribuir resultados de terceiros a um gestor.

A entrada de Clube deve evoluir para Visão geral/Equipas, com associação expressa de outras Equipas próprias elegíveis após a primeira, preservando a autonomia. O primeiro cliente do Clube é uma pessoa que controla várias Equipas; convites para membros não são prioritários. O [ADR 0013](../../docs/adr/0013-club-owner-operation.md) aceita que o Dono do Clube veja nome, escalão e estado de todas as Equipas associadas, sem dados privados nem gestão, e que o Dono da Equipa delegue no treinador a marcação de jogos competitivos. O alargamento a administradores do Clube continua a exigir decisão. A jornada pessoal básica continua gratuita; monetização é hipótese de capacidade, eficiência e coordenação organizacional, não retenção artificial de história. Nenhuma alteração de planos nesta fase.

Ver [especificação de jornada](../../docs/superpowers/specs/2026-12-20-jornada-futebol.md), [plano](../../docs/superpowers/plans/2026-12-20-jornada-futebol.md) e [ADR 0012 proposto](../../docs/adr/0012-journey-and-club-structure.md). O plano de clareza Clube/Equipa permanece válido; apenas ampliar o onboarding e website conforme as fases e evidência.

A próxima entrega fecha o ciclo de convocar, confirmar, jogar e cobrar. Pausar novos trabalhos de simulador 3D, avatar 3D e expansão do Clube até à primeira medição semanal com equipas reais. A manutenção dos percursos existentes continua. O Secretário de IA está em desenvolvimento. A equipa pode começar pelo lembrete revisto pela pessoa responsável e medir as respostas antes de ativar automação com IA. A lista de espera regista a preferência de plano para informar as decisões comerciais. Ver [ADR 0014](../../docs/adr/0014-callup-audit-remediation.md).

## Modelo de produto — Clube e Equipa

**Equipa é a unidade do jogo. Clube é a unidade da organização desportiva.** Uma equipa pode existir por si só, ou estar associada a um clube. Um clube organiza uma ou mais equipas/escalões, mesmo que comece apenas com uma. Pode ficar sem equipas no ciclo de vida permitido. A conta pode gerir várias equipas independentes, vários clubes ou ambos; não existe uma organização-mãe obrigatória.

- **Equipa independente** — para organizar jogos e treinos, plantel, presenças, convidados, custos e histórico sem a estrutura competitiva de um clube. Ex.: amigos que jogam à quinta-feira.
- **Clube** — para organizar épocas, adversários e calendário competitivo das suas equipas/escalões (ex.: Seniores e Sub-19). As operações diárias continuam nas equipas. Um clube com uma só equipa pode fazer sentido se necessita desta estrutura.
- **Evolução sem recomeçar** — criar primeiro uma equipa independente e, quando a necessidade surgir, associá-la a um clube existente autorizado ou criar um clube com essa primeira equipa. A gestão e o histórico da equipa mantêm-se. No fluxo atual, criar um clube exige essa primeira equipa; não prometer criação de clube vazio nem migração de equipas já associadas.
- **Não confundir quantidade com estrutura** — duas equipas independentes não constituem automaticamente um clube; os limites e preços dos planos são uma decisão comercial separada, não uma definição de domínio.

Regra de comunicação: a homepage deve explicar os dois percursos antes de apresentar planos, privilegiar a primeira convocatória para quem só quer jogar e mostrar a possibilidade de evoluir. A Arena deve indicar claramente o âmbito atual (Equipa independente, Equipa de um clube ou Clube). A intenção de gestão de clube não implica acesso a todas as equipas nem funcionalidades futuras de gestão centralizada.

Ver [regras do domínio](CONTEXT.md#regras-de-negócio--clubes-e-equipas) e [especificação de jornadas](../../docs/superpowers/specs/2026-12-20-clubes-e-equipas-jornadas.md).

## Product Purpose

JogaBola is the operational backbone for amateur football teams and clubs in Portugal — the tool that replaces the chaos of WhatsApp threads, spreadsheet cost splits, and memory-based rosters. It handles convocatórias (match/training events), attendance tracking, payment splitting, stats, rankings, and seasonal history.

Success looks like: a Capitão who can create and close an event end-to-end in under two minutes, and an Atleta who opens the app once before the game and once after payment, and feels their team's history growing.

## Medição de valor e usabilidade

A métrica principal proposta é o número semanal de Equipas ativas que criam uma convocatória e recebem pelo menos uma confirmação de outro participante, independentemente de estarem ou não associadas a um Clube. Medir ativação, retenção de Equipas, tempo até primeira convocatória e conclusão efetiva de tarefas (não apenas cliques, registos ou visitas). Os funis de analytics representam a população consentida; a contagem operacional agregada é distinta e não deve expor dados privados. A definição, critérios e cobertura estão no [plano de observabilidade](../../docs/superpowers/plans/2026-12-20-observabilidade.md); a recolha opcional respeita o [ADR 0011](../../docs/adr/0011-observability.md).

## Strategic Direction — AI Club OS

JogaBola is evolving from team-management software into the operational platform for amateur clubs and teams, with virtual AI staff embedded in useful workflows. AI supports the existing product; it is not a generic chatbot that replaces the team's tools or the organizer's judgement.

### First validated workflow

The first cycle focuses on a Secretary for a senior team. The coach or organizer asks for availability for a match. The Secretary prepares the request, interprets each athlete's response, and surfaces confirmations and unresolved answers. Start with synthetic data for two clubs. Measure time saved, duplicate requests, and manual corrections before expanding the pilot.

The human remains responsible for decisions and outbound communication. Clear replies can update attendance only through an authorized action. Ambiguous replies require clarification. The organizer reviews a message before it is sent to the squad.

### Business guardrails

- An AI staff member has its own identity and an explicit club/team scope; it never acts as the human who requested the task.
- Authorization is checked on the server for every read and action. A club's private data is not visible to another club.
- Each action is attributable, auditable, safe to retry, and subject to cost/token limits. Revocation blocks future actions; exhausted quotas block inference.
- Preserve existing recreational events, team history, and member workflows while adding clubs, seasons, and competitive fixtures incrementally.
- Validate the Secretary before expanding to an Analyst. Consider voice only after pilot evidence and an explicit consent/retention decision.

### Architecture direction

Build the first cycle in the existing Next.js, Drizzle, and PostgreSQL application, with local development through Docker Compose and server-side text inference through OpenRouter. Prefer a vertical slice over new infrastructure. Defer a hosted worker, voice, and vector database until measured requirements justify them. The active implementation sequence and acceptance criteria live in `docs/superpowers/plans/2026-11-25-ai-club-os.md`.

### Player network

A shareable public player profile (opt-in, 18+) is the athlete-side growth loop: it gives players a reason to sign up and will later let teams find new players. It extends the athlete identity and does not replace team workflows. See `docs/adr/0008-public-player-profile.md`.

### Progressive plan model

The operating entity is based in Portugal. Launch in Portugal, expand to other European markets, then Brazil. Charge JogaBola subscriptions by card. Prefer one subscription covering all teams owned by the account within its plan limits, including teams across clubs. Club membership or staff access alone does not extend coverage.

For in-app payments to teams, offer the widest eligible set of methods for the recipient, market, currency and purpose. Keep manual cost sharing available independently of subscription billing. See [ADR 0011](../../docs/adr/0011-subscription-billing.md).

Clubs and solo organizers start free and grow only when operational complexity justifies it:

- **Grátis (`free`)** — Entry tier for solo managers and casual groups replacing WhatsApp chaos (up to 3 teams, 25 athletes per team, 10 monthly events).
- **Básico (`basic`)** — Regular weekly teams needing payment proofs, pending reminders, and full season history.
- **Amador (`amateur`)** — Competitive amateur squads and small managers adding multiple teams, seasons, fixtures, and initial Secretary AI quota under human review.
- **Profissional (`pro`)** — Multi-team amateur clubs and academies requiring centralized multi-team operations, expanded virtual staff quotas, and advanced seasonal reporting.
- **Campeão (`champion`)** — Custom contact-sales tier for larger clubs and organizations seeking bespoke limits, assisted onboarding, and exclusive capabilities.

Club data isolation, server-side authorization, and the AI action audit log are guardrails on every plan, never paid upsells. Paid tiers sell capacity, workflow, and AI quota.

## Brand Personality

**Três palavras:** Eficiente. Desportivo. Sólido.

Tone: direct, close, sporting. Imperative verbs in CTAs. Numbers over prose. The energy of a tool built by someone who plays, for people who play — not by a sports federation for compliance.

Emotional target: the Capitão opens the app and feels in control. Not overwhelmed by data, not patronized by a tutorial, not trapped in a form. Everything they need is one tap away. The Atleta opens it and feels the team's identity — their own stats, their crew's history, the next game on the horizon.

## Anti-references

- **Apps corporativas genéricas**: Salesforce, Monday, Jira. Soulless productivity UI. Grid tables, dense sidebars, no personality. JogaBola is a tool for athletes, not office workers.
- **Apps de futebol oficial**: UEFA, FPF, Liga apps. Overbuilt for federations, formal language, bureaucratic flows. JogaBola is for the Sunday league, not the Champions League.
- **WhatsApp / grupos de chat**: JogaBola must feel like a product with structure and real data, not a prettier group chat. Structure, hierarchy, and decision flows must be evident.

## Design Principles

1. **Capitão first.** Every screen and interaction is optimized for the person in charge. Decisions are one tap away. The Atleta experience is a simplified view of the same data, not a separate product.

2. **Velocidade sobre completude.** Quick actions beat comprehensive forms. Show the essential, offer the rest on demand. A Capitão creating an event should finish before they forget they started.

3. **Dados que significam algo.** Display results and history, not abstract metrics. "Vitória 3-1 vs Sporting FC" not "3 events completed." Numbers earn their size through meaning, not decoration.

4. **Desportivo mas sério.** The energy of real sport, not a cartoon game. No excessive gamification, no confetti for logging in. Badges and rankings exist because football is competitive — they serve the sport, not engagement loops.

5. **A equipa como identidade.** The team is the product's soul, not the individual user account. Surface team moments, collective history, and group dynamics. The individual sees themselves within the crew, not instead of it.

6. **Mobile-first, desktop-different.** The primary surface is a phone at a football pitch, not a browser at a desk. Every interaction is designed for one thumb, ambient noise, and 10-second attention spans. The desktop version is not a stretched mobile layout; it has its own density, sidebar navigation, and richer data views — but it never drives design decisions for shared features.

## Accessibility & Inclusion

- **Target:** WCAG AA compliance.
- **Motion:** Respect `prefers-reduced-motion`. All animations must degrade gracefully to instant transitions.
- **Color:** Never rely on color alone for state — always pair color with icon or text (e.g. confirmed status = green + checkmark + "Confirmado").
- **Touch targets:** Minimum 44×44px on mobile. Field conditions are not ideal; fat-finger tolerance is required.
- **Language:** PT-PT exclusively in UI. No English labels in user-facing strings.
