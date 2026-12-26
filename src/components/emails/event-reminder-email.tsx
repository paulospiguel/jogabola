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
  name: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  eventLocation: string;
  eventId: number;
  hoursUntil: number;
  confirmedCount: number;
  totalSpots: number;
}

export function EventReminderEmail({
  name,
  eventTitle,
  eventDate,
  eventTime,
  eventLocation,
  eventId,
  hoursUntil,
  confirmedCount,
  totalSpots,
}: EventReminderEmailProps) {
  const firstName = firstNameOf(name);
  const eventUrl = `${APP_URL}/event/${eventId}`;

  const urgencyLabel =
    hoursUntil <= 2
      ? "é hoje"
      : hoursUntil <= 24
        ? "é amanhã"
        : `é dentro de ${Math.round(hoursUntil / 24)} dias`;

  return (
    <EmailLayout
      preview={`Lembrete: ${eventTitle} ${urgencyLabel} — ${confirmedCount}/${totalSpots} confirmados`}
      hero={{
        kicker: hoursUntil <= 24 ? "Lembrete urgente" : "Lembrete de jogo",
        title: `${firstName}, o jogo ${urgencyLabel}`,
        subtitle: "Confirmaste presença. Não te esqueças das chuteiras.",
        badge: hoursUntil <= 24 ? "warning" : "calendar",
      }}
    >
      <CardBody>
        <Paragraph>
          Estás confirmado em <Strong>{eventTitle}</Strong>.
        </Paragraph>
        <DetailCard
          rows={[
            { icon: "calendar", label: "Data", value: eventDate },
            { icon: "clock", label: "Hora", value: eventTime },
            { icon: "pin", label: "Local", value: eventLocation },
          ]}
        />
        <ProgressBar
          value={confirmedCount}
          total={totalSpots}
          label="Confirmados"
        />
        <PrimaryButton href={eventUrl} label="Ver evento" />
      </CardBody>
      <CardFooter>
        Não podes comparecer? Abre o evento e cancela a presença para libertares
        a vaga a um colega.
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
  eventId: 42,
  hoursUntil: 20,
  confirmedCount: 11,
  totalSpots: 14,
} satisfies EventReminderEmailProps;

export default EventReminderEmail;
