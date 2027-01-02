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

interface PaymentConfirmedEmailProps {
  name: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  amountCents: number;
  currency: string;
  eventId: number;
  /** Human readable method, e.g. "MB WAY". */
  method?: string;
}

export function PaymentConfirmedEmail({
  name,
  eventTitle,
  eventDate,
  eventTime,
  amountCents,
  currency,
  eventId,
  method,
}: PaymentConfirmedEmailProps) {
  const firstName = firstNameOf(name);
  const rows: Parameters<typeof DetailCard>[0]["rows"] = [
    { icon: "calendar", label: "Data", value: eventDate },
    { icon: "clock", label: "Hora", value: eventTime },
  ];
  if (method) rows.push({ icon: "wallet", label: "Método", value: method });

  return (
    <EmailLayout
      preview={`Pagamento confirmado — ${eventTitle}`}
      hero={{
        kicker: "Pagamento confirmado",
        title: `Tudo certo, ${firstName}`,
        subtitle: "O teu pagamento foi validado.",
        badge: "success",
      }}
    >
      <CardBody>
        <Paragraph>
          Recebemos e validámos o teu pagamento de <Strong>{eventTitle}</Strong>
          . Não tens mais nada a fazer.
        </Paragraph>
        <AmountBlock
          caption="Valor pago"
          amount={formatMoney(amountCents, currency)}
        />
        <DetailCard rows={rows} />
        <PrimaryButton
          href={`${APP_URL}/event/${eventId}`}
          label="Ver evento"
        />
      </CardBody>
      <CardFooter>
        Guarda este e-mail como comprovativo de que o pagamento foi registado.
      </CardFooter>
    </EmailLayout>
  );
}

PaymentConfirmedEmail.PreviewProps = {
  name: "João Silva",
  eventTitle: "Jogo Semanal — Equipa Alpha",
  eventDate: "Sábado, 10 de Maio",
  eventTime: "19:00",
  amountCents: 500,
  currency: "EUR",
  eventId: 42,
  method: "MB WAY",
} satisfies PaymentConfirmedEmailProps;

export default PaymentConfirmedEmail;
