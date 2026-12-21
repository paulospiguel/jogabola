# JogaBola — a jornada no futebol (visão de produto, negócio e experiência)

20 de dezembro de 2026 · Direção de produto solicitada pelo fundador · Implementação por iniciar

**Proposta de marca:** «O futebol é uma jornada. O JogaBola acompanha a tua.» É uma hipótese de posicionamento a validar, não uma afirmação de mercado nem substituição imediata da homepage. Comunicar primeiro a utilidade concreta: organizar jogos, confirmar presenças, gerir equipas e acompanhar a evolução. Manter a entrada gratuita e a primeira convocatória sem fricção.

Fontes: [Product](../../../.agents/context/PRODUCT.md), [Context](../../../.agents/context/CONTEXT.md), [Clube e Equipa](2026-12-20-clubes-e-equipas-jornadas.md), [ADR 0007](../../adr/0007-club-and-team-lifecycle.md), [ADR 0008](../../adr/0008-public-player-profile.md), [ADR 0010](../../adr/0010-team-pages.md), [ADR 0011](../../adr/0011-observability.md), [ADR 0012 — proposta técnica e guardas](../../adr/0012-journey-and-club-structure.md). [Plano](../plans/2026-12-20-jornada-futebol.md).

## 1. Visão: três jornadas, uma identidade pessoal

A pessoa não é apenas um utilizador com uma função; pode iniciar e desenvolver várias relações com o futebol. A jornada é a perspetiva de evolução e histórico, não um objeto obrigatório de autorização nem uma sequência linear. A experiência deve funcionar para quem joga ocasionalmente, gere uma equipa independente ou assume responsabilidades competitivas. O produto acompanha a pessoa quando ganha novas responsabilidades, muda de clube ou deixa de jogar.

| Jornada | Unidade | Valor para o utilizador |
| --- | --- | --- |
| A minha jornada | Pessoa/conta | Memória desportiva, evolução, funções assumidas, historial verificável e partilhável sob controlo da pessoa. |
| Jornada da Equipa | Equipa, independente ou associada | Identidade do grupo, plantel, convocatórias, presenças, staff, resultados quando efetivos, épocas quando aplicáveis e marcos. |
| Jornada do Clube | Clube e estrutura autorizada | Evolução institucional, Equipas/escalões, épocas, calendário competitivo, mudanças estruturais e operação coordenada. |

Uma pessoa pode exercer funções distintas em paralelo. Não obrigar alguém a ser atleta para organizar futebol; não obrigar uma Equipa a pertencer a um Clube. Uma Equipa não perde identidade/histórico quando se associa. Um Clube não passa a deter o histórico pessoal ou a propriedade de todas as suas Equipas.

### Papéis, vínculos e experiências

| Perspetiva | O que o utilizador faz | Histórico/indicadores possíveis |
| --- | --- | --- |
| Atleta | Joga, confirma presenças, desenvolve habilidades, procura oportunidades | Equipas e passagens, confirmações, presenças realmente registadas quando houver fonte, posições, evolução de autoavaliações e resultados individuais suportados. |
| Capitão / Organizador | Organiza jogos/treinos, gere convites, custos e ligações ao grupo | Convocatórias efetivamente criadas por si (se atribuição segura disponível), eventos concluídos, períodos de organização/gestão e continuidade das Equipas. |
| Staff humano | Treina, dirige, apoia finanças/secretaria ou outra função | Funções, Equipas e intervalos comprovados, atividades próprias quando atribuíveis; não confundir com resultados de toda a Equipa. |
| Dono/Gestor da Equipa | Define estrutura, autoriza staff, assegura a operação | Períodos de propriedade/gestão (se evidência), Equipas criadas, marcos e histórico de gestão. |
| Dono/Admin do Clube | Coordena estrutura clubística, épocas, Equipas e calendário | Períodos de responsabilidade, Clubes criados ou administrados quando comprovados, épocas e Equipas associadas, marcos e progresso autorizado. |
| Outros (futuro) | Árbitro, adepto, scout, etc. | Só após validação própria; não anunciar funções não implementadas. |

