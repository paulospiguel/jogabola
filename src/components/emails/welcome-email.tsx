import { Section } from "@react-email/components";
import {
  APP_URL,
  CardBody,
  CardFooter,
  DetailCard,
  EmailLayout,
  firstNameOf,
  Paragraph,
  PrimaryButton,
  SectionTitle,
  Strong,
} from "./base/email-layout";

interface WelcomeEmailProps {
  name: string;
  email?: string;
}

export function WelcomeEmail({ name, email }: WelcomeEmailProps) {
  const firstName = firstNameOf(name);

  return (
    <EmailLayout
      preview={`Bem-vindo, ${firstName}! A tua conta JogaBola está pronta.`}
      hero={{
        kicker: "Conta criada",
        title: `Bem-vindo à Arena, ${firstName}`,
        subtitle: "A tua conta está pronta. Encontra a tua malta.",
        badge: "lima",
      }}
    >
      <CardBody>
        <Paragraph>
          A tua conta JogaBola foi criada com sucesso
          {email ? (
            <>
              {" "}
              para <Strong>{email}</Strong>
            </>
          ) : null}
          . Já podes entrar e começar a jogar.
        </Paragraph>
        <SectionTitle>O que podes fazer</SectionTitle>
        <DetailCard
          rows={[
            {
              icon: "calendar",
              label: "Convocatórias",
              value: "Confirma presença nos jogos em segundos",
            },
            {
              icon: "users",
              label: "Plantel e estatísticas",
              value: "Histórico de presenças, rankings e resultados",
            },
            {
              icon: "wallet",
              label: "Cobranças",
              value: "Acompanha os pagamentos da equipa",
            },
          ]}
        />
        <PrimaryButton href={`${APP_URL}/arena`} label="Entrar na Arena" />
      </CardBody>
      <Section style={{ padding: "0 0 0" }} />
      <CardFooter>
        Recebeste este e-mail porque criaste uma conta JogaBola. Se não
        reconheces esta conta, contacta o suporte em {APP_URL}/contact.
      </CardFooter>
    </EmailLayout>
  );
}

WelcomeEmail.PreviewProps = {
  name: "João Silva",
  email: "joao@exemplo.com",
} satisfies WelcomeEmailProps;

export default WelcomeEmail;
