# Rubrica de UI 9,5 e notas por ecrã

Revisão de 24-12-2026 (duas passagens). Notas são **julgamento do revisor** apoiado em medições:
- **Varrimento automático** (Chrome + Playwright, servidor de desenvolvimento): 43 rotas × 375/768/1280px × tema claro/escuro (258 carregamentos, 2 passagens), a medir overflow horizontal, alvos < 36px, texto < 11px, controlos sem nome, `h1`, CLS, long tasks e erros de consola. Capturas revistas por amostragem (grelhas lado a lado), não ecrã a ecrã.
- **Fluidez**: 7 navegações cliente + scroll em `/arena/*` a 375px com toque, sem limitação e com CPU 4× mais lento, a registar o tempo de cada frame.
- **Leitura de código** para o que o varrimento não vê (estados, i18n, tokens).
Não foi usado Lighthouse. As rotas dinâmicas sem dados locais (`/arena/payments/[id]`, `transfer/*`) não entraram na 2.ª passagem.

## Estado atual: revisão sobre a develop + PR 69 (26-12-2026)

As notas das secções seguintes foram dadas **antes** da fusão com a `develop`. A fusão (67 ficheiros em conflito) fez prevalecer o desenho novo da `develop`; por isso as notas abaixo **não se aplicam sem reverificação** aos ecrãs redesenhados. Estado real:

**Reaplicado e medido sobre o desenho novo**
- Simulador: zoom 100–300% (+/−, repor, pinça, arrastar, duplo toque, sem transição com `prefers-reduced-motion`), áreas de toque limitadas ao vizinho mais próximo (0 seleções erradas em 264 toques a 100% e 0 a 250% em 2D e 3D a 375px) e canvas 3D re-renderizado com mais resolução quando o zoom assenta.
- Notificações: em `lg` coluna de filtros à esquerda; badges com a contagem em cada filtro (também em mobile).
- Staff: em `lg` resumo fixo à esquerda e equipa técnica à direita.
- Plantel: chips de posição numa só linha com badge de contagem real e `aria-label` com posição e número; cabem a 375px e deslizam abaixo disso.
- Início: o resumo de atividade já não mostra os `**` do texto das notificações.

**Já resolvido pela própria develop (confirmado em captura)**
- Eventos (lista e calendário) com duas colunas em desktop; CLS das definições do clube (painel de ciclo de vida só monta depois dos catálogos); estatísticas do clube sem partir palavras.

**Não reaplicado**
- Autoavaliação: a `develop` redesenhou-a com CSS próprio (`pf-*`); o painel lateral com a avaliação ao vivo não foi portado. Continua um assistente centrado de uma coluna.
- Rankings e Histórico continuam com dados de demonstração (decisão do Paulo pendente).

**Ajustado na junção com os PR 71, 72 e 73 (02-01-2027)**
- Seletores e escolha de idioma: prevalece o componente do PR 72 (`ArenaSelect`); a janela de opções da revisão não foi mantida.
- Chave de acesso: prevalece a política do PR 71 (até três sugestões, com opção de recusar); a regra "uma só vez, após o 1.º evento" não está ativa.
- Página pública da equipa: prevalecem os temas do PR 73.
- Repostos: tamanho `text-2xs` e ecrã de evento não encontrado, perdidos numa junção anterior.

