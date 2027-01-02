import { emailMessages } from "@/lib/email-messages";
import { EmailLayout, Paragraph } from "./base/email-layout";

interface RosterMessageEmailProps {
  locale?: string | null;
  name?: string | null;
  subject: string;
  /** Written by the team. Line breaks are kept. */
  message: string;
}

export function RosterMessageEmail({
  locale,
  name,
  subject,
  message,
}: RosterMessageEmailProps) {
  const { locale: language, t } = emailMessages(locale);
  return (
    <EmailLayout
      locale={language}
      preview={message.slice(0, 120)}
      label={t("rosterMessage.section")}
      title={subject}
      note={t("rosterMessage.footer")}
    >
      <Paragraph>
        {t("rosterMessage.greeting", {
          name: name ?? t("rosterMessage.athlete"),
        })}
      </Paragraph>
      <Paragraph style={{ margin: 0 }}>
        {message.split("\n").map((line, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: lines are static and may repeat.
          <span key={index}>
            {index > 0 && <br />}
            {line}
          </span>
        ))}
      </Paragraph>
    </EmailLayout>
  );
}

RosterMessageEmail.PreviewProps = {
  name: "Ana Costa",
  subject: "Treino de quinta",
  message: "Levem colete escuro.\nEncontro às 20h45 no campo.",
} satisfies RosterMessageEmailProps;

export default RosterMessageEmail;
