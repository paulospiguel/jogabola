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

interface AuthOtpEmailProps {
  locale?: string | null;
  otp: string;
  email?: string;
}

export function AuthOtpEmail({ locale, otp, email }: AuthOtpEmailProps) {
  const { locale: language, t } = emailMessages(locale);
  return (
    <EmailLayout locale={language} preview={t("authOtp.preview", { otp })}>
      <CardBody>
        <SectionTitle>{t("authOtp.section")}</SectionTitle>
        <Text
          style={{
            fontSize: 22,
            fontWeight: 800,
            color: colors.text,
            margin: "0 0 8px",
            lineHeight: 1.3,
          }}
        >
          {t("authOtp.title")}
        </Text>
        <Text
          style={{
            fontSize: 14,
            color: colors.textMuted,
            margin: "0 0 4px",
            lineHeight: 1.6,
          }}
        >
          {t("authOtp.body")}
          {email && (
            <>
              {" "}
              {t.rich("authOtp.requestedFor", {
                email,
                strong: chunks => (
                  <span style={{ color: colors.textSec, fontWeight: 600 }}>
                    {chunks}
                  </span>
                ),
              })}
            </>
          )}
        </Text>
      </CardBody>

      <OtpBox code={otp} />

      <Section style={{ padding: "0 28px 24px" }}>
        <Text
          style={{
            fontSize: 12,
            color: colors.textMuted,
            margin: "0 0 16px",
            padding: "12px 16px",
            backgroundColor: "#0B1622",
            borderRadius: 10,
            borderLeft: `3px solid ${colors.info}`,
          }}
        >
          {t.rich("authOtp.expiry", {
            strong: chunks => (
              <strong style={{ color: colors.text }}>{chunks}</strong>
            ),
          })}
        </Text>
      </Section>

      <CardFooter>
        <Text
          style={{
            fontSize: 11,
            color: colors.textFaint,
            margin: 0,
            lineHeight: 1.5,
          }}
        >
          {t.rich("authOtp.notYou", {
            link: chunks => (
              <a
                href={`${APP_URL}/contact`}
                style={{ color: colors.textMuted, textDecoration: "underline" }}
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

AuthOtpEmail.PreviewProps = {
  otp: "847392",
  email: "jogador@exemplo.com",
} satisfies AuthOtpEmailProps;

export default AuthOtpEmail;
