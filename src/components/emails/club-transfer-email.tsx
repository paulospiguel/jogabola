import { emailMessages } from "@/lib/email-messages";
import {
  ActionButton,
  APP_URL,
  EmailLayout,
  Paragraph,
  Strong,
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
      label={t("clubTransfer.section")}
      title={t("clubTransfer.title", { club: clubName })}
      note={t("transferUnexpected")}
    >
      <Paragraph>
        {t.rich("clubTransfer.body", {
          from: fromName,
          club: clubName,
          name: chunks => <Strong>{chunks}</Strong>,
          strong: chunks => <Strong>{chunks}</Strong>,
        })}
      </Paragraph>
      <Paragraph style={{ margin: "0 0 24px" }}>
        {t.rich("clubTransfer.expiry", {
          date: expiresAt,
          strong: chunks => <Strong>{chunks}</Strong>,
        })}
      </Paragraph>
      <ActionButton
        href={`${APP_URL}/club-transfer/${token}`}
        label={t("transferAction")}
      />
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
