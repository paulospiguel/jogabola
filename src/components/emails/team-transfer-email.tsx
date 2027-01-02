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
      hero={{
        kicker: t("teamTransfer.section"),
        title: t("teamTransfer.title", { team: teamName }),
        subtitle: t("transferPending"),
        badge: "shield",
      }}
    >
      <CardBody>
        <Paragraph>
          {t.rich("teamTransfer.body", {
            from: fromName,
            team: teamName,
            name: chunks => <Strong>{chunks}</Strong>,
            strong: chunks => <Strong>{chunks}</Strong>,
          })}
        </Paragraph>
        <Notice tone="info" title={t("transferExpiry", { date: expiresAt })}>
          {t("teamTransfer.expiry")}
        </Notice>
        <PrimaryButton
          href={`${APP_URL}/transfer/${token}`}
          label={t("transferAction")}
        />
      </CardBody>
      <CardFooter>{t("transferUnexpected")}</CardFooter>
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
