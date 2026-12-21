# Observabilidade técnica, produto e disponibilidade — plano incremental

20 de dezembro de 2026 · Active · Por iniciar (documentação, sem dependências nem serviços ativados)

**Objetivo:** detetar falhas, compreender fricção e validar adoção das funcionalidades do JogaBola com baixo esforço de manutenção e custo adicional inicial de 0 EUR/mês. Aplicar [ADR 0011](../../adr/0011-observability.md). Usar [manual operacional](../../development/observability.md) para configuração, dashboards, triagem e limites.

## Baseline e drift check

Revisão do código em master 57e5680cfbde8c9e451703e5fb49eab3a1d18175. O PR de documentação não adiciona SDKs, configurações de produção ou medições reais. Rever estes caminhos e o índice antes de implementar:

| Evidência existente | Caminho (raiz do repo) | Lacuna/ação |
| --- | --- | --- |
| SDKs Statsig React e Node | package.json; src/providers/analytics.tsx; src/providers/index.tsx | Confirmar chaves e entrega em ambiente autorizado; manter um fornecedor de produto. |
| Consentimento, ciclo de vida e logging | src/lib/analytics-client-gate.ts; src/lib/analytics-lifecycle.ts; src/lib/consent.ts; src/lib/analytics-server.ts | Preservar fail-closed, expiração e revogação. SDK servidor limita init/flush a 250 ms e tem cooldown; medir overhead, não duplicar flush ou bloquear mutações. |
| Piloto Arena | src/hooks/use-arena-task.ts; src/lib/arena-task.ts; docs/qa/arena-usabilidade/piloto.md | arena_task está condicionado ao âmbito/tema/consentimento/SDK pronto; não generalizar os resultados do piloto. Generalizar apenas quando os percursos estiverem instrumentados. |
| Wrappers de Server Actions | src/lib/action-helpers.ts | withAction, withAuthAction e withAuthQuery validam entrada/sessão; não são ainda instrumentação de erros centralizada. |
| Logs/erro seguro | src/lib/safe-error.ts; src/lib/auth-error-logger.ts; src/lib/email.ts; src/app/(mobile)/(protected)/arena/error.tsx | Consolidar logs dispersos, não enviar erro bruto; boundary Arena regista digest/nome na consola do cliente, não um incidente central. |
| Tarefas agendadas | vercel.json; src/app/api/cron/event-reminders/route.ts; src/app/api/cron/payment-reminders/route.ts | Logs de sucesso existentes; confirmar semântica de enviados/ignorados/falhados antes de adicionar heartbeat. |

Não foram encontrados na revisão dependências Sentry/Session Replay/Web Analytics Statsig, src/instrumentation.ts, src/instrumentation-client.ts, src/app/global-error.tsx nem src/app/api/health/route.ts. Revalidar na branch real; não remover instrumentação nova em caso de deriva. As contas de produção não foram inspecionadas; não assumir funcionamento a partir da existência do SDK.

## P0 — estabilizar e capturar erros (estimativa preliminar: 1–2 dias)

