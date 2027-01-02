import { emailAmount, emailMessages } from "@/lib/email-messages";
import {
  ActionButton,
  APP_URL,
  colors,
  EmailLayout,
  Paragraph,
  Strong,
  Ticket,
} from "./base/email-layout";

interface PaymentReminderEmailProps {
  locale?: string | null;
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
  locale,
  name,
  eventTitle,
  eventDate,
  eventTime,
  amountCents,
  currency,
  eventId,
  deadlineHours,
}: PaymentReminderEmailProps) {
  const { locale: language, t } = emailMessages(locale);
  const firstName = name.split(" ")[0] ?? name;
  const paymentUrl = `${APP_URL}/event/${eventId}?openPayment=1`;
  const formattedAmount = emailAmount(
    amountCents,
    currency,
    language,
    `${currency === "EUR" ? "€" : currency}${(amountCents / 100).toFixed(2)}`,
  );

  const urgencyLabel =
    deadlineHours <= 1
      ? t("paymentReminder.underHour")
      : deadlineHours <= 3
        ? t("paymentReminder.hoursLeft", { hours: deadlineHours })
        : t("paymentReminder.hoursToDeadline", { hours: deadlineHours });

  const expiring = deadlineHours <= 2;

  return (
    <EmailLayout
      locale={language}
      preview={t("paymentReminder.preview", {
        when: urgencyLabel,
        event: eventTitle,
      })}
      label={t("paymentReminder.section")}
      title={t("paymentReminder.title", { name: firstName })}
      note={t("paymentReminder.cancelNote")}
    >
      <Paragraph>
        {t.rich("paymentReminder.body", {
          event: eventTitle,
          when: urgencyLabel,
          strong: chunks => <Strong>{chunks}</Strong>,
          urgent: chunks => (
            <strong style={{ color: expiring ? colors.danger : colors.ink }}>
              {chunks}
            </strong>
          ),
        })}
      </Paragraph>
      <Ticket
        title={eventTitle}
        rows={[
          { label: t("event.when"), value: `${eventDate} · ${eventTime}` },
          { label: t("proofRequest.amount"), value: formattedAmount },
        ]}
      />
      <Paragraph style={{ color: expiring ? colors.danger : colors.ink }}>
        {expiring
          ? t("paymentReminder.expiring")
          : t("paymentReminder.complete")}
      </Paragraph>
      <ActionButton href={paymentUrl} label={t("paymentReminder.action")} />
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
