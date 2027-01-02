import { Section, Text } from "@react-email/components";
import {
  APP_URL,
  CardBody,
  CardFooter,
  colors,
  EmailLayout,
  Notice,
  OtpBox,
  Paragraph,
  Strong,
} from "./base/email-layout";

interface AuthOtpEmailProps {
  otp: string;
  email?: string;
}

export function AuthOtpEmail({ otp, email }: AuthOtpEmailProps) {
  return (
    <EmailLayout
      preview={`${otp} — o teu código de acesso JogaBola`}
      hero={{
        kicker: "Código de acesso",
        title: "Entrar no JogaBola",
        subtitle: "Usa este código para concluir o início de sessão.",
        badge: "lock",
      }}
    >
      <CardBody>
        {email ? (
          <Paragraph muted>
            Pedido feito para <Strong>{email}</Strong>.
          </Paragraph>
        ) : null}
      </CardBody>
      <OtpBox code={otp} />
      <Section style={{ padding: "16px 28px 0" }}>
        <Notice tone="info" title="Expira em 5 minutos">
          Não partilhes este código com ninguém. A equipa JogaBola nunca o pede.
        </Notice>
      </Section>
      <CardFooter>
        <Text style={{ margin: 0 }}>
          Não foste tu? Ignora este e-mail, a tua conta está segura. Se
          receberes códigos sem os teres pedido, fala com o{" "}
          <a
            href={`${APP_URL}/contact`}
            style={{ color: colors.primary, fontWeight: 700 }}
          >
            suporte
          </a>
          .
        </Text>
      </CardFooter>
    </EmailLayout>
  );
}

AuthOtpEmail.PreviewProps = {
  otp: "847392",
  email: "jogador@exemplo.com",
} satisfies AuthOtpEmailProps;

export default AuthOtpEmail;
