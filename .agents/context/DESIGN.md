# JogaBola — Design System Canónico (Arena)

> **Fonte única de verdade visual (agnóstica de modelo de IA).**
> Qualquer modelo (Gemini, Claude, GPT, etc.) que crie mockups, componentes ou ecrãs do JogaBola **DEVE** seguir este guia antes de gerar código ou prompts visuais. Substitui especificações antigas (dark-only `#7CFF4F`, `Exo 2`, `Inter` na Arena, avatares arco-íris).

---

## 0. Contrato Rápido Anti-Deriva (para qualquer modelo de IA)

Ao gerar ou editar qualquer interface do **JogaBola Arena**:
1. **Idioma e formatação:** 100% **Português europeu (PT-PT)** na UI. Moeda com símbolo à direita (`185 €`, `0 €`), nunca `€ 185`. Datas curtas em maiúsculas nos headers (`DOM 20 DEZ · 18:00`), sempre através de `formatArenaDate`; o ano só aparece quando não é o atual ou num intervalo de época (`SÁB 1 AGO 2026`).
2. **Tipografia exclusiva da Arena:** **`Barlow Condensed Bold`** (`--font-barlow-condensed`, `.jb-font-esports`, `.jb-title`) para títulos desportivos e grandes números/KPIs; **`Manrope`** (`--font-manrope`) para todo o corpo, rótulos, controlos e tabelas. **Nunca** usar `Exo 2`, `Inter` ou `Sora` em novos ecrãs da Arena (reservados à landing pública).
3. **Dois temas de igual prioridade:**
   - **Claro (`[data-arena-theme="light"]`) — referência dos mockups:** fundo limpo (`#FFFFFF` / canvas `#F5F7FA`), cartões brancos com borda subtil `#CBD4E3`, texto e títulos em **Midnight Navy `#04114A`**, heróis e fotografias sobre **Noite de Relvado `#08120E`** e um único verde de ação, **`#06783B`**, em todos os ecrãs.
   - **Escuro (`[data-arena-theme="dark"]`):** paleta **Noite de Relvado**: fundo `#08120E`, superfícies `#111F19` / `#1A2C24`, texto `#F3F7F4`, acento primário **Lima `#C6FF00`** com texto `#08120E`. Sem azul-marinho em superfícies.
4. **Avatares padronizados:** `<JbAvatar />` usa sempre tokens neutros Arena (`bg-arena-surface-el text-arena-text border-arena-border`). **Nunca** gerar cores aleatórias arco-íris por utilizador.
5. **Iconografia:** stroke-based (`lucide-react` + SVGs próprios da marca), **zero emojis** (exceto 🏆 campeão e bandeiras de nacionalidade).
6. **Zero dados fictícios:** nunca inventar métricas falsas na implementação; quando não há dados, apresentar estado vazio limpo ou travessão (`—`).
7. **Preferências em sheets:** ecrãs principais focam-se em operação; definições, formulários secundários e ações destrutivas vivem em `<BottomSheet />`.

---

## 1. Identidade, Logótipo e Derivações

### Personalidade
Desportiva · Editorial · Clara e operacional · Identidade própria de clube (não chatbot genérico, não template SaaS genérico).

### Ficheiros Oficiais do Logótipo

| Derivação | Ficheiro | Fundo recomendado | Uso |
|---|---|---|---|
| **Principal (Cor / Escuro)** | `src/assets/logos/jogabola-logo.svg` (`jogabola-logo.png`) | Fundos claros (`#FFFFFF`, `#F5F7FA`) | Landing clara, cabeçalhos claros, documentos, partilhas |
| **Monocromático Branco** | `src/assets/logos/jogabola-white.svg` (`jogabola-white.png`) · `public/jogabola-logo-white.svg` | Fundos escuros (`#08120E`, sidebar escura, hero de noite) | `ArenaSidebar`, banners escuros, overlays |
| **Animado (Splash / Loading)** | `src/assets/logos/logo_animado.gif` | Ecrãs de carregamento / onboarding | `Logo` com `isAnimate={true}` |
| **Favicon & App Icons (PWA)** | `public/favicon.png` · `public/icon-192.png` · `public/icon-512.png` | Ícone de separador, homescreen iOS/Android | Metadados PWA e manifest |

