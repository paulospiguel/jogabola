# Continuidade UI/UX — decisões, mockups e próximos passos

Este documento permite retomar o trabalho de produto e UI/UX do JogaBola noutro computador. Regista decisões aprovadas e o estado observado no repositório; não substitui a revisão do código vivo antes de executar novas alterações.

## Estado para retoma

- Branch: `feat/english-routes-player-credential`
- Commit de base: `1a4fa8bea9b598ad6ce7f09eea3431f2df0868e6` (`feat: standardize routes and add player credential`)
- A branch contém a normalização das rotas públicas para inglês, a credencial do jogador e o trabalho visual descrito abaixo.
- Skill de aprovação visual: [create-tela-mockup](../../../.agents/skills/create-tela-mockup/SKILL.md).
- Decisões visuais de referência: [DESIGN.md](../../../.agents/context/DESIGN.md) e [guia de capturas](../../qa/sistema-visual/README.md).

Para continuar noutro computador, obter esta branch e instalar as dependências conforme o README do projeto:

```sh
git clone https://github.com/paulospiguel/jogabola.git
cd jogabola
git fetch origin
git switch feat/english-routes-player-credential
git pull
pnpm install
```

Executar os serviços locais indicados pelo README/AGENTS.md. A galeria visual está em `/design-system`; a demonstração do cartão está em `/design-system/player-card`. Para validar um fluxo autenticado, usar dados de teste locais e gerar um código OTP novo; não guardar códigos nem credenciais neste documento.

## Decisões e fases

### Fase 1 — fundação visual e consistência

**Direção aprovada:** identidade premium, autoral, simétrica e consistente, com uma linguagem visual própria do JogaBola. A agenda, a convocatória em formato de bilhete e os temas claro/escuro são as referências de UI existentes. A direção do bilhete usa uma aparência de ticket; a convocatória deve tornar o estado e a ação de aprovação fáceis de reconhecer.

**Artefactos:**

| Ecrã | Mockup aprovado | Implementação capturada |
| --- | --- | --- |
| Agenda | [agenda-aprovada.png](../../qa/sistema-visual/agenda-aprovada.png) | [agenda.png](../../qa/sistema-visual/agenda.png) |
| Bilhete/convocatória | [bilhete-aprovado.png](../../qa/sistema-visual/bilhete-aprovado.png) | [bilhete.png](../../qa/sistema-visual/bilhete.png) |
| Credencial do jogador | [cartao-aprovado.png](../../qa/sistema-visual/cartao-aprovado.png) | [cartao.png](../../qa/sistema-visual/cartao.png) |

As imagens aprovadas e as capturas têm 1536 × 1024 px. As capturas e diferenças conhecidas estão descritas em [docs/qa/sistema-visual](../../qa/sistema-visual/README.md). A galeria `/design-system` apresenta componentes nos temas claro e escuro.

### Fase 2 — credencial/cartão do jogador

**Decisão visual:** o utilizador preferiu a proposta B e aprovou a versão final. O conceito combina cartão de coleção e credencial de clube; apresenta frente e verso, exemplos compactos e uma aplicação no campo. A referência aprovada é `cartao-aprovado.png`.

**Implementado nesta branch:** cartão público, detalhe privado, cartão compacto, representação no campo e página de demonstração. O detalhe técnico está na própria branch, incluindo `src/components/arena/player-credential.tsx`, `src/components/arena/compact-player.tsx`, `src/components/arena/pitch-marker.tsx` e `src/app/design-system/player-card/page.tsx`.

**Limites já identificados:** alguns valores estatísticos indisponíveis aparecem como travessão; o emblema genérico é usado sem logótipo; avatares e recortes ainda diferem do mockup. As capturas/limites estão anotados no guia visual. Não apresentar valores fictícios como dados reais.

### Fase 3 — revisão de UI/UX e fluxo ponta a ponta

Continuar a auditoria em todas as jornadas, com prioridades orientadas ao produto. Para cada fluxo, registar rota inglesa, perfil/estado inicial, ação principal, resultado, erros e estados vazios/carregamento. Rever texto, hierarquia, alinhamento, tipografia, cores, tema, botões/campos, ícones, imagens/ilustrações, acessibilidade e comportamento em telemóvel/desktop.

