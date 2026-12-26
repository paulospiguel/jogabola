# Etapa 4 · Verificação da Arena

**23 de dezembro de 2026 · Validação de campo pendente.** O piloto mantém-se local. Ainda não há observações de participantes, medianas de utilização nem decisão de expansão.

[Plano da Arena](../../superpowers/plans/2026-12-14-arena-usabilidade-e-temas.md) · [Histórico do piloto](piloto.md) · [Ficha do moderador](ensaio.html)

## O que se comparou

A referência técnica é `c48cd689`, anterior ao PR #60, com `ARENA_THEME_MODE=off`. O piloto parte de `0b4f1a9e` do [PR #61](https://github.com/paulospiguel/jogabola/pull/61), mais as correções locais de `codex/arena-piloto-4`, com `ARENA_THEME_MODE=pilot`. As duas versões correram em instâncias locais separadas de Next.js, com bases de teste independentes em PostgreSQL 16. A referência de produção a usar nas sessões deve ser confirmada no dia do ensaio.

O responsável pela execução técnica foi o Codex. Dois revisores independentes avaliaram as alterações e a evidência recolhida, um para os percursos, a acessibilidade e a UI e outro para o negócio, as permissões e a persistência. As notas abaixo avaliam a aplicação em condições de teste.

| Ronda | UI | Negócio | Constatação e correção |
| --- | ---: | ---: | --- |
| 1 | 8,9 | 8,9 | **Alta** — o painel atribuía à dívida o valor que aguardava validação e misturava moedas. Passou a usar cêntimos, moeda e estado de cada cobrança. **Média** — aumentou-se a área do perfil e retiraram-se da leitura as iniciais decorativas do campo. |
| 2 | 9,7 | 10 | **Média** — os controlos cortavam texto ampliado e a navegação lateral escondia opções em modo horizontal. O cabeçalho, os separadores e as respostas passam a várias linhas e a barra permite deslocação vertical. **Baixa** — o leitor de ecrã repetia a marca e anunciava as notificações em inglês. Ampliou-se a ligação para criar conta. |
| 3 | 9,7 | 10 | **Baixa** — «Revisar» partia em duas linhas na lista em castelhano. A largura passou a acompanhar a palavra e corrigiu-se a grafia de JogaBola na entrada de convidados em EN, ES e FR. A ficha sinaliza uma ordem de apresentação desequilibrada. |
| 4 | 9,8 | 10 | **Aprovado tecnicamente** — os dois revisores confirmaram as correções, a mesma presença nas duas rotas e a entrada de atleta sem associação automática. Não identificaram bloqueios materiais nas provas revistas. |

## Percursos verificados

Usaram-se contas fictícias e um plantel de vinte atletas. Uma convocatória gratuita tinha 18 confirmações em 22 lugares, uma ausência e uma resposta em falta. Outra tinha vinte cobranças de 7,50 €. Os totais referem-se a momentos diferentes da tarefa quando se altera uma presença. Os dados regressaram à situação inicial entre ensaios.

| Percurso | Observação técnica no piloto |
| --- | --- |
| A · Atleta e convidado | Em `/event/[id]`, um toque confirmou a presença. Durante o pedido, os botões ficaram indisponíveis. O estado «Presença confirmada» e as 19 confirmações persistiram ao recarregar. No sentido inverso, a confirmação na área protegida também ficou visível na ligação partilhada. A ligação sem sessão abriu a escolha entre conta e convidado. Um jogo terminado deixou de oferecer a confirmação. O teste de integração de convite expirado em `src/actions/__tests__/event-detail.integration.test.ts` verificou que o servidor recusa confirmações tardias e só o destinatário pode recusar o convite pendente. |
| B · Capitão e staff | Em `/arena/events/[id]`, «Sem resposta» isolou Tiago da Silva Ferreira e «Ausências» mostrou Tiago da Silva Freire. A revisão do lembrete ficou disponível ao capitão. O staff com gestão do evento e sem a permissão necessária não recebeu esse comando. Não houve envios. |
| C · Arena | Em `/arena`, o próximo treino e a resposta em falta estão identificados. Um toque abriu a criação. Título, tipo e local chegaram à revisão sem criar o evento. O campo Local manteve-se à vista ao reduzir a altura útil para 410 px. A referência e a primeira ronda indicavam 15 € pendentes. A correção mostra 7,50 € pendentes e 7,50 € por validar. |
| D · Entrada | Em `/onboarding`, a escolha de capitão abriu os objetivos. Saltá-los concluiu a entrada e levou à criação da primeira equipa. A base confirmou o papel e a conclusão sem criar uma associação. No percurso de atleta, o passo 3 permitiu voltar aos objetivos. Ao saltá-los, a Arena apresentou o perfil de jogador e indicou como responder a um convite. Não se criou uma associação. A admissão por convite real fica por observar. |
| E · Cobranças | Em `/arena/payments`, o resumo mostra 135 € recebidos de 150 €. Um toque filtrou os 7,50 € pendentes de Inês Martins. O segundo abriu o detalhe e a consulta não alterou o estado na base. O outro valor de 7,50 € pertence à revisão. |

