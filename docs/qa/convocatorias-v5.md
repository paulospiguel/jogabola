# Convocatórias da Arena · V5

Verificação local de 22 de dezembro de 2026. A agenda, o bilhete e a criação seguem a proposta A. No detalhe, a resposta do atleta aparece imediatamente acima do plantel, como na proposta B.

## Revisões independentes da implementação

| Ronda | UI | Negócio | Resultado |
| --- | ---: | ---: | --- |
| 1 | 9,1 | 8,8 | Rever a miniatura, a ordem de teclado, os alvos táteis, o lembrete, a equipa visível, a saída da lista de espera e o histórico parcial. |
| 2 | 9,5 | 9,8 | Manter o aviso das 24 horas mesmo antes de entrar na janela de penalização. Dar mais espaço às ações em ecrãs baixos, reforçar o contraste do calendário e formatar os euros em PT-PT. |
| 3 | 9,7 | 10 | Aprovado pelos dois revisores. |

As notas são avaliações dos revisores sobre este âmbito. O conjunto reúne 53 capturas da implementação. Os ecrãs afetados foram recapturados após as correções.

## Evidências e reprodução

Em Chromium com PostgreSQL isolado e utilizadores fictícios, verificar a 320, 390, 820 e 1440 px, nos temas claro e escuro.

- **Agenda** — Com três eventos futuros e três anteriores, verificar a ordem, as contagens e o estado cancelado no histórico. A consulta limita separadamente os próximos eventos e os anteriores a 50 por grupo. O calendário permite consultar outras datas. O tipo do evento é inferido a partir do título, pois não existe uma coluna de tipo na sessão. A agenda e o calendário usam a mesma função.
- **Calendário** — Alternar entre mês, semana, ano e intervalo. Selecionar um dia com evento na grelha mensal e confirmar que a lista passa a mostrar a data escolhida.
- **Gestão** — Com 10 presenças em 14 lugares, duas ausências e duas respostas em falta, verificar que o lembrete menciona apenas quem não respondeu. Copiar o texto com a ligação sem enviar uma mensagem. Abrir diretamente um evento da equipa B com A ativa e verificar o nome e o bloqueio do seletor no detalhe.
- **Atleta** — Recusar e depois confirmar com vaga. Verificar a alteração de 10 para 11 confirmados, o destaque no campo e o acesso ao separador Chat. Num evento cheio, entrar e sair da lista de espera e verificar que continuam 10 presenças em 10 lugares.
- **Cancelamento** — Comparar o aviso condicional fora das 24 horas e o montante aplicável dentro desse prazo. A saída da lista de espera tem um diálogo próprio. A função partilhada com o servidor cobre a fronteira das 24 horas, o preço definido e o valor por omissão de 5,00 €.
- **Criação** — Rever a seleção de 14 atletas, distinguir lotação e convites quando se selecionam 18 para 14 lugares e concluir uma criação sem convites na equipa de teste. Verificar o novo evento na agenda.
- **Movimento e acessibilidade** — Ao deslizar 265 px, a translação vertical da fotografia variou de −1,24% para 2,44%. Com movimento reduzido ficou desativada. Medições no detalhe a 390 px deram 44 px para os separadores e seletores e 49 px para alterar a resposta. Confirmar também o detalhe a 320 px em inglês, espanhol e francês.

## Verificação técnica

- `pnpm test` passou com 1 177 testes aprovados e 18 ignorados.
- `pnpm ts-check` e `git diff --check` passaram.
- `pnpm lint` terminou com 11 avisos anteriores em `src/features/team-page`.
- `pnpm build` passou com o aviso de dependência dinâmica de Keyv via Ably.
- Nas duas pré-visualizações locais, os pedidos anónimos à lista e ao detalhe devolveram HTTP 307 para `/auth`.

O ambiente isolado não tinha chave do Ably. A entrega de mensagens em tempo real não foi validada. A gravação mostra uma conta fictícia e omite o tempo de carregamento inicial e parte da transição entre páginas.

## Convites terminados e chat

Segunda verificação local de 22 de dezembro de 2026, dedicada aos três casos em aberto no guia de continuidade. As notas abaixo são avaliações independentes de dois agentes sobre o código e a evidência deste âmbito.