**Por medir/rever**
- Fps do 3D com zoom: nesta máquina o Chrome ficou limitado a 30 fps em qualquer página, por isso não há prova de 60 fps; a pinça só foi testada com toques simulados.
- O varrimento completo de 43 rotas e as notas por ecrã abaixo não foram repetidos sobre a develop; só Plantel, Eventos, Início, Cobranças, Notificações e Staff (375/768/1280, claro e escuro, sem overflow nem erros de consola; CLS de `/arena` a 375px 0,08).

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
| `/arena/calendar` (→ events, vista calendário) | 8,5 / 8,5 / 8,5 | 9,5 / 9,5 / 9,5 | Em `lg` grelha do mês à esquerda e lista dos eventos do mês à direita (dados que a vista já tinha). |
| `/arena/events/[id]` | 8,5 / 8,5 / 8,5 | 9,5 / 9,5 / 9,5 | Erro de hidratação no bilhete (nome da equipa vinha de cache cliente) corrigido: nome resolvido no servidor, CLS 0,26 → 0,00 em carga repetida (0,04 na 1.ª carga). Estado "não encontrado" com ícone, texto e botão. Revisto com evento real em 375/768/1280, claro e escuro. |
| `/arena/squads` | 8,5 / 8,5 / 9,0 | 9,5 / 9,5 / 9,0 | Alvo 44px; fluidez medida. |
| `/arena/squads/player/[id]` (+ chat) | 8,5 / 8,5 / 8,5 | 9,5 / 9,0 / 9,5 | Migalhas e voltar com área de 44px sem cortar. Chat: página mostra "Em breve" (sem Ably ativo), só avaliei o aspeto. |
| `/arena/payments` (+ `[id]`) | 8,5 / 8,5 / 8,5 | 9,5 / 9,5 / 9,5 | Testado com 4 pagamentos locais (apagados no fim). Corrigido: ação de editar caía para baixo do título em 375px; barra de risco alargava a página 2px. |
| `/arena/profile` | 8,5 / 8,5 / 7,5 | 9,5 / 9,5 / 9,5 | 2 colunas em `lg`; fluidez medida. |
| `/arena/profile/public`, `/self-assessment` | 8,5 / 8,5 / 8,5 | 9,5 / 9,0 / 9,0 | Barra de guardar fixa; interruptores com área 44px e contorno 3:1 no tema claro. |
| `/arena/rankings`, `/arena/historical` | 8,0 / 8,5 / 7,0 | 9,0 / 9,0 / 9,0 | Largura limitada, `loading.tsx`. Dados de demonstração. |
| `/arena/notifications` | 8,0 / 8,0 / 8,5 | 9,5 / 9,5 / 9,5 | Em `lg` coluna de filtros com contagens (calculadas das notificações carregadas) ao lado da lista. |
| `/arena/team` | 8,5 / 8,5 / 8,5 | 9,5 / 9,5 / 9,5 | Em `lg` duas colunas (identidade e página pública / gestão da equipa). |
| `/arena/team/public` (editor) | 8,5 / 8,5 / 8,5 | 9,0 / 9,0 / 9,0 | Etiquetas 11px, botões de ordenar 44px, `h1` único. Alguns controlos do editor a 18px (caixas de seleção dentro de etiqueta de 44px). |
| `/arena/staff` | 8,5 / 8,5 / 8,5 | 9,5 / 9,5 / 9,5 | Em `lg` resumo (dono e indicadores) fixo à esquerda e equipa técnica à direita. |
| `/arena/club`, `/arena/club/[id]` e subpáginas | 8,5 / 8,5 / 8,5 | 9,5 / 9,0 / 9,0 | Barra de ações fixa; select de adversário já não colapsa; rótulos das estatísticas já não partem a palavra (em `lg` empilham no painel lateral). CLS das definições 0,09 → 0,01 (painel de ciclo de vida só monta depois dos catálogos). Calendário e definições já tinham duas colunas. |
| `/arena/simulator` | 8,5 / 8,5 / 8,5 | 9,5 / 9,5 / 9,5 | **Zoom** 100–300% (+/−, reset, pinça, arrastar, duplo toque), `prefers-reduced-motion` sem transição.  Área de toque por vizinho mais próximo: 0 seleções erradas em 264 toques no 11v11 a 375px. 3D medido com GPU real (Metal): 60 fps nas 3 vistas; CPU 4× mais lento: 49–55 fps. |
| `/arena/profile/self-assessment` | 8,5 / 8,5 / 8,5 | 9,5 / 9,5 / 9,5 | Em `lg` painel com avaliação geral e atributos preenchidos, atualizado ao vivo, ao lado do assistente. |
| `/onboarding` | 8,5 / 8,5 / 8,0 | 9,5 / 9,0 / 9,0 | Menu já não sobrepõe a barra. |
| `/transfer/[token]`, `/club-transfer/[token]` | 9,0 / 8,5 / 9,0 | 9,5 / 9,5 / 9,5 | Revistos com token válido (dados locais apagados): sem overflow nem erros, botões de 44px, claro e escuro. |
| `/event/[id]` (atleta) e `/event/[id]/payment/result/[id]` | 8,5 / 8,5 / 8,5 | 9,5 / 9,5 / 9,5 | Hidratação do logótipo corrigida, CLS 0,24 → 0,01. Resultado de pagamento (pendente e pago) revisto em todos os tamanhos. |
| `/` (landing) e páginas do site | 9,0 / 8,5 / 9,0 | 9,5 / 9,0 / 9,0 | Hidratação corrigida (sessão). Tema escuro não se aplica ao site. |
| `/waitlist`, `/contact`, `/pricing`, `/roadmap`, `/ai` | 8,5 / 8,5 / 9,0 | 9,0 / 9,0 / 9,0 | `/ai` sem erro de hidratação nem "script tag". |
| `/teams/[slug]` | 7,5 / 8,0 / 8,5 | 9,0 / 8,5 / 9,0 | Estado "a preparar" quando não há conteúdo. |
| `/players/[handle]` | 9,0 / 8,5 / 9,0 | 9,5 / 8,5 / 9,0 | Chip de nacionalidade só se existir. |
| `/timer` e subpáginas | 8,5 / 8,5 / 8,5 | 9,5 / 9,5 / 9,5 | Hub em 2 colunas em `lg` (ações à esquerda fixas, jogos recentes em grelha). 60 fps, CLS 0 em hub e jogo. Botão "Novo jogo" volta a 100% de largura em telemóvel (regressão apanhada na revisão das capturas). |
| `design-system` | 8,0 / 8,0 / 8,0 | 9,5 / 9,5 / 9,5 | Alvos 44px, um só `h1` (bilhete aceita `titleLevel`), rótulos de cor a 11px. |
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

