# Auditoria Completa de QA, UX (`$impeccable`) e Arquitetura — JogaBola

**Data:** 2026-12-11  
**Commit avaliado:** `7a15315` (`7a15315e20092d0a9026722a3f483f939a25043b` — `Merge pull request #40 from paulospiguel/feat/avatar-glb-blender`)  
**Método:** `dual-agent (A: w1a-impeccable-critique-a · B: w1a-impeccable-b-static)` + 4 agentes Browser QA CDP (`gemini-4-hydrogen-high`) + 1 agente Domínio/Duplicidade (`gemini-4-hydrogen-high`) + calibração `$jev-mcp` (`jev-1.14.0`) + revisão factual sénior (`claude-opus-5-5`)  
**Viewports verificados ao vivo:** PC (`1440×900`, scale 1) · Tablet (`768×1024`, mobile/scale 2) · Mobile (`390×844`, mobile/scale 2)  
**Motor de browser:** `Google Chrome for Testing 151.0.7922.34` headless via Chrome DevTools Protocol (CDP) com WebGL/SwiftShader, após dupla falha de `preview_resize` em separadores em segundo plano (`The desktop did not draw the page at the new size`).  
**Ambiente:** `http://localhost:3000` (`next dev --turbo`, PostgreSQL local `localhost:5432` com dados sintéticos `@jogabola.test`, sem alterações no checkout do código).

---

## 1. Resumo Executivo & Decisão de Qualidade

| Indicador | Resultado | Nota / Estado |
|---|---|---|
| **Type-check (`tsc --noEmit`)** | **PASS** (`0` erros) | Duração `4m40s` |
| **Lint (`biome check src`)** | **PASS** (`0` erros, `1` warning) | `757` ficheiros; 1 variável não usada em `teams.actions.ts:494` |
| **Testes (`vitest run`)** | **FAIL em paralelo / PASS isolados** | Suite completo: `3` ficheiros falharam por timeout `5000ms` (`5/791` testes; `17` integração ignorados). Isolados: `24/24` passaram em `3.34s` |
| **Impeccable Technical Audit** | **11 / 20** | **Aceitável** (necessita trabalho significativo em A11y, Performance, Responsivo e Theming) |
| **Impeccable Design Critique** | **21 / 40** (`52,5%`) | **Aceitável** (ADN desportivo autoral no core, mas prevenção de erros fraca, carga cognitiva alta e navegação duplicada) |
| **Contagem de Achados (pós-revisão sénior)** | **52 achados verificados** | **3 P0 (Bloqueadores)** · **20 P1 (Alta)** · **21 P2 (Média)** · **8 P3 (Baixa/Polimento)** · `1` falso positivo descartado (`QA-020`) |
| **Decisão de Release** | **BLOQUEAR RELEASE** | Existem P0 de bypass anónimo/listagem global, OTP sem rate limit com email bombing e armadilha de navegação em PWA standalone |

### Top 5 Problemas Mais Críticos (P0 + P1 Prioritários)
1. **`QA-001` [P0] — Listagem global sem sessão e IDORs em Server Actions (`match-sessions.actions.ts`, `attendance.actions.ts`, `payment-queries.actions.ts`):** `getCalendarEvents` e `getEvents` só aplicam `canViewTeam` dentro de `if (authUser && resolvedTeamId)` — sem sessão e sem `teamId`, o filtro desaparece e devolvem convocatórias de **todas as equipas** (`db/queries/events.ts:12`); `getEventAttendanceWithUsers`, `getPlayerHistory` e `checkEventDeletable` só verificam sessão, permitindo enumeração cross-team; `getPaymentById` expõe dados de pagamento a anónimos sem validar `guestAccessToken`.
2. **`QA-002a` [P0] — Bypass de rate-limit no OTP de Login (`auth-otp.actions.ts:48-59`):** `requestAuthSignInOTP` (chamado em `auth/page.tsx:154` e `athlete-rsvp-sheet.tsx:204,350`) faz `DELETE` + `INSERT` direto na tabela `verification` com `${otp}:0`, contornando o limite nativo do Better Auth (`3/60s`) e `resendStrategy: "reuse"`. Permite envio ilimitado de emails (custo Resend/email bombing) e reposição de `attempts = 0`.
3. **`QA-005` [P0] — Armadilha de navegação no Chat de `/arena/events/[id]` (`event-detail.tsx:344-356`, `globals.css:357-362`):** `EventChatTab` abre `fixed inset-0 z-[100]` dentro de `<main className="jb-arena-shell ...">` (`z-index: 1` no CSS cria stacking context). Em Mobile, a `MobileTopBar` (`z-40`) cobre o botão `<` (Voltar); como `manifest.ts:9` usa `display: "standalone"`, numa PWA instalada não existe botão voltar do browser — o utilizador fica preso. Em PC, a `ArenaSidebar` cobre o início do campo de escrita.
4. **`QA-012` + `QA-010` [P1 Funcional Agravado] — Atleta incapaz de confirmar/cancelar presença em `≥768px` e contador `0/16` em `/event/[id]`:** `EventActionBar` tem `md:hidden` (`event-action-bar.tsx:43`), impedindo qualquer confirmação/cancelamento de presença em Tablet/PC na Arena; simultaneamente, `/event/11` chama `getEventAttendanceWithUsers` que devolve `UNAUTHORIZED` para anónimos e `useEventAttendance` converte em listas vazias (`0/16` e `isFull = false`), agravando `QA-034` (falta de controlo de lotação no servidor).
5. **`QA-002b` + `QA-044` [P1 Transaccional] — Ausência de máquina de estados de pagamento canónica e multas duplicadas:** Nenhum código da app escreve `payments.status = "paid"`, mas 5 locais leem `"paid"` em vez de `"approved"` (bloqueando chat a atletas aprovados e mostrando `approved` como `PENDING` no plantel); `payments.match_reservation_id` não tem `unique`; `cancelUserAttendance` cria múltiplas multas repetidas antes de verificar se a presença existe.

### Padrões Sistémicos Transversais (Ligados na Revisão Sénior)
- **A. Autorização inconsistente nas leituras (`QA-001`, `QA-010`, `QA-048`):** Existir sessão está a ser tratado como prova de âmbito. Corrigir `QA-001` sem criar leitura pública mínima (`getPublicEventAvailability`) partiria `/event/[id]` também para utilizadores autenticados fora da equipa.
- **B. Ausência de idempotência e unicidade (`QA-002a`, `QA-002b`, `QA-044`):** `createPayment`, multas em `cancelUserAttendance`, `requestAuthSignInOTP` e falta de `unique(match_reservation_id)` violam o Invariante 4 ("Repetição segura") em três domínios.
- **C. Larguras mínimas do conteúdo a rebentar grelhas/flex (`QA-006`, `QA-007`, `QA-008`):** `grid` sem `minmax(0,1fr)` com filhos sem `min-w-0` e barras `md:` sem largura suficiente partem `768px` e `390px`.
- **D. Overlays dentro de stacking contexts (`QA-005`, `QA-047`):** `EventChatTab` e `AiBalancerModal` usam `fixed` dentro de `<main>` em vez do portal já usado em `bottom-sheet.tsx:181`.
- **E. Mensagens do servidor em PT fixo fora do `next-intl` (`QA-003`, `QA-021`):** `"Pagamento não encontrado"`, `"Evento não encontrado"` e `"Sem permissão"` chegam crus à UI independentemente do idioma.
- **F. Deriva entre documentação canónica e código (`QA-002b`, `QA-004a`, `QA-028`, `QA-043`):** A exigência de pagamento no chat não consta no `CONTEXT.md`/ADR 0002; `/onboarding` grava sempre `role="captain"`; `DESIGN.md` §8 e §6/§13 têm regras em deriva. Segundo o `AGENTS.md`, `CONTEXT.md`/`PRODUCT.md`/ADRs devem ser atualizados antes de alterar a regra em código.

---

## 2. Scorecards `$impeccable` Combinados

> *Nota metodológica:* A Auditoria Técnica (`/20`) e a Crítica Nielsen (`/40`) avaliam dimensões independentes (qualidade técnica do código vs usabilidade/experiência) e não devem ser lidas como validação cruzada uma da outra.

### 2.1 Audit Technical Health Score (`/20`)

| # | Dimensão | Nota | Achado Chave |
|---|:---:|:---:|---|
| 1 | **Acessibilidade (A11y)** | **2/4** | Kill global `0.01ms !important` em `prefers-reduced-motion` (`accessibility.css:49-58`); `11+` botões icon-only sem `aria-label`; inputs sem `<label>`; `60` textos `< 10px`; contraste baixo em `Footer` (`text-white/36`) |
| 2 | **Performance** | **2/4** | `DotGrid` executa `requestAnimationFrame` contínuo (~1600 `ctx.fill()`/frame) em todo o `ArenaLayout` sem pausa nem reduced-motion; `framer-motion` + `motion` + `gsap` + `lottie` + `remotion` + `three`; `53/82` assets sem referência direta |
| 3 | **Design Responsivo** | **2/4** | Quebra severa a `768×1024` (`DesktopTopBar` e `<Header>`); overflow Mobile `453px > 390px` em `/arena/club/3/settings`; `39` alvos táteis `< 44×44px` |
| 4 | **Theming** | **2/4** | `714` referências `arena-*` fora da Arena; `171` hex e `37` classes Tailwind cruas na Arena; `:focus-visible` global usa `--color-neon-primary` (`globals.css:263-266`); `tokens.ts` diverge de `globals.css` (`#6B7280` vs `#8b94a5`) |
| 5 | **Integridade de Implementação** | **3/4** | Primitivos Arena coerentes (`Cta`, `JbAvatar`, `JbBadge`, `.jb-hero-card`, `.jb-tier-card`), mas `72%` dos botões ignoram `.press`, `/timer` sem `next-intl` e mistura de bibliotecas de ícones/animação |
| **Total** | | **11/20** | **Aceitável (55%)** — base sólida nos primitivos, mas exige consolidação técnica |

**Veredicto de Integridade de Implementação (`impeccable detect` + código):** **Parcial (Passa com dívida técnica).** O detector automático devolveu `11` avisos (`9` `side-tab`, `1` `gray-on-color`, `1` `gradient-text`): `3` confirmados em UI (`event-notice-wall.tsx:151`, `ui/select.tsx:127`, `ui/Text.tsx:47`), `1` falso positivo (`score-bar.tsx:81-82`, triângulo CSS de tooltip), `1` drift de token com contraste válido (`header.tsx:345`) e `6` aceitáveis em templates HTML de email.

---

### 2.2 Critique Design Health Score (`/40` — Nielsen)

| # | Heurística | Nota | Justificação & Achado Principal |
|---|:---:|:---:|---|
| 1 | Visibility of System Status | **3/4** | Bons skeletons e `useLinkStatus()`, mas `usePayment` `retry: 3` atrasa erro 8–12s em `/payment/result/[id]`, há erros silenciosos em `event-detail.tsx` e botões mortos (`IA PRO`, `Plano Pro`) |
| 2 | Match System / Real World | **3/4** | Vocabulário desportivo PT-PT forte (`Convocatória`, `Racha`, `Plantel`), mas mistura jargão não explicado (`OVR`, `low/medium/high`, `"GOL"` PT-BR em `pt.json`) |
| 3 | User Control and Freedom | **2/4** | Chat Mobile preso sem botão `<` visível em PWA standalone; impossível confirmar/cancelar presença em ≥768px; `/timer` sem saída para a Arena; `/onboarding` força `captain`; `PasskeyPromptGate` interrompe à entrada |
| 4 | Consistency and Standards | **2/4** | Dupla navegação desktop (`Sidebar` + `DesktopTopBar`), `<Header>`/`<Footer>` com `neon-*` + `arena-*`, headers inconsistentes (`<h1>` ausente em 7 rotas), `/timer` fora do `next-intl` |
| 5 | Error Prevention | **2/4** | Boas proteções destrutivas em Equipa/Clube (ADR 0004/0007), mas sem controlo de lotação (`capacity`), multas e pagamentos repetíveis, reenvio de OTP sem espera e validações HTML em inglês no convidado |
| 6 | Recognition Rather Than Recall | **2/4** | Fronteiras difusas entre `/arena/profile`, `/arena/settings`, `/arena/team`, `/arena/staff`; botões ícone-only sem label (`Chat`, `Editar`, `⋮`); `Staff` invisível na `BottomNav` |
| 7 | Flexibility and Efficiency | **2/4** | `TeamSwitcher` e `WelcomeBackStep` rápidos, mas sem ações em lote em Cobranças/Convocatória nem atalhos de teclado desktop |
| 8 | Aesthetic and Minimalist Design | **2/4** | `HeroSection`, `.jb-hero-card--live` e `ArenaPlayerCard` autorais, mas Dashboard repete `EventsList`, cards densos com texto `8–9.5px`, e 2 barras no desktop |
| 9 | Error Recovery | **2/4** | Bons estados de retry em `ClubShell`, mas falha silenciosa em `confirmUserAttendance`/`cancelUserAttendance` em `event-detail.tsx` e erro React em `/timer/resultado` |
| 10 | Help and Documentation | **1/4** | Zero explicação contextual de `OVR`, `low/medium/high`, prioridade de vagas ou papel do Secretário IA |
| **Total** | | **21/40** | **Aceitável (52,5%)** |

