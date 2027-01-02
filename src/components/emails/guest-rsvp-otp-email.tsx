import { emailMessages } from "@/lib/email-messages";
import {
  APP_URL,
  CodeBox,
  EmailLayout,
  Paragraph,
  Strong,
  TextLink,
  Ticket,
} from "./base/email-layout";

interface GuestRsvpOtpEmailProps {
  locale?: string | null;
  name: string;
  otp: string;
  eventTitle?: string;
  eventDate?: string;
  eventLocation?: string;
}

export function GuestRsvpOtpEmail({
  locale,
  name,
  otp,
  eventTitle,
  eventDate,
  eventLocation,
}: GuestRsvpOtpEmailProps) {
  const { locale: language, t } = emailMessages(locale);
  const firstName = name.split(" ")[0] ?? name;

  return (
    <EmailLayout
      locale={language}
      preview={
        eventTitle
          ? t("guestOtp.previewEvent", { otp, event: eventTitle })
          : t("guestOtp.preview", { otp })
      }
      label={t("guestOtp.section")}
      title={t("guestOtp.title", { name: firstName })}
      note={
        <>
          <Strong>{t("guestOtp.accountTitle")}</Strong>
          <br />
          {t.rich("guestOtp.accountBody", {
            link: chunks => (
              <TextLink href={`${APP_URL}/auth`}>{chunks}</TextLink>
            ),
          })}
        </>
      }
    >
      <Paragraph>
        {eventTitle
          ? t.rich("guestOtp.bodyEvent", {
              event: eventTitle,
              strong: chunks => <Strong>{chunks}</Strong>,
            })
          : t("guestOtp.body")}
      </Paragraph>
      <CodeBox code={otp} />
      <Paragraph>
        {t.rich("guestOtp.expiry", {
          strong: chunks => <Strong>{chunks}</Strong>,
        })}
      </Paragraph>
      {(eventTitle || eventDate || eventLocation) && (
        <Ticket
          title={eventTitle}
          rows={[
            { label: t("event.when"), value: eventDate },
            { label: t("event.where"), value: eventLocation },
          ]}
        />
      )}
    </EmailLayout>
  );
}

GuestRsvpOtpEmail.PreviewProps = {
  name: "Maria Costa",
  otp: "384921",
  eventTitle: "Jogo Semanal — Equipa Alpha",
  eventDate: "Sáb, 10 Mai · 19:00",
  eventLocation: "Campo Municipal de Alcochete",
} satisfies GuestRsvpOtpEmailProps;

export default GuestRsvpOtpEmail;