### Componente Canónico `<Logo />` (`src/components/logo.tsx`)

| Prop | Valores | Regra de uso |
|---|---|---|
| `variant` | `"default"` \| `"white"` | Usar `"default"` sobre superfícies claras e `"white"` sobre `#08120E` / tema escuro |
| `size` | `header` (`h-8 w-24`) · `mini` (`w-16 h-20`) · `small` (`h-24 w-28`) · `medium` (`h-28 w-48`) · `large` (`h-36 w-72`) | Escolher o tamanho adequado ao contentor sem distorcer `object-contain` |
| `isBeta` | `boolean` | Mostra pill discreta `BETA` (`border-arena-primary/25 bg-arena-primary/10 text-arena-primary`) quando `RELEASE.IS_BETA` está ativo e o menu não está recolhido |
| `isAnimate` | `boolean` | Apenas em estados de carregamento ou destaque pontual, nunca em barras fixas |

**Regras de proteção da marca:**
- Nunca distorcer a proporção (`object-contain` obrigatório).
- Nunca adicionar sombras pesadas, brilhos neon artificiais ou alterar as cores internas do SVG.
- Em espaços reduzidos ou menus recolhidos, usar o logo contido na largura disponível sem forçar expansão do rail.

### Ícones Exclusivos da Marca (SVG Próprio — Stroke-Based)

Para identidade consistente em qualquer modelo, usar sempre estes componentes em vez de ícones genéricos:

| Conceito | Componente | Ficheiro | Descrição visual |
|---|---|---|---|
| **Arena** (Menu mobile) | `<ArenaIcon />` | `src/components/arena/arena-icon.tsx` | Estádio arquitetónico em vista frontal com 4 torres de iluminação, bancada curva, pilares e arco central |
| **Clube** (Sidebar, Bento, Equipa, Clube) | `<ClubCrestIcon />` | `src/components/arena/club-crest-icon.tsx` | Brasão heráldico com coroa de 3 pontas, faixa horizontal e losango central (substitui o `Flag` genérico) |
| **Métodos de Pagamento** | `<PaymentMethodIcon />` | `src/components/arena/payment-method-icon.tsx` | SVGs unificados (`mbway`, `transfer`, `cash`, `stripe`, `usdc`) com contentor uniforme `bg-arena-primary/10 border-arena-primary/20 text-arena-primary` |
| **Verificado / Staff** | `<VerifiedBadge />` · `<StaffBadge />` | `src/components/arena/verified-badge.tsx` | Escudo com pessoa/visto; em avatares de `ClubCard` e `Staff`: coroa dourada (`owner`), apito/escudo (`staff`), relógio âmbar (`pending`) |

---

## 2. Temas e Tokens de Cor (`src/styles/globals.css`)

### Tokens Canónicos da Arena (Tailwind v4: `bg-arena-*`, `text-arena-*`, `border-arena-*`)

