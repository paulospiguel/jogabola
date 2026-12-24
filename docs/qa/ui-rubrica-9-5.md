# Rubrica de UI 9,5 e notas por ecrã

Revisão de 24-12-2026 (duas passagens). Notas são **julgamento do revisor** apoiado em medições:
- **Varrimento automático** (Chrome + Playwright, servidor de desenvolvimento): 43 rotas × 375/768/1280px × tema claro/escuro (258 carregamentos, 2 passagens), a medir overflow horizontal, alvos < 36px, texto < 11px, controlos sem nome, `h1`, CLS, long tasks e erros de consola. Capturas revistas por amostragem (grelhas lado a lado), não ecrã a ecrã.
- **Fluidez**: 7 navegações cliente + scroll em `/arena/*` a 375px com toque, sem limitação e com CPU 4× mais lento, a registar o tempo de cada frame.
- **Leitura de código** para o que o varrimento não vê (estados, i18n, tokens).
Não foi usado Lighthouse. As rotas dinâmicas sem dados locais (`/arena/payments/[id]`, `transfer/*`) não entraram na 2.ª passagem.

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
| `/arena` (dashboard) | 8,5 / 8,5 / 9,0 | 9,5 / 9,5 / 9,5 | Medido: 60 fps, p95 17 ms, CLS 0. Toque base em todos os controlos. |
| `/arena/events` | 8,0 / 8,5 / 8,5 | 9,5 / 9,5 / 9,0 | Medido igual ao dashboard; estado vazio com CTA. |
| `/arena/calendar` (→ events) | 8,5 / 8,5 / 8,5 | 9,0 / 9,0 / 9,0 | Rótulos de dia a 11px. |
| `/arena/events/[id]` | 8,5 / 8,5 / 8,5 | 9,0 / 9,0 / 9,0 | Varrimento limpo (sem overflow, sem erros). Sem revisão visual detalhada. |
| `/arena/squads` | 8,5 / 8,5 / 9,0 | 9,5 / 9,5 / 9,0 | Alvo 44px; fluidez medida. |
| `/arena/squads/player/[id]` (+ chat) | 8,5 / 8,5 / 8,5 | 9,0 / 9,0 / 9,0 | Varrimento limpo. Migalhas de pão e voltar a 32px (container com scroll horizontal corta a área extra). |
| `/arena/payments` (+ `[id]`) | 8,5 / 8,5 / 8,5 | 9,0 / 9,5 / 9,0 | Fluidez medida. `[id]` sem dados locais, não testado. |
| `/arena/profile` | 8,5 / 8,5 / 7,5 | 9,5 / 9,5 / 9,5 | 2 colunas em `lg`; fluidez medida. |
| `/arena/profile/public`, `/self-assessment` | 8,5 / 8,5 / 8,5 | 9,5 / 9,0 / 9,0 | Barra de guardar fixa; interruptores com área 44px. |
| `/arena/rankings`, `/arena/historical` | 8,0 / 8,5 / 7,0 | 9,0 / 9,0 / 9,0 | Largura limitada, `loading.tsx`. Dados de demonstração. |
| `/arena/notifications` | 8,0 / 8,0 / 8,5 | 9,5 / 9,5 / 9,0 | CTA no vazio; fluidez medida. |
| `/arena/team` | 8,5 / 8,5 / 8,5 | 9,0 / 9,5 / 9,0 | Coluna única centrada em desktop (largura ~600px): usa pouco o espaço. |
| `/arena/team/public` (editor) | 8,5 / 8,5 / 8,5 | 9,0 / 9,0 / 9,0 | Etiquetas 11px, botões de ordenar 44px, `h1` único. Alguns controlos do editor a 18px (caixas de seleção dentro de etiqueta de 44px). |
| `/arena/staff` | 8,5 / 8,5 / 8,5 | 9,0 / 9,0 / 9,0 | `loading.tsx` novo. |
| `/arena/club`, `/arena/club/[id]` e subpáginas | 8,5 / 8,5 / 8,5 | 9,0 / 9,0 / 9,0 | Barra de ações fixa nos formulários de página; select de adversário já não colapsa a 26px; CLS definições 0,09. |
| `/arena/simulator` | 8,5 / 8,5 / 8,5 | 9,0 / 9,0 / 8,5 | Alvo 44px (área invisível); sobreposição de tokens a 375px em 11v11 (ver abaixo). 3D não medido (WebGL em headless não representa). |
| `/onboarding` | 8,5 / 8,5 / 8,0 | 9,5 / 9,0 / 9,0 | Menu já não sobrepõe a barra. |
| `/transfer/[token]`, `/club-transfer/[token]` | 9,0 / 8,5 / 9,0 | 9,0 / 8,5 / 9,0 | Revistos com token válido, sem alterações. |
| `/event/[id]` (atleta) | 8,5 / 8,5 / 8,5 | 9,5 / 9,0 / 9,0 | Hidratação do logótipo corrigida, CLS 0,24 → 0,01. Chat e pagamento não testados. |
| `/` (landing) e páginas do site | 9,0 / 8,5 / 9,0 | 9,5 / 9,0 / 9,0 | Hidratação corrigida (sessão). Tema escuro não se aplica ao site. |
| `/waitlist`, `/contact`, `/pricing`, `/roadmap`, `/ai` | 8,5 / 8,5 / 9,0 | 9,0 / 9,0 / 9,0 | `/ai` sem erro de hidratação nem "script tag". |
| `/teams/[slug]` | 7,5 / 8,0 / 8,5 | 9,0 / 8,5 / 9,0 | Estado "a preparar" quando não há conteúdo. |
| `/players/[handle]` | 9,0 / 8,5 / 9,0 | 9,5 / 8,5 / 9,0 | Chip de nacionalidade só se existir. |
| `/timer` e subpáginas | 8,5 / 8,5 / 8,5 | 8,5 / 8,5 / 8,5 | Varrimento limpo; em desktop a coluna é muito estreita (~330px) com vazio dos lados. |
| `design-system` | 8,0 / 8,0 / 8,0 | 8,0 / 8,0 / 8,0 | Ferramenta interna; botão "Convocatória" 32px. |
| 404 | 8,0 / 8,5 / 9,0 | 9,5 / 9,0 / 9,0 | "Voltar atrás", ano dinâmico. |

