# Clube e Equipa · integração e QA da etapa 5

23 de dezembro de 2026 · `develop` a partir de [`1d8b7571`](https://github.com/paulospiguel/jogabola/commit/1d8b757198e32a510afc3bba9d928fa69ac29450) · [Plano](../superpowers/plans/2026-12-20-clubes-e-equipas.md) · [Critérios CE-01 a CE-12](../superpowers/specs/2026-12-20-clubes-e-equipas-jornadas.md)

**Aprovada localmente na terceira ronda.** A primeira convocatória continua acessível sem clube. Quem já pertence a um clube pode abri-lo sem ter uma equipa ativa. O dono do clube vê a estrutura das equipas e o acesso aos dados de cada uma depende do vínculo e das permissões previstos no [ADR 0013](../adr/0013-club-owner-operation.md).

## Percursos verificados

| Critério | Resultado e evidência |
| --- | --- |
| CE-01 · Primeira visita | A [homepage](clubes-e-equipas-etapa-3.md) distingue a organização de uma equipa da gestão de um clube. Seguir «Giro um clube» sugere o contexto no [passo 3](clubes-e-equipas/etapa-5/onboarding.jpg). A pessoa ainda escolhe a função e pode corrigir a intenção. |
| CE-02 · Começar por uma equipa | Ao [saltar as respostas](clubes-e-equipas/etapa-5/saltar.jpg), a Arena disponibilizou «Criar equipa». Com uma equipa independente, foi possível marcar o [Jogo de quinta](clubes-e-equipas/etapa-5/jogo.jpg) sem convites nem criação de clube. |
| CE-03 · Começar por um clube | A criação da primeira equipa abriu a [confirmação da associação](clubes-e-equipas/etapa-5/associacao.jpg). [«Agora não»](clubes-e-equipas/etapa-5/agora-nao.jpg) manteve a equipa independente após recarregar. Num segundo ensaio, confirmar criou o [clube e a associação](clubes-e-equipas/etapa-5/novo-clube.jpg) com uma época inicial. |
| CE-04 · Duas equipas | Ao mudar do Bairro Alto FC para a [União da Estrela](clubes-e-equipas/etapa-5/independente.jpg), a lista vazia da segunda equipa substituiu a convocatória da primeira. Ambas eram independentes até à confirmação explícita. |
| CE-05 · Associar uma equipa | O dono já tinha três equipas ativas. [Associar o Atlético da Lapa](clubes-e-equipas/etapa-5/associada.jpg) manteve as três. O teste de integração confirmou a preservação de ID, dono, plantel, staff, jogo, pagamento e comprovativo. |
| CE-06 · Concorrência | Duas associações em simultâneo produziram uma única associação. O servidor rejeitou equipas já associadas, equipas arquivadas e clubes arquivados. Na disputa pela última vaga do plano, apenas uma reativação teve sucesso. |
| CE-07 · Vínculos | O [administrador sem equipa](clubes-e-equipas/etapa-5/clubes.jpg) entrou no clube e encontrou o [bloqueio da marcação](clubes-e-equipas/etapa-5/bloqueio-tablet.jpg). O [membro sem vínculo](clubes-e-equipas/etapa-5/membro.jpg) não viu equipas. O dono viu apenas nome, escalão e estado das equipas sem vínculo próprio, em [telemóvel](clubes-e-equipas/etapa-5/dono.jpg) e [computador](clubes-e-equipas/etapa-5/dono-d.jpg). O staff com [permissão](clubes-e-equipas/etapa-5/staff.jpg) só pôde escolher a sua equipa e a [revogação](clubes-e-equipas/etapa-5/revogado.jpg) impediu novas marcações. |
| CE-08 · Convites | No [convite](clubes-e-equipas/etapa-5/convite.jpg), «Cria agora» abriu o registo. Uma conta nova regressou ao [jogo pelo nome da rota](clubes-e-equipas/etapa-5/regresso.jpg), ainda por confirmar. Um atleta com conta regressou pelo [ID](clubes-e-equipas/etapa-5/regresso-id.jpg). A [presença confirmada](clubes-e-equipas/etapa-5/presenca.jpg) persistiu uma única vez. Antes de entrar, o convidado não viu o chat nem pagamentos individuais. |
| CE-09 · Arquivo e transferência | O [clube arquivado](clubes-e-equipas/etapa-5/arquivo.jpg) bloqueou a competição e manteve disponíveis as [convocatórias recreativas](clubes-e-equipas/etapa-5/recreativo.jpg). Na integração, transferir a equipa preservou o histórico sem dar acesso ao clube ao novo dono. Arquivar o clube suspendeu a página pública e reativá-lo restaurou a versão publicada, mantendo o rascunho privado. |
| CE-10 · Planos e disponibilidade | Uma [falha simulada na consulta do plano](clubes-e-equipas/etapa-5/falha.jpg) permitiu tentar de novo. Após [recuperação](clubes-e-equipas/etapa-5/retoma.jpg), «Ver planos e limites» abriu `/pricing`. Mantiveram-se os limites e a distinção entre piloto e produto disponível das [páginas públicas](clubes-e-equipas-etapa-4.md). |
| CE-11 · Interface | Verificadas as quatro línguas e os dois temas, incluindo a [lista de clubes em francês](clubes-e-equipas/etapa-5/clubes-fr.jpg), o [tablet](clubes-e-equipas/etapa-5/clubes-tablet.jpg) e os painéis de transferência de [equipa](clubes-e-equipas/etapa-5/transferir-equipa.jpg) e [clube](clubes-e-equipas/etapa-5/transferir-clube.jpg) a 320 px. |
| CE-12 · Continuidade | Voltar no questionário preservou a escolha explícita. Foi possível adiar e retomar a gestão. A ligação antiga com `callbackURL` voltou à convocatória. O [separador de pagamento](clubes-e-equipas/etapa-5/pagamento.jpg) e o [resultado](clubes-e-equipas/etapa-5/resultado.jpg) confirmaram um pagamento fictício em numerário sem indicar envio de comprovativo. |

## Três rondas com dois revisores

| Ronda | UI | Negócio | Decisão |
| --- | --- | --- | --- |
| 1 | 9,1/10 | 9,0/10 | Corrigir o acesso ao clube sem equipa, a informação de plano, os controlos de transferência e a indicação de permissões. Reforçar a atribuição de staff e a proteção da última vaga do plano. |
| 2 | 9,5/10 | 10/10 | Negócio aprovado. Corrigir o destino de «Cria agora» no convite e o aviso de pagamento com movimento reduzido e idioma localizado. |
| 3 | 9,8/10 | 10/10 | Ambos aprovaram. Os testes cobrem o regresso pelo nome da rota ou pelo ID e a exclusão de parâmetros privados do destino. A verificação final em Chromium confirmou a legenda corrigida em quatro idiomas. |

Os revisores trabalharam de forma independente e sem escrita. Analisaram o código, os testes e as capturas. O responsável pela integração executou o navegador, o PostgreSQL, as verificações de tipos e a compilação. As notas exprimem a avaliação dos revisores. A medição do uso e da compreensão com organizadores reais pertence à etapa 6, após autorização de lançamento.

## Evidência técnica

- A compilação local de produção usou PostgreSQL 17 e Mailpit isolados, contas fictícias e códigos recebidos apenas na caixa de correio local. Não houve pagamentos reais, envios a atletas, alteração de preços, novas permissões ou migrações de esquema.
- `pnpm test --maxWorkers=3 --testTimeout=30000 --hookTimeout=60000` passou nos 143 ficheiros, com 1 392 testes. A execução separada dos 8 ficheiros de integração confirmou os 82 testes com PostgreSQL. Os testes de [staff e ciclo de vida](../../src/actions/__tests__/profile-staff.integration.test.ts) reproduziram a promoção repetida que criava uma pertença indevida e duas reativações que ocupavam a mesma vaga. Ambos passaram após as correções. Os testes do [calendário](../../src/db/queries/__tests__/club-calendar.integration.test.ts) cobrem ainda arquivo, associação e preservação dos dados.
- `pnpm ts-check`, `pnpm lint`, `git diff --check` e `pnpm build` passaram. O Biome não encontrou problemas nos 33 ficheiros de código e traduções alterados. Mantêm-se os [13 avisos anteriores](clubes-e-equipas-etapa-3.md#verificação-técnica) fora destes ficheiros. O Next.js gerou 42 páginas estáticas com o aviso anterior de Webpack em `keyv` na cadeia de dependências de Ably.
- Confirmadas 5 263 chaves de tradução em cada idioma. Em Chromium, uma conta de administrador sem equipa percorreu `/arena`, `/arena/club?choose=1` e `/arena/club/1/fixtures/new` em PT, EN, ES e FR, nos temas claro e escuro, a 320, 390, 820 e 1440 px. Nas 96 combinações, o documento coube na largura da janela. Os botões e ligações visíveis do conteúdo principal mediram pelo menos 44 × 44 px. Em 886 amostras de texto sobre fundos opacos uniformes o contraste mínimo foi de 4,98 para 1. Esta medição exclui fotografias, fundos translúcidos e controlos desativados.
- Com teclado, verificaram-se abertura, foco, ativação, regresso e fecho dos painéis. No terceiro passo da entrada, a largura do documento manteve-se estável durante 34 fotogramas a 320 e 390 px, com e sem movimento reduzido. Com essa preferência ativa não houve animações na transição.
- Em quatro idiomas a 320 px, o aviso de pagamento atualizou o último estado observado, com animação apenas no modo normal. O botão de fecho respondeu a Enter. Reabrir o separador não repetiu o aviso e bloquear o armazenamento desse estado manteve os dados visíveis.
- A página inicial, os planos, o roadmap, o Secretário IA, a lista de espera e o contacto responderam com 200. `/ai` e `/ia/` responderam com 308 para `/ai-secretary`, preservando os parâmetros testados. Na porta 3000, `/ai` chegou ao novo endereço com um redirecionamento e `/arena` encaminhou uma visita sem sessão para `/auth`.

## Referência histórica

O registo abaixo descreve o produto na etapa 0. Os resultados da etapa 5 e o ADR 0013 prevalecem nas questões de acesso e de operação do calendário.

---

## Clube e Equipa · referência da etapa 0

23 de dezembro de 2026 · [Plano](../superpowers/plans/2026-12-20-clubes-e-equipas.md) · [Critérios CE-01 a CE-12](../superpowers/specs/2026-12-20-clubes-e-equipas-jornadas.md)

**Ponto de partida.** Uma conta pode gerir uma equipa independente e criar a primeira convocatória sem criar um clube. O clube organiza a estrutura competitiva de uma ou mais equipas. A escolha no questionário não dá acesso nem inicia uma associação.

A referência combina o commit `a5cb8181` da Arena, a V5 ainda local e os acertos desta etapa. A V5 local já incluía os dois percursos na home, as três etapas de entrada, a escolha de intenção e os cartões da Arena. Estas imagens não representam o PR #63 isolado nem uma versão publicada. Não foram alterados preços, quotas, esquema, permissões ou ativação do piloto.

### Referência visual

Capturas reais em Chromium com dados fictícios, movimento reduzido e estatísticas opcionais recusadas. Cada ligação abre uma imagem. A imagem de Equipa e Clube mostra a secção completa da home. As restantes imagens mostram a área visível da janela. No telemóvel, alguns ecrãs continuam abaixo da dobra.

| Estado | Telemóvel | Computador |
| --- | --- | --- |
| Visitante | [390 px](clubes-e-equipas/capturas/landing-m.jpg) | [1440 px](clubes-e-equipas/capturas/landing-d.jpg) |
| Equipa e Clube | [390 px](clubes-e-equipas/capturas/dupla-m.jpg) | [1440 px](clubes-e-equipas/capturas/dupla-d.jpg) |
| 1 · Escolher o papel | [390 px](clubes-e-equipas/capturas/entry-m.jpg) | [1440 px](clubes-e-equipas/capturas/entry-d.jpg) |
| 2 · Objetivos opcionais | [390 px](clubes-e-equipas/capturas/objetivos-m.jpg) | [1440 px](clubes-e-equipas/capturas/objetivos-d.jpg) |
| 3 · Contexto opcional | [390 px](clubes-e-equipas/capturas/wizard-m.jpg) | [1440 px](clubes-e-equipas/capturas/wizard-d.jpg) |
| Começar sem clube | [390 px](clubes-e-equipas/capturas/empty-m.jpg) | [1440 px](clubes-e-equipas/capturas/empty-d.jpg) |
| Equipa criada | [390 px](clubes-e-equipas/capturas/criada-m.jpg) | [1440 px](clubes-e-equipas/capturas/criada-d.jpg) |
| Rever os dados | [390 px](clubes-e-equipas/capturas/rever-m.jpg) | [1440 px](clubes-e-equipas/capturas/rever-d.jpg) |
| Evento criado | [390 px](clubes-e-equipas/capturas/sucesso-m.jpg) | [1440 px](clubes-e-equipas/capturas/sucesso-d.jpg) |
| Equipa independente | [390 px](clubes-e-equipas/capturas/home-m.jpg) | [1440 px](clubes-e-equipas/capturas/home-d.jpg) |
| Equipa livre com dono administrador | [390 px](clubes-e-equipas/capturas/club-m.jpg) | [1440 px](clubes-e-equipas/capturas/club-d.jpg) |
| Dono sem acesso ao clube | [390 px](clubes-e-equipas/capturas/orphan-m.jpg) | [1440 px](clubes-e-equipas/capturas/orphan-d.jpg) |
| Clube arquivado | [390 px](clubes-e-equipas/capturas/archive-m.jpg) | [1440 px](clubes-e-equipas/capturas/archive-d.jpg) |
| Visita por ligação | [390 px](clubes-e-equipas/capturas/guest-m.jpg) | [1440 px](clubes-e-equipas/capturas/guest-d.jpg) |

A galeria local acrescenta a home completa, a comparação por tamanho, os estados com acesso limitado, a mudança de equipa, as páginas de planos e roadmap e os temas claro e escuro. A matriz local tem 62 cenários com três larguras por cenário, 320, 390 e 1440 px. O tema do site é claro. O tema da aplicação segue a preferência em modo `standard`. Em cada visita foi alterada a largura após a abertura e aguardada a estabilização da página.

### Percursos observados

1. **Organizador sem equipa.** Em `/onboarding`, a tecla Espaço selecionou «Capitão ou treinador». Depois de guardar o papel, recarregar retomou os objetivos. Foi possível avançar ao contexto, voltar e saltar o questionário no passo 2. A Arena abriu em «Cria a tua equipa».
2. **Primeira convocatória.** «Criar equipa» → «Amigos de Quinta» com identificador sugerido → «Criar convocatória» → título, local, data e hora → «Rever convocatória» → «Criar convocatória». A confirmação «Convocatória criada sem convites» abriu o caminho para `/arena/events/[id]`. A consulta local devolveu uma equipa, um evento, zero clubes associados e zero atletas no plantel. Não houve mensagens ao plantel. Abertura e cancelamento de «Criar clube» preservaram a equipa livre e o evento.
3. **Intenção de clube.** Numa segunda conta, escolher «Gerir um clube» com Espaço e guardar com Enter persistiu `captain`, `onboardingCompleted=true` e `survey_v1.managementIntent=club`. A consulta encontrou zero equipas próprias e zero vínculos a clubes. A saída foi a Arena sem equipa. A continuidade desta intenção depois de criar equipa é trabalho da etapa 1. `team`, `club` e `undecided` são valores opcionais de `managementIntent` e o servidor rejeita a combinação com `athlete`. A função de conta não é fonte de propriedade.
4. **Atleta e convidado.** O atleta entrou sem respostas opcionais, sem criar um clube. A ligação pública do jogo recém-criado mostrou o mural e «Confirmar presença», sem chat nem dados competitivos ou financeiros internos. Não foi enviada uma confirmação em nome de terceiros.
5. **Troca de equipa.** O seletor mudou de Vale do Rio FC para Sub-19. O contexto passou a identificar o clube autorizado e `/arena/club` abriu o respetivo calendário. Voltar à equipa independente recuperou o treino dessa equipa. O acesso direto a um clube sem pertença devolveu «Clube não encontrado». O clube arquivado apresentou o aviso de leitura e não ofereceu novos jogos.

### Acesso, texto e ligações

`isAppLaunched()` só abre o acesso geral com `APP_LAUNCHED=true`. No modo limitado, `siteAccess` avalia a sessão e a elegibilidade. `entryDestination` orienta a navegação. O layout protegido volta a verificar a sessão e a elegibilidade. O layout da Arena verifica o onboarding. A presença de um cookie, de um papel ou de uma intenção não substitui estas verificações.

| Acesso | Conta | CTA principal da home e plano gratuito | Destino final |
| --- | --- | --- | --- |
| Aberto | Visitante | Começar grátis | `/auth` |
| Aberto | Sessão com entrada concluída | Ir para a Arena ou Arena | `/arena` |
| Aberto | Sessão incompleta | Ir para a Arena | `/arena` → `/onboarding` |
| Limitado | Visitante ou sessão sem elegibilidade | Entrar na lista de espera | `/waitlist` |
| Limitado | Convidado elegível com sessão | Arena | `/arena` com as guardas habituais |
| Limitado | Sessão do convidado entretanto perdida | Lista de espera | `/waitlist` |

Foram ativados dez CTAs por teclado em duas instâncias locais de produção. Os estados de convidado elegível e perda da sessão foram verificados por testes da função de destino. Não foi consultada uma lista Notion real. Sem configuração do serviço, o ensaio de produção recusa a elegibilidade. Em desenvolvimento o verificador pode aceitar a conta se a consulta falhar.

Nos dez ensaios de rotas verificaram-se os regressos de `/auth` e `/onboarding` para a Arena, a retoma da entrada incompleta, a proteção de um clube sem sessão e com sessão não elegível, os três redirecionamentos da tabela e os dois destinos comerciais. No site, os pedidos de planos pagos seguem para a lista geral. O parâmetro preservado não ativa o plano, nem garante reserva de uma oferta.

| Origem | Destino observado |
| --- | --- |
| `/ia?campaign=clube` | `/ai?campaign=clube` |
| `/equipas/vale-rio-fc?ref=base` | `/teams/vale-rio-fc?ref=base` com 404 esperado para uma equipa não publicada |
| `/arena/calendar` | `/arena/events?view=calendar` |
| Básico | `/waitlist?plan=basic`. As ligações de Amador e Pro usam a mesma página com `amateur` e `pro` |
| Campeão | `/contact?plan=champion#champion` com âncora presente |

### Contratos que as etapas seguintes devem preservar

| Critérios | Contrato e prova | Trabalho seguinte |
| --- | --- | --- |
| CE-01, 10 | A home V5 já apresenta Equipa independente e Clube antes dos planos. O Secretário aparece em piloto e as mensagens exigem revisão humana. A FAQ esclarece a lista geral. | Rever a hierarquia, FAQ e páginas relacionadas nas etapas 3 e 4. Medir a compreensão com pessoas. |
| CE-02, 03, 12 | Primeira convocatória, retoma, salto e intenção de clube verificados acima. `src/lib/onboarding.ts` e `onboarding.actions.ts` validam conta, papel e questionário. | Reutilizar o campo existente e orientar a criação ou seleção sem tornar o clube obrigatório. |
| CE-04, 05 | `teams.club_id` é opcional. `createClubWithTeam` cria clube, administrador, associação e primeira época na mesma transação. `attachTeamToClub` exige admin do clube e dono da equipa livre e ativa. Atualiza a equipa existente. A quota conta equipas ativas de que a pessoa é dona. | Repetir com duas equipas independentes e comparar todos os dados históricos antes e depois da associação. |
| CE-06, 07 | A autorização está em `clubs.actions.ts`, `club-calendar.ts` e `team-authz.ts`. Nos ensaios PostgreSQL, duas associações concorrentes não duplicam o efeito. A leitura de jogos exige membro do clube e vínculo à equipa como dono, staff ou atleta. O dono vinculado cria jogos. O admin gere épocas e adversários. Um jogo só pode ligar-se a uma convocatória da mesma equipa, com unicidade de ambos os lados. | O seletor explícito entre vários clubes fica na etapa 2. Sem equipa associada, o código anterior ainda pode escolher o primeiro clube de que a pessoa é membro quando não é dona da equipa. |
| CE-08 | O mural e o chat são distintos. Verificados convidado sem chat, atleta pendente com a conversa bloqueada, atleta confirmado com pagamento consultável e chat, organizador com acesso. | Ampliar a verificação de convites, dispositivos e falhas externas. |
| CE-09 | O arquivo do clube mantém a atividade recreativa. A transferência de equipa não concede pertença ao clube. A página pública requer publicação explícita. Os testes de integração cobrem propriedade, rascunho, conflito de versão, arquivo e retirada. | Repetir os casos completos de transferência e publicação na etapa 5. |
| CE-11 | PT, EN, ES e FR verificados por amostragem nos textos e estados alterados. 186 medições sem excesso horizontal da página, incluindo 320 px. Foram corrigidos alvos de 36 px na área do clube e de 36 e 38 px no formulário de equipa. | A amostra de teclado e capturas não certifica WCAG, leitores de ecrã nem comportamento em dispositivos físicos. |

Decisões revistas nos ADR [0002](../adr/0002-ably-realtime-event-chat.md), [0004](../adr/0004-competitive-calendar.md), [0005](../adr/0005-club-calendar-authorization.md), [0006](../adr/0006-team-staff-and-roster.md), [0007](../adr/0007-club-and-team-lifecycle.md) e [0010](../adr/0010-team-pages.md). O [ADR 0012](../adr/0012-journey-and-club-structure.md) continua proposto. Não se concedeu acesso estrutural adicional.

#### Disponibilidade reconciliada

- `src/constants/plans.ts` fixa os máximos de equipas em 3, 5, 10, 25 e 999, na ordem Grátis, Básico, Amador, Pro e Campeão. O valor interno de Campeão não é uma oferta pública. O Grátis apresenta 25 atletas por equipa e 10 eventos mensais. A criação e a reativação continuam sujeitas aos limites reais.
- `FEATURES.clubCalendar` está ativo. A equipa associada só abre automaticamente um clube com o mesmo identificador entre as pertenças devolvidas pelo servidor. O novo estado «Sem acesso ao clube» elimina uma proposta de criação impossível para o dono sem vínculo. O acesso a outros clubes autorizados mantém-se pelas ligações explícitas.
- `FEATURES.eventChat` aparecia a falso, embora os dois detalhes de convocatória já mostrassem a conversa de acordo com o ADR 0002, o contexto de produto e a [validação anterior](convocatorias-v5.md). A configuração passou a refletir o percurso existente e ambas as vistas usam a mesma decisão de apresentação. Com o controlo desligado desaparecem o separador, a dica e as consultas do hook. Os pagamentos usam o estado de confirmação independentemente do chat. As autorizações no servidor não mudaram. Não foi exercitado o transporte Ably real. O roadmap evita prometer chat a todos.
- `rankings`, `seasonHistory`, `playerChat`, `fines` e `teamBalancer` continuam a falso. Estas opções de apresentação não são uma garantia de bloqueio de rotas nem uma autorização. As áreas de classificações e histórico mantêm os percursos antigos.

### Verificação e limites

A cópia isolada da V5 passou em `pnpm lint` com 11 avisos anteriores, `pnpm ts-check`, `pnpm test` com 1 336 testes em 139 ficheiros e `pnpm build` com o aviso conhecido de Keyv via Ably. Usaram-se PostgreSQL local descartável, `JOGABOLA_TEST_DATABASE_URL` e `TEAM_PAGE_DISPOSABLE=1`. Não foram usadas credenciais de produção. O primeiro grupo de regressões reproduziu sete falhas antes das correções. Os 89 testes focados finais passaram. As capturas foram consolidadas entre iterações da mesma cópia, repetindo os estados afetados pelas correções.

| Ronda | UI | Negócio | Resultado |
| --- | --- | --- | --- |
| 1 | 9,3 | 9,4 | Corrigir a promessa do arquivo, a repetição do título, a etiqueta da associação, os alvos de toque e a divergência do chat. |
| 2 | 9,8 | 10 | Aprovada a referência técnica. Revisores independentes confirmaram as correções através do código e das provas locais. A execução dos testes e a captura da matriz couberam ao responsável pela implementação. |

#### Recorte para revisão sobre o PR #63

A árvore isolada contém os ajustes da etapa 0, os contratos e 28 capturas de referência. Os componentes públicos da V5 e outras alterações de perfil, plantel e staff continuam em preparação local. As chaves `touchline.game` e `insideGame.limits` ficam cobertas pelos testes de disponibilidade para a integração da V5. A interface pública antiga da base ainda não as apresenta. O texto da FAQ, o onboarding e a Arena usam os respetivos componentes da base.

**Medição.** Ponto de partida técnico com as ligações e estados acima. Os eventos existentes incluem `landing_cta_clicked`, `onboarding_role_selected`, `team_created` e `event_created`. Não se recolheram dados de utilização, taxas de conversão, tempos de utilizadores reais ou confirmação por outro atleta. A medição do funil por intenção depende de consentimento, de lançamento autorizado e da etapa 6. A ativação da expansão da Arena continua pendente de validação de campo.
