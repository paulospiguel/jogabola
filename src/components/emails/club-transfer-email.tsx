import { emailMessages } from "@/lib/email-messages";
import {
  APP_URL,
  CardBody,
  CardFooter,
  EmailLayout,
  Notice,
  Paragraph,
  PrimaryButton,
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
      hero={{
        kicker: t("clubTransfer.section"),
        title: t("clubTransfer.title", { club: clubName }),
        subtitle: t("transferPending"),
        badge: "shield",
      }}
    >
      <CardBody>
        <Paragraph>
          {t.rich("clubTransfer.body", {
            from: fromName,
            club: clubName,
            name: chunks => <Strong>{chunks}</Strong>,
            strong: chunks => <Strong>{chunks}</Strong>,
          })}
        </Paragraph>
        <Notice tone="info" title={t("transferExpiry", { date: expiresAt })}>
          {t("clubTransfer.expiry")}
        </Notice>
        <PrimaryButton
          href={`${APP_URL}/club-transfer/${token}`}
          label={t("transferAction")}
        />
      </CardBody>
      <CardFooter>{t("transferUnexpected")}</CardFooter>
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