### Matriz de navegador

Em Chromium com Playwright, a referência foi capturada a 360 × 800 e 1440 × 900 em cada percurso. A 360 px, a convocatória de gestão da referência ocupou 372 px. O piloto coube nos 360 px. A matriz do piloto foi executada por percurso, com PT-PT como base e amostras adicionais de idioma e ampliação.

| Condição | Configurações por percurso | Capturas A–E |
| --- | ---: | ---: |
| PT nos dois temas a 320 × 640, 360 × 640, 360 × 800, 390 × 844, 768 × 1024, 1024 × 768, 1440 × 900 e 844 × 390 | 16 | 80 |
| FR a 320 × 640 escuro, EN a 360 × 640 escuro e ES a 390 × 844 claro | 3 | 15 |
| Texto a 200% em FR a 320 × 640 claro e PT a 390 × 844 escuro | 2 | 10 |

Nas 105 vistas finais, conferiram-se o conteúdo carregado, o idioma, o tema, a largura pedida, a largura efetiva e o excesso horizontal do documento. Repetiram-se capturas que ainda mostravam carregamento. A verificação geométrica não assinalou controlos abaixo de 43 px nas vistas iniciais. A largura interna adicional no cartão de atleta em D corresponde ao recorte intencional da fotografia. A revisão visual cobre uma amostra das vistas e estados adicionais.

- No menu do atleta, «Escuro» persistiu após recarregar. O nome da marca e a região de notificações foram verificados na árvore de acessibilidade nos quatro idiomas.
- Em B, as setas deslocaram o foco entre separadores, Enter ativou a seleção e Espaço selecionou o filtro. Em 844 × 390, Cobranças ficou à vista e um gesto vertical ou Tab revelou Definições na barra recolhida, em ambos os temas.
- Os testes usaram movimento reduzido e uma simulação de atraso de 500 ms nos pedidos de escrita do ensaio de presença. A ampliação duplicou a fonte raiz. A escrita usou uma janela de altura reduzida. A árvore de acessibilidade, o teclado automatizado e a simulação de ecrãs não reproduzem todas as condições de uso.
- Continuam por verificar o zoom nativo, teclado virtual e físico em equipamento real, VoiceOver com Safari em iOS, TalkBack com Chrome em Android, o leitor de ecrã no computador, condições de rede reais e a leitura ao sol, à sombra e com pouca luz. O teste de convite fechado usou o fim do jogo. Fica por observar uma ligação de adesão expirada.
- Não se ligaram serviços externos. A falta de configuração do Notion gerou avisos de consulta dos testadores. A referência tentou obter o token do Ably em B e recebeu duas respostas 500. O chat em tempo real não foi validado. Não se recolheu telemetria opcional.

## Código e testes

A correção financeira está em `arena/_utils/dashboard-panorama.ts`, `arena/_components/dashboard-panorama-bento.tsx` e `arena/payments/ledger.ts`. Os testes de `dashboard-panorama.test.ts` cobrem duplicados, moedas diferentes e valores isolados por estado. A leitura e navegação mudaram em `athlete-header.tsx`, `athlete-event-detail.tsx`, `athlete-rsvp-entry-steps.tsx`, `attendance-ticket.css`, `event-detail.css`, `payments.css`, `callup-roster.tsx`, `sidebar.tsx`, `user-menu.tsx`, `logo.tsx`, `ui/toaster.tsx` e nas traduções da mensagem de convidado.

