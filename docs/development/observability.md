# Observabilidade — manual de operação e custos

20 de dezembro de 2026 · Referência operacional prevista · Serviços novos ainda não ativados

A decisão e sequência vivem no [ADR 0011](../adr/0011-observability.md) e [plano de implementação](../superpowers/plans/2026-12-20-observabilidade.md). Este documento descreve como operar depois de cada fase, não certifica ligação de contas nem dashboards existentes.

## Onde consultar

| Pergunta | Ferramenta | Ação |
| --- | --- | --- |
| A aplicação está em baixo? | [Better Stack](https://betterstack.com/) | Estado HTTP/health, incidente e histórico de disponibilidade, heartbeats de lembretes. |
| Que erro aconteceu e desde quando? | [Sentry](https://sentry.io/) | Issues por environment=production, primeira/última ocorrência, regressão, release, operação e stack filtrada. |
| O backend falhou ou está lento? | [Vercel](https://vercel.com/) | Projeto > Logs, filtrar nível, intervalo, rota e correlationId/requestId. Rever deploy, invocações, duração, status, dependências e cron. |
| Onde desistem os utilizadores? | [Statsig](https://console.statsig.com/) | Funis, eventos, retenção, segmentos e, só se ativado, Session Replay elegível. |
| Houve uma falha de fornecedor? | Dashboards Neon, Resend, Ably, Cloudflare R2, OpenRouter | Conectividade/latência, entrega de email, realtime, armazenamento, utilização de inferência; correlacionar com release e operação sem divulgar credenciais. |

Ações após falha: 1) confirmar ambiente e janela; 2) priorizar indisponibilidade, perda de dados, isolamento, login, presença e pagamento; 3) identificar release e operação; 4) confirmar stack/ID de correlação nos logs; 5) reproduzir com dados sintéticos e criar issue GitHub com evidência sanitizada; 6) corrigir ou reverter a release; 7) verificar recuperação e fechar o incidente. A telemetria não substitui auditoria do domínio nem autoriza acesso a dados de outras equipas/clubes.

## Regras iniciais de alertas

| Prioridade | Sinal | Regra inicial (afinar com baseline) |
| --- | --- | --- |
| P0, crítico | HTTP indisponível ou operação essencial transversalmente bloqueada; suspeita de perda de dados/isolamento | E-mail imediato após confirmação, investigar e reverter se regressão. Uptime após 2 falhas consecutivas se suportado. |
| P1, alto | Erro novo/regressão de login, criação de evento, confirmação de presença, pagamentos; job diário sem sucesso | E-mail por issue/agrupamento ou heartbeat ausente >30h; rever no próprio dia. |
| P2, normal | Erros repetidos não críticos, degradação de latência, falha de fornecedor transitória | Rever no resumo diário, abrir issue se persistente; deduplicar. |
| Produto | Queda de ativação/retensão ou conclusão de tarefa | Revisão semanal e evidência com coortes e volume; não alertar como incidente técnico sem sinal de falha. |

Depois de medir a referência, considerar taxa de falha técnica inesperada superior a 1% nas operações críticas com pelo menos 20 tentativas em 15 min, ou 5 falhas da mesma operação em 15 min, e p95 de duração por operação maior que 2x a referência em janela com volume suficiente. São objetivos de alerta propostos, não SLOs garantidos nem funcionalidades confirmadas dos planos gratuitos. Quando o plano não oferecer alerta de métrica, usar filtros/consulta manual e alertas de issues. Não criar um job de consultas frequentes para simular APM. Separar falha do fornecedor de falha da funcionalidade e resultados de negócio esperados.

## Rotina do fundador

- Diariamente (5–10 min): incidentes Sentry abertos, falhas na Vercel, último sucesso dos crons, disponibilidade. Não verificar apenas se o dashboard está verde; confirmar última receção de eventos.
- Semanalmente: Equipas ativas/retidas, funil da primeira convocatória, frequência de utilização e conclusão de tarefas críticas, principais erros/latência e ações concretas de melhoria. Rever uma amostra autorizada de sessões quando houver. Comparar apenas coortes equivalentes (ambiente, consentimento, dispositivo, período, Clube/Equipa).
- Mensalmente: quotas reais, percentagem de eventos amostrados/descartados, custo e retenção; excluir ambientes de desenvolvimento; decidir melhorias ou corte de recolha. Manter registo datado das decisões e fontes de preços.

## Orçamento inicial e escalabilidade

Referência consultada em 20/12/2026, confirmar limites, faturação, disponibilidade na região e condições no momento de configurar. Valores USD sem impostos; observabilidade adicional, não custo total do SaaS. Usar planos sem upgrade automático ou sobreconsumo pago; sem subscrição/ativação nesta revisão documental.

