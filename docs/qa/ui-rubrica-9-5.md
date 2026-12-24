# Rubrica de UI 9,5 e notas por ecrã

Revisão de 24-12-2026. Notas são **julgamento do revisor** com base em inspeção no browser (375, 768, 1024 e 1211–1280px, tema claro e escuro quando indicado) e leitura de código. Não foram medidas com Lighthouse nem com gravação de frames: as notas de animação assentam em ler o código (framer-motion, utilitários CSS, `prefers-reduced-motion`) e em ver as transições no ecrã.

## Rubrica (cada critério vale 0–10; nota do ecrã = média dos três critérios, mas nenhum critério pode ficar abaixo de 9,5 para o ecrã contar como "9,5")

### Usabilidade
- Alvos de toque ≥ 44px em mobile (ou área de toque ≥ 44px com visual menor).
- Uma ação principal clara por ecrã; hierarquia visual (título único `h1`, secundários mais fracos).
- Estados completos: carregamento (skeleton), vazio (ícone + título + sub + CTA), erro (mensagem + repetir).
- Foco visível por teclado, `aria-label` em botões só com ícone, contraste AA.
- Feedback imediato de ação (estado pendente, toast ou alteração visível).
- Texto: sem corte indevido, mínimo 11px (token `text-2xs`), sem hex fixos, i18n pt/en/es/fr.

### Animações
- Têm propósito (entrada, feedback, continuidade), duração curta (≤ 300ms) e easing consistente.
- `.press` em clicáveis, stagger em listas.
- Respeitam `prefers-reduced-motion` (framer-motion via `MotionConfig reducedMotion="user"`; keyframes CSS e transições via `accessibility.css`).
- Sem layout shift ao carregar (skeleton com a mesma estrutura).

### Responsividade
- 375px: sem overflow horizontal, uma coluna, navegação inferior.
- 768/1024px: layout próprio (grelhas de 2 colunas, painéis), não o telemóvel esticado.
- 1280/1440px: sidebar, densidade maior, `max-width` por tipo de conteúdo.
- Temas claro e escuro sem perda de contraste.

## Notas por ecrã (antes → depois: Usabilidade / Animações / Responsividade)

| Ecrã | Antes U / A / R | Depois U / A / R | Nota |
|---|---|---|---|
| `/auth` | 8,0 / 8,5 / 9,0 | 9,5 / 9,0 / 9,0 | Código já enviado leva ao passo do código. |
| `/arena` (dashboard) | 8,5 / 8,5 / 9,0 | 9,5 / 9,0 / 9,5 | Botão "Equipa" já não corta; chips 44px. |
| `/arena/events` | 8,0 / 8,5 / 8,5 | 9,5 / 9,0 / 9,0 | Estado vazio com CTA. |
| `/arena/calendar` (→ events) | 8,5 / 8,5 / 8,5 | 9,0 / 9,0 / 9,0 | Rótulos de dia a 11px. |
| `/arena/events/[id]` | 8,5 / 8,5 / 8,5 | 8,5 / 8,5 / 8,5 | Não revisto em detalhe. |
| `/arena/squads` | 8,5 / 8,5 / 9,0 | 9,5 / 9,0 / 9,0 | Alvo "ver perfil" 44px. |
| `/arena/squads/player/[id]` (+ chat) | 8,5 / 8,5 / 8,5 | 8,5 / 8,5 / 8,5 | Não revisto em detalhe. |
| `/arena/payments` (+ `[id]`) | 8,5 / 8,5 / 8,5 | 9,0 / 9,0 / 9,0 | Estados vazio e loading ok; só vista sem pagamentos. |
| `/arena/profile` | 8,5 / 8,5 / 7,5 | 9,5 / 9,0 / 9,5 | 2 colunas em `lg`. |
| `/arena/profile/public`, `/self-assessment` | 8,5 / 8,5 / 8,5 | 8,5 / 8,5 / 8,5 | Formulário longo; falta barra de guardar fixa. |
| `/arena/rankings`, `/arena/historical` | 8,0 / 8,5 / 7,0 | 9,0 / 9,0 / 9,0 | Largura limitada, `loading.tsx`. Dados de demonstração. |
| `/arena/notifications` | 8,0 / 8,0 / 8,5 | 9,5 / 9,0 / 9,0 | CTA no vazio; título consistente. |
| `/arena/team` | 8,5 / 8,5 / 8,5 | 9,0 / 9,0 / 9,0 | Botão de editar com área maior. |
| `/arena/team/public` (editor) | 8,5 / 8,5 / 8,5 | 9,0 / 9,0 / 9,0 | Mensagem "Página publicada" a empurrar o layout. |
| `/arena/staff` | 8,5 / 8,5 / 8,5 | 9,0 / 9,0 / 9,0 | `loading.tsx` novo. |
| `/arena/club`, `/arena/club/[id]` e subpáginas | 8,5 / 8,5 / 8,5 | 9,0 / 9,0 / 9,0 | Etiqueta de estatística já quebra linha. |
| `/arena/simulator` | 8,5 / 8,5 / 8,5 | 9,0 / 9,0 / 8,5 | Tokens de 32px no campo (decisão: são alvos sobre o campo). |
| `/onboarding` | 8,5 / 8,5 / 8,0 | 9,5 / 9,0 / 9,0 | Menu já não sobrepõe a barra. |
| `/transfer/[token]`, `/club-transfer/[token]` | 9,0 / 8,5 / 9,0 | 9,0 / 8,5 / 9,0 | Revistos com token válido, sem alterações. |
| `/event/[id]` (atleta) | 8,5 / 8,5 / 8,5 | 9,0 / 8,5 / 9,0 | Separadores a 44px. Chat e pagamento não testados. |
| `/` (landing) e páginas do site | 9,0 / 8,5 / 9,0 | 9,5 / 9,0 / 9,0 | Links de texto com 44px. Landing não foi reavaliada por completo. |
| `/waitlist`, `/contact`, `/pricing`, `/roadmap`, `/ai` | 8,5 / 8,5 / 9,0 | 9,0 / 8,5 / 9,0 | |
| `/teams/[slug]` | 7,5 / 8,0 / 8,5 | 9,0 / 8,5 / 9,0 | Estado "a preparar" quando não há conteúdo. |
| `/players/[handle]` | 9,0 / 8,5 / 9,0 | 9,5 / 8,5 / 9,0 | Chip de nacionalidade só se existir. |
| `/timer` e subpáginas | 8,5 / 8,5 / 8,5 | 8,5 / 8,5 / 8,5 | Só `/timer` revisto; texto a 11px. |
| `design-system` | 8,0 / 8,0 / 8,0 | 8,0 / 8,0 / 8,0 | Ferramenta interna; botão "Convocatória" 32px. |
| 404 | 8,0 / 8,5 / 9,0 | 9,5 / 9,0 / 9,0 | "Voltar atrás", ano dinâmico. |

