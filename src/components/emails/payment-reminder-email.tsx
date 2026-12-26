import {
  AmountBlock,
  APP_URL,
  CardBody,
  CardFooter,
  DetailCard,
  EmailLayout,
  firstNameOf,
  formatMoney,
  Notice,
  Paragraph,
  PrimaryButton,
  Strong,
} from "./base/email-layout";

interface PaymentReminderEmailProps {
  name: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  amountCents: number;
  currency: string; // "EUR"
  eventId: number;
  deadlineHours: number; // hours until payment deadline expires
}

export function PaymentReminderEmail({
  name,
  eventTitle,
  eventDate,
  eventTime,
  amountCents,
  currency,
  eventId,
  deadlineHours,
}: PaymentReminderEmailProps) {
  const firstName = firstNameOf(name);
  const paymentUrl = `${APP_URL}/event/${eventId}?openPayment=1`;
  const urgent = deadlineHours <= 2;

  const urgencyLabel =
    deadlineHours <= 1
      ? "menos de 1 hora"
      : deadlineHours <= 24
        ? `${Math.round(deadlineHours)} horas`
        : `${Math.round(deadlineHours / 24)} dias`;

  return (
    <EmailLayout
      preview={`Pagamento pendente — ${urgencyLabel} — ${eventTitle}`}
      hero={{
        kicker: "Pagamento pendente",
        title: `${firstName}, confirma o pagamento`,
        subtitle: `Tens ${urgencyLabel} para garantir o teu lugar.`,
        badge: "clock",
      }}
    >
      <CardBody>
        <Paragraph>
          A tua reserva em <Strong>{eventTitle}</Strong> está pendente de
          pagamento.
        </Paragraph>
        <AmountBlock
          caption="Valor em falta"
          amount={formatMoney(amountCents, currency)}
        />
        <DetailCard
          rows={[
            { icon: "calendar", label: "Data", value: eventDate },
            { icon: "clock", label: "Hora", value: eventTime },
          ]}
        />
        {urgent ? (
          <Notice tone="danger" title="O prazo está quase a acabar">
            A tua reserva pode ser cancelada automaticamente.
          </Notice>
        ) : (
          <Notice tone="warning" title="Completa o pagamento">
            Assim garantes o teu lugar no jogo.
          </Notice>
        )}
        <PrimaryButton href={paymentUrl} label="Pagar agora" />
      </CardBody>
      <CardFooter>
        Se não pretendes participar, abre o evento e cancela a presença.
      </CardFooter>
    </EmailLayout>
  );
}

PaymentReminderEmail.PreviewProps = {
  name: "João Silva",
  eventTitle: "Jogo Semanal — Equipa Alpha",
  eventDate: "Sábado, 10 de Maio",
  eventTime: "19:00",
  amountCents: 500,
  currency: "EUR",
  eventId: 42,
  deadlineHours: 2,
} satisfies PaymentReminderEmailProps;

export default PaymentReminderEmail;
