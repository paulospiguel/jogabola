# JogaBola — Design System

> Plataforma de gestão de equipas de futebol amador.
> Aplicação web responsiva (mobile-first) com versão desktop dedicada.

---

## Continuidade visual

A homepage define a paleta clara para o site, autenticação, cronómetro e perfil público. Usar superfícies brancas sobre fundo verde muito claro, títulos verde escuro, ações verdes com texto branco, contornos discretos e tipografia Inter e Sora. Na aplicação, respeitar a escolha de aparência em todas as rotas, incluindo os diálogos. Ver [ADR 0009](../../docs/adr/0009-arena-appearance.md).

## Arena — direção aprovada

A página `/design-system` reúne os componentes e dados de demonstração em ambos os temas. A agenda semanal combina a hierarquia desportiva de Matchday com o calendário da Agenda. O campo esquemático é decorativo. O bilhete ilustrado identifica a resposta individual à convocatória. Usar os estados reais e pedir confirmação antes de libertar uma vaga.

Na Arena, usar os tokens de `src/styles/globals.css`, com branco e verde no tema claro e azul-noite e lima no escuro. A tipografia local usa Barlow Condensed Bold nos títulos e Manrope nos textos e controlos. Estas escolhas substituem as referências anteriores para os componentes migrados.

## Piloto de usabilidade Arena

Na aplicação em piloto, Claro e Escuro têm igual prioridade. Sistema acompanha o dispositivo. O [plano de execução](../../docs/superpowers/plans/2026-12-14-arena-usabilidade-e-temas.md) define os pares de cor e testes. As tabelas abaixo documentam a versão anterior para ecrãs ainda por migrar. No piloto prevalecem estas regras.

- Manrope 16 px para leitura, dados, campos e ações, 14 px para informação complementar, Barlow Condensed Bold 22–32 px para títulos. Usar rem e permitir ampliação.
- Uma decisão principal visível por contexto. Estado legível com texto e ícone. Alvos móveis de 44×44 px ou mais e ação principal com altura mínima de 48 px.
- Contraste mínimo de 4,5:1 no texto e 3:1 em indicadores e limites essenciais. Rever a composição final sobre capas e transparências.
- Preferir quebrar linhas e adiar informação acessória a reduzir o tamanho das letras. Preservar acesso por teclado, foco e movimento reduzido.

## 1. Identidade

**Personalidade:** desportiva · noturna · enérgica · funcional
**Aesthetic:** dark UI, alto contraste, acento neon-green
**Inspiração:** apps de stats desportivos (FotMob, Strava), com calor de chat de equipa

**Logotipo:** ícone `shield` com fundo `primary @ 22%` e border `primary @ 44%`

---

## 2. Cores (tokens)

| Token | Hex | Uso |
|---|---|---|
| `bg` | `#0B0F14` | Fundo principal (quase preto) |
| `bgSec` | `#111827` | Sidebar, áreas elevadas, modal background |
| `surface` | `#151C26` | Cards, inputs, listas |
| `surfaceEl` | `#1B2430` | Hover states, surfaces aninhados |
| `border` | `#263244` | Divisórias, bordas neutras |
| `text` | `#F5F7FA` | Texto primário |
| `textSec` | `#A7B0BE` | Texto secundário |
| `textMuted` | `#8B94A5` | Labels, captions, metadados |
| **`primary`** | **`#7CFF4F`** | **Neon green — CTAs, acentos, brand** |
| `success` | `#22C55E` | Confirmações, vitórias (V) |
| `warning` | `#F59E0B` | Pendentes, empates (E) |
| `danger` | `#EF4444` | Cancelar, derrotas (D), logout |
| `info` | `#38BDF8` | Informativo, assistências |
| `highlight` | `#FACC15` | Estrelas, troféus, "campeão" |
| `verified` | `#22C55E` | Só o selo de atleta verificado (escudo com pessoa) |

**Regras:**
- O `primary` é o único acento de marca. Usar com moderação — apenas em CTAs principais, navegação ativa, e elementos do clube próprio.
- Estados (success/warning/danger) sempre com background a `cor + 18-20% opacidade` e border a `cor + 33-44% opacidade`.
- Texto sobre `primary` é sempre `#0B0F14` (não branco).

