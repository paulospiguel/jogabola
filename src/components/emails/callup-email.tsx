import { emailMessages } from "@/lib/email-messages";
import {
  CardBody,
  EmailLayout,
  Paragraph,
  PrimaryButton,
  SecondaryButton,
} from "./base/email-layout";

type Props = {
  locale?: string | null;
  title: string;
  message: string;
  details?: string;
  eventUrl?: string;
  eventLabel?: string;
  responses?: { going: string; notGoing: string };
};

export function CallupEmail({
  locale,
  title,
  message,
  details,
  eventUrl,
  eventLabel,
  responses,
}: Props) {
  const { locale: language, t } = emailMessages(locale);
  return (
    <EmailLayout
      locale={language}
      preview={title}
      hero={{ kicker: t("callupNotice"), title, badge: "calendar" }}
    >
      <CardBody>
        <Paragraph>{message}</Paragraph>
        {details && <Paragraph muted>{details}</Paragraph>}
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
    </EmailLayout>
  );
}