Capitão/Organizador é uma intenção/experiência, Dono da Equipa é propriedade persistida, Staff tem privilégios delegados e Atleta tem vínculo. Dono do Clube e Admin não são sinónimos. Um gestor pode ser atleta da mesma Equipa ou de outra, staff de várias Equipas e/ou Dono de um Clube. O papel de conta atual captain/athlete continua útil como intenção principal de onboarding; não criar contas distintas, papéis globais com privilégios ou acesso implícito através da seleção. O contexto ativo e a autoridade são independentes da jornada.

**Exemplo sintético:** Ana inicia a atividade numa Equipa recreativa, cria uma Equipa feminina, passa a Staff de outra Equipa e mais tarde cria um Clube com a primeira Equipa elegível; ainda joga noutra. A sua história agrega os seus próprios percursos e os marcos pessoais autorizados, mas cada espaço tem operação e história próprias. Não é uma progressão obrigatória nem uma promoção automática de permissões.

## 2. A minha jornada — UX e fonte da verdade

A Arena mantém como entrada operacional tarefas agora (confirmar presença, criar convocatória, resolver pendências). A nova secção «A minha jornada» representa o passado e evolução, acessível no perfil/navegação em qualquer contexto, incluindo contas sem Equipa. Não enterrar a ação principal num feed social nem impor perfil completo para confirmar um jogo. Proposta de rota privada: /arena/journey (validar convenções de navegação). Reutilizar perfil existente, não criar outro perfil por função.

- Cabeçalho: identidade, atividade atual e contextos/funções efetivos, sem badges de funções imaginárias; opt-in de objetivos (ex.: quero voltar a jogar, organizar, desenvolver-me como treinador, gerir Clube). Objetivos são editáveis e não conferem permissões.
- Perspetivas/filtros: «Tudo», «Atleta», «Organização», «Staff», «Clubes» de acordo com vínculos/histórico disponível. Sem tabs vazios para promessas futuras. Um utilizador sem vínculo recebe sugestão adequada de ação, incluindo aceitar convite.
- Resumo honesto: indicadores com denominador/período e significado explícito. Distinguir confirmação de presença de participação efetivamente registada; uma confirmação passada não prova que jogou. Resultados, golos, assistências, jogos arbitrados e evolução de habilidades só quando há dados reais equivalentes; ausência de dados não é zero.
- Linha temporal: ordenar por data efetiva conhecida, permitir filtros por função/período e expandir marco. Primeiros registos, passagens, criação/associação/entrada/saída/transferência quando comprovados. A identidade pessoal acompanha a pessoa; preservar a história da organização mesmo se a pessoa sair.
- Origem de cada marco: «Registado no JogaBola» (fonte comprovável e autorizada) ou «Declarado por ti» (informação introduzida manualmente). «Verificado» não significa certificação de federação, identidade ou desempenho. Não atribuir ao utilizador ações de terceiros nem datas de carreira desconhecidas. Nunca duplicar eventos relacionados nem somar o mesmo marco em múltiplas perspetivas como total geral.
- Visibilidade: privado por omissão para a nova jornada, reusar a página pública de jogador /j/[handle] e respetivos controlos; novos campos de staff/gestão não ficam públicos automaticamente. Publicação seletiva mediante decisão específica por campo e autorização; privacidade e idade do ADR 0008 (18+) mantidas, sem exposição de menores, membros, mensagens, pagamentos, localização sensível ou dados privados do Clube/Equipa. Possibilidade de corrigir entradas declaradas; remoção, arquivo, eliminação de conta e manutenção de registos partilhados seguem ADRs existentes e decisão de retenção antes de criar novo histórico persistente.

As passagens declaradas atuais são apenas passagens de atleta com nome e anos. Não transformar silenciosamente todas em períodos de propriedade/Staff. Para evolução mais completa, primeiro projetar dados existentes e depois avaliar um registo de vínculos/períodos/marcos com proveniência. Se não existir evidência histórica, mostrar «Sem dados registados» e permitir declarar história, identificando-a como tal. Não reconstruir o passado com ficção.