---

## 3. Tipografia

| Família | Uso |
|---|---|
| **Exo 2** (500–900, normal + italic) | Headings desportivos (`.jb-title`, `.jb-font-esports`), métricas em destaque (`.jb-stat-value`), tabs e breadcrumbs |
| **Sora** (700–800) | Fallback display e branding |
| **Inter** (400–700) | Corpo, UI, dados tabulares |

**Escala (mobile e desktop):**

| Token | Tamanho | Peso | Uso |
|---|---|---|---|
| Display | 22–28px | 800 | Hero, títulos onboarding |
| H1 | 18–20px | 700–800 | Títulos de ecrã |
| H2 | 14–15px | 700 | Títulos de secção, cards |
| Body | 12–13px | 500–600 | Conteúdo geral |
| Small | 10–11px | 600 | Labels, metadados |
| Micro | 9–10px | 700 + uppercase + letter-spacing 0.5–1 | Tags, etiquetas |

**Sempre `WebkitFontSmoothing: antialiased`.**

---

## 4. Espaçamento e formas

**Grid base:** 4px

| Radius | Uso |
|---|---|
| 4–6px | Tags, chips pequenos |
| 8–10px | Inputs, botões pequenos |
| 11–14px | Botões médios, cards de lista |
| 16–22px | Cards principais, modais |
| 99px | Pills, dots, progress bars |

**Sombras:** quase ausentes. Apenas em modais (`0 32px 80px rgba(0,0,0,.6)`) e em glow neon (`0 0 32px primary @ 15%`).

---

## 5. Componentes

### Botões
- **Primário:** `bg=primary`, `color=#0B0F14`, `radius=10–14`, `weight=700`
- **Secundário:** `bg=surface`, `border=border`, `color=textSec`
- **Destrutivo:** `bg=danger`, `color=white` (modal de logout)
- **Ghost:** `bg=transparent`, `color=textMuted`
- Todos com classe `.press` / `.btn-press` → `scale(0.97)` ao clicar

### Inputs
- Altura: `40–46px` (desktop / mobile)
- `bg=surfaceEl`, `border=border`, `radius=10`
- Focus: border → `primary`

### Cards
- `bg=surface`, `border=1px border`, `radius=14–16`
- Hover: `border → primary @ 44%` + `bg → surfaceEl`

**Hero card "próximo evento" (`.jb-hero-card`)**
- `radius=18`, fundo `linear(135°, surfaceEl → #1E2B3C)` + glow `info@16%` no canto sup. dir.
- Variante destaque `.jb-hero-card--live`: borda em **conic-gradient animado** (`primary → info → primary`) a rodar 360° em 4s linear infinite. Fundo em `padding-box`, gradiente da borda em `border-box`. Respeita `prefers-reduced-motion` (borda fica estática). Usar só no evento ativo/destacado, nunca em empty states.

### Badges (estado)
- `confirmed` → success | `pending` → warning | `out` → danger
- Pattern: `bg = color@1A`, `border = color@33`, `color = color`, `radius=4`, micro+uppercase

### Avatares
- `radius=50%`, fill sólido em `aColor(id)` (gradiente subtil para profundidade), iniciais em uppercase, weight 800, tinta preta/branca escolhida por luminância para contraste
- Selo opcional no canto superior direito (`badge`): `verified` (selo dourado com check), staff/owner (escudo verde com glifo por cargo — apito, táticas, cartão, secretária, plantel e coroa)
- Tamanhos: 22 / 28 / 32 / 34 / 46 / 80 px; selo escala a ~42% do avatar (mín. 15px)

### Tabs
- Pill (segmented): `bg=surface` + active = `bg=primary`, `color=#0B0F14`
- Inline (mobile): `border-bottom` 2px ao item ativo, `color=primary`

### Bottom sheet (mobile)
- Spring open: `cubic-bezier(.16,1,.3,1)`, 320ms
- Drag handle 32×4 no topo, `radius=99`
- Padding 20px, max-height 85vh

