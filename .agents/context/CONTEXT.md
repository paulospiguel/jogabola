# JogaBola — Contexto de Domínio

Este documento define a linguagem ubíqua e as regras de negócio da plataforma JogaBola.

## Glossário

### Jornada no futebol (conceitos de produto em introdução)

- **Jornada pessoal** (Personal Journey): perspetiva sobre a evolução desportiva e funções reais de uma pessoa, agregada numa única identidade; não é conta nova, papel de autorização, organização nem tabela obrigatória. Pode abranger atleta, organização, Staff, Dono de Equipa e Dono/Admin de Clube simultaneamente.
- **Jornada da Equipa / do Clube** (Team / Club Journey): história coletiva/estrutural ligada à respetiva entidade e escopo autorizado; associação de Equipa a Clube preserva identidade e história e não atribui retroativamente o passado ao Clube.
- **Intenção** (Journey Intent): objetivo de UX apresentado no onboarding ou depois, editável/aditivo; não concede permissões. **Vínculo** é uma relação persistida de Dono, Staff, Atleta ou membro do Clube; autorização é derivada no servidor das fontes existentes. O role de conta atual serve de orientação, sujeito à auditoria antes de mudanças.
- **Marco** (Journey Milestone): facto com tipo, data/precisão, âmbito, fonte e atribuição quando conhecida. Declarado = introduzido pela pessoa; registado = apoiado por fonte JogaBola autorizada (não certificado externamente); desconhecido não é zero. Confirmação de presença não prova participação física.
- **Escalão / classificação de Equipa**: atributos da estrutura desportiva, não novos papéis nem Equipas. Podem ser multidimensionais (Sénior e Feminina, por exemplo); não são atributos individuais de atletas. Começar com tags existentes e evoluir apenas por decisão de modelo/autorizações. Ver [ADR 0012 proposto](../../docs/adr/0012-journey-and-club-structure.md).

### Clubes e calendário competitivo

Definidos pelos [ADR 0004](../../docs/adr/0004-competitive-calendar.md), [ADR 0005](../../docs/adr/0005-club-calendar-authorization.md) e [ADR 0007](../../docs/adr/0007-club-and-team-lifecycle.md).

- **Clube** (`Club`): entidade de organização desportiva que agrega equipas/escalões, épocas, adversários e calendário competitivo. Pode começar com uma equipa e crescer; pode ficar sem equipas no ciclo de vida permitido. O fluxo de criação atual exige associar uma primeira equipa. O isolamento entre clubes é obrigatório em todas as leituras e mutações no servidor. Cada Clube ativo tem um **Dono de clube** único, distinto do Dono de cada Equipa, que controla transferência e encerramento (eliminação quando vazio ou arquivo quando tem histórico).
- **Dono de clube** (`ClubOwner`): utilizador único que detém o Clube e controla a transferência de propriedade, a eliminação (apenas quando vazio) e o arquivo/reativação.
- **Membro de clube** (`ClubMember`): vínculo único entre um utilizador e um clube, com papel `admin` (administrador: gere épocas e adversários e associa equipas) ou `member` (membro). Quem cria o clube fica como Dono e primeiro administrador. Ser membro do clube não dá, por si, acesso às equipas do clube.
- **Transferência de clube** (`ClubOwnershipTransfer`): pedido do Dono de clube para passar a propriedade do Clube a um membro ou a um email. O destinatário aceita por link com token num prazo de 7 dias, após confirmação pelo nome do clube.
- **Arquivo** (`Archived`): estado só-leitura e reversível pelo Dono de um Clube ou de uma Equipa que já possui histórico (jogos competitivos, convocatórias ou pagamentos). Oculta o espaço das listas ativas, não conta para o limite de equipas ativas do plano e impede novas criações, preservando integralmente dados competitivos, estatísticas e histórico financeiro. A eliminação definitiva só é permitida quando não existe histórico (e, no caso de um Clube, nenhuma equipa associada). Ver [ADR 0007](../../docs/adr/0007-club-and-team-lifecycle.md).
- **Época** (`Season`): período desportivo de um clube, com nome único no clube. Não pode ser removida enquanto houver jogos associados.
- **Adversário** (`Opponent`): registo local do clube com nome próprio; pode representar uma equipa sem conta na aplicação. Não pode ser removido enquanto houver jogos associados.
- **Jogo competitivo** (`Fixture`): jogo de uma equipa do clube, com época, adversário, nome da competição e início (`timestamptz`). Cria-o o proprietário da equipa (`teams.owner_id`) ou o staff com a permissão `fixtures.manage` (desligada em todos os cargos, ADR 0013), sempre sendo membro do clube; um papel `owner` no plantel não substitui a propriedade. Lê-o quem é membro do clube e tem vínculo à equipa (proprietário, staff ou plantel). Uma equipa com jogos fica vinculada ao seu clube.
- **Ligação jogo–convocatória** (`FixtureMatchSession`): associação opcional e deliberada entre um jogo e uma convocatória da mesma equipa; no máximo uma por jogo e uma por convocatória. Apagar a convocatória remove a ligação e conserva o jogo. Convocatórias e páginas de convidados não expõem dados competitivos.

