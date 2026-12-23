# Etapa E · Cobranças da Arena

Revisão técnica de 23 de dezembro de 2026 sobre a base Git `808ffa3f` e as alterações locais da V5. A validação de campo continua na etapa 4 do [plano da Arena](../../superpowers/plans/2026-12-14-arena-usabilidade-e-temas.md).

## Percurso verificado

Em `/arena/payments`, o resumo separa «Por validar», «Pendentes» e «Recusados». Na equipa fictícia havia 105 € recebidos, 25 € por validar, 25 € pendentes e 5 € recusados, num total de 160 €. Reembolsos e créditos ficam no histórico.

| Ação | Resultado observado |
| --- | --- |
| Tocar em «Pendentes» | Um toque mostra quatro cobranças, com pessoa, convocatória, valor e estado. |
| Abrir uma das linhas | Com dois toques desde o início vê-se a cobrança. Abrir o detalhe não altera o estado. Voltar recupera a pesquisa, o grupo expandido, a posição e o foco na linha. Recarregar mantém a cobrança aberta. |
| Rever um recebimento | O gestor confirma equipa, pessoa, valor e método. Em MB WAY e transferência, o painel identifica o titular e os últimos três ou quatro caracteres quando disponíveis. A referência atual pode diferir do destino original. Se os dados ou o ficheiro faltarem, o gestor tem de verificar o recebimento diretamente. Em numerário, confirma de quem recebeu o montante em mão. |
| Registar 5 € | O botão só fica disponível após confirmação explícita. O total passa para 110 €, ficam três pagamentos por rever na seleção e o estado persiste após recarregar. A aplicação apenas atualiza o registo da equipa. |
| Recusar ou rever uma decisão anterior | Uma etapa separada explica o efeito no total e distingue a decisão de um reembolso. |
| Abrir uma ligação `/arena/payments/[id]` | O servidor resolve a equipa da cobrança e verifica o acesso. A equipa ativa mantém-se. O atleta e o staff sem gestão financeira veem apenas as suas cobranças. O arquivo permite consulta. |

## Quatro rondas de auditoria

Dois revisores independentes avaliaram o código e as provas de execução. As notas exprimem a avaliação técnica dos revisores. A medição de usabilidade com participantes está pendente.

| Ronda | UI | Negócio | Resultado |
| --- | ---: | ---: | --- |
| 1 | 8,6 | 7,9 | Separar a consulta do registo, verificar o destinatário, preservar o contexto, recuperar respostas perdidas e alinhar o pedido de comprovativo com o percurso do atleta. |
| 2 | 9,5 | 9,5 | Explicar a mudança de destinatário, corrigir os intervalos entre ações e o título francês ampliado. Recuperar envios interrompidos. |
| 3 | 9,7 | 10 | Metas atingidas. Retirar a sugestão de pedir outro comprovativo durante o envio. |
| 4 | 9,8 | 10 | Correção confirmada, sem bloqueios materiais identificados. |

## Como repetir

Usar PostgreSQL local descartável, migrações atuais, contas de teste e `ARENA_THEME_MODE=pilot`. Simular o fornecedor de email e os ficheiros. Preparar dois jogos da mesma equipa, um titular, staff com e sem `payments.manage`, atletas, uma equipa arquivada e uma segunda equipa ativa. Usar dois separadores com sessões independentes.

1. Filtrar pendentes e abrir uma cobrança. Voltar e procurar por nome. Abrir «Por convocatória», expandir um grupo e entrar numa linha abaixo da dobra. No ensaio a 360 × 640, o regresso recuperou a linha `PAY-18` e a posição vertical de 1 234 px. Enter e Escape devolveram o foco à linha de revisão.
2. Alterar o titular mantendo os últimos dígitos, ou revogar a permissão após abrir a folha. Tentar confirmar com a versão anterior. Verificar que o servidor recusa a escrita. Repetir com montante, moeda, conta e arquivo alterados.
3. Atrasar a resposta e carregar duas vezes em registar. Confirmar um único pedido e um único registo. Concorrer com uma recusa noutro separador. Verificar a decisão guardada e o respetivo autor.
4. Interromper a ligação antes da escrita e depois de o servidor processar a decisão. A aplicação relê a cobrança antes de permitir repetir. Se a leitura falhar, «Atualizar estado» só consulta o servidor.
5. Pedir um comprovativo em dois separadores e verificar um único envio simulado. Interromper o processo com a reserva ativa. Após cinco minutos, o estado passa a incerto na leitura seguinte. Um reenvio exige confirmação com o atleta. Mudar de método durante o envio e verificar que a resposta tardia não sobrescreve a nova escolha.
6. Entrar como atleta na ligação de uma transferência com comprovativo facultativo e estado `review_required`. Verificar a presença do seletor de ficheiro. Repetir a consulta com staff sem gestão e com equipa arquivada.

## Verificação e limites

- A [migração 0013](../../../src/db/migrations/current/0013_payment_proof_request.sql) acrescenta duas colunas opcionais à tabela `payments` para o estado e o início do pedido. Aplicar antes da versão da aplicação que lê esses campos. A migração foi executada apenas em bases descartáveis.
- [Testes de integração](../../../src/actions/__tests__/payment-review.integration.test.ts) e [regras do destinatário e comprovativos](../../../src/lib/__tests__/payment-review.test.ts). Passaram 64 testes específicos em 9 ficheiros. Na bateria completa passaram 1 295 testes em 135 ficheiros, incluindo os de PostgreSQL.
- `pnpm lint` sem erros, com 11 avisos anteriores em `src/features/team-page`. `pnpm ts-check`, verificação Drizzle e `pnpm build` concluídos. O build webpack na cópia isolada manteve o aviso de dependência dinâmica de Keyv via Ably.
- No Chromium, a matriz de 18 combinações cobriu lista, revisão, confirmação e detalhe, com 72 capturas. PT nos temas claro e escuro a 320, 360, 390, 768, 1024 e 1440 px, orientação horizontal a 844 × 390 e amostras EN, ES e FR. Texto a 200% em PT e FR. Sem deslocamento horizontal da página nas amostras. Incluíram-se capturas de referência a 360 × 800 e 1440 × 900.
- Foram ensaiados toque emulado, teclado, nomes compridos, pesquisa vazia, ficheiro indisponível e falhas de rede. Ao deslocar a página 200 px, a fotografia moveu-se cerca de 17 px com movimento ativo e ficou imóvel com movimento reduzido.
- Sem operações financeiras, entrega de email externo ou upload real para R2. Faltam dispositivos físicos, leitor de ecrã, teclado virtual e participantes em contexto de utilização. A revisão técnica não mede o tempo de identificação por uma pessoa.
