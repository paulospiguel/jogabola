# 11. Subscrições dos planos JogaBola

**Direção de produto definida.** Entidade portuguesa, lançamento em Portugal, expansão para os restantes mercados europeus e depois para o Brasil. Subscrições por cartão. Fornecedor proposto para piloto, sujeito a validação comercial, fiscal e técnica.

## Recomendação

Validar primeiro Stripe Checkout, Billing e portal alojado em Portugal, em euros, com cartão para renovação automática. Configurar a compra do plano separadamente dos métodos disponíveis nas cobranças das equipas.

Dar prioridade à Paddle se for necessário delegar a venda e a gestão de impostos indiretos em vários mercados. Confirmar se os clubes aceitam documentos emitidos pela Paddle e pedir uma proposta em euros. A Paddle admite negociar produtos abaixo de 10 USD.

## Âmbito observado

- [Preços](../../src/constants/plans.ts) em EUR. Grátis sem cobrança, Básico, Amador e Profissional com duas periodicidades, Campeão por contacto.
- [Página de planos](<../../src/app/(public)/(website)/_components/plans-section.tsx>) envia planos pagos para a lista de espera e não transporta a periodicidade. A futura compra deve mostrar o total debitado, a periodicidade, os impostos e a próxima renovação.
- [Os limites](../../src/lib/plan-usage.ts) dependem de `user.planTier` do dono e abrangem as suas equipas. A proposta mantém a subscrição na conta do dono. Uma transferência de equipa não transfere o contrato. Uma subscrição por clube exigiria rever o modelo antes da integração.
- Os pagamentos entre atletas e equipas, incluindo a configuração de recebimentos da equipa, ficam fora desta subscrição.

## Alcance da subscrição

Interpretamos o pedido de cobertura global como uma subscrição por conta titular, partilhada por todas as equipas que possui, independentes ou distribuídas por vários clubes. Aplicam-se os limites do plano no âmbito de cada métrica. Por exemplo, duas equipas do mesmo dono em clubes diferentes consomem a mesma quota mensal de eventos. Uma terceira equipa que esse utilizador apenas treina consome a quota do respetivo dono. O acesso aos dados continua a exigir autorização por equipa e clube.

Ao transferir uma equipa, verificar a capacidade do destinatário e aplicar as regras de reconfiguração de recebimentos do [ADR 0006](0006-team-staff-and-roster.md). O cartão, o contrato e o acesso ao portal ficam com o titular. Para um clube pagar por equipas de vários donos, será necessário definir faturação por organização e delegação explícita.

## Cobranças dentro da aplicação

Preservar o registo de dinheiro, transferência e MB WAY externo quando configurados. Distinguir instruções, comprovativo por validar e pagamento confirmado. O registo de uma divisão de despesas entre amigos não pressupõe que o JogaBola possa processar ou distribuir o dinheiro. Validar o tipo de atividade e o destinatário junto do fornecedor antes de ativar cobranças integradas.

