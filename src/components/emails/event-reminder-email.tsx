import { Section, Text } from "@react-email/components";
import { emailMessages } from "@/lib/email-messages";
import {
  APP_URL,
  CardBody,
  CardFooter,
  colors,
  EmailLayout,
  PrimaryButton,
  SectionTitle,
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
  const firstName = name.split(" ")[0] ?? name;
  const eventPath = `/event/${eventRef}${isGuest && !rosterOnly ? "?manage=1" : ""}`;
  const eventUrl = rosterOnly
    ? `${APP_URL}/auth?next=${encodeURIComponent(eventPath)}`
    : `${APP_URL}${eventPath}`;
  const fillPct = Math.round((confirmedCount / totalSpots) * 100);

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
    >
      {/* Urgency stripe */}
      <div
        style={{
          height: 4,
          background:
            hoursUntil <= 24
              ? `linear-gradient(90deg, ${colors.danger} 0%, ${colors.primary} 100%)`
              : `linear-gradient(90deg, ${colors.info} 0%, ${colors.primary} 100%)`,
        }}
      />

      <CardBody>
        <SectionTitle>
          {hoursUntil <= 24
            ? t("reminder.sectionUrgent")
            : t("reminder.section")}
        </SectionTitle>
        <Text
          style={{
            fontSize: 22,
            fontWeight: 800,
            color: colors.text,
            margin: "0 0 8px",
            lineHeight: 1.3,
          }}
        >
          {t(`reminder.${title}`, { name: firstName, days })}
        </Text>
        <Text
          style={{
            fontSize: 14,
            color: colors.textMuted,
            margin: "0 0 20px",
            lineHeight: 1.6,
          }}
        >
          {t.rich("reminder.body", {
            event: eventTitle,
            strong: chunks => (
              <strong style={{ color: colors.text }}>{chunks}</strong>
            ),
          })}
        </Text>

        {/* Event card */}
        <div
          style={{
            backgroundColor: "#0D1520",
            border: `1px solid ${colors.border}`,
            borderRadius: 14,
            padding: "14px 16px",
            marginBottom: 16,
          }}
        >
          <Text
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: colors.text,
              margin: "0 0 10px",
            }}
          >
            {eventTitle}
          </Text>
          {[
            { icon: "📅", label: eventDate },
            { icon: "🕐", label: eventTime },
            { icon: "📍", label: eventLocation },
          ].map(({ icon, label }) => (
            <Text
              key={label}
              style={{ fontSize: 13, color: colors.textSec, margin: "0 0 4px" }}
            >
              {icon} {label}
            </Text>
          ))}
        </div>

        {/* Fill bar */}
        <div
          style={{
            backgroundColor: "#0D1520",
            border: `1px solid ${colors.border}`,
            borderRadius: 10,
            padding: "12px 14px",
            marginBottom: 20,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 6,
            }}
          >
            <Text style={{ fontSize: 12, color: colors.textMuted, margin: 0 }}>
              {t("reminder.confirmed")}
            </Text>
            <Text
              style={{
                fontSize: 12,
                fontWeight: 700,
                color:
                  confirmedCount >= totalSpots ? colors.danger : colors.success,
                margin: 0,
              }}
            >
              {confirmedCount}/{totalSpots}
            </Text>
          </div>
          {/* Progress bar via nested divs */}
          <div
            style={{
              height: 6,
              backgroundColor: colors.border,
              borderRadius: 99,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${Math.min(fillPct, 100)}%`,
                backgroundColor:
                  fillPct >= 100 ? colors.danger : colors.success,
                borderRadius: 99,
              }}
            />
          </div>
        </div>

        <PrimaryButton href={eventUrl} label={t("viewEvent")} />
      </CardBody>

      <Section style={{ padding: "16px 28px 0" }} />

      <CardFooter>
        <Text
          style={{
            fontSize: 11,
            color: colors.textFaint,
            margin: 0,
            lineHeight: 1.5,
          }}
        >
          {t("reminder.cancelNote")}
        </Text>
      </CardFooter>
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
