import { Section, Text } from "@react-email/components";
import { emailMessages } from "@/lib/email-messages";
import {
  APP_URL,
  CardBody,
  CardFooter,
  colors,
  EmailLayout,
  PrimaryButton,
  SectionTitle,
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
    >
      {/* Green accent stripe */}
      <div
        style={{
          height: 4,
          background: `linear-gradient(90deg, ${colors.primary} 0%, ${colors.info} 100%)`,
        }}
      />

      <CardBody>
        <SectionTitle>{t("welcome.section")}</SectionTitle>
        <Text
          style={{
            fontSize: 24,
            fontWeight: 800,
            color: colors.text,
            margin: "0 0 6px",
            lineHeight: 1.3,
          }}
        >
          {t.rich("welcome.title", {
            first: firstName,
            name: chunks => (
              <span style={{ color: colors.primary }}>{chunks}</span>
            ),
          })}
        </Text>
        <Text
          style={{
            fontSize: 14,
            color: colors.textMuted,
            margin: "0 0 24px",
            lineHeight: 1.7,
          }}
        >
          {email ? t("welcome.bodyEmail", { email }) : t("welcome.body")}
        </Text>

        {/* Feature pills */}
        <Section style={{ marginBottom: 24 }}>
          {[
            { emoji: "⚽", label: t("welcome.featureAttendance") },
            { emoji: "📊", label: t("welcome.featureHistory") },
            { emoji: "💰", label: t("welcome.featurePayments") },
          ].map(({ emoji, label }) => (
            <div
              key={label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                backgroundColor: "#0D1520",
                border: `1px solid ${colors.border}`,
                borderRadius: 10,
                padding: "10px 14px",
                marginBottom: 8,
              }}
            >
              <span style={{ fontSize: 18, flexShrink: 0 }}>{emoji}</span>
              <span
                style={{ fontSize: 13, color: colors.textSec, lineHeight: 1.4 }}
              >
                {label}
              </span>
            </div>
          ))}
        </Section>

        <PrimaryButton href={`${APP_URL}/arena`} label={t("welcome.action")} />
      </CardBody>

      <Section style={{ padding: "16px 28px 0" }} />

      <CardFooter>
        <Text
          style={{
            fontSize: 11,
            color: colors.textFaint,
            margin: 0,
            lineHeight: 1.5,
          }}
        >
          {t.rich("welcome.notYou", {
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

WelcomeEmail.PreviewProps = {
  name: "João Silva",
  email: "joao@exemplo.com",
} satisfies WelcomeEmailProps;

export default WelcomeEmail;
