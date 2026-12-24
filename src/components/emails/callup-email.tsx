import { Text } from "@react-email/components";
import { emailMessages } from "@/lib/email-messages";
import {
  CardBody,
  EmailLayout,
  PrimaryButton,
  SectionTitle,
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
  return (
    <EmailLayout locale={emailMessages(locale).locale} preview={title}>
      <CardBody>
        <SectionTitle>{title}</SectionTitle>
        <Text>{message}</Text>
        {details && <Text>{details}</Text>}
        {eventUrl && responses ? (
          <>
            <PrimaryButton
              href={`${eventUrl}/respond?choice=yes`}
              label={responses.going}
            />
            <PrimaryButton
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
