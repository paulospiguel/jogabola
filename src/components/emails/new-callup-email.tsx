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

interface NewCallupEmailProps {
  name: string;
  teamName: string;
  organizerName: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  eventLocation: string;
  eventId: number;
  confirmedCount?: number;
  totalSpots?: number;
}

export function NewCallupEmail({
  name,
  teamName,
  organizerName,
  eventTitle,
  eventDate,
  eventTime,
  eventLocation,
  eventId,
  confirmedCount,
  totalSpots,
}: NewCallupEmailProps) {
  const firstName = firstNameOf(name);

  return (
    <EmailLayout
      preview={`${organizerName} convocou-te para ${eventTitle} — ${eventDate}`}
      hero={{
        kicker: "Nova convocatória",
        title: `${firstName}, estás convocado`,
        subtitle: `${teamName} marcou jogo. Diz-nos se podes ir.`,
        badge: "clipboard",
      }}
    >
      <CardBody>
        <Paragraph>
          <Strong>{organizerName}</Strong> abriu a convocatória de{" "}
          <Strong>{eventTitle}</Strong>. Confirma já a tua presença para
          garantires lugar.
        </Paragraph>
        <DetailCard
          rows={[
            { icon: "calendar", label: "Data", value: eventDate },
            { icon: "clock", label: "Hora", value: eventTime },
            { icon: "pin", label: "Local", value: eventLocation },
          ]}
        />
        {typeof confirmedCount === "number" &&
        typeof totalSpots === "number" ? (
          <ProgressBar
            value={confirmedCount}
            total={totalSpots}
            label="Já confirmados"
          />
        ) : null}
        <PrimaryButton
          href={`${APP_URL}/event/${eventId}`}
          label="Confirmar presença"
        />
      </CardBody>
      <CardFooter>
        Recebeste este e-mail porque fazes parte do plantel de {teamName}.
      </CardFooter>
    </EmailLayout>
  );
}

NewCallupEmail.PreviewProps = {
  name: "Pedro Oliveira",
  teamName: "Equipa Alpha",
  organizerName: "Tiago Mendes",
  eventTitle: "Jogo Semanal",
  eventDate: "Sábado, 10 de Maio",
  eventTime: "19:00",
  eventLocation: "Campo Municipal de Alcochete",
  eventId: 42,
  confirmedCount: 6,
  totalSpots: 14,
} satisfies NewCallupEmailProps;

export default NewCallupEmail;