## 3. Jornada do Clube — estrutura e operação

O problema atual está confirmado no código: /arena/club/[clubId] renderiza ClubCalendar; ClubShell só oferece Calendário e Definições; ClubSummary.ownedTeams contém exclusivamente Equipas cujo dono registado é o utilizador; filtros de calendário são derivados dos fixtures existentes (logo Equipas sem jogo ainda podem não aparecer). Não usar ownedTeams ou jogos como inventário integral do Clube.

### Navegação proposta

| Área | O que mostra | Objetivo |
| --- | --- | --- |
| Visão geral (entrada padrão) | Nome, época ativa, resumo das Equipas visíveis, estado, próximos jogos autorizados, ações pendentes efetivamente conhecidas | Entender rapidamente a estrutura e a próxima ação; sem métricas inventadas. |
| Equipas (nova aba prioritária) | Inventário estrutural autorizado, independentemente de terem jogos, filtros por classificação/escalão/estado; criar, associar e abrir Equipas elegíveis | Gerir a estrutura do Clube, e entrar na gestão operacional da Equipa com autorização própria. |
| Calendário | Jogos competitivos existentes, época/adversário e filtros por Equipas autorizadas | Preservar criação/ligação a convocatória e links existentes. |
| Eventos (etapa posterior, se útil) | Vista consolidada das convocatórias/recreativas apenas das Equipas às quais o utilizador tem acesso | Não duplicar jogo competitivo ligado a uma convocatória; não criar segunda entidade de evento nem prometer acesso global. Neste momento eventos são operação de Equipa; o Clube tem calendário competitivo. |
| Definições | Épocas, adversários, dados de Clube, ciclo de vida e transferência nos termos existentes | Decisões de âmbito do Clube. |

Visão geral proposta na rota base /arena/club/[clubId], com Calendário em /calendar e novo /teams (nomes de rota em inglês). Preservar /fixtures/new, detalhe de fixture, /settings, entradas antigas, estado de filtros e semântica de chamadas existentes; auditar e atualizar links que tinham a rota base por destino de calendário. Mobile-first; no desktop sidebar/layout próprios e sem tabs concorrentes. Permitir regressar ao Clube depois de entrar numa Equipa; não inferir que mudar Equipa ativa muda o Clube deliberadamente selecionado. Validar o ClubTeamWatcher existente para respeitar a escolha de contexto.

### Aba Equipas — solução em duas entregas

Entrega inicial, sem alterar autorizações: listar **todas as Equipas vinculadas ao Clube que o utilizador já pode ver** (propriedade, staff ou plantel mais pertença ao Clube, conforme acesso aplicável), incluindo sem fixtures. Mostrar só campos autorizados: nome, logotipo se permitido, categorias/estado, e atalhos para gestão/leitura; contagem "Equipas a que tens acesso" quando não há acesso estrutural integral. Um membro pode não ver nenhuma e isso não significa que o Clube esteja vazio.

Entrega estrutural seguinte (depende de aceitar contrato próprio de autorização do ADR 0012): Dono/Admin do Clube vê inventário estrutural de todas as Equipas associadas, incluindo as de outros donos, **somente** nome/classificação/estado de associação e campos mínimos aprovados; não recebe automaticamente acesso a plantel, atletas, staff, pagamentos, eventos privados, propriedade ou jogos competitivos. Só o Dono/Staff autorizado pode gerir uma Equipa. Um membro normal só vê Equipas onde tem vínculo autorizado, sem enumeração/contagens de outras. A UI distingue «Gerir equipa», «Ver equipa» e «Estrutura do clube — acesso à operação não atribuído». Consultas e DTOs separados, com guardas server-side, não esconder dados já enviados ao cliente.

Exemplo conceptual de vista, dados ilustrativos apenas para explicar o comportamento, não mockup de produção:

| Equipa | Escalão | Competição/composição | Nível | Ação |
| --- | --- | --- | --- | --- |
| Seniores A | Sénior | Masculina | Competitivo | Gerir equipa (se Dono/Staff autorizado) |
| Seniores Feminina | Sénior | Feminina | Competitivo | Gerir equipa (se autorizada) |
| Sub-19 | Sub-19 | Mista/Conforme categoria escolhida | Formação | Abrir quando autorizada |
| Veteranos | Veteranos | Não definido | Recreativo | Ver dados estruturais (Admin sem vínculo) |

Classificação deve ser opcional, independente e **multidimensional**: escalão etário (Sub-19/Sénior/Veteranos/outro), quadro competitivo/composição (Feminina/Masculina/Mista/Não definido/outro), nível (recreativo/amador/competitivo/formação/outro). Seniores e Feminina não são categorias mutuamente exclusivas. Não derivar género, idade ou identidade de atletas a partir da classificação da Equipa; não impor equipas de formação a clubes. O código atual já tem tags multi-select, categorias fornecidas por listTeamCategories e defaults recreational/amateur/veterans. Começar por reutilizar tags existentes, sem criar um segundo catálogo de categorias ou migração; se filtros e estrutura por dimensão forem validados, especificar modelo tipado e migração segura. A edição de tags/dados da Equipa segue guardas atuais; classificação organizacional própria de Clube atribuível por Admin (sem editar dados da Equipa alheia) só após decisão específica. Sem criar duplicados quando várias Equipas partilham a mesma classificação.

### Criar Clube e associar Equipas existentes

**Pergunta explícita:** «Já tens outras equipas. Quais queres associar a este clube?» Converter associação em evolução da estrutura, não numa conversão obrigatória ou transferência de propriedade.

1. Pessoa indica intenção de gerir Clube. Se não tem Equipa elegível, orientar a criação da primeira Equipa; não prometer criação de Clube vazio. Pode desistir mantendo Equipa independente.
2. Escolher primeira Equipa livre e ativa da qual é Dono. Mostrar o nome do Clube/Equipa, efeito e preservação de dados. Confirmar. O serviço atual createClubWithTeam cria Clube, associação e primeira época numa transação.
3. Após sucesso, carregar novamente listAttachableTeams (ativas, livres, de que é Dono); se houver outras, mostrar diálogo opcional (nenhuma selecionada por omissão) com seleção múltipla, categorias se autorizadas, «Associar selecionadas» e «Agora não». A primeira Equipa já consta; não listar Equipas de outro Clube, arquivadas, de Staff/atleta sem propriedade ou de outra conta. Se zero elegíveis, seguir diretamente para Visão geral.
4. Submeter cada associação explícita ao Clube de destino autorizado (reusar attachTeamToClub). Admin e Dono da Equipa obrigatórios, equipas livres e ativas, Clube ativo; verificar servidor por operação com lock e guarda club_id IS NULL. Mostrar resultados por Equipa; sucesso parcial mantém Clube e ligações concluídas, falha não elimina o Clube, repetir apenas as restantes e nunca duplicar. Se já associada ao mesmo Clube por execução anterior, reconciliar estado autorizado sem voltar a escrever. Se associada noutro Clube, bloquear. Não alegar atomicidade de todo o lote. Não alterar propriedade, staff, plantel, convocatórias, pagamentos, história, ID, quotas ou publicações sem decisão explícita.
5. A pessoa aterra no Clube com a lista de Equipas. Disponibilizar «Associar equipa existente» permanentemente na aba Equipas para elegíveis (ou voltar a abrir este diálogo), sem pressão nem CTA enganador. «Criar equipa neste clube»: reutilizar criação de Equipa e limites do Dono, mostrar destino explícito e associar com autorização; para criação+associação atómica avaliar composição server-side de serviços existentes. Se inicialmente forem duas operações, divulgar que falha de ligação deixa Equipa independente e permitir retoma sem nova criação. Sem alterar regras de propriedade, faturação, convites a donos de outras contas ou migração/desassociação/transferência entre Clubes.

## 4. Estratégia comercial

O diferencial a testar não é dizer que «somos uma rede social do futebol»; é combinar utilidade diária, crescimento da identidade desportiva e gestão multi-equipa. A jornada cria continuidade; a Arena resolve trabalho hoje; a IA poupa esforço a quem organiza. Não concorrer desde início com sistemas profissionais de scouting, federativos ou ERPs.