## O que não chegou a 9,5 e porquê
- **Animações** ficam em 9,0 na maior parte: o sistema é coerente e respeita `prefers-reduced-motion`, mas não medi frames nem desempenho; não há microinterações novas.
- **Ecrãs com 8,5**: não os revi ecrã a ecrã (detalhe de evento, jogador, timer subpáginas, design-system, ações de formulários). Marquei sem alterar, não inflacionei.
- **Tablet (768px)**: só confirmei dashboard, plantel, eventos e perfil. O resto assume `jb-page-inner` e grelhas existentes.
- **Tema escuro**: visto em dashboard, eventos, plantel, cobranças, rankings, histórico, staff, equipa e notificações. Faltam as restantes rotas.

## `/arena/billing` (branch `claude/project-thread-ozdfy3`, só leitura; nada alterado)
Avaliação por leitura de código (não vi no browser, a branch não corre aqui).

| | U | A | R |
|---|---|---|---|
| Nota | 7,5 | 6,0 | 8,0 |

Bom: i18n, `min-h-11`, `aria-pressed` no seletor mensal/anual, `role="alert"` no erro, grelha `md:grid-cols-3`, estado "não configurado".
Alterações propostas:
1. Título com o padrão das outras páginas (`jb-title uppercase tracking-tight`) em vez de `font-sora text-2xl`.
2. Adicionar `loading.tsx` (`ArenaPageSkeleton`) e `error.tsx`.
3. Mostrar o erro junto ao botão de subscrever (agora fica depois das cartas, fora do ecrã em telemóvel) e com `aria-live`.
4. Estado pendente no botão (spinner) antes do redirecionamento para o Stripe.
5. Marcar o plano atual na grelha e mostrar o Grátis; "Indisponível" sem explicação, usar texto "Em breve".
6. Etiqueta de poupança no anual ("2 meses grátis" ou %), animar o seletor mensal/anual.
7. Tratar o regresso do checkout (`?status=success|cancelled`) com mensagem.
8. Em `lg` usar `lg:grid-cols-3` com a cartão do plano atual em coluna lateral; `md` com 3 colunas fica apertado ao lado da sidebar.

## Decisões do Paulo
1. Aceitar notas de animação a 9,0 (sem medição) ou pedir medição com Lighthouse/DevTools?
2. Simulador: tokens de jogador a 32px por serem sobre o campo, ou aumentar?
3. Rankings e Histórico mostram dados de demonstração; ligar a dados reais é produto, fica fora.
4. Barra de guardar fixa nos formulários longos (perfil público).
5. Billing: aplicar as 8 alterações no thread dos pagamentos.
