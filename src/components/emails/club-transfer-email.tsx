import { Section, Text } from "@react-email/components";
import {
  APP_URL,
  CardBody,
  CardFooter,
  colors,
  EmailLayout,
  PrimaryButton,
  SectionTitle,
} from "./base/email-layout";

interface ClubTransferEmailProps {
  clubName: string;
  fromName: string;
  /** Already formatted for display (pt-PT). */
  expiresAt: string;
  token: string;
}

export function ClubTransferEmail({
  clubName,
  fromName,
  expiresAt,
  token,
}: ClubTransferEmailProps) {
  return (
    <EmailLayout preview={`${fromName} quer passar-te o clube ${clubName}`}>
      <CardBody>
        <SectionTitle>Transferência de clube</SectionTitle>
        <Text
          style={{
            fontSize: 22,
            fontWeight: 800,
            color: colors.text,
            margin: "0 0 8px",
            lineHeight: 1.3,
          }}
        >
          Queres assumir a propriedade de {clubName}?
        </Text>
        <Text
          style={{
            fontSize: 14,
            color: colors.textMuted,
            margin: "0 0 20px",
            lineHeight: 1.6,
          }}
        >
          <span style={{ color: colors.textSec, fontWeight: 600 }}>
            {fromName}
          </span>{" "}
          quer transferir-te a propriedade do clube{" "}
          <strong style={{ color: colors.text }}>{clubName}</strong> no
          JogaBola. Ao aceitar, passas a ser o Dono e administrador do clube.
        </Text>

        <PrimaryButton
          href={`${APP_URL}/club-transfer/${token}`}
          label="Ver pedido de transferência"
        />
      </CardBody>

      <Section style={{ padding: "16px 28px 24px" }}>
        <Text
          style={{
            fontSize: 12,
            color: colors.textMuted,
            margin: 0,
            padding: "12px 16px",
            backgroundColor: "#0B1622",
            borderRadius: 10,
            borderLeft: `3px solid ${colors.info}`,
          }}
        >
          O pedido expira a{" "}
          <strong style={{ color: colors.text }}>{expiresAt}</strong>. Até
          aceitares, a propriedade e as equipas do clube mantêm-se inalteradas.
        </Text>
      </Section>

      <CardFooter>
        <Text
          style={{
            fontSize: 11,
            color: colors.textFaint,
            margin: 0,
            lineHeight: 1.5,
          }}
        >
          Não estavas à espera deste pedido? Ignora este email — nada muda até o
          aceitares.
        </Text>
      </CardFooter>
    </EmailLayout>
  );
}

ClubTransferEmail.PreviewProps = {
  clubName: "Os Leões da Tapada",
  fromName: "João Silva",
  expiresAt: "8 de dezembro de 2026",
  token: "preview-token",
} satisfies ClubTransferEmailProps;

export default ClubTransferEmail;
