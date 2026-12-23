# Cobranças da Arena · V5

A [etapa E do piloto](arena-usabilidade/etapa-e.md) atualiza a consulta, a confirmação do recebimento e a recuperação de pedidos de comprovativo. Segue-se o registo da implementação inicial da V5.

A vista inicial de `/arena/payments` é a lista por estado. A vista por convocatória mantém o cabeçalho da Arena e troca a fotografia, a fila de revisão e o agrupamento. A alternância ocupa uma linha adicional no telemóvel. A partir de 695 px de largura útil, a página coloca o resumo ao lado dos controlos e dos resultados.

## Auditorias da implementação

Dois revisores independentes avaliaram a interface e o negócio em cada ronda. As notas correspondem ao código e às capturas dos percursos revistos.

| Ronda | UI | Negócio | Resultado |
| --- | ---: | ---: | --- |
| 1 | 8,9 | 8,8 | Rever interruptores, contagens, tradução, revisão sem anexo, concorrência, projeção dos métodos e gravação. |
| 2 | 9,7 | 10 | Aprovado. Sugestão de separar a expansão de um método da respetiva ativação. |
| 3 | 9,8 | 10 | Aprovado após verificar que abrir e fechar o painel mantém o método inativo. |

## Reprodução em ambiente isolado

Usar uma base descartável, contas fictícias e um comprovativo de exemplo servido localmente. Não usar meios de pagamento nem caixas de correio reais.

1. Preparar duas convocatórias com 12 cobranças de 5 € cada. Em cada uma, nove pagas, duas pendentes e uma por validar. Adicionar dois comprovativos à mesma cobrança e nove pagamentos creditados ou reembolsados no histórico.
2. Como gestor, confirmar 90 € de 120 € e 75%. Conferir 24 registos no filtro inicial e 33 no histórico. Verificar os agrupamentos de 45 € em 60 €, a expansão das 12 linhas e a fila de dois pagamentos por validar. Uma transferência sem anexo permite pedir comprovativo ou verificar manualmente.
3. Abrir a mesma cobrança em duas sessões. Confirmar numa delas e tentar recusar na outra. O total passa para 95 €. A recusa desatualizada mostra o conflito e o servidor mantém a confirmação. Avançar para a cobrança seguinte e rever o pedido de comprovativo sem enviar o email.
4. Consultar como atleta e como membro do staff sem gestão financeira. Confirmar que os nomes e pagamentos dos restantes atletas não são listados e que não há configuração ou decisões. Abrir o histórico de uma equipa arquivada a partir do perfil da equipa e confirmar que o detalhe é só de leitura.
5. Desligar o MB WAY, abrir e fechar o painel, verificar o interruptor e voltar a ligar. Limpar as instruções de numerário e confirmar o valor vazio na base. Simular a mudança de dono. Verificar que o atleta só vê numerário e que os campos do novo dono estão vazios. Gravar apenas o novo MB WAY. Verificar que a transferência fica inativa e o IBAN e o titular anteriores são apagados.
6. Repetir a inspeção em Chromium a 320, 390, 820 e 1440 px, nos temas claro e escuro, com amostras em PT, EN, ES e FR. Com movimento reduzido, a fotografia não se desloca. Com movimento ativo, foram observados cerca de 16 px de paralaxe após 189 px de deslocamento da página.

## Verificação técnica

- `pnpm lint`, `pnpm ts-check`, `pnpm test`, `pnpm build` e `git diff --check` concluídos. A suite geral passou 1189 testes e ignorou 20. Permanecem 11 avisos de lint na área team-page e o aviso de compilação de Keyv via Ably.
- Com `JOGABOLA_TEST_DATABASE_URL` a apontar para PostgreSQL local descartável, os sete testes de `src/db/queries/__tests__/match-sessions.integration.test.ts` passaram em execução separada.
- Sem envio externo de email nem upload para R2 real. A validação dos comprovativos usou um ficheiro local de exemplo. A aplicação só aceita ligações HTTPS do diretório de comprovativos da respetiva cobrança no armazenamento configurado.
