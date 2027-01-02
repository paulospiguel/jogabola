import { emailMessages } from "@/lib/email-messages";
import {
  ActionButton,
  APP_URL,
  EmailLayout,
  Paragraph,
  Strong,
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
      label={t("teamTransfer.section")}
      title={t("teamTransfer.title", { team: teamName })}
      note={t("transferUnexpected")}
    >
      <Paragraph>
        {t.rich("teamTransfer.body", {
          from: fromName,
          team: teamName,
          name: chunks => <Strong>{chunks}</Strong>,
          strong: chunks => <Strong>{chunks}</Strong>,
        })}
      </Paragraph>
      <Paragraph style={{ margin: "0 0 24px" }}>
        {t.rich("teamTransfer.expiry", {
          date: expiresAt,
          strong: chunks => <Strong>{chunks}</Strong>,
        })}
      </Paragraph>
      <ActionButton
        href={`${APP_URL}/transfer/${token}`}
        label={t("transferAction")}
      />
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