### Simulador: alvos de toque
Desenho de 32px com área de toque até 44px (raio máximo 22px). Em 11v11 a 375px há 39 pares a menos de 44px (mínimo 11px). Cada token limita a área circular a metade da distância ao vizinho mais próximo (recalculada a cada 150ms durante a reprodução). Medido com `sim.mjs`: 264 toques a 90% do raio de cada token em 22 tokens, 0 errados e 0 falhados; só 2 de 22 tokens mantêm 44px completos a 375px (os outros ficam entre 11px e 43px de diâmetro onde há sobreposição). A 1280px, 15 de 22 mantêm 44px. Não medi 7v7.

### Medições desta fase (GPU real e animações)
- **3D** (Chrome com ANGLE/Metal, Apple M1 Pro): 60 fps, p95 17ms, 0 de 479 frames acima de 33ms nas vistas 3D, aérea e 2D, a 375px e a 1280px. Com CPU 4× mais lento (375px): 3D 49 fps (9/387 frames > 33ms), aérea 55 fps, 2D 52 fps (24/414). Sem tarefas longas no modo normal.
- **Site, timer e arena** (375px, rolagem completa): p95 17ms, CLS 0, 0 frames acima de 33ms em `/`, `/pricing`, `/ai`, `/roadmap`, `/timer`, `/timer/match/19`, `/arena`, também com CPU 4×. Animações infinitas só em `/ai` (`pulse`) e `/roadmap` (`ping`); com `prefers-reduced-motion` ficam a 0.
- Limite: medi num Mac, não num telemóvel Android de gama baixa. O CPU 4× aproxima, não substitui.

