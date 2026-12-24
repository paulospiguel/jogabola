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
} from "./base/email-layout";

interface AttendanceConfirmedEmailProps {
  name: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  eventLocation: string;
  eventId: number;
  isGuest?: boolean;
  spotsLeft?: number;
}

export function AttendanceConfirmedEmail({
  name,
  eventTitle,
  eventDate,
  eventTime,
  eventLocation,
  eventId,
  isGuest = false,
  spotsLeft,
}: AttendanceConfirmedEmailProps) {
  const firstName = firstNameOf(name);
  const eventUrl = `${APP_URL}/event/${eventId}`;
  const isWaitlist = spotsLeft === 0;

  return (
    <EmailLayout
      preview={`Presença confirmada em ${eventTitle} — ${eventDate}`}
      hero={{
        kicker: "Presença confirmada",
        title: `Estás dentro, ${firstName}`,
        subtitle: "A tua presença foi registada. Guarda estes detalhes.",
        badge: "success",
      }}
    >
      <CardBody>
        <DetailCard
          title={eventTitle}
          rows={[
            { icon: "calendar", label: "Data", value: eventDate },
            { icon: "clock", label: "Hora", value: eventTime },
            { icon: "pin", label: "Local", value: eventLocation },
          ]}
        />
        {typeof spotsLeft === "number" && spotsLeft >= 0 ? (
          isWaitlist ? (
            <Notice tone="warning" title="Jogo cheio">
              Estás na lista de espera. Avisamos-te se abrir uma vaga.
            </Notice>
          ) : (
            <Notice
              tone="success"
              title={`${spotsLeft} vaga${spotsLeft === 1 ? "" : "s"} restante${spotsLeft === 1 ? "" : "s"}`}
            />
          )
        ) : null}
        <Paragraph muted>
          Podes rever o evento e a convocatória a qualquer momento.
        </Paragraph>
        <PrimaryButton href={eventUrl} label="Ver evento" />
      </CardBody>
      <CardFooter>
        {isGuest
          ? `Confirmaste como convidado. Cria uma conta gratuita em ${APP_URL}/auth para gerir futuras presenças mais depressa.`
          : "Precisas de cancelar? Abre o evento e escolhe «Cancelar presença» antes do início, para libertares a vaga."}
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
