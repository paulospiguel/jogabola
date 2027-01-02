import { Section } from "@react-email/components";
import { emailMessages } from "@/lib/email-messages";
import {
  APP_URL,
  CardBody,
  CardFooter,
  EmailLayout,
  Notice,
  OtpBox,
  Paragraph,
  Strong,
  TextLink,
} from "./base/email-layout";

interface AuthOtpEmailProps {
  locale?: string | null;
  otp: string;
  email?: string;
}

export function AuthOtpEmail({ locale, otp, email }: AuthOtpEmailProps) {
  const { locale: language, t } = emailMessages(locale);

  return (
    <EmailLayout
      locale={language}
      preview={t("authOtp.preview", { otp })}
      hero={{
        kicker: t("authOtp.section"),
        title: t("authOtp.title"),
        subtitle: t("authOtp.body"),
        badge: "lock",
      }}
    >
      <CardBody>
        {email ? (
          <Paragraph muted>
            {t.rich("authOtp.requestedFor", {
              email,
              strong: chunks => <Strong>{chunks}</Strong>,
            })}
          </Paragraph>
        ) : null}
      </CardBody>
      <OtpBox code={otp} label={t("yourCode")} />
      <Section style={{ padding: "16px 28px 0" }}>
        <Notice tone="info" title={t("authOtp.expiryTitle")}>
          {t("authOtp.expiry")}
        </Notice>
      </Section>
      <CardFooter>
        {t.rich("authOtp.notYou", {
          link: chunks => (
            <TextLink href={`${APP_URL}/contact`}>{chunks}</TextLink>
          ),
        })}
      </CardFooter>
    </EmailLayout>
  );
}

AuthOtpEmail.PreviewProps = {
  otp: "847392",
  email: "jogador@exemplo.com",
} satisfies AuthOtpEmailProps;

export default AuthOtpEmail;
