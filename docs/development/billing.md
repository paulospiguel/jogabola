# Subscrições Stripe — configuração

Implementa o [ADR 0011](../adr/0011-subscription-billing.md). A subscrição fica na conta do dono e define `user.planTier`. O acesso só muda pelo webhook, nunca pelo regresso do checkout.

## O que preencher

1. Stripe Dashboard: criar um Produto por plano (Básico, Amador, Profissional) com dois preços em EUR, mensal e anual. Os valores de referência estão em `src/constants/plans.ts`.
2. Copiar os ids de preço para as variáveis `STRIPE_PRICE_*` do `.env`.
3. `STRIPE_SECRET_KEY` (chave de teste primeiro).
4. Webhook em `https://<domínio>/api/billing/webhook` com os eventos `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`. Copiar o segredo para `STRIPE_WEBHOOK_SECRET`. Em local: `stripe listen --forward-to localhost:3000/api/billing/webhook`.
5. Portal de cliente ativado no Dashboard (cartão, faturas, cancelar, mudar de plano). `STRIPE_PORTAL_CONFIGURATION_ID` é opcional.
6. `STRIPE_AUTOMATIC_TAX=true` só depois de configurar o Stripe Tax e o IVA.

`getMissingBillingEnv()` em `src/lib/billing/config.ts` lista o que falta.

## Peças

- `src/actions/billing.actions.ts`: `startCheckout({ tier, interval })` e `openBillingPortal({})`.
- `src/app/api/billing/webhook/route.ts`: valida a assinatura sobre o corpo original.
- `src/lib/billing/webhook.ts`: guarda o id do evento e atualiza o plano na mesma transação. Lê o estado atual da subscrição no Stripe antes de aplicar, por isso eventos atrasados ou repetidos não estragam nada.
- `src/lib/billing/subscription-state.ts`: `active`, `trialing` e `past_due` mantêm o plano. `canceled`, `unpaid` e outros voltam a `free`.
- `src/lib/billing/close-customer.ts`: ao apagar a conta, apaga o cliente no Stripe. O Stripe cancela logo a subscrição, sem reembolso automático, e recusa novas. As faturas emitidas ficam no Stripe. Se o Stripe não confirmar, a conta não é apagada e a pessoa pode tentar de novo.
- Tabelas: `billing_customers`, `billing_subscriptions`, `billing_webhook_events` (migração 0015).

## Ainda por fazer

- Botões de compra na página de planos e no perfil (UI sujeita a aprovação local antes de PR).
- Mensagens i18n dos códigos de erro (`BILLING_NOT_CONFIGURED`, `PRICE_NOT_CONFIGURED`, `ALREADY_SUBSCRIBED`, `NO_CUSTOMER`).
- Decisões do ADR: prazo de tolerância em falha de pagamento, IVA, reembolsos e redução de plano.
- MB WAY não renova automaticamente em subscrições: o cartão é o meio de renovação. MB WAY só como pagamento único ou fatura enviada.
