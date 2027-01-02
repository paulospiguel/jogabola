import { Column, Row, Section } from "@react-email/components";
import { emailMessages } from "@/lib/email-messages";
import {
  ActionButton,
  APP_URL,
  colors,
  EmailLayout,
  Paragraph,
  Strong,
  Ticket,
} from "./base/email-layout";

const bar = { height: 6, fontSize: 1, lineHeight: "6px" };

interface EventReminderEmailProps {
  locale?: string | null;
  name: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  eventLocation: string;
  eventRef: string;
  isGuest?: boolean;
  rosterOnly?: boolean;
  hoursUntil: number;
  confirmedCount: number;
  totalSpots: number;
}

export function EventReminderEmail({
  locale,
  name,
  eventTitle,
  eventDate,
  eventTime,
  eventLocation,
  eventRef,
  isGuest,
  rosterOnly,
  hoursUntil,
  confirmedCount,
  totalSpots,
}: EventReminderEmailProps) {
  const { locale: language, t } = emailMessages(locale);
  const firstName = name.split(" ")[0] ?? name;
  const eventPath = `/event/${eventRef}${isGuest && !rosterOnly ? "?manage=1" : ""}`;
  const eventUrl = rosterOnly
    ? `${APP_URL}/auth?next=${encodeURIComponent(eventPath)}`
    : `${APP_URL}${eventPath}`;
  const filled = Math.min(
    Math.round((confirmedCount / Math.max(totalSpots, 1)) * 100),
    100,
  );

  const days = Math.round(hoursUntil / 24);
  const moment =
    hoursUntil <= 2 ? "today" : hoursUntil <= 24 ? "tomorrow" : "days";
  const title = {
    today: "titleToday",
    tomorrow: "titleTomorrow",
    days: "titleDays",
  }[moment];

  return (
    <EmailLayout
      locale={language}
      preview={t("reminder.preview", {
        when: t(`reminder.${moment}`, { days }),
        event: eventTitle,
        confirmed: confirmedCount,
        total: totalSpots,
      })}
      label={
        hoursUntil <= 24 ? t("reminder.sectionUrgent") : t("reminder.section")
      }
      title={t(`reminder.${title}`, { name: firstName, days })}
      note={t("reminder.cancelNote")}
    >
      <Paragraph>
        {t.rich("reminder.body", {
          event: eventTitle,
          strong: chunks => <Strong>{chunks}</Strong>,
        })}
      </Paragraph>
      <Ticket
        title={eventTitle}
        rows={[
          { label: t("event.when"), value: `${eventDate} · ${eventTime}` },
          { label: t("event.where"), value: eventLocation },
          {
            label: t("reminder.confirmed"),
            value: `${confirmedCount}/${totalSpots}`,
          },
        ]}
      >
        <Section style={{ marginTop: 10 }}>
          <Row>
            {filled > 0 && (
              <Column
                style={{
                  ...bar,
                  width: `${filled}%`,
                  backgroundColor: colors.grass,
                }}
              >
                &nbsp;
              </Column>
            )}
            {filled < 100 && (
              <Column style={{ ...bar, backgroundColor: colors.line }}>
                &nbsp;
              </Column>
            )}
          </Row>
        </Section>
      </Ticket>
      <ActionButton href={eventUrl} label={t("viewEvent")} />
    </EmailLayout>
  );
}

EventReminderEmail.PreviewProps = {
  name: "Ana Ferreira",
  eventTitle: "Jogo Semanal — Equipa Alpha",
  eventDate: "Sábado, 10 de Maio",
  eventTime: "19:00",
  eventLocation: "Campo Municipal de Alcochete",
  eventRef: "8367e10f-25f9-4afa-a9c2-095f122b4b22",
  hoursUntil: 20,
  confirmedCount: 11,
  totalSpots: 14,
} satisfies EventReminderEmailProps;

export default EventReminderEmail;