## Medições (2.ª passagem)

| Medição | Resultado |
|---|---|
| Fluidez (7 navegações + scroll, 375px) sem limitação | 1126 frames, p50/p95 17 ms (60 fps), pior frame 33 ms, 0 frames > 33 ms; CLS 0; 0 long tasks |
| Mesmo com CPU 4× mais lento | p95 17 ms, 4 frames > 33 ms em 1106 (pior 133 ms na 1.ª navegação), 2 long tasks (122 e 51 ms), CLS 0 |
| CLS por rota (max. 6 combinações) | ≤ 0,03 quase todas; `/arena/club/1/settings` 0,09 (bom: < 0,1) |
| Overflow horizontal | nenhum em 43 rotas × 3 larguras × 2 temas |
| Consola | `script tag while rendering` desapareceu das rotas do arena; reapareceu em `/ai` e `/event/[id]` por **erro de hidratação** (sessão e logótipo dependentes do tema) — corrigido; 0 erros nas re-execuções |
| Contraste da borda no tema escuro | `--arena-border` `#465B8A`: 2,35:1 sobre cartão `#0C1E54`, 2,64:1 sobre fundo `#04114A`, 2,08:1 sobre `--arena-surface-el`. Passou a `#5A71A3`: 3,25:1 e 3,65:1 (2,87:1 sobre `--arena-surface-el`, usado só em superfícies aninhadas). Inputs já usam `--arena-control` (≥ 3:1) |
| Contraste da borda no tema claro | `#CBD4E3` sobre branco = 1,49:1; `#DCE6E0` sobre `#F5F8F5` = 1,19:1. Abaixo de 3:1 em cartões; **não alterado** (decisão) |

Servidor de desenvolvimento (Turbopack): valores de produção devem ser iguais ou melhores. Não medido: simulador 3D (WebGL), `prefers-reduced-motion` no browser real (verificado só por CSS/`MotionConfig`).

### Simulador: alvos de 44px
Área de toque 44px com `::after` (desenho de 32px mantido). Em 11v11 a 375px a distância mínima entre tokens é 11px e 39 pares ficam a menos de 44px (7 pares a menos de 32px, ou seja, desenhos já sobrepostos). A 1024px o mínimo é 30px (3 pares < 44px). Nas zonas de sobreposição ganha o token posterior no DOM. Em 7v7 não medi.

### Rankings e Histórico
Os dados vêm de `_fixtures/rankings-mock.ts` e `historical-mock.ts`, fixos e iguais para toda a gente. Qualquer utilizador, mesmo sem equipa ou jogos, vê estas tabelas e o aviso permanente "Dados de demonstração — os teus resultados reais vão aparecer aqui em breve" (`demoNotice`). Ou seja, vê dados de demonstração com aviso, não sem aviso. Para dados reais seria preciso: agregar resultados por equipa e competição (modelo de jogo/golos/marcadores, hoje só há `match_sessions`), classificações por época, uma Server Action com permissões por equipa, estado vazio real para equipas sem jogos e remover o aviso quando houver dados.

## O que não chegou a 9,5 e porquê
- **Animações fora do arena**: site, timer e simulador 3D ficam em 9,0 (não medi o 3D; o timer é só texto/botões).
- **Tablet (768px)**: confirmei por varrimento (sem overflow) e capturas por amostragem; o desenho de 2 colunas só foi revisto à mão no dashboard, plantel, eventos e perfil.
- **Desktop estreito**: `/arena/team`, `/timer` e outras páginas de coluna única ficam centradas com pouca densidade (9,0 e 8,5). Adaptar exigiria desenho de produto (painéis laterais).
- **Alvos < 44px**: migalhas de pão e botão voltar (32px, dentro de contentor com scroll), tokens de jogador sobrepostos a 375px em 11v11, selecionadores nativos/caixas dentro de etiquetas (área efetiva ok).
- **Modal de passkey** aparece em todo o primeiro carregamento de um browser novo e tapa o ecrã (3 vezes no máximo). Não alterei a regra; está nas decisões.
- **design-system** (ferramenta interna) fica em 8,0.
- **Tema claro**: bordas de cartões abaixo de 3:1 (1,49:1).
- Revisão visual completa de cada captura (258) não foi feita; usei métricas automáticas e grelhas por amostragem.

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
1. Tema claro: subir as bordas de cartões para 3:1 (`#8A97AD` aprox.) deixa o claro mais pesado; manter 1,49:1 com sombra/preenchimento a definir o cartão?
2. Simulador 11v11 em telemóvel: aceitar sobreposição de tokens (ganha o último) ou limitar a área de toque nas zonas densas / dar zoom no campo?
3. Rankings e Histórico: dados de demonstração para todos (com aviso). Esconder as páginas da navegação até haver dados reais, ou manter?
4. Modal de passkey no 1.º carregamento de cada browser: manter, ou mostrar só depois de uma ação concluída (ex. 1.ª convocatória)?
5. Migalhas e botão voltar a 32px: aumentar a barra para 44px (muda o desenho do cabeçalho)?
6. Billing: aplicar as 8 alterações no thread dos pagamentos.
