# Clube e Equipa — definição, onboarding e comunicação

20 de dezembro de 2026 · Especificação de produto e UX · Implementação por iniciar

**Objetivo:** permitir que uma pessoa compreenda, sem conhecer a arquitetura do JogaBola, se deve começar por uma equipa independente ou por um clube, como evoluir e onde executar cada tarefa. Não obrigar um grupo recreativo a criar uma estrutura que não precisa.

Fontes canónicas: [Product](../../../.agents/context/PRODUCT.md), [Context](../../../.agents/context/CONTEXT.md), [ADR 0004 — calendário competitivo](../../adr/0004-competitive-calendar.md), [ADR 0005 — autorização](../../adr/0005-club-calendar-authorization.md), [ADR 0006 — staff](../../adr/0006-team-staff-and-roster.md), [ADR 0007 — ciclo de vida](../../adr/0007-club-and-team-lifecycle.md), [ADR 0010 — páginas de equipa](../../adr/0010-team-pages.md). [Plano de implementação](../plans/2026-12-20-clubes-e-equipas.md).

## Continuidade da visão

A [especificação da jornada no futebol](2026-12-20-jornada-futebol.md) amplia a visão de produto: uma pessoa pode acumular experiências de Atleta, organização, Staff e gestão de Clube com a mesma conta. Este documento conserva a operação inicial, papéis de conta, clareza Clube/Equipa e critérios de aceitação. A nova aba Equipas e associação opcional de outras Equipas após sucesso da primeira são especificadas na fase 1 do [plano de jornada](../plans/2026-12-20-jornada-futebol.md). A proposta de acesso estrutural adicional é separada e depende de aceitação ([ADR 0012](../../adr/0012-journey-and-club-structure.md)); não se alarga o acesso aos dados operacionais.

## 1. Modelo mental e posicionamento

**A equipa é onde se joga e se organiza o dia a dia; o clube é onde se organiza a estrutura desportiva de uma ou mais equipas.** Nenhum destes conceitos é um papel de conta ou um plano de subscrição.

```mermaid
flowchart TD
    A["Conta JogaBola"] --> T["Equipa independente: Amigos de Quinta"]
    A --> T2["Equipa independente: Futebol de Domingo"]
    A --> C["Clube: AC Exemplo"]
    C --> S["Equipa: Seniores"]
    C --> J["Equipa: Sub-19"]
    T -. "Associação opcional, se elegível" .-> C
```

As setas a partir da conta representam espaços aos quais a pessoa tem acesso autorizado, não propriedade automática. Uma equipa não pode pertencer simultaneamente a dois clubes; a associação opcional mantém a mesma equipa (não é uma cópia).

| Pergunta | Equipa independente | Clube com equipas |
| --- | --- | --- |
| Para quem? | Amigos, grupo de futebol semanal, equipa sem estrutura clubística | Clube desportivo, academia, equipa que precisa de calendário competitivo estruturado |
| O que organizo? | Plantel, convites, jogos/treinos, presenças, pagamentos e histórico | Épocas, adversários e jogos competitivos por equipa; cada equipa continua a gerir o seu dia a dia |
| Preciso de mais de uma equipa? | Não; posso gerir várias sem clube | Não; posso começar com uma equipa e adicionar outras autorizadas |
| Tenho de mudar de conta ou recriar a equipa? | Não | Não; associar uma equipa elegível preserva a identidade e os dados |
| Quem pode gerir? | Dono e staff nos limites dos privilégios | Dono/admin do clube para operações clubísticas; permissões da equipa verificadas separadamente |

### Exemplos reais de utilização (nomes fictícios)