- [ ] **0. Baseline e controlo de custo.** Inventariar eventos, locais que capturam exceções, serviços externos, ambiente e planos/quotas. Registar uma amostra de logs sanitizados atuais e formas de reproduzir erros com dados sintéticos. Rever CI/Next/SDK compatível, consentimento e políticas de retenção. Aprovar projeto Sentry gratuito e configuração de privacidade; ambiente/integração externa desligados até autorização. Não ler segredos.
- [ ] **1. Fachada técnica.** Criar logger tipado, sanitização allowlist, contexto release/correlationId, categorias de erro e adaptador captureError. Separar módulos server-only e de cliente; configuração opt-in por ambiente; fallback console mínimo. Preservar classifyErrorSafely e evitar stack/message com dados confidenciais. Não instalar logger adicional sem necessidade. Testes para segredos (tokens, email, query, conteúdo de payload, SQL, links), cardinalidade, falha do fornecedor, configuração ausente, timeouts e correlação; dados sintéticos.
- [ ] **2. Instrumentação Sentry/Next.js.** Rever guia oficial de Next.js à data; integrar SDK e hooks reais da versão em uso, captura de exceções não tratadas nos runtimes suportados, boundaries globais/segmentos e erros explicitamente tratados. Configurar source maps/release no CI sem expor tokens nem ficheiros privados (não falhar deploy por ausência de credenciais opcional em local/CI). Não ativar Replay/Logs automáticos/Tracing indiscriminados; tracing inicial desligado; introduzir 1–5% apenas se for necessário medir performance e dentro da quota. Começar com erros inesperados relevantes sem amostragem, filtros de ruído e prevenção de duplicação; nunca contar validações como bugs. Documentar variável pública DSN, segredo de upload source maps apenas no CI, ambiente, release e kill switch; só documentar em .env.example quando implementado.
- [ ] **3. Integrações e Server Actions.** Instrumentar wrappers sem mudar assinaturas/retornos ou autorização; rever exceções já apanhadas em funções internas (auth/passkey/OTP, criação de equipa/convocatória, RSVP, envio e revisão de comprovativos, Ably, Resend, R2 e cron). Obter operação estável, resultado técnico e duração, não payloads. Captura única por falha e teste de exceções propagadas vs. tratadas; preservar redirects do Next, idempotência e transações. Proteger isolamento clube/equipa. Em produção o log relevante fica pesquisável na Vercel; Sentry recebe exceções/avisos selecionados e contexto de debugging, não cópia de cada log.
- [ ] **4. Alertas e verificação.** E-mail para erros novos/regressões e incidentes críticos; alertas agregados para repetição, sem tempestade por cada clique. Testes com erro sintético de browser, server action, integração e integração sem chave/erro no fornecedor. Confirmar agrupamento, release, stack sanitizada, correlação Vercel, alertas e ausência de dados pessoais. Validar ambiente isolado; documentar como consultar e desativar. Só autorizar produção após evidência.

## P1 — inteligência de produto e UX (estimativa inicial: 1–2 dias)

- [ ] **5. Catálogo compatível.** Inventariar nomes/metadados e separar intenção (cliente) de sucesso persistido (servidor após commit). Manter os nomes de eventos existentes até migração deliberada e verificar emissão única, consentimento e identidade. Definir regras para métricas deduplicadas, anonymous/session e equipas com/sem clube sem enviar IDs internos. Se necessário, calcular métrica operacional agregada via dados autorizados, não transmitir IDs pessoais/entidade para SDK. Não expor eventos privados ao utilizador. A tabela abaixo é contrato proposto; os nomes novos só existem quando implementados.
- [ ] **6. Métricas e dashboards.** Funil de primeiro valor: visita elegível -> landing_cta_clicked -> auth_started -> login_completed -> onboarding_completed (verificar existência/cobertura) -> team_created -> event_created -> primeira confirmação de outro atleta. Separar intenção de gestão de Equipa independente/Clube e conta atleta, sem inferir permissões. Dashboard de adoção, retenção de equipas, tempo até primeira convocatória e conclusão de tarefas, segmentado por dispositivo/tamanho de viewport e ambiente. Ligar à medição prevista nos planos [Homepage](2026-12-14-homepage.md), [Clube e Equipa](2026-12-20-clubes-e-equipas.md) e [Arena](2026-12-14-arena-usabilidade-e-temas.md). Registar janela de conversão, coorte, consentimento, quantidade e lacunas; não confundir cliques com conclusão nem comparar uma população piloto com todos os utilizadores.
- [ ] **7. Session Replay/opcional.** Rever contrato de privacidade do ADR, acrescentar apenas o plugin de replay Statsig se elegibilidade, mascaramento e consentimento explícito forem garantidos. Desligado por omissão; amostra inicial até 5%, sem autocapture geral, excluir rotas e dados sensíveis; testar consentimento negado/revogado/expirado, múltiplas tabs, mudança de rota, sessão anónima, input, imagens, chat, convite, pagamento, identificação de menores e requests de rede. Autocapture/performance web só para hipótese concreta, por allowlist, e com orçamento. Não ativar se não for possível garantir as exclusões.

