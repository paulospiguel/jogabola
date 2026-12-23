import { Text } from "@react-email/components";
import {
  CardBody,
  EmailLayout,
  PrimaryButton,
  SectionTitle,
} from "./base/email-layout";

type Props = {
  title: string;
  message: string;
  eventUrl: string;
  eventLabel: string;
  responses?: { going: string; notGoing: string };
};

export function CallupEmail({
  title,
  message,
  eventUrl,
  eventLabel,
  responses,
}: Props) {
  return (
    <EmailLayout preview={title}>
      <CardBody>
        <SectionTitle>{title}</SectionTitle>
        <Text>{message}</Text>
        {responses ? (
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
        ) : (
          <PrimaryButton href={eventUrl} label={eventLabel} />
        )}
      </CardBody>
    </EmailLayout>
  );
}