1. **Amigos de Quinta:** 18 jogadores alugam um campo, confirmam presença e dividem custos. Criam uma equipa independente; nunca precisam de clube para estas tarefas.
2. **Dois grupos do mesmo organizador:** uma equipa de quinta e outra de domingo. O organizador gere ambas na mesma conta, sem relação de clube. A quantidade não altera o modelo.
3. **AC Exemplo:** um responsável coordena Seniores e Sub-19 em várias épocas e adversários. Cria o clube com uma primeira equipa elegível, associa a segunda se tiver autorização e usa o calendário do clube. Cada equipa tem plantel, convocatórias e pagamentos próprios.
4. **Equipa única competitiva:** uma equipa de futebol distrital precisa de épocas e jogos oficiais. Pode criar um clube com essa única equipa.
5. **Atleta de dois espaços:** joga numa equipa independente e noutra de clube. Não precisa criar clube nem vê dados competitivos privados sem as autorizações necessárias.

### Quando sugerir a criação de um clube

Sugerir quando a pessoa manifesta necessidade de épocas, adversários e calendário competitivo ou estrutura de escalões. Não sugerir apenas pela segunda equipa, pelo número de jogadores, porque uma equipa tem nome formal, ou para forçar uma subscrição. Um responsável pode adiar a associação indefinidamente.

## 2. Onboarding — intenção antes de complexidade

Preservar os papéis de conta existentes: `captain` e `athlete`. A escolha de intenção é orientação de UX, não um novo papel, autorização, classificação permanente nem pré-requisito para entrar na Arena.

### Passo 1 — Papel e objetivo

Pergunta: **«O que queres fazer no JogaBola?»**

- **Gerir uma equipa ou um clube** — «Organiza jogos, treinos e o teu plantel.» (papel `captain`).
- **Jogar futebol** — «Confirma presenças e acompanha a tua atividade.» (papel `athlete`).

### Passo 2 — Para quem gere

Integrar a escolha na etapa/pergunta de contexto existente quando possível, sem duplicação de questionários nem bloqueio no percurso rápido. A decisão é reversível; permitir saltar a pergunta e continuar para a Arena, com as opções disponíveis a partir daí.

| Escolha | Descrição | Próxima ação |
| --- | --- | --- |
| Organizar uma equipa | «Jogos e treinos, plantel, presenças e custos. Não precisas de ter um clube.» | Criar equipa ou selecionar equipa própria existente; incentivar primeira convocatória |
| Gerir um clube | «Organiza uma ou várias equipas/escalões, épocas e calendário competitivo.» | Orientação para iniciar a primeira equipa ou selecionar uma elegível; depois criar/abrir clube |
| Ainda não sei | «Podes começar por uma equipa e mudar mais tarde.» | Arena, sugestão de criar primeira equipa; sem associação automática |

Quem escolhe atleta mantém o percurso atual e os convites existentes. Não mostrar opção de clube como terceira função de login. Preservar retoma, navegação para trás e as duas variantes existentes da experiência, incluindo o survey pulado; tornar o encaminhamento coerente sem exigir persistir um novo tipo de conta.

### Passo 3 — Executar conforme estado real

| Estado do utilizador que quer gerir um clube | Resultado esperado |
| --- | --- |
| Sem equipa nem clube próprio | Mostrar «Para criares um clube, começa pela primeira equipa» e CTA «Criar primeira equipa». Após sucesso, continuar para a criação do clube; opção «Agora não» mantém a equipa independente. |
| Dono de equipa ativa sem clube | Mostrar o nome da equipa escolhida; oferecer «Criar clube com esta equipa» e, se administrador de clube ativo, «Associar a clube existente». |
| Já possui clube ou é membro autorizado | Mostrar os clubes a que tem acesso e permitir abrir o clube apropriado; selecionar outra equipa própria elegível se pretender criar/associar. |
| Equipa já associada | Mostrar «Equipa de [clube]» e acesso ao clube apenas se permitido. Não criar outro clube a partir da mesma equipa. |
| Atleta/staff sem propriedade ou sem permissões clubísticas | Manter funcionalidades autorizadas; explicar o requisito, sem permitir mutações nem revelar informação privada. |
| Equipa/clube arquivado ou limite de equipas atingido | Explicar o bloqueio e ação válida (selecionar outra equipa elegível, consultar reativação onde autorizado, ou ver limites reais); preservar histórico e não criar duplicados. |