### Catálogo mínimo de interesse

| Percurso | Eventos encontrados no código revisto | Complemento proposto (validar antes de adicionar) |
| --- | --- | --- |
| Aquisição e autenticação | landing_cta_clicked, landing_demo_opened, auth_started, login_completed, waitlist_joined | visita elegível e etapas/falhas por categoria, nunca e-mail ou OTP; abandono calculado por coorte, não um evento inventado. |
| Onboarding e gestão | onboarding_role_selected, team_created | onboarding_completed, intenção de gestão opcional (enum independente/clube), club_created se efetivamente criado; reservar nomes até validar código. |
| Convocatórias e presenças | event_created, attendance_confirmed, guest_rsvp_completed | event_creation_started, first_other_attendance_confirmed (ou métrica derivada), medir duração e conclusão; não duplicar servidor/cliente. |
| Pagamentos | payment_submitted, payment_approved | falhas por categoria segura, tempo de conclusão, sem valores/IDs/comprovativos. |
| Cronómetro | timer_match_created, timer_match_ended, timer_result_viewed, timer_result_shared | retenção/uso sem capturar plantel, resultado ou conteúdo partilhado. |
| Arena | arena_task: started, first_action, completed, error | medir tarefa concluída e tempo apenas quando percurso cobre a ação real; não generalizar o piloto por tema. |

Propriedades permitidas, por evento: categoria/etapa/resultado enumerado, intenção, origem normalizada, tipo de viewport, tema quando relevante, método de autenticação categórico e versão de schema. Não entregar URLs, identificadores internos de entidade, emails, nomes, datas/local de eventos, texto livre, montantes, informações de saúde ou outros dados sensíveis. Idempotência no ponto de sucesso; correlações de sessão pseudónimas e consentidas apenas onde essenciais. Testar catálogo/allowlist.

**Métrica principal de produto:** número de Equipas únicas que, numa janela semanal (segunda–domingo, Europe/Lisbon), tenham pelo menos uma convocatória criada nessa janela com pelo menos uma presença confirmada por outro participante distinto do organizador até ao fecho. Deduplicar por Equipa, incluindo independentes e associadas a Clube, sem contar testes, cancelamentos ou arquivadas no momento do fecho; fixar regras de reprocessamento e divulgar cobertura. Calcular preferencialmente agregado autorizado a partir de dados operacionais, sem criar um pipeline de dados novo nem expor ID de equipa em analytics. Retenção semanal: proporção da coorte de Equipas ativas na semana N que também o são em N+1. Funis de Statsig são da população elegível consentida; não são contagem integral do negócio. Validar definições com produto antes de publicar números.

## P2 — disponibilidade (estimativa inicial: até 1 dia)

- [ ] **8. Health e dependências.** Implementar GET /api/health leve, sem login e sem PII, sem detalhes de infra, chaves ou mensagens de erro, retorno 200 quando responde/503 quando falha interna conhecida; cache e frequência definidos. Liveness não força query a cada probe nem prova conectividade Neon. Readiness DB separada, com timeout e SELECT 1 de frequência limitada apenas se trouxer valor, protegida conforme necessidade; medir cold starts/custo, sem endpoints de escrita. Monitor HTTP externo da homepage e liveness com validação de status/conteúdo e alerta após falhas consecutivas. Dashboard/registos das dependências no manual; Uptime externo deteta indisponibilidade que o SDK não consegue reportar.
- [ ] **9. Cron.** Registar início, conclusão, duração, resultados agregados e falhas (sem IDs); heartbeat Better Stack apenas após sucesso real de cada job de event-reminders/payment-reminders, não em 401, execução parcial com erro ou retry incompleto. O heartbeat não pode repetir envios nem tornar uma operação bem-sucedida numa falha; usar cooldown/timeout e registar falha de sinalização. Guardar URLs/segredos só no servidor; tolerância inicial 30h desde último sucesso para jobs diários, ajustar à janela real. Testar 2 execuções, zero duplicações, falha parcial, ausência de execução e notificação. No ambiente isolado usar heartbeat de teste, sem mensagens/pagamentos reais.

