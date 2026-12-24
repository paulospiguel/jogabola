# JogaBola · levantamento de implementação

23 de dezembro de 2026 · [develop em 42221513](https://github.com/paulospiguel/jogabola/commit/42221513961cd651474abd483ae22cb5b5b03096) · [Índice dos planos](../superpowers/plans/README.md)

A revisão cruza os nove planos em curso com os ficheiros presentes, o histórico de Git e a evidência de QA local. Não inclui trabalho em branches externas à referência, contas de produção ou entrevistas. Uma alteração integrada em `develop` pode continuar por lançar.

## Ordem recomendada

| Prioridade | Trabalho verificado | O que falta e como saber que ficou concluído |
| --- | --- | --- |
| 1 · Jornada pessoal | A [estrutura do Clube](clubes-e-equipas-etapa-2.md) já inclui visão geral, equipas, calendário, criação e associação com resultados individuais. O perfil já tem autoavaliação e passagens declaradas. | [Primeira entrega privada](jornada-futebol.md) com funções simultâneas, filtros e histórico de confirmações da própria conta. Confirmar isolamento, navegação sem equipa e ausência de efeitos sobre a primeira convocatória. Reservar alterações do onboarding para depois da referência de campo. |
| 2 · Observabilidade | [Statsig no servidor](../../src/lib/analytics-server.ts) e consentimento já existem. O catálogo ainda aceita metadados livres. Faltam a fachada, captura central de erros e verificação de disponibilidade. | Começar com inventário e filtragem por evento do [plano](../superpowers/plans/2026-12-20-observabilidade.md). Testar falhas, revogação e cobertura. Distinguir confirmação efetiva de reserva e sucesso persistido de clique. Acordar a fonte agregada antes de abrir o funil. Manter serviços externos e gravações desligados até autorização. |
| 3 · AI Club OS | O [plano](../superpowers/plans/2026-11-25-ai-club-os.md) já tem base local, migrações, [adaptador de inferência](../../src/lib/ai/openrouter.ts), calendário e ligação entre jogo e convocatória. | Fechar os critérios do calendário com as provas de isolamento do ADR 0013. Definir o ator de serviço, âmbito, orçamento, revogação e repetição segura antes de ligar o Secretário. Usar dois clubes fictícios e testar revisão humana e respostas ambíguas. Os números 0006–0008 sugeridos no plano já estão ocupados por outros ADRs. Analista, voz e expansão dependem do piloto. |
| Em paralelo · Arena | [Ensaios locais dos percursos e temas](arena-usabilidade/etapa-5.md) e instruções para o piloto. | [Avaliar no exterior](arena-usabilidade/etapa-4.md), com capitães e atletas em dispositivos reais, incluindo tecnologias de apoio. Comparar com a referência, confirmar reversão e decidir expansão. |
| Em paralelo · Homepage | [Apresentação e primeira convocatória](homepage.md) já exercitadas localmente. | Após lançamento autorizado, medir cliques elegíveis, equipa, primeira convocatória e confirmação de outra pessoa em períodos comparáveis. Partilhar definições com Clube e Equipa. |
| Em paralelo · Clube e Equipa | [Etapas 0–5](clubes-e-equipas.md) integradas. [Etapa 6](clubes-e-equipas-etapa-6.md) tem guião, ficha e comparador local em `42221513`. | Ainda sem referência real. Confirmar consentimento, cobertura e janela, observar os dois perfis, registar dificuldades e repetir o teste após ajustes. A instrumentação atual não permite reconstituir o funil completo. |
| Integração · Staff e plantel | [QA aprovada](perfil-staff-v5.md), transferência e cartão em `b999bc23`, consolidação em `1e625513` e correções em `2e748ce4`. | Integração em `develop` já verificada. Manter regressões de titularidade e acesso. Não repetir a implementação por causa de caixas antigas no plano. |
| Integração · Treinador e dono | A paleta `8337b38a` precede `f5deb082` na mesma linha de desenvolvimento. [ADR 0013](../adr/0013-club-owner-operation.md) aceite. | Preservar a diferença entre leitura estrutural do dono e operação delegada ao staff. Acesso estrutural de administradores sem vínculo à equipa continua por decidir. |
| Manutenção · Estrutura de agentes | [Fontes canónicas](../agents/harness-context.md) e índice presentes. | Na cópia revista faltam também `CLAUDE.md` e `GEMINI.md`, além de `.claude/skills`. Reconciliar os adaptadores com a política atual do repositório e realizar a [verificação da tarefa 6](../superpowers/plans/2026-07-17-repository-agent-structure.md#task-6-verify-the-repository-interface). |

## Decisões em aberto

- O [ADR 0012](../adr/0012-journey-and-club-structure.md) continua proposto. Alargar a leitura a administradores, guardar novos históricos, mudar escalões, apresentar uma história coletiva ou alterar faturação requer decisões próprias.
- Reservar a medição de adoção para o lançamento autorizado. Uma sessão sintética valida o instrumento e o percurso. A eficácia comercial depende das sessões reais.
- A validação de [custos e privacidade](../development/observability.md) precede qualquer ativação de serviços. A etapa seguinte pode começar localmente sem instalar novos fornecedores.