| Token CSS / Utility | Modo Claro (`[data-arena-theme="light"]`) | Modo Escuro (`[data-arena-theme="dark"]`) | Uso canónico |
|---|---|---|---|
| `--arena-bg` (`bg-arena-bg`) | `#FFFFFF` *(canvas mockups: `#F5F7FA`)* | `#08120E` | Fundo principal da aplicação |
| `--arena-bg-sec` (`bg-arena-bg-sec`) | `#FFFFFF` | `#0B1712` | Sidebar, drawers, popovers |
| `--arena-surface` (`bg-arena-surface`) | `#FFFFFF` | `#111F19` | Cartões, listas, inputs, modais |
| `--arena-surface-el` (`bg-arena-surface-el`) | `#F0F4FA` | `#1A2C24` | Superfícies aninhadas, chips neutros, hover, avatares |
| `--arena-border` (`border-arena-border`) | `#CBD4E3` *(subtil: `#E2E8F0`)* | `#2B4238` | Bordas de cartões, divisórias |
| `--arena-control` | `#66738C` | `#6F8B7E` | Bordas de inputs/selects (contraste ≥ 3:1) |
| `--arena-text` (`text-arena-text`) | `#04114A` (Midnight Navy) | `#F3F7F4` | Títulos, texto primário, KPIs |
| `--arena-text-sec` (`text-arena-text-sec`) | `#374151` | `#B9C9C0` | Subtítulos, descrições, corpo secundário |
| `--arena-text-muted` (`text-arena-text-muted`) | `#52617A` | `#8FA499` | Kickers uppercase, metadados, placeholders |
| **`--arena-primary`** (`bg-arena-primary`) | **`#06783B`** (Verde Arena) | **`#C6FF00`** (Lima Arena) | **CTAs principais, navegação ativa, marca** |
| `--arena-primary-foreground` (`text-arena-on-primary`) | `#FFFFFF` | `#08120E` | Texto sobre `bg-arena-primary` |
| `--arena-success` (`text-arena-success`) | `#087A48` | `#4ADE80` | Confirmado, pago, concluído |
| `--arena-warning` (`text-arena-warning`) | `#855400` | `#FBBF24` | Pendente, por validar, por verificar |
| `--arena-danger` (`text-arena-danger`) | `#B42318` | `#FF9393` | Falta, erro, ação destrutiva, recusado |
| `--arena-info` (`text-arena-info`) | `#075D8A` | `#7DD3FC` | Informativo, staff/cargo técnico |
| `--arena-highlight` (`text-arena-highlight`) | `#805B00` | `#FDE047` | Dono, campeão, troféus |
| `--arena-verified` (`text-arena-verified`) | `#087A48` | `#4ADE80` | Exclusivo para selo de atleta verificado |

### Regras de cor — Noite de Relvado (obrigatórias)

1. **Sempre por token.** Usar `bg-arena-*`, `text-arena-*`, `border-arena-*` ou `var(--arena-*)`. Não escrever hex em componentes ou CSS de página. As únicas exceções são os valores listados em «Superfícies Especiais» e as cores escolhidas pela própria equipa.
2. **Sem azul-marinho em superfícies.** `#04114A` só existe como cor de texto e título no tema claro. No tema escuro, fundos, cartões, sheets e backdrops são Noite de Relvado.
3. **Heróis e fotografia** usam `--arena-night` (`bg-arena-night`) nos dois temas, incluindo véus e gradientes (`color-mix(in srgb, var(--arena-night) N%, transparent)`).
4. **Um só verde de ação por tema:** `--arena-primary`. Nenhum ecrã define o seu. A lima `#C6FF00` no tema claro só aparece sobre Noite de Relvado.
5. **Seleção e navegação ativa:** `bg-arena-primary/10` ou `/12` com `text-arena-primary`. O mesmo estilo em toda a Arena.
6. **Estados** usam `success`, `warning`, `danger`, `info` e `highlight` conforme a tabela semântica, com fundo a `/10` para manter o contraste.
7. **Componentes partilhados não se redefinem por página** (`.arena-team-pick`, bottom nav, `.jb-card`, `.jb-check`). Se falta uma variante, acrescenta-se ao componente.
8. **Sem cores aleatórias** em avatares e emblemas.
9. **Verificar os dois temas** em telemóvel e desktop: texto ≥ 4,5:1, bordas de controlos e indicadores ≥ 3:1, texto sobre fotografia confirmado a olho.
10. **Fotografia da Arena** (`public/images/arena/`): futebol amador português à noite, em campo sintético de bairro, com mulheres e homens de várias idades. Equipa da casa de branco e verde-escuro, adversário e coletes em laranja `#E8642A`, bola branca com pentágonos verdes. Assunto à direita e lado esquerdo escuro para o texto. Uma imagem por mensagem (jogo, treino, outro, plantel, cobranças, perfil), sem marcas, letras, bancadas cheias nem relva em xadrez. As fotos em `public/images/website/` também servem o site público: não as substituir.

### Superfícies Especiais Aprovadas nos Mockups