**Confirmação proposta:** título «Criar clube com [Equipa]», campo «Nome do clube», texto «A tua equipa ficará associada ao clube. O plantel, as convocatórias, os pagamentos e o histórico mantêm-se. É criada a época inicial.» CTA «Criar clube». Para associação existente, mostrar nome do clube de destino e confirmar explicitamente. Nunca associar só porque a pessoa escolheu o contexto no onboarding. Cancelar/erro/recarregar não devem repetir a operação nem criar clube vazio; revalidar a elegibilidade no servidor, incluindo tentativas concorrentes.

O serviço atual `createClubWithTeam` cria o clube e a primeira associação na mesma transação. Não introduzir fluxo de clube vazio, convite de administradores não suportado ou um mecanismo novo de transferência/desassociação nesta entrega. Se posteriormente se pretender criação club-first numa única interação, isso pode orquestrar visualmente a criação da equipa antes do clube, sem alterar esta invariante; não prometer atomicidade da criação de duas entidades se a criação da equipa for uma operação distinta.

## 3. Homepage e páginas públicas

O foco principal é a organização do futebol amador: a distinção ajuda a conversão, não deve transformar a homepage numa explicação técnica. Usar dois percursos e os benefícios reais, mantendo demonstração da convocatória antes dos planos e sem novos CTAs concorrentes.

### Hierarquia e copy proposta (PT-PT)

| Local | Alteração |
| --- | --- |
| Hero | Título: «Organiza a tua equipa. Faz crescer o teu clube.» Subtítulo: «Gere jogos, treinos, presenças e pagamentos numa equipa independente ou organiza as equipas e o calendário competitivo do teu clube.» CTA principal: «Começar grátis», secundário: demonstração atual. |
| Product showcase | Preservar demonstração da convocatória, plantel e custos; dizer que funcionam numa equipa independente ou associada a um clube. |
| Secção de públicos / impact | Duas opções lado a lado no desktop e empilhadas no mobile: «Organizo uma equipa» — «Junta os teus jogadores, gere presenças e divide custos.» / «Giro um clube» — «Organiza uma ou mais equipas, épocas, adversários e jogos competitivos.» Mostrar abaixo «Podes começar por uma equipa e associá-la a um clube mais tarde.» |
| Secretário | Identificar piloto/validação e revisão humana; não afirmar que já existe gestão autónoma de todos os clubes. |
| Planos e CTA final | Reforçar entrada sem clube e que limites/capacidades dependem do plano. Manter acesso à Arena com sessão, chamada para primeira convocatória e acesso antecipado dos planos ainda não comercializados. |

Se existirem variações de copy por flag, alinhar ambas. Os CTAs dos dois percursos devem conduzir ao registo/onboarding ou à Arena com a intenção adequada; nunca escolher automaticamente um papel ou associar entidades. Preservar redirecionamentos autenticados e validar um eventual parâmetro de intenção por enum local, sem URLs externas nem dados privados.

### FAQ (respostas base)

- **Preciso de ter um clube para criar uma equipa?** Não. Podes criar uma equipa independente e organizar jogos e treinos, plantel, presenças e custos.
- **Qual é a diferença entre equipa e clube?** A equipa organiza os jogadores e as convocatórias. O clube organiza uma ou mais equipas, épocas, adversários e jogos competitivos.
- **Posso ter duas equipas sem criar um clube?** Sim, dentro dos limites do teu plano. Mais de uma equipa não obriga a ter clube.
- **Posso começar por uma equipa e depois criar um clube?** Sim. Se fores Dono da equipa elegível, podes criar um clube com ela ou associá-la a um clube que administras; manténs o histórico.
- **Um clube pode ter apenas uma equipa?** Sim. O clube serve a estrutura desportiva, não depende de um número mínimo superior a uma equipa no fluxo atual.
- **Gerir um clube dá acesso a todos os plantéis e pagamentos?** Não. As permissões de cada equipa mantêm-se; só são apresentados dados para os quais tens autorização.

