# Etapa C · Arena e criação de convocatórias

Revisão técnica de 22 de dezembro de 2026 sobre a base Git `c48cd689` e as alterações locais. Implementação e integração por Codex. Dois revisores independentes avaliaram os percursos de UI e as regras de negócio em cada ronda. As notas refletem o âmbito técnico deste piloto.

## Resultado observado

| Cenário | Antes | Depois |
| --- | --- | --- |
| Capitão com respostas em falta | O painel indicava o total e oferecia uma ação genérica | «Ver quem falta responder» abre a lista nominal num toque. «A seguir» abre a segunda convocatória diretamente. |
| Atleta com convite | A resposta pessoal já tinha prioridade | Mantém «Responder à convocatória». Sem jogos futuros, pode ver o plantel. |
| Organizador | O atalho dizia «Evento». Dez cancelamentos podiam esconder o compromisso seguinte. | Um toque inicia a criação na Arena ou na agenda. Os cancelados são excluídos antes do limite. |
| Regresso à edição | Voltar da escolha de atletas repunha a seleção anterior. Fechar perdia o preenchimento. | Voltar e Escape preservam a escolha. Fechar e retomar na outra vista recupera os campos da mesma conta e equipa. Recomeçar exige confirmação. |
| Falha no carregamento do plantel | Uma consulta suspensa podia parecer vazia ou ficar em espera. | O formulário mantém os campos, oferece nova tentativa e aguarda validação antes da revisão. |
| Resposta perdida após gravação | A repetição podia criar duas convocatórias. | A mesma tentativa e o mesmo conteúdo recuperam o evento original. Um pedido diferente com o mesmo identificador é recusado. |

O rascunho vive na memória do separador. Depois de deixar de estar em uso, a cache pode libertá-lo ao fim de uma hora. Recarregar ou fechar o separador perde os dados. Não se guardam convidados no endereço ou no armazenamento persistente do navegador. A proteção contra repetição usa o identificador da tentativa enviado pelo formulário.

## Rondas

| Ronda | UI | Negócio | Decisão |
| --- | ---: | ---: | --- |
| 1 | 8,4 | 7,1 | Corrigir permissões e quota dentro da transação, repetição, cancelados, forma de pagamento, rascunho, tipo e opções de calendário. |
| 2 | 9,5 | 9,3 | Corrigir mudança de hora, intervalo vazio, histórico, plurais e cortes com texto ampliado. |
| 3 | 9,5 | 10 | Aplicar a correção de navegação também na agenda. Reorganizar os cartões e dias, corrigir o anúncio de um evento. |
| 4 | 9,7 | 10 | Aprovada. Aumentar o espaço para «Événements» em francês a 320 px. |
| 5 | 9,8 | 10 | Aprovada. Os cinco destinos da barra ficaram legíveis nas capturas com o texto a 200%. |

## Como repetir

1. Numa base local descartável, aplicar as migrações em `src/db/migrations/current`, incluindo [0012_callup_creation](../../../src/db/migrations/current/0012_callup_creation.sql). Usar contas de teste com e sem permissão para gerir eventos. Nunca apontar os testes de integração ao ambiente de produção.
2. Criar uma equipa com dois compromissos futuros. No primeiro, preparar dez confirmações, dois convites sem resposta e duas ausências. Na Arena, abrir a lista de pendentes e verificar os dois nomes. Entrar como atleta pendente e verificar a ação pessoal. Numa equipa sem jogos, comparar organizador e atleta.
3. Na Arena, iniciar um treino, escolher dois atletas e voltar. Definir quota de 4,25 €, acesso reservado ao plantel e repetição semanal com fim. Rever, voltar com Escape e fechar. Navegar para a agenda sem recarregar e retomar. Cancelar a eliminação do rascunho, rever os dados e testar a eliminação confirmada.
4. Interromper a ligação ao abrir a escolha do plantel. Confirmar que não se pode avançar e que é possível repetir após recuperar a ligação. Testar Tab, Enter, Escape e regresso do foco.
5. Na agenda, iniciar uma convocatória com 20 atletas e quota de 4,50 €. Interromper a resposta depois de o servidor gravar. Repetir com os mesmos dados e abrir o detalhe. Verificou-se um único treino com 20 convites pendentes e 450 cêntimos de quota. A configuração de MB WAY permaneceu intacta.
6. Com o fuso de Lisboa, criar dois treinos semanais às 18h de 22 e 29 de março de 2027. A base regista 18h UTC e 17h UTC. A Arena mostra 18h nas duas datas. O tipo escolhido é mantido, mesmo quando o título não contém a palavra «treino».