### AI Club OS — conceitos em introdução

Os conceitos seguintes orientam o produto. Os detalhes técnicos de cada etapa ficam fechados pelos ADRs previstos no plano AI Club OS; não presumir que estas entidades ou papéis já estão implementados.

- **Staff virtual** (`Virtual Staff`): capacidade de IA atribuída a um clube/equipa, com identidade, âmbito, permissões, orçamento e estado revogável próprios.
- **Secretário** (`Secretary`): primeiro staff virtual em validação. Prepara pedidos de disponibilidade, interpreta respostas e destaca pendências; não decide por conta própria quando há ambiguidade.
- **Proposta de acção** (`Action Proposal`): resultado tipado que o agente apresenta à aplicação. A aplicação valida identidade, autorização e âmbito antes de executar qualquer mutação.
- **Execução de agente** (`Agent Run`): registo atribuível de uma tarefa, incluindo estado, acções, custo e resultado, para permitir auditoria e controlo de repetição.

### Organização & Logística
- **Dono** (`teams.owner_id`): Utilizador único que detém a Equipa e gere tudo, incluindo staff, privilégios, transferência, eliminação e faturação. Não precisa de ser Atleta: entra no Plantel só se quiser. Substitui o antigo "Capitão / Organizador". Ver [ADR 0006](../../docs/adr/0006-team-staff-and-roster.md).
- **Staff** (`team_staff`): Membro com cargo (`coach`, `director`, `finance`, `secretary`, `other`) e privilégios atribuídos pelo Dono. Vê tudo da Equipa e só altera o que os seus privilégios permitem. É promovido a partir do Plantel e pode ser Atleta ao mesmo tempo.
- **Transferência de equipa** (`TeamOwnershipTransfer`): Pedido do Dono para passar a Equipa a um membro ou a um email. O destinatário aceita por link com token num prazo de 7 dias. O Dono antigo perde os privilégios e só fica no Plantel se já era Atleta.
- **Equipa** (`Team`): unidade operacional estável de jogadores (ex.: «Amigos do Bairro» ou «Seniores»). Pode operar de forma independente (sem Clube, `teams.club_id = null`) ou como equipa/escalão associado a um único Clube. Mantém identidade, Dono, plantel, staff, convocatórias, pagamentos e histórico próprios em ambos os casos. Segue a política de encerramento em dois níveis: eliminação definitiva só sem histórico; com histórico competitivo, de convocatórias ou financeiro, é arquivada.
- **Plantel** (`Roster`): Conjunto de Atletas associados a uma Equipa (`team_members`). Só atletas; a gestão vive em `teams.owner_id` e `team_staff`.
- **Atleta**: Um utilizador ou convidado que faz parte do Plantel de uma Equipa.
- **Perfil público** (`player_public_profiles`): Página partilhável do jogador em `/j/[handle]`. Fechada por omissão; só maiores de 18 anos a podem publicar. Ver [ADR 0008](../../docs/adr/0008-public-player-profile.md).
- **Seguir** (`player_follows`): Ligação unidirecional entre um utilizador e um Perfil público.
- **Passagem** (`player_career_entries`): Experiência numa equipa declarada pelo próprio jogador, distinta do histórico verificado no JogaBola.
- **Convocatória** (`MatchSession`): Um evento desportivo (Jogo, Treino) com data, local e limite de vagas.
- **Confirmação** (`Attendance` / `Reservation`): Ato de um Atleta garantir a sua vaga numa Convocatória.
- **Convidado** (`Guest`): Alguém que participa numa Convocatória sem pertencer formalmente ao Plantel.

### Financeiro
- **Divisão de custos** (`Payment`): O processo de divisão dos custos da Convocatória (aluguer do campo, etc.) pelos participantes.
- **Multa**: Valor penalizador aplicado a um Atleta por cancelamento tardio ou falta não justificada.
- **Comprovativo**: Documento (imagem/PDF) enviado pelo Atleta para validar o pagamento do seu pagamento.

### Gamificação & Performance
- **Relatório de Jogo**: Formulário preenchido pelo Capitão após a Convocatória para registar o resultado e estatísticas.
- **Rating**: Pontuação dinâmica do Atleta baseada na assiduidade, performance e fair-play.
- **Badge**: Medalha virtual atribuída por conquistas específicas (ex: "Artilheiro do Mês").