Pontos já cobertos por planos e evidências: [plano Arena e temas](2026-12-14-arena-usabilidade-e-temas.md), [plano Homepage](2026-12-14-homepage.md), [auditoria UI/UX da Arena](../../qa/arena-ui-ux.md) e a [página de referência visual](../../qa/sistema-visual/README.md). Revalidar cada proposta contra a aplicação atual antes de a marcar como concluída.

Para um ecrã que necessite redesenho, executar a skill `create-tela-mockup` inteira: entrevista numa única ronda, duas propostas verdadeiramente divergentes, pausa para escolha, mockup final aprovado, implementação, captura do mesmo tamanho e comparação. Não saltar a aprovação explícita do mockup final.

### Fase 4 — validação e entrega das interfaces

Validar cada fluxo em tema claro e escuro, tamanhos relevantes e estados de carregamento/vazio/erro/sucesso. Conferir consistência das rotas em inglês, conteúdo traduzido e permissões. Guardar mockup aprovado e captura final lado a lado, apontando diferenças residuais e verificações ainda por fazer.

### Fase 5 — pagamentos e subscrições · última implementação

**Direção definida** — entidade portuguesa, lançamento em Portugal, depois restante Europa e Brasil. Subscrição por cartão com cobertura global das equipas do titular dentro dos limites contratados. Nas cobranças das equipas, oferecer todos os meios elegíveis por mercado e destinatário. O [ADR 0011](../../adr/0011-subscription-billing.md) propõe Stripe Billing para piloto e substitui a comparação preliminar abaixo.

**Após a entrega das interfaces** — validar faturação portuguesa, condições comerciais e renovação por cartão em ambiente de teste. Em separado, confirmar a elegibilidade dos destinatários e das operações dentro da aplicação antes de ativar pagamentos integrados.

## Próximas ações recomendadas

1. Fase 3 em curso. O [registo da V5](../../qa/convocatorias-v5.md) documenta a combinação aprovada para as convocatórias. Os três casos pendentes passaram a validação local em Chromium e PostgreSQL. Falta observar a entrega através de uma ligação real ao Ably num ambiente de teste configurado.
2. Comparar duas propostas, aprovar o mockup final e implementar o ecrã escolhido.
3. Validar o percurso e repetir para as restantes interfaces. Concluir a fase 4 antes de iniciar os pagamentos.

## Retoma local · 18 de dezembro · 4919b0fe

Revisão parcial da fase 3 em Docker Compose, com a alteração local do seletor de jogador. As fases 1 e 2 mantêm as referências aprovadas. Foram revistas as três comparações do guia visual e abertas as duas galerias locais. A galeria usa dados de demonstração e não comprova a persistência de respostas.

| Percurso e estado inicial | Ação e resultado observado | Por validar |
| --- | --- | --- |
| `/arena/squads/player/[id]` · dono, sem histórico | Cartão → 3D → Cartão. O estado selecionado muda, surgem os controlos de personalização e rotação e volta a aparecer «Virar cartão». A data mostra «Dec» em português. | Carregamento e falha do modelo, teclado, ambos os temas e tamanhos. |
| `/arena/events` · dono, equipa sem eventos | Durante o carregamento surge a instrução para consultar o calendário. Depois aparecem «Criar» e «Criar evento», «Sem eventos» e «Sem mais eventos agendados» em simultâneo. «Criar evento» abre o passo 1 de 4 num toque. | Distinguir carregamento de ausência de eventos. Verificar a vista do atleta sem permissões de gestão. |
| `/arena/events` · criação | A capa opcional precede a escolha do tipo e o título. «Continuar» começa desativado. Nenhum convite enviado. | Confirmar o rascunho ao voltar, a recuperação de falhas e o resultado após envio numa equipa sintética. |
| `/event/[id]` e `/arena/events/[id]` · atleta e responsável | A equipa não tinha uma convocatória disponível. Os critérios A e B do piloto continuam em aberto. | Medir resposta em até dois toques, recarregar e verificar persistência, cancelar com confirmação, testar convite expirado e filtro «Sem resposta» sem ausências declaradas. |

### Criação de convocatória · atualização após a auditoria

