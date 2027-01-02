import { emailMessages } from "@/lib/email-messages";
import {
  CardBody,
  CardFooter,
  DetailCard,
  type DetailRow,
  EmailLayout,
  Paragraph,
  PrimaryButton,
} from "./base/email-layout";

interface TeamInvitationEmailProps {
  locale?: string | null;
  name: string;
  teamName: string;
  /** Already translated for the recipient. */
  role: string;
  /** Only for staff: whether the person also joins the roster. */
  joinsRoster?: boolean;
  url: string;
}

export function TeamInvitationEmail({
  locale,
  name,
  teamName,
  role,
  joinsRoster,
  url,
}: TeamInvitationEmailProps) {
  const { locale: language, t } = emailMessages(locale, "teamInvitation");
  const body = t("emailBody", { team: teamName, role });
  const rows: DetailRow[] = [
    { icon: "shield", label: t("roleLabel"), value: role },
  ];
  if (joinsRoster !== undefined) {
    rows.push({
      icon: "users",
      label: t("rosterLabel"),
      value: t(joinsRoster ? "plays" : "staffOnly"),
    });
  }
  return (
    <EmailLayout
      locale={language}
      preview={body}
      hero={{ kicker: t("title"), title: teamName, badge: "users" }}
    >
      <CardBody>
        <Paragraph>{t("emailGreeting", { name })}</Paragraph>
        <Paragraph>{body}</Paragraph>
        <DetailCard rows={rows} />
        <PrimaryButton href={url} label={t("open")} />
      </CardBody>
      <CardFooter>{t("emailExpiry")}</CardFooter>
    </EmailLayout>
  );
}

TeamInvitationEmail.PreviewProps = {
  name: "Ana Costa",
  teamName: "Os Lobos FC",
  role: "Atleta do plantel",
  url: "https://jogabola.app/team-invitations/preview",
} satisfies TeamInvitationEmailProps;

export default TeamInvitationEmail;
