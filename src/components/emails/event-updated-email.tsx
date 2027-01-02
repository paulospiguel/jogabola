import {
  APP_URL,
  CardBody,
  CardFooter,
  colors,
  DetailCard,
  EmailLayout,
  firstNameOf,
  fonts,
  Paragraph,
  PrimaryButton,
  SectionTitle,
  Strong,
} from "./base/email-layout";

export interface EventChange {
  label: string;
  from: string;
  to: string;
}

interface EventUpdatedEmailProps {
  name: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  eventLocation: string;
  eventId: number;
  changes: EventChange[];
}

export function EventUpdatedEmail({
  name,
  eventTitle,
  eventDate,
  eventTime,
  eventLocation,
  eventId,
  changes,
}: EventUpdatedEmailProps) {
  const firstName = firstNameOf(name);

  return (
    <EmailLayout
      preview={`Alteração em ${eventTitle}: ${changes.map(c => c.label.toLowerCase()).join(", ")}`}
      hero={{
        kicker: "Alteração ao jogo",
        title: `${firstName}, o jogo mudou`,
        subtitle: "Confirma os novos detalhes antes de te deslocares.",
        badge: "calendar",
      }}
    >
      <CardBody>
        <Paragraph>
          O organizador alterou <Strong>{eventTitle}</Strong>. A tua presença
          mantém-se confirmada, mas vê se os novos detalhes te servem.
        </Paragraph>

        <SectionTitle>O que mudou</SectionTitle>
        <table
          role="presentation"
          width="100%"
          cellPadding={0}
          cellSpacing={0}
          style={{
            border: `1px solid ${colors.border}`,
            borderRadius: 14,
            borderCollapse: "separate",
            margin: "0 0 20px",
          }}
        >
          <tbody>
            {changes.map((change, i) => (
              <tr key={change.label}>
                <td
                  style={{
                    padding: "12px 16px",
                    borderTop:
                      i === 0 ? "none" : `1px solid ${colors.borderSoft}`,
                  }}
                >
                  <span
                    style={{
                      display: "block",
                      fontSize: 10,
                      fontWeight: 800,
                      letterSpacing: "1px",
                      textTransform: "uppercase",
                      color: colors.textMuted,
                    }}
                  >
                    {change.label}
                  </span>
                  <span
                    style={{
                      display: "block",
                      fontSize: 13,
                      color: colors.textFaint,
                      textDecoration: "line-through",
                      lineHeight: "20px",
                    }}
                  >
                    {change.from}
                  </span>
                  <span
                    style={{
                      display: "block",
                      fontFamily: fonts.display,
                      fontSize: 20,
                      fontWeight: 700,
                      color: colors.primaryDark,
                      lineHeight: "24px",
                    }}
                  >
                    {change.to}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <DetailCard
          title="Detalhes atuais"
          rows={[
            { icon: "calendar", label: "Data", value: eventDate },
            { icon: "clock", label: "Hora", value: eventTime },
            { icon: "pin", label: "Local", value: eventLocation },
          ]}
        />
        <PrimaryButton
          href={`${APP_URL}/event/${eventId}`}
          label="Ver evento"
        />
      </CardBody>
      <CardFooter>
        Já não consegues ir? Abre o evento e cancela a presença para libertares
        a vaga.
      </CardFooter>
    </EmailLayout>
  );
}

EventUpdatedEmail.PreviewProps = {
  name: "Ana Ferreira",
  eventTitle: "Jogo Semanal — Equipa Alpha",
  eventDate: "Sábado, 10 de Maio",
  eventTime: "20:30",
  eventLocation: "Pavilhão Municipal de Alcochete",
  eventId: 42,
  changes: [
    { label: "Hora", from: "19:00", to: "20:30" },
    {
      label: "Local",
      from: "Campo Municipal de Alcochete",
      to: "Pavilhão Municipal de Alcochete",
    },
  ],
} satisfies EventUpdatedEmailProps;

export default EventUpdatedEmail;
