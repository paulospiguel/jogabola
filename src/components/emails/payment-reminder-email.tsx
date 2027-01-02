import { emailAmount, emailMessages } from "@/lib/email-messages";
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
  const paymentUrl = `${APP_URL}/event/${eventId}?openPayment=1`;
  const urgent = deadlineHours <= 2;
  const amount = emailAmount(
    amountCents,
    currency,
    language,
    formatMoney(amountCents, currency),
  );
  const urgencyLabel =
    deadlineHours <= 1
      ? t("paymentReminder.underHour")
      : t(
          deadlineHours <= 3
            ? "paymentReminder.hoursLeft"
            : "paymentReminder.hoursToDeadline",
          { hours: deadlineHours },
        );

  return (
    <EmailLayout
      locale={language}
      preview={t("paymentReminder.preview", {
        when: urgencyLabel,
        event: eventTitle,
      })}
      hero={{
        kicker: t("paymentReminder.section"),
        title: t("paymentReminder.title", { name: firstNameOf(name) }),
        subtitle: urgencyLabel,
        badge: "clock",
      }}
    >
      <CardBody>
        <Paragraph>
          {t.rich("paymentReminder.body", {
            event: eventTitle,
            strong: chunks => <Strong>{chunks}</Strong>,
          })}
        </Paragraph>
        <AmountBlock caption={t("details.amount")} amount={amount} />
        <DetailCard
          rows={[
            { icon: "calendar", label: t("details.date"), value: eventDate },
            { icon: "clock", label: t("details.time"), value: eventTime },
          ]}
        />
        <Notice
          tone={urgent ? "danger" : "warning"}
          title={t(
            urgent
              ? "paymentReminder.expiringTitle"
              : "paymentReminder.completeTitle",
          )}
        >
          {t(urgent ? "paymentReminder.expiring" : "paymentReminder.complete")}
        </Notice>
        <PrimaryButton href={paymentUrl} label={t("paymentReminder.action")} />
      </CardBody>
      <CardFooter>{t("paymentReminder.cancelNote")}</CardFooter>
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
