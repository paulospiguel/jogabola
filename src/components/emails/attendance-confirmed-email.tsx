import { emailMessages } from "@/lib/email-messages";
import {
  ActionButton,
  APP_URL,
  colors,
  EmailLayout,
  Paragraph,
  TextLink,
  Ticket,
} from "./base/email-layout";

interface AttendanceConfirmedEmailProps {
  locale?: string | null;
  name: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  eventLocation: string;
  eventId: number;
  eventRef?: string;
  actionLabel?: string;
  isGuest?: boolean;
  spotsLeft?: number;
}

export function AttendanceConfirmedEmail({
  locale,
  name,
  eventTitle,
  eventDate,
  eventTime,
  eventLocation,
  eventId,
  eventRef,
  actionLabel,
  isGuest = false,
  spotsLeft,
}: AttendanceConfirmedEmailProps) {
  const { locale: language, t } = emailMessages(locale);
  const firstName = name.split(" ")[0] ?? name;
  const eventUrl = `${APP_URL}/event/${eventRef ?? eventId}${isGuest && eventRef ? "?manage=1" : ""}`;

  return (
    <EmailLayout
      locale={language}
      preview={t("attendance.preview", { event: eventTitle, date: eventDate })}
      label={t("attendance.section")}
      title={t("attendance.title", { name: firstName })}
      note={
        isGuest
          ? t.rich("attendance.guestNote", {
              link: chunks => (
                <TextLink href={`${APP_URL}/auth`}>{chunks}</TextLink>
              ),
            })
          : t("attendance.cancelNote")
      }
    >
      <Paragraph>{t("attendance.body")}</Paragraph>
      <Ticket
        title={eventTitle}
        rows={[
          { label: t("event.when"), value: `${eventDate} · ${eventTime}` },
          { label: t("event.where"), value: eventLocation },
        ]}
      >
        {typeof spotsLeft === "number" && spotsLeft > 0 && (
          <Paragraph
            style={{
              color: colors.grass,
              fontSize: 14,
              fontWeight: 600,
              margin: "8px 0 0",
            }}
          >
            {t("attendance.spotsLeft", { count: spotsLeft })}
          </Paragraph>
        )}
      </Ticket>
      <ActionButton href={eventUrl} label={actionLabel ?? t("viewEvent")} />
    </EmailLayout>
  );
}

AttendanceConfirmedEmail.PreviewProps = {
  name: "Pedro Oliveira",
  eventTitle: "Jogo Semanal — Equipa Alpha",
  eventDate: "Sábado, 10 de Maio",
  eventTime: "19:00",
  eventLocation: "Campo Municipal de Alcochete",
  eventId: 42,
  isGuest: false,
  spotsLeft: 3,
} satisfies AttendanceConfirmedEmailProps;

export default AttendanceConfirmedEmail;
