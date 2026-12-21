# 11. Observabilidade de aplicação e de produto

20 de dezembro de 2026 · Aceite como estratégia, implementação incremental por iniciar

## Contexto

O JogaBola é mantido por uma equipa pequena, usa Next.js App Router, Server Actions, Drizzle/Postgres (Neon em produção), Vercel e integrações externas. É preciso detetar e diagnosticar falhas sem depender da queixa do utilizador, medir se os percursos entregam valor e acompanhar o custo da IA. A preferência é custo adicional de 0 EUR/mês na fase inicial, com custos previsíveis e baixos ao crescer; não montar infraestrutura própria.

A revisão de master em 57e5680cfbde8c9e451703e5fb49eab3a1d18175 identificou Statsig já integrado no cliente e servidor, consentimento e alguns eventos de produto; logs de consola, boundaries da Arena e respostas estruturadas de Server Actions. Não identificou Sentry, gravação de sessão, instrumentação global de exceções, health endpoint ou monitor de uptime configurados no código revisto. Não foi verificada a configuração das contas nem a receção de telemetria de produção. Esta decisão é documental: a aprovação não representa ativação.

## Decisão

Separar quatro responsabilidades, sem duplicar SDKs ou dados:

| Responsabilidade | Fonte/ferramenta | Decisão |
| --- | --- | --- |
| Observabilidade técnica (erros, logs relevantes e performance gradual) | Sentry | Introduzir por fases e centralizar erros de browser e servidor, incluindo falhas capturadas por Server Actions. Usar agrupamento, alertas, identificação do deploy e source maps com acesso controlado. |
| Analytics de produto (funis, adoção, retenção, UX) | Statsig | Manter os adaptadores existentes; rever catálogo, cobertura e consentimento. Session Replay somente depois de QA específico de privacidade, com amostra inicial máxima de 5% de sessões elegíveis. |
| Infraestrutura e diagnóstico imediato | Vercel Runtime Logs, deploys e dashboards das dependências | Reutilizar o alojamento; stdout/stderr com JSON estruturado e nível adequado. Não duplicar todos os logs num serviço pago. |
| Disponibilidade externa e cron | Better Stack | Monitor externo de HTTP e heartbeats de jobs concluídos. Medir a prontidão da base de dados com frequência limitada, sem aquisições de ligações desnecessárias. |

Os fornecedores são a escolha inicial, não um contrato perpétuo. Revalidar os planos e condições no momento de configurar; nenhum cartão, upgrade, extra pago, drain comercial ou mudança de alojamento é autorizado por este ADR.

## Contrato de instrumentação

- Criar uma fachada pequena de servidor/cliente (proposta: src/lib/observability/) para logs, erros, contexto e sanitização. Reutilizar src/providers/analytics.tsx, src/lib/analytics-server.ts e o gate de consentimento, não criar um segundo SDK de produto. Evitar abstrações genéricas sem uso.
- Integrar os hooks suportados do Next.js para erros não tratados, error boundaries e exceções no cliente, complementados por captura explícita de falhas inesperadas já tratadas. Rever src/lib/action-helpers.ts (withAction, withAuthAction e withAuthQuery): preservar contratos de ActionResult, autenticação, autorização, validação, redirecionamentos e controlo de fluxo Next.js. As falhas esperadas (validação, sem sessão, sem autorização, lotação, conflito de domínio) não são incidentes nem devem ser lançadas como exceções.
- Usar operation, errorCode, errorName, severity, durationMs, environment, release (SHA), correlationId opaco e rota parametrizada. Gerar/propagar o identificador por execução, não confiar em identificadores arbitrários do cliente. Tags e métricas com cardinalidade limitada. Nunca enviar IDs de equipa/clube, atletas, convites, pagamentos, nomes, URLs com parâmetros, payloads, cookies, headers de autorização, mensagens privadas ou dados de SQL; usar categorias permitidas e revisão de stack trace/breadcrumbs.
- Capturar uma única vez por falha/execução, sem contar a mesma exceção nos wrappers, boundary e hook global. Os erros tratados não devem desaparecer. As falhas de telemetria nunca bloqueiam, repetem ou alteram a operação de negócio. Timeout curto e fail-safe; sem fila persistente ou worker adicional na primeira fase.
- Separar production, preview e local. Produção apenas por opt-in de configuração; local e CI funcionam sem credenciais, com adaptadores no-op e dados sintéticos. Preview só num projeto/ambiente isolado com orçamento próprio. Não expor chaves privadas no browser; apenas DSN/chave pública quando necessário.
- Usar o PostgreSQL operacional para métricas agregadas estritamente necessárias e o registo auditável de ações de IA, com autorização e retenção próprias. Não usar a base transacional como depósito de logs, cliques ou replays. Analytics consentido não é fonte de verdade de negócio e não substitui registos de auditoria.

