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

interface PaymentProofRequestEmailProps {
  locale?: string | null;
  name: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  amountCents: number;
  currency: string;
  eventRef: string;
  isGuest?: boolean;
  rosterOnly?: boolean;
  paymentId: number;
}

export function PaymentProofRequestEmail({
  locale,
  name,
  eventTitle,
  eventDate,
  eventTime,
  amountCents,
  currency,
  eventRef,
  isGuest,
  rosterOnly,
  paymentId,
}: PaymentProofRequestEmailProps) {
  const { locale: language, t } = emailMessages(locale);
  const firstName = name.split(" ")[0] ?? name;
  const eventPath = `/event/${eventRef}`;
  const proofPath = `${eventPath}/payment/result/${paymentId}`;
  const proofUrl =
    isGuest && !rosterOnly
      ? `${APP_URL}${eventPath}?manage=1`
      : `${APP_URL}/auth?next=${encodeURIComponent(proofPath)}`;
  const formattedAmount = emailAmount(
    amountCents,
    currency,
    language,
    `${currency === "EUR" ? "EUR " : `${currency} `}${(amountCents / 100)
      .toFixed(2)
      .replace(".", ",")}`,
  );

  return (
    <EmailLayout
      locale={language}
      preview={t("proofRequest.subject", { event: eventTitle })}
    >
      <CardBody>
        <SectionTitle>{t("proofRequest.section")}</SectionTitle>
        <Text
          style={{
            fontSize: 22,
            fontWeight: 800,
            color: colors.text,
            margin: "0 0 8px",
            lineHeight: 1.3,
          }}
        >
          {t("proofRequest.title", { name: firstName })}
        </Text>
        <Text
          style={{
            fontSize: 14,
            color: colors.textMuted,
            margin: "0 0 20px",
            lineHeight: 1.6,
          }}
        >
          {t.rich("proofRequest.body", {
            event: eventTitle,
            strong: chunks => (
              <strong style={{ color: colors.text }}>{chunks}</strong>
            ),
          })}
        </Text>

        <div
          style={{
            backgroundColor: "#0D1520",
            border: `1px solid ${colors.border}`,
            borderRadius: 14,
            padding: "14px 16px",
            marginBottom: 20,
          }}
        >
          {[
            { label: t("proofRequest.date"), value: eventDate },
            { label: t("proofRequest.time"), value: eventTime },
            { label: t("proofRequest.amount"), value: formattedAmount },
          ].map(item => (
            <Text
              key={item.label}
              style={{ fontSize: 13, color: colors.textSec, margin: "0 0 6px" }}
            >
              <strong style={{ color: colors.text }}>{item.label}:</strong>{" "}
              {item.value}
            </Text>
          ))}
        </div>

        <PrimaryButton href={proofUrl} label={t("proofRequest.action")} />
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
          {t("proofRequest.alreadySent")}
        </Text>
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
  eventRef: "8367e10f-25f9-4afa-a9c2-095f122b4b22",
  paymentId: 1,
} satisfies PaymentProofRequestEmailProps;

export default PaymentProofRequestEmail;
