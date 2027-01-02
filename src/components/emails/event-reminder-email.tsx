import { emailMessages } from "@/lib/email-messages";
import {
  APP_URL,
  CardBody,
  CardFooter,
  DetailCard,
  EmailLayout,
  firstNameOf,
  Paragraph,
  PrimaryButton,
  ProgressBar,
  Strong,
} from "./base/email-layout";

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
  const eventPath = `/event/${eventRef}${isGuest && !rosterOnly ? "?manage=1" : ""}`;
  const eventUrl = rosterOnly
    ? `${APP_URL}/auth?next=${encodeURIComponent(eventPath)}`
    : `${APP_URL}${eventPath}`;
  const urgent = hoursUntil <= 24;
  const days = Math.round(hoursUntil / 24);
  const moment = hoursUntil <= 2 ? "today" : urgent ? "tomorrow" : "days";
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
      hero={{
        kicker: t(urgent ? "reminder.sectionUrgent" : "reminder.section"),
        title: t(`reminder.${title}`, { name: firstNameOf(name), days }),
        badge: urgent ? "warning" : "calendar",
      }}
    >
      <CardBody>
        <Paragraph>
          {t.rich("reminder.body", {
            event: eventTitle,
            strong: chunks => <Strong>{chunks}</Strong>,
          })}
        </Paragraph>
        <DetailCard
          rows={[
            { icon: "calendar", label: t("details.date"), value: eventDate },
            { icon: "clock", label: t("details.time"), value: eventTime },
            { icon: "pin", label: t("details.place"), value: eventLocation },
          ]}
        />
        <ProgressBar
          value={confirmedCount}
          total={totalSpots}
          label={t("reminder.confirmed")}
        />
        <PrimaryButton href={eventUrl} label={t("viewEvent")} />
      </CardBody>
      <CardFooter>{t("reminder.cancelNote")}</CardFooter>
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