[B-v1 aprovada](../../qa/sistema-visual/convocatoria-b-v1.jpg), 1530 × 2720 px. O bilhete editável substitui os quatro passos descritos na observação inicial. A capa vem de uma ilustração independente. A escolha de atletas é explícita. A revisão identifica os destinatários pelo nome antes de criar.

No navegador local em PT-PT e tema claro, verificámos o treino preenchido a 396 × 704, o cancelamento e a gravação da seleção, as opções avançadas, a revisão e o regresso com Enter. Verificámos também a largura a 360 e 1280 px. A capa, os tipos de letra e as alturas dos controlos diferem da imagem. Faltam a captura comparativa em resolução integral, o tema escuro, a troca de capa, falhas de rede e a submissão real numa equipa sintética.

### Detalhe da convocatória · atualização após a auditoria

[C-v1 aprovada](../../qa/sistema-visual/detalhe-c-v1.jpg), 2048 × 2048 px. O seletor alterna entre o campo de B e a lista de A. Cada vista móvel corresponde a 390 × 780 px CSS. A Arena usa duas colunas em computador. O convite mantém o percurso anterior nos eventos pagos. «Rever lembrete» permite copiar a mensagem sem os nomes dos destinatários e sem envio automático.

Em Docker local, com uma convocatória temporária entretanto removida, foram verificadas a confirmação e a ausência após recarregar, a manutenção e o cancelamento da vaga, a entrada e saída da lista de espera, os três pendentes separados das duas ausências e a revisão do lembrete. O cancelamento passou a verificar a equipa dentro da mesma transação para evitar bloquear a única ligação ao Postgres.

Revistos os temas claro e escuro, larguras de 360, 390 e 1280 px e a navegação com Enter e Escape. A navegação global, as ações de gestão, a capa e os avatares diferem do mockup. Falta a comparação por sobreposição em 2K. A subscrição do canal Ably falhou localmente.

### Fecho dos três casos pendentes · 18 de dezembro

