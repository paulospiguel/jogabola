import { Section } from "@react-email/components";
import {
  APP_URL,
  CardBody,
  CardFooter,
  DetailCard,
  type DetailRow,
  EmailLayout,
  firstNameOf,
  Notice,
  OtpBox,
  Paragraph,
  Strong,
} from "./base/email-layout";

interface GuestRsvpOtpEmailProps {
  name: string;
  otp: string;
  eventTitle?: string;
  eventDate?: string;
  eventLocation?: string;
}

export function GuestRsvpOtpEmail({
  name,
  otp,
  eventTitle,
  eventDate,
  eventLocation,
}: GuestRsvpOtpEmailProps) {
  const firstName = firstNameOf(name);
  const rows: DetailRow[] = [];
  if (eventDate)
    rows.push({ icon: "calendar", label: "Quando", value: eventDate });
  if (eventLocation)
    rows.push({ icon: "pin", label: "Onde", value: eventLocation });

  return (
    <EmailLayout
      preview={`${otp} — confirma a tua presença${eventTitle ? ` em ${eventTitle}` : ""}`}
      hero={{
        kicker: "Confirmação de presença",
        title: `Olá, ${firstName}`,
        subtitle: "Usa este PIN para confirmar a tua presença.",
        badge: "clipboard",
      }}
    >
      <CardBody>
        {eventTitle ? (
          <Paragraph>
            Vais confirmar presença em <Strong>{eventTitle}</Strong>.
          </Paragraph>
        ) : null}
        {rows.length > 0 ? <DetailCard title={eventTitle} rows={rows} /> : null}
      </CardBody>
      <OtpBox code={otp} />
      <Section style={{ padding: "16px 28px 0" }}>
        <Notice tone="info" title="Expira em 10 minutos">
          Introduz este código no campo PIN da página do evento.
        </Notice>
      </Section>
      <CardFooter>
        Queres uma conta JogaBola? Cria uma conta gratuita em {APP_URL}/auth
        para gerir presenças, pagamentos e estatísticas sem PIN em cada evento.
      </CardFooter>
    </EmailLayout>
  );
}

GuestRsvpOtpEmail.PreviewProps = {
  name: "Maria Costa",
  otp: "384921",
  eventTitle: "Jogo Semanal — Equipa Alpha",
  eventDate: "Sáb, 10 Mai · 19:00",
  eventLocation: "Campo Municipal de Alcochete",
} satisfies GuestRsvpOtpEmailProps;

export default GuestRsvpOtpEmail;