| Etapa | Métodos a avaliar para cobranças pontuais | Verificação antes de disponibilizar |
| --- | --- | --- |
| Portugal · EUR | Cartão, Apple Pay, Google Pay, [MB WAY](https://docs.stripe.com/payments/mb-way) e [Multibanco](https://docs.stripe.com/payments/multibanco) | Confirmar elegibilidade do destinatário. Uma referência emitida fica pendente até confirmação assíncrona. Testar expiração. |
| Restante Europa | Cartão, carteiras e meios bancários locais para cada país e moeda | Usar [métodos dinâmicos](https://docs.stripe.com/payments/payment-methods/dynamic-payment-methods) apenas entre os autorizados pela equipa e compatíveis com o prazo de cobrança. Validar preços, moeda e reembolsos por mercado. |
| Brasil · BRL para Pix | [Pix](https://docs.stripe.com/payments/pix), cartão e boleto quando elegível | Confirmar a ativação do Pix na conta relevante e a capacidade de pagar a destinatários brasileiros. A [cobertura transfronteiriça do Connect](https://docs.stripe.com/connect/cross-border-payouts) exige validação específica para este corredor. Avaliar fornecedor local se necessário. |

O servidor determina a equipa, destinatário, montante e moeda. Não disponibilizar meios sem configuração válida. Evitar duplicar a liquidação entre confirmação manual e automática, incluindo quando chega uma confirmação tardia. Isolar as notificações das equipas das que alteram o plano. Testar com dois donos, duas equipas do mesmo dono, staff, transferência e repetição de notificações.

## Estimativa por cobrança

[Stripe Portugal](https://stripe.com/pt/pricing) com cartão normal do EEE a 1,5% + 0,25 € e [Billing](https://stripe.com/pt/billing/pricing) a 0,7%. A [Paddle](https://www.paddle.com/pricing) anuncia 5% + 50¢. Para comparar, simulamos a parcela fixa como 0,50 €, sujeita a confirmação. O anual assume um débito único de 12 vezes o equivalente mensal publicado.

| Plano | Débito mensal | Stripe | Paddle simulada | Débito anual | Stripe | Paddle simulada |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Básico | 4,99 € | 0,36 € | 0,75 € | 47,88 € | 1,30 € | 2,89 € |
| Amador | 9,99 € | 0,47 € | 1,00 € | 95,88 € | 2,36 € | 5,29 € |
| Profissional | 24,99 € | 0,80 € | 1,75 € | 239,88 € | 5,53 € | 12,49 € |

Com 100 clientes no Básico mensal, a diferença estimada é de 38,97 € por mês antes de arredondar por transação. Se o custo adicional de faturação e gestão fiscal direta ultrapassar esse valor, a vantagem da Stripe neste cenário desaparece. Recalcular com volumes reais, câmbio, cartões internacionais, impostos sobre comissões, disputas e reembolsos.

## Operação e validação em ambiente de teste

| Caso | Resultado a demonstrar |
| --- | --- |
| Compra e renovação | O servidor valida sessão, conta e preço autorizado. Uma tentativa repetida não cria duas subscrições. O regresso do checkout não concede acesso. Confirmar pagamento e estado da subscrição no fornecedor. |
| Notificação externa | Validar assinatura sobre o corpo original. Guardar o identificador único por fornecedor e ambiente. Processar a atualização do plano e do evento na mesma transação. Simular duplicados, atrasos e falha a meio. Reconciliar com o estado atual antes de aplicar eventos antigos. Ver [Stripe](https://docs.stripe.com/billing/subscriptions/webhooks) e [Paddle](https://developer.paddle.com/webhooks/about/how-webhooks-work). |
| Falha de pagamento | Distinguir primeira cobrança recusada de renovação em atraso. Mostrar como atualizar o cartão. Validar recuperação e esgotamento das tentativas. Definir o prazo de tolerância antes do lançamento. Ver [recuperação Paddle](https://developer.paddle.com/changelog/2025/default-dunning-payment-recovery/). |
| Portal e cancelamento | Só o titular abre o seu [portal Stripe](https://docs.stripe.com/customer-management) ou [portal Paddle](https://developer.paddle.com/concepts/customer-portal). Testar acesso por outra conta, atualização de cartão, descarga de faturas e fim da renovação na data indicada. |
| Reembolso e redução de plano | Simular reembolso parcial e total em [Stripe](https://docs.stripe.com/refunds) e [Paddle](https://developer.paddle.com/api-reference/adjustments/). Tratar separadamente cancelamento e reembolso. Preservar histórico, equipas e plantel acima do limite. Validar as regras de novas criações. |

## Antes de aceitar a decisão

1. Estimar volumes por plano e repartição entre particulares e clubes. Confirmar preços e moedas adicionais antes de entrar em cada mercado.
2. Confirmar com a contabilidade o IVA incluído ou acrescido, identificação fiscal do cliente, emissão, comunicação e retificação dos documentos aplicáveis em cada modelo. Obter exemplos de fatura e nota de crédito.
3. Validar datas de cancelamento, tolerância, reembolsos e mudanças de plano. Rever termos, proteção de dados e retenção.
4. Obter condições comerciais e validar os casos acima com dados sintéticos. Registar o resultado e a decisão antes de ativar compras.