#### Veredicto de Design Specificity (Assessment A ↔ Assessment B)
- **O que é autoral (não genérico):** O primeiro ecrã público (`HeroSection` + `TacticalPitchCanvas` + `ProductShowcaseSection` com `Convocatória 14/14` / `Racha` / `Secretário`), os cartões `ArenaPlayerCard` (chanfro `.jb-player-banner-frame`, OVR `Exo 2`, moldura dourada Dono/Staff), a borda viva `.jb-hero-card--live` e o módulo de Clube (`ClubShell`/`ClubCalendar`).
- **Síntese LLM + Detector + Browser:** Assessment A identificou duplicidade de navegação, botões mortos, falta de contraste/alvos pequenos e erro de linguagem SaaS; Assessment B quantificou `714` misturas de namespace, `60` micro-textos `<10px`, `39` alvos `<44px`, `95+15` textos hardcoded e `3` defeitos `impeccable detect` reais (`side-tab` em `event-notice-wall.tsx` e `ui/select.tsx`, `gradient-text` em `ui/Text.tsx`). O browser CDP e a revisão sénior revelaram falhas críticas invisíveis na leitura estática: colisão física aos `768px`, Chat preso por stacking context, bloqueio de RSVP em `≥768px`, spinner de 8–12s em `/payment/result`, `0/16` vs `2/16` em `/event/11` e duplicate key em `/timer/resultado`.

#### Cognitive Load Checklist (5 falhas → **Carga Cognitiva Alta**)
- **Falhas:** `Single focus` (2 navbars desktop + CTA `Eventos` repetido), `Chunking` (`ArenaDashboard` empilha header + hero + 6 tiles + 3 tabs + 8 cards completos), `One thing at a time` (`PasskeyPromptGate` aos 800ms), `Minimal choices ≤4` (>10 alvos desktop; 5 filtros em Cobranças; 4 opções falsas em Onboarding; filtros compostos em Plantel) e `Working memory` (Notificações divididas entre Perfil e Definições; Equipa/Staff/Definições espalhados).

#### Persona Red Flags Resumidos
- **Capitão / Organizador:** `Staff` ausente da `BottomNav` mobile; `+ Evento` e `+ Jogador` no topo do Dashboard fora da zona do polegar; sem ações em lote nas cobranças; `Mural de Avisos` sem UI de criação e `Partilhar` ausente em desktop/tablet.
- **Atleta:** Impedido de se selecionar no `/onboarding` (`Em breve`, gravado como `captain`); impossível confirmar/cancelar presença na Arena em ≥768px (`EventActionBar` `md:hidden`); erro silencioso em mobile; bloqueado no chat em eventos pagos (`"paid"` vs `"approved"`).
- **Convidado:** Barra fixa em `/event/[id]` mostra 3 CTAs competitivos + `ChooseStep` repetido; validação nativa HTML5 em inglês; contador `0/16` inconsistente com a Arena (`2/16`).
- **Alex / Jordan / Sam / Riley / Casey:** Modal Passkey bloqueante; zero labels em botões ícone-only (`event-detail`, `/auth`, `sidebar` recolhida, `UserMenu`); alvos `28×28px` em campo (`ArenaPlayerCard` email); `accessibility.css` destrói transições e Framer Motion ignora `prefers-reduced-motion`.

#### O que funciona bem (a preservar)
1. **Identidade visual de futebol no core (`HeroSection`, `ArenaPlayerCard`, `.jb-hero-card--live`, Avatar 3D `.glb` e Simulador 3D WebGL).**
2. **Isolamento multi-clube e proteção de histórico (ADR 0004/0005/0007):** `membro.b` totalmente isolado do Clube A; épocas/adversários em uso bloqueados com clareza; `/event/11` sem qualquer fuga competitiva.
3. **Arquitetura visual e operacional do módulo Clube (`ClubShell` + `ClubCalendar`)** e **Perfil Público `/j/[handle]` (ADR 0008)** com distinção visual clara entre histórico verificado vs autodeclarado e gate 18+ no servidor.

---

## 3. Matriz Completa de Cobertura de Páginas (47 Rotas × 3 Viewports)

Legenda: **OK** (sem bloqueios/quebras) · **Avisos** (a11y/copy/micro-layout menor) · **Parcial** (funcionalidade degradada/lacuna) · **Falhou** (erro visual grave, runtime, overflow ou bloqueio funcional).

| # | Rota | Objetivo da Tela | PC (`1440×900`) | Tablet (`768×1024`) | Mobile (`390×844`) | Principais IDs |
|---:|---|---|---|---|---|---|
| 1 | `/` | Converter equipas amadoras (landing) | Avisos | Avisos | Avisos | `QA-009`, `QA-014`, `QA-017`, `QA-022` |
| 2 | `/ia` | Explicar AI Club OS e guardrails | Avisos | **Falhou** | Avisos | `QA-007`, `QA-015`, `QA-017`, `QA-022` |
| 3 | `/pricing` | Comparar 5 planos progressivos | Avisos | **Falhou** | Avisos | `QA-007`, `QA-015`, `QA-017`, `QA-029` |
| 4 | `/roadmap` | Mostrar fases de evolução do produto | Avisos | **Falhou** | Avisos | `QA-007`, `QA-025` |
| 5 | `/waitlist` | Capturar pedidos de acesso antecipado | Avisos | **Falhou** | Avisos | `QA-007`, `QA-015`, `QA-025` |
| 6 | `/contact` | Disponibilizar canais de contacto | OK | **Falhou** | OK | `QA-007`, `QA-015` |
| 7 | `/privacy` | Política de Privacidade | OK | **Falhou** | OK | `QA-007`, `QA-015` |
| 8 | `/terms` | Termos de Serviço | OK | **Falhou** | OK | `QA-007`, `QA-015` |
| 9 | `/disclaimer` | Aviso legal (hardcoded PT) | OK | **Falhou** | OK | `QA-007`, `QA-021` |
| 10 | `/auth` | Autenticação (Google, Passkey, Email OTP) | Parcial | Parcial | **Falhou** *(banner)* | `QA-002a`, `QA-014`, `QA-015`, `QA-016` |
| 11 | `/j/[handle]` *(404 e publicado)* | Perfil público partilhável (ADR 0008) | Avisos | Avisos | Avisos | `QA-018`, `QA-024`, `QA-030` |
| 12 | `/timer` | Hub do cronómetro de campo | OK | OK | OK | `QA-021`, `QA-026` |
| 13 | `/timer/jogo/[id]` | Cronómetro ao vivo, golos e cartões | **Falhou** | **Falhou** | **Falhou** | `QA-011`, `QA-015`, `QA-019`, `QA-021`, `QA-026`, `QA-050` |
| 14 | `/timer/resultado` | Cartão partilhável de resultado | **Falhou** *(2 golos/min)* | **Falhou** | **Falhou** | `QA-011`, `QA-015`, `QA-021`, `QA-033` |
| 15 | `/timer/tournament` | Hub de mini-torneios | OK | OK | OK | `QA-021`, `QA-026` |
| 16 | `/timer/tournament/[id]` | Painel ao vivo do torneio | OK | Avisos | Avisos | `QA-015`, `QA-021`, `QA-032` |
| 17 | `/timer/tournament/resultado` | Pódio partilhável do torneio | OK | Avisos | Avisos | `QA-015`, `QA-021`, `QA-032` |
| 18 | `/event/[id]` *(testado `/event/11` e `/999999`)* | RSVP público de convidado/atleta | Parcial | Parcial | Parcial | `QA-010`, `QA-015`, `QA-018`, `QA-021`, `QA-027`, `QA-034`, `QA-048` |
| 19 | `/event/[id]/payment/result/[paymentId]` | Resultado de pagamento do atleta | Parcial *(8–12s retry)* | Parcial | Parcial | `QA-003`, `QA-029` |
| 20 | `/transfer/[token]` | Aceitar transferência de equipa | OK | OK | OK | — |
| 21 | `/club-transfer/[token]` | Aceitar transferência de clube | OK | OK | OK | — |
| 22 | `/onboarding` | Seleção de perfil inicial | Parcial *(guard + estático)* | Parcial *(guard + estático)* | Parcial *(guard + estático)* | `QA-004a` *(sem screenshot autenticado; `onboarding_completed=true` nas contas)* |
| 23 | `/arena` | Cockpit da equipa (Dashboard) | OK | **Falhou** | Avisos | `QA-006`, `QA-028`, `QA-031`, `QA-035`, `QA-036` |
| 24 | `/arena/events` | Lista de convocatórias da equipa | OK | **Falhou** | Avisos | `QA-006`, `QA-028`, `QA-036` |
| 25 | `/arena/events/[id]` *(11 e 12)* | Gestão detalhada de convocatória | **Falhou** *(RSVP ≥768px)* | **Falhou** | Parcial | `QA-005`, `QA-006`, `QA-010`, `QA-012`, `QA-013`, `QA-015`, `QA-047` |
| 26 | `/arena/calendar` | Grelha temporal de convocatórias | OK | **Falhou** | Avisos | `QA-006`, `QA-028`, `QA-036` |
| 27 | `/arena/squads` | Gestão de plantel e posições | Parcial | **Falhou** | Parcial | `QA-006`, `QA-008`, `QA-015`, `QA-016` |
| 28 | `/arena/squads/player/[id]` *(slug + raw ID)* | Ficha do atleta + avatar 3D | OK | **Falhou** | Avisos | `QA-006`, `QA-023`, `QA-037` |
| 29 | `/arena/squads/player/[id]/chat` | Canal direto com atleta (placeholder) | Parcial | **Falhou** | Parcial | `QA-006`, `QA-037` |
| 30 | `/arena/notifications` | Centro de notificações | OK | **Falhou** | Avisos | `QA-006`, `QA-015` |
| 31 | `/arena/payments` | Cobranças, métodos e plano IA | Parcial | **Falhou** | Parcial | `QA-004b`, `QA-006`, `QA-015`, `QA-016`, `QA-038` |
| 32 | `/arena/payments/[id]` *(testado `999999`)* | Detalhe de cobrança | OK | **Falhou** | Avisos | `QA-006`, `QA-015` |
| 33 | `/arena/rankings` | Rankings demo da equipa | Avisos | **Falhou** | Avisos | `QA-006`, `QA-015`, `QA-017`, `QA-039` |
| 34 | `/arena/historical` | Histórico de época demo | Avisos | **Falhou** | Avisos | `QA-006`, `QA-015`, `QA-017`, `QA-039` |
| 35 | `/arena/team` | Perfil, descoberta e arquivo de equipa | OK | **Falhou** | Avisos | `QA-006`, `QA-015`, `QA-028` |
| 36 | `/arena/team-settings` | Redirect legado → `/arena/team` | OK *(redirect)* | OK *(redirect)* | OK *(redirect)* | `QA-028` |
| 37 | `/arena/staff` | Gestão de comissão técnica e papéis | OK | **Falhou** | Avisos | `QA-006`, `QA-015`, `QA-028` |
| 38 | `/arena/club` | Hub/redirect ou empty state de clube | OK | Parcial *(loading >1.2s)* | OK | `QA-006`, `QA-040` |
| 39 | `/arena/club/[clubId]` *(3)* | Calendário competitivo do clube | OK | **Falhou** | Avisos | `QA-006`, `QA-008`, `QA-015` |
| 40 | `/arena/club/[clubId]/settings` *(3)* | Épocas, adversários, membros, arquivo | OK | **Falhou** | **Falhou** | `QA-006`, `QA-008`, `QA-013`, `QA-041` |
| 41 | `/arena/club/[clubId]/fixtures/new` | Criar jogo competitivo | OK | **Falhou** | Avisos | `QA-006`, `QA-042` |
| 42 | `/arena/club/[clubId]/fixtures/[fixtureId]` *(1, 2)* | Detalhe do jogo + ligar convocatória | OK | **Falhou** | Avisos | `QA-006`, `QA-015` |
| 43 | `/arena/profile` | Hub da conta, equipas e segurança | Parcial | **Falhou** | Parcial | `QA-004b`, `QA-006`, `QA-028`, `QA-043` |
| 44 | `/arena/profile/public` | Configurar `/j/[handle]` (ADR 0008) | Avisos | **Falhou** | Avisos | `QA-006`, `QA-015`, `QA-024`, `QA-043` |
| 45 | `/arena/profile/self-assessment` | Autoavaliação técnica do atleta | Avisos | **Falhou** | Avisos | `QA-006`, `QA-043` |
| 46 | `/arena/settings` | Idioma, notificações e atalho equipa | OK | **Falhou** | Avisos | `QA-006`, `QA-028` |
| 47 | `/arena/simulator` | Simulador tático 3D WebGL | OK *(7fps SW)* | **Falhou** | Avisos | `QA-006`, `QA-022`, `QA-028` |

