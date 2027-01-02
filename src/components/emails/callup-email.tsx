import { emailMessages } from "@/lib/email-messages";
import {
  ActionButton,
  ActionPair,
  EmailLayout,
  Paragraph,
  Ticket,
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
  return (
    <EmailLayout locale={language} preview={message} title={title}>
      <Paragraph>{message}</Paragraph>
      {(when || place) && (
        <Ticket
          rows={[
            { label: t("event.when"), value: when },
            { label: t("event.where"), value: place },
          ]}
        />
      )}
      {eventUrl && responses ? (
        <ActionPair
          actions={[
            {
              href: `${eventUrl}/respond?choice=yes`,
              label: responses.going,
            },
            {
              href: `${eventUrl}/respond?choice=no`,
              label: responses.notGoing,
            },
          ]}
        />
      ) : eventUrl && eventLabel ? (
        <ActionButton href={eventUrl} label={eventLabel} />
      ) : null}
    </EmailLayout>
  );
}