| Padrão | Valores exatos | Onde usar |
|---|---|---|
| **Hero Noite de Relvado** | Fundo `--arena-night` (`bg-arena-night`, `#08120E`, igual nos dois temas), texto `#FFFFFF`, fotografia ou watermark SVG de campo `text-white/[0.08]`, badge destaque e CTA em lima `bg-[#C6FF00] text-arena-night` (CTA branco permitido sobre fotografia no claro) | Hero do Próximo Evento (`/arena`), Hero de Resumo (`/arena/staff`, `/arena/payments`, `/arena/squads`, `/arena/profile`) |
| **Convocatória (`C-v1`)** | `--arena-primary` (tabs ativas, toggle `Campo`/`Lista`, barra de vagas, CTA `Confirmar presença` / `Rever lembrete`), relvado `#5A9F58` com riscas sutis, filtro ativo e estado `Por confirmar` em lima suave `#F1F5BD` (texto `#3F4A0C`) | `/arena/events/[id]` (`CallupTicket`, `CallupRoster`, `AttendanceTicket`) |
| **Selo Dono vs Staff** | Dono: dourado `#F59E0B` (`bg-[#F59E0B] text-arena-night`) com coroa; Staff técnico: azul-celeste `#0EA5E9` / verde `#16A34A`; Pendente: âmbar `bg-amber-100 text-amber-800` (claro) / `bg-amber-500/20 text-amber-300` (escuro) | `/arena/staff`, `/arena/squads`, `ClubCard` |
| **Barra Setorial do Plantel** | `GR`: `#16A34A` · `DEF`: `#2563EB` · `MED`: `#F59E0B` · `AVA`: `#EF4444` | Bento `PLANTEL` em `/arena` |
| **Website / Landing Pública** | Tokens de `(website)/site.css` sob `.site[data-site-theme]`: claro (`--bg: #fbfbf7`) por omissão e escuro (`--bg: #08120e`). O tema é escolhido no cabeçalho e guardado no cookie `jogabola.site.appearance`, independente do tema da Arena | Homepage, roadmap, planos, contactos, lista de espera, Secretário e páginas legais (nunca misturar com `arena-*`) |

### Semântica Obrigatória de Cor

| Cor | Significa | Nunca usar para |
|---|---|---|
| `primary` | Ação principal, item ativo, marca | Decoração repetitiva |
| `success` | Confirmado, pago, em dia | Evento apenas agendado |
| `warning` | Pendente, por validar, por verificar | Banners decorativos |
| `danger` | Recusado, erro, ação destrutiva | Cor institucional de clube |
| `highlight` | Dono (coroa), campeão | Estados neutros |

---

## 3. Tipografia (`src/styles/fonts.ts` & `globals.css`)

### Famílias Oficiais na Arena

| Família | Variável CSS | Classe | Uso |
|---|---|---|---|
| **Barlow Condensed Bold (700)** | `--font-barlow-condensed` | `.jb-font-esports` · `.jb-title` · `font-display` | Títulos de ecrã (`STAFF`, `PLANTEL`, `EVENTOS`, `CONVOCATÓRIA`), títulos de Hero, KPIs grandes (`18`, `185 €`, `84`), números de camisola |
| **Manrope Variable (200–800)** | `--font-manrope` | Padrão do `body` (`font-sans`) | Todo o texto corrido, subtítulos, labels, botões, tabs, listas, formulários e dados tabulares (`tabular-nums`) |

*(A landing pública usa `Sora` e `Inter` — não aplicar na Arena.)*

### Escala Tipográfica Aprovada

| Nível | Família | Tamanho | Peso | Estilo / Notas |
|---|---|---|---|---|
| **Título de Ecrã** | Barlow Condensed | `28px` · `text-arena-heading` | 700 | Capitalização normal nos cabeçalhos, com `ScreenHeader` |
| **Título de Hero / KPI** | Barlow Condensed | `34px` · `text-arena-display` | 700–800 | KPIs com números tabulares |
| **Título de Cartão / Secção** | Manrope | `16px` · `text-arena-section` | 700 | Campos de formulário usam também este tamanho |
| **Corpo / Itens de Lista** | Manrope | `14px` · `text-arena-body` | 500–600 | Texto operacional e ações |
| **Subtítulos / Metadados** | Manrope | `12px` · `text-arena-meta` | 500–600 | `text-arena-text-sec` ou `text-arena-text-muted` |
| **Kickers / Etiquetas / Badges** | Manrope | `11px` · `text-arena-label` | 700–800 | Etiquetas curtas |

A escala vive em `src/styles/arena-scale.css`. O teste `src/lib/arena-scale.test.ts` verifica as classes e declarações de tamanho e raio na Arena.

