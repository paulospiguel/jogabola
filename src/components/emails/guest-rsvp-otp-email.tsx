import { Section, Text } from "@react-email/components";
import { emailMessages } from "@/lib/email-messages";
import {
  APP_URL,
  CardBody,
  CardFooter,
  colors,
  EmailLayout,
  OtpBox,
  SectionTitle,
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
    >
      <CardBody>
        <SectionTitle>{t("guestOtp.section")}</SectionTitle>
        <Text
          style={{
            fontSize: 22,
            fontWeight: 800,
            color: colors.text,
            margin: "0 0 8px",
            lineHeight: 1.3,
          }}
        >
          {t("guestOtp.title", { name: firstName })}
        </Text>
        <Text
          style={{
            fontSize: 14,
            color: colors.textMuted,
            margin: "0 0 4px",
            lineHeight: 1.6,
          }}
        >
          {eventTitle
            ? t.rich("guestOtp.bodyEvent", {
                event: eventTitle,
                strong: chunks => (
                  <strong style={{ color: colors.text }}>{chunks}</strong>
                ),
              })
            : t("guestOtp.body")}
        </Text>
      </CardBody>

      {/* Event info card */}
      {(eventTitle || eventDate || eventLocation) && (
        <Section style={{ padding: "0 28px" }}>
          <div
            style={{
              backgroundColor: "#0D1520",
              border: `1px solid ${colors.border}`,
              borderLeft: `3px solid ${colors.primary}`,
              borderRadius: 10,
              padding: "14px 16px",
            }}
          >
            {eventTitle && (
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: colors.text,
                  margin: "0 0 6px",
                }}
              >
                {eventTitle}
              </Text>
            )}
            {eventDate && (
              <Text
                style={{
                  fontSize: 12,
                  color: colors.textMuted,
                  margin: "0 0 2px",
                }}
              >
                📅 {eventDate}
              </Text>
            )}
            {eventLocation && (
              <Text
                style={{ fontSize: 12, color: colors.textMuted, margin: 0 }}
              >
                📍 {eventLocation}
              </Text>
            )}
          </div>
        </Section>
      )}

      <OtpBox code={otp} />

      <Section style={{ padding: "0 28px 24px" }}>
        <Text
          style={{
            fontSize: 12,
            color: colors.textMuted,
            margin: 0,
            padding: "12px 16px",
            backgroundColor: "#0B1622",
            borderRadius: 10,
            borderLeft: `3px solid ${colors.info}`,
          }}
        >
          {t.rich("guestOtp.expiry", {
            strong: chunks => (
              <strong style={{ color: colors.text }}>{chunks}</strong>
            ),
          })}
        </Text>
      </Section>

      <CardFooter>
        <Text
          style={{
            fontSize: 12,
            color: colors.textMuted,
            margin: "0 0 8px",
            fontWeight: 600,
          }}
        >
          {t("guestOtp.accountTitle")}
        </Text>
        <Text
          style={{
            fontSize: 11,
            color: colors.textFaint,
            margin: 0,
            lineHeight: 1.5,
          }}
        >
          {t.rich("guestOtp.accountBody", {
            link: chunks => (
              <a
                href={`${APP_URL}/auth`}
                style={{
                  color: colors.primary,
                  textDecoration: "none",
                  fontWeight: 600,
                }}
              >
                {chunks}
              </a>
            ),
          })}
        </Text>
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
