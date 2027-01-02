import { emailMessages } from "@/lib/email-messages";
import {
  APP_URL,
  CardBody,
  CardFooter,
  DetailCard,
  EmailLayout,
  firstNameOf,
  Notice,
  PrimaryButton,
  TextLink,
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
  const eventUrl = `${APP_URL}/event/${eventRef ?? eventId}${isGuest && eventRef ? "?manage=1" : ""}`;

  return (
    <EmailLayout
      locale={language}
      preview={t("attendance.preview", { event: eventTitle, date: eventDate })}
      hero={{
        kicker: t("attendance.section"),
        title: t("attendance.title", { name: firstNameOf(name) }),
        subtitle: t("attendance.body"),
        badge: "success",
      }}
    >
      <CardBody>
        <DetailCard
          title={eventTitle}
          rows={[
            { icon: "calendar", label: t("details.date"), value: eventDate },
            { icon: "clock", label: t("details.time"), value: eventTime },
            { icon: "pin", label: t("details.place"), value: eventLocation },
          ]}
        />
        {typeof spotsLeft === "number" && spotsLeft > 0 ? (
          <Notice
            tone={spotsLeft <= 3 ? "warning" : "success"}
            title={t("attendance.spotsLeft", { count: spotsLeft })}
          />
        ) : null}
        <PrimaryButton href={eventUrl} label={actionLabel ?? t("viewEvent")} />
      </CardBody>
      <CardFooter>
        {isGuest
          ? t.rich("attendance.guestNote", {
              link: chunks => (
                <TextLink href={`${APP_URL}/auth`}>{chunks}</TextLink>
              ),
            })
          : t("attendance.cancelNote")}
      </CardFooter>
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