## Verificações e limites

- Chromium e Playwright, aplicação Next.js local e PostgreSQL 16 descartável com dados fictícios. Testadas Arena e agenda nos temas claro e escuro, a 320, 360, 390, 768, 1024 e 1440 px, incluindo 360 × 640. Em cada combinação foram abertas a criação e a revisão, com regresso por Escape e verificação de largura.
- Ensaios adicionais de orientação horizontal a 640 × 360, texto base a 200%, movimento reduzido e percursos em PT, EN, ES e FR. Em 320 px a área de cada dia mediu cerca de 44,6 × 64 px. A galeria local reúne 32 capturas sintéticas.
- Passaram 67 testes dirigidos com o processo em UTC. Os 13 testes do calendário passaram também com os fusos de Lisboa e Nova Iorque. Verificadas a criação automática com uma única ligação, a autorização após revogação, a concorrência entre duas equipas pela última vaga mensal do titular, a repetição de uma série e o próximo compromisso após 11 cancelamentos.
- `pnpm lint` passou com 11 avisos já existentes em `src/features/team-page`. `pnpm ts-check` passou. `pnpm test` passou com 1 276 testes em 132 ficheiros, incluindo integração no PostgreSQL temporário. `pnpm build` passou numa cópia isolada, com o aviso de dependência dinâmica de Keyv via Ably.
- As provas cobrem a aplicação local e as árvores de acessibilidade do Chromium. Faltam dispositivos físicos, teclado virtual, leitor de ecrã, avaliações com participantes e ensaios de campo da etapa 4. Não houve envios ao plantel, cobranças reais ou publicação.

## Ficheiros e continuidade

- Interface em `src/app/(mobile)/(protected)/arena/_components`, `events/_components`, `events/events.css`, `calendar`, `src/components/arena/create-event-*`, `bottom-nav.tsx` e `mobile-top-bar.tsx`. Traduções em `src/locales/{pt,en,es,fr}.json`.
- Estado e datas em `src/hooks/use-event-draft.ts`, `use-create-event-form.ts`, `use-dashboard.ts`, `use-teams.ts`, `use-squad.ts`, `src/lib/event-creation.ts`, `event-recurrence.ts` e `event-type.ts`. Dependência direta de `@date-fns/tz` declarada em `package.json` e `pnpm-lock.yaml`.
- Persistência em `src/actions/match-sessions.actions.ts`, `src/schemas/create-event.ts`, `src/db/queries/{events,match-sessions}.ts`, `src/db/schema/match-sessions.ts` e `src/lib/plan-usage.ts`. A migração acrescenta o tipo opcional dos eventos e o registo de tentativas. Os eventos anteriores conservam a interpretação pelo título. Aplicar a migração antes de servir a versão nova em cada ambiente.
- Regressões em `src/lib/{event-creation,event-recurrence}.test.ts`, `src/actions/__tests__/{event-detail.integration,match-sessions.create.auth}.test.ts` e `src/db/queries/__tests__/match-sessions.integration.test.ts`. Para os testes de integração, configurar `JOGABOLA_TEST_DATABASE_URL` num PostgreSQL local descartável com permissão para criar e remover bases de teste.
- A próxima tarefa do [plano](../../superpowers/plans/2026-12-14-arena-usabilidade-e-temas.md) é a etapa D, entrada na aplicação e distinção entre capitão e atleta.