- **Convite expirado:** `confirmUserAttendance`, `requestGuestOTP` e `verifyGuestOTP` rejeitavam apenas eventos cancelados, por isso era possível confirmar presença num evento já terminado. Passam a devolver `EVENT_ENDED` quando `endsAt` (ou `startsAt`, sem `endsAt`) já passou (`src/lib/event-time.ts`, com testes). A mensagem `errors.eventEnded` existe em pt/en/es/fr e aparece nas vistas do atleta e da Arena. Recusar a presença («Não posso») continua permitido.
- **Organizador fora do plantel:** `canParticipateInChat` aceita o dono e o staff com `events.manage` sem exigir presença confirmada (teste existente), e a página da Arena autoriza pela visibilidade da equipa, não pelo plantel. Na página pública `/event/[id]` o chat continua limitado a presenças confirmadas; o organizador usa a Arena.
- **Validação local de 22 de dezembro** — Em Chromium, o convite expirado mantém a resposta anterior e permite recusar uma convocatória pendente. Se terminar com a página aberta, a tentativa de confirmar recebe o aviso de encerramento. O dono e o treinador autorizado, ambos fora do plantel, abriram o chat na Arena. Verificaram-se o histórico, as falhas de leitura e envio, a recuperação sem notificação e a revogação de acesso. A subscrição e a reconexão do Ably foram simuladas em testes. Ver [evidência e limites da validação](../../qa/convocatorias-v5.md#convites-terminados-e-chat).

### Lista de eventos (`/arena/events`) · B-v2 aprovada · 18 de dezembro

- **Mockup final aprovado:** `B-v2` (Nano Banana 3, 2K, 9:16, tema claro, janela de referência `390×844` CSS, [original no Google AI Studio](https://aistudio.google.com/prompts/1FycBZjCNMVCN1aWAcjvAHKZUz9eXe1X4)).
- **Implementado:** cabeçalho com título `EVENTOS`, alternância em pill `Lista` / `Calendário` e botão único `+ Criar` (oculto no estado vazio para evitar duplicação com o CTA central); faixa semanal interativa de 7 dias (`EventsWeekStrip` com destaque de «Hoje» e filtro por dia); linha temporal vertical (`EventsTimeline`) com cartão editorial Midnight + branco no próximo evento, barra de confirmados, pill âmbar WCAG AA `por confirmar` e CTA `Gerir convocatória` (`Ver convocatória` sem permissões de gestão); cartões compactos nos eventos seguintes e secção recolhível `Ver passados (N)`.
- **Verificado:** `next typegen && tsc --noEmit` (0 erros), `biome check` (0 erros), `vitest` em `events-view.test.ts` (13/13 testes, incluindo `buildWeekStripDays` e `parseParticipantProgress`), paridade nas 4 línguas (`pt`, `en`, `es`, `fr`). No navegador local (`http://localhost:3000/arena/events`), validados o estado vazio e o estado populado (com eventos temporários `Treino de Quinta` e `Jogo Amigável`) nos temas claro e escuro a `390×844` e `1280×800`, alternância `Lista` ↔ `Calendário`, filtro da faixa semanal (`Dom 20` e dia vazio com `Mostrar todos`), navegação de `Gerir convocatória` para `/arena/events/17`, foco por teclado (`Tab`/`Enter`) e 0 erros de consola/rede.
- **Por validar:** sobreposição em resolução integral 2K com o `.jpg` original de `B-v2`, pill âmbar `por confirmar` e avatares com respostas pendentes/confirmadas no plantel, expansão de `Ver passados (N)` com histórico e vista do atleta sem permissões de gestão.

### Plantel (`/arena/squads`) · B-v2 aprovada · 18 de dezembro

- **Mockup final aprovado:** `Plantel B-v2` (Nano Banana 3, 2K, 9:16, tema claro, janela de referência `390×844` CSS, [original no Google AI Studio](https://aistudio.google.com/prompts/1ZbU30zimLwcygHV6ylxN0Vut_IDSHbwm)).
- **Implementado:** cabeçalho `PLANTEL` com botão único `+ Adicionar` (contorno verde, oculto no estado vazio); bloco editorial Midnight `#04114A` com resumo (`X atletas · Y verificados · Z por verificar`), atalho `Staff →` e pesquisa integrada; filtros por posição (`Todos`, `GR`, `DEF`, `MED`, `AV`) + alternador compacto `Lista` (por defeito) / `Cartões`; agrupamento tático por setor (`GUARDA-REDES`, `DEFESAS`, `MÉDIOS`, `AVANÇADOS`, `SEM POSIÇÃO`) via `groupPlayersBySector` e linhas compactas com número de camisola, avatar com selo verificado, etiqueta única de cargo/pendente (`Por verificar` em pill âmbar WCAG AA), ação de email e seta para a credencial.
- **Verificado:** `tsc --noEmit` (0 erros), `biome check` (0 erros), `vitest` em `squad-sectors.test.ts` (2/2 testes), paridade nas 4 línguas (`pt`, `en`, `es`, `fr`). No navegador local (`http://localhost:3000/arena/squads`), validados os temas claro e escuro a `390×844` e `1280×800`, pesquisa com estado vazio + `Limpar filtros`, filtro por posição, alternância `Lista` ↔ `Cartões`, navegação por teclado (`Tab`/`Enter`) e correção do recorte de `6px` na pill `AV` a `390px`.
- **Por validar:** sobreposição em resolução integral 2K com o `.jpg` original de `Plantel B-v2` num plantel com múltiplos atletas distribuídos pelos 4 setores táticos e estados `Por verificar`.

### Equipa / Dashboard (`/arena`) · Arena Panorama A-v1 aprovada · 18 de dezembro

- **Mockup final aprovado:** `Arena Panorama A-v1` (*Cockpit Bento Tático*, Nano Banana 3, 2K, 9:16, tema claro, janela de referência `390×844` CSS, [original no Google AI Studio](https://aistudio.google.com/prompts/1rnvGahn4g-Ta7soQHxES6IGAiyHnOc5N)).
- **Implementado:** faixa compacta de 3 ações rápidas (`Evento`, `Atleta`, `Cronómetro`); Hero escuro Midnight `#04114A` com watermark tático de linhas de campo, badge lima `PRÓXIMO EVENTO`, barra de progresso inline com `{confirmed} / {capacity} confirmados`, avatares uniformes e CTA verde `Abrir convocatória →`; grelha panorâmica Bento 2×2 com dados reais (`PLANTEL` com ativos, verificados/por verificar e barra setorial `GR · DEF · MED · AVA`; `COBRANÇAS` em formato PT-PT `0 € recebido` / `0 € pendente` + badge `por validar` / `Em dia`; `CLUBE` com nome completo, época ativa e equipas; `AGENDA DA SEMANA` com os 2 próximos eventos secundários); cartão `AVISOS E ATIVIDADE` com o último aviso do evento ativo e linhas de atividade/atenção reais; e adaptação desktop de 12 colunas (`lg:grid-cols-12`).
- **Revisão visual independente (meta ≥ 97%):** Ronda 1 **REPROVADO (89%)** → corrigida moeda PT-PT (`0 €`), compactado ritmo vertical para caber `AVISOS E ATIVIDADE` acima da dobra, alinhado `0 / 14 confirmados` inline na barra de progresso, removido ponto mediano órfão em `PLANTEL` e ajustado escudo/quebra de linha em `CLUBE` → Ronda 2 **APROVADO (97%)**.
- **Verificado:** `tsc --noEmit` (0 erros), `biome check` (0 erros), `vitest` em `dashboard-panorama.test.ts` e `dashboard-cockpit.test.ts` (29/29 testes), paridade nas 4 línguas (`pt`, `en`, `es`, `fr`), 0 erros de consola/rede e 0 overflow horizontal em `390×844` e `1280×800`.
- **Detalhes residuais (97%):** ligeiro truncamento final em `AGENDA DA SEMANA` para títulos longos (`Jogo Amigá...`) e validação futura com avisos publicados e pagamentos reais por validar.

### Cobranças (`/arena/payments`) · A-v1 aprovada · 18 de dezembro

- **Mockup final aprovado:** `Cobranças A-v1` (Nano Banana 3, 2K, 9:16, tema claro, janela de referência `390×844` CSS, [original no Google AI Studio](https://aistudio.google.com/prompts/1XJAdcFFszlxz5uc3w9-frI4YfwdegeUq)).
- **Implementado:** cabeçalho `COBRANÇAS` com alternância em pill `Cobranças` / `Métodos` e botão `Configurar`; cartão resumo financeiro em azul Midnight `#04114A` (`RESUMO FINANCEIRO`, recebido vs. esperado, barra de progresso verde e contadores `por validar · pendentes · pagos`, com skeleton até os dados estabilizarem); pílulas de filtro (`Todos`, `A validar`, `Pendentes`, `Pagos`, mais `Recusados` quando existir); separação prioritária `POR VALIDAR · N` com acento lateral verde e CTA direto `Validar` (abre `ProofReviewSheet`) acima de `PENDENTES E PAGOS` (pill âmbar WCAG AA `Pendente`, pill verde `Pago`).
- **Verificado:** `tsc --noEmit` (0 erros), `biome check` (0 erros), paridade nas 4 línguas (`pt`, `en`, `es`, `fr`). No navegador local (`http://localhost:3000/arena/payments`), validados temas claro e escuro a `390×844` e `1280×800`, alternância `Cobranças` ↔ `Métodos`, abertura/fecho da sheet `Configurar`, filtros com clique e teclado (`Tab`/`Enter`), 0 erros HTTP `>= 400` e ajuste de padding das pílulas de filtro em `390px`.
- **Por validar:** captura visual comparativa em 2K (a captura automática de `/arena/payments` foi retida pela política de páginas sensíveis) e estado populado com comprovativos `Por validar`, `Pendentes` e `Pagos` reais.

### Perfil (`/arena/profile`) · B-v1 aprovada · 18 de dezembro

- **Mockup final aprovado:** `Perfil B-v1` (Nano Banana 3, 2K, 9:16, tema claro, janela de referência `390×844` CSS, [original no Google AI Studio](https://aistudio.google.com/prompts/1NlvbkaeSHfTtpep7Ela3PQ0lXzHsjbfP)).
- **Decisão de produto:** o ecrã de Perfil foca-se na identidade do atleta, perfil público, autoavaliação e equipas; todas as preferências (Aparência, Notificações, Segurança/Passkey, Idioma e Zona de Conta) vivem na sheet dedicada `Preferências e conta` (`ProfilePreferencesSheet`), acessível pelo ícone de engrenagem no topo.
- **Implementado:** cabeçalho `PERFIL` com botão `Editar` e ícone `Preferências` ⚙️; cartão branco horizontal de identidade (avatar com botão discreto `Editar foto`, nome, metadados desportivos/email e pill verde `Verificado`); cartão editorial Midnight `#04114A` para a credencial pública (`Abrir perfil público →`); cartão compacto `Autoavaliação`; `As minhas equipas` (`ProfileTeams`); e sheet `ProfilePreferencesSheet`.
- **Verificado:** `tsc --noEmit` (0 erros), `biome check` (0 erros), paridade nas 4 línguas (`pt`, `en`, `es`, `fr`). No navegador local (`http://localhost:3000/arena/profile`), validados temas claro e escuro a `390×844` e `1280×800`, abertura/fecho das sheets `Preferências e conta` (incluindo alternância `Escuro` ↔ `Claro`) e `Editar perfil`, 0 erros de consola (`MISSING_MESSAGE` resolvidos), 0 overflow horizontal e 0 erros HTTP `>= 400`.
- **Por validar:** sobreposição em resolução integral 2K com o `.jpg` original de `Perfil B-v1` e estado com número de camisola, posição e autoavaliação preenchidos.

### Perfil da Equipa (`/arena/team`) · A-v1 aprovada · 18 de dezembro

- **Mockup final aprovado:** `Equipa A-v1` (Nano Banana 3, 2K, 9:16, tema claro, janela de referência `390×844` CSS, [original no Google AI Studio](https://aistudio.google.com/prompts/1PnlxJ08jQ5BTYQ-ZOgrvtROZQgAMsy4q)).
- **Decisão de produto:** o ecrã de Perfil da Equipa foca-se na identidade do clube, na Página Pública e nos atalhos limpos de gestão (`Staff`, `Descoberta e convites`, `Clube`); os formulários de edição, emblema, definições de descoberta, transferência de propriedade e encerramento/arquivo vivem em três `BottomSheet` dedicadas (`Editar equipa`, `Descoberta e convites` e `Definições da equipa`).
- **Verificado:** `tsc --noEmit` (0 erros), `biome check` (0 erros), paridade nas 4 línguas (`pt`, `en`, `es`, `fr`). No navegador local (`http://localhost:3000/arena/team`), validados `390×844` e `1280×800`, abertura e fecho das três sheets (`Editar equipa`, `Descoberta e convites` com `<TeamDiscoverySection>` e `Definições da equipa` com `Transferir equipa` e `Encerrar equipa`), 0 erros de consola, 0 overflow horizontal e 0 erros HTTP `>= 400`.
- **Por validar:** sobreposição em resolução integral 2K com o `.jpg` original de `Equipa A-v1`, tema escuro e fluxo de gravação/reativação em equipa arquivada.

### Card do atleta em modo Cartões (`ArenaPlayerCard`) · Card B-v2 aprovada · 18 de dezembro

- **Mockup final aprovado:** `Card B-v2` (Nano Banana 3, 2K, 9:16, tema claro, janela de referência `390×844` CSS, [original no Google AI Studio](https://aistudio.google.com/prompts/13D9GZsUQgLF9-KZpZZs7TYEbnEQZxGl5)).
- **Implementado:** grelha simétrica de 2 colunas no telemóvel (`sm:grid-cols-3 lg:grid-cols-4`), flanco esquerdo estilo FIFA/PES subtil (`OVR` + posição + bandeira), banda superior diagonal (Midnight `#04114A` com brilho recortado para o Dono; superfície clara para os restantes), avatar circular com fallback claro e selo verificado de `18px` no canto inferior direito, etiqueta única no topo (`DONO`, cargo ou `Por verificar`), ícone de email e rodapé tabular `JOG | GOL | AST` (`Sem dados` quando vazio).
- **Revisão visual independente:** Ronda 1 **REPROVADO (71%)** → corrigidos selo de verificado, fallback escuro, bandeira cortada pela diagonal e `clipPath` do brilho SVG → Ronda 2 **APROVADO COM DETALHES (95%)** → Ronda 3 com proporção retangular (`min-h-[248px]`, `173×248` px), brilho dourado suave, `<Check />` no selo verificado e anel champanhe → **APROVADO (97,75% / ~98%)**.
- **Verificado:** `tsc --noEmit` (0 erros), `biome check` (0 erros, 1 aviso de `<img>`), paridade nas 4 línguas (`pt`, `en`, `es`, `fr`), 0 erros de consola/rede e 0 overflow horizontal em `390×844`.
- **Detalhes residuais (98%):** traços diagonais de reflexo SVG ligeiramente mais largos que os do mockup e validação futura de um cartão `DONO` completo com `position`, `rating` e `games`/`goals`/`assists` preenchidos.

### Staff (`/arena/staff`) · Staff A-v1 aprovada · 18 de dezembro

- **Mockup final aprovado:** `Staff A-v1` (*Hierarquia Editorial Midnight*, Nano Banana 3, 2K, 9:16, tema claro, janela de referência `390×844` CSS).
- **Implementado:** cabeçalho `STAFF` com subtítulo `Equipa técnica e permissões` e CTA `+ Do plantel` (`/arena/squads`); Hero Midnight `#04114A` com watermark tático, KPIs reais (`membros · cargos · permissões ativas`) e linha de destaque do Dono com coroa dourada e pill `DONO`; secção `EQUIPA TÉCNICA · N` com cartões individuais, selo de função no avatar, badge de cargo + tag `Atleta`, e chips compactos com ícone para cada permissão ativa; nota informativa de edição no rodapé (abrindo `StaffMemberSheet`); e adoção dos 5 ícones do menu mobile de `Staff B-v1` (`ArenaIcon` de estádio arquitetónico, `Shirt`, `Calendar`, `Wallet`, `User`).
- **Revisão visual independente (meta ≥ 97%):** Ronda 1 **APROVADO (97%)**, seguido de polimento final do avatar escuro integrado no Hero Midnight e coroa de `16px`.
- **Verificado:** `biome check` (`0` erros), `vitest` (`12/12` testes em `staff-view.test.ts` e `bottom-nav.test.ts`), paridade nas 4 línguas (`pt`, `en`, `es`, `fr`), `0` erros de consola/rede e `0` overflow horizontal em `390×844`.

## Subscrições · comparação preliminar da fase 5

Hipótese de trabalho para comparar preços públicos em Portugal, em euros, com cartões normais do EEE. Estas subscrições dão acesso aos planos JogaBola e são independentes da divisão de custos de uma convocatória.

| Opção | Preço de referência | Responsabilidade e questões a validar |
| --- | --- | --- |
| [Stripe Payments](https://stripe.com/pt/pricing) e [Billing](https://stripe.com/pt/billing/pricing) por utilização | 1,5% + 0,25 € pelo cartão e 0,7% pelo Billing. Numa mensalidade de 10 €, cerca de 0,47 € antes de extras. | No modelo direto, o JogaBola vende ao cliente. Orçamentar separadamente faturação, impostos e gestão de disputas. |
| [Paddle](https://www.paddle.com/pricing) | 5% + 50¢ por transação. Confirmar a parcela fixa na moeda contratada e as condições para planos de baixo valor. | A Paddle atua como vendedor perante o cliente e inclui gestão dos impostos sobre vendas. Validar elegibilidade, documentação para clubes e condições de repasse. |

Para os cálculos com preços do produto, condições comerciais pendentes e cenários de teste, consultar o [ADR 0011](../../adr/0011-subscription-billing.md).

## Registo de proveniência

Este resumo consolida as decisões preservadas nesta branch, nos documentos de QA e na skill. Decisões que existam apenas no histórico da conversa e não estejam refletidas nestes artefactos não devem ser inferidas; confirmar com o utilizador quando forem necessárias.

## Carregamento unificado (2026-12-19)

- **Mockup final aprovado:** [`Loading B`](../../qa/sistema-visual/carregamento-aprovado.jpg) (círculo de meio-campo; Nano Banana 3, 2336×1752, temas claro e escuro).
- **Implementado:** `Loader`, `PageLoader`, `LoadingStatus`, `Skeleton` e `Button loading`; regras em [ui-agent.md](../../../.agents/skills/dev-coder/references/ui-agent.md). Galeria em `/design-system`, secção «Carregamento».
