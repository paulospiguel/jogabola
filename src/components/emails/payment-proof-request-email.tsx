import {
  AmountBlock,
  APP_URL,
  CardBody,
  CardFooter,
  DetailCard,
  EmailLayout,
  firstNameOf,
  formatMoney,
  Paragraph,
  PrimaryButton,
  Strong,
} from "./base/email-layout";

interface PaymentProofRequestEmailProps {
  name: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  amountCents: number;
  currency: string;
  eventId: number;
  paymentId: number;
}

export function PaymentProofRequestEmail({
  name,
  eventTitle,
  eventDate,
  eventTime,
  amountCents,
  currency,
  eventId,
  paymentId,
}: PaymentProofRequestEmailProps) {
  const firstName = firstNameOf(name);
  const proofUrl = `${APP_URL}/event/${eventId}/payment/result/${paymentId}`;

  return (
    <EmailLayout
      preview={`Comprovativo em falta — ${eventTitle}`}
      hero={{
        kicker: "Comprovativo em falta",
        title: `${firstName}, envia o comprovativo`,
        subtitle: "Falta pouco para o teu pagamento ficar validado.",
        badge: "wallet",
      }}
    >
      <CardBody>
        <Paragraph>
          O capitão precisa do comprovativo para validar o teu pagamento em{" "}
          <Strong>{eventTitle}</Strong>.
        </Paragraph>
        <AmountBlock
          caption="Valor a pagar"
          amount={formatMoney(amountCents, currency)}
        />
        <DetailCard
          rows={[
            { icon: "calendar", label: "Data", value: eventDate },
            { icon: "clock", label: "Hora", value: eventTime },
          ]}
        />
        <PrimaryButton href={proofUrl} label="Enviar comprovativo" />
      </CardBody>
      <CardFooter>
        Se já enviaste o comprovativo, podes ignorar este e-mail.
      </CardFooter>
    </EmailLayout>
  );
}

PaymentProofRequestEmail.PreviewProps = {
  name: "João Silva",
  eventTitle: "Brazil Club",
  eventDate: "11/05/2026",
  eventTime: "16:34",
  amountCents: 400,
  currency: "EUR",
  eventId: 42,
  paymentId: 1,
} satisfies PaymentProofRequestEmailProps;

export default PaymentProofRequestEmail;
