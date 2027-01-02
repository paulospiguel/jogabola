import { emailMessages } from "@/lib/email-messages";
import {
  ActionButton,
  EmailLayout,
  Paragraph,
  Ticket,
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
  return (
    <EmailLayout
      locale={language}
      preview={body}
      label={t("title")}
      title={teamName}
      image="team-mixed"
      note={t("emailExpiry")}
    >
      <Paragraph>
        {t("emailGreeting", { name })}
        <br />
        {body}
      </Paragraph>
      {joinsRoster !== undefined && (
        <Ticket
          rows={[
            { label: t("roleLabel"), value: role },
            {
              label: t("rosterLabel"),
              value: t(joinsRoster ? "plays" : "staffOnly"),
            },
          ]}
        />
      )}
      <ActionButton href={url} label={t("open")} />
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