---

## 6. Iconografia

**Sistema:** SVG inline (`lucide-react`), stroke-based, `strokeWidth=1.75` por defeito (escala por tamanho: `2` em ícones `<= 16px`, `1.75` em `18–22px`, `1.5` em `>= 24px`).
**Tamanhos:** 10 / 12 / 13 / 14 / 16 / 20 / 24 / 36 px

Inspirado em Lucide. Sempre `strokeLinecap=round` + `strokeLinejoin=round`.

---

## 7. Microinterações

| Animação | Duração | Easing | Uso |
|---|---|---|---|
| `screenFade` | 220ms | `cubic-bezier(.4,0,.2,1)` | Mudança de ecrã |
| `rowStagger` | 150–180ms | ease, `delay = i * 25–30ms` | Listas (plantel, rankings) |
| `notifDot` | 1.8s | ease infinite | Pulse no badge não lido |
| `modalIn` | 200ms | ease | Modais desktop |
| `overlayIn` | 150ms | ease | Backdrop fade |
| `.press` / `.btn-press` | 120ms | ease | `scale(0.97)` em todos os clicáveis |
| `jb-border-spin` | 4s | linear infinite | Borda em gradiente do hero "próximo evento" (`.jb-hero-card--live`) |

**Princípio:** rápido (<300ms), natural, nunca decorativo.

---

## 8. Navegação

### Mobile
- **Bottom nav 5 itens:** Equipa (`/arena`) · Plantel (`/arena/squads`) · Eventos (`/arena/events`) · Cobranças (`/arena/payments`) · Perfil (`/arena/profile`) — âmbito estritamente operacional de equipa; cada destino tem alvo de toque mínimo 44×44px e microinteração `.press`
- **Notificações vivem no sino da topbar** (`mobile-top-bar.tsx`), nunca na bottom nav
- **Cronómetro é contextual, não um slot fixo da bottom nav:** atalho no action bar do detalhe de evento (`event-action-bar.tsx`) e atalho secundário no dashboard quando há evento ativo (`arena-dashboard.tsx`, `.jb-action` → `/timer`)
- **Header com back arrow** em ecrãs internos (Rankings, Histórico, Player detail)
- Dashboard tem cards "Descobrir" para Rankings / Histórico / Perfil de Equipa

### Desktop
- **Sidebar fixa (`ArenaSidebar`, `sidebar.tsx` / `sidebar-items.ts`)** colapsável em 3 grupos:
  - **Operação:** Equipa (`/arena`), Eventos (`/arena/events`), Plantel (`/arena/squads`), Cobranças (`/arena/payments`)
  - **Gestão:** Perfil da equipa (`/arena/team`), Clube (`/arena/club`, quando ativo) e Staff (`/arena/staff`, apenas para dono/staff)
  - **Ferramentas:** Simulador (`/arena/simulator`)
- **`DesktopTopBar` (`desktop-top-bar.tsx`):** `TeamSwitcher` à esquerda e barra de utilitários à direita (Notificações `/arena/notifications` com badge de não lidas, atalho Cronómetro `/timer` e `UserMenu`)
- **Drawer lateral** para notificações e detalhe de jogador

### Consolidação de rotas e preferências
- **Eventos + Calendário:** a vista `Calendário` vive dentro de `/arena/events` com alternância direta `Lista` / `Calendário` (`?view=calendar`); `/arena/calendar` redireciona para `/arena/events?view=calendar`
- **Preferências pessoais unificadas:** notificações e idioma ficam centralizados em `/arena/profile` (sheet de preferências, também acessível via `?sheet=notifications`); `/arena/settings` redireciona para `/arena/profile?sheet=notifications`
- **Separação operacional:** `/arena/team` (identidade e definições da equipa) e `/arena/staff` (permissões e equipa técnica) permanecem rotas e fluxos independentes

---

## 9. Padrões UX

