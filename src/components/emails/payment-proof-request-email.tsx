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
  Paragraph,
  PrimaryButton,
  Strong,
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
  const eventPath = `/event/${eventRef}`;
  const proofPath = `${eventPath}/payment/result/${paymentId}`;
  const proofUrl =
    isGuest && !rosterOnly
      ? `${APP_URL}${eventPath}?manage=1`
      : `${APP_URL}/auth?next=${encodeURIComponent(proofPath)}`;
  const amount = emailAmount(
    amountCents,
    currency,
    language,
    formatMoney(amountCents, currency),
  );

  return (
    <EmailLayout
      locale={language}
      preview={t("proofRequest.subject", { event: eventTitle })}
      hero={{
        kicker: t("proofRequest.section"),
        title: t("proofRequest.title", { name: firstNameOf(name) }),
        badge: "wallet",
      }}
    >
      <CardBody>
        <Paragraph>
          {t.rich("proofRequest.body", {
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
        <PrimaryButton href={proofUrl} label={t("proofRequest.action")} />
      </CardBody>
      <CardFooter>{t("proofRequest.alreadySent")}</CardFooter>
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