Aquisição e expansão propostas:

| Segmento | Entrada e valor inicial | Expansão/receita (hipótese, não preço aprovado) |
| --- | --- | --- |
| Atleta / convidado | Confirmar presença sem obstáculos; perfil/jornada pessoal gratuita e partilhável nos termos existentes | Retenção pessoal, convites a Equipas e recomendação; deixar acesso às próprias informações e histórico básico gratuito. |
| Organizador de Equipa independente | Criar primeira convocatória rapidamente, confirmar e dividir custos | Pagar por capacidade e automação útil: lembretes, comprovativos, relatório, gestão de mais Equipas; planos atuais são fonte durante validação. |
| Staff e gestores | Usar fluxos do clube/equipa autorizado; não lhes cobrar por exercer uma função delegada | O responsável que recebe o valor paga a capacidade/serviços, não cada atleta/staff que usa. |
| Clube | Estrutura de Equipas/escalões e época, visibilidade e coordenação | Explorar plano clube por capacidade, gestão multi-equipa, relatórios consolidados autorizados, staff virtual e quotas de IA. Evitar cobrança duplicada ao Dono da Equipa/Clube. |
| Futuro: descoberta/scouting | Atletas opt-in e Equipas encontram necessidades reais de posição/região/nível | Hipótese de monetização B2B posterior, validação de privacidade, elegibilidade e moderação; não vender ou publicitar dados pessoais. |

Não usar histórico como lock-in artificial. Não cobrar para permitir ver o próprio percurso básico ou para garantir consentimento, segurança, autorização ou preservar a história. Relatórios avançados/exportações coletivas e insights podem ser planos pagos se comprovado valor; portabilidade pessoal e direitos de dados não são receita. O modelo atual fatura/conta quotas pelo Dono da Equipa e planTier da conta, não pelo Clube. Associar Equipa não cria uma nova Equipa nem muda o titular. Plano comercial centrado em Clube e limites alternativos exigem decisão de billing específica, comparações e migração compatível; não alterar plano/preços neste trabalho.

### Linguagem comercial e website

Testar duas camadas, não substituir promessa operacional por texto vago:
- Marca: «O futebol é uma jornada. O JogaBola acompanha a tua.»
- Valor explícito hoje: «Organiza jogos e treinos, confirma presenças e gere a tua equipa ou clube.»
- Pessoas: «Joga. Organiza. Faz parte.» / «A tua história no futebol, num só lugar.» (esta última somente quando área de jornada e cobertura estiverem disponíveis).
- Equipas/Clubes: «Começa com uma equipa. Constrói a tua história. Faz crescer o teu clube quando precisares.»
- CTA principal «Começar grátis» e demonstração do fluxo de primeira convocatória. CTA contextual «Jogar»/«Organizar»/«Gerir um clube» encaminha para intenção, não novas contas/permissões. O website continua a distinguir as duas formas de gestão da especificação anterior; uma camada de jornada não elimina a prova funcional. Não prometer carreiras verificadas completas, IA autónoma ou funcionalidades futuras.

