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

interface TeamTransferEmailProps {
  teamName: string;
  fromName: string;
  /** Already formatted for display (pt-PT). */
  expiresAt: string;
  token: string;
}

export function TeamTransferEmail({
  teamName,
  fromName,
  expiresAt,
  token,
}: TeamTransferEmailProps) {
  return (
    <EmailLayout
      preview={`${fromName} quer passar-te a equipa ${teamName}`}
      hero={{
        kicker: "Transferência de equipa",
        title: `Queres ficar com a equipa ${teamName}?`,
        subtitle: "Tens um pedido de transferência à espera de resposta.",
        badge: "shield",
      }}
    >
      <CardBody>
        <Paragraph>
          <Strong>{fromName}</Strong> quer passar-te a gestão da equipa{" "}
          <Strong>{teamName}</Strong> no JogaBola. Ao aceitar, passas a ser o
          dono da equipa.
        </Paragraph>
        <Notice tone="info" title={`Válido até ${expiresAt}`}>
          Os métodos de pagamento online da equipa ficam desativados até os
          configurares.
        </Notice>
        <PrimaryButton
          href={`${APP_URL}/transfer/${token}`}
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

TeamTransferEmail.PreviewProps = {
  teamName: "Os Leões da Tapada",
  fromName: "João Silva",
  expiresAt: "4 de dezembro de 2026",
  token: "preview-token",
} satisfies TeamTransferEmailProps;

export default TeamTransferEmail;
