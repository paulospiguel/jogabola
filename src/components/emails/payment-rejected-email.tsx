import {
  AmountBlock,
  APP_URL,
  CardBody,
  CardFooter,
  EmailLayout,
  firstNameOf,
  formatMoney,
  Notice,
  Paragraph,
  PrimaryButton,
  Strong,
} from "./base/email-layout";

interface PaymentRejectedEmailProps {
  name: string;
  eventTitle: string;
  amountCents: number;
  currency: string;
  eventId: number;
  paymentId: number;
  /** Reason given by the reviewer. */
  reason?: string;
}

export function PaymentRejectedEmail({
  name,
  eventTitle,
  amountCents,
  currency,
  eventId,
  paymentId,
  reason,
}: PaymentRejectedEmailProps) {
  const firstName = firstNameOf(name);

  return (
    <EmailLayout
      preview={`Comprovativo recusado — ${eventTitle}`}
      hero={{
        kicker: "Comprovativo recusado",
        title: `${firstName}, falta corrigir o pagamento`,
        subtitle: "Não conseguimos validar o comprovativo enviado.",
        badge: "warning",
      }}
    >
      <CardBody>
        <Paragraph>
          O comprovativo que enviaste para <Strong>{eventTitle}</Strong> não foi
          aceite. Podes enviar outro.
        </Paragraph>
        {reason ? (
          <Notice tone="danger" title="Motivo da recusa">
            {reason}
          </Notice>
        ) : null}
        <AmountBlock
          caption="Valor em falta"
          amount={formatMoney(amountCents, currency)}
        />
        <PrimaryButton
          href={`${APP_URL}/event/${eventId}/payment/result/${paymentId}`}
          label="Enviar novo comprovativo"
        />
      </CardBody>
      <CardFooter>
        Achas que houve engano? Fala com o capitão da equipa.
      </CardFooter>
    </EmailLayout>
  );
}

PaymentRejectedEmail.PreviewProps = {
  name: "João Silva",
  eventTitle: "Jogo Semanal — Equipa Alpha",
  amountCents: 500,
  currency: "EUR",
  eventId: 42,
  paymentId: 1,
  reason: "O valor transferido não corresponde ao valor do jogo.",
} satisfies PaymentRejectedEmailProps;

export default PaymentRejectedEmail;