| Ronda | UI | Negócio | Decisão |
| --- | ---: | ---: | --- |
| 1 | 7,1 | 8,2 | Bloquear a confirmação tardia, distinguir reserva e presença e mostrar falhas do chat. |
| 2 | 9,4 | 9,5 | Regressar ao Plantel se o separador desaparecer, retirar a promessa de chat a visitantes, distinguir reembolsos e recuperar notificações perdidas. |
| 3 | 9,7 | 9,7 | Preservar a reserva e o pagamento ao voltar a confirmar, incluindo por código de convidado. |
| 4 | 9,8 | 10 | Aprovado. Verificadas a reconfirmação sem novo pedido de pagamento e a área de toque de «Entrar». |

### Reprodução

Usar uma base local descartável e dados fictícios. No ensaio foram usadas cinco contas, uma equipa e seis eventos. Não se efetuaram cobranças nem comunicações externas.

| Percurso | Ensaio e resultado |
| --- | --- |
| Convite público e Arena | Abrir eventos terminados, com e sem hora final. Confirmar que não há ação para aceitar, pedir código ou cancelar uma presença histórica. Recusar um convite pendente e recarregar. A ausência persistiu nas duas vistas. |
| Expiração com a página aberta | Terminar o evento na base de teste após abrir o convite. O servidor rejeitou a confirmação com `EVENT_ENDED` e manteve a resposta pendente. Ao terminar enquanto o separador Chat estava bloqueado, a vista pública regressou ao Plantel. |
| Lotação e pagamento | Num jogo cheio, entrar e sair da lista de espera sem pedido de pagamento. Num jogo com vaga, interromper a confirmação e verificar que o painel só aparece após a reserva confirmada. Adiar, retomar e cancelar a partir do Chat. Verificar a multa indicada antes de aceitar. |
| Reembolso | Abrir o resultado por identificador e por nome da convocatória. Um evento diferente não apresentou o pagamento. Cancelar e voltar a confirmar com conta e, depois, por código de convidado local. A reserva e o reembolso mantiveram-se sem novo pedido de pagamento. Os testes de integração cobrem ainda crédito, aprovação, pagamento e os dois estados de revisão. |
| Permissões | O dono e o treinador com `events.manage`, ambos fora do plantel, abriram a conversa na Arena. Um membro do staff sem essa autorização e sem presença ficou bloqueado. O convite público requer sessão e presença confirmada para ler a conversa. Revogar a permissão removeu o conteúdo e o editor na atualização seguinte. |
| Falha de comunicação | Interromper um pedido de histórico e um envio no navegador. A leitura preservou as mensagens já apresentadas e o envio conservou o texto. Repetir a leitura e o envio, verificar uma única mensagem, ocultar, repor e eliminar. O foco regressou ao separador Chat com Escape. |
| Recuperação | Criar uma mensagem apenas na base, sem aviso em tempo real. Surgiu em cerca de 15 segundos com o chat aberto. A aplicação consulta o histórico de 15 em 15 segundos em caso de falha e a cada minuto quando ligada, para recuperar publicações perdidas. Os avisos transportam apenas o sinal de alteração. O servidor volta a autorizar a leitura das últimas 100 mensagens. |

### Cobertura e limites

- Chromium em tema claro e escuro, a 320, 360, 390, 820 e 1280 px. O convite e a Arena foram também testados durante a expiração a 360, 390 e 1280 px nos dois temas. Verificados os textos do convite em português, inglês, espanhol e francês.
- `pnpm lint` terminou com os mesmos 11 avisos em `src/features/team-page`. `pnpm ts-check` e `pnpm test` passaram, com 1 254 testes em 131 ficheiros. `pnpm build` passou numa cópia isolada, com o aviso de dependência dinâmica de Keyv via Ably.
- A autorização, a persistência e a recuperação foram verificadas com PostgreSQL local. A publicação em falha e a reconexão do subscritor foram simuladas em testes. A entrega real pelo Ably continua por verificar num ambiente com chave configurada. Não houve publicação em produção.

## Piloto B · Quem ainda não respondeu?

Em 22 de dezembro de 2026, dois revisores avaliaram o percurso do capitão na Arena, na agenda e no detalhe da convocatória. As notas dizem respeito à implementação e às provas locais. A etapa de observação com participantes reais continua pendente.