---

## 4. Espaçamento, Formas, Acessibilidade e Microinterações

- **Grid base:** múltiplos de `4px` (`gap-2.5`, `gap-3`, `p-3`, `p-3.5`, `p-4`).
- **Raios (border-radius):**
  - Badges / chips de permissão: `rounded-arena-badge` (`6px`)
  - Botões / ações rápidas / inputs: `rounded-arena-control` (`12px`)
  - Cartões principais / Hero de noite / Bento: `rounded-arena-card` (`16px`)
  - Pills de filtro / contadores / avatares: `rounded-full`
- **Sombras:** subtis e funcionais (`shadow-2xs` / `shadow-sm` em cartões brancos; `shadow-md` no Hero de noite; sem neon glow no tema claro).
- **Alvos de toque e contraste:** mínimo `44×44px` em botões/links interativos móveis; contraste mínimo **WCAG AA** (`4,5:1` em texto, `3:1` em bordas e indicadores essenciais).
- **Microinterações** (tokens em `src/styles/motion.css`, gestos em `src/components/arena/motion/`):
  - O estado muda sempre primeiro; o movimento só o decora e nunca bloqueia uma ação. Com `prefers-reduced-motion` fica o estado e desaparece a deslocação.
  - Usar os tokens `--motion-touch` (`120ms`), `--motion-pass` (`260ms`), `--motion-enter` (`220ms`), `--motion-sheet` (`320ms`), `--motion-exit` (`200ms`), `--motion-goal` (`760ms`) e as curvas `--ease-field` e `--ease-land`. Não criar curvas ou animações de entrada por ecrã.
  - **Toque:** `.press` / `.btn-press` (`scale(0.97)`) em todo o elemento clicável. As ações primárias marcam o ponto tocado.
  - **Passe:** a seleção viaja entre opções. É automático em grupos que usem `aria-pressed`, `aria-current` ou `aria-selected` (`<FieldGestures />`).
  - **Linha de campo:** o contorno desenha-se ao focar; o erro abana uma vez (`Input`, `Textarea`, `SelectTrigger`).
  - **Presença:** a bola segue do botão para o lugar no campo (`kickBall`) e a resposta entra como carimbo (`.motion-stamp`).
  - **Marcador:** `<ScoreText>` roda só os algarismos que mudaram.
  - **Entrada em campo:** `.motion-enter` num bloco e `.motion-lineup` numa lista (`28ms` por item, até oito).
  - **Cartão:** sobe `2px` com o rato e a seta avança.
  - **Folha:** `<BottomSheet />` entra em `320ms`, arrasta-se pela pega ou pelo título e sai em `200ms`.
  - **Golo:** `<GoalNet />` ou `toast.goal`, só em conquistas (convocatória, equipa ou clube criados, pagamento validado).
  - **Apito:** o sino abana com avisos por ler e o ponto de não lida encolhe.
  - **Interruptor:** botão redondo e liso, sem aparência de bola; a caixa de seleção desenha o visto.

---

## 5. Navegação Canónica (Mobile & Desktop)

### Mobile — `<BottomNav />` (`src/components/arena/bottom-nav-items.ts`)
Exatamente **5 destinos operacionais**, com os ícones aprovados:
1. **Arena** (`/arena`) — `<ArenaIcon />` (estádio arquitetónico)
2. **Plantel** (`/arena/squads`) — `Shirt`
3. **Eventos** (`/arena/events`) — `Calendar`
4. **Cobranças** (`/arena/payments`) — `Wallet`
5. **Perfil** (`/arena/profile`) — `User`

- Notificações vivem no **sino da barra superior** (`MobileTopBar`), nunca na bottom nav.
- **Cronómetro** está temporariamente desativado em todos os pontos de entrada.

### Desktop — `<ArenaSidebar />` (`src/components/arena/sidebar-items.ts`)
Sidebar expandida por omissão, com nomes visíveis e preferência de recolha guardada. Os dois grupos têm separação visível.