- **Onboarding** — primeiro uso seleciona jornada (Gestor / Jogador / Árbitro [soon] / Adepto [soon]). Persistido em `localStorage`
- **Empty states** — ícone + título + subtítulo + CTA (ex: "Adicionar jogador")
- **Confirmação destrutiva** — sempre via modal/sheet (logout, eliminar)
- **Feedback imediato** — copy link → flash success 2s, marcar lida → flash verde
- **Persistência de sessão** — `localStorage` para ecrã ativo, onboarding feito, jornada

---

## 10. Conteúdo e tom de voz

- **Língua:** Português europeu
- **Tom:** direto, próximo, desportivo. "Confirma presença" não "Confirmar Presença Para o Próximo Evento"
- **Números > palavras** — exibir "11" em destaque, não "Onze vitórias"
- **Verbos no imperativo** em CTAs: "Criar evento", "Partilhar", "Sair"

---

## 11. Ficheiros do projeto

| Ficheiro | Plataforma |
|---|---|
| `JogaBola v2.html` | 📱 Mobile (iOS frame) — protótipo completo |
| `JogaBola Desktop v2.html` | 🖥️ Desktop (Chrome frame) — versão admin |
| `JogaBola.html` | (legacy) v1 mobile |
| `JogaBola v3 - Standalone.html` | 📱 v3 Claude Designer prototype — referência de implementação |

**Stack:** HTML único · React 18 (UMD) · Babel inline · zero dependências
**Frames:** iOS 26 (mobile) e Chrome (desktop) via starter components

---

## 12. Token Mapping (Next.js — Tailwind v4)

### Namespaces ativos

| Namespace | Onde vive | Uso |
|---|---|---|
| `--color-arena-*` | `src/styles/globals.css` (`@theme`) | **App** (arena, autenticação, onboarding) |
| `--color-neon-*` | `src/styles/globals.css` (`@theme`) | **Landing page** e website público |

### Tokens arena (canónicos)

| CSS var | Tailwind utility | Hex |
|---|---|---|
| `--color-arena-bg` | `bg-arena-bg` | `#0B0F14` |
| `--color-arena-bg-sec` | `bg-arena-bg-sec` | `#111827` |
| `--color-arena-surface` | `bg-arena-surface` | `#151C26` |
| `--color-arena-surface-el` | `bg-arena-surface-el` | `#1B2430` |
| `--color-arena-border` | `border-arena-border` | `#263244` |
| `--color-arena-text` | `text-arena-text` | `#F5F7FA` |
| `--color-arena-text-sec` | `text-arena-text-sec` | `#A7B0BE` |
| `--color-arena-text-muted` | `text-arena-text-muted` | `#8B94A5` |
| `--color-arena-primary` | `bg-arena-primary` | `#7CFF4F` |
| `--color-arena-success` | `bg-arena-success` | `#22C55E` |
| `--color-arena-warning` | `bg-arena-warning` | `#F59E0B` |
| `--color-arena-danger` | `bg-arena-danger` | `#EF4444` |
| `--color-arena-info` | `bg-arena-info` | `#38BDF8` |
| `--color-arena-highlight` | `bg-arena-highlight` | `#FACC15` |
| `--color-arena-verified` | `bg-arena-verified` | `#22C55E` |