Referências de mercado (não prova de procura nem paridade a copiar): [TeamSnap](https://www.teamsnap.com/sports-organizations) mostra valor operacional de várias equipas/divisões numa plataforma para organizações; [Strava — histórico de atividades](https://support.strava.com/pt/articles/15402014-ver-o-seu-historico-de-atividades-no-strava) mostra utilidade de uma história pessoal que cresce com a prática. O posicionamento combinado do JogaBola é hipótese; validar com utilizadores e não afirmar exclusividade ou números de mercado.

### Hipóteses e medição

Preservar métrica principal de Equipas ativas semanalmente do [ADR 0011](../../adr/0011-observability.md); complementos por coortes com denominadores, exclusões e janela:
- Ativação atleta: primeira confirmação elegível; consulta da jornada e edição voluntária de um objetivo, retorno em 4 semanas. Não confundir confirmação com presença efetiva.
- Organizador: tempo até primeira convocatória, primeira confirmação por outro participante, proporção de organizadores que regressam e organizam novamente.
- Clube: relação entre criação e primeira/segunda associação (sem objetivo artificial de ter sempre duas), primeiro jogo competitivo, Equipas com estrutura preenchida e uso semanal de consulta/ação real no Clube; retenção de Clubes por época.
- Expansão: utilizadores com mais de um vínculo efetivo (sem contar escolha de intenção), relação entre necessidades de capacidade e conversão paga, tempo poupado ao staff, receita e margem por organização quando faturação existir. Não confundir interesse com subscrição.
- Validar protótipos com 5–8 pessoas de cada perfil prioritário (organizador recreativo, responsável de Clube, atletas/staff quando a jornada for testada); metas indicativas a calibrar com baseline: pelo menos 4 de 5 completam o percurso crítico sem ajuda, não aumentar passos/tempo até primeira convocatória, e observar se a história gera regresso real. Registar viés, tamanho da amostra e feedback. Não tratar como resultados obtidos.

Medir com dados operacionais agregados autorizados e Statsig apenas consentido, seguindo ADR 0011. Não enviar IDs internos nem dados de carreira privados, género/idade de atletas, valores, nomes ou texto livre para telemetria. Não adicionar infraestrutura nova para a jornada.

## 5. Critérios de aceitação de produto

| ID | Resultado verificável |
| --- | --- |
| J-01 | Conta pode começar como atleta/organizador e exercer várias funções reais em espaços autorizados; sem conta nova, sem mudança de privilégios por escolha de intenção. |
| J-02 | Arena continua a resolver primeira tarefa, e «A minha jornada» mostra apenas dados do próprio com estados honesto e filtros relevantes. |
| J-03 | Histórico separa declarado, registado e desconhecido; confirmação passada não é presença real; ações de terceiros não são creditadas ao gestor. Não duplicar registos nem expor info de terceiros. |
| J-04 | Clube criado com primeira Equipa elegível, época inicial; outras Equipas são propostas explicitamente, sem seleção automática e com «Agora não». |
| J-05 | Associação múltipla: resultados por Equipa e retoma segura; apenas Dono/Admin com Equipa livre/ativa, IDs e história preservados, sem novas quotas ou transferência. |
| J-06 | Visão geral do Clube mostra Equipas autorizadas sem depender de fixtures, e contagens não confundem acesso parcial com total do Clube. Aba Equipas permite abrir/associar de forma contextual; links e calendário preservados. |
| J-07 | Se autorização estrutural adicional for aprovada: Dono/Admin vê catálogo mínimo de Equipas do Clube, membro sem vínculo não enumera outras; privado não é devolvido em DTO e escrita continua separada. |
| J-08 | Classificações/escalões opcionais coexistem sem duplicar Equipas, sem deduzir atributos pessoais e sem novo catálogo obrigatório. |
| J-09 | Histórico pessoal privado por omissão, perfil público existente opt-in 18+; não publicar novas funções ou espaço privado automaticamente, nem alterar regras de arquivo/eliminação. |
| J-10 | Website utiliza o conceito com promessa concreta e estados reais; não altera planos, não exige Clube, nem impõe história completa aos convidados/atletas. |
| J-11 | Estado de associação, primeira convocatória, estatísticas da jornada e conversão só reportados com fonte e coorte, consentimento e versão do evento; não confundir valor com cliques. |
| J-12 | Paridade PT/EN/ES/FR, mobile-first/desktop, acessibilidade, estados de loading/erro/vazio/parcial, contexto de equipa e clube visíveis; QA de regressão em percursos autorizados e não autorizados. |

## Fora de âmbito imediato

Novo sistema de perfis por função, criação automática de Clube, mudança de faturação, ledger de toda ação/clique, social feed, rankings de reputação de gestores, scouting, redes de transferência, publicação pública de Clubes, novas ligas/federações, integração externa de carreira e métricas avançadas de IA indiscriminadas. Só avançar após o plano faseado e decisões formais de privacidade, autorização, modelo de dados e negócio.