| Ronda | UI | Negócio | Decisão |
| --- | ---: | ---: | --- |
| 1 | 8,6 | 7,5 | Atualizar as respostas antes da revisão e da cópia. Corrigir duplicados, pagamentos indevidos na lista, permissões e acesso ao fim do painel. |
| 2 | 9,4 | 9,3 | Recuperar sem ligação, mostrar os primeiros nomes num toque e impedir o reaparecimento de convites antigos. Excluir contas sem verificação da aplicação de multas. |
| 3 | 9,8 | 10 | Os dois revisores aprovaram o percurso técnico. |

### Como repetir

Usar uma base local descartável, contas fictícias e duas equipas. A primeira convocatória tem 14 vagas, 10 confirmados, 1 reserva, 2 ausências, 1 resposta ambígua e 2 convites sem resposta. A segunda tem 20 convidados com nomes compridos. Preparar também um jogo terminado e outro sem convites.

| Cenário | Resultado verificado |
| --- | --- |
| Dono que não joga | A Arena e a agenda indicam dois convites sem resposta. Abrir o jogo apresenta a lista nominal. A 320×640 e 360×640, tocar em «Sem resposta» coloca os dois nomes e «Rever lembrete» acima da navegação. Os alvos dos nomes medem 44 px de altura. |
| Comunicação | Abrir o lembrete. Registar uma ausência na base local antes da cópia. A primeira tentativa mostra apenas o nome restante e pede nova revisão. A segunda copia o pedido e a ligação pública, sem nomes ou contactos. Se responder o último convidado, deixa de ser possível copiar. Nenhuma mensagem é enviada pelo sistema. |
| Permissões | Foram usadas sessões distintas para dono, atleta, gestão de presenças, comunicação e staff sem privilégios de escrita. Retirar a permissão de comunicação com o painel aberto impede a cópia e remove a pré-visualização. As ausências e os convites pendentes ficam fora dos menus de gestão. |
| Falha recuperável | Interromper um pedido, recusar a escrita na área de transferência e desligar a rede do Chromium ao abrir e ao copiar. Verificar seleção manual quando falha a cópia e nova consulta quando falha a rede. Uma falha de leitura não apresenta zero respostas. |
| Identidade e cancelamento | Repetir com uma conta verificada e com um código de convidado. Um convite manual e a respetiva resposta no mesmo jogo contam uma vez. Uma saída voluntária ou remoção pelo gestor não volta a expor convites antigos duplicados. Preservam-se o homónimo e o convite noutro evento. |
| Gestão e pagamentos | As mutações verificam equipa, evento, participante, estado e autorização. Duas promoções para a última vaga deixam apenas um novo confirmado. O servidor restringe os pagamentos dos outros atletas ao staff e ao dono. Uma multa exige conta verificada, presença confirmada, gestão de presenças e pagamentos, preço positivo e montante revisto. Repetir o pedido não duplica o registo. |

### Provas e limites

- Chromium com os temas claro e escuro a 320, 360, 390, 768, 1024 e 1440 px. Os testes cobrem PT, FR, ES e EN distribuídos pelas larguras, teclado, movimento reduzido, paisagem a 844×390 e texto a 200%. O botão de cópia permaneceu acessível com os 20 nomes. A área de transferência foi simulada para verificar o conteúdo e a falha.
- PostgreSQL local com migrações reais. Os testes de regressão estão em `src/actions/__tests__/event-detail.integration.test.ts`. Para os ativar, configurar `JOGABOLA_TEST_DATABASE_URL` num servidor local descartável que permita criar e remover bases de teste.
- `pnpm lint` terminou com os mesmos 11 avisos em `src/features/team-page`. Passaram `pnpm ts-check` e `pnpm test`, com 1 261 testes em 131 ficheiros. `pnpm build` passou numa cópia isolada, com o aviso de dependência dinâmica de Keyv via Ably.
- Faltam ensaios de campo, equipamentos físicos, leitores de ecrã e a comparação com participantes do piloto. Nenhum envio externo, cobrança real ou publicação em produção.

## Piloto C · Arena e criação

A [verificação da etapa C](arena-usabilidade/etapa-c.md) cobre a prioridade do próximo compromisso, os percursos por papel, a retoma da edição, a repetição de pedidos e as séries com mudança de hora. A quinta ronda terminou com 9,8/10 em UI e 10/10 em negócio.
