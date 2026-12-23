# Etapa 5 · Expansão da Arena

**Preparação local em 23 de dezembro de 2026. A ativação geral continua suspensa.** O piloto da [etapa 4](etapa-4.md) aguarda a decisão de campo. Não foram contactadas equipas, enviados eventos para Statsig, recolhidos dados de participantes ou alteradas configurações de produção.

[Plano](../../superpowers/plans/2026-12-14-arena-usabilidade-e-temas.md) · [Aparência](../../adr/0009-arena-appearance.md) · [Observabilidade](../../adr/0011-observability.md) · [Ficha de campo](ensaio.html)

## Âmbito e prova técnica

O Codex executou a verificação em `codex/arena-expansao-5`, sobre o [PR #62](https://github.com/paulospiguel/jogabola/pull/62) em `25f1d94b` e as alterações locais da V5 que já existiam. Para reproduzir a interface, usar também essas dependências. O PR da etapa 4 não inclui o trabalho da etapa 5.

A validação usou a compilação de produção local de Next.js, Chromium e duas bases PostgreSQL descartáveis, com migrações e dados sintéticos. Uma base para os testes de integração e outra para os percursos. As sessões foram criadas na instância local com contas fictícias. Cada linha corresponde a uma página de `src/app/(mobile)` ou à variante de evento inexistente. O nome da rota identifica o ficheiro `page.tsx` e a pasta de componentes adjacente. As transferências foram exercitadas com ligações inválidas. O regresso do pagamento usou uma cobrança já confirmada. A interface de consentimento foi verificada separadamente nos dois temas.

| Lote | Rota | Página | Observação |
| --- | --- | --- | --- |
| 1 | `/auth` | Autenticação | Email, ações de entrada e termos. O formulário mantém a paleta clara nos dois modos. |
| 1 | `/arena/profile` | Perfil | Identidade, foto e aparência. O recuo preserva a preferência. |
| 1 | `/arena/profile/public` | Perfil público | Editor privado e estado da página. Nenhuma publicação. |
| 1 | `/arena/profile/self-assessment` | Autoavaliação | Posição e escolhas do atleta. Sem gravação. |
| 1 | `/arena/notifications` | Notificações | Título, detalhe, hora e filtros. Na falha de «Marcar lidas», duas continuam por ler. Repetir com sucesso deixa zero. |
| 1 | `/transfer/[token]` | Transferência da equipa | Ligação inválida. Sem dados do titular e sem alteração de propriedade. |
| 1 | `/club-transfer/[token]` | Transferência do clube | Pedido indisponível. Sem acesso concedido. |
| 1 | `/arena/settings` | Definições | Redireciona para o perfil e mantém a aparência. |
| 1 | `/event/[id]/payment/result/[paymentId]` | Retorno de pagamento | Valor fictício e estado confirmado com regresso ao evento. Sem operação financeira. |
| 1 | `/event/[id] (404)` | Evento não encontrado | Mensagem de indisponibilidade, marca e regresso ao início. |
| 2 | `/arena/squads` | Plantel | Vinte atletas, nomes semelhantes e ações do responsável. |
| 2 | `/arena/squads/player/[id]` | Ficha do atleta | Percurso a partir de uma equipa autorizada, com nome longo. |
| 2 | `/arena/squads/player/[id]/chat` | Conversa com atleta | Indicação de funcionalidade futura e regresso. Sem envio simulado. |
| 2 | `/arena/staff` | Equipa técnica | Proprietário, funções e permissões legíveis. Ligação ao plantel. |
| 2 | `/arena/club` | Clube | Entrada a partir de equipa independente e opções disponíveis. Sem criar uma associação. |
| 2 | `/arena/club/[clubId]` | Calendário do clube | Equipas e adversário identificáveis, hora local e resumo de jogos. |
| 2 | `/arena/club/[clubId]/settings` | Definições do clube | Épocas, adversários e ciclo de vida. Sem submissões. |
| 2 | `/arena/club/[clubId]/fixtures/[fixtureId]` | Ficha de jogo | Ambos os nomes completos e início às 11h20. A ligação à convocatória fica disponível sem alterar o jogo. |
| 2 | `/arena/club/[clubId]/fixtures/new` | Novo jogo | Seleção de adversário, data e época. Sem criar um jogo. |
| 2 | `/arena/calendar` | Calendário | Abre a vista de calendário nas convocatórias. |
| 2 | `/arena/team` | Equipa | Identidade, edição e acesso a definições. |
| 2 | `/arena/team-settings` | Definições da equipa | Redireciona para a ficha da equipa. |
| 2 | `/arena/team/public` | Página da equipa | Editor e pré-visualização do equipamento. Sem publicação. |
| 3 | `/arena/historical` | Histórico | Demonstração com datas, casa e fora e resultados localizados. |
| 3 | `/arena/rankings` | Classificações | Demonstração com pontos, equipa e desempenho. Marcadores e assistências têm posições traduzidas. |
| 3 | `/arena/simulator` | Simulador | Cenário fictício, equipas e comandos. Sem alteração de resultados reais. |
| A–E | `/arena/events` | Convocatórias | Vista de lista e acesso à criação. |
| A–E | `/arena/payments/[id]` | Detalhe de cobrança | Estado individual de uma cobrança fictícia e ação disponível. |
| A–E | `/event/[id]` | Resposta do atleta | Identificação do treino, plantel e resposta. O painel de consentimento pode ser dispensado. |
| A–E | `/arena/events/[id]` | Gestão da convocatória | Acesso do responsável às presenças e aos filtros. |
| A–E | `/arena` | Arena | Próxima atividade e atalho para criar uma convocatória. |
| A–E | `/onboarding` | Entrada | Primeira escolha de função e acesso às preferências. |
| A–E | `/arena/payments` | Cobranças | Totais e montantes por confirmar separados. |

## Medição e privacidade

Os ficheiros `src/providers/analytics.tsx`, `src/lib/analytics-client-gate.ts`, `src/lib/arena-analytics.ts`, `src/lib/analytics-server.ts` e `src/hooks/use-arena-task.ts` separam os fluxos do piloto. Em `standard` mantém-se a integração normal. Em `off` e `prepare` os adaptadores gerais estão inativos. Em `pilot` o emissor é exclusivo do navegador e aceita apenas dois eventos da aplicação. A lista experimental de rotas mantém-se limitada pelo ADR 0009.

- Iniciar o cliente após consentimento estatístico válido, com chave disponível e sessão resolvida. Esperar pela inicialização. Mudar de conta, sair ou revogar a autorização invalida o emissor anterior. Sem fila de ações a recuperar depois do consentimento.
- O cliente do piloto usa identificadores aleatórios em memória, sem URL de página, referenciador, cookies, armazenamento persistente ou identificação da conta. A lista de campos permitidos exclui nomes, contactos, valores monetários, localizações, respostas, texto livre, tokens e identificadores do domínio. O identificador de tentativa é aleatório. Não permite calcular retenção pessoal.
- `arena_task` recebe `started`, `first_action`, `completed` ou `error`. A chave `attempt` une as fases por tarefa. O relatório fixa o tema efetivo, a preferência e a classe de ecrã do início. Uma rotação não cria nova tentativa. As classes são inferior a 768, de 768 a 1023 e a partir de 1024 px.
- `arena_theme_changed` regista uma escolha explícita diferente da anterior na entrada ou na Arena elegível. O valor indica a nova preferência. Alterações do sistema operativo, sincronização e recarregamento ficam fora.

| Tarefa | Quando começa | O que conta como conclusão |
| --- | --- | --- |
| A · `attendance` | Resposta própria de atleta autenticado, no evento ou na gestão | Persistência aceite pelo servidor. Convidados e respostas por terceiros ficam de fora. |
| B · `roster` | Responsável escolhe o filtro de quem ainda não respondeu | O filtro selecionado foi aplicado no ecrã. Não prova que o utilizador identificou a pessoa certa. |
| C · `dashboard` | Responsável abre a criação de convocatória a partir da Arena | Criação confirmada. Uma segunda criação após sucesso recebe outra tentativa. |
| D · `onboarding` | Entrada elegível, incluindo retoma | Conclusão aceite pelo servidor, incluindo a opção de saltar dados facultativos. |
| E · `payment_review` | Abertura da revisão de uma cobrança | Resultado confirmado da revisão pelo servidor. A consulta de pendentes é distinta. |

Em A, B e C o início coincide com a primeira interação intencional. As durações excluem o tempo até descobrir a ação. Para medir essa descoberta e a compreensão do resultado usar o ensaio moderado. Em todos os casos, um erro pode ser seguido de nova tentativa de gravação sem duplicar o início durante a mesma operação. Uma montagem nova conta separadamente. Não interpretar a métrica como pessoas únicas.

## Comparação antes da disponibilização

1. Obter a decisão da etapa 4 por perfil e tarefa, testar no exterior e em equipamento real, confirmar equivalência da instrumentação entre versões e inspecionar a receção no ambiente de teste autorizado. Se a versão anterior não emitir o mesmo contrato, comparar apenas ensaios moderados equivalentes até instrumentar essa referência. Não inventar eventos para preencher lacunas.
2. Escolher equipas voluntárias comparáveis por dimensão, atividade, papel e frequência de jogo. Registar versão e janela comum. Separar ambientes e exportações de referência e piloto. O interruptor afeta todo o ambiente e não atribui equipas. Expandir um lote de cada vez após validar os percursos. Sem inferir causalidade a partir da escolha voluntária de tema.
3. Preparar um ficheiro JSON por grupo fora do repositório, com uma lista de linhas normalizadas. Usar `name`, `value`, `metadata`, `time` em milissegundos UTC e `consented`. Este último é uma condição da exportação. Só o marcar como verdadeiro quando a origem e a autorização à data do evento estiverem verificadas. Excluir dados sem prova, incluir apenas os campos necessários e remover entregas repetidas na origem. Nenhuma sessão sem autorização entra no denominador.
4. Executar, por exemplo, `pnpm exec tsx scripts/arena-pilot-report.ts 2026-12-31T23:59:59Z < grupo.json`. O script de leitura local chama `src/lib/arena-measurement.ts`. Fornecer os eventos até ao corte e aguardar 30 minutos após o último início antes de fechar uma janela. Conservar contagens brutas, incluindo os grupos pequenos.
5. Cada início único fica concluído se houver confirmação até 30 minutos inclusive, abandonado se a janela terminar sem confirmação, ou pendente. Se ainda houver pendentes, a taxa fica sem valor. Dividir conclusões pelos inícios únicos e comparar mediana de duração das conclusões, erros totais, tentativas com erros e alterações voluntárias de tema. O relatório descarta fases órfãs e repetições da mesma fase. Contar falhas ocorridas em instantes distintos. Não somar medianas.
6. Medir D7 e D30 como sinal secundário em contagens agregadas por grupo, com a mesma definição de atividade e denominador autorizado no início. Usar apenas uma fonte de acompanhamento longitudinal consentida e verificada. Se não existir, deixar a retenção como indisponível. Não cruzar identificadores efémeros nem criar perfis persistentes.

## Recuo

Em falha de contraste, suspender o lote, repor `ARENA_THEME_MODE=off` e reiniciar a instância. No mesmo navegador confirmar `data-arena-theme="dark"`, classe escura, paleta legível, `/auth` clara e a preferência local intacta. A prova de perfil no navegador local passou por claro, escuro e novamente claro com a mesma preferência. `prepare` só grava escuro num navegador sem escolha.

Para uma regressão funcional, suspender a versão afetada, voltar ao artefacto validado anterior incluindo estrutura e navegação e repetir o cenário com o mesmo papel, dados equivalentes e controlo de persistência e autorização. Registar revisão, falha e decisão antes de reabrir o lote. Não desfazer gravações de utilizadores. O ensaio do interruptor não constitui uma reversão de produção.

## Rondas e limitações

A avaliação independente separa experiência visual e integração de negócio. As pontuações abaixo referem-se ao trabalho técnico local.

| Ronda | UI | Negócio | Constatação e correção |
| --- | ---: | ---: | --- |
| 1 | 7,8 | 6,5 | Corrigidos o tema de recuo, as operações falhadas em notificações, os resultados traduzidos e a leitura em ecrãs estreitos. O piloto passou a isolar a medição de nomes, caminhos e dados de conta. |
| 2 | 8,4 | 8,8 | Corrigidos o contraste do diálogo de cookies, as mensagens de notificação, os nomes e a hora na ficha de jogo. A medição geral permanece inativa no recuo e a segunda criação e as escolhas da entrada têm cobertura. |
| 3 | 9,5 | 10 | A repetição da ligação antiga ao calendário expôs uma falha de navegação. O redirecionamento passou para `next.config.ts`. O botão de criação deixou de tapar a lista de jogos, o cabeçalho de autenticação adapta-se ao texto ampliado e as posições passaram a números. |
| 4 | **9,8** | **10** | Os dois revisores confirmaram as correções. Os 12 pedidos adicionais a `/arena/calendar` receberam HTTP 308, abriram `/arena/events?view=calendar` e conservaram os parâmetros de data e texto codificado. A autorização de criação continua dependente de `canCreateFixtures` e das validações do servidor. |

### Como se verificou

- A matriz local reúne **990 capturas**. São 32 rotas e o caso de evento em falta, cada um com 30 combinações. Em português foram testados Claro e Escuro a 320×640, 360×640, 390×844, 768×1024, 1024×768, 1440×900 e 844×390. A ampliação do tamanho de letra para 200% foi testada nos dois temas a 320×700 e 390×844. Em inglês, castelhano e francês usaram-se ambos os temas a 320×640 e 390×844. A rota de autenticação continua clara mesmo com preferência escura.
- O ensaio percorreu páginas em Chromium com movimento reduzido e dados fictícios. Alternou larguras depois de carregar a página e recolheu o tema, o idioma, as dimensões, a árvore de acessibilidade e a imagem. As capturas foram consolidadas entre iterações, repetindo os cenários afetados. A última correção repetiu 90 combinações. A verificação automatizada não sinalizou excesso de largura da página na matriz final. A inspeção visual por amostragem detetou sobreposições que uma medição de largura isolada não identifica.
- Foram também verificadas a mudança de classificações com Tab, Enter e Espaço, falha e repetição na leitura das notificações, as preferências de cookies em ambos os temas com estatísticas desativadas, o carregamento lento de uma cobrança e o seu estado resolvido. O site público, o cronómetro e a ligação a um perfil público inexistente conservaram a paleta clara. O carregamento do detalhe e a falha de gravação foram induzidos apenas no navegador de ensaio.
- Durante o ensaio em lote, a consulta de sessão devolveu HTTP 429 em parte das visitas. Essas visitas foram repetidas com menor concorrência. A matriz exclui os estados de espera dessas tentativas. O limite de pedidos da aplicação foi preservado.
- A galeria local contém 36 exemplos e liga à matriz com CSV. Verificaram-se as 36 imagens a 320, 390 e 1440 px, os filtros e os 992 destinos locais da matriz. Os ficheiros pesados ficam fora do repositório.
- Cópia isolada com o mesmo `src/`, configuração do Next e script de medição. `pnpm lint` terminou sem erros e com 11 avisos já existentes. `pnpm ts-check` passou. `pnpm test` executou 1 317 testes em 138 ficheiros, incluindo integração PostgreSQL. `pnpm build` passou com o aviso de dependência dinâmica de Keyv via Ably. `git diff --check` passou.
- O relatório local recebeu uma amostra com uma tentativa, uma repetição de fase, um evento sem autorização, uma falha e uma confirmação. Devolveu um início, um erro e uma conclusão em 3,9 segundos. Os 3,9 segundos foram definidos nos dados fictícios para testar o cálculo.

### Verificação da entrega isolada

O conjunto preparado sobre a etapa 4 inclui o painel de cookies e a proteção contra falhas de persistência. A restante V5 em curso ficou separada. A primeira revisão desta entrega obteve 9,7 em UI e 9 em negócio. O painel anterior podia manter a permissão de estatísticas após falhar a gravação da recusa. A segunda revisão, após a correção, obteve 9,8 em UI e 10 em negócio. Se o navegador impedir todas as formas de persistência, a recusa em memória dura até a página ser recarregada.

A cópia isolada passou em TypeScript, nos 1 274 testes de 136 ficheiros com PostgreSQL local e na compilação. O lint terminou com 11 avisos. A compilação manteve o aviso de Keyv via Ably. A matriz visual e os resultados superiores referidos na secção anterior foram recolhidos no espaço de trabalho com a restante V5.

**Próxima decisão.** Manter as condições de saída de 5.1, 5.3 e 5.4 em aberto até cumprir os requisitos do piloto e registar a decisão de expansão.

Ficam pendentes a prova exterior com participantes, Safari em iOS e Chrome em Android físicos, leitores de ecrã reais, teclado virtual nativo, validação externa de Statsig, grupos comparáveis e retenção D7/D30. Não existe decisão para lançar a coorte nem para encerrar o plano.
