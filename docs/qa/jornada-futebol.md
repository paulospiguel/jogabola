# A minha jornada · referência e ensaio local

23 de dezembro de 2026 · [Plano](../superpowers/plans/2026-12-20-jornada-futebol.md) · [Levantamento de develop](levantamento-develop-2026-12-23.md) · Referência técnica `42221513`.

## Fase 0 e estrutura já disponível

A [etapa 2 de Clube e Equipa](clubes-e-equipas-etapa-2.md) documenta as vistas de zero, uma e várias equipas, a criação e o resultado por associação, a retoma, as quotas e a concorrência. A [etapa 5](clubes-e-equipas.md) cobre a primeira convocatória e o isolamento na linha integrada. Corresponde à parte conservadora da fase 1, incluindo as rotas `/teams` e `/calendar` do Clube. O [ADR 0013](../adr/0013-club-owner-operation.md) acrescentou apenas a leitura estrutural do dono e a delegação explícita de jogos. A [referência de campo](clubes-e-equipas-etapa-6.md) continua por medir. Esta entrega local limita-se à consulta pelo próprio, sem mudar os passos até à primeira convocatória.

| Fonte revista | O que se pode apresentar | Limites |
| --- | --- | --- |
| [Onboarding](../../src/actions/onboarding.actions.ts) e [continuação](../../src/lib/onboarding-continuation.ts) | O papel de conta orienta o questionário, a continuação de gestão e o estado inicial da Arena. | A barra inferior e a lateral distinguem o organizador sem equipa. O painel e a lista de eventos ajustam a apresentação ao atleta. A guarda da Arena verifica sessão e onboarding. Nenhum destes sinais atribui uma função na jornada. |
| [Resumo de equipas](../../src/lib/team-summaries.ts), [autorização](../../src/lib/team-authz.ts), [uso do plano](../../src/lib/plan-usage.ts) | Uma linha por equipa ativa própria, com cargo de staff ou inscrição no plantel. As três relações são independentes. | A equipa selecionada é contexto operacional. Mudar um filtro não escreve na sessão, não altera quotas e não transfere poderes. Tags de equipa não descrevem a pessoa. |
| [Clubes](../../src/db/queries/club-calendar.ts) | Vínculo a clube ativo por `club_members`, titularidade por `clubs.owner_id`. | O administrador pode não ser dono. A pessoa da equipa sem vínculo ao clube não recebe o nome do clube. Nenhuma lista de equipas alheias. |
| [Histórico do perfil](../../src/db/queries/player-profile.ts) | Passagens de atleta com nome e anos declarados pela pessoa. Confirmações em convocatórias passadas apenas para a própria conta. | O estado atual da resposta não prova participação, autoria ou instante de resposta. Agregar pelo ano da convocatória sem revelar títulos, locais, membros ou antigos clubes. |
| [Autoavaliação](../../src/actions/player-ratings.actions.ts) | Última posição e avaliação da pessoa quando disponíveis. | O valor atual não fornece uma curva de evolução. Ausência de avaliação não vale zero. |
| [Perfil público](../adr/0008-public-player-profile.md) | Rota publicada existente `/players/[handle]`. | Os controlos e limites de publicação continuam no editor. A jornada é privada. Uma passagem declarada pode já estar visível na página pública do atleta. |

Não existem intervalos históricos completos para a propriedade ou para o staff. Os pedidos de criação idempotentes cobrem apenas parte das convocatórias. Não contar as da equipa como ações pessoais, nem inventar data de entrada com base no registo da conta. Não acrescentar tabelas, permissões, campos públicos ou telemetria.

## Entrega local

1. Obter a conta da sessão no servidor. Projetar só os dados pessoais necessários. Testar contas diferentes, ausência de vínculos, funções simultâneas, revogação, arquivo, dados por declarar e casos que não contam como confirmação.
2. Disponibilizar `/arena/journey` pelo perfil e pelo menu da conta. Separar o presente do histórico com filtros locais, tratar carregamento, vazio, falha e recuperação nas quatro línguas.
3. Verificar no Chromium em ambos os temas, executar a bateria de integração em PostgreSQL descartável e pedir revisão independente. Acompanhar a compreensão com atletas e staff antes de alterar o onboarding.

## Revisões independentes

| Ronda | UI | Negócio e integração | Alterações | Resultado |
| --- | --- | --- | --- | --- |
| 1 | Sem nota | Sem nota | Clarificar a origem das confirmações e a orientação para quem já não tem vínculo. | Corrigir antes da aprovação. |
| 2 | 9,7/10 | 10/10 | As leituras mantêm-se isoladas, a cópia cobre os estados parciais e o histórico não apresenta presenças físicas. Foram corrigidas a orientação para a primeira equipa e a descrição das confirmações. | Aprovação dos dois revisores para o âmbito local. |
| 3 | 9,7/10 | 10/10 | Corrigir o endereço ao voltar ao início do editor de perfil a partir de `?panel=history`. | Revalidado. Faltava confirmar a limpeza ao guardar. |

| 4 | 9,8/10 | 10/10 | Limpar o parâmetro do endereço ao regressar e ao guardar com sucesso. | Aprovado. Sem pendências no âmbito local. |\n\nAs revisões abrangeram código e cenários sintéticos. Não houve entrevistas, validação em telemóvel físico ou confirmação de dados em produção. A pontuação aplica-se à interface e às regras locais.