### Comunicação
- **Mural de Avisos** (`EventNotice`): Feed de avisos do Capitão dentro de uma Convocatória (info/urgente/mudança de campo). Unidirecional: autor é o Organizador.
- **Chat de Evento** (`EventMessage`): Conversa livre entre participantes de uma Convocatória — distinto do Mural. Apenas o Dono da equipa, o Staff com a permissão `events.manage` e os Atletas com presença confirmada podem escrever e ler. Entrega em tempo real via serviço gerido (Ably). Ver [ADR 0002](../../docs/adr/0002-ably-realtime-event-chat.md).
- **Notificação de Sistema**: Alertas automáticos disparados pela plataforma (Abertura, Lembrete, Confirmação).
- **Alerta do Capitão**: Notificação manual disparada pelo Organizador para apelar à ação (ex: "Chatear Pendentes").

### Identidade & Sessão
- **Utilizador Fantasma** (`Ghost User`): Registo de utilizador criado automaticamente a partir de um email de convidado para preservar histórico (pagamentos, golos) sem exigir password.
- **Identificação por Email**: Estratégia de reconhecimento global onde o email serve de chave única para unificar o Atleta em diferentes Equipas e Convocatórias.
- **Passkey**: Método de login via WebAuthn (biometria/PIN do dispositivo), sem password. Login usa UI condicional (autofill nativo do browser), não um botão dedicado. Ver [ADR 0003](../../docs/adr/0003-passkey-login-conditional-ui.md).

## Regras de negócio — Clubes e Equipas

### Relação e autonomia

- **Cardinalidade:** um Clube tem zero a muitas Equipas no modelo/ciclo de vida; uma Equipa pertence a zero ou um Clube. Na criação atual, um Clube nasce associado a uma primeira Equipa elegível. Uma Equipa não depende de um Clube para existir.
- **Conta vs. entidade:** a mesma conta pode ser Dono de várias Equipas independentes e/ou de Clubes; os papéis de conta `captain` e `athlete` não conferem autorizações sobre uma entidade por si só. Não há entidade Organização obrigatória.
- **Criação:** criar uma Equipa sem Clube é o percurso de menor fricção. Para iniciar um Clube, criar ou selecionar uma Equipa ativa, livre e da qual a conta é proprietária. A ação `createClubWithTeam` cria o Clube, atribui ao criador propriedade/administração, associa a Equipa existente e cria a época inicial, na mesma transação.
- **Associação posterior:** `attachTeamToClub` exige ser Dono da Equipa livre e administrador do Clube ativo de destino. Validar ambas as condições e a ausência de vínculo na escrita. Não copiar, recriar, transferir a propriedade ou perder o histórico da Equipa. Não oferecer mudança livre entre clubes; uma Equipa com jogos competitivos fica vinculada ao seu Clube.
- **Clube não é um plano:** o número de Equipas independentes não define se existe um Clube. Limites de Equipas e capacidades seguem as regras comerciais atuais; associação não cria uma segunda Equipa.
- **Arquivo e transferência:** o arquivo do Clube congela a sua camada competitiva, mas não arquiva automaticamente as Equipas nem as respetivas convocatórias recreativas. Transferir a Equipa não transfere o Clube nem altera os vínculos clubísticos. Aplicar ADR 0007 e as condições de leitura/escrita do ADR 0005.

### Âmbito de cada operação

| Operação | Equipa independente | Equipa associada a Clube | Clube |
| --- | --- | --- | --- |
| Plantel, staff e privilégios, dados da equipa | Sim, conforme permissões | Sim, conforme permissões | Não substitui a Equipa |
| Convocatórias (jogos/treinos), convidados, presenças, divisão de custos e histórico | Sim | Sim | Não são operações centralizadas no Clube |
| Página pública opcional da equipa | Sim, conforme regras de publicação | Sim, conforme regras de publicação | Não pressupõe página pública do Clube |
| Épocas e adversários competitivos | Não no calendário competitivo | Usados no contexto do Clube | Gestão pelo administrador do Clube |
| Criar jogo competitivo e associar convocatória | Não no calendário competitivo | Dono ou staff com `fixtures.manage` na Equipa, sempre com vínculo ao Clube | Ser administrador do Clube por si só não permite marcar jogos (ADR 0013) |
| Ler calendário competitivo | Não por ser independente | Vínculo ao Clube **e** à Equipa | Apenas jogos autorizados; sem acesso automático a todas as Equipas |
| Dados, propriedade, transferência e encerramento | Dono da Equipa | Dono da Equipa | Dono do Clube |

