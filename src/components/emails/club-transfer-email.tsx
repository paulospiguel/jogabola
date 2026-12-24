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

interface ClubTransferEmailProps {
  locale?: string | null;
  clubName: string;
  fromName: string;
  /** Already formatted for display in the recipient's language. */
  expiresAt: string;
  token: string;
}

export function ClubTransferEmail({
  locale,
  clubName,
  fromName,
  expiresAt,
  token,
}: ClubTransferEmailProps) {
  const { locale: language, t } = emailMessages(locale);
  return (
    <EmailLayout
      locale={language}
      preview={t("clubTransfer.preview", { name: fromName, club: clubName })}
    >
      <CardBody>
        <SectionTitle>{t("clubTransfer.section")}</SectionTitle>
        <Text
          style={{
            fontSize: 22,
            fontWeight: 800,
            color: colors.text,
            margin: "0 0 8px",
            lineHeight: 1.3,
          }}
        >
          {t("clubTransfer.title", { club: clubName })}
        </Text>
        <Text
          style={{
            fontSize: 14,
            color: colors.textMuted,
            margin: "0 0 20px",
            lineHeight: 1.6,
          }}
        >
          {t.rich("clubTransfer.body", {
            from: fromName,
            club: clubName,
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
          href={`${APP_URL}/club-transfer/${token}`}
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
          {t.rich("clubTransfer.expiry", {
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

ClubTransferEmail.PreviewProps = {
  clubName: "Os Leões da Tapada",
  fromName: "João Silva",
  expiresAt: "8 de dezembro de 2026",
  token: "preview-token",
} satisfies ClubTransferEmailProps;

export default ClubTransferEmail;
