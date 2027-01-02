import { emailAmount, emailMessages } from "@/lib/email-messages";
import {
  ActionButton,
  APP_URL,
  EmailLayout,
  Paragraph,
  Strong,
  Ticket,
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
      label={t("proofRequest.section")}
      title={t("proofRequest.title", { name: firstName })}
      note={t("proofRequest.alreadySent")}
    >
      <Paragraph>
        {t.rich("proofRequest.body", {
          event: eventTitle,
          strong: chunks => <Strong>{chunks}</Strong>,
        })}
      </Paragraph>
      <Ticket
        title={eventTitle}
        rows={[
          { label: t("proofRequest.date"), value: eventDate },
          { label: t("proofRequest.time"), value: eventTime },
          { label: t("proofRequest.amount"), value: formattedAmount },
        ]}
      />
      <ActionButton href={proofUrl} label={t("proofRequest.action")} />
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