---

## 4. Achados Detalhados por Severidade (52 Verificados)

### P0 — Bloqueadores (`3` achados)

#### `QA-001` [P0 · Jev `2.91` / Bloqueio `0.94`] Listagem Global Não Autenticada e IDORs em Server Actions
- **Categoria:** Segurança & Regras de Negócio (`security-business-rules`)
- **Localização:** [match-sessions.actions.ts:119-199,295-325](file:///Users/paulospiguel/devSpace/sLabs/jogabola-workspace/jogabola/src/actions/match-sessions.actions.ts#L119-L199) · [db/queries/events.ts:12](file:///Users/paulospiguel/devSpace/sLabs/jogabola-workspace/jogabola/src/db/queries/events.ts#L12) · [attendance.actions.ts:67-76,125-235,260-357,526-597](file:///Users/paulospiguel/devSpace/sLabs/jogabola-workspace/jogabola/src/actions/attendance.actions.ts#L67-L76) · [payment-queries.actions.ts:160-168](file:///Users/paulospiguel/devSpace/sLabs/jogabola-workspace/jogabola/src/actions/payments/payment-queries.actions.ts#L160-L168)
- **Evidência (verificada):**
  1. `getCalendarEvents` e `getEvents` só correm `canViewTeam` dentro de `if (authUser && resolvedTeamId)`. Sem sessão e sem `teamId`, `resolvedTeamId` fica `null`, o filtro de equipa desaparece (`:150`) e `queryEvents` devolve a **listagem global de convocatórias de todas as equipas** a um invocador anónimo.
  2. `getEventAttendanceWithUsers` e `getPlayerHistory` (ambos alcançáveis pelo cliente via `use-event-attendance.ts` e `use-athlete-profile.ts`), bem como `checkEventDeletable`, verificam apenas sessão autenticada (`getAuthUser()`), permitindo enumeração cross-team/cross-club por IDs numéricos; `getEventRoster` e `getUserEventAttendanceStatus` são hoje só chamados em server components (defesa em profundidade); `getAttendanceForMatchSession` é código morto que expõe linhas completas incluindo `guestEmail`.
  3. `getPaymentById` devolve dados financeiros (`payerName`, `teamName`, `amountCents`, `status`) a anónimos por `paymentId` sequencial sem validar `guestAccessToken` (apesar de `canActOnReservation` já suportar validação por token).
- **Correção:** Exigir `authUser` no topo de `getCalendarEvents`/`getEvents` antes de resolver `teamId`; validar `canViewTeam`/`can(..., "events.manage")` em todas as leituras/checks; apagar `getAttendanceForMatchSession`; criar `getPublicEventAvailability` mínima para `QA-010`; exigir `canActOnReservation(reservationId, guestAccessToken)` em `getPaymentById` sem sessão.

#### `QA-002a` [P0 · Jev `2.83` / Bloqueio `0.92`] Bypass de Rate-Limit e Reset de Tentativas no OTP de Login
- **Categoria:** Segurança & Regras de Negócio (`security-business-rules`)
- **Localização:** [auth-otp.actions.ts:48-59](file:///Users/paulospiguel/devSpace/sLabs/jogabola-workspace/jogabola/src/actions/auth-otp.actions.ts#L48-L59) · [lib/auth.ts:74-78](file:///Users/paulospiguel/devSpace/sLabs/jogabola-workspace/jogabola/src/lib/auth.ts#L74-L78) · [auth/page.tsx:154](file:///Users/paulospiguel/devSpace/sLabs/jogabola-workspace/jogabola/src/app/(mobile)/auth/page.tsx#L154) · [athlete-rsvp-sheet.tsx:204,350](file:///Users/paulospiguel/devSpace/sLabs/jogabola-workspace/jogabola/src/app/(mobile)/(athlete)/event/[id]/_components/athlete-rsvp-sheet.tsx#L204)
- **Evidência (verificada):** `requestAuthSignInOTP` é ativamente invocado por `/auth` e pelo RSVP de atletas. Executa `DELETE` + `INSERT` direto na tabela `verification` com `${otp}:0`, contornando o rate limit nativo do plugin `emailOTP` do Better Auth (`3` pedidos/`60s`) e `resendStrategy: "reuse"`. Qualquer cliente não autenticado pode enviar emails ilimitados para qualquer endereço (email bombing/custo Resend) e repor `attempts = 0` a cada pedido.
- **Correção:** Substituir pela rota/API nativa `emailOtp.sendVerificationOtp` do Better Auth ou impor cooldown + rate limit por email/IP sem repor tentativas.

#### `QA-005` [P0 · Confirmado em PWA Standalone] Chat do Evento Preso no Stacking Context de `<main>` (Impossível Sair em Mobile)
- **Categoria:** Layout & Stacking Context (`responsive-layout`)
- **Localização:** [globals.css:357-362](file:///Users/paulospiguel/devSpace/sLabs/jogabola-workspace/jogabola/src/styles/globals.css#L357-L362) · [mobile-top-bar.tsx:17](file:///Users/paulospiguel/devSpace/sLabs/jogabola-workspace/jogabola/src/components/arena/mobile-top-bar.tsx#L17) · [event-detail.tsx:344-356](file:///Users/paulospiguel/devSpace/sLabs/jogabola-workspace/jogabola/src/app/(mobile)/(protected)/arena/events/[id]/_components/event-detail.tsx#L344-L356) · [manifest.ts:9](file:///Users/paulospiguel/devSpace/sLabs/jogabola-workspace/jogabola/src/app/manifest.ts#L9)
- **Evidência (verificada):** `.jb-arena-shell` em `globals.css:357-362` define `position: relative; z-index: 1`, aprisionando o overlay do Chat (`fixed inset-0 z-[100]`) dentro do contexto de `<main>`. Em Mobile ([`mobile-event-11-chat-clean.png`](evidence/2026-12-11/w2/mobile-event-11-chat-clean.png)), a `MobileTopBar` (`z-40`) fica por cima do cabeçalho do Chat tapando o botão `<` (Voltar); como `manifest.ts:9` define `display: "standalone"`, numa PWA instalada não há botão voltar do browser — o utilizador fica completamente preso. Em PC ([`pc-event-11-chat-clean.png`](evidence/2026-12-11/w2/pc-event-11-chat-clean.png)), a `ArenaSidebar` cobre o início do campo de escrita. Além disso usa `<style>#arena-bottom-nav { display: none !important; }</style>`.
- **Comando Impeccable:** `/impeccable layout`
- **Correção:** Renderizar o overlay via `createPortal` (seguindo `bottom-sheet.tsx:181`) ou movê-lo para rota dedicada, removendo o hack `<style>`. Não remover `z-index` de `.jb-arena-shell` (partilhada por toda a Arena).

---

### P1 — Maiores (`20` achados)

| ID | Origem | Categoria | Localização / Rotas | Evidência & Causa-Raiz Verificada | Comando Impeccable |
|---|---|---|---|---|---|
| `QA-002b` | `QA-002 + N-02` | Domínio / Transaccional | `constants/payments.ts`, `lib/payment-status.ts`, `lib/event-chat-access.ts:59`, `db/schema/payments.ts:15-17`, `payments/*.ts`, `attendance.actions.ts:252`, `athlete-event-header.tsx:405`, `my-payment-tab.tsx:33,193`, `payment-method-cards.tsx:40,123` | **Sem máquina de estados canónica + falta `unique(match_reservation_id)`:** Nenhum código grava `"paid"`, mas 5 locais leem `"paid"` (bloqueando chat a aprovados e exibindo `approved` como `PENDING` no plantel); mapas usam estados inexistentes `in_review`/`review`; `createPayment` duplica linhas e comprovativos permitem regredir estados finais; deriva documental face a `CONTEXT.md`/ADR 0002. | — |
| `QA-004a` | `QA-004` | Produto / Domínio | [onboarding-client.tsx:280-283](file:///Users/paulospiguel/devSpace/sLabs/jogabola-workspace/jogabola/src/app/(mobile)/(protected)/onboarding/_components/onboarding-client.tsx#L280-L283) · [onboarding.actions.ts:21,33](file:///Users/paulospiguel/devSpace/sLabs/jogabola-workspace/jogabola/src/actions/onboarding.actions.ts#L21) | Cartão `Atleta` desativado; `onboarding.actions.ts` e `saveSurvey` gravam sempre `role = "captain"`, forçando atletas a verem UX de "capitão sem equipa". Requer decisão em `PRODUCT.md`. | `/impeccable onboard` |
| `QA-006` | Reclass. P0→P1 | Responsivo | [desktop-top-bar.tsx:39-128](file:///Users/paulospiguel/devSpace/sLabs/jogabola-workspace/jogabola/src/components/arena/desktop-top-bar.tsx#L39-L128) | A `768×1024`, `ArenaSidebar` (`64px`) + `DesktopTopBar` (`TeamSwitcher` 210px + 5 tabs + botões = `835px`) colidem e cortam `Clube` `67px` à direita ([`tablet-arena.png`](evidence/2026-12-11/w2/tablet-arena.png)). `ArenaSidebar` mantém navegação funcional. | `/impeccable adapt` |
| `QA-007` | Reclass. P0→P1 | Responsivo | [header.tsx:85,87,101,119,133,260](file:///Users/paulospiguel/devSpace/sLabs/jogabola-workspace/jogabola/src/components/header.tsx#L85) | A `768×1024`, navbar horizontal ativa em `md:` estende-se até `1088px`, cortando `"Contacto"`, CTA e seletor de idioma em 8 subpáginas ([`pricing-tablet.png`](evidence/2026-12-11/w1/pricing-tablet.png), [`roadmap-tablet.png`](evidence/2026-12-11/w1/roadmap-tablet.png)). Em `/` Tablet, botões quebram em 2 linhas. | `/impeccable adapt` |
| `QA-008` | Browser + Opus | Responsivo | `club-lifecycle-panel.tsx:212-214`, `ui/input.tsx:17`, `squad-client.tsx:310-313` | Em `/arena/club/3/settings` Mobile (`390×844`), overflow para `453px` corta `Remover` e avatar ([`arena_club_3_settings__mobile.png`](evidence/2026-12-11/w3/arena_club_3_settings__mobile.png)); suspeita em `grid gap-5` / `Input` sem `min-w-0`. Em `/arena/squads` Tablet (`768px`), `aside` sem `min-w-0` e linha `overflow-x-auto` alargam grelha e cortam 3.º card ([`tablet-squads.png`](evidence/2026-12-11/w2/tablet-squads.png)). | `/impeccable adapt` |
| `QA-009` | Browser + Opus | Animações / A11y | [accessibility.css:49-58](file:///Users/paulospiguel/devSpace/sLabs/jogabola-workspace/jogabola/src/styles/accessibility.css#L49-L58) · `header.tsx:58-63` | `accessibility.css` em `layer(base)` impõe `0.01ms !important` + `animation-iteration-count: 1`, matando spinners `animate-spin` e feedback. Falta `<MotionConfig reducedMotion="user">` no provider raiz (apenas 5 componentes usam `useReducedMotion`). *Nota:* `<motion.header>` a `-100px` requer reprodução (possível conflito CSS `transition-all duration-300` ou timing de captura). | `/impeccable animate` |
| `QA-010` | Browser + Opus | Funcional / Consistência | `use-event-attendance.ts:26-30`, `athlete-event-detail.tsx:72-73`, `athlete-event-list-tab.tsx:38`, `event-action-bar.tsx:43` | `/event/11` mostra `0/16` (e `isFull = false`) enquanto `/arena/events/11` mostra `2/16`, porque anónimos recebem `UNAUTHORIZED` de `getEventAttendanceWithUsers` e o hook silencia em `[]`. Além disso, `EventNoticeWall` não existe para gestores na Arena (`isManager={false}` no público) e `Partilhar` está ausente em `≥768px`. | `/impeccable harden` |
| `QA-011` | Browser + Opus | Runtime / Consola | `timer/result-view.tsx:91,122`, `timer-ring.tsx:88` | Em `/timer/resultado?d=...`, 2+ golos do mesmo jogador no mesmo minuto disparam erro React duplicate key (`A-0-Diogo`) nos 3 viewports; `TimerRing` anima `strokeDashoffset` sem `initial={false}` e tem `<title>Cronómetro</title>` hardcoded. | `/impeccable harden` |
| `QA-012` | Agravado (Opus) | Funcional Crítico | `event-action-bar.tsx:43`, `event-detail.tsx:135-159` | **Confirmar e cancelar presença na Arena são impossíveis em Tablet e PC (`≥768px`)**, pois `EventActionBar` tem `md:hidden` e não há outro botão para `confirmUserAttendance`/`cancelUserAttendance`. Em Mobile, sobrepõe `BottomNav` (`bottom-[68px]` vs `h-[74px]`) e engole erros silenciosamente. | `/impeccable harden` |
| `QA-014` | Browser | A11y / UX | `cookie-consent.tsx` | Banner de cookies sobrepõe e bloqueia os CTAs/formulários principais acima da dobra em Mobile (`/`, `/waitlist`, `/auth`) e fica cortado em baixo em Tablet (`768px`). | `/impeccable layout` |
| `QA-015` | Static + Browser | Acessibilidade WCAG | `sidebar.tsx`, `auth/page.tsx:400`, `event-detail.tsx:204`, `user-menu.tsx:54`, `/waitlist`, `/arena/squads`, `/arena/profile/public`, `/timer/*` | `11+` botões ícone-only sem `aria-label` (8 links sidebar recolhida, submit `/auth`, Chat/Editar/`⋮` evento, `UserMenu`, `NoTeamModal`); inputs sem `<label>` em `/waitlist`, pesquisa `/arena/squads`, `/arena/profile/public` e `/timer` drawers; `39` alvos `<44×44px` em mobile (`28×28` email no `PlayerCard`, `32×32` grupos, `34×34` Fechar Passkey); `<h1>` ausente em `/ia`, `/auth`, `/payments`, `/rankings`, `/historical`, `/timer/jogo/[id]`, `/timer/resultado`. | `/impeccable audit` |
| `QA-016` | Browser + Opus | Copy / OTP UX | `auth/page.tsx:494-501`, `pt.json:3718-3719` | Botão de reenvio OTP usa `messages.codeSentTitle` (`"Código enviado"`) em vez de `resendCode` / `resendIn` (que já existem em `pt.json`) e não tem contagem decrescente. Vetor de UI do `QA-002a`. | `/impeccable clarify` |
| `QA-017` | Static + Design | Theming & Tipografia | `footer.tsx:108-136`, `globals.css:263-266`, `tokens.ts:9`, `player-card.tsx`, `bottom-nav.tsx` | Contraste insuficiente em `Footer` (`text-white/36–40`) e `/auth` (`text-arena-text-muted/40`); `60` textos `<10px` (`BottomNav` 9px, `PlayerCard` 8.5–9.5px, `Rankings` 8px); `714` usos `arena-*` fora da Arena; `171` hex e `37` cores Tailwind cruas na Arena; `:focus-visible` em `globals.css:263-266` usa `--color-neon-primary` ciano. | `/impeccable typeset` + `/impeccable colorize` |
| `QA-019` | Static + Health | Hidratação & Testes | `ui/sidebar.tsx:601`, `ui/animated-gallery.tsx:59`, `arena-dashboard.tsx:176`, `club-calendar.tsx:75`, `vitest run` | `Math.random()` durante render em `SidebarMenuSkeleton`/`AnimatedGallery`; `new Date()`/`Date.now()`/`toLocale*` sem `timeZone` em 13 locais; `3` ficheiros Vitest falham por timeout `5000ms` na suite paralela (passam isolados). | `/impeccable optimize` |
| `QA-021` | Static + Opus | i18n (4 Línguas) | `src/components/timer/*`, `my-payment-tab.tsx`, `disclaimer/page.tsx`, `src/locales/*.json` | `95` textos JSX + `15` atributos hardcoded (quase todo `/timer`, `my-payment-tab`, `disclaimer`); `3` chaves vazias nos 4 JSONs; `"GOL"` PT-BR em `pt.json:1425`; `"Ex: ..."` PT em `en.json:446`; mensagens fixas PT vindas do servidor. | `/impeccable clarify` |
| `QA-022` | Static + Browser | Performance & Assets | `dot-grid.tsx`, `simulator`, `public/`, `src/assets/` | `DotGrid` desenha ~1600 pontos em loop `rAF` contínuo mesmo sem movimento e sem reduced-motion; `53/82` assets sem ref estática (PNG `2.3MB`, SVG `1.89MB`, GIF `1.84MB`); LCP warnings sem `loading="eager"`; Simulador 3D a `5–15 fps` em SwiftShader. | `/impeccable optimize` |
| `QA-023` | Design + Browser | UX / Densidade | `player-card.tsx`, `bottom-nav.tsx`, `sidebar.tsx` | `ArenaPlayerCard` concentra 8–9 micro-dados com fontes `8.5–9.5px`, botão email `28×28px` em mobile e `focus-visible:outline-none`; `Staff` oculto da `BottomNav` mobile; `.press` ausente em `72%` dos botões da Arena. | `/impeccable distill` |
| `QA-034` | Subido P2→P1 | Domínio / Lotação | [attendance.actions.ts:359-457](file:///Users/paulospiguel/devSpace/sLabs/jogabola-workspace/jogabola/src/actions/attendance.actions.ts#L359-L457), `guest-rsvp.actions.ts` | `confirmUserAttendance` e `verifyGuestOTP` não verificam `matchSessions.capacity` para colocar em `"reserve"`, permitindo sobrelotação agravada pelo `QA-010`. | — |
| `QA-044` | `N-01` (Opus) | Domínio / Idempotência | [attendance.actions.ts:458-524](file:///Users/paulospiguel/devSpace/sLabs/jogabola-workspace/jogabola/src/actions/attendance.actions.ts#L458-L524) | `cancelUserAttendance` cria multa por cancelamento tardio **antes** de verificar se a presença existe e gera nova multa a cada repetição (`hasPendingFines` bloqueia o atleta); também não liberta `matchReservation`/pagamento. Viola Invariante 4. | — |
| `QA-045` | `N-07` (Opus) | Processo / Regressão | `src/actions/__tests__/`, planos 002 e 003 | Planos 002/003 marcados como concluídos mas leituras regrediram: testes atuais cobrem apenas mutações. Falta teste de contrato sobre exports `"use server"` exigindo verificação de âmbito. | — |

---

### P2 — Médios (`21` achados)

- **`QA-002c` [P2]** *(desagregado do QA-002)*: `generateOTP()` em `guest-rsvp.actions.ts:26-28` usa `Math.random()` em vez de `crypto.randomInt`, e o reenvio após 60s repõe `attempts = 0` (`:161-175`).
- **`QA-003` [P2]** *(reclassificado de P0)*: Em `/event/11/payment/result/999999`, `payment-result-client.tsx:327-342` já implementa o estado de erro com botão `"Voltar"`, mas `usePayment` (`hooks/use-payments.ts:75-92`) lança exceção e o `QueryClient` (`providers/query-client.provider.tsx:10`) aplica `retry: 3` com backoff exponencial (`1s+2s+4s`), prendendo o spinner por ~8–12s antes de exibir erro PT fixo do servidor.
- **`QA-004b` [P2]** *(reclassificado de P0)*: Botões mortos sem `onClick`: `"Experimentar 7 dias grátis"` em `ai-pro-tab.tsx:54-60` e `"Plano Pro"` (`"PRO"` hardcoded) em `profile-menu.tsx:107-130`.
- **`QA-013` [P2]** *(reclassificado de P1)*: `db/queries/club-lifecycle.ts:188-198` devolve e `club-lifecycle-panel.tsx:235-238` exibe o email pessoal do dono a qualquer membro em `/arena/club/3/settings`; `scripts/seed-club-calendar.mjs:125-126` quebra contra `clubs_owner_or_archived_check` por omitir `owner_id` (vai para Onda 0).
- **`QA-018` [P2]** *(reclassificado de P1 + `N-09`)*: `j/[handle]/page.tsx:48` já chama `notFound()`, mas `src/app/loading.tsx` (Suspense raiz) inicia o streaming antes do `throw` e força HTTP `200` + erro React `setState` no fallback ao desmontar (conflita com o plano `2026-07-18-fluid-page-transitions.md` (agora em `archive/plans/completed/`)); `/event/[id]/page.tsx:30-44` também devolve 200 sem `notFound()`.
- **`QA-024` [P2]**: Em `/arena/profile/public`, após erro `<18` anos ou data vazia, um botão `"Ver perfil"` previamente renderizado permanece visível junto à mensagem de erro.
- **`QA-025` [P2]**: `/roadmap` e `/waitlist` herdam `<HeaderHome>` e renderizam um segundo `<Logo>` no topo, cortado pela barra fixa em `/roadmap`.
- **`QA-026` [P2]**: `/timer` não tem botão de retorno à Arena/evento; `SummaryModal` lista golos sem agrupar, omite cartões e corta nomes com `.slice(0, 3)` (`"Equ"` vs `"Equ"`).
- **`QA-027` [P2]**: Em `/event/11` PC tab `Local`, a barra fixa inferior tapa endereço e botões Maps; formulário de convidado valida apenas por tooltips nativos em inglês; barra inferior mostra 3 CTAs competitivos antes do `Confirmar`.
- **`QA-028` [P2]**: Duplicidade de rotas, navegação e dependências (ver Secção 6).
- **`QA-029` [P2]**: Em `/arena/payments`, aba `Métodos` mostra `Stripe` como `EM BREVE`, mas sheet de configuração exibe `Stripe — Cartão` com switch ativo; não há criação de cobrança na página.
- **`QA-030` [P2]**: Truncamentos de texto em `/` desktop (`Convocató...`, `Secretário ...`), `/timer/tournament` mobile (`"Vencedor fica..."`) e `/j/perfil-inexistente-qa` (`"404_FORA_DE_JOG"`).
- **`QA-031` [P2]**: `PasskeyPromptGate` deixa overlay Radix residual por instantes após `"Agora não"`, interrompe aos `800ms` sem contexto e usa `"e-mail"` em vez de `"email"`.
- **`QA-032` [P2]**: Em `/timer/tournament`, golo sem marcador aparece como `"Jogador 1"` no resumo final mas some (`top: []`) no `/timer/tournament/resultado?d=...`; pontuação zero mostra `"0 pt"`.
- **`QA-033` [P2]**: `/timer/resultado` vazio/inválido carece de `<h1>`, ícone e subtítulo.
- **`QA-035` [P2]**: `auth.ts:112-116` escolhe equipa inicial da sessão sem filtrar `isNull(teams.archivedAt)`; `getTeamStaff` bloqueia leitura quando arquivada.
- **`QA-036` [P2 Segurança]** *(com `N-06`)*: `profile.schema.ts:17-30` aceita qualquer URL `https://`/`http://` e `data:image/` até `300 KB` como avatar (risco de pixel de rastreio em `/j/[handle]` e inchaço na BD); `/arena/calendar` exibe atalho deslocado para `Simulador`.
- **`QA-046` [P2]** *(`N-03`)*: `verifyPaymentProof` (`payment-verification.actions.ts:59-75`) grava `aiCheck` (decisão, confiança, valores) tal como vem do cliente — o gestor pode ver um veredicto de IA forjado pelo atleta (viola Invariante 2 do AI Club OS).
- **`QA-047` [P2]** *(`N-04`)*: `ai-balancer-modal.tsx:41-46` usa `fixed z-50` sem `createPortal` dentro de `<main>` (mesma família de bug de `QA-005`).
- **`QA-048` [P2]** *(`N-05`)*: `getEvent` (`match-sessions.actions.ts:109-118`, lint desativado) e `getEventNotices` (`notices.actions.ts:11-36`) permitem enumerar título, local, hora e avisos de qualquer evento (incluindo `rosterOnly`) por ID numérico sequencial.
- **`QA-049` [P2 Processo]** *(`N-08`)*: Capturas de evidência desta auditoria estão em diretório temporário (`scratch/`); copiar para `docs/qa/evidence/2026-12-11/` na Onda 0 para não quebrar links futuros.

---

### P3 — Polimento (`8` achados)

- **`QA-037` [P3]**: `/arena/squads/player/[id]/chat` é placeholder `"Em breve"` e instrui usar email na ficha, mas a ficha não mostra email nem link para `/chat`, e `"Voltar ao plantel"` vai para `/arena/squads`.
- **`QA-038` [P3]**: `OVR` e scores `low`/`medium`/`high` sem explicação contextual.
- **`QA-039` [P3]**: `/arena/rankings` mostra `"FC Bairro Alto"` como `"TU"` mesmo com equipa `"Leões da Tapada"` ativa; `/rankings` e `/historical` permanecem acessíveis por URL com flags a `false`.
- **`QA-040` [P3]**: `/arena/club` demora `>1.2s` no redirect client-side em Tablet.
- **`QA-041` [P3]**: Sheet `Convidados` em `/arena/events/11` deixa botões `Cancelar / Guardar` abaixo do scroll sem rodapé fixo.
- **`QA-042` [P3]**: `/arena/club/3/fixtures/new` corta placeholder `"Escolhe o adversári"` e mostra ícone vermelho isolado na validação vazia.
- **`QA-043` [P3]**: `/arena/profile/self-assessment` muda contador `2/9→3/10` ao escolher Guarda-redes e não mostra confirmação/redirect ao concluir; `DESIGN.md` §8 desatualizado.
- **`QA-050` [P3]** *(ex-QA-011)*: `src/components/timer/feedback.ts:35-42` chama `navigator.vibrate` sem verificar `navigator.userActivation`, gerando aviso de intervenção no reload.

---

## 5. Auditorias Temáticas Aprofundadas

### 5.1 Texto, Copy & i18n (`pt`, `en`, `es`, `fr`)
- **Paridade de chaves:** `3571` chaves em cada idioma (`0` em falta/extra; `0` divergências de `{placeholders}`).
- **Chaves vazias (`""`) nos 4 idiomas (`3`):** `pricingPage.plans.free.aiSummary`, `pricingPage.plans.basic.aiSummary`, `paymentResult.failed.caption`.
- **Qualidade PT-PT & Paridade:** `pt.json:1425` (`"goalsShort": "GOL"` → `"GOLO"`); `en.json:446` (`"Ex: FC Bairro Alto vs Benfica B"` em PT); `"e-mail"` vs `"email"`; `"0 pt"` em torneio. *(Nota: `en.json:285` `"9XX XXX XXX"` é formato telefónico e foi descartado como erro).*
- **Hardcoded no código:** `95` textos JSX + `15` atributos JSX hardcoded em `timer/*`, `my-payment-tab.tsx`, `disclaimer/page.tsx`, `profile-security-sheet.tsx`, `progress-bar.tsx`, `equipas-result-phase.tsx`, `event-date-picker.tsx`, `ui/carousel.tsx`, `ui/sidebar.tsx`, além de mensagens fixas em PT devolvidas pelo servidor (`payment-queries.actions.ts:157`, etc.).

### 5.2 Ícones, Imagens, 3D & Assets
- **Bibliotecas de ícones (`3`):** `lucide-react` (`204` ficheiros), `@animateicons/react/lucide` (`9` em `/event/[id]`), `react-icons/lu` (`1` + `components/icons/index.tsx`). `8` `.svg` em `src/components/icons/` sem uso.
- **Regra `strokeWidth` (`DESIGN.md:128` vs `:278`):** Existe contradição interna no próprio `DESIGN.md` (linha 128 permite `2–2.5` em ícones pequenos e `1.5` em grandes; linha 278 diz *"só 1,7"*). A métrica bruta `263/274` está inflacionada e deve ser recontada por tamanho antes da Onda 5.
- **Emojis & Imagens:** Emojis usados são permitidos (`🏆`, `🏳️`, partilha externa); `✓` textual aparece em 3 ficheiros; `3` componentes UI usam `<img>` direto (`payment-proof-viewer.tsx`, `j/[handle]/player-card.tsx`, `team-badge.tsx`); warnings LCP em logos SVG/GIF sem `loading="eager"`.
- **3D & Assets:** Avatar 3D `.glb` (`916 KB`) carrega sem erros; Simulador 3D corre `2` canvas (`5–15 fps` em SwiftShader + `3` warnings `ReadPixels`). `53/82` assets em `public/` + `src/assets/` sem referência direta (incluindo `mockServiceWorker.js`, `public/temp/`, `screen1.png` `2.3 MB`, `jogabola-tube.svg` `1.89 MB`, `jogabola-loop.gif` `1.84 MB`, `.DS_Store`).

### 5.3 Animações, Microinterações & Performance/Hidratação
- **`prefers-reduced-motion`:** `accessibility.css:49-58` em `layer(base)` impõe `0.01ms !important` + `animation-iteration-count: 1`, parando spinners `animate-spin`; falta `<MotionConfig reducedMotion="user">` no provider raiz; `DotGrid` (`gsap.InertiaPlugin`) ignora `prefers-reduced-motion` e corre `rAF` contínuo.
- **`.press` / `.btn-press`:** Presente em apenas `55/196` (`28%`) botões da Arena.
- **Hidratação:** `Math.random()` no render em `ui/sidebar.tsx:601` e `ui/animated-gallery.tsx:59`; `new Date()`/`Date.now()`/`toLocale*` sem `timeZone` em 13 pontos (`arena-dashboard.tsx:176`, `club-calendar.tsx:75`, etc.). `0` hydration mismatches observados no browser.

### 5.4 Regras de Negócio, ADRs & AI Club OS
- **Conforme:** Isolamento entre clubes em `club-calendar.ts` (ADR 0005), hard-delete bloqueado com histórico (ADR 0007), Staff impedido de criar fixtures (ADR 0005/0006), zero fuga competitiva em `/event/11` (ADR 0004/0005), perfil público `/j/[handle]` com opt-in fechado e gate 18+ no servidor (ADR 0008), e Passkey Conditional UI conforme ADR 0003 (com fallback discreto previsto no ADR).
- **Em desvio / falha:** Bypass anónimo + IDORs em leituras (`QA-001`), OTP bypass (`QA-002a`), máquina de estados pagamento/chat (`QA-002b` + deriva ADR 0002), `capacity` não verificado (`QA-034`), multas duplicadas (`QA-044`), evidência `aiCheck` forjável no cliente (`QA-046`, viola Invariante 2 do AI Club OS), `onboarding` força `role="captain"` (`QA-004a`), email do dono exposto a membros (`QA-013`), avatar sem whitelist (`QA-036`).

---

## 6. Mapa de Duplicidade & Decisões Arquiteturais (`$jev-mcp`)

| Área Duplicada | Evidência Atual | Decisão `$jev-mcp` | Confiança | Ação Recomendada |
|---|---|---|---:|---|
| **Navegação Desktop & Tablet** | `ArenaSidebar` + `DesktopTopBar` repetem 5 tabs + 2.º CTA `Eventos`; colidem aos `768px` | **`desktop_sidebar_plus_topbar_lg`** | **100%** | Manter `ArenaSidebar` como navegação primária; limpar tabs e botão `Eventos` da `DesktopTopBar` (mantendo `TeamSwitcher`, contexto, sino, cronómetro, `UserMenu`). |
| **Conta, Definições, Equipa & Staff** | `/arena/team-settings` (redirect); `/arena/settings` (idioma + 1 switch Push + card Equipa); `/arena/profile` (modal granular Push×Email + Equipas + Plano Pro morto) | **`merge_settings_into_profile_keep_team_staff`** | **99%** | Unificar preferências pessoais (notificações Push×Email, idioma, segurança, dados) numa única secção pessoal; manter `/arena/team` e `/arena/staff` distintos (ADR 0006/0007); manter redirect de `/team-settings`. |
| **Dashboard, Eventos & Calendário** | `/arena` e `/arena/events` partilham o mesmo Hero em carrossel + KPIs + tab semana; `/arena/calendar` mostra as mesmas sessões sem `+ Criar` e com `Simulador` | **`dashboard_cockpit_events_tabbed_calendar`** | **97%** | Diferenciar `/arena` como cockpit enxuto (próximo jogo + pendências + `/timer`); integrar `/arena/calendar` como modo `"Calendário"` dentro de `/arena/events`. |
| **Dependências, Ícones, Motores & Código Morto** | `framer-motion` + `motion` + `gsap`; `lucide-react` + `@animateicons/react` + `react-icons`; `radix-ui` + 18 `@radix-ui/*`; `5` deps com 0 usos; `6` componentes mortos; `53/82` assets sem ref | **`aggressive_full_consolidation`** | **100%** | Apagar `components/user-menu.tsx`, `desktop-sidebar.tsx`, `icon-action.tsx`, `animated-gallery.tsx`, `protected-dashboard-shell.tsx`, `old_queryEventById`, `getAttendanceForMatchSession`, `src/configs/plans.json`; remover `motion`, `tw-animate-css`, `cmdk`, `country-data-list`, `accept-language`, `@tanstack/react-query-devtools` (após confirmar 0 imports); consolidar ícones em `lucide-react` e Radix em `radix-ui`; otimizar `DotGrid` e limpar assets órfãos. |

---

## 7. Registo de Calibração `$jev-mcp` & Revisão Sénior (`claude-opus-5-5`)

### 7.1 Calibração `$jev-mcp` (`jev-1.14.0`)

| Cluster | Severidade Jev (`0..3`) | Bloqueio (`noul`) | Especialista Jev (`choice`) | Decisão Final Pós-Revisão |
|---|---:|---:|---|---|
| C1: Authz / IDOR Server Actions | `2.91` (`93%` P0) | `0.94` | `security-business-rules` (`1.00`) | **P0** (`QA-001`) — Onda 1A |
| C2: OTP Bypass & Pagamentos/Chat | `2.83` (`84%` P0) | `0.92` | `security-business-rules` (`1.00`) | Partido: **P0** `QA-002a` (Onda 1B), **P1** `QA-002b` (Onda 1.5), **P2** `QA-002c` |
| C3: Tablet `768px` & Overflow Mobile | `1.92` (`83%` P1) | `0.66` | `responsive-layout` (`1.00`) | **P1** (`QA-006`, `QA-007`, `QA-008`) — Onda 2 |
| C4: `payment/result` + Chat Trap + `0/16` vs `2/16` | `2.74` (`75%` P0) | `0.81` | Split (`security` `0.37` / `layout` `0.32` / `runtime` `0.18`) | Decomposto: **P0** `QA-005` (PWA standalone), **P1** `QA-010`, **P2** `QA-003` (retry 8–12s) |
| C5: Botões Mortos & Onboarding | `2.94` (`95%` P0) | `0.79` | `design-impeccable` (`1.00`) | Reclassificado: **P1** `QA-004a` (papel `captain` forçado), **P2** `QA-004b` (CTAs sem ação) |
| C6: Runtime Timer + Hidratação + Vitest | `2.00` (`81%` P1) | `0.73` | `runtime-hydration` (`1.00`) | **P1** (`QA-011`, `QA-019`) · **P2** (`QA-018`) · **P3** (`QA-050`) |
| C7: A11y WCAG AA, Toque `<44px` & Cookie Mobile | `2.02` (`79%` P1) | `0.66` | `design-impeccable` (`1.00`) | **P1** (`QA-014`, `QA-015`) — Onda 2B & Onda 4A |
| C8: i18n, `/timer` hardcoded, PT-PT `"GOL"` | `1.58` (`63%` P1) | `0.47` | `i18n-copy` (`1.00`) | **P1** (`QA-016`, `QA-021`) — Onda 1B & Onda 4B |
| C9: Reduced Motion, `DotGrid`, Tokens & Ícones | `2.34` (`61%` P1 / `37%` P0) | `0.74` | `media-icons-motion` (`1.00`) | **P1** (`QA-009`, `QA-017`, `QA-022`, `QA-023`) — Onda 5 |
| C10: Seed, Email dono, Ficha vs Chat | `1.97` (`87%` P1) | `0.66` | `security-business-rules` (`0.96`) | **P2** (`QA-013`, `QA-035`, `QA-036`) · **P3** (`QA-037..043`) |

### 7.2 Verificação Factual Sénior (`claude-opus-5-5`)
- **Falso positivo removido (`QA-020`):** O ADR 0003 (Decisão, ponto 1) autoriza um link textual discreto de fallback (`text-xs`, `text-arena-text-muted`, sem fundo em `auth/page.tsx:357-369`), enquanto `autoFill: true` e `autoComplete="username webauthn"` estão ativos. Removido da lista de defeitos.
- **Causas-raiz corrigidas:** `QA-003` não é spinner infinito (estado de erro existe em `payment-result-client.tsx:327-342`; atraso vem de `QueryClient` `retry: 3`), `QA-018` (`notFound()` já é chamado em `j/[handle]/page.tsx:48`; HTTP 200 vem de `src/app/loading.tsx` em Suspense), `QA-005` (`z-index: 1` está em `globals.css:357-362` e `MobileTopBar` é `z-40`), `QA-010` (`getEventAttendanceWithUsers` retorna `UNAUTHORIZED` para anónimos -> `0/16`), e `QA-012` (confirmar/cancelar presença bloqueado em `≥768px` por `EventActionBar` `md:hidden`).
- **9 Achados Novos Adicionados:** `QA-044` (`N-01`, multas duplicadas P1), `N-02` (integrado em `QA-002b`), `QA-046` (`N-03`, `aiCheck` forjável), `QA-047` (`N-04`, `AiBalancerModal` sem portal), `QA-048` (`N-05`, enumeração `getEvent`/`getEventNotices`), `N-06` (integrado em `QA-036`), `QA-045` (`N-07`, falta teste de contrato para leituras `"use server"`), `QA-049` (`N-08`, migrar capturas de `scratch/`), `N-09` (integrado em `QA-018`, colisão com plano `Fluid Page Transitions`).

---

## 8. Roteiro Acionável de Correções (7 Ondas Sem Conflitos de Ficheiros)

**Regra de execução:** Na mesma onda, cada ficheiro tem **um único agente dono**. Alterações aos 4 ficheiros JSON de tradução (`src/locales/*.json`) são integradas em série pela ordem indicada.  
**Revisores QA obrigatórios (`docs/agents/qa-subagents.md`):** `qa-integration-database` nas Ondas **0, 1 e 1.5** · `qa-journeys-ui` nas Ondas **2, 3 e 4**.  
**Grafo de dependências:** `Onda 0 → Onda 1 → Onda 1.5 → (Onda 2 ∥ Onda 3) → Onda 4 → Onda 5`.

### Onda 0 — Reprodutibilidade & Evidência (1 agente, sem UI)
- **Ficheiros:** `scripts/seed-club-calendar.mjs` (incluir `owner_id`), os 3 ficheiros Vitest com timeout em suite completo (`event-chat.exports.test.ts`, `analytics-server.test.ts`, `team-transfer-email.test.ts`), `docs/qa/evidence/2026-12-11/` (copiar capturas de `scratch/`), e novo teste de contrato para exports `"use server"` exigindo validação de âmbito (`QA-045`, inicialmente a falhar).
- **Sem comando `/impeccable`.**

### Onda 1 — P0 de Segurança (2 agentes em paralelo)
- **Agente 1A (Âmbito das Leituras & Privacidade):**
  - *Ficheiros:* `src/actions/match-sessions.actions.ts`, `src/actions/attendance.actions.ts` *(apenas funções de leitura)*, `src/actions/payments/payment-queries.actions.ts`, `src/actions/notices.actions.ts`, `src/hooks/use-event-attendance.ts`, `src/app/(mobile)/(athlete)/event/[id]/_components/athlete-event-detail.tsx`, `src/db/queries/club-lifecycle.ts`, `src/app/(mobile)/(protected)/arena/club/[clubId]/settings/_components/club-lifecycle-panel.tsx` *(apenas ocultação de email)*.
  - *Objetivo:* Fechar `QA-001`, `QA-010` (criar `getPublicEventAvailability` só com contagens), `QA-013` (ocultar email do dono a membros) e `QA-048`; exigir `authUser` no topo de `getCalendarEvents`/`getEvents`; validar `canActOnReservation` em `getPaymentById`; apagar `getAttendanceForMatchSession`.
- **Agente 1B (OTP Nativo & UI Auth):**
  - *Ficheiros:* `src/actions/auth-otp.actions.ts`, `src/app/(mobile)/auth/page.tsx`, `src/app/(mobile)/(athlete)/event/[id]/_components/athlete-rsvp-sheet.tsx`, `src/actions/guest-rsvp.actions.ts` *(apenas OTP)*, chaves `auth.*` e `athleteRsvp.*`.
  - *Objetivo:* Fechar `QA-002a`, `QA-002c` e `QA-016` (migrar para `emailOtp.sendVerificationOtp` nativo ou rate-limit equivalente; `crypto.randomInt` sem reset de `attempts`; aplicar `resendCode`/`resendIn`).
  - *Comando:* `/impeccable clarify` (apenas copy Auth).

### Onda 1.5 — Integridade Transaccional (1 agente, após 1A e atualização documental)
- **Pré-condição (`AGENTS.md`):** Decidir regra de pagamento no chat de evento e atualizar `.agents/context/CONTEXT.md` e `docs/adr/0002-ably-realtime-event-chat.md`.
- **Ficheiros:** `src/constants/payments.ts`, `src/lib/payment-status.ts`, `src/lib/event-chat-access.ts`, `src/actions/payments/*.ts` *(exceto queries já fechadas)*, nova migração DB (desduplicar linhas existentes + `unique(payments.match_reservation_id)`), `src/actions/attendance.actions.ts` *(mapeamentos e `confirm`/`cancel`)*, `src/actions/guest-rsvp.actions.ts` *(capacidade em `verifyGuestOTP`)*, novo `src/lib/event-capacity.ts`, `athlete-event-header.tsx`, `my-payment-tab.tsx`, `payment-method-cards.tsx`, `payment-result-client.tsx`, `src/schemas/profile.schema.ts` (`QA-036`).
- **Objetivo:** Fechar `QA-002b`, `QA-034`, `QA-044` (multas idempotentes só quando existe presença), `QA-046` (`aiCheck` server-side ou rotulado como não verificado), `QA-035` e `QA-036`.

### Onda 2 — Shell Responsiva, Portais & Transbordos (3 agentes em paralelo)
- **Agente 2A (Arena Shell, Portais & Fluxos de Evento):**
  - *Ficheiros:* `desktop-top-bar.tsx`, `arena/layout.tsx`, `sidebar.tsx` *(incluindo `aria-label`)*, `event-detail.tsx`, `event-action-bar.tsx`, `ai-balancer-modal.tsx`, `event-notice-wall.tsx`.
  - *Objetivo:* Fechar `QA-005`, `QA-047` (portais no padrão `bottom-sheet.tsx:181` e remover hack `#arena-bottom-nav`), `QA-006` (decisão Jev `desktop_sidebar_plus_topbar_lg`), `QA-012` (confirmar/cancelar presença em `≥768px`, erros visíveis, corrigir `bottom`), `QA-010` pts 1–2 (`Partilhar` desktop + `EventNoticeWall` `isManager` com `communication.manage`).
  - *Comandos:* `/impeccable adapt` → `/impeccable layout`.
- **Agente 2B (Website Público):**
  - *Ficheiros:* `src/components/header.tsx` *(breakpoints `lg:`)*, `src/components/cookie-consent.tsx`, páginas `roadmap` e `waitlist`.
  - *Objetivo:* Fechar `QA-007`, `QA-014` e `QA-025`.
  - *Comando:* `/impeccable adapt`.
- **Agente 2C (Transbordos — aguarda Agente 1A por partilhar `club-lifecycle-panel.tsx`):**
  - *Ficheiros:* `squad-client.tsx`, `club-settings.tsx`, `catalog-panel.tsx`, `club-lifecycle-panel.tsx`.
  - *Objetivo:* Medir no browser `getBoundingClientRect().right > innerWidth` e aplicar `grid-cols-[minmax(0,1fr)]` / `min-w-0` (`QA-008`, `QA-041`).
  - *Comando:* `/impeccable adapt`.

### Onda 3 — Produto, Conta & Runtime (3 agentes em paralelo com Onda 2)
- **Agente 3A (Onboarding — aguarda decisão registada em `PRODUCT.md`):** `onboarding-client.tsx`, `onboarding.actions.ts` (`QA-004a`, `/impeccable onboard`).
- **Agente 3B (Superfícies da Conta & Duplicidades):** `ai-pro-tab.tsx`, `profile-menu.tsx`, `/arena/settings`, `passkey-prompt-gate.tsx`, `/arena/page.tsx` vs `/arena/events` vs `/arena/calendar`, `DESIGN.md` §8 (`QA-004b`, `QA-028`, `QA-031`, `/impeccable distill` → `/impeccable harden`).
- **Agente 3C (Runtime & SSR — coordenar `loading.tsx` com dono do plano `Fluid Page Transitions`):** `timer/result-view.tsx`, `timer-ring.tsx`, `feedback.ts`, `hooks/use-payments.ts` (sem retry em 403/404 para `QA-003`), `j/[handle]/page.tsx`, `event/[id]/page.tsx` (`notFound()`), `src/app/loading.tsx`, e pontos `new Date()`/`toLocale*` de `QA-019` (excluindo `animated-gallery.tsx`) (`QA-011`, `QA-018`, `QA-050`, `/impeccable harden`).

### Onda 4 — i18n & Acessibilidade (2 agentes em série sobre os JSONs: `4B → 4A`)
- **Agente 4B (i18n & Copy — primeiro nos JSONs):** `src/components/timer/*` *(incl. `<h1>` e `aria-label`)*, `my-payment-tab.tsx`, `disclaimer/page.tsx`, códigos de erro traduzidos do servidor (Padrão E) (`QA-021`, `QA-032`, `QA-033`, comando `/impeccable clarify`).
- **Agente 4A (Acessibilidade WCAG AA — depois nos JSONs):** todos os restantes ecrãs fora do timer e `sidebar.tsx` (`aria-label`, `<label>`, `<h1>`, alvos `≥44px`, contraste `Footer`, textos `<10px`) (`QA-015`, `QA-017` contraste/escala, comandos `/impeccable audit` → `/impeccable typeset`).

### Onda 5 — Design System, Animações, Bundle & Polish Final (1 agente, após Ondas 2/3/4)
- **Escopo:** Envolver provider raiz em `<MotionConfig reducedMotion="user">`, remover kill `0.01ms !important` de `accessibility.css`, otimizar/pausar `DotGrid`, recontar `strokeWidth` por tamanho de ícone (e alinhar contradição `DESIGN.md:128` vs `:278`), unificar tokens `arena-*`/`neon-*`/`:focus-visible` e `.press`, remover código morto e pacotes não usados (`motion`, `tw-animate-css`, `cmdk`, `country-data-list`, `accept-language`, `@tanstack/react-query-devtools` após confirmar 0 imports), consolidar `lucide-react` + `radix-ui`, limpar assets órfãos e `loading="eager"` no LCP (`QA-009`, `QA-017`, `QA-022`, `QA-023`, `QA-028`).
- **Sequência de comandos:** `/impeccable animate` → `/impeccable colorize` → `/impeccable optimize` → `/impeccable polish`.
- **Verificação final obrigatória:** `pnpm lint`, `pnpm ts-check`, `pnpm test`, `pnpm build` e UAT nos 3 viewports (`1440×900`, `768×1024`, `390×844`).

---

## 9. Limitações & Cenários Não Testados
1. **`/onboarding` autenticado ao vivo:** Todas as contas sintéticas tinham `onboarding_completed = true`; o ecrã foi testado em guard anónimo e auditado em código (`onboarding-client.tsx`, `onboarding.actions.ts`), sem screenshot autenticado de utilizador novo.
2. **Integrações externas reais:** Emails reais via Resend/Mailpit, Google OAuth, registo biométrico WebAuthn em hardware, streaming Ably com chave real, uploads R2 e inferência OpenRouter ao vivo não foram executados externamente.
3. **WebGL sob SwiftShader:** Os FPS do Simulador 3D (`5–15 fps`) refletem rasterização por software em headless Chromium, não GPU real de utilizador.
4. **Build de produção (`next start`):** `QA-018` (`loading.tsx` Suspense + HTTP 200) e rate-limit por IP de produção do Better Auth (`QA-002a`) foram analisados em código e em `next dev --turbo`; recomenda-se confirmar comportamento em `next start` durante a Onda 0/3C.

---

## 10. Registo de Resolução & Re-auditoria Pós-Correção

> **Fecho da remediação:** Todas as ondas planeadas (**Ondas 0, 1A, 1B, 1.5, 2A–2C, 3A–3C, 4A–4B, 5**), os dois portões independentes (**Gate QA 1** `qa-integration-database` e **Gate QA 2** `qa-journeys-ui`, ambos em `claude-opus-5-5`) e as correções diretas aos defeitos confirmados pelo Gate QA 2 (`P1`–`P13`, `P15`, `P16`) foram concluídos e validados contra `next build --webpack` + `next start -p 3000` com PostgreSQL e Mailpit locais.

### 10.1 Resumo Executivo Pós-Remediação

- **Cobertura dos 52 achados verificados (`QA-001` a `QA-050`, excluindo `QA-020` descartado):**
  - **P0 (`3` achados — `QA-001`, `QA-002a`, `QA-005`):** Todos resolvidos e validados por testes automatizados, build de produção e browser real nos 3 viewports.
  - **P1 (`20` achados):** Resolvidos nos domínios de segurança, idempotência, layout responsivo (`768px` e `390px`), runtime, i18n, performance e acessibilidade; em `QA-014` (`P14`), o banner de cookies mantém-se compacto e acessível em `min-h-[44px]` até escolha do utilizador (RGPD), e em `QA-015`/`P8` permanecem apenas alvos secundários isolados `<44px` fora dos fluxos críticos corrigidos.
  - **P2 (`21` achados) e P3 (`8` achados):** Corrigidos em código, testes de contrato e evidência UAT nos 3 viewports (detalhe completo na tabela abaixo).
- **Portões de QA:**
  - **Gate QA 1 (`qa-integration-database`, pós-Onda 1.5):** Validou autorização, OTP/idempotência e máquina de estados de pagamento; achados de seguimento fechados antes da Onda 2.
  - **Gate QA 2 (`qa-journeys-ui`, `claude-opus-5-5`, pós-Onda 5):** Identificou `1` defeito `Alta` (`P1`: clip das linhas em `/arena/club/[clubId]/settings` a `390px`), `7` `Média` (`P2`–`P8`) e `8` `Baixa` (`P9`–`P16`). Todos os achados acionáveis (`P1`–`P13`, `P15`, `P16`) foram corrigidos e revalidados no build e UAT finais; `P14` (sobreposição do banner de consentimento sobre a barra do evento público antes da escolha do visitante) permanece como comportamento esperado de conformidade RGPD após compactação simétrica em mobile/tablet.

---

### 10.2 Tabela de Resolução Completa (`QA-001` a `QA-050`)

| ID | Sev. | Onda | Estado Final | Correção Aplicada & Ficheiros Principais |
|---|---|---|---|---|
| `QA-001` | P0 | Onda 1A | **Resolvido** | Sessão e `canViewTeam`/`can(..., "events.manage")` obrigatórios em `match-sessions.actions.ts`, `attendance.actions.ts` e `payment-queries.actions.ts` (com `guestAccessToken`); remoção de `getAttendanceForMatchSession` e testes em `match-sessions.read-scope.test.ts` / `attendance.auth.test.ts`. |
| `QA-002a` | P0 | Onda 1B | **Resolvido** | Remoção do bypass manual na tabela `verification` em `auth-otp.actions.ts`; uso da API/limites nativos do plugin `emailOTP` em `lib/auth.ts` e testes em `guest-rsvp.rate-limit.test.ts`. |
| `QA-005` | P0 | Onda 2A + Gate QA 2 | **Resolvido** | Chat fullscreen em `/arena/events/[id]` renderizado via `createPortal(..., document.body)` (`z-[90]`) em `event-detail.tsx` com remoção do hack `#arena-bottom-nav`, `Escape`, trap de foco (`focus-trap.ts`), botão Voltar `h-11 w-11` e send/input acessíveis em `event-chat-tab.tsx`. |
| `QA-002b` | P1 | Onda 1.5 | **Resolvido** | Máquina de estados de pagamento unificada em `payment-status.ts`, `payments.status.test.ts`, `payments.schema.ts` / schema Drizzle (`src/db/schema/payments.ts`), `lib/event-chat-access.ts`, `payment-lifecycle.actions.ts`, `payment-proofs.actions.ts`, `athlete-event-header.tsx`, `my-payment-tab.tsx` e alinhamento em `CONTEXT.md` / ADR. |
| `QA-004a` | P1 | Onda 3C | **Resolvido** | Escolha de papel atleta/capitão real em `onboarding-client.tsx`, `survey-step.tsx` e `onboarding.actions.ts` alinhada com `PRODUCT.md`. |
| `QA-006` | P1 | Onda 2A | **Resolvido** | `desktop-top-bar.tsx` simplificada para `TeamSwitcher` + utilitários (Notificações com contagem no `aria-label`, `/timer`, `UserMenu`), eliminando colisão e corte a `768×1024`. |
| `QA-007` | P1 | Onda 2B | **Resolvido** | Navegação desktop do `Header` movida para `lg:` (`>=1024px`) em `header.tsx` com `whitespace-nowrap`, evitando cortes a `768px` e quebras de CTA. |
| `QA-008` | P1 | Onda 2C + Gate QA 2 (`P1`) | **Resolvido** | `grid-cols-[minmax(0,1fr)]` e `min-w-0` em `squad-client.tsx`, `squad-groups-strip.tsx`, `squad-filter-pills.tsx`, `club-settings.tsx`, `club-shell.tsx`, `.jb-stack` (`globals.css`) e `catalog-panel.tsx`; linhas de Épocas/Adversários e botões Editar/Eliminar 100% visíveis em `390×844` (`overflowEls: []` em `arenaClubSettings`). |
| `QA-009` | P1 | Onda 5 | **Resolvido** | `<MotionConfig reducedMotion="user">` em `src/providers/index.tsx` e substituição do reset global em `accessibility.css` por pausa seletiva de decorações infinitas, preservando `.animate-spin`. Validado com `prefers-reduced-motion: reduce` em CDP. |
| `QA-010` | P1 | Onda 1A + 2A + Gate QA 2 (`P2`) | **Resolvido** | `getPublicEventAvailability` em `attendance.actions.ts` + fallback em `use-event-attendance.ts` mostram `2 / 16` e resumo agregado `confirmedSummaryPrivate` (`CONFIRMADOS 2`) sem PII em `athlete-event-list-tab.tsx`; `EventNoticeWall` e partilha disponíveis para gestor/utilizadores em `event-detail.tsx` e `event-action-bar.tsx`. |
| `QA-011` | P1 | Onda 3C | **Resolvido** | Chaves únicas por índice estável em `result-view.tsx`, correção em `timer-ring.tsx` (sem salto inicial nem título hardcoded) e zero erros de consola em `/timer/resultado` nos 3 viewports. |
| `QA-012` | P1 | Onda 2A | **Resolvido** | `EventActionBar` visível em Tablet/PC (`md:sticky`), posicionamento mobile acima da `BottomNav` (`bottom-[calc(74px+env(safe-area-inset-bottom,0px))]`) e erros de presença visíveis com `role="alert"`. |
| `QA-014` | P1 | Onda 2B + Gate QA 2 (`P12`,`P14`) | **Parcial (by design RGPD)** | Banner compacto em `cookie-consent.tsx` com ações `min-h-[44px]`, grelha simétrica em mobile, heading `<h2>` e sem corte em tablet; em páginas públicas com barra fixa inferior (`/event/[id]`), permanece sobreposto até o visitante escolher uma opção. |
| `QA-015` | P1 | Ondas 2A, 4A + Gate QA 2 (`P3`–`P5`,`P8`,`P9`,`P15`) | **Parcial (críticos resolvidos)** | `noLabelIcons: []` e `unlabeledInputs: []` nos 3 viewports (`MoreVertical` em `participant-row.tsx` `44×44` + `aria-label`; Chat Input/Send `h-11`/`w-11`; `GuestsSheet`; `AiBalancerModal`); trap/retorno de foco em `focus-trap.ts`; `<h1>` no erro de `payment-result-client.tsx`; alvos críticos `≥44px` em `events-list.tsx`, `calendar-controls.tsx`, `athlete-event-header.tsx`, `athlete-event-detail.tsx`, `auth/page.tsx` e `roadmap/page.tsx`. Restam apenas alvos compactos secundários (<44px) em tabs de `arenaPayments` e barra de topo mobile (`h-9`). |
| `QA-016` | P1 | Onda 1B | **Resolvido** | Fluxo de reenvio OTP com contagem decrescente e textos traduzidos em `auth/page.tsx` e locales. |
| `QA-017` | P1 | Ondas 4A, 5 + Gate QA 2 (`P10`,`P13`) | **Resolvido** | `--color-focus-ring: var(--color-arena-primary)` em `globals.css`, `tokens.ts` (`#8B94A5`), `MICRO_TEXT_HITS=0` nas classes utilitárias (`text-[8px]`/`text-[9px]` removidos de código; únicos `<10px` no DOM ficam na maquete decorativa de `/`), substituição de hex `#7CFF4F` em `header.tsx`/`logo.tsx` e correção de contraste no rodapé de `roadmap/page.tsx` / `footer.tsx`. |
| `QA-019` | P1 | Onda 3C | **Resolvido** | Determinismo SSR sem `Math.random()` em render (`sidebar.tsx`, remoção de `animated-gallery.tsx`), datas/formatos estáveis (`arena-dashboard.tsx`, `club-calendar.tsx`) e suite Vitest unitária a passar integralmente em execução paralela (`103` ficheiros passados, `2` de integração DB ignorados sem URL admin). |
| `QA-020` | — | Triagem | **Descartado (Falso Positivo)** | Removido na triagem inicial (não aplicável após revisão sénior). |
| `QA-021` | P1 | Ondas 4B + Gate QA 2 (`P7`,`P13`) | **Resolvido** | Tradução integral de `/timer/*`, `my-payment-tab.tsx`, `disclaimer/page.tsx` e restantes componentes; remoção de chaves vazias, substituição `"GOL"` → `"GOLO"`, `"e-mail"` → `"email"`, EN `"Ex:"` → `"e.g."`, eliminação de strings PT fixas em `attendance.actions.ts` e fallback em `event-detail.tsx`, remoção de hardcoded `"Menu"`/`"Coach"`/`"Player"`/`"Tactical Diagram"`/`"file-icon"`. Paridade exata de `3683` chaves nos 4 idiomas (`pt`, `en`, `es`, `fr`). |
| `QA-022` | P1 | Onda 5 | **Resolvido** | `DotGrid` (`dot-grid.tsx`) com `prefers-reduced-motion` estático e paragem `rAF` em repouso; `loading="eager"` e `priority` no `Logo`; limpeza de assets órfãos em `public/` e `src/assets/` e dependências não usadas em `package.json`. *(WebGL em headless continua limitado a SwiftShader.)* |
| `QA-023` | P1 | Ondas 2C, 4A, 5 | **Resolvido** | Reorganização densa de `player-card.tsx`, remoção de micro-fontes, `.press` consistente nos elementos clicáveis e navegação de `Staff` / ações acessível sem transbordo em mobile. |
| `QA-034` | P1 | Onda 1B | **Resolvido** | Verificação atómica de `capacity` para atribuição de `"reserve"` em `attendance.actions.ts` e `guest-rsvp.actions.ts`, validada por `attendance.capacity-and-cancel.test.ts` e `guest-rsvp-otp.test.ts`. |
| `QA-044` | P1 | Onda 1B | **Resolvido** | `cancelUserAttendance` verifica existência da reserva antes de registar multa e garante idempotência sem multas duplicadas nem efeitos repetidos. |
| `QA-045` | P1 | Onda 1A | **Resolvido** | Teste de contrato `server-action-scope.contract.test.ts` (`140` verificações) sobre exports `"use server"` contra regressões futuras de autorização. |
| `QA-002c` | P2 | Onda 1B | **Resolvido** | OTP de convidado em `guest-rsvp.actions.ts` atualizado com `crypto.randomInt` e preservação segura dos limites de tentativas no reenvio. |
| `QA-003` | P2 | Onda 3B + Gate QA 2 (`P9`) | **Resolvido** | `use-payments.ts` sem retry prolongado em erros definitivos (`8–12s` eliminados) e `payment-result-client.tsx` com spinner `role="status"` (`<output>`), ícone de estado, `<h1>` traduzido e CTA de retorno. |
| `QA-004b` | P2 | Onda 3B | **Resolvido** | CTAs de planos em `ai-pro-tab.tsx` e `profile-menu.tsx` ligados a `<Link href="/pricing">` com badges normalizadas (`text-[10px]`). |
| `QA-013` | P2 | Onda 0 | **Resolvido** | `db/queries/club-lifecycle.ts` / `club-lifecycle-panel.tsx` deixam de expor email pessoal do dono a membros não autorizados; `scripts/seed-club-calendar.mjs` corrigido com `owner_id`. |
| `QA-018` | P2 | Onda 0 + Gate QA 2 (`P6`) | **Resolvido** | Remoção do `src/app/loading.tsx` raiz e de `src/app/(mobile)/(athlete)/event/[id]/loading.tsx`; HTTP `404` real confirmado em `next start` tanto para `/j/perfil-inexistente-qa` como para `/event/999999`. |
| `QA-024` | P2 | Onda 2C + 3 | **Resolvido** | Estado e rodapé fixo corrigidos em `guests-sheet.tsx`, e limpeza de estado de erro/preview em `public-profile-form.tsx` / `career-editor.tsx`. |
| `QA-025` | P2 | Onda 2B | **Resolvido** | Remoção do `<Logo>` duplicado em `/roadmap` e `/waitlist` (`logoCount: 1` verificado nos 3 viewports). |
| `QA-026` | P2 | Onda 3 + Gate QA 2 (`P16`) | **Resolvido** | Ligação de saída e melhorias em `hub-view.tsx` / `match-view.tsx` / `summary-modal.tsx`, e nomes de equipa completos com `truncate` em `result-view.tsx` sem corte `.slice(0, 3)`. |
| `QA-027` | P2 | Onda 3 | **Resolvido** | Validação inline acessível (`noValidate` + `role="alert"` traduzidos em `pt`) no RSVP de convidado (`pc-event-13-guest-validation.png`) e ajustamento da barra inferior em `/event/[id]`. |
| `QA-028` | P2 | Ondas 3B, 5 | **Resolvido** | Consolidação de `/arena/calendar` → `/arena/events?view=calendar` (`events-list.tsx`, `calendar-events.tsx` com `hideHeader`), `/arena/settings` → `/arena/profile?sheet=notifications` (`profile-notifications-sheet.tsx`), `UserMenu` único (`src/components/arena/user-menu.tsx`), ícones em `lucide-react` e primitivos em `radix-ui`. |
| `QA-029` | P2 | Onda 3B | **Resolvido** | Coerência entre estado de métodos de pagamento e folha de definições Stripe (`payment-methods-tab.tsx`, `payment-settings-sheet.tsx`, `payments-list-tab.tsx`). |
| `QA-030` | P2 | Onda 2/4B | **Resolvido** | Ajustes de truncamento nos títulos/rótulos de `hero-section.tsx`, `tournament-hub-view.tsx`, `not-found.tsx` e chaves em `locales/*.json`. |
| `QA-031` | P2 | Onda 3C | **Resolvido** | `passkey-prompt-gate.tsx` sem overlay residual e com grafia normalizada (`"email"`). |
| `QA-032` | P2 | Onda 3C | **Resolvido** | Torneio em `tournament-result.ts` / `tournament-result-view.tsx` preserva marcadores e apresenta pontuação zero corretamente (`tournament-result.test.ts`). |
| `QA-033` | P2 | Onda 3C | **Resolvido** | Empty state de `/timer/resultado` inválido dotado de `<h1>`, ícone e subtítulo adequados. |
| `QA-035` | P2 | Onda 1/3 | **Resolvido** | Seleção inicial de equipa na sessão em `lib/auth.ts` filtra `isNull(teams.archivedAt)` e leituras em `team-staff.actions.ts` ficam consistentes. |
| `QA-036` | P2 | Onda 1B + 3B | **Resolvido** | Validação estrita de URLs/imagens de avatar em `profile.schema.ts` / `profile-image.validation.test.ts`; cabeçalho de `/arena/calendar` ocultado quando embutido em Eventos (`hideHeader`). |
| `QA-046` | P2 | Onda 1B | **Resolvido** | `verifyPaymentProof` em `payment-verification.actions.ts` deixa de aceitar veredito `aiCheck` vindo do cliente sem validação do servidor. |
| `QA-047` | P2 | Onda 2A + Gate QA 2 (`P5`) | **Resolvido** | `ai-balancer-modal.tsx` migrado para `createPortal(..., document.body)` (`z-[90]`) com `attachDialogFocusTrap` e associação `htmlFor`/`id`. |
| `QA-048` | P2 | Onda 1A | **Resolvido** | `match-sessions.actions.ts` e `notices.actions.ts` aplicam autorização/ocultação em eventos privados e avisos (`notices.read-scope.test.ts`). |
| `QA-049` | P2 | Onda 0 | **Resolvido** | Evidências copiadas para `docs/qa/evidence/2026-12-11/` e novas capturas pós-correção geradas em `docs/qa/evidence/2026-12-11/after/`. |
| `QA-037` | P3 | Onda 3 | **Resolvido** | Fluxo coerente entre ficha de atleta, estado do chat em `/arena/squads/player/[id]/chat/page.tsx` e retorno correto. |
| `QA-038` | P3 | Onda 4A + Gate QA 2 (`P11`) | **Resolvido** | Legendas explicativas (`OVR = Média global (0–99)`, níveis de risco) integradas em `stat-tile.tsx`, `squad-client.tsx` e `payments-list-tab.tsx` sem truncamento em mobile (`mobile-arenaSquads.png`). |
| `QA-039` | P3 | Onda 3 | **Resolvido** | `rankings-client.tsx` e `historical-client.tsx` alinhados com a equipa ativa e guardas de feature flags. |
| `QA-040` | P3 | Onda 3 | **Resolvido** | Redirecionamento server-side em `/arena/club` eliminando espera client-side em Tablet. |
| `QA-041` | P3 | Onda 2C + Gate QA 2 (`P4`) | **Resolvido** | `guests-sheet.tsx` reestruturado com zona central rolável, rodapé fixo visível em `390px`, `aria-label` e `aria-pressed`. |
| `QA-042` | P3 | Onda 2C | **Resolvido** | `fixture-create.tsx` e `fixture-form.tsx` ajustados para largura total de `"Escolhe o adversário"` em mobile (`mobile-arenaClubFixtureNew.png`) e `768px` (`tablet-arenaClubFixtureNew.png`). |
| `QA-043` | P3 | Onda 3C + Onda 5 | **Resolvido** | `self-assessment-client.tsx` corrigido para feedback/conclusão clara e `.agents/context/DESIGN.md` atualizado (§6, §8, §12, §13). |
| `QA-050` | P3 | Onda 3C | **Resolvido** | `src/components/timer/feedback.ts` verifica `navigator.userActivation` antes de `navigator.vibrate`, eliminando avisos de intervenção no browser. |

---

### 10.3 Resumo dos Achados do Gate QA 2 (`P1`–`P16`)

| ID Gate QA 2 | Severidade | Estado Pós-Correção | Verificação Direta |
|---|---|---|---|
| `P1` | Alta | **Resolvido** | `.jb-stack` + `catalog-panel.tsx` + `club-settings.tsx` → `overflowEls: []` em `mobile arenaClubSettings` e ícones Editar/Eliminar visíveis em [mobile-arenaClubSettings.png](evidence/2026-12-11/after/mobile-arenaClubSettings.png). |
| `P2` | Média | **Resolvido** | `use-event-attendance.ts` + `athlete-event-list-tab.tsx` → `slotsText: "2 / 16"`, `privateSummary: true` e `CONFIRMADOS 2` em [pc-eventPublic13.png](evidence/2026-12-11/after/pc-eventPublic13.png). |
| `P3` | Média | **Resolvido** | `participant-row.tsx` (`type="button"`, `aria-label`, `h-11 w-11`) → `noLabelIcons: []` nos 3 viewports em `/arena/events/13`. |
| `P4` | Média | **Resolvido** | Atributos `aria-label`, `htmlFor`/`id`, `aria-pressed` e remoção de `title`/`role="img"` redundante em `event-chat-tab.tsx`, `guests-sheet.tsx` e `ai-balancer-modal.tsx`. |
| `P5` | Média | **Resolvido** | `attachDialogFocusTrap` em `focus-trap.ts` aplicado a `AiBalancerModal` e ao portal de Chat em `event-detail.tsx`. |
| `P6` | Média | **Resolvido** | Remoção de `event/[id]/loading.tsx` → `/event/999999` devolve HTTP `404`. |
| `P7` | Média | **Resolvido** | Códigos canónicos (`EVENT_NOT_FOUND`, `CONFIRM_ATTENDANCE_FAILED`, `CANCEL_ATTENDANCE_FAILED`) em `attendance.actions.ts` e remoção de fallback cru em `event-detail.tsx`. |
| `P8` | Média | **Resolvido** | `hideHeader` + `<fieldset>` em `calendar-events.tsx`/`events-list.tsx` (`h1Count: 1`) e alvos `≥44px` aplicados aos controlos sinalizados (`P8`). |
| `P9` | Baixa | **Resolvido** | `<output>` no spinner + ícone + `<h1>` + CTA `min-h-11` no erro de `payment-result-client.tsx` (`paymentResult404` com `h1Count: 1` nos 3 viewports). |
| `P10` | Baixa | **Resolvido** | `logo.tsx` coloca `BETA` inline em `flex` ao lado do wordmark sem cobrir `"BOLA"`, verificado em [mobile-arenaSquads.png](evidence/2026-12-11/after/mobile-arenaSquads.png). |
| `P11` | Baixa | **Resolvido** | `stat-tile.tsx` permite quebra natural de `"OVR = Média global (0–99)"`, verificado em [mobile-arenaSquads.png](evidence/2026-12-11/after/mobile-arenaSquads.png). |
| `P12` | Baixa | **Resolvido** | `cookie-consent.tsx` usa `<h2>`, eliminando saltos `h1 -> h3` em `/auth` e `/timer/resultado`. |
| `P13` | Baixa | **Resolvido** | Zero `"Menu"`/`"Coach"`/`"Player"`/`"Tactical Diagram"`/`"file-icon"` e substituição de `#7CFF4F` por `arena-primary` em `header.tsx` e `logo.tsx`. |
| `P14` | Baixa | **Aceite (RGPD)** | Banner compacto e acessível (`min-h-[44px]`), sobreposto ao rodapé até o visitante aceitar/rejeitar cookies em páginas públicas como `/event/13`. |
| `P15` | Baixa | **Resolvido** | `aria-label` inclui contagem de não lidas em `desktop-top-bar.tsx` e `mobile-top-bar.tsx`, com `aria-hidden="true"` no badge visual. |
| `P16` | Baixa | **Resolvido** | `result-view.tsx` apresenta nomes completos das equipas com `truncate`, verificado em [pc-timerResultDupKeys.png](evidence/2026-12-11/after/pc-timerResultDupKeys.png). |

*Nota adicional de infraestrutura local:* `src/db/client.ts` foi ajustado para manter TLS obrigatório em hosts remotos e honrar `?sslmode=disable` explicitamente apenas em hosts locais (`localhost`, `127.0.0.1`, `::1`, `[::1]`, `postgres`) durante `NODE_ENV === "production"`, permitindo executar `next start -p 3000` contra o PostgreSQL local do Docker.

---

### 10.4 Verificações Executadas Após a Última Edição

| Verificação | Comando / Origem | Resultado Observado |
|---|---|---|
| **Biome lint & formatação** | `./node_modules/.bin/biome check src` | `Checked 764 files in 354ms. No fixes applied.` (`0` erros). |
| **TypeScript** | `./node_modules/.bin/tsc --noEmit` | Exit code `0` (`0` erros de tipos). |
| **Vitest unitário & contratos** | `./node_modules/.bin/vitest run` | `Test Files 103 passed \| 2 skipped (105)` · `Tests 1000 passed \| 17 skipped (1017)` (`17` de integração DB ignorados sem URL admin). |
| **Vitest integração PostgreSQL real** | `JOGABOLA_TEST_DATABASE_URL="postgresql://jogabola:jogabola-local-only@127.0.0.1:5432/jogabola" ./node_modules/.bin/vitest run src/db/queries/__tests__/` | `Test Files 2 passed (2)` · `Tests 17 passed (17)`. |
| **Build de produção** | `./node_modules/.bin/next build --webpack` | Exit code `0` · `Generating static pages using 7 workers (39/39)`. |
| **Paridade i18n (4 idiomas)** | Script de comparação `src/locales/{pt,en,es,fr}.json` | `3683` chaves folha em cada locale · `0` em falta · `0` extra · `0` vazias. |
| **Micro-texto CSS** | `rg -n "text-\[[0-9](\.[0-9])?px\]" src/app src/components` | `0` ocorrências (`exit 1`). |
| **UAT Chrome CDP (3 viewports em `next start -p 3000`)** | `node .../scratch/uat-after-3viewports.mjs` (`1440×900`, `768×1024`, `390×844`) | `UAT_EXIT=0` · `66` medições rota×viewport · `overflow: []` (documento) · `noLabelIcons: []` · `unlabeledInputs: []` · `rawKeys: []` · `brokenImages: []` · `hydrationErrors: 0` · `pageExceptions: 0` · `failedRequests: []` · HTTP `404` em `/j/perfil-inexistente-qa` e `/event/999999` · `paymentResult404` `h1Count: 1` · `reducedMotion.matches: true`, `pingAnimations: []`. |

---

### 10.5 Evidência Visual Pós-Correção (`docs/qa/evidence/2026-12-11/after/`)

- **Desktop (`1440×900`):** [pc-home.png](evidence/2026-12-11/after/pc-home.png) · [pc-eventPublic13.png](evidence/2026-12-11/after/pc-eventPublic13.png) · [pc-event-13-guest-validation.png](evidence/2026-12-11/after/pc-event-13-guest-validation.png) · [pc-arenaEventDetail13.png](evidence/2026-12-11/after/pc-arenaEventDetail13.png) · [pc-arenaProfileSheet.png](evidence/2026-12-11/after/pc-arenaProfileSheet.png) · [pc-arenaClubFixtureNew.png](evidence/2026-12-11/after/pc-arenaClubFixtureNew.png) · [pc-timerResultDupKeys.png](evidence/2026-12-11/after/pc-timerResultDupKeys.png)
- **Tablet (`768×1024`):** [tablet-home.png](evidence/2026-12-11/after/tablet-home.png) · [tablet-arenaEventsCalendar.png](evidence/2026-12-11/after/tablet-arenaEventsCalendar.png) · [tablet-arenaEventDetail13.png](evidence/2026-12-11/after/tablet-arenaEventDetail13.png) · [tablet-arenaClubFixtureNew.png](evidence/2026-12-11/after/tablet-arenaClubFixtureNew.png)
- **Mobile (`390×844`):** [mobile-pricing.png](evidence/2026-12-11/after/mobile-pricing.png) · [mobile-arenaSquads.png](evidence/2026-12-11/after/mobile-arenaSquads.png) · [mobile-arenaClubSettings.png](evidence/2026-12-11/after/mobile-arenaClubSettings.png) · [mobile-arenaClubFixtureNew.png](evidence/2026-12-11/after/mobile-arenaClubFixtureNew.png) · [mobile-event-13-chat-portal.png](evidence/2026-12-11/after/mobile-event-13-chat-portal.png)

---

### 10.6 Limitações Residuais Honestas

1. **Redirecionamentos sem sessão no check HTTP direto:** Nos `httpChecks` sem cookies de sessão, `/arena/calendar` e `/arena/settings` devolveram `307 -> /auth` pelo middleware de proteção; o comportamento autenticado (`calendar` integrado em `/arena/events?view=calendar` e `?sheet=notifications` em `/arena/profile`) foi confirmado em código e via rota direta autenticada no UAT (`tablet-arenaEventsCalendar.png` e `pc-arenaProfileSheet.png`).
2. **Idiomas secundários em browser e leitores de ecrã:** Os textos `en`, `es` e `fr` foram validados por paridade automática de `3683` chaves e revisão de código; o UAT visual correndo em Chromium utilizou o locale base `pt`. Foco por teclado (`attachDialogFocusTrap`) e anúncios para leitores de ecrã foram validados por código e contrato DOM, sem teste manual com leitor de ecrã nativo.
3. **WebGL e integrações externas reais:** Mantêm-se em ambiente local sandboxed (Mailpit local em vez de Resend, Postgres Docker local em vez de Neon/Supabase, Ably/Stripe/R2/OpenRouter não exercitados contra APIs externas em produção, e Simulador 3D limitado por rasterização SwiftShader em headless Chromium).