## Privacidade e consentimento

Analytics de produto é opcional, sem recolha antes do consentimento válido, e termina imediatamente ao revogar/expirar. Auditar início, atualização de identidade, remoção de identificadores da sessão, sincronização de tabs e flush dos SDKs. Não ligar replay/autocapture a um runtime que contorne o gate. Rever o uso atual do identificador literal "anonymous" e dos IDs internos nos metadados; para análise anónima só identificar sessão/navegador de forma pseudónima após consentimento. Não ligar histórico anónimo a conta sem decisão explícita.

A telemetria estritamente técnica não deve tornar-se rastreamento comportamental. Minimizar os dados por lado e ambiente, configurar sendDefaultPii=false e filtros de allowlist/redação antes de enviar, incluindo erros, stack traces, URL, breadcrumbs e logs; validar também filtros do fornecedor. Antes de ativar a recolha técnica no browser, documentar finalidade, fundamento aplicável, aviso de privacidade, contratos de processamento, região/retenção e mecanismo de consentimento quando exigido. Na dúvida manter desligada. O servidor só recolhe diagnóstico técnico mínimo; nunca enviar segredos ou dados de utilizadores.

Replay e autocapture: desligados por omissão; se/quando aprovados, consentimento explícito para gravação, mascarar texto e formulários, bloquear imagens e excluir integralmente autenticação, convidados/links com tokens, chat, pagamentos/comprovativos, perfis privados, páginas de menores e qualquer contexto sem elegibilidade verificada. Nunca gravar menores nem inferir idade. Validar com dados sintéticos e revogação em navegação, incluindo modalidades sem sessão. Não ativar replay do Sentry em paralelo. Preferir eventos manuais de valor, não todos os cliques.

## Custo e evolução

Meta: 0 EUR/mês de observabilidade adicional; alojamento e outros fornecedores existentes ficam fora. Preferir quotas gratuitas com sobreconsumo desativado; rever consumo aos 60%, 80% e 95%, usar amostragem, filtros e redução de ruído, sem perder visibilidade de erros críticos. Ao atingir limites, manter logs locais/de alojamento e alertas de disponibilidade e aceitar que dados externos podem ser descartados. Não prometer recolha completa sem orçamento.

Não introduzir OpenTelemetry distribuído, Grafana/Prometheus, ELK, VPS, data warehouse, logging de todas as requisições, nem APM a 100% nesta fase. Aumentar a telemetria de performance somente perante uma hipótese concreta. Qualquer gasto recorrente exige estimativa, decisão do responsável e atualização do plano/ADR se alterar fornecedor ou responsabilidade.

## Consequências e execução

Menos infraestrutura e dashboards especializados, mas dependência de quotas e fornecedores. As falhas de produção precisam ser reproduzíveis com release/correlação e dados sintéticos. A medição de produto reflete a população elegível consentida; publicar denominadores, não inferir a conversão de todos os utilizadores.

Ver [plano de implementação](../superpowers/plans/2026-12-20-observabilidade.md) e [manual operacional](../development/observability.md). Preservar autorização, isolamento de dados e autonomia de Equipas e Clubes segundo os ADRs da área. Não alterar normas existentes de registo/auditoria do AI Club OS.
