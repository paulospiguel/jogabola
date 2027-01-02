import { emailMessages } from "@/lib/email-messages";
import {
  APP_URL,
  CodeBox,
  EmailLayout,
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
      label={t("authOtp.section")}
      title={t("authOtp.title")}
      note={t.rich("authOtp.notYou", {
        link: chunks => (
          <TextLink href={`${APP_URL}/contact`}>{chunks}</TextLink>
        ),
      })}
    >
      <Paragraph>
        {t("authOtp.body")}
        {email && (
          <>
            {" "}
            {t.rich("authOtp.requestedFor", {
              email,
              strong: chunks => <Strong>{chunks}</Strong>,
            })}
          </>
        )}
      </Paragraph>
      <CodeBox code={otp} />
      <Paragraph style={{ margin: 0 }}>
        {t.rich("authOtp.expiry", {
          strong: chunks => <Strong>{chunks}</Strong>,
        })}
      </Paragraph>
    </EmailLayout>
  );
}

AuthOtpEmail.PreviewProps = {
  otp: "847392",
  email: "jogador@exemplo.com",
} satisfies AuthOtpEmailProps;

export default AuthOtpEmail;
