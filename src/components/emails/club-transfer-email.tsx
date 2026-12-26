import {
  APP_URL,
  CardBody,
  CardFooter,
  EmailLayout,
  Notice,
  Paragraph,
  PrimaryButton,
  Strong,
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
    <EmailLayout
      preview={`${fromName} quer passar-te o clube ${clubName}`}
      hero={{
        kicker: "Transferência de clube",
        title: `Queres assumir a propriedade de ${clubName}?`,
        subtitle: "Tens um pedido de transferência à espera de resposta.",
        badge: "shield",
      }}
    >
      <CardBody>
        <Paragraph>
          <Strong>{fromName}</Strong> quer transferir-te a propriedade do clube{" "}
          <Strong>{clubName}</Strong> no JogaBola. Ao aceitar, passas a ser o
          Dono e administrador do clube.
        </Paragraph>
        <Notice tone="info" title={`Válido até ${expiresAt}`}>
          Até aceitares, a propriedade e as equipas do clube mantêm-se
          inalteradas.
        </Notice>
        <PrimaryButton
          href={`${APP_URL}/club-transfer/${token}`}
          label="Ver pedido de transferência"
        />
      </CardBody>
      <CardFooter>
        Não estavas à espera deste pedido? Ignora este e-mail, nada muda até o
        aceitares.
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