## P3 — AI Club OS (acompanha o plano de agentes)

- [ ] **10. IA.** Quando o runtime do Secretário estiver disponível, seguir [plano AI Club OS](2026-11-25-ai-club-os.md). Medir latência, falhas/timeout, tokens entrada/saída, custo estimado e confirmado por modelo/execução, quotas, correções manuais, repetição/duplicados e tempo poupado. Separar métrica observacional dos limites de execução e registo auditável de negócio (Postgres autorizado). Não enviar prompts, respostas, mensagens, documentos, ferramenta/payload ou contexto privado para Sentry/Statsig; usar categorias. Atribuição, isolamento e idempotência permanecem no domínio. Não criar worker ou stack de tracing de IA só para medir.

## Critérios de aceitação e QA

| ID | Critério verificável |
| --- | --- |
| OBS-01 | Erro sintético de cliente e servidor aparece no Sentry com release/operação, stack útil sanitizada e exatamente uma captura por falha; alerta recebido por canal autorizado. |
| OBS-02 | Falhas internas já tratadas são reportadas; validação, 401/403 esperados, lotação, redirects e conflitos não geram incidentes; contratos e autorização preservados. |
| OBS-03 | Logs estruturados filtráveis na Vercel por correlação; sem headers, cookies, parâmetros, tokens, SQL, IDs privados ou body, incluindo stack/breadcrumbs e falhas de SDK. |
| OBS-04 | Sem credenciais, consentimento negado, revogado ou expirado: recolha opcional não acontece; a aplicação e o CI continuam funcionalmente corretos mesmo com SDK indisponível. |
| OBS-05 | Cada etapa relevante do funil corresponde a ação real; sucesso não é clique nem duplo evento; dashboard apresenta denominadores, ambiente, janela e limites do piloto. |
| OBS-06 | Replay só se explicitamente aprovado, até 5%, com exclusões, mascaramento e revogação verificadas em rede e reprodução; nada é recolhido em rotas/perfis não elegíveis. |
| OBS-07 | Testar downtime num ambiente isolado, recuperação e job diário omitido; alertas consolidados e heartbeat só após sucesso, sem efeitos duplicados. |
| OBS-08 | Consumo de todos os fornecedores visível, limites 60/80/95%, sem upgrade automático; toggles de recuo e logs de fallback comprovados. |
| OBS-09 | Custos/tokens e resultados do Secretário auditáveis, sem conteúdo privado em fornecedor de telemetria; sem alargar permissões. |

Usar QA independente conforme [subagentes de QA](../../agents/qa-subagents.md): integração para wrappers, auth, dados e serviços; jornadas para browser, consentimento, replay, mobile/desktop e funis. Dados sintéticos; não usar produção ou pagar serviços sem autorização. Executar pnpm lint, pnpm ts-check, pnpm test, pnpm build e testes específicos por fase. Para dependências Postgres usar stack Compose descartável. Registar versão, comandos, resultados, incidentes simulados e lacunas em docs/qa/observabilidade.md quando a execução começar. Verificar quotas e rede de saída. Encerrar fase apenas com evidência, não com merge da documentação.

## Ordem e rollback

P0 constitui a base; P1 e P2 podem avançar independentemente após contrato comum, sem bloquear a primeira convocatória. P3 só em conjunto com o runtime do Secretário. Manter index atualizado com commits, estado e verificações. Desativar a recolha por ambiente e tipo de sinal (erros, produto/replay, performance, heartbeat) sem desligar as funcionalidades de negócio. Não fazer deploy de recolha externa sem aprovação, nem converter esta tarefa de documentação em instalação.
