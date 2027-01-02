import { Section } from "@react-email/components";
import { emailMessages } from "@/lib/email-messages";
import {
  APP_URL,
  CardBody,
  CardFooter,
  DetailCard,
  type DetailRow,
  EmailLayout,
  firstNameOf,
  Notice,
  OtpBox,
  Paragraph,
  Strong,
  TextLink,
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
  const rows: DetailRow[] = [];
  if (eventDate)
    rows.push({ icon: "calendar", label: t("details.when"), value: eventDate });
  if (eventLocation)
    rows.push({
      icon: "pin",
      label: t("details.place"),
      value: eventLocation,
    });

  return (
    <EmailLayout
      locale={language}
      preview={
        eventTitle
          ? t("guestOtp.previewEvent", { otp, event: eventTitle })
          : t("guestOtp.preview", { otp })
      }
      hero={{
        kicker: t("guestOtp.section"),
        title: t("guestOtp.title", { name: firstNameOf(name) }),
        subtitle: eventTitle ? undefined : t("guestOtp.body"),
        badge: "clipboard",
      }}
    >
      <CardBody>
        {eventTitle ? (
          <Paragraph>
            {t.rich("guestOtp.bodyEvent", {
              event: eventTitle,
              strong: chunks => <Strong>{chunks}</Strong>,
            })}
          </Paragraph>
        ) : null}
        {rows.length > 0 ? <DetailCard rows={rows} /> : null}
      </CardBody>
      <OtpBox code={otp} label={t("yourCode")} />
      <Section style={{ padding: "16px 28px 0" }}>
        <Notice tone="info" title={t("guestOtp.expiryTitle")}>
          {t("guestOtp.expiry")}
        </Notice>
      </Section>
      <CardFooter>
        <Strong>{t("guestOtp.accountTitle")}</Strong>{" "}
        {t.rich("guestOtp.accountBody", {
          link: chunks => (
            <TextLink href={`${APP_URL}/auth`}>{chunks}</TextLink>
          ),
        })}
      </CardFooter>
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
