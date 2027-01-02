import { emailMessages } from "@/lib/email-messages";
import {
  ActionButton,
  APP_URL,
  colors,
  EmailLayout,
  Paragraph,
  TextLink,
} from "./base/email-layout";

interface WelcomeEmailProps {
  locale?: string | null;
  name: string;
  email?: string;
}

export function WelcomeEmail({ locale, name, email }: WelcomeEmailProps) {
  const { locale: language, t } = emailMessages(locale);
  const firstName = name.split(" ")[0] ?? name;

  return (
    <EmailLayout
      locale={language}
      preview={t("welcome.preview", { name: firstName })}
      label={t("welcome.section")}
      title={t.rich("welcome.title", {
        first: firstName,
        name: chunks => <span style={{ color: colors.lime }}>{chunks}</span>,
      })}
      image="team-mixed"
      note={t.rich("welcome.notYou", {
        link: chunks => (
          <TextLink href={`${APP_URL}/contact`}>{chunks}</TextLink>
        ),
      })}
    >
      <Paragraph>
        {email ? t("welcome.bodyEmail", { email }) : t("welcome.body")}
      </Paragraph>
      {(
        ["featureAttendance", "featureHistory", "featurePayments"] as const
      ).map(feature => (
        <Paragraph
          key={feature}
          style={{
            borderTop: `1px solid ${colors.line}`,
            fontWeight: 600,
            margin: 0,
            padding: "12px 0",
          }}
        >
          {t(`welcome.${feature}`)}
        </Paragraph>
      ))}
      <Paragraph style={{ lineHeight: "12px", margin: 0 }}>&nbsp;</Paragraph>
      <ActionButton href={`${APP_URL}/arena`} label={t("welcome.action")} />
    </EmailLayout>
  );
}

WelcomeEmail.PreviewProps = {
  name: "João Silva",
  email: "joao@exemplo.com",
} satisfies WelcomeEmailProps;

export default WelcomeEmail;