### Regras de uso
- Nunca misturar namespaces: componentes `arena/*` usam `arena-*`, landing usa `neon-*`.
- `--jb-*` e `--color-journey-*` **removidos** (era dead code — não usar).
- Texto sobre `arena-primary` → sempre `text-arena-bg` (#0B0F14), nunca branco.

### Componentes base (arena)

| Componente | Ficheiro | Notas |
|---|---|---|
| `<Cta>` | `arena/cta.tsx` | variant: primary/secondary/danger/ghost · size: sm/md/lg |
| `<ProgressBar>` | `arena/progress-bar.tsx` | gradient roxo→ciano→lima, `showPercent` |
| `<JbAvatar>` | `arena/avatar.tsx` | Prefixo `Jb` mantido (colisão shadcn `Avatar`) |
| `<JbBadge>` | `arena/badge.tsx` | Prefixo `Jb` mantido (colisão shadcn `Badge`) |
| `<ArenaSidebar>` | `arena/sidebar.tsx` | Renomeado de `Sidebar` (colisão shadcn) |
| `<BottomNav>` | `arena/bottom-nav.tsx` | itens vêm de `arena/bottom-nav-items.ts` (`BOTTOM_NAV_ITEMS`, `isBottomNavItemActive`), testável em isolado |
| `<BottomSheet>` | `arena/bottom-sheet.tsx` | spring cubic-bezier(.16,1,.3,1) 320ms |
| `<MobileTopBar>` | `arena/mobile-top-bar.tsx` | |
| `<ScreenHeader>` | `arena/screen-header.tsx` | |
| `<PlayerRow>` | `arena/player-row.tsx` | |
| `<StaffBadge>` | `arena/verified-badge.tsx` | Etiqueta única de comissão técnica (`info`, escudo com visto); o dono só muda o texto. Mesmas dimensões que a etiqueta "Verificado" |
| `<VerifiedBadge>` | `arena/verified-badge.tsx` | Selo único de atleta verificado (email confirmado). Cor `verified` (verde), ícone escudo com pessoa (SVG próprio, traço 1,7). Flutuante no canto superior direito do avatar via `<JbAvatar verified>`. `size`: `xs` (14px, nomes ≤13px), `sm` (16px, 14–16px), `md` (20px, títulos ≥18px); `showLabel` para a etiqueta com texto. Estado oposto: `PendingVerificationBadge` (`warning`) |
| `<ScoreBar>` | `arena/score-bar.tsx` | |
| `<TeamSwitcher>` | `arena/team-switcher.tsx` | |
| `<UserMenu>` | `arena/user-menu.tsx` | |
| `<ArenaPlayerCard>` | `arena/player-card.tsx` | Card de jogador em banner retrato (`.jb-player-banner-frame`) com corte hexagonal, OVR em destaque, avatar com selo, nome em duas linhas e três estatísticas hexagonais (`.jb-hex`) |
| `<ArenaStatTile>` | `arena/stat-tile.tsx` | Tile de estatística (`emblem` para faixas de stats, `esports` para grelhas de perfil com variante `highlighted` em `arena-primary`) |
| `<EsportsBreadcrumb>` | `arena/esports-breadcrumb.tsx` | Barra de navegação com botão `<` em `arena-primary` e segmentos angulados (`.jb-crumb-clip`) |
| `<DesktopTopBar>` | `arena/desktop-top-bar.tsx` | Barra superior desktop com seletor de equipa, notificações e atalhos rápidos (navegação principal vive na `ArenaSidebar`) |

---

## 13. Semântica de cor e checklist de revisão de UI

Auditoria de 30/11/2026: o que falta não é paleta, é consistência. Regras:

| Cor | Significa | Nunca usar para |
|---|---|---|
| `primary` | Ação principal, item ativo, o meu clube | Dados, estados, decoração repetida |
| `success` | Concluído, presença confirmada, pago | Evento "agendado" |
| `warning` | Pendente, aviso, empate | Banners decorativos |
| `danger` | Falta, atraso, ação destrutiva | Cor de equipa/clube |
| `info` | Agendado, informação, assistências | "Confirmado" |
| `highlight` | Campeão, troféu, dono | Estados |

Checklist para qualquer PR que toque em interface:
1. Cores só por token `arena-*` (sem hex nem `red-500`); verde-neon só em ação primária/ativo.
2. A mesma palavra de estado tem sempre a mesma cor.
3. Texto secundário com contraste ≥ 4,5:1; nada abaixo de 10px.
4. Ícones só Lucide, traço consistente por escala (`2` ≤16px / `1.75` 18–22px / `1.5` ≥24px), tamanhos 14/16/20/24.
5. Ecrã novo usa `ScreenHeader` (com seta se for interno) e padding lateral padrão.
6. Botões via `Cta`, etiquetas via `JbBadge`, vazios com ícone + título + sub + CTA.
7. Estados vazio, a carregar, erro e foco visível existem.
8. Alvos de toque ≥ 44px; ícone sozinho tem `aria-label`.
9. Textos por next-intl nas 4 línguas; CTAs no imperativo, sem Title Case.
10. Verificado a 375px e a 1280px, com captura na PR.
