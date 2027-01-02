import { Text } from "@react-email/components";
import { emailMessages } from "@/lib/email-messages";
import {
  APP_URL,
  CardBody,
  CardFooter,
  colors,
  EmailLayout,
  firstNameOf,
  PrimaryButton,
} from "./base/email-layout";

interface RosterMessageEmailProps {
  locale?: string | null;
  name?: string | null;
  /** Team the message was sent from. */
  teamName?: string;
  senderName?: string;
  subject: string;
  message: string;
}

/** Free-text message from a team manager to a player. */
export function RosterMessageEmail({
  locale,
  name,
  teamName,
  senderName,
  subject,
  message,
}: RosterMessageEmailProps) {
  const { locale: language, t } = emailMessages(locale);
  const firstName = name ? firstNameOf(name) : t("rosterMessage.athlete");
  const paragraphs = message
    .split(/\n{2,}/)
    .map(block => block.split("\n"))
    .filter(lines => lines.some(line => line.trim()));

  return (
    <EmailLayout
      locale={language}
      preview={subject}
      hero={{
        kicker: teamName
          ? t("rosterMessage.fromTeam", { team: teamName })
          : t("rosterMessage.section"),
        title: subject,
        subtitle: senderName
          ? t("rosterMessage.sentBy", { name: senderName })
          : undefined,
        badge: "mail",
      }}
    >
      <CardBody>
        <Text
          style={{
            fontSize: 15,
            lineHeight: "24px",
            color: colors.textSec,
            margin: "0 0 16px",
          }}
        >
          {t("rosterMessage.greeting", { name: firstName })}
        </Text>
        {paragraphs.map((lines, i) => (
          <Text
            // biome-ignore lint/suspicious/noArrayIndexKey: static message blocks
            key={i}
            style={{
              fontSize: 15,
              lineHeight: "24px",
              color: colors.text,
              margin: "0 0 16px",
            }}
          >
            {lines.map((line, j) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: static message lines
              <span key={j}>
                {j > 0 ? <br /> : null}
                {line}
              </span>
            ))}
          </Text>
        ))}
        <PrimaryButton
          href={`${APP_URL}/arena`}
          label={t("rosterMessage.action")}
        />
      </CardBody>
      <CardFooter>{t("rosterMessage.footer")}</CardFooter>
    </EmailLayout>
  );
}

RosterMessageEmail.PreviewProps = {
  name: "Rui Santos",
  teamName: "Equipa Alpha",
  senderName: "Tiago Mendes",
  subject: "Treino extra na quinta-feira",
  message:
    "Pessoal, vamos fazer um treino extra na quinta às 21h.\nTragam coletes.\n\nConfirmem na app até quarta.",
} satisfies RosterMessageEmailProps;

export default RosterMessageEmail;