| Serviço | Referência gratuita | Limites/decisão | Fonte |
| --- | --- | --- | --- |
| Statsig Developer | 2 milhões de eventos medidos/mês, 50 mil replays/mês, um ano de retenção de analytics | Pro publicado a USD 150/mês; não ativar upgrade por impulso. Dimensões/eventos adicionais podem consumir quota. | [Preços](https://statsig.com/pricing) |
| Sentry Developer | 5 mil erros/mês, 5 GB de logs, 5 milhões de spans, 1 utilizador; quotas próprias por tipo | Erros inesperados prioritários; sem Replay, logging automático ou tracing integral; free não permite volume adicional pago. | [Preços](https://sentry.io/pricing/) |
| Better Stack Free | 10 monitores, 10 heartbeats, verificação de 3 minutos | Usar apenas os necessários: site/health e dois crons; readiness se justificado. | [Introdução](https://betterstack.com/docs/uptime/monitoring-start/) |
| Vercel Runtime Logs | Incluído no plano de alojamento; Hobby 1h, Pro 1 dia de retenção | Não contratar Observability Plus/drains de início; Hobby é para utilização pessoal ou não comercial. Rever alojamento separadamente; Pro publicado a partir de USD 20/mês. | [Logs](https://vercel.com/docs/logs/runtime), [planos](https://vercel.com/pricing), [termos](https://vercel.com/legal/terms) |

Objetivo: **0 EUR/mês incremental**, sem garantir que os limites suportem qualquer volume. O alojamento, Neon, R2, Ably, Resend e inferência são custos separados. Uma mudança paga requer aprovação explícita com estimativa mensal, máximo autorizado, benefício e comparação de alternativas.

Política de volume por fornecedor/sinal (ex.: Statsig Project Settings > Usage & Billing, Sentry usage, Vercel usage, Better Stack monitorização):

- 60%: aviso/revisão semanal, projetar consumo até fim do ciclo.
- 80%: reduzir primeiro replay, spans e logs informativos; eliminar eventos duplicados/ruído; revisar custos de probes e dimensões.
- 95%: suspender telemetria opcional de maior volume; manter erro crítico filtrado e disponibilidade; confirmar limites/regras de descarte. Não mudar automaticamente de plano. Se quota esgotada, investigar em logs nativos, sinalizar cobertura incompleta e aguardar decisão.
- Manter produção como prioridade; quotas/grupos separados ou recolha reduzida em preview; CI/local sem recolha real.

Exemplo de dimensionamento simplificado: 10 mil utilizadores elegíveis ativos x 40 eventos personalizados/mês = 400 mil eventos; 50 mil x 40 = 2 milhões. Não é uma previsão; outros eventos, features, dimensões, amostra e sessões influenciam cobrança. Após o baseline, usar consumo observado e não apenas MAU.

## Configuração futura e recuo

- Statsig: variáveis atuais NEXT_PUBLIC_STATSIG_CLIENT_KEY e STATSIG_SERVER_SECRET_KEY são referências no README; não copiar valores. Confirmar projeto/ambiente correto, consentimento, entrega de eventos manuais e metadados permitidos.
- Sentry: [guia Next.js](https://docs.sentry.io/platforms/javascript/guides/nextjs/) e [opções de sanitização](https://docs.sentry.io/platforms/javascript/configuration/options/). Definir DSN público quando necessário, chave de source maps só no CI, environment e release, kill switches, alertas. Documentar nomes finais no README/.env.example só quando existirem. Nunca imprimir segredos.
- Replay: [instalação](https://docs.statsig.com/session-replay/install) e [privacidade](https://docs.statsig.com/session-replay/privacy). Sem ativação até validação do consentimento explícito, exclusões, amostragem e configuração de privacidade; eliminar dados indevidos conforme procedimento, revogar sessão e suspender recolha.
- Better Stack: criar monitores de teste isolados primeiro, usar endpoint HTTP sem credenciais/dados privados, URL de heartbeat secreta apenas servidor. Notificação do heartbeat deve ser pós-sucesso e best-effort; não repetir envio de lembretes.
- Logs: local com docker compose logs -f app; Vercel filtrar nível, operação, release e correlação. Não guardar logs ou dumps com dados privados em GitHub/Notion. Usar níveis warn/error de interesse; evitar log por clique/GET.
- Se o fornecedor estiver indisponível, a app continua. Desativar somente o sinal afetado; desativar SDK/credenciais por ambiente e efetuar o redeploy se exigido; não remover dados de negócio, não enfraquecer autorização e não reiniciar crons para fabricar sucesso. Confirmar recuo com teste sintético.

## Fontes adicionais

- [Statsig SDK JavaScript](https://docs.statsig.com/client/javascript-sdk)
- [Sentry captura de erros](https://docs.sentry.io/platforms/javascript/usage/)
- [Vercel Runtime Logs](https://vercel.com/docs/logs/runtime)