Não confundir a possibilidade de criar um jogo recreativo (convocatória) com a criação de um jogo competitivo (`Fixture`). Associar uma convocatória ao jogo competitivo é opcional e um-para-um; os links de convidados não expõem dados competitivos. Estatísticas recreativas e pagamentos permanecem no âmbito da Equipa/Convocatória. O [ADR 0013](../../docs/adr/0013-club-owner-operation.md) permite apenas ao Dono do Clube ver nome, escalão e estado das Equipas sem vínculo próprio. Esta leitura não dá acesso a jogos privados. Revogar `fixtures.manage` retira de imediato a permissão de marcar jogos e de associar ou desassociar convocatórias, mantendo a pertença ao Clube. Consolidação financeira, gestão de ligas e novas capacidades de IA continuam fora do âmbito.

Para o desenho dos percursos e os critérios de aceitação, consultar a [especificação de Clube e Equipa](../../docs/superpowers/specs/2026-12-20-clubes-e-equipas-jornadas.md). As regras de autorização e ciclo de vida continuam nos ADRs 0004–0007; a [publicação da página de equipa](../../docs/adr/0010-team-pages.md) mantém as suas próprias condições.

## Convenções de Código

### Linguagem
- **Variáveis, tipos, funções, constantes** → sempre em **inglês** (ex: `attendanceStatus`, `MatchSession`, `PAYMENT_STATUS`)
- **UI strings** → sempre PT-PT via `useTranslations` (never hardcoded)
- **Comentários de código** → inglês

### Tipos e Constantes
- **Union types** para status de domínio: `type AttendanceStatus = "PAID" | "PENDING" | "TO_VALIDATE"`
- **`const` objects** (`as const`) para evitar strings literais repetidas no código:
  ```ts
  export const ATTENDANCE_STATUS = { PAID: "PAID", PENDING: "PENDING" } as const;
  ```
- Sem `enum` TypeScript nativo (overhead de compilação, mesmo resultado com union + const)

### Estrutura de Feature (padrão)
```
feature/
  page.tsx              ← server component, fetch + pass props
  _components/          ← UI isolada, responsabilidade única
  _hooks/               ← estado, efeitos, ações (colocado na feature)
  _utils/               ← lógica específica da feature
  _fixtures/            ← mock data tipado (temporário, até dados reais)
```
- Hooks verdadeiramente partilhados → `src/hooks/` global
- Utils genéricos → `src/lib/utils.ts`
- Constants de domínio → `src/constants/` global

### Server Actions
- Permanecem em `src/actions/` flat, organizados por domínio (`payments.actions.ts`)
- Não colocar junto de features — são partilhadas entre páginas

## Regras de Negócio Fundamentais

1. **Ciclo de Vida da Convocatória**: Agendada -> Aberta (aceita confirmações) -> Confirmada (campo reservado) -> Realizada -> Fechada (estatísticas e pagamentos concluídos).
2. **Prioridade de Vagas**: Membros do Plantel têm prioridade sobre Convidados até X horas antes do evento (configurável).
3. **Validação de Pagamento**: O Capitão deve validar manualmente (ou via IA) os Comprovativos de pagamento para fechar a divisão de custos de uma Convocatória.
4. **Identidade Persistente**: Um Atleta que participe como convidado em vários eventos é unificado pelo seu email. Ao introduzir o email num novo evento, o sistema recupera o seu perfil (fantasma ou real) via validação de PIN (OTP).

## Invariantes para funcionalidades de IA e multi-clube

1. **Âmbito no servidor**: cada consulta ou mutação valida sessão, papel e acesso ao clube/equipa no servidor; um `clubId` recebido do cliente não é prova de autorização.
2. **Agente separado do utilizador**: uma acção executada por staff virtual regista a identidade do agente e o utilizador que a pediu ou aprovou. Nunca falsificar autoria humana.
3. **Controlo humano**: respostas ambíguas não alteram presenças. Uma comunicação dirigida ao plantel requer revisão do treinador/organizador autorizado antes do envio.
4. **Repetição segura**: entrega duplicada do mesmo evento ou retry não pode duplicar mensagens, presenças ou outros efeitos externos.
5. **Custo e revogação**: respeitar orçamento/quota do agente; sem saldo, não executar inferência. Um agente revogado não pode iniciar novas acções.
6. **Compatibilidade histórica**: novas entidades de clube, época e competição não podem apagar nem reinterpretar silenciosamente o histórico recreativo existente.

Estas invariantes descrevem a direcção aprovada do produto. Os mecanismos técnicos específicos — incluindo outbox, retries, estados e desenho das permissões — têm de ser detalhados e aprovados nos ADRs antes da implementação da etapa correspondente.