- **Grupo 1:** `Clube` (`<ClubCrestIcon />`) · `Equipa` (`Shield`) · `Plantel` (`Users`) · `Eventos` (`CalendarDays`) · `Staff` (`ShieldCheck`, dono/staff) · `Cobranças` (`Wallet`)
- **Linha separadora (`<SidebarSeparator />`)**
- **Grupo 2:** `Definições` (`Settings`)

### Layout Desktop Dedicado
Desktop (`1280×800+`) **não** é mobile esticado: usa grelhas assimétricas (ex.: 12 colunas em `/arena` com Hero + Avisos à esquerda e Bento 2×2 à direita; 2 colunas em `/arena/events/[id]` com Bilhete à esquerda e Tabs à direita; grelhas multi-coluna em `/arena/squads` e `/arena/staff`).

---

## 6. Padrões de Componentes Aprovados

| Padrão | Ficheiro principal | Regra visual |
|---|---|---|
| **Hero Noite de Relvado** | `dashboard-matchday-hero.tsx`, `staff-list.tsx`, `payments-list-tab.tsx`, `club-overview.tsx` | `bg-arena-night`, fotografia ou watermark de campo SVG, badge lima `#C6FF00` (ou KPIs) |
| **Cabeçalho de equipa** | `team-switcher.tsx` (`.arena-team-pick`) | Um só estilo em toda a Arena; sobre fotografia muda apenas a cor. Não redefinir por página |
| **Emblema de equipa** | `team-badge.tsx` | Neutro (`bg-arena-surface-el`) enquanto não houver logótipo; nunca cor aleatória |
| **Bento 2×2 Panorâmico** | `dashboard-panorama-bento.tsx` | 4 cartões modulares iguais (`PLANTEL`, `COBRANÇAS`, `CLUBE`, `AGENDA DA SEMANA`), `p-3`, `rounded-2xl`, sem truncamentos a meio da palavra |
| **Bilhete de Convocatória** | `callup-ticket.tsx`, `callup-roster.tsx`, `attendance-ticket.tsx` | Recorte lateral de bilhete com capa ilustrada, ação em `--arena-primary`, filtro segmentado com ativo `#F1F5BD` |
| **Credencial / ClubCard** | `club-card.tsx`, `player-card.tsx` | Proporção retangular (`min-h-[248px]`), cores dinâmicas da equipa (`kitColor`/`accentColor`), OVR + posição + `<NationalityFlag />`, ícone de cargo na borda do avatar, ação de email no canto superior direito |
| **Avatares** | `avatar.tsx` (`JbAvatar`) | Fundo uniforme `bg-arena-surface-el text-arena-text border-arena-border` (ou `bg-arena-night` com anel branco dentro de heróis escuros). A foto de uma pessoa fica sempre dentro da moldura redonda (`object-cover`), também nos heróis; nunca como recorte retangular |
| **Foto no hero do Perfil** | `profile-header.tsx` (`Portrait`) | `JbAvatar` redondo com anel lima, `116–176px`; `56px` com o perfil em edição; sem foto, iniciais na mesma moldura |
| **Seletores** | `form-field.tsx` (`ArenaSelect`), `ui/select.tsx`, `language-selector.tsx` | Um só seletor em toda a app: menu próprio com a opção atual a negrito e visto à direita, seta que roda ao abrir e opções de 44px. Em formulários segue o raio dos inputs; isolado (filtro, idioma) é `rounded-full`. Não usar `<select>` nativo. |
| **Emails** | `emails/base/email-layout.tsx`, `emails/registry.ts` | Todos os emails usam `EmailLayout` (sempre claro, cabeçalho azul-noite com campo, logótipo e faixa lima) com `Paragraph`, `DetailCard`, `OtpBox`, `Notice` e `PrimaryButton`/`SecondaryButton`. Registar cada modelo novo em `registry.ts`. Não enviar HTML solto nem usar `Text` sem cor. Sem emojis no assunto ou no corpo |
| **Preferências e Gestão** | `bottom-sheet.tsx`, `profile-preferences-sheet.tsx`, `staff-member-sheet.tsx` | Ações secundárias e formulários de edição abrem em `<BottomSheet />` sem poluir a tela principal |

---

## 7. Catálogo de Mockups Aprovados (Referências de Calibração)

Todos os mockups abaixo foram gerados em **2K (9:16, Modo Claro, PT-PT, Nano Banana 3)** e aprovados pelo utilizador (com auditoria visual ≥ 97% nas telas auditadas):