Executaram-se `pnpm lint`, `pnpm ts-check`, `pnpm test` e `pnpm build` em cópias isoladas, com a verificação de dependências prévias do pnpm desativada. Para os testes de integração, usaram-se as migrações locais até à 0013 e as variáveis de teste do projeto com uma base descartável. Não usar uma base partilhada para estes ensaios.

| Revisão verificada | Testes aprovados | Verificações |
| --- | ---: | --- |
| PR #61 sem a etapa 4 | 1 245 em 132 ficheiros | Lint, TypeScript, testes e build concluídos. CI, Security e Local stack aprovados no GitHub. |
| PR #61 com as correções da etapa 4 | 1 247 em 132 ficheiros | Lint, TypeScript, testes e build concluídos. |
| Árvore local com as restantes alterações da V5 | 1 297 em 135 ficheiros | Lint, TypeScript, testes e build concluídos. |

Mantêm-se 11 avisos de lint em `src/features/team-page` e o aviso de dependência dinâmica de Keyv através de Ably no build webpack. Os três totais são de execuções independentes. A ficha foi testada em Chromium a 320, 390 e 1440 px, incluindo temporização, importação, rejeição de duplicados e tempos inválidos, exportação em JSON e CSV, pares incompletos, ordem desequilibrada, erros críticos e mediana acima do limite.

## Como conduzir a sessão

1. Recrutar, com participação voluntária, pelo menos cinco capitães e cinco atletas com diferentes idades e experiência digital. Reservar sessões próprias para convidados de primeira utilização e staff com permissões limitadas. Usar contas de teste, equipas fictícias e convites preparados. Explicar que podem parar a qualquer momento. Não recolher nomes, imagens, contactos ou gravações.
2. Abrir a [ficha local](ensaio.html) num segundo dispositivo. Atribuir códigos consecutivos em cada perfil, sem duplicar códigos entre moderadores. Reservar blocos de números distintos se houver várias sessões. Manter o mesmo código por pessoa nesse perfil, dispositivo, brilho e ambiente em cada par. Só o moderador vê os títulos das tarefas.
3. Comparar primeiro a referência com o novo escuro. Depois comparar o novo claro com o novo escuro. Os números pares invertem a ordem dentro de cada par. Para os jogos A, B, C e D da ficha, preparar quatro conjuntos equivalentes com datas, nomes e valores diferentes. Restaurar o estado de partida antes de cada tentativa. Dar a cada atleta uma ligação válida à respetiva equipa. Preparar à parte uma ligação expirada e uma conta de staff restrita.
4. Selecionar a tarefa e o ambiente. No campo, repetir a resposta e a procura de quem falta ao sol e à sombra. Em casa com pouca luz, observar a entrada por convite e o próximo jogo. No escritório, observar os montantes e as pessoas. Incluir a mudança de aparência. Ler apenas a frase apresentada, sem apontar para botões.
5. Iniciar com o ecrã pronto. Se a primeira escolha for correta, marcar apenas «Ação correta». Caso contrário, marcar «Primeira escolha» e depois «Ação correta», se acontecer. Terminar ao ver o resultado ou quando a pessoa parar. Perguntar «O que ficou registado?». Classificar ajuda, erros, recuos e desistências. Registar o tempo de espera técnica medido em separado. Deixá-lo em branco se for desconhecido.
6. Exportar a sessão em JSON antes de fechar a janela. A ficha só conserva a sessão em memória. Importar os ficheiros sem repetições, guardar o CSV num local restrito e verificar pares, ordem, ausências e aparelhos. Manter os dados recolhidos fora do repositório. Os testes da ficha usaram registos artificiais e não contam para a amostra.

### Decisão após as sessões

Por tarefa, perfil, ambiente e versão, publicar as contagens brutas. Só interpretar grupos com pelo menos cinco pessoas e pares completos. A meta exige que pelo menos 80% encontrem a ação correta em até 5 segundos e concluam sem ajuda. Para responder ou localizar pendências, procurar uma mediana até 10 segundos até ao resultado. Um erro crítico de pessoa, resposta, valor, duplicação ou acesso bloqueia a aprovação. Comparar com a referência mesmo quando a meta é atingida e investigar regressões. Repetir tarefas falhadas com dados novos.

Se a pessoa encontra o comando mas lê mal o valor, rever a legibilidade. Se procura noutro menu, rever a organização e o nome. Se repete a ação, rever a confirmação. Os tempos automáticos não entram nesta decisão. A etapa 5 continua dependente da validação de campo.
