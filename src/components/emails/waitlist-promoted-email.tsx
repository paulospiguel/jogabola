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

interface WaitlistPromotedEmailProps {
  name: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  eventLocation: string;
  eventId: number;
}

export function WaitlistPromotedEmail({
  name,
  eventTitle,
  eventDate,
  eventTime,
  eventLocation,
  eventId,
}: WaitlistPromotedEmailProps) {
  const firstName = firstNameOf(name);

  return (
    <EmailLayout
      preview={`Abriu uma vaga em ${eventTitle} — já estás confirmado`}
      hero={{
        kicker: "Lista de espera",
        title: `Abriu uma vaga, ${firstName}`,
        subtitle: "Passaste da lista de espera para o plantel do jogo.",
        badge: "lima",
      }}
    >
      <CardBody>
        <Paragraph>
          Alguém libertou o lugar e agora estás confirmado em{" "}
          <Strong>{eventTitle}</Strong>.
        </Paragraph>
        <DetailCard
          rows={[
            { icon: "calendar", label: "Data", value: eventDate },
            { icon: "clock", label: "Hora", value: eventTime },
            { icon: "pin", label: "Local", value: eventLocation },
          ]}
        />
        <Notice tone="info" title="Se já não podes ir">
          Cancela a presença no evento para a vaga passar ao próximo da lista.
        </Notice>
        <PrimaryButton
          href={`${APP_URL}/event/${eventId}`}
          label="Ver evento"
        />
      </CardBody>
      <CardFooter>
        Recebeste este e-mail porque estavas na lista de espera deste jogo.
      </CardFooter>
    </EmailLayout>
  );
}

WaitlistPromotedEmail.PreviewProps = {
  name: "Rui Santos",
  eventTitle: "Jogo Semanal — Equipa Alpha",
  eventDate: "Sábado, 10 de Maio",
  eventTime: "19:00",
  eventLocation: "Campo Municipal de Alcochete",
  eventId: 42,
} satisfies WaitlistPromotedEmailProps;

export default WaitlistPromotedEmail;
