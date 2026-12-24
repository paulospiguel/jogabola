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

interface TeamTransferEmailProps {
  locale?: string | null;
  teamName: string;
  fromName: string;
  /** Already formatted for display in the recipient's language. */
  expiresAt: string;
  token: string;
}

export function TeamTransferEmail({
  locale,
  teamName,
  fromName,
  expiresAt,
  token,
}: TeamTransferEmailProps) {
  const { locale: language, t } = emailMessages(locale);
  return (
    <EmailLayout
      locale={language}
      preview={t("teamTransfer.preview", { name: fromName, team: teamName })}
    >
      <CardBody>
        <SectionTitle>{t("teamTransfer.section")}</SectionTitle>
        <Text
          style={{
            fontSize: 22,
            fontWeight: 800,
            color: colors.text,
            margin: "0 0 8px",
            lineHeight: 1.3,
          }}
        >
          {t("teamTransfer.title", { team: teamName })}
        </Text>
        <Text
          style={{
            fontSize: 14,
            color: colors.textMuted,
            margin: "0 0 20px",
            lineHeight: 1.6,
          }}
        >
          {t.rich("teamTransfer.body", {
            from: fromName,
            team: teamName,
            name: chunks => (
              <span style={{ color: colors.textSec, fontWeight: 600 }}>
                {chunks}
              </span>
            ),
            strong: chunks => (
              <strong style={{ color: colors.text }}>{chunks}</strong>
            ),
          })}
        </Text>

        <PrimaryButton
          href={`${APP_URL}/transfer/${token}`}
          label={t("transferAction")}
        />
      </CardBody>

      <Section style={{ padding: "16px 28px 24px" }}>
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
          {t.rich("teamTransfer.expiry", {
            date: expiresAt,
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
          {t("transferUnexpected")}
        </Text>
      </CardFooter>
    </EmailLayout>
  );
}

TeamTransferEmail.PreviewProps = {
  teamName: "Os Leões da Tapada",
  fromName: "João Silva",
  expiresAt: "4 de dezembro de 2026",
  token: "preview-token",
} satisfies TeamTransferEmailProps;

export default TeamTransferEmail;
