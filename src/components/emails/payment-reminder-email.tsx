import { Section, Text } from "@react-email/components";
import { emailAmount, emailMessages } from "@/lib/email-messages";
import {
  APP_URL,
  CardBody,
  CardFooter,
  colors,
  EmailLayout,
  PrimaryButton,
  SectionTitle,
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

  return (
    <EmailLayout
      locale={language}
      preview={t("paymentReminder.preview", {
        when: urgencyLabel,
        event: eventTitle,
      })}
    >
      {/* Urgency stripe */}
      <div
        style={{
          height: 4,
          background:
            deadlineHours <= 2
              ? `linear-gradient(90deg, ${colors.danger} 0%, ${colors.primary} 100%)`
              : `linear-gradient(90deg, ${colors.warning} 0%, ${colors.primary} 100%)`,
        }}
      />

      <CardBody>
        <SectionTitle>{t("paymentReminder.section")}</SectionTitle>
        <Text
          style={{
            fontSize: 22,
            fontWeight: 800,
            color: colors.text,
            margin: "0 0 8px",
            lineHeight: 1.3,
          }}
        >
          {t("paymentReminder.title", { name: firstName })}
        </Text>
        <Text
          style={{
            fontSize: 14,
            color: colors.textMuted,
            margin: "0 0 20px",
            lineHeight: 1.6,
          }}
        >
          {t.rich("paymentReminder.body", {
            event: eventTitle,
            when: urgencyLabel,
            strong: chunks => (
              <strong style={{ color: colors.text }}>{chunks}</strong>
            ),
            urgent: chunks => (
              <strong
                style={{
                  color: deadlineHours <= 2 ? colors.danger : colors.text,
                }}
              >
                {chunks}
              </strong>
            ),
          })}
        </Text>

        {/* Amount card */}
        <div
          style={{
            backgroundColor: "#0D1520",
            border: `1px solid ${colors.border}`,
            borderRadius: 14,
            padding: "14px 16px",
            marginBottom: 16,
          }}
        >
          <Text
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: colors.text,
              margin: "0 0 10px",
            }}
          >
            {eventTitle}
          </Text>
          {[
            { icon: "📅", label: eventDate },
            { icon: "🕐", label: eventTime },
            {
              icon: "💳",
              label: t("paymentReminder.amount", { amount: formattedAmount }),
            },
          ].map(({ icon, label }) => (
            <Text
              key={label}
              style={{ fontSize: 13, color: colors.textSec, margin: "0 0 4px" }}
            >
              {icon} {label}
            </Text>
          ))}
        </div>

        {/* Warning box */}
        <div
          style={{
            backgroundColor:
              deadlineHours <= 2
                ? "rgba(239,68,68,0.08)"
                : "rgba(245,158,11,0.08)",
            border: `1px solid ${deadlineHours <= 2 ? colors.danger : colors.warning}33`,
            borderRadius: 10,
            padding: "12px 14px",
            marginBottom: 20,
          }}
        >
          <Text
            style={{
              fontSize: 13,
              color: deadlineHours <= 2 ? colors.danger : colors.text,
              margin: 0,
              lineHeight: 1.5,
            }}
          >
            {deadlineHours <= 2
              ? t("paymentReminder.expiring")
              : t("paymentReminder.complete")}
          </Text>
        </div>

        <PrimaryButton href={paymentUrl} label={t("paymentReminder.action")} />
      </CardBody>

      <Section style={{ padding: "16px 28px 0" }} />

      <CardFooter>
        <Text
          style={{
            fontSize: 11,
            color: colors.textFaint,
            margin: 0,
            lineHeight: 1.5,
          }}
        >
          {t("paymentReminder.cancelNote")}
        </Text>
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