### Páginas correlacionadas

| Superfície existente | Requisito |
| --- | --- |
| `/pricing` | Explicar que as linhas de capacidade de equipas contam equipas, não clubes; distinguir plano de tipo de entidade. Obter limites de `src/constants/plans.ts` e estado comercial da fonte atual; não inventar um preço de clube nem alterar quotas nesta fase. |
| `/roadmap` | Separar operações de equipa, estrutura competitiva de clube e futuros desenvolvimentos; respeitar estados reais e distinguir disponível, piloto e planeado. |
| `/ai-secretary` (ligações anteriores em `/ai` e `/ia`) | Explicar o âmbito de atuação dos agentes na equipa e no clube, o controlo humano e os limites do piloto. Evitar promessas de consolidação ou automação por validar. |
| `/waitlist`, `/contact` e áreas de contacto dos planos | Alinhar termos dos públicos quando referidos; não criar serviços, ofertas ou fluxos comerciais novos. |
| `/teams/[slug]` | Preservar publicação voluntária e regras do ADR 0010. Se a pertença a clube for futuramente apresentada, só com autorização e dados públicos aprovados. Não inferir que o clube é público nem expor épocas, jogos privados, pagamentos ou plantel privado. O arquivo da equipa ou do clube suspende o acesso público nos termos do ADR 0010, sem implicar o arquivo da atividade recreativa da equipa. Não introduzir página pública de clube nesta entrega. |
| Metadados, navegação e rodapé | Alinhar descrições onde mencionam gestão; sem novas páginas públicas obrigatórias nem repetição de texto desnecessário. |

## 4. Arena — contexto explícito e navegação coerente

- Dashboard e seletor de equipa: apresentar «Equipa independente» ou «Equipa de [Clube]» se o nome puder ser mostrado ao utilizador autorizado; não misturar equipas de clubes e independentes como se fossem uma hierarquia obrigatória. Mostrar um contexto de cada vez; manter mecanismo de seleção existente.
- `/arena/team` e `/arena/team-settings`: indicar autonomia e espaço de configuração; CTA contextual «Criar clube ou associar equipa» apenas para Dono de equipa ativa elegível; se associada, apresentar ligação autorizada ao clube. Transferência/arquivo de equipa continuam aqui.
- `/arena/club`: explicar a entrada «Clube» a partir da equipa ativa; no estado sem clube, dar ação específica para criar primeira equipa, criar/associar clube ou abrir clube autorizado conforme o estado. Não redirecionar silenciosamente para um clube não relacionado quando a intenção foi gerir outro contexto; selecionar explicitamente quando necessário.
- `/arena/club/[clubId]` e `/arena/club/[clubId]/settings`: mostrar nome e contexto do clube, época, calendário e equipas cujo acesso é autorizado. Distinguir «Gerir equipa» (navegação para equipa) de «Gerir clube» (épocas, adversários, configurações e ciclo de vida). Apenas fornecer associação com as permissões e condições atuais.
- `/arena/events`, `/arena/calendar`, `/arena/staff`, `/arena/payments`: manter o identificador da equipa visível nos ecrãs e ações relevantes. Explicar a diferença entre jogo/treino (convocatória) e jogo competitivo do clube, sem duplicar eventos ou misturar saldos. Na ligação de jogo a convocatória, confirmar que pertencem à mesma equipa.
- Quando não houver acesso, oferecer ação segura ou regressar à Arena; evitar mostrar nomes/listagens privados fora do âmbito autorizado. Guardas do servidor mantêm precedência sobre indicação e visibilidade dos CTAs.
- Estados arquivados: mostrar só-leitura no clube e manter acesso aos dados autorizados. Arquivar clube não é arquivar automaticamente cada equipa. Formular mensagens de confirmação distintas.

