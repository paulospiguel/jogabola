import {
  APP_URL,
  CardBody,
  CardFooter,
  DetailCard,
  EmailLayout,
  firstNameOf,
  Notice,
  Paragraph,
  PrimaryButton,
  Strong,
} from "./base/email-layout";

interface EventCancelledEmailProps {
  name: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  eventLocation: string;
  /** Optional message from the organiser. */
  reason?: string;
  /** Link to the team events list; defaults to the Arena events page. */
  eventsUrl?: string;
}

export function EventCancelledEmail({
  name,
  eventTitle,
  eventDate,
  eventTime,
  eventLocation,
  reason,
  eventsUrl = `${APP_URL}/arena/events`,
}: EventCancelledEmailProps) {
  const firstName = firstNameOf(name);

  return (
    <EmailLayout
      preview={`Jogo cancelado — ${eventTitle}, ${eventDate}`}
      hero={{
        kicker: "Jogo cancelado",
        title: `${firstName}, o jogo foi cancelado`,
        subtitle: "Não precisas de te deslocar.",
        badge: "danger",
      }}
    >
      <CardBody>
        <Paragraph>
          O organizador cancelou <Strong>{eventTitle}</Strong>. A tua presença
          deixou de contar e qualquer cobrança pendente fica sem efeito.
        </Paragraph>
        {reason ? (
          <Notice tone="warning" title="Mensagem do organizador">
            {reason}
          </Notice>
        ) : null}
        <DetailCard
          title={eventTitle}
          rows={[
            { icon: "calendar", label: "Data prevista", value: eventDate },
            { icon: "clock", label: "Hora", value: eventTime },
            { icon: "pin", label: "Local", value: eventLocation },
          ]}
        />
        <PrimaryButton href={eventsUrl} label="Ver próximos eventos" />
      </CardBody>
      <CardFooter>
        Se já tinhas pago, fala com o capitão da equipa sobre o reembolso.
      </CardFooter>
    </EmailLayout>
  );
}

EventCancelledEmail.PreviewProps = {
  name: "Ana Ferreira",
  eventTitle: "Jogo Semanal — Equipa Alpha",
  eventDate: "Sábado, 10 de Maio",
  eventTime: "19:00",
  eventLocation: "Campo Municipal de Alcochete",
  reason: "Campo interdito por causa da chuva. Remarcamos em breve.",
} satisfies EventCancelledEmailProps;

export default EventCancelledEmail;