| Ecrã / Rota | Versão aprovada | Padrão estrutural |
|---|---|---|
| **Arena (Dashboard)** `/arena` | `Arena Panorama A-v1` (*97%*) | Ações rápidas (3 pills) + Hero de noite + Bento 2×2 + Avisos e Atividade |
| **Eventos** `/arena/events` | `Eventos B-v2` | Toggle `Lista`/`Calendário` + Faixa semanal 7 dias + Timeline editorial |
| **Detalhe da Convocatória** `/arena/events/[id]` | `Detalhe C-v1` | Bilhete recortado + Tabs (`#06783B`) + Campo (`#5A9F58`) / Lista segmentada (`#F1F5BD`) |
| **Plantel** `/arena/squads` | `Plantel B-v2` | Hero resumo de noite + filtros posição + toggle `Lista`/`Cartões` por setor tático |
| **Card do Atleta** (`ClubCard`) | `Card B-v2` (*98%*) | Cartão retangular estilo credencial com cores da equipa, bandeira e selos na borda do avatar |
| **Cobranças** `/arena/payments` | `Cobranças A-v1` | Resumo de noite + separação `Por validar` / `Pendentes e Pagos` + ícones SVG unificados |
| **Perfil** `/arena/profile` | `Perfil B-v1` | Identidade horizontal + Hero credencial pública + sheet `Preferências e conta` ⚙️ |
| **Perfil da Equipa** `/arena/team` | `Equipa A-v1` | Identidade do clube + Página Pública + 3 sheets dedicadas (Editar, Descoberta, Definições) |
| **Staff** `/arena/staff` | `Staff A-v1` (*97%*) | Hero de noite (KPIs + Dono com coroa) + cartões com chips de permissão com ícone |

---

## 8. Prompt Base Reutilizável para Novos Mockups (colar ao trocar de modelo)

> *"High-craft mobile app UI screen design (390×844, 9:16, no phone frame, edge-to-edge) for JogaBola Arena. Language: 100% European Portuguese (PT-PT), currency right-aligned (e.g. `185 €`). Theme: Light Mode Arena Design System — light cool gray canvas (`#F5F7FA`), crisp pure white `rounded-2xl` cards (`#FFFFFF`) with subtle `1px` borders (`#E2E8F0`), Deep Midnight Navy (`#04114A`) for headings only, featured hero cards on night-pitch near-black green (`#08120E`, with pitch photo or subtle diagonal pitch-line SVG watermark), Arena Green (`#06783B`) for active accents and CTAs, subtle lime highlight (`#C6FF00` on dark hero, `#F1F5BD` on soft light active chips), gold (`#F59E0B`) only for Owner crown. Typography: Barlow Condensed Bold uppercase for screen titles and big KPI numbers, Manrope for body, labels, and tabular data. Uniform neutral avatars (no random rainbow colors), minimal stroke-based icons, zero emojis. Bottom nav with 5 items: `Arena` (architectural stadium icon), `Plantel` (shirt), `Eventos` (calendar), `Cobranças` (wallet), `Perfil` (user)."*

---

## 9. Checklist Obrigatório de Revisão de UI

Antes de entregar qualquer alteração de interface ou mockup:
- [ ] Usa **exclusivamente** `Barlow Condensed Bold` + `Manrope` na Arena (zero `Exo 2`/`Inter`).
- [ ] Usa tokens `arena-*` e suporta **Modo Claro e Modo Escuro** com contraste WCAG AA.
- [ ] Usa `<Logo />` na variante correta (`default` em claro, `white` em escuro/noite) e os ícones exclusivos (`<ArenaIcon />`, `<ClubCrestIcon />`, `<PaymentMethodIcon />`).
- [ ] Zero texto hardcoded — todas as chaves em paridade nos 4 locales (`pt`, `en`, `es`, `fr`) e copy em PT-PT.
- [ ] Zero overflow horizontal em `390×844` e layout desktop dedicado em `1280×800`.
- [ ] `.press` em clicáveis, alvos ≥ 44px, estados vazio/erro/carregamento tratados e `biome check` + `tsc --noEmit` limpos.