## 5. Critérios de aceitação

| ID | Cenário | Resultado verificável |
| --- | --- | --- |
| CE-01 | Novo visitante vê hero, dois percursos e FAQ | Identifica equipa independente vs. clube, entende que pode começar sem clube e reconhece o próximo passo. Sem depender de conhecer termos técnicos. |
| CE-02 | Novo organizador escolhe equipa | Cria equipa e chega à primeira convocatória sem criar um clube nem passar por etapas clubísticas obrigatórias. |
| CE-03 | Novo organizador escolhe clube sem equipa | Cria primeira equipa, confirma clube e recebe clube, associação e época inicial; desistir mantém equipa independente. |
| CE-04 | Dono gere duas equipas independentes | Ambas continuam independentes até ação explícita; seleção da equipa e histórico corretos. |
| CE-05 | Dono/admin associa equipa livre | Mantém ID, dono, plantel, staff, eventos, comprovativos, pagamentos e histórico; não aumenta a contagem de equipas pela associação. |
| CE-06 | Equipa já associada; clube ou equipa arquivados; duas tentativas concorrentes | A aplicação não cria duplicados nem permite associações inválidas; feedback acionável sem revelar dados privados. |
| CE-07 | Admin sem propriedade, staff, atleta e membro sem vínculo à equipa | Operações não autorizadas recusadas no servidor; ausência de CTA enganador; leitura competitiva exige os dois vínculos. |
| CE-08 | Atleta ou convidado | Percurso de entrada/confirmar presença preservado; não exige clube e não expõe dados competitivos/financeiros privados. |
| CE-09 | Arquivar clube ou transferir equipa | Histórico e autonomia recreativa preservados; não transferir propriedade/permissões do clube implicitamente; suspender publicação de equipa quando o arquivo do clube o exige (ADR 0010). |
| CE-10 | Home, planos, roadmap, IA e Arena | Terminologia, limites reais e estados de disponibilidade coerentes; sem funcionalidades/quotas prometidas fora do escopo. |
| CE-11 | PT/EN/ES/FR; mobile 320 e 390 px, desktop 1440 px; temas existentes | Mensagens localizadas, sem strings hardcoded, sem overflow horizontal, foco e teclado, contraste AA, alvos 44 px e estados de erro/empty claros; desktop com layout adequado. |
| CE-12 | Regressão / links antigos / utilizadores com sessão / survey saltado | Sem quebra do percurso de primeira convocatória, convites, agenda, pagamentos e páginas partilháveis; intenção pode ser adiada ou corrigida. |

## 6. Medição e decisões fora do âmbito

Antes da implementação, registar o ponto de partida do funil da homepage e primeira convocatória; depois comparar, com consentimento e o logger existente, escolha de percurso, criação de primeira equipa, criação/associação de clube, primeira convocatória e primeira confirmação por outro atleta. Não enviar nomes, contactos, IDs privados desnecessários ou comprovativos para analytics. Não declarar melhoria de conversão sem dados reais.

Validar compreensão com uma pequena amostra de organizadores recreativos e responsáveis de clubes: conseguir explicar a diferença e iniciar a ação certa sem ajuda; registar confusões e abandono, sem inventar métricas. A prioridade é não piorar a ativação dos organizadores recreativos.

**Fora do âmbito:** alteração de preços, redução de limites de equipas, novas tabelas/papéis, migração de equipas entre clubes, convites clubísticos adicionais, nova página pública de clube, consolidação financeira, ligas/federações e staff virtual fora do piloto. Qualquer divergência de autorização ou arquitetura encontrada durante a implementação deve ser tratada pela regra canónica e, quando exigir mudança de decisão, por ADR separado.