### Rankings e Histórico
Os dados vêm de `_fixtures/rankings-mock.ts` e `historical-mock.ts`, fixos e iguais para toda a gente. Qualquer utilizador, mesmo sem equipa ou jogos, vê estas tabelas e o aviso permanente "Dados de demonstração — os teus resultados reais vão aparecer aqui em breve" (`demoNotice`). Ou seja, vê dados de demonstração com aviso, não sem aviso. Para dados reais seria preciso: agregar resultados por equipa e competição (modelo de jogo/golos/marcadores, hoje só há `match_sessions`), classificações por época, uma Server Action com permissões por equipa, estado vazio real para equipas sem jogos e remover o aviso quando houver dados.

## O que não chegou a 9,5 e porquê
- **Tema claro, bordas de cartões**: 1,49:1 (decisão do Paulo: manter nos cartões; controlos de formulário ficam a 3:1).
- **Rankings e Histórico**: dados de demonstração com aviso permanente (decisão: não mexer). Não conta como 9,5 de usabilidade até haver dados reais.
- **Densidade em desktop**: calendário, lista de eventos, notificações, staff, autoavaliação, plantel e clube já usam painéis ou várias colunas (lista de eventos: destaque à esquerda e restantes à direita; plantel: filtros à esquerda e setores a 2 colunas em ≥1280px; ficha do jogador com dados alinhados ao topo ao lado do cartão). Páginas fora destas rondas não foram revistas. As notificações e o staff, quando vazios (como localmente), mostram painel quase vazio: o ganho só se vê com dados.
- **Simulador 11v11 a 375px**: com zoom a 250% mantêm-se 0 seleções erradas e 8 de 8 tokens visíveis têm 44px; sem zoom só 2 de 22. Depois de o zoom assentar (150 ms) o canvas 3D volta a renderizar com mais resolução (até 3× o ecrã; 554→951 px de largura a 375px): linhas e tokens ficam nítidos a 300%. A 300% em ecrã com densidade 2 continua abaixo do nativo (limite 3× para proteger a GPU). Fps: o Chrome desta máquina estava limitado a 30 fps em qualquer página (uma página em branco também dá 30), por isso os 60 fps anteriores não se repetem; relativamente, os frames perdidos nos 6 s medidos foram 6–16 a 100% e ~33 a 200–300% (de 178), ou seja, o zoom tem custo mensurável. Por medir de novo noutra máquina. Pinça testada com eventos de toque simulados (CDP), não num telemóvel real.
- **Chat com atleta**: mostra "Em breve"; sem Ably ativo local só avaliei o aspeto, não o fluxo em tempo real.
- **Medições em Mac**: fluidez medida em Chrome desktop com CPU 4× reduzido, não em dispositivo real.
- **Capturas**: vi as 246 do varrimento final (41 rotas × 3 larguras × 2 temas) em grelhas por rota, mais capturas individuais dos ecrãs corrigidos. Em tamanho de grelha não se distinguem diferenças de 1–2px; para isso usei as métricas.
- **CLS na primeira carga** de `/arena/events/[id]` 0,04 (abaixo do limite de 0,1, não zero).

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

## Decisões do Paulo (tomadas) e o que mudou
1. Tema claro: manter bordas de cartões; controlos de formulário a 3:1 → feito (interruptores e contornos de campos).
2. Simulador 11v11 em telemóvel: limitar a área de toque nas zonas densas → feito (vizinho mais próximo).
3. Rankings e Histórico: manter com aviso, não tocar → mantido.
4. Passkey: sugerir só depois de uma ação concluída, uma vez, nunca insistir após recusa → feito (após criar o 1.º evento; guarda a recusa).
5. Migalhas e voltar: área de 44px sem mudar o desenho → feito.
6. Billing: 8 alterações propostas acima, para o thread dos pagamentos (não alterei a branch).
