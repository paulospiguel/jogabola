import { Section } from "@react-email/components";
import { emailMessages } from "@/lib/email-messages";
import {
  CardBody,
  DetailCard,
  type DetailRow,
  EmailLayout,
  Paragraph,
  PrimaryButton,
  SecondaryButton,
} from "./base/email-layout";

type Props = {
  locale?: string | null;
  title: string;
  message: string;
  when?: string;
  place?: string;
  eventUrl?: string;
  eventLabel?: string;
  responses?: { going: string; notGoing: string };
};

export function CallupEmail({
  locale,
  title,
  message,
  when,
  place,
  eventUrl,
  eventLabel,
  responses,
}: Props) {
  const { locale: language, t } = emailMessages(locale);
  const rows: DetailRow[] = [];
  if (when)
    rows.push({ icon: "calendar", label: t("details.when"), value: when });
  if (place)
    rows.push({ icon: "pin", label: t("details.place"), value: place });
  return (
    <EmailLayout
      locale={language}
      preview={title}
      hero={{ kicker: t("callupNotice"), title, badge: "calendar" }}
    >
      <CardBody>
        <Paragraph>{message}</Paragraph>
        {rows.length > 0 && <DetailCard rows={rows} />}
        {eventUrl && responses ? (
          <>
            <PrimaryButton
              href={`${eventUrl}/respond?choice=yes`}
              label={responses.going}
            />
            <SecondaryButton
              href={`${eventUrl}/respond?choice=no`}
              label={responses.notGoing}
            />
          </>
        ) : eventUrl && eventLabel ? (
          <PrimaryButton href={eventUrl} label={eventLabel} />
        ) : null}
      </CardBody>
      <Section style={{ height: 20 }} />
    </EmailLayout>
  );
}
